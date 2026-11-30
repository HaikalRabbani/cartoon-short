FACE.snore = { eye: ["dash", "dash"], brow: [0, -1], mouth: "o" };
FACE.stubborn = { eye: ["lid", "lid"], brow: [4, -3], mouth: "frown" };
FACE.squint = { eye: ["slit", "slit"], brow: [3, -2], mouth: "dash" };
FACE.rage = { eye: ["angry", "angry"], brow: [6, -5], mouth: "yell" };
FACE.smug = { eye: ["lid", "lid"], brow: [-2, 3], mouth: "smirk" };
FACE.panic = { eye: ["shock", "shock"], brow: [-4, 4], mouth: "yell" };

// ---------------- Universal + Historical Cast & Articulated 2D Rig ----------------
const STEEL = "#aeb6bf", BRASS = "#d9a845", LEATHER = "#7a4a2a";

export const OUTFITS = {
  // Historical / Roman
  legion: { tunic: "#b8322f", cape: "#8f2228", skin: SKIN, helmet: true, armor: true, spear: true, shield: true },
  old: { tunic: "#9c4a3c", cape: "#6e3330", skin: "#f3d6bb", helmet: "old", armor: true, spear: true, shield: false, beard: "#f4f1ea", brows: "#f4f1ea" },
  toga: { tunic: "#f1ead8", skin: "#f5c9a0", toga: "#6b3c8f", hair: "#3b2a20", stout: true },
  civA: { tunic: "#4f7fb8", skin: "#f5c9a0", hair: "#5a3b2a" },
  civB: { tunic: "#d9a441", skin: SKIN, hair: "#2b211c", dress: "#c25a7a" },
  civC: { tunic: "#5d8a3a", skin: "#c99067", hair: "#1e1714", stout: true },
  workA: { tunic: "#8a5d3b", skin: "#f5c9a0", cap: "#c2733a", apron: "#d8c9a6" },
  workB: { tunic: "#3f6a6f", skin: "#ecd0b6", cap: "#5b4a8a", moustache: "#4a3020" },

  // Universal Edutainment / Industrial / Modern / Science Archetypes
  engineer: { tunic: "#2d8a8a", shirt: "#f4efe6", scarf: "#d93b2b", skin: "#ffffff", cap: "#3a6ea5", stripedCap: true, pants: "#2b3340", boots: "#3a281c" },
  boss: { tunic: "#d49b35", shirt: "#ffffff", tie: "#8f2424", skin: "#ffffff", hatType: "bowler", hatCol: "#2b2830", chain: BRASS, stout: true, moustache: "#4a382c", pants: "#2a2830", boots: "#1e1c22" },
  mogul: { tunic: "#2c303a", shirt: "#f7f5f0", tie: "#c23b2b", skin: "#ffffff", hatType: "tophat", hatCol: "#1f2229", monocle: true, pants: "#1f2229", boots: "#14161a" },
  scientist: { tunic: "#f4f6f9", shirt: "#4e79a7", tie: "#2b4c7e", skin: "#ffffff", hair: "#cfd6df", glasses: true, labcoat: true, pants: "#39424e", boots: "#22262c" },
  worker: { tunic: "#4b6b88", shirt: "#d8cbb8", skin: "#ffffff", cap: "#c97a34", apron: "#8f6239", pants: "#2e3c4d", boots: "#3d291a" },
  citizenA: { tunic: "#4f7fb8", skin: "#ffffff", hair: "#4a3222", pants: "#2d3748", boots: "#2c221e" },
  citizenB: { tunic: "#c95b78", skin: "#ffffff", hair: "#261d18", dress: "#c95b78", boots: "#3b2622" },
  explorer: { tunic: "#a88454", scarf: "#c84b31", skin: "#ffffff", hatType: "pith", hatCol: "#dfd2b5", pants: "#5c4934", boots: "#3a281a" },
};

const galea = (p, H, cx, hc, light, thick, ow, old, u) => {
  const crest = old ? "#8d4b3f" : "#d2372f", bowl = old ? "#8f8a7e" : STEEL;
  const cy0 = hc - H.b * 0.98;
  const cr = ellPts(cx, cy0, 0.66 * 2 * H.a, 0.42 * 2 * H.b, 180, 360, 0, 40);
  cr.push([cx + 0.66 * 2 * H.a * 0.98, cy0 + 4 * u], [cx - 0.66 * 2 * H.a * 0.98, cy0 + 4 * u]);
  const crP = [...ellPts(cx, cy0 + 2 * u, 0.62 * 2 * H.a, 0.36 * 2 * H.b, 180, 360, 0, 40)];
  p.shadedFill(crP, crest, mul(crest, [0.7, 0.62, 0.7]), light, 0.62 * 2 * H.a, 0.3);
  p.clip(crP, () => { for (let i = -9; i <= 9; i++) p.stroke([[cx + i * 7.4 * u, cy0], [cx + i * 9.4 * u, cy0 - 0.62 * H.b * Math.cos(i / 11)]], 1.4 * u, mul(crest, [0.62, 0.55, 0.62])); });
  if (old) p.clip(crP, () => { for (let i = 0; i < 6; i++) p.ell(cx + (i - 3) * 22 * u, cy0 - 18 * u - (i % 2) * 10 * u, 9 * u, 5 * u, "#6f6a5e", 0); });
  p.inkRing(crP, ow * 0.85, thick);
  p.poly(rrect(cx - 10 * u, cy0 - 6 * u, cx + 10 * u, cy0 + 6 * u, 3 * u), BRASS, 2 * u);
  const bandY = hc - H.b * 0.42;
  const bp = ellPts(cx, bandY, H.a * 1.05, H.b * 0.66, 180, 360, 0, 48);
  p.shadedFill(bp, bowl, mul(bowl, [0.62, 0.64, 0.72]), light, H.a, 0.4);
  p.clip(bp, () => {
    p.stroke(ellPts(cx - 20 * u, bandY - 0.3 * H.b, 0.25 * H.a, 0.18 * H.b, 200, 300, 0, 16), 4 * u, "#ffffff55");
    if (old) for (let i = 0; i < 9; i++) p.ell(cx + Math.sin(i * 2.3) * 0.8 * H.a, bandY - (0.08 + 0.5 * ((i * 0.37) % 1)) * H.b, (3 + (i % 3) * 2) * u, (2 + (i % 2)) * u, "#8a4b22", 0);
  });
  p.inkRing(bp, ow * 0.9, thick);
  p.band([[cx - H.a * 1.04, bandY], [cx + H.a * 1.04, bandY]], old ? "#a88a4a" : BRASS, 7 * u, 1.8 * u, "round");
  for (const s of [-1, 1]) p.dot(cx + s * 0.55 * H.a, bandY, 2.2 * u, "#fff3c4");
};

