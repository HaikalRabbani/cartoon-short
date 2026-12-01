// kit/engine/paint.js
// Deterministic hand-painted procedural texture & diegetic prop generator for cartoon-short.
// Exposes window.P (each generator returns an HTMLCanvasElement ready for THREE.CanvasTexture
// or FX3D.createDiegeticPlane(canvas, w, h)).

(function (global) {
  'use strict';

  const INK = '#18181b';

  // ---------------------------------------------------------------------------
  // 1. Deterministic PRNG & Color / Canvas Utilities
  // ---------------------------------------------------------------------------

  function hashSeed(seed) {
    if (seed === undefined || seed === null) return 1337;
    if (typeof seed === 'number') return (seed >>> 0) || 1337;
    const str = String(seed);
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function mulberry32(seed) {
    let a = hashSeed(seed);
    return function () {
      let t = (a += 0x6d2b79f5);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function normOpts(opts, defaults) {
    if (typeof opts === 'number' || typeof opts === 'string') {
      return Object.assign({}, defaults, { seed: opts });
    }
    return Object.assign({}, defaults, opts || {});
  }

  function makeCanvas(w, h) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    return { canvas, ctx };
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function hexToRgb(hex) {
    const clean = String(hex).replace('#', '').trim();
    const full = clean.length === 3
      ? clean.split('').map((c) => c + c).join('')
      : clean.padEnd(6, '0');
    const num = parseInt(full, 16);
    return {
      r: (num >> 16) & 255,
      g: (num >> 8) & 255,
      b: num & 255,
    };
  }

  function shadeHex(hex, delta) {
    const { r, g, b } = hexToRgb(hex);
    const nr = clamp(Math.round(r + delta), 0, 255);
    const ng = clamp(Math.round(g + delta), 0, 255);
    const nb = clamp(Math.round(b + delta), 0, 255);
    return `rgb(${nr},${ng},${nb})`;
  }

  function rgbaHex(hex, alpha) {
    const { r, g, b } = hexToRgb(hex);
    return `rgba(${r},${g},${b},${alpha})`;
  }

  function addBrushGrain(ctx, w, h, rng, {
    strokes = 90,
    specks = 140,
    lightAlpha = 0.06,
    darkAlpha = 0.07,
    maxLen = 36,
  } = {}) {
    ctx.save();
    for (let i = 0; i < strokes; i++) {
      const x = rng() * w;
      const y = rng() * h;
      const len = 8 + rng() * maxLen;
      const ang = (rng() - 0.5) * 0.45;
      ctx.strokeStyle = rng() > 0.5
        ? `rgba(255,255,255,${lightAlpha})`
        : `rgba(20,20,24,${darkAlpha})`;
      ctx.lineWidth = 1 + rng() * 2.2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
      ctx.stroke();
    }
    for (let i = 0; i < specks; i++) {
      const x = rng() * w;
      const y = rng() * h;
      const r = 0.6 + rng() * 1.6;
      ctx.fillStyle = rng() > 0.45
        ? `rgba(24,24,27,${darkAlpha * 1.3})`
        : `rgba(255,255,255,${lightAlpha * 1.2})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 4, align = 'left') {
    if (!text) return y;
    const words = String(text).split(/\s+/);
    const lines = [];
    let current = '';

    for (let i = 0; i < words.length; i++) {
      const test = current ? `${current} ${words[i]}` : words[i];
      if (ctx.measureText(test).width > maxWidth && current) {
        lines.push(current);
        current = words[i];
        if (lines.length >= maxLines) break;
      } else {
        current = test;
      }
    }
    if (current && lines.length < maxLines) {
      lines.push(current);
    }

    ctx.save();
    ctx.textAlign = align;
    for (let i = 0; i < lines.length; i++) {
      ctx.fillText(lines[i], x, y + i * lineHeight);
    }
    ctx.restore();
    return y + lines.length * lineHeight;
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  // ---------------------------------------------------------------------------
  // 2. Core Environment Generators (Legacy-Compatible + Ink-Enhanced)
  // ---------------------------------------------------------------------------

  function grass(opts) {
    const o = normOpts(opts, { size: 512, seed: 11, base: '#5ea343', tufts: 150 });
    const s = o.size;
    const rng = mulberry32(o.seed);
    const { canvas, ctx } = makeCanvas(s, s);

    ctx.fillStyle = o.base;
    ctx.fillRect(0, 0, s, s);

    // Soft tonal patches
    for (let i = 0; i < 28; i++) {
      ctx.fillStyle = rng() > 0.5 ? shadeHex(o.base, 14) : shadeHex(o.base, -16);
      ctx.globalAlpha = 0.25;
      ctx.beginPath();
      ctx.ellipse(rng() * s, rng() * s, 24 + rng() * 55, 16 + rng() * 40, rng() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Hand-inked grass tufts
    for (let i = 0; i < o.tufts; i++) {
      const gx = rng() * s;
      const gy = rng() * s;
      const h = 8 + rng() * 12;
      ctx.strokeStyle = rng() > 0.35 ? shadeHex(o.base, -34) : shadeHex(o.base, 26);
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      for (let b = -1; b <= 1; b++) {
        ctx.beginPath();
        ctx.moveTo(gx, gy);
        ctx.quadraticCurveTo(gx + b * 4, gy - h * 0.6, gx + b * 7, gy - h);
        ctx.stroke();
      }
      if (rng() > 0.86) {
        ctx.fillStyle = rng() > 0.5 ? '#fde047' : '#ffffff';
        ctx.beginPath();
        ctx.arc(gx + 3, gy - h - 1, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    addBrushGrain(ctx, s, s, rng, { strokes: 70, specks: 90 });
    return canvas;
  }

  function stone(opts) {
    const o = normOpts(opts, { size: 512, seed: 22, base: '#8d929a', mortar: '#4a4e54', rows: 5, cols: 4 });
    const s = o.size;
    const rng = mulberry32(o.seed);
    const { canvas, ctx } = makeCanvas(s, s);

    ctx.fillStyle = o.mortar;
    ctx.fillRect(0, 0, s, s);

    const rowH = s / o.rows;
    const colW = s / o.cols;

    for (let r = 0; r < o.rows; r++) {
      const offset = (r % 2) * (colW * 0.5);
      for (let c = -1; c <= o.cols; c++) {
        const pad = 4;
        const x = c * colW + offset + pad;
        const y = r * rowH + pad;
        const w = colW - pad * 2;
        const h = rowH - pad * 2;
        const tone = (rng() - 0.5) * 26;

        ctx.fillStyle = shadeHex(o.base, tone);
        roundRectPath(ctx, x, y, w, h, 10);
        ctx.fill();

        // Top bevel highlight
        ctx.strokeStyle = shadeHex(o.base, tone + 24);
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(x + 8, y + 3);
        ctx.lineTo(x + w - 8, y + 3);
        ctx.stroke();

        // Ink outline
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.2;
        roundRectPath(ctx, x, y, w, h, 10);
        ctx.stroke();
      }
    }

    addBrushGrain(ctx, s, s, rng, { strokes: 85, specks: 140 });
    return canvas;
  }

  function wood(opts) {
    const o = normOpts(opts, { size: 512, seed: 33, base: '#9c6638', planks: 5, vertical: false });
    const s = o.size;
    const rng = mulberry32(o.seed);
    const { canvas, ctx } = makeCanvas(s, s);

    ctx.save();
    if (o.vertical) {
      ctx.translate(s, 0);
      ctx.rotate(Math.PI / 2);
    }

    const plankH = s / o.planks;
    for (let i = 0; i < o.planks; i++) {
      const y = i * plankH;
      const tone = (rng() - 0.5) * 24;
      ctx.fillStyle = shadeHex(o.base, tone);
      ctx.fillRect(0, y, s, plankH);

      // Wood grain fibers
      ctx.strokeStyle = shadeHex(o.base, tone - 22);
      ctx.lineWidth = 1.6;
      for (let g = 0; g < 10; g++) {
        const gy = y + 6 + rng() * (plankH - 12);
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.bezierCurveTo(
          s * 0.33, gy + (rng() - 0.5) * 10,
          s * 0.66, gy + (rng() - 0.5) * 10,
          s, gy
        );
        ctx.stroke();
      }

      // Occasional knot
      if (rng() > 0.55) {
        const kx = 40 + rng() * (s - 80);
        const ky = y + plankH * (0.3 + rng() * 0.4);
        ctx.strokeStyle = shadeHex(o.base, tone - 34);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(kx, ky, 14 + rng() * 10, 5 + rng() * 4, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Plank seam & nails
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(s, y);
      ctx.stroke();

      ctx.fillStyle = '#27272a';
      [18, s - 18].forEach((nx) => {
        ctx.beginPath();
        ctx.arc(nx, y + plankH * 0.25, 2.8, 0, Math.PI * 2);
        ctx.arc(nx, y + plankH * 0.75, 2.8, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    ctx.restore();
    addBrushGrain(ctx, s, s, rng, { strokes: 75, specks: 90 });
    return canvas;
  }

  function brick(opts) {
    const o = normOpts(opts, { size: 512, seed: 44, base: '#b8533b', mortar: '#d6cfc2', rows: 8, cols: 4 });
    const s = o.size;
    const rng = mulberry32(o.seed);
    const { canvas, ctx } = makeCanvas(s, s);

    ctx.fillStyle = o.mortar;
    ctx.fillRect(0, 0, s, s);

    const rowH = s / o.rows;
    const colW = s / o.cols;

    for (let r = 0; r < o.rows; r++) {
      const shift = (r % 2) * (colW * 0.5);
      for (let c = -1; c <= o.cols; c++) {
        const x = c * colW + shift + 3;
        const y = r * rowH + 3;
        const w = colW - 6;
        const h = rowH - 6;
        const tone = (rng() - 0.5) * 28;

        ctx.fillStyle = shadeHex(o.base, tone);
        ctx.fillRect(x, y, w, h);

        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, w, h);
      }
    }

    addBrushGrain(ctx, s, s, rng, { strokes: 80, specks: 140 });
    return canvas;
  }

  function block(opts) {
    return brick(normOpts(opts, {
      size: 512,
      seed: 45,
      base: '#c9b79c',
      mortar: '#8c7d68',
      rows: 5,
      cols: 3,
    }));
  }

  function plaster(opts, cracksArg) {
    const o = normOpts(opts, { size: 512, seed: 55, base: '#efe4cf', cracks: typeof cracksArg === 'number' ? cracksArg : 4 });
    const s = o.size;
    const rng = mulberry32(o.seed);
    const { canvas, ctx } = makeCanvas(s, s);

    ctx.fillStyle = o.base;
    ctx.fillRect(0, 0, s, s);

    for (let i = 0; i < 36; i++) {
      ctx.fillStyle = rng() > 0.5 ? shadeHex(o.base, 10) : shadeHex(o.base, -12);
      ctx.globalAlpha = 0.28;
      ctx.beginPath();
      ctx.arc(rng() * s, rng() * s, 20 + rng() * 55, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Hairline plaster cracks
    ctx.strokeStyle = rgbaHex(INK, 0.38);
    ctx.lineWidth = 1.6;
    for (let c = 0; c < o.cracks; c++) {
      let cx = rng() * s;
      let cy = rng() * s;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      for (let step = 0; step < 6; step++) {
        cx += (rng() - 0.5) * 34;
        cy += 8 + rng() * 22;
        ctx.lineTo(cx, cy);
      }
      ctx.stroke();
    }

    addBrushGrain(ctx, s, s, rng, { strokes: 95, specks: 120 });
    return canvas;
  }

  function roof(opts) {
    const o = normOpts(opts, { size: 512, seed: 66, base: '#c45b33', rows: 7, cols: 8 });
    const s = o.size;
    const rng = mulberry32(o.seed);
    const { canvas, ctx } = makeCanvas(s, s);

    ctx.fillStyle = shadeHex(o.base, -26);
    ctx.fillRect(0, 0, s, s);

    const rowH = s / o.rows;
    const colW = s / o.cols;

    for (let r = 0; r < o.rows; r++) {
      const y = r * rowH;
      for (let c = 0; c < o.cols; c++) {
        const x = c * colW;
        const tone = (rng() - 0.5) * 20;
        ctx.fillStyle = shadeHex(o.base, tone);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + colW, y);
        ctx.lineTo(x + colW, y + rowH * 0.78);
        ctx.arc(x + colW * 0.5, y + rowH * 0.78, colW * 0.5, 0, Math.PI, false);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }

    addBrushGrain(ctx, s, s, rng, { strokes: 70, specks: 90 });
    return canvas;
  }

  function marble(opts) {
    const o = normOpts(opts, { size: 512, seed: 77, base: '#f4f1ea', veinColor: '#9ca3af', veins: 9 });
    const s = o.size;
    const rng = mulberry32(o.seed);
    const { canvas, ctx } = makeCanvas(s, s);

    ctx.fillStyle = o.base;
    ctx.fillRect(0, 0, s, s);

    for (let v = 0; v < o.veins; v++) {
      let x = rng() * s;
      let y = 0;
      ctx.strokeStyle = rgbaHex(o.veinColor, 0.22 + rng() * 0.28);
      ctx.lineWidth = 1 + rng() * 3.2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      while (y < s) {
        y += 24 + rng() * 30;
        x += (rng() - 0.45) * 44;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    addBrushGrain(ctx, s, s, rng, { strokes: 55, specks: 60, lightAlpha: 0.08, darkAlpha: 0.03 });
    return canvas;
  }

  function water(opts) {
    const o = normOpts(opts, { size: 512, seed: 88, base: '#2b8cbe', crest: '#e0f2fe' });
    const s = o.size;
    const rng = mulberry32(o.seed);
    const { canvas, ctx } = makeCanvas(s, s);

    ctx.fillStyle = o.base;
    ctx.fillRect(0, 0, s, s);

    for (let i = 0; i < 42; i++) {
      const wx = rng() * s;
      const wy = rng() * s;
      const ww = 30 + rng() * 65;
      ctx.strokeStyle = rng() > 0.35 ? rgbaHex(o.crest, 0.55) : shadeHex(o.base, -22);
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(wx, wy);
      ctx.quadraticCurveTo(wx + ww * 0.5, wy - 7, wx + ww, wy);
      ctx.stroke();
    }

    addBrushGrain(ctx, s, s, rng, { strokes: 60, specks: 50 });
    return canvas;
  }

  function banner(opts) {
    const o = normOpts(opts, {
      w: 512,
      h: 768,
      seed: 99,
      base: '#991b1b',
      trim: '#eab308',
      title: 'SPQR',
      subtitle: '',
    });
    const rng = mulberry32(o.seed);
    const { canvas, ctx } = makeCanvas(o.w, o.h);

    ctx.fillStyle = o.base;
    ctx.fillRect(0, 0, o.w, o.h);

    // Gold/trim border
    ctx.strokeStyle = o.trim;
    ctx.lineWidth = 14;
    ctx.strokeRect(22, 22, o.w - 44, o.h - 44);

    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.strokeRect(15, 15, o.w - 30, o.h - 30);
    ctx.strokeRect(29, 29, o.w - 58, o.h - 58);

    // Emblem wreath ring
    ctx.strokeStyle = o.trim;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(o.w * 0.5, o.h * 0.44, o.w * 0.25, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = o.trim;
    ctx.font = `900 ${Math.round(o.w * 0.14)}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(o.title, o.w * 0.5, o.h * 0.44);

    if (o.subtitle) {
      ctx.font = `700 ${Math.round(o.w * 0.055)}px sans-serif`;
      wrapText(ctx, o.subtitle, o.w * 0.5, o.h * 0.72, o.w * 0.76, o.w * 0.07, 3, 'center');
    }

    addBrushGrain(ctx, o.w, o.h, rng, { strokes: 70, specks: 80 });
    return canvas;
  }

  function helmetInside(opts) {
    const o = normOpts(opts, {
      size: 512,
      seed: 101,
      base: '#5c3a21',
      label: 'PROPERTY OF LEGION IX',
    });
    const s = o.size;
    const rng = mulberry32(o.seed);
    const { canvas, ctx } = makeCanvas(s, s);

    ctx.fillStyle = o.base;
    ctx.fillRect(0, 0, s, s);

    // Padded leather stitching
    ctx.strokeStyle = shadeHex(o.base, 28);
    ctx.setLineDash([10, 7]);
    ctx.lineWidth = 3;
    ctx.strokeRect(28, 28, s - 56, s - 56);
    ctx.setLineDash([]);

    ctx.fillStyle = '#f5deb3';
    ctx.font = 'bold 28px monospace';
    ctx.textAlign = 'center';
    wrapText(ctx, o.label, s * 0.5, s * 0.46, s * 0.76, 36, 3, 'center');

    addBrushGrain(ctx, s, s, rng, { strokes: 80, specks: 110 });
    return canvas;
  }

  // ---------------------------------------------------------------------------
  // 3. Upgraded Industrial, Engineering & Geological World Generators
  // ---------------------------------------------------------------------------

  function steel(opts) {
    const o = normOpts(opts, {
      size: 512,
      seed: 201,
      base: '#8a95a5',
      panels: 2,
      rivets: true,
      rust: 0.12,
    });
    const s = o.size;
    const rng = mulberry32(o.seed);
    const { canvas, ctx } = makeCanvas(s, s);

    ctx.fillStyle = o.base;
    ctx.fillRect(0, 0, s, s);

    // Directional brushed metal streaks
    for (let i = 0; i < 240; i++) {
      const y = rng() * s;
      const x = rng() * s;
      const len = 40 + rng() * 160;
      ctx.strokeStyle = rng() > 0.5
        ? 'rgba(255,255,255,0.08)'
        : 'rgba(15,23,42,0.08)';
      ctx.lineWidth = 1 + rng() * 1.5;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + len, y);
      ctx.stroke();
    }

    // Diagonal specular sheen band
    const grad = ctx.createLinearGradient(0, 0, s, s);
    grad.addColorStop(0, 'rgba(255,255,255,0.12)');
    grad.addColorStop(0.5, 'rgba(255,255,255,0.0)');
    grad.addColorStop(1, 'rgba(15,23,42,0.14)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, s, s);

    // Panel grid seams & rivets
    const step = s / Math.max(1, o.panels);
    for (let gx = 0; gx < o.panels; gx++) {
      for (let gy = 0; gy < o.panels; gy++) {
        const px = gx * step;
        const py = gy * step;

        ctx.strokeStyle = INK;
        ctx.lineWidth = 3;
        ctx.strokeRect(px + 1.5, py + 1.5, step - 3, step - 3);

        ctx.strokeStyle = 'rgba(255,255,255,0.28)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(px + 4, py + step - 4);
        ctx.lineTo(px + 4, py + 4);
        ctx.lineTo(px + step - 4, py + 4);
        ctx.stroke();

        if (o.rivets) {
          const inset = 16;
          const coords = [
            [px + inset, py + inset],
            [px + step - inset, py + inset],
            [px + inset, py + step - inset],
            [px + step - inset, py + step - inset],
          ];
          coords.forEach(([rx, ry]) => {
            ctx.fillStyle = shadeHex(o.base, 26);
            ctx.beginPath();
            ctx.arc(rx, ry, 5, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = INK;
            ctx.lineWidth = 2;
            ctx.stroke();
          });
        }
      }
    }

    // Subtle oxidation / grime patches
    if (o.rust > 0) {
      const count = Math.round(18 * o.rust);
      for (let i = 0; i < count; i++) {
        ctx.fillStyle = 'rgba(124, 58, 24, 0.16)';
        ctx.beginPath();
        ctx.arc(rng() * s, rng() * s, 10 + rng() * 26, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    return canvas;
  }

  function concrete(opts) {
    const o = normOpts(opts, { size: 512, seed: 202, base: '#a3a39e', slabs: 2 });
    const s = o.size;
    const rng = mulberry32(o.seed);
    const { canvas, ctx } = makeCanvas(s, s);

    ctx.fillStyle = o.base;
    ctx.fillRect(0, 0, s, s);

    // Mottled cement variation
    for (let i = 0; i < 45; i++) {
      ctx.fillStyle = rng() > 0.5 ? shadeHex(o.base, 12) : shadeHex(o.base, -14);
      ctx.globalAlpha = 0.22;
      ctx.beginPath();
      ctx.arc(rng() * s, rng() * s, 18 + rng() * 48, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Expansion joint lines & tie-rod holes
    const step = s / Math.max(1, o.slabs);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    for (let i = 0; i < o.slabs; i++) {
      const p = i * step;
      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(s, p);
      ctx.moveTo(p, 0);
      ctx.lineTo(p, s);
      ctx.stroke();

      for (let j = 0; j < o.slabs; j++) {
        const q = j * step;
        [
          [p + 24, q + 24],
          [p + step - 24, q + 24],
          [p + 24, q + step - 24],
          [p + step - 24, q + step - 24],
        ].forEach(([hx, hy]) => {
          ctx.fillStyle = shadeHex(o.base, -35);
          ctx.beginPath();
          ctx.arc(hx, hy, 4, 0, Math.PI * 2);
          ctx.fill();
        });
      }
    }

    addBrushGrain(ctx, s, s, rng, { strokes: 90, specks: 220, darkAlpha: 0.09 });
    return canvas;
  }

  function gravel(opts) {
    const o = normOpts(opts, { size: 512, seed: 203, base: '#78756e', pebbles: 260 });
    const s = o.size;
    const rng = mulberry32(o.seed);
    const { canvas, ctx } = makeCanvas(s, s);

    ctx.fillStyle = shadeHex(o.base, -24);
    ctx.fillRect(0, 0, s, s);

    for (let i = 0; i < o.pebbles; i++) {
      const px = rng() * s;
      const py = rng() * s;
      const rx = 5 + rng() * 11;
      const ry = 4 + rng() * 9;
      const rot = rng() * Math.PI;
      const tone = (rng() - 0.45) * 44;

      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(rot);
      ctx.fillStyle = shadeHex(o.base, tone);
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
    }

    return canvas;
  }

  function canyonRock(opts) {
    const o = normOpts(opts, {
      size: 512,
      seed: 204,
      palette: ['#c96a3b', '#b4532a', '#d98a4e', '#8c3b1e', '#e0a96d'],
      strata: 14,
    });
    const s = o.size;
    const rng = mulberry32(o.seed);
    const { canvas, ctx } = makeCanvas(s, s);

    const bandH = s / o.strata;
    for (let i = 0; i < o.strata; i++) {
      const y = i * bandH;
      const col = o.palette[Math.floor(rng() * o.palette.length)];
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= s; x += 32) {
        const wave = Math.sin((x / s) * Math.PI * 4 + i) * 6 + (rng() - 0.5) * 6;
        ctx.lineTo(x, y + wave);
      }
      ctx.lineTo(s, y + bandH + 14);
      ctx.lineTo(0, y + bandH + 14);
      ctx.closePath();
      ctx.fill();

      // Sedimentary layer ink line
      ctx.strokeStyle = rgbaHex(INK, 0.45);
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Vertical rock fractures
    for (let f = 0; f < 8; f++) {
      let fx = rng() * s;
      let fy = rng() * (s * 0.5);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      for (let step = 0; step < 5; step++) {
        fx += (rng() - 0.5) * 28;
        fy += 28 + rng() * 36;
        ctx.lineTo(fx, fy);
      }
      ctx.stroke();
    }

    addBrushGrain(ctx, s, s, rng, { strokes: 110, specks: 160 });
    return canvas;
  }

  function asphalt(opts) {
    const o = normOpts(opts, { size: 512, seed: 205, base: '#2e3238', stripe: 'dashed' });
    const s = o.size;
    const rng = mulberry32(o.seed);
    const { canvas, ctx } = makeCanvas(s, s);

    ctx.fillStyle = o.base;
    ctx.fillRect(0, 0, s, s);

    addBrushGrain(ctx, s, s, rng, {
      strokes: 120,
      specks: 380,
      lightAlpha: 0.08,
      darkAlpha: 0.14,
      maxLen: 14,
    });

    if (o.stripe === 'dashed') {
      ctx.fillStyle = '#facc15';
      ctx.fillRect(s * 0.48, 36, s * 0.04, 150);
      ctx.fillRect(s * 0.48, 290, s * 0.04, 150);
    } else if (o.stripe === 'solid') {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(s * 0.485, 0, s * 0.03, s);
    }

    return canvas;
  }

  function blueprint(opts) {
    const o = normOpts(opts, {
      w: 512,
      h: 512,
      seed: 206,
      base: '#124e89',
      title: 'SCHEMATIC FIG. 1',
    });
    const rng = mulberry32(o.seed);
    const { canvas, ctx } = makeCanvas(o.w, o.h);

    ctx.fillStyle = o.base;
    ctx.fillRect(0, 0, o.w, o.h);

    // Fine + major drafting grid
    const minor = 16;
    for (let x = 0; x <= o.w; x += minor) {
      ctx.strokeStyle = x % 64 === 0 ? 'rgba(224,242,254,0.34)' : 'rgba(224,242,254,0.12)';
      ctx.lineWidth = x % 64 === 0 ? 1.5 : 1;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, o.h);
      ctx.stroke();
    }
    for (let y = 0; y <= o.h; y += minor) {
      ctx.strokeStyle = y % 64 === 0 ? 'rgba(224,242,254,0.34)' : 'rgba(224,242,254,0.12)';
      ctx.lineWidth = y % 64 === 0 ? 1.5 : 1;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(o.w, y);
      ctx.stroke();
    }

    // Outer technical border & title stamp
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 3;
    ctx.strokeRect(16, 16, o.w - 32, o.h - 32);

    ctx.strokeRect(o.w - 236, o.h - 56, 220, 40);
    ctx.fillStyle = '#e0f2fe';
    ctx.font = 'bold 15px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(o.title, o.w - 126, o.h - 31);

    addBrushGrain(ctx, o.w, o.h, rng, { strokes: 40, specks: 70, lightAlpha: 0.05, darkAlpha: 0.05 });
    return canvas;
  }

  // ---------------------------------------------------------------------------
  // 4. Diegetic "Show, Don't Tell" Props (For FX3D.createDiegeticPlane)
  // ---------------------------------------------------------------------------

  function newspaper(opts) {
    const o = normOpts(opts, {
      w: 512,
      h: 680,
      seed: 301,
      masthead: 'THE DAILY CHRONICLE',
      date: 'EDITION NO. 142',
      headline: 'ENGINEERS BAFFLED BY MYSTERY FAILURE',
      subhead: 'Official inquiry begins as eyewitnesses report sudden structural shock.',
      photoCaption: 'Site inspection shortly after the incident.',
      paperColor: '#f3ebd8',
    });
    const rng = mulberry32(o.seed);
    const { canvas, ctx } = makeCanvas(o.w, o.h);

    // Aged newsprint background
    ctx.fillStyle = o.paperColor;
    ctx.fillRect(0, 0, o.w, o.h);

    // Outer ink frame
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6;
    ctx.strokeRect(14, 14, o.w - 28, o.h - 28);

    // Masthead banner
    ctx.fillStyle = INK;
    ctx.font = '900 32px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.fillText(o.masthead.toUpperCase(), o.w * 0.5, 62);

    // Date bar rules
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(28, 76);
    ctx.lineTo(o.w - 28, 76);
    ctx.moveTo(28, 102);
    ctx.lineTo(o.w - 28, 102);
    ctx.stroke();

    ctx.font = 'bold 14px monospace';
    ctx.fillText(o.date.toUpperCase(), o.w * 0.5, 94);

    // Bold primary headline
    ctx.font = '900 34px Impact, "Arial Black", sans-serif';
    const nextY = wrapText(ctx, o.headline.toUpperCase(), o.w * 0.5, 142, o.w - 64, 38, 3, 'center');

    // Subheadline
    ctx.font = 'italic 17px Georgia, serif';
    const bodyTop = wrapText(ctx, o.subhead, o.w * 0.5, nextY + 6, o.w - 72, 22, 2, 'center') + 14;

    // Illustration / halftone photo box on left + fake article columns on right
    const pad = 28;
    const colGap = 16;
    const leftW = Math.round((o.w - pad * 2 - colGap) * 0.56);
    const rightX = pad + leftW + colGap;
    const rightW = o.w - pad - rightX;
    const boxH = Math.max(170, o.h - bodyTop - 52);

    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(pad, bodyTop, leftW, boxH);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.strokeRect(pad, bodyTop, leftW, boxH);

    // Stylized architectural/diagram silhouette inside photo box
    ctx.fillStyle = '#475569';
    ctx.fillRect(pad + 24, bodyTop + boxH * 0.35, leftW - 48, boxH * 0.45);
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(pad + leftW * 0.5, bodyTop + boxH * 0.35, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = INK;
    ctx.font = 'italic 13px Georgia, serif';
    wrapText(ctx, o.photoCaption, pad, bodyTop + boxH + 18, leftW, 16, 2, 'left');

    // Simulated article text lines in right column
    ctx.fillStyle = rgbaHex(INK, 0.72);
    for (let ly = bodyTop + 6; ly < o.h - 32; ly += 14) {
      const lineW = rightW * (0.78 + rng() * 0.22);
      ctx.fillRect(rightX, ly, lineW, 6);
    }

    addBrushGrain(ctx, o.w, o.h, rng, { strokes: 60, specks: 130, darkAlpha: 0.06 });
    return canvas;
  }

  function calendarPage(opts) {
    const o = normOpts(opts, {
      w: 440,
      h: 520,
      seed: 302,
      month: 'OCTOBER',
      day: '14',
      year: '1954',
      weekday: 'THURSDAY',
      note: '',
      circled: true,
      headerColor: '#dc2626',
    });
    const rng = mulberry32(o.seed);
    const { canvas, ctx } = makeCanvas(o.w, o.h);

    // Paper sheet
    ctx.fillStyle = '#fafaf9';
    ctx.fillRect(0, 0, o.w, o.h);

    // Red top header bar
    const headerH = 128;
    ctx.fillStyle = o.headerColor;
    ctx.fillRect(0, 0, o.w, headerH);

    // Tear-off binding holes
    [o.w * 0.28, o.w * 0.72].forEach((hx) => {
      ctx.fillStyle = '#18181b';
      ctx.beginPath();
      ctx.arc(hx, 24, 10, 0, Math.PI * 2);
      ctx.fill();
    });

    // Month & Year
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 38px "Arial Black", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(o.month).toUpperCase(), o.w * 0.5, 76);

    ctx.font = 'bold 20px monospace';
    ctx.fillText(String(o.year), o.w * 0.5, 110);

    // Giant day numeral
    ctx.fillStyle = INK;
    ctx.font = '900 186px "Arial Black", Impact, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(o.day), o.w * 0.5, 292);
    ctx.textBaseline = 'alphabetic';

    // Hand-drawn red marker circle around the date
    if (o.circled) {
      ctx.save();
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.ellipse(o.w * 0.5, 290, 128, 106, -0.08, 0.15, Math.PI * 2.08);
      ctx.stroke();
      ctx.restore();
    }

    // Weekday & optional note
    ctx.fillStyle = '#3f3f46';
    ctx.font = '800 24px sans-serif';
    ctx.fillText(String(o.weekday).toUpperCase(), o.w * 0.5, 434);

    if (o.note) {
      ctx.fillStyle = '#dc2626';
      ctx.font = 'bold 22px "Comic Sans MS", cursive, sans-serif';
      wrapText(ctx, o.note, o.w * 0.5, 474, o.w - 56, 26, 2, 'center');
    }

    // Thick ink border
    ctx.strokeStyle = INK;
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, o.w - 8, o.h - 8);

    addBrushGrain(ctx, o.w, o.h, rng, { strokes: 35, specks: 60, darkAlpha: 0.04 });
    return canvas;
  }

  function gaugeScale(opts) {
    const o = normOpts(opts, {
      size: 512,
      seed: 303,
      label: 'PRESSURE',
      unit: 'PSI',
      min: 0,
      max: 100,
      warnFrom: 65,
      dangerFrom: 82,
      majorTicks: 6,
      value: null, // Optional static needle value; leave null if using a 3D animated needle mesh
    });
    const s = o.size;
    const cx = s * 0.5;
    const cy = s * 0.52;
    const r = s * 0.42;
    const startAng = Math.PI * 0.75;
    const endAng = Math.PI * 2.25;
    const span = endAng - startAng;
    const rng = mulberry32(o.seed);
    const { canvas, ctx } = makeCanvas(s, s);

    // Outer casing & dial face
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(cx, cy, r + 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 8;
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5;
    ctx.stroke();

    const valToAng = (v) => startAng + clamp((v - o.min) / (o.max - o.min), 0, 1) * span;

    // Color-coded arc bands (Safe green -> Warning amber -> Danger red)
    const arcR = r * 0.78;
    const bands = [
      { from: o.min, to: o.warnFrom, color: '#22c55e' },
      { from: o.warnFrom, to: o.dangerFrom, color: '#f59e0b' },
      { from: o.dangerFrom, to: o.max, color: '#ef4444' },
    ];
    bands.forEach((b) => {
      if (b.to > b.from) {
        ctx.strokeStyle = b.color;
        ctx.lineWidth = 22;
        ctx.beginPath();
        ctx.arc(cx, cy, arcR, valToAng(b.from), valToAng(b.to));
        ctx.stroke();
      }
    });

    // Major & minor ticks + numerals
    const steps = Math.max(2, o.majorTicks - 1);
    const totalSub = steps * 4;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (let i = 0; i <= totalSub; i++) {
      const t = i / totalSub;
      const ang = startAng + t * span;
      const isMajor = i % 4 === 0;
      const inner = isMajor ? r * 0.66 : r * 0.74;
      const outer = r * 0.87;

      ctx.strokeStyle = INK;
      ctx.lineWidth = isMajor ? 4 : 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * inner, cy + Math.sin(ang) * inner);
      ctx.lineTo(cx + Math.cos(ang) * outer, cy + Math.sin(ang) * outer);
      ctx.stroke();

      if (isMajor) {
        const val = Math.round(o.min + t * (o.max - o.min));
        const numR = r * 0.50;
        ctx.fillStyle = INK;
        ctx.font = '900 24px "Arial Black", sans-serif';
        ctx.fillText(String(val), cx + Math.cos(ang) * numR, cy + Math.sin(ang) * numR);
      }
    }

    // Label & Unit
    ctx.fillStyle = INK;
    ctx.font = '900 22px sans-serif';
    ctx.fillText(String(o.label).toUpperCase(), cx, cy + r * 0.34);

    ctx.fillStyle = '#475569';
    ctx.font = 'bold 18px monospace';
    ctx.fillText(String(o.unit).toUpperCase(), cx, cy + r * 0.52);

    // Optional static needle
    if (typeof o.value === 'number') {
      const nAng = valToAng(o.value);
      ctx.save();
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - Math.cos(nAng) * 20, cy - Math.sin(nAng) * 20);
      ctx.lineTo(cx + Math.cos(nAng) * (r * 0.76), cy + Math.sin(nAng) * (r * 0.76));
      ctx.stroke();
      ctx.restore();
    }

    // Center pivot cap
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(cx, cy, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.stroke();

    addBrushGrain(ctx, s, s, rng, { strokes: 25, specks: 45, darkAlpha: 0.03 });
    return canvas;
  }

  function signBoard(opts) {
    const o = normOpts(opts, {
      w: 512,
      h: 320,
      seed: 304,
      title: 'DANGER',
      subtitle: 'HIGH VOLTAGE',
      style: 'warning', // 'warning' | 'danger' | 'info' | 'street'
    });
    const rng = mulberry32(o.seed);
    const { canvas, ctx } = makeCanvas(o.w, o.h);

    const schemes = {
      warning: { bg: '#facc15', banner: '#18181b', bannerText: '#facc15', text: '#18181b' },
      danger: { bg: '#ffffff', banner: '#dc2626', bannerText: '#ffffff', text: '#18181b' },
      info: { bg: '#ffffff', banner: '#1d4ed8', bannerText: '#ffffff', text: '#18181b' },
      street: { bg: '#15803d', banner: '#15803d', bannerText: '#ffffff', text: '#ffffff' },
    };
    const sc = schemes[o.style] || schemes.warning;

    ctx.fillStyle = sc.bg;
    roundRectPath(ctx, 8, 8, o.w - 16, o.h - 16, 18);
    ctx.fill();

    // Header band
    ctx.fillStyle = sc.banner;
    roundRectPath(ctx, 20, 20, o.w - 40, 86, 10);
    ctx.fill();

    ctx.fillStyle = sc.bannerText;
    ctx.font = '900 42px "Arial Black", Impact, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(o.title).toUpperCase(), o.w * 0.5, 78);

    // Main message
    ctx.fillStyle = sc.text;
    ctx.font = '900 36px sans-serif';
    wrapText(ctx, String(o.subtitle).toUpperCase(), o.w * 0.5, 168, o.w - 64, 42, 3, 'center');

    // Ink border
    ctx.strokeStyle = INK;
    ctx.lineWidth = 8;
    roundRectPath(ctx, 8, 8, o.w - 16, o.h - 16, 18);
    ctx.stroke();

    addBrushGrain(ctx, o.w, o.h, rng, { strokes: 40, specks: 75, darkAlpha: 0.05 });
    return canvas;
  }


  // ---------------------------------------------------------------------------
  // 4b. World Engine Texture & Shading Helpers (used by main.js & story.js)
  // ---------------------------------------------------------------------------

  function tex(canvas, rx = 1, ry = 1) {
    if (!global.THREE) return canvas;
    const t = new global.THREE.CanvasTexture(canvas);
    t.wrapS = global.THREE.RepeatWrapping;
    t.wrapT = global.THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    if (global.THREE.SRGBColorSpace) {
      t.colorSpace = global.THREE.SRGBColorSpace;
    }
    t.anisotropy = 4;
    t.needsUpdate = true;
    return t;
  }

  function radial(rgb = '20,14,30', alpha = 0.65, size = 128) {
    const { canvas, ctx } = makeCanvas(size, size);
    const half = size * 0.5;
    const gr = ctx.createRadialGradient(half, half, 0, half, half, half);
    gr.addColorStop(0, `rgba(${rgb},${alpha})`);
    gr.addColorStop(0.55, `rgba(${rgb},${(alpha * 0.55).toFixed(3)})`);
    gr.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, size, size);
    return canvas;
  }

  function planks(opts) {
    const o = normOpts(opts, { size: 512, seed: 12, base: '#b87b44', planks: 7, vertical: false });
    return wood(o);
  }

  function beam(opts, tintRgb) {
    const o = normOpts(opts, { size: 256, seed: 24, base: '#8c5a32' });
    const s = o.size;
    const rng = mulberry32(o.seed);
    const { canvas, ctx } = makeCanvas(s, s);

    let baseCol = o.base;
    if (Array.isArray(tintRgb) && tintRgb.length >= 3) {
      baseCol = `rgb(${clamp(Math.round(tintRgb[0] * 2.2), 20, 220)},${clamp(Math.round(tintRgb[1] * 2.2), 20, 220)},${clamp(Math.round(tintRgb[2] * 2.2), 20, 220)})`;
    }
    ctx.fillStyle = baseCol;
    ctx.fillRect(0, 0, s, s);

    // Long wood fibers
    for (let i = 0; i < 28; i++) {
      const y = rng() * s;
      ctx.strokeStyle = rng() > 0.4 ? 'rgba(20,14,10,0.22)' : 'rgba(255,235,205,0.12)';
      ctx.lineWidth = 1.4 + rng() * 2.2;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(s * 0.33, y + (rng() - 0.5) * 14, s * 0.66, y + (rng() - 0.5) * 14, s, y);
      ctx.stroke();
    }

    // Ink edge borders
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.strokeRect(1.5, 1.5, s - 3, s - 3);
    addBrushGrain(ctx, s, s, rng, { strokes: 45, specks: 65 });
    return canvas;
  }

  function rotten(opts) {
    const o = normOpts(opts, { size: 512, seed: 40, base: '#4a3728' });
    const s = o.size;
    const rng = mulberry32(o.seed);
    const { canvas, ctx } = makeCanvas(s, s);

    ctx.fillStyle = o.base;
    ctx.fillRect(0, 0, s, s);

    // Decaying dark streaks and damp blotches
    for (let i = 0; i < 42; i++) {
      ctx.fillStyle = rng() > 0.45 ? 'rgba(18, 22, 16, 0.35)' : 'rgba(92, 108, 64, 0.22)';
      ctx.beginPath();
      ctx.ellipse(rng() * s, rng() * s, 14 + rng() * 48, 6 + rng() * 18, (rng() - 0.5) * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Deep splinters & rot fissures
    for (let c = 0; c < 18; c++) {
      let x = rng() * s;
      let y = rng() * s;
      ctx.strokeStyle = '#14100d';
      ctx.lineWidth = 2.5 + rng() * 3;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let step = 0; step < 5; step++) {
        x += 18 + rng() * 36;
        y += (rng() - 0.5) * 16;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    // Wormholes
    for (let h = 0; h < 24; h++) {
      ctx.fillStyle = '#0f0d0b';
      ctx.beginPath();
      ctx.arc(rng() * s, rng() * s, 2 + rng() * 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    addBrushGrain(ctx, s, s, rng, { strokes: 90, specks: 160, darkAlpha: 0.12 });
    return canvas;
  }

  function mossy(baseCanvas, seed = 5, amount = 1.0) {
    const w = (baseCanvas && baseCanvas.width) || 512;
    const h = (baseCanvas && baseCanvas.height) || 512;
    const rng = mulberry32(seed);
    const { canvas, ctx } = makeCanvas(w, h);
    if (baseCanvas) ctx.drawImage(baseCanvas, 0, 0, w, h);

    const patches = Math.round(34 * clamp(amount, 0.2, 3.0));
    const greens = ['#3f6b36', '#4d7c3f', '#659447', '#2f5228'];
    for (let i = 0; i < patches; i++) {
      const cx = rng() * w;
      const cy = rng() * h;
      const rad = 14 + rng() * 36;
      ctx.fillStyle = greens[Math.floor(rng() * greens.length)];
      ctx.globalAlpha = 0.65 + rng() * 0.25;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rad, rad * (0.55 + rng() * 0.4), rng() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = 'rgba(24, 24, 27, 0.45)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
    return canvas;
  }

  function dirt(opts) {
    const o = normOpts(opts, { size: 512, seed: 70, base: '#8c694a' });
    const s = o.size;
    const rng = mulberry32(o.seed);
    const { canvas, ctx } = makeCanvas(s, s);

    ctx.fillStyle = o.base;
    ctx.fillRect(0, 0, s, s);

    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = rng() > 0.5 ? shadeHex(o.base, 16) : shadeHex(o.base, -18);
      ctx.globalAlpha = 0.26;
      ctx.beginPath();
      ctx.ellipse(rng() * s, rng() * s, 20 + rng() * 52, 12 + rng() * 34, rng() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Small pebbles
    for (let i = 0; i < 65; i++) {
      const px = rng() * s;
      const py = rng() * s;
      ctx.fillStyle = shadeHex(o.base, (rng() - 0.4) * 42);
      ctx.beginPath();
      ctx.ellipse(px, py, 3 + rng() * 6, 2 + rng() * 4, rng() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(24,24,27,0.55)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    addBrushGrain(ctx, s, s, rng, { strokes: 100, specks: 220, darkAlpha: 0.1 });
    return canvas;
  }

  // ---------------------------------------------------------------------------
  // 5. Three.js Texture Wrapper Helper
  // ---------------------------------------------------------------------------

  function toTexture(canvas, { repeatX = 1, repeatY = 1, srgb = true } = {}) {
    if (!global.THREE) return canvas;
    const tex = new global.THREE.CanvasTexture(canvas);
    tex.wrapS = global.THREE.RepeatWrapping;
    tex.wrapT = global.THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    if (srgb && global.THREE.SRGBColorSpace) {
      tex.colorSpace = global.THREE.SRGBColorSpace;
    }
    tex.needsUpdate = true;
    return tex;
  }

  const P = {
    // Utilities
    mulberry32,
    rng: mulberry32,
    makeCanvas,
    toTexture,
    tex,
    radial,
    planks,
    beam,
    rotten,
    mossy,
    dirt,

    // Classic environment & story textures
    grass,
    stone,
    wood,
    brick,
    block,
    plaster,
    roof,
    marble,
    water,
    banner,
    helmetInside,

    // Upgraded engineering & geological textures
    steel,
    concrete,
    gravel,
    canyonRock,
    asphalt,
    blueprint,

    // Upgraded diegetic "Show, Don't Tell" inserts
    newspaper,
    calendarPage,
    gaugeScale,
    signBoard,
  };

  global.P = P;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = P;
  }
})(typeof window !== 'undefined' ? window : globalThis);