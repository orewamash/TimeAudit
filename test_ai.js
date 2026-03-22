import { google } from "@ai-sdk/google";
import { generateText } from "ai";

async function test() {
  if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    console.error("No API key found in process.env");
    return;
  }
  
  try {
    const result = await generateText({
      model: google('gemini-1.5-flash'),
      prompt: "Say hello simply.",
    });
    console.log("Success:", result.text);
  } catch (err) {
    console.error("AI Error:", err);
  }
}

test();
