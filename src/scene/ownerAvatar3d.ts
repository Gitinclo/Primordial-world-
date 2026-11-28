import * as THREE from 'three';
import {
  buildHundredArmDescriptors,
  getCycleOfHandsMeta,
  type CycleOfHandsMode,
  type HaloArmDescriptor,
} from '../data/anantakoshaLore';

export type AvatarAuraTheme = 'omniverse' | 'starfield' | 'radiant';

export interface AvatarThemePalette {
  id: AvatarAuraTheme;
  label: string;
  imageUrl: string;
  skinTint: number;
  rimColor: number;
  coreColor: number;
  haloColor: number;
  armGlowColor: number;
  rayColor: number;
}

export const OWNER_AVATAR_THEMES: ReadonlyArray<AvatarThemePalette> = [
  {
    id: 'omniverse',
    label: '100-Arm Anantakosha',
    imageUrl: '/assets/aistudio/1794901771062_62dc96ee.png',
    skinTint: 0x1a1f36,
    rimColor: 0xb8dcff,
    coreColor: 0xffe08a,
    haloColor: 0xffe599,
    armGlowColor: 0xe8d9b8,
    rayColor: 0xfff3cf,
  },
  {
    id: 'starfield',
    label: 'Starfield Sovereign',
    imageUrl: '/assets/aistudio/image_befa75f8_77e9d5ea.jpg',
    skinTint: 0x22263f,
    rimColor: 0xd9c2ff,
    coreColor: 0xffe49e,
    haloColor: 0xf4c452,
    armGlowColor: 0xf5d489,
    rayColor: 0xf8d98b,
  },
  {
    id: 'radiant',
    label: 'Radiant Ascension',
    imageUrl: '/assets/aistudio/image_a6288bab_17b989e0.jpg',
    skinTint: 0x3b3556,
    rimColor: 0xfff5d6,
    coreColor: 0xffffff,
    haloColor: 0xffdf85,
    armGlowColor: 0xfff0c2,
    rayColor: 0xffffff,
  },
];

export function getAvatarTheme(id: AvatarAuraTheme): AvatarThemePalette {
  return OWNER_AVATAR_THEMES.find((t) => t.id === id) ?? OWNER_AVATAR_THEMES[0];
}

// Reusable scratch math objects (Zero GC inside render loop)
const _mBase = new THREE.Matrix4();
const _mUpper = new THREE.Matrix4();
const _mElbow = new THREE.Matrix4();
const _mFore = new THREE.Matrix4();
const _mPalm = new THREE.Matrix4();
const _mOrb = new THREE.Matrix4();
const _mTemp = new THREE.Matrix4();
const _vPos = new THREE.Vector3();
const _vScale = new THREE.Vector3();
const _qRot = new THREE.Quaternion();
const _euler = new THREE.Euler();

const COSMIC_SKIN_VERT = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>

  varying vec3 vNormalView;
  varying vec3 vViewPos;
  varying vec3 vLocalPos;

  void main() {
    vLocalPos = position;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewPos = -mvPos.xyz;
    vNormalView = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mvPos;
    #include <logdepthbuf_vertex>
  }
`;

const COSMIC_SKIN_FRAG = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_fragment>

  uniform float uTime;
  uniform vec3 uBaseColor;
  uniform vec3 uRimColor;
  uniform vec3 uCoreColor;
  uniform vec3 uSunDir;

  varying vec3 vNormalView;
  varying vec3 vViewPos;
  varying vec3 vLocalPos;

  float hash31(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.yzx + 33.33);
    return fract((p.x + p.y) * p.z);
  }

  void main() {
    vec3 n = normalize(vNormalView);
    vec3 v = normalize(vViewPos);
    float fresnel = pow(1.0 - max(dot(n, v), 0.0), 2.3);

    vec3 lightDir = normalize(vec3(0.45, 0.72, 0.55));
    float diff = max(dot(n, lightDir), 0.0);
    vec3 halfVec = normalize(lightDir + v);
    float spec = pow(max(dot(n, halfVec), 0.0), 30.0);

    // Swirling translucent stellar-glass nebula embedded inside the obsidian crystalline body
    vec3 p = vLocalPos * 6.5 + vec3(0.0, uTime * 0.14, 0.0);
    float swirl = sin(p.x * 2.1 + cos(p.y * 2.4 + uTime * 0.5)) * cos(p.z * 2.2 - p.y * 1.8);
    float nebula = smoothstep(0.15, 0.92, 0.5 + 0.5 * swirl);

    // Crisp pinpoint twinkling galaxy stars
    vec3 starGrid = vLocalPos * 20.0;
    vec3 starCell = floor(starGrid);
    vec3 starLocal = fract(starGrid) - 0.5;
    float starRnd = hash31(starCell);
    float starDist = length(starLocal);
    float starDot = smoothstep(0.18, 0.03, starDist) * step(0.85, starRnd);
    float starSpark = starDot * (0.65 + 0.35 * sin(uTime * 4.5 + starRnd * 60.0));

    // Radiant star-bursting heart glow at (0, 1.44, 0.22)
    float chestDist = length(vLocalPos - vec3(0.0, 1.44, 0.22));
    float chestGlow = exp(-chestDist * 3.1);

    vec3 col = uBaseColor * (0.50 + diff * 0.88);
    col += mix(vec3(0.36, 0.24, 0.68), uCoreColor, 0.48) * nebula * 0.42;
    col += uRimColor * fresnel * 1.24;
    col += vec3(1.0, 0.97, 0.92) * (spec * 0.72 + starSpark * 1.45);
    col += uCoreColor * chestGlow * 1.05;

    gl_FragColor = vec4(col, 1.0);
    #include <logdepthbuf_fragment>
  }
`;

function createRunicMandalaTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cx = size * 0.5;
    const cy = size * 0.5;
    ctx.clearRect(0, 0, size, size);

    const grad = ctx.createRadialGradient(cx, cy, size * 0.12, cx, cy, size * 0.49);
    grad.addColorStop(0, 'rgba(255, 228, 155, 0.22)');
    grad.addColorStop(0.55, 'rgba(244, 196, 82, 0.10)');
    grad.addColorStop(0.85, 'rgba(244, 196, 82, 0.26)');
    grad.addColorStop(1, 'rgba(244, 196, 82, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    const radii = [240, 228, 198, 186, 148, 112];
    radii.forEach((r, idx) => {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle = idx % 2 === 0 ? 'rgba(255, 232, 162, 0.94)' : 'rgba(244, 196, 82, 0.62)';
      ctx.lineWidth = idx === 0 || idx === 2 ? 2.6 : 1.4;
      ctx.stroke();
    });

    ctx.strokeStyle = 'rgba(255, 226, 148, 0.46)';
    ctx.lineWidth = 1.25;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const aNext = ((i + 5) / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 186, cy + Math.sin(a) * 186);
      ctx.lineTo(cx + Math.cos(aNext) * 186, cy + Math.sin(aNext) * 186);
      ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(255, 240, 188, 0.94)';
    ctx.lineWidth = 1.8;
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2;
      const rIn = i % 2 === 0 ? 202 : 208;
      const rOut = 224;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * rIn, cy + Math.sin(a) * rIn);
      ctx.lineTo(cx + Math.cos(a) * rOut, cy + Math.sin(a) * rOut);
      ctx.stroke();
      if (i % 3 === 0) {
        const aMid = a + 0.036;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * 212, cy + Math.sin(a) * 212);
        ctx.lineTo(cx + Math.cos(aMid) * 220, cy + Math.sin(aMid) * 220);
        ctx.stroke();
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createGodRaysCoronaTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cx = size * 0.5;
    const cy = size * 0.5;
    ctx.clearRect(0, 0, size, size);

    // Radiant inner solar bloom
    const core = ctx.createRadialGradient(cx, cy, 4, cx, cy, 240);
    core.addColorStop(0.0, 'rgba(255, 252, 235, 0.92)');
    core.addColorStop(0.18, 'rgba(255, 224, 150, 0.48)');
    core.addColorStop(0.45, 'rgba(244, 196, 98, 0.14)');
    core.addColorStop(1.0, 'rgba(244, 196, 98, 0.0)');
    ctx.fillStyle = core;
    ctx.fillRect(0, 0, size, size);

    // 32 luminous cosmic light beams radiating 360° behind the 100 arms
    const rayCount = 32;
    for (let i = 0; i < rayCount; i++) {
      const a = (i / rayCount) * Math.PI * 2;
      const spread = i % 2 === 0 ? 0.055 : 0.028;
      const len = i % 2 === 0 ? 250 : 212;
      const grad = ctx.createLinearGradient(cx, cy, cx + Math.cos(a) * len, cy + Math.sin(a) * len);
      grad.addColorStop(0.0, 'rgba(255, 248, 220, 0.55)');
      grad.addColorStop(0.35, 'rgba(255, 228, 160, 0.24)');
      grad.addColorStop(1.0, 'rgba(255, 228, 160, 0.0)');

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a - spread) * len, cy + Math.sin(a - spread) * len);
      ctx.lineTo(cx + Math.cos(a + spread) * len, cy + Math.sin(a + spread) * len);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createSpiralGalaxyTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cx = size * 0.5;
    const cy = size * 0.5;
    ctx.clearRect(0, 0, size, size);

    const core = ctx.createRadialGradient(cx, cy, 2, cx, cy, 102);
    core.addColorStop(0, 'rgba(255, 250, 228, 1.0)');
    core.addColorStop(0.24, 'rgba(255, 218, 138, 0.85)');
    core.addColorStop(0.62, 'rgba(135, 180, 255, 0.30)');
    core.addColorStop(1, 'rgba(80, 100, 180, 0.0)');
    ctx.fillStyle = core;
    ctx.fillRect(0, 0, size, size);

    for (let arm = 0; arm < 2; arm++) {
      ctx.beginPath();
      for (let t = 0; t <= 1; t += 0.015) {
        const theta = arm * Math.PI + t * Math.PI * 3.5;
        const r = 7 + t * 105;
        const x = cx + Math.cos(theta) * r;
        const y = cy + Math.sin(theta) * r;
        if (t === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = 'rgba(255, 236, 195, 0.86)';
      ctx.lineWidth = 4.4;
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.arc(cx, cy, 114, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(244, 196, 82, 0.72)';
    ctx.lineWidth = 2.0;
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createOmniverseSphereTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Deep cosmic indigo-obsidian backdrop
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#101936');
    bg.addColorStop(0.5, '#1d2d66');
    bg.addColorStop(1, '#0e132b');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Swirling golden & violet nebula bands across each Infinity Omniverse sphere
    let seed = 4099;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < 16; i++) {
      const gx = rand() * w;
      const gy = 18 + rand() * (h - 36);
      const gr = 12 + rand() * 26;
      const g = ctx.createRadialGradient(gx, gy, 1, gx, gy, gr);
      const warm = i % 2 === 0;
      g.addColorStop(0, warm ? 'rgba(255, 240, 178, 0.92)' : 'rgba(165, 210, 255, 0.85)');
      g.addColorStop(0.45, warm ? 'rgba(244, 184, 72, 0.36)' : 'rgba(155, 110, 245, 0.34)');
      g.addColorStop(1, 'rgba(20, 30, 70, 0.0)');
      ctx.fillStyle = g;
      ctx.fillRect(gx - gr, gy - gr, gr * 2, gr * 2);
    }

    // Fine pinpoint star clusters embedded across every omniverse orb
    for (let s = 0; s < 140; s++) {
      const sx = rand() * w;
      const sy = rand() * h;
      const sr = rand() > 0.82 ? 1.5 : 0.8;
      ctx.fillStyle = s % 5 === 0 ? '#ffe7a3' : '#f8fafc';
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

export type OmniversePulseKind = 'weaving' | 'reclamation' | 'ascension';

export interface OwnerCosmicAvatarRig {
  root: THREE.Group;
  bodyFloatGroup: THREE.Group;
  backMandala: THREE.Mesh;
  baseMandala: THREE.Mesh;
  godRaysMesh: THREE.Mesh;
  chestCore: THREE.Group;
  spiralGalaxy: THREE.Mesh;
  colossalGalaxies: THREE.Mesh[];
  tesseractGroup: THREE.Group;
  multiverseCluster: THREE.Group;
  totalArmCount: number;
  skinMat: THREE.ShaderMaterial;
  haloRingMat: THREE.MeshBasicMaterial;
  armMat: THREE.MeshStandardMaterial;
  coreMat: THREE.MeshBasicMaterial;
  setTheme: (theme: AvatarAuraTheme) => void;
  setCycleMode: (mode: CycleOfHandsMode) => void;
  triggerPulse: (kind: OmniversePulseKind) => void;
  update: (elapsedS: number, moveSpeed: number, flying: boolean) => void;
  dispose: () => void;
}

/**
 * Builds The Anantakosha (The Infinite Weaver) — creatergame31@gmail.com's
 * 100-Arm Infinite Omniverse Supreme Deity 3D Avatar:
 * - Faceted translucent stellar-glass meditating lotus body with dark obsidian mirror visage
 * - Blazing golden starburst heart + radiant 360° cosmic god-rays corona
 * - 2 Primary Foreground Arms cradling a Bubbling Multiverse Sphere & Fractured Obsidian Hypercube
 * - 2 Colossal Foreground Galaxy-Palm Arms (with 5-fingered palms cradling spinning spiral galaxies)
 * - 96 GPU-Instanced Concentric Celestial Halo Arms (24 Inner + 32 Middle + 40 Outer = 100 ARMS TOTAL)
 *   each holding an Infinity Omniverse sphere across the Weaving, Cradling, and Reclamation zones
 * - Halo of Absolute Causality (counter-rotating golden runic mandala rings)
 */
export function createOwnerCosmicAvatar(
  initialTheme: AvatarAuraTheme = 'omniverse',
  initialCycle: CycleOfHandsMode = 'equilibrium',
): OwnerCosmicAvatarRig {
  const palette = getAvatarTheme(initialTheme);
  let activeCycle: CycleOfHandsMode = initialCycle;

  const root = new THREE.Group();
  root.name = 'anantakosha-100-arm-avatar';

  const bodyFloatGroup = new THREE.Group();
  root.add(bodyFloatGroup);

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeom = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // 1. Custom Translucent Stellar-Glass Cosmic Skin Shader (LogDepthBuffer compatible)
  const skinMat = trackMat(
    new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uBaseColor: { value: new THREE.Color(palette.skinTint) },
        uRimColor: { value: new THREE.Color(palette.rimColor) },
        uCoreColor: { value: new THREE.Color(palette.coreColor) },
        uSunDir: { value: new THREE.Vector3(0.6, 0.5, 0.5).normalize() },
      },
      vertexShader: COSMIC_SKIN_VERT,
      fragmentShader: COSMIC_SKIN_FRAG,
    }),
  );

  // Rich translucent stellar-bronze/gold material for the 96 instanced halo arms (zero white blowout)
  const armMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x9b8db4,
      emissive: new THREE.Color(palette.armGlowColor),
      emissiveIntensity: 0.22,
      roughness: 0.26,
      metalness: 0.72,
      flatShading: true,
    }),
  );

  const coreMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: palette.coreColor,
    }),
  );

  const omniverseSphereTex = createOmniverseSphereTexture();
  textures.push(omniverseSphereTex);
  const orbGlassMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: omniverseSphereTex,
      color: 0xffffff,
      emissive: 0x3b5998,
      emissiveIntensity: 0.45,
      roughness: 0.12,
      metalness: 0.35,
      transparent: true,
      opacity: 0.88,
    }),
  );

  const orbCoreMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
    }),
  );

  const miniPlanetMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      emissive: 0xf5c869,
      emissiveIntensity: 0.68,
      roughness: 0.28,
      metalness: 0.52,
    }),
  );

  const obsidianFacetMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0d0f1b,
      emissive: 0x1d1a38,
      emissiveIntensity: 0.26,
      roughness: 0.14,
      metalness: 0.92,
      flatShading: true,
    }),
  );

  // Orient local -Z as player.forward
  const figureGroup = new THREE.Group();
  figureGroup.rotation.y = Math.PI;
  bodyFloatGroup.add(figureGroup);

  // 2. Sculpted Faceted Crystalline Meditating Body (Eternal Lotus Pose)
  const chestGeom = trackGeom(new THREE.IcosahedronGeometry(0.36, 1));
  chestGeom.scale(1.14, 1.06, 0.72);
  const chest = new THREE.Mesh(chestGeom, skinMat);
  chest.position.set(0, 1.44, 0);
  figureGroup.add(chest);

  const abdomenGeom = trackGeom(new THREE.CylinderGeometry(0.24, 0.21, 0.36, 9));
  abdomenGeom.scale(1.06, 1.0, 0.74);
  const abdomen = new THREE.Mesh(abdomenGeom, skinMat);
  abdomen.position.set(0, 1.12, 0);
  figureGroup.add(abdomen);

  const pelvisGeom = trackGeom(new THREE.IcosahedronGeometry(0.26, 1));
  pelvisGeom.scale(1.16, 0.66, 0.82);
  const pelvis = new THREE.Mesh(pelvisGeom, skinMat);
  pelvis.position.set(0, 0.9, 0.02);
  figureGroup.add(pelvis);

  const shoulderGeom = trackGeom(new THREE.IcosahedronGeometry(0.165, 1));
  for (const side of [-1, 1]) {
    const sh = new THREE.Mesh(shoulderGeom, skinMat);
    sh.position.set(side * 0.43, 1.62, 0);
    sh.scale.set(1.12, 0.92, 0.88);
    figureGroup.add(sh);
  }

  const neck = new THREE.Mesh(trackGeom(new THREE.CylinderGeometry(0.082, 0.115, 0.18, 8)), skinMat);
  neck.position.set(0, 1.78, 0);
  figureGroup.add(neck);

  const headGeom = trackGeom(new THREE.IcosahedronGeometry(0.205, 2));
  headGeom.scale(0.84, 1.14, 0.94);
  const head = new THREE.Mesh(headGeom, skinMat);
  head.position.set(0, 2.04, 0.01);
  figureGroup.add(head);

  const visor = new THREE.Mesh(
    trackGeom(new THREE.SphereGeometry(0.145, 14, 12)),
    obsidianFacetMat,
  );
  visor.scale.set(0.76, 1.04, 0.44);
  visor.position.set(0, 2.02, 0.125);
  figureGroup.add(visor);

  const browStar = new THREE.Mesh(trackGeom(new THREE.OctahedronGeometry(0.052, 0)), coreMat);
  browStar.scale.set(0.68, 1.55, 0.68);
  browStar.position.set(0, 2.16, 0.17);
  figureGroup.add(browStar);

  // Crossed Lotus Meditation Legs
  const thighGeom = trackGeom(new THREE.CapsuleGeometry(0.112, 0.44, 4, 8));
  const shinGeom = trackGeom(new THREE.CapsuleGeometry(0.086, 0.44, 4, 8));
  const footGeom = trackGeom(new THREE.IcosahedronGeometry(0.088, 1));
  for (const side of [-1, 1]) {
    const thigh = new THREE.Mesh(thighGeom, skinMat);
    thigh.position.set(side * 0.34, 0.83, 0.13);
    thigh.rotation.z = side * 1.24;
    thigh.rotation.y = -side * 0.36;
    figureGroup.add(thigh);

    const shin = new THREE.Mesh(shinGeom, skinMat);
    shin.position.set(side * 0.21, 0.77, 0.29 + (side > 0 ? 0.04 : 0));
    shin.rotation.z = -side * 1.42;
    shin.rotation.y = side * 0.28;
    figureGroup.add(shin);

    const foot = new THREE.Mesh(footGeom, skinMat);
    foot.scale.set(1.25, 0.65, 0.85);
    foot.position.set(-side * 0.16, 0.78, 0.35);
    figureGroup.add(foot);
  }

  // 3. Blazing Golden Star-Bursting Heart Core
  const chestCore = new THREE.Group();
  chestCore.position.set(0, 1.44, 0.25);
  const starSpikeGeom = trackGeom(new THREE.OctahedronGeometry(0.12, 0));
  const spikeV = new THREE.Mesh(starSpikeGeom, coreMat);
  spikeV.scale.set(0.32, 2.55, 0.32);
  const spikeH = new THREE.Mesh(starSpikeGeom, coreMat);
  spikeH.scale.set(2.15, 0.32, 0.32);
  const spikeD1 = new THREE.Mesh(starSpikeGeom, coreMat);
  spikeD1.scale.set(0.24, 1.42, 0.24);
  spikeD1.rotation.z = Math.PI * 0.25;
  const spikeD2 = new THREE.Mesh(starSpikeGeom, coreMat);
  spikeD2.scale.set(0.24, 1.42, 0.24);
  spikeD2.rotation.z = -Math.PI * 0.25;
  chestCore.add(spikeV, spikeH, spikeD1, spikeD2);
  figureGroup.add(chestCore);

  // 4. Arms 1 & 2 — Primary Foreground Arms holding Multiverse Cluster (Right) & Fractured Hypercube (Left)
  const upperArmGeom = trackGeom(new THREE.CapsuleGeometry(0.074, 0.34, 4, 8));
  const forearmGeom = trackGeom(new THREE.CapsuleGeometry(0.058, 0.34, 4, 8));
  const palmGeom = trackGeom(new THREE.DodecahedronGeometry(0.085, 0));

  const rArm = new THREE.Group();
  rArm.position.set(-0.44, 1.56, 0.02);
  const rUpper = new THREE.Mesh(upperArmGeom, skinMat);
  rUpper.position.set(-0.14, -0.18, 0.08);
  rUpper.rotation.z = -0.58;
  rUpper.rotation.x = 0.28;
  const rFore = new THREE.Mesh(forearmGeom, skinMat);
  rFore.position.set(-0.22, -0.34, 0.28);
  rFore.rotation.z = 0.32;
  rFore.rotation.x = 1.02;
  const rPalm = new THREE.Mesh(palmGeom, skinMat);
  rPalm.position.set(-0.18, -0.3, 0.48);
  rPalm.scale.set(1.1, 0.65, 1.2);
  rArm.add(rUpper, rFore, rPalm);
  figureGroup.add(rArm);

  const multiverseCluster = new THREE.Group();
  multiverseCluster.position.set(-0.62, 1.44, 0.5);
  const outerBubble = new THREE.Mesh(trackGeom(new THREE.SphereGeometry(0.23, 16, 12)), orbGlassMat);
  multiverseCluster.add(outerBubble);
  const miniSphereGeom = trackGeom(new THREE.SphereGeometry(0.052, 10, 8));
  const bubbleOffsets: readonly [number, number, number, number][] = [
    [0.07, 0.05, 0.04, 1.15],
    [-0.08, 0.04, -0.05, 0.95],
    [0.02, -0.08, 0.06, 1.0],
    [-0.04, -0.04, 0.08, 0.78],
    [0.08, -0.03, -0.07, 0.82],
    [0.0, 0.09, -0.04, 0.72],
  ];
  for (const [bx, by, bz, bs] of bubbleOffsets) {
    const mini = new THREE.Mesh(miniSphereGeom, miniPlanetMat);
    mini.position.set(bx, by, bz);
    mini.scale.setScalar(bs);
    multiverseCluster.add(mini);
  }
  figureGroup.add(multiverseCluster);

  const lArm = new THREE.Group();
  lArm.position.set(0.44, 1.56, 0.02);
  const lUpper = new THREE.Mesh(upperArmGeom, skinMat);
  lUpper.position.set(0.14, -0.18, 0.08);
  lUpper.rotation.z = 0.58;
  lUpper.rotation.x = 0.28;
  const lFore = new THREE.Mesh(forearmGeom, skinMat);
  lFore.position.set(0.24, -0.32, 0.28);
  lFore.rotation.z = -0.35;
  lFore.rotation.x = 1.02;
  const lPalm = new THREE.Mesh(palmGeom, skinMat);
  lPalm.position.set(0.22, -0.28, 0.48);
  lPalm.scale.set(1.1, 0.65, 1.2);
  lArm.add(lUpper, lFore, lPalm);
  figureGroup.add(lArm);

  const tesseractGroup = new THREE.Group();
  tesseractGroup.position.set(0.66, 1.46, 0.5);
  const innerCube = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.13, 0.13, 0.13)), coreMat);
  const outerShardGeom = trackGeom(new THREE.BoxGeometry(0.11, 0.11, 0.11));
  tesseractGroup.add(innerCube);
  const shardCoords: readonly [number, number, number][] = [
    [0.12, 0.11, 0.09],
    [-0.12, 0.1, -0.09],
    [0.11, -0.11, -0.08],
    [-0.11, -0.1, 0.1],
    [0.0, 0.15, -0.06],
    [0.0, -0.15, 0.06],
  ];
  for (const [sx, sy, sz] of shardCoords) {
    const shard = new THREE.Mesh(outerShardGeom, obsidianFacetMat);
    shard.position.set(sx, sy, sz);
    shard.rotation.set(sx * 4, sy * 5, sz * 3);
    tesseractGroup.add(shard);
  }
  figureGroup.add(tesseractGroup);

  // Spiral galaxy texture shared by the upper-left galaxy disc and the 2 colossal foreground palms
  const galaxyTex = createSpiralGalaxyTexture();
  textures.push(galaxyTex);
  const galaxyMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: galaxyTex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    }),
  );
  const spiralGalaxy = new THREE.Mesh(trackGeom(new THREE.PlaneGeometry(0.56, 0.56)), galaxyMat);
  spiralGalaxy.position.set(0.92, 2.02, 0.16);
  figureGroup.add(spiralGalaxy);

  // 5. Arms 3 & 4 — Two Colossal Articulated Foreground Galaxy-Palm Arms (matching 4th reference artwork)
  const colossalGalaxies: THREE.Mesh[] = [];
  const cUpperGeom = trackGeom(new THREE.CapsuleGeometry(0.115, 0.72, 4, 8));
  const cForeGeom = trackGeom(new THREE.CapsuleGeometry(0.13, 0.82, 4, 8));
  const cWristGeom = trackGeom(new THREE.IcosahedronGeometry(0.145, 1));
  const colossalPalmGeom = trackGeom(new THREE.IcosahedronGeometry(0.29, 1));
  const colossalFingerGeom = trackGeom(new THREE.CapsuleGeometry(0.042, 0.23, 3, 6));
  const colossalGalaxyPlaneGeom = trackGeom(new THREE.PlaneGeometry(0.88, 0.88));

  for (const side of [-1, 1]) {
    const cArm = new THREE.Group();
    // Anchor seamlessly behind the lower scapulae so the colossal arms sweep around the lotus knees
    cArm.position.set(side * 0.34, 1.24, -0.16);

    const upper = new THREE.Mesh(cUpperGeom, skinMat);
    upper.position.set(side * 0.34, -0.22, 0.16);
    upper.rotation.z = side * 1.08;
    upper.rotation.x = 0.36;
    cArm.add(upper);

    const fore = new THREE.Mesh(cForeGeom, skinMat);
    fore.position.set(side * 0.94, -0.44, 0.58);
    fore.rotation.z = side * 1.32;
    fore.rotation.x = 0.68;
    cArm.add(fore);

    const wrist = new THREE.Mesh(cWristGeom, skinMat);
    wrist.position.set(side * 1.28, -0.52, 0.92);
    cArm.add(wrist);

    const palmGroup = new THREE.Group();
    palmGroup.position.set(side * 1.44, -0.53, 1.08);
    palmGroup.rotation.y = -side * 0.34;
    palmGroup.rotation.x = -0.16;

    const palmMesh = new THREE.Mesh(colossalPalmGeom, skinMat);
    palmMesh.scale.set(1.24, 0.42, 1.32);
    palmGroup.add(palmMesh);

    // 5 splayed crystalline fingers curving upward around the cradled spiral galaxy
    for (let f = 0; f < 5; f++) {
      const fAngle = (f - 2) * 0.34;
      const finger = new THREE.Mesh(colossalFingerGeom, skinMat);
      finger.position.set(
        Math.sin(fAngle) * 0.27 + side * (f === 0 ? -0.07 : 0),
        0.09 + Math.abs(f - 2) * 0.014,
        0.26 + Math.cos(fAngle) * 0.12,
      );
      finger.rotation.x = 0.72;
      finger.rotation.z = -fAngle * 0.68;
      palmGroup.add(finger);
    }

    // Glowing swirling Infinity Omniverse galaxy hovering directly in the colossal cupped palm
    const palmGalaxy = new THREE.Mesh(colossalGalaxyPlaneGeom, galaxyMat);
    palmGalaxy.rotation.x = -Math.PI * 0.36;
    palmGalaxy.position.set(0, 0.22, 0.04);
    palmGroup.add(palmGalaxy);
    colossalGalaxies.push(palmGalaxy);

    const palmOrb = new THREE.Mesh(trackGeom(new THREE.SphereGeometry(0.11, 12, 10)), miniPlanetMat);
    palmOrb.position.set(0, 0.24, 0.04);
    palmGroup.add(palmOrb);

    cArm.add(palmGroup);
    figureGroup.add(cArm);
  }

  // 6. Arms 5..100 — 96 GPU-Instanced Concentric Celestial Halo Arms (24 Inner + 32 Middle + 40 Outer)
  //    Total: 96 Halo + 2 Primary Foreground + 2 Colossal Galaxy-Palm = EXACTLY 100 ARMS & 100 OMNIVERSES!
  const armDescriptors: HaloArmDescriptor[] = buildHundredArmDescriptors();
  const haloCount = armDescriptors.length; // 96

  // Unit-length capsules/geometries scaled per-instance along local +Y
  const instUpperGeom = trackGeom(new THREE.CapsuleGeometry(0.036, 0.88, 3, 6));
  instUpperGeom.translate(0, 0.5, 0);
  const instForeGeom = trackGeom(new THREE.CapsuleGeometry(0.029, 0.88, 3, 6));
  instForeGeom.translate(0, 0.5, 0);
  const instPalmGeom = trackGeom(new THREE.IcosahedronGeometry(0.064, 0));
  const instOrbShellGeom = trackGeom(new THREE.SphereGeometry(1.0, 10, 8));
  const instOrbCoreGeom = trackGeom(new THREE.OctahedronGeometry(0.54, 1));

  const upperLimbInst = new THREE.InstancedMesh(instUpperGeom, armMat, haloCount);
  const foreLimbInst = new THREE.InstancedMesh(instForeGeom, armMat, haloCount);
  const palmInst = new THREE.InstancedMesh(instPalmGeom, armMat, haloCount);
  const omniverseShellInst = new THREE.InstancedMesh(instOrbShellGeom, orbGlassMat, haloCount);
  const omniverseCoreInst = new THREE.InstancedMesh(instOrbCoreGeom, orbCoreMat, haloCount);

  const instancedMeshes = [
    upperLimbInst,
    foreLimbInst,
    palmInst,
    omniverseShellInst,
    omniverseCoreInst,
  ];
  for (const im of instancedMeshes) {
    im.frustumCulled = false;
    figureGroup.add(im);
  }

  // Per-instance cosmic zone tinting (Weaving = Solar Gold, Cradling = Starlight Sapphire, Reclamation = Astral Violet-Gold)
  const applyInstanceColors = (cycleMode: CycleOfHandsMode) => {
    const cArm = new THREE.Color();
    const cShell = new THREE.Color();
    const cCore = new THREE.Color();

    for (let i = 0; i < haloCount; i++) {
      const d = armDescriptors[i];
      const depthFade = 1.0 - d.ring * 0.08;
      const isHighlighted =
        cycleMode === 'equilibrium' ||
        cycleMode === 'unblinking' ||
        cycleMode === d.zone;
      const boost = isHighlighted ? 1.08 : 0.68;

      if (d.zone === 'weaving') {
        cArm.setRGB(0.86 * depthFade * boost, 0.72 * depthFade * boost, 0.44 * depthFade * boost);
        cShell.setRGB(0.95 * boost, 0.76 * boost, 0.34 * boost);
        cCore.setRGB(1.0, 0.90, 0.58);
      } else if (d.zone === 'reclamation') {
        cArm.setRGB(0.68 * depthFade * boost, 0.54 * depthFade * boost, 0.88 * depthFade * boost);
        cShell.setRGB(0.62 * boost, 0.44 * boost, 0.92 * boost);
        cCore.setRGB(0.90, 0.68, 1.0);
      } else {
        cArm.setRGB(0.64 * depthFade * boost, 0.70 * depthFade * boost, 0.86 * depthFade * boost);
        cShell.setRGB(0.42 * boost, 0.68 * boost, 0.98 * boost);
        cCore.setRGB(0.76, 0.88, 1.0);
      }

      upperLimbInst.setColorAt(i, cArm);
      foreLimbInst.setColorAt(i, cArm);
      palmInst.setColorAt(i, cArm);
      omniverseShellInst.setColorAt(i, cShell);
      omniverseCoreInst.setColorAt(i, cCore);
    }
    for (const im of instancedMeshes) {
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
    }
  };
  applyInstanceColors(activeCycle);

  // Compact obsidian-gold scapular nexus behind shoulders (no bright white center washout)
  const backCore = new THREE.Mesh(trackGeom(new THREE.OctahedronGeometry(0.22, 1)), obsidianFacetMat);
  backCore.scale.set(1.25, 1.25, 0.38);
  backCore.position.set(0, 1.56, -0.2);
  figureGroup.add(backCore);

  // 7. Radiant 360° Cosmic God-Rays Corona + Halo of Absolute Causality (Vertical Crown & Lotus Seat)
  const godRaysTex = createGodRaysCoronaTexture();
  textures.push(godRaysTex);
  const godRaysMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: godRaysTex,
      color: palette.rayColor,
      transparent: true,
      opacity: getCycleOfHandsMeta(activeCycle).rayOpacity,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    }),
  );
  const godRaysMesh = new THREE.Mesh(trackGeom(new THREE.PlaneGeometry(6.8, 6.8)), godRaysMat);
  godRaysMesh.position.set(0, 1.62, -0.92);
  figureGroup.add(godRaysMesh);

  const mandalaTex = createRunicMandalaTexture();
  textures.push(mandalaTex);
  const haloRingMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: mandalaTex,
      color: palette.haloColor,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    }),
  );

  // Outer Halo of Absolute Causality framing the 100-arm expanse
  const backMandala = new THREE.Mesh(trackGeom(new THREE.PlaneGeometry(5.5, 5.5)), haloRingMat);
  backMandala.position.set(0, 1.62, -0.84);
  figureGroup.add(backMandala);

  // Horizontal Halo of Absolute Causality resting just above the curved planet surface
  const baseMandala = new THREE.Mesh(trackGeom(new THREE.PlaneGeometry(3.4, 3.4)), haloRingMat);
  baseMandala.rotation.x = -Math.PI * 0.5;
  baseMandala.position.set(0, -0.78, 0.12);
  figureGroup.add(baseMandala);

  // 8. Active 3D Omniverse Pulse Shockwave VFX (Grounded Lotus Mandala Wave + Subtle Starlight Aura Veil)
  const pulseRingMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffd76a,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    }),
  );
  // Thin razor-sharp horizontal ring anchored near the lotus base plane (never crosses camera eye level!)
  const pulseRingMesh = new THREE.Mesh(trackGeom(new THREE.RingGeometry(0.88, 1.0, 64)), pulseRingMat);
  pulseRingMesh.rotation.x = -Math.PI * 0.5;
  pulseRingMesh.position.set(0, -0.68, 0.1);
  pulseRingMesh.visible = false;
  figureGroup.add(pulseRingMesh);

  const pulsePillarMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffd76a,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    }),
  );
  const pulsePillarMesh = new THREE.Mesh(
    trackGeom(new THREE.CylinderGeometry(1.75, 2.35, 7.5, 28, 1, true)),
    pulsePillarMat,
  );
  pulsePillarMesh.position.set(0, 3.0, 0);
  pulsePillarMesh.visible = false;
  figureGroup.add(pulsePillarMesh);

  let pulseStartS = -100;
  let lastElapsedS = 0;

  const updateInstancedHundredArms = (elapsedS: number) => {
    const cycleMeta = getCycleOfHandsMeta(activeCycle);
    const waveSpeed = 1.45 * cycleMeta.waveSpeed;
    const waveAmp = 0.038 * cycleMeta.waveAmp;

    for (let i = 0; i < haloCount; i++) {
      const d = armDescriptors[i];
      const zoneBoost =
        activeCycle === d.zone ? 1.55 : activeCycle === 'unblinking' ? 0.25 : 1.0;

      const sway = Math.sin(elapsedS * waveSpeed + d.phase) * waveAmp * zoneBoost;
      const radialPulse =
        activeCycle === 'weaving' && d.zone === 'weaving'
          ? 1.07 + 0.04 * Math.sin(elapsedS * 3.0 + d.phase)
          : activeCycle === 'reclamation' && d.zone === 'reclamation'
            ? 0.94 + 0.03 * Math.cos(elapsedS * 2.4 + d.phase)
            : 1.0;

      const armAngle = d.angleRad + sway;
      const upperLen = d.upperLength * radialPulse;
      const foreLen = d.foreLength * radialPulse;
      const thicknessScale = 1.0 - d.ring * 0.14;

      // Base transform at shoulder ring origin rotated around Z by armAngle
      _vPos.set(d.originX, d.originY, d.originZ);
      _euler.set(0, 0, armAngle);
      _qRot.setFromEuler(_euler);
      _vScale.set(1, 1, 1);
      _mBase.compose(_vPos, _qRot, _vScale);

      // Upper limb
      _vPos.set(0, 0, 0);
      _qRot.identity();
      _vScale.set(thicknessScale, upperLen, thicknessScale);
      _mTemp.compose(_vPos, _qRot, _vScale);
      _mUpper.multiplyMatrices(_mBase, _mTemp);
      upperLimbInst.setMatrixAt(i, _mUpper);

      // Elbow joint transform at end of upper limb with graceful outward bend
      _vPos.set(0, upperLen, 0);
      _euler.set(0.14 + d.ring * 0.04, 0, d.elbowBendZ + sway * 0.5);
      _qRot.setFromEuler(_euler);
      _vScale.set(1, 1, 1);
      _mTemp.compose(_vPos, _qRot, _vScale);
      _mElbow.multiplyMatrices(_mBase, _mTemp);

      // Forearm limb
      _vPos.set(0, 0, 0);
      _qRot.identity();
      _vScale.set(thicknessScale, foreLen, thicknessScale);
      _mTemp.compose(_vPos, _qRot, _vScale);
      _mFore.multiplyMatrices(_mElbow, _mTemp);
      foreLimbInst.setMatrixAt(i, _mFore);

      // Cupped crystalline palm at wrist tip
      _vPos.set(0, foreLen, 0.025);
      _qRot.identity();
      _vScale.set(1.15 * thicknessScale, 0.62 * thicknessScale, 1.15 * thicknessScale);
      _mTemp.compose(_vPos, _qRot, _vScale);
      _mPalm.multiplyMatrices(_mElbow, _mTemp);
      palmInst.setMatrixAt(i, _mPalm);

      // Hovering Infinity Omniverse sphere cradled above each palm
      const orbBob = Math.sin(elapsedS * 2.2 * cycleMeta.waveSpeed + d.phase * 1.4) * 0.032;
      const orbR = d.orbRadius * (activeCycle === d.zone ? 1.14 : 1.0);
      _vPos.set(0, foreLen + orbR + 0.08 + orbBob, 0.04);
      _euler.set(elapsedS * 0.35 + d.phase, elapsedS * 0.75 + d.phase, 0);
      _qRot.setFromEuler(_euler);
      _vScale.set(orbR, orbR, orbR);
      _mTemp.compose(_vPos, _qRot, _vScale);
      _mOrb.multiplyMatrices(_mElbow, _mTemp);
      omniverseShellInst.setMatrixAt(i, _mOrb);
      omniverseCoreInst.setMatrixAt(i, _mOrb);
    }

    for (const im of instancedMeshes) {
      im.instanceMatrix.needsUpdate = true;
    }
  };

  // Seed initial matrices so even frame 0 renders all 100 arms cleanly
  updateInstancedHundredArms(0);

  const setTheme = (theme: AvatarAuraTheme) => {
    const next = getAvatarTheme(theme);
    skinMat.uniforms.uBaseColor.value.setHex(next.skinTint);
    skinMat.uniforms.uRimColor.value.setHex(next.rimColor);
    skinMat.uniforms.uCoreColor.value.setHex(next.coreColor);
    haloRingMat.color.setHex(next.haloColor);
    armMat.emissive.setHex(next.armGlowColor);
    coreMat.color.setHex(next.coreColor);
    godRaysMat.color.setHex(next.rayColor);
  };

  const setCycleMode = (mode: CycleOfHandsMode) => {
    activeCycle = mode;
    const meta = getCycleOfHandsMeta(mode);
    godRaysMat.opacity = meta.rayOpacity;
    applyInstanceColors(mode);
  };

  const triggerPulse = (kind: OmniversePulseKind) => {
    pulseStartS = lastElapsedS;
    const hex = kind === 'reclamation' ? 0xc084fc : kind === 'ascension' ? 0x7dd3fc : 0xffe49e;
    pulseRingMat.color.setHex(hex);
    pulsePillarMat.color.setHex(hex);
    pulseRingMesh.visible = true;
    pulsePillarMesh.visible = true;
  };

  const update = (elapsedS: number, moveSpeed: number, flying: boolean) => {
    lastElapsedS = elapsedS;
    const cycleMeta = getCycleOfHandsMeta(activeCycle);
    skinMat.uniforms.uTime.value = elapsedS;

    // Elevated transcendent lotus levitation so all 100 arms float serenely above ground
    const bobAmp = activeCycle === 'unblinking' ? 0.03 : flying ? 0.14 : 0.08;
    const hoverHeight = flying ? 1.32 : 1.06;
    bodyFloatGroup.position.y = hoverHeight + Math.sin(elapsedS * 1.9) * bobAmp;

    const lean = Math.min(0.22, moveSpeed * 0.005);
    bodyFloatGroup.rotation.x = -lean;

    // Counter-rotating Halo of Absolute Causality & God-Rays Corona
    backMandala.rotation.z = elapsedS * 0.2 * cycleMeta.mandalaSpeed;
    baseMandala.rotation.z = -elapsedS * 0.34 * cycleMeta.mandalaSpeed;
    godRaysMesh.rotation.z = -elapsedS * 0.08 * cycleMeta.mandalaSpeed;
    godRaysMat.opacity =
      cycleMeta.rayOpacity * (0.9 + 0.1 * Math.sin(elapsedS * 2.6));

    // Pulsing star-bursting heart core
    const pulse =
      (activeCycle === 'weaving' ? 1.14 : 0.96) +
      0.16 * Math.sin(elapsedS * (activeCycle === 'unblinking' ? 1.5 : 4.2));
    chestCore.scale.setScalar(pulse);
    chestCore.rotation.z = Math.sin(elapsedS * 1.3) * 0.18;

    // Foreground Multiverse Cluster, Fractured Hypercube, Spiral Galaxy & Colossal Palm Galaxies
    multiverseCluster.rotation.y = elapsedS * 0.85;
    multiverseCluster.rotation.x = Math.sin(elapsedS * 0.7) * 0.25;
    tesseractGroup.rotation.y = -elapsedS * 1.1;
    tesseractGroup.rotation.x = elapsedS * 0.72;
    spiralGalaxy.rotation.z = -elapsedS * 0.95;
    for (let g = 0; g < colossalGalaxies.length; g++) {
      colossalGalaxies[g].rotation.z = elapsedS * (g === 0 ? 0.78 : -0.78);
    }

    // Active Omniverse Pulse Shockwave expansion & decay (1.8 seconds)
    const pulseAge = elapsedS - pulseStartS;
    if (pulseAge >= 0 && pulseAge < 1.8) {
      const t = pulseAge / 1.8;
      const easeOut = 1 - Math.pow(1 - t, 3);
      pulseRingMesh.visible = true;
      pulsePillarMesh.visible = true;
      pulseRingMesh.scale.setScalar(1.6 + easeOut * 14.5);
      pulseRingMat.opacity = (1 - t) * 0.62;
      pulsePillarMesh.scale.set(1.0 + easeOut * 1.4, 1.0 + easeOut * 0.35, 1.0 + easeOut * 1.4);
      pulsePillarMat.opacity = (1 - t) * 0.13;
    } else {
      pulseRingMesh.visible = false;
      pulsePillarMesh.visible = false;
    }

    // Update all 96 instanced celestial halo arms & 96 Infinity Omniverse spheres
    updateInstancedHundredArms(elapsedS);
  };

  const dispose = () => {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };

  return {
    root,
    bodyFloatGroup,
    backMandala,
    baseMandala,
    godRaysMesh,
    chestCore,
    spiralGalaxy,
    colossalGalaxies,
    tesseractGroup,
    multiverseCluster,
    totalArmCount: haloCount + 4, // 96 halo + 2 primary + 2 colossal foreground = 100
    skinMat,
    haloRingMat,
    armMat,
    coreMat,
    setTheme,
    setCycleMode,
    triggerPulse,
    update,
    dispose,
  };
}
