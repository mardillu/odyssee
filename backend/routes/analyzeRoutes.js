const express = require('express');
const router = express.Router();
const aiService = require('../services/aiService');
const path = require('path');

// Analyze images and generate story
// Body: { filePaths: string[] } (Paths relative to project root, e.g., 'uploads/...')
router.post('/', async (req, res) => {
    try {
        const { filePaths } = req.body;

        if (!filePaths || !Array.isArray(filePaths) || filePaths.length === 0) {
            return res.status(400).json({ error: 'Invalid or empty filePaths provided' });
        }

        // Fix paths to be absolute for fs.readFileSync in service, or relative to cwd
        // Service uses fs.readFileSync(path), so relative to CWD (project root) works if passed correctly.
        // Incoming filePaths are like "/uploads/filename.jpg" (from upload response) -> remove leading slash if needed
        const distinctPaths = filePaths.map(p => p.startsWith('/') ? p.substring(1) : p);

        const descriptions = await aiService.analyzeImages(distinctPaths);

        const storyData = await aiService.generateStory(descriptions);

        res.json({
            descriptions,
            story: storyData
        });

    } catch (error) {
        console.error('Analysis error:', error);
        require('fs').writeFileSync('error.log', `Analysis Error: ${error.message}\nStack: ${error.stack}\n`);
        res.status(500).json({ error: 'Failed to process images' });
    }
});

// Regenerate Story
// Body: { descriptions: Array<Object> } (Array of image description objects)
router.post('/regenerate', async (req, res) => {
    try {
        const { descriptions } = req.body;

        if (!descriptions || !Array.isArray(descriptions) || descriptions.length === 0) {
            return res.status(400).json({ error: 'Invalid or empty descriptions provided' });
        }
        // descriptions array now contains user-edited metadata
        const story = await aiService.generateStory(descriptions);
        res.json({ story });
    } catch (error) {
        console.error('Regeneration error:', error);
        require('fs').writeFileSync('error.log', `Regeneration Error: ${error.message}\nStack: ${error.stack}\n`);
        res.status(500).json({ error: 'Failed to regenerate story' });
    }
});

module.exports = router;
