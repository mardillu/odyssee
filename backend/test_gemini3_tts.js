const axios = require('axios');
require('dotenv').config();

const API_KEY = process.env.GEMINI_API_KEY;
const MODEL_NAME = "gemini-3-flash-preview";
const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL_NAME}:generateContent?key=${API_KEY}`;

async function testGemini3TTS() {
    console.log(`Testing Gemini 3 TTS (${MODEL_NAME})...`);

    const payload = {
        contents: [{ parts: [{ text: "Hello, this is a test of Gemini 3 Audio." }] }],
        generationConfig: {
            responseModalities: ["AUDIO"],
            speechConfig: {
                voiceConfig: { prebuiltVoiceConfig: { voiceName: "Aoede" } }
            }
        }
    };

    try {
        const response = await axios.post(API_URL, payload);
        // console.log("Response:", JSON.stringify(response.data, null, 2));

        if (response.data.candidates &&
            response.data.candidates[0].content &&
            response.data.candidates[0].content.parts &&
            response.data.candidates[0].content.parts[0].inlineData) {
            console.log("✅ Gemini 3 Flash Preview generated AUDIO!");
        } else {
            console.log("❌ Gemini 3 Flash Preview did NOT return audio.");
            console.log(JSON.stringify(response.data, null, 2));
        }
    } catch (e) {
        console.error("❌ Request Failed:", e.response ? JSON.stringify(e.response.data, null, 2) : e.message);
    }
}

testGemini3TTS();
