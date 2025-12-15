const express = require('express');
const cors = require('cors');
const youtubedl = require('youtube-dl-exec');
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

// Helper function to detect platform
function detectPlatform(url) {
  if (url.includes('youtube.com') || url.includes('youtu.be')) return 'youtube';
  if (url.includes('instagram.com') || url.includes('instagr.am')) return 'instagram';
  if (url.includes('facebook.com') || url.includes('fb.watch')) return 'facebook';
  if (url.includes('twitter.com') || url.includes('x.com')) return 'twitter';
  if (url.includes('reddit.com')) return 'reddit';
  if (url.includes('linkedin.com')) return 'linkedin';
  if (url.includes('tiktok.com')) return 'tiktok';
  return 'generic';
}

// Get video formats
app.post('/api/formats', async (req, res) => {
  try {
    const { url } = req.body;

    if (!url) {
      return res.status(400).json({ error: 'URL is required' });
    }

    const platform = detectPlatform(url);
    console.log(`Detected platform: ${platform} for URL: ${url}`);

    // Use YouTube-specific handler for better quality
    if (platform === 'youtube') {
      return await handleYouTubeFormats(url, res);
    } else {
      return await handleGenericFormats(url, res);
    }

  } catch (error) {
    console.error('Format fetch error:', error);
    res.status(500).json({ 
      error: 'Failed to fetch formats',
      message: error.message 
    });
  }
});

