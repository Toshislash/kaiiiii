// Shared engine for every garden scene: sizing, a seamless 15-second loop clock,
// pause, save-as-PNG, and small math helpers. Scenes only need to draw.

export const PERIOD = 15;                 // seconds in one seamless loop (matches the Python originals)
export const TAU = Math.PI * 2;
export const GOLDEN = Math.PI * (3 - Math.sqrt(5));

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const smooth = (a, b, x) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };
export const mod = (x, m) => ((x % m) + m) % m;

// '#rrggbb' -> [r, g, b] in 0..255
export const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const mixRGB = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

// Sample a colour ramp (array of [r,g,b]) at t in 0..1
export function paletteAt(pal, t) {
  const x = clamp(t) * (pal.length - 1);
  const i = Math.min(pal.length - 2, Math.floor(x));
  return mixRGB(pal[i], pal[i + 1], x - i);
}

export const css = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${clamp(a)})`;

// Creates the live canvas. `scene` objects look like:
//   { id, seed, init({W,H,rng}) -> state, draw(ctx, {W,H,t,dt,state}) }
// Drawing receives t = loop time in 0..PERIOD.
export function createStage(canvas) {
  const ctx = canvas.getContext('2d');
  let scene = null, state = null;
  let W = 0, H = 0, dpr = 1;
  let paused = false;
  let elapsed = 0;
  let last = performance.now();

  function fit() {
    const r = canvas.getBoundingClientRect();
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = Math.max(320, r.width);
    H = Math.max(240, r.height);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (scene) state = scene.init({ W, H, rng: mulberry32(scene.seed) });
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!paused) elapsed += dt;
    if (scene) {
      ctx.save();
      scene.draw(ctx, { W, H, t: mod(elapsed, PERIOD), dt: paused ? 0 : dt, state });
      ctx.restore();
    }
    requestAnimationFrame(frame);
  }

  window.addEventListener('resize', fit);
  fit();
  requestAnimationFrame(frame);

  return {
    setScene(s) { scene = s; elapsed = 0; fit(); },
    togglePause() { paused = !paused; return paused; },
    isPaused: () => paused,
    save(name) {
      canvas.toBlob((blob) => {
        if (!blob) return;
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = name + '.png';
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      }, 'image/png');
    },
  };
}
