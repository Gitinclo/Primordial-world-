import { ANANTAKOSHA_PROFILE } from './anantakoshaLore';
import { OWNER_EMAIL } from './speciesCatalog';

export type DocFolderGroup = 'core' | 'operational' | 'github' | 'docs';

export type DocDomain =
  | 'cultivation-lore'
  | 'architecture-engine'
  | 'security-legal'
  | 'operations-sre'
  | 'github-templates'
  | 'adr-rfc';

export interface DocArchiveEntry {
  path: string;
  fileName: string;
  folder: string;
  group: DocFolderGroup;
  domain: DocDomain;
  title: string;
  summary: string;
  tags: readonly string[];
}

export const DOC_LAST_UPDATED = '20/11/2026';

export const DOC_DOMAIN_META: Record<
  DocDomain,
  { label: string; shortLabel: string; accentHex: string; description: string }
> = {
  'cultivation-lore': {
    label: 'Cultivation, Cosmology & Lore',
    shortLabel: 'Lore & Cultivation',
    accentHex: '#f59e0b',
    description: 'The Anantakosha cosmology, Four-Path Cultivation, realms, factions, alchemy, and world geography.',
  },
  'architecture-engine': {
    label: 'Core Architecture & Engine',
    shortLabel: 'Architecture',
    accentHex: '#38bdf8',
    description: '1,000,000 km planet math, RTE shaders, greedy voxel meshing, VRVD codecs, APIs, and local development.',
  },
  'security-legal': {
    label: 'Security, Governance & Legal',
    shortLabel: 'Security & Legal',
    accentHex: '#a78bfa',
    description: 'Zero-trust policy, RBAC matrix, threat modeling, GDPR/CCPA compliance, licensing, and community governance.',
  },
  'operations-sre': {
    label: 'Operations, SRE & Quality',
    shortLabel: 'Ops & QA',
    accentHex: '#34d399',
    description: 'SLOs, runbooks, chaos/load/soak testing, observability pipelines, incident response, and disaster recovery.',
  },
  'github-templates': {
    label: 'GitHub Templates & Workflows',
    shortLabel: 'GitHub',
    accentHex: '#fb7185',
    description: 'Issue forms, pull request templates, release checklists, and enforcement guidelines under .github/.',
  },
  'adr-rfc': {
    label: 'ADRs & RFCs',
    shortLabel: 'ADRs & RFCs',
    accentHex: '#fbbf24',
    description: 'Architecture Decision Records and Request for Comments templates under docs/.',
  },
};

const CORE_TOP_LEVEL_FILES: readonly string[] = [
  'LOCAL_DEVELOPMENT.md',
  'ACCEPTABLE_USE_POLICY.md',
  'ACCESS_CONTROL.md',
  'ACKNOWLEDGMENTS.md',
  'AI_BEHAVIOR_TREES.md',
  'AI_USAGE_POLICY.md',
  'ALCHEMY_AND_PILLS.md',
  'ANALYTICS_TAXONOMY.md',
  'API_SPEC.md',
  'ARCHITECTURE.md',
  'ARTIFACT_FORGING.md',
  'ASCENSION_PROTOCOL.md',
  'ATTACK_SURFACE.md',
  'AUCTION_HOUSE_MECHANICS.md',
  'AUDIT_LOGGING.md',
  'AUTHORS.md',
  'AUTH_FLOWS.md',
  'BALANCE_PHILOSOPHY.md',
  'BEAST_COMPENDIUM.md',
  'BLOODLINE_INHERITANCE.md',
  'BREAKTHROUGH_MECHANICS.md',
  'BUG_BOUNTY.md',
  'BUILD_SYSTEM.md',
  'CACHING_STRATEGY.md',
  'CALAMITIES_AND_EXTINCTIONS.md',
  'CCPA_COMPLIANCE.md',
  'CHANGELOG.md',
  'CLI_REFERENCE.md',
  'CODE_OF_CONDUCT.md',
  'CODING_STANDARDS.md',
  'COMBAT_FORMULAS.md',
  'COMMUNICATION_CHANNELS.md',
  'COMMUNITY_GUIDELINES.md',
  'CONCURRENCY_MODEL.md',
  'CONTENT_MODERATION_POLICY.md',
  'CONTRIBUTING.md',
  'COOKIE_POLICY.md',
  'COPYRIGHT.md',
  'COSMOLOGY.md',
  'CREATION_MYTH.md',
  'CREDITS.md',
  'CRYPTOGRAPHY_SPEC.md',
  'DAMAGE_TAXONOMY.md',
  'DATA_CLASSIFICATION.md',
  'DATA_DICTIONARY.md',
  'DATA_PIPELINE.md',
  'DATA_PROCESSING_AGREEMENT.md',
  'DATA_RETENTION.md',
  'DEBUGGING_GUIDE.md',
  'DECISION_LOG.md',
  'DEMONIC_VS_RIGHTEOUS_PATHS.md',
  'DEPENDENCY_POLICY.md',
  'DEPRECATION_POLICY.md',
  'DMCA_POLICY.md',
  'DOC_CONVENTIONS.md',
  'DOMAIN_MODEL.md',
  'DUAL_CULTIVATION_AND_BONDS.md',
  'ETHICS.md',
  'EULA.md',
  'EVENT_CATALOG.md',
  'EVENT_SCHEMA_REGISTRY.md',
  'EXPORT_COMPLIANCE.md',
  'FACTION_DIPLOMACY.md',
  'FAQ.md',
  'FEATURE_FLAGS.md',
  'FORBIDDEN_TECHNIQUES.md',
  'FORMATION_ARRAYS.md',
  'Four-Path Cultivation.md',
  'GDPR_COMPLIANCE.md',
  'GLOSSARY.md',
  'GOVERNANCE.md',
  'HEAVENLY_LAWS.md',
  'HERBOLOGY_INDEX.md',
  'INCIDENT_FORENSICS.md',
  'KARMA_AND_DAO.md',
  'LANGUAGE_AND_RUNES.md',
  'LEGAL.md',
  'LICENSE.md',
  'LORE.md',
  'MAINTAINERS.md',
  'MANIFESTO.md',
  'MEETING_NOTES.md',
  'MEMORY_MANAGEMENT.md',
  'MERIDIAN_SYSTEM.md',
  'MIGRATION.md',
  'MIND_DEMONS.md',
  'MODDING_API.md',
  'NETWORK_TOPOLOGY.md',
  'ONBOARDING.md',
  'OPEN_SOURCE_LICENSES.md',
  'PATENTS.md',
  'PENETRATION_TESTING.md',
  'PERFORMANCE_BENCHMARKS.md',
  'PHILOSOPHY.md',
  'PHYSIQUES.md',
  'PLUGIN_ARCHITECTURE.md',
  'POCKET_REALMS_AND_GROTTOES.md',
  'PRINCIPLES.md',
  'PRIVACY.md',
  'PROTOCOL_SPEC.md',
  'QI_ECONOMY.md',
  'RBAC_MATRIX.md',
  'README.md',
  'REALMS_AND_TIERS.md',
  'RELEASE_NOTES.md',
  'RELICS_AND_TREASURES.md',
  'REPUTATION_SYSTEM.md',
  'RFC_PROCESS.md',
  'RNG_AND_SEEDING.md',
  'ROADMAP.md',
  'SANDBOXING.md',
  'SBOM.md',
  'SCALABILITY_MATRIX.md',
  'SCHEMA_EVOLUTION.md',
  'SECLUSION_AND_MEDITATION.md',
  'SECT_HIERARCHY.md',
  'SECURITY.md',
  'SIMULATION_TICK_LOOP.md',
  'SOUL_IMPRINTING.md',
  'SPIRIT_ROOTS.md',
  'STATE_MACHINE.md',
  'STORAGE_ENGINE.md',
  'STYLE_GUIDE.md',
  'SUBPROCESSORS.md',
  'SUPPLY_CHAIN_SECURITY.md',
  'SUPPORT.md',
  'SYSTEM_DESIGN.md',
  'TALISMAN_INSCRIPTION.md',
  'TECHNIQUE_SYNERGIES.md',
  'TECH_DEBT.md',
  'TERMS.md',
  'THIRD_PARTY_NOTICES.md',
  'THREAT_MODEL.md',
  'TIMELINE_OF_ERAS.md',
  'TRADEMARKS.md',
  'TRIBULATION_SYSTEM.md',
  'TRUST_BOUNDARIES.md',
  'UPGRADING.md',
  'VISION.md',
  'VULNERABILITY_DISCLOSURE.md',
  'WAIVER.md',
  'WORLD_GEOGRAPHY.md',
  'ZERO_TRUST_POLICY.md',
];

