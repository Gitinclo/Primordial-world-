# Voxel Realms — 1,000,000 km Spherical Planet & The Anantakosha Engine

> **Last Updated:** 20/11/2026  
> **Realm Owner (Tier 0):** `creatergame31@gmail.com` (**The Anantakosha** — 100 Celestial Arms · 100 Infinity Omniverses)  
> **Runtime & Toolchain:** Node.js `22.x` (`@types/node ^22.14.0`) · TypeScript `^7.0.2` · Vite `^8.3.0` · React `^19.0.1` · Three.js `^0.187.0` · Tailwind CSS `^4.3.3`

A double-precision **1,000,000 km diameter** walkable Earth-like spherical planet, castle warfare voxel engine, Top 100 Fictional Species Codex, and **100-Arm Infinite Omniverse Deity** simulation built in React, TypeScript, and Three.js.

---

## 1. Project Architecture Map

```text
/
├── index.html                        # Vite HTML entry, SEO meta tags, Google Fonts
├── metadata.json                     # App manifest (name, description, permissions)
├── package.json                      # Dependencies & verified npm CLI scripts
├── tsconfig.json                     # TypeScript ES2022 + bundler module config
├── vite.config.ts                    # Vite 8 + React + Tailwind v4 plugin config
├── .env.example                      # Environment variable template (dummy values only)
├── .github/                          # Issue templates, PR templates & enforcement docs
│   ├── CODE_OF_CONDUCT_ENFORCEMENT.md
│   ├── PULL_REQUEST_TEMPLATE.md
│   ├── ISSUE_TEMPLATE/               # 10 structured issue report & feedback forms
│   └── PULL_REQUEST_TEMPLATE/        # Architecture, breaking change, hotfix & lore templates
├── docs/                             # Engineering governance records
│   ├── adr/                          # Architecture Decision Records (0001 + TEMPLATE)
│   └── rfcs/                         # RFC proposal template
├── public/assets/aistudio/           # Canonical Anantakosha artwork & PDF lore archives
└── src/
    ├── main.tsx                      # React 19 root mount
    ├── index.css                     # Tailwind CSS v4 (@import "tailwindcss") & HUD surfaces
    ├── App.tsx                       # App state machine, hotkeys, modal orchestration & persistence
    ├── components/
    │   ├── TitleOverlay.tsx          # Hero orbital/deity title screen & launch CTAs
    │   ├── PlanetHud.tsx             # Telemetry readout, top-right utility bar & bottom dock
    │   ├── OwnerPanelModal.tsx       # Tier 0 Sovereign Console (100-Arm Deity, Cycle, Lore, Powers)
    │   ├── SpeciesCodexModal.tsx     # Top 100 Fictional Species Codex (Tiers 1–5) & RBAC
    │   ├── DocsArchiveModal.tsx      # Searchable 212-document Markdown & Lore Archive viewer
    │   ├── WorldMapModal.tsx         # Interactive equirectangular planet map & teleport pins
    │   ├── EngineCodeModal.tsx       # C++ / Drizzle VRVD binary codec inspector
    │   └── PauseModal.tsx            # Simulation pause menu
    ├── data/
    │   ├── anantakoshaLore.ts        # Chronology Chapters I–IV, Cycle of Hands & 100-arm layout
    │   ├── speciesCatalog.ts         # Top 100 species data (20 per tier) & Owner RBAC rules
    │   ├── docsArchive.ts            # Single-source manifest & renderer for all 212 Markdown docs
    │   └── engineArtifacts.ts        # C++ & Drizzle VRVD reference artifacts
    ├── planet/
    │   ├── planetMath.ts             # Analytic float64 cube-sphere math & RTE transforms
    │   ├── earthTerrain.ts           # Deterministic 3D fBm continents, biomes & spawn finder
    │   ├── planetChunkBuilder.ts     # Crack-free quadtree LOD streamer with edge skirts
    │   ├── voxelWorld.ts             # Sparse 16³ voxel chunks, greedy mesher, VRVD codec, Weaving/Reclamation
    │   ├── characterController.ts    # Parallel-transport pole-safe walking, cosmic flight & zero-G
    │   └── planet.test.ts            # Deterministic node:test unit verification suite
    └── scene/
        ├── PlanetViewport.tsx        # Three.js WebGLRenderer, Galactic Orbital Deity & Astral Sky
        ├── ownerAvatar3d.ts          # Procedural 100-Arm Anantakosha 3D rig & shockwave VFX
        ├── planetShaders.ts          # Custom GLSL atmosphere, clouds, ocean & planet shaders
        ├── localTerrainPatch.ts      # High-density 240m local walkable surface patch
        └── soundEffects.ts           # Procedural Web Audio API feedback cues
```

