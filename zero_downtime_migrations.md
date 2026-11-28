# Zero Downtime Migrations

> **Last Updated:** 20/11/2026  
> **Category:** Operations, SRE & Quality  
> **Target Service:** Voxel Realms WebGL / TypeScript Platform

## 1. Operational Objective

Operational engineering playbook and quality standard governing Zero Downtime Migrations across Voxel Realms build, test, and production lifecycles.

## 2. Verification & Telemetry Standards

| Signal / Gate | Target Threshold | Verification Method |
| :--- | :--- | :--- |
| **Static Type Integrity** | 0 TypeScript errors | `npm run lint` (`tsc --noEmit`) |
| **Deterministic Core Math** | 100% unit test pass rate (pole-safe kinematics, < 1e-12 inverse error) | `npx --yes tsx --test src/planet/planet.test.ts` |
| **Production Bundle** | Exit code 0, zero unresolved imports | `npm run build` |
| **Runtime Stability** | 0 uncaught browser console errors across Orbit, Walk & Modal states | Headless Chromium verification |

## 3. Standard Operating Procedure

1. **Pre-Flight Check**: Confirm clean repository state, valid `.env.example`, and green unit test execution.
2. **Execution**: Apply changes atomically with deterministic fallback handling (including software-WebGL throttling when GPU acceleration is unavailable).
3. **Validation & Recovery**: Confirm telemetry readout (`LOD`, `VRVD bytes`, `Keeps`) and execute rollback procedures (`rollback_procedures.md`) immediately if any invariant regresses.

## 4. Related Operational Docs

- `slo_sla_sli.md` · `monitoring.md` · `incident response.md` · `rollback_procedures.md` · `test_strategy.md`