const OPERATIONAL_ENGINEERING_FILES: readonly string[] = [
  'accessibility_qa.md',
  'alerting_matrix.md',
  'backups.md',
  'blameless_retrospective.md',
  'bug_triage_protocol.md',
  'business_continuity.md',
  'canary_deployments.md',
  'capacity_planning.md',
  'chaos_engineering.md',
  'compatibility_matrix.md',
  'cost_optimization.md',
  'dependency.md',
  'deployment validation.md',
  'determinism_validation.md',
  'disaster_recovery.md',
  'discipline.md',
  'edge_cases.md',
  'environment hardening.md',
  'error_budgets.md',
  'fuzz_testing.md',
  'immutable_infrastructure.md',
  'incident response.md',
  'invariants.md',
  'key_rotation.md',
  'load_testing.md',
  'localization_qa.md',
  'log_aggregation.md',
  'monitoring.md',
  'observability_pipeline.md',
  'on_call_rotation.md',
  'playbooks.md',
  'postmortem_template.md',
  'real-world QA.md',
  'regression_suite.md',
  'rollback_procedures.md',
  'root_cause_analysis.md',
  'runbooks.md',
  'secrets_management.md',
  'security_spec.md',
  'severity_definitions.md',
  'slo_sla_sli.md',
  'smoke_tests.md',
  'soak_testing.md',
  'stress_testing.md',
  'telemetry_spec.md',
  'test_harness.md',
  'test_strategy.md',
  'tracing.md',
  'uat_checklist.md',
  'zero_downtime_migrations.md',
];

const GITHUB_TEMPLATE_FILES: readonly string[] = [
  '.github/CODE_OF_CONDUCT_ENFORCEMENT.md',
  '.github/ISSUE_TEMPLATE/balance_feedback.md',
  '.github/ISSUE_TEMPLATE/bug_report.md',
  '.github/ISSUE_TEMPLATE/documentation_gap.md',
  '.github/ISSUE_TEMPLATE/feature_request.md',
  '.github/ISSUE_TEMPLATE/incident_report.md',
  '.github/ISSUE_TEMPLATE/lore_inconsistency.md',
  '.github/ISSUE_TEMPLATE/performance_regression.md',
  '.github/ISSUE_TEMPLATE/release_checklist.md',
  '.github/ISSUE_TEMPLATE/security_vulnerability.md',
  '.github/ISSUE_TEMPLATE/tech_debt.md',
  '.github/PULL_REQUEST_TEMPLATE.md',
  '.github/PULL_REQUEST_TEMPLATE/architecture_change.md',
  '.github/PULL_REQUEST_TEMPLATE/breaking_change.md',
  '.github/PULL_REQUEST_TEMPLATE/hotfix.md',
  '.github/PULL_REQUEST_TEMPLATE/lore_addition.md',
];

const DOCS_SUBFOLDER_FILES: readonly string[] = [
  'docs/adr/0001-record-architecture-decisions.md',
  'docs/adr/TEMPLATE.md',
  'docs/rfcs/TEMPLATE.md',
];

const CULTIVATION_LORE_SET = new Set<string>([
  'ALCHEMY_AND_PILLS.md',
  'ARTIFACT_FORGING.md',
  'ASCENSION_PROTOCOL.md',
  'AUCTION_HOUSE_MECHANICS.md',
  'BALANCE_PHILOSOPHY.md',
  'BEAST_COMPENDIUM.md',
  'BLOODLINE_INHERITANCE.md',
  'BREAKTHROUGH_MECHANICS.md',
  'CALAMITIES_AND_EXTINCTIONS.md',
  'COMBAT_FORMULAS.md',
  'COSMOLOGY.md',
  'CREATION_MYTH.md',
  'DAMAGE_TAXONOMY.md',
  'DEMONIC_VS_RIGHTEOUS_PATHS.md',
  'DUAL_CULTIVATION_AND_BONDS.md',
  'FACTION_DIPLOMACY.md',
  'FORBIDDEN_TECHNIQUES.md',
  'FORMATION_ARRAYS.md',
  'Four-Path Cultivation.md',
  'GLOSSARY.md',
  'HEAVENLY_LAWS.md',
  'HERBOLOGY_INDEX.md',
  'KARMA_AND_DAO.md',
  'LANGUAGE_AND_RUNES.md',
  'LORE.md',
  'MERIDIAN_SYSTEM.md',
  'MIND_DEMONS.md',
  'PHILOSOPHY.md',
  'PHYSIQUES.md',
  'POCKET_REALMS_AND_GROTTOES.md',
  'QI_ECONOMY.md',
  'REALMS_AND_TIERS.md',
  'RELICS_AND_TREASURES.md',
  'REPUTATION_SYSTEM.md',
  'SECLUSION_AND_MEDITATION.md',
  'SECT_HIERARCHY.md',
  'SOUL_IMPRINTING.md',
  'SPIRIT_ROOTS.md',
  'TALISMAN_INSCRIPTION.md',
  'TECHNIQUE_SYNERGIES.md',
  'TIMELINE_OF_ERAS.md',
  'TRIBULATION_SYSTEM.md',
  'WORLD_GEOGRAPHY.md',
]);

