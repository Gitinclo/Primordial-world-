import { sampleEarthPlanet } from './earthTerrain';
import {
  clamp,
  faceUVToUnitSphere,
  length3,
  quadNodeBounds,
  quadNodeChild,
  quadNodeId,
  scale3,
  sub3,
  type PlanetConfig,
  type QuadNodeKey,
  type Vec3d,
} from './planetMath';

export interface PlanetChunkMeshData {
  key: QuadNodeKey;
  keyId: string;
  chunkOrigin64: Vec3d;
  positions: Float32Array;
  normals: Float32Array;
  colors: Uint8Array;
  indices: Uint16Array;
  hasSkirts: boolean;
}

/**
 * Generates a single Quadtree Cube-Sphere patch in double precision with outward-facing CCW
 * crack-hiding radial skirts on all 4 borders, outputting jitter-free RTE float32 vertices.
 */
export function buildPlanetChunkWithSkirtsRTE(
  key: QuadNodeKey,
  cfg: PlanetConfig,
  gridSize = 20,
  includeMicro = true,
): PlanetChunkMeshData {
  const { uMin, vMin, size } = quadNodeBounds(key);
  const stride = gridSize + 1;
  const surfaceVerts = stride * stride;
  const skirtVerts = stride * 4;
  const totalVerts = surfaceVerts + skirtVerts;

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const colors = new Uint8Array(totalVerts * 3);

  const patchArcM = Math.PI * 0.5 * cfg.radiusMeters * (size * 0.5);
  const skirtDepthM = clamp(patchArcM * 0.045, 3.0, 48_000.0);

  const centerDir = faceUVToUnitSphere(key.faceId, uMin + 0.5 * size, vMin + 0.5 * size);
  const centerSample = sampleEarthPlanet(centerDir, cfg, includeMicro);
  const centerR = cfg.radiusMeters + Math.max(-200, centerSample.elevationMeters);
  const chunkOrigin64 = scale3(centerDir, centerR);

  const dirsX = new Float64Array(surfaceVerts);
  const dirsY = new Float64Array(surfaceVerts);
  const dirsZ = new Float64Array(surfaceVerts);
  const radii = new Float64Array(surfaceVerts);

  // 1. Main surface grid
  let vIdx = 0;
  for (let row = 0; row <= gridSize; row++) {
    const v = vMin + (row / gridSize) * size;
    for (let col = 0; col <= gridSize; col++) {
      const u = uMin + (col / gridSize) * size;
      const dir = faceUVToUnitSphere(key.faceId, u, v);
      const sample = sampleEarthPlanet(dir, cfg, includeMicro);
      // Slight visual exaggeration from high orbit so continents & ridges read dramatically,
      // smoothly tapering to 1:1 true meters near walkable surface
      const orbitBoost = key.depth <= 4 ? 12.0 : key.depth <= 8 ? 3.0 : 1.0;
      const elev = sample.elevationMeters < 0 ? sample.elevationMeters * 0.15 : sample.elevationMeters * orbitBoost;
      const r = cfg.radiusMeters + elev;

      dirsX[vIdx] = dir.x;
      dirsY[vIdx] = dir.y;
      dirsZ[vIdx] = dir.z;
      radii[vIdx] = r;

      const p3 = vIdx * 3;
      positions[p3] = dir.x * r - chunkOrigin64.x;
      positions[p3 + 1] = dir.y * r - chunkOrigin64.y;
      positions[p3 + 2] = dir.z * r - chunkOrigin64.z;

      normals[p3] = dir.x;
      normals[p3 + 1] = dir.y;
      normals[p3 + 2] = dir.z;

      colors[p3] = sample.color[0];
      colors[p3 + 1] = sample.color[1];
      colors[p3 + 2] = sample.color[2];
      vIdx++;
    }
  }

  // Compute true geometric vertex normals for shaded mountain ridges on surface grid
  const nAcc = new Float32Array(surfaceVerts * 3);
  const surfaceQuadCount = gridSize * gridSize;
  const skirtQuadCount = gridSize * 4;
  const indices = new Uint16Array((surfaceQuadCount + skirtQuadCount) * 6);
  let iPtr = 0;

  for (let row = 0; row < gridSize; row++) {
    for (let col = 0; col < gridSize; col++) {
      const a = row * stride + col;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;

      indices[iPtr++] = a;
      indices[iPtr++] = b;
      indices[iPtr++] = d;
      indices[iPtr++] = a;
      indices[iPtr++] = d;
      indices[iPtr++] = c;

      // Accumulate triangle normals for crisp shaded relief
      const a3 = a * 3;
      const b3 = b * 3;
      const c3 = c * 3;
      const d3 = d * 3;

      const e1x = positions[b3] - positions[a3];
      const e1y = positions[b3 + 1] - positions[a3 + 1];
      const e1z = positions[b3 + 2] - positions[a3 + 2];
      const e2x = positions[d3] - positions[a3];
      const e2y = positions[d3 + 1] - positions[a3 + 1];
      const e2z = positions[d3 + 2] - positions[a3 + 2];
      const nx1 = e1y * e2z - e1z * e2y;
      const ny1 = e1z * e2x - e1x * e2z;
      const nz1 = e1x * e2y - e1y * e2x;

      nAcc[a3] += nx1;
      nAcc[a3 + 1] += ny1;
      nAcc[a3 + 2] += nz1;
      nAcc[b3] += nx1;
      nAcc[b3 + 1] += ny1;
      nAcc[b3 + 2] += nz1;
      nAcc[d3] += nx1;
      nAcc[d3 + 1] += ny1;
      nAcc[d3 + 2] += nz1;

      const e3x = positions[c3] - positions[a3];
      const e3y = positions[c3 + 1] - positions[a3 + 1];
      const e3z = positions[c3 + 2] - positions[a3 + 2];
      const nx2 = e2y * e3z - e2z * e3y;
      const ny2 = e2z * e3x - e2x * e3z;
      const nz2 = e2x * e3y - e2y * e3x;

      nAcc[a3] += nx2;
      nAcc[a3 + 1] += ny2;
      nAcc[a3 + 2] += nz2;
      nAcc[d3] += nx2;
      nAcc[d3 + 1] += ny2;
      nAcc[d3 + 2] += nz2;
      nAcc[c3] += nx2;
      nAcc[c3 + 1] += ny2;
      nAcc[c3 + 2] += nz2;
    }
  }

  for (let i = 0; i < surfaceVerts; i++) {
    const p3 = i * 3;
    const nx = nAcc[p3];
    const ny = nAcc[p3 + 1];
    const nz = nAcc[p3 + 2];
    const len = Math.hypot(nx, ny, nz);
    if (len > 1e-6) {
      // Blend geometric slope normal with radial normal on borders to eliminate normal seams
      const row = Math.floor(i / stride);
      const col = i % stride;
      const onBorder = row === 0 || row === gridSize || col === 0 || col === gridSize;
      const blend = onBorder ? 0.35 : 0.85;
      const bx = (nx / len) * blend + dirsX[i] * (1 - blend);
      const by = (ny / len) * blend + dirsY[i] * (1 - blend);
      const bz = (nz / len) * blend + dirsZ[i] * (1 - blend);
      const blen = Math.hypot(bx, by, bz) || 1;
      normals[p3] = bx / blen;
      normals[p3 + 1] = by / blen;
      normals[p3 + 2] = bz / blen;
    }
  }

  // 2. Emit 4 crack-hiding radial skirt strips with verified outward CCW winding
  let skirtCursor = surfaceVerts;
  const emitSkirt = (edgeFn: (k: number) => number, flip: boolean) => {
    const skirtBase = skirtCursor;
    for (let k = 0; k <= gridSize; k++) {
      const topIdx = edgeFn(k);
      const rSkirt = radii[topIdx] - skirtDepthM;
      const p3 = skirtCursor * 3;
      const t3 = topIdx * 3;

      positions[p3] = dirsX[topIdx] * rSkirt - chunkOrigin64.x;
      positions[p3 + 1] = dirsY[topIdx] * rSkirt - chunkOrigin64.y;
      positions[p3 + 2] = dirsZ[topIdx] * rSkirt - chunkOrigin64.z;

      normals[p3] = normals[t3];
      normals[p3 + 1] = normals[t3 + 1];
      normals[p3 + 2] = normals[t3 + 2];

      colors[p3] = colors[t3];
      colors[p3 + 1] = colors[t3 + 1];
      colors[p3 + 2] = colors[t3 + 2];
      skirtCursor++;
    }
    for (let k = 0; k < gridSize; k++) {
      const t0 = edgeFn(k);
      const t1 = edgeFn(k + 1);
      const s0 = skirtBase + k;
      const s1 = skirtBase + k + 1;
      if (!flip) {
        indices[iPtr++] = t0;
        indices[iPtr++] = s0;
        indices[iPtr++] = s1;
        indices[iPtr++] = t0;
        indices[iPtr++] = s1;
        indices[iPtr++] = t1;
      } else {
        indices[iPtr++] = t0;
        indices[iPtr++] = t1;
        indices[iPtr++] = s1;
        indices[iPtr++] = t0;
        indices[iPtr++] = s1;
        indices[iPtr++] = s0;
      }
    }
  };

  emitSkirt((col) => col, false); // Bottom (-V)
  emitSkirt((col) => gridSize * stride + col, true); // Top (+V)
  emitSkirt((row) => row * stride, true); // Left (-U)
  emitSkirt((row) => row * stride + gridSize, false); // Right (+U)

  return {
    key,
    keyId: quadNodeId(key),
    chunkOrigin64,
    positions,
    normals,
    colors,
    indices,
    hasSkirts: true,
  };
}

