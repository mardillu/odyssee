const { createVideo } = require('./services/videoService');
const fs = require('fs');
const path = require('path');

// Mock data
const mockImages = [
    path.join(__dirname, 'test_img1.jpg'),
    path.join(__dirname, 'test_img2.jpg'),
    path.join(__dirname, 'test_img3.jpg')
];
const mockAudio = path.join(__dirname, 'test_audio.wav');
const outputVideo = path.join(__dirname, 'test_output.mp4');

// Create dummy files if not exist
if (!fs.existsSync(mockImages[0])) fs.writeFileSync(mockImages[0], 'dummy');
if (!fs.existsSync(mockImages[1])) fs.writeFileSync(mockImages[1], 'dummy');
if (!fs.existsSync(mockImages[2])) fs.writeFileSync(mockImages[2], 'dummy');

// Using a real small wav file would be better, but let's try to see if we can generate one using ttsService first
// Or just creating a dummy file might fail ffprobe.
// Let's use ttsService to generate a real audio file first.
const { generateAudio } = require('./services/ttsService');

async function runTest() {
    try {
        console.log("Generating audio...");
        await generateAudio("This is a test audio for video stitching debugging.", mockAudio);

        console.log("Creating video...");
        // We need real images for ffmpeg or it might fail? 
        // ffmpeg can handle valid image files. "dummy" text file won't work as an image.
        // We need at least one valid image.
        // Let's skip the video creation actual execution if we don't have images,
        // BUT we want to test ffprobe on the audio.

        // Let's just run ffprobe on the audio manually or call a subset of logic.
        // Actually, createVideo calls ffprobe first.

        // If we don't have real images, ffmpeg will fail at the concat step, but we should see the Logs for duration first!
        await createVideo(mockImages, mockAudio, outputVideo);

    } catch (e) {
        console.error("Test Error (Expected if images are invalid):", e);
    }
}

runTest();
