import { useEffect, useRef, useState } from 'react';
import { Castle, Crosshair, X } from 'lucide-react';
import { sampleEarthPlanet, type Biome } from '../planet/earthTerrain';
import {
  DEFAULT_PLANET_CONFIG,
  formatLatLon,
  unitSphereToLatLon,
  worldMapUVToUnitSphere,
  type Vec3d,
} from '../planet/planetMath';
import type { CastleLandmark } from '../planet/voxelWorld';

interface WorldMapModalProps {
  open: boolean;
  playerLatDeg: number;
  playerLonDeg: number;
  castles: readonly CastleLandmark[];
  onClose: () => void;
  onTeleport: (dir: Vec3d, landOnSurface: boolean) => void;
}

const MAP_W = 540;
const MAP_H = 270;

export function WorldMapModal({
  open,
  playerLatDeg,
  playerLonDeg,
  castles,
  onClose,
  onTeleport,
}: WorldMapModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bakedRef = useRef(false);
  const [landDirectly, setLandDirectly] = useState(true);
  const [hoverInfo, setHoverInfo] = useState<{
    latDeg: number;
    lonDeg: number;
    biome: Biome;
    elevM: number;
  } | null>(null);

  useEffect(() => {
    if (!open || bakedRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = ctx.createImageData(MAP_W, MAP_H);
    const data = img.data;
    const cfg = DEFAULT_PLANET_CONFIG;

    for (let y = 0; y < MAP_H; y++) {
      const mapV = (y + 0.5) / MAP_H;
      for (let x = 0; x < MAP_W; x++) {
        const mapU = (x + 0.5) / MAP_W;
        const dir = worldMapUVToUnitSphere(mapU, mapV);
        const sample = sampleEarthPlanet(dir, cfg, false);
        const idx = (y * MAP_W + x) * 4;
        data[idx] = sample.color[0];
        data[idx + 1] = sample.color[1];
        data[idx + 2] = sample.color[2];
        data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);

    // Subtle equirectangular graticule
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 6; i++) {
      const y = (MAP_H / 6) * i;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(MAP_W, y);
      ctx.stroke();
    }
    for (let i = 1; i < 12; i++) {
      const x = (MAP_W / 12) * i;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, MAP_H);
      ctx.stroke();
    }

    bakedRef.current = true;
  }, [open]);

  if (!open) return null;

  const playerU = (playerLonDeg + 180) / 360;
  const playerV = 0.5 - playerLatDeg / 180;

  const getUvFromEvent = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const u = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const v = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    return { u, v };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const { u, v } = getUvFromEvent(e);
    const dir = worldMapUVToUnitSphere(u, v);
    const ll = unitSphereToLatLon(dir);
    const sample = sampleEarthPlanet(dir, DEFAULT_PLANET_CONFIG, false);
    setHoverInfo({
      latDeg: ll.latDeg,
      lonDeg: ll.lonDeg,
      biome: sample.biome,
      elevM: Math.round(sample.elevationMeters),
    });
  };

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const { u, v } = getUvFromEvent(e);
    const dir = worldMapUVToUnitSphere(u, v);
    onTeleport(dir, landDirectly);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Planetary World Map"
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#040710]/80 p-4"
    >
      <div className="hud-surface rounded-xl w-full max-w-3xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-100">
              Equirectangular World Atlas
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Click any continent, mountain range, or polar cap to jump on the 1,000,000 km sphere.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close World Map"
            onClick={onClose}
            className="w-9 h-9 rounded-lg hover:bg-slate-800 text-slate-300 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5">
          <div className="relative w-full aspect-[2/1] rounded-lg overflow-hidden border border-slate-700/80 bg-[#081529]">
            <canvas
              ref={canvasRef}
              width={MAP_W}
              height={MAP_H}
              onMouseMove={handleMouseMove}
              onMouseLeave={() => setHoverInfo(null)}
              onClick={handleClick}
              className="w-full h-full block cursor-crosshair"
            />

            {/* Player Current Position Pin */}
            <div
              aria-label="Current camera position"
              className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none"
              style={{ left: `${playerU * 100}%`, top: `${playerV * 100}%` }}
            >
              <Crosshair className="w-5 h-5 text-sky-300 drop-shadow" />
            </div>

            {/* Built Castle Keeps */}
            {castles.map((c) => {
              const u = (c.lonDeg + 180) / 360;
              const v = 0.5 - c.latDeg / 180;
              return (
                <button
                  key={c.id}
                  type="button"
                  title={`${c.name} (${formatLatLon(c.latDeg, c.lonDeg)})`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onTeleport(c.unitDir, true);
                    onClose();
                  }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-[#d99b38] text-[#080d18] flex items-center justify-center shadow-md hover:scale-110 transition-transform cursor-pointer"
                  style={{ left: `${u * 100}%`, top: `${v * 100}%` }}
                >
                  <Castle className="w-3.5 h-3.5" />
                </button>
              );
            })}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="font-mono-tabular text-slate-300 min-h-5">
              {hoverInfo ? (
                <span>
                  {formatLatLon(hoverInfo.latDeg, hoverInfo.lonDeg)} · {hoverInfo.biome} ·{' '}
                  {hoverInfo.elevM >= 0 ? `+${hoverInfo.elevM} m` : `${hoverInfo.elevM} m`}
                </span>
              ) : (
                <span className="text-slate-400">
                  Current: {formatLatLon(playerLatDeg, playerLonDeg)} · Click map to teleport
                </span>
              )}
            </div>

            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={landDirectly}
                  onChange={(e) => setLandDirectly(e.target.checked)}
                  className="accent-amber-400 w-4 h-4"
                />
                <span>Land directly on walkable surface</span>
              </label>

              <button
                type="button"
                onClick={() => {
                  onTeleport({ x: 0.0001, y: 1, z: 0.0001 }, true);
                  onClose();
                }}
                className="px-3 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-100 font-medium cursor-pointer whitespace-nowrap"
              >
                Visit North Pole
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