// YouTube-specific format handler - Using yt-dlp for reliability
async function handleYouTubeFormats(url, res) {
  try {
    console.log(`Fetching YouTube formats for: ${url}`);

    // Use yt-dlp which handles YouTube's anti-bot measures
    const info = await youtubedl(url, {
      dumpSingleJson: true,
      noCheckCertificates: true,
      noWarnings: true,
      preferFreeFormats: true,
      addHeader: [
        'referer:youtube.com',
        'user-agent:Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      ]
    });
    
    // Extract ALL formats (yt-dlp provides comprehensive format list)
    const formats = info.formats || [];
    
    const allFormats = formats
      .filter(f => f.vcodec !== 'none' || f.acodec !== 'none')
      .map(f => ({
        itag: f.format_id,
        quality: f.format_note || (f.height ? `${f.height}p` : (f.acodec !== 'none' && f.vcodec === 'none' ? 'Audio Only' : 'Unknown')),
        format: f.ext || 'mp4',
        hasVideo: f.vcodec !== 'none',
        hasAudio: f.acodec !== 'none',
        filesize: f.filesize || f.filesize_approx || null,
        filesizeText: (f.filesize || f.filesize_approx)
          ? formatBytes(f.filesize || f.filesize_approx)
          : 'Unknown size',
        mimeType: `video/${f.ext || 'mp4'}`,
        bitrate: f.tbr,
        fps: f.fps,
        type: (f.vcodec !== 'none' && f.acodec !== 'none') ? 'video+audio' : 
              (f.vcodec !== 'none') ? 'video-only' : 'audio'
      }));

    // Prioritize formats with both video and audio
    const videoWithAudio = allFormats.filter(f => f.hasVideo && f.hasAudio);
    const videoOnly = allFormats.filter(f => f.hasVideo && !f.hasAudio);
    const audioOnly = allFormats.filter(f => f.hasAudio && !f.hasVideo);

    // Show combined formats if available, otherwise show video-only
    const videoFormats = videoWithAudio.length > 0 ? videoWithAudio : videoOnly;
    const audioFormats = audioOnly;

    // Get unique quality labels sorted by resolution
    const uniqueQualities = [...new Set(videoFormats.map(f => f.quality))]
      .filter(q => q !== 'Unknown' && q !== 'Audio Only')
      .sort((a, b) => {
        const getHeight = (q) => parseInt(q.match(/\d+/)?.[0] || 0);
        return getHeight(b) - getHeight(a);
      });

    console.log(`Found ${videoFormats.length} video formats, ${audioFormats.length} audio formats`);
    console.log(`Available qualities: ${uniqueQualities.join(', ')}`);

    res.json({
      success: true,
      title: info.title || 'Unknown Title',
      thumbnail: info.thumbnail || info.thumbnails?.[0]?.url || '',
      duration: info.duration || 0,
      author: info.uploader || info.channel || 'Unknown',
      formats: {
        video: videoFormats,
        audio: audioFormats,
        qualities: uniqueQualities
      }
    });

  } catch (error) {
    console.error('YouTube format fetch error:', error);
    res.status(500).json({ 
      error: 'Failed to fetch YouTube formats',
      message: error.message 
    });
  }
}

// Generic format handler for other platforms (Instagram, Facebook, etc.)
async function handleGenericFormats(url, res) {
  try {
    // Use yt-dlp for universal support
    const info = await youtubedl(url, {
      dumpSingleJson: true,
      noCheckCertificates: true,
      noWarnings: true,
      preferFreeFormats: true,
      addHeader: [
        'referer:youtube.com',
        'user-agent:Mozilla/5.0'
      ]
    });

    // Extract formats from yt-dlp response
    const formats = info.formats || [];
    
    const processedFormats = formats
      .filter(f => f.vcodec !== 'none' || f.acodec !== 'none')
      .map(f => ({
        itag: f.format_id,
        quality: f.format_note || f.height ? `${f.height}p` : 'Unknown',
        format: f.ext || 'mp4',
        hasVideo: f.vcodec !== 'none',
        hasAudio: f.acodec !== 'none',
        filesize: f.filesize || f.filesize_approx || null,
        filesizeText: f.filesize || f.filesize_approx 
          ? formatBytes(f.filesize || f.filesize_approx)
          : 'Unknown size',
        mimeType: `video/${f.ext || 'mp4'}`,
        bitrate: f.tbr,
        type: (f.vcodec !== 'none' && f.acodec !== 'none') ? 'video+audio' : 
              (f.vcodec !== 'none') ? 'video-only' : 'audio'
      }));

    const videoWithAudio = processedFormats.filter(f => f.hasVideo && f.hasAudio);
    const videoOnly = processedFormats.filter(f => f.hasVideo && !f.hasAudio);
    const audioOnly = processedFormats.filter(f => f.hasAudio && !f.hasVideo);

    const videoFormats = videoWithAudio.length > 0 ? videoWithAudio : videoOnly;
    const audioFormats = audioOnly;

    const uniqueQualities = [...new Set(videoFormats.map(f => f.quality))]
      .filter(q => q !== 'Unknown' && q !== 'Audio Only')
      .sort((a, b) => {
        const getHeight = (q) => parseInt(q.match(/\d+/)?.[0] || 0);
        return getHeight(b) - getHeight(a);
      });

    res.json({
      success: true,
      title: info.title || 'Unknown Title',
      thumbnail: info.thumbnail || info.thumbnails?.[0]?.url || '',
      duration: info.duration || 0,
      author: info.uploader || info.channel || 'Unknown',
      formats: {
        video: videoFormats,
        audio: audioFormats,
        qualities: uniqueQualities
      }
    });

  } catch (error) {
    console.error('Generic format fetch error:', error);
    res.status(500).json({ 
      error: 'Failed to fetch video formats',
      message: 'This platform may not be supported or the video is private/restricted. Try a different URL.'
    });
  }
}

// Download video
app.get('/api/download', async (req, res) => {
  try {
    const { url, itag } = req.query;

    if (!url) {
      return res.status(400).json({ error: 'URL is required' });
    }

    const platform = detectPlatform(url);

    // Use YouTube-specific downloader
    if (platform === 'youtube') {
      return await handleYouTubeDownload(url, itag, res);
    } else {
      return await handleGenericDownload(url, itag, res);
    }

  } catch (error) {
    console.error('Download error:', error);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Download failed', message: error.message });
    }
  }
});

