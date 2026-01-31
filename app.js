/**
 * ImageCompressor Pro - Advanced Image Compression Tool
 * Features: WebP support, batch processing, dark mode, and more
 */

// ===== Configuration =====
const CONFIG = {
    maxFiles: 50,
    maxFileSize: 50 * 1024 * 1024, // 50MB
    supportedTypes: ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif', 'image/bmp'],
    defaultQuality: 80,
    defaultMaxWidth: 1920
};

// ===== State =====
let state = {
    files: [],
    results: [],
    settings: {
        outputFormat: 'original',
        quality: CONFIG.defaultQuality,
        maxWidth: CONFIG.defaultMaxWidth,
        preserveExif: false,
        autoRotate: true
    }
};

// ===== DOM Elements =====
const elements = {
    uploadArea: document.getElementById('uploadArea'),
    fileInput: document.getElementById('fileInput'),
    settingsSection: document.getElementById('settingsSection'),
    imagesSection: document.getElementById('imagesSection'),
    imagesList: document.getElementById('imagesList'),
    imageCount: document.getElementById('imageCount'),
    resultsSection: document.getElementById('resultsSection'),
    resultsList: document.getElementById('resultsList'),
    qualitySlider: document.getElementById('qualitySlider'),
    qualityValue: document.getElementById('qualityValue'),
    maxWidthSlider: document.getElementById('maxWidthSlider'),
    maxWidthValue: document.getElementById('maxWidthValue'),
    compressBtn: document.getElementById('compressBtn'),
    clearAllBtn: document.getElementById('clearAllBtn'),
    addMoreBtn: document.getElementById('addMoreBtn'),
    downloadAllBtn: document.getElementById('downloadAllBtn'),
    themeToggle: document.getElementById('themeToggle'),
    loadingModal: document.getElementById('loadingModal'),
    progressFill: document.getElementById('progressFill'),
    progressText: document.getElementById('progressText'),
    previewModal: document.getElementById('previewModal'),
    previewImage: document.getElementById('previewImage'),
    previewName: document.getElementById('previewName'),
    previewSize: document.getElementById('previewSize'),
    previewClose: document.getElementById('previewClose'),
    toastContainer: document.getElementById('toastContainer'),
    // Stats
    totalImages: document.getElementById('totalImages'),
    totalOriginalSize: document.getElementById('totalOriginalSize'),
    totalCompressedSize: document.getElementById('totalCompressedSize'),
    totalSaved: document.getElementById('totalSaved')
};

// ===== Initialize =====
document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    initEventListeners();
    console.log('ImageCompressor Pro initialized');
});

// ===== Theme Management =====
function initTheme() {
    const savedTheme = localStorage.getItem('theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
}

function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
}

