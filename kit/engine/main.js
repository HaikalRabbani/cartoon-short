import * as THREE from './lib/three.module.js';
window.THREE = THREE;
await import('./paint.js');
await import('./motion.js');
await import('./toon.js');
const STORY = await import('./story.js');

const P = window.P;
const T = window.T;
const MOTION = window.M || {};
const { SHOTS, TOTAL, shotAt, camAt, dofAt, lightFor, actorsAt, worldAt, fxAt } = STORY;

const W = 1080, H = 1920;
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, W / H, 0.08, 1500);
const rx = (a) => (a * Math.PI) / 180;

// ---------- 1. Two-Tone Stylised World Shading (ported from mromidev/shade.ts) ----------
const TONE = {
  uLitCol: { value: new THREE.Vector3(1.52, 1.45, 1.32) },
  uShadeCol: { value: new THREE.Vector3(0.34, 0.33, 0.44) },
  uShadeLift: { value: new THREE.Vector3(0.05, 0.06, 0.11) },
  uLambert: { value: 0.35 },
  uSideK: { value: 0.84 },
  uTerm: { value: 0.2 },
  uBounce: { value: new THREE.Vector3(0, 0, 0) },
  uSat: { value: 1.08 },
};

const CHAR = {
  uCharTint: { value: new THREE.Vector3(1.0, 0.94, 0.92) },
  uCharShade: { value: 0.86 },
  uGrad: { value: 0.07 },
  uBodyGrad: { value: 0.2 },
  uSideTint: { value: new THREE.Vector3(0.92, 0.90, 0.96) },
};

const CARD_K = {
  uGradK: { value: 5.5 },
  uGradKB: { value: 1.6 },
  uTintK: { value: 0.55 },
  uNorm: { value: 0.7 },
  uGain: { value: 1.03 },
  uPx: { value: 1.0 },
};

// Capture sun shadow visibility inside Three.js r160 light loop
const LFB_PATCHED = THREE.ShaderChunk.lights_fragment_begin
  .replace(
    'directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ]',
    'sunVis = ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ]'
  )
  .replace('vDirectionalShadowCoord[ i ] ) : 1.0;', 'vDirectionalShadowCoord[ i ] ) : 1.0;\n\t\tdirectLight.color *= sunVis;');
const LFB = LFB_PATCHED.includes('directLight.color *= sunVis')
  ? LFB_PATCHED
  : THREE.ShaderChunk.lights_fragment_begin;

const TWO_TONE_FRAG = /* glsl */ `
#if NUM_DIR_LIGHTS > 0
{
  vec3 sunV = directionalLights[ 0 ].direction;
  vec3 upV = normalize( ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz );
  float ndl = max( dot( geometryNormal, sunV ), 0.0 );
  float sunTerm = sunVis * smoothstep( 0.0, uTerm, ndl );
  float skyK = mix( uSideK, 1.0, 0.5 + 0.5 * dot( geometryNormal, upV ) );
  vec3 lit = uLitCol * mix( 1.0, ndl, uLambert );
  float facing = max( dot( geometryNormal, geometryViewDir ), 0.0 );
  vec3 alb = max( mix( vec3( dot( diffuseColor.rgb, vec3( 0.2126, 0.7152, 0.0722 ) ) ), diffuseColor.rgb, uSat ), 0.0 );
  reflectedLight.directDiffuse = alb * ( mix( uShadeCol, lit, sunTerm ) * skyK + uBounce * facing * clamp( 1.0 - dot( geometryNormal, upV ), 0.0, 1.0 ) * ( 1.0 - sunTerm ) )
    + uShadeLift * LIFT_K * ( 1.0 - sunTerm );
  reflectedLight.indirectDiffuse = vec3( 0.0 );
}
#endif
`;

const TONE_DECL = `#include <common>
uniform vec3 uLitCol; uniform vec3 uShadeCol; uniform vec3 uShadeLift;
uniform float uLambert; uniform float uSideK; uniform float uTerm;
uniform vec3 uBounce; uniform float uSat;`;