const cheeks = (p, H, cx, hc, light, ow, old, u) => {
  const bowl = old ? "#8f8a7e" : STEEL;
  for (const s of [-1, 1]) {
    const x0 = cx + s * 0.78 * H.a, x1 = cx + s * 1.07 * H.a, y0 = hc - H.b * 0.42, y1 = hc + H.b * 0.48;
    const pts = [[x0, y0], [x1, y0], [x1 - s * 0.04 * H.a, y1 - 0.1 * H.b], [x0 + s * 0.06 * H.a, y1], [x0 - s * 0.05 * H.a, (y0 + y1) / 2]];
    p.shadedFill(pts, bowl, mul(bowl, [0.62, 0.64, 0.72]), light, 0.2 * H.a, 0.3);
    p.poly(pts, null, ow * 0.8);
    p.dot((x0 + x1) / 2, (y0 + y1) / 2 - 0.05 * H.b, 2.2 * u, BRASS);
  }
};

const cobweb = (p, cx, cy, r, u) => {
  const g = p.g; g.save(); g.globalAlpha = 0.8;
  for (let i = 0; i < 7; i++) { const a = -Math.PI * (0.05 + 0.9 * i / 6); p.stroke([[cx, cy], [cx + Math.cos(a) * r, cy + Math.sin(a) * r]], 1.1 * u, "#f2f2f2"); }
  for (let k = 1; k <= 4; k++) { const rr = r * k / 4.3, pts = []; for (let i = 0; i < 7; i++) { const a = -Math.PI * (0.05 + 0.9 * i / 6); pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); } p.stroke(pts, 1 * u, "#f2f2f2"); }
  g.restore();
};

const universalHat = (p, O, hp, H, cx, hc, light, thick, ow, facing, yaw, u) => {
  const W = 2 * H.a, HH = 2 * H.b, crown = hc - H.b;
  const shift = yaw * 14 * u;
  if (O.hatType === "bowler") {
    const col = O.hatCol || "#2b2830", yb = crown + 0.28 * HH;
    const dome = ellPts(cx + shift * 0.6, yb, 0.44 * W, 0.36 * HH, 180, 360, 0, 36);
    p.shadedFill(dome, col, mul(col, SH_FELT), light, 0.44 * W, 0.35);
    p.inkRing(dome, ow * 0.9, thick);
    p.band([[cx - 0.56 * W + shift * 0.5, yb], [cx + 0.56 * W + shift * 0.5, yb]], col, 7 * u, ow * 0.8, "round");
    p.stroke([[cx - 0.42 * W + shift * 0.6, yb - 5 * u], [cx + 0.42 * W + shift * 0.6, yb - 5 * u]], 4 * u, "#5c5468");
  } else if (O.hatType === "tophat") {
    const col = O.hatCol || "#1f2229", yb = crown + 0.24 * HH, ht = 0.72 * HH, wb = 0.36 * W, wt = 0.40 * W;
    const body = [[cx - wb + shift * 0.5, yb], [cx + wb + shift * 0.5, yb], [cx + wt + shift * 0.8, yb - ht], [cx - wt + shift * 0.8, yb - ht]];
    p.shadedFill(body, col, mul(col, SH_FELT), light, wt, 0.4);
    p.clip(body, () => p.band([[cx - wt - 6 * u + shift * 0.6, yb - 0.13 * HH], [cx + wt + 6 * u + shift * 0.6, yb - 0.13 * HH]], "#b8322f", 0.13 * HH, 1.2 * u));
    p.inkRing(body, ow * 0.9, thick);
    p.band([[cx - 0.58 * W + shift * 0.5, yb], [cx + 0.58 * W + shift * 0.5, yb]], col, 7.5 * u, ow * 0.85, "round");
  } else if (O.hatType === "pith") {
    const col = O.hatCol || "#dfd2b5", yb = crown + 0.32 * HH;
    const dome = ellPts(cx + shift * 0.5, yb, 0.48 * W, 0.34 * HH, 180, 360, 0, 36);
    p.shadedFill(dome, col, mul(col, SH_FELT), light, 0.48 * W, 0.3);
    p.inkRing(dome, ow * 0.9, thick);
    p.band([[cx - 0.62 * W + shift * 0.5, yb + 2 * u], [cx + 0.62 * W + shift * 0.5, yb + 2 * u]], shade(col, 0.92), 8 * u, ow * 0.85, "round");
  } else if (O.stripedCap) {
    const cut = crown + 0.32 * HH;
    const n = hp.length, startIdx = Math.max(0, hp.findIndex(([x, y], i) => (y < cut) && !(hp[(i + n - 1) % n][1] < cut)));
    const arc = [...hp.slice(startIdx), ...hp.slice(0, startIdx)].filter(([, y]) => y < cut).map(([x, y]) => [cx + (x - cx) * 1.04, hc + (y - hc) * 1.04]);
    if (arc.length >= 3) {
      p.shadedFill(arc, "#f4f6fa", "#cfd8e3", light, H.a, 0.3);
      p.clip(arc, () => {
        for (let k = -4; k <= 4; k++) p.stroke([[cx + k * 14 * u + shift * 0.5, cut - 0.4 * HH], [cx + k * 16 * u + shift * 0.5, cut + 4 * u]], 4.5 * u, O.cap || "#3a6ea5");
      });
      p.poly(arc, null, ow * 0.9);
      const s = facing || (yaw >= 0 ? 1 : -1);
      p.ell(cx + s * 16 * u + shift * 0.7, cut + 2 * u, 30 * u, 0.065 * HH, O.cap || "#3a6ea5", ow * 0.85, 0, 180);
    }
  }
};

