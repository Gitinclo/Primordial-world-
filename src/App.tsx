import { useCallback, useEffect, useRef, useState } from 'react';
import { EngineCodeModal } from './components/EngineCodeModal';
import { PauseModal } from './components/PauseModal';
import { PlanetHud } from './components/PlanetHud';
import { TitleOverlay } from './components/TitleOverlay';
import { WorldMapModal } from './components/WorldMapModal';
import { Biome } from './planet/earthTerrain';
import { BlockId } from './planet/voxelWorld';
import {
  PlanetViewport,
  type AltitudePreset,
  type CameraMode,
  type PlanetTelemetry,
  type PlanetViewportHandle,
} from './scene/PlanetViewport';
import { soundFx } from './scene/soundEffects';

type AppState = 'title' | 'playing' | 'paused';

const INITIAL_TELEMETRY: PlanetTelemetry = {
  mode: 'orbit',
  latDeg: 24.0,
  lonDeg: 45.0,
  altitudeMeters: 825_000_000,
  groundElevationMeters: 320,
  biome: Biome.TemperateForest,
  temperatureC: 16,
  maxLodDepth: 1,
  cachedLodChunks: 30,
  modifiedVoxelChunks: 1,
  editedVoxels: 0,
  vrvdBytes: 0,
  castleCount: 1,
  grounded: true,
  swimming: false,
  castles: [],
  vrvdPreview: [],
};

