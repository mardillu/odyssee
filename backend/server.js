const express = require('express');
const cors = require('cors');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
const uploadDir = process.env.UPLOAD_DIR || 'uploads';
app.use('/uploads', express.static(path.isAbsolute(uploadDir) ? uploadDir : path.join(__dirname, uploadDir)));

// Routes
const uploadRoutes = require('./routes/uploadRoutes');
const analyzeRoutes = require('./routes/analyzeRoutes');
const ttsRoutes = require('./routes/ttsRoutes');
const videoRoutes = require('./routes/videoRoutes'); // Add this

app.use('/api/upload', uploadRoutes);
app.use('/api/analyze', analyzeRoutes);
app.use('/api/tts', ttsRoutes);
app.use('/api/video', videoRoutes); // Add this

app.get('/', (req, res) => {
    res.send('AI Vacation Video App Backend is running');
});

// Start Server
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