const drawHandheldProp = (p, prop, hx, hy, side, u) => {
  if (!prop) return;
  const g = p.g; g.save(); g.translate(hx, hy);
  if (prop === "saw") {
    g.rotate(side * 0.25);
    p.poly([[0, -8 * u], [95 * u, 6 * u], [95 * u, 18 * u], [0, 14 * u]], "#c8d0d8", 2.5 * u);
    for (let i = 1; i < 12; i++) p.poly([[i * 7.5 * u, 14 * u], [i * 7.5 * u + 3.5 * u, 21 * u], [i * 7.5 * u + 7 * u, 14 * u]], "#9aa3ad", 1.2 * u);
    p.poly(rrect(-16 * u, -14 * u, 6 * u, 20 * u, 5 * u), "#9e6234", 2.5 * u);
  } else if (prop === "caliper") {
    p.poly([[0, -5 * u], [85 * u, -5 * u], [85 * u, 5 * u], [0, 5 * u]], "#d8dee6", 2.2 * u);
    p.poly([[18 * u, -24 * u], [26 * u, -24 * u], [26 * u, 28 * u], [18 * u, 28 * u]], "#aeb6bf", 2.2 * u);
    p.poly([[42 * u, -24 * u], [50 * u, -24 * u], [50 * u, 28 * u], [42 * u, 28 * u]], "#aeb6bf", 2.2 * u);
  } else if (prop === "newspaper") {
    g.rotate(-0.12 * side);
    p.poly([[-42 * u, -34 * u], [42 * u, -34 * u], [46 * u, 30 * u], [-38 * u, 30 * u]], "#f5f0e1", 2.6 * u);
    p.stroke([[-32 * u, -20 * u], [32 * u, -20 * u]], 5 * u, INK);
    for (let r = 0; r < 4; r++) p.stroke([[-32 * u, (-6 + r * 9) * u], [28 * u, (-6 + r * 9) * u]], 2.2 * u, "#66625a");
  } else if (prop === "clipboard") {
    p.poly([[-26 * u, -32 * u], [26 * u, -32 * u], [26 * u, 32 * u], [-26 * u, 32 * u]], "#9e6b3b", 2.4 * u);
    p.poly([[-20 * u, -24 * u], [20 * u, -24 * u], [20 * u, 26 * u], [-20 * u, 26 * u]], "#ffffff", 1.8 * u);
    p.poly([[-10 * u, -36 * u], [10 * u, -36 * u], [10 * u, -26 * u], [-10 * u, -26 * u]], STEEL, 1.8 * u);
  } else if (prop === "wrench") {
    g.rotate(-0.4 * side);
    p.band([[0, 0], [56 * u, 0]], "#9aa3ad", 8 * u, 2.2 * u, "round");
    p.ell(60 * u, 0, 12 * u, 11 * u, "#9aa3ad", 2.2 * u);
    p.ell(65 * u, 0, 6 * u, 5 * u, "#ffffff", 0);
  } else if (prop === "coin") {
    p.ell(0, -10 * u, 13 * u, 13 * u, BRASS, 2.4 * u);
    p.ell(0, -10 * u, 8 * u, 8 * u, "#f3cf68", 1.4 * u);
  } else if (prop === "paper") {
    p.poly([[-24 * u, -28 * u], [26 * u, -24 * u], [22 * u, 28 * u], [-28 * u, 24 * u]], "#ffffff", 2.2 * u);
  } else if (prop === "cane") {
    p.band([[0, 0], [4 * u, 165 * u]], "#5c3a21", 6 * u, 2 * u, "round");
    p.arc(-8 * u, 2 * u, 11 * u, 11 * u, 180, 360, 6 * u, "#5c3a21");
  }
  g.restore();
};

