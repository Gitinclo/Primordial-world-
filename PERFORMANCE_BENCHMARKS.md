# Performance Benchmarks

> **Last Updated:** 20/11/2026  
> **Category:** Core Architecture & Engine  
> **Engine Baseline:** Vite `^8.3.0` · React `^19.0.1` · Three.js `^0.187.0` · TypeScript `^7.0.2`

## 1. Architectural Scope

Core technical design specification for Performance Benchmarks within the 1,000,000 km spherical planet engine and sparse greedy-meshed voxel runtime.

## 2. Design Invariants

| Invariant | Requirement | Module Owner |
| :--- | :--- | :--- |
| **Precision Safety** | All 1,000,000 km world coordinates remain in float64 until RTE GPU subtraction | `src/planet/planetMath.ts` |
| **Zero-Seam Streaming** | Parent-fallback quadtree chunks with crack-hiding skirts across all 6 cube faces | `src/planet/planetChunkBuilder.ts` |
| **Compact Persistence** | Sparse `16×16×16` voxel deltas serialized via 3-byte-per-edit VRVD framing | `src/planet/voxelWorld.ts` |
| **60Hz Frame Hygiene** | Zero React `setState` calls inside `requestAnimationFrame`; throttled telemetry push | `src/scene/PlanetViewport.tsx` |

## 3. Implementation & Verification Commands

```bash
npm run lint
npx --yes tsx --test src/planet/planet.test.ts
npm run build
```

## 4. Related Specifications

- `ARCHITECTURE.md` · `SYSTEM_DESIGN.md` · `STORAGE_ENGINE.md` · `SIMULATION_TICK_LOOP.md` · `README.md`
