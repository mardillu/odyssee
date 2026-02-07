const { GoogleGenerativeAI } = require("@google/generative-ai");
const fs = require("fs");
const dotenv = require("dotenv");
dotenv.config();

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

async function testTTS() {
    try {
        console.log("Testing Gemini TTS...");
        // According to the model list, we have: models/gemini-2.5-flash-preview-tts
        // The API for this is likely different or it might be unsupported in standard SDK generateContent.
        // It's likely an *audio generation* endpoint or similar.
        // Wait, "generateContent" was listed as supported method for it in the listModels script.

        const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash-preview-tts" });

        // Usually, for TTS/Audio generation, we prompt it to speak.
        // Or we might need to use a specific tool/function call if it's not standard text-to-text.
        // Let's try a simple prompt first.

        const result = await model.generateContent("Please say: Hello, this is a test of the new natural voice.");
        const response = result.response;

        // We need to see if it returns audio data.
        // Check candidates/parts.
        console.log("Response structure:", JSON.stringify(response, null, 2));

    } catch (e) {
        console.error("TTS Test Failed:", e);
    }
}

testTTS();
