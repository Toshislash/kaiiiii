// Sakura Tunnel — a moonlit cherry-blossom avenue with lanterns and falling petals.
import { TAU, PERIOD, mod, clamp, hex, paletteAt, css } from '../engine.js';

const PINK = ['#17092e', '#752a56', '#ec6d9e', '#ffbfd6', '#fff3f7'].map(hex);
const BARK = ['#0d0716', '#21152a', '#523a46'].map(hex);
const LANTERN = hex('#ffb060');
const LZ = 24;        // length of one repeating stretch of the avenue
const SPEED = LZ / PERIOD;   // walking speed chosen so one loop = exactly one stretch
const EYE = 1.65;

export default {
  id: 'sakura-tunnel',
  seed: 11,
  title: 'Sakura Tunnel',
  kicker: 'Moonlit Avenue',
  source: 'sakura-tunnel',
  desc:
    'A procedural walk through a moonlit cherry-blossom avenue, with glowing lanterns, drifting petals and reflective stone paths.',

  init({ rng }) {
    const trees = [];
    for (let k = 0; k < LZ / 8; k++) {
      for (const side of [-1, 1]) {
        const blooms = Array.from({ length: 14 }, () => ({
          dx: (rng() - 0.5) * 2.6, dy: (rng() - 0.5) * 1.6, dz: (rng() - 0.5) * 2.2,
          r: 0.45 + rng() * 0.5, c: rng(),
        }));
        trees.push({ z0: k * 8 + rng() * 1.5, x: side * (3.8 + rng() * 0.8), h: 4.2 + rng() * 1.2, blooms });
      }
    }
    const lanterns = [];
    for (let k = 0; k < LZ / 12; k++) for (const side of [-1, 1]) lanterns.push({ z0: k * 12 + 6, x: side * 2.6 });
    const petals = Array.from({ length: 180 }, () => ({
      x: (rng() - 0.5) * 10, y: rng(), z: rng() * LZ, ph: rng() * TAU, s: 0.6 + rng() * 0.6,
    }));
    return { trees, lanterns, petals };
  },

  draw(ctx, { W, H, t, state: s }) {
    const HOR = H * 0.56;
    const F = H * 0.75;
    const cx = W * 0.5;
    const project = (x, y, z) => [cx + (x * F) / z, HOR - ((y - EYE) * F) / z];
    const zOf = (z0) => mod(z0 - SPEED * t, LZ) + 1.4;
    const fogAlpha = (z) => clamp(1.15 - z / (LZ * 0.85));

    // sky
    const sky = ctx.createLinearGradient(0, 0, 0, HOR);
    sky.addColorStop(0, css(hex('#0b0518'), 1));
    sky.addColorStop(1, css(hex('#3d1d3d'), 1));
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, HOR);

    // moon with glow
    const mx = W * 0.72, my = H * 0.16, mr = Math.min(W, H) * 0.05;
    const mg = ctx.createRadialGradient(mx, my, mr * 0.5, mx, my, mr * 4);
    mg.addColorStop(0, css(hex('#fff6fb'), 0.5));
    mg.addColorStop(1, css(hex('#fff6fb'), 0));
    ctx.fillStyle = mg;
    ctx.fillRect(mx - mr * 4, my - mr * 4, mr * 8, mr * 8);
    ctx.fillStyle = css(hex('#fff8ff'), 0.95);
    ctx.beginPath();
    ctx.arc(mx, my, mr, 0, TAU);
    ctx.fill();

    // ground and stone path converging to the horizon
    const ground = ctx.createLinearGradient(0, HOR, 0, H);
    ground.addColorStop(0, css(hex('#2a1528'), 1));
    ground.addColorStop(1, css(hex('#0a0510'), 1));
    ctx.fillStyle = ground;
    ctx.fillRect(0, HOR, W, H - HOR);
    ctx.strokeStyle = css(hex('#c0a0c8'), 0.12);
    ctx.lineWidth = 1;
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(cx + i * W * 0.04, H);
      ctx.lineTo(cx + i * W * 0.004, HOR);
      ctx.stroke();
    }

    // trees and lanterns, back to front
    const items = [];
    for (const tr of s.trees) items.push({ z: zOf(tr.z0), kind: 'tree', tr });
    for (const ln of s.lanterns) items.push({ z: zOf(ln.z0), kind: 'lantern', ln });
    items.sort((a, b) => b.z - a.z);

    for (const it of items) {
      const z = it.z;
      if (it.kind === 'tree') {
        const { tr } = it;
        const base = project(tr.x, 0, z), top = project(tr.x, tr.h, z);
        const sc = F / z;
        ctx.globalAlpha = fogAlpha(z);
        ctx.strokeStyle = css(BARK[1], 1);
        ctx.lineWidth = Math.max(1, 0.22 * sc);
        ctx.beginPath();
        ctx.moveTo(base[0], base[1]);
        ctx.lineTo(top[0], top[1]);
        ctx.stroke();
        for (const b of tr.blooms) {
          const [px, py] = project(tr.x + b.dx, tr.h + b.dy, z + b.dz);
          ctx.fillStyle = css(paletteAt(PINK, 0.45 + 0.5 * b.c), 0.85);
          ctx.beginPath();
          ctx.arc(px, py, Math.max(1, b.r * sc), 0, TAU);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      } else {
        const [lx, ly] = project(it.ln.x, 2.4, z);
        const r = Math.max(3, (F / z) * 0.5);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const lg = ctx.createRadialGradient(lx, ly, 0, lx, ly, r * 4);
        lg.addColorStop(0, css(LANTERN, 0.7 * fogAlpha(z)));
        lg.addColorStop(1, css(LANTERN, 0));
        ctx.fillStyle = lg;
        ctx.fillRect(lx - r * 4, ly - r * 4, r * 8, r * 8);
        ctx.restore();
      }
    }

    // falling petals in 3D
    ctx.save();
    for (const p of s.petals) {
      const z = zOf(p.z);
      const y = mod(p.y * 6 - (t / PERIOD) * 6, 6) + 0.5;
      const x = p.x + Math.sin((TAU * t) / PERIOD + p.ph) * 0.4;
      const [px, py] = project(x, y, z);
      const sz = Math.max(0.8, p.s * (F / z) * 0.06);
      ctx.fillStyle = css(paletteAt(PINK, 0.8 + 0.2 * p.s), 0.8 * fogAlpha(z));
      ctx.beginPath();
      ctx.ellipse(px, py, sz, sz * 0.55, p.ph + t, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  },
};
