import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import { MobileControls } from './components/MobileControls';
import { getDefaultGraphicsQuality, isTouchOrMobileViewport } from './game/graphicsConfig';
import {
  DialogueModal,
  GameOverModal,
  InventoryModal,
  JournalModal,
  PauseSettingsModal,
  PuzzleModal,
} from './components/Overlays';
import { TitleScreen } from './components/TitleScreen';
import { AmanarEngine } from './game/engine';
import {
  createInitialPuzzleProgress,
  createInitialStoryFlags,
  NPC_DIALOGUES,
  WORLD_CLUES,
} from './game/puzzleLogic';
import { SECRET_SHRINES, SUPPLY_CHESTS, TRAIL_BRAZIERS } from './game/questSystem';
import { createInitialInventory } from './game/survivalLogic';
import {
  DialogueNode,
  GameOutcome,
  GamePhase,
  GameSettings,
  HudSnapshot,
  InventoryItem,
  PuzzleId,
  PuzzleProgress,
  StoryFlags,
} from './game/types';

const INITIAL_HUD: HudSnapshot = {
  phase: 'title',
  outcome: 'none',
  endingType: 'none',
  biome: 'village',
  biomeTitle: 'القرية الجبلية المهجورة',
  biomeAmazigh: 'تيزي ن إغرم',
  weatherLabel: 'غسق الأطلس المقمر',
  weatherVisibility: 1.0,
  windStrength: 0.5,
  altitudeMeters: 1728,
  health: 100,
  maxHealth: 100,
  stamina: 100,
  maxStamina: 100,
  temperature: 36.8,
  battery: 100,
  pulseCooldown: 0,
  pulseMaxCooldown: 7.5,
  inSafeZone: true,
  fogExposure: 0,
  dread: 0,
  crouching: false,
  sprinting: false,
  isClimbing: false,
  equipped: 'lantern',
  lanternOn: true,
  maskOn: false,
  flashlightOn: false,
  detectorOn: false,
  amuletEquipped: false,
  unlockedEquipment: ['lantern', 'pulse', 'fog_mask', 'detector', 'flashlight', 'amulet'],
  playerX: 0,
  playerZ: 46,
  playerYaw: Math.PI,
  objectiveTitle: 'تحدّث إلى تسليت في تيزي ن إغرم',
  objectiveDetail: 'اتّبع دخان الموقد الدافئ نحو ساحة القرية واضغط E للتحدّث، أو استكشف منازل القرية.',
  sealsSolved: 0,
  sealsTotal: 7,
  cluesFound: 0,
  cluesTotal: WORLD_CLUES.length,
  shrinesFound: 0,
  shrinesTotal: SECRET_SHRINES.length,
  braziersLit: 0,
  braziersTotal: TRAIL_BRAZIERS.length,
  chestsOpened: 0,
  chestsTotal: SUPPLY_CHESTS.length,
  regionsVisited: 1,
  elapsedSeconds: 0,
  damageFlash: 0,
  nearestInteractable: null,
  climbPrompt: null,
  cinematicCaption: null,
  detectorPingStrength: 0,
  detectorTargetAngle: null,
  nearbyThreatLevel: 0,
  nearbyThreatName: null,
  creatureRadar: [],
  noticeText: null,
  activeInteriorName: null,
  timeOfDayText: '21:48',
  lightingPhaseLabel: 'ليل مقمر',
  worldEventLabel: null,
};

