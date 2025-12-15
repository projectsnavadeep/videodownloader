# ⚡ UltraGrab - Universal Video & Audio Downloader

A super-fast, single-click universal video downloader that supports multiple platforms including YouTube, Instagram, Facebook, LinkedIn, Reddit, Twitter/X, and more.

## ✨ Features

- **Zero Friction**: No login, no signup, no ads, no watermarks
- **Multi-Platform Support**: YouTube (primary), Instagram, Facebook, LinkedIn, Reddit, Twitter/X
- **Quality Selection**: Dynamic format detection (4K, 2K, 1080p, 720p, 480p, 360p)
- **Audio Extraction**: Download audio-only formats (MP3/M4A)
- **Mobile Optimized**: Works seamlessly on desktop and mobile browsers
- **Fast Downloads**: Streaming-based architecture for optimal performance
- **Clean UI**: Minimal, modern interface with dark theme

## 🚀 Quick Start

### Prerequisites

- Node.js (v14 or higher)
- npm or yarn

### Installation

1. Clone the repository:
```bash
git clone git@github.com:projectsnavadeep/videodownloader.git
cd videodownloader
```

2. Install dependencies:
```bash
npm install
```

3. Start the server:
```bash
npm start
```

4. Open your browser and navigate to:
```
http://localhost:3000
```

## 📖 Usage

1. **Paste a video URL** into the input field
2. Click **"Fetch Formats"** to load available quality options
3. **Select your preferred quality** from the list
4. Click **"Download"** to start downloading instantly

### Supported Platforms

| Platform | Status | Notes |
|----------|--------|-------|
| YouTube | ✅ Fully Supported | All formats and qualities |
| Instagram | 🔄 Coming Soon | Via universal handler |
| Facebook | 🔄 Coming Soon | Via universal handler |
| LinkedIn | 🔄 Coming Soon | Via universal handler |
| Reddit | 🔄 Coming Soon | Via universal handler |
| Twitter/X | 🔄 Coming Soon | Via universal handler |

## 🛠 Tech Stack

- **Frontend**: HTML5, CSS3, Vanilla JavaScript
- **Backend**: Node.js, Express
- **Download Engine**: @distube/ytdl-core (YouTube), yt-dlp (universal fallback)
- **Architecture**: RESTful API with streaming responses

## 📁 Project Structure

```
video-downloader/
├── public/
│   ├── index.html      # Main UI
│   ├── styles.css      # Responsive styles
│   └── app.js          # Frontend logic
├── server.js           # Express server & API
├── package.json        # Dependencies
└── README.md           # Documentation
```

## 🔌 API Endpoints

### POST `/api/formats`
Fetch available video formats and qualities

**Request:**
```json
{
  "url": "https://youtube.com/watch?v=..."
}
```

**Response:**
```json
{
  "success": true,
  "title": "Video Title",
  "thumbnail": "https://...",
  "duration": 180,
  "author": "Channel Name",
  "formats": {
    "video": [...],
    "audio": [...],
    "qualities": ["1080p", "720p", "480p"]
  }
}
```

### GET `/api/download`
Download video in selected format

**Query Parameters:**
- `url`: Video URL (required)
- `itag`: Format ID (optional, defaults to highest quality)

## 🎨 UI Features

- **Responsive Design**: Optimized for all screen sizes
- **Dark Theme**: Easy on the eyes
- **Real-time Validation**: Instant URL checking
- **Progress Indicators**: Visual feedback during operations
- **Error Handling**: Clear, user-friendly error messages

## ⚡ Performance

- **Streaming Downloads**: No memory buffering of large files
- **Minimal Latency**: Fast format detection
- **Optimized for Low-end Devices**: Lightweight client-side code
- **Mobile Browser Compatible**: Works on Chrome, Safari, Firefox mobile

## 🔒 Privacy & Security

- **No Data Collection**: We don't store or track user data
- **No Login Required**: Completely anonymous usage
- **Client-side First**: Minimal server-side processing
- **Secure URLs**: Input validation and sanitization

## 🐛 Error Handling

The app gracefully handles:
- Invalid URLs
- Unsupported platforms
- Private/restricted videos
- Rate limits
- Network failures

## 📝 Development

### Run in Development Mode
```bash
npm run dev
```

### Environment Variables
```bash
PORT=3000  # Default port (optional)
```

## 🤝 Contributing

Contributions are welcome! Please feel free to submit pull requests.

## 📄 License

ISC License

## 🙏 Acknowledgments

- Built with [@distube/ytdl-core](https://github.com/distubejs/ytdl-core)
- Inspired by the need for a clean, ad-free video downloader

## ⚠️ Disclaimer

This tool is for educational purposes only. Please respect copyright laws and terms of service of the platforms you download from. Always ensure you have the right to download and use the content.

---

**Made with ⚡ by the UltraGrab Team**
=======
# videodownloader
>>>>>>> 507266ed5d007fa583ce01208f0e254d88177124
