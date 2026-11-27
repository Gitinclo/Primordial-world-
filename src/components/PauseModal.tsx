import { formatAltitude, formatLatLon } from '../planet/planetMath';
import type { PlanetTelemetry } from '../scene/PlanetViewport';

interface PauseModalProps {
  open: boolean;
  telemetry: PlanetTelemetry;
  onResume: () => void;
  onReturnToCitadel: () => void;
  onReturnTitle: () => void;
}

export function PauseModal({
  open,
  telemetry,
  onResume,
  onReturnToCitadel,
  onReturnTitle,
}: PauseModalProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Simulation Paused"
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#040710]/80 p-4"
    >
      <div className="hud-surface rounded-xl w-full max-w-md p-6">
        <h2 className="font-display text-2xl font-semibold text-slate-50 text-center">
          Paused
        </h2>
        <p className="text-xs text-slate-400 text-center mt-1 font-mono-tabular">
          {formatLatLon(telemetry.latDeg, telemetry.lonDeg)} · {telemetry.biome}
        </p>

        <div className="grid grid-cols-3 gap-2.5 my-5 font-mono-tabular text-center">
          <div className="p-2.5 rounded-lg bg-slate-950/75 border border-slate-800">
            <div className="text-[11px] text-slate-400">Altitude</div>
            <div className="text-sm font-semibold text-slate-100 mt-0.5">
              {formatAltitude(telemetry.altitudeMeters)}
            </div>
          </div>
          <div className="p-2.5 rounded-lg bg-slate-950/75 border border-slate-800">
            <div className="text-[11px] text-slate-400">Keeps</div>
            <div className="text-sm font-semibold text-amber-300 mt-0.5">{telemetry.castleCount}</div>
          </div>
          <div className="p-2.5 rounded-lg bg-slate-950/75 border border-slate-800">
            <div className="text-[11px] text-slate-400">VRVD Delta</div>
            <div className="text-sm font-semibold text-sky-300 mt-0.5">{telemetry.vrvdBytes} B</div>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full py-2.5 rounded-lg bg-[#d99b38] hover:bg-[#e7ac4c] text-[#080d18] font-semibold text-sm transition-colors cursor-pointer"
          >
            Resume Exploration
          </button>
          <button
            type="button"
            onClick={onReturnToCitadel}
            className="w-full py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 font-medium text-sm transition-colors cursor-pointer"
          >
            Return to Ironhold Citadel
          </button>
          <button
            type="button"
            onClick={onReturnTitle}
            className="w-full py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 font-medium text-sm border border-slate-800 transition-colors cursor-pointer"
          >
            Title Screen
          </button>
        </div>
      </div>
    </div>
  );
}