export default function App() {
  const viewportRef = useRef<PlanetViewportHandle | null>(null);
  const feedbackTimerRef = useRef<number>(0);

  const [gameState, setGameState] = useState<AppState>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') return 'playing';
    }
    return 'title';
  });

  const [telemetry, setTelemetry] = useState<PlanetTelemetry>(INITIAL_TELEMETRY);
  const [selectedBlock, setSelectedBlock] = useState<BlockId>(BlockId.CastleStone);
  const [sunAngleDeg, setSunAngleDeg] = useState<number>(39);
  const [cloudsVisible, setCloudsVisible] = useState<boolean>(true);
  const [muted, setMuted] = useState<boolean>(false);
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);
  const [worldMapOpen, setWorldMapOpen] = useState<boolean>(false);
  const [engineCodeOpen, setEngineCodeOpen] = useState<boolean>(false);
  const [feedbackText, setFeedbackText] = useState<string | null>(null);

  // Mirror state machine to document.body.dataset.state
  useEffect(() => {
    document.body.dataset.state = gameState;
  }, [gameState]);

  const showFeedback = useCallback((msg: string) => {
    setFeedbackText(msg);
    window.clearTimeout(feedbackTimerRef.current);
    feedbackTimerRef.current = window.setTimeout(() => setFeedbackText(null), 2400);
  }, []);

  const handleStartOrbit = useCallback(() => {
    document.body.dataset.state = 'playing';
    setGameState('playing');
    viewportRef.current?.setMode('orbit');
  }, []);

  const handleStartSurface = useCallback(() => {
    document.body.dataset.state = 'playing';
    setGameState('playing');
    viewportRef.current?.returnToStarterKeep();
  }, []);

  const handleSelectBlock = useCallback((b: BlockId) => {
    setSelectedBlock(b);
    viewportRef.current?.setSelectedBlock(b);
  }, []);

  const handleSunAngleChange = useCallback((deg: number) => {
    setSunAngleDeg(deg);
    viewportRef.current?.setSunAngleDeg(deg);
  }, []);

  const handleToggleClouds = useCallback(() => {
    setCloudsVisible((prev) => {
      const next = !prev;
      viewportRef.current?.setCloudsVisible(next);
      return next;
    });
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundFx.muted = next;
      return next;
    });
  }, []);

  const handleSetMode = useCallback((mode: CameraMode) => {
    viewportRef.current?.setMode(mode);
  }, []);

  const handleFlyPreset = useCallback((preset: AltitudePreset) => {
    viewportRef.current?.flyToPreset(preset);
  }, []);

  // Global keyboard shortcuts (Title Enter/Space, Pause Esc/P, Map M, Code C, HUD H, Mute U, Blocks 1-5)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if (gameState === 'title') {
        if (e.code === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          handleStartOrbit();
        }
        return;
      }

      if (e.code === 'Escape') {
        e.preventDefault();
        if (worldMapOpen) {
          setWorldMapOpen(false);
          return;
        }
        if (engineCodeOpen) {
          setEngineCodeOpen(false);
          return;
        }
        setGameState((prev) => (prev === 'paused' ? 'playing' : 'paused'));
        return;
      }

      if (e.code === 'KeyP') {
        e.preventDefault();
        setWorldMapOpen(false);
        setEngineCodeOpen(false);
        setGameState((prev) => (prev === 'paused' ? 'playing' : 'paused'));
        return;
      }

      if (gameState !== 'playing') return;

      if (e.code === 'KeyM') {
        e.preventDefault();
        setEngineCodeOpen(false);
        setWorldMapOpen((prev) => !prev);
      } else if (e.code === 'KeyC') {
        e.preventDefault();
        setWorldMapOpen(false);
        setEngineCodeOpen((prev) => !prev);
      } else if (e.code === 'KeyH') {
        e.preventDefault();
        setDockCollapsed((prev) => !prev);
      } else if (e.code === 'KeyU') {
        e.preventDefault();
        handleToggleMute();
      } else if (e.code === 'Digit1') {
        handleSelectBlock(BlockId.CastleStone);
      } else if (e.code === 'Digit2') {
        handleSelectBlock(BlockId.CastleWood);
      } else if (e.code === 'Digit3') {
        handleSelectBlock(BlockId.BannerGold);
      } else if (e.code === 'Digit4') {
        handleSelectBlock(BlockId.BrazierFire);
      } else if (e.code === 'Digit5') {
        handleSelectBlock(BlockId.Air);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [gameState, worldMapOpen, engineCodeOpen, handleStartOrbit, handleSelectBlock, handleToggleMute]);

  return (
    <main className="relative w-full h-full overflow-hidden bg-[#040710]">
      <PlanetViewport
        ref={viewportRef}
        gameState={worldMapOpen || engineCodeOpen ? 'paused' : gameState}
        onTelemetry={setTelemetry}
        onActionFeedback={showFeedback}
      />

      {gameState === 'title' && (
        <TitleOverlay onStartOrbit={handleStartOrbit} onStartSurface={handleStartSurface} />
      )}

      {gameState !== 'title' && (
        <PlanetHud
          telemetry={telemetry}
          selectedBlock={selectedBlock}
          sunAngleDeg={sunAngleDeg}
          cloudsVisible={cloudsVisible}
          muted={muted}
          dockCollapsed={dockCollapsed}
          feedbackText={feedbackText}
          onToggleDock={() => setDockCollapsed((v) => !v)}
          onSetMode={handleSetMode}
          onFlyPreset={handleFlyPreset}
          onSelectBlock={handleSelectBlock}
          onPlaceOrDig={(dig) => viewportRef.current?.placeOrDigAhead(dig)}
          onBuildKeep={() => viewportRef.current?.buildKeepAhead()}
          onSunAngleChange={handleSunAngleChange}
          onToggleClouds={handleToggleClouds}
          onOpenWorldMap={() => {
            setEngineCodeOpen(false);
            setWorldMapOpen(true);
          }}
          onOpenEngineCode={() => {
            setWorldMapOpen(false);
            setEngineCodeOpen(true);
          }}
          onToggleMute={handleToggleMute}
          onPause={() => setGameState('paused')}
        />
      )}

      <WorldMapModal
        open={worldMapOpen}
        playerLatDeg={telemetry.latDeg}
        playerLonDeg={telemetry.lonDeg}
        castles={telemetry.castles}
        onClose={() => setWorldMapOpen(false)}
        onTeleport={(dir, land) => {
          viewportRef.current?.teleportToUnitDir(dir, land);
          showFeedback(land ? 'Dropped onto walkable surface' : 'Reoriented orbital view');
        }}
      />

      <EngineCodeModal
        open={engineCodeOpen}
        telemetry={telemetry}
        onClose={() => setEngineCodeOpen(false)}
      />

      <PauseModal
        open={gameState === 'paused' && !worldMapOpen && !engineCodeOpen}
        telemetry={telemetry}
        onResume={() => setGameState('playing')}
        onReturnToCitadel={() => {
          setGameState('playing');
          viewportRef.current?.returnToStarterKeep();
        }}
        onReturnTitle={() => {
          setWorldMapOpen(false);
          setEngineCodeOpen(false);
          setGameState('title');
          viewportRef.current?.flyToPreset('orbit');
        }}
      />
    </main>
  );
}