// YouTube download handler - STEALTH MODE: Direct binary execution
async function handleYouTubeDownload(url, itag, res) {
  try {
    console.log(`YouTube download request - URL: ${url}, itag: ${itag}`);
    
    // Get video info first
    const info = await youtubedl(url, {
      dumpSingleJson: true,
      noCheckCertificates: true,
      noWarnings: true
    });

    const title = sanitizeFilename(info.title || 'download');
    const ext = info.ext || 'mp4';
    const filename = `${title}.${ext}`;

    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Type', `video/${ext}`);

    console.log(`Downloading: ${title}`);
    console.log(`Format itag: ${itag || 'best'}`);

    // STEALTH: Direct spawn with yt-dlp binary
    const { spawn } = require('child_process');
    const path = require('path');
    
    // Use yt-dlp from node_modules
    const ytdlpBinary = path.join(__dirname, 'node_modules', 'youtube-dl-exec', 'bin', process.platform === 'win32' ? 'yt-dlp.exe' : 'yt-dlp');
    
    const format = itag || 'best[ext=mp4]/best';
    
    const args = [
      '-f', format,
      '--no-check-certificates',
      '--no-warnings',
      '--no-playlist',
      '--socket-timeout', '30',
      '-o', '-',  // Output to stdout
      url
    ];

    console.log(`Spawning: ${ytdlpBinary} with args:`, args);

    const downloadProcess = spawn(ytdlpBinary, args, {
      stdio: ['ignore', 'pipe', 'pipe']
    });

    downloadProcess.stdout.pipe(res);

    downloadProcess.stderr.on('data', (data) => {
      const msg = data.toString().trim();
      if (!msg.includes('[download]')) {
        console.log(`yt-dlp: ${msg}`);
      }
    });

    downloadProcess.on('error', (error) => {
      console.error('yt-dlp process error:', error);
      if (!res.headersSent) {
        res.status(500).json({ error: 'Download failed', message: error.message });
      }
    });

    downloadProcess.on('close', (code) => {
      if (code !== 0 && code !== null) {
        console.error(`yt-dlp process exited with code ${code}`);
      } else {
        console.log('Download completed successfully');
      }
    });

  } catch (error) {
    console.error('YouTube download error:', error);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Download failed', message: error.message });
    }
  }
}

// Generic download handler - STEALTH MODE
async function handleGenericDownload(url, itag, res) {
  try {
    console.log(`Generic download request - URL: ${url}, itag: ${itag}`);
    
    // Use yt-dlp to download
    const info = await youtubedl(url, {
      dumpSingleJson: true,
      noCheckCertificates: true,
      noWarnings: true
    });

    const title = sanitizeFilename(info.title || 'download');
    const ext = info.ext || 'mp4';
    const filename = `${title}.${ext}`;

    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Type', `video/${ext}`);

    console.log(`Downloading: ${title} from ${url}`);

    // STEALTH: Direct binary execution
    const { spawn } = require('child_process');
    const path = require('path');
    
    const ytdlpBinary = path.join(__dirname, 'node_modules', 'youtube-dl-exec', 'bin', process.platform === 'win32' ? 'yt-dlp.exe' : 'yt-dlp');
    const format = itag || 'best[ext=mp4]/best';
    
    const args = [
      '-f', format,
      '--no-check-certificates',
      '--no-warnings',
      '--no-playlist',
      '-o', '-',
      url
    ];

    const downloadProcess = spawn(ytdlpBinary, args, {
      stdio: ['ignore', 'pipe', 'pipe']
    });
    
    downloadProcess.stdout.pipe(res);

    downloadProcess.stderr.on('data', (data) => {
      const msg = data.toString().trim();
      if (!msg.includes('[download]')) {
        console.log(`yt-dlp: ${msg}`);
      }
    });

    downloadProcess.on('error', (error) => {
      console.error('Generic download error:', error);
      if (!res.headersSent) {
        res.status(500).json({ error: 'Download failed', message: error.message });
      }
    });

    downloadProcess.on('close', (code) => {
      if (code !== 0 && code !== null) {
        console.error(`yt-dlp process exited with code ${code}`);
      } else {
        console.log('Download completed successfully');
      }
    });

  } catch (error) {
    console.error('Generic download error:', error);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Download failed', message: error.message });
    }
  }
}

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
