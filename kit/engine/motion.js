// Motion helpers: snappy, articulated, continuous movement for cameras and cards.
// Import in story.js:  import { M, camFromKeys, whipPan, snapZoom, squashStretch, springShake, idle, blinkAt, walk, q } from './motion.js';
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const lerp3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
export const ramp = (f, a, b) => clamp((f - a) / Math.max(1e-6, b - a));

export const M = {
  linear: (t) => clamp(t),
  smooth: (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); },
  easeOut: (t) => 1 - Math.pow(1 - clamp(t), 3),
  easeOutQuart: (t) => 1 - Math.pow(1 - clamp(t), 4),
  easeIn: (t) => Math.pow(clamp(t), 3),
  easeInOut: (t) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; },
  back: (t, s = 1.7) => { t = clamp(t) - 1; return t * t * ((s + 1) * t + s) + 1; },
  anticip: (t, s = 0.12) => { t = clamp(t); return t < 0.25 ? -s * Math.sin(t / 0.25 * Math.PI) : M.back((t - 0.25) / 0.75); },
  spring: (t, freq = 3, damp = 5) => { t = Math.max(0, t); return 1 - Math.exp(-damp * t) * Math.cos(freq * 2 * Math.PI * t); },
};

/** Centripetal Catmull-Rom through 3D points; u in [0,1] over the whole path. */
export const spline = (pts, u) => {
  const n = pts.length - 1, x = clamp(u) * n, i = Math.min(n - 1, Math.floor(x)), t = x - i;
  const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n, i + 2)];
  return p1.map((_, k) => 0.5 * ((2 * p1[k]) + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t * t * t));
};

/** Fast whip-pan camera transition between two subjects/locations (6-10 frames). */
export const whipPan = (fromCam, toCam, f, f0, dur = 8) => {
  const t = M.easeOutQuart(ramp(f, f0, f0 + dur));
  const midBump = Math.sin(t * Math.PI) * 2.5;
  return {
    pos: lerp3(fromCam.pos, toCam.pos, t),
    look: lerp3(fromCam.look, toCam.look, t),
    fov: lerp(fromCam.fov || 40, toCam.fov || 40, t) + midBump,
    roll: lerp(fromCam.roll || 0, toCam.roll || 0, t) + Math.sin(t * Math.PI) * 2.2,
  };
};

/** Dramatic snap push-in with optional Dutch roll on reveals/twists. */
export const snapZoom = (baseCam, f, f0, dur = 10, fovScale = 0.74, rollDelta = -3.5) => {
  const t = M.back(ramp(f, f0, f0 + dur), 1.35);
  return {
    ...baseCam,
    fov: (baseCam.fov || 40) * lerp(1, fovScale, t),
    roll: (baseCam.roll || 0) + rollDelta * t,
  };
};

/** Damped spring shake offset for heavy impacts, explosions, or collisions. */
export const springShake = (f, f0, amp = 0.08, dur = 10) => {
  const d = f - f0;
  if (d < 0 || d >= dur) return { dx: 0, dy: 0, dz: 0, dRoll: 0 };
  const env = Math.pow(1 - d / dur, 1.6);
  const s1 = Math.sin(d * 2.35) * env * amp;
  const s2 = Math.cos(d * 3.1) * env * amp;
  return { dx: s1 * 1.4, dy: s2 * 2.2, dz: s1 * 1.1, dRoll: s1 * 24 };
};

/** Squash-and-stretch scale multiplier { sx, sy } for snappy cartoon reactions/pops. */
export const squashStretch = (f, f0, amp = 0.14, dur = 11) => {
  const d = f - f0;
  if (d < 0 || d >= dur) return { sx: 1, sy: 1 };
  const t = d / dur;
  const wave = Math.sin(t * Math.PI * 2.5) * Math.exp(-3.2 * t) * amp;
  return { sx: 1 - wave * 0.85, sy: 1 + wave };
};

/** Camera from keys {f,pos,look,fov,roll,ease?,path?}.
 *  Every hold creeps so nothing freezes; supports kicks and damped spring shakes. */
export const camFromKeys = (K, f, { creep = 0.0014, kicks = [], shakes = [] } = {}) => {
  let c;
  if (f <= K[0].f) c = { ...K[0] };
  else if (f >= K[K.length - 1].f) c = { ...K[K.length - 1] };
  else {
    const i = K.findIndex((k, j) => f >= k.f && f <= K[j + 1].f), a = K[i], b = K[i + 1];
    const ease = M[b.ease || 'smooth'] || M.smooth, t = ease((f - a.f) / Math.max(1, b.f - a.f));
    if (b.path) {
      const pts = [a.pos, ...b.path, b.pos];
      c = { pos: spline(pts, t), look: lerp3(a.look, b.look, t), fov: lerp(a.fov, b.fov, t), roll: lerp(a.roll || 0, b.roll || 0, t) };
    } else {
      c = { pos: lerp3(a.pos, b.pos, t), look: lerp3(a.look, b.look, t), fov: lerp(a.fov, b.fov, t), roll: lerp(a.roll || 0, b.roll || 0, t) };
    }
  }
  c.fov *= 1 - creep * Math.max(0, f - K[0].f) * 0.15;
  for (const k of kicks) {
    const d = f - k.f;
    if (d >= 0 && d < 7) {
      const s = (d % 2 ? -1 : 1) * k.a * (1 - d / 7);
      c.look = [c.look[0], c.look[1] + s * 3, c.look[2] + s * 2];
      c.roll = (c.roll || 0) + s * 20;
    }
  }
  for (const sh of shakes) {
    const off = springShake(f, sh.f, sh.a ?? 0.08, sh.dur ?? 10);
    if (off.dRoll !== 0) {
      c.look = [c.look[0] + off.dx, c.look[1] + off.dy, c.look[2] + off.dz];
      c.roll = (c.roll || 0) + off.dRoll;
    }
  }
  return c;
};

/** Idle life for a card: breathing bob + small sway + head micro-nod, deterministic per seed. */
export const idle = (f, seed = 1) => ({
  bob: 0.007 * Math.sin((f + seed * 11) * 0.12),
  tilt: 1.4 * Math.sin((f + seed * 7) * 0.055),
  headTilt: 1.8 * Math.sin((f + seed * 5) * 0.042 + 1),
});

/** Blink: 4-frame lid every 0.5-2.3 s. */
export const blinkAt = (f, seed) => {
  const per = 38 + (seed * 17) % 31, ph = (f + seed * 13) % per;
  return ph < 2 ? 0.5 : ph < 4 ? 1 : 0;
};

/** Walk: phase for step cycles + planted travel. speed m/s, stride m. */
export const walk = (f, f0, speed = 1.1, stride = 0.8) => {
  const t = Math.max(0, f - f0) / 30;
  return { dist: t * speed, phase: (t * speed / (2 * stride)) % 1 };
};

/** Round values used in card keys so canvas redraws happen only when the pose visibly changes. */
export const q = (x, n = 2) => Math.round(x * 10 ** n) / 10 ** n;