export const castFront = (p, key, opts = {}) => {
  const O = typeof key === "string" ? OUTFITS[key] : key;
  const {
    expr = "neutral", blink = 0, look = 0, facing = 0, headYaw = null, seed = 3,
    L = "hang", R = O.spear ? "spear" : "hang",
    tilt = 0, torsoLean = 0, torsoSquash = 1, headTilt = 0,
    poseMode = "stand", bob = 0, nohelmet = false, light = rad(-120),
    web = false, step = 0, faceTint = null, reaction = null, prop = null, propSide = 1
  } = opts;

  const yaw = headYaw !== null ? clamp(headYaw, -1, 1) : facing * 0.45;
  const effFacing = headYaw !== null ? (Math.abs(headYaw) < 0.15 ? 0 : Math.sign(headYaw)) : facing;
  const lid = lidOf(blink), skin = O.skin ?? SKIN;
  const H = headBlob(seed, 118, effFacing), W = 2 * H.a, HH = 2 * H.b, u = W / 100;

  const isCrouch = poseMode === "crouch";
  const isSit = poseMode === "sit";
  const isStride = poseMode === "stride" || step > 0;
  const squatDrop = isCrouch ? 0.46 * HH : isSit ? 0.56 * HH : 0;
  const bodyLeanDeg = tilt + torsoLean + (isCrouch ? 16 * (effFacing || 1) : poseMode === "lean" ? 12 * (effFacing || 1) : 0);

  const torsoL = (O.stout ? 1.12 : 1.08) * torsoSquash;
  const legsL = 1.38;
  const sole = 975;
  const torsoBot = sole - legsL * HH + squatDrop - bob * HH;
  const chin = torsoBot - torsoL * HH;
  const hc = chin - H.b;
  const hipY = torsoBot - 0.12 * HH;
  const thick = thickAngle(light), ow = 5 * u, cx = 300;
  const legCol = O.pants ? mix(O.pants, INK, 0.35) : mix(O.tunic, INK, 0.62);
  const armCol = mix(O.tunic, INK, 0.45);
  const helmet = !!O.helmet && !nohelmet, old = O.helmet === "old";

  p.rot = null;

  if (O.cape) {
    const cp = [[cx - 0.48 * W, chin + 0.08 * HH], [cx + 0.48 * W, chin + 0.08 * HH], [cx + 0.62 * W, sole - 0.55 * HH], [cx + 0.2 * W, sole - 0.45 * HH], [cx - 0.2 * W, sole - 0.5 * HH], [cx - 0.62 * W, sole - 0.55 * HH]];
    p.gradFill(cp, O.cape, mul(O.cape, [0.6, 0.6, 0.7]), light); p.inkRing(cp, ow * 0.8, thick);
  }

  const dress = !!O.dress;
  for (const side of [-1, 1]) {
    const phase = step + (side > 0 ? 0.5 : 0);
    const swing = isStride ? Math.sin(Math.PI * 2 * phase) : 0;
    const liftUp = isStride ? Math.max(0, Math.sin(Math.PI * 2 * phase)) * 34 : 0;
    const hx = cx + side * 16 * u;

    let kx, ky, fx, fy;
    if (isSit) {
      kx = hx + side * 26 * u + (effFacing * 18 * u);
      ky = hipY + 0.14 * HH;
      fx = kx + side * 8 * u + (effFacing * 12 * u);
      fy = sole - 6 * u;
    } else if (isCrouch) {
      kx = hx + side * 28 * u + (effFacing * 14 * u);
      ky = (hipY + sole) * 0.52;
      fx = cx + side * 24 * u;
      fy = sole - 4 * u;
    } else {
      fx = cx + side * 22 * u + swing * 34 * u;
      fy = sole - 4 * u - liftUp;
      const kneeBend = (side * 6 * u) + (effFacing * 8 * u) + Math.abs(swing) * 10 * u;
      kx = (hx + fx) * 0.5 + kneeBend;
      ky = (hipY + fy) * 0.5 - liftUp * 0.25;
    }

    p.stroke(curve([hx, hipY], [kx, ky], [fx, fy]), 5.8 * u, legCol);
    const shoeCol = O.boots || (O.helmet ? LEATHER : "#3d2c22");
    const shoeDir = effFacing || side;
    p.stroke([[fx - shoeDir * 4 * u, fy], [fx + shoeDir * 14 * u, fy + 0.5 * u]], 7.8 * u + 3, INK);
    p.stroke([[fx - shoeDir * 4 * u, fy], [fx + shoeDir * 14 * u, fy + 0.5 * u]], 7.8 * u, shoeCol);
    if (O.helmet) {
      for (let k = 1; k <= 3; k++) {
        const tStr = k * 0.14;
        const sx = lerp2([kx, ky], [fx, fy], tStr)[0], sy = lerp2([kx, ky], [fx, fy], tStr)[1];
        p.stroke([[sx - 4 * u, sy], [sx + 4 * u, sy - 2 * u]], 2 * u, LEATHER);
      }
    }
  }

  p.rot = bodyLeanDeg ? [rad(bodyLeanDeg), cx, hipY] : null;
  const squashedWidth = 1 + (1 - torsoSquash) * 0.35;
  const T = {
    a: (0.4 * W) / 1.06 * (O.stout ? 1.14 : 1) * squashedWidth,
    b: 0.5 * (torsoBot - (chin - 0.25 * HH)),
    nTop: 2.2, nBot: 2.6,
    egg: O.stout ? 0.18 : 0.12,
    asym: 0.04 * effFacing,
    rot: 0, noise: 0.006, seed: seed + 7
  };
  const tcx = cx + 3 * u * effFacing, tcy = torsoBot - T.b, tp = blobPts(tcx, tcy, T);
  const S = (side) => [tcx + side * 0.85 * T.a, chin + 0.12 * HH];

  const arm = (side, pose) => {
    const s = S(side), X = (k) => tcx + side * (T.a * 1.08 + k * u);
    switch (pose) {
      case "spear": return { pts: [s, [X(8), s[1] + 0.42 * HH], [X(10), s[1] + 0.2 * HH]], front: false };
      case "point": return { pts: [s, [X(28), s[1] + 0.04 * HH], [X(64), s[1] - 0.12 * HH]], front: false, finger: true };
      case "up": return { pts: [s, [X(18), s[1] - 0.28 * HH], [X(22), s[1] - 0.76 * HH]], front: false };
      case "wave": return { pts: [s, [X(18), s[1] - 0.2 * HH], [X(30 + 10 * Math.sin(opts.wv || 0)), s[1] - 0.62 * HH]], front: false };
      case "hip": return { pts: [s, [X(24), s[1] + 0.28 * HH], [tcx + side * T.a * 0.94, torsoBot - 0.28 * HH]], front: false };
      case "belly": return { pts: [s, [X(12), s[1] + 0.42 * HH], [tcx + side * 0.25 * T.a, torsoBot - 0.34 * HH]], front: true };
      case "temple": return { pts: [s, [X(28), s[1] + 0.04 * HH], [cx + side * (H.a + 16 * u), hc - 0.1 * HH]], front: false, swirl: true };
      case "handsHead": return { pts: [s, [X(30), s[1] - 0.22 * HH], [cx + side * (H.a * 0.85), hc - 0.55 * H.b]], front: true };
      case "lift": return { pts: [s, [X(22), s[1] - 0.24 * HH], [X(6), s[1] - 0.82 * HH]], front: false };
      case "shield": return { pts: [s, [X(6), s[1] + 0.4 * HH], [tcx + side * 0.6 * T.a, torsoBot - 0.1 * HH]], front: true };
      case "cross": return { pts: [s, [X(4), s[1] + 0.38 * HH], [tcx - side * 0.45 * T.a, s[1] + 0.32 * HH]], front: true };
      case "reach": { const lf = (opts.lift || 0) * 0.62 * HH; return { pts: [s, [X(42), s[1] - 0.12 * HH - lf * 0.6], [X(82), s[1] - 0.5 * HH - lf]], front: false }; }
      case "cheek": return { pts: [s, [X(18), s[1] + 0.05 * HH], [cx + side * (H.a + 2 * u), hc + 0.25 * H.b]], front: false };
      case "thumb": return { pts: [s, [X(20), s[1] + 0.12 * HH], [X(44), s[1] - 0.12 * HH]], front: false, thumb: true };
      case "saw": { const strokeX = Math.sin(opts.sawPhase || 0) * 18 * u; return { pts: [s, [X(16) + strokeX * 0.5, s[1] + 0.26 * HH], [X(44) + strokeX, s[1] + 0.34 * HH]], front: true }; }
      case "inspect": return { pts: [s, [X(20), s[1] + 0.18 * HH], [X(48), s[1] + 0.08 * HH]], front: true };
      case "holdPaper": return { pts: [s, [X(14), s[1] + 0.32 * HH], [tcx + side * 0.35 * T.a, torsoBot - 0.42 * HH]], front: true };
      case "shrug": return { pts: [s, [X(24), s[1] + 0.18 * HH], [X(38), s[1] - 0.06 * HH]], front: false };
      case "cane": return { pts: [s, [X(16), s[1] + 0.28 * HH], [X(26), torsoBot - 0.12 * HH]], front: true };
      default: { const swingA = isStride ? -Math.sin(Math.PI * 2 * (step + (side > 0 ? 0.5 : 0))) * 16 * u : 0; return { pts: [s, [X(6) + swingA * 0.5, s[1] + 0.46 * HH], [X(4) + swingA, chin + 1.02 * HH]], front: false }; }
    }
  };

  const arms = [arm(-1, L), arm(1, R)];
  const drawArm = (a, sideIdx) => {
    p.stroke(curve(a.pts[0], a.pts[1], a.pts[2]), 5.2 * u, armCol);
    const [hx, hy] = a.pts[2];
    p.dot(hx, hy, 5.5 * u, skin);
    if (a.finger) { const dx = a.pts[2][0] - a.pts[1][0], dy = a.pts[2][1] - a.pts[1][1], l = Math.hypot(dx, dy) || 1; p.stroke([[hx, hy], [hx + dx / l * 14 * u, hy + dy / l * 14 * u]], 2.6 * u); }
    if (a.thumb) p.stroke([[hx, hy], [hx + Math.sign(hx - cx) * 6 * u, hy - 12 * u]], 2.6 * u);
    const armSide = sideIdx === 0 ? -1 : 1;
    if (prop && armSide === propSide) drawHandheldProp(p, prop, hx, hy, armSide, u);
  };

  if (O.spear && R === "spear") {
    const [hx, hy] = arms[1].pts[2], s0 = [hx + 2 * u, sole - 2 * u], s1 = [hx - 3 * u, 70];
    p.band([s0, s1], old ? "#6d5236" : "#8a5a34", 4.2 * u, 1.4 * u, "round");
    const tip = [[s1[0] - 7 * u, s1[1] + 6 * u], [s1[0], s1[1] - 34 * u], [s1[0] + 7 * u, s1[1] + 6 * u], [s1[0], s1[1] + 14 * u]];
    p.poly(tip, old ? "#8b7c6a" : "#c9cfd6", 2 * u);
    if (web) cobweb(p, s1[0] - 2 * u, s1[1] + 60 * u, 70 * u, u);
  }
  arms.forEach((a, idx) => { if (!a.front) drawArm(a, idx); });

  if (dress) {
    const D = { a: 0.5 * W * 0.98, b: 0.5 * ((sole - 0.35 * HH) - (chin - 0.2 * HH)), nTop: 2.0, nBot: 3.0, egg: 0.35, asym: 0, rot: 0, noise: 0.006, seed: seed + 9 };
    const dp = blobPts(cx, sole - 0.35 * HH - D.b, D);
    p.gradFill(dp, O.dress, mul(O.dress, SH_CLOTH), light); p.inkRing(dp, ow, thick);
  }
  if (!dress) {
    const skCol = O.pants || O.tunic;
    const sk = [[tcx - 0.92 * T.a, torsoBot - 0.2 * HH], [tcx + 0.92 * T.a, torsoBot - 0.2 * HH], [tcx + 1.0 * T.a, torsoBot + 0.26 * HH], [tcx - 1.0 * T.a, torsoBot + 0.26 * HH]];
    p.gradFill(sk, skCol, mul(skCol, SH_CLOTH), light); p.poly(sk, null, ow * 0.8);
    if (O.armor) for (let i = -3; i <= 3; i++) { const x = tcx + i * 0.27 * T.a, st = [[x - 9 * u, torsoBot - 0.05 * HH], [x + 9 * u, torsoBot - 0.05 * HH], [x + 9 * u, torsoBot + 0.22 * HH], [x - 9 * u, torsoBot + 0.22 * HH]]; p.poly(st, old ? "#5e4632" : LEATHER, 1.6 * u); }
  }
  p.gradFill(tp, O.tunic, mul(O.tunic, SH_CLOTH), light);
  p.clip(tp, () => {
    if (O.armor) {
      const top = chin - 0.1 * HH, bot = torsoBot - 0.25 * HH, n = 5;
      for (let i = 0; i < n; i++) {
        const y0 = top + (bot - top) * i / n, y1 = top + (bot - top) * (i + 1) / n;
        const c = old ? (i % 2 ? "#8d8679" : "#9a9384") : (i % 2 ? "#a7b0ba" : "#bcc4cc");
        p.poly([[tcx - 1.5 * T.a, y0], [tcx + 1.5 * T.a, y0 + 3 * u], [tcx + 1.5 * T.a, y1 + 3 * u], [tcx - 1.5 * T.a, y1]], c, 1.8 * u);
      }
      p.band([[tcx - 1.4 * T.a, torsoBot - 0.2 * HH], [tcx + 1.4 * T.a, torsoBot - 0.2 * HH]], LEATHER, 0.08 * HH, 1.5 * u);
      for (let i = -2; i <= 2; i++) p.dot(tcx + i * 0.3 * T.a, torsoBot - 0.2 * HH, 2.4 * u, BRASS);
      if (old) for (let i = 0; i < 5; i++) p.ell(tcx + Math.sin(i * 1.7) * 0.7 * T.a, top + (bot - top) * ((i * 0.31) % 1), 6 * u, 3 * u, "#8a4b22", 0);
    } else {
      if (O.shirt) p.poly([[tcx - 0.26 * T.a, chin - 0.02 * HH], [tcx + 0.26 * T.a, chin - 0.02 * HH], [tcx + 0.16 * T.a, torsoBot - 0.22 * HH], [tcx - 0.16 * T.a, torsoBot - 0.22 * HH]], O.shirt, 1.4 * u);
      if (O.tie) p.poly([[tcx - 4 * u, chin + 0.06 * HH], [tcx + 4 * u, chin + 0.06 * HH], [tcx + 7 * u, torsoBot - 0.32 * HH], [tcx, torsoBot - 0.24 * HH], [tcx - 7 * u, torsoBot - 0.32 * HH]], O.tie, 1.4 * u);
      if (O.chain) p.arc(tcx + 0.25 * T.a, torsoBot - 0.42 * HH, 0.32 * T.a, 0.18 * HH, 20, 160, 2.5 * u, O.chain);
      p.band([[tcx - 1.4 * T.a, torsoBot - 0.24 * HH], [tcx + 1.4 * T.a, torsoBot - 0.24 * HH]], O.apron ? "#5a3b2a" : "#3a3228", 0.05 * HH, 1.2 * u);
      if (O.toga) p.band([[tcx - 1.0 * T.a, chin - 0.1 * HH], [tcx + 1.1 * T.a, torsoBot - 0.1 * HH]], O.toga, 0.16 * HH, 1.6 * u);
      if (O.apron) p.poly([[tcx - 0.55 * T.a, torsoBot - 0.2 * HH], [tcx + 0.55 * T.a, torsoBot - 0.2 * HH], [tcx + 0.6 * T.a, torsoBot + 0.2 * HH], [tcx - 0.6 * T.a, torsoBot + 0.2 * HH]], O.apron, 1.6 * u);
      if (!O.shirt) p.stroke([[tcx - 0.2 * T.a, chin + 0.02 * HH], [tcx, chin + 0.16 * HH], [tcx + 0.2 * T.a, chin + 0.02 * HH]], 2 * u);
    }
  });
  p.inkRing(tp, ow, thick);
  if (O.scarf) {
    p.band([[tcx - 0.52 * T.a, chin + 0.04 * HH], [tcx + 0.52 * T.a, chin + 0.04 * HH]], O.scarf, 11 * u, 2.2 * u, "round");
    p.poly([[tcx + 0.12 * T.a, chin + 0.06 * HH], [tcx + 0.32 * T.a, chin + 0.06 * HH], [tcx + 0.38 * T.a, chin + 0.42 * HH], [tcx + 0.16 * T.a, chin + 0.38 * HH]], O.scarf, 2 * u);
  }
  if (O.armor) for (const s of [-1, 1]) {
    const sp = ellPts(tcx + s * 0.72 * T.a, chin + 0.1 * HH, 0.42 * T.a, 0.13 * HH, 180, 360, s * 8, 20);
    p.poly(sp, old ? "#9a9384" : "#c5ccd3", 1.8 * u);
  }
  arms.forEach((a, idx) => { if (a.front) drawArm(a, idx); });

  if (O.shield && L === "shield") {
    const sx = tcx - 0.55 * T.a, sy = torsoBot + 0.05 * HH, sw = 0.36 * W, sh = 0.78 * HH;
    const sp = rrect(sx - sw, sy - sh, sx + sw, sy + sh, 8 * u);
    p.gradFill(sp, "#c0302c", "#7d1d22", light);
    p.clip(sp, () => {
      p.band([[sx - sw, sy], [sx + sw, sy]], BRASS, 6 * u, 1.2 * u);
      p.band([[sx, sy - sh], [sx, sy + sh]], BRASS, 6 * u, 1.2 * u);
      for (const s of [-1, 1]) { p.stroke([[sx + s * 12 * u, sy - 14 * u], [sx + s * 34 * u, sy - 46 * u], [sx + s * 22 * u, sy - 44 * u], [sx + s * 46 * u, sy - 74 * u]], 3.5 * u, BRASS); p.stroke([[sx + s * 12 * u, sy + 14 * u], [sx + s * 34 * u, sy + 46 * u], [sx + s * 22 * u, sy + 44 * u], [sx + s * 46 * u, sy + 74 * u]], 3.5 * u, BRASS); }
      p.stroke(ellPts(sx - sw * 0.5, sy - sh * 0.7, sw * 0.3, sh * 0.1, 200, 320, 0, 10), 3 * u, "#ffffff44");
    });
    p.ell(sx, sy, 13 * u, 13 * u, "#e6c068", 2.2 * u);
    p.inkRing(sp, ow, thick);
  }

  const [cpx, cpy] = rotAbout([cx, chin], rad(bodyLeanDeg), [cx, hipY]);
  const Ah = bodyLeanDeg + headTilt;
  p.rot = Ah ? [rad(Ah), cx, chin, cpx - cx, cpy - chin] : null;
  if (helmet) galea(p, H, cx, hc, light, thick, ow, old, u);

  const hp = blobPts(cx, hc, H);
  if (O.hair && !helmet && !O.hatType) {
    const hb = blobPts(cx - yaw * 6 * u, hc - 0.03 * HH, { ...H, a: H.a * 1.04, b: H.b * 1.05 });
    p.poly(hb, O.hair, 0);
  }
  const activeSkin = faceTint || skin;
  p.shadedFill(hp, activeSkin, mul(activeSkin, SH_SKIN), light, H.a);
  p.inkRing(hp, ow, thick);

  if (helmet) {
    const bandY = hc - H.b * 0.42, bp = ellPts(cx, bandY, H.a * 1.05, H.b * 0.66, 180, 360, 0, 48);
    p.shadedFill(bp, old ? "#8f8a7e" : STEEL, mul(old ? "#8f8a7e" : STEEL, [0.62, 0.64, 0.72]), light, H.a, 0.4);
    p.clip(bp, () => { p.stroke(ellPts(cx - 20 * u, bandY - 0.3 * H.b, 0.25 * H.a, 0.18 * H.b, 200, 300, 0, 16), 5 * u, "#ffffff66");
      if (old) for (let i = 0; i < 9; i++) p.ell(cx + Math.sin(i * 2.3) * 0.8 * H.a, bandY - (0.08 + 0.5 * ((i * 0.37) % 1)) * H.b, (4 + (i % 3) * 2) * u, (2.5 + (i % 2)) * u, "#8a4b22", 0); });
    p.poly(bp, null, ow * 0.9);
    p.band([[cx - H.a * 1.05, bandY], [cx + H.a * 1.05, bandY]], old ? "#a88a4a" : BRASS, 7 * u, 1.8 * u, "round");
    p.poly(rrect(cx - 4 * u, bandY - 0.55 * H.b, cx + 4 * u, bandY - 3 * u, 2 * u), old ? "#a88a4a" : BRASS, 1.5 * u);
    cheeks(p, H, cx, hc, light, ow, old, u);
  } else if (O.hatType || O.stripedCap) {
    universalHat(p, O, hp, H, cx, hc, light, thick, ow, effFacing, yaw, u);
  } else if (O.cap) {
    hatOn(p, { hat: "cap", cap: O.cap, jacket: O.tunic }, hp, H, cx, hc, light, seed, effFacing, false);
  } else if (O.hair) {
    hatOn(p, { hat: "hair", hair: O.hair, jacket: O.tunic }, hp, H, cx, hc, light, seed, effFacing, false);
  } else if (O.helmet && nohelmet) {
    for (const s of [-1, 1]) p.ell(cx + s * 0.9 * H.a, hc - 0.1 * H.b, 0.22 * H.a, 0.3 * H.b, "#f4f1ea", 3 * u);
  }

  if (O.beard) {
    const bd = blobPts(cx + 6 * u * effFacing, hc + 0.85 * H.b, { a: 0.62 * H.a, b: 0.75 * H.b, nTop: 2.4, nBot: 1.6, egg: -0.35, asym: 0, rot: 0, noise: 0.02, seed: seed + 4 });
    p.shadedFill(bd, O.beard, mul(O.beard, [0.86, 0.86, 0.92]), light, 0.6 * H.a, 0.3);
    p.clip(bd, () => { for (let i = -3; i <= 3; i++) p.stroke([[cx + i * 9 * u, hc + 0.45 * H.b], [cx + i * 7 * u, hc + 1.35 * H.b]], 1.2 * u, "#c9c4bb"); });
    p.inkRing(bd, ow * 0.8, thick);
  }

  const yawShift = yaw * 14 * u;
  faceFront(p, cx + yawShift, hc, W, expr, effFacing, look, lid, helmet || !!O.hatType || !!O.stripedCap, activeSkin, O.beard ? O.beard : O.moustache, !!O.stout);
  if (O.glasses) {
    const gx = cx + yawShift + 7 * u * effFacing;
    for (const s of [-1, 1]) p.ell(gx + s * 13 * u, hc, 9 * u, 8 * u, "rgba(255,255,255,0.2)", 2.2 * u);
    p.stroke([[gx - 4 * u, hc], [gx + 4 * u, hc]], 2.2 * u);
  }
  if (O.monocle) {
    const mx = cx + yawShift + 7 * u * effFacing + 13 * u;
    p.ell(mx, hc, 9 * u, 9 * u, "rgba(255,255,255,0.2)", 2.2 * u);
    p.stroke([[mx + 9 * u, hc], [mx + 14 * u, hc + 24 * u]], 1.5 * u, BRASS);
  }
  if (O.brows) for (const s of [-1, 1]) p.ell(cx + yawShift + 7 * u * effFacing + s * 14 * u, hc - 20 * u, 11 * u, 5 * u, O.brows, 2 * u);
  if (O.beard && (expr === "shock" || expr === "snore" || expr === "panic")) {
    p.ell(cx + yawShift + 8 * u * effFacing, hc + 22 * u, 6 * u, 7 * u, "#5a1e28", 2 * u);
  }

  if (reaction === "steam") {
    for (const s of [-1, 1]) {
      const sx = cx + s * (H.a + 18 * u), sy = hc - 0.35 * H.b;
      p.ell(sx + s * 12 * u, sy - 10 * u, 13 * u, 9 * u, "#ffffff", 2.4 * u);
      p.ell(sx + s * 28 * u, sy - 22 * u, 9 * u, 7 * u, "#ffffff", 2 * u);
    }
  } else if (reaction === "sweat") {
    for (const s of [-1, 1]) p.ell(cx + s * (H.a + 12 * u), hc - 10 * u, 4 * u, 7 * u, "#9fd4ff", 2 * u);
  } else if (reaction === "shock") {
    for (let i = -2; i <= 2; i++) {
      const a = -Math.PI / 2 + i * 0.38;
      p.stroke([[cx + Math.cos(a) * (H.a + 10 * u), hc + Math.sin(a) * (H.b + 10 * u)], [cx + Math.cos(a) * (H.a + 28 * u), hc + Math.sin(a) * (H.b + 28 * u)]], 3 * u);
    }
  } else if (reaction === "anger") {
    const ax = cx + 0.55 * H.a, ay = hc - 0.55 * H.b;
    p.stroke([[ax - 7 * u, ay - 2 * u], [ax - 2 * u, ay - 2 * u], [ax - 2 * u, ay - 7 * u]], 2.6 * u, "#d92b2b");
    p.stroke([[ax + 7 * u, ay + 2 * u], [ax + 2 * u, ay + 2 * u], [ax + 2 * u, ay + 7 * u]], 2.6 * u, "#d92b2b");
  }

  p.rot = null;
  if (arms.some((a) => a.swirl)) {
    const a = arms.find((x) => x.swirl), [hx, hy] = a.pts[2], ph = opts.swirl || 0, pts = [];
    for (let i = 0; i < 40; i++) { const t = i / 40 * Math.PI * 4 + ph, r = (4 + i * 0.7) * u; pts.push([hx + Math.cos(t) * r, hy - 40 * u + Math.sin(t) * r]); }
    p.stroke(pts, 3 * u, "#ffffff"); p.stroke(pts, 1.4 * u, INK);
  }
};