export function twoTone(mat, liftK = 1) {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, TONE);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `${TONE_DECL}\n#define LIFT_K ${liftK.toFixed(3)}`)
      .replace('#include <lights_fragment_begin>', `float sunVis = 1.0;\n${LFB}`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n${TWO_TONE_FRAG}`);
  };
  mat.customProgramCacheKey = () => 'twoTone5_' + liftK.toFixed(3);
  return mat;
}

const toon = (opts, liftK = 1) => twoTone(new THREE.MeshLambertMaterial(opts), liftK);
const texM = (c, rx_ = 1, ry_ = 1, color = '#ffffff', liftK = 1) =>
  toon({ map: P.tex(c, rx_, ry_), color }, liftK);

/** Emissive / hot material (molten metal, lamps, glowing displays) */
const glowMat = (color = '#ff7b29', intensity = 1.6) =>
  new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity) });

const M = {
  plank: texM(P.planks(1), 1, 6),
  beam: texM(P.beam(2), 1, 2),
  beamDark: texM(P.beam(3, [28, 36, 30]), 1, 2),
  rot: texM(P.rotten(4), 1, 1),
  rotB: texM(P.rotten(14), 1, 1),
  stone: texM(P.stone(4), 1, 1),
  stoneMoss: texM(P.mossy(P.stone(4), 5, 1.2), 1, 1),
  grass: texM(P.grass(6), 40, 40),
  dirt: texM(P.dirt(7), 6, 30),
  plaster: texM(P.plaster(8), 1, 1),
  plaster2: texM(P.plaster(18, 28), 1, 1),
  roof: texM(P.roof(9), 2, 2),
  marble: texM(P.marble(10), 1, 1),
  marbleTop: toon({ color: '#ece2cf' }),
  trunk: toon({ color: '#6a4a32' }),
  cypress: toon({ color: '#3f6b36' }),
  pine: toon({ color: '#5c8a3c' }),
  bush: toon({ color: '#6c9a42' }),
  hill: toon({ color: '#7aa64c' }),
  hillFar: toon({ color: '#86ad60' }),
  mount: toon({ color: '#8fa7b8' }),
  snow: toon({ color: '#f4f6fa' }),
  iron: toon({ color: '#5c5a57' }),
  bronze: toon({ color: '#b08a4a' }),
  wood: toon({ color: '#7a5434' }),
  door: toon({ color: '#5a3a24' }),
  window: toon({ color: '#2b2430' }),
  red: toon({ color: '#b8282b' }),
};

// ---------- 2. Ink / Normal-Depth Contract ----------
const ndMat = new THREE.ShaderMaterial({
  vertexShader: `varying vec3 vN; varying float vD;
    void main(){ vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.); vD = -mv.z; gl_Position = projectionMatrix*mv; }`,
  fragmentShader: `varying vec3 vN; varying float vD;
    void main(){ vec3 n = normalize(vN); if(!gl_FrontFacing) n = -n; gl_FragColor = vec4(n*.5+.5, vD); }`,
  side: THREE.DoubleSide,
});

const cardNd = (map) => new THREE.ShaderMaterial({
  uniforms: { map: { value: map } },
  vertexShader: `varying vec2 vUv; varying float vD;
    void main(){ vUv=uv; vec4 mv = modelViewMatrix*vec4(position,1.); vD=-mv.z; gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying float vD;
    void main(){ if(texture2D(map,vUv).a<.5) discard; gl_FragColor=vec4(0.,0.,0.,vD); }`,
  side: THREE.DoubleSide,
});

const waterNd = new THREE.ShaderMaterial({
  vertexShader: `varying float vD;
    void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vD=-mv.z; gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `varying float vD;
    void main(){ gl_FragColor=vec4(.5,1.,.5,vD); }`,
});

// ---------- 3. Universal Geometry & World Helpers ----------
const add = (geo, mat, x = 0, y = 0, z = 0, parent = scene, opts = {}) => {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = opts.cast ?? true;
  m.receiveShadow = opts.receive ?? true;
  parent.add(m);
  return m;
};
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);

/** Box with constant texel density (1 tile per `t` metres on all 6 faces) */
const tbox = (w, h, d, t = 2) => {
  const g = box(w, h, d), uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) {
    for (let k = 0; k < 4; k++) {
      const i = f * 4 + k;
      uv.setXY(i, (uv.getX(i) * dims[f][0]) / t, (uv.getY(i) * dims[f][1]) / t);
    }
  }
  return g;
};

/** Smoothly bends a BufferGeometry along 'x' or 'z' by `angleRad` (for rails, pipes, arches) */
const bendMesh = (geo, axis = 'x', angleRad = 0.5) => {
  if (Math.abs(angleRad) < 1e-4) return geo;
  geo.computeBoundingBox();
  const bb = geo.boundingBox, pos = geo.attributes.position;
  const min = axis === 'x' ? bb.min.x : bb.min.z;
  const max = axis === 'x' ? bb.max.x : bb.max.z;
  const span = Math.max(max - min, 1e-4);
  const R = span / angleRad;
  for (let i = 0; i < pos.count; i++) {
    const u = ((axis === 'x' ? pos.getX(i) : pos.getZ(i)) - min) / span - 0.5;
    const theta = u * angleRad;
    const r = R - pos.getY(i);
    const bentAlong = Math.sin(theta) * r;
    const bentY = R - Math.cos(theta) * r;
    if (axis === 'x') pos.setXYZ(i, bentAlong, bentY, pos.getZ(i));
    else pos.setXYZ(i, pos.getX(i), bentY, bentAlong);
  }
  geo.computeVertexNormals();
  return geo;
};

