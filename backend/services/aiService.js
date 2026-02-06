const { GoogleGenerativeAI } = require("@google/generative-ai");
const fs = require("fs");
const dotenv = require("dotenv");

dotenv.config();

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

function fileToGenerativePart(path, mimeType) {
    return {
        inlineData: {
            data: Buffer.from(fs.readFileSync(path)).toString("base64"),
            mimeType,
        },
    };
}

async function analyzeImages(filePaths) {
    const model = genAI.getGenerativeModel({ model: "gemini-flash-latest" });

    const descriptions = [];

    for (const filePath of filePaths) {
        try {
            // Basic MIME type detection (can be improved)
            const mimeType = filePath.endsWith('png') ? 'image/png' : 'image/jpeg';
            const imagePart = fileToGenerativePart(filePath, mimeType);

            const prompt = "Describe this image in detail, focusing on the location, time of day, mood, and key elements. Keep it descriptive but concise (2-3 sentences).";

            const result = await model.generateContent([prompt, imagePart]);
            const response = await result.response;
            const text = response.text();

            descriptions.push({
                path: filePath,
                description: text.trim()
            });
        } catch (error) {
            console.error(`Error analyzing ${filePath}:`, error);
            descriptions.push({
                path: filePath,
                description: "Could not analyze image.",
                error: error.message
            });
        }
    }
    return descriptions;
}

async function generateStory(descriptions) {
    const model = genAI.getGenerativeModel({ model: "gemini-flash-latest" });

    let prompt = "Create a cohesive, engaging travel story based on the following sequence of events/descriptions. The story should be suitable for a voiceover narration. \n\n";

    descriptions.forEach((item, index) => {
        prompt += `Image ${index + 1}: ${item.description}\n`;
    });

    prompt += "\nReturn the response as a JSON object with a 'story' field containing the full narrative text, and a 'segments' array where each segment corresponds to an image index (0-based) and has a 'text' field with the specific sentence(s) for that image.";

    try {
        const result = await model.generateContent(prompt);
        const response = await result.response;
        const text = response.text();

        // Clean up markdown code blocks if present
        const jsonString = text.replace(/```json|```/g, '').trim();
        return JSON.parse(jsonString);
    } catch (error) {
        console.error("Error generating story:", error);
        throw new Error("Failed to generate story.");
    }
}

module.exports = { analyzeImages, generateStory };