export const romanFront = castFront;

export const helmetCard = (p) => {
  const H = headBlob(3, 118, 0), u = 2 * H.a / 100, hc = 560, light = rad(-120), thick = thickAngle(light), ow = 5 * u;
  galea(p, H, 300, hc, light, thick, ow, true, u);
  const bandY = hc - H.b * 0.42, bp = ellPts(300, bandY, H.a * 1.05, H.b * 0.66, 180, 360, 0, 48);
  p.ell(300, bandY, H.a * 1.05, 0.12 * H.b, "#2a221e", 0);
  p.shadedFill(bp, "#8f8a7e", mul("#8f8a7e", [0.62, 0.64, 0.72]), light, H.a, 0.4);
  p.clip(bp, () => { for (let i = 0; i < 9; i++) p.ell(300 + Math.sin(i * 2.3) * 0.8 * H.a, bandY - (0.08 + 0.5 * ((i * 0.37) % 1)) * H.b, (4 + (i % 3) * 2) * u, (2.5 + (i % 2)) * u, "#8a4b22", 0); });
  p.poly(bp, null, ow * 0.9);
  p.band([[300 - H.a * 1.05, bandY], [300 + H.a * 1.05, bandY]], "#a88a4a", 7 * u, 1.8 * u, "round");
  cheeks(p, H, 300, hc, light, ow, true, u);
};

