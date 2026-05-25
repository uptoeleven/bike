// Bike gallery application logic with touch & wheel zooming/panning
const photoDirectory = 'bike-photos';
const photos = [
  'PXL_20260502_193034818.jpg',
  'PXL_20260502_193059395.jpg',
  'PXL_20260502_193119452.jpg',
  'PXL_20260502_193137073.jpg',
  'PXL_20260502_193151421.jpg',
  'PXL_20260502_193159424.jpg',
  'PXL_20260502_193223212.jpg',
  'PXL_20260513_075229819.jpg',
  'PXL_20260513_075303745.jpg',
  'PXL_20260513_075328551.jpg',
  'PXL_20260513_075353686.jpg',
  'PXL_20260513_075409595.jpg',
  'PXL_20260513_075440442.jpg',
  'PXL_20260513_075503362.jpg',
  'PXL_20260513_075518103.jpg',
  'PXL_20260513_075544536.jpg',
  'PXL_20260513_075555896.jpg',
  'PXL_20260513_075608633.jpg',
  'PXL_20260513_075732084.jpg',
  'PXL_20260513_075755521.jpg',
  'PXL_20260513_075809202.jpg',
  'PXL_20260513_075901599.jpg',
  'PXL_20260513_080031675.jpg'
];

let currentIndex = 0;
let scale = 1;
let translateX = 0;
let translateY = 0;
let isDragging = false;
let startX = 0;
let startY = 0;
let lastTouchDistance = 0; // For pinch-to-zoom tracking

// Elements
const galleryGrid = document.getElementById('gallery-grid');
const lightbox = document.getElementById('lightbox');
const lightboxImg = document.getElementById('lightbox-img');
const lightboxViewport = document.getElementById('lightbox-viewport');
const photoCountText = document.getElementById('photo-count');
const btnClose = document.getElementById('btn-close');
const btnPrev = document.getElementById('btn-prev');
const btnNext = document.getElementById('btn-next');
const btnZoomIn = document.getElementById('btn-zoom-in');
const btnZoomOut = document.getElementById('btn-zoom-out');
const btnReset = document.getElementById('btn-reset');
const zoomFeedback = document.getElementById('zoom-feedback');

// Initialize Gallery Grid
function initGallery() {
  photos.forEach((photoName, index) => {
    const item = document.createElement('div');
    item.className = 'gallery-item';
    item.setAttribute('data-index', index);
    
    const img = document.createElement('img');
    img.src = `${photoDirectory}/${photoName}`;
    img.alt = `Bike detail photo ${index + 1}`;
    img.loading = 'lazy';
    
    const badge = document.createElement('div');
    badge.className = 'image-badge';
    badge.textContent = `${index + 1} / ${photos.length}`;
    
    item.appendChild(img);
    item.appendChild(badge);
    
    item.addEventListener('click', () => openLightbox(index));
    galleryGrid.appendChild(item);
  });
}

// Lightbox Open/Close/Nav
function openLightbox(index) {
  currentIndex = index;
  resetZoom();
  updateLightboxImage();
  lightbox.classList.add('active');
  document.body.style.overflow = 'hidden'; // Stop background scrolling
}

function closeLightbox() {
  lightbox.classList.remove('active');
  document.body.style.overflow = '';
}

function prevImage() {
  currentIndex = (currentIndex - 1 + photos.length) % photos.length;
  resetZoom();
  updateLightboxImage();
}

function nextImage() {
  currentIndex = (currentIndex + 1) % photos.length;
  resetZoom();
  updateLightboxImage();
}

function updateLightboxImage() {
  const src = `${photoDirectory}/${photos[currentIndex]}`;
  lightboxImg.src = src;
  photoCountText.textContent = `${currentIndex + 1} / ${photos.length}`;
}

// Zoom & Pan Management
function resetZoom() {
  scale = 1;
  translateX = 0;
  translateY = 0;
  applyTransform();
}

function applyTransform() {
  // Constrain translation when zoomed in, prevent panning out of view bounds
  if (scale <= 1) {
    translateX = 0;
    translateY = 0;
  }
  lightboxImg.style.transform = `translate(${translateX}px, ${translateY}px) scale(${scale})`;
}

