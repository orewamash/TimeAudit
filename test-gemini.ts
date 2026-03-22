import { google } from '@ai-sdk/google';
import { generateText } from 'ai';
import * as dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

async function main() {
  console.log("Key starts with:", process.env.GOOGLE_GENERATIVE_AI_API_KEY?.substring(0, 10));
  try {
    const { text } = await generateText({
      model: google('gemini-2.0-flash'),
      prompt: 'hello, respond with "world"'
    });
    console.log("Success! Response:", text);
  } catch (err: any) {
    console.error("Gemini Error:", err.message || err);
    if (err.cause) console.error("Cause:", err.cause);
  }
}
main();
