const { GoogleGenerativeAI } = require("@google/generative-ai");
const dotenv = require("dotenv");
dotenv.config();

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

async function verify() {
    try {
        const model = genAI.getGenerativeModel({ model: "gemini-2.5-pro" });
        const result = await model.generateContent("Hello, are you working?");
        console.log("Response:", result.response.text());
        console.log("✅ Model verification passed.");
    } catch (e) {
        console.error("❌ Model verification failed:", e.message);
    }
}

verify();