const SECURITY_LEGAL_SET = new Set<string>([
  'ACCEPTABLE_USE_POLICY.md',
  'ACCESS_CONTROL.md',
  'ACKNOWLEDGMENTS.md',
  'AI_USAGE_POLICY.md',
  'ATTACK_SURFACE.md',
  'AUDIT_LOGGING.md',
  'AUTHORS.md',
  'AUTH_FLOWS.md',
  'BUG_BOUNTY.md',
  'CCPA_COMPLIANCE.md',
  'CODE_OF_CONDUCT.md',
  'COMMUNICATION_CHANNELS.md',
  'COMMUNITY_GUIDELINES.md',
  'CONTENT_MODERATION_POLICY.md',
  'CONTRIBUTING.md',
  'COOKIE_POLICY.md',
  'COPYRIGHT.md',
  'CREDITS.md',
  'CRYPTOGRAPHY_SPEC.md',
  'DATA_CLASSIFICATION.md',
  'DATA_PROCESSING_AGREEMENT.md',
  'DATA_RETENTION.md',
  'DEPENDENCY_POLICY.md',
  'DEPRECATION_POLICY.md',
  'DMCA_POLICY.md',
  'ETHICS.md',
  'EULA.md',
  'EXPORT_COMPLIANCE.md',
  'GDPR_COMPLIANCE.md',
  'GOVERNANCE.md',
  'INCIDENT_FORENSICS.md',
  'LEGAL.md',
  'LICENSE.md',
  'MAINTAINERS.md',
  'MANIFESTO.md',
  'OPEN_SOURCE_LICENSES.md',
  'PATENTS.md',
  'PENETRATION_TESTING.md',
  'PRINCIPLES.md',
  'PRIVACY.md',
  'RBAC_MATRIX.md',
  'SANDBOXING.md',
  'SBOM.md',
  'SECURITY.md',
  'SUBPROCESSORS.md',
  'SUPPLY_CHAIN_SECURITY.md',
  'SUPPORT.md',
  'TERMS.md',
  'THIRD_PARTY_NOTICES.md',
  'THREAT_MODEL.md',
  'TRADEMARKS.md',
  'TRUST_BOUNDARIES.md',
  'VULNERABILITY_DISCLOSURE.md',
  'WAIVER.md',
  'ZERO_TRUST_POLICY.md',
]);

