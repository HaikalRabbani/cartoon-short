// kit/engine/toonbase.js
// Foundational 2D bean-head cartoon character engine for cartoon-short.
// Concatenated with roman.js via: cat web/toonbase.js web/roman.js > web/toon.js
// Exposes window.T (Pen, headBlob, drawFace, drawLimb2Seg, drawReactions, computeRig, makeCard).

(function (global) {
  'use strict';

  const CANVAS_W = 600;
  const CANVAS_H = 1000;
  const METERS_PER_PX = 0.00225; // 600x1000 px -> 1.35 m x 2.25 m world card
  const INK = '#18181b';
  const DEFAULT_LINE = 6.5;

  const SKIN_TONES = {
    light: '#f8d5b8',
    warm: '#eeb88f',
    tan: '#d6976a',
    brown: '#9c623e',
    deep: '#683c24',
  };

  const FACE_TINTS = {
    normal: null,
    heat: 'rgba(239, 68, 68, 0.34)',
    anger: 'rgba(220, 38, 38, 0.38)',
    shock: 'rgba(186, 230, 253, 0.42)',
    cold: 'rgba(125, 211, 252, 0.45)',
    sick: 'rgba(163, 230, 53, 0.32)',
  };

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function createCharacterCanvas(w = CANVAS_W, h = CANVAS_H) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    return { canvas, ctx };
  }

  // ---------------------------------------------------------------------------
  // 1. Pen: Ink-and-Paint 2D Vector Helper
  // ---------------------------------------------------------------------------

  class Pen {
    constructor(ctx, inkColor = INK, lineWidth = DEFAULT_LINE) {
      this.ctx = ctx;
      this.ink = inkColor;
      this.lw = lineWidth;
      this.ctx.lineJoin = 'round';
      this.ctx.lineCap = 'round';
    }

    clear(w = CANVAS_W, h = CANVAS_H) {
      this.ctx.clearRect(0, 0, w, h);
    }

    withTransform(fn, { x = 0, y = 0, rot = 0, sx = 1, sy = 1 } = {}) {
      const c = this.ctx;
      c.save();
      if (x || y) c.translate(x, y);
      if (rot) c.rotate(rot);
      if (sx !== 1 || sy !== 1) c.scale(sx, sy);
      fn(this);
      c.restore();
    }

    paint(fill, stroke = this.ink, lw = this.lw) {
      const c = this.ctx;
      if (fill) {
        c.fillStyle = fill;
        c.fill();
      }
      if (stroke && lw > 0) {
        c.strokeStyle = stroke;
        c.lineWidth = lw;
        c.stroke();
      }
    }

    circle(x, y, r, fill, stroke = this.ink, lw = this.lw) {
      const c = this.ctx;
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      this.paint(fill, stroke, lw);
      return this;
    }

    ellipse(x, y, rx, ry, rot = 0, fill, stroke = this.ink, lw = this.lw) {
      const c = this.ctx;
      c.beginPath();
      c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
      this.paint(fill, stroke, lw);
      return this;
    }

    roundRect(x, y, w, h, r = 14, fill, stroke = this.ink, lw = this.lw) {
      const c = this.ctx;
      const rad = Math.min(r, Math.abs(w) * 0.5, Math.abs(h) * 0.5);
      c.beginPath();
      c.moveTo(x + rad, y);
      c.arcTo(x + w, y, x + w, y + h, rad);
      c.arcTo(x + w, y + h, x, y + h, rad);
      c.arcTo(x, y + h, x, y, rad);
      c.arcTo(x, y, x + w, y, rad);
      c.closePath();
      this.paint(fill, stroke, lw);
      return this;
    }

    poly(points, fill, stroke = this.ink, lw = this.lw, close = true) {
      if (!points || points.length < 2) return this;
      const c = this.ctx;
      c.beginPath();
      c.moveTo(points[0][0], points[0][1]);
      for (let i = 1; i < points.length; i++) {
        c.lineTo(points[i][0], points[i][1]);
      }
      if (close) c.closePath();
      this.paint(fill, stroke, lw);
      return this;
    }

    line(x1, y1, x2, y2, stroke = this.ink, lw = this.lw) {
      const c = this.ctx;
      c.beginPath();
      c.moveTo(x1, y1);
      c.lineTo(x2, y2);
      c.strokeStyle = stroke;
      c.lineWidth = lw;
      c.stroke();
      return this;
    }

    curve(x1, y1, cx, cy, x2, y2, stroke = this.ink, lw = this.lw) {
      const c = this.ctx;
      c.beginPath();
      c.moveTo(x1, y1);
      c.quadraticCurveTo(cx, cy, x2, y2);
      c.strokeStyle = stroke;
      c.lineWidth = lw;
      c.stroke();
      return this;
    }

    // Tapered capsule between two points (for articulated limbs & props)
    capsule(x1, y1, x2, y2, r1, r2, fill, stroke = this.ink, lw = this.lw) {
      const dx = x2 - x1;
      const dy = y2 - y1;
      const dist = Math.hypot(dx, dy) || 0.0001;
      const ang = Math.atan2(dy, dx);
      const nx = -dy / dist;
      const ny = dx / dist;

      const c = this.ctx;
      c.beginPath();
      c.moveTo(x1 + nx * r1, y1 + ny * r1);
      c.lineTo(x2 + nx * r2, y2 + ny * r2);
      c.arc(x2, y2, r2, ang + Math.PI * 0.5, ang - Math.PI * 0.5, true);
      c.lineTo(x1 - nx * r1, y1 - ny * r1);
      c.arc(x1, y1, r1, ang - Math.PI * 0.5, ang + Math.PI * 0.5, true);
      c.closePath();
      this.paint(fill, stroke, lw);
      return this;
    }

    // Bean/organic torso or head path from cubic control points
    bean(cx, cy, w, h, {
      topScale = 0.86,
      botScale = 1.04,
      pinch = 0.06,
      bendX = 0,
      fill = '#ffffff',
      stroke = this.ink,
      lw = this.lw,
    } = {}) {
      const hwTop = (w * 0.5) * topScale;
      const hwBot = (w * 0.5) * botScale;
      const hh = h * 0.5;
      const waistW = w * 0.5 * (1 - pinch);

      const c = this.ctx;
      c.beginPath();
      c.moveTo(cx + bendX * 0.6, cy - hh);
      // Top right dome
      c.bezierCurveTo(
        cx + hwTop + bendX * 0.6, cy - hh,
        cx + waistW + bendX * 0.2, cy - hh * 0.15,
        cx + hwBot, cy + hh * 0.45
      );
      // Bottom curve
      c.bezierCurveTo(
        cx + hwBot, cy + hh,
        cx - hwBot, cy + hh,
        cx - hwBot, cy + hh * 0.45
      );
      // Left side up to crown
      c.bezierCurveTo(
        cx - waistW + bendX * 0.2, cy - hh * 0.15,
        cx - hwTop + bendX * 0.6, cy - hh,
        cx + bendX * 0.6, cy - hh
      );
      c.closePath();
      this.paint(fill, stroke, lw);
      return this;
    }
  }

  // ---------------------------------------------------------------------------
  // 2. Rig Solver (Pose Modes, Lean, Squash & Articulated 2-Segment Limbs)
  // ---------------------------------------------------------------------------

  function solveTwoBone(ax, ay, bx, by, len1, len2, bendDir = 1) {
    const dx = bx - ax;
    const dy = by - ay;
    const maxReach = (len1 + len2) * 0.985;
    const minReach = Math.abs(len1 - len2) + 4;
    const d = clamp(Math.hypot(dx, dy), minReach, maxReach);
    const baseAng = Math.atan2(dy, dx);
    const cosA = clamp((len1 * len1 + d * d - len2 * len2) / (2 * len1 * d), -1, 1);
    const offset = Math.acos(cosA) * bendDir;
    const jointAng = baseAng + offset;
    return {
      jx: ax + Math.cos(jointAng) * len1,
      jy: ay + Math.sin(jointAng) * len1,
    };
  }

  function computeRig(opts = {}) {
    const pose = opts.poseMode || 'stand';
    const lean = clamp(opts.torsoLean ?? 0, -0.65, 0.65);
    const squash = clamp(opts.torsoSquash ?? 0, -0.3, 0.35);
    const yaw = clamp(opts.headYaw ?? 0, -1, 1);

    // Base ground foot anchor at y = 925
    const groundY = 925;
    let hipDrop = 0;
    let baseLean = lean;
    let strideSplit = 0;

    if (pose === 'crouch') {
      hipDrop = 135;
      baseLean += 0.22;
    } else if (pose === 'sit') {
      hipDrop = 165;
      baseLean -= 0.05;
    } else if (pose === 'lean') {
      hipDrop = 24;
      baseLean += 0.28;
    } else if (pose === 'stride') {
      hipDrop = 18;
      baseLean += 0.12;
      strideSplit = 68;
    }

    const sy = 1 - squash * 0.45;
    const sx = 1 + squash * 0.35;

    const pelvisX = 300 - Math.sin(baseLean) * 20;
    const pelvisY = 640 + hipDrop;

    const torsoLen = 215 * sy;
    const neckX = pelvisX + Math.sin(baseLean) * torsoLen;
    const neckY = pelvisY - Math.cos(baseLean) * torsoLen;

    const headX = neckX + Math.sin(baseLean * 0.85) * 108 + yaw * 10;
    const headY = neckY - Math.cos(baseLean * 0.85) * 108;

    const shoulderSpan = 74 * sx;
    const shoulderLX = neckX - Math.cos(baseLean) * shoulderSpan;
    const shoulderLY = neckY - Math.sin(baseLean) * shoulderSpan + 16;
    const shoulderRX = neckX + Math.cos(baseLean) * shoulderSpan;
    const shoulderRY = neckY + Math.sin(baseLean) * shoulderSpan + 16;

    const hipSpan = 48 * sx;
    const hipLX = pelvisX - hipSpan;
    const hipLY = pelvisY + 8;
    const hipRX = pelvisX + hipSpan;
    const hipRY = pelvisY + 8;

    // Ankle targets
    let ankleLX = 248 - strideSplit;
    let ankleLY = groundY;
    let ankleRX = 352 + strideSplit;
    let ankleRY = groundY - (pose === 'stride' ? 16 : 0);

    if (pose === 'sit') {
      ankleLX = 236;
      ankleLY = groundY - 12;
      ankleRX = 364;
      ankleRY = groundY - 12;
    }

    const thighLen = 142;
    const shinLen = 146;
    const kneeL = solveTwoBone(hipLX, hipLY, ankleLX, ankleLY, thighLen, shinLen, -1);
    const kneeR = solveTwoBone(hipRX, hipRY, ankleRX, ankleRY, thighLen, shinLen, 1);

    // Default wrist targets (can be overridden by prop/gesture in roman.js)
    const upperArm = 104;
    const foreArm = 98;
    let wristLX = opts.wristL ? opts.wristL[0] : shoulderLX - 34 + Math.sin(baseLean) * 20;
    let wristLY = opts.wristL ? opts.wristL[1] : shoulderLY + 178;
    let wristRX = opts.wristR ? opts.wristR[0] : shoulderRX + 34 + Math.sin(baseLean) * 20;
    let wristRY = opts.wristR ? opts.wristR[1] : shoulderRY + 178;

    if (pose === 'crouch' && !opts.wristL) {
      wristLX = kneeL.jx - 10;
      wristLY = kneeL.jy - 6;
    }
    if (pose === 'crouch' && !opts.wristR) {
      wristRX = kneeR.jx + 10;
      wristRY = kneeR.jy - 6;
    }

    const elbowL = solveTwoBone(shoulderLX, shoulderLY, wristLX, wristLY, upperArm, foreArm, 1);
    const elbowR = solveTwoBone(shoulderRX, shoulderRY, wristRX, wristRY, upperArm, foreArm, -1);

    return {
      poseMode: pose,
      lean: baseLean,
      sx,
      sy,
      yaw,
      groundY,
      pelvis: { x: pelvisX, y: pelvisY },
      neck: { x: neckX, y: neckY },
      head: { x: headX, y: headY },
      shoulderL: { x: shoulderLX, y: shoulderLY },
      elbowL: { x: elbowL.jx, y: elbowL.jy },
      wristL: { x: wristLX, y: wristLY },
      shoulderR: { x: shoulderRX, y: shoulderRY },
      elbowR: { x: elbowR.jx, y: elbowR.jy },
      wristR: { x: wristRX, y: wristRY },
      hipL: { x: hipLX, y: hipLY },
      kneeL: { x: kneeL.jx, y: kneeL.jy },
      ankleL: { x: ankleLX, y: ankleLY },
      hipR: { x: hipRX, y: hipRY },
      kneeR: { x: kneeR.jx, y: kneeR.jy },
      ankleR: { x: ankleRX, y: ankleRY },
    };
  }

  // ---------------------------------------------------------------------------
  // 3. Articulated 2-Segment Limb, Hand & Boot Primitives
  // ---------------------------------------------------------------------------

  function drawLimb2Seg(p, {
    a,
    joint,
    b,
    rTop = 20,
    rMid = 17,
    rEnd = 14,
    upperColor = '#3b82f6',
    lowerColor = null,
    cuffColor = null,
    ink = INK,
    lw = DEFAULT_LINE,
  }) {
    const seg2Color = lowerColor || upperColor;

    // 1. Filled shapes first so internal elbow/knee seam stays clean
    p.capsule(a.x, a.y, joint.x, joint.y, rTop, rMid, upperColor, null, 0);
    p.capsule(joint.x, joint.y, b.x, b.y, rMid, rEnd, seg2Color, null, 0);

    // 2. Outer ink pass
    p.capsule(a.x, a.y, joint.x, joint.y, rTop, rMid, null, ink, lw);
    p.capsule(joint.x, joint.y, b.x, b.y, rMid, rEnd, null, ink, lw);

    // 3. Re-fill joint circle slightly inside stroke to blend sleeve/limb seamlessly
    p.circle(joint.x, joint.y, Math.max(4, rMid - lw * 0.45), seg2Color, null, 0);

    // Optional sleeve/pant cuff ring
    if (cuffColor) {
      p.circle(b.x, b.y, rEnd + 2.5, cuffColor, ink, lw * 0.85);
    }
  }

  function drawHand(p, x, y, {
    skin = SKIN_TONES.warm,
    angle = 0,
    grip = false,
    flip = 1,
    scale = 1,
  } = {}) {
    p.withTransform(() => {
      if (grip) {
        p.roundRect(-16, -15, 32, 30, 12, skin, INK, 5.5);
        p.line(-6, -5, 10, -5, INK, 4);
        p.line(-6, 4, 10, 4, INK, 4);
      } else {
        p.ellipse(0, 0, 17, 14, 0, skin, INK, 5.5);
        // Thumb nub
        p.ellipse(11 * flip, -9, 7, 5, -0.4 * flip, skin, INK, 4.5);
      }
    }, { x, y, rot: angle, sx: scale, sy: scale });
  }

  function drawBoot(p, x, y, {
    color = '#3f2e21',
    soleColor = '#18181b',
    dir = 1,
    scale = 1,
  } = {}) {
    p.withTransform(() => {
      // Boot upper
      p.roundRect(-22, -26, 56, 30, 13, color, INK, 6);
      // Thick sole
      p.roundRect(-24, -2, 60, 11, 5, soleColor, INK, 4.5);
    }, { x, y: y - 6, sx: dir * scale, sy: scale });
  }

  // ---------------------------------------------------------------------------
  // 4. Signature Bean-Head & Expressive Face System
  // ---------------------------------------------------------------------------

  function headBlob(p, {
    x = 300,
    y = 260,
    w = 186,
    h = 214,
    yaw = 0,
    tilt = 0,
    skin = SKIN_TONES.warm,
    faceTint = 'normal',
    ears = true,
  } = {}) {
    const yw = clamp(yaw, -1, 1);
    const bendX = yw * 24;

    p.withTransform(() => {
      // Ears (recede/advance with headYaw)
      if (ears) {
        const earLX = -w * 0.46 + yw * 18;
        const earRX = w * 0.46 + yw * 18;
        if (yw < 0.72) p.ellipse(earLX, 10, 14, 21, -0.1, skin, INK, 5.5);
        if (yw > -0.72) p.ellipse(earRX, 10, 14, 21, 0.1, skin, INK, 5.5);
      }

      // Main bean head silhouette
      p.bean(0, 0, w, h, {
        topScale: 0.84,
        botScale: 1.05,
        pinch: 0.08,
        bendX,
        fill: skin,
        stroke: INK,
        lw: 7,
      });

      // Subtle warm jaw shadow
      const c = p.ctx;
      c.save();
      c.beginPath();
      c.ellipse(0, h * 0.36, w * 0.38, h * 0.12, 0, 0, Math.PI);
      c.fillStyle = 'rgba(24, 24, 27, 0.08)';
      c.fill();
      c.restore();

      // Optional emotional/environmental faceTint overlay
      const tintFill = FACE_TINTS[faceTint] || (typeof faceTint === 'string' && faceTint !== 'normal' ? faceTint : null);
      if (tintFill) {
        p.bean(0, 0, w - 6, h - 6, {
          topScale: 0.84,
          botScale: 1.05,
          pinch: 0.08,
          bendX,
          fill: tintFill,
          stroke: null,
          lw: 0,
        });
      }
    }, { x, y, rot: tilt });
  }

  function drawFace(p, {
    x = 300,
    y = 260,
    yaw = 0,
    tilt = 0,
    expr = 'neutral', // 'neutral'|'happy'|'shock'|'angry'|'worried'|'smug'|'shout'
    blink = false,
    lookX = 0,
    lookY = 0,
    browTilt = 0,
    mouthOpen = 0,
    sweatDrop = false,
  } = {}) {
    const yw = clamp(yaw, -1, 1);
    const faceOffsetX = yw * 38;
    const perspScaleX = 1 - Math.abs(yw) * 0.18;

    p.withTransform(() => {
      const eyeSpacing = 36 * perspScaleX;
      const eyeY = -10;
      const leftEyeX = faceOffsetX - eyeSpacing;
      const rightEyeX = faceOffsetX + eyeSpacing;

      const isShock = expr === 'shock';
      const isAngry = expr === 'angry' || expr === 'shout';
      const isWorried = expr === 'worried';
      const isHappy = expr === 'happy' || expr === 'smug';

      const eyeR = isShock ? 17 : 13.5;

      // Eyes
      [leftEyeX, rightEyeX].forEach((ex, idx) => {
        const side = idx === 0 ? -1 : 1;
        if (blink) {
          p.curve(ex - 13, eyeY, ex, eyeY + 8, ex + 13, eyeY, INK, 5.5);
          return;
        }

        // Sclera
        p.circle(ex, eyeY, eyeR, '#ffffff', INK, 5);

        // Pupil
        const px = ex + clamp(yw * 6 + lookX * 5, -6, 6);
        const py = eyeY + clamp(lookY * 5, -5, 5);
        const pRad = isShock ? 4.5 : 6.2;
        p.circle(px, py, pRad, INK, null, 0);
        p.circle(px - 2, py - 2, 2.1, '#ffffff', null, 0);

        // Eyelid expression cuts
        if (isAngry) {
          p.line(ex - 15, eyeY - 12 + side * 5, ex + 15, eyeY - 12 - side * 5, INK, 6.5);
        } else if (isWorried) {
          p.line(ex - 14, eyeY - 12 - side * 4, ex + 14, eyeY - 12 + side * 4, INK, 5.5);
        } else if (expr === 'smug') {
          p.line(ex - 14, eyeY - 7, ex + 14, eyeY - 7, INK, 5.5);
        }
      });

      // Eyebrows
      const browY = eyeY - (isShock ? 27 : 21);
      const tiltAmt = isAngry ? 9 : isWorried ? -7 : browTilt * 8;
      p.line(leftEyeX - 15, browY - tiltAmt, leftEyeX + 14, browY + tiltAmt * 0.5, INK, 6.5);
      p.line(rightEyeX - 14, browY + tiltAmt * 0.5, rightEyeX + 15, browY - tiltAmt, INK, 6.5);

      // Simple cartoon nose
      const noseX = faceOffsetX + yw * 10;
      p.curve(noseX, eyeY + 8, noseX + (yw >= 0 ? 11 : -11), eyeY + 22, noseX, eyeY + 28, INK, 4.8);

      // Mouth
      const mouthX = faceOffsetX;
      const mouthY = 46;
      const openAmt = clamp(
        mouthOpen || (expr === 'shout' ? 1 : expr === 'shock' ? 0.85 : 0),
        0,
        1
      );

      if (openAmt > 0.15) {
        const mw = lerp(18, 28, openAmt) * perspScaleX;
        const mh = lerp(10, 26, openAmt);
        p.ellipse(mouthX, mouthY + 4, mw, mh, 0, '#7f1d1d', INK, 5.5);
        // Tongue
        p.ellipse(mouthX, mouthY + mh * 0.55, mw * 0.62, mh * 0.36, 0, '#f87171', null, 0);
        // Upper teeth bar on shout
        if (expr === 'shout' || openAmt > 0.7) {
          p.roundRect(mouthX - mw * 0.72, mouthY - mh * 0.75, mw * 1.44, 8, 3, '#ffffff', INK, 3);
        }
      } else if (isHappy) {
        p.curve(mouthX - 24 * perspScaleX, mouthY - 2, mouthX, mouthY + 18, mouthX + 24 * perspScaleX, mouthY - 2, INK, 5.8);
      } else if (isAngry || isWorried) {
        p.curve(mouthX - 22 * perspScaleX, mouthY + 12, mouthX, mouthY - 4, mouthX + 22 * perspScaleX, mouthY + 12, INK, 5.8);
      } else {
        p.line(mouthX - 18 * perspScaleX, mouthY + 4, mouthX + 18 * perspScaleX, mouthY + 4, INK, 5.5);
      }

      // Optional single temple sweat drop
      if (sweatDrop) {
        const sx = faceOffsetX + 64 * perspScaleX;
        const sy = -34;
        const c = p.ctx;
        c.beginPath();
        c.moveTo(sx, sy - 14);
        c.quadraticCurveTo(sx + 12, sy + 4, sx, sy + 12);
        c.quadraticCurveTo(sx - 12, sy + 4, sx, sy - 14);
        c.closePath();
        p.paint('#38bdf8', INK, 4);
      }
    }, { x, y, rot: tilt });
  }

  // ---------------------------------------------------------------------------
  // 5. Comic Reaction Overlays ('steam' | 'sweat' | 'shock' | 'anger')
  // ---------------------------------------------------------------------------

  function drawReactions(p, type, { x = 300, y = 260, phase = 0 } = {}) {
    if (!type) return;

    if (type === 'steam') {
      // Twin cartoon steam puffs shooting from ears
      [-1, 1].forEach((dir) => {
        const bx = x + dir * 112;
        const by = y - 12 - (phase % 1) * 14;
        p.circle(bx, by, 16, '#ffffff', INK, 4.5);
        p.circle(bx + dir * 22, by - 14, 21, '#ffffff', INK, 4.5);
        p.circle(bx + dir * 44, by - 26, 13, '#f1f5f9', INK, 4);
      });
    } else if (type === 'sweat') {
      // Flying panic sweat droplets around head
      const drops = [
        [-115, -65, -0.5],
        [118, -58, 0.5],
        [-126, 8, -0.8],
        [128, 12, 0.8],
      ];
      drops.forEach(([dx, dy, ang]) => {
        p.withTransform(() => {
          p.ellipse(0, 0, 6, 13, 0, '#38bdf8', INK, 4);
        }, { x: x + dx, y: y + dy, rot: ang });
      });
    } else if (type === 'shock') {
      // Sharp lightning/exclamation burst lines above crown
      const rays = [
        [-58, -135, -82, -172],
        [0, -148, 0, -192],
        [58, -135, 82, -172],
      ];
      rays.forEach(([x1, y1, x2, y2]) => {
        p.line(x + x1, y + y1, x + x2, y + y2, '#facc15', 8);
        p.line(x + x1, y + y1, x + x2, y + y2, INK, 3.5);
      });
    } else if (type === 'anger') {
      // Classic anime/comic cross-vein popping on forehead
      const vx = x + 56;
      const vy = y - 74;
      p.curve(vx - 16, vy - 4, vx - 4, vy - 4, vx - 4, vy - 16, '#ef4444', 5.5);
      p.curve(vx + 16, vy - 4, vx + 4, vy - 4, vx + 4, vy - 16, '#ef4444', 5.5);
      p.curve(vx - 16, vy + 4, vx - 4, vy + 4, vx - 4, vy + 16, '#ef4444', 5.5);
      p.curve(vx + 16, vy + 4, vx + 4, vy + 4, vx + 4, vy + 16, '#ef4444', 5.5);
    }
  }

  // ---------------------------------------------------------------------------
  // 6. Three.js Card Builder (600x1000 px -> 1.35 m x 2.25 m World Mesh)
  // ---------------------------------------------------------------------------

  function makeCard(outfitOrDrawFn, opts = {}) {
    const w = opts.width || CANVAS_W;
    const h = opts.height || CANVAS_H;
    const { canvas, ctx } = createCharacterCanvas(w, h);
    const pen = new Pen(ctx);

    const renderCharacter = (currentOpts) => {
      pen.clear(w, h);
      if (typeof outfitOrDrawFn === 'function') {
        outfitOrDrawFn(pen, currentOpts);
      } else if (typeof outfitOrDrawFn === 'string' && typeof T.castFront === 'function') {
        T.castFront(pen, outfitOrDrawFn, currentOpts);
      } else if (typeof T.castFront === 'function') {
        T.castFront(pen, 'worker', currentOpts);
      }
    };

    let state = Object.assign({}, opts);
    renderCharacter(state);

    if (!global.THREE) {
      return { canvas, pen, redraw: (next) => { state = Object.assign({}, state, next); renderCharacter(state); } };
    }

    const THREE = global.THREE;
    const tex = new THREE.CanvasTexture(canvas);
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;

    const worldW = w * METERS_PER_PX;
    const worldH = h * METERS_PER_PX;
    const geo = new THREE.PlaneGeometry(worldW, worldH);
    // Anchor bottom-center of card at (0, 0, 0) so feet rest directly on ground
    geo.translate(0, worldH * 0.5, 0);

    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      alphaTest: 0.08,
      side: THREE.DoubleSide,
    });

    const mesh = new THREE.Mesh(geo, mat);
    mesh.userData.canvas = canvas;
    mesh.userData.texture = tex;
    mesh.userData.state = state;
    mesh.userData.redraw = (nextOpts = {}) => {
      state = Object.assign({}, state, nextOpts);
      mesh.userData.state = state;
      renderCharacter(state);
      tex.needsUpdate = true;
    };

    return mesh;
  }

  // ---------------------------------------------------------------------------
  // 7. Export Namespace window.T
  // ---------------------------------------------------------------------------

  const T = Object.assign(global.T || {}, {
    CANVAS_W,
    CANVAS_H,
    METERS_PER_PX,
    INK,
    SKIN_TONES,
    FACE_TINTS,
    Pen,
    createCharacterCanvas,
    solveTwoBone,
    computeRig,
    drawLimb2Seg,
    drawHand,
    drawBoot,
    headBlob,
    drawFace,
    drawReactions,
    makeCard,
  });

  global.T = T;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = T;
  }
})(typeof window !== 'undefined' ? window : globalThis);