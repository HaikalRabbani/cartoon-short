// kit/engine/motion.js
// Deterministic camera choreography & snappy cartoon character motion helpers (30 fps).
// Exposes window.M and global helpers: camFromKeys, whipPan, snapZoom, squashStretch, idle, blinkAt.

(function (global) {
  'use strict';

  const FPS = 30;

  // ---------------------------------------------------------------------------
  // 1. Math, Easing & Deterministic Hash Utilities
  // ---------------------------------------------------------------------------

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function lerpVec3(a, b, t) {
    return [
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t,
      a[2] + (b[2] - a[2]) * t,
    ];
  }

  function smoothstep(t) {
    const x = clamp(t, 0, 1);
    return x * x * (3 - 2 * x);
  }

  function smootherstep(t) {
    const x = clamp(t, 0, 1);
    return x * x * x * (x * (x * 6 - 15) + 10);
  }

  function easeInCubic(t) {
    const x = clamp(t, 0, 1);
    return x * x * x;
  }

  function easeOutCubic(t) {
    const x = 1 - clamp(t, 0, 1);
    return 1 - x * x * x;
  }

  function easeInOutCubic(t) {
    const x = clamp(t, 0, 1);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  }

  function easeOutBack(t, s = 1.70158) {
    const x = clamp(t, 0, 1) - 1;
    return 1 + x * x * ((s + 1) * x + s);
  }

  function easeOutExpo(t) {
    const x = clamp(t, 0, 1);
    return x === 1 ? 1 : 1 - Math.pow(2, -10 * x);
  }

  function applyEase(t, mode = 'smooth') {
    switch (mode) {
      case 'linear':
        return clamp(t, 0, 1);
      case 'snap':
      case 'expo':
        return easeOutExpo(t);
      case 'overshoot':
      case 'back':
        return easeOutBack(t);
      case 'in':
        return easeInCubic(t);
      case 'out':
        return easeOutCubic(t);
      case 'cubic':
        return easeInOutCubic(t);
      case 'smooth':
      default:
        return smootherstep(t);
    }
  }

  // Deterministic integer hash in [0, 1)
  function hash01(n) {
    let x = (Math.imul(n | 0, 374761393) + 668265263) | 0;
    x = Math.imul(x ^ (x >>> 13), 1274126177);
    return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
  }

  // Damped harmonic spring impulse for t >= 0 (in frames)
  function springImpulse(dt, { amp = 1, freq = 0.45, decay = 0.22 } = {}) {
    if (dt < 0) return 0;
    return amp * Math.exp(-decay * dt) * Math.sin(dt * freq * Math.PI * 2);
  }

  // ---------------------------------------------------------------------------
  // 2. Camera Keyframe Evaluator: camFromKeys(keys, f, { kicks, shakes })
  // ---------------------------------------------------------------------------

  function normalizeKey(k) {
    return {
      f: k.f ?? k.frame ?? k.at ?? 0,
      pos: k.pos || k.eye || [0, 1.5, 4.5],
      look: k.look || k.target || [0, 1.1, 0],
      fov: k.fov ?? 42,
      roll: k.roll ?? 0,
      ease: k.ease || 'smooth',
    };
  }

  function camFromKeys(keys, f, opts = {}) {
    if (!Array.isArray(keys) || keys.length === 0) {
      return { pos: [0, 1.5, 4.5], look: [0, 1.1, 0], fov: 42, roll: 0 };
    }

    const sorted = keys.map(normalizeKey).sort((a, b) => a.f - b.f);
    let pos;
    let look;
    let fov;
    let roll;

    if (f <= sorted[0].f) {
      pos = sorted[0].pos.slice();
      look = sorted[0].look.slice();
      fov = sorted[0].fov;
      roll = sorted[0].roll;
    } else if (f >= sorted[sorted.length - 1].f) {
      const last = sorted[sorted.length - 1];
      pos = last.pos.slice();
      look = last.look.slice();
      fov = last.fov;
      roll = last.roll;
    } else {
      let idx = 0;
      for (let i = 0; i < sorted.length - 1; i++) {
        if (f >= sorted[i].f && f <= sorted[i + 1].f) {
          idx = i;
          break;
        }
      }
      const k0 = sorted[idx];
      const k1 = sorted[idx + 1];
      const span = Math.max(0.0001, k1.f - k0.f);
      const rawT = (f - k0.f) / span;
      const t = applyEase(rawT, k1.ease || k0.ease);

      pos = lerpVec3(k0.pos, k1.pos, t);
      look = lerpVec3(k0.look, k1.look, t);
      fov = lerp(k0.fov, k1.fov, t);
      roll = lerp(k0.roll, k1.roll, t);
    }

    // Subtle organic breathing drift so held shots stay alive
    const drift = opts.drift ?? 0.014;
    if (drift > 0) {
      const time = f / FPS;
      pos[0] += Math.sin(time * 1.15) * drift;
      pos[1] += Math.cos(time * 0.85) * (drift * 0.7);
      look[0] += Math.cos(time * 0.95) * (drift * 0.45);
    }

    // Spring kicks (beat hits, impacts, sudden shock impulses)
    const kicks = opts.kicks || [];
    for (let i = 0; i < kicks.length; i++) {
      const k = kicks[i];
      const kf = k.f ?? k.at ?? 0;
      const dt = f - kf;
      if (dt < 0 || dt > 45) continue;

      const s = springImpulse(dt, {
        amp: k.amp ?? 1,
        freq: k.freq ?? 0.38,
        decay: k.decay ?? 0.24,
      });

      const dir = k.dir || [0, -0.06, -0.14];
      pos[0] += dir[0] * s;
      pos[1] += dir[1] * s;
      pos[2] += dir[2] * s;

      if (k.lookKick) {
        look[0] += k.lookKick[0] * s;
        look[1] += k.lookKick[1] * s;
        look[2] += k.lookKick[2] * s;
      }
      if (k.fovKick) fov += k.fovKick * s;
      if (k.rollKick) roll += k.rollKick * s;
    }

    // Procedural camera shakes (explosions, rumbling machinery, shouting)
    const shakes = opts.shakes || [];
    for (let i = 0; i < shakes.length; i++) {
      const sh = shakes[i];
      const start = sh.f ?? sh.start ?? 0;
      const dur = sh.dur ?? (sh.end !== undefined ? sh.end - start : 12);
      const dt = f - start;
      if (dt < 0 || dt > dur) continue;

      const env = Math.pow(1 - dt / Math.max(1, dur), sh.decay ?? 1.4);
      const amp = (sh.amp ?? 0.06) * env;
      const seedBase = Math.floor(f * (sh.freq ?? 1.7)) + i * 97;

      const sx = (hash01(seedBase * 3 + 1) - 0.5) * 2 * amp;
      const sy = (hash01(seedBase * 3 + 2) - 0.5) * 2 * amp;
      const sr = (hash01(seedBase * 3 + 3) - 0.5) * 2 * (amp * 0.35);

      pos[0] += sx;
      pos[1] += sy;
      look[0] += sx * 0.65;
      look[1] += sy * 0.65;
      roll += sr;
    }

    // Optional direct application to a THREE.PerspectiveCamera
    if (opts.camera) {
      opts.camera.position.set(pos[0], pos[1], pos[2]);
      opts.camera.lookAt(look[0], look[1], look[2]);
      if (opts.camera.fov !== fov) {
        opts.camera.fov = fov;
        opts.camera.updateProjectionMatrix();
      }
      if (roll) opts.camera.rotation.z += roll;
    }

    return { pos, look, fov, roll };
  }

  // ---------------------------------------------------------------------------
  // 3. Snappy Camera Transitions: whipPan & snapZoom
  // ---------------------------------------------------------------------------

  function whipPan(f, startF, durF = 7, fromPos, toPos, fromLook, toLook, opts = {}) {
    const dur = Math.max(1, durF);
    const rawT = clamp((f - startF) / dur, 0, 1);
    const t = smootherstep(rawT);

    // Subtle cartoon roll tilt peaking mid-whip
    const peakRoll = opts.roll ?? 0.045;
    const dirSign = Math.sign((toLook[0] - fromLook[0]) || (toPos[0] - fromPos[0]) || 1);
    const roll = Math.sin(rawT * Math.PI) * peakRoll * -dirSign;

    // Slight FOV widening mid-pan enhances speed sensation
    const baseFov = opts.fov ?? 42;
    const fov = baseFov + Math.sin(rawT * Math.PI) * (opts.fovBoost ?? 4.5);

    return {
      pos: lerpVec3(fromPos, toPos, t),
      look: lerpVec3(fromLook, toLook, t),
      fov,
      roll,
      progress: rawT,
    };
  }

  function snapZoom(
    f,
    startF,
    durF = 6,
    baseFov = 42,
    targetFov = 26,
    { holdF = 0, returnDurF = 0, overshoot = 0.08 } = {}
  ) {
    if (f <= startF) return baseFov;

    const inEnd = startF + Math.max(1, durF);
    if (f <= inEnd) {
      const t = (f - startF) / Math.max(1, durF);
      const eased = easeOutBack(t, 1.70158 * (overshoot / 0.08));
      return lerp(baseFov, targetFov, eased);
    }

    if (holdF > 0 && returnDurF > 0) {
      const holdEnd = inEnd + holdF;
      if (f <= holdEnd) return targetFov;
      const outEnd = holdEnd + returnDurF;
      if (f <= outEnd) {
        const tOut = smootherstep((f - holdEnd) / returnDurF);
        return lerp(targetFov, baseFov, tOut);
      }
      return baseFov;
    }

    return targetFov;
  }

  // ---------------------------------------------------------------------------
  // 4. Cartoon Character Motion: squashStretch, idle & blinkAt
  // ---------------------------------------------------------------------------

  function squashStretch(f, startF, durF = 10, { amp = 0.22, freq = 2.0, axis = 'y' } = {}) {
    const dt = f - startF;
    if (dt < 0 || dt > durF) {
      return { sx: 1, sy: 1, sz: 1, torsoSquash: 0 };
    }

    const env = Math.pow(1 - dt / Math.max(1, durF), 1.35);
    const wave = Math.sin((dt / Math.max(1, durF)) * Math.PI * freq) * amp * env;

    let sx = 1;
    let sy = 1;
    let sz = 1;

    if (axis === 'x') {
      sx = clamp(1 + wave, 0.55, 1.6);
      const inv = 1 / Math.sqrt(sx);
      sy = inv;
      sz = inv;
    } else {
      sy = clamp(1 + wave, 0.55, 1.6);
      const inv = 1 / Math.sqrt(sy);
      sx = inv;
      sz = inv;
    }

    // Compatible directly with T.castFront(..., { torsoSquash })
    const torsoSquash = clamp(-wave * 1.1, -0.3, 0.35);
    return { sx, sy, sz, torsoSquash };
  }

  function idle(f, seed = 1, { amp = 1, bpm = 68 } = {}) {
    const phase = hash01(seed * 131 + 17) * Math.PI * 2;
    const freqHz = bpm / 60;
    const t = (f / FPS) * freqHz * Math.PI * 2 + phase;

    const breath = Math.sin(t);
    const sway = Math.sin(t * 0.5 + 1.1);

    return {
      bobY: breath * 0.012 * amp,
      swayX: sway * 0.008 * amp,
      tiltZ: sway * 0.018 * amp,
      torsoSquash: breath * 0.028 * amp,
      scaleY: 1 + breath * 0.012 * amp,
      scaleX: 1 - breath * 0.006 * amp,
    };
  }

  function blinkAt(f, seed = 1, { interval = 96, dur = 4, doubleChance = 0.24 } = {}) {
    const step = Math.max(24, interval);
    const offset = Math.floor(hash01(seed * 53 + 7) * step);
    const shifted = f + offset;
    const cycle = Math.floor(shifted / step);
    const localF = shifted % step;

    // Jitter exact blink frame inside each cycle deterministically
    const jitter = Math.floor(hash01(cycle * 997 + seed * 31) * Math.max(1, step * 0.45));
    const blinkStart = jitter;

    if (localF >= blinkStart && localF < blinkStart + dur) {
      return true;
    }

    // Occasional natural double-blink
    const hasDouble = hash01(cycle * 613 + seed * 19) < doubleChance;
    if (hasDouble) {
      const secondStart = blinkStart + dur + 4;
      if (localF >= secondStart && localF < secondStart + Math.max(3, dur - 1)) {
        return true;
      }
    }

    return false;
  }

  // Convenience helper to animate a character card mesh in one line inside worldState(W_, f)
  function applyCardMotion(card, f, seed = 1, opts = {}) {
    if (!card) return null;
    const idl = idle(f, seed, opts.idle);
    const blink = blinkAt(f, seed, opts.blink);
    const ss = opts.squash ? squashStretch(f, opts.squash.f, opts.squash.dur, opts.squash) : { sx: 1, sy: 1, sz: 1, torsoSquash: 0 };

    const basePos = opts.basePos || [card.position.x, card.position.y, card.position.z];
    card.position.set(basePos[0] + idl.swayX, basePos[1] + idl.bobY, basePos[2]);
    card.rotation.z = (opts.baseTilt || 0) + idl.tiltZ;
    card.scale.set(idl.scaleX * ss.sx, idl.scaleY * ss.sy, ss.sz);

    if (card.userData && typeof card.userData.redraw === 'function') {
      const nextState = Object.assign({}, opts.state || {}, {
        blink,
        torsoSquash: (opts.state?.torsoSquash ?? 0) + idl.torsoSquash + ss.torsoSquash,
      });
      card.userData.redraw(nextState);
    }

    return { idle: idl, blink, squash: ss };
  }

  // Parabolic arc helper (for thrown objects, falling debris, or comic jumps)
  function arcMove(f, startF, durF, fromPos, toPos, apexHeight = 1.2) {
    const t = clamp((f - startF) / Math.max(1, durF), 0, 1);
    const pos = lerpVec3(fromPos, toPos, t);
    pos[1] += 4 * apexHeight * t * (1 - t);
    return pos;
  }

  // ---------------------------------------------------------------------------
  // 5. Export Namespace window.M + Global Aliases
  // ---------------------------------------------------------------------------

  const M = {
    FPS,
    clamp,
    lerp,
    lerpVec3,
    smoothstep,
    smootherstep,
    easeInCubic,
    easeOutCubic,
    easeInOutCubic,
    easeOutBack,
    easeOutExpo,
    applyEase,
    hash01,
    springImpulse,
    camFromKeys,
    whipPan,
    snapZoom,
    squashStretch,
    idle,
    blinkAt,
    applyCardMotion,
    arcMove,
  };

  global.M = M;
  global.camFromKeys = camFromKeys;
  global.whipPan = whipPan;
  global.snapZoom = snapZoom;
  global.squashStretch = squashStretch;
  global.idle = idle;
  global.blinkAt = blinkAt;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = M;
  }
})(typeof window !== 'undefined' ? window : globalThis);