/** Crisp, non-mirrored 3D diegetic sign/plaque */
const diegeticSign = (text, { w = 2.4, h = 0.9, bg = '#f2e8cf', fg = '#241726', border = '#5a3a24' } = {}) => {
  const c = document.createElement('canvas');
  c.width = 512; c.height = Math.round((512 * h) / w);
  const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = border; g.lineWidth = 14; g.strokeRect(7, 7, c.width - 14, c.height - 14);
  g.fillStyle = fg; g.font = `bold ${Math.round(c.height * 0.42)}px DejaVu Sans, sans-serif`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, c.width / 2, c.height / 2 + 2);
  const t = P.tex(c, 1, 1); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), toon({ map: t }));
};

// ---------- 4. Sky, Lights & Water Factory ----------
const skyU = {
  top: { value: new THREE.Color() },
  hor: { value: new THREE.Color() },
  sunDir: { value: new THREE.Vector3() },
  sunCol: { value: new THREE.Color() },
  sunSize: { value: 0 },
};
const sky = new THREE.Mesh(
  new THREE.SphereGeometry(1200, 32, 16),
  new THREE.ShaderMaterial({
    uniforms: skyU,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform vec3 top, hor, sunDir, sunCol; uniform float sunSize; varying vec3 vP;
      void main(){ float h = clamp(vP.y,0.,1.); vec3 c = mix(hor, top, pow(h, .55)); if(vP.y<0.) c = hor;
        float s = dot(normalize(vP), normalize(sunDir));
        c += sunCol * (smoothstep(1.-sunSize, 1.-sunSize*.6, s) + .35*pow(max(s,0.), 24.)*step(.001,sunSize));
        gl_FragColor = vec4(c,1.); }`,
  })
);
sky.userData.sky = true;
scene.add(sky);

const hemi = new THREE.HemisphereLight('#ffffff', '#ffffff', 1);
scene.add(hemi);
const sun = new THREE.DirectionalLight('#ffffff', 2);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.025;
sun.shadow.radius = 2;
scene.add(sun);
scene.add(sun.target);
scene.fog = new THREE.Fog('#ffffff', 40, 600);

const waterU = {
  t: { value: 0 },
  deep: { value: new THREE.Color('#2f6f8f') },
  shal: { value: new THREE.Color('#5fa8bf') },
  glint: { value: new THREE.Color('#e9f6ff') },
};
const makeWater = (w = 60, l = 2300, y = 0) => {
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...waterU },
    fog: true,
    vertexShader: `#include <fog_pars_vertex>
      varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; vec4 mvPosition = viewMatrix*w; gl_Position = projectionMatrix*mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader: `#include <fog_pars_fragment>
      uniform float t; uniform vec3 deep, shal, glint; varying vec3 vW;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
      void main(){ vec2 p = vW.xz*vec2(.35,.12) + vec2(0., -t*.25);
        float n = noise(p) * .6 + noise(p*2.3 + 7.) * .4; float edge = smoothstep(10., 17., abs(vW.x));
        vec3 c = mix(deep, shal, .35 + .4*n + .4*edge);
        float streak = smoothstep(.72, .78, noise(vW.xz*vec2(.8,.09) + vec2(0., -t*.6))) * (1.-edge*.5);
        c = mix(c, glint, streak*.75);
        gl_FragColor = vec4(c,1.);
        #include <fog_fragment>
      }`,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l), mat);
  m.rotation.x = -Math.PI / 2;
  m.position.y = y;
  m.userData.nd = waterNd;
  m.receiveShadow = false;
  return m;
};

// Painted cloud billboards (far away, no fog, no ink)
const clouds = [];
{
  const r = P.rng(90);
  for (let i = 0; i < 14; i++) {
    const c = document.createElement('canvas');
    c.width = 600; c.height = 400;
    const pen = new T.Pen(c.getContext('2d'));
    pen.ol = 0;
    pen.g.translate(300, 200); pen.g.scale(1.4, 1.2); pen.g.translate(-300, -200);
    T.fxCloud(pen, i + 1);
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 0.667),
      new THREE.MeshBasicMaterial({ map: P.tex(c), transparent: true, fog: false, depthWrite: false })
    );
    const a = r() * Math.PI * 2, d = 650 + r() * 250;
    m.position.set(Math.cos(a) * d, 120 + r() * 160, Math.sin(a) * d);
    m.scale.setScalar(160 + r() * 140);
    m.userData.ndSkip = true;
    m.renderOrder = -1;
    scene.add(m);
    clouds.push(m);
  }
}

