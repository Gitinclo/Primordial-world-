import { useMemo, useState } from 'react';
import { Crown, FileText, Lock, Search, Sparkles, Wind, X } from 'lucide-react';
import {
  canAccessSpecies,
  filterSpeciesCatalog,
  getTierMeta,
  isRealmOwner,
  OWNER_EMAIL,
  SOURCE_SPECIES_PDF_URL,
  SPECIES_TIERS,
  type SpeciesEntry,
  type SpeciesTier,
} from '../data/speciesCatalog';

interface SpeciesCodexModalProps {
  open: boolean;
  activeSpecies: SpeciesEntry;
  accountEmail: string;
  publicAllTiersUnlocked: boolean;
  onSelectSpecies: (species: SpeciesEntry) => void;
  onOpenOwnerConsole: () => void;
  onClose: () => void;
}

export function SpeciesCodexModal({
  open,
  activeSpecies,
  accountEmail,
  publicAllTiersUnlocked,
  onSelectSpecies,
  onOpenOwnerConsole,
  onClose,
}: SpeciesCodexModalProps) {
  const [query, setQuery] = useState('');
  const [selectedTier, setSelectedTier] = useState<SpeciesTier | 0>(0);

  const isOwner = isRealmOwner(accountEmail);

  const filtered = useMemo(
    () => filterSpeciesCatalog(query, selectedTier),
    [query, selectedTier],
  );

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Top 100 Species and Races Codex"
      onClick={onClose}
    >
      <div
        className="hud-surface rounded-2xl w-full max-w-5xl max-h-[88vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-slate-700/70">
          <div>
            <div className="flex items-center gap-2.5">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <h2 className="font-display text-lg font-semibold text-slate-50 tracking-wide">
                TOP 100 SPECIES &amp; RACES CODEX
              </h2>
              {isOwner && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium bg-amber-500/15 text-amber-300 border border-amber-400/40">
                  <Crown className="w-3 h-3" />
                  Owner Unlocked (100/100)
                </span>
              )}
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Active Lineage:{' '}
              <span className="text-slate-100 font-medium">
                #{activeSpecies.rank} {activeSpecies.name}
              </span>{' '}
              ({activeSpecies.universe}) · {activeSpecies.signatureTrait}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <a
              href={SOURCE_SPECIES_PDF_URL}
              target="_blank"
              rel="noreferrer"
              className="h-9 px-3 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-slate-200 text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <FileText className="w-3.5 h-3.5 text-amber-400" />
              <span>Source PDF</span>
            </a>

            <button
              type="button"
              onClick={onOpenOwnerConsole}
              className="h-9 px-3 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-amber-300 text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Crown className="w-3.5 h-3.5" />
              <span>Owner</span>
            </button>

            <button
              type="button"
              aria-label="Close Species Codex"
              onClick={onClose}
              className="w-9 h-9 rounded-lg hover:bg-slate-800 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Search & Tier Filter Bar */}
        <div className="px-6 py-3 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-950/60">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search species, universe, power, or rank (#1–#100)..."
              className="w-full h-9 pl-9 pr-3 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-400/70"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedTier(0)}
              className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                selectedTier === 0
                  ? 'bg-[#d99b38] text-[#080d18]'
                  : 'bg-slate-900 text-slate-300 hover:text-white border border-slate-800'
              }`}
            >
              All 100
            </button>
            {SPECIES_TIERS.map((t) => (
              <button
                key={t.tier}
                type="button"
                onClick={() => setSelectedTier(t.tier)}
                className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  selectedTier === t.tier
                    ? 'bg-[#d99b38] text-[#080d18]'
                    : 'bg-slate-900 text-slate-300 hover:text-white border border-slate-800'
                }`}
              >
                {t.shortLabel} ({t.rangeLabel})
              </button>
            ))}
          </div>
        </div>

        {/* Selected Tier Banner */}
        {selectedTier !== 0 && (
          <div className="px-6 py-2 border-b border-slate-800/80 bg-slate-900/50 flex items-center justify-between text-xs">
            <span className="text-slate-200 font-medium">
              {getTierMeta(selectedTier).shortLabel}: {getTierMeta(selectedTier).title}
            </span>
            <span className="text-slate-400 font-mono-tabular">
              Ranks {getTierMeta(selectedTier).rangeLabel}
            </span>
          </div>
        )}

        {/* Species Grid */}
        <div className="p-5 overflow-y-auto flex-1">
          {filtered.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-400">
              No species matched &ldquo;{query}&rdquo;. Clear the search or choose another tier.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filtered.map((species) => {
                const tierMeta = getTierMeta(species.tier);
                const selected = activeSpecies.rank === species.rank;
                const unlocked = canAccessSpecies(species, accountEmail, publicAllTiersUnlocked);

                return (
                  <div
                    key={species.rank}
                    data-species-rank={species.rank}
                    className={`rounded-xl p-4 border transition-colors flex flex-col justify-between gap-3 ${
                      selected
                        ? 'bg-slate-900/95 border-amber-400/70'
                        : 'bg-slate-950/75 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono-tabular text-xs font-semibold text-slate-400">
                              #{species.rank}
                            </span>
                            <h3 className="text-sm font-semibold text-slate-50 truncate">
                              {species.name}
                            </h3>
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-medium border ${tierMeta.badgeClass}`}
                            >
                              T{species.tier}
                            </span>
                          </div>
                          <p className="text-[11px] text-amber-300/90 mt-0.5">{species.universe}</p>
                        </div>

                        {selected ? (
                          <span className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-[#d99b38] text-[#080d18] shrink-0">
                            Active
                          </span>
                        ) : unlocked ? (
                          <button
                            type="button"
                            onClick={() => onSelectSpecies(species)}
                            className="px-2.5 py-1 rounded-md text-[11px] font-medium bg-slate-800 hover:bg-slate-700 text-slate-100 transition-colors cursor-pointer shrink-0"
                          >
                            Embody
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={onOpenOwnerConsole}
                            title={`Requires Owner (${OWNER_EMAIL}) or Public Tier Unlock`}
                            className="px-2 py-1 rounded-md text-[11px] font-medium bg-slate-900 text-slate-400 border border-slate-800 hover:text-amber-300 inline-flex items-center gap-1 cursor-pointer shrink-0"
                          >
                            <Lock className="w-3 h-3" />
                            <span>Owner</span>
                          </button>
                        )}
                      </div>

                      <p className="text-xs text-slate-300 leading-relaxed mt-2">
                        {species.description}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/80 text-[11px] font-mono-tabular text-slate-400">
                      <span className="text-slate-300 font-sans truncate">{species.signatureTrait}</span>
                      <div className="flex items-center gap-2 shrink-0">
                        <span>{species.speedMultiplier.toFixed(1)}× Spd</span>
                        <span>·</span>
                        <span>{species.reachMeters}m Reach</span>
                        {species.canFly && (
                          <>
                            <span>·</span>
                            <span className="inline-flex items-center gap-0.5 text-sky-300">
                              <Wind className="w-3 h-3" />
                              Flight
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-800 bg-slate-950/80 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <span>
            Showing <strong className="text-slate-200 font-mono-tabular">{filtered.length}</strong> of 100
            documented species across 5 tiers
          </span>
          <span>
            Realm Owner: <strong className="text-amber-300 font-mono-tabular">{OWNER_EMAIL}</strong>
          </span>
        </div>
      </div>
    </div>
  );
}
