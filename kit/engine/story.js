// Default starter story.js created by setup.sh — replace with your short's shot plan.
export const FPS = 30;
export const TOTAL = 150;

export const SHOTS = [
  { id: 'hook', a: 0, b: 149, light: 'day' },
];

export const shotAt = (f) => SHOTS.find((s) => f >= s.a && f <= s.b) || SHOTS[0];

export const LIGHTS = {
  day: {
    az: 135, el: 44, sky: '#c4d6f2', ground: '#7c8a62', hemi: 1.15,
    sun: '#fff1dc', sunI: 2.5, fog: '#cadcf0', fogNear: 60, fogFar: 800,
    skyTop: '#3f80d4', skyHor: '#c3daf2', sat: 1.1, vig: 0.2, shadowExt: 22,
  },
};

export const lightFor = (S) => ({ ...LIGHTS[S.light || 'day'] });

export const camAt = (f) => {
  if (typeof window.camFromKeys === 'function') {
    return window.camFromKeys([
      { f: 0, pos: [0, 1.85, 5.2], look: [0, 1.25, 0], fov: 40 },
      { f: 149, pos: [0.35, 1.75, 4.4], look: [0, 1.25, 0], fov: 38 },
    ], f);
  }
  return { pos: [0, 1.8, 4.8], look: [0, 1.25, 0], fov: 40, roll: 0 };
};

export const dofAt = () => ({ focus: 4.8, cinf: 4, near: 1.2 });
export const worldAt = (f) => ({ t: f / FPS });

export function buildWorld(scene, E) {
  const { M, P, FX3D, add, tbox } = E;
  // Ground & workshop floor
  add(tbox(120, 0.4, 120, 4), M.grass, 0, -0.2, 0);
  add(tbox(10, 0.08, 8, 2), M.stone, 0, 0.04, 0);

  // Workbench & blueprint display
  add(tbox(2.4, 0.9, 1.0, 1), M.wood, 0, 0.45, -1.2);
  const bpCanvas = P.blueprint({ title: 'READY TO ANIMATE' });
  const bpMesh = FX3D.createDiegeticPlane(bpCanvas, 1.4, 1.0);
  bpMesh.position.set(0, 1.45, -1.25);
  bpMesh.rotation.x = -0.18;
  scene.add(bpMesh);

  return { update() {} };
}

export const actorsAt = (f, T) => {
  const blink1 = typeof window.blinkAt === 'function' ? window.blinkAt(f, 1) : false;
  const blink2 = typeof window.blinkAt === 'function' ? window.blinkAt(f, 2) : false;
  return [
    {
      key: 'eng_' + (blink1 ? 1 : 0),
      draw: (p) => T.castFront(p, 'engineer', { expr: 'happy', prop: 'clipboard', headYaw: 0.2, blink: blink1 }),
      x: -0.95, y: 0.08, z: 0.2,
    },
    {
      key: 'sci_' + (blink2 ? 1 : 0),
      draw: (p) => T.castFront(p, 'scientist', { expr: 'smug', prop: 'magnifyingGlass', headYaw: -0.25, blink: blink2 }),
      x: 0.95, y: 0.08, z: 0.1,
    },
  ];
};

export const fxAt = () => [];