// ---------- 3b. Universal FX3D Visual Proof Helpers ----------
const FX3D = {
  makeHeatMaterial(baseHex = '#64748b', hotHex = '#ff4d00', liftK = 1) {
    const mat = twoTone(new THREE.MeshLambertMaterial({ color: baseHex }), liftK);
    mat.userData.baseColor = new THREE.Color(baseHex);
    mat.userData.hotColor = new THREE.Color(hotHex);
    mat.userData.heatLevel = 0;
    return mat;
  },
  setHeatLevel(target, level = 0) {
    const mat = target && target.isMesh ? target.material : target;
    if (!mat || !mat.color) return;
    const t = Math.max(0, Math.min(1, level));
    const base = mat.userData.baseColor || (mat.userData.baseColor = mat.color.clone());
    const hot = mat.userData.hotColor || (mat.userData.hotColor = new THREE.Color('#ff4d00'));
    mat.color.copy(base).lerp(hot, t);
    if (t > 0.65) {
      mat.color.lerp(new THREE.Color('#ffe066'), (t - 0.65) / 0.35 * 0.45);
    }
    mat.userData.heatLevel = t;
  },
  bendMesh(target, amountOrAxis = 0, axisOrAngle = 'z', maxAngleRad = 0.65) {
    if (target && target.isBufferGeometry) {
      return bendMesh(target, typeof amountOrAxis === 'string' ? amountOrAxis : 'x', typeof axisOrAngle === 'number' ? axisOrAngle : 0.5);
    }
    if (!target || !target.isMesh || !target.geometry) return target;
    const geo = target.geometry;
    const pos = geo.attributes.position;
    if (!target.userData._origPos) {
      target.userData._origPos = new Float32Array(pos.array);
    }
    pos.array.set(target.userData._origPos);
    const amount = typeof amountOrAxis === 'number' ? amountOrAxis : 0;
    const axis = typeof axisOrAngle === 'string' ? axisOrAngle : 'z';
    const angleRad = amount * maxAngleRad;
    if (Math.abs(angleRad) > 1e-4) {
      bendMesh(geo, axis, angleRad);
    } else {
      pos.needsUpdate = true;
      geo.computeVertexNormals();
    }
    return target;
  },
  createDiegeticPlane(canvas, w = 2.0, h = null, opts = {}) {
    const aspect = canvas && canvas.width && canvas.height ? canvas.height / canvas.width : 1;
    const planeH = h ?? w * aspect;
    const tex = P.tex(canvas, 1, 1);
    tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
    const mat = opts.unlit
      ? new THREE.MeshBasicMaterial({ map: tex, transparent: Boolean(opts.transparent), side: THREE.DoubleSide })
      : toon({ map: tex, transparent: Boolean(opts.transparent), side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, planeH), mat);
    mesh.castShadow = opts.cast ?? true;
    mesh.receiveShadow = opts.receive ?? true;
    mesh.userData.canvas = canvas;
    mesh.userData.texture = tex;
    mesh.userData.updateCanvas = () => { tex.needsUpdate = true; };
    return mesh;
  },
};
window.FX3D = FX3D;

// ---------- 5. World Delegation (built in story.js via buildWorld) ----------
const E = {
  THREE, T, P, M, MOTION, FX3D, add, box, tbox, bendMesh, toon, twoTone, texM, glowMat,
  makeWater, diegeticSign, rx,
  setCloudsVisible: (v) => clouds.forEach((c) => (c.visible = v)),
};

const worldApi = typeof STORY.buildWorld === 'function' ? STORY.buildWorld(scene, E) : null;

// ---------- 6. Lit Character Cards + Golden Rim + Contact Blobs (ported from mromidev/cardshade.ts) ----------
const CW = 1200, CH = 2000, CM = 2.25;
const cardGeo = new THREE.PlaneGeometry(CM * 0.6, CM);
cardGeo.translate(0, CM / 2 - CM * 0.025, 0);
const blobTex = P.tex(P.radial('20,14,30', 0.65));

