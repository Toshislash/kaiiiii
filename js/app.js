// ---- Theme toggle (light / dark), remembered between visits ----
const themeBtn = document.getElementById('themeBtn');
themeBtn.addEventListener('click', () => {
  const cur = document.documentElement.getAttribute('data-theme');
  const next = cur === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  try { localStorage.setItem('kaiii-theme', next); } catch (e) {}
});
try {
  const saved = localStorage.getItem('kaiii-theme');
  if (saved) document.documentElement.setAttribute('data-theme', saved);
} catch (e) {}

document.getElementById('brandBtn').addEventListener('click', () =>
  window.scrollTo({ top: 0, behavior: 'smooth' }));

// ---- Helpers ----
const $ = (id) => document.getElementById(id);
function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function formatDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return isNaN(d) ? '' : d.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
}

// Fade items in as they scroll into view
const revealObserver = ('IntersectionObserver' in window)
  ? new IntersectionObserver((entries) => {
      entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in-view'); revealObserver.unobserve(e.target); } });
    }, { threshold: 0.08, rootMargin: '0px 0px -40px 0px' })
  : null;

// ---- Gallery ----
let galleryPhotos = [];
let lbIndex = 0;
const grid = $('galleryGrid');

function showSkeletons() {
  grid.innerHTML = Array.from({ length: 6 }, () => '<div class="gallery-skeleton"></div>').join('');
}

async function loadGallery() {
  showSkeletons();
  $('galleryEmpty').classList.add('hidden');
  try {
    const res = await fetch('/api/photos');
    if (!res.ok) throw new Error('bad response ' + res.status);
    galleryPhotos = await res.json();
    renderGallery();
  } catch (e) {
    grid.innerHTML = '<p class="gallery-msg">The gallery could not be loaded right now. Please refresh.</p>';
    console.error('Failed to fetch photos:', e);
  }
}

function renderGallery() {
  const count = $('galleryCount');
  if (!galleryPhotos.length) {
    grid.innerHTML = '';
    count.classList.add('hidden');
    $('galleryEmpty').classList.remove('hidden');
    return;
  }
  $('galleryEmpty').classList.add('hidden');
  count.textContent = galleryPhotos.length === 1 ? '1 memory' : galleryPhotos.length + ' memories';
  count.classList.remove('hidden');

  grid.innerHTML = galleryPhotos.map((p, i) => {
    const date = formatDate(p.createdAt);
    const cap = p.caption ? escapeHtml(p.caption) : '';
    return `
    <figure class="gallery-item" data-i="${i}" tabindex="0">
      <img src="${p.url}" alt="${escapeHtml(p.caption || 'Photo')}" loading="lazy" decoding="async"
           ${p.width && p.height ? `width="${p.width}" height="${p.height}"` : ''}>
      ${cap || date ? `<figcaption>${cap}${date ? `<span class="date">${escapeHtml(date)}</span>` : ''}</figcaption>` : ''}
    </figure>`;
  }).join('');

  grid.querySelectorAll('.gallery-item').forEach((el, i) => {
    // Staggered fade-in, capped so long galleries don't feel slow
    el.style.transitionDelay = Math.min(i % 9, 8) * 60 + 'ms';
    if (revealObserver) revealObserver.observe(el); else el.classList.add('in-view');
  });
}

// ---- Lightbox ----
function openLightbox(i) {
  lbIndex = i;
  showLightbox(false);
  $('lightbox').classList.remove('hidden');
  document.body.style.overflow = 'hidden';
  $('lbClose').focus();
}

function showLightbox(animate = true) {
  const p = galleryPhotos[lbIndex];
  if (!p) return;
  const img = $('lbImg');
  const load = () => {
    img.src = p.url;
    img.alt = p.caption || 'Photo';
    img.classList.remove('swap');
  };
  if (animate) { img.classList.add('swap'); setTimeout(load, 180); } else load();

  const date = formatDate(p.createdAt);
  $('lbCap').textContent = [p.caption, date].filter(Boolean).join(' · ');
  $('lbCounter').textContent = (lbIndex + 1) + ' / ' + galleryPhotos.length;
  $('lbPrev').style.visibility = lbIndex > 0 ? 'visible' : 'hidden';
  $('lbNext').style.visibility = lbIndex < galleryPhotos.length - 1 ? 'visible' : 'hidden';

  // Preload the neighbours so flipping feels instant
  [galleryPhotos[lbIndex + 1], galleryPhotos[lbIndex - 1]].forEach(n => { if (n) new Image().src = n.url; });
}

function closeLightbox() {
  $('lightbox').classList.add('hidden');
  $('lbImg').src = '';
  document.body.style.overflow = '';
}
function step(d) {
  const next = lbIndex + d;
  if (next < 0 || next >= galleryPhotos.length) return;
  lbIndex = next;
  showLightbox();
}

grid.addEventListener('click', (e) => {
  const item = e.target.closest('.gallery-item');
  if (item) openLightbox(parseInt(item.dataset.i, 10));
});
grid.addEventListener('keydown', (e) => {
  const item = e.target.closest('.gallery-item');
  if (item && (e.key === 'Enter' || e.key === ' ')) {
    e.preventDefault();
    openLightbox(parseInt(item.dataset.i, 10));
  }
});

$('lbClose').addEventListener('click', closeLightbox);
$('lbPrev').addEventListener('click', () => step(-1));
$('lbNext').addEventListener('click', () => step(1));
$('lightbox').addEventListener('click', (e) => { if (e.target.id === 'lightbox') closeLightbox(); });

window.addEventListener('keydown', (e) => {
  if ($('lightbox').classList.contains('hidden')) return;
  if (e.key === 'Escape') closeLightbox();
  if (e.key === 'ArrowRight') step(1);
  if (e.key === 'ArrowLeft') step(-1);
});

// Swipe left/right on phones
let touchX = null;
$('lightbox').addEventListener('touchstart', (e) => { touchX = e.touches[0].clientX; }, { passive: true });
$('lightbox').addEventListener('touchend', (e) => {
  if (touchX === null) return;
  const dx = e.changedTouches[0].clientX - touchX;
  touchX = null;
  if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
});

loadGallery();
