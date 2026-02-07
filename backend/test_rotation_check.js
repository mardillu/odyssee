const { createVideo } = require('./services/videoService');
const fs = require('fs');
const path = require('path');
const exifParser = require('exif-parser');

const uploadDir = path.join(__dirname, 'uploads');

async function testRotationDetection() {
    const files = fs.readdirSync(uploadDir).filter(f => f.match(/\.(jpg|jpeg|png)$/i)).slice(0, 5); // Test first 5

    console.log("Checking Rotation Detection Logic:");

    for (const file of files) {
        const filePath = path.join(uploadDir, file);
        try {
            const buffer = fs.readFileSync(filePath);
            const parser = exifParser.create(buffer);
            const result = parser.parse();
            console.log(`File: ${file} -> Orientation: ${result.tags.Orientation} (6=Right/90CW, 3=180, 8=Left/270CW)`);
        } catch (e) {
            console.log(`File: ${file} -> Error: ${e.message}`);
        }
    }
}

testRotationDetection();