const CARD_FRAG = /* glsl */ `
vec3 tintK = mix( vec3( 1.0 ), uCharTint, uTintK );
tintK /= pow( max( dot( tintK, vec3( 0.2126, 0.7152, 0.0722 ) ), 0.2 ), uNorm );
vec3 outgoingLight = diffuseColor.rgb * tintK;
#if NUM_DIR_LIGHTS > 0
{
  vec3 sunV = directionalLights[ 0 ].direction;
  vec3 upV = normalize( ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz );
  float side = sign( sunV.x ) * smoothstep( 0.0, 0.35, abs( sunV.x ) );
  float head = smoothstep( 0.565, 0.6, vMapUv.y );
  float hw = mix( 0.15, 0.2, head );
  float uu = clamp( ( vMapUv.x - 0.5 ) / hw, -1.0, 1.0 ) * sign( dFdx( vMapUv.x ) + 1e-7 );
  float t = uu * side;
  float g = mix( uBodyGrad * uGradKB, min( uGrad * uGradK, 0.4 ), head );
  float dark = smoothstep( -0.15, 0.9, -t );
  vec3 sideK = mix( vec3( 1.0 ), uSideTint, dark * clamp( g / max( min( uGrad * uGradK, 0.4 ), 1e-3 ), 0.0, 1.5 ) * 0.5 );
  float top = 1.0 + 0.05 * clamp( ( vMapUv.y - 0.69 ) / 0.11, -1.0, 1.0 ) * clamp( dot( sunV, upV ) * 2.0, 0.0, 1.0 ) * head;
  float lift = 1.0 + 0.04 * smoothstep( 0.0, 0.9, t );
  outgoingLight *= mix( uCharShade, 1.0, sunVis ) * ( 1.0 - g * dark ) * sideK * top * lift * uGain;
  #ifdef USE_MAP
  {
    float warm = smoothstep( 0.2, 0.4, 1.0 - uCharTint.b );
    float sl = length( sunV.xy );
    vec2 d2 = sunV.xy / max( sl, 1e-4 );
    vec2 duv = 2.0 * uPx * ( d2.x * dFdx( vMapUv ) + d2.y * dFdy( vMapUv ) );
    float edge = step( texture2D( map, vMapUv + duv ).a, 0.5 );
    vec2 dirU = normalize( duv + vec2( 1e-9 ) );
    vec4 c1 = texture2D( map, vMapUv - dirU * vec2( 0.027, 0.016 ) );
    vec4 c2 = texture2D( map, vMapUv - dirU * vec2( 0.067, 0.04 ) );
    float skin = step( 0.5, c1.a ) * step( 0.3, c1.r ) * step( c1.b + 0.12, c1.r ) * step( c1.g, c1.r + 0.02 );
    float torso = step( 0.27, vMapUv.y ) * step( vMapUv.y, 0.57 ) * step( 0.5, c1.a ) * step( 0.5, c2.a ) * step( 0.04, max( c1.r, max( c1.g, c1.b ) ) );
    float rim = warm * smoothstep( 0.1, 0.4, sl ) * edge * max( skin * head, torso ) * mix( 0.6, 1.0, sunVis );
    outgoingLight += vec3( 0.95, 0.52, 0.16 ) * rim;
  }
  #endif
}
#endif
`;

const CARD_DECL = `#include <common>
uniform vec3 uCharTint; uniform float uCharShade; uniform float uGrad; uniform float uBodyGrad; uniform vec3 uSideTint;
uniform float uGradK; uniform float uGradKB; uniform float uTintK; uniform float uNorm; uniform float uGain; uniform float uPx;`;

function cardShade(m) {
  m.emissive.set(0x000000);
  m.emissiveIntensity = 0;
  m.emissiveMap = null;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, CHAR, CARD_K);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', CARD_DECL)
      .replace('#include <lights_fragment_begin>', `float sunVis = 1.0;\n${LFB}`)
      .replace(
        'vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;',
        CARD_FRAG
      );
  };
  m.customProgramCacheKey = () => 'card9';
  return m;
}

class Card {
  constructor() {
    [this.c, this.g] = (() => {
      const c = document.createElement('canvas');
      c.width = CW; c.height = CH;
      return [c, c.getContext('2d')];
    })();
    this.t = new THREE.CanvasTexture(this.c);
    this.t.colorSpace = THREE.SRGBColorSpace;
    this.t.anisotropy = 4;

    this.litMat = cardShade(
      new THREE.MeshLambertMaterial({ map: this.t, transparent: true, alphaTest: 0.04, side: THREE.DoubleSide, fog: true })
    );
    this.unlitMat = new THREE.MeshBasicMaterial({
      map: this.t, transparent: true, alphaTest: 0.02, side: THREE.DoubleSide, fog: true,
    });

    this.mesh = new THREE.Mesh(cardGeo, this.litMat);
    this.mesh.userData.nd = cardNd(this.t);
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    this.mesh.customDepthMaterial = new THREE.MeshDepthMaterial({
      depthPacking: THREE.RGBADepthPacking, map: this.t, alphaTest: 0.5, side: THREE.DoubleSide,
    });

    this.blob = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({
        map: blobTex, transparent: true, depthWrite: false, fog: true,
        polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      })
    );
    this.blob.rotation.x = -Math.PI / 2;
    this.blob.userData.ndSkip = true;
    this.blob.renderOrder = 1;

    scene.add(this.mesh);
    scene.add(this.blob);
    this.key = '';
    this.mesh.visible = this.blob.visible = false;
  }
  draw(key, fn) {
    if (key === this.key) return;
    this.key = key;
    const g = this.g;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, CW, CH);
    g.setTransform(CW / 600, 0, 0, CH / 1000, 0, 0);
    const p = new T.Pen(g);
    fn(p);
    this.t.needsUpdate = true;
  }
}
const cards = [];
const getCard = (i) => cards[i] || (cards[i] = new Card());

