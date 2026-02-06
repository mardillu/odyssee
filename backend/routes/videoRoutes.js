const express = require('express');
const router = express.Router();
const videoService = require('../services/videoService');
const path = require('path');

router.post('/', async (req, res) => {
    try {
        const { imagePaths, audioPath } = req.body;

        if (!imagePaths || !Array.isArray(imagePaths) || imagePaths.length === 0) {
            return res.status(400).json({ error: 'imagePaths is required' });
        }
        if (!audioPath) {
            return res.status(400).json({ error: 'audioPath is required' });
        }

        const filename = `vacation-story-${Date.now()}.mp4`;
        const outputPath = path.join(__dirname, '../uploads', filename);

        // Resolve absolute paths if they are relative to uploads
        // Assuming client sends paths like "uploads/..." or absolute
        // We'll map them to absolute
        const absoluteImagePaths = imagePaths.map(p => path.resolve(p)); // Adjust based on how paths are stored
        const absoluteAudioPath = path.resolve(audioPath);

        await videoService.createVideo(absoluteImagePaths, absoluteAudioPath, outputPath);

        res.json({
            videoUrl: `/uploads/${filename}`
        });
    } catch (error) {
        console.error("Video Gen Error:", error);
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