export const fxZ = (p, t) => {
  const g = p.g; g.save(); g.font = "900 120px Arial Black, Arial"; g.lineJoin = "round";
  for (let i = 0; i < 3; i++) {
    const k = (t + i / 3) % 1, x = 220 + i * 70 + Math.sin(k * 6) * 20, y = 700 - k * 500, s = 0.5 + k * 0.7;
    g.save(); g.translate(x, y); g.scale(s, s); g.globalAlpha = Math.min(1, (1 - k) * 2.5);
    g.lineWidth = 16; g.strokeStyle = INK; g.strokeText("Z", 0, 0); g.fillStyle = "#ffffff"; g.fillText("Z", 0, 0); g.restore();
  }
  g.restore();
};

export const fxLeaf = (p, col) => { p.poly([[300, 380], [420, 470], [300, 620], [180, 470]], col, 14); p.stroke([[300, 400], [300, 600]], 8); };

export const fxDust = (p, k, col = "#e8dcc4") => {
  const g = p.g; g.save(); g.globalAlpha = Math.max(0, 1 - k * k);
  for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, r = 90 + 150 * k; p.ell(300 + Math.cos(a) * r, 520 + Math.sin(a) * r * 0.6, 120 + 60 * k, 100 + 50 * k, col, 12); }
  p.ell(300, 520, 170 + 110 * k, 140 + 80 * k, col, 0);
  g.restore();
};

