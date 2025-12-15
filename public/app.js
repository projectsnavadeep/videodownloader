// DOM Elements
const urlInput = document.getElementById('urlInput');
const fetchBtn = document.getElementById('fetchBtn');
const errorMsg = document.getElementById('errorMsg');
const videoInfo = document.getElementById('videoInfo');
const formatSection = document.getElementById('formatSection');
const downloadProgress = document.getElementById('downloadProgress');
const thumbnail = document.getElementById('thumbnail');
const videoTitle = document.getElementById('videoTitle');
const videoAuthor = document.getElementById('videoAuthor');
const videoDuration = document.getElementById('videoDuration');
const videoFormatList = document.getElementById('videoFormatList');
const audioFormatList = document.getElementById('audioFormatList');
const audioFormats = document.getElementById('audioFormats');

// State
let currentUrl = '';
let videoData = null;

// API Base URL
const API_URL = window.location.origin;

// Event Listeners
fetchBtn.addEventListener('click', fetchFormats);
urlInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') fetchFormats();
});

// Clear error on input
urlInput.addEventListener('input', () => {
    hideError();
});

// Main Functions
async function fetchFormats() {
    const url = urlInput.value.trim();
    
    if (!url) {
        showError('Please enter a video URL');
        return;
    }

    if (!isValidUrl(url)) {
        showError('Please enter a valid URL');
        return;
    }

    currentUrl = url;
    setLoading(true);
    hideError();
    hideResults();

    try {
        const response = await fetch(`${API_URL}/api/formats`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ url })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || data.error || 'Failed to fetch formats');
        }

        if (data.success) {
            videoData = data;
            displayVideoInfo(data);
            displayFormats(data);
        } else {
            throw new Error('Invalid response from server');
        }

    } catch (error) {
        console.error('Fetch error:', error);
        showError(error.message || 'Failed to fetch video information. Please check the URL and try again.');
    } finally {
        setLoading(false);
    }
}

function displayVideoInfo(data) {
    thumbnail.src = data.thumbnail || '';
    videoTitle.textContent = data.title || 'Unknown Title';
    videoAuthor.textContent = data.author ? `By ${data.author}` : '';
    videoDuration.textContent = data.duration ? formatDuration(data.duration) : '';
    
    videoInfo.style.display = 'block';
}

function displayFormats(data) {
    // Clear previous formats
    videoFormatList.innerHTML = '';
    audioFormatList.innerHTML = '';

    const { formats } = data;

    // Display video formats
    if (formats.video && formats.video.length > 0) {
        const uniqueVideoFormats = getUniqueFormats(formats.video);
        uniqueVideoFormats.forEach(format => {
            const formatItem = createFormatItem(format, 'video');
            videoFormatList.appendChild(formatItem);
        });
    } else {
        videoFormatList.innerHTML = '<p style="color: var(--text-secondary); padding: 10px;">No video formats available</p>';
    }

    // Display audio formats
    if (formats.audio && formats.audio.length > 0) {
        audioFormats.style.display = 'block';
        const uniqueAudioFormats = getUniqueFormats(formats.audio);
        uniqueAudioFormats.forEach(format => {
            const formatItem = createFormatItem(format, 'audio');
            audioFormatList.appendChild(formatItem);
        });
    } else {
        audioFormats.style.display = 'none';
    }

    formatSection.style.display = 'block';
}

function getUniqueFormats(formats) {
    const seen = new Map();
    
    formats.forEach(format => {
        const key = `${format.quality}-${format.format}`;
        if (!seen.has(key) || (format.filesize && format.filesize > (seen.get(key).filesize || 0))) {
            seen.set(key, format);
        }
    });
    
    return Array.from(seen.values()).sort((a, b) => {
        const getHeight = (q) => parseInt(q.match(/\d+/)?.[0] || 0);
        return getHeight(b.quality) - getHeight(a.quality);
    });
}

function createFormatItem(format, type) {
    const div = document.createElement('div');
    div.className = 'format-item';
    
    const info = document.createElement('div');
    info.className = 'format-info';
    
    const quality = document.createElement('div');
    quality.className = 'format-quality';
    quality.textContent = format.quality;
    
    const details = document.createElement('div');
    details.className = 'format-details';
    details.textContent = `${format.format.toUpperCase()} • ${format.filesizeText}`;
    
    info.appendChild(quality);
    info.appendChild(details);
    
    const downloadBtn = document.createElement('button');
    downloadBtn.className = 'btn btn-download';
    downloadBtn.innerHTML = `<span>⬇ Download</span>`;
    downloadBtn.onclick = () => downloadVideo(format.itag);
    
    div.appendChild(info);
    div.appendChild(downloadBtn);
    
    return div;
}

async function downloadVideo(itag) {
    if (!currentUrl) {
        showError('No video URL available');
        return;
    }

    try {
        showProgress();
        
        // Create download URL
        const downloadUrl = `${API_URL}/api/download?url=${encodeURIComponent(currentUrl)}&itag=${itag}`;
        
        // Create hidden link and trigger download
        const link = document.createElement('a');
        link.href = downloadUrl;
        link.style.display = 'none';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        // Hide progress after a delay
        setTimeout(() => {
            hideProgress();
        }, 2000);

    } catch (error) {
        console.error('Download error:', error);
        showError('Download failed. Please try again.');
        hideProgress();
    }
}

// Utility Functions
function isValidUrl(string) {
    try {
        const url = new URL(string);
        return url.protocol === 'http:' || url.protocol === 'https:';
    } catch (_) {
        return false;
    }
}

function formatDuration(seconds) {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    
    if (hrs > 0) {
        return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function setLoading(loading) {
    const btnText = fetchBtn.querySelector('.btn-text');
    const loader = fetchBtn.querySelector('.loader');
    
    fetchBtn.disabled = loading;
    
    if (loading) {
        btnText.style.display = 'none';
        loader.style.display = 'block';
    } else {
        btnText.style.display = 'block';
        loader.style.display = 'none';
    }
}

function showError(message) {
    errorMsg.textContent = message;
    errorMsg.classList.add('show');
}

function hideError() {
    errorMsg.classList.remove('show');
}

function hideResults() {
    videoInfo.style.display = 'none';
    formatSection.style.display = 'none';
    downloadProgress.style.display = 'none';
}

function showProgress() {
    downloadProgress.style.display = 'block';
}

function hideProgress() {
    downloadProgress.style.display = 'none';
}

// Initialize
console.log('🚀 UltraGrab initialized');
