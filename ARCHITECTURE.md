# Voxel Realms — System Architecture

> **Last Updated:** 20/11/2026  
> **Status:** Production Canonical Reference

## 1. Planetary Scale & Relative-to-Eye (RTE) Rendering

Rendering a walkable **1,000,000 km diameter** sphere (`R = 500,000,000 m`) with 1-meter voxel blocks exceeds IEEE-754 float32 precision by more than five orders of magnitude. Voxel Realms eliminates vertex jitter and Z-fighting through four pillars:

1. **Float64 World Coordinates (`Vec3d`)**: Camera position, player position, chunk origins, and castle landmarks are computed exclusively in JS 64-bit IEEE-754 floats (`src/planet/planetMath.ts`).
2. **Relative-to-Eye (RTE) GPU Upload**: The WebGL camera stays fixed at `(0, 0, 0)`. Every terrain chunk, voxel mesh, prop, and avatar translates by `origin64 - camPos64` before float32 upload.
3. **Logarithmic Depth Buffer**: `WebGLRenderer({ logarithmicDepthBuffer: true })` spans `near = 0.2 m` to `far = 4,000,000,000 m` seamlessly from grass blades to orbital deep space.
4. **Analytic Cube-Sphere Quadtree + Skirts**: All 6 cube faces subdivide down to `LOD 20` with crack-hiding downward skirts and parent-fallback streaming (`src/planet/planetChunkBuilder.ts`).

## 2. Sparse Voxel Engine & VRVD Binary Persistence

- **Chunk Layout**: `16 × 16 × 16` sparse delta maps keyed by `faceId:cx:cy:cz` (`src/planet/voxelWorld.ts`).
- **Greedy Meshing**: Coplanar faces of identical opaque `BlockId` values merge per chunk slice, cutting draw geometry by 65–85%.
- **VRVD Binary Codec**: 8-byte header (`VRVD` magic + version + edit count) followed by packed 3-byte records (`uint16 localIdx + uint8 blockId`), yielding ~3 bytes per edited voxel.
- **Omniverse Reality Manipulation**: `stampOmniverseGrandCitadel` weaves 1,800+ gilded sanctum voxels instantaneously; `reclaimArea` dissolves sparse deltas and landmarks cleanly back into stardust.

## 3. GPU-Instanced 100-Arm Anantakosha Avatar Rig

- **Exact 100 Celestial Arms**: `96` GPU-instanced concentric halo arms across 3 rings (`24 + 32 + 40`) + `2` articulated primary foreground arms + `2` colossal 5-fingered galaxy-palm arms (`src/scene/ownerAvatar3d.ts`).
- **Dual Scale Manifestation**: Operates both on the walkable surface (`1×` to `80× God`) and at **Galactic Orbital Scale** (`0.72 × R`) framing the entire 1,000,000 km sphere from space.
