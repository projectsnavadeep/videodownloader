const express = require('express');
const cors = require('cors');
const ytdl = require('@distube/ytdl-core');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'UltraGrab API is running' });
});

// Get video formats
app.post('/api/formats', async (req, res) => {
  try {
    const { url } = req.body;

    if (!url) {
      return res.status(400).json({ error: 'URL is required' });
    }

    // Validate URL
    if (!ytdl.validateURL(url)) {
      return res.status(400).json({ 
        error: 'Invalid or unsupported URL',
        message: 'Currently supports YouTube videos. More platforms coming soon.'
      });
    }

    // Get video info
    const info = await ytdl.getInfo(url);
    
    // Extract formats
    const formats = info.formats
      .filter(format => {
        // Filter out formats without video or audio
        return format.hasVideo || format.hasAudio;
      })
      .map(format => ({
        itag: format.itag,
        quality: format.qualityLabel || (format.hasAudio && !format.hasVideo ? 'Audio Only' : 'Unknown'),
        format: format.container || 'mp4',
        hasVideo: format.hasVideo,
        hasAudio: format.hasAudio,
        filesize: format.contentLength ? parseInt(format.contentLength) : null,
        filesizeText: format.contentLength 
          ? formatBytes(parseInt(format.contentLength))
          : 'Unknown size',
        mimeType: format.mimeType,
        type: format.hasVideo && format.hasAudio ? 'video+audio' : 
              format.hasVideo ? 'video' : 'audio'
      }));

    // Group formats
    const videoFormats = formats.filter(f => f.hasVideo && f.hasAudio);
    const audioFormats = formats.filter(f => f.hasAudio && !f.hasVideo);

    // Get best quality options
    const uniqueQualities = [...new Set(videoFormats.map(f => f.quality))]
      .filter(q => q !== 'Unknown')
      .sort((a, b) => {
        const getHeight = (q) => parseInt(q.match(/\d+/)?.[0] || 0);
        return getHeight(b) - getHeight(a);
      });

    res.json({
      success: true,
      title: info.videoDetails.title,
      thumbnail: info.videoDetails.thumbnails?.[0]?.url,
      duration: info.videoDetails.lengthSeconds,
      author: info.videoDetails.author?.name,
      formats: {
        video: videoFormats,
        audio: audioFormats,
        qualities: uniqueQualities
      }
    });

  } catch (error) {
    console.error('Format fetch error:', error);
    res.status(500).json({ 
      error: 'Failed to fetch formats',
      message: error.message 
    });
  }
});

// Download video
app.get('/api/download', async (req, res) => {
  try {
    const { url, itag } = req.query;

    if (!url) {
      return res.status(400).json({ error: 'URL is required' });
    }

    if (!ytdl.validateURL(url)) {
      return res.status(400).json({ error: 'Invalid YouTube URL' });
    }

    // Get video info for filename
    const info = await ytdl.getInfo(url);
    const title = sanitizeFilename(info.videoDetails.title);
    
    // Find selected format
    const selectedFormat = itag 
      ? info.formats.find(f => f.itag == itag)
      : null;

    const extension = selectedFormat?.container || 'mp4';
    const filename = `${title}.${extension}`;

    // Set headers for download
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Type', selectedFormat?.mimeType || 'video/mp4');

    // Stream the video
    const downloadOptions = itag ? { quality: itag } : { quality: 'highest' };
    
    ytdl(url, downloadOptions)
      .pipe(res)
      .on('error', (error) => {
        console.error('Download stream error:', error);
        if (!res.headersSent) {
          res.status(500).json({ error: 'Download failed', message: error.message });
        }
      });

  } catch (error) {
    console.error('Download error:', error);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Download failed', message: error.message });
    }
  }
});

// Utility functions
function formatBytes(bytes) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
}

function sanitizeFilename(filename) {
  return filename
    .replace(/[/\\?%*:|"<>]/g, '-')
    .replace(/\s+/g, '_')
    .substring(0, 200);
}

// Start server
app.listen(PORT, () => {
  console.log(`🚀 UltraGrab Server running on http://localhost:${PORT}`);
  console.log(`📡 API endpoint: http://localhost:${PORT}/api`);
});
