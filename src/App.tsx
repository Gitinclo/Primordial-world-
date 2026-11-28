import { useCallback, useEffect, useRef, useState } from 'react';
import { DocsArchiveModal } from './components/DocsArchiveModal';
import { EngineCodeModal } from './components/EngineCodeModal';
import { OwnerPanelModal } from './components/OwnerPanelModal';
import { PauseModal } from './components/PauseModal';
import { PlanetHud } from './components/PlanetHud';
import { SpeciesCodexModal } from './components/SpeciesCodexModal';
import { TitleOverlay } from './components/TitleOverlay';
import { WorldMapModal } from './components/WorldMapModal';
import {
  CYCLE_OF_HANDS_MODES,
  getCycleOfHandsMeta,
  type CycleOfHandsMode,
} from './data/anantakoshaLore';
import {
  canAccessSpecies,
  getSpeciesByRank,
  isRealmOwner,
  OWNER_EMAIL,
  type SpeciesEntry,
} from './data/speciesCatalog';
import { Biome } from './planet/earthTerrain';
import { BlockId } from './planet/voxelWorld';
import { getAvatarTheme, type AvatarAuraTheme } from './scene/ownerAvatar3d';
import {
  PlanetViewport,
  type AltitudePreset,
  type AvatarCameraView,
  type CameraMode,
  type PlanetTelemetry,
  type PlanetViewportHandle,
} from './scene/PlanetViewport';
import { soundFx } from './scene/soundEffects';

type AppState = 'title' | 'playing' | 'paused';
type ActiveModal = 'none' | 'map' | 'code' | 'species' | 'owner' | 'docs';

const STORAGE_KEY = 'voxel_realms_owner_state_v4';

interface PersistedRealmSettings {
  accountEmail: string;
  speciesRank: number;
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
}

const VALID_CYCLE_MODES = new Set<CycleOfHandsMode>(CYCLE_OF_HANDS_MODES.map((m) => m.id));

