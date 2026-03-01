/**
 * Image Editor and Gallery Management Module
 * Handles image upload, resize, crop, and deletion
 */

import { showNotification, fileToBase64 } from './utils.js';

let galleryImages = [];
let currentEditingIndex = -1;
let cropMode = false;
let cropStartX = 0;
let cropStartY = 0;
let originalImageData = null; // Store original image for crop preview

/**
 * Initialize image editor on page load
 */
export function initializeImageEditor() {
    const galleryInput = document.getElementById('galleryImages');
    if (galleryInput) {
        galleryInput.addEventListener('change', handleGalleryUpload);
    }

    // Image editor modal controls
    const closeBtn = document.getElementById('closeImageEditor');
    if (closeBtn) {
        closeBtn.addEventListener('click', closeImageEditor);
    }

    const cancelEditBtn = document.getElementById('cancelEditBtn');
    if (cancelEditBtn) {
        cancelEditBtn.addEventListener('click', closeImageEditor);
    }

    const applyResizeBtn = document.getElementById('applyResizeBtn');
    if (applyResizeBtn) {
        applyResizeBtn.addEventListener('click', applyResize);
    }

    const cropBtn = document.getElementById('cropBtn');
    if (cropBtn) {
        cropBtn.addEventListener('click', toggleCropMode);
    }

    const saveEditBtn = document.getElementById('saveEditBtn');
    if (saveEditBtn) {
        saveEditBtn.addEventListener('click', saveImageEdit);
    }

    const canvas = document.getElementById('imageCanvas');
    if (canvas) {
        canvas.addEventListener('mousedown', handleCanvasMouseDown);
        canvas.addEventListener('mousemove', handleCanvasMouseMove);
        canvas.addEventListener('mouseup', handleCanvasMouseUp);
    }
}

/**
 * Handle gallery image upload
 */
async function handleGalleryUpload(e) {
    const files = Array.from(e.target.files);
    
    for (let file of files) {
        try {
            const base64 = await fileToBase64(file);
            galleryImages.push({
                id: generateUUID(),
                data: base64,
                filename: file.name,
                size: file.size,
                type: file.type,
                uploadedAt: new Date().toISOString()
            });
        } catch (error) {
            console.error('Error converting image:', error);
            showNotification('Error uploading image: ' + file.name, 'error');
        }
    }

    displayGallery();
}

/**
 * Display gallery images
 */
function displayGallery() {
    const gallery = document.getElementById('imageGallery');
    if (!gallery) return;

    if (galleryImages.length === 0) {
        gallery.innerHTML = '<p style="color: var(--text-light); text-align: center; padding: 1rem;">No images uploaded yet</p>';
        return;
    }

    gallery.innerHTML = galleryImages.map((img, index) => `
        <div class="gallery-item">
            <img src="${img.data}" alt="Gallery image ${index + 1}" class="gallery-preview">
            <div class="gallery-item-overlay">
                <button class="icon-btn" onclick="window.editGalleryImage(${index})" title="Edit">✎</button>
                <button class="icon-btn" onclick="window.deleteGalleryImage(${index})" title="Delete">✕</button>
            </div>
            <small style="display: block; margin-top: 0.5rem; color: var(--text-light);">${formatFileSize(img.size)}</small>
        </div>
    `).join('');
}

/**
 * Generate UUID
 */
function generateUUID() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
        const r = Math.random() * 16 | 0;
        const v = c === 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
    });
}

/**
 * Format file size
 */
function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
}

/**
 * Edit gallery image
 */
window.editGalleryImage = function(index) {
    currentEditingIndex = index;
    const modal = document.getElementById('imageEditorModal');
    const canvas = document.getElementById('imageCanvas');
    const ctx = canvas.getContext('2d');

    const img = new Image();
    img.onload = function() {
        // Set canvas size to image size
        canvas.width = img.width;
        canvas.height = img.height;

        // Draw image on canvas
        ctx.drawImage(img, 0, 0);
        
        // Store original image data for crop preview
        originalImageData = ctx.getImageData(0, 0, canvas.width, canvas.height);

        // Set resize inputs to current size
        document.getElementById('resizeWidth').value = img.width;
        document.getElementById('resizeHeight').value = img.height;

        // Reset crop mode
        cropMode = false;

        // Show modal
        modal.classList.add('show');
    };
    img.src = galleryImages[index].data;
};

