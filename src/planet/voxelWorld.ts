import { Biome, sampleEarthPlanet } from './earthTerrain';
import {
  add3,
  clamp,
  cross3,
  dot3,
  faceUVToUnitSphere,
  length3,
  normalize3,
  scale3,
  sub3,
  unitSphereToCubeFace,
  unitSphereToLatLon,
  type PlanetConfig,
  type Vec3d,
} from './planetMath';

export enum BlockId {
  Air = 0,
  Grass = 1,
  Dirt = 2,
  Stone = 3,
  Sand = 4,
  Snow = 5,
  Water = 6,
  CastleStone = 7,
  CastleWood = 8,
  BannerGold = 9,
  BrazierFire = 10,
}

export interface VoxelCoord {
  faceId: number;
  vx: number;
  vy: number;
  vz: number;
}

export interface VoxelChunkKey {
  faceId: number;
  cx: number;
  cy: number;
  cz: number;
}

export interface CastleLandmark {
  id: string;
  name: string;
  faceId: number;
  latDeg: number;
  lonDeg: number;
  unitDir: Vec3d;
  elevationMeters: number;
  blockCount: number;
}

export const VOXEL_CHUNK_DIM = 16;

export function voxelChunkKeyId(k: VoxelChunkKey): string {
  return `${k.faceId}:${k.cx}:${k.cy}:${k.cz}`;
}

function floorDiv(a: number, b: number): number {
  return Math.floor(a / b);
}

export function splitVoxelChunkIndex(vc: VoxelCoord): { key: VoxelChunkKey; keyId: string; localIdx: number } {
  const cx = floorDiv(vc.vx, VOXEL_CHUNK_DIM);
  const cy = floorDiv(vc.vy, VOXEL_CHUNK_DIM);
  const cz = floorDiv(vc.vz, VOXEL_CHUNK_DIM);
  const lx = vc.vx - cx * VOXEL_CHUNK_DIM;
  const ly = vc.vy - cy * VOXEL_CHUNK_DIM;
  const lz = vc.vz - cz * VOXEL_CHUNK_DIM;
  const key: VoxelChunkKey = { faceId: vc.faceId, cx, cy, cz };
  return {
    key,
    keyId: voxelChunkKeyId(key),
    localIdx: lx + ly * VOXEL_CHUNK_DIM + lz * VOXEL_CHUNK_DIM * VOXEL_CHUNK_DIM,
  };
}

export function isOpaqueBlock(id: BlockId): boolean {
  return id !== BlockId.Air && id !== BlockId.Water;
}

export function blockAlbedo(id: BlockId): readonly [number, number, number] {
  switch (id) {
    case BlockId.Grass:
      return [96, 152, 68];
    case BlockId.Dirt:
      return [126, 92, 62];
    case BlockId.Stone:
      return [128, 132, 138];
    case BlockId.Sand:
      return [216, 198, 148];
    case BlockId.Snow:
      return [240, 246, 252];
    case BlockId.CastleStone:
      return [168, 165, 158];
    case BlockId.CastleWood:
      return [142, 96, 54];
    case BlockId.BannerGold:
      return [218, 168, 56];
    case BlockId.BrazierFire:
      return [255, 144, 48];
    default:
      return [200, 200, 200];
  }
}

export const VRVD_MAGIC = [0x56, 0x52, 0x56, 0x44] as const; // 'V','R','V','D'
export const VRVD_VERSION = 1;

/**
 * Serializes a single 16^3 chunk's sparse edits into deterministic "VRVD" v1 binary format
 * (8-byte header + 3 bytes per edited voxel). Shared bit-for-bit with C++20 & Drizzle ORM.
 */
export function serializeChunkDelta(edits: ReadonlyMap<number, BlockId>): Uint8Array {
  const entries = Array.from(edits.entries()).sort((a, b) => a[0] - b[0]);
  const count = Math.min(entries.length, 4096);
  const buf = new Uint8Array(8 + count * 3);
  const view = new DataView(buf.buffer);

  buf[0] = VRVD_MAGIC[0];
  buf[1] = VRVD_MAGIC[1];
  buf[2] = VRVD_MAGIC[2];
  buf[3] = VRVD_MAGIC[3];
  view.setUint16(4, VRVD_VERSION, true);
  view.setUint16(6, count, true);

  for (let i = 0; i < count; i++) {
    const off = 8 + i * 3;
    view.setUint16(off, entries[i][0], true);
    buf[off + 2] = entries[i][1];
  }
  return buf;
}

