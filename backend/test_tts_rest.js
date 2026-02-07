const dotenv = require("dotenv");
dotenv.config();

async function testREST() {
    const apiKey = process.env.GEMINI_API_KEY;
    const modelName = "gemini-2.5-flash-preview-tts"; // As seen in listModels
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKey}`;

    console.log(`Testing REST API for ${modelName}...`);

    const payloads = [
        // 1. With responseModalities (camelCase, array)
        {
            contents: [{ parts: [{ text: "Hello, this is a test with response modalities." }] }],
            generationConfig: {
                responseModalities: ["AUDIO"]
            }
        },
        // 2. With response_modalities (snake_case, array)
        {
            contents: [{ parts: [{ text: "Hello, this is a test with snake case response modalities." }] }],
            generationConfig: {
                response_modalities: ["AUDIO"]
            }
        },
        // 3. With responseModalities + speechConfig (camelCase)
        {
            contents: [{ parts: [{ text: "Hello, can you hear me properly?" }] }],
            generationConfig: {
                responseModalities: ["AUDIO"],
                speechConfig: {
                    voiceConfig: { prebuiltVoiceConfig: { voiceName: "Fenrir" } }
                }
            }
        }
    ];

    for (const [i, payload] of payloads.entries()) {
        console.log(`\n--- Attempt ${i + 1} ---`);
        try {
            const response = await fetch(url, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });

            const data = await response.json();

            if (response.ok) {
                console.log("Status: OK");
                // Check for audio content
                // Usually in candidates[0].content.parts[0].inlineData or similar
                const part = data.candidates?.[0]?.content?.parts?.[0];
                if (part) {
                    if (part.inlineData) {
                        console.log("✅ Received inlineData (likely audio)!");
                        console.log("MimeType:", part.inlineData.mimeType);
                        console.log("Data Length:", part.inlineData.data.length);
                        break; // Success!
                    } else if (part.text) {
                        console.log("Received text:", part.text);
                    } else {
                        console.log("Received unknown part structure:", JSON.stringify(part, null, 2));
                    }
                } else {
                    console.log("No valid part in candidate:", JSON.stringify(data, null, 2));
                }
            } else {
                console.log("Error Status:", response.status);
                console.log("Error Body:", JSON.stringify(data, null, 2));
            }
        } catch (e) {
            console.error("Fetch Error:", e.message);
        }
    }
}

testREST();
