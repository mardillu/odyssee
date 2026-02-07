const dotenv = require("dotenv");
dotenv.config();

// We need to use the REST API to list models if SDK doesn't expose it easily,
// but SDK *does* have it on the client or via a manager.
// Actually, let's just use strict REST fetch to be 100% sure.

async function listModels() {
    const apiKey = process.env.GEMINI_API_KEY;
    const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`;

    try {
        const response = await fetch(url);
        const data = await response.json();
        console.log("Available Models:");
        if (data.models) {
            data.models.forEach(m => {
                if (m.supportedGenerationMethods.includes("generateContent")) {
                    console.log(`- ${m.name} (${m.displayName})`);
                }
            });
        } else {
            console.log("No models found or error:", data);
        }
    } catch (e) {
        console.error("Error fetching models:", e);
    }
}

listModels();
