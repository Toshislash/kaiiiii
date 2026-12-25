// Midnight Garden No. 02 — Spider Lily. A red higanbana bursts open over dark water.
import { TAU, PERIOD, clamp, smooth, mod, hex, paletteAt, css } from '../engine.js';

const RED = ['#1a0008', '#8a0014', '#f5101c', '#ff5c45', '#ffd6b3'].map(hex);
const GOLD = ['#190900', '#9a3d0a', '#ffa01f', '#ffe075', '#fffadb'].map(hex);
const SKY_TOP = hex('#030208'), SKY_BOT = hex('#140a1e');
const WATER_TOP = hex('#06101a'), WATER_BOT = hex('#000205');
const OPEN = [0, 0.9, 0.3, 1.2, 0.6, 1.5, 0.15].map((x) => x + 2.9);   // same timing as the Python original
const TILT = [6, 36, 12, 44, 2, 30, 20].map((d) => (d * Math.PI) / 180);
const MELT_AT = 11.9;

function drawFlower(ctx, f, x, y, size, e, t) {
  const squash = Math.max(0.35, Math.cos(f.tilt) * 0.85 + 0.25);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, squash);
  ctx.globalCompositeOperation = 'lighter';

  // six petals that curl back over themselves as they open
  for (let j = 0; j < 6; j++) {
    const a = f.roll + (j * TAU) / 6;
    const curl = a + e * 2.1;
    const L = size * (0.25 + 0.75 * e) * (j % 2 ? 0.92 : 1);
    const w = size * (0.07 + 0.04 * e);
    const px = -Math.sin(a), py = Math.cos(a);
    const mx = Math.cos(a + e * 0.6) * L * 0.55, my = Math.sin(a + e * 0.6) * L * 0.55;
    const tx = Math.cos(curl) * L, ty = Math.sin(curl) * L;
    const g = ctx.createLinearGradient(0, 0, tx, ty);
    g.addColorStop(0, css(paletteAt(RED, 0.2), 0.9));
    g.addColorStop(0.6, css(paletteAt(RED, 0.65), 0.85));
    g.addColorStop(1, css(paletteAt(GOLD, 0.7), 0.7));
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(mx + px * w, my + py * w, tx, ty);
    ctx.quadraticCurveTo(mx - px * w, my - py * w, 0, 0);
    ctx.fillStyle = g;
    ctx.fill();
  }

  // seven long filaments that flick out, with a sparkling tip
  for (let k = 0; k < 7; k++) {
    const a = f.roll + 0.4 + (k * TAU) / 7;
    const L = size * (0.7 + 0.55 * e) * (0.9 + 0.1 * Math.sin(k * 3.1));
    const tx = Math.cos(a + 0.25 * e) * L;
    const ty = Math.sin(a + 0.25 * e) * L - size * 0.15 * e;
    ctx.strokeStyle = css(paletteAt(GOLD, 0.85), 0.55 * e);
    ctx.lineWidth = Math.max(0.6, size * 0.02);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(Math.cos(a) * L * 0.5, Math.sin(a) * L * 0.5 - size * 0.1 * e, tx, ty);
    ctx.stroke();
    const sp = 0.5 + 0.5 * Math.sin(t * 7 + k * 1.7 + f.roll * 3);
    ctx.fillStyle = css(paletteAt(GOLD, 0.95), e * sp);
    ctx.beginPath();
    ctx.arc(tx, ty, Math.max(1, size * 0.035), 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

function drawPlant(ctx, s, p) {
  const { headX, headY, waterY, size, grow, t } = p;
  const alpha = p.alpha * p.fade;
  if (alpha <= 0.01) return;

  // stem rises out of the water
  const top = waterY + (headY - waterY) * grow;
  ctx.save();
  ctx.globalAlpha = alpha;
  const sg = ctx.createLinearGradient(0, waterY, 0, top);
  sg.addColorStop(0, css(paletteAt(GOLD, 0.1), 1));
  sg.addColorStop(0.6, css(paletteAt(GOLD, 0.5), 1));
  sg.addColorStop(1, css(paletteAt(RED, 0.6), 1));
  ctx.strokeStyle = sg;
  ctx.lineWidth = Math.max(2, size * 0.09);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(headX, waterY);
  ctx.quadraticCurveTo(headX + size * 0.2, (waterY + top) / 2, headX, top);
  ctx.stroke();

  // soft red glow behind the head
  const glow = ctx.createRadialGradient(headX, headY, 0, headX, headY, size * 2.4);
  glow.addColorStop(0, css(paletteAt(RED, 0.5), 0.35 * p.bloom));
  glow.addColorStop(1, css(paletteAt(RED, 0), 0));
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(headX, headY, size * 2.4, 0, TAU);
  ctx.fill();
  ctx.globalCompositeOperation = 'source-over';

  // seven flowers, each opening after its own delay
  s.flowers.forEach((f) => {
    const e = smooth(0, 1, clamp((t - f.open) / 1.8));
    const ox = Math.cos(f.az) * size * (0.25 + 0.2 * e);
    const oy = Math.sin(f.az) * size * 0.05 - size * 0.1 * (1 - e);
    drawFlower(ctx, f, headX + ox, headY + oy, size * 0.75, e, t);
  });
  ctx.restore();
}

function drawSkyWater(ctx, s, W, H, waterY, t) {
  const sky = ctx.createLinearGradient(0, 0, 0, waterY);
  sky.addColorStop(0, css(SKY_TOP, 1));
  sky.addColorStop(1, css(SKY_BOT, 1));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, waterY);

  // stars
  s.stars.forEach((st) => {
    const tw = 0.4 + 0.6 * Math.sin(TAU * t / PERIOD + st.ph);
    ctx.fillStyle = css([255, 230, 200], 0.25 + 0.5 * tw);
    ctx.fillRect(st.x * W, st.y * waterY * 0.8, st.r, st.r);
  });

  const water = ctx.createLinearGradient(0, waterY, 0, H);
  water.addColorStop(0, css(WATER_TOP, 1));
  water.addColorStop(1, css(WATER_BOT, 1));
  ctx.fillStyle = water;
  ctx.fillRect(0, waterY, W, H - waterY);

  // gentle ripple lines on the surface
  ctx.strokeStyle = css(paletteAt(GOLD, 0.6), 0.05);
  ctx.lineWidth = 1;
  for (let i = 1; i < 14; i++) {
    const y = waterY + (H - waterY) * (i / 14) ** 1.6;
    ctx.beginPath();
    ctx.moveTo(W * 0.2 - i * 9, y);
    ctx.lineTo(W * 0.8 + i * 9, y);
    ctx.stroke();
  }
}

function drawShore(ctx, s, W, H, waterY, t) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  s.shore.forEach((sh) => {
    const x = sh.x * W;
    const y = waterY - H * 0.04;
    const light = 0.35 + 0.65 * smooth(-1, 1, Math.sin(TAU * t / PERIOD + sh.ph));
    const r = H * 0.012 * sh.s;
    const hgt = H * 0.05 * sh.s;
    ctx.strokeStyle = css(paletteAt(GOLD, 0.2), 0.5);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y - hgt);
    ctx.stroke();
    for (let j = 0; j < 6; j++) {
      const a = (j * TAU) / 6 + sh.ph;
      ctx.fillStyle = css(paletteAt(RED, 0.5), 0.7 * light);
      ctx.beginPath();
      ctx.ellipse(x + Math.cos(a) * r, y - hgt + Math.sin(a) * r, r * 0.9, r * 0.35, a, 0, TAU);
      ctx.fill();
    }
  });
  ctx.restore();
}

