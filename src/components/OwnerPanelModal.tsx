import { useState } from 'react';
import {
  BookOpen,
  Castle,
  Compass,
  Crown,
  ExternalLink,
  Eye,
  Gauge,
  Globe2,
  Infinity as InfinityIcon,
  Lock,
  Moon,
  Orbit,
  ShieldCheck,
  Sparkles,
  Trash2,
  Unlock,
  Wind,
  X,
} from 'lucide-react';
import {
  ANANTAKOSHA_CHRONOLOGY,
  ANANTAKOSHA_PROFILE,
  CYCLE_OF_HANDS_MODES,
  getCycleOfHandsMeta,
  type CycleOfHandsMode,
} from '../data/anantakoshaLore';
import { isRealmOwner, OWNER_EMAIL, type SpeciesEntry } from '../data/speciesCatalog';
import { OWNER_AVATAR_THEMES, type AvatarAuraTheme } from '../scene/ownerAvatar3d';
import type { AvatarCameraView } from '../scene/PlanetViewport';

interface OwnerPanelModalProps {
  open: boolean;
  accountEmail: string;
  activeSpecies: SpeciesEntry;
  avatarTheme: AvatarAuraTheme;
  avatarScale: number;
  avatarCameraView: AvatarCameraView;
  cycleMode: CycleOfHandsMode;
  orbitalDeityVisible: boolean;
  astralSky: boolean;
  flightEnabled: boolean;
  speedBoost: number;
  gravityScale: number;
  publicAllTiersUnlocked: boolean;
  onChangeAccountEmail: (email: string) => void;
  onSetAvatarTheme: (theme: AvatarAuraTheme) => void;
  onSetAvatarScale: (scale: number) => void;
  onSetAvatarCameraView: (view: AvatarCameraView) => void;
  onSetCycleMode: (mode: CycleOfHandsMode) => void;
  onToggleOrbitalDeity: () => void;
  onToggleAstralSky: () => void;
  onWeaveOmniverseCitadel: () => void;
  onReclaimReality: () => void;
  onInspectAvatarNow: () => void;
  onToggleFlight: () => void;
  onSetSpeedBoost: (mul: number) => void;
  onSetGravityScale: (g: number) => void;
  onTogglePublicAllTiers: () => void;
  onTeleportNorthPole: () => void;
  onReturnCitadel: () => void;
  onOpenSpeciesCodex: () => void;
  onClose: () => void;
}

type OwnerModalTab = 'powers' | 'lore';

const SPEED_PRESETS = [1, 10, 50, 250, 1000] as const;
const AVATAR_SCALE_PRESETS: ReadonlyArray<{ value: number; label: string }> = [
  { value: 1, label: '1×' },
  { value: 3, label: '3×' },
  { value: 8, label: '8×' },
  { value: 25, label: '25×' },
  { value: 80, label: '80× God' },
];
const CAMERA_VIEW_PRESETS: ReadonlyArray<{ id: AvatarCameraView; label: string }> = [
  { id: 'third', label: '3rd Person' },
  { id: 'showcase', label: 'Front Showcase' },
  { id: 'first', label: '1st Person' },
];

