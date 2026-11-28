## Summary

Describe the change, why it is needed, and which Voxel Realms subsystem it affects.

## Verification Checklist

- [ ] `npm run lint` (`tsc --noEmit`) passes with zero errors
- [ ] `npx --yes tsx --test src/planet/planet.test.ts` passes 100%
- [ ] `npm run build` succeeds cleanly
- [ ] Verified rendered 3D viewport & HUD layout (zero console errors)
- [ ] Updated affected documentation in the 212-doc archive and `README.md` if paths or scripts changed