// ---------- 7. Post-Processing: Distance-Scaled Ink + 3-Zone Grade + 64-Tap DOF + Film Grain ----------
const rtColor = new THREE.WebGLRenderTarget(W, H, { samples: 4, type: THREE.HalfFloatType });
const rtNd = new THREE.WebGLRenderTarget(W, H, {
  type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter,
});
const rtInk = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType });
const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const fsGeo = new THREE.PlaneGeometry(2, 2);
const fs = (mat) => { const s = new THREE.Scene(); s.add(new THREE.Mesh(fsGeo, mat)); return s; };

const inkU = {
  col: { value: rtColor.texture },
  nd: { value: rtNd.texture },
  res: { value: new THREE.Vector2(W, H) },
  wNear: { value: 4.8 },
  wFar: { value: 2.9 },
  fogCol: { value: new THREE.Color('#cadcf0') },
  sat: { value: 1.08 },
  lift: { value: new THREE.Color(0, 0, 0) },
  gain: { value: new THREE.Color(1, 1, 1) },
  tintS: { value: new THREE.Vector3(0.02, -0.005, -0.02) },
  tintH: { value: new THREE.Vector3(0.0, 0.0, 0.01) },
  vig: { value: 0.22 },
  flash: { value: 0 },
};

const inkScene = fs(
  new THREE.ShaderMaterial({
    uniforms: inkU,
    vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D col, nd;
      uniform vec2 res;
      uniform float wNear, wFar, sat, vig, flash;
      uniform vec3 fogCol, lift, gain, tintS, tintH;
      varying vec2 vUv;

      float edgeAt(vec2 uv) {
        vec4 c = texture2D(nd, uv);
        if (dot(c.rgb, c.rgb) < .01) return 0.;
        float d = c.a;
        vec3 n = c.rgb * 2. - 1.;
        // Distance-scaled line width (mromidev/ink.ts: thick close-up, crisp thin far away)
        float tDist = clamp(log(max(d, 1.0) / 6.0) / log(90.0 / 6.0), 0.0, 1.0);
        float rr = mix(wNear, wFar, tDist);
        float e = 0.;
        for (int i = 0; i < 16; i++) {
          float a = float(i) * .785398 + (i > 7 ? .39 : 0.);
          float k = i > 7 ? .5 : 1.;
          vec2 o = vec2(cos(a), sin(a)) * rr * k / res;
          vec4 s = texture2D(nd, uv + o);
          float ds = s.a;
          bool card = dot(s.rgb, s.rgb) < .01;
          if (card && ds > 0.) continue;
          if (card) ds = 1e4;
          vec3 ns = s.rgb * 2. - 1.;
          e = max(e, smoothstep(.008, .025, (ds - d) / d));
          if (!card && abs(ds - d) / d < .06) {
            e = max(e, smoothstep(.85, .68, dot(n, ns)) * .85);
          }
        }
        float farFade = 1. - smoothstep(150., 480., d) * .85;
        return e * farFade;
      }

      void main() {
        vec3 c = texture2D(col, vUv).rgb;
        vec4 ndC = texture2D(nd, vUv);
        float e = edgeAt(vUv);
        vec3 inkCol = mix(vec3(.012, .01, .014), fogCol * 0.25, smoothstep(40.0, 260.0, ndC.a) * 0.35);
        c = mix(c, inkCol, e);
        if (flash < -0.5) c = vec3(e);

        // 3-zone saturation & split-tone grade (mromidev/grade.ts)
        float l = dot(c, vec3(.2126, .7152, .0722));
        float wS = 1.0 - smoothstep(0.0, 0.45, l);
        float wH = smoothstep(0.55, 1.0, l);
        float zoneSat = sat * mix(1.0, 0.92, wS) * mix(1.0, 1.12, wH);
        c = mix(vec3(l), c, zoneSat);
        c = c * gain + lift + wS * tintS + wH * tintH;

        vec2 q = vUv - .5;
        c *= 1. - vig * dot(q * vec2(1., .75), q * vec2(1., .75)) * 2.2;
        c = mix(c, vec3(1.), flash);
        gl_FragColor = vec4(max(c, 0.0), 1.);
      }`,
  })
);

const dofU = {
  src: { value: rtInk.texture },
  nd: { value: rtNd.texture },
  res: { value: new THREE.Vector2(W, H) },
  focus: { value: 5 },
  cinf: { value: 0 },
  near: { value: 1.2 },
  seed: { value: 0 },
  grain: { value: 0.016 },
};

const dofScene = fs(
  new THREE.ShaderMaterial({
    uniforms: dofU,
    vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D src, nd;
      uniform vec2 res;
      uniform float focus, cinf, near, seed, grain;
      varying vec2 vUv;

      float hash12(vec2 p) {
        vec3 p3 = fract(vec3(p.xyx) * 0.1031);
        p3 += dot(p3, p3.yzx + 33.33);
        return fract((p3.x + p3.y) * p3.z);
      }

      float coc(vec2 uv) {
        float d = texture2D(nd, uv).a;
        if (d <= 0.) d = 2000.;
        float k = 1. - focus / max(d, 0.05);
        return k > 0. ? min(cinf * k, 24.0) : min(-k * cinf * near, 24.0);
      }

      void main() {
        float c0 = coc(vUv);
        vec3 col;
        if (cinf < .4 || c0 < .5) {
          col = texture2D(src, vUv).rgb;
        } else {
          vec3 acc = texture2D(src, vUv).rgb;
          float wsum = 1.0;
          for (int i = 0; i < 64; i++) {
            float fi = float(i);
            float r = sqrt((fi + .5) / 64.) * c0;
            float a = fi * 2.39996323;
            vec2 o = vec2(cos(a), sin(a)) * r / res;
            float cs = coc(vUv + o);
            float w = clamp(cs - r + 0.5, 0.0, 1.0);
            acc += texture2D(src, vUv + o).rgb * w;
            wsum += w;
          }
          col = acc / max(wsum, 1e-3);
        }

        // Subtle deterministic film grain (attenuated in deep ink blacks)
        vec4 outC = linearToOutputTexel(vec4(col, 1.));
        float luma = dot(outC.rgb, vec3(0.299, 0.587, 0.114));
        float gMask = smoothstep(0.04, 0.25, luma) * (1.0 - smoothstep(0.85, 1.0, luma));
        float n = (hash12(floor(vUv * res * 0.65) + vec2(seed * 17.3, seed * 31.7)) - 0.5) * grain * gMask;
        outC.rgb = clamp(outC.rgb + vec3(n), 0.0, 1.0);
        gl_FragColor = outC;
      }`,
  })
);
dofScene.children[0].material.toneMapped = false;

