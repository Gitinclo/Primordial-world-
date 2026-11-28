# Data Processing Agreement

> **Last Updated:** 20/11/2026  
> **Category:** Security, Governance & Legal  
> **Steward:** `creatergame31@gmail.com`

## 1. Purpose & Scope

Governance, compliance, and security policy defining Data Processing Agreement for Voxel Realms deployments and creatergame31@gmail.com realm stewardship.

This document defines mandatory controls, accountability boundaries, and compliance invariants applicable to the Voxel Realms application, source repository, and operational environments.

## 2. Control Objectives

| Control Area | Standard | Enforcement Point |
| :--- | :--- | :--- |
| **Access & Identity** | Least-privilege RBAC isolating Tier 0 Sovereign capabilities to `creatergame31@gmail.com` | `src/data/speciesCatalog.ts` & `RBAC_MATRIX.md` |
| **Secrets & Credentials** | Zero hardcoded API keys or credentials; runtime injection via environment secrets only | `.env.example` & server-side boundaries |
| **Input & Rendering Safety** | Strict TypeScript validation and safe React DOM bindings (zero raw HTML injection) | `npm run lint` (`tsc --noEmit`) |
| **Auditability** | Deterministic state transitions and verifiable release artifacts | `docs/adr/` & `CHANGELOG.md` |

## 3. Governance & Review Cadence

- Policy updates require explicit review via Pull Request (`.github/PULL_REQUEST_TEMPLATE.md`).
- Security findings follow `VULNERABILITY_DISCLOSURE.md` and `SECURITY.md`.
- Legal, licensing, and privacy commitments align with `LICENSE.md`, `PRIVACY.md`, and `TERMS.md`.
