const ffmpeg = require('fluent-ffmpeg');
const fs = require('fs');
const path = require('path');

const uploadDir = path.join(__dirname, 'uploads');

async function debugMetadata() {
    const files = fs.readdirSync(uploadDir).filter(f => f.match(/\.(jpg|jpeg|png)$/i));

    console.log(`Found ${files.length} images.`);

    // Just pick the first few to inspect deeply
    const sampleFiles = files.slice(0, 3);

    for (const file of sampleFiles) {
        const filePath = path.join(uploadDir, file);
        await new Promise((resolve) => {
            ffmpeg.ffprobe(filePath, (err, metadata) => {
                if (err) {
                    console.error(`Error probing ${file}:`, err);
                    resolve();
                    return;
                }

                console.log(`\n=== FULL METADATA FOR: ${file} ===`);
                console.log(JSON.stringify(metadata, null, 2));
                resolve();
            });
        });
    }
}

debugMetadata();
