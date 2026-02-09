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

        const uploadDir = process.env.UPLOAD_DIR || 'uploads';

        // Resolve absolute paths. If p includes the uploadDir (e.g. '/tmp/foo.jpg'), resolve it.
        // If it's relative (e.g. 'uploads/foo.jpg'), join with root.

        const absoluteImagePaths = imagePaths.map(p => {
            if (path.isAbsolute(p)) return p;
            return path.resolve(p); // If strictly relative to CWD
        });
        const absoluteAudioPath = path.isAbsolute(audioPath) ? audioPath : path.resolve(audioPath);

        const filename = `vacation-story-${Date.now()}.mp4`;
        const outputPath = path.join(path.isAbsolute(uploadDir) ? uploadDir : path.resolve(uploadDir), filename);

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
