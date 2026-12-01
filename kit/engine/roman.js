// kit/engine/roman.js
// Universal costume & prop library for white-headed stick-figure characters.
// Concatenated after toonbase.js via: cat web/toonbase.js web/roman.js > web/toon.js
// Exposes T.castFront, T.romanFront, T.OUTFITS, and T.PROPS.

(function (global) {
  'use strict';

  const T = global.T || {};
  const INK = T.INK || '#18181b';
  const SKIN = T.SKIN_TONES || {
    light: '#f8d5b8',
    warm: '#eeb88f',
    tan: '#d6976a',
    brown: '#9c623e',
    deep: '#683c24',
  };

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  // ---------------------------------------------------------------------------
  // 1. Outfit Definitions (Modern Engineering/Science + Historical/Roman)
  // ---------------------------------------------------------------------------

  const OUTFITS = {
    legion: {
      skin: SKIN.tan,
      shirt: '#991b1b',
      armor: '#94a3b8',
      sleeve: '#991b1b',
      cuff: '#cbd5e1',
      pants: '#991b1b',
      boot: '#5c3a21',
      belt: '#78350f',
      hair: '#27272a',
      hairStyle: 'short',
      hat: 'galea',
      hatColor: '#94a3b8',
      tunic: true,
    },
    old: {
      skin: SKIN.warm,
      shirt: '#7f1d1d',
      armor: '#64748b',
      sleeve: '#7f1d1d',
      cuff: '#94a3b8',
      pants: '#7f1d1d',
      boot: '#451a03',
      belt: '#78350f',
      hair: '#e2e8f0',
      hairStyle: 'wild',
      hat: 'galea',
      hatColor: '#64748b',
      tunic: true,
    },
    toga: {
      skin: SKIN.light,
      shirt: '#fafaf9',
      sash: '#7e22ce',
      sleeve: '#fafaf9',
      cuff: null,
      pants: '#f5f5f4',
      boot: '#78350f',
      belt: '#eab308',
      hair: '#a1a1aa',
      hairStyle: 'laurel',
      hat: null,
      tunic: true,
    },
    civA: {
      skin: SKIN.warm,
      shirt: '#e7e5e4',
      sash: '#b45309',
      sleeve: SKIN.warm,
      cuff: null,
      pants: '#d6d3d1',
      boot: '#78350f',
      belt: '#78350f',
      hair: '#3f2e21',
      hairStyle: 'curly',
      hat: null,
      tunic: true,
    },
    civB: {
      skin: SKIN.tan,
      shirt: '#fef3c7',
      sash: '#1d4ed8',
      sleeve: SKIN.tan,
      cuff: null,
      pants: '#fde68a',
      boot: '#5c3a21',
      belt: '#78350f',
      hair: '#451a03',
      hairStyle: 'parted',
      hat: null,
      tunic: true,
    },
    civC: {
      skin: SKIN.light,
      shirt: '#dbeafe',
      sash: '#15803d',
      sleeve: SKIN.light,
      cuff: null,
      pants: '#bfdbfe',
      boot: '#78350f',
      belt: '#78350f',
      hair: '#27272a',
      hairStyle: 'short',
      hat: null,
      tunic: true,
    },
    workA: {
      skin: SKIN.tan,
      shirt: '#d6c7b2',
      overalls: '#854d0e',
      sleeve: SKIN.tan,
      cuff: null,
      pants: '#78350f',
      boot: '#3f2e21',
      belt: '#451a03',
      hair: '#3f2e21',
      hairStyle: 'short',
      hat: 'cap',
      hatColor: '#92400e',
      tunic: true,
    },
    workB: {
      skin: SKIN.warm,
      shirt: '#cbd5e1',
      overalls: '#475569',
      sleeve: SKIN.warm,
      cuff: null,
      pants: '#334155',
      boot: '#18181b',
      belt: '#18181b',
      hair: '#27272a',
      hairStyle: 'parted',
      hat: null,
      tunic: true,
    },
    engineer: {
      skin: SKIN.warm,
      shirt: '#f97316',
      vest: '#eab308',
      stripe: '#fef08a',
      sleeve: '#f97316',
      cuff: '#fed7aa',
      pants: '#1e3a8a',
      boot: '#451a03',
      belt: '#18181b',
      hair: '#27272a',
      hairStyle: 'short',
      hat: 'hardhat',
      hatColor: '#facc15',
      glasses: false,
    },
    scientist: {
      skin: SKIN.light,
      shirt: '#0284c7',
      coat: '#f8fafc',
      tie: '#dc2626',
      sleeve: '#f8fafc',
      cuff: '#e2e8f0',
      pants: '#334155',
      boot: '#18181b',
      belt: '#18181b',
      hair: '#e2e8f0',
      hairStyle: 'wild',
      hat: null,
      glasses: true,
    },
    worker: {
      skin: SKIN.tan,
      shirt: '#2563eb',
      overalls: '#1d4ed8',
      sleeve: '#2563eb',
      cuff: '#93c5fd',
      pants: '#1e40af',
      boot: '#3f2e21',
      belt: '#78350f',
      hair: '#3f2e21',
      hairStyle: 'short',
      hat: 'cap',
      hatColor: '#1d4ed8',
      glasses: false,
    },
    inspector: {
      skin: SKIN.warm,
      shirt: '#f1f5f9',
      tie: '#0f172a',
      sleeve: '#f1f5f9',
      cuff: '#cbd5e1',
      pants: '#1e293b',
      boot: '#18181b',
      belt: '#18181b',
      hair: '#52525b',
      hairStyle: 'parted',
      hat: null,
      glasses: true,
      badge: true,
    },
    executive: {
      skin: SKIN.light,
      shirt: '#1e293b',
      innerShirt: '#ffffff',
      tie: '#dc2626',
      sleeve: '#1e293b',
      cuff: '#ffffff',
      pants: '#0f172a',
      boot: '#18181b',
      belt: '#18181b',
      hair: '#18181b',
      hairStyle: 'slick',
      hat: null,
      glasses: false,
    },
    reporter: {
      skin: SKIN.warm,
      shirt: '#92400e',
      innerShirt: '#fef3c7',
      tie: '#b45309',
      sleeve: '#92400e',
      cuff: '#fde68a',
      pants: '#451a03',
      boot: '#292524',
      belt: '#18181b',
      hair: '#451a03',
      hairStyle: 'short',
      hat: 'fedora',
      hatColor: '#78350f',
      glasses: false,
    },
    pilot: {
      skin: SKIN.tan,
      shirt: '#713f12',
      collarFur: '#fef3c7',
      sleeve: '#713f12',
      cuff: '#a16207',
      pants: '#3f3f46',
      boot: '#18181b',
      belt: '#451a03',
      hair: '#27272a',
      hairStyle: 'short',
      hat: 'aviator',
      hatColor: '#713f12',
      glasses: false,
    },
    citizen: {
      skin: SKIN.warm,
      shirt: '#e7e5e4',
      sash: '#b45309',
      sleeve: SKIN.warm,
      cuff: null,
      pants: '#d6d3d1',
      boot: '#78350f',
      belt: '#78350f',
      hair: '#3f2e21',
      hairStyle: 'curly',
      hat: null,
      tunic: true,
    },
    legionary: {
      skin: SKIN.tan,
      shirt: '#991b1b',
      armor: '#94a3b8',
      sleeve: '#991b1b',
      cuff: '#cbd5e1',
      pants: '#991b1b',
      boot: '#5c3a21',
      belt: '#78350f',
      hair: '#27272a',
      hairStyle: 'short',
      hat: 'galea',
      hatColor: '#94a3b8',
      tunic: true,
    },
    senator: {
      skin: SKIN.light,
      shirt: '#fafaf9',
      sash: '#7e22ce',
      sleeve: '#fafaf9',
      cuff: null,
      pants: '#f5f5f4',
      boot: '#78350f',
      belt: '#eab308',
      hair: '#a1a1aa',
      hairStyle: 'laurel',
      hat: null,
      tunic: true,
    },
    architect: {
      skin: SKIN.warm,
      shirt: '#fef3c7',
      sash: '#1d4ed8',
      sleeve: '#fef3c7',
      cuff: null,
      pants: '#fde68a',
      boot: '#5c3a21',
      belt: '#78350f',
      hair: '#451a03',
      hairStyle: 'curly',
      hat: null,
      tunic: true,
    },
    inventor: {
      skin: SKIN.warm,
      shirt: '#d97706',
      innerShirt: '#fef3c7',
      sleeve: '#fef3c7',
      cuff: '#d97706',
      pants: '#44403c',
      boot: '#292524',
      belt: '#78350f',
      hair: '#57534e',
      hairStyle: 'wild',
      hat: null,
      glasses: true,
    },
  };

  // ---------------------------------------------------------------------------
  // 2. Prop Pose Targets & Prop Renderers
  // ---------------------------------------------------------------------------

  const PROP_GRIPS = {
    saw: {
      wrists: (r) => ({
        wristL: [r.pelvis.x - 92, r.pelvis.y - 42],
        wristR: [r.pelvis.x + 88, r.pelvis.y - 54],
      }),
      gripL: false,
      gripR: true,
    },
    caliper: {
      wrists: (r) => ({
        wristL: [r.neck.x - 56, r.neck.y + 84],
        wristR: [r.neck.x + 62, r.neck.y + 84],
      }),
      gripL: true,
      gripR: true,
    },
    newspaper: {
      wrists: (r) => ({
        wristL: [r.neck.x - 66, r.neck.y + 105],
        wristR: [r.neck.x + 66, r.neck.y + 105],
      }),
      gripL: true,
      gripR: true,
    },
    clipboard: {
      wrists: (r) => ({
        wristL: [r.neck.x - 48, r.neck.y + 92],
        wristR: [r.neck.x + 28, r.neck.y + 78],
      }),
      gripL: true,
      gripR: false,
    },
    wrench: {
      wrists: (r) => ({
        wristL: [r.shoulderL.x - 32, r.shoulderL.y + 170],
        wristR: [r.shoulderR.x + 48, r.shoulderR.y + 52],
      }),
      gripL: false,
      gripR: true,
    },
    coin: {
      wrists: (r) => ({
        wristL: [r.shoulderL.x - 30, r.shoulderL.y + 172],
        wristR: [r.neck.x + 68, r.neck.y + 18],
      }),
      gripL: false,
      gripR: true,
    },
    cane: {
      wrists: (r) => ({
        wristL: [r.shoulderL.x - 32, r.shoulderL.y + 172],
        wristR: [r.pelvis.x + 112, r.pelvis.y + 12],
      }),
      gripL: false,
      gripR: true,
    },
    scroll: {
      wrists: (r) => ({
        wristL: [r.neck.x - 64, r.neck.y + 94],
        wristR: [r.neck.x + 64, r.neck.y + 94],
      }),
      gripL: true,
      gripR: true,
    },
    blueprint: {
      wrists: (r) => ({
        wristL: [r.neck.x - 68, r.neck.y + 98],
        wristR: [r.neck.x + 68, r.neck.y + 98],
      }),
      gripL: true,
      gripR: true,
    },
    magnifyingGlass: {
      wrists: (r) => ({
        wristL: [r.shoulderL.x - 30, r.shoulderL.y + 172],
        wristR: [r.head.x + 76, r.head.y + 34],
      }),
      gripL: false,
      gripR: true,
    },
  };

  function drawProp(p, propName, rig) {
    if (!propName) return;
    const wl = rig.wristL;
    const wr = rig.wristR;

    if (propName === 'saw') {
      p.withTransform(() => {
        // Steel blade with teeth
        p.poly([
          [0, -14],
          [175, -6],
          [175, 14],
          [0, 26],
        ], '#cbd5e1', INK, 5);
        for (let tx = 14; tx < 168; tx += 16) {
          p.poly([
            [tx, 22 - tx * 0.04],
            [tx + 7, 31 - tx * 0.04],
            [tx + 14, 21 - tx * 0.04],
          ], '#94a3b8', INK, 2.5);
        }
        // Wooden D-handle
        p.roundRect(-28, -22, 34, 54, 10, '#b45309', INK, 5.5);
        p.roundRect(-18, -10, 14, 30, 5, '#fef3c7', INK, 3.5);
      }, { x: wr[0], y: wr[1], rot: -0.14 });
    } else if (propName === 'caliper') {
      const cx = (wl[0] + wr[0]) * 0.5;
      const cy = (wl[1] + wr[1]) * 0.5 - 18;
      p.withTransform(() => {
        // Main graduated beam
        p.roundRect(-95, -8, 190, 16, 4, '#e2e8f0', INK, 4.5);
        for (let x = -78; x <= 78; x += 14) {
          p.line(x, -8, x, 0, INK, 2.5);
        }
        // Fixed left jaw & sliding right jaw
        p.poly([[-95, -24], [-76, -24], [-76, 36], [-90, 46], [-95, 34]], '#94a3b8', INK, 4.5);
        p.poly([[18, -24], [42, -24], [42, 36], [24, 46], [18, 34]], '#64748b', INK, 4.5);
      }, { x: cx, y: cy });
    } else if (propName === 'newspaper') {
      const cx = (wl[0] + wr[0]) * 0.5;
      const cy = (wl[1] + wr[1]) * 0.5 - 10;
      p.withTransform(() => {
        // Left & right folded newsprint sheets
        p.poly([[-82, -56], [0, -48], [0, 54], [-82, 46]], '#f5f0e1', INK, 5);
        p.poly([[0, -48], [82, -56], [82, 46], [0, 54]], '#ebe3ce', INK, 5);
        // Headline block & article bars
        p.roundRect(-70, -40, 58, 14, 2, INK, null, 0);
        p.roundRect(12, -38, 56, 28, 3, '#94a3b8', INK, 3);
        for (let row = -14; row <= 32; row += 12) {
          p.line(-70, row, -14, row + 2, '#57534e', 4);
          if (row > 0) p.line(12, row + 2, 68, row, '#57534e', 4);
        }
      }, { x: cx, y: cy });
    } else if (propName === 'clipboard') {
      p.withTransform(() => {
        p.roundRect(-42, -56, 84, 112, 8, '#92400e', INK, 5);
        p.roundRect(-34, -44, 68, 92, 3, '#ffffff', INK, 3.5);
        p.roundRect(-18, -64, 36, 16, 5, '#94a3b8', INK, 4);
        for (let ly = -24; ly <= 32; ly += 14) {
          p.line(-22, ly, 22, ly, '#64748b', 4);
        }
      }, { x: wl[0] + 6, y: wl[1] - 12, rot: -0.15 });
    } else if (propName === 'wrench') {
      p.withTransform(() => {
        // Shaft
        p.capsule(0, 12, 0, -92, 9, 10, '#94a3b8', INK, 5);
        // Open-end crescent jaw
        p.circle(0, -102, 24, '#cbd5e1', INK, 5);
        p.circle(0, -112, 11, '#ffffff', null, 0);
        p.roundRect(-9, -126, 18, 22, 2, '#ffffff', null, 0);
        p.line(-9, -122, -9, -104, INK, 4.5);
        p.line(9, -122, 9, -104, INK, 4.5);
      }, { x: wr[0], y: wr[1], rot: 0.28 });
    } else if (propName === 'coin') {
      p.withTransform(() => {
        p.circle(0, -24, 19, '#facc15', INK, 5);
        p.circle(0, -24, 11, '#fde047', '#ca8a04', 3);
        // Sparkle glint
        p.line(18, -42, 28, -50, '#fef08a', 4);
        p.line(23, -34, 35, -36, '#fef08a', 4);
      }, { x: wr[0], y: wr[1] });
    } else if (propName === 'cane') {
      const topX = wr[0];
      const topY = wr[1];
      const footY = rig.groundY - 4;
      p.line(topX, topY, topX + 10, footY, '#78350f', 11);
      p.line(topX, topY, topX + 10, footY, INK, 4);
      // Curved crook handle
      p.curve(topX - 24, topY + 6, topX - 12, topY - 24, topX + 12, topY + 2, '#b45309', 11);
      p.circle(topX, topY - 6, 11, '#eab308', INK, 4.5);
    } else if (propName === 'scroll' || propName === 'blueprint') {
      const isBlue = propName === 'blueprint';
      const fill = isBlue ? '#1d4ed8' : '#fef3c7';
      const roll = isBlue ? '#60a5fa' : '#eab308';
      const lineCol = isBlue ? '#dbeafe' : '#78350f';
      const cx = (wl[0] + wr[0]) * 0.5;
      const cy = (wl[1] + wr[1]) * 0.5 - 10;
      p.withTransform(() => {
        p.roundRect(-72, -48, 144, 96, 4, fill, INK, 5);
        p.roundRect(-82, -54, 16, 108, 7, roll, INK, 4.5);
        p.roundRect(66, -54, 16, 108, 7, roll, INK, 4.5);
        for (let ly = -26; ly <= 28; ly += 16) {
          p.line(-48, ly, 48, ly, lineCol, 4);
        }
      }, { x: cx, y: cy });
    } else if (propName === 'magnifyingGlass') {
      p.withTransform(() => {
        p.line(0, 0, 26, -34, '#78350f', 10);
        p.circle(44, -56, 28, 'rgba(186, 230, 253, 0.72)', INK, 6);
        p.curve(30, -68, 38, -76, 52, -70, '#ffffff', 4);
      }, { x: wr[0], y: wr[1] });
    }
  }

  // ---------------------------------------------------------------------------
  // 3. Hair, Headgear & Torso Detail Helpers
  // ---------------------------------------------------------------------------

  function drawHairAndHat(p, cfg, head, yaw, lean) {
    const yw = clamp(yaw, -1, 1);
    const hx = head.x;
    const hy = head.y;

    p.withTransform(() => {
      // Hair styles
      if (cfg.hairStyle === 'wild') {
        [
          [-78, -62, 26],
          [-50, -96, 28],
          [0, -108, 30],
          [52, -94, 28],
          [80, -58, 25],
        ].forEach(([dx, dy, r]) => {
          p.circle(dx + yw * 12, dy, r, cfg.hair, INK, 5.5);
        });
      } else if (cfg.hairStyle === 'curly') {
        for (let a = Math.PI * 1.05; a <= Math.PI * 1.95; a += 0.28) {
          const rx = Math.cos(a) * 86 + yw * 14;
          const ry = Math.sin(a) * 102;
          p.circle(rx, ry, 20, cfg.hair, INK, 5);
        }
      } else if (cfg.hairStyle === 'slick' || cfg.hairStyle === 'parted') {
        p.poly([
          [-84 + yw * 14, -36],
          [-72 + yw * 14, -98],
          [12 + yw * 18, -112],
          [84 + yw * 14, -84],
          [86 + yw * 14, -34],
          [42 + yw * 18, -68],
          [-46 + yw * 16, -64],
        ], cfg.hair, INK, 5.5);
      } else if (cfg.hairStyle === 'laurel') {
        // Roman senator laurel crown
        p.curve(-82, -46, 0, -92, 82, -46, '#15803d', 9);
        for (let lx = -64; lx <= 64; lx += 24) {
          p.ellipse(lx + yw * 14, -68 + Math.abs(lx) * 0.16, 11, 6, lx * 0.01, '#22c55e', INK, 3.5);
        }
      } else {
        // Default clean cropped hair cap
        p.poly([
          [-82 + yw * 14, -34],
          [-68 + yw * 14, -96],
          [0 + yw * 16, -108],
          [72 + yw * 14, -94],
          [82 + yw * 14, -34],
          [32 + yw * 16, -68],
          [-34 + yw * 16, -68],
        ], cfg.hair, INK, 5.5);
      }

      // Glasses
      if (cfg.glasses) {
        const fx = yw * 36;
        const ps = 1 - Math.abs(yw) * 0.18;
        const sp = 36 * ps;
        p.roundRect(fx - sp - 24, -27, 48, 34, 8, 'rgba(255,255,255,0.2)', INK, 5);
        p.roundRect(fx + sp - 24, -27, 48, 34, 8, 'rgba(255,255,255,0.2)', INK, 5);
        p.line(fx - sp + 24, -12, fx + sp - 24, -12, INK, 5);
      }

      // Headgear
      if (cfg.hat === 'hardhat') {
        const bx = yw * 14;
        p.ellipse(bx, -76, 94, 48, 0, cfg.hatColor, INK, 6);
        p.roundRect(bx - 106, -64, 212, 18, 9, cfg.hatColor, INK, 6);
        p.roundRect(bx - 16, -122, 32, 46, 8, cfg.hatColor, INK, 5);
      } else if (cfg.hat === 'cap') {
        const bx = yw * 14;
        p.ellipse(bx, -74, 88, 44, 0, cfg.hatColor, INK, 6);
        p.ellipse(bx + 42 + yw * 24, -56, 72, 14, 0.08, cfg.hatColor, INK, 5.5);
      } else if (cfg.hat === 'fedora') {
        const bx = yw * 14;
        p.roundRect(bx - 74, -118, 148, 56, 18, cfg.hatColor, INK, 6);
        p.roundRect(bx - 74, -76, 148, 14, 4, '#18181b', INK, 4);
        p.ellipse(bx, -62, 114, 16, 0, cfg.hatColor, INK, 6);
      } else if (cfg.hat === 'aviator') {
        const bx = yw * 12;
        p.ellipse(bx, -72, 92, 52, 0, cfg.hatColor, INK, 6);
        p.roundRect(bx - 56, -78, 48, 32, 10, '#38bdf8', INK, 5);
        p.roundRect(bx + 8, -78, 48, 32, 10, '#38bdf8', INK, 5);
      } else if (cfg.hat === 'galea') {
        const bx = yw * 12;
        // Red horsehair crest
        p.ellipse(bx, -128, 76, 34, 0, '#dc2626', INK, 6);
        // Bronze/steel dome & cheek guards
        p.ellipse(bx, -74, 92, 48, 0, cfg.hatColor, INK, 6);
        p.roundRect(bx - 102, -62, 204, 16, 6, '#eab308', INK, 5);
        p.poly([[-86, -48], [-64, -48], [-68, 18], [-88, 6]], cfg.hatColor, INK, 5);
        p.poly([[86, -48], [64, -48], [68, 18], [88, 6]], cfg.hatColor, INK, 5);
      }
    }, { x: hx, y: hy, rot: lean * 0.45 });
  }

  function drawTorso(p, cfg, rig) {
    const cx = (rig.pelvis.x + rig.neck.x) * 0.5;
    const cy = (rig.pelvis.y + rig.neck.y) * 0.5 + 8;
    const w = 158 * rig.sx;
    const h = 238 * rig.sy;

    p.withTransform(() => {
      // Main torso bean
      p.bean(0, 0, w, h, {
        topScale: 0.92,
        botScale: 1.06,
        pinch: 0.04,
        fill: cfg.shirt,
        stroke: INK,
        lw: 7,
      });

      // Suit / Lab coat / Overalls / Vest / Armor layers
      if (cfg.coat) {
        // White scientist coat open over inner shirt
        p.poly([
          [-w * 0.24, -h * 0.46],
          [w * 0.24, -h * 0.46],
          [w * 0.14, h * 0.46],
          [-w * 0.14, h * 0.46],
        ], '#0284c7', INK, 4.5);
        p.line(0, -h * 0.46, 0, h * 0.48, INK, 5);
      }

      if (cfg.innerShirt) {
        p.poly([
          [-w * 0.22, -h * 0.46],
          [w * 0.22, -h * 0.46],
          [0, h * 0.12],
        ], cfg.innerShirt, INK, 4.5);
      }

      if (cfg.tie) {
        p.poly([
          [-9, -h * 0.42],
          [9, -h * 0.42],
          [13, h * 0.12],
          [0, h * 0.24],
          [-13, h * 0.12],
        ], cfg.tie, INK, 4);
      }

      if (cfg.vest) {
        // High-visibility safety vest with reflective stripes
        p.bean(0, 2, w * 0.96, h * 0.92, {
          topScale: 0.9,
          botScale: 1.04,
          fill: cfg.vest,
          stroke: INK,
          lw: 6,
        });
        p.roundRect(-w * 0.46, -12, w * 0.92, 18, 4, cfg.stripe, INK, 3.5);
        p.roundRect(-w * 0.48, 28, w * 0.96, 18, 4, cfg.stripe, INK, 3.5);
        p.line(0, -h * 0.44, 0, h * 0.44, INK, 5);
      }

      if (cfg.overalls) {
        p.roundRect(-w * 0.44, -18, w * 0.88, h * 0.62, 16, cfg.overalls, INK, 5.5);
        p.line(-w * 0.26, -h * 0.42, -w * 0.26, -14, cfg.overalls, 18);
        p.line(-w * 0.26, -h * 0.42, -w * 0.26, -14, INK, 4.5);
        p.line(w * 0.26, -h * 0.42, w * 0.26, -14, cfg.overalls, 18);
        p.line(w * 0.26, -h * 0.42, w * 0.26, -14, INK, 4.5);
        p.circle(-w * 0.26, -10, 6, '#facc15', INK, 3);
        p.circle(w * 0.26, -10, 6, '#facc15', INK, 3);
      }

      if (cfg.armor) {
        // Roman segmented steel bands
        for (let ay = -h * 0.28; ay <= h * 0.24; ay += 32) {
          p.roundRect(-w * 0.48, ay, w * 0.96, 24, 8, cfg.armor, INK, 5);
        }
      }

      if (cfg.sash) {
        // Diagonal Roman toga / tunic sash
        p.poly([
          [-w * 0.38, -h * 0.42],
          [-w * 0.14, -h * 0.46],
          [w * 0.44, h * 0.34],
          [w * 0.24, h * 0.44],
        ], cfg.sash, INK, 5);
      }

      if (cfg.badge) {
        p.roundRect(w * 0.16, -h * 0.24, 32, 22, 4, '#facc15', INK, 3.5);
      }

      // Waist belt & brass buckle
      if (cfg.belt) {
        p.roundRect(-w * 0.51, h * 0.32, w * 1.02, 22, 6, cfg.belt, INK, 5);
        p.roundRect(-18, h * 0.29, 36, 28, 5, '#eab308', INK, 4.5);
      }
    }, { x: cx, y: cy, rot: rig.lean });
  }

  // ---------------------------------------------------------------------------
  // 4. Main Character Renderer: T.castFront(p, outfitKey, opts)
  // ---------------------------------------------------------------------------

  function headCenter(seed = 3) {
    return 255 + ((seed * 13) % 10);
  }

  function helmetCard(p) {
    p.withTransform(() => {
      // Red horsehair crest
      p.ellipse(0, -68, 74, 34, 0, '#dc2626', INK, 6);
      // Bronze/iron dome & brow band
      p.ellipse(0, -14, 92, 48, 0, '#64748b', INK, 6);
      p.roundRect(-102, -2, 204, 16, 6, '#eab308', INK, 5);
      // Cheek guards
      p.poly([[-86, 12], [-64, 12], [-68, 76], [-88, 64]], '#64748b', INK, 5);
      p.poly([[86, 12], [64, 12], [68, 76], [88, 64]], '#64748b', INK, 5);
    }, { x: 300, y: 500 });
  }

  function resolveArmGesture(side, gesture, rig, lift = 0) {
    const isL = side === 'L';
    const sh = isL ? rig.shoulderL : rig.shoulderR;
    const dir = isL ? -1 : 1;
    switch (gesture) {
      case 'shield':
        return [sh.x + dir * 24, sh.y + 92];
      case 'hip':
        return [rig.pelvis.x + dir * 82, rig.pelvis.y - 6];
      case 'belly':
        return [rig.pelvis.x + dir * 26, rig.pelvis.y - 44];
      case 'point':
        return [sh.x + dir * 135, sh.y + 18];
      case 'thumb':
        return [sh.x + dir * 95, sh.y - 26];
      case 'temple':
        return [rig.head.x + dir * 86, rig.head.y - 12];
      case 'cheek':
        return [rig.head.x + dir * 56, rig.head.y + 34];
      case 'reach':
        return [sh.x + dir * 110, rig.head.y - 30 - lift * 75];
      default:
        return [sh.x + dir * 34, sh.y + 176 - lift * 95];
    }
  }

  function castFront(p, outfitKey = 'worker', opts = {}) {
    const cfg = Object.assign({}, OUTFITS[outfitKey] || OUTFITS.worker, opts.palette || {});
    if (opts.nohelmet) cfg.hat = null;
    const skin = '#ffffff'; // Retained for legacy calls; head and limb renderers enforce the new monochrome style.
    const facing = opts.facing === -1 ? -1 : 1;
    const yaw = clamp(opts.headYaw ?? (opts.look ? opts.look * 0.45 : 0), -1, 1);
    const leanRad = opts.torsoLean ?? (opts.tilt ? (opts.tilt * Math.PI) / 180 : 0);
    const headTiltRad = leanRad * 0.45 + (opts.headTilt ? (opts.headTilt * Math.PI) / 180 : 0);
    const poseMode = opts.poseMode || (opts.step !== undefined ? 'stride' : 'stand');
    const bobPx = (opts.bob || 0) * 420;

    // Pre-solve default rig to anchor prop or gesture wrists
    const baseRig = T.computeRig(Object.assign({}, opts, { poseMode, torsoLean: leanRad, headYaw: yaw }));
    const propSpec = opts.prop ? PROP_GRIPS[opts.prop] : null;
    const propWrists = propSpec ? propSpec.wrists(baseRig) : {};
    const gestL = opts.L ? resolveArmGesture('L', opts.L, baseRig, opts.lift || 0) : null;
    const gestR = opts.R ? resolveArmGesture('R', opts.R, baseRig, opts.lift || 0) : null;

    const rig = T.computeRig(
      Object.assign({}, opts, {
        poseMode,
        torsoLean: leanRad,
        headYaw: yaw,
        wristL: opts.wristL || propWrists.wristL || gestL,
        wristR: opts.wristR || propWrists.wristR || gestR,
      })
    );
    if (bobPx) {
      rig.pelvis.y -= bobPx;
      rig.neck.y -= bobPx;
      rig.head.y -= bobPx;
      rig.shoulderL.y -= bobPx;
      rig.shoulderR.y -= bobPx;
      rig.elbowL.y -= bobPx;
      rig.elbowR.y -= bobPx;
      rig.wristL.y -= bobPx;
      rig.wristR.y -= bobPx;
    }

    // 1. Ground contact shadow
    p.ellipse(300, rig.groundY + 6, 108, 18, 0, 'rgba(24, 24, 27, 0.22)', null, 0);

    // 2. Legs & Footwear (2-segment articulated)
    const legColor = cfg.tunic ? skin : cfg.pants;
    const thighColor = cfg.tunic ? cfg.shirt : cfg.pants;

    T.drawLimb2Seg(p, {
      a: rig.hipL,
      joint: rig.kneeL,
      b: rig.ankleL,
      rTop: 25,
      rMid: 21,
      rEnd: 17,
      upperColor: thighColor,
      lowerColor: legColor,
    });
    T.drawLimb2Seg(p, {
      a: rig.hipR,
      joint: rig.kneeR,
      b: rig.ankleR,
      rTop: 25,
      rMid: 21,
      rEnd: 17,
      upperColor: thighColor,
      lowerColor: legColor,
    });

    T.drawBoot(p, rig.ankleL.x, rig.ankleL.y, { color: cfg.boot, dir: -1 });
    T.drawBoot(p, rig.ankleR.x, rig.ankleR.y, { color: cfg.boot, dir: 1 });

    // 3. Torso & Outfit
    drawTorso(p, cfg, rig);

    // Optional tunic skirt hem over hips
    if (cfg.tunic) {
      p.withTransform(() => {
        p.roundRect(-84, -14, 168, 56, 16, cfg.shirt, INK, 6);
        if (cfg.belt) {
          p.roundRect(-86, -18, 172, 20, 6, cfg.belt, INK, 5);
        }
      }, { x: rig.pelvis.x, y: rig.pelvis.y + 10, rot: rig.lean * 0.5 });
    }

    // 4. Bean Head, Face, Hair & Hat
    T.headBlob(p, {
      x: rig.head.x,
      y: rig.head.y,
      yaw,
      tilt: rig.lean * 0.45,
      skin,
      faceTint: opts.faceTint || 'normal',
    });

    T.drawFace(p, {
      x: rig.head.x,
      y: rig.head.y,
      yaw,
      tilt: headTiltRad,
      expr: opts.expr || 'neutral',
      blink: opts.blink ?? false,
      lookX: opts.lookX ?? opts.look ?? 0,
      lookY: opts.lookY || 0,
      browTilt: opts.browTilt || 0,
      mouthOpen: opts.mouthOpen || 0,
      sweatDrop: Boolean(opts.sweatDrop),
    });

    drawHairAndHat(p, cfg, rig.head, yaw, rig.lean);

    // 5. Foreground Articulated Arms + Hands + Prop
    const lowerArmColor = cfg.sleeve === skin ? skin : cfg.sleeve;
    T.drawLimb2Seg(p, {
      a: rig.shoulderL,
      joint: rig.elbowL,
      b: rig.wristL,
      rTop: 21,
      rMid: 18,
      rEnd: 15,
      upperColor: cfg.sleeve,
      lowerColor: lowerArmColor,
      cuffColor: cfg.cuff,
    });
    T.drawLimb2Seg(p, {
      a: rig.shoulderR,
      joint: rig.elbowR,
      b: rig.wristR,
      rTop: 21,
      rMid: 18,
      rEnd: 15,
      upperColor: cfg.sleeve,
      lowerColor: lowerArmColor,
      cuffColor: cfg.cuff,
    });

    // Draw held prop behind/between hands, then hands gripping on top
    if (opts.prop) {
      drawProp(p, opts.prop, {
        wristL: [rig.wristL.x, rig.wristL.y],
        wristR: [rig.wristR.x, rig.wristR.y],
        head: rig.head,
        groundY: rig.groundY,
      });
    }

    T.drawHand(p, rig.wristL.x, rig.wristL.y, {
      skin,
      flip: -1,
      grip: Boolean(propSpec && propSpec.gripL),
    });
    T.drawHand(p, rig.wristR.x, rig.wristR.y, {
      skin,
      flip: 1,
      grip: Boolean(propSpec && propSpec.gripR),
    });

    // Optional Roman scutum shield when L === 'shield'
    if (opts.L === 'shield') {
      p.withTransform(() => {
        p.roundRect(-54, -95, 108, 190, 22, '#991b1b', INK, 6.5);
        p.roundRect(-42, -83, 84, 166, 16, null, '#eab308', 4);
        p.circle(0, 0, 22, '#eab308', INK, 5);
      }, { x: rig.wristL.x - 16, y: rig.wristL.y + 10 });
    }

    // Optional cobwebs for ancient/sleeping character (opts.web)
    if (opts.web) {
      p.curve(rig.head.x + 52, rig.head.y - 36, rig.shoulderR.x + 36, rig.shoulderR.y - 18, rig.shoulderR.x + 12, rig.shoulderR.y + 42, 'rgba(241,245,249,0.85)', 3.5);
      p.curve(rig.head.x + 44, rig.head.y - 16, rig.shoulderR.x + 22, rig.shoulderR.y, rig.shoulderR.x + 4, rig.shoulderR.y + 24, 'rgba(241,245,249,0.75)', 2.5);
    }

    // Optional dizzy finger-swirl indicator (opts.swirl)
    if (typeof opts.swirl === 'number') {
      const sx = rig.wristL.x;
      const sy = rig.wristL.y - 24;
      p.ellipse(sx + Math.cos(opts.swirl) * 14, sy + Math.sin(opts.swirl) * 7, 16, 8, 0, null, INK, 4);
    }

    // 6. Comic Reaction Overlay ('steam' | 'sweat' | 'shock' | 'anger')
    if (opts.reaction) {
      T.drawReactions(p, opts.reaction, {
        x: rig.head.x,
        y: rig.head.y,
        phase: opts.reactionPhase || 0,
      });
    }

    return rig;
  }

  // Export onto window.T
  T.OUTFITS = OUTFITS;
  T.PROPS = Object.keys(PROP_GRIPS);
  T.headCenter = headCenter;
  T.helmetCard = helmetCard;
  T.castFront = castFront;
  T.romanFront = castFront; // Legacy alias

  global.T = T;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = T;
  }
})(typeof window !== 'undefined' ? window : globalThis);