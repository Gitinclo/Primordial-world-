import { OWNER_EMAIL, type SpeciesEntry } from '../data/speciesCatalog';

interface TitleOverlayProps {
  activeSpecies: SpeciesEntry;
  isOwner: boolean;
  onStartOrbit: () => void;
  onStartSurface: () => void;
  onOpenSpeciesCodex: () => void;
}

export function TitleOverlay({
  activeSpecies,
  isOwner,
  onStartOrbit,
  onStartSurface,
  onOpenSpeciesCodex,
}: TitleOverlayProps) {
  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-6 sm:p-10">
      {/* Subtle left-side scrim for WCAG AA legibility without obscuring the rotating planet */}
      <div
        aria-hidden="true"
        className="fixed inset-0 -z-10"
        style={{
          background:
            'linear-gradient(90deg, rgba(4, 7, 16, 0.84) 0%, rgba(4, 7, 16, 0.45) 42%, rgba(4, 7, 16, 0.08) 100%)',
        }}
      />

      {/* Top minimal spec line (no pills, no dots) */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs tracking-wide text-slate-300/90 font-mono-tabular hud-text-shadow">
        <span>Diameter 1,000,000 km</span>
        <span aria-hidden="true" className="text-slate-500">·</span>
        <span>100 Playable Species (Tiers 1–5)</span>
        <span aria-hidden="true" className="text-slate-500">·</span>
        <span className="text-amber-300/95">
          {isOwner ? `Owner: ${OWNER_EMAIL}` : `Realm Owner: ${OWNER_EMAIL}`}
        </span>
      </div>

      {/* Left-third negative-space title lockup & primary CTA */}
      <div className="max-w-lg pointer-events-auto my-auto">
        <div className="flex items-center gap-4 mb-5">
          {/* Bespoke Heraldic Planet & Citadel SVG Emblem */}
          <svg
            width="54"
            height="54"
            viewBox="0 0 64 64"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
            className="shrink-0"
          >
            <circle cx="32" cy="34" r="24" stroke="#E2A84B" strokeWidth="1.75" opacity="0.9" />
            <ellipse cx="32" cy="34" rx="24" ry="9" stroke="#7CC4FA" strokeWidth="1.2" opacity="0.6" />
            <path
              d="M22 30V18H26V21H30V16H34V21H38V18H42V30H22Z"
              fill="#E2A84B"
              stroke="#0B111E"
              strokeWidth="1.4"
            />
            <rect x="29.5" y="23" width="5" height="7" rx="2.5" fill="#0B111E" />
            <path d="M32 8L34 13H30L32 8Z" fill="#FDE68A" />
            <path d="M12 43C18 39 46 39 52 43" stroke="#E2A84B" strokeWidth="1.2" opacity="0.7" />
          </svg>
          <div>
            <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-wider text-slate-50 hud-text-shadow leading-none">
              VOXEL REALMS
            </h1>
            <p className="mt-2 text-sm sm:text-base text-slate-300 font-medium hud-text-shadow">
              Earth-Like Spherical Planet &amp; Castle Warfare Engine
            </p>
          </div>
        </div>

        <p className="text-sm text-slate-300/95 leading-relaxed max-w-md hud-text-shadow mb-3">
          Dive seamlessly from orbital space down to 1-meter walkable highlands, embody any of 100 cosmic and mythic
          species across five tiers, and raise greedy-meshed keeps on a 500,000 km radius sphere.
        </p>

        <p className="text-xs text-amber-200/90 font-mono-tabular hud-text-shadow mb-6">
          Active Lineage: #{activeSpecies.rank} {activeSpecies.name} ({activeSpecies.universe})
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            data-start="true"
            onClick={(e) => {
              e.currentTarget.blur();
              onStartOrbit();
            }}
            className="px-6 py-3 rounded-lg bg-[#d99b38] hover:bg-[#e7ac4c] active:bg-[#c58a2c] text-[#080d18] font-semibold text-sm tracking-wide transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
          >
            Explore Planet
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onStartSurface();
            }}
            className="px-5 py-3 rounded-lg hud-surface hover:bg-slate-800/90 text-slate-100 font-medium text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-300"
          >
            Land at Ironhold Citadel
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenSpeciesCodex();
            }}
            className="px-4 py-3 rounded-lg hud-surface hover:bg-slate-800/90 text-amber-300 font-medium text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
          >
            Species Codex (100)
          </button>
        </div>
      </div>

      {/* Bottom flat inline control hint */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-300/85 hud-text-shadow">
        <span>Drag Orbit / Look</span>
        <span aria-hidden="true" className="text-slate-500">·</span>
        <span>WASD Walk</span>
        <span aria-hidden="true" className="text-slate-500">·</span>
        <span>F Flight</span>
        <span aria-hidden="true" className="text-slate-500">·</span>
        <span>R Species (100)</span>
        <span aria-hidden="true" className="text-slate-500">·</span>
        <span>O Owner</span>
        <span aria-hidden="true" className="text-slate-500">·</span>
        <span>M Map</span>
        <span aria-hidden="true" className="text-slate-500">·</span>
        <span>Esc Pause</span>
      </div>
    </div>
  );
}