export function OwnerPanelModal({
  open,
  accountEmail,
  activeSpecies,
  avatarTheme,
  avatarScale,
  avatarCameraView,
  cycleMode,
  orbitalDeityVisible,
  astralSky,
  flightEnabled,
  speedBoost,
  gravityScale,
  publicAllTiersUnlocked,
  onChangeAccountEmail,
  onSetAvatarTheme,
  onSetAvatarScale,
  onSetAvatarCameraView,
  onSetCycleMode,
  onToggleOrbitalDeity,
  onToggleAstralSky,
  onWeaveOmniverseCitadel,
  onReclaimReality,
  onInspectAvatarNow,
  onToggleFlight,
  onSetSpeedBoost,
  onSetGravityScale,
  onTogglePublicAllTiers,
  onTeleportNorthPole,
  onReturnCitadel,
  onOpenSpeciesCodex,
  onClose,
}: OwnerPanelModalProps) {
  const [emailDraft, setEmailDraft] = useState(accountEmail);
  const [activeTab, setActiveTab] = useState<OwnerModalTab>('powers');
  if (!open) return null;

  const isOwner = isRealmOwner(accountEmail);
  const currentThemeObj = OWNER_AVATAR_THEMES.find((t) => t.id === avatarTheme) ?? OWNER_AVATAR_THEMES[0];
  const currentCycleMeta = getCycleOfHandsMeta(cycleMode);

  const handleApplyEmail = (e: React.FormEvent) => {
    e.preventDefault();
    onChangeAccountEmail(emailDraft.trim() || OWNER_EMAIL);
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="The Anantakosha — Realm Owner Sovereign Console"
      onClick={onClose}
    >
      <div
        className="hud-surface rounded-2xl w-full max-w-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-700/70">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={currentThemeObj.imageUrl}
              alt="The Anantakosha 100-Arm Infinite Omniverse Avatar"
              className="w-12 h-12 rounded-lg object-cover border border-amber-400/50 shrink-0"
            />
            <div className="min-w-0">
              <h2 className="font-display text-base font-semibold text-slate-50 tracking-wide flex items-center gap-2 truncate">
                <Crown className="w-4 h-4 text-amber-400 shrink-0" />
                <span className="truncate">THE ANANTAKOSHA · 100-ARM OMNIVERSE GOD</span>
              </h2>
              <p className="text-xs text-slate-400 truncate">
                {ANANTAKOSHA_PROFILE.tierLabel} ·{' '}
                <span className="text-amber-300 font-mono-tabular">{OWNER_EMAIL}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close Owner Console"
            onClick={onClose}
            className="w-9 h-9 rounded-lg hover:bg-slate-800 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs: 100-Arm Avatar & Powers | Anantakosha Lore */}
        <div className="flex items-center gap-2 px-6 pt-3 pb-2 border-b border-slate-800/90 bg-slate-950/50">
          <button
            type="button"
            onClick={() => setActiveTab('powers')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              activeTab === 'powers'
                ? 'bg-[#d99b38] text-[#080d18]'
                : 'bg-slate-900 text-slate-300 hover:text-white border border-slate-800'
            }`}
          >
            <InfinityIcon className="w-3.5 h-3.5" />
            <span>100-Arm Avatar &amp; Powers</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('lore')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              activeTab === 'lore'
                ? 'bg-[#d99b38] text-[#080d18]'
                : 'bg-slate-900 text-slate-300 hover:text-white border border-slate-800'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Chronology &amp; Lore</span>
          </button>
          <div className="ml-auto hidden sm:flex items-center gap-2 text-[11px] font-mono-tabular text-amber-300/90">
            <span>{ANANTAKOSHA_PROFILE.totalArms} Arms</span>
            <span className="text-slate-600">·</span>
            <span>{ANANTAKOSHA_PROFILE.totalOmniverses} Infinity Omniverses</span>
          </div>
        </div>

        {activeTab === 'lore' ? (
          <div className="p-6 space-y-5 overflow-y-auto max-h-[72vh]">
            <div className="rounded-xl bg-slate-950/80 border border-amber-400/30 p-4 flex flex-col sm:flex-row items-start sm:items-center gap-4">
              <img
                src="/assets/aistudio/1794901771062_62dc96ee.png"
                alt="The Anantakosha — The Infinite Weaver"
                className="w-full sm:w-36 h-24 rounded-lg object-cover border border-amber-400/40 shrink-0"
              />
              <div className="space-y-1.5 min-w-0">
                <div className="font-display text-sm font-semibold text-amber-300">
                  Chronology of the Infinite Weaver: {ANANTAKOSHA_PROFILE.name}
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {ANANTAKOSHA_PROFILE.epithet}. Each of its 100 celestial hands cradles and balances an entire{' '}
                  <strong className="text-slate-100">Infinity Omniverse</strong>—infinite multiverses, trillions of
                  timelines, and endless dimensions of time, space, magic, and science.
                </p>
                <a
                  href={ANANTAKOSHA_PROFILE.sourcePdfUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-[11px] font-medium text-sky-300 hover:text-sky-200"
                >
                  <span>Open Original Lore Archive (PDF)</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>

            <div className="space-y-4">
              {ANANTAKOSHA_CHRONOLOGY.map((chapter) => (
                <section
                  key={chapter.numeral}
                  className="rounded-xl bg-slate-950/75 border border-slate-800 p-4 space-y-2.5"
                >
                  <h3 className="font-display text-sm font-semibold text-amber-300 tracking-wide">
                    {chapter.numeral}. {chapter.title}
                  </h3>
                  {chapter.paragraphs.map((p, idx) => (
                    <p key={idx} className="text-xs text-slate-300 leading-relaxed">
                      {p}
                    </p>
                  ))}
                  {chapter.bullets && (
                    <ul className="space-y-2 pt-1">
                      {chapter.bullets.map((b) => (
                        <li key={b.label} className="text-xs text-slate-300 leading-relaxed pl-3 border-l-2 border-amber-400/50">
                          <span className="font-semibold text-slate-100">{b.label}: </span>
                          {b.text}
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              ))}
            </div>
          </div>
        ) : (
          <div className="p-6 space-y-5 overflow-y-auto max-h-[72vh]">
            {/* 100-Arm Infinite Omniverse Avatar Appearance, Cycle of the Hands & Scale */}
            <div className="rounded-xl bg-slate-950/80 border border-amber-400/30 p-4 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-amber-300 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    The Anantakosha · 100-Arm Omniverse Avatar ({OWNER_EMAIL})
                  </div>
                  <div className="text-[11px] text-slate-400">
                    100 celestial arms (96 concentric halo + 2 primary + 2 colossal galaxy palms) holding 100 Infinity Omniverses.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onInspectAvatarNow();
                    onClose();
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#d99b38] hover:bg-[#e7ac4c] text-[#080d18] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Manifest 3D Deity</span>
                </button>
              </div>

              {/* 3 Reference Artwork Aura Themes */}
              <div className="grid grid-cols-3 gap-2.5">
                {OWNER_AVATAR_THEMES.map((theme) => {
                  const active = avatarTheme === theme.id;
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      onClick={() => onSetAvatarTheme(theme.id)}
                      className={`rounded-lg overflow-hidden border text-left transition-colors cursor-pointer ${
                        active
                          ? 'border-amber-400 bg-slate-900'
                          : 'border-slate-800 bg-slate-950/70 hover:border-slate-600'
                      }`}
                    >
                      <img
                        src={theme.imageUrl}
                        alt={theme.label}
                        className="w-full h-20 object-cover"
                      />
                      <div className="px-2 py-1.5 flex items-center justify-between gap-1">
                        <span className="text-[11px] font-medium text-slate-100 truncate">{theme.label}</span>
                        {active && <span className="text-[10px] font-semibold text-amber-300">Active</span>}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* The Cycle of the Hands (X) */}
              <div className="pt-1 space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-medium text-slate-200">The Cycle of the Hands (X)</span>
                  <span className="font-mono-tabular" style={{ color: currentCycleMeta.accentHex }}>
                    {currentCycleMeta.label}
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                  {CYCLE_OF_HANDS_MODES.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onSetCycleMode(m.id)}
                      className={`py-1.5 px-2 rounded-md text-[11px] font-medium cursor-pointer transition-colors ${
                        cycleMode === m.id
                          ? 'bg-[#d99b38] text-[#080d18] font-semibold'
                          : 'bg-slate-900 border border-slate-800 text-slate-300 hover:text-white'
                      }`}
                    >
                      {m.shortLabel}
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-slate-400 leading-snug">{currentCycleMeta.description}</p>
              </div>

              {/* Perspective & Omniverse Manifestation Scale */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <div className="text-[11px] font-medium text-slate-300 mb-1.5">Camera Perspective (V)</div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {CAMERA_VIEW_PRESETS.map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => onSetAvatarCameraView(v.id)}
                        className={`py-1.5 px-2 rounded-md text-[11px] font-medium cursor-pointer transition-colors ${
                          avatarCameraView === v.id
                            ? 'bg-[#d99b38] text-[#080d18] font-semibold'
                            : 'bg-slate-900 border border-slate-800 text-slate-300 hover:text-white'
                        }`}
                      >
                        {v.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-[11px] font-medium text-slate-300 mb-1.5">Omniverse Manifestation Scale</div>
                  <div className="grid grid-cols-5 gap-1">
                    {AVATAR_SCALE_PRESETS.map((s) => (
                      <button
                        key={s.value}
                        type="button"
                        onClick={() => onSetAvatarScale(s.value)}
                        className={`py-1.5 px-1 rounded-md text-[11px] font-medium cursor-pointer transition-colors ${
                          avatarScale === s.value
                            ? 'bg-[#d99b38] text-[#080d18] font-semibold'
                            : 'bg-slate-900 border border-slate-800 text-slate-300 hover:text-white'
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Active Omniverse Reality Powers (Immediately visible above the fold) */}
              {isOwner && (
                <div className="pt-2.5 border-t border-slate-800/90 space-y-2">
                  <div className="text-[11px] font-medium text-amber-300/95">Active Omniverse Reality Powers</div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        onWeaveOmniverseCitadel();
                        onClose();
                      }}
                      className="px-2.5 py-2 rounded-lg bg-[#d99b38] hover:bg-[#e7ac4c] text-[#080d18] text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Castle className="w-3.5 h-3.5 shrink-0" />
                      <span>Weave (G)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        onReclaimReality();
                        onClose();
                      }}
                      className="px-2.5 py-2 rounded-lg bg-violet-500/20 hover:bg-violet-500/30 border border-violet-400/40 text-violet-100 text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5 text-violet-300 shrink-0" />
                      <span>Reclaim (K)</span>
                    </button>

                    <button
                      type="button"
                      onClick={onToggleAstralSky}
                      className={`px-2.5 py-2 rounded-lg text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 border cursor-pointer transition-colors ${
                        astralSky
                          ? 'bg-indigo-500/25 border-indigo-400/60 text-indigo-100'
                          : 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white'
                      }`}
                    >
                      <Moon className="w-3.5 h-3.5 text-indigo-300 shrink-0" />
                      <span>Astral Sky {astralSky ? 'ON' : 'OFF'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={onToggleOrbitalDeity}
                      className={`px-2.5 py-2 rounded-lg text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 border cursor-pointer transition-colors ${
                        orbitalDeityVisible
                          ? 'bg-amber-500/20 border-amber-400/50 text-amber-100'
                          : 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white'
                      }`}
                    >
                      <Orbit className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                      <span>Orbit God {orbitalDeityVisible ? 'ON' : 'OFF'}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Active Identity & Role Verification */}
            <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-4">
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="text-xs font-medium text-slate-300">Active Realm Account</span>
                {isOwner ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-xs font-semibold bg-amber-500/15 text-amber-300 border border-amber-400/40">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Infinite Omniverse Owner
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-xs font-medium bg-slate-800 text-slate-300 border border-slate-700">
                    <Lock className="w-3.5 h-3.5" />
                    Standard Explorer
                  </span>
                )}
              </div>

              <form onSubmit={handleApplyEmail} className="flex items-center gap-2">
                <input
                  type="email"
                  value={emailDraft}
                  onChange={(e) => setEmailDraft(e.target.value)}
                  placeholder={OWNER_EMAIL}
                  className="flex-1 h-9 px-3 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono-tabular text-slate-100 focus:outline-none focus:border-amber-400/70"
                />
                <button
                  type="submit"
                  className="h-9 px-3.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-medium cursor-pointer whitespace-nowrap"
                >
                  Switch
                </button>
                {!isOwner && (
                  <button
                    type="button"
                    onClick={() => {
                      setEmailDraft(OWNER_EMAIL);
                      onChangeAccountEmail(OWNER_EMAIL);
                    }}
                    className="h-9 px-3 rounded-lg bg-[#d99b38] hover:bg-[#e7ac4c] text-[#080d18] text-xs font-semibold cursor-pointer whitespace-nowrap"
                  >
                    Restore Owner
                  </button>
                )}
              </form>
            </div>

            {/* Active Species Summary */}
            <div className="rounded-xl bg-slate-950/70 border border-slate-800 px-4 py-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-xs text-slate-400">Embodied Codex Lineage</div>
                <div className="text-sm font-semibold text-slate-50 truncate">
                  #{activeSpecies.rank} {activeSpecies.name}{' '}
                  <span className="text-xs font-normal text-amber-300">({activeSpecies.universe})</span>
                </div>
              </div>
              <button
                type="button"
                onClick={onOpenSpeciesCodex}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-medium cursor-pointer whitespace-nowrap shrink-0"
              >
                Species Codex (100)
              </button>
            </div>

            {/* Owner Omniverse God Controls */}
            <div className={`space-y-4 ${!isOwner ? 'opacity-50 pointer-events-none' : ''}`}>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-slate-100 flex items-center gap-1.5">
                    <Wind className="w-3.5 h-3.5 text-sky-400" />
                    Omniversal Cosmic Flight (F)
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Soar freely across the 1,000,000 km sphere (Space/E ascend, Q/Ctrl descend).
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onToggleFlight}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                    flightEnabled
                      ? 'bg-sky-400 text-slate-950'
                      : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                  }`}
                >
                  {flightEnabled ? 'Flight ON' : 'Flight OFF'}
                </button>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="font-semibold text-slate-100 flex items-center gap-1.5">
                    <Gauge className="w-3.5 h-3.5 text-amber-400" />
                    Omniverse Traversal Velocity
                  </span>
                  <span className="font-mono-tabular text-amber-300">{speedBoost}× Supreme Boost</span>
                </div>
                <div className="grid grid-cols-5 gap-1.5">
                  {SPEED_PRESETS.map((mul) => (
                    <button
                      key={mul}
                      type="button"
                      onClick={() => onSetSpeedBoost(mul)}
                      className={`py-1.5 rounded-lg text-xs font-mono-tabular font-semibold cursor-pointer transition-colors ${
                        speedBoost === mul
                          ? 'bg-[#d99b38] text-[#080d18]'
                          : 'bg-slate-900 border border-slate-800 text-slate-300 hover:text-white'
                      }`}
                    >
                      {mul}×
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-semibold text-slate-100">Planetary Gravity Law (0.00g = Zero-G)</span>
                  <span className="font-mono-tabular text-slate-300">{gravityScale.toFixed(2)} g</span>
                </div>
                <input
                  type="range"
                  min={0.0}
                  max={2.0}
                  step={0.05}
                  value={gravityScale}
                  onChange={(e) => onSetGravityScale(Number(e.target.value))}
                  className="planet-slider w-full"
                />
              </div>

              <div className="flex items-center justify-between gap-3 pt-1">
                <div>
                  <div className="text-xs font-semibold text-slate-100 flex items-center gap-1.5">
                    {publicAllTiersUnlocked ? (
                      <Unlock className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Lock className="w-3.5 h-3.5 text-amber-400" />
                    )}
                    Public Access to Tiers 1–4
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Allow non-owner visitors to embody Omniversal, Cosmic &amp; Divine species.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onTogglePublicAllTiers}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                    publicAllTiersUnlocked
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {publicAllTiersUnlocked ? 'Open to All' : 'Owner Only'}
                </button>
              </div>

              {/* Quick Planetary Teleports */}
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    onTeleportNorthPole();
                    onClose();
                  }}
                  className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Compass className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                  <span>Teleport North Pole</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onReturnCitadel();
                    onClose();
                  }}
                  className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Globe2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>Return to Ironhold Keep</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