// ===== Event Listeners =====
function initEventListeners() {
    // Theme toggle
    elements.themeToggle.addEventListener('click', toggleTheme);

    // File input
    elements.fileInput.addEventListener('change', handleFileSelect);

    // Drag and drop
    elements.uploadArea.addEventListener('click', () => elements.fileInput.click());
    elements.uploadArea.addEventListener('dragover', handleDragOver);
    elements.uploadArea.addEventListener('dragleave', handleDragLeave);
    elements.uploadArea.addEventListener('drop', handleDrop);

    // Settings
    elements.qualitySlider.addEventListener('input', handleQualityChange);
    elements.maxWidthSlider.addEventListener('input', handleMaxWidthChange);

    // Format radio buttons
    document.querySelectorAll('input[name="outputFormat"]').forEach(radio => {
        radio.addEventListener('change', (e) => {
            state.settings.outputFormat = e.target.value;
        });
    });

    // Checkboxes
    document.getElementById('preserveExif').addEventListener('change', (e) => {
        state.settings.preserveExif = e.target.checked;
    });
    document.getElementById('autoRotate').addEventListener('change', (e) => {
        state.settings.autoRotate = e.target.checked;
    });

    // Buttons
    elements.compressBtn.addEventListener('click', startCompression);
    elements.clearAllBtn.addEventListener('click', clearAllFiles);
    elements.addMoreBtn.addEventListener('click', () => elements.fileInput.click());
    elements.downloadAllBtn.addEventListener('click', downloadAllResults);

    // Preview modal
    elements.previewClose.addEventListener('click', closePreviewModal);
    elements.previewModal.addEventListener('click', (e) => {
        if (e.target === elements.previewModal) closePreviewModal();
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', handleKeyboard);
}

// ===== File Handling =====
function handleFileSelect(event) {
    const files = Array.from(event.target.files);
    processFiles(files);
    event.target.value = ''; // Reset input
}

function handleDragOver(event) {
    event.preventDefault();
    elements.uploadArea.classList.add('dragover');
}

function handleDragLeave(event) {
    event.preventDefault();
    elements.uploadArea.classList.remove('dragover');
}

function handleDrop(event) {
    event.preventDefault();
    elements.uploadArea.classList.remove('dragover');
    const files = Array.from(event.dataTransfer.files);
    processFiles(files);
}

function processFiles(files) {
    const validFiles = files.filter(file => validateFile(file));

    if (state.files.length + validFiles.length > CONFIG.maxFiles) {
        showToast(`Maximum ${CONFIG.maxFiles} files allowed`, 'error');
        return;
    }

    validFiles.forEach(file => {
        const fileData = {
            id: generateId(),
            file: file,
            name: file.name,
            size: file.size,
            type: file.type,
            preview: null
        };

        // Create preview
        const reader = new FileReader();
        reader.onload = (e) => {
            fileData.preview = e.target.result;
            renderImagesList();
        };
        reader.readAsDataURL(file);

        state.files.push(fileData);
    });

    if (validFiles.length > 0) {
        showToast(`Added ${validFiles.length} image(s)`, 'success');
        updateUI();
    }
}

function validateFile(file) {
    if (!CONFIG.supportedTypes.includes(file.type)) {
        showToast(`${file.name} is not a supported format`, 'error');
        return false;
    }
    if (file.size > CONFIG.maxFileSize) {
        showToast(`${file.name} is too large (max ${formatSize(CONFIG.maxFileSize)})`, 'error');
        return false;
    }
    return true;
}

function removeFile(id) {
    state.files = state.files.filter(f => f.id !== id);
    updateUI();
    renderImagesList();
    showToast('Image removed', 'success');
}

function clearAllFiles() {
    if (state.files.length === 0) return;

    if (confirm('Clear all images?')) {
        state.files = [];
        state.results = [];
        updateUI();
        showToast('All images cleared', 'success');
    }
}

// ===== Settings Handlers =====
function handleQualityChange(event) {
    state.settings.quality = parseInt(event.target.value);
    elements.qualityValue.textContent = `${state.settings.quality}%`;
}

function handleMaxWidthChange(event) {
    state.settings.maxWidth = parseInt(event.target.value);
    elements.maxWidthValue.textContent = state.settings.maxWidth;
}

// ===== Compression =====
async function startCompression() {
    if (state.files.length === 0) {
        showToast('Please add images first', 'error');
        return;
    }

    showLoadingModal();
    state.results = [];

    try {
        for (let i = 0; i < state.files.length; i++) {
            const fileData = state.files[i];
            updateProgress(i + 1, state.files.length, fileData.name);

            const result = await compressImage(fileData);
            state.results.push(result);
        }

        hideLoadingModal();
        displayResults();
        showToast(`Compressed ${state.results.length} image(s) successfully`, 'success');

    } catch (error) {
        hideLoadingModal();
        showToast('Compression failed: ' + error.message, 'error');
        console.error('Compression error:', error);
    }
}

async function compressImage(fileData) {
    return new Promise((resolve, reject) => {
        const img = new Image();

        img.onload = () => {
            try {
                const canvas = document.createElement('canvas');
                const ctx = canvas.getContext('2d');

                // Calculate dimensions
                let { width, height } = calculateDimensions(
                    img.width,
                    img.height,
                    state.settings.maxWidth
                );

                canvas.width = width;
                canvas.height = height;

                // Draw image
                ctx.drawImage(img, 0, 0, width, height);

                // Determine output format and MIME type
                let outputFormat = state.settings.outputFormat;
                let mimeType, extension;

                if (outputFormat === 'original') {
                    mimeType = fileData.type;
                    extension = getExtension(fileData.name);
                } else {
                    mimeType = `image/${outputFormat}`;
                    extension = outputFormat;
                }

                // Quality (only applies to jpeg and webp)
                const quality = state.settings.quality / 100;

                canvas.toBlob((blob) => {
                    if (!blob) {
                        reject(new Error('Failed to compress image'));
                        return;
                    }

                    // Generate output filename
                    const baseName = fileData.name.replace(/\.[^/.]+$/, '');
                    const outputName = `${baseName}_compressed.${extension}`;

                    resolve({
                        id: generateId(),
                        originalFile: fileData,
                        compressedBlob: blob,
                        compressedUrl: URL.createObjectURL(blob),
                        outputName: outputName,
                        originalSize: fileData.size,
                        compressedSize: blob.size,
                        savings: ((fileData.size - blob.size) / fileData.size * 100).toFixed(1),
                        dimensions: `${width} x ${height}`
                    });
                }, mimeType, quality);

            } catch (error) {
                reject(error);
            }
        };

        img.onerror = () => reject(new Error('Failed to load image'));
        img.src = fileData.preview;
    });
}

function calculateDimensions(originalWidth, originalHeight, maxWidth) {
    let width = originalWidth;
    let height = originalHeight;

    if (width > maxWidth) {
        const ratio = maxWidth / width;
        width = maxWidth;
        height = Math.round(height * ratio);
    }

    return { width, height };
}

// ===== Results Display =====
function displayResults() {
    elements.resultsSection.style.display = 'block';

    // Update stats
    const totalOriginal = state.results.reduce((sum, r) => sum + r.originalSize, 0);
    const totalCompressed = state.results.reduce((sum, r) => sum + r.compressedSize, 0);
    const savedPercent = ((totalOriginal - totalCompressed) / totalOriginal * 100).toFixed(1);

    elements.totalImages.textContent = state.results.length;
    elements.totalOriginalSize.textContent = formatSize(totalOriginal);
    elements.totalCompressedSize.textContent = formatSize(totalCompressed);
    elements.totalSaved.textContent = `${savedPercent}%`;

    // Render results list
    elements.resultsList.innerHTML = state.results.map(result => `
        <div class="result-item" data-id="${result.id}">
            <div class="result-preview">
                <img
                    src="${result.compressedUrl}"
                    alt="${result.outputName}"
                    class="result-thumb"
                    onclick="showPreview('${result.compressedUrl}', '${result.outputName}', '${formatSize(result.compressedSize)}')"
                >
            </div>
            <div class="result-info">
                <div class="result-name">${result.outputName}</div>
                <div class="result-stats">
                    <div class="result-stat">
                        <span class="result-stat-label">Original</span>
                        <span class="result-stat-value">${formatSize(result.originalSize)}</span>
                    </div>
                    <div class="result-stat">
                        <span class="result-stat-label">Compressed</span>
                        <span class="result-stat-value">${formatSize(result.compressedSize)}</span>
                    </div>
                    <div class="result-stat">
                        <span class="result-stat-label">Saved</span>
                        <span class="result-stat-value success">${result.savings}%</span>
                    </div>
                    <div class="result-stat">
                        <span class="result-stat-label">Dimensions</span>
                        <span class="result-stat-value">${result.dimensions}</span>
                    </div>
                </div>
            </div>
            <div class="result-actions">
                <button class="btn btn-primary btn-sm" onclick="downloadResult('${result.id}')">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                        <polyline points="7 10 12 15 17 10"/>
                        <line x1="12" y1="15" x2="12" y2="3"/>
                    </svg>
                    Download
                </button>
            </div>
        </div>
    `).join('');

    // Scroll to results
    elements.resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ===== Download Functions =====
function downloadResult(id) {
    const result = state.results.find(r => r.id === id);
    if (!result) return;

    const link = document.createElement('a');
    link.href = result.compressedUrl;
    link.download = result.outputName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    showToast('Download started', 'success');
}

async function downloadAllResults() {
    if (state.results.length === 0) {
        showToast('No compressed images to download', 'error');
        return;
    }

    if (state.results.length === 1) {
        downloadResult(state.results[0].id);
        return;
    }

    showLoadingModal();
    elements.progressText.textContent = 'Creating ZIP file...';

    try {
        const zip = new JSZip();

        for (let i = 0; i < state.results.length; i++) {
            const result = state.results[i];
            const arrayBuffer = await result.compressedBlob.arrayBuffer();
            zip.file(result.outputName, arrayBuffer);
            updateProgress(i + 1, state.results.length, 'Adding to ZIP...');
        }

        elements.progressText.textContent = 'Generating ZIP file...';
        const zipBlob = await zip.generateAsync({ type: 'blob' });

        const link = document.createElement('a');
        link.href = URL.createObjectURL(zipBlob);
        link.download = `compressed_images_${Date.now()}.zip`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        URL.revokeObjectURL(link.href);
        hideLoadingModal();
        showToast('ZIP download started', 'success');

    } catch (error) {
        hideLoadingModal();
        showToast('Failed to create ZIP file', 'error');
        console.error('ZIP error:', error);
    }
}

// ===== UI Updates =====
function updateUI() {
    const hasFiles = state.files.length > 0;

    elements.settingsSection.style.display = hasFiles ? 'block' : 'none';
    elements.imagesSection.style.display = hasFiles ? 'block' : 'none';
    elements.imageCount.textContent = state.files.length;

    if (!hasFiles) {
        elements.resultsSection.style.display = 'none';
    }
}

function renderImagesList() {
    elements.imagesList.innerHTML = state.files.map(fileData => `
        <div class="image-item" data-id="${fileData.id}">
            <img
                src="${fileData.preview || ''}"
                alt="${fileData.name}"
                class="image-thumb"
                onclick="showPreview('${fileData.preview}', '${fileData.name}', '${formatSize(fileData.size)}')"
            >
            <div class="image-info">
                <div class="image-name">${fileData.name}</div>
                <div class="image-meta">
                    <span>${formatSize(fileData.size)}</span>
                    <span>${fileData.type.split('/')[1].toUpperCase()}</span>
                </div>
            </div>
            <div class="image-actions">
                <button class="btn btn-ghost btn-icon delete" onclick="removeFile('${fileData.id}')" title="Remove">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <polyline points="3 6 5 6 21 6"/>
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                    </svg>
                </button>
            </div>
        </div>
    `).join('');
}

// ===== Modal Functions =====
function showLoadingModal() {
    elements.loadingModal.style.display = 'flex';
    elements.progressFill.style.width = '0%';
}

function hideLoadingModal() {
    elements.loadingModal.style.display = 'none';
}

function updateProgress(current, total, message) {
    const percent = (current / total) * 100;
    elements.progressFill.style.width = `${percent}%`;
    elements.progressText.textContent = `${message} (${current}/${total})`;
}

function showPreview(url, name, size) {
    elements.previewImage.src = url;
    elements.previewName.textContent = name;
    elements.previewSize.textContent = size;
    elements.previewModal.style.display = 'flex';
}

function closePreviewModal() {
    elements.previewModal.style.display = 'none';
    elements.previewImage.src = '';
}

// ===== Toast Notifications =====
function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;

    const icon = type === 'success'
        ? '<svg class="toast-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>'
        : '<svg class="toast-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>';

    toast.innerHTML = `
        ${icon}
        <span class="toast-message">${message}</span>
    `;

    elements.toastContainer.appendChild(toast);

    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(100%)';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// ===== Keyboard Shortcuts =====
function handleKeyboard(event) {
    if (event.key === 'Escape') {
        closePreviewModal();
    }
}

// ===== Utility Functions =====
function generateId() {
    return Math.random().toString(36).substring(2, 11);
}

function formatSize(bytes) {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function getExtension(filename) {
    const parts = filename.split('.');
    return parts.length > 1 ? parts.pop().toLowerCase() : 'jpg';
}

// ===== Memory Cleanup =====
window.addEventListener('beforeunload', () => {
    state.results.forEach(result => {
        if (result.compressedUrl) {
            URL.revokeObjectURL(result.compressedUrl);
        }
    });
});

// ===== Global Functions (for onclick handlers) =====
window.removeFile = removeFile;
window.showPreview = showPreview;
window.downloadResult = downloadResult;
