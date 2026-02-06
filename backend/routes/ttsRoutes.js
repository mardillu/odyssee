const express = require('express');
const router = express.Router();
const ttsService = require('../services/ttsService');
const path = require('path');

router.post('/', async (req, res) => {
    try {
        const { text } = req.body;
        if (!text) return res.status(400).json({ error: 'Text is required' });

        const filename = `speech-${Date.now()}.mp3`;
        const outputPath = path.join(__dirname, '../uploads', filename);

        await ttsService.generateAudio(text, outputPath);

        res.json({
            audioUrl: `/uploads/${filename}`,
            audioPath: outputPath // Returning internal path for ffmpeg later
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
