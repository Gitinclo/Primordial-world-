import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { SphericalCharacterController, type MotionProfile } from '../planet/characterController';
import { Biome, findScenicContinentalSpawn, sampleEarthPlanet } from '../planet/earthTerrain';
import { PlanetLodStreamer, type PlanetChunkMeshData } from '../planet/planetChunkBuilder';
import {
  add3,
  clamp,
  cross3,
  DEFAULT_PLANET_CONFIG,
  length3,
  normalize3,
  scale3,
  sub3,
  toRte,
  unitSphereToLatLon,
  type Vec3d,
} from '../planet/planetMath';
import {
  BlockId,
  buildGreedyVoxelChunkRTE,
  SparseVoxelWorld,
  type CastleLandmark,
  type VoxelChunkKey,
} from '../planet/voxelWorld';
import {
  bakeOrbitalPlanetTexture,
  buildLocalSurfacePatch,
  type LocalSurfacePatch,
} from './localTerrainPatch';
import { type CycleOfHandsMode } from '../data/anantakoshaLore';
import {
  createOwnerCosmicAvatar,
  type AvatarAuraTheme,
  type OmniversePulseKind,
} from './ownerAvatar3d';
import {
  createAtmosphereMaterial,
  createCloudMaterial,
  createOceanMaterial,
  createOrbitalGlobeMaterial,
  createPlanetSurfaceMaterial,
  createVoxelMaterial,
} from './planetShaders';
import { soundFx } from './soundEffects';

export type CameraMode = 'orbit' | 'walk';
export type AltitudePreset = 'orbit' | 'atmosphere' | 'flyby' | 'surface';
export type AvatarCameraView = 'third' | 'showcase' | 'first';

export interface OwnerAvatarConfig {
  visible: boolean;
  theme: AvatarAuraTheme;
  scale: number;
  cameraView: AvatarCameraView;
  cycleMode: CycleOfHandsMode;
  orbitalDeityVisible: boolean;
  astralSky: boolean;
}

export interface PlanetTelemetry {
  mode: CameraMode;
  latDeg: number;
  lonDeg: number;
  altitudeMeters: number;
  groundElevationMeters: number;
  biome: Biome;
  temperatureC: number;
  maxLodDepth: number;
  cachedLodChunks: number;
  modifiedVoxelChunks: number;
  editedVoxels: number;
  vrvdBytes: number;
  castleCount: number;
  grounded: boolean;
  swimming: boolean;
  castles: readonly CastleLandmark[];
  vrvdPreview: Array<{ key: VoxelChunkKey; hexPreview: string; byteLength: number }>;
}

export interface PlanetViewportHandle {
  setMode: (mode: CameraMode) => void;
  flyToPreset: (preset: AltitudePreset) => void;
  teleportToUnitDir: (dir: Vec3d, landOnSurface?: boolean) => void;
  returnToStarterKeep: () => void;
  setSelectedBlock: (block: BlockId) => void;
  setSunAngleDeg: (deg: number) => void;
  setCloudsVisible: (visible: boolean) => void;
  setMotionProfile: (profile: Partial<MotionProfile>) => void;
  setReachMeters: (reach: number) => void;
  setGhostAccentHex: (hex: string) => void;
  setAvatarConfig: (cfg: Partial<OwnerAvatarConfig>) => void;
  placeOrDigAhead: (dig?: boolean) => void;
  buildKeepAhead: (customName?: string) => void;
  weaveOmniverseCitadel: (customName?: string) => void;
  reclaimRealityAhead: () => void;
  triggerOmniversePulse: (kind: OmniversePulseKind) => void;
}

interface PlanetViewportProps {
  gameState: 'title' | 'playing' | 'paused';
  onTelemetry: (t: PlanetTelemetry) => void;
  onActionFeedback?: (msg: string) => void;
}

interface GpuLodChunk {
  mesh: THREE.Mesh;
  origin64: Vec3d;
}

interface GpuVoxelChunk {
  mesh: THREE.Mesh;
  origin64: Vec3d;
}

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

/**
 * Builds a right-handed orthonormal rotation quaternion where local +Y === up.
 * Guarantees det(M) === +1 so props never tilt or invert!
 */
function makeRightHandedSurfaceQuaternion(east: Vec3d, up: Vec3d): THREE.Quaternion {
  // Right-handed: X = east, Y = up, Z = cross(east, up) => X × Y === Z (det = +1)
  const zAxis = normalize3(cross3(east, up));
  const xAxis = normalize3(cross3(up, zAxis));
  const m = new THREE.Matrix4().makeBasis(
    new THREE.Vector3(xAxis.x, xAxis.y, xAxis.z),
    new THREE.Vector3(up.x, up.y, up.z),
    new THREE.Vector3(zAxis.x, zAxis.y, zAxis.z),
  );
  return new THREE.Quaternion().setFromRotationMatrix(m);
}

/**
 * Composite multi-part heraldic kingdom banner (stone plinth, pole, gold finial, crimson pennant).
 */
function createBannerPropGroup(): THREE.Group {
  const group = new THREE.Group();

  const plinthMat = new THREE.MeshStandardMaterial({ color: 0xa4a096, roughness: 0.85, metalness: 0.08 });
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x5c3c22, roughness: 0.72, metalness: 0.1 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xe6b440, roughness: 0.25, metalness: 0.85 });
  const clothMat = new THREE.MeshStandardMaterial({
    color: 0xc8322b,
    roughness: 0.62,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.4, 0.7), plinthMat);
  plinth.position.y = 0.2;
  group.add(plinth);

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.08, 4.4, 8), poleMat);
  pole.position.y = 2.4;
  group.add(pole);

  const crossbar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.35, 6), goldMat);
  crossbar.rotation.z = Math.PI * 0.5;
  crossbar.position.y = 4.25;
  group.add(crossbar);

  const finial = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.42, 6), goldMat);
  finial.position.y = 4.78;
  group.add(finial);

  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 2.0, 4, 6), clothMat);
  cloth.position.set(0, 3.2, 0.06);
  cloth.name = 'banner-cloth';
  group.add(cloth);

  const trim = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.12, 0.05), goldMat);
  trim.position.set(0, 2.22, 0.06);
  group.add(trim);

  return group;
}