export const fxSteam = (p, k) => {
  const g = p.g; g.save(); g.globalAlpha = Math.max(0, (1 - k) * 0.9);
  for (let i = 0; i < 4; i++) {
    const y = 650 - k * 360 - i * 45, x = 300 + Math.sin(k * 8 + i) * 35;
    p.ell(x, y, 55 + k * 40, 42 + k * 30, "#ffffff", 8);
  }
  g.restore();
};

export const fxSparks = (p, k, col = "#ffd54f") => {
  const g = p.g; g.save(); g.globalAlpha = Math.max(0, 1 - k);
  for (let i = 0; i < 10; i++) {
    const a = -0.2 - (i / 10) * 2.7, r0 = 30 + k * 240, r1 = r0 + 55;
    p.stroke([[300 + Math.cos(a) * r0, 520 + Math.sin(a) * r0], [300 + Math.cos(a) * r1, 520 + Math.sin(a) * r1]], 7, col);
  }
  g.restore();
};

export const fxExplosion = (p, k) => {
  const g = p.g; g.save(); g.globalAlpha = Math.max(0, 1 - Math.pow(k, 2.2));
  const rOut = 140 + k * 240, rIn = rOut * 0.52, pts = [];
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2, r = i % 2 === 0 ? rOut : rIn;
    pts.push([300 + Math.cos(a) * r, 500 + Math.sin(a) * r]);
  }
  p.poly(pts, "#ff6b1a", 14);
  p.ell(300, 500, rIn * 0.9, rIn * 0.9, "#ffe14d", 0);
  p.ell(300, 500, rIn * 0.45, rIn * 0.45, "#ffffff", 0);
  g.restore();
};

export const fxDrip = (p) => p.ell(300, 500, 40, 64, "#9fd4ff", 10);
export const fxWood = (p, seed) => { p.poly([[200, 420], [400, 400], [420, 560], [230, 600]], "#5b3d22", 14); p.stroke([[240, 450], [380, 440]], 6, "#3a2614"); p.ell(330, 520, 26, 18, "#4d7a32", 0); };

export const headCenter = (seed = 3) => { const H = headBlob(seed, 118, 0), HH = 2 * H.b; return 975 - 1.38 * HH - 1.08 * HH - H.b; };