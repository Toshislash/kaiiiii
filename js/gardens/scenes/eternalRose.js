// Eternal Rose — a ruby rose blooming in golden dust. Petals are placed on a golden-angle spiral.
import { TAU, PERIOD, GOLDEN, smooth, mod, hex, paletteAt, css } from '../engine.js';

const RUBY = ['#2a0008', '#c8003a', '#ff1f5a', '#ff8fb0'].map(hex);
const EDGE = hex('#ffd0dc');
const LEAF = ['#04210f', '#1a9450', '#9effb0'].map(hex);
const GOLD = hex('#ffc852');
const GOLD_HI = hex('#fff2c2');
const N = 72;

export default {
  id: 'eternal-rose',
  seed: 7,
  title: 'Eternal Rose',
  kicker: 'Ruby Bloom',
  source: 'eternal-rose',
  desc:
    'Ruby-red roses grow and bloom in a slow loop, surrounded by golden dust, leaves and drifting petals.',

  init({ rng }) {
    const motes = Array.from({ length: 140 }, () => ({ x: rng(), y: rng(), ph: rng() * TAU, s: 0.5 + rng() }));
    const petals = Array.from({ length: 26 }, () => ({ x: rng(), y: rng(), ph: rng() * TAU, a: rng() * TAU }));
    return { motes, petals };
  },

  draw(ctx, { W, H, t, state: s }) {
    const cx = W * 0.5, cy = H * 0.42;
    const R = Math.min(W, H) * 0.2;
    const bloom = smooth(0, 9, t);
    const fade = 1 - smooth(14.2, 15, t);
    const rot = 0.15 * Math.sin((TAU * t) / PERIOD);

    // background: a plum-tinted glow
    const bg = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(W, H) * 0.75);
    bg.addColorStop(0, css(hex('#2a0a18'), 1));
    bg.addColorStop(1, css(hex('#050108'), 1));
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // stems and leaves sway below the bloom
    const sway = 0.04 * Math.sin((TAU * t) / PERIOD * 2);
    ctx.save();
    ctx.globalAlpha = fade * smooth(0, 4, t);
    const sx = cx + sway * W;
    const stem = ctx.createLinearGradient(0, cy + R, 0, H);
    stem.addColorStop(0, css(LEAF[1], 1));
    stem.addColorStop(1, css(LEAF[0], 1));
    ctx.strokeStyle = stem;
    ctx.lineWidth = Math.max(2, R * 0.05);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, cy + R * 0.7);
    ctx.bezierCurveTo(sx - R * 0.3, cy + R * 2, sx + R * 0.3, H * 0.85, cx + sway * W * 1.5, H);
    ctx.stroke();
    for (const [dy, side] of [[0.45, 1], [0.7, -1]]) {
      const lx = cx + sway * W * 0.5 + side * R * 0.9;
      const ly = cy + R * (1 + dy);
      ctx.fillStyle = css(LEAF[1], 0.85);
      ctx.beginPath();
      ctx.ellipse(lx, ly, R * 0.55, R * 0.2, side * 0.5, 0, TAU);
      ctx.fill();
    }
    ctx.restore();

    // the rose: petals appear from the centre outward on a golden-angle spiral
    ctx.save();
    ctx.globalAlpha = fade;
    for (let i = 0; i < N; i++) {
      const f = i / N;
      const grow = smooth(f * 0.7, f * 0.7 + 0.3, bloom);
      if (grow <= 0) continue;
      const ang = i * GOLDEN + rot;
      const r = R * (0.15 + 0.85 * Math.sqrt(f)) * (0.5 + 0.5 * grow);
      const px = cx + Math.cos(ang) * r * 0.6;
      const py = cy + Math.sin(ang) * r * 0.5;
      const len = R * (0.22 + 0.2 * f) * grow;
      const wid = len * 0.55;
      ctx.fillStyle = css(paletteAt(RUBY, 0.1 + 0.9 * f), 0.8);
      ctx.beginPath();
      ctx.ellipse(px, py, len, wid, ang, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = css(EDGE, 0.18 * grow);
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    // golden heart
    const heart = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 0.22);
    heart.addColorStop(0, css(GOLD_HI, 1));
    heart.addColorStop(1, css(GOLD, 0));
    ctx.fillStyle = heart;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 0.22, 0, TAU);
    ctx.fill();
    ctx.restore();

    // golden dust floats upward and sways
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const m of s.motes) {
      const x = mod(m.x * W + Math.sin((TAU * t) / PERIOD + m.ph) * 26, W);
      const y = mod(m.y * H - (t / PERIOD) * H * 0.2, H);
      const tw = 0.5 + 0.5 * Math.sin(TAU * t * 2 + m.ph);
      ctx.fillStyle = css(GOLD, (0.25 + 0.55 * tw) * fade);
      ctx.beginPath();
      ctx.arc(x, y, 1.1 * m.s, 0, TAU);
      ctx.fill();
    }
    // a few pink petals drift down the frame
    for (const p of s.petals) {
      const x = mod(p.x * W + Math.sin((TAU * t) / PERIOD + p.ph) * 30, W);
      const y = mod(p.y * H + (t / PERIOD) * H, H);
      ctx.fillStyle = css(RUBY[3], 0.6 * fade);
      ctx.beginPath();
      ctx.ellipse(x, y, 5, 2.4, p.a + t * 0.5, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  },
};
