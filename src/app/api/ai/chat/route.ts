import { createGoogleGenerativeAI, google } from '@ai-sdk/google';
import { streamText } from 'ai';
import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth/guard';
import { createClient } from '@/lib/supabase/server';

export async function POST(req: Request) {
  const { user, response } = await requireAuth();
  if (response) return response;

  try {
    const body = await req.json();
    
    // Handle both "messages" array format (from useChat) and raw format
    let messages = body.messages || [];
    
    // If using the new AI SDK v4+ format, messages may have `parts` instead of `content`
    // Normalize messages to have a `content` string for Gemini
    messages = messages.map((msg: any) => {
      if (msg.content) return msg;
      if (msg.parts && Array.isArray(msg.parts)) {
        const textContent = msg.parts
          .filter((p: any) => p.type === 'text')
          .map((p: any) => p.text)
          .join('');
        return { ...msg, content: textContent };
      }
      return msg;
    });

    if (!messages || messages.length === 0) {
      return NextResponse.json(
        { error: "No messages provided.", code: "VALIDATION_ERROR" },
        { status: 400 }
      );
    }

    const customKey = req.headers.get("x-gemini-key");
    const activeKey = customKey || process.env.GOOGLE_GENERATIVE_AI_API_KEY;

    if (!activeKey || activeKey === 'your_google_ai_api_key_here' || activeKey.includes('your_')) {
      return NextResponse.json(
        { error: "Google AI API key is not configured.", code: "AI_UNAVAILABLE" },
        { status: 503 }
      );
    }

    const googleClient = createGoogleGenerativeAI({ apiKey: activeKey });

    // Fetch the user's weekly stats to give Gemini context
    const supabase = await createClient();
    
    const startOfWeek = new Date();
    startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay() + 1);
    startOfWeek.setHours(0, 0, 0, 0);

    const { data: logs } = await supabase
      .from('log_entries')
      .select('category, duration_min, activity_name, logged_at')
      .eq('user_id', user?.id)
      .gte('logged_at', startOfWeek.toISOString());

    let context = "The user has no logged time data this week yet. They are a new user getting started. Be welcoming and helpful. Encourage them to log their first time entry.";
    if (logs && logs.length > 0) {
      const catTotals = logs.reduce((acc: Record<string, number>, log) => {
        acc[log.category || 'uncategorized'] = (acc[log.category || 'uncategorized'] || 0) + (log.duration_min || 0);
        return acc;
      }, {});
      
      const parts = Object.entries(catTotals).map(([cat, mins]) => `${cat}: ${Math.round(Number(mins)/60 * 10)/10} hours`);
      const totalHours = Math.round(logs.reduce((s, l) => s + (l.duration_min || 0), 0) / 60 * 10) / 10;
      context = `User's time data this week (${totalHours}h total): ${parts.join(', ')}. They have ${logs.length} entries logged.`;
    }

    // Save user message to DB (fire and forget)
    const lastUserMessage = messages[messages.length - 1];
    if (lastUserMessage?.role === 'user') {
      supabase.from('chat_messages').insert({
        user_id: user?.id,
        role: 'user',
        content: lastUserMessage.content || ''
      }).then(() => {});
    }

    const result = streamText({
      model: googleClient('gemini-2.0-flash'),
      system: `You are Tempo, an AI productivity coach for TimeAudit — a time tracking and productivity app.
Your personality: friendly, concise, data-driven, encouraging. Use emojis occasionally.
You analyze the user's time data and provide actionable insights.

Current user context:
${context}

Guidelines:
- Be concise — 2-3 paragraphs max.
- If user asks about their data and they have none, kindly tell them to start logging time first.
- Give specific, actionable suggestions based on the data.
- Use bullet points for lists.
- Be encouraging and positive.`,
      messages,
      onFinish: async ({ text, usage }) => {
        // Save assistant response (fire and forget)
        try {
          await supabase.from('chat_messages').insert({
            user_id: user?.id,
            role: 'assistant',
            content: text,
            tokens_used: usage.totalTokens
          });
        } catch (e) {
          // Silently ignore DB save errors
        }
      }
    });

    return result.toTextStreamResponse();
  } catch (error: any) {
    console.error('Chat API Error:', error);
    return NextResponse.json(
      { error: error?.message || "An error occurred with the AI service.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}