function adjustZoom(amount, x = null, y = null) {
  const prevScale = scale;
  scale = Math.min(Math.max(scale + amount, 1), 8);
  
  if (scale === 1) {
    translateX = 0;
    translateY = 0;
  } else if (x !== null && y !== null && scale !== prevScale) {
    // Zoom relative to the mouse/touch cursor position
    const rect = lightboxViewport.getBoundingClientRect();
    const cursorX = x - rect.left - rect.width / 2;
    const cursorY = y - rect.top - rect.height / 2;
    
    const factor = scale / prevScale;
    translateX = cursorX - (cursorX - translateX) * factor;
    translateY = cursorY - (cursorY - translateY) * factor;
  }
  
  applyTransform();
  showZoomFeedback();
}

function showZoomFeedback() {
  zoomFeedback.textContent = `${Math.round(scale * 100)}%`;
  zoomFeedback.style.opacity = '1';
  clearTimeout(zoomFeedback.timer);
  zoomFeedback.timer = setTimeout(() => {
    zoomFeedback.style.opacity = '0';
  }, 1000);
}

// Mouse Drag/Pan Events
lightboxViewport.addEventListener('mousedown', (e) => {
  if (scale <= 1) return;
  e.preventDefault();
  isDragging = true;
  startX = e.clientX - translateX;
  startY = e.clientY - translateY;
});

window.addEventListener('mousemove', (e) => {
  if (!isDragging) return;
  translateX = e.clientX - startX;
  translateY = e.clientY - startY;
  applyTransform();
});

window.addEventListener('mouseup', () => {
  isDragging = false;
});

// Wheel/Scroll Zoom Events
lightboxViewport.addEventListener('wheel', (e) => {
  e.preventDefault();
  const zoomFactor = 0.15;
  const direction = e.deltaY < 0 ? 1 : -1;
  adjustZoom(direction * zoomFactor, e.clientX, e.clientY);
}, { passive: false });

// Touch/Pinch Zoom & Touch Panning
lightboxViewport.addEventListener('touchstart', (e) => {
  if (e.touches.length === 1) {
    // Single touch pan
    if (scale <= 1) return;
    isDragging = true;
    startX = e.touches[0].clientX - translateX;
    startY = e.touches[0].clientY - translateY;
  } else if (e.touches.length === 2) {
    // Pinch zoom start
    isDragging = false;
    lastTouchDistance = getTouchDistance(e.touches);
  }
});

lightboxViewport.addEventListener('touchmove', (e) => {
  if (e.touches.length === 1 && isDragging) {
    e.preventDefault();
    translateX = e.touches[0].clientX - startX;
    translateY = e.touches[0].clientY - startY;
    applyTransform();
  } else if (e.touches.length === 2) {
    e.preventDefault();
    const distance = getTouchDistance(e.touches);
    const diff = distance - lastTouchDistance;
    const midX = (e.touches[0].clientX + e.touches[1].clientX) / 2;
    const midY = (e.touches[0].clientY + e.touches[1].clientY) / 2;
    
    // Zoom speed based on pinch distance speed
    adjustZoom(diff * 0.01, midX, midY);
    lastTouchDistance = distance;
  }
}, { passive: false });

lightboxViewport.addEventListener('touchend', () => {
  isDragging = false;
});

function getTouchDistance(touches) {
  const dx = touches[0].clientX - touches[1].clientX;
  const dy = touches[0].clientY - touches[1].clientY;
  return Math.sqrt(dx * dx + dy * dy);
}

// Double click to toggle Zoom
lightboxViewport.addEventListener('dblclick', (e) => {
  if (scale > 1) {
    resetZoom();
  } else {
    adjustZoom(2, e.clientX, e.clientY);
  }
});

// Event Listeners for UI Buttons
btnClose.addEventListener('click', closeLightbox);
btnPrev.addEventListener('click', prevImage);
btnNext.addEventListener('click', nextImage);
btnZoomIn.addEventListener('click', () => adjustZoom(0.3));
btnZoomOut.addEventListener('click', () => adjustZoom(-0.3));
btnReset.addEventListener('click', resetZoom);

// Keyboard Navigation
document.addEventListener('keydown', (e) => {
  if (!lightbox.classList.contains('active')) return;
  if (e.key === 'Escape') closeLightbox();
  if (e.key === 'ArrowLeft') prevImage();
  if (e.key === 'ArrowRight') nextImage();
});

// Setup on Load
document.addEventListener('DOMContentLoaded', initGallery);
