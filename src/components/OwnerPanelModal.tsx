import { useState } from 'react';
import { Castle, Compass, Crown, Gauge, Globe2, Lock, ShieldCheck, Unlock, Wind, X } from 'lucide-react';
import { isRealmOwner, OWNER_EMAIL, type SpeciesEntry } from '../data/speciesCatalog';

interface OwnerPanelModalProps {
  open: boolean;
  accountEmail: string;
  activeSpecies: SpeciesEntry;
  flightEnabled: boolean;
  speedBoost: number;
  gravityScale: number;
  publicAllTiersUnlocked: boolean;
  onChangeAccountEmail: (email: string) => void;
  onToggleFlight: () => void;
  onSetSpeedBoost: (mul: number) => void;
  onSetGravityScale: (g: number) => void;
  onTogglePublicAllTiers: () => void;
  onStampSovereignCitadel: () => void;
  onTeleportNorthPole: () => void;
  onReturnCitadel: () => void;
  onOpenSpeciesCodex: () => void;
  onClose: () => void;
}

const SPEED_PRESETS = [1, 3, 10, 50] as const;

export function OwnerPanelModal({
  open,
  accountEmail,
  activeSpecies,
  flightEnabled,
  speedBoost,
  gravityScale,
  publicAllTiersUnlocked,
  onChangeAccountEmail,
  onToggleFlight,
  onSetSpeedBoost,
  onSetGravityScale,
  onTogglePublicAllTiers,
  onStampSovereignCitadel,
  onTeleportNorthPole,
  onReturnCitadel,
  onOpenSpeciesCodex,
  onClose,
}: OwnerPanelModalProps) {
  const [emailDraft, setEmailDraft] = useState(accountEmail);
  if (!open) return null;

  const isOwner = isRealmOwner(accountEmail);

  const handleApplyEmail = (e: React.FormEvent) => {
    e.preventDefault();
    onChangeAccountEmail(emailDraft.trim() || OWNER_EMAIL);
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Realm Owner Sovereign Console"
      onClick={onClose}
    >
      <div
        className="hud-surface rounded-2xl w-full max-w-xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-700/70">
          <div className="flex items-center gap-2.5">
            <Crown className="w-5 h-5 text-amber-400" />
            <div>
              <h2 className="font-display text-base font-semibold text-slate-50 tracking-wide">
                REALM OWNER SOVEREIGN CONSOLE
              </h2>
              <p className="text-xs text-slate-400">
                Designated Owner: <span className="text-amber-300 font-mono-tabular">{OWNER_EMAIL}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close Owner Console"
            onClick={onClose}
            className="w-9 h-9 rounded-lg hover:bg-slate-800 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5 overflow-y-auto max-h-[78vh]">
          {/* Active Identity & Role Verification */}
          <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-4">
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="text-xs font-medium text-slate-300">Active Realm Account</span>
              {isOwner ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-xs font-semibold bg-amber-500/15 text-amber-300 border border-amber-400/40">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Sovereign Owner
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
            <p className="text-[11px] text-slate-400 mt-2">
              {isOwner
                ? 'Full sovereign privileges active: all 100 species (Tiers 1–5), cosmic flight, speed multipliers, gravity physics, and citadel stamping unlocked.'
                : `Restricted explorer mode: Tier 5 species available unless ${OWNER_EMAIL} enables Public All-Tier Access.`}
            </p>
          </div>

          {/* Active Species Summary */}
          <div className="rounded-xl bg-slate-950/70 border border-slate-800 px-4 py-3 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs text-slate-400">Embodied Species</div>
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
              Change Species (100)
            </button>
          </div>

          {/* Owner Sovereign Controls */}
          <div className={`space-y-4 ${!isOwner ? 'opacity-50 pointer-events-none' : ''}`}>
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-slate-100 flex items-center gap-1.5">
                  <Wind className="w-3.5 h-3.5 text-sky-400" />
                  Sovereign Cosmic Flight (F)
                </div>
                <div className="text-[11px] text-slate-400">
                  Hover &amp; fly across the 1,000,000 km sphere (Space/E ascend, Q/Ctrl descend).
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
                  Traversal Speed Multiplier
                </span>
                <span className="font-mono-tabular text-amber-300">{speedBoost}× Owner Boost</span>
              </div>
              <div className="grid grid-cols-4 gap-2">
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
                <span className="font-semibold text-slate-100">Planetary Gravity Scale</span>
                <span className="font-mono-tabular text-slate-300">{gravityScale.toFixed(2)} g</span>
              </div>
              <input
                type="range"
                min={0.25}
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

            {/* Quick Sovereign Commands */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => {
                  onStampSovereignCitadel();
                  onClose();
                }}
                className="px-3 py-2 rounded-lg bg-[#d99b38] hover:bg-[#e7ac4c] text-[#080d18] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Castle className="w-3.5 h-3.5" />
                <span>Stamp Citadel</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onTeleportNorthPole();
                  onClose();
                }}
                className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Compass className="w-3.5 h-3.5 text-sky-400" />
                <span>North Pole</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onReturnCitadel();
                  onClose();
                }}
                className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Globe2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Ironhold Keep</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
