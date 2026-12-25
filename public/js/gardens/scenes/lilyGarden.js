// Lily Garden — a new scene: rows of lilies, roses and daisies sway at dusk with fireflies between them.
import { TAU, PERIOD, smooth, mod, hex, paletteAt, css } from '../engine.js';

const RUBY = ['#2a0008', '#c8003a', '#ff1f5a', '#ffb3c8'].map(hex);
const GOLD = ['#3a1a00', '#c86a10', '#ffc852', '#fff2c2'].map(hex);
const PETAL = ['#fff0f4', '#ffb7cf', '#ff7fa5'].map(hex);
const STEM = hex('#1b5a34');

function head(ctx, kind, x, y, r, h) {
  if (kind === 0) {
    // lily: six pointed petals
    for (let i = 0; i < 6; i++) {
      const a = (i * TAU) / 6 + 0.2;
      ctx.fillStyle = css(paletteAt(RUBY, 0.1 + 0.6 * h), 0.9);
      ctx.beginPath();
      ctx.ellipse(x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5, r * 0.55, r * 0.18, a, 0, TAU);
      ctx.fill();
    }
    ctx.fillStyle = css(paletteAt(GOLD, 0.9), 0.9);
    ctx.beginPath();
    ctx.arc(x, y, r * 0.12, 0, TAU);
    ctx.fill();
  } else if (kind === 1) {
    // rose: nested rings
    for (let i = 3; i >= 0; i--) {
      ctx.fillStyle = css(paletteAt(RUBY, 0.2 + 0.25 * i + 0.3 * h), 0.9);
      ctx.beginPath();
      ctx.arc(x, y, r * (0.3 + 0.2 * i), 0, TAU);
      ctx.fill();
    }
  } else if (kind === 2) {
    // golden daisy
    for (let i = 0; i < 9; i++) {
      const a = (i * TAU) / 9;
      ctx.fillStyle = css(paletteAt(GOLD, 0.75 + 0.25 * h), 0.9);
      ctx.beginPath();
      ctx.ellipse(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.4, r * 0.14, a, 0, TAU);
      ctx.fill();
    }
    ctx.fillStyle = css(paletteAt(GOLD, 0.2), 1);
    ctx.beginPath();
    ctx.arc(x, y, r * 0.22, 0, TAU);
    ctx.fill();
  } else {
    // cosmos-style pink blossom: five round petals
    for (let i = 0; i < 5; i++) {
      const a = (i * TAU) / 5;
      ctx.fillStyle = css(paletteAt(PETAL, 0.3 + 0.7 * h), 0.92);
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5, r * 0.4, 0, TAU);
      ctx.fill();
    }
    ctx.fillStyle = css(paletteAt(GOLD, 1), 1);
    ctx.beginPath();
    ctx.arc(x, y, r * 0.16, 0, TAU);
    ctx.fill();
  }
}

export default {
  id: 'lily-garden',
  seed: 42,
  title: 'Lily Garden',
  kicker: 'A Field of Blooms',
  source: null,
  desc:
    'Rows of lilies, roses and daisies sway in the evening wind, with fireflies drifting between them. A new scene for the web, drawn in the same spirit as the Python pieces.',

  init({ rng }) {
    const plants = Array.from({ length: 110 }, () => ({
      x: rng(),
      z: 0.12 + rng() * 0.88,          // 0 = far, 1 = near
      ph: rng() * TAU,
      kind: Math.floor(rng() * 4),
      hue: rng(),
      tall: 0.7 + rng() * 0.6,
    }));
    plants.sort((a, b) => a.z - b.z);   // draw far plants first
    const flies = Array.from({ length: 60 }, () => ({ x: rng(), y: rng(), ph: rng() * TAU }));
    return { plants, flies };
  },

  draw(ctx, { W, H, t, state: s }) {
    const hor = H * 0.52;
    const turn = (TAU * t) / PERIOD;

    // dusk sky
    const sky = ctx.createLinearGradient(0, 0, 0, hor);
    sky.addColorStop(0, css(hex('#120a24'), 1));
    sky.addColorStop(0.7, css(hex('#4a2540'), 1));
    sky.addColorStop(1, css(hex('#8a4a5a'), 1));
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, hor);

    // moon
    const mx = W * 0.78, my = H * 0.18, mr = Math.min(W, H) * 0.045;
    const mg = ctx.createRadialGradient(mx, my, mr * 0.5, mx, my, mr * 4);
    mg.addColorStop(0, css(hex('#fff6fb'), 0.45));
    mg.addColorStop(1, css(hex('#fff6fb'), 0));
    ctx.fillStyle = mg;
    ctx.fillRect(mx - mr * 4, my - mr * 4, mr * 8, mr * 8);
    ctx.fillStyle = css(hex('#fff8ff'), 0.95);
    ctx.beginPath();
    ctx.arc(mx, my, mr, 0, TAU);
    ctx.fill();

    // grass
    const ground = ctx.createLinearGradient(0, hor, 0, H);
    ground.addColorStop(0, css(hex('#1a1424'), 1));
    ground.addColorStop(1, css(hex('#070a0c'), 1));
    ctx.fillStyle = ground;
    ctx.fillRect(0, hor, W, H - hor);

    // plants, far to near, swaying together in a loop
    for (const p of s.plants) {
      const depth = 0.35 + 0.9 * p.z;
      const bx = p.x * W;
      const by = hor + (H - hor) * (0.15 + 0.85 * p.z);
      const h = H * 0.2 * depth * p.tall;
      const sway = 0.08 * Math.sin(turn * 2 + p.ph) * (1 + 0.3 * p.z) * h;
      const hx = bx + sway, hy = by - h;

      ctx.strokeStyle = css(STEM, 0.5 + 0.5 * p.z);
      ctx.lineWidth = Math.max(1, 2.2 * depth);
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.quadraticCurveTo(bx + sway * 0.2, by - h * 0.5, hx, hy);
      ctx.stroke();

      // leaf
      ctx.fillStyle = css(STEM, 0.8);
      ctx.beginPath();
      ctx.ellipse(bx + sway * 0.5 + h * 0.08, by - h * 0.45, h * 0.12, h * 0.04, -0.5, 0, TAU);
      ctx.fill();

      head(ctx, p.kind, hx, hy, h * 0.22, p.hue);
    }

    // fireflies drifting between the flowers
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const f of s.flies) {
      const x = mod(f.x * W + Math.sin(turn + f.ph) * 40, W);
      const y = hor + mod(f.y * (H - hor) + Math.cos(turn + f.ph) * 20, H - hor);
      const glow = 0.5 + 0.5 * Math.sin(TAU * t * 2 + f.ph * 7);
      ctx.fillStyle = css(paletteAt(GOLD, 0.9), 0.15 + 0.7 * glow);
      ctx.beginPath();
      ctx.arc(x, y, 1.6, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  },
};