/**
 * Apply resize to image
 */
function applyResize() {
    const canvas = document.getElementById('imageCanvas');
    const ctx = canvas.getContext('2d');
    const width = parseInt(document.getElementById('resizeWidth').value);
    const height = parseInt(document.getElementById('resizeHeight').value);

    if (width < 50 || height < 50 || width > 2000 || height > 2000) {
        showNotification('Width and height must be between 50 and 2000 pixels', 'error');
        return;
    }

    // Create temporary canvas to preserve current image
    const tempCanvasForResize = document.createElement('canvas');
    tempCanvasForResize.width = canvas.width;
    tempCanvasForResize.height = canvas.height;
    const tempCtx = tempCanvasForResize.getContext('2d');
    tempCtx.putImageData(ctx.getImageData(0, 0, canvas.width, canvas.height), 0, 0);
    
    // Resize main canvas and draw resized image
    canvas.width = width;
    canvas.height = height;
    ctx.drawImage(tempCanvasForResize, 0, 0, width, height);
    
    // Update original image data for crop
    originalImageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    
    showNotification('Image resized to ' + width + 'x' + height, 'success');
}

/**
 * Toggle crop mode
 */
function toggleCropMode() {
    cropMode = !cropMode;
    const canvas = document.getElementById('imageCanvas');
    const canvasWrapper = canvas.parentElement;
    const cropBtn = document.getElementById('cropBtn');

    if (cropMode) {
        cropBtn.style.backgroundColor = 'var(--primary-color)';
        cropBtn.style.color = 'white';
        cropBtn.style.fontWeight = 'bold';
        canvasWrapper.classList.add('crop-mode');
        canvas.style.cursor = 'crosshair';
        showNotification('Drag on image to select crop area', 'info');
    } else {
        cropBtn.style.backgroundColor = '';
        cropBtn.style.color = '';
        cropBtn.style.fontWeight = '';
        canvasWrapper.classList.remove('crop-mode');
        canvas.style.cursor = 'default';
    }
}

/**
 * Handle canvas mouse down for crop
 */
function handleCanvasMouseDown(e) {
    if (!cropMode) return;

    const rect = e.target.getBoundingClientRect();
    cropStartX = e.clientX - rect.left;
    cropStartY = e.clientY - rect.top;
}

/**
 * Handle canvas mouse move for crop preview
 */
function handleCanvasMouseMove(e) {
    if (!cropMode || cropStartX === undefined || !originalImageData) return;

    const canvas = document.getElementById('imageCanvas');
    const ctx = canvas.getContext('2d');
    const rect = e.target.getBoundingClientRect();
    const currentX = e.clientX - rect.left;
    const currentY = e.clientY - rect.top;

    // Restore original image from stored data
    ctx.putImageData(originalImageData, 0, 0);
    
    // Draw crop selection overlay
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    const width = Math.abs(currentX - cropStartX);
    const height = Math.abs(currentY - cropStartY);
    const x = Math.min(cropStartX, currentX);
    const y = Math.min(cropStartY, currentY);

    ctx.clearRect(x, y, width, height);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, width, height);
}

/**
 * Handle canvas mouse up for crop completion
 */
function handleCanvasMouseUp(e) {
    if (!cropMode) return;

    const rect = e.target.getBoundingClientRect();
    const endX = e.clientX - rect.left;
    const endY = e.clientY - rect.top;

    const canvas = document.getElementById('imageCanvas');
    const ctx = canvas.getContext('2d');

    const cropX = Math.min(cropStartX, endX);
    const cropY = Math.min(cropStartY, endY);
    const cropWidth = Math.abs(endX - cropStartX);
    const cropHeight = Math.abs(endY - cropStartY);

    if (cropWidth < 20 || cropHeight < 20) {
        showNotification('Selection area too small', 'error');
        return;
    }

    // Create new canvas with cropped content
    const croppedCanvas = document.createElement('canvas');
    croppedCanvas.width = cropWidth;
    croppedCanvas.height = cropHeight;

    const croppedCtx = croppedCanvas.getContext('2d');
    const imageData = ctx.getImageData(cropX, cropY, cropWidth, cropHeight);
    croppedCtx.putImageData(imageData, 0, 0);

    // Update canvas with cropped image
    canvas.width = cropWidth;
    canvas.height = cropHeight;
    ctx.drawImage(croppedCanvas, 0, 0);
    
    // Update original image data with cropped version
    originalImageData = ctx.getImageData(0, 0, canvas.width, canvas.height);

    cropMode = false;
    cropStartX = 0;
    cropStartY = 0;
    const cropBtn = document.getElementById('cropBtn');
    cropBtn.style.backgroundColor = '';
    cropBtn.style.color = '';
    cropBtn.style.fontWeight = '';
    canvas.parentElement.classList.remove('crop-mode');
    canvas.style.cursor = 'default';

    showNotification('Image cropped successfully', 'success');
}

