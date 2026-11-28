import {
  BookText,
  ChevronDown,
  ChevronUp,
  Cloud,
  Code2,
  Compass,
  Crown,
  Eye,
  Footprints,
  Globe,
  Hammer,
  Map as MapIcon,
  Pause,
  Pickaxe,
  Sparkles,
  Sun,
  Volume2,
  VolumeX,
  Wind,
} from 'lucide-react';
import { getCycleOfHandsMeta, type CycleOfHandsMode } from '../data/anantakoshaLore';
import type { SpeciesEntry } from '../data/speciesCatalog';
import { formatAltitude, formatLatLon } from '../planet/planetMath';
import { BlockId } from '../planet/voxelWorld';
import type { AltitudePreset, AvatarCameraView, CameraMode, PlanetTelemetry } from '../scene/PlanetViewport';

interface PlanetHudProps {
  telemetry: PlanetTelemetry;
  activeSpecies: SpeciesEntry;
  isOwner: boolean;
  avatarThumbUrl: string;
  avatarCameraView: AvatarCameraView;
  cycleMode: CycleOfHandsMode;
  flightEnabled: boolean;
  selectedBlock: BlockId;
  sunAngleDeg: number;
  cloudsVisible: boolean;
  muted: boolean;
  dockCollapsed: boolean;
  feedbackText: string | null;
  onToggleDock: () => void;
  onSetMode: (mode: CameraMode) => void;
  onFlyPreset: (preset: AltitudePreset) => void;
  onSelectBlock: (block: BlockId) => void;
  onPlaceOrDig: (dig: boolean) => void;
  onBuildKeep: () => void;
  onToggleFlight: () => void;
  onCycleAvatarView: () => void;
  onSunAngleChange: (deg: number) => void;
  onToggleClouds: () => void;
  onOpenSpeciesCodex: () => void;
  onOpenOwnerConsole: () => void;
  onOpenWorldMap: () => void;
  onOpenDocsArchive: () => void;
  onOpenEngineCode: () => void;
  onToggleMute: () => void;
  onPause: () => void;
}

const BLOCK_OPTIONS: ReadonlyArray<{ id: BlockId; keyNum: string; label: string; swatch: string }> = [
  { id: BlockId.CastleStone, keyNum: '1', label: 'Stone', swatch: '#a8a59e' },
  { id: BlockId.CastleWood, keyNum: '2', label: 'Timber', swatch: '#8e6036' },
  { id: BlockId.BannerGold, keyNum: '3', label: 'Banner', swatch: '#daa838' },
  { id: BlockId.BrazierFire, keyNum: '4', label: 'Brazier', swatch: '#ff9030' },
  { id: BlockId.Air, keyNum: '5', label: 'Dig', swatch: '#334155' },
];

