const googleTTS = require('google-tts-api');
const fs = require('fs');
const path = require('path');

// Generate audio from text and save to file
async function generateAudio(text, outputPath) {
    try {
        // Use getAllAudioBase64 to handle long text (splits into chunks < 200 chars)
        const results = await googleTTS.getAllAudioBase64(text, {
            lang: 'en',
            slow: false,
            host: 'https://translate.google.com',
            timeout: 10000,
        });

        // results is an array of { shortText, base64 }
        // Combine all base64 chunks into one buffer
        const buffers = results.map(result => Buffer.from(result.base64, 'base64'));
        const finalBuffer = Buffer.concat(buffers);

        fs.writeFileSync(outputPath, finalBuffer);
        return outputPath;
    } catch (error) {
        console.error('TTS Error:', error);
        throw error;
    }
}

module.exports = { generateAudio };
