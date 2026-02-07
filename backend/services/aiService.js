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

function extractJSON(text) {
    try {
        // 1. Try simple clean up first
        const simpleClean = text.replace(/```json|```/g, '').trim();
        if (simpleClean.startsWith('{') || simpleClean.startsWith('[')) {
            return JSON.parse(simpleClean);
        }

        // 2. Find first '{' or '[' and last '}' or ']'
        const firstOpenBrace = text.indexOf('{');
        const firstOpenBracket = text.indexOf('[');
        const lastCloseBrace = text.lastIndexOf('}');
        const lastCloseBracket = text.lastIndexOf(']');

        let firstOpen = -1;
        let lastClose = -1;

        // Determine if we are looking for object or array based on which comes first
        if (firstOpenBrace !== -1 && (firstOpenBracket === -1 || firstOpenBrace < firstOpenBracket)) {
            firstOpen = firstOpenBrace;
            lastClose = lastCloseBrace;
        } else if (firstOpenBracket !== -1) {
            firstOpen = firstOpenBracket;
            lastClose = lastCloseBracket;
        }

        if (firstOpen !== -1 && lastClose !== -1) {
            const jsonSubstring = text.substring(firstOpen, lastClose + 1);
            return JSON.parse(jsonSubstring);
        }

        // 3. Last result, try parsing original
        return JSON.parse(text);
    } catch (e) {
        throw new Error(`Failed to parse JSON: ${text.substring(0, 100)}...`);
    }
}

async function makeRequestWithRetry(fn, retries = 5, delayMs = 5000) {
    for (let i = 0; i < retries; i++) {
        try {
            return await fn();
        } catch (error) {
            if (error.status === 429 || (error.message && error.message.includes('429'))) {
                console.log(`Rate limit hit. Retrying in ${delayMs / 1000}s... (Attempt ${i + 1}/${retries})`);
                await new Promise(resolve => setTimeout(resolve, delayMs));
                delayMs *= 2; // Exponential backoff
            } else {
                throw error;
            }
        }
    }
    throw new Error('Max retries exceeded');
}


function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

async function analyzeImages(filePaths) {
    const model = genAI.getGenerativeModel({ model: "gemini-3-pro-preview" });

    // Prepare all image parts
    const imageParts = filePaths.map(filePath => {
        const mimeType = filePath.endsWith('png') ? 'image/png' : 'image/jpeg';
        return fileToGenerativePart(filePath, mimeType);
    });

    const prompt = `Analyze these ${filePaths.length} images in order and return a JSON ARRAY of objects (one per image).
    Each object must have:
    - "description": A concise description (2-3 sentences).
    - "location": Deduced location (e.g., "Beach", "Paris", "Living Room").
    - "city": Deduced city/country if identifiable (or null).
    - "timeOfDay": Deduced time of day (e.g., "Morning", "Sunset").
    - "activity": What is happening?
    - "mood": The mood of the image.
    
    Return ONLY the valid JSON array. The order must match the input images.`;

    try {
        // Send single batch request
        // Attempt with retry logic for robustness
        const text = await makeRequestWithRetry(async () => {
            const result = await model.generateContent([prompt, ...imageParts]);
            const response = await result.response;
            const text = response.text();
            console.log("DEBUG: Raw Batch Analysis Output:", text); // Log raw output
            return text;
        }, 3, 5000);

        const data = extractJSON(text);

        // Map results back to file paths
        if (Array.isArray(data)) {
            return data.map((item, index) => ({
                path: filePaths[index],
                ...item
            }));
        } else {
            // Fallback if AI returns single object or weird format, enforce array
            console.warn("AI didn't return an array, attempting to wrap/parse");
            return filePaths.map((path, index) => ({
                path: path,
                description: "Analysis failed format check.",
                location: "", city: "", timeOfDay: "", mood: ""
            }));
        }

    } catch (error) {
        console.error(`Error analyzing batch of images:`, error);
        // Return dummy data on failure so app doesn't crash
        return filePaths.map(path => ({
            path: path,
            description: "Could not analyze image (Batch Error).",
            location: "", city: "", timeOfDay: "", mood: "",
            error: error.message
        }));
    }
}

async function generateStory(descriptions) {
    const model = genAI.getGenerativeModel({ model: "gemini-3-pro-preview" });

    // Calculate target length
    const numImages = descriptions.length;
    const targetWordsPerImage = 30; // ~10-12 seconds reading time
    const totalTargetWords = numImages * targetWordsPerImage;

    let prompt = `Create a social media-style travel story based on the following sequence of events/descriptions.
    
    CRITICAL CONSTRAINTS:
    1. **Total Length**: The story must be approximately ${totalTargetWords} words long. (+/- 10 words).
    2. **Pacing**: Dedicate roughly ${targetWordsPerImage} words to each image segment.
    3. **Visual Grounding**: You MUST mention specific visual details visible in the images to prove you "saw" them (e.g., "that blue boat," "the sunset behind the pier," "my red hat"). Do not just say "I saw a boat."
    
    Style requirements:
    - STRICTLY Casual, personal, and conversational tone (like a friend telling a friend).
    - Start directly with the event (e.g., "So I went to..."). AVOID philosophical or poetic intros like "There is a rhythm..." or "Wanderlust is...".
    - Chronological flow.
    - Use first-person "I" (or "We" if multiple people).
    - Keep paragraphs short and punchy.
    - Examples of tone: "So I went to Tanzania last weekend", "The place was really nice — good food...".
    - The story should be suitable for a voiceover narration (avoid hashtags or visual-only elements).
    - Return a JSON object with:
    1. "story": The full coherent story text.
    2. "segments": An array of segments, each corresponding to an image index, with "image_index" and "text" (the part of the story that matches this image).
    
    Descriptions:
    `;

    descriptions.forEach((item, index) => {
        prompt += `Image ${index + 1}:
        - Description: ${item.description}
        - Location: ${item.location || 'Unknown'}
        - City/Place: ${item.city || 'Unknown'}
        - Time of Day: ${item.timeOfDay || 'Unknown'}
        - Mood: ${item.mood || 'Unknown'}
        \n`;
    });

    try {
        const text = await makeRequestWithRetry(async () => {
            const result = await model.generateContent(prompt);
            const response = await result.response;
            return response.text();
        }, 5, 5000);

        return extractJSON(text);
    } catch (error) {
        console.error("Error generating story:", error);
        throw new Error("Failed to generate story.");
    }
}

module.exports = { analyzeImages, generateStory };