function drawKoi(ctx, W, H, waterY, t) {
  const a = (TAU * t) / PERIOD;
  const pos = (aa) => [W * 0.5 + Math.cos(aa) * W * 0.36, waterY + H * 0.14 + Math.sin(2 * aa) * H * 0.035];
  const [cx, cy] = pos(a);
  const vx = -Math.sin(a) * W * 0.36, vy = Math.cos(2 * a) * 2 * H * 0.035;
  const heading = Math.atan2(vy, vx);
  const sc = H / 900;

  // faint golden wake behind the koi
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let j = 1; j < 9; j++) {
    const [wx, wy] = pos(a - j * 0.05);
    ctx.fillStyle = css(paletteAt(GOLD, 0.8), 0.35 * (1 - j / 9));
    ctx.beginPath();
    ctx.arc(wx, wy, 2.2 * sc, 0, TAU);
    ctx.fill();
  }
  ctx.translate(cx, cy);
  ctx.rotate(heading);
  const L = 58 * sc, Wd = 15 * sc;
  ctx.save();
  ctx.translate(-L * 0.42, 0);
  ctx.rotate(Math.sin(t * TAU * 1.2) * 0.35);
  ctx.fillStyle = css(paletteAt(GOLD, 0.85), 0.95);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-L * 0.4, -Wd);
  ctx.lineTo(-L * 0.4, Wd);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  const bg = ctx.createLinearGradient(-L * 0.5, 0, L * 0.5, 0);
  bg.addColorStop(0, css(paletteAt(GOLD, 0.2), 1));
  bg.addColorStop(0.5, css(paletteAt(GOLD, 0.95), 1));
  bg.addColorStop(1, css(paletteAt(GOLD, 0.4), 1));
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.ellipse(0, 0, L * 0.5, Wd * 0.5, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = css(paletteAt(GOLD, 1), 0.9);
  ctx.beginPath();
  ctx.arc(L * 0.15, -Wd * 0.15, Wd * 0.18, 0, TAU);
  ctx.arc(-L * 0.05, Wd * 0.2, Wd * 0.14, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function updateEmbers(s, dt, t, x, y, size, melt) {
  const rng = s.rng;
  if (melt > 0.02 && melt < 0.99) {
    const n = Math.ceil(dt * 90 * melt);
    for (let i = 0; i < n; i++) {
      s.embers.push({
        x: x + (rng() - 0.5) * size * 1.6,
        y: y + (rng() - 0.5) * size * 0.6,
        vx: (rng() - 0.5) * 8,
        vy: -(10 + rng() * 22),
        life: 1.8 + rng() * 2.4,
        age: 0,
        r: 0.6 + rng() * 1.8,
        c: rng(),
      });
    }
  }
  for (const e of s.embers) {
    e.age += dt;
    e.x += e.vx * dt + Math.sin(e.age * 4 + e.c * 9) * 0.4;
    e.y += e.vy * dt;
    e.vy *= 0.995;
  }
  s.embers = s.embers.filter((e) => e.age < e.life && e.y > 0);
  if (s.embers.length > 600) s.embers.splice(0, s.embers.length - 600);
}

export default {
  id: 'spider-lily',
  seed: 2026,
  title: 'Spider Lily',
  kicker: 'Midnight Garden · No. 02',
  source: 'spider-lily',
  desc:
    'A red higanbana bursts open over dark water. Seven flowers unfold, their filaments scatter golden sparks, and the lily melts into embers that rise again as a new stem. Watch the water for a small golden koi.',

  init({ W, H, rng }) {
    const flowers = OPEN.map((open, i) => ({
      az: (i * TAU) / 7 + (rng() - 0.5) * 0.2,
      tilt: TILT[i],
      roll: rng() * TAU,
      open,
    }));
    const shore = Array.from({ length: 16 }, () => ({ x: rng(), s: 0.5 + rng() * 0.5, ph: rng() * TAU }));
    const stars = Array.from({ length: 90 }, () => ({ x: rng(), y: rng(), r: 0.8 + rng() * 1.6, ph: rng() * TAU }));
    return { flowers, shore, stars, embers: [], rng };
  },

  draw(ctx, { W, H, t, dt, state: s }) {
    const waterY = H * 0.7;
    const headX = W * 0.5, headY = H * 0.4;
    const size = H * 0.085;
    const grow = smooth(0, 2.4, t);                  // stem rises out of the water
    const fade = 1 - smooth(12.6, 14.8, t);          // plant dissolves, then regrows
    const melt = smooth(MELT_AT, MELT_AT + 2.6, t);
    const bloom = smooth(2.9, 6.0, t) * (1 - melt);

    drawSkyWater(ctx, s, W, H, waterY, t);
    drawShore(ctx, s, W, H, waterY, t);
    drawKoi(ctx, W, H, waterY, t);

    const p = { headX, headY, waterY, size, grow, t, fade, bloom, alpha: 1 };
    // faint reflection, flipped across the water line
    ctx.save();
    ctx.translate(0, waterY * 2);
    ctx.scale(1, -1);
    drawPlant(ctx, s, { ...p, alpha: 0.18 });
    ctx.restore();
    drawPlant(ctx, s, p);

    updateEmbers(s, dt, t, headX, headY, size, melt);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const e of s.embers) {
      const k = 1 - e.age / e.life;
      ctx.fillStyle = css(paletteAt(e.c < 0.5 ? RED : GOLD, 0.7 + 0.3 * e.c), 0.9 * k);
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.r, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  },
};
