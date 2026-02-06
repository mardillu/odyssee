const ffmpeg = require('fluent-ffmpeg');
const path = require('path');
const fs = require('fs');

// Stitch images and audio into a video
async function createVideo(imagePaths, audioPath, outputPath) {
    console.log('Starting video creation...');
    return new Promise((resolve, reject) => {
        // 1. Get Audio Duration
        ffmpeg.ffprobe(audioPath, (err, metadata) => {
            if (err) {
                console.error('FFprobe Error:', err);
                return reject(err);
            }

            const audioDuration = metadata.format.duration;
            console.log(`Audio duration: ${audioDuration}s`);
            const imageDuration = audioDuration / imagePaths.length;

            // 2. Create Video
            // Use complex filter to concat images with specific durations
            // Easier approach: Create a temporary concat file

            const listFileName = `concat-list-${Date.now()}.txt`;
            const listFilePath = path.join(__dirname, '../uploads', listFileName);

            let fileContent = '';
            imagePaths.forEach(img => {
                // escape path if needed
                fileContent += `file '${path.resolve(img)}'\n`;
                fileContent += `duration ${imageDuration}\n`;
            });
            // Repeat last image to prevent cut off (ffmpeg quirk)
            if (imagePaths.length > 0) {
                fileContent += `file '${path.resolve(imagePaths[imagePaths.length - 1])}'\n`;
            }

            fs.writeFileSync(listFilePath, fileContent);
            console.log(`Created concat file: ${listFilePath}`);

            ffmpeg()
                .input(listFilePath)
                .inputOptions(['-f concat', '-safe 0'])
                .input(audioPath)
                .outputOptions([
                    '-c:v libx264',
                    '-pix_fmt yuv420p', // For compatibility
                    '-shortest', // Stop when shortest input ends (audio or video)
                    '-preset ultrafast' // Speed up encoding for testing
                ])
                .save(outputPath)
                .on('start', (cmd) => {
                    console.log('FFmpeg spawned:', cmd);
                })
                .on('end', () => {
                    console.log('Video creation finished:', outputPath);
                    // Cleanup
                    try { fs.unlinkSync(listFilePath); } catch (e) { }
                    resolve(outputPath);
                })
                .on('error', (e) => {
                    console.error('FFmpeg Error:', e);
                    reject(e);
                });
        });
    });
}

module.exports = { createVideo };
