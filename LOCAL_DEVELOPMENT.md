# Local Development Guide

> **Last Updated:** 20/11/2026

## Prerequisites

- **Node.js**: `22.x` LTS (or Bun runtime compatible with `package.json`)
- **Browser**: Modern Chromium / Firefox / Safari with WebGL 2 support

## Quick Start

```bash
# Install all runtime and dev dependencies
npm install

# Start Vite dev server on port 3000 (0.0.0.0)
npm run dev

# Verify TypeScript compilation (zero errors)
npm run lint

# Execute the full deterministic planet & docs unit test suite
npx --yes tsx --test src/planet/planet.test.ts

# Build optimized production bundle
npm run build
```

## Key Keyboard Shortcuts in Dev Preview

| Key | Action |
| :--- | :--- |
| `WASD` / `Arrows` | Walk or fly across curved spherical terrain |
| `Space` / `E` & `Q` / `Ctrl` | Ascend / descend during Cosmic Flight (`F`) |
| `G` / `K` / `N` | Weave Omniverse Sanctum / Reclaim Void / Toggle Astral Sky (Owner) |
| `X` / `V` | Cycle 100 Hands posture / Cycle 3rd-Person, Front Showcase & 1st-Person views |
| `R` / `O` / `D` / `M` / `C` | Open Species Codex / Owner Console / Docs Archive (212) / World Map / VRVD Code |