function createStarfield(radius: number): THREE.Points {
  const count = 2400;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);

  let seed = 1337;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let i = 0; i < count; i++) {
    const u = rand() * 2 - 1;
    const theta = rand() * Math.PI * 2;
    const s = Math.sqrt(Math.max(0, 1 - u * u));
    positions[i * 3] = s * Math.cos(theta) * radius;
    positions[i * 3 + 1] = u * radius;
    positions[i * 3 + 2] = s * Math.sin(theta) * radius;

    const tint = rand();
    const brightness = 0.55 + rand() * 0.45;
    if (tint < 0.25) {
      colors[i * 3] = brightness * 0.82;
      colors[i * 3 + 1] = brightness * 0.9;
      colors[i * 3 + 2] = brightness;
    } else if (tint < 0.45) {
      colors[i * 3] = brightness;
      colors[i * 3 + 1] = brightness * 0.92;
      colors[i * 3 + 2] = brightness * 0.76;
    } else {
      colors[i * 3] = brightness;
      colors[i * 3 + 1] = brightness;
      colors[i * 3 + 2] = brightness;
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const mat = new THREE.PointsMaterial({
    size: 1.6,
    sizeAttenuation: false,
    vertexColors: true,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
  });
  const pts = new THREE.Points(geom, mat);
  pts.frustumCulled = false;
  pts.renderOrder = -10;
  return pts;
}

/**
 * Instanced upright conifer pine grove anchored flush on curved planetary terrain around the castle.
 */
function buildSurfacePineGrove(
  centerDir: Vec3d,
  world: SparseVoxelWorld,
): { group: THREE.Group; origin64: Vec3d } {
  const cfg = world.cfg;
  const up = normalize3(centerDir);
  const ref: Vec3d = Math.abs(up.y) < 0.9 ? { x: 0, y: 1, z: 0 } : { x: 1, y: 0, z: 0 };
  const east = normalize3(cross3(ref, up));
  const north = normalize3(cross3(up, east));

  const centerElev = Math.max(2, sampleEarthPlanet(up, cfg, true).elevationMeters);
  const origin64 = scale3(up, cfg.radiusMeters + centerElev);

  const group = new THREE.Group();
  const count = 46;

  const trunkGeom = new THREE.CylinderGeometry(0.18, 0.34, 2.6, 6);
  trunkGeom.translate(0, 1.3, 0);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3e24, roughness: 0.92, metalness: 0.0 });

  const foliageGeom = new THREE.ConeGeometry(1.85, 5.2, 7);
  foliageGeom.translate(0, 4.4, 0);
  const foliageMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.84, metalness: 0.0 });

  const upperCrownGeom = new THREE.ConeGeometry(1.25, 3.6, 7);
  upperCrownGeom.translate(0, 6.9, 0);

  const trunks = new THREE.InstancedMesh(trunkGeom, trunkMat, count);
  const crowns = new THREE.InstancedMesh(foliageGeom, foliageMat, count);
  const tops = new THREE.InstancedMesh(upperCrownGeom, foliageMat, count);

  // Guaranteed right-handed upright quaternion (det = +1)
  const uprightQuat = makeRightHandedSurfaceQuaternion(east, up);
  const dummyMat = new THREE.Matrix4();
  const posV = new THREE.Vector3();
  const scaleV = new THREE.Vector3();
  const col = new THREE.Color();

  let seed = 8842;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + (rand() - 0.5) * 0.28;
    const dist = 16 + rand() * 48;
    const dx = Math.cos(angle) * dist;
    const dz = Math.sin(angle) * dist;

    const worldGuess = add3(origin64, add3(scale3(east, dx), scale3(north, dz)));
    const treeDir = normalize3(worldGuess);
    const treeElev = sampleEarthPlanet(treeDir, cfg, true).elevationMeters;
    const treePos = scale3(treeDir, cfg.radiusMeters + treeElev - 0.25);
    const rel = toRte(treePos, origin64);

    const sc = 0.8 + rand() * 0.55;
    posV.set(rel.x, rel.y, rel.z);
    scaleV.set(sc, sc * (0.9 + rand() * 0.25), sc);
    dummyMat.compose(posV, uprightQuat, scaleV);

    trunks.setMatrixAt(i, dummyMat);
    crowns.setMatrixAt(i, dummyMat);
    tops.setMatrixAt(i, dummyMat);

    col.setRGB(0.06 + rand() * 0.05, 0.21 + rand() * 0.09, 0.08 + rand() * 0.04);
    crowns.setColorAt(i, col);
    col.multiplyScalar(1.16);
    tops.setColorAt(i, col);
  }

  trunks.instanceMatrix.needsUpdate = true;
  crowns.instanceMatrix.needsUpdate = true;
  tops.instanceMatrix.needsUpdate = true;
  if (crowns.instanceColor) crowns.instanceColor.needsUpdate = true;
  if (tops.instanceColor) tops.instanceColor.needsUpdate = true;

  trunks.frustumCulled = false;
  crowns.frustumCulled = false;
  tops.frustumCulled = false;

  group.add(trunks, crowns, tops);
  return { group, origin64 };
}

