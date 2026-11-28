# Architecture Change

> **Template Path:** `.github/PULL_REQUEST_TEMPLATE/architecture_change.md`  
> **Last Updated:** 20/11/2026

## Summary of Changes

- Describe the intent and scope of this architecture change.
- Reference related issues, ADRs (`docs/adr/`), or lore specifications.

## Affected Subsystems

- [ ] Planetary Math / Terrain (`src/planet/`)
- [ ] 3D Rendering & 100-Arm Anantakosha Rig (`src/scene/`)
- [ ] HUD / Modals / Codex UI (`src/components/`)
- [ ] Lore / Species / Documentation (`src/data/`, `*.md`)

## Verification Gate

- [ ] `npm run lint` passes cleanly
- [ ] `npx --yes tsx --test src/planet/planet.test.ts` passes with zero failures
- [ ] `npm run build` completes with exit code 0