function loadPersistedSettings(): PersistedRealmSettings {
  const defaults: PersistedRealmSettings = {
    accountEmail: OWNER_EMAIL,
    speciesRank: 1, // Outer Gods unlocked immediately for creatergame31@gmail.com Owner
    avatarTheme: 'omniverse', // 100-Arm Anantakosha Infinite Omniverse Deity
    avatarScale: 1,
    avatarCameraView: 'third',
    cycleMode: 'equilibrium',
    orbitalDeityVisible: true,
    astralSky: false,
    flightEnabled: true,
    speedBoost: 10,
    gravityScale: 1.0,
    publicAllTiersUnlocked: false,
  };
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<PersistedRealmSettings>;
    const theme: AvatarAuraTheme =
      parsed.avatarTheme === 'radiant' || parsed.avatarTheme === 'starfield' || parsed.avatarTheme === 'omniverse'
        ? parsed.avatarTheme
        : 'omniverse';
    const view: AvatarCameraView =
      parsed.avatarCameraView === 'showcase' || parsed.avatarCameraView === 'first'
        ? parsed.avatarCameraView
        : 'third';
    const cycle: CycleOfHandsMode =
      parsed.cycleMode && VALID_CYCLE_MODES.has(parsed.cycleMode) ? parsed.cycleMode : 'equilibrium';
    return {
      accountEmail: typeof parsed.accountEmail === 'string' && parsed.accountEmail.trim() ? parsed.accountEmail : OWNER_EMAIL,
      speciesRank: typeof parsed.speciesRank === 'number' ? Math.max(1, Math.min(100, Math.floor(parsed.speciesRank))) : 1,
      avatarTheme: theme,
      avatarScale: typeof parsed.avatarScale === 'number' ? Math.max(0.5, Math.min(80, parsed.avatarScale)) : 1,
      avatarCameraView: view,
      cycleMode: cycle,
      orbitalDeityVisible: typeof parsed.orbitalDeityVisible === 'boolean' ? parsed.orbitalDeityVisible : true,
      astralSky: Boolean(parsed.astralSky),
      flightEnabled: typeof parsed.flightEnabled === 'boolean' ? parsed.flightEnabled : true,
      speedBoost: typeof parsed.speedBoost === 'number' ? parsed.speedBoost : 10,
      gravityScale: typeof parsed.gravityScale === 'number' ? Math.max(0, Math.min(2, parsed.gravityScale)) : 1.0,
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
  const activeAvatarThemeObj = getAvatarTheme(settings.avatarTheme);

  // Persist owner/species/avatar settings across reloads
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage quota / sandbox restrictions
    }
  }, [settings]);

  // Push species physics, reach, ghost accent & 3D Owner Avatar config into 3D viewport
  useEffect(() => {
    const canFlyNow = settings.flightEnabled && (isOwner || activeSpecies.canFly);
    const ownerMul = isOwner ? settings.speedBoost : 1;
    viewportRef.current?.setMotionProfile({
      speedMultiplier: activeSpecies.speedMultiplier * ownerMul,
      jumpMultiplier: activeSpecies.jumpMultiplier,
      flightEnabled: canFlyNow,
      gravityScale: isOwner ? settings.gravityScale : 1.0,
    });
    viewportRef.current?.setReachMeters(
      isOwner ? Math.max(activeSpecies.reachMeters, Math.min(80, 6 * settings.avatarScale)) : activeSpecies.reachMeters,
    );
    viewportRef.current?.setGhostAccentHex(activeSpecies.accentHex);
    viewportRef.current?.setAvatarConfig({
      visible: true,
      theme: settings.avatarTheme,
      scale: isOwner ? settings.avatarScale : 1,
      cameraView: settings.avatarCameraView,
      cycleMode: settings.cycleMode,
      orbitalDeityVisible: isOwner && settings.orbitalDeityVisible,
      astralSky: isOwner && settings.astralSky,
    });
  }, [
    activeSpecies,
    isOwner,
    settings.flightEnabled,
    settings.speedBoost,
    settings.gravityScale,
    settings.avatarTheme,
    settings.avatarScale,
    settings.avatarCameraView,
    settings.cycleMode,
    settings.orbitalDeityVisible,
    settings.astralSky,
  ]);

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
          : 81;
        return {
          ...prev,
          accountEmail: email,
          speciesRank: keepRank,
          flightEnabled: nextIsOwner ? prev.flightEnabled : false,
          speedBoost: nextIsOwner ? prev.speedBoost : 1,
          gravityScale: nextIsOwner ? prev.gravityScale : 1.0,
          avatarScale: nextIsOwner ? prev.avatarScale : 1,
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

  const handleCycleAvatarView = useCallback(() => {
    setSettings((prev) => {
      const next: AvatarCameraView =
        prev.avatarCameraView === 'third'
          ? 'showcase'
          : prev.avatarCameraView === 'showcase'
            ? 'first'
            : 'third';
      const label =
        next === 'third'
          ? '3rd-Person Cosmic Avatar View'
          : next === 'showcase'
            ? 'Front Sovereign Avatar Showcase'
            : '1st-Person Builder View';
      showFeedback(label);
      return { ...prev, avatarCameraView: next };
    });
  }, [showFeedback]);

  const handleCycleHandsMode = useCallback(() => {
    setSettings((prev) => {
      const idx = CYCLE_OF_HANDS_MODES.findIndex((m) => m.id === prev.cycleMode);
      const nextMeta = CYCLE_OF_HANDS_MODES[(idx + 1) % CYCLE_OF_HANDS_MODES.length];
      showFeedback(`100 Arms · ${nextMeta.label}`);
      return { ...prev, cycleMode: nextMeta.id };
    });
  }, [showFeedback]);

  const handleInspectAvatarNow = useCallback(() => {
    document.body.dataset.state = 'playing';
    setGameState('playing');
    setSettings((prev) => ({ ...prev, avatarCameraView: 'showcase' }));
    if (telemetry.mode !== 'walk') {
      viewportRef.current?.returnToStarterKeep();
    }
    showFeedback(`Manifested The Anantakosha · 100-Arm Deity (${OWNER_EMAIL})`);
  }, [telemetry.mode, showFeedback]);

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

  const handleWeaveOmniverseCitadel = useCallback(() => {
    if (!isOwner) {
      showFeedback(`Omniverse Weaving requires Owner (${OWNER_EMAIL})`);
      return;
    }
    setSettings((prev) => ({ ...prev, cycleMode: 'weaving' }));
    viewportRef.current?.weaveOmniverseCitadel(`Anantakosha Omniverse Sanctum`);
  }, [isOwner, showFeedback]);

  const handleReclaimReality = useCallback(() => {
    if (!isOwner) {
      showFeedback(`Void Reclamation requires Owner (${OWNER_EMAIL})`);
      return;
    }
    setSettings((prev) => ({ ...prev, cycleMode: 'reclamation' }));
    viewportRef.current?.reclaimRealityAhead();
  }, [isOwner, showFeedback]);

  const handleToggleAstralSky = useCallback(() => {
    if (!isOwner) {
      showFeedback(`Aethel-Singularity Sky requires Owner (${OWNER_EMAIL})`);
      return;
    }
    setSettings((prev) => {
      const next = !prev.astralSky;
      showFeedback(
        next ? 'Aethel-Singularity Astral Sky manifested (deep cosmos)' : 'Planetary daylight atmosphere restored',
      );
      return { ...prev, astralSky: next };
    });
    viewportRef.current?.triggerOmniversePulse('ascension');
    soundFx.playModeShift();
  }, [isOwner, showFeedback]);

  const handleToggleOrbitalDeity = useCallback(() => {
    setSettings((prev) => {
      const next = !prev.orbitalDeityVisible;
      showFeedback(next ? 'Galactic Orbital Anantakosha manifested' : 'Galactic Orbital Deity veiled');
      return { ...prev, orbitalDeityVisible: next };
    });
  }, [showFeedback]);

  // Global keyboard shortcuts (Title Enter/Space, Pause Esc/P, Map M, Code C, Species R, Owner O, Flight F, View V, HUD H, Mute U, Blocks 1-5)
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
        } else if (e.code === 'KeyD') {
          e.preventDefault();
          setActiveModal('docs');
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
      } else if (e.code === 'KeyD' && e.shiftKey) {
        e.preventDefault();
        setActiveModal((prev) => (prev === 'docs' ? 'none' : 'docs'));
      } else if (e.code === 'KeyR') {
        e.preventDefault();
        setActiveModal((prev) => (prev === 'species' ? 'none' : 'species'));
      } else if (e.code === 'KeyO') {
        e.preventDefault();
        setActiveModal((prev) => (prev === 'owner' ? 'none' : 'owner'));
      } else if (e.code === 'KeyF' && activeModal === 'none') {
        e.preventDefault();
        handleToggleFlight();
      } else if (e.code === 'KeyV' && activeModal === 'none') {
        e.preventDefault();
        handleCycleAvatarView();
      } else if (e.code === 'KeyX' && activeModal === 'none') {
        e.preventDefault();
        handleCycleHandsMode();
      } else if (e.code === 'KeyG' && activeModal === 'none') {
        e.preventDefault();
        handleWeaveOmniverseCitadel();
      } else if (e.code === 'KeyK' && activeModal === 'none') {
        e.preventDefault();
        handleReclaimReality();
      } else if (e.code === 'KeyN' && activeModal === 'none') {
        e.preventDefault();
        handleToggleAstralSky();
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
  }, [
    gameState,
    activeModal,
    handleStartOrbit,
    handleSelectBlock,
    handleToggleMute,
    handleToggleFlight,
    handleCycleAvatarView,
    handleCycleHandsMode,
    handleWeaveOmniverseCitadel,
    handleReclaimReality,
    handleToggleAstralSky,
  ]);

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
          onManifestDeity={handleInspectAvatarNow}
          onOpenSpeciesCodex={() => setActiveModal('species')}
        />
      )}

      {gameState !== 'title' && (
        <PlanetHud
          telemetry={telemetry}
          activeSpecies={activeSpecies}
          isOwner={isOwner}
          avatarThumbUrl={activeAvatarThemeObj.imageUrl}
          avatarCameraView={settings.avatarCameraView}
          cycleMode={settings.cycleMode}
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
          onCycleAvatarView={handleCycleAvatarView}
          onSunAngleChange={handleSunAngleChange}
          onToggleClouds={handleToggleClouds}
          onOpenSpeciesCodex={() => setActiveModal('species')}
          onOpenOwnerConsole={() => setActiveModal('owner')}
          onOpenWorldMap={() => setActiveModal('map')}
          onOpenDocsArchive={() => setActiveModal('docs')}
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
        avatarTheme={settings.avatarTheme}
        avatarScale={settings.avatarScale}
        avatarCameraView={settings.avatarCameraView}
        cycleMode={settings.cycleMode}
        orbitalDeityVisible={settings.orbitalDeityVisible}
        astralSky={settings.astralSky}
        flightEnabled={settings.flightEnabled}
        speedBoost={settings.speedBoost}
        gravityScale={settings.gravityScale}
        publicAllTiersUnlocked={settings.publicAllTiersUnlocked}
        onChangeAccountEmail={handleChangeAccountEmail}
        onSetAvatarTheme={(theme) => {
          setSettings((prev) => ({ ...prev, avatarTheme: theme }));
          showFeedback(`Avatar aura switched to ${getAvatarTheme(theme).label}`);
        }}
        onSetAvatarScale={(scale) => {
          setSettings((prev) => ({ ...prev, avatarScale: scale }));
          showFeedback(`Anantakosha manifestation scale set to ${scale}×`);
        }}
        onSetAvatarCameraView={(view) =>
          setSettings((prev) => ({ ...prev, avatarCameraView: view }))
        }
        onSetCycleMode={(mode) => {
          setSettings((prev) => ({ ...prev, cycleMode: mode }));
          showFeedback(`100 Arms · ${getCycleOfHandsMeta(mode).label}`);
        }}
        onToggleOrbitalDeity={handleToggleOrbitalDeity}
        onToggleAstralSky={handleToggleAstralSky}
        onWeaveOmniverseCitadel={handleWeaveOmniverseCitadel}
        onReclaimReality={handleReclaimReality}
        onInspectAvatarNow={handleInspectAvatarNow}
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

      <DocsArchiveModal
        open={activeModal === 'docs'}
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
