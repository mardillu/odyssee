const ffmpeg = require('fluent-ffmpeg');
const path = require('path');
const fs = require('fs');
const exifParser = require('exif-parser');

// Helper to get image metadata (rotation) via exif-parser
function getImageOrientation(filePath) {
    try {
        const buffer = fs.readFileSync(filePath);
        const parser = exifParser.create(buffer);
        const result = parser.parse();
        return result.tags.Orientation; // 1=Normal, 3=180, 6=90CW, 8=270CW
    } catch (e) {
        // console.warn(`EXIF parse failed for ${filePath}:`, e.message);
        return null;
    }
}

// Stitch images and audio into a video
async function createVideo(imagePaths, audioPath, outputPath) {
    console.log('Starting video creation with Ken Burns and Transitions...');
    return new Promise(async (resolve, reject) => {
        try {
            // 1. Get Audio Duration
            const audioMetadata = await new Promise((res, rej) => {
                ffmpeg.ffprobe(audioPath, (err, data) => err ? rej(err) : res(data));
            });
            const audioDuration = audioMetadata.format.duration;

            if (!audioDuration || isNaN(audioDuration)) throw new Error("Invalid audio duration");
            console.log(`Audio Duration: ${audioDuration}s`);

            const numImages = imagePaths.length;
            const transitionDuration = 1.0; // 1 second overlap

            // Calculate base display time per image
            // Total Video Time = (N * DisplayTime) - ((N-1) * TransitionTime)
            // We want Total Video Time ~= Audio Duration.
            // AudioDuration = N*D - (N-1)*T
            // AudioDuration + (N-1)*T = N*D
            // D = (AudioDuration + (N-1)*T) / N

            const rawDisplayDuration = (audioDuration + (numImages - 1) * transitionDuration) / numImages;
            // Ensure minimum duration (ffmpeg xfade fails if duration < transition)
            const displayDuration = Math.max(rawDisplayDuration, transitionDuration + 0.5);

            console.log(`DEBUG: Display Duration per Image: ${displayDuration}s (incl. ${transitionDuration}s transition)`);

            const command = ffmpeg();

            // Image Inputs
            for (let i = 0; i < numImages; i++) {
                // Loop each image for enough time
                command.input(imagePaths[i])
                    .inputOptions([`-loop 1`, `-t ${displayDuration}`, `-noautorotate`]);
            }
            // Audio Input
            command.input(audioPath);

            const complexFilter = [];
            const streamNames = [];

            // Phase 1: Prepare each Image (Rotate -> Scale/Pad -> ZoomPan)
            for (let i = 0; i < numImages; i++) {
                const orientation = getImageOrientation(imagePaths[i]);
                let rotateFilter = '';
                if (orientation === 6) rotateFilter = ',transpose=1';
                else if (orientation === 3) rotateFilter = ',hflip,vflip';
                else if (orientation === 8) rotateFilter = ',transpose=2';

                // Ken Burns Effect: Zoom in approx 15% over the duration
                // s=1280x720: Size of the box zoompan crops from
                // z='min(zoom+0.0005,1.15)': Zoom increment per frame. 
                // d: Duration in frames. assumed 25fps.
                // x,y: Center of zoom. 'iw/2-(iw/zoom/2)' keeps it centered.

                // Note: zoompan requires input to be scaled/padded closely or it jitters.
                // Safest to scale input to HD first? No, zoompan on high-res input is better quality.
                // But we must fix AR first.
                // Let's do: [in] -> Rotate -> Scale(HD, fit) -> Pad(HD) -> Zoompan -> [out]
                // This ensures zoompan operates on a consistent 1280x720 frame.

                const frameCount = Math.ceil(displayDuration * 25);
                const zoomExpr = `min(zoom+0.0005,1.15)`; // Gentle zoom (15% max)

                // Step 1: Normalize to HD (with black bars if needed)
                const preScaleName = `pre${i}`;
                complexFilter.push({
                    filter: `null${rotateFilter},scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2,setsar=1`,
                    inputs: `${i}:v`,
                    outputs: preScaleName
                });

                // Step 2: Apply ZoomPan (Ken Burns)
                const zoomName = `v${i}`;
                complexFilter.push({
                    filter: `zoompan=z='${zoomExpr}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${frameCount}:s=1280x720:fps=25`,
                    inputs: preScaleName,
                    outputs: zoomName
                });

                streamNames.push(zoomName);
            }

            // Phase 2: Chain Xfades
            // If only 1 image, just map v0.
            let finalVideo = streamNames[0];

            if (numImages > 1) {
                for (let i = 0; i < numImages - 1; i++) {
                    const nextStream = streamNames[i + 1];
                    const outStream = `m${i}`;

                    // Offset calculation
                    // Start of fade = (i+1) * (displayDuration - transitionDuration)?? 
                    // No. 
                    // Clip 0 ends at D.
                    // Clip 1 starts at Offset.
                    // Overlap is T.
                    // Offset = D - T.
                    // For the Nth transition:
                    // Offset = (i+1) * (displayDuration - transitionDuration)

                    const offset = (i + 1) * (displayDuration - transitionDuration);

                    // console.log(`Transition ${i}: Offset ${offset}`);

                    complexFilter.push({
                        filter: `xfade=transition=fade:duration=${transitionDuration}:offset=${offset}`,
                        inputs: [finalVideo, nextStream],
                        outputs: outStream
                    });

                    finalVideo = outStream;
                }
            }

            command
                .complexFilter(complexFilter, finalVideo) // Map final stream
                .outputOptions([
                    `-map ${numImages}:a`,
                    '-c:v libx264',
                    '-pix_fmt yuv420p',
                    '-shortest',
                    '-preset ultrafast',
                    '-map_metadata -1',
                    '-metadata:s:v:0 rotate=0'
                ])
                .save(outputPath)
                .on('end', () => {
                    console.log('Video creation finished:', outputPath);
                    resolve(outputPath);
                })
                .on('error', (e) => {
                    console.error('FFmpeg Error:', e);
                    reject(e);
                });

        } catch (e) {
            console.error('Video creation failed:', e);
            reject(e);
        }
    });
}

module.exports = { createVideo };