/**
 * Save image edits
 */
function saveImageEdit() {
    const canvas = document.getElementById('imageCanvas');
    const editedImageData = canvas.toDataURL();

    if (currentEditingIndex >= 0 && currentEditingIndex < galleryImages.length) {
        galleryImages[currentEditingIndex].data = editedImageData;
        displayGallery();
        closeImageEditor();
        showNotification('Image saved successfully', 'success');
    }
}

/**
 * Close image editor modal
 */
function closeImageEditor() {
    document.getElementById('imageEditorModal').classList.remove('show');
    currentEditingIndex = -1;
    cropMode = false;
    originalImageData = null;
}

/**
 * Delete gallery image with custom confirmation
 */
window.deleteGalleryImage = function(index) {
    if (index < 0 || index >= galleryImages.length) {
        showNotification('Invalid image index', 'error');
        return;
    }
    
    // Create a custom confirmation by showing a visual confirmation
    const button = event.target;
    const galleryItem = button.closest('.gallery-item');
    if (!galleryItem) return;
    
    // Highlight the item being deleted
    galleryItem.style.opacity = '0.5';
    galleryItem.style.border = '2px solid var(--danger-color)';
    
    // Show confirmation with visual feedback
    const originalText = button.textContent;
    button.textContent = 'Confirm?';
    button.style.backgroundColor = 'var(--danger-color)';
    button.style.color = 'white';
    
    // Store a flag for confirmation
    let confirmDelete = false;
    const confirmHandler = () => {
        confirmDelete = true;
        galleryImages.splice(index, 1);
        displayGallery();
        showNotification('Image deleted successfully', 'success');
        document.removeEventListener('click', handleConfirmClick);
    };
    
    const handleConfirmClick = (e) => {
        if (e.target === button && confirmDelete === false) {
            confirmDelete = true;
            galleryImages.splice(index, 1);
            displayGallery();
            showNotification('Image deleted successfully', 'success');
        } else if (e.target !== button) {
            // Cancel deletion - restore button
            galleryItem.style.opacity = '1';
            galleryItem.style.border = 'none';
            button.textContent = originalText;
            button.style.backgroundColor = '';
            button.style.color = '';
            document.removeEventListener('click', handleConfirmClick);
            
            // Reset the handler if they click on the delete button again
            setTimeout(() => {
                if (!confirmDelete) {
                    button.onclick = function() { window.deleteGalleryImage(index); };
                }
            }, 100);
        }
    };
    
    // Simple approach: use setTimeout to auto-confirm or cancel
    let clickedConfirm = false;
    button.onclick = function() {
        if (!clickedConfirm) {
            clickedConfirm = true;
            confirmHandler();
        }
    };
    
    // Auto-cancel after 3 seconds if not confirmed
    setTimeout(() => {
        if (!clickedConfirm) {
            galleryItem.style.opacity = '1';
            galleryItem.style.border = 'none';
            button.textContent = originalText;
            button.style.backgroundColor = '';
            button.style.color = '';
            button.onclick = function() { window.deleteGalleryImage(index); };
            showNotification('Deletion cancelled', 'info');
        }
    }, 3000);
};

/**
 * Get gallery images for storage
 */
export function getGalleryImages() {
    return galleryImages;
}

/**
 * Set gallery images (when editing)
 */
export function setGalleryImages(images) {
    galleryImages = images || [];
    displayGallery();
}

/**
 * Clear gallery
 */
export function clearGallery() {
    galleryImages = [];
    currentEditingIndex = -1;
    cropMode = false;
    const gallery = document.getElementById('imageGallery');
    if (gallery) {
        gallery.innerHTML = '<p style="color: var(--text-light); text-align: center; padding: 1rem;">No images uploaded yet</p>';
    }
}