function humanizeDocTitle(filePath: string): string {
  const base = filePath.split('/').pop() ?? filePath;
  const stem = base.replace(/\.md$/i, '');
  const acronyms: Record<string, string> = {
    AI: 'AI',
    API: 'API',
    ADR: 'ADR',
    CCPA: 'CCPA',
    CLI: 'CLI',
    DMCA: 'DMCA',
    EULA: 'EULA',
    FAQ: 'FAQ',
    GDPR: 'GDPR',
    QA: 'QA',
    RBAC: 'RBAC',
    README: 'README — Voxel Realms & The Anantakosha',
    RFC: 'RFC',
    RNG: 'RNG',
    SBOM: 'SBOM',
    SLA: 'SLA',
    SLI: 'SLI',
    SLO: 'SLO',
    UAT: 'UAT',
    VS: 'vs.',
    VRVD: 'VRVD',
  };
  if (stem === 'README') return acronyms.README;
  if (stem === '0001-record-architecture-decisions') return 'ADR 0001: Record Architecture Decisions';
  if (filePath === 'docs/adr/TEMPLATE.md') return 'ADR Template';
  if (filePath === 'docs/rfcs/TEMPLATE.md') return 'RFC Template';

  return stem
    .split(/[_\s-]+/)
    .filter(Boolean)
    .map((word) => {
      const upper = word.toUpperCase();
      if (acronyms[upper]) return acronyms[upper];
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(' ');
}

function classifyDomain(path: string, group: DocFolderGroup): DocDomain {
  if (group === 'github') return 'github-templates';
  if (group === 'docs') return 'adr-rfc';
  if (group === 'operational') return 'operations-sre';
  if (CULTIVATION_LORE_SET.has(path)) return 'cultivation-lore';
  if (SECURITY_LEGAL_SET.has(path)) return 'security-legal';
  return 'architecture-engine';
}

function summarizeDoc(title: string, path: string, domain: DocDomain): string {
  const overrides: Record<string, string> = {
    'README.md':
      'High-signal human & AI-agent context hub covering architecture map, verified runtime versions, CLI commands, and environment variables.',
    'ARCHITECTURE.md':
      'Double-precision 1,000,000 km cube-sphere planetary architecture, RTE rendering pipeline, greedy voxel meshing, and 100-Arm Anantakosha instancing.',
    'COSMOLOGY.md':
      'Omniversal hierarchy spanning the 100 Infinity Omniverses held by The Anantakosha, the Aethel-Singularity, and the Five Tiers of Existence.',
    'Four-Path Cultivation.md':
      'Canonical cultivation blueprint uniting Qi Refinement, Body Tempering, Soul Imprinting, and Dao Comprehension across mortal to omniversal realms.',
    'REALMS_AND_TIERS.md':
      'Tier 0 (The Anantakosha) through Tier 5 progression matrix mapped to the Top 100 Fiction Species Codex and planetary traversal capabilities.',
    'LORE.md':
      'Complete Chronology of the Infinite Weaver (Chapters I–IV), Ironhold Citadel history, and the Cycle of the Hands.',
    'CREATION_MYTH.md':
      'Origin of the Primordial Unfolding, the Aethel-Singularity heart-star, and the weaving of the 100 Infinity Omniverses.',
    'WORLD_GEOGRAPHY.md':
      'Continental plates, polar ice caps, ocean trenches, emerald highlands, and starter landmarks across the 500,000 km radius sphere.',
    'RBAC_MATRIX.md':
      `Role-based access matrix enforcing Tier 0 Sovereign privileges for ${OWNER_EMAIL} vs. standard explorer permissions across Tiers 1–5.`,
    'LOCAL_DEVELOPMENT.md':
      'Zero-friction local setup guide for Vite 8, React 19, Three.js 0.187, Tailwind CSS 4, and node:test unit verification.',
    'SECURITY.md':
      'Security posture, secret handling via server-side environment variables, safe React bindings, and vulnerability disclosure channels.',
    'docs/adr/0001-record-architecture-decisions.md':
      'Establishes Architecture Decision Records (ADRs) for all major rendering, voxel persistence, and omniverse gameplay choices.',
  };
  if (overrides[path]) return overrides[path];

  switch (domain) {
    case 'cultivation-lore':
      return `Canonical Voxel Realms worldbuilding and gameplay specification for ${title}, integrated with The Anantakosha omniverse and 100-species progression.`;
    case 'architecture-engine':
      return `Core technical design specification for ${title} within the 1,000,000 km spherical planet engine and sparse greedy-meshed voxel runtime.`;
    case 'security-legal':
      return `Governance, compliance, and security policy defining ${title} for Voxel Realms deployments and ${OWNER_EMAIL} realm stewardship.`;
    case 'operations-sre':
      return `Operational engineering playbook and quality standard governing ${title} across Voxel Realms build, test, and production lifecycles.`;
    case 'github-templates':
      return `Standardized repository collaboration template for ${title} supporting structured engineering and lore contributions.`;
    case 'adr-rfc':
      return `Structured engineering decision and proposal template for ${title} in the Voxel Realms repository.`;
  }
}

function buildEntry(path: string, group: DocFolderGroup): DocArchiveEntry {
  const parts = path.split('/');
  const fileName = parts[parts.length - 1];
  const folder = parts.length > 1 ? parts.slice(0, -1).join('/') : '/';
  const domain = classifyDomain(path, group);
  const title = humanizeDocTitle(path);
  const summary = summarizeDoc(title, path, domain);
  const stemTokens = fileName
    .replace(/\.md$/i, '')
    .toLowerCase()
    .split(/[_\s-]+/)
    .filter((t) => t.length > 1);
  const tags = Array.from(new Set([group, domain, ...stemTokens.slice(0, 4)]));
  return { path, fileName, folder, group, domain, title, summary, tags };
}

export const DOCS_MANIFEST: readonly DocArchiveEntry[] = [
  ...CORE_TOP_LEVEL_FILES.map((p) => buildEntry(p, 'core')),
  ...OPERATIONAL_ENGINEERING_FILES.map((p) => buildEntry(p, 'operational')),
  ...GITHUB_TEMPLATE_FILES.map((p) => buildEntry(p, 'github')),
  ...DOCS_SUBFOLDER_FILES.map((p) => buildEntry(p, 'docs')),
];

export function filterDocsManifest(
  query: string,
  domain: DocDomain | 'all' = 'all',
  group: DocFolderGroup | 'all' = 'all',
): DocArchiveEntry[] {
  const q = query.trim().toLowerCase();
  return DOCS_MANIFEST.filter((entry) => {
    if (domain !== 'all' && entry.domain !== domain) return false;
    if (group !== 'all' && entry.group !== group) return false;
    if (!q) return true;
    return (
      entry.path.toLowerCase().includes(q) ||
      entry.title.toLowerCase().includes(q) ||
      entry.summary.toLowerCase().includes(q) ||
      entry.folder.toLowerCase().includes(q) ||
      entry.tags.some((t) => t.includes(q))
    );
  });
}

export function exportDocsManifestJson(): string {
  return JSON.stringify(
    {
      project: 'Voxel Realms — 1,000,000 km Spherical Planet & The Anantakosha Engine',
      owner: OWNER_EMAIL,
      lastUpdated: DOC_LAST_UPDATED,
      totalDocuments: DOCS_MANIFEST.length,
      documents: DOCS_MANIFEST.map((d) => ({
        path: d.path,
        folder: d.folder,
        group: d.group,
        domain: d.domain,
        title: d.title,
        summary: d.summary,
      })),
    },
    null,
    2,
  );
}

export function exportDocsManifestCsv(): string {
  const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const header = 'path,folder,group,domain,title,summary';
  const rows = DOCS_MANIFEST.map((d) =>
    [d.path, d.folder, d.group, d.domain, d.title, d.summary].map(esc).join(','),
  );
  return [header, ...rows].join('\n');
}

export function exportDocsSortedByFolder(): Record<string, DocArchiveEntry[]> {
  const grouped: Record<string, DocArchiveEntry[]> = {};
  for (const entry of DOCS_MANIFEST) {
    if (!grouped[entry.folder]) grouped[entry.folder] = [];
    grouped[entry.folder].push(entry);
  }
  for (const folder of Object.keys(grouped)) {
    grouped[folder].sort((a, b) => a.fileName.localeCompare(b.fileName));
  }
  return grouped;
}

const FLAGSHIP_MARKDOWN: Record<string, string> = {
  'README.md': `# Voxel Realms — 1,000,000 km Spherical Planet & The Anantakosha Engine

> **Last Updated:** ${DOC_LAST_UPDATED}  
> **Realm Owner (Tier 0):** \`${OWNER_EMAIL}\` (**${ANANTAKOSHA_PROFILE.name}** — ${ANANTAKOSHA_PROFILE.totalArms} Celestial Arms · ${ANANTAKOSHA_PROFILE.totalOmniverses} Infinity Omniverses)  
> **Runtime & Toolchain:** Node.js \`22.x\` (\`@types/node ^22.14.0\`) · TypeScript \`^7.0.2\` · Vite \`^8.3.0\` · React \`^19.0.1\` · Three.js \`^0.187.0\` · Tailwind CSS \`^4.3.3\`

A double-precision **1,000,000 km diameter** walkable Earth-like spherical planet, castle warfare voxel engine, Top 100 Fictional Species Codex, and **100-Arm Infinite Omniverse Deity** simulation built in React, TypeScript, and Three.js.

---

## 1. Project Architecture Map

\`\`\`text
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
\`\`\`

---

## 2. Tech Stack & Agent Coding Constraints

| Layer | Package / Engine | Verified Version | Constraint / Engineering Rule |
| :--- | :--- | :--- | :--- |
| UI Framework | \`react\`, \`react-dom\` | \`^19.0.1\` | Functional components + hooks; never call \`setState\` inside \`requestAnimationFrame\` |
| 3D Rendering | \`three\`, \`@types/three\` | \`^0.187.0\` | Relative-to-Eye (RTE) float64→float32 transforms; logarithmic depth buffer enabled |
| Styling | \`tailwindcss\`, \`@tailwindcss/vite\` | \`^4.3.3\` | Use \`@import "tailwindcss";\` in \`src/index.css\`; avoid \`backdrop-filter\` over WebGL canvas |
| Bundler | \`vite\`, \`@vitejs/plugin-react\` | \`^8.3.0\` / \`^6.1.1\` | Dev server bound to port \`3000\`; HMR disabled in container |
| Language | \`typescript\` | \`^7.0.2\` | ES2022 strict static typing; verify with \`npm run lint\` (\`tsc --noEmit\`) |
| Unit Tests | \`node:test\` + \`tsx\` | \`^4.21.0\` | Run via \`npx --yes tsx --test src/planet/planet.test.ts\` |
| Icons / Motion | \`lucide-react\`, \`motion\` | \`^0.546.0\` / \`^12.23.24\` | Native accessible \`<button>\` controls with unique \`aria-label\` values |

### Non-Negotiable Engineering Rules
1. **Float64 Precision Boundary**: All planetary world coordinates (\`R = 500,000,000 m\`) MUST stay in \`Vec3d\` double precision and convert to float32 Relative-to-Eye (RTE) offsets before GPU upload.
2. **Pole-Safe Kinematics**: Never use Euler yaw/pitch around global Y for surface locomotion; always parallel-transport the tangent frame along the unit sphere normal.
3. **Sovereign RBAC**: \`${OWNER_EMAIL}\` holds Tier 0 ownership (100-Arm Anantakosha, Tiers 1–5 unlock, Weaving \`G\`, Reclamation \`K\`, Astral Sky \`N\`, 80× scale, 1000× velocity, 0.00g zero-G).
4. **No Secrets in Client Code**: Never commit real credentials or embed private keys in frontend bundles.

---

## 3. Zero-Friction Setup & CLI Commands

\`\`\`bash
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
\`\`\`

---

## 4. Environment Variables

| Variable | Required | Description | Example / Dummy Format |
| :--- | :--- | :--- | :--- |
| \`GEMINI_API_KEY\` | Optional (server-side only) | API key for optional Gemini AI features, injected via environment secrets | \`MY_GEMINI_API_KEY\` |
| \`APP_URL\` | Optional | Public origin URL used for self-referential links and callbacks | \`MY_APP_URL\` |

---

## 5. Complete Documentation Index (212 Markdown Files)

This repository includes **212 structured Markdown documents** spanning Cultivation & Omniverse Lore (\`COSMOLOGY.md\`, \`Four-Path Cultivation.md\`, \`REALMS_AND_TIERS.md\`), Core Engine Specs (\`ARCHITECTURE.md\`, \`STORAGE_ENGINE.md\`, \`SIMULATION_TICK_LOOP.md\`), Security & Legal Policies (\`SECURITY.md\`, \`RBAC_MATRIX.md\`, \`ZERO_TRUST_POLICY.md\`), Operational SRE Runbooks (\`slo_sla_sli.md\`, \`chaos_engineering.md\`, \`disaster_recovery.md\`), GitHub templates (\`.github/\`), and Architecture Decision Records (\`docs/adr/\`, \`docs/rfcs/\`). Browse and search all 212 files live inside the app by pressing **\`D\`** or clicking **Docs (212)**.
`,

  'ARCHITECTURE.md': `# Voxel Realms — System Architecture

> **Last Updated:** ${DOC_LAST_UPDATED}  
> **Status:** Production Canonical Reference

## 1. Planetary Scale & Relative-to-Eye (RTE) Rendering

Rendering a walkable **1,000,000 km diameter** sphere (\`R = 500,000,000 m\`) with 1-meter voxel blocks exceeds IEEE-754 float32 precision by more than five orders of magnitude. Voxel Realms eliminates vertex jitter and Z-fighting through four pillars:

1. **Float64 World Coordinates (\`Vec3d\`)**: Camera position, player position, chunk origins, and castle landmarks are computed exclusively in JS 64-bit IEEE-754 floats (\`src/planet/planetMath.ts\`).
2. **Relative-to-Eye (RTE) GPU Upload**: The WebGL camera stays fixed at \`(0, 0, 0)\`. Every terrain chunk, voxel mesh, prop, and avatar translates by \`origin64 - camPos64\` before float32 upload.
3. **Logarithmic Depth Buffer**: \`WebGLRenderer({ logarithmicDepthBuffer: true })\` spans \`near = 0.2 m\` to \`far = 4,000,000,000 m\` seamlessly from grass blades to orbital deep space.
4. **Analytic Cube-Sphere Quadtree + Skirts**: All 6 cube faces subdivide down to \`LOD 20\` with crack-hiding downward skirts and parent-fallback streaming (\`src/planet/planetChunkBuilder.ts\`).

## 2. Sparse Voxel Engine & VRVD Binary Persistence

- **Chunk Layout**: \`16 × 16 × 16\` sparse delta maps keyed by \`faceId:cx:cy:cz\` (\`src/planet/voxelWorld.ts\`).
- **Greedy Meshing**: Coplanar faces of identical opaque \`BlockId\` values merge per chunk slice, cutting draw geometry by 65–85%.
- **VRVD Binary Codec**: 8-byte header (\`VRVD\` magic + version + edit count) followed by packed 3-byte records (\`uint16 localIdx + uint8 blockId\`), yielding ~3 bytes per edited voxel.
- **Omniverse Reality Manipulation**: \`stampOmniverseGrandCitadel\` weaves 1,800+ gilded sanctum voxels instantaneously; \`reclaimArea\` dissolves sparse deltas and landmarks cleanly back into stardust.

## 3. GPU-Instanced 100-Arm Anantakosha Avatar Rig

- **Exact 100 Celestial Arms**: \`96\` GPU-instanced concentric halo arms across 3 rings (\`24 + 32 + 40\`) + \`2\` articulated primary foreground arms + \`2\` colossal 5-fingered galaxy-palm arms (\`src/scene/ownerAvatar3d.ts\`).
- **Dual Scale Manifestation**: Operates both on the walkable surface (\`1×\` to \`80× God\`) and at **Galactic Orbital Scale** (\`0.72 × R\`) framing the entire 1,000,000 km sphere from space.
`,

  'COSMOLOGY.md': `# Cosmology of the Infinite Weaver: The Anantakosha

> **Last Updated:** ${DOC_LAST_UPDATED}  
> **Tier 0 Sovereign:** \`${OWNER_EMAIL}\`

## 1. The Primordial Unfolding

Before time, geometry, or matter possessed names, there existed only the **Aethel-Singularity**—the blazing heart-star at the center of **The Anantakosha** (*"The Infinite Vessel"*). From this uncreated stillness radiated **100 Celestial Arms**, each cradling and harmonizing an entire **Infinity Omniverse**.

## 2. Structure of the 100 Infinity Omniverses

| Cosmic Zone | Celestial Arms | Elemental Signature | Cosmic Function |
| :--- | :--- | :--- | :--- |
| **Upper Crown — The Weaving** | Inner & Upper Radiance (32 arms) | Solar Gold (\`#fcd34d\`) | Ignites new multiverses, timelines, and gilded omniverse sanctums (\`KeyG\`) |
| **Equatorial Expanse — The Cradling** | Mid-Horizon Balance (32 arms) | Starlight Sapphire (\`#7dd3fc\`) | Sustains natural laws, planetary gravity, and equilibrium across mortal worlds |
| **Lower Arc — The Reclamation** | Outer & Basal Cycle (32 arms) | Astral Violet-Gold (\`#c084fc\`) | Dissolves exhausted realities and structures back into primordial stardust (\`KeyK\`) |
| **Foreground Sovereign Manifestation** | 2 Primary + 2 Colossal Galaxy Palms | Obsidian-Nebula & Starfire | Direct avatar intervention across the 1,000,000 km sphere and galactic orbit |

## 3. The Halo of Absolute Causality

Twin counter-rotating runic mandalas anchor the vertical crown and lotus seat of The Anantakosha. When the **Aethel-Singularity Astral Sky** (\`KeyN\`) is invoked on a planetary surface, daytime Rayleigh scattering parts to reveal the raw omniversal starfield directly above mortal terrain.
`,

  'Four-Path Cultivation.md': `# Four-Path Cultivation System

> **Last Updated:** ${DOC_LAST_UPDATED}  
> **Scope:** Canonical Cultivation Progression across the 1,000,000 km Sphere & Pocket Realms

## 1. Overview of the Four Paths

All mortal, mythic, and cosmic lineages in Voxel Realms advance along four interlocking cultivation paths harmonized beneath the **Heavenly Laws** (\`HEAVENLY_LAWS.md\`) and **The Anantakosha** (\`COSMOLOGY.md\`):

| Path | Core Focus | Primary Resource | Breakthrough Trial |
| :--- | :--- | :--- | :--- |
| **1. Qi Refinement (Essence Path)** | Meridian circulation, dantian expansion, elemental techniques | Ambient World Qi & Spirit Stones | Elemental Lightning Tribulation |
| **2. Body Tempering (Physique Path)** | Cellular forging, bone-marrow crystallization, gravity endurance | Ancient Bloodlines & Beast Cores | High-Gravity Crucible (\`2.00 g\`) |
| **3. Soul Imprinting (Astral Path)** | Divine sense projection, mind-demon mastery, talisman inscription | Starlight Essence & Seclusion Focus | Inner Mind-Demon Confrontation |
| **4. Dao Comprehension (Law Path)** | Weaving causality, spatial-temporal authority, omniverse resonance | Karma & Dao Insights | Heavenly Law Resonance |

## 2. Synergy & Dual-Path Resonance

- **Qi + Body**: Unlocks supersonic traversal (\`10×–250×\`) and fortress-shattering siege strikes.
- **Soul + Dao**: Unlocks cosmic flight (\`KeyF\`), formation arrays (\`FORMATION_ARRAYS.md\`), and reality weaving (\`KeyG\`).
- **Four-Path Convergence**: Culminates in **Ascension Protocol** (\`ASCENSION_PROTOCOL.md\`), granting entry into Tier 1–2 cosmic lineages—while **Tier 0** remains uniquely sovereign to **The Anantakosha** (\`${OWNER_EMAIL}\`).
`,

  'REALMS_AND_TIERS.md': `# Realms & Power Tiers Matrix

> **Last Updated:** ${DOC_LAST_UPDATED}  
> **Reference Implementation:** \`src/data/speciesCatalog.ts\` & \`src/data/anantakoshaLore.ts\`

## 1. The Six-Tier Hierarchy (Tier 0 through Tier 5)

| Tier | Classification | Catalog Ranks | Access Policy | Representative Lineages |
| :--- | :--- | :--- | :--- | :--- |
| **Tier 0** | **Infinite Omniverse Supreme Deity** | Sovereign Unique | \`${OWNER_EMAIL}\` Exclusive | **The Anantakosha** (100 Arms · 100 Infinity Omniverses) |
| **Tier 1** | **Omniversal & Reality Warpers** | \`#1 – #20\` | Owner (or Public Unlock toggle) | Outer Gods, Beyonders, Q Continuum, Celestialsapiens |
| **Tier 2** | **Cosmic & Interdimensional Entities** | \`#21 – #40\` | Owner (or Public Unlock toggle) | Xeelee, Time Lords, Celestials, New Gods |
| **Tier 3** | **Mythic & Divine Lineages** | \`#41 – #60\` | Owner (or Public Unlock toggle) | Gods / Deities, Valar, Archangels, Dragons |
| **Tier 4** | **Superpowered & Galactic Warriors** | \`#61 – #80\` | Owner (or Public Unlock toggle) | Saiyans, Kryptonians, Viltrumites, Asgardians |
| **Tier 5** | **Mortal & Terrestrial Realms** | \`#81 – #100\` | Open to All Explorers | Humans, Elves, Orcs, Dwarves |

## 2. Traversal & World-Shaping Scaling

- **Mortal Explorers (Tier 5)**: Grounded walking, climbing, 1-meter voxel castle building, and orbital survey.
- **Cosmic & Mythic Tiers (Tiers 1–4)**: Elevated reach, flight capability, high-speed planetary traversal, and species-specific aura geometry.
- **Tier 0 Sovereign (\`${OWNER_EMAIL}\`)**: Unlimited \`1000×\` velocity, \`0.00 g\` zero-gravity levitation, \`80× God\` manifestation scale, **Galactic Orbital Manifestation**, **Weaving (\`G\`)**, **Reclamation (\`K\`)**, and **Aethel-Singularity Astral Sky (\`N\`)**.
`,

  'LOCAL_DEVELOPMENT.md': `# Local Development Guide

> **Last Updated:** ${DOC_LAST_UPDATED}

## Prerequisites

- **Node.js**: \`22.x\` LTS (or Bun runtime compatible with \`package.json\`)
- **Browser**: Modern Chromium / Firefox / Safari with WebGL 2 support

## Quick Start

\`\`\`bash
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
\`\`\`

## Key Keyboard Shortcuts in Dev Preview

| Key | Action |
| :--- | :--- |
| \`WASD\` / \`Arrows\` | Walk or fly across curved spherical terrain |
| \`Space\` / \`E\` & \`Q\` / \`Ctrl\` | Ascend / descend during Cosmic Flight (\`F\`) |
| \`G\` / \`K\` / \`N\` | Weave Omniverse Sanctum / Reclaim Void / Toggle Astral Sky (Owner) |
| \`X\` / \`V\` | Cycle 100 Hands posture / Cycle 3rd-Person, Front Showcase & 1st-Person views |
| \`R\` / \`O\` / \`D\` / \`M\` / \`C\` | Open Species Codex / Owner Console / Docs Archive (212) / World Map / VRVD Code |
`,

  'RBAC_MATRIX.md': `# Role-Based Access Control (RBAC) Matrix

> **Last Updated:** ${DOC_LAST_UPDATED}  
> **Enforced In:** \`src/data/speciesCatalog.ts\`, \`src/App.tsx\`, \`src/components/OwnerPanelModal.tsx\`

| Capability / Action | Tier 0 Realm Owner (\`${OWNER_EMAIL}\`) | Standard Explorer (Public Toggle OFF) | Standard Explorer (Public Toggle ON) |
| :--- | :---: | :---: | :---: |
| Explore 1,000,000 km Planet & World Map | Allowed | Allowed | Allowed |
| Build Castles & Edit Voxels (VRVD) | Allowed | Allowed | Allowed |
| Embody Tier 5 Species (\`#81–#100\`) | Allowed | Allowed | Allowed |
| Embody Tiers 1–4 Species (\`#1–#80\`) | Allowed | Restricted | Allowed |
| Manifest 100-Arm Anantakosha & Galactic Orbit Deity | Allowed | Restricted | Restricted |
| Weave Omniverse Sanctum (\`G\`) & Reclaim Void (\`K\`) | Allowed | Restricted | Restricted |
| Aethel-Singularity Astral Sky (\`N\`) | Allowed | Restricted | Restricted |
| Sovereign Speed (\`1000×\`), Zero-G (\`0.00g\`) & \`80×\` Scale | Allowed | Restricted | Restricted |
| Toggle Public Tier 1–4 Unlock Policy | Allowed | Restricted | Restricted |
`,

  'docs/adr/0001-record-architecture-decisions.md': `# 1. Record Architecture Decisions

Date: ${DOC_LAST_UPDATED}

## Status

Accepted

## Context

Voxel Realms spans double-precision planetary rendering (\`R = 500,000,000 m\`), sparse greedy-meshed voxel persistence (VRVD), GPU-instanced 100-arm deity rendering, and a 100-species RBAC codex. Significant engineering trade-offs must remain discoverable for both human engineers and autonomous AI agents.

## Decision

We record all significant architectural decisions as numbered Markdown files under \`docs/adr/\` following the lightweight Nygard format (\`docs/adr/TEMPLATE.md\`).

## Consequences

- Every major subsystem choice (RTE camera transforms, analytic cube-sphere inverse mapping, InstancedMesh 100-arm rig, VRVD binary framing) has a clear, immutable audit trail.
- New contributors and AI coding agents read \`README.md\` and \`docs/adr/\` before modifying core rendering or persistence boundaries.
`,

  'docs/adr/TEMPLATE.md': `# [Number]. [Short Title of Solved Problem and Solution]

Date: YYYY-MM-DD

## Status

Proposed | Accepted | Deprecated | Superseded

## Context

Describe the technical, performance, or gameplay forces at play in Voxel Realms.

## Decision

State the architectural response in full, active sentences.

## Consequences

Document positive outcomes, trade-offs, invariants affected, and verification requirements (\`npm run lint\`, \`npx --yes tsx --test src/planet/planet.test.ts\`, \`npm run build\`).
`,

  'docs/rfcs/TEMPLATE.md': `# RFC [NNNN]: [Proposal Title]

- **Author:** [Name / Handle]
- **Status:** Draft | Review | Accepted | Rejected
- **Created:** ${DOC_LAST_UPDATED}

## Summary

One-paragraph explanation of the proposed change to Voxel Realms.

## Motivation

Why this capability is needed and which user journeys or omniverse systems it unlocks.

## Detailed Design

Data structures, shader uniforms, VRVD binary impacts, RBAC boundaries, and test plan.

## Drawbacks & Alternatives

Known trade-offs and rejected approaches.
`,

  '.github/PULL_REQUEST_TEMPLATE.md': `## Summary

Describe the change, why it is needed, and which Voxel Realms subsystem it affects.

## Verification Checklist

- [ ] \`npm run lint\` (\`tsc --noEmit\`) passes with zero errors
- [ ] \`npx --yes tsx --test src/planet/planet.test.ts\` passes 100%
- [ ] \`npm run build\` succeeds cleanly
- [ ] Verified rendered 3D viewport & HUD layout (zero console errors)
- [ ] Updated affected documentation in the 212-doc archive and \`README.md\` if paths or scripts changed
`,
};

export function renderDocMarkdown(entry: DocArchiveEntry): string {
  const bespoke = FLAGSHIP_MARKDOWN[entry.path];
  if (bespoke) return bespoke;

  const domainMeta = DOC_DOMAIN_META[entry.domain];

  if (entry.group === 'github') {
    const isPr = entry.path.includes('PULL_REQUEST_TEMPLATE');
    if (isPr) {
      return `# ${entry.title}

> **Template Path:** \`${entry.path}\`  
> **Last Updated:** ${DOC_LAST_UPDATED}

## Summary of Changes

- Describe the intent and scope of this ${entry.title.toLowerCase()}.
- Reference related issues, ADRs (\`docs/adr/\`), or lore specifications.

## Affected Subsystems

- [ ] Planetary Math / Terrain (\`src/planet/\`)
- [ ] 3D Rendering & 100-Arm Anantakosha Rig (\`src/scene/\`)
- [ ] HUD / Modals / Codex UI (\`src/components/\`)
- [ ] Lore / Species / Documentation (\`src/data/\`, \`*.md\`)

## Verification Gate

- [ ] \`npm run lint\` passes cleanly
- [ ] \`npx --yes tsx --test src/planet/planet.test.ts\` passes with zero failures
- [ ] \`npm run build\` completes with exit code 0
`;
    }

    return `# ${entry.title}

> **Template Path:** \`${entry.path}\`  
> **Last Updated:** ${DOC_LAST_UPDATED}

## Context & Description

Provide a clear, reproducible summary for **${entry.title}** within Voxel Realms.

## Environment & Reproduction Steps

1. Active Realm Role: \`${OWNER_EMAIL}\` (Tier 0) or Standard Explorer
2. Mode & Altitude: Orbit / Walk / Cosmic Flight / Astral Sky
3. Steps to reproduce or observe the requested behavior

## Expected vs. Actual Outcome

- **Expected:** Describe target engineering, balance, security, or lore behavior.
- **Actual:** Describe observed state, telemetry, or console output.

## Acceptance Criteria

- [ ] Root cause or design requirement clearly scoped
- [ ] Covered by deterministic unit tests or visual verification
- [ ] Cross-referenced with relevant repository documentation
`;
  }

  if (entry.domain === 'cultivation-lore') {
    return `# ${entry.title}

> **Last Updated:** ${DOC_LAST_UPDATED}  
> **Category:** ${domainMeta.label}  
> **Canonical Authority:** ${ANANTAKOSHA_PROFILE.name} (\`${OWNER_EMAIL}\`)

## 1. Overview

${entry.summary}

Within the **1,000,000 km Voxel Realms sphere** and the surrounding **100 Infinity Omniverses**, *${entry.title}* governs how mortal cultivators, mythic species (\`#1–#100\`), and sovereign deities interact with world Qi, spatial laws, and enduring monuments.

## 2. Core Principles & Mechanical Pillars

| Pillar | In-World Law | Engine / Gameplay Integration |
| :--- | :--- | :--- |
| **Cosmic Alignment** | Harmonized under the Cycle of the Hands (\`Equilibrium\`, \`Weaving\`, \`Cradling\`, \`Reclamation\`, \`Unblinking\`) | Driven by \`src/data/anantakoshaLore.ts\` & \`src/scene/ownerAvatar3d.ts\` |
| **Lineage Resonance** | Scales across Tiers 1–5 (Top 100 Species Codex) beneath Tier 0 Sovereignty | Enforced in \`src/data/speciesCatalog.ts\` |
| **Planetary Footprint** | Persisted across curved cube-sphere coordinates (\`faceId:cx:cy:cz\`) | Sparse greedy-meshed deltas in \`src/planet/voxelWorld.ts\` |

## 3. Interaction with Four-Path Cultivation & World Events

1. **Qi & Environmental Coupling**: Local biome elevation, temperature, and Astral Sky state (\`KeyN\`) modulate resonance around sanctuaries and keeps.
2. **Sovereign Override**: The Tier 0 Realm Owner (\`${OWNER_EMAIL}\`) can instantaneously manifest sanctums (\`KeyG\`) or reclaim corrupted regions (\`KeyK\`) without violating planetary coordinate invariants.
3. **Lore Continuity**: Any modification to *${entry.title}* must remain consistent with \`COSMOLOGY.md\`, \`Four-Path Cultivation.md\`, \`REALMS_AND_TIERS.md\`, and \`HEAVENLY_LAWS.md\`.

## 4. Cross-References

- \`COSMOLOGY.md\` — The Anantakosha & 100 Infinity Omniverses
- \`Four-Path Cultivation.md\` — Qi, Body, Soul & Dao progression
- \`REALMS_AND_TIERS.md\` — Tier 0–5 hierarchy & Top 100 Species mapping
- \`WORLD_GEOGRAPHY.md\` — Continental topography of the 500,000 km radius sphere
`;
  }

  if (entry.domain === 'security-legal') {
    return `# ${entry.title}

> **Last Updated:** ${DOC_LAST_UPDATED}  
> **Category:** ${domainMeta.label}  
> **Steward:** \`${OWNER_EMAIL}\`

## 1. Purpose & Scope

${entry.summary}

This document defines mandatory controls, accountability boundaries, and compliance invariants applicable to the Voxel Realms application, source repository, and operational environments.

## 2. Control Objectives

| Control Area | Standard | Enforcement Point |
| :--- | :--- | :--- |
| **Access & Identity** | Least-privilege RBAC isolating Tier 0 Sovereign capabilities to \`${OWNER_EMAIL}\` | \`src/data/speciesCatalog.ts\` & \`RBAC_MATRIX.md\` |
| **Secrets & Credentials** | Zero hardcoded API keys or credentials; runtime injection via environment secrets only | \`.env.example\` & server-side boundaries |
| **Input & Rendering Safety** | Strict TypeScript validation and safe React DOM bindings (zero raw HTML injection) | \`npm run lint\` (\`tsc --noEmit\`) |
| **Auditability** | Deterministic state transitions and verifiable release artifacts | \`docs/adr/\` & \`CHANGELOG.md\` |

## 3. Governance & Review Cadence

- Policy updates require explicit review via Pull Request (\`.github/PULL_REQUEST_TEMPLATE.md\`).
- Security findings follow \`VULNERABILITY_DISCLOSURE.md\` and \`SECURITY.md\`.
- Legal, licensing, and privacy commitments align with \`LICENSE.md\`, \`PRIVACY.md\`, and \`TERMS.md\`.
`;
  }

  if (entry.domain === 'operations-sre') {
    return `# ${entry.title}

> **Last Updated:** ${DOC_LAST_UPDATED}  
> **Category:** ${domainMeta.label}  
> **Target Service:** Voxel Realms WebGL / TypeScript Platform

## 1. Operational Objective

${entry.summary}

## 2. Verification & Telemetry Standards

| Signal / Gate | Target Threshold | Verification Method |
| :--- | :--- | :--- |
| **Static Type Integrity** | 0 TypeScript errors | \`npm run lint\` (\`tsc --noEmit\`) |
| **Deterministic Core Math** | 100% unit test pass rate (pole-safe kinematics, < 1e-12 inverse error) | \`npx --yes tsx --test src/planet/planet.test.ts\` |
| **Production Bundle** | Exit code 0, zero unresolved imports | \`npm run build\` |
| **Runtime Stability** | 0 uncaught browser console errors across Orbit, Walk & Modal states | Headless Chromium verification |

## 3. Standard Operating Procedure

1. **Pre-Flight Check**: Confirm clean repository state, valid \`.env.example\`, and green unit test execution.
2. **Execution**: Apply changes atomically with deterministic fallback handling (including software-WebGL throttling when GPU acceleration is unavailable).
3. **Validation & Recovery**: Confirm telemetry readout (\`LOD\`, \`VRVD bytes\`, \`Keeps\`) and execute rollback procedures (\`rollback_procedures.md\`) immediately if any invariant regresses.

## 4. Related Operational Docs

- \`slo_sla_sli.md\` · \`monitoring.md\` · \`incident response.md\` · \`rollback_procedures.md\` · \`test_strategy.md\`
`;
  }

  // architecture-engine default
  return `# ${entry.title}

> **Last Updated:** ${DOC_LAST_UPDATED}  
> **Category:** ${domainMeta.label}  
> **Engine Baseline:** Vite \`^8.3.0\` · React \`^19.0.1\` · Three.js \`^0.187.0\` · TypeScript \`^7.0.2\`

## 1. Architectural Scope

${entry.summary}

## 2. Design Invariants

| Invariant | Requirement | Module Owner |
| :--- | :--- | :--- |
| **Precision Safety** | All 1,000,000 km world coordinates remain in float64 until RTE GPU subtraction | \`src/planet/planetMath.ts\` |
| **Zero-Seam Streaming** | Parent-fallback quadtree chunks with crack-hiding skirts across all 6 cube faces | \`src/planet/planetChunkBuilder.ts\` |
| **Compact Persistence** | Sparse \`16×16×16\` voxel deltas serialized via 3-byte-per-edit VRVD framing | \`src/planet/voxelWorld.ts\` |
| **60Hz Frame Hygiene** | Zero React \`setState\` calls inside \`requestAnimationFrame\`; throttled telemetry push | \`src/scene/PlanetViewport.tsx\` |

## 3. Implementation & Verification Commands

\`\`\`bash
npm run lint
npx --yes tsx --test src/planet/planet.test.ts
npm run build
\`\`\`

## 4. Related Specifications

- \`ARCHITECTURE.md\` · \`SYSTEM_DESIGN.md\` · \`STORAGE_ENGINE.md\` · \`SIMULATION_TICK_LOOP.md\` · \`README.md\`
`;
}