const INITIAL_SETTINGS: GameSettings = {
  graphicsQuality: getDefaultGraphicsQuality(),
  lightingCycle: 'dynamic',
  masterVolume: 0.75,
  musicVolume: 0.55,
  sfxVolume: 0.8,
  mouseSensitivity: 1.0,
  invertY: false,
  muted: false,
};

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<AmanarEngine | null>(null);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [phase, setPhase] = useState<GamePhase>('title');
  const [outcome, setOutcome] = useState<GameOutcome>('none');
  const [hasSave, setHasSave] = useState(false);
  const [settings, setSettings] = useState<GameSettings>(INITIAL_SETTINGS);
  const [inventory, setInventory] = useState<InventoryItem[]>(createInitialInventory);
  const [puzzles, setPuzzles] = useState<PuzzleProgress>(createInitialPuzzleProgress);
  const [story, setStory] = useState<StoryFlags>(createInitialStoryFlags);

  // Active overlay state
  const [activeNpc, setActiveNpc] = useState<'taslit' | 'aksel' | 'guardian' | 'idir' | null>(null);
  const [dialogueNodeId, setDialogueNodeId] = useState<string>('start');
  const [activePuzzle, setActivePuzzle] = useState<PuzzleId | null>(null);
  const [inventoryOpen, setInventoryOpen] = useState(false);
  const [journalOpen, setJournalOpen] = useState(false);
  const [titleSettingsOpen, setTitleSettingsOpen] = useState(false);
  const [isTouchUi, setIsTouchUi] = useState<boolean>(() => isTouchOrMobileViewport());

  useEffect(() => {
    const onFirstTouch = () => setIsTouchUi(true);
    window.addEventListener('touchstart', onFirstTouch, { passive: true, once: true });
    return () => window.removeEventListener('touchstart', onFirstTouch);
  }, []);

  const closeAllSubModals = useCallback(() => {
    setActiveNpc(null);
    setActivePuzzle(null);
    setInventoryOpen(false);
    setJournalOpen(false);
    engineRef.current?.setModalOpen(false);
  }, []);

  const isAnyModalOpen =
    titleSettingsOpen ||
    Boolean(activeNpc) ||
    Boolean(activePuzzle) ||
    inventoryOpen ||
    journalOpen ||
    phase === 'paused' ||
    phase === 'gameover';

  // Trap keyboard Tab focus inside the active dialog and restore focus on close
  useEffect(() => {
    if (!isAnyModalOpen) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const selector =
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

    const getActiveDialog = () => {
      const dialogs = document.querySelectorAll<HTMLElement>('[role="dialog"]');
      return dialogs.length > 0 ? dialogs[dialogs.length - 1] : null;
    };

    const rafId = requestAnimationFrame(() => {
      const dialog = getActiveDialog();
      if (!dialog) return;
      const focusables = Array.from(dialog.querySelectorAll<HTMLElement>(selector));
      if (focusables.length > 0 && !dialog.contains(document.activeElement)) {
        focusables[0].focus();
      }
    });

    const onTabKey = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return;
      const dialog = getActiveDialog();
      if (!dialog) return;
      const focusables = Array.from(dialog.querySelectorAll<HTMLElement>(selector));
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement as HTMLElement | null;
      if (e.shiftKey) {
        if (!active || active === first || !dialog.contains(active)) {
          e.preventDefault();
          last.focus();
        }
      } else if (!active || active === last || !dialog.contains(active)) {
        e.preventDefault();
        first.focus();
      }
    };

    window.addEventListener('keydown', onTabKey);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onTabKey);
      if (previouslyFocused && previouslyFocused.isConnected) {
        previouslyFocused.focus();
      }
    };
  }, [isAnyModalOpen, activeNpc, activePuzzle, inventoryOpen, journalOpen, titleSettingsOpen, phase]);

  // Ensure any open sub-modal dismisses cleanly whenever a 3D cinematic takes over
  useEffect(() => {
    if (hud.cinematicCaption) {
      setActiveNpc(null);
      setActivePuzzle(null);
      setInventoryOpen(false);
      setJournalOpen(false);
    }
  }, [hud.cinematicCaption]);

  // Mount Three.js engine once in isolated container
  useEffect(() => {
    if (!mountRef.current) return;
    document.body.dataset.state = 'title';

    const engine = new AmanarEngine(mountRef.current, {
      onHudUpdate: (snap) => setHud(snap),
      onOpenDialogue: (npcId) => {
        setActiveNpc(npcId);
        setDialogueNodeId('start');
      },
      onOpenPuzzle: (pid) => setActivePuzzle(pid),
      onInventoryChange: (items) => setInventory(items),
      onPuzzlesChange: (p) => setPuzzles(p),
      onStoryChange: (s) => setStory(s),
      onPhaseChange: (nextPhase, nextOutcome) => {
        setPhase(nextPhase);
        setOutcome(nextOutcome);
      },
      onHasSaveChange: (exists) => setHasSave(exists),
    });
    engineRef.current = engine;

    // Support ?autostart=1 (& optional spawn=home|lake|waterfall|snow|shrine, time=HH.H)
    const params = new URLSearchParams(window.location.search);
    const timeParam = params.get('time');
    if (timeParam !== null && !Number.isNaN(parseFloat(timeParam))) {
      engine.setTimeOfDay(parseFloat(timeParam));
    }
    if (params.get('autostart') === '1') {
      const spawnParam = params.get('spawn');
      const spawnMode =
        spawnParam === 'home'
          ? 'home'
          : spawnParam === 'lake'
            ? 'lake'
            : spawnParam === 'waterfall'
              ? 'waterfall'
              : spawnParam === 'snow'
                ? 'snow'
                : spawnParam === 'shrine'
                  ? 'shrine'
                  : 'village';
      engine.startNewGame(spawnMode, false);
      if (params.get('flashlight') === '1') {
        engine.selectOrToggleEquipment('flashlight');
      }
    }

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Global UI hotkeys (Esc, P, I, J, M, Space-skip during cinematics)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable) &&
        e.code !== 'Escape'
      ) {
        return;
      }

      if (phase === 'playing' && hud.cinematicCaption) {
        if (e.code === 'Space' || e.code === 'Escape' || e.code === 'Enter') {
          e.preventDefault();
          engineRef.current?.skipCinematic();
        }
        return;
      }

      if (e.code === 'KeyM' && phase === 'playing') {
        setSettings((prev) => {
          const next = { ...prev, muted: !prev.muted };
          engineRef.current?.updateSettings(next);
          return next;
        });
        return;
      }

      if (e.code === 'KeyI' && phase === 'playing' && !activeNpc && !activePuzzle) {
        e.preventDefault();
        setJournalOpen(false);
        setInventoryOpen((prev) => {
          const next = !prev;
          engineRef.current?.setModalOpen(next);
          return next;
        });
        return;
      }

      if (e.code === 'KeyJ' && phase === 'playing' && !activeNpc && !activePuzzle) {
        e.preventDefault();
        setInventoryOpen(false);
        setJournalOpen((prev) => {
          const next = !prev;
          engineRef.current?.setModalOpen(next);
          return next;
        });
        return;
      }

      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (titleSettingsOpen) {
          setTitleSettingsOpen(false);
          engineRef.current?.setModalOpen(false);
          return;
        }
        if (activeNpc || activePuzzle || inventoryOpen || journalOpen) {
          closeAllSubModals();
          return;
        }
        if (phase === 'playing') {
          engineRef.current?.setPhase('paused');
        } else if (phase === 'paused') {
          engineRef.current?.setPhase('playing');
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    phase,
    hud.cinematicCaption,
    activeNpc,
    activePuzzle,
    inventoryOpen,
    journalOpen,
    titleSettingsOpen,
    closeAllSubModals,
  ]);

  const handleUpdateSettings = (next: GameSettings) => {
    setSettings(next);
    engineRef.current?.updateSettings(next);
  };

  const currentDialogueNode: DialogueNode | null =
    activeNpc ? NPC_DIALOGUES[activeNpc][dialogueNodeId] ?? null : null;

  const handleDialogueChoice = (choiceIdx: number) => {
    if (!currentDialogueNode) return;
    const ch = currentDialogueNode.choices[choiceIdx];
    if (!ch) return;
    if (ch.grantItem || ch.setFlag) {
      engineRef.current?.grantDialogueReward(ch.grantItem, ch.setFlag);
    }
    if (ch.nextId) {
      setDialogueNodeId(ch.nextId);
    } else {
      closeAllSubModals();
    }
  };

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#0b0d10]">
      {/* Dedicated isolated WebGL canvas container (never torn down by React HUD updates) */}
      <div ref={mountRef} className="fixed inset-0 w-full h-full" />

      {/* TITLE SCREEN */}
      {phase === 'title' && !titleSettingsOpen && (
        <TitleScreen
          hasSave={hasSave}
          onNewGame={() => engineRef.current?.startNewGame('village', true)}
          onContinue={() => engineRef.current?.loadSavedGame()}
          onOpenSettings={() => {
            setTitleSettingsOpen(true);
            engineRef.current?.setModalOpen(true);
          }}
        />
      )}

      {/* TITLE SETTINGS MODAL */}
      {phase === 'title' && titleSettingsOpen && (
        <PauseSettingsModal
          mode="title_settings"
          settings={settings}
          onUpdateSettings={handleUpdateSettings}
          onResume={() => {
            setTitleSettingsOpen(false);
            engineRef.current?.setModalOpen(false);
          }}
          onSave={() => {}}
          onRestart={() => {}}
          onReturnTitle={() => {
            setTitleSettingsOpen(false);
            engineRef.current?.setModalOpen(false);
          }}
        />
      )}

      {/* PLAYING HUD */}
      {phase === 'playing' && (
        <GameHud
          hud={hud}
          muted={settings.muted}
          onSelectEquipment={(id) => engineRef.current?.selectOrToggleEquipment(id)}
          onTriggerPulse={() => engineRef.current?.triggerDefensivePulse()}
          onInteract={() => engineRef.current?.interactNearest()}
          onClimb={() => engineRef.current?.tryStartClimb()}
          onSkipCinematic={() => engineRef.current?.skipCinematic()}
          onOpenInventory={() => {
            setJournalOpen(false);
            setInventoryOpen(true);
            engineRef.current?.setModalOpen(true);
          }}
          onOpenJournal={() => {
            setInventoryOpen(false);
            setJournalOpen(true);
            engineRef.current?.setModalOpen(true);
          }}
          onToggleMute={() =>
            handleUpdateSettings({ ...settings, muted: !settings.muted })
          }
          onPause={() => engineRef.current?.setPhase('paused')}
        />
      )}

      {/* MOBILE VIRTUAL TOUCH CONTROLS */}
      {phase === 'playing' && isTouchUi && !isAnyModalOpen && !hud.cinematicCaption && (
        <MobileControls
          hud={hud}
          onMove={(x, y) => engineRef.current?.setTouchMove(x, y)}
          onSprintChange={(active) => engineRef.current?.setTouchSprint(active)}
          onJump={() => engineRef.current?.triggerJump()}
          onCrouch={() => engineRef.current?.toggleCrouch()}
          onInteract={() => engineRef.current?.interactNearest()}
          onPulse={() => engineRef.current?.triggerDefensivePulse()}
        />
      )}

      {/* DIALOGUE OVERLAY */}
      {phase === 'playing' && currentDialogueNode && (
        <DialogueModal
          node={currentDialogueNode}
          onChoose={handleDialogueChoice}
          onClose={closeAllSubModals}
        />
      )}

      {/* PUZZLE OVERLAY */}
      {phase === 'playing' && activePuzzle && (
        <PuzzleModal
          puzzleId={activePuzzle}
          puzzles={puzzles}
          onUpdateMirrors={(idx) => engineRef.current?.rotateMirror(idx)}
          onUpdateSluices={(idx) => engineRef.current?.adjustSluice(idx)}
          onPressChime={(n) => engineRef.current?.strikeChime(n)}
          onListenWind={() => engineRef.current?.playWindChimeDemo()}
          onCycleTifinagh={(slot) => engineRef.current?.cycleTifinaghSlot(slot)}
          onSolveVillageDoor={() => {
            engineRef.current?.solveVillageDoor();
            closeAllSubModals();
          }}
          onActivateFinalSeal={() => engineRef.current?.activateFinalSeal()}
          onClose={closeAllSubModals}
        />
      )}

      {/* INVENTORY & FIELD CRAFTING OVERLAY */}
      {phase === 'playing' && inventoryOpen && (
        <InventoryModal
          inventory={inventory}
          onUseItem={(id) => engineRef.current?.useConsumable(id)}
          onCraft={(recipeId) => engineRef.current?.craftItem(recipeId)}
          onClose={closeAllSubModals}
        />
      )}

      {/* JOURNAL, INTERACTIVE WORLD MAP, QUESTS & BESTIARY OVERLAY */}
      {phase === 'playing' && journalOpen && (
        <JournalModal
          story={story}
          puzzles={puzzles}
          hud={hud}
          onFastTravelHearth={(x, z, name) => {
            engineRef.current?.fastTravelToHearth(x, z, name);
            closeAllSubModals();
          }}
          onClose={closeAllSubModals}
        />
      )}

      {/* PAUSE MODAL */}
      {phase === 'paused' && (
        <PauseSettingsModal
          mode="paused"
          settings={settings}
          hud={hud}
          onUpdateSettings={handleUpdateSettings}
          onResume={() => engineRef.current?.setPhase('playing')}
          onSave={() => engineRef.current?.saveGame(false)}
          onRestart={() => engineRef.current?.startNewGame('village', false)}
          onReturnTitle={() => {
            closeAllSubModals();
            engineRef.current?.setPhase('title', 'none');
          }}
        />
      )}

      {/* GAME OVER / DUAL-ENDING VICTORY MODAL */}
      {phase === 'gameover' && (
        <GameOverModal
          outcome={outcome}
          snapshot={hud}
          onRestart={() => engineRef.current?.startNewGame('village', false)}
          onReturnTitle={() => {
            closeAllSubModals();
            engineRef.current?.setPhase('title', 'none');
          }}
        />
      )}
    </main>
  );
}