interface CachedHandle<T> {
  key: QuadNodeKey;
  handle: T;
  lastUsedFrame: number;
}

/**
 * Budgeted zero-stutter Quadtree LOD Streamer with parent-fallback rendering
 * (parents stay visible until all 4 children finish building) and LRU cache eviction.
 */
export class PlanetLodStreamer<THandle> {
  private readonly cfg: PlanetConfig;
  private readonly buildHandle: (mesh: PlanetChunkMeshData) => THandle;
  private readonly destroyHandle: (handle: THandle) => void;
  private readonly maxDepth: number;
  private readonly maxCacheSize: number;
  private readonly gridSize: number;
  private cache = new Map<string, CachedHandle<THandle>>();
  private pending = new Map<string, { key: QuadNodeKey; priority: number }>();
  private frameIndex = 0;
  lastMaxVisibleDepth = 0;

  constructor(
    cfg: PlanetConfig,
    buildHandle: (mesh: PlanetChunkMeshData) => THandle,
    destroyHandle: (handle: THandle) => void,
    options?: { maxDepth?: number; maxCacheSize?: number; gridSize?: number },
  ) {
    this.cfg = cfg;
    this.buildHandle = buildHandle;
    this.destroyHandle = destroyHandle;
    this.maxDepth = options?.maxDepth ?? 20;
    this.maxCacheSize = options?.maxCacheSize ?? 260;
    this.gridSize = options?.gridSize ?? 18;
  }