/**
 * Deserializes a "VRVD" v1 binary payload back into a sparse voxel map.
 * Returns null if magic, version, or byte length is invalid.
 */
export function deserializeChunkDelta(bytes: Uint8Array): Map<number, BlockId> | null {
  if (bytes.byteLength < 8) return null;
  if (
    bytes[0] !== VRVD_MAGIC[0] ||
    bytes[1] !== VRVD_MAGIC[1] ||
    bytes[2] !== VRVD_MAGIC[2] ||
    bytes[3] !== VRVD_MAGIC[3]
  ) {
    return null;
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const version = view.getUint16(4, true);
  const count = view.getUint16(6, true);
  if (version !== VRVD_VERSION || bytes.byteLength !== 8 + count * 3) {
    return null;
  }

  const out = new Map<number, BlockId>();
  for (let i = 0; i < count; i++) {
    const off = 8 + i * 3;
    const localIdx = view.getUint16(off, true);
    const blockId = bytes[off + 2] as BlockId;
    out.set(localIdx, blockId);
  }
  return out;
}

export class SparseVoxelWorld {
  readonly cfg: PlanetConfig;
  readonly halfFaceVoxels: number;
  private deltas = new Map<string, { key: VoxelChunkKey; edits: Map<number, BlockId> }>();
  private castles: CastleLandmark[] = [];
  private dirtyChunks = new Set<string>();

  constructor(cfg: PlanetConfig) {
    this.cfg = cfg;
    this.halfFaceVoxels = Math.round((cfg.radiusMeters * Math.PI * 0.25) / cfg.voxelSizeMeters);
  }

  worldPosToVoxel(worldPos64: Vec3d): VoxelCoord {
    const r = length3(worldPos64);
    const dir = r > 1e-12 ? scale3(worldPos64, 1 / r) : { x: 0, y: 1, z: 0 };
    const fuv = unitSphereToCubeFace(dir);
    return {
      faceId: fuv.faceId,
      vx: Math.floor(fuv.u * this.halfFaceVoxels),
      vy: Math.floor(fuv.v * this.halfFaceVoxels),
      vz: Math.floor((r - this.cfg.radiusMeters) / this.cfg.voxelSizeMeters),
    };
  }

  voxelToWorldPos(vc: VoxelCoord): Vec3d {
    const u = clamp((vc.vx + 0.5) / this.halfFaceVoxels, -1, 1);
    const v = clamp((vc.vy + 0.5) / this.halfFaceVoxels, -1, 1);
    const dir = faceUVToUnitSphere(vc.faceId, u, v);
    const r = this.cfg.radiusMeters + (vc.vz + 0.5) * this.cfg.voxelSizeMeters;
    return scale3(dir, r);
  }

  setVoxel(vc: VoxelCoord, block: BlockId): VoxelChunkKey {
    const { key, keyId, localIdx } = splitVoxelChunkIndex(vc);
    let entry = this.deltas.get(keyId);
    if (!entry) {
      entry = { key, edits: new Map() };
      this.deltas.set(keyId, entry);
    }
    entry.edits.set(localIdx, block);
    this.dirtyChunks.add(keyId);

    // Mark neighbor chunks dirty when editing on a chunk boundary
    const lx = vc.vx - key.cx * VOXEL_CHUNK_DIM;
    const ly = vc.vy - key.cy * VOXEL_CHUNK_DIM;
    const lz = vc.vz - key.cz * VOXEL_CHUNK_DIM;
    if (lx === 0) this.dirtyChunks.add(voxelChunkKeyId({ ...key, cx: key.cx - 1 }));
    if (lx === VOXEL_CHUNK_DIM - 1) this.dirtyChunks.add(voxelChunkKeyId({ ...key, cx: key.cx + 1 }));
    if (ly === 0) this.dirtyChunks.add(voxelChunkKeyId({ ...key, cy: key.cy - 1 }));
    if (ly === VOXEL_CHUNK_DIM - 1) this.dirtyChunks.add(voxelChunkKeyId({ ...key, cy: key.cy + 1 }));
    if (lz === 0) this.dirtyChunks.add(voxelChunkKeyId({ ...key, cz: key.cz - 1 }));
    if (lz === VOXEL_CHUNK_DIM - 1) this.dirtyChunks.add(voxelChunkKeyId({ ...key, cz: key.cz + 1 }));

    return key;
  }

  getDeltaBlock(vc: VoxelCoord): BlockId | undefined {
    const { keyId, localIdx } = splitVoxelChunkIndex(vc);
    return this.deltas.get(keyId)?.edits.get(localIdx);
  }

  hasChunkEdits(key: VoxelChunkKey): boolean {
    const entry = this.deltas.get(voxelChunkKeyId(key));
    return !!entry && entry.edits.size > 0;
  }

  getVoxel(vc: VoxelCoord): BlockId {
    const delta = this.getDeltaBlock(vc);
    if (delta !== undefined) return delta;

    const u = clamp((vc.vx + 0.5) / this.halfFaceVoxels, -1, 1);
    const v = clamp((vc.vy + 0.5) / this.halfFaceVoxels, -1, 1);
    const dir = faceUVToUnitSphere(vc.faceId, u, v);
    const sample = sampleEarthPlanet(dir, this.cfg, true);
    const groundVz = Math.floor(sample.elevationMeters / this.cfg.voxelSizeMeters);

    if (vc.vz > groundVz) {
      return vc.vz <= 0 ? BlockId.Water : BlockId.Air;
    }
    if (vc.vz < groundVz - 3) {
      return BlockId.Stone;
    }
    switch (sample.biome) {
      case Biome.Beach:
      case Biome.Desert:
        return BlockId.Sand;
      case Biome.PolarIce:
      case Biome.SnowPeaks:
        return BlockId.Snow;
      case Biome.AlpineRock:
        return BlockId.Stone;
      default:
        return vc.vz === groundVz ? BlockId.Grass : BlockId.Dirt;
    }
  }

  isSolid(vc: VoxelCoord): boolean {
    return isOpaqueBlock(this.getVoxel(vc));
  }

  /**
   * Scans sparse edits + procedural terrain to find the walkable floor altitude (in meters above sea level).
   */
  sampleWalkableFloorAltitude(worldPos64: Vec3d, maxStepUpMeters = 1.6): number {
    const dir = normalize3(worldPos64);
    let floorAlt = sampleEarthPlanet(dir, this.cfg, true).elevationMeters;

    const playerVc = this.worldPosToVoxel(worldPos64);
    const scanTop = playerVc.vz + Math.ceil(maxStepUpMeters / this.cfg.voxelSizeMeters);
    const scanBot = playerVc.vz - 4;
    for (let z = scanTop; z >= scanBot; z--) {
      const probe: VoxelCoord = { faceId: playerVc.faceId, vx: playerVc.vx, vy: playerVc.vy, vz: z };
      const delta = this.getDeltaBlock(probe);
      if (delta !== undefined && isOpaqueBlock(delta)) {
        const voxelTop = (z + 1) * this.cfg.voxelSizeMeters;
        if (voxelTop > floorAlt) {
          floorAlt = voxelTop;
        }
        break;
      }
    }
    return floorAlt;
  }

  /**
   * Stamps a multi-layered medieval Castle Keep (corner turrets, battlements, arched gateway,
   * timber ramparts, golden kingdom banners, and braziers) flush onto the curved planet surface.
   */
  stampCastleKeep(centerWorldPos64: Vec3d, name: string): CastleLandmark {
    const dir = normalize3(centerWorldPos64);
    const sample = sampleEarthPlanet(dir, this.cfg, true);
    const groundAlt = Math.max(2, sample.elevationMeters);
    const basePos = scale3(dir, this.cfg.radiusMeters + groundAlt);
    const baseVc = this.worldPosToVoxel(basePos);

    let placed = 0;
    const put = (dx: number, dy: number, dz: number, b: BlockId) => {
      this.setVoxel({ faceId: baseVc.faceId, vx: baseVc.vx + dx, vy: baseVc.vy + dy, vz: baseVc.vz + dz }, b);
      if (b !== BlockId.Air) placed++;
    };

    // Foundation plinth anchored deep into sloping terrain (-3..0)
    for (let z = -3; z <= 0; z++) {
      for (let x = -5; x <= 5; x++) {
        for (let y = -5; y <= 5; y++) {
          put(x, y, z, z === 0 && Math.abs(x) < 4 && Math.abs(y) < 4 ? BlockId.CastleWood : BlockId.CastleStone);
        }
      }
    }

    // Perimeter curtain walls (height 1..5) with front & rear grand arched gateways
    for (let z = 1; z <= 5; z++) {
      for (let x = -4; x <= 4; x++) {
        for (let y = -4; y <= 4; y++) {
          const onWall = Math.abs(x) === 4 || Math.abs(y) === 4;
          const isGate = z <= 3 && Math.abs(x) <= 1 && Math.abs(y) === 4;
          if (onWall && !isGate) {
            put(x, y, z, BlockId.CastleStone);
          }
        }
      }
    }

    // Timber walkway & alternating stone merlon crenellations on level 5..6
    for (let x = -4; x <= 4; x++) {
      for (let y = -4; y <= 4; y++) {
        const onWalk = (Math.abs(x) === 3 || Math.abs(y) === 3) && Math.abs(x) <= 3 && Math.abs(y) <= 3;
        if (onWalk) {
          put(x, y, 4, BlockId.CastleWood);
        }
        const onRim = Math.abs(x) === 4 || Math.abs(y) === 4;
        if (onRim && (x + y) % 2 === 0) {
          put(x, y, 6, BlockId.CastleStone);
        }
      }
    }

    // Four taller corner watchtowers (height 1..9) with golden banners & glowing braziers
    const corners: readonly [number, number][] = [
      [-4, -4],
      [4, -4],
      [-4, 4],
      [4, 4],
    ];
    for (const [cx, cy] of corners) {
      for (let z = 1; z <= 9; z++) {
        for (let ox = -1; ox <= 1; ox++) {
          for (let oy = -1; oy <= 1; oy++) {
            const isRim = Math.abs(ox) === 1 || Math.abs(oy) === 1;
            if (z <= 8 && (isRim || z === 7)) {
              put(cx + ox, cy + oy, z, z === 7 && !isRim ? BlockId.CastleWood : BlockId.CastleStone);
            } else if (z === 9 && isRim && (ox + oy) % 2 === 0) {
              put(cx + ox, cy + oy, z, BlockId.CastleStone);
            }
          }
        }
      }
      // Brazier beacon atop each corner tower
      put(cx, cy, 8, BlockId.BrazierFire);
    }

    // Central Royal Keep Spire (height 1..12) with Gold Kingdom Banner
    for (let z = 1; z <= 11; z++) {
      for (let ox = -1; ox <= 1; ox++) {
        for (let oy = -1; oy <= 1; oy++) {
          const isInnerDoor = z <= 2 && ox === 0 && Math.abs(oy) === 1;
          if (!isInnerDoor && (Math.abs(ox) === 1 || Math.abs(oy) === 1 || z === 11)) {
            put(ox, oy, z, BlockId.CastleStone);
          }
        }
      }
    }
    put(0, 0, 12, BlockId.BannerGold);
    put(0, 0, 13, BlockId.BannerGold);
    put(0, 0, 14, BlockId.BrazierFire);

    const ll = unitSphereToLatLon(dir);
    const landmark: CastleLandmark = {
      id: `castle-${this.castles.length + 1}`,
      name,
      faceId: baseVc.faceId,
      latDeg: ll.latDeg,
      lonDeg: ll.lonDeg,
      unitDir: dir,
      elevationMeters: groundAlt,
      blockCount: placed,
    };
    this.castles.push(landmark);
    return landmark;
  }

  /**
   * The Weaving (Omniverse Creation): instantaneously weaves a monumental multi-tiered
   * Celestial Sanctum & Sovereign Fortress with 4 gilded 13m corner spires and a 20m golden beacon spire.
   */
  stampOmniverseGrandCitadel(centerWorldPos64: Vec3d, name: string): CastleLandmark {
    const dir = normalize3(centerWorldPos64);
    const sample = sampleEarthPlanet(dir, this.cfg, true);
    const groundAlt = Math.max(2, sample.elevationMeters);
    const basePos = scale3(dir, this.cfg.radiusMeters + groundAlt);
    const baseVc = this.worldPosToVoxel(basePos);

    let placed = 0;
    const put = (dx: number, dy: number, dz: number, b: BlockId) => {
      this.setVoxel({ faceId: baseVc.faceId, vx: baseVc.vx + dx, vy: baseVc.vy + dy, vz: baseVc.vz + dz }, b);
      if (b !== BlockId.Air) placed++;
    };

    // Grand tiered plinth (-3..0) with gilded ceremonial courtyard
    for (let z = -3; z <= 0; z++) {
      for (let x = -7; x <= 7; x++) {
        for (let y = -7; y <= 7; y++) {
          const isGoldInlay = z === 0 && (Math.abs(x) === Math.abs(y) || Math.abs(x) === 5 || Math.abs(y) === 5);
          const isWoodFloor = z === 0 && Math.abs(x) < 5 && Math.abs(y) < 5 && !isGoldInlay;
          put(x, y, z, isGoldInlay ? BlockId.BannerGold : isWoodFloor ? BlockId.CastleWood : BlockId.CastleStone);
        }
      }
    }

    // Outer sovereign walls (height 1..7) with wide 4-way ceremonial gates
    for (let z = 1; z <= 7; z++) {
      for (let x = -6; x <= 6; x++) {
        for (let y = -6; y <= 6; y++) {
          const onWall = Math.abs(x) === 6 || Math.abs(y) === 6;
          const isGate = z <= 4 && ((Math.abs(x) <= 1 && Math.abs(y) === 6) || (Math.abs(y) <= 1 && Math.abs(x) === 6));
          if (onWall && !isGate) {
            put(x, y, z, z === 6 ? BlockId.BannerGold : BlockId.CastleStone);
          }
        }
      }
    }

    // Crenellations & gilded rim beacons on outer wall
    for (let x = -6; x <= 6; x++) {
      for (let y = -6; y <= 6; y++) {
        const onRim = Math.abs(x) === 6 || Math.abs(y) === 6;
        if (onRim && (x + y) % 2 === 0) {
          put(x, y, 8, BlockId.CastleStone);
        }
      }
    }

    // Four towering 13-meter Celestial Corner Spires
    const corners: readonly [number, number][] = [
      [-6, -6],
      [6, -6],
      [-6, 6],
      [6, 6],
    ];
    for (const [cx, cy] of corners) {
      for (let z = 1; z <= 12; z++) {
        for (let ox = -1; ox <= 1; ox++) {
          for (let oy = -1; oy <= 1; oy++) {
            const isRim = Math.abs(ox) === 1 || Math.abs(oy) === 1;
            if (isRim || z === 11) {
              put(cx + ox, cy + oy, z, z === 10 ? BlockId.BannerGold : BlockId.CastleStone);
            }
          }
        }
      }
      put(cx, cy, 12, BlockId.BannerGold);
      put(cx, cy, 13, BlockId.BrazierFire);
    }

    // Central 20-meter Anantakosha Omniverse Sanctum Spire
    for (let z = 1; z <= 16; z++) {
      const half = z <= 8 ? 2 : 1;
      for (let ox = -half; ox <= half; ox++) {
        for (let oy = -half; oy <= half; oy++) {
          const onShell = Math.abs(ox) === half || Math.abs(oy) === half;
          const isDoor = z <= 3 && ox === 0 && Math.abs(oy) === half;
          if (!isDoor && (onShell || z === 8 || z === 16)) {
            const isGoldBand = z === 8 || z === 14 || z === 16;
            put(ox, oy, z, isGoldBand ? BlockId.BannerGold : BlockId.CastleStone);
          }
        }
      }
    }
    put(0, 0, 17, BlockId.BannerGold);
    put(0, 0, 18, BlockId.BannerGold);
    put(0, 0, 19, BlockId.BannerGold);
    put(0, 0, 20, BlockId.BrazierFire);

    const ll = unitSphereToLatLon(dir);
    const landmark: CastleLandmark = {
      id: `omniverse-citadel-${this.castles.length + 1}`,
      name,
      faceId: baseVc.faceId,
      latDeg: ll.latDeg,
      lonDeg: ll.lonDeg,
      unitDir: dir,
      elevationMeters: groundAlt,
      blockCount: placed,
    };
    this.castles.push(landmark);
    return landmark;
  }

  /**
   * The Reclamation (Omniverse Transformation): dissolves placed structures and voxel edits
   * within radiusMeters back into cosmic stardust, returning counts of reclaimed voxels & landmarks.
   */
  reclaimArea(centerWorldPos64: Vec3d, radiusMeters = 32): { reclaimedVoxels: number; reclaimedCastles: number } {
    const centerVc = this.worldPosToVoxel(centerWorldPos64);
    const radVox = Math.max(1, Math.ceil(radiusMeters / this.cfg.voxelSizeMeters));
    const radSq = radVox * radVox;
    let reclaimedVoxels = 0;

    for (const [keyId, entry] of this.deltas.entries()) {
      if (entry.key.faceId !== centerVc.faceId) continue;
      const baseVx = entry.key.cx * VOXEL_CHUNK_DIM;
      const baseVy = entry.key.cy * VOXEL_CHUNK_DIM;
      const baseVz = entry.key.cz * VOXEL_CHUNK_DIM;

      // Quick AABB rejection for chunk
      const nearX = clamp(centerVc.vx, baseVx, baseVx + VOXEL_CHUNK_DIM - 1);
      const nearY = clamp(centerVc.vy, baseVy, baseVy + VOXEL_CHUNK_DIM - 1);
      const nearZ = clamp(centerVc.vz, baseVz, baseVz + VOXEL_CHUNK_DIM - 1);
      const cdx = nearX - centerVc.vx;
      const cdy = nearY - centerVc.vy;
      const cdz = nearZ - centerVc.vz;
      if (cdx * cdx + cdy * cdy + cdz * cdz > radSq) continue;

      let touched = false;
      for (const localIdx of Array.from(entry.edits.keys())) {
        const lx = localIdx % VOXEL_CHUNK_DIM;
        const ly = Math.floor(localIdx / VOXEL_CHUNK_DIM) % VOXEL_CHUNK_DIM;
        const lz = Math.floor(localIdx / (VOXEL_CHUNK_DIM * VOXEL_CHUNK_DIM));
        const dx = baseVx + lx - centerVc.vx;
        const dy = baseVy + ly - centerVc.vy;
        const dz = baseVz + lz - centerVc.vz;
        if (dx * dx + dy * dy + dz * dz <= radSq) {
          entry.edits.delete(localIdx);
          reclaimedVoxels++;
          touched = true;
        }
      }
      if (touched) {
        this.dirtyChunks.add(keyId);
        if (entry.edits.size === 0) {
          this.deltas.delete(keyId);
        }
      }
    }

    const centerDir = normalize3(centerWorldPos64);
    const angularRad = (radiusMeters * 1.15) / this.cfg.radiusMeters;
    const minCos = Math.cos(angularRad);
    const beforeCastles = this.castles.length;
    this.castles = this.castles.filter((c) => dot3(c.unitDir, centerDir) < minCos);
    const reclaimedCastles = beforeCastles - this.castles.length;

    return { reclaimedVoxels, reclaimedCastles };
  }

  getCastles(): readonly CastleLandmark[] {
    return this.castles;
  }

  getModifiedChunkKeys(): VoxelChunkKey[] {
    return Array.from(this.deltas.values())
      .filter((e) => e.edits.size > 0)
      .map((e) => e.key);
  }

  consumeDirtyChunkIds(): string[] {
    const out = Array.from(this.dirtyChunks);
    this.dirtyChunks.clear();
    return out;
  }

  getChunkKeyById(id: string): VoxelChunkKey | undefined {
    const existing = this.deltas.get(id);
    if (existing) return existing.key;
    const parts = id.split(':').map(Number);
    if (parts.length !== 4 || parts.some(Number.isNaN)) return undefined;
    return { faceId: parts[0], cx: parts[1], cy: parts[2], cz: parts[3] };
  }

  getStats(): { modifiedChunks: number; editedVoxels: number; vrvdBytes: number; castleCount: number } {
    let editedVoxels = 0;
    let vrvdBytes = 0;
    let modifiedChunks = 0;
    for (const entry of this.deltas.values()) {
      if (entry.edits.size > 0) {
        modifiedChunks++;
        editedVoxels += entry.edits.size;
        vrvdBytes += 8 + entry.edits.size * 3;
      }
    }
    return {
      modifiedChunks,
      editedVoxels,
      vrvdBytes,
      castleCount: this.castles.length,
    };
  }

  exportVrvdSnapshot(): Array<{ key: VoxelChunkKey; hexPreview: string; bytes: Uint8Array }> {
    const out: Array<{ key: VoxelChunkKey; hexPreview: string; bytes: Uint8Array }> = [];
    for (const entry of this.deltas.values()) {
      if (entry.edits.size === 0) continue;
      const bytes = serializeChunkDelta(entry.edits);
      const previewLen = Math.min(bytes.length, 20);
      const hex = Array.from(bytes.slice(0, previewLen))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join(' ');
      out.push({ key: entry.key, hexPreview: hex + (bytes.length > previewLen ? ' ...' : ''), bytes });
    }
    return out;
  }
}

export interface GreedyVoxelMesh {
  key: VoxelChunkKey;
  chunkOrigin64: Vec3d;
  positions: Float32Array;
  normals: Float32Array;
  uvs: Float32Array;
  colors: Uint8Array;
  indices: Uint16Array;
  quadCount: number;
}

function shadeFace(base: readonly [number, number, number], axis: number, positive: boolean): [number, number, number] {
  let mul = 1.0;
  if (axis === 2) {
    mul = positive ? 1.0 : 0.62;
  } else if (axis === 0) {
    mul = positive ? 0.88 : 0.78;
  } else {
    mul = positive ? 0.92 : 0.74;
  }
  return [
    Math.round(clamp(base[0] * mul, 0, 255)),
    Math.round(clamp(base[1] * mul, 0, 255)),
    Math.round(clamp(base[2] * mul, 0, 255)),
  ];
}

/**
 * Greedy Voxel Mesher for a 16×16×16 sparse voxel chunk anchored to the planet's local tangent frame.
 * Renders only player-edited blocks (castles, keeps, battlements) so wilderness sits cleanly on the
 * curved Quadtree planet terrain without Z-fighting.
 */
export function buildGreedyVoxelChunkRTE(key: VoxelChunkKey, world: SparseVoxelWorld): GreedyVoxelMesh {
  const dim = VOXEL_CHUNK_DIM;
  const pad = dim + 2;
  const voxM = world.cfg.voxelSizeMeters;
  const baseVx = key.cx * dim;
  const baseVy = key.cy * dim;
  const baseVz = key.cz * dim;

  // 1. Exact float64 chunk center & tangent frame matching actual cube-face +u/+v grid directions
  const centerU = clamp((baseVx + 0.5 * dim) / world.halfFaceVoxels, -1, 1);
  const centerV = clamp((baseVy + 0.5 * dim) / world.halfFaceVoxels, -1, 1);
  const up = faceUVToUnitSphere(key.faceId, centerU, centerV);

  const eps = 1e-6;
  const probeU = centerU + eps <= 1 ? centerU + eps : centerU - eps;
  const signU = probeU > centerU ? 1 : -1;
  const duVec = scale3(sub3(faceUVToUnitSphere(key.faceId, probeU, centerV), up), signU);
  const tU = normalize3(sub3(duVec, scale3(up, dot3(duVec, up))));

  const probeV = centerV + eps <= 1 ? centerV + eps : centerV - eps;
  const signV = probeV > centerV ? 1 : -1;
  const dvVec = scale3(sub3(faceUVToUnitSphere(key.faceId, centerU, probeV), up), signV);
  const dvOrtho = sub3(dvVec, add3(scale3(up, dot3(dvVec, up)), scale3(tU, dot3(dvVec, tU))));
  const tV = normalize3(dvOrtho);
  const isRightHanded = dot3(cross3(tU, tV), up) >= 0;

  const centerR = world.cfg.radiusMeters + (baseVz + 0.5 * dim) * voxM;
  const chunkOrigin64 = scale3(up, centerR);

  // Exact local physical meter size per cube-face voxel step (Jacobian metric) so adjacent chunks stitch flush
  const stepUMeters = (length3(duVec) / eps) * (centerR / world.halfFaceVoxels);
  const stepVMeters = (length3(dvOrtho) / eps) * (centerR / world.halfFaceVoxels);

  // 2. Populate 18×18×18 padded sparse volume
  const vol = new Uint8Array(pad * pad * pad);
  const at = (x: number, y: number, z: number) => (x + 1) + (y + 1) * pad + (z + 1) * pad * pad;

  let hasSolid = false;
  for (let z = -1; z <= dim; z++) {
    for (let y = -1; y <= dim; y++) {
      for (let x = -1; x <= dim; x++) {
        const delta = world.getDeltaBlock({
          faceId: key.faceId,
          vx: baseVx + x,
          vy: baseVy + y,
          vz: baseVz + z,
        });
        const b = delta !== undefined ? delta : BlockId.Air;
        vol[at(x, y, z)] = b;
        if (x >= 0 && x < dim && y >= 0 && y < dim && z >= 0 && z < dim && isOpaqueBlock(b)) {
          hasSolid = true;
        }
      }
    }
  }

  if (!hasSolid) {
    return {
      key,
      chunkOrigin64,
      positions: new Float32Array(0),
      normals: new Float32Array(0),
      uvs: new Float32Array(0),
      colors: new Uint8Array(0),
      indices: new Uint16Array(0),
      quadCount: 0,
    };
  }

  const basis: readonly Vec3d[] = [tU, tV, up];
  const localToRte = (p: [number, number, number]): [number, number, number] => {
    const dx = (p[0] - 0.5 * dim) * stepUMeters;
    const dy = (p[1] - 0.5 * dim) * stepVMeters;
    const dz = (p[2] - 0.5 * dim) * voxM;
    return [
      tU.x * dx + tV.x * dy + up.x * dz,
      tU.y * dx + tV.y * dy + up.y * dz,
      tU.z * dx + tV.z * dy + up.z * dz,
    ];
  };

  const posOut: number[] = [];
  const nrmOut: number[] = [];
  const uvOut: number[] = [];
  const colOut: number[] = [];
  const idxOut: number[] = [];
  let quadCount = 0;

  const mask = new Int16Array(dim * dim);

  for (let d = 0; d < 3; d++) {
    const uAx = (d + 1) % 3;
    const vAx = (d + 2) % 3;
    const q: [number, number, number] = [0, 0, 0];
    q[d] = 1;

    for (let slice = -1; slice < dim; slice++) {
      let n = 0;
      for (let j = 0; j < dim; j++) {
        for (let i = 0; i < dim; i++) {
          const c: [number, number, number] = [0, 0, 0];
          c[d] = slice;
          c[uAx] = i;
          c[vAx] = j;

          const a = vol[at(c[0], c[1], c[2])] as BlockId;
          const b = vol[at(c[0] + q[0], c[1] + q[1], c[2] + q[2])] as BlockId;
          const aIn = slice >= 0;
          const bIn = slice + 1 < dim;
          const sa = isOpaqueBlock(a);
          const sb = isOpaqueBlock(b);

          if (sa && !sb && aIn) {
            mask[n] = a;
          } else if (!sa && sb && bIn) {
            mask[n] = -b;
          } else {
            mask[n] = 0;
          }
          n++;
        }
      }

      for (let j = 0; j < dim; j++) {
        for (let i = 0; i < dim; ) {
          const val = mask[j * dim + i];
          if (val === 0) {
            i++;
            continue;
          }

          let w = 1;
          while (i + w < dim && mask[j * dim + i + w] === val) w++;

          let h = 1;
          let done = false;
          while (j + h < dim) {
            for (let k = 0; k < w; k++) {
              if (mask[(j + h) * dim + i + k] !== val) {
                done = true;
                break;
              }
            }
            if (done) break;
            h++;
          }

          for (let row = 0; row < h; row++) {
            for (let col = 0; col < w; col++) {
              mask[(j + row) * dim + i + col] = 0;
            }
          }

          const positive = val > 0;
          const block = (positive ? val : -val) as BlockId;
          const nrmVec = positive ? basis[d] : scale3(basis[d], -1);
          const shaded = shadeFace(blockAlbedo(block), d, positive);

          const p0: [number, number, number] = [0, 0, 0];
          const p1: [number, number, number] = [0, 0, 0];
          const p2: [number, number, number] = [0, 0, 0];
          const p3: [number, number, number] = [0, 0, 0];
          p0[d] = p1[d] = p2[d] = p3[d] = slice + 1;
          p0[uAx] = i;
          p0[vAx] = j;
          p1[uAx] = i + w;
          p1[vAx] = j;
          p2[uAx] = i + w;
          p2[vAx] = j + h;
          p3[uAx] = i;
          p3[vAx] = j + h;

          const baseIdx = posOut.length / 3;
          const pts = [localToRte(p0), localToRte(p1), localToRte(p2), localToRte(p3)];
          const quadUvs: readonly [number, number][] = [
            [0, 0],
            [w, 0],
            [w, h],
            [0, h],
          ];
          for (let qIdx = 0; qIdx < 4; qIdx++) {
            const pt = pts[qIdx];
            posOut.push(pt[0], pt[1], pt[2]);
            nrmOut.push(nrmVec.x, nrmVec.y, nrmVec.z);
            uvOut.push(quadUvs[qIdx][0], quadUvs[qIdx][1]);
            colOut.push(shaded[0], shaded[1], shaded[2]);
          }

          const ccw = isRightHanded ? positive : !positive;
          if (ccw) {
            idxOut.push(baseIdx, baseIdx + 1, baseIdx + 2, baseIdx, baseIdx + 2, baseIdx + 3);
          } else {
            idxOut.push(baseIdx, baseIdx + 2, baseIdx + 1, baseIdx, baseIdx + 3, baseIdx + 2);
          }
          quadCount++;
          i += w;
        }
      }
    }
  }

  return {
    key,
    chunkOrigin64,
    positions: new Float32Array(posOut),
    normals: new Float32Array(nrmOut),
    uvs: new Float32Array(uvOut),
    colors: new Uint8Array(colOut),
    indices: new Uint16Array(idxOut),
    quadCount,
  };
}