---

## 2. Tech Stack & Agent Coding Constraints

| Layer | Package / Engine | Verified Version | Constraint / Engineering Rule |
| :--- | :--- | :--- | :--- |
| UI Framework | `react`, `react-dom` | `^19.0.1` | Functional components + hooks; never call `setState` inside `requestAnimationFrame` |
| 3D Rendering | `three`, `@types/three` | `^0.187.0` | Relative-to-Eye (RTE) float64→float32 transforms; logarithmic depth buffer enabled |
| Styling | `tailwindcss`, `@tailwindcss/vite` | `^4.3.3` | Use `@import "tailwindcss";` in `src/index.css`; avoid `backdrop-filter` over WebGL canvas |
| Bundler | `vite`, `@vitejs/plugin-react` | `^8.3.0` / `^6.1.1` | Dev server bound to port `3000`; HMR disabled in container |
| Language | `typescript` | `^7.0.2` | ES2022 strict static typing; verify with `npm run lint` (`tsc --noEmit`) |
| Unit Tests | `node:test` + `tsx` | `^4.21.0` | Run via `npx --yes tsx --test src/planet/planet.test.ts` |
| Icons / Motion | `lucide-react`, `motion` | `^0.546.0` / `^12.23.24` | Native accessible `<button>` controls with unique `aria-label` values |

### Non-Negotiable Engineering Rules
1. **Float64 Precision Boundary**: All planetary world coordinates (`R = 500,000,000 m`) MUST stay in `Vec3d` double precision and convert to float32 Relative-to-Eye (RTE) offsets before GPU upload.
2. **Pole-Safe Kinematics**: Never use Euler yaw/pitch around global Y for surface locomotion; always parallel-transport the tangent frame along the unit sphere normal.
3. **Sovereign RBAC**: `creatergame31@gmail.com` holds Tier 0 ownership (100-Arm Anantakosha, Tiers 1–5 unlock, Weaving `G`, Reclamation `K`, Astral Sky `N`, 80× scale, 1000× velocity, 0.00g zero-G).
4. **No Secrets in Client Code**: Never commit real credentials or embed private keys in frontend bundles.

---

## 3. Zero-Friction Setup & CLI Commands

```bash
# 1. Install dependencies
npm install

# 2. Launch local dev server on http://localhost:3000
npm run dev

# 3. Type-check the entire TypeScript codebase
npm run lint

# 4. Run the deterministic planetary math, voxel, species, deity & docs unit test suite
npx --yes tsx --test src/planet/planet.test.ts

# 5. Execute a clean production bundle build
npm run build

# 6. Preview the production bundle locally
npm run preview

# 7. Clean build outputs
npm run clean
```

---

## 4. Environment Variables

| Variable | Required | Description | Example / Dummy Format |
| :--- | :--- | :--- | :--- |
| `GEMINI_API_KEY` | Optional (server-side only) | API key for optional Gemini AI features, injected via environment secrets | `MY_GEMINI_API_KEY` |
| `APP_URL` | Optional | Public origin URL used for self-referential links and callbacks | `MY_APP_URL` |

---

## 5. Complete Documentation Index (212 Markdown Files)

This repository includes **212 structured Markdown documents** spanning Cultivation & Omniverse Lore (`COSMOLOGY.md`, `Four-Path Cultivation.md`, `REALMS_AND_TIERS.md`), Core Engine Specs (`ARCHITECTURE.md`, `STORAGE_ENGINE.md`, `SIMULATION_TICK_LOOP.md`), Security & Legal Policies (`SECURITY.md`, `RBAC_MATRIX.md`, `ZERO_TRUST_POLICY.md`), Operational SRE Runbooks (`slo_sla_sli.md`, `chaos_engineering.md`, `disaster_recovery.md`), GitHub templates (`.github/`), and Architecture Decision Records (`docs/adr/`, `docs/rfcs/`). Browse and search all 212 files live inside the app by pressing **`D`** or clicking **Docs (212)**.