// ---------- 8. Per-Frame Lighting, Actors & Render Loop ----------
const tmpV = new THREE.Vector3();

function applyLight(L, S) {
  const isGolden = S.light === 'golden' || L.golden;
  hemi.color.set(L.sky);
  hemi.groundColor.set(L.ground);
  hemi.intensity = L.hemi ?? 1.0;
  sun.color.set(L.sun);
  sun.intensity = L.sunI ?? 2.5;

  scene.fog.color.set(L.fog);
  scene.fog.near = L.fogNear ?? 60;
  scene.fog.far = L.fogFar ?? 800;

  skyU.top.value.set(L.skyTop);
  skyU.hor.value.set(L.skyHor);
  skyU.sunCol.value.set(L.sunDisc || '#000000');
  skyU.sunSize.value = L.sunSize || 0;

  // Two-tone world lighting uniforms (supports custom overrides or auto-presets)
  if (L.lit) TONE.uLitCol.value.set(...L.lit);
  else TONE.uLitCol.value.set(isGolden ? 1.5 : 1.55, isGolden ? 0.85 : 1.48, isGolden ? 0.45 : 1.33);

  if (L.shade) TONE.uShadeCol.value.set(...L.shade);
  else TONE.uShadeCol.value.set(isGolden ? 0.22 : 0.34, isGolden ? 0.20 : 0.33, isGolden ? 0.36 : 0.44);

  if (L.shadeLift) TONE.uShadeLift.value.set(...L.shadeLift);
  else TONE.uShadeLift.value.set(0.04, 0.05, isGolden ? 0.14 : 0.10);

  TONE.uBounce.value.set(...(L.bounce || (isGolden ? [0.04, 0.02, 0.0] : [0, 0, 0])));
  TONE.uSat.value = L.sat ?? 1.08;

  // Character card lighting uniforms
  if (L.charTint) CHAR.uCharTint.value.set(...L.charTint);
  else CHAR.uCharTint.value.set(1.0, isGolden ? 0.82 : 0.95, isGolden ? 0.64 : 0.93);
  CHAR.uCharShade.value = L.charShade ?? 0.86;
  CHAR.uGrad.value = L.charGrad ?? (isGolden ? 0.1 : 0.07);
  CHAR.uBodyGrad.value = L.bodyGrad ?? (isGolden ? 0.25 : 0.2);

  // Post-grade uniforms
  inkU.fogCol.value.set(L.fog);
  inkU.sat.value = L.sat ?? 1.08;
  inkU.gain.value.set(L.gain || '#ffffff');
  inkU.lift.value.set(L.lift || '#000000');
  inkU.tintS.value.set(...(L.tintS || (isGolden ? [0.0, -0.008, 0.04] : [0.02, -0.004, -0.015])));
  inkU.tintH.value.set(...(L.tintH || [0.0, 0.0, 0.01]));

  waterU.deep.value.set(L.waterDeep || '#2c6c8c');
  waterU.shal.value.set(L.waterShal || '#5aaec4');
  waterU.glint.value.set(L.glint || '#effaff');
}

