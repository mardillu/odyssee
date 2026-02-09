# Odyssee

## Inspiration
I wanted to solve the problem of "digital hoarding"—thousands of vacation photos sitting in our camera rolls, never seen again. The goal was to build an app that doesn't just store photos, but actively tells the story of your trip, turning static images into a cinematic experience without any manual editing effort.

## What I Learned
- **AI as a Creative Director**: I learned how to prompt Gemini not just to "describe an image," but to act as a documentary narrator, weaving individual photo descriptions into a cohesive, chronological narrative.
- **Mobile-First Video Ops**: Stitching high-res video on a mobile timeline is resource-intensive. Offloading this to a Node.js backend using FFmpeg was a key architectural decision that balanced performance with capability.
- **The "Uncanny Valley" of Automation**: Automation is great, but it needs a human touch. Adding features like the "Ken Burns" effect and "Instagram-style" blurred backgrounds turned a robotic slideshow into something that feels emotional and premium.

## How I Built It
The project is a full-stack mobile application:
- **Frontend**: **React Native (Expo)** for a smooth, cross-platform mobile experience. It handles image selection, meaningful user interactions (like editing the story mood), and video playback.
- **Backend API**: **Node.js & Express**. This acts as the heavy lifter.
- **AI Core**: **Google Gemini 3 Pro**. It analyzes image metadata (time, location) and visual content to generate the script.
- **Voice**: **Google Cloud TTS**. Converts the AI script into a natural-sounding voiceover.
- **Video Engine**: **FFmpeg**. This is the heart of the rendering pipeline. It takes the images and audio, applies complex filter chains (zoompan, boxblur, overlay, xfade), and renders the final MP4.
- **Development Partner**: **Google Antigravity**. The agentic AI assistant that pair-programmed the entire application, from architectural design to complex debugging.

## Challenges Faced
1.  **The "Rotation" Rabbit Hole**
    *   *Problem*: Photos taken in portrait mode or upside down would render sideways in the final video.
    *   *Solution*: I had to go deep into EXIF data. `ffprobe` wasn't reliable enough, so I integrated a dedicated `exif-parser` library to read the raw orientation tags. I then built a logic layer to dynamically apply `transpose` and `vflip` filters in FFmpeg before any other processing.

2.  **Making it "Watchable"**
    *   *Problem*: The first version was just hard cuts between static images with black bars. It felt cheap.
    *   *Solution*: I implemented a "split-blur" pipeline. For every image, we split the stream: one copy becomes a blurred, darkened background, and the other sits on top. Then, we apply a synchronized slow zoom to both. Finally, we replaced hard cuts with smooth cross-transitions (`xfade`).

3.  **Permissions & Deprecations** 📱
    *   *Problem*: Saving video to the iOS gallery failed due to deprecated Expo APIs and missing permission keys.
    *   *Solution*: I migrated to `expo-file-system/legacy` and configured the `expo-media-library` plugin to request "Write-Only" access, respecting modern privacy standards while fixing the crash.

## Accomplishments I'm Proud Of
- **Seamless AI Integration**: Integrating Gemini 3 Pro to not just see pixels but understand *context* (e.g., recognizing a sunset as the "end of a journey").
- **Professional Video Output**: Moving beyond simple slideshows to create videos with dynamic motion, smooth transitions, and high-quality voiceovers that feel hand-edited.
- **Resilient Mobile UX**: Handling complex errors—from network timeouts to permission rejections—gracefully, so the user never feels stuck.
- **Deployment**: Successfully containerizing the app with Docker and deploying it to Google Cloud Run for specialized video processing.
- **Responsible AI**: Integrating privacy notices and explainability features to ensure a safe and transparent user experience.

## What's Next for Odyssee
- **Smart Audio Sync**: Aligning the voiceover timing perfectly with specific visual cues in the photos.
- **Background Music**: Adding mood-based AI-generated backing tracks.
- **4K Export**: optimizing the pipeline to handle ultra-high-resolution output.
- **Social Integration**: One-tap posting to Instagram Stories and TikTok.

---

## Install the App (Android)
You can download the latest release APK directly to your Android device from the link below:

👉 [**Download Odyssee APK**](https://drive.google.com/file/d/1UBsnxvRUZT8P1nsknUSyEZRWfQTn0JIU/view?usp=drive_link)

**Instructions:**
1. Click the link above to download the `.apk` file.
2. Open the file on your Android device.
3. If prompted, allow installation from unknown sources.
4. Enjoy!

---

## How to Run Locally

If you want to build or modify the project yourself:

### Prerequisites
- Node.js (v18+)
- FFmpeg (must be installed and in your system PATH)
- Google Gemini API Key

### 1. Backend Setup
The backend handles the AI analysis and video rendering.

```bash
cd backend
npm install

# Create a .env file with your key:
# GEMINI_API_KEY=your_api_key_here
# PORT=3000

npm start
```
*Server runs on http://localhost:3000*

### 2. Frontend Setup
The frontend is built with React Native and Expo.

```bash
cd frontend
npm install
npx expo start
```
*Scan the QR code with the Expo Go app or press 'a' to run on Android Emulator.*