  /**
   * Ensures the 6 root cube faces are immediately populated on first paint.
   */
  primeRoots(): void {
    for (let f = 0; f < 6; f++) {
      const root: QuadNodeKey = { faceId: f, depth: 0, qx: 0, qy: 0 };
      const id = quadNodeId(root);
      if (!this.cache.has(id)) {
        const mesh = buildPlanetChunkWithSkirtsRTE(root, this.cfg, this.gridSize, false);
        this.cache.set(id, { key: root, handle: this.buildHandle(mesh), lastUsedFrame: 0 });
      }
      // Also prime depth 1 (24 orbital patches) so orbital globe looks crisp on frame 1!
      for (let dy = 0; dy < 2; dy++) {
        for (let dx = 0; dx < 2; dx++) {
          const child = quadNodeChild(root, dx, dy);
          const cid = quadNodeId(child);
          if (!this.cache.has(cid)) {
            const mesh = buildPlanetChunkWithSkirtsRTE(child, this.cfg, this.gridSize, false);
            this.cache.set(cid, { key: child, handle: this.buildHandle(mesh), lastUsedFrame: 0 });
          }
        }
      }
    }
  }

  /**
   * Runs one budgeted frame of Quadtree selection + incremental chunk generation.
   */
  update(camPos64: Vec3d, maxBuildsThisFrame = 4): THandle[] {
    this.frameIndex++;
    this.pending.clear();
    this.lastMaxVisibleDepth = 0;
    const visible: THandle[] = [];

    for (let f = 0; f < 6; f++) {
      this.selectNode({ faceId: f, depth: 0, qx: 0, qy: 0 }, camPos64, visible);
    }

    // Build highest-priority missing chunks within frame budget (coarsest + closest first)
    if (this.pending.size > 0 && maxBuildsThisFrame > 0) {
      const jobs = Array.from(this.pending.values()).sort((a, b) => a.priority - b.priority);
      const count = Math.min(maxBuildsThisFrame, jobs.length);
      for (let i = 0; i < count; i++) {
        const key = jobs[i].key;
        const id = quadNodeId(key);
        if (!this.cache.has(id)) {
          const mesh = buildPlanetChunkWithSkirtsRTE(key, this.cfg, this.gridSize, key.depth >= 12);
          this.cache.set(id, { key, handle: this.buildHandle(mesh), lastUsedFrame: this.frameIndex });
        }
      }
    }

    // LRU eviction preserving root depth <= 1
    if (this.cache.size > this.maxCacheSize) {
      this.evictLru(this.cache.size - this.maxCacheSize);
    }

    return visible;
  }

