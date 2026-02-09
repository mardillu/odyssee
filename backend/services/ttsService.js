const axios = require('axios');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const API_KEY = process.env.GEMINI_API_KEY;
const MODEL_NAME = "gemini-2.5-flash-preview-tts";
const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL_NAME}:generateContent?key=${API_KEY}`;

function createWavHeader(dataLength, sampleRate = 24000, numChannels = 1, bitsPerSample = 16) {
    const buffer = Buffer.alloc(44);

    // RIFF chunk descriptor
    buffer.write('RIFF', 0);
    buffer.writeUInt32LE(36 + dataLength, 4); // ChunkSize
    buffer.write('WAVE', 8);

    // fmt sub-chunk
    buffer.write('fmt ', 12);
    buffer.writeUInt32LE(16, 16); // Subchunk1Size (16 for PCM)
    buffer.writeUInt16LE(1, 20); // AudioFormat (1 for PCM)
    buffer.writeUInt16LE(numChannels, 22); // NumChannels
    buffer.writeUInt32LE(sampleRate, 24); // SampleRate
    buffer.writeUInt32LE(sampleRate * numChannels * (bitsPerSample / 8), 28); // ByteRate
    buffer.writeUInt16LE(numChannels * (bitsPerSample / 8), 32); // BlockAlign
    buffer.writeUInt16LE(bitsPerSample, 34); // BitsPerSample

    // data sub-chunk
    buffer.write('data', 36);
    buffer.writeUInt32LE(dataLength, 40); // Subchunk2Size

    return buffer;
}

// Generate audio from text using Gemini 2.5 TTS
async function generateAudio(text, outputPath, voiceName = 'Aoede') {
    try {
        console.log(`Generating natural audio with ${MODEL_NAME} using voice: ${voiceName}...`);

        const payload = {
            contents: [{ parts: [{ text: text }] }],
            generationConfig: {
                responseModalities: ["AUDIO"],
                speechConfig: {
                    voiceConfig: { prebuiltVoiceConfig: { voiceName: voiceName } } // "Aoede" or "Fenrir"
                }
            }
        };

        const response = await axios.post(API_URL, payload);

        if (response.data.candidates &&
            response.data.candidates[0].content &&
            response.data.candidates[0].content.parts &&
            response.data.candidates[0].content.parts[0].inlineData) {

            const inlineData = response.data.candidates[0].content.parts[0].inlineData;
            const audioData = Buffer.from(inlineData.data, 'base64');

            // inlineData.mimeType is 'audio/L16;codec=pcm;rate=24000'
            // We need to wrap this raw PCM in a WAV container for compatibility

            const wavHeader = createWavHeader(audioData.length, 24000, 1, 16);
            const finalBuffer = Buffer.concat([wavHeader, audioData]);

            fs.writeFileSync(outputPath, finalBuffer);
            console.log(`Audio saved to ${outputPath}`);
            return outputPath;
        } else {
            console.error("Unexpected Gemini TTS response structure:", JSON.stringify(response.data, null, 2));
            throw new Error("Gemini TTS did not return audio data.");
        }

    } catch (error) {
        console.error('TTS Error:', error.response ? error.response.data : error.message);
        // Fallback? Or just fail? Fail for now so we know.
        throw error;
    }
}

module.exports = { generateAudio };
