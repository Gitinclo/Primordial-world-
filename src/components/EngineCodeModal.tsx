import { useState } from 'react';
import { Check, Copy, Database, X } from 'lucide-react';
import { ENGINE_CODE_ARTIFACTS } from '../data/engineArtifacts';
import type { PlanetTelemetry } from '../scene/PlanetViewport';

interface EngineCodeModalProps {
  open: boolean;
  telemetry: PlanetTelemetry;
  onClose: () => void;
}

export function EngineCodeModal({ open, telemetry, onClose }: EngineCodeModalProps) {
  const [activeTab, setActiveTab] = useState<string>('vrvd-live');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  if (!open) return null;

  const selectedArtifact = ENGINE_CODE_ARTIFACTS.find((a) => a.id === activeTab);

  const handleCopy = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // Clipboard fallback ignored silently
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Engine Blueprint and VRVD Persistence"
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#040710]/80 p-4"
    >
      <div className="hud-surface rounded-xl w-full max-w-4xl max-h-[85vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-100">
              C++20 / Drizzle ORM 0.45.4 &amp; Live VRVD Deltas
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Live sparse castle edits serialized in VRVD v1 (3 bytes/voxel) plus ready-to-drop repository files.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close Engine Blueprint"
            onClick={onClose}
            className="w-9 h-9 rounded-lg hover:bg-slate-800 text-slate-300 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Bar */}
        <div className="flex flex-wrap items-center gap-1.5 px-5 py-3 border-b border-slate-800 bg-slate-950/60">
          <button
            type="button"
            onClick={() => setActiveTab('vrvd-live')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              activeTab === 'vrvd-live'
                ? 'bg-[#d99b38] text-[#080d18]'
                : 'bg-slate-900 text-slate-300 hover:text-white'
            }`}
          >
            <Database className="w-3.5 h-3.5" />
            <span>Live VRVD Chunks</span>
          </button>

          {ENGINE_CODE_ARTIFACTS.map((art) => (
            <button
              key={art.id}
              type="button"
              onClick={() => setActiveTab(art.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer whitespace-nowrap ${
                activeTab === art.id
                  ? 'bg-[#d99b38] text-[#080d18]'
                  : 'bg-slate-900 text-slate-300 hover:text-white'
              }`}
            >
              {art.filename.split('/').pop()}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {activeTab === 'vrvd-live' ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono-tabular">
                <div className="p-3 rounded-lg bg-slate-950/70 border border-slate-800">
                  <div className="text-[11px] text-slate-400">Modified 16³ Chunks</div>
                  <div className="text-lg font-semibold text-slate-100 mt-0.5">{telemetry.modifiedVoxelChunks}</div>
                </div>
                <div className="p-3 rounded-lg bg-slate-950/70 border border-slate-800">
                  <div className="text-[11px] text-slate-400">Edited Voxels</div>
                  <div className="text-lg font-semibold text-slate-100 mt-0.5">{telemetry.editedVoxels}</div>
                </div>
                <div className="p-3 rounded-lg bg-slate-950/70 border border-slate-800">
                  <div className="text-[11px] text-slate-400">VRVD Binary Size</div>
                  <div className="text-lg font-semibold text-amber-300 mt-0.5">{telemetry.vrvdBytes} B</div>
                </div>
                <div className="p-3 rounded-lg bg-slate-950/70 border border-slate-800">
                  <div className="text-[11px] text-slate-400">Active LOD Cache</div>
                  <div className="text-lg font-semibold text-sky-300 mt-0.5">{telemetry.cachedLodChunks}</div>
                </div>
              </div>

              <div className="rounded-lg border border-slate-800 overflow-hidden">
                <table className="w-full text-left text-xs font-mono-tabular">
                  <thead className="bg-slate-950/90 text-slate-400 border-b border-slate-800">
                    <tr>
                      <th className="px-3.5 py-2.5 font-medium">Chunk Key (face:cx:cy:cz)</th>
                      <th className="px-3.5 py-2.5 font-medium">Bytes</th>
                      <th className="px-3.5 py-2.5 font-medium">VRVD v1 Header &amp; Payload Preview</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80 text-slate-200">
                    {telemetry.vrvdPreview.map((row) => {
                      const keyStr = `${row.key.faceId}:${row.key.cx}:${row.key.cy}:${row.key.cz}`;
                      return (
                        <tr key={keyStr} className="bg-slate-900/40">
                          <td className="px-3.5 py-2.5 text-amber-300">{keyStr}</td>
                          <td className="px-3.5 py-2.5">{row.byteLength} B</td>
                          <td className="px-3.5 py-2.5 text-slate-400">{row.hexPreview}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : selectedArtifact ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-mono-tabular text-xs text-amber-300">{selectedArtifact.filename}</div>
                  <p className="text-xs text-slate-300 mt-0.5">{selectedArtifact.summary}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(selectedArtifact.code, selectedArtifact.id)}
                  className="px-3 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  {copiedId === selectedArtifact.id ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy File</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="p-4 rounded-lg bg-[#050811] border border-slate-800 text-xs font-mono-tabular text-slate-200 overflow-x-auto leading-relaxed">
                <code>{selectedArtifact.code}</code>
              </pre>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
