# 1. Record Architecture Decisions

Date: 20/11/2026

## Status

Accepted

## Context

Voxel Realms spans double-precision planetary rendering (`R = 500,000,000 m`), sparse greedy-meshed voxel persistence (VRVD), GPU-instanced 100-arm deity rendering, and a 100-species RBAC codex. Significant engineering trade-offs must remain discoverable for both human engineers and autonomous AI agents.

## Decision

We record all significant architectural decisions as numbered Markdown files under `docs/adr/` following the lightweight Nygard format (`docs/adr/TEMPLATE.md`).

## Consequences

- Every major subsystem choice (RTE camera transforms, analytic cube-sphere inverse mapping, InstancedMesh 100-arm rig, VRVD binary framing) has a clear, immutable audit trail.
- New contributors and AI coding agents read `README.md` and `docs/adr/` before modifying core rendering or persistence boundaries.
