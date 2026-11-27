import { useCallback, useEffect, useRef, useState } from 'react';
import { EngineCodeModal } from './components/EngineCodeModal';
import { OwnerPanelModal } from './components/OwnerPanelModal';
import { PauseModal } from './components/PauseModal';
import { PlanetHud } from './components/PlanetHud';
import { SpeciesCodexModal } from './components/SpeciesCodexModal';
import { TitleOverlay } from './components/TitleOverlay';
import { WorldMapModal } from './components/WorldMapModal';
import {
  canAccessSpecies,
  getSpeciesByRank,
  isRealmOwner,
  OWNER_EMAIL,
  type SpeciesEntry,
} from './data/speciesCatalog';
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
type ActiveModal = 'none' | 'map' | 'code' | 'species' | 'owner';

const STORAGE_KEY = 'voxel_realms_owner_state_v1';

interface PersistedRealmSettings {
  accountEmail: string;
  speciesRank: number;
  flightEnabled: boolean;
  speedBoost: number;
  gravityScale: number;
  publicAllTiersUnlocked: boolean;
}

function loadPersistedSettings(): PersistedRealmSettings {
  const defaults: PersistedRealmSettings = {
    accountEmail: OWNER_EMAIL,
    speciesRank: 1, // Outer Gods unlocked immediately for creatergame31@gmail.com Owner
    flightEnabled: false,
    speedBoost: 1,
    gravityScale: 1.0,
    publicAllTiersUnlocked: false,
  };
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<PersistedRealmSettings>;
    return {
      accountEmail: typeof parsed.accountEmail === 'string' && parsed.accountEmail.trim() ? parsed.accountEmail : OWNER_EMAIL,
      speciesRank: typeof parsed.speciesRank === 'number' ? Math.max(1, Math.min(100, Math.floor(parsed.speciesRank))) : 1,
      flightEnabled: Boolean(parsed.flightEnabled),
      speedBoost: typeof parsed.speedBoost === 'number' ? parsed.speedBoost : 1,
      gravityScale: typeof parsed.gravityScale === 'number' ? parsed.gravityScale : 1.0,
      publicAllTiersUnlocked: Boolean(parsed.publicAllTiersUnlocked),
    };
  } catch {
    return defaults;
  }
}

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

  const [settings, setSettings] = useState<PersistedRealmSettings>(loadPersistedSettings);
  const [telemetry, setTelemetry] = useState<PlanetTelemetry>(INITIAL_TELEMETRY);
  const [selectedBlock, setSelectedBlock] = useState<BlockId>(BlockId.CastleStone);
  const [sunAngleDeg, setSunAngleDeg] = useState<number>(39);
  const [cloudsVisible, setCloudsVisible] = useState<boolean>(true);
  const [muted, setMuted] = useState<boolean>(false);
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);
  const [activeModal, setActiveModal] = useState<ActiveModal>('none');
  const [feedbackText, setFeedbackText] = useState<string | null>(null);

  const isOwner = isRealmOwner(settings.accountEmail);
  const activeSpecies = getSpeciesByRank(settings.speciesRank);

  // Persist owner/species settings across reloads
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage quota / sandbox restrictions
    }
  }, [settings]);

  // Push species physics, reach & ghost accent color into 3D planet viewport
  useEffect(() => {
    const canFlyNow = settings.flightEnabled && (isOwner || activeSpecies.canFly);
    const ownerMul = isOwner ? settings.speedBoost : 1;
    viewportRef.current?.setMotionProfile({
      speedMultiplier: activeSpecies.speedMultiplier * ownerMul,
      jumpMultiplier: activeSpecies.jumpMultiplier,
      flightEnabled: canFlyNow,
      gravityScale: isOwner ? settings.gravityScale : 1.0,
    });
    viewportRef.current?.setReachMeters(activeSpecies.reachMeters);
    viewportRef.current?.setGhostAccentHex(activeSpecies.accentHex);
  }, [activeSpecies, isOwner, settings.flightEnabled, settings.speedBoost, settings.gravityScale]);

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
    setActiveModal('none');
    setGameState('playing');
    viewportRef.current?.setMode('orbit');
  }, []);

  const handleStartSurface = useCallback(() => {
    document.body.dataset.state = 'playing';
    setActiveModal('none');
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

  const handleSelectSpecies = useCallback(
    (species: SpeciesEntry) => {
      if (!canAccessSpecies(species, settings.accountEmail, settings.publicAllTiersUnlocked)) {
        showFeedback(`Tier ${species.tier} requires Owner (${OWNER_EMAIL})`);
        return;
      }
      setSettings((prev) => ({
        ...prev,
        speciesRank: species.rank,
        flightEnabled: species.canFly ? prev.flightEnabled : false,
      }));
      soundFx.playModeShift();
      showFeedback(`Embodied #${species.rank} ${species.name} (${species.signatureTrait})`);
    },
    [settings.accountEmail, settings.publicAllTiersUnlocked, showFeedback],
  );

  const handleChangeAccountEmail = useCallback(
    (email: string) => {
      const nextIsOwner = isRealmOwner(email);
      setSettings((prev) => {
        const curSpecies = getSpeciesByRank(prev.speciesRank);
        const keepRank = canAccessSpecies(curSpecies, email, prev.publicAllTiersUnlocked)
          ? prev.speciesRank
          : 81; // Default to #81 Humans if switching to restricted non-owner
        return {
          ...prev,
          accountEmail: email,
          speciesRank: keepRank,
          flightEnabled: nextIsOwner ? prev.flightEnabled : false,
          speedBoost: nextIsOwner ? prev.speedBoost : 1,
          gravityScale: nextIsOwner ? prev.gravityScale : 1.0,
        };
      });
      showFeedback(
        nextIsOwner
          ? `Verified Sovereign Owner: ${OWNER_EMAIL}`
          : `Switched to Explorer account: ${email}`,
      );
    },
    [showFeedback],
  );

  const handleToggleFlight = useCallback(() => {
    if (!isOwner && !activeSpecies.canFly) {
      showFeedback(`${activeSpecies.name} is grounded — switch to a flying species or enable Owner Flight`);
      return;
    }
    setSettings((prev) => {
      const next = !prev.flightEnabled;
      showFeedback(next ? 'Cosmic Flight enabled (Space/E up, Q/Ctrl down)' : 'Cosmic Flight disengaged');
      return { ...prev, flightEnabled: next };
    });
  }, [isOwner, activeSpecies, showFeedback]);

  const handleSetMode = useCallback((mode: CameraMode) => {
    viewportRef.current?.setMode(mode);
  }, []);

  const handleFlyPreset = useCallback((preset: AltitudePreset) => {
    viewportRef.current?.flyToPreset(preset);
  }, []);

  const handleBuildKeep = useCallback(() => {
    const label = isOwner
      ? `${activeSpecies.name} Sovereign Keep`
      : `${activeSpecies.name} Citadel`;
    viewportRef.current?.buildKeepAhead(label);
  }, [activeSpecies.name, isOwner]);

  // Global keyboard shortcuts (Title Enter/Space, Pause Esc/P, Map M, Code C, Species R, Owner O, Flight F, HUD H, Mute U, Blocks 1-5)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if (e.code === 'Escape') {
        e.preventDefault();
        if (activeModal !== 'none') {
          setActiveModal('none');
          return;
        }
        if (gameState !== 'title') {
          setGameState((prev) => (prev === 'paused' ? 'playing' : 'paused'));
        }
        return;
      }

      if (gameState === 'title') {
        if (activeModal !== 'none') return;
        if (e.code === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          handleStartOrbit();
        } else if (e.code === 'KeyR') {
          e.preventDefault();
          setActiveModal('species');
        } else if (e.code === 'KeyO') {
          e.preventDefault();
          setActiveModal('owner');
        }
        return;
      }

      if (e.code === 'KeyP') {
        e.preventDefault();
        setActiveModal('none');
        setGameState((prev) => (prev === 'paused' ? 'playing' : 'paused'));
        return;
      }

      if (gameState !== 'playing') return;

      if (e.code === 'KeyM') {
        e.preventDefault();
        setActiveModal((prev) => (prev === 'map' ? 'none' : 'map'));
      } else if (e.code === 'KeyC') {
        e.preventDefault();
        setActiveModal((prev) => (prev === 'code' ? 'none' : 'code'));
      } else if (e.code === 'KeyR') {
        e.preventDefault();
        setActiveModal((prev) => (prev === 'species' ? 'none' : 'species'));
      } else if (e.code === 'KeyO') {
        e.preventDefault();
        setActiveModal((prev) => (prev === 'owner' ? 'none' : 'owner'));
      } else if (e.code === 'KeyF' && activeModal === 'none') {
        e.preventDefault();
        handleToggleFlight();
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
  }, [gameState, activeModal, handleStartOrbit, handleSelectBlock, handleToggleMute, handleToggleFlight]);

  return (
    <main className="relative w-full h-full overflow-hidden bg-[#040710]">
      <PlanetViewport
        ref={viewportRef}
        gameState={activeModal !== 'none' ? 'paused' : gameState}
        onTelemetry={setTelemetry}
        onActionFeedback={showFeedback}
      />

      {gameState === 'title' && (
        <TitleOverlay
          activeSpecies={activeSpecies}
          isOwner={isOwner}
          onStartOrbit={handleStartOrbit}
          onStartSurface={handleStartSurface}
          onOpenSpeciesCodex={() => setActiveModal('species')}
        />
      )}

      {gameState !== 'title' && (
        <PlanetHud
          telemetry={telemetry}
          activeSpecies={activeSpecies}
          isOwner={isOwner}
          flightEnabled={settings.flightEnabled && (isOwner || activeSpecies.canFly)}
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
          onBuildKeep={handleBuildKeep}
          onToggleFlight={handleToggleFlight}
          onSunAngleChange={handleSunAngleChange}
          onToggleClouds={handleToggleClouds}
          onOpenSpeciesCodex={() => setActiveModal('species')}
          onOpenOwnerConsole={() => setActiveModal('owner')}
          onOpenWorldMap={() => setActiveModal('map')}
          onOpenEngineCode={() => setActiveModal('code')}
          onToggleMute={handleToggleMute}
          onPause={() => {
            setActiveModal('none');
            setGameState('paused');
          }}
        />
      )}

      <SpeciesCodexModal
        open={activeModal === 'species'}
        activeSpecies={activeSpecies}
        accountEmail={settings.accountEmail}
        publicAllTiersUnlocked={settings.publicAllTiersUnlocked}
        onSelectSpecies={handleSelectSpecies}
        onOpenOwnerConsole={() => setActiveModal('owner')}
        onClose={() => setActiveModal('none')}
      />

      <OwnerPanelModal
        open={activeModal === 'owner'}
        accountEmail={settings.accountEmail}
        activeSpecies={activeSpecies}
        flightEnabled={settings.flightEnabled}
        speedBoost={settings.speedBoost}
        gravityScale={settings.gravityScale}
        publicAllTiersUnlocked={settings.publicAllTiersUnlocked}
        onChangeAccountEmail={handleChangeAccountEmail}
        onToggleFlight={handleToggleFlight}
        onSetSpeedBoost={(mul) => {
          setSettings((prev) => ({ ...prev, speedBoost: mul }));
          showFeedback(`Owner traversal speed set to ${mul}×`);
        }}
        onSetGravityScale={(g) => setSettings((prev) => ({ ...prev, gravityScale: g }))}
        onTogglePublicAllTiers={() =>
          setSettings((prev) => ({
            ...prev,
            publicAllTiersUnlocked: !prev.publicAllTiersUnlocked,
          }))
        }
        onStampSovereignCitadel={handleBuildKeep}
        onTeleportNorthPole={() => {
          viewportRef.current?.teleportToUnitDir({ x: 0, y: 1, z: 0.0001 }, true);
          showFeedback('Teleported to North Pole (90° N)');
        }}
        onReturnCitadel={() => {
          setGameState('playing');
          viewportRef.current?.returnToStarterKeep();
        }}
        onOpenSpeciesCodex={() => setActiveModal('species')}
        onClose={() => setActiveModal('none')}
      />

      <WorldMapModal
        open={activeModal === 'map'}
        playerLatDeg={telemetry.latDeg}
        playerLonDeg={telemetry.lonDeg}
        castles={telemetry.castles}
        onClose={() => setActiveModal('none')}
        onTeleport={(dir, land) => {
          viewportRef.current?.teleportToUnitDir(dir, land);
          showFeedback(land ? 'Dropped onto walkable surface' : 'Reoriented orbital view');
        }}
      />

      <EngineCodeModal
        open={activeModal === 'code'}
        telemetry={telemetry}
        onClose={() => setActiveModal('none')}
      />

      <PauseModal
        open={gameState === 'paused' && activeModal === 'none'}
        telemetry={telemetry}
        onResume={() => setGameState('playing')}
        onReturnToCitadel={() => {
          setGameState('playing');
          viewportRef.current?.returnToStarterKeep();
        }}
        onReturnTitle={() => {
          setActiveModal('none');
          setGameState('title');
          viewportRef.current?.flyToPreset('orbit');
        }}
      />
    </main>
  );
}
