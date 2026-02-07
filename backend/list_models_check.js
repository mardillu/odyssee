const { GoogleGenerativeAI } = require("@google/generative-ai");
const dotenv = require("dotenv");
dotenv.config();

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

async function listModels() {
    try {
        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${process.env.GEMINI_API_KEY}`);
        const data = await response.json();

        console.log("Available Models:");
        if (data.models) {
            data.models.forEach(m => {
                console.log(`- ${m.name} (${m.displayName}) [Supported generation methods: ${m.supportedGenerationMethods.join(', ')}]`);
            });
        } else {
            console.log("No models found or error accessing list.");
            console.log(JSON.stringify(data, null, 2));
        }
    } catch (e) {
        console.error("Error listing models:", e);
    }
}

listModels();
