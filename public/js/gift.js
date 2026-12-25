// The Christmas gift. The letter is written on the website at /write.

// Turns letter.txt into { to, from, paragraphs }.
// Lines starting with # are ignored. "To:" and "From:" at the top set the greeting and sign-off.
// Blank lines separate paragraphs; single line breaks inside a paragraph are kept.
function parseLetter(text) {
  const out = { to: '', from: '', paragraphs: [] };
  let cur = [];
  const flush = () => {
    const p = cur.join('\n').trim();
    if (p) out.paragraphs.push(p);
    cur = [];
  };
  for (const raw of text.replace(/\r/g, '').split('\n')) {
    const line = raw.trim();
    if (line.startsWith('#')) continue;
    if (!line) { flush(); continue; }
    const m = line.match(/^(To|From):\s*(.*)$/i);
    if (m && out.paragraphs.length === 0 && cur.length === 0) {
      if (m[1].toLowerCase() === 'to') out.to = m[2].trim();
      else out.from = m[2].trim();
      continue;
    }
    cur.push(line);
  }
  flush();
  return out;
}

(() => {
  const gift = document.getElementById('gift');
  if (!gift) return;

  // The gift opens once per browser. Add ?gift to the address to show it again.
  const SEEN_KEY = 'kaiii-gift-opened';
  let seen = false;
  try { seen = localStorage.getItem(SEEN_KEY) === '1'; } catch (e) {}
  if (seen && !new URLSearchParams(location.search).has('gift')) {
    gift.remove();
    return;
  }

  const $ = (id) => document.getElementById(id);
  const box = $('giftBox');
  const stage = $('giftStage');
  const letter = $('giftLetter');
  const textEl = $('giftText');
  const signEl = $('giftSign');
  const goBtn = $('giftGo');
  let opened = false;

  document.body.style.overflow = 'hidden';

  // Load the letter in the background so it is ready when the box opens
  // Saved on the website (/write) first; letter.txt is the backup if that is unavailable
  const getText = (url) => fetch(url, { cache: 'no-store' })
    .then((r) => { if (!r.ok) throw new Error(url + ' ' + r.status); return r.text(); });
  const letterReady = getText('/api/letter')
    .catch(() => getText('/letter.txt'))
    .then(parseLetter)
    .catch((e) => {
      console.error('Could not load letter.txt:', e);
      return { to: '', from: '', paragraphs: ['Merry Christmas.'] };
    });

  function renderLetter(data) {
    $('giftTo').textContent = data.to ? `Dear ${data.to},` : 'My dearest,';
    textEl.innerHTML = '';
    data.paragraphs.forEach((t) => {
      const p = document.createElement('p');
      p.className = 'body-line reveal';
      p.textContent = t;
      textEl.appendChild(p);
    });
    signEl.textContent = data.from ? `With all my heart,\n${data.from}` : 'With all my heart';
    signEl.classList.add('reveal');
    goBtn.classList.add('reveal');
    return Array.from(textEl.querySelectorAll('p'));
  }

  // ---- Snow ----
  const canvas = $('giftSnow');
  const ctx = canvas.getContext('2d');
  let flakes = [];
  let raf = 0;
  const newFlake = (anywhere) => ({
    x: Math.random() * window.innerWidth,
    y: anywhere ? Math.random() * window.innerHeight : -10,
    r: 1 + Math.random() * 2.6,
    vy: 0.5 + Math.random() * 1.2,
    drift: Math.random() * Math.PI * 2,
  });
  function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  function snowLoop() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = 'rgba(250,243,232,.85)';
    for (const f of flakes) {
      f.drift += 0.01;
      f.x += Math.sin(f.drift) * 0.4;
      f.y += f.vy;
      if (f.y > window.innerHeight + 10) Object.assign(f, newFlake(false));
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }
    raf = requestAnimationFrame(snowLoop);
  }
  resizeCanvas();
  flakes = Array.from({ length: 80 }, () => newFlake(true));
  window.addEventListener('resize', resizeCanvas);
  snowLoop();

  // ---- Confetti ----
  function burstConfetti() {
    const colors = ['#caa15a', '#c93d4d', '#f3e4cf', '#5c8f6b', '#e9c79a'];
    for (let i = 0; i < 70; i++) {
      const s = document.createElement('span');
      s.className = 'gift-confetti';
      s.style.left = Math.random() * 100 + '%';
      s.style.background = colors[i % colors.length];
      s.style.animationDelay = Math.random() * 0.6 + 's';
      s.style.animationDuration = 2.6 + Math.random() * 1.6 + 's';
      gift.appendChild(s);
      setTimeout(() => s.remove(), 5000);
    }
  }

  // ---- Flow ----
  function openGift() {
    if (opened) return;
    opened = true;
    gift.classList.add('opening');
    burstConfetti();
    setTimeout(showLetter, 1000);
  }

  function showLetter() {
    stage.hidden = true;
    letter.hidden = false;
    letterReady.then((data) => {
      const lines = renderLetter(data);
      // Reveal each paragraph in turn, then the sign-off and the button
      lines.forEach((p, i) => setTimeout(() => p.classList.add('show'), 300 + i * 1100));
      const after = 300 + lines.length * 1100;
      setTimeout(() => signEl.classList.add('show'), after);
      setTimeout(() => goBtn.classList.add('show'), after + 900);
    });
  }

  function closeGift(thenScrollToGallery) {
    try { localStorage.setItem(SEEN_KEY, '1'); } catch (e) {}
    cancelAnimationFrame(raf);
    window.removeEventListener('resize', resizeCanvas);
    document.body.style.overflow = '';
    gift.classList.add('leaving');
    setTimeout(() => {
      gift.remove();
      if (thenScrollToGallery) {
        const g = document.getElementById('view-gallery');
        if (g) g.scrollIntoView({ behavior: 'smooth' });
      }
    }, 900);
  }

  box.addEventListener('click', openGift);
  $('giftSkip').addEventListener('click', () => closeGift(false));
  goBtn.addEventListener('click', () => closeGift(true));
})();