  getCachedCount(): number {
    return this.cache.size;
  }

  getPendingCount(): number {
    return this.pending.size;
  }

  disposeAll(): void {
    for (const entry of this.cache.values()) {
      this.destroyHandle(entry.handle);
    }
    this.cache.clear();
    this.pending.clear();
  }

  private selectNode(key: QuadNodeKey, camPos64: Vec3d, out: THandle[]): void {
    const { uMin, vMin, size } = quadNodeBounds(key);
    const centerDir = faceUVToUnitSphere(key.faceId, uMin + 0.5 * size, vMin + 0.5 * size);
    const centerPos = scale3(centerDir, this.cfg.radiusMeters);
    const dist = length3(sub3(camPos64, centerPos));
    const arc = Math.PI * 0.5 * this.cfg.radiusMeters * (size * 0.5);

    // Horizon culling for deep patches far on the back side of the 1,000,000 km sphere
    const camDist = length3(camPos64);
    const horizonDist = Math.sqrt(Math.max(0, camDist * camDist - this.cfg.radiusMeters * this.cfg.radiusMeters));
    const behindHorizon = key.depth >= 2 && dist > horizonDist + arc * 1.45;

    const splitThreshold = key.depth <= 1 ? arc * 4.5 : arc * 2.15;
    const wantSplit = !behindHorizon && key.depth < this.maxDepth && dist < splitThreshold;

    if (wantSplit) {
      const kids = [
        quadNodeChild(key, 0, 0),
        quadNodeChild(key, 1, 0),
        quadNodeChild(key, 0, 1),
        quadNodeChild(key, 1, 1),
      ];
      let allReady = true;
      for (const ck of kids) {
        const cid = quadNodeId(ck);
        if (!this.cache.has(cid)) {
          allReady = false;
          if (!this.pending.has(cid)) {
            // Lower priority number builds first: favor shallower depth, then closer distance
            this.pending.set(cid, { key: ck, priority: ck.depth * 1e12 + dist });
          }
        }
      }
      if (allReady) {
        for (const ck of kids) {
          this.selectNode(ck, camPos64, out);
        }
        return;
      }
    }

    // Parent-fallback: render this node while children stream in (zero holes!)
    const id = quadNodeId(key);
    const cached = this.cache.get(id);
    if (cached) {
      cached.lastUsedFrame = this.frameIndex;
      if (key.depth > this.lastMaxVisibleDepth) {
        this.lastMaxVisibleDepth = key.depth;
      }
      out.push(cached.handle);
    } else if (!this.pending.has(id)) {
      this.pending.set(id, { key, priority: key.depth * 1e12 + dist });
    }
  }

  private evictLru(count: number): void {
    const candidates: Array<{ id: string; lastUsed: number }> = [];
    for (const [id, entry] of this.cache.entries()) {
      if (entry.lastUsedFrame < this.frameIndex && entry.key.depth > 1) {
        candidates.push({ id, lastUsed: entry.lastUsedFrame });
      }
    }
    candidates.sort((a, b) => a.lastUsed - b.lastUsed);
    const n = Math.min(count, candidates.length);
    for (let i = 0; i < n; i++) {
      const entry = this.cache.get(candidates[i].id);
      if (entry) {
        this.destroyHandle(entry.handle);
        this.cache.delete(candidates[i].id);
      }
    }
  }
}