export const PlanetViewport = forwardRef<PlanetViewportHandle, PlanetViewportProps>(
  function PlanetViewport({ gameState, onTelemetry, onActionFeedback }, ref) {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const [contextLost, setContextLost] = useState(false);

    const gameStateRef = useRef(gameState);
    gameStateRef.current = gameState;
    const onTelemetryRef = useRef(onTelemetry);
    onTelemetryRef.current = onTelemetry;
    const onFeedbackRef = useRef(onActionFeedback);
    onFeedbackRef.current = onActionFeedback;

    const apiRef = useRef<PlanetViewportHandle | null>(null);

    useImperativeHandle(ref, () => ({
      setMode: (m) => apiRef.current?.setMode(m),
      flyToPreset: (p) => apiRef.current?.flyToPreset(p),
      teleportToUnitDir: (d, land) => apiRef.current?.teleportToUnitDir(d, land),
      returnToStarterKeep: () => apiRef.current?.returnToStarterKeep(),
      setSelectedBlock: (b) => apiRef.current?.setSelectedBlock(b),
      setSunAngleDeg: (deg) => apiRef.current?.setSunAngleDeg(deg),
      setCloudsVisible: (v) => apiRef.current?.setCloudsVisible(v),
      setMotionProfile: (p) => apiRef.current?.setMotionProfile(p),
      setReachMeters: (r) => apiRef.current?.setReachMeters(r),
      setGhostAccentHex: (hex) => apiRef.current?.setGhostAccentHex(hex),
      setAvatarConfig: (c) => apiRef.current?.setAvatarConfig(c),
      placeOrDigAhead: (dig) => apiRef.current?.placeOrDigAhead(dig),
      buildKeepAhead: (name) => apiRef.current?.buildKeepAhead(name),
      weaveOmniverseCitadel: (name) => apiRef.current?.weaveOmniverseCitadel(name),
      reclaimRealityAhead: () => apiRef.current?.reclaimRealityAhead(),
      triggerOmniversePulse: (kind) => apiRef.current?.triggerOmniversePulse(kind),
    }));

    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;

      const isSoftwareGl = detectSoftwareWebGL();
      const cfg = DEFAULT_PLANET_CONFIG;
      const R = cfg.radiusMeters;

      // 1. Renderer with logarithmicDepthBuffer & preserveDrawingBuffer for rock-solid frames
      const renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        logarithmicDepthBuffer: true,
        preserveDrawingBuffer: isSoftwareGl,
        powerPreference: 'high-performance',
      });
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.08;
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
      renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
      renderer.setClearColor(0x040710, 1);

      const canvas = renderer.domElement;
      canvas.style.display = 'block';
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      container.innerHTML = '';
      container.appendChild(canvas);

      const handleContextLost = (e: Event) => {
        e.preventDefault();
        setContextLost(true);
      };
      const handleContextRestored = () => setContextLost(false);
      canvas.addEventListener('webglcontextlost', handleContextLost);
      canvas.addEventListener('webglcontextrestored', handleContextRestored);

      // 2. Scene, Camera (locked at GPU origin via RTE!), Lighting & Studio Environment
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(
        56,
        (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight),
        0.15,
        R * 8,
      );
      camera.position.set(0, 0, 0);

      const pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      pmrem.dispose();

      const keyLight = new THREE.DirectionalLight(0xfff4e0, 2.6);
      const hemiLight = new THREE.HemisphereLight(0x8bc2ff, 0x2a3626, 0.95);
      scene.add(keyLight, hemiLight);

      // 3. Starfield & High-Res Orbital Earth Globe + Ocean / Cloud / Atmosphere Shells
      const stars = createStarfield(R * 4.5);
      const starsMat = stars.material as THREE.PointsMaterial;
      scene.add(stars);

      const { albedoTex, bumpTex } = bakeOrbitalPlanetTexture(cfg, isSoftwareGl ? 768 : 1024, isSoftwareGl ? 384 : 512);
      const maxAniso = renderer.capabilities.getMaxAnisotropy();
      albedoTex.anisotropy = maxAniso;
      bumpTex.anisotropy = maxAniso;

      const orbitalGlobeMat = createOrbitalGlobeMaterial(R, albedoTex, bumpTex);
      const surfaceMat = createPlanetSurfaceMaterial(R);
      const oceanMat = createOceanMaterial(R);
      const cloudMat = createCloudMaterial(R);
      const atmoMat = createAtmosphereMaterial(R);
      const voxelMat = createVoxelMaterial();

      const shellGeom = new THREE.SphereGeometry(1, isSoftwareGl ? 48 : 72, isSoftwareGl ? 32 : 52);

      // High-res textured globe shown smoothly from orbit down to ~18 km altitude
      const orbitalGlobeMesh = new THREE.Mesh(shellGeom, orbitalGlobeMat);
      orbitalGlobeMesh.frustumCulled = false;
      orbitalGlobeMesh.renderOrder = 0;

      const oceanMesh = new THREE.Mesh(shellGeom, oceanMat);
      oceanMesh.frustumCulled = false;
      oceanMesh.renderOrder = 1;

      const cloudMesh = new THREE.Mesh(shellGeom, cloudMat);
      cloudMesh.frustumCulled = false;
      cloudMesh.renderOrder = 3;

      const atmoMesh = new THREE.Mesh(shellGeom, atmoMat);
      atmoMesh.frustumCulled = false;
      atmoMesh.renderOrder = 4;

      scene.add(orbitalGlobeMesh, oceanMesh, cloudMesh, atmoMesh);

      const lodGroup = new THREE.Group();
      const localPatchGroup = new THREE.Group();
      const voxelGroup = new THREE.Group();
      const propGroup = new THREE.Group();
      scene.add(lodGroup, localPatchGroup, voxelGroup, propGroup);

      // Ghost placement wireframe box (exact right-handed orientation in walk mode)
      const ghostBox = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(1.03, 1.03, 1.03)),
        new THREE.LineBasicMaterial({ color: 0xf4c452, transparent: true, opacity: 0.9 }),
      );
      ghostBox.visible = false;
      ghostBox.renderOrder = 6;
      scene.add(ghostBox);

      // Bespoke 3D 100-Arm Infinite Omniverse Deity Avatar (The Anantakosha) for creatergame31@gmail.com
      const ownerAvatar = createOwnerCosmicAvatar('omniverse', 'equilibrium');
      ownerAvatar.root.visible = false;
      ownerAvatar.root.renderOrder = 5;
      scene.add(ownerAvatar.root);
      const avatarConfig: OwnerAvatarConfig = {
        visible: true,
        theme: 'omniverse',
        scale: 1,
        cameraView: 'third',
        cycleMode: 'equilibrium',
        orbitalDeityVisible: true,
        astralSky: false,
      };

      // 4. Deterministic Planet World + Starter Ironhold Citadel + Upright Pine Grove & Banners
      const voxelWorld = new SparseVoxelWorld(cfg);
      const player = new SphericalCharacterController(cfg);

      const starterDir = findScenicContinentalSpawn(cfg);
      const starterSample = sampleEarthPlanet(starterDir, cfg, true);
      const starterElev = Math.max(4, starterSample.elevationMeters);
      const starterKeepPos = scale3(starterDir, R + starterElev);
      voxelWorld.stampCastleKeep(starterKeepPos, 'Ironhold Citadel');

      // Spawn player 18 meters away facing Ironhold Citadel's sunlit front gate!
      const refAxis: Vec3d = Math.abs(starterDir.y) < 0.9 ? { x: 0, y: 1, z: 0 } : { x: 1, y: 0, z: 0 };
      const starterEast = normalize3(cross3(refAxis, starterDir));
      const starterNorth = normalize3(cross3(starterDir, starterEast));
      const playerSpawnPos = add3(starterKeepPos, scale3(starterNorth, -18));
      const playerSpawnDir = normalize3(playerSpawnPos);
      player.spawnOnSurface(playerSpawnDir, voxelWorld, starterNorth);

      const surfaceProps: Array<{ obj: THREE.Object3D; origin64: Vec3d }> = [];
      const pineGrove = buildSurfacePineGrove(starterDir, voxelWorld);
      propGroup.add(pineGrove.group);
      surfaceProps.push({ obj: pineGrove.group, origin64: pineGrove.origin64 });

      const addGateBanner = (offsetEast: number, offsetNorth: number) => {
        const banner = createBannerPropGroup();
        const bWorldGuess = add3(
          starterKeepPos,
          add3(scale3(starterEast, offsetEast), scale3(starterNorth, offsetNorth)),
        );
        const bDir = normalize3(bWorldGuess);
        const bElev = sampleEarthPlanet(bDir, cfg, true).elevationMeters;
        const bOrigin = scale3(bDir, R + bElev);
        banner.quaternion.copy(makeRightHandedSurfaceQuaternion(starterEast, bDir));
        propGroup.add(banner);
        surfaceProps.push({ obj: banner, origin64: bOrigin });
      };
      addGateBanner(-3.0, -6.2);
      addGateBanner(3.0, -6.2);

      // Dynamic 240m curved walkable terrain patch around the player (instant solid ground!)
      let activeLocalPatch: LocalSurfacePatch | null = null;
      const ensureLocalSurfacePatch = (centerDir: Vec3d) => {
        if (activeLocalPatch) {
          const arcDistM = length3(sub3(centerDir, activeLocalPatch.centerDir)) * R;
          if (arcDistM < 45) return;
          localPatchGroup.remove(activeLocalPatch.mesh);
          activeLocalPatch.mesh.geometry.dispose();
        }
        activeLocalPatch = buildLocalSurfacePatch(
          centerDir,
          cfg,
          surfaceMat,
          isSoftwareGl ? 42 : 56,
          140,
        );
        localPatchGroup.add(activeLocalPatch.mesh);
      };
      ensureLocalSurfacePatch(playerSpawnDir);

      // 5. Budgeted Quadtree LOD Streamer with Crack-Hiding Skirts
      const buildGpuLodChunk = (data: PlanetChunkMeshData): GpuLodChunk => {
        const geom = new THREE.BufferGeometry();
        geom.setAttribute('position', new THREE.BufferAttribute(data.positions, 3));
        geom.setAttribute('normal', new THREE.BufferAttribute(data.normals, 3));
        geom.setAttribute('color', new THREE.BufferAttribute(data.colors, 3, true));
        geom.setIndex(new THREE.BufferAttribute(data.indices, 1));
        const mesh = new THREE.Mesh(geom, surfaceMat);
        mesh.frustumCulled = false;
        mesh.visible = false;
        lodGroup.add(mesh);
        return { mesh, origin64: data.chunkOrigin64 };
      };

      const destroyGpuLodChunk = (chunk: GpuLodChunk) => {
        lodGroup.remove(chunk.mesh);
        chunk.mesh.geometry.dispose();
      };

      const lodStreamer = new PlanetLodStreamer<GpuLodChunk>(cfg, buildGpuLodChunk, destroyGpuLodChunk, {
        maxDepth: 20,
        maxCacheSize: isSoftwareGl ? 140 : 260,
        gridSize: isSoftwareGl ? 14 : 20,
      });
      lodStreamer.primeRoots();

      // 6. Greedy-Meshed Sparse Voxel Chunk Cache
      const voxelMeshCache = new Map<string, GpuVoxelChunk>();

      const rebuildVoxelChunkById = (keyId: string) => {
        const old = voxelMeshCache.get(keyId);
        if (old) {
          voxelGroup.remove(old.mesh);
          old.mesh.geometry.dispose();
          voxelMeshCache.delete(keyId);
        }
        const key = voxelWorld.getChunkKeyById(keyId);
        if (!key) return;
        const built = buildGreedyVoxelChunkRTE(key, voxelWorld);
        if (built.quadCount === 0) return;

        const geom = new THREE.BufferGeometry();
        geom.setAttribute('position', new THREE.BufferAttribute(built.positions, 3));
        geom.setAttribute('normal', new THREE.BufferAttribute(built.normals, 3));
        geom.setAttribute('uv', new THREE.BufferAttribute(built.uvs, 2));
        geom.setAttribute('color', new THREE.BufferAttribute(built.colors, 3, true));
        geom.setIndex(new THREE.BufferAttribute(built.indices, 1));
        const mesh = new THREE.Mesh(geom, voxelMat);
        mesh.frustumCulled = false;
        mesh.renderOrder = 2;
        voxelGroup.add(mesh);
        voxelMeshCache.set(keyId, { mesh, origin64: built.chunkOrigin64 });
      };

      const syncDirtyVoxelChunks = () => {
        const dirty = voxelWorld.consumeDirtyChunkIds();
        for (const id of dirty) {
          rebuildVoxelChunkById(id);
        }
        const castles = voxelWorld.getCastles();
        const updateCastleUniforms = (mat: THREE.ShaderMaterial) => {
          const dirs = mat.uniforms.uCastleDirs.value as THREE.Vector3[];
          const count = Math.min(castles.length, dirs.length);
          for (let i = 0; i < count; i++) {
            dirs[i].set(castles[i].unitDir.x, castles[i].unitDir.y, castles[i].unitDir.z);
          }
          mat.uniforms.uCastleCount.value = count;
        };
        updateCastleUniforms(surfaceMat);
        updateCastleUniforms(orbitalGlobeMat);
      };
      syncDirtyVoxelChunks();

      // 7. Camera Orbit & Walk State — default sun illuminates starter hemisphere & Ironhold front gate!
      const starterLatLon = unitSphereToLatLon(starterDir);
      let mode: CameraMode = 'orbit';
      let orbitLonRad = (starterLatLon.lonDeg * Math.PI) / 180 + 0.15;
      let orbitLatRad = clamp((starterLatLon.latDeg * Math.PI) / 180 + 0.08, -1.35, 1.35);
      let orbitAltitudeM = R * 2.15;
      let targetOrbitLonRad = orbitLonRad;
      let targetOrbitLatRad = orbitLatRad;
      let targetOrbitAltitudeM = orbitAltitudeM;

      let walkPitchRad = 0.04; // Slightly upward to frame the tall towers of Ironhold Citadel!
      let selectedBlock: BlockId = BlockId.CastleStone;
      let editReachMeters = 4.4;
      // Align sun ~28 degrees off the starter continent's longitude so both orbit & castle front are sunlit
      let sunAngleRad = (starterLatLon.lonDeg * Math.PI) / 180 - 0.35;
      let cloudsVisible = true;

      const keysDown = new Set<string>();
      let jumpQueued = false;
      let dragging = false;
      let dragMoved = false;
      let lastPointerX = 0;
      let lastPointerY = 0;
      let pendingYawDelta = 0;

      const clearInputs = () => {
        keysDown.clear();
        jumpQueued = false;
        dragging = false;
      };

      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
        const code = e.code;
        if (
          code === 'KeyW' ||
          code === 'KeyA' ||
          code === 'KeyS' ||
          code === 'KeyD' ||
          code === 'KeyE' ||
          code === 'KeyQ' ||
          code === 'Space' ||
          code === 'ControlLeft' ||
          code === 'ArrowUp' ||
          code === 'ArrowDown' ||
          code === 'ArrowLeft' ||
          code === 'ArrowRight' ||
          code === 'ShiftLeft' ||
          code === 'ShiftRight'
        ) {
          keysDown.add(code);
        }
        if (code === 'Space' && gameStateRef.current === 'playing' && mode === 'walk') {
          e.preventDefault();
          if (!e.repeat) jumpQueued = true;
        }
      };

      const handleKeyUp = (e: KeyboardEvent) => {
        keysDown.delete(e.code);
      };

      const handlePointerDown = (e: PointerEvent) => {
        if (gameStateRef.current !== 'playing') return;
        dragging = true;
        dragMoved = false;
        lastPointerX = e.clientX;
        lastPointerY = e.clientY;
        canvas.setPointerCapture?.(e.pointerId);
      };

      const handlePointerMove = (e: PointerEvent) => {
        if (!dragging || gameStateRef.current !== 'playing') return;
        const dx = e.clientX - lastPointerX;
        const dy = e.clientY - lastPointerY;
        if (Math.abs(dx) + Math.abs(dy) > 3) dragMoved = true;
        lastPointerX = e.clientX;
        lastPointerY = e.clientY;

        if (mode === 'orbit') {
          const speedScale = clamp(orbitAltitudeM / (R * 1.4), 0.0004, 1.0);
          targetOrbitLonRad -= dx * 0.0045 * speedScale;
          targetOrbitLatRad = clamp(targetOrbitLatRad + dy * 0.0045 * speedScale, -1.48, 1.48);
        } else {
          pendingYawDelta += dx * 0.0042;
          walkPitchRad = clamp(walkPitchRad - dy * 0.0038, -1.35, 1.35);
        }
      };

      const handlePointerUp = (e: PointerEvent) => {
        if (!dragging) return;
        dragging = false;
        canvas.releasePointerCapture?.(e.pointerId);
        if (!dragMoved && mode === 'walk' && gameStateRef.current === 'playing') {
          const isDig = e.button === 2 || selectedBlock === BlockId.Air;
          placeOrDigAhead(isDig);
        }
      };

      const handleContextMenu = (e: MouseEvent) => e.preventDefault();

      const handleWheel = (e: WheelEvent) => {
        if (gameStateRef.current !== 'playing' || mode !== 'orbit') return;
        e.preventDefault();
        const factor = Math.exp(e.deltaY * 0.0014);
        targetOrbitAltitudeM = clamp(targetOrbitAltitudeM * factor, 350, R * 3.4);
      };

      const getWalkLookDir = (): Vec3d =>
        normalize3(
          add3(
            scale3(player.forward, Math.cos(walkPitchRad)),
            scale3(player.up, Math.sin(walkPitchRad)),
          ),
        );

      const getTargetEditPoint = (): Vec3d => {
        const eye = add3(player.pos64, scale3(player.up, 1.72));
        const look = getWalkLookDir();
        return add3(eye, scale3(look, editReachMeters));
      };

      const placeOrDigAhead = (dig = false) => {
        if (mode !== 'walk') return;
        const targetPt = getTargetEditPoint();
        const vc = voxelWorld.worldPosToVoxel(targetPt);
        const blockToSet = dig ? BlockId.Air : selectedBlock;
        voxelWorld.setVoxel(vc, blockToSet);
        syncDirtyVoxelChunks();
        if (blockToSet === BlockId.Air) {
          soundFx.playBlockDig();
          onFeedbackRef.current?.('Cleared 1 m voxel block');
        } else {
          soundFx.playBlockPlace();
          onFeedbackRef.current?.('Placed voxel block on curved surface');
        }
      };

      const buildKeepAhead = (customName?: string) => {
        const anchorDir =
          mode === 'walk'
            ? normalize3(add3(player.pos64, scale3(player.forward, 16)))
            : {
                x: Math.cos(orbitLatRad) * Math.cos(orbitLonRad),
                y: Math.sin(orbitLatRad),
                z: Math.cos(orbitLatRad) * Math.sin(orbitLonRad),
              };
        const elev = Math.max(4, sampleEarthPlanet(anchorDir, cfg, true).elevationMeters);
        const keepPos = scale3(anchorDir, R + elev);
        const keepIndex = voxelWorld.getCastles().length + 1;
        const keepName = customName || `Bastion Keep #${keepIndex}`;
        voxelWorld.stampCastleKeep(keepPos, keepName);
        syncDirtyVoxelChunks();
        soundFx.playCastleBuilt();
        onFeedbackRef.current?.(`Constructed ${keepName} (${voxelWorld.getStats().vrvdBytes} B VRVD)`);
      };

      const switchMode = (nextMode: CameraMode) => {
        if (nextMode === mode) return;
        mode = nextMode;
        soundFx.playModeShift();
        if (nextMode === 'walk') {
          const camDir: Vec3d = {
            x: Math.cos(orbitLatRad) * Math.cos(orbitLonRad),
            y: Math.sin(orbitLatRad),
            z: Math.cos(orbitLatRad) * Math.sin(orbitLonRad),
          };
          const sample = sampleEarthPlanet(camDir, cfg, true);
          if (sample.elevationMeters > 2) {
            player.spawnOnSurface(camDir, voxelWorld);
          } else {
            player.spawnOnSurface(playerSpawnDir, voxelWorld, starterNorth);
          }
          ensureLocalSurfacePatch(player.up);
          walkPitchRad = 0.04;
        } else {
          const ll = unitSphereToLatLon(player.up);
          orbitLatRad = targetOrbitLatRad = (ll.latDeg * Math.PI) / 180;
          orbitLonRad = targetOrbitLonRad = (ll.lonDeg * Math.PI) / 180;
          orbitAltitudeM = Math.max(3000, player.getAltitudeMeters() + 2000);
          targetOrbitAltitudeM = R * 1.55;
        }
      };

      const flyToPreset = (preset: AltitudePreset) => {
        if (preset === 'surface') {
          player.spawnOnSurface(playerSpawnDir, voxelWorld, starterNorth);
          ensureLocalSurfacePatch(player.up);
          mode = 'walk';
          walkPitchRad = 0.04;
          soundFx.playModeShift();
          return;
        }
        if (mode === 'walk') {
          const ll = unitSphereToLatLon(player.up);
          orbitLatRad = targetOrbitLatRad = (ll.latDeg * Math.PI) / 180;
          orbitLonRad = targetOrbitLonRad = (ll.lonDeg * Math.PI) / 180;
          orbitAltitudeM = 4000;
          mode = 'orbit';
          soundFx.playModeShift();
        }
        if (preset === 'orbit') targetOrbitAltitudeM = R * 1.65;
        if (preset === 'atmosphere') targetOrbitAltitudeM = 140_000;
        if (preset === 'flyby') targetOrbitAltitudeM = 12_000;
      };

      const teleportToUnitDir = (dir: Vec3d, landOnSurface = false) => {
        const d = normalize3(dir);
        const ll = unitSphereToLatLon(d);
        targetOrbitLatRad = (ll.latDeg * Math.PI) / 180;
        targetOrbitLonRad = (ll.lonDeg * Math.PI) / 180;
        if (landOnSurface) {
          orbitLatRad = targetOrbitLatRad;
          orbitLonRad = targetOrbitLonRad;
          player.spawnOnSurface(d, voxelWorld);
          ensureLocalSurfacePatch(player.up);
          mode = 'walk';
          walkPitchRad = 0.02;
        } else if (mode === 'walk') {
          player.spawnOnSurface(d, voxelWorld);
          ensureLocalSurfacePatch(player.up);
        } else {
          targetOrbitAltitudeM = Math.min(targetOrbitAltitudeM, R * 1.25);
        }
        soundFx.playModeShift();
      };

      const returnToStarterKeep = () => {
        player.spawnOnSurface(playerSpawnDir, voxelWorld, starterNorth);
        ensureLocalSurfacePatch(player.up);
        mode = 'walk';
        walkPitchRad = 0.04;
        soundFx.playModeShift();
        onFeedbackRef.current?.('Returned to Ironhold Citadel');
      };

      const weaveOmniverseCitadel = (customName?: string) => {
        const anchorDir =
          mode === 'walk'
            ? normalize3(add3(player.pos64, scale3(player.forward, 22 * Math.max(1, Math.min(avatarConfig.scale, 3)))))
            : {
                x: Math.cos(orbitLatRad) * Math.cos(orbitLonRad),
                y: Math.sin(orbitLatRad),
                z: Math.cos(orbitLatRad) * Math.sin(orbitLonRad),
              };
        const elev = Math.max(4, sampleEarthPlanet(anchorDir, cfg, true).elevationMeters);
        const keepPos = scale3(anchorDir, R + elev);
        const keepIndex = voxelWorld.getCastles().length + 1;
        const keepName = customName || `Anantakosha Omniverse Sanctum #${keepIndex}`;
        const landmark = voxelWorld.stampOmniverseGrandCitadel(keepPos, keepName);
        syncDirtyVoxelChunks();
        ownerAvatar.triggerPulse('weaving');
        soundFx.playCastleBuilt();
        onFeedbackRef.current?.(`The Weaving · Raised ${keepName} (${landmark.blockCount} voxels)`);
      };

      const reclaimRealityAhead = () => {
        const targetPos =
          mode === 'walk'
            ? add3(player.pos64, scale3(player.forward, 18))
            : scale3(
                {
                  x: Math.cos(orbitLatRad) * Math.cos(orbitLonRad),
                  y: Math.sin(orbitLatRad),
                  z: Math.cos(orbitLatRad) * Math.sin(orbitLonRad),
                },
                R,
              );
        const res = voxelWorld.reclaimArea(targetPos, 36);
        syncDirtyVoxelChunks();
        ownerAvatar.triggerPulse('reclamation');
        soundFx.playModeShift();
        onFeedbackRef.current?.(
          res.reclaimedVoxels > 0
            ? `The Reclamation · Dissolved ${res.reclaimedVoxels} voxels into cosmic stardust`
            : 'The Reclamation · Reality wave swept pure earth (0 structures in range)',
        );
      };

      apiRef.current = {
        setMode: switchMode,
        flyToPreset,
        teleportToUnitDir,
        returnToStarterKeep,
        setSelectedBlock: (b) => {
          selectedBlock = b;
        },
        setSunAngleDeg: (deg) => {
          sunAngleRad = (deg * Math.PI) / 180;
        },
        setCloudsVisible: (v) => {
          cloudsVisible = v;
        },
        setMotionProfile: (p) => {
          player.setMotionProfile(p);
        },
        setReachMeters: (r) => {
          editReachMeters = clamp(r, 3.0, 80.0);
        },
        setGhostAccentHex: (hex) => {
          (ghostBox.material as THREE.LineBasicMaterial).color.set(hex);
        },
        setAvatarConfig: (next) => {
          if (next.visible !== undefined) avatarConfig.visible = next.visible;
          if (next.theme !== undefined) {
            avatarConfig.theme = next.theme;
            ownerAvatar.setTheme(next.theme);
          }
          if (next.scale !== undefined) {
            avatarConfig.scale = clamp(next.scale, 0.5, 80);
          }
          if (next.cameraView !== undefined) {
            avatarConfig.cameraView = next.cameraView;
          }
          if (next.cycleMode !== undefined) {
            avatarConfig.cycleMode = next.cycleMode;
            ownerAvatar.setCycleMode(next.cycleMode);
          }
          if (next.orbitalDeityVisible !== undefined) {
            avatarConfig.orbitalDeityVisible = next.orbitalDeityVisible;
          }
          if (next.astralSky !== undefined) {
            avatarConfig.astralSky = next.astralSky;
          }
        },
        placeOrDigAhead,
        buildKeepAhead,
        weaveOmniverseCitadel,
        reclaimRealityAhead,
        triggerOmniversePulse: (kind) => {
          ownerAvatar.triggerPulse(kind);
          soundFx.playModeShift();
        },
      };

      window.addEventListener('keydown', handleKeyDown);
      window.addEventListener('keyup', handleKeyUp);
      window.addEventListener('blur', clearInputs);
      canvas.addEventListener('pointerdown', handlePointerDown);
      canvas.addEventListener('pointermove', handlePointerMove);
      canvas.addEventListener('pointerup', handlePointerUp);
      canvas.addEventListener('contextmenu', handleContextMenu);
      canvas.addEventListener('wheel', handleWheel, { passive: false });

      // Reusable scratch math objects (Zero GC inside render loop)
      const _sunVec = new THREE.Vector3();
      const _camMat = new THREE.Matrix4();
      const _rightV = new THREE.Vector3();
      const _upV = new THREE.Vector3();
      const _backV = new THREE.Vector3();

      let lastTimeMs = performance.now();
      let elapsedS = 0;
      let lastHudPushMs = 0;
      let frameId = 0;
      let disposed = false;

      const drawSingleFrame = () => {
        const nowMs = performance.now();
        const dt = clamp((nowMs - lastTimeMs) * 0.001, 0.001, 0.05);
        lastTimeMs = nowMs;

        const state = gameStateRef.current;
        if (state !== 'paused') {
          elapsedS += dt;
        }

        if (state === 'title') {
          targetOrbitLonRad += dt * 0.045;
        }

        _sunVec.set(Math.cos(sunAngleRad), 0.42, Math.sin(sunAngleRad)).normalize();
        keyLight.position.copy(_sunVec).multiplyScalar(120);

        let camPos64: Vec3d;
        let camRight: Vec3d;
        let camUp: Vec3d;
        let camForward: Vec3d;

        if (mode === 'orbit' || state === 'title') {
          const dampK = 1 - Math.exp(-7.5 * dt);
          orbitLonRad += (targetOrbitLonRad - orbitLonRad) * dampK;
          orbitLatRad += (targetOrbitLatRad - orbitLatRad) * dampK;
          const logCur = Math.log(orbitAltitudeM);
          const logTgt = Math.log(targetOrbitAltitudeM);
          orbitAltitudeM = Math.exp(logCur + (logTgt - logCur) * dampK);

          if (state === 'playing' && mode === 'orbit') {
            const panSpeed = clamp(orbitAltitudeM / (R * 1.4), 0.0005, 1.0) * 0.8 * dt;
            if (keysDown.has('KeyA') || keysDown.has('ArrowLeft')) targetOrbitLonRad -= panSpeed;
            if (keysDown.has('KeyD') || keysDown.has('ArrowRight')) targetOrbitLonRad += panSpeed;
            if (keysDown.has('KeyW') || keysDown.has('ArrowUp')) {
              targetOrbitLatRad = clamp(targetOrbitLatRad + panSpeed, -1.45, 1.45);
            }
            if (keysDown.has('KeyS') || keysDown.has('ArrowDown')) {
              targetOrbitLatRad = clamp(targetOrbitLatRad - panSpeed, -1.45, 1.45);
            }
          }

          const cosLat = Math.cos(orbitLatRad);
          const camDir: Vec3d = {
            x: cosLat * Math.cos(orbitLonRad),
            y: Math.sin(orbitLatRad),
            z: cosLat * Math.sin(orbitLonRad),
          };
          camPos64 = scale3(camDir, R + orbitAltitudeM);
          camForward = scale3(camDir, -1);
          const worldUp: Vec3d = Math.abs(camDir.y) < 0.99 ? { x: 0, y: 1, z: 0 } : { x: 0, y: 0, z: 1 };
          camRight = normalize3(cross3(camForward, worldUp));
          camUp = normalize3(cross3(camRight, camForward));

          // On the Title Screen, subtly aim slightly left so the rotating Earth sits heroically on the right!
          if (state === 'title') {
            camForward = normalize3(add3(camForward, scale3(camRight, -0.22)));
            camRight = normalize3(cross3(camForward, camUp));
            camUp = normalize3(cross3(camRight, camForward));
          }
          ghostBox.visible = false;
        } else {
          if (state === 'playing') {
            const fwdAxis =
              (keysDown.has('KeyW') || keysDown.has('ArrowUp') ? 1 : 0) -
              (keysDown.has('KeyS') || keysDown.has('ArrowDown') ? 1 : 0);
            const strafeAxis =
              (keysDown.has('KeyD') || keysDown.has('ArrowRight') ? 1 : 0) -
              (keysDown.has('KeyA') || keysDown.has('ArrowLeft') ? 1 : 0);
            const sprint = keysDown.has('ShiftLeft') || keysDown.has('ShiftRight');
            const ascendAxis =
              (keysDown.has('Space') || keysDown.has('KeyE') ? 1 : 0) -
              (keysDown.has('KeyQ') || keysDown.has('ControlLeft') ? 1 : 0);

            player.step(
              dt,
              {
                forwardAxis: fwdAxis,
                strafeAxis,
                yawDeltaRad: pendingYawDelta,
                jumpPressed: jumpQueued,
                sprint,
                ascendAxis,
              },
              voxelWorld,
            );
            pendingYawDelta = 0;
            jumpQueued = false;
            ensureLocalSurfacePatch(player.up);
          }

          // Position & orient camera according to First-Person, Third-Person, or Hero Front Showcase view
          const scale = avatarConfig.scale;
          const showAvatar = avatarConfig.visible && avatarConfig.cameraView !== 'first';

          if (showAvatar && avatarConfig.cameraView === 'showcase') {
            // Monumental Front Showcase camera framing all 100 Celestial Arms, 100 Infinity Omniverses,
            // both colossal foreground galaxy palms, god-rays corona, and the Halo of Absolute Causality
            const frontOffset = add3(
              add3(scale3(player.forward, 6.9 * scale), scale3(player.right, 1.35 * scale)),
              scale3(player.up, 2.95 * scale),
            );
            camPos64 = add3(player.pos64, frontOffset);
            const lookTarget = add3(player.pos64, scale3(player.up, 2.45 * scale));
            camForward = normalize3(sub3(lookTarget, camPos64));
            camRight = normalize3(cross3(camForward, player.up));
            camUp = normalize3(cross3(camRight, camForward));
          } else if (showAvatar && avatarConfig.cameraView === 'third') {
            // Grand over-the-shoulder 3rd-person view behind the 100-Arm Infinite Weaver
            const lookDir = getWalkLookDir();
            const camBack = add3(
              add3(scale3(lookDir, -8.2 * scale), scale3(player.up, 4.05 * scale)),
              scale3(player.right, 0.9 * scale),
            );
            camPos64 = add3(player.pos64, camBack);
            const lookTarget = add3(
              add3(player.pos64, scale3(player.up, 2.75 * scale)),
              scale3(lookDir, 14.0 * scale),
            );
            camForward = normalize3(sub3(lookTarget, camPos64));
            camRight = normalize3(cross3(camForward, player.up));
            camUp = normalize3(cross3(camRight, camForward));
          } else {
            camPos64 = add3(player.pos64, scale3(player.up, 1.75));
            camForward = getWalkLookDir();
            camRight = player.right;
            camUp = normalize3(cross3(camRight, camForward));
          }

          // Update 3D Cosmic Sovereign Avatar transform & animation on curved planet surface
          ownerAvatar.root.visible = showAvatar;
          if (showAvatar) {
            const avatarRte = toRte(player.pos64, camPos64);
            ownerAvatar.root.position.set(avatarRte.x, avatarRte.y, avatarRte.z);
            ownerAvatar.root.quaternion.copy(makeRightHandedSurfaceQuaternion(player.right, player.up));
            ownerAvatar.root.scale.setScalar(scale);
            ownerAvatar.skinMat.uniforms.uSunDir.value.copy(_sunVec);
            ownerAvatar.update(elapsedS, length3(player.vel64), player.flying);
          }

          // Ghost placement box aligned cleanly with right-handed surface frame (det = +1)
          const targetPt = getTargetEditPoint();
          const targetVc = voxelWorld.worldPosToVoxel(targetPt);
          const targetCenter64 = voxelWorld.voxelToWorldPos(targetVc);
          const ghostRte = toRte(targetCenter64, camPos64);
          ghostBox.position.set(ghostRte.x, ghostRte.y, ghostRte.z);
          ghostBox.quaternion.copy(makeRightHandedSurfaceQuaternion(player.right, player.up));
          ghostBox.visible = state === 'playing' && avatarConfig.cameraView !== 'showcase';
        }

        const camAltM = Math.max(0, length3(camPos64) - R);

        // Galactic Orbital Manifestation: The Anantakosha frames the entire 1,000,000 km planet in a 360° 100-Arm Cosmic Halo!
        if (mode === 'orbit' || state === 'title') {
          const showGalacticDeity =
            avatarConfig.visible && avatarConfig.orbitalDeityVisible && camAltM > R * 0.45;
          ownerAvatar.root.visible = showGalacticDeity;
          if (showGalacticDeity) {
            const planetCenterRte = scale3(camPos64, -1);
            const planetRay = normalize3(planetCenterRte);
            const galacticScale = R * 0.72;
            // Align the 100-arm concentric halo center (y_local ≈ 2.94) directly behind the planet's exact visual center
            const behindPlanet = add3(
              planetCenterRte,
              add3(
                scale3(planetRay, R * 1.08),
                scale3(camUp, -2.94 * galacticScale),
              ),
            );
            const deityRight = normalize3(cross3(planetRay, camUp));
            const deityUp = normalize3(cross3(deityRight, planetRay));
            ownerAvatar.root.position.set(behindPlanet.x, behindPlanet.y, behindPlanet.z);
            ownerAvatar.root.quaternion.copy(
              makeRightHandedSurfaceQuaternion(scale3(deityRight, -1), deityUp),
            );
            ownerAvatar.root.scale.setScalar(galacticScale);
            ownerAvatar.skinMat.uniforms.uSunDir.value.copy(_sunVec);
            ownerAvatar.update(elapsedS, 0, true);
          }
        }

        // Right-handed camera basis at GPU origin (0,0,0)
        _rightV.set(camRight.x, camRight.y, camRight.z);
        _upV.set(camUp.x, camUp.y, camUp.z);
        _backV.set(-camForward.x, -camForward.y, -camForward.z);
        _camMat.makeBasis(_rightV, _upV, _backV);
        camera.quaternion.setFromRotationMatrix(_camMat);
        camera.position.set(0, 0, 0);

        const subDir = normalize3(camPos64);
        const sunElevAtCam = subDir.x * _sunVec.x + subDir.y * _sunVec.y + subDir.z * _sunVec.z;

        // Fade starfield smoothly away during sunlit surface daytime — UNLESS Aethel-Singularity Astral Sky is invoked!
        const inAtmoFactor = 1 - clamp((camAltM - 15_000) / 160_000, 0, 1);
        const daySkyFactor = clamp((sunElevAtCam + 0.1) / 0.35, 0, 1);
        const astralSurfaceActive = mode === 'walk' && avatarConfig.astralSky;
        starsMat.opacity = astralSurfaceActive
          ? 1.0
          : clamp(0.92 * (1 - inAtmoFactor * daySkyFactor), 0.0, 0.92);
        atmoMesh.visible = !astralSurfaceActive;

        const planetCenterX = -camPos64.x;
        const planetCenterY = -camPos64.y;
        const planetCenterZ = -camPos64.z;

        orbitalGlobeMat.uniforms.uSunDir.value.copy(_sunVec);
        orbitalGlobeMat.uniforms.uPlanetCenterRTE.value.set(planetCenterX, planetCenterY, planetCenterZ);
        orbitalGlobeMat.uniforms.uTime.value = elapsedS;

        surfaceMat.uniforms.uSunDir.value.copy(_sunVec);
        surfaceMat.uniforms.uPlanetCenterRTE.value.set(planetCenterX, planetCenterY, planetCenterZ);

        oceanMat.uniforms.uSunDir.value.copy(_sunVec);
        oceanMat.uniforms.uPlanetCenterRTE.value.set(planetCenterX, planetCenterY, planetCenterZ);
        oceanMat.uniforms.uTime.value = elapsedS;

        cloudMat.uniforms.uSunDir.value.copy(_sunVec);
        cloudMat.uniforms.uPlanetCenterRTE.value.set(planetCenterX, planetCenterY, planetCenterZ);
        cloudMat.uniforms.uTime.value = elapsedS;
        cloudMat.uniforms.uCloudOpacity.value = cloudsVisible ? 0.9 : 0.0;
        cloudMat.uniforms.uCamAltMeters.value = camAltM;

        atmoMat.uniforms.uSunDir.value.copy(_sunVec);
        atmoMat.uniforms.uPlanetCenterRTE.value.set(planetCenterX, planetCenterY, planetCenterZ);

        voxelMat.uniforms.uSunDir.value.copy(_sunVec);
        voxelMat.uniforms.uTime.value = elapsedS;

        // Seamless orbital-to-surface layering:
        // - Above 18 km: crisp 1024x512 orbital Earth globe with relief + clouds + atmosphere
        // - Below 18 km: Quadtree LOD horizon + 280m curved local walkable terrain + ocean shell + voxel castles
        const isHighOrbit = camAltM > 18_000;
        orbitalGlobeMesh.visible = isHighOrbit;
        oceanMesh.visible = !isHighOrbit;
        lodGroup.visible = !isHighOrbit;

        const visibleLod = lodStreamer.update(camPos64, isSoftwareGl ? 3 : 6);
        if (!isHighOrbit) {
          for (let i = 0; i < lodGroup.children.length; i++) {
            lodGroup.children[i].visible = false;
          }
          for (const chunk of visibleLod) {
            const rte = toRte(chunk.origin64, camPos64);
            chunk.mesh.position.set(rte.x, rte.y, rte.z);
            chunk.mesh.visible = true;
          }
        }

        const showNearSurface = camAltM < 18_000;
        localPatchGroup.visible = showNearSurface;
        voxelGroup.visible = showNearSurface;
        propGroup.visible = showNearSurface;

        if (showNearSurface) {
          if (activeLocalPatch) {
            const pRte = toRte(activeLocalPatch.origin64, camPos64);
            activeLocalPatch.mesh.position.set(pRte.x, pRte.y, pRte.z);
          }
          for (const vc of voxelMeshCache.values()) {
            const rte = toRte(vc.origin64, camPos64);
            vc.mesh.position.set(rte.x, rte.y, rte.z);
          }
          for (const p of surfaceProps) {
            const rte = toRte(p.origin64, camPos64);
            p.obj.position.set(rte.x, rte.y, rte.z);
            const cloth = p.obj.getObjectByName('banner-cloth');
            if (cloth) {
              cloth.rotation.y = Math.sin(elapsedS * 3.1) * 0.16;
            }
          }
        }

        renderer.render(scene, camera);

        if (nowMs - lastHudPushMs > 165) {
          lastHudPushMs = nowMs;
          const ll = unitSphereToLatLon(subDir);
          const sample = sampleEarthPlanet(subDir, cfg, mode === 'walk');
          const vStats = voxelWorld.getStats();
          const vrvdPreview = voxelWorld.exportVrvdSnapshot().slice(0, 6).map((item) => ({
            key: item.key,
            hexPreview: item.hexPreview,
            byteLength: item.bytes.byteLength,
          }));

          onTelemetryRef.current({
            mode,
            latDeg: ll.latDeg,
            lonDeg: ll.lonDeg,
            altitudeMeters: mode === 'walk' ? player.getAltitudeMeters() : camAltM,
            groundElevationMeters: sample.elevationMeters,
            biome: sample.biome,
            temperatureC: sample.temperatureC,
            maxLodDepth: mode === 'walk' ? Math.max(20, lodStreamer.lastMaxVisibleDepth) : lodStreamer.lastMaxVisibleDepth,
            cachedLodChunks: lodStreamer.getCachedCount(),
            modifiedVoxelChunks: vStats.modifiedChunks,
            editedVoxels: vStats.editedVoxels,
            vrvdBytes: vStats.vrvdBytes,
            castleCount: vStats.castleCount,
            grounded: player.grounded,
            swimming: player.swimming,
            castles: voxelWorld.getCastles(),
            vrvdPreview,
          });
        }
      };

      const handleResize = () => {
        const w = container.clientWidth || window.innerWidth;
        const h = container.clientHeight || window.innerHeight;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        drawSingleFrame();
      };
      const resizeObserver = new ResizeObserver(handleResize);
      resizeObserver.observe(container);

      const afterDraw = (cb: () => void) => {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        if (typeof gl.fenceSync === 'function') {
          const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
          gl.flush();
          const poll = () => {
            if (disposed) {
              if (sync) gl.deleteSync(sync);
              return;
            }
            const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
            if (state === gl.UNSIGNALED) {
              frameId = window.setTimeout(poll, 5);
            } else {
              if (sync) gl.deleteSync(sync);
              frameId = window.setTimeout(cb, 80);
            }
          };
          frameId = window.setTimeout(poll, 5);
        } else {
          frameId = window.setTimeout(cb, 85);
        }
      };

      const tick = () => {
        if (disposed) return;
        drawSingleFrame();
        if (isSoftwareGl) {
          afterDraw(tick);
        } else {
          frameId = window.requestAnimationFrame(tick);
        }
      };

      tick();

      return () => {
        disposed = true;
        window.cancelAnimationFrame(frameId);
        window.clearTimeout(frameId);
        resizeObserver.disconnect();
        window.removeEventListener('keydown', handleKeyDown);
        window.removeEventListener('keyup', handleKeyUp);
        window.removeEventListener('blur', clearInputs);
        canvas.removeEventListener('pointerdown', handlePointerDown);
        canvas.removeEventListener('pointermove', handlePointerMove);
        canvas.removeEventListener('pointerup', handlePointerUp);
        canvas.removeEventListener('contextmenu', handleContextMenu);
        canvas.removeEventListener('wheel', handleWheel);
        canvas.removeEventListener('webglcontextlost', handleContextLost);
        canvas.removeEventListener('webglcontextrestored', handleContextRestored);

        lodStreamer.disposeAll();
        ownerAvatar.dispose();
        if (activeLocalPatch) activeLocalPatch.mesh.geometry.dispose();
        for (const vc of voxelMeshCache.values()) {
          vc.mesh.geometry.dispose();
        }
        albedoTex.dispose();
        bumpTex.dispose();
        shellGeom.dispose();
        orbitalGlobeMat.dispose();
        surfaceMat.dispose();
        oceanMat.dispose();
        cloudMat.dispose();
        atmoMat.dispose();
        voxelMat.dispose();
        stars.geometry.dispose();
        starsMat.dispose();
        ghostBox.geometry.dispose();
        (ghostBox.material as THREE.Material).dispose();
        renderer.dispose();
      };
    }, []);

    return (
      <div className="relative w-full h-full overflow-hidden bg-[#040710]" data-testid="planet-viewport">
        <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
        {contextLost && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#050811]/95">
            <div className="hud-surface rounded-xl p-6 max-w-md text-center">
              <h2 className="font-display text-lg font-semibold text-amber-300">WebGL Context Paused</h2>
              <p className="mt-2 text-sm text-slate-300">
                Graphics context was suspended by the browser. Reload or switch tabs to restore the 3D planetary renderer.
              </p>
            </div>
          </div>
        )}
      </div>
    );
  },
);