export function PlanetHud({
  telemetry,
  activeSpecies,
  isOwner,
  avatarThumbUrl,
  avatarCameraView,
  cycleMode,
  flightEnabled,
  selectedBlock,
  sunAngleDeg,
  cloudsVisible,
  muted,
  dockCollapsed,
  feedbackText,
  onToggleDock,
  onSetMode,
  onFlyPreset,
  onSelectBlock,
  onPlaceOrDig,
  onBuildKeep,
  onToggleFlight,
  onCycleAvatarView,
  onSunAngleChange,
  onToggleClouds,
  onOpenSpeciesCodex,
  onOpenOwnerConsole,
  onOpenWorldMap,
  onOpenDocsArchive,
  onOpenEngineCode,
  onToggleMute,
  onPause,
}: PlanetHudProps) {
  return (
    <div className="fixed inset-0 z-10 pointer-events-none select-none">
      {/* Top-Left Minimal Unboxed Coordinate, Species & Biome Readout */}
      <div className="fixed top-4 left-5 flex flex-col gap-1 hud-text-shadow" data-testid="telemetry-readout">
        <div className="flex items-baseline gap-3">
          <span className="font-mono-tabular text-xl sm:text-2xl font-semibold text-slate-50 tracking-tight">
            {formatAltitude(telemetry.altitudeMeters)}
          </span>
          <span className="text-xs font-medium text-amber-300/95 tracking-wide">
            {telemetry.biome}
          </span>
          {telemetry.mode === 'walk' && flightEnabled && (
            <span className="text-xs font-medium text-sky-300 inline-flex items-center gap-1">
              <Wind className="w-3 h-3" />
              Flight
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-slate-300 font-mono-tabular">
          <span>{formatLatLon(telemetry.latDeg, telemetry.lonDeg)}</span>
          <span aria-hidden="true" className="text-slate-500">·</span>
          <span>LOD {telemetry.maxLodDepth}</span>
          <span aria-hidden="true" className="text-slate-500">·</span>
          <span>{Math.round(telemetry.temperatureC)}°C</span>
          <span aria-hidden="true" className="text-slate-500">·</span>
          <span>
            {telemetry.castleCount} {telemetry.castleCount === 1 ? 'Keep' : 'Keeps'} ({telemetry.vrvdBytes} B)
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-300/90 font-mono-tabular">
          <span style={{ color: activeSpecies.accentHex }}>
            #{activeSpecies.rank} {activeSpecies.name} (T{activeSpecies.tier})
          </span>
          {isOwner && (
            <>
              <span aria-hidden="true" className="text-slate-500">·</span>
              <span className="text-amber-300">The Anantakosha · 100 Arms</span>
              <span aria-hidden="true" className="text-slate-500">·</span>
              <span style={{ color: getCycleOfHandsMeta(cycleMode).accentHex }}>
                {getCycleOfHandsMeta(cycleMode).shortLabel} [X]
              </span>
            </>
          )}
        </div>
      </div>

      {/* Top-Right Compact Utility Icon Cluster */}
      <div className="fixed top-4 right-5 flex items-center gap-2 pointer-events-auto">
        <button
          type="button"
          tabIndex={-1}
          aria-label="Open Top 100 Species Codex (R)"
          title="Species Codex 100 [R]"
          onClick={(e) => {
            e.currentTarget.blur();
            onOpenSpeciesCodex();
          }}
          className="h-10 px-3 rounded-lg hud-surface hover:bg-slate-800/95 text-slate-100 flex items-center gap-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Sparkles className="w-4 h-4 text-amber-400" />
          <span className="hidden md:inline">Species (100)</span>
        </button>

        <button
          type="button"
          tabIndex={-1}
          aria-label="Open Realm Owner Console and 3D Avatar (O)"
          title="Owner & 3D Avatar [O]"
          onClick={(e) => {
            e.currentTarget.blur();
            onOpenOwnerConsole();
          }}
          className={`h-10 px-2.5 rounded-lg hud-surface hover:bg-slate-800/95 flex items-center gap-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            isOwner ? 'text-amber-300 border-amber-400/35' : 'text-slate-200'
          }`}
        >
          {isOwner ? (
            <img
              src={avatarThumbUrl}
              alt="Owner Avatar"
              className="w-6 h-6 rounded object-cover border border-amber-400/60"
            />
          ) : (
            <Crown className="w-4 h-4 text-amber-400" />
          )}
          <span className="hidden md:inline">Owner</span>
        </button>

        <button
          type="button"
          tabIndex={-1}
          aria-label="Open World Map (M)"
          title="World Map [M]"
          onClick={(e) => {
            e.currentTarget.blur();
            onOpenWorldMap();
          }}
          className="h-10 px-3 rounded-lg hud-surface hover:bg-slate-800/95 text-slate-100 flex items-center gap-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <MapIcon className="w-4 h-4 text-amber-400" />
          <span className="hidden sm:inline">World Map</span>
        </button>

        <button
          type="button"
          tabIndex={-1}
          aria-label="Open Documentation Archive 212 Markdown Files (Shift+D)"
          title="Realm Docs Archive (212) [Shift+D]"
          onClick={(e) => {
            e.currentTarget.blur();
            onOpenDocsArchive();
          }}
          className="h-10 px-3 rounded-lg hud-surface hover:bg-slate-800/95 text-slate-100 flex items-center gap-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <BookText className="w-4 h-4 text-emerald-400" />
          <span className="hidden lg:inline">Docs (212)</span>
        </button>

        <button
          type="button"
          tabIndex={-1}
          aria-label="Open Engine Code and VRVD Persistence (C)"
          title="C++ & Drizzle VRVD [C]"
          onClick={(e) => {
            e.currentTarget.blur();
            onOpenEngineCode();
          }}
          className="h-10 px-3 rounded-lg hud-surface hover:bg-slate-800/95 text-slate-100 flex items-center gap-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Code2 className="w-4 h-4 text-sky-400" />
          <span className="hidden xl:inline">C++ / VRVD</span>
        </button>

        <button
          type="button"
          tabIndex={-1}
          aria-label={muted ? 'Unmute Sound (U)' : 'Mute Sound (U)'}
          title={muted ? 'Unmute [U]' : 'Mute [U]'}
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleMute();
          }}
          className="w-10 h-10 rounded-lg hud-surface hover:bg-slate-800/95 text-slate-200 flex items-center justify-center transition-colors cursor-pointer shrink-0"
        >
          {muted ? <VolumeX className="w-4 h-4 text-slate-400" /> : <Volume2 className="w-4 h-4 text-slate-100" />}
        </button>

        <button
          type="button"
          tabIndex={-1}
          aria-label="Pause Simulation (P)"
          title="Pause [P]"
          onClick={(e) => {
            e.currentTarget.blur();
            onPause();
          }}
          className="w-10 h-10 rounded-lg hud-surface hover:bg-slate-800/95 text-slate-200 flex items-center justify-center transition-colors cursor-pointer shrink-0"
        >
          <Pause className="w-4 h-4 text-slate-100" />
        </button>
      </div>

      {/* Center Crosshair Reticle (Walk Mode 1st/3rd Person Only) */}
      {telemetry.mode === 'walk' && avatarCameraView !== 'showcase' && (
        <div
          aria-hidden="true"
          className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="2" fill="#FDE68A" fillOpacity="0.9" />
            <path d="M12 3V7M12 17V21M3 12H7M17 12H21" stroke="#080D18" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M12 3V7M12 17V21M3 12H7M17 12H21" stroke="#F8FAFC" strokeWidth="1.25" strokeLinecap="round" />
          </svg>
        </div>
      )}

      {/* Transient Action Feedback (Above Bottom Dock) */}
      {feedbackText && (
        <div className="fixed bottom-28 left-1/2 -translate-x-1/2 px-3.5 py-1.5 rounded-md hud-surface-subtle text-xs font-medium text-amber-200 whitespace-nowrap">
          {feedbackText}
        </div>
      )}

      {/* Unified Collapsible Bottom Control Dock (Zero Mid-Viewport Occlusion) */}
      <div
        className={`fixed bottom-4 left-1/2 -translate-x-1/2 max-w-[min(1060px,96vw)] flex flex-col items-center pointer-events-auto transition-transform duration-200 ${
          dockCollapsed ? 'translate-y-[calc(100%-30px)]' : 'translate-y-0'
        }`}
      >
        <button
          type="button"
          tabIndex={-1}
          aria-label={dockCollapsed ? 'Show Controls (H)' : 'Hide Controls (H)'}
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleDock();
          }}
          className="mb-1.5 px-3 py-1 rounded-md hud-surface-subtle hover:bg-slate-800/95 text-[11px] font-medium text-slate-300 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
        >
          {dockCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          <span>{dockCollapsed ? 'Show Controls' : 'Hide Controls'}</span>
        </button>

        <div className="hud-surface rounded-xl px-3 py-2 flex flex-wrap lg:flex-nowrap items-center justify-center gap-2.5">
          {/* Mode Switcher */}
          <div className="flex items-center gap-1 p-0.5 rounded-lg bg-slate-950/80 border border-slate-800 shrink-0">
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onSetMode('orbit');
              }}
              className={`px-2.5 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                telemetry.mode === 'orbit'
                  ? 'bg-[#d99b38] text-[#080d18]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              <span>Orbit</span>
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onSetMode('walk');
              }}
              className={`px-2.5 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                telemetry.mode === 'walk'
                  ? 'bg-[#d99b38] text-[#080d18]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Footprints className="w-3.5 h-3.5" />
              <span>Walk</span>
            </button>
          </div>

          <div aria-hidden="true" className="hidden sm:block w-px h-5 bg-slate-700/70 shrink-0" />

          {/* Context Tools: Altitude Dive Presets (Orbit) OR Voxel Castle Builder (Walk) */}
          {telemetry.mode === 'orbit' ? (
            <div className="flex items-center gap-1.5 shrink-0">
              {(
                [
                  { id: 'orbit', label: 'Space Orbit' },
                  { id: 'atmosphere', label: 'Atmosphere' },
                  { id: 'flyby', label: 'Low Flyby' },
                  { id: 'surface', label: 'Land at Citadel' },
                ] as const
              ).map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onFlyPreset(preset.id);
                  }}
                  className="px-2.5 py-1.5 rounded-md bg-slate-800/80 hover:bg-slate-700/90 text-slate-200 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          ) : (
            <div className="flex flex-wrap lg:flex-nowrap items-center gap-1.5">
              {BLOCK_OPTIONS.map((opt) => {
                const active = selectedBlock === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    tabIndex={-1}
                    aria-label={`Select ${opt.label} (${opt.keyNum})`}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onSelectBlock(opt.id);
                    }}
                    className={`px-2 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 border ${
                      active
                        ? 'bg-slate-800 text-amber-300 border-amber-400/70'
                        : 'bg-slate-900/70 text-slate-300 border-slate-700/70 hover:text-white'
                    }`}
                  >
                    {opt.id === BlockId.Air ? (
                      <Pickaxe className="w-3.5 h-3.5 text-slate-300" />
                    ) : (
                      <span
                        aria-hidden="true"
                        className="w-2.5 h-2.5 rounded-xs border border-black/40 inline-block"
                        style={{ backgroundColor: opt.swatch }}
                      />
                    )}
                    <span>{opt.label}</span>
                  </button>
                );
              })}

              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onPlaceOrDig(selectedBlock === BlockId.Air);
                }}
                className="px-2.5 py-1.5 rounded-md bg-slate-800/90 hover:bg-slate-700 text-slate-100 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Hammer className="w-3.5 h-3.5 text-amber-400" />
                <span>{selectedBlock === BlockId.Air ? 'Dig' : 'Place'}</span>
              </button>

              <button
                type="button"
                tabIndex={-1}
                aria-label="Cycle 3D Avatar Camera View (V)"
                title="Cycle 3rd Person / Front Showcase / 1st Person [V]"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onCycleAvatarView();
                }}
                className="px-2 py-1.5 rounded-md bg-slate-900/75 hover:bg-slate-800 text-amber-200 border border-slate-700/70 text-xs font-medium flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Eye className="w-3.5 h-3.5 text-amber-400" />
                <span>
                  {avatarCameraView === 'third' ? '3rd' : avatarCameraView === 'showcase' ? 'Front' : '1st'}
                </span>
              </button>

              {(activeSpecies.canFly || isOwner) && (
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label="Toggle Cosmic Flight (F)"
                  title="Toggle Flight [F]"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onToggleFlight();
                  }}
                  className={`px-2 py-1.5 rounded-md text-xs font-medium flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0 border ${
                    flightEnabled
                      ? 'bg-sky-500/20 text-sky-300 border-sky-400/50'
                      : 'bg-slate-900/70 text-slate-300 border-slate-700/70 hover:text-white'
                  }`}
                >
                  <Wind className="w-3.5 h-3.5" />
                  <span className="hidden xl:inline">Fly</span>
                </button>
              )}

              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onBuildKeep();
                }}
                className="px-2.5 py-1.5 rounded-md bg-[#d99b38] hover:bg-[#e7ac4c] text-[#080d18] text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Compass className="w-3.5 h-3.5" />
                <span>Build Keep</span>
              </button>
            </div>
          )}

          <div aria-hidden="true" className="hidden lg:block w-px h-5 bg-slate-700/70 shrink-0" />

          {/* Sun Time & Cloud Layer Controls */}
          <div className="flex items-center gap-2 shrink-0">
            <label className="flex items-center gap-1.5 text-xs text-slate-300 whitespace-nowrap">
              <Sun className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span className="sr-only">Sun Angle</span>
              <input
                type="range"
                min={0}
                max={360}
                step={1}
                value={sunAngleDeg}
                onChange={(e) => onSunAngleChange(Number(e.target.value))}
                className="planet-slider w-16 sm:w-20"
              />
            </label>

            <button
              type="button"
              tabIndex={-1}
              aria-label={cloudsVisible ? 'Hide Clouds' : 'Show Clouds'}
              title={cloudsVisible ? 'Hide Cloud Shell' : 'Show Cloud Shell'}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleClouds();
              }}
              className={`h-8 px-2 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                cloudsVisible
                  ? 'bg-slate-800 text-sky-300 border border-sky-400/30'
                  : 'bg-slate-900/70 text-slate-400 border border-slate-800'
              }`}
            >
              <Cloud className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">Clouds</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