function placeSun(L, focus) {
  const az = rx(L.az), el = rx(L.el);
  tmpV.set(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
  skyU.sunDir.value.copy(tmpV);
  sun.position.copy(focus).addScaledVector(tmpV, 80);
  sun.target.position.copy(focus);
  const ext = L.shadowExt || 28, sc = sun.shadow.camera;
  sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext;
  sc.near = 1; sc.far = 200;
  sc.updateProjectionMatrix();
}

function drawActors(list, cam) {
  cards.forEach((c) => { c.mesh.visible = c.blob.visible = false; });
  list.forEach((a, i) => {
    const c = getCard(i);
    c.draw(a.key, a.draw);
    c.mesh.visible = true;
    c.mesh.position.set(a.x, a.y, a.z);
    const s = a.s || 1;
    c.mesh.scale.set(s * (a.flip ? -1 : 1), s, s);
    c.mesh.rotation.set(0, Math.atan2(cam.position.x - a.x, cam.position.z - a.z) + (a.yaw || 0), a.roll || 0);

    // Effects (unlit: puffs, bursts, sparks) vs Characters (lit with side gradient & rim light)
    const isFx = a.lit === false || a.shadow === false;
    c.mesh.material = isFx ? c.unlitMat : c.litMat;
    c.mesh.material.color.set(a.tint || '#ffffff');
    c.mesh.material.opacity = a.alpha ?? 1;
    c.mesh.castShadow = !isFx;
    c.mesh.receiveShadow = !isFx;
    c.mesh.renderOrder = a.order || 2;

    const groundY = a.ground ?? 0;
    if (a.blob !== false && !isFx && Math.abs(a.y - groundY) < 0.6) {
      c.blob.visible = true;
      c.blob.position.set(a.x, groundY + 0.02, a.z);
      c.blob.scale.set(0.95 * s, 0.6 * s, 1);
    }
  });
}

const swapForNd = (on) => {
  scene.traverse((o) => {
    if (!o.isMesh) return;
    if (on) {
      o.userData.mat0 = o.material;
      if (o.userData.ndSkip || o === sky || o.userData.sky) {
        o.userData.vis0 = o.visible;
        o.visible = false;
        return;
      }
      o.material = o.userData.nd || ndMat;
    } else {
      o.material = o.userData.mat0;
      if (o.userData.vis0 !== undefined) {
        o.visible = o.userData.vis0;
        delete o.userData.vis0;
      }
    }
  });
};

window.renderFrame = (f) => {
  const S = shotAt(f), L = lightFor(S, f), C = camAt(f);
  applyLight(L, S);

  camera.position.set(...C.pos);
  camera.up.set(0, 1, 0);
  camera.lookAt(...C.look);
  camera.rotateZ(rx(C.roll || 0));
  camera.fov = C.fov;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();

  const W_ = worldAt(f);
  waterU.t.value = f / 30;
  if (worldApi && typeof worldApi.update === 'function') worldApi.update(W_, f);

  placeSun(L, new THREE.Vector3(...(C.shadowAt || C.look)));
  drawActors([...actorsAt(f, T), ...fxAt(f, T)], camera);

  sky.position.copy(camera.position);
  for (const c of clouds) c.quaternion.copy(camera.quaternion);

  // Pass A: Colour
  renderer.setRenderTarget(rtColor);
  renderer.setClearColor(0x000000, 1);
  renderer.clear();
  renderer.render(scene, camera);

  // Pass B: Normal + Depth
  const fog = scene.fog;
  scene.fog = null;
  const sm = renderer.shadowMap.enabled;
  renderer.shadowMap.enabled = false;
  renderer.shadowMap.autoUpdate = false;
  swapForNd(true);
  renderer.setRenderTarget(rtNd);
  renderer.setClearColor(0x000000, 0);
  renderer.clear();
  renderer.render(scene, camera);
  swapForNd(false);
  scene.fog = fog;
  renderer.shadowMap.enabled = sm;
  renderer.shadowMap.autoUpdate = true;

  if (window.DEBUG_ND) {
    const ds = fs(new THREE.MeshBasicMaterial({ map: rtNd.texture }));
    renderer.setRenderTarget(null);
    renderer.render(ds, fsCam);
    return true;
  }

  // Pass C: Distance-Scaled Ink + 3-Zone Grade
  const D = dofAt(f);
  inkU.flash.value = window.DEBUG_E ? -1 : C.flash || 0;
  inkU.vig.value = L.vig ?? 0.22;
  renderer.setRenderTarget(rtInk);
  renderer.render(inkScene, fsCam);

  // Pass D: 64-Tap Depth of Field + Film Grain
  dofU.focus.value = D.focus;
  dofU.cinf.value = D.cinf;
  dofU.near.value = D.near ?? 1.2;
  dofU.seed.value = f;
  renderer.setRenderTarget(null);
  renderer.render(dofScene, fsCam);
  return true;
};

window.TOTAL = TOTAL;
window.ready = true;