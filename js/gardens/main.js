// Controller for the /gardens page: scene tabs, title card, controls and keyboard shortcuts.
import { createStage } from './engine.js';
import spiderLily from './scenes/spiderLily.js';
import eternalRose from './scenes/eternalRose.js';
import sakuraTunnel from './scenes/sakuraTunnel.js';
import koiMandala from './scenes/koiMandala.js';
import lilyGarden from './scenes/lilyGarden.js';

const SCENES = [spiderLily, eternalRose, sakuraTunnel, koiMandala, lilyGarden];
const ORIGINALS = [
  { folder: 'golden-koi', name: 'Golden Koi — The Endless Flow', desc: 'Two koi fish swimming in a continuous loop, with water particles and glow.' },
  { folder: 'eternal-rose', name: 'Eternal Rose', desc: 'A procedural 3D rose blooming through ASCII characters, surrounded by golden particles.' },
  { folder: 'phoenix/phoenix', name: 'Phoenix', desc: 'A mythical firebird rising from ashes with blazing wings and procedural flames.' },
  { folder: 'starry-night', name: 'Starry Night', desc: 'A Van Gogh-inspired ASCII animation with swirling skies and glowing stars.' },
  { folder: 'golden-koi-mandala', name: 'Golden Koi II — The Mandala', desc: 'Golden and ivory koi with radial symmetry and a luminous lotus.' },
  { folder: 'signal', name: 'Signal', desc: 'Halftone rendering and two approaching hands that trigger a burst of particles.' },
  { folder: 'sakura-tunnel', name: 'Sakura Tunnel', desc: 'A moonlit cherry blossom avenue with lanterns, torii gates and drifting petals.' },
  { folder: 'spider-lily', name: 'Spider Lily', desc: 'A glowing red spider lily blooming over dark water, dissolving into embers.' },
  { folder: 'ascii-heart', name: 'Growing ASCII Heart', desc: 'A mathematical heart of glowing characters with a rhythmic heartbeat.' },
];

const $ = (id) => document.getElementById(id);
const tabs = $('sceneTabs');
const stage = createStage($('stage'));
let current = 0;

SCENES.forEach((s, i) => {
  const b = document.createElement('button');
  b.className = 'scene-tab';
  b.type = 'button';
  b.setAttribute('role', 'tab');
  b.textContent = s.title;
  b.addEventListener('click', () => select(i));
  tabs.appendChild(b);
});

function select(i, { fromHash = false } = {}) {
  current = (i + SCENES.length) % SCENES.length;
  const s = SCENES[current];
  stage.setScene(s);
  $('sKick').textContent = s.kicker;
  $('sTitle').textContent = s.title;
  $('sDesc').textContent = s.desc;
  [...tabs.children].forEach((b, k) => {
    b.classList.toggle('active', k === current);
    b.setAttribute('aria-selected', String(k === current));
  });
  if (!fromHash) history.replaceState(null, '', '#' + s.id);
}

function sceneFromHash() {
  const id = location.hash.replace('#', '');
  const i = SCENES.findIndex((s) => s.id === id);
  return i < 0 ? 0 : i;
}

function togglePlay() {
  const paused = stage.togglePause();
  $('playBtn').textContent = paused ? 'Play' : 'Pause';
}
function toggleTitle() {
  const hidden = $('stageTitle').classList.toggle('is-hidden');
  $('titleBtn').textContent = hidden ? 'Show title' : 'Hide title';
}

$('playBtn').addEventListener('click', togglePlay);
$('titleBtn').addEventListener('click', toggleTitle);
$('saveBtn').addEventListener('click', () => stage.save(SCENES[current].id));
$('themeBtn').addEventListener('click', () => {
  const cur = document.documentElement.getAttribute('data-theme');
  const next = cur === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  try { localStorage.setItem('kaiii-theme', next); } catch (e) {}
});
try {
  const saved = localStorage.getItem('kaiii-theme');
  if (saved) document.documentElement.setAttribute('data-theme', saved);
} catch (e) {}

window.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
  if (e.code === 'Space') { e.preventDefault(); togglePlay(); }
  else if (e.key === 'h' || e.key === 'H') toggleTitle();
  else if (e.key === 's' || e.key === 'S') stage.save(SCENES[current].id);
  else if (e.key === 'ArrowRight') select(current + 1);
  else if (e.key === 'ArrowLeft') select(current - 1);
  else if (/^[1-9]$/.test(e.key) && Number(e.key) <= SCENES.length) select(Number(e.key) - 1);
});
window.addEventListener('hashchange', () => select(sceneFromHash(), { fromHash: true }));

// Python originals list
const grid = $('origGrid');
grid.innerHTML = ORIGINALS.map((o) => `
  <article class="orig-card">
    <h3>${o.name}</h3>
    <p>${o.desc}</p>
    <a href="https://github.com/sumytsuki/python-creative-coding/tree/main/${o.folder}" target="_blank" rel="noopener">Python original on GitHub &rarr;</a>
  </article>`).join('');

select(sceneFromHash(), { fromHash: true });
