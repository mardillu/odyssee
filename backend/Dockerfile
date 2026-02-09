# Use official lightweight Node.js image
FROM node:20-slim

# Install system dependencies (FFmpeg is required)
RUN apt-get update && apt-get install -y ffmpeg && rm -rf /var/lib/apt/lists/*

# Set working directory
WORKDIR /app

# Copy package files first for caching
COPY package.json package-lock.json ./

# Install dependencies
RUN npm ci --only=production

# Copy app source
COPY . .

# Environment variables
ENV NODE_ENV=production
ENV PORT=8080
ENV UPLOAD_DIR=/tmp

# Expose port
EXPOSE 8080

# Start command
CMD ["node", "server.js"]
