// Golden Koi II — The Mandala. Eight koi circle a luminous lotus with ripples on the water.
import { TAU, PERIOD, smooth, mod, hex, paletteAt, css } from '../engine.js';

const GOLD = ['#190900', '#9a3d0a', '#ffa01f', '#ffe075', '#fffadb'].map(hex);
const IVORY = ['#29262b', '#a89c94', '#f0e0c8', '#fff2d9', '#fffffa'].map(hex);
const LOTUS = ['#380814', '#db4a4d', '#ff944f', '#ffd69e', '#fffaf0'].map(hex);

export default {
  id: 'golden-koi-mandala',
  seed: 5,
  title: 'Golden Koi II — The Mandala',
  kicker: 'Eightfold Mandala',
  source: 'golden-koi-mandala',
  desc:
    'A golden koi transforms into a rotating mandala of golden and ivory fish around a luminous lotus, with ripples and golden trails on still water.',

  init() {
    return {};
  },

  draw(ctx, { W, H, t }) {
    const cx = W * 0.5, cy = H * 0.5;
    const R = Math.min(W, H) * 0.34;
    const turn = (TAU * t) / PERIOD;

    // dark water with a soft centre glow
    const bg = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(W, H) * 0.7);
    bg.addColorStop(0, css(hex('#0a1420'), 1));
    bg.addColorStop(1, css(hex('#010205'), 1));
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // ripples expand every 2.5 seconds
    ctx.save();
    ctx.lineWidth = 1.2;
    for (let k = 0; k < 4; k++) {
      const rr = mod(t / 2.5 + k / 4, 1);
      ctx.strokeStyle = css(paletteAt(GOLD, 0.7), 0.25 * (1 - rr));
      ctx.beginPath();
      ctx.arc(cx, cy, R * 1.7 * rr, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();

    // lotus, turning slowly back and forth
    const rot = 0.3 * Math.sin(turn);
    ctx.save();
    ctx.translate(cx, cy);
    for (let layer = 0; layer < 2; layer++) {
      const n = 8;
      for (let i = 0; i < n; i++) {
        const a = rot + (i * TAU) / n + layer * (TAU / (2 * n));
        const len = R * (layer ? 0.2 : 0.3);
        const wid = len * 0.42;
        ctx.fillStyle = css(paletteAt(LOTUS, layer ? 0.7 : 0.35 + 0.1 * (i % 2)), 0.85);
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * len * 0.9, Math.sin(a) * len * 0.9, len, wid, a, 0, TAU);
        ctx.fill();
      }
    }
    const core = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 0.14);
    core.addColorStop(0, css(paletteAt(LOTUS, 1), 1));
    core.addColorStop(1, css(paletteAt(GOLD, 0.8), 0));
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(0, 0, R * 0.14, 0, TAU);
    ctx.fill();
    ctx.restore();

    // eight koi on a ring, alternating direction and colour
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 8; k++) {
      const dir = k % 2 ? -1 : 1;
      const pal = k % 2 ? IVORY : GOLD;
      const base = (k * TAU) / 8 + dir * turn;
      const rk = R * (0.78 + 0.08 * Math.sin(turn * 2 + k));
      const wag = Math.sin(TAU * t + k) * 0.35;

      // golden trail behind each fish
      for (let j = 1; j < 7; j++) {
        const a = base - dir * j * 0.07;
        ctx.fillStyle = css(paletteAt(GOLD, 0.8), 0.3 * (1 - j / 7));
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * rk, cy + Math.sin(a) * rk, 2.2, 0, TAU);
        ctx.fill();
      }

      const px = cx + Math.cos(base) * rk, py = cy + Math.sin(base) * rk;
      const heading = base + (dir > 0 ? Math.PI / 2 : -Math.PI / 2);
      const L = R * 0.36, Wd = L * 0.2;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(heading);
      ctx.shadowColor = css(paletteAt(GOLD, 0.9), 0.7);
      ctx.shadowBlur = 14;
      ctx.save();
      ctx.translate(-L * 0.42, 0);
      ctx.rotate(wag);
      ctx.fillStyle = css(paletteAt(pal, 0.85), 0.95);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-L * 0.4, -Wd);
      ctx.lineTo(-L * 0.4, Wd);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = css(paletteAt(pal, 0.6), 1);
      ctx.beginPath();
      ctx.ellipse(0, 0, L * 0.5, Wd * 0.5, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = css(paletteAt(pal, 1), 0.85);
      ctx.beginPath();
      ctx.arc(L * 0.15, -Wd * 0.15, Wd * 0.2, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  },
};
