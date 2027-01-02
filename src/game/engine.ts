import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  applyDefensivePulse,
  computeStealthStatus,
  createInitialCreatures,
  stepCreatures,
  computePackAlertPropagation,
} from './creatureAI';
import {
  advanceTimeOfDay,
  DynamicLightSample,
  evaluateDynamicLighting,
  evaluateLanternFlicker,
  computeHearthWarmthGlow,
  evaluateFlashlightStress,
  evaluateLanternFogHalo,
  LIGHTING_MODE_TARGET_HOURS,
  stepStormLightning,
  computeWeatherParticleScale,
  StormLightningState,
  computeMoonbeamMistGlint,
  computeAlpenglowRimTint,
  computeBrazierFlickerColor,
} from './dynamicLighting';
import { computeFootprintSinkOffset } from './ayyurCharacter';
import {
  animateNpcRig,
  animatePlayerRig,
  buildCreatureRig,
  buildNpcRig,
  buildPlayerRig,
  CreatureRig,
  NpcRig,
  PlayerRig,
  syncCreatureRig,
} from './entities3d';
import {
  computeWeatherVisibilityFactor,
  computeDynamicInstancedCount,
  createInitialWeatherState,
  getDefaultGraphicsQuality,
  isTouchOrMobileViewport,
  getWeatherDisplayName,
  GRAPHICS_PRESETS,
  GraphicsPresetConfig,
  stepWeatherState,
  WeatherState,
} from './graphicsConfig';
import { createWorldMaterials, WorldMaterialLibrary } from './materials';
import { computeLightningAfterimageGrade, computePulseChromaticAberration, computeSubterraneanFocusProfile, computeThermalVignetteTint, createPostProcessingPipeline, PostProcessingPipeline } from './postProcessing';
import { computeBiomeTransitionPreloadRadius, computeMemoryBudgetLodBias, computeSprintLodBias } from './streamingLod';
import { computeAuroraNightIntensity, computeBrazierFlameDynamics, computeLandmarkBeaconGlow, computeShrineResonancePulse, computeWaterfallMistDensity, computeWindBannerFlutter } from './worldLandmarks';
import {
  checkChimesSolved,
  checkMirrorsSolved,
  checkSluicesSolved,
  checkTifinaghSolved,
  CHIME_SOLUTION,
  countSolvedPuzzles,
  createInitialPuzzleProgress,
  createInitialStoryFlags,
  getActiveObjective,
  computeClueBeaconShimmer,
  WORLD_CLUES,
} from './puzzleLogic';
import { AmanarSoundEngine, computeEchoReverbWetness, computeFootstepWeatherModulation, computeCreatureHeartbeatMix, computeSubterraneanAcousticProfile, FootstepSurface } from './soundEngine';
import { FootstepVfxSystem } from './footstepVfx';
import {
  applyCreatureDamage,
  computePhysicalExhaustionState,
  computeSanctuaryRecoveryBonus,
  createInitialInventory,
  createInitialSurvivalState,
  deserializeSavePayload,
  SAVE_STORAGE_KEY,
  serializeSavePayload,
  stepSurvival,
  isLowBatteryWarning,
  LOW_BATTERY_RESET_THRESHOLD,
  computeHeartbeatInterval,
  computeFrostShiverIntensity,
  useInventoryConsumable,
} from './survivalLogic';
import {
  BIOME_CATALOG,
  clampCameraAgainstWallBoxes,
  ColliderCircle,
  computeSlopeMovement,
  computeSurfaceTraction,
  findActiveInteriorZone,
  getAltitudeMeters,
  getBiomeAt,
  computeBiomeTransitionBlend,
  computeSlopeMovementProfile,
  getTerrainSlope,
  getWaterDepthAt,
  groundHeightAt,
  hasLineOfSight2D,
  InteriorZone,
  isPointInSafeHearth,
  moveWithSubsteppedCollisions,
  WATER_LEVEL,
  computeSnowDriftDepth,
} from './terrainMath';
import {
  BiomeId,
  CinematicCaption,
  CreatureState,
  EquipmentId,
  GameOutcome,
  GamePhase,
  GameSettings,
  HudSnapshot,
  InteractableHint,
  InventoryItem,
  LightingCycleMode,
  PuzzleId,
  PuzzleProgress,
  SavePayload,
  ShrineId,
  StoryFlags,
  SurvivalState,
} from './types';
import {
  ClimbLedge,
  craftRecipe,
  computeDetectorReading,
  computeDetectorWeatherModulation,
  evaluateEnding,
  findNearestClimbLedge,
  SECRET_SHRINES,
  SUPPLY_CHESTS,
  TRAIL_BRAZIERS,
} from './questSystem';
import { CinematicDirector, computeCameraShakeEnvelope } from './cinematicDirector';
import { buildConnectedWorld, BuiltWorld, WorldInteractable } from './worldBuilder';

// Pre-allocated zero-GC scratch vectors
const _camDesired = new THREE.Vector3();
const _camLook = new THREE.Vector3();
const _fogColor = new THREE.Color();
const _targetFogColor = new THREE.Color();

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onOpenDialogue: (npcId: 'taslit' | 'aksel' | 'guardian' | 'idir') => void;
  onOpenPuzzle: (puzzleId: PuzzleId) => void;
  onInventoryChange: (items: InventoryItem[]) => void;
  onPuzzlesChange: (puzzles: PuzzleProgress) => void;
  onStoryChange: (story: StoryFlags) => void;
  onPhaseChange: (phase: GamePhase, outcome: GameOutcome) => void;
  onHasSaveChange: (hasSave: boolean) => void;
}

export class AmanarEngine {
  private container: HTMLElement;
  private cb: EngineCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private materials: WorldMaterialLibrary;
  private world: BuiltWorld;
  private playerRig: PlayerRig;
  private npcRigs: NpcRig[] = [];
  private creatureRigs: CreatureRig[] = [];
  private keyLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;
  private worldLightPool: THREE.PointLight[] = [];
  private worldPoolSmoothIntensity: number[] = [0, 0, 0];
  private fog: THREE.FogExp2;
  private sound = new AmanarSoundEngine();
  private footstepVfx = new FootstepVfxSystem();
  private activeCircleColliders: ColliderCircle[] = [];
  private postProcessing: PostProcessingPipeline | null = null;
  private contextLost = false;
  private weather: WeatherState = createInitialWeatherState();
  private timeOfDay = 21.8; // Starts at moonlit Atlas dusk/night and advances smoothly
  private lightning: StormLightningState = { flash: 0, cooldown: 9.0 };
  private latestLightSample: DynamicLightSample;
  private activePreset: GraphicsPresetConfig = GRAPHICS_PRESETS.medium;
  private currentSpeed = 0;
  private walkBobPhase = 0;

  // Simulation state
  private phase: GamePhase = 'title';
  private outcome: GameOutcome = 'none';
  private modalOpen = false;
  private settings: GameSettings = {
    graphicsQuality: getDefaultGraphicsQuality(),
    lightingCycle: 'dynamic',
    masterVolume: 0.75,
    musicVolume: 0.55,
    sfxVolume: 0.8,
    mouseSensitivity: 1.0,
    invertY: false,
    muted: false,
  };

  private playerX = 0;
  private playerY = 2.0;
  private playerZ = 46;
  private playerVelX = 0;
  private playerVelZ = 0;
  private playerVy = 0;
  private playerYaw = Math.PI; // Facing North toward village arch & Kasbah watchtower
  private camYaw = Math.PI;
  private camPitch = 0.24;
  private isGrounded = true;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private crouching = false;
  private stepDistAccum = 0;
  private lastGaitPhase = -1;
  private fallbackFootSide: -1 | 1 = 1;
  private playerTurnVelocity = 0;
  private currentUphillGrade = 0;
  private activeInterior: InteriorZone | null = null;
  private indoorBlend = 0;
  private inspectCamMode: 'front' | 'back' | 'closeup' | null = null;

  private survival: SurvivalState = createInitialSurvivalState();
  private inventory: InventoryItem[] = createInitialInventory();
  private puzzles: PuzzleProgress = createInitialPuzzleProgress();
  private story: StoryFlags = createInitialStoryFlags();
  private creatures: CreatureState[] = createInitialCreatures();

  private elapsedSeconds = 0;
  private hitstopTimer = 0;
  private trauma = 0;
  private damageFlash = 0;
  private pulseVisualTimer = 0;
  private interactAnimTimer = 0;
  private pulseCastTimer = 0;
  private detectorPingTimer = 0;
  private breathTimer = 0;
  private lowBatteryWarned = false;
  private heartbeatTimer = 0;
  private frostShiverTimer = 0;
  private noticeText: string | null = null;
  private noticeTimer = 0;
  private nearestInteractable: WorldInteractable | null = null;
  private nearestClimbLedge: ClimbLedge | null = null;
  private activeClimb: {
    ledge: ClimbLedge;
    startX: number;
    startY: number;
    startZ: number;
    elapsed: number;
    duration: number;
  } | null = null;
  private cinematics = new CinematicDirector();
  private activeCinematicCaption: CinematicCaption | null = null;
  private worldEventTimer = 26;
  private worldEventLabel: string | null = null;
  private worldEventDisplayTimer = 0;

  // Input state
  private readonly isMobileDevice: boolean;
  private keys = new Set<string>();
  private touchMoveX = 0;
  private touchMoveY = 0;
  private touchSprint = false;
  private draggingLook = false;
  private lookPointerId: number | null = null;
  private lastPointerX = 0;
  private lastPointerY = 0;

  // Loop & throttling
  private frameId = 0;
  private disposed = false;
  private lastFrameTime = performance.now();
  private avgFrameMs = 16.6;
  private perfAutoDowngraded = false;
  private slowFrameSeconds = 0;
  private lastNearestFireDist = Number.POSITIVE_INFINITY;
  private lastSanctuaryRadius = 5.8;
  private lastSlopeStaminaMult = 1.0;
  private hudEmitAccum = 0;
  private resizeObserver: ResizeObserver | null = null;

  constructor(container: HTMLElement, cb: EngineCallbacks) {
    this.container = container;
    this.cb = cb;

    // 1. Software-WebGL probe (read from GPU string, never UA)
    this.isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    // 2. Renderer configuration (modern ACES Filmic + SRGB pipeline)
    this.isMobileDevice = isTouchOrMobileViewport();
    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 240);
    if (this.isSoftwareGl) {
      this.settings = { ...this.settings, graphicsQuality: 'low' };
    }
    this.activePreset = GRAPHICS_PRESETS[this.settings.graphicsQuality];
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl && !this.isMobileDevice && !this.activePreset.enablePostProcessing,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(width, height);
    const prCap = this.isMobileDevice
      ? Math.min(this.activePreset.pixelRatioCap, 1.0)
      : this.activePreset.pixelRatioCap;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, prCap)
    );
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && this.activePreset.shadowMapEnabled;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';
    this.renderer.domElement.style.userSelect = 'none';
    this.renderer.domElement.setAttribute('data-testid', 'amanar-canvas');
    container.appendChild(this.renderer.domElement);

    // 3. Scene, RoomEnvironment IBL, Warm/Cool 3-Point Lighting, Horizon Fog
    this.scene = new THREE.Scene();
    const initialBg = BIOME_CATALOG.village.fogColorHex;
    this.scene.background = new THREE.Color(initialBg);
    this.fog = new THREE.FogExp2(initialBg, BIOME_CATALOG.village.fogDensity);
    this.scene.fog = this.fog;

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.scene.environment = pmrem.fromScene(roomEnv, 0.04).texture;
    roomEnv.dispose();
    pmrem.dispose();

    this.hemiLight = new THREE.HemisphereLight(0x3a5278, 0x120f0c, 0.46);
    this.scene.add(this.hemiLight);

    // Cool silver-blue Middle Atlas moonlight contrasting sharply against warm hearth & lantern pools
    this.keyLight = new THREE.DirectionalLight(0x9ab8e0, 0.9);
    this.keyLight.position.set(-28, 46, -42);
    this.keyLight.castShadow = !this.isSoftwareGl && this.activePreset.shadowMapEnabled;
    this.keyLight.shadow.mapSize.set(
      this.activePreset.shadowMapSize,
      this.activePreset.shadowMapSize
    );
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 148;
    const d = this.activePreset.shadowFrustum;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.00045;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight, this.keyLight.target);

    this.rimLight = new THREE.DirectionalLight(0xd99b5b, 0.28);
    this.rimLight.position.set(36, 18, 40);
    this.scene.add(this.rimLight);

    this.latestLightSample = evaluateDynamicLighting({
      timeOfDay: this.timeOfDay,
      biome: 'village',
      weatherCondition: this.weather.condition,
      indoorBlend: 0,
      lightningFlash: 0,
      pulseFlash: 0,
    });

    // 4. Camera & Balanced GPU Post-Processing Pipeline
    this.camera = new THREE.PerspectiveCamera(58, width / height, 0.15, this.activePreset.cameraFar);
    this.camera.position.set(13, 10.5, 51);
    this.camera.lookAt(-5, 4.8, 25);

    // Fixed 3-slot world PointLight pool (keeps GPU shader NUM_POINT_LIGHTS low for fast compile & zero TDR timeouts)
    for (let i = 0; i < 3; i++) {
      const pl = new THREE.PointLight(0xff8429, 0, 26, 1.45);
      pl.visible = false;
      this.scene.add(pl);
      this.worldLightPool.push(pl);
    }

    if (!this.isSoftwareGl && (!this.isMobileDevice || this.activePreset.enablePostProcessing)) {
      try {
        this.postProcessing = createPostProcessingPipeline(
          this.renderer,
          this.scene,
          this.camera,
          width,
          height,
          this.activePreset
        );
      } catch {
        this.postProcessing = null;
      }
    }

    // Read-only renderer telemetry accessor for automated graphics profiling (no UI impact)
    (window as unknown as Record<string, unknown>).__amanarPerf = () => ({
      calls: this.renderer.info.render.calls,
      triangles: this.renderer.info.render.triangles,
      points: this.renderer.info.render.points,
      geometries: this.renderer.info.memory.geometries,
      textures: this.renderer.info.memory.textures,
      preset: this.settings.graphicsQuality,
      isSoftwareGl: this.isSoftwareGl,
      avgFrameMs: Number(this.avgFrameMs.toFixed(1)),
      playerPos: {
        x: Number(this.playerX.toFixed(2)),
        y: Number(this.playerY.toFixed(2)),
        z: Number(this.playerZ.toFixed(2)),
      },
      streaming: this.world.streamingLod.stats,
      indoorBlend: Number(this.indoorBlend.toFixed(2)),
      activeInterior: this.activeInterior?.id ?? null,
      collidersCount: this.world.collidersCircle.length + this.world.collidersBox.length,
      dynamicLighting: {
        timeOfDay: Number(this.timeOfDay.toFixed(2)),
        clockText: this.latestLightSample.clockText,
        phaseLabel: this.latestLightSample.phaseLabel,
        keyIntensity: Number(this.latestLightSample.keyIntensity.toFixed(2)),
        lampGlowFactor: Number(this.latestLightSample.lampGlowFactor.toFixed(2)),
        sunDiscVisibility: Number(this.latestLightSample.sunDiscVisibility.toFixed(2)),
        lightningFlash: Number(this.lightning.flash.toFixed(2)),
        exposure: Number(this.renderer.toneMappingExposure.toFixed(2)),
      },
      character: {
        loaded: this.playerRig?.characterLoaded ?? false,
        boneCount: this.playerRig?.bones.size ?? 0,
        activeClip: this.playerRig?.activeClipName ?? 'Idle',
        clipCount: this.playerRig?.actions ? Object.keys(this.playerRig.actions).length : 0,
      },
      worldProgress: {
        creaturesCount: this.creatures.length,
        shrinesFound: this.story.discoveredShrines.length,
        braziersLit: this.story.litBraziers.length,
        chestsOpened: this.story.openedChests.length,
        cinematicActive: this.cinematics.isActive(),
      },
    });

    if (typeof window !== 'undefined') {
      const inspectParam = new URLSearchParams(window.location.search).get('inspect');
      if (inspectParam === 'front' || inspectParam === 'back' || inspectParam === 'closeup') {
        this.inspectCamMode = inspectParam;
      }
    }

    // 5. Materials, Connected 7-Region World, Player, NPCs, Creatures
    this.materials = createWorldMaterials(this.renderer);
    this.world = buildConnectedWorld(this.materials, this.isSoftwareGl);
    for (let i = 0; i < this.world.scalableInstances.length; i++) {
      const entry = this.world.scalableInstances[i];
      entry.mesh.count = computeDynamicInstancedCount(entry.maxCount, this.activePreset.id, 16.6);
    }
    this.scene.add(this.world.group);

    this.playerY = groundHeightAt(this.playerX, this.playerZ);
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.playerRig = buildPlayerRig(this.materials, maxAniso, () => {
      if (!this.disposed) this.renderFrame();
    });
    this.playerRig.root.position.set(this.playerX, this.playerY, this.playerZ);
    this.playerRig.root.rotation.y = this.playerYaw;
    this.scene.add(this.playerRig.root);

    // Build story NPCs (Taslit in village, Aksel in Cedar Forest, Idir on Valley Overlook, Ancient Guardian in Ancient City)
    const npcConfigs: {
      id: 'taslit' | 'aksel' | 'guardian' | 'idir';
      x: number;
      z: number;
      sub: string;
    }[] = [
      { id: 'taslit', x: 3.2, z: 34.5, sub: 'شيخة القرية · تيزي ن إغرم' },
      { id: 'aksel', x: -44.2, z: 22.8, sub: 'مستكشف الجبال · تاغانت ن إدغل' },
      { id: 'idir', x: 25.0, z: 22.0, sub: 'راعي القمم العتيق · مطلّ الوادي' },
      { id: 'guardian', x: 0, z: -69, sub: 'حارس المدينة العتيقة · إغرم ن زيك' },
    ];
    for (const nc of npcConfigs) {
      const ny = groundHeightAt(nc.x, nc.z);
      const rig = buildNpcRig(nc.id, nc.x, ny, nc.z, this.materials);
      this.npcRigs.push(rig);
      this.scene.add(rig.root);
      this.world.interactables.push({
        id: `npc_${nc.id}`,
        x: nc.x,
        y: ny + 1.4,
        z: nc.z,
        radius: 3.8,
        kind: 'npc',
        npcId: nc.id,
        label: `التحدّث إلى ${rig.name}`,
        sublabel: nc.sub,
      });
    }

    // Build all 5 original fictional creatures (including Frost Stalker in Snow Mountains)
    this.creatures.forEach((cr) => {
      const rig = buildCreatureRig(cr, this.materials);
      this.creatureRigs.push(rig);
      this.scene.add(rig.root);
    });

    // Attach pooled 3D footstep decals & dust/snow/water puffs
    this.scene.add(this.footstepVfx.group);

    this.bindEvents();
    this.applyGraphicsPreset(this.activePreset);
    this.checkExistingSave();
    this.syncWorldVisuals();
    this.emitHud();

    // Render initial Title Screen frame immediately with dynamic lighting applied so first paint is never blank
    this.updateAmbientWorld(0.016);
    this.updateTitleCamera(0);
    this.renderFrame();

    // Start paced render loop
    this.lastFrameTime = performance.now();
    this.scheduleNextFrame();
  }

  private checkExistingSave() {
    try {
      const saved = deserializeSavePayload(localStorage.getItem(SAVE_STORAGE_KEY));
      this.cb.onHasSaveChange(saved !== null);
    } catch {
      this.cb.onHasSaveChange(false);
    }
  }

  /* ---------------------------------------------------------------------- */
  /* PUBLIC CONTROL API FOR REACT SHELL                                     */
  /* ---------------------------------------------------------------------- */
  private isOnManmadeDeck(x: number, z: number, y: number): boolean {
    if (this.activeInterior !== null) return true;
    // Lakeside Pier & ramp
    if (z >= 24.8 && z <= 27.6 && x >= 35.8 && x <= 43.9) return true;
    // Stone Arch Bridge deck
    if (x >= 39.6 && x <= 54.4 && z >= 11.0 && z <= 15.0) return true;
    // Top of a climbable stone terrace
    if (this.world?.landmarks) {
      for (const plat of this.world.landmarks.climbPlatforms) {
        if (Math.hypot(x - plat.x, z - plat.z) <= plat.radius && y >= plat.topY - 0.7) {
          return true;
        }
      }
    }
    return false;
  }

  private getWalkableGroundY(x: number, z: number, refY?: number): number {
    let y = groundHeightAt(x, z);
    // Cedar Lakeside Observation Pier & shore entry ramp (x=35.8..43.9, z=24.8..27.6)
    if (z >= 24.8 && z <= 27.6) {
      const pierDeckTop = WATER_LEVEL + 0.66;
      if (x >= 37.3 && x <= 43.9) {
        y = Math.max(y, pierDeckTop);
      } else if (x >= 35.8 && x < 37.3) {
        const t = (x - 35.8) / 1.5;
        const rampY = THREE.MathUtils.lerp(groundHeightAt(35.8, 26.2), pierDeckTop, t);
        y = Math.max(y, rampY);
      }
    }
    // Stone Arch Bridge deck spanning the stream (around x=39.6..54.4, z=11.0..15.0)
    if (x >= 39.6 && x <= 54.4 && z >= 11.0 && z <= 15.0) {
      const bridgeTop = Math.max(WATER_LEVEL + 1.15, groundHeightAt(40, 13)) + 0.42;
      y = Math.max(y, bridgeTop);
    }
    // Elevated Climbable Stone Terraces (only support actor if already atop or climbing onto them)
    if (this.world?.landmarks) {
      for (const plat of this.world.landmarks.climbPlatforms) {
        const d = Math.hypot(x - plat.x, z - plat.z);
        if (d <= plat.radius && (refY === undefined || refY >= plat.topY - 0.75 || this.activeClimb !== null)) {
          y = Math.max(y, plat.topY);
        }
      }
    }
    return y;
  }

  private detectFootstepSurface(biome: BiomeId): FootstepSurface {
    const onPier = this.playerZ >= 24.8 && this.playerZ <= 27.6 && this.playerX >= 35.8 && this.playerX <= 44.0;
    const onBridge = this.playerX >= 39.6 && this.playerX <= 54.4 && this.playerZ >= 11.0 && this.playerZ <= 15.0;
    const waterDepth = getWaterDepthAt(this.playerX, this.playerZ);
    if (this.activeInterior || onPier) return 'wood';
    if (onBridge) return 'stone';
    if (waterDepth > 0.04) return 'water';
    if (biome === 'snow_mountains' || this.playerY > 6.2) return 'snow';
    if (biome === 'underground_caves' || biome === 'ancient_city') return 'cave';
    if (biome === 'village' && Math.abs(this.playerX) < 3.5 && this.playerZ > 24 && this.playerZ < 50) {
      return 'stone';
    }
    return 'dirt';
  }

  public startNewGame(
    spawnMode: 'village' | 'home' | 'lake' | 'waterfall' | 'snow' | 'shrine' | boolean = 'village',
    playIntroCinematic = false
  ) {
    this.sound.unlock();
    this.sound.setPaused(false);
    this.cinematics.skip();
    this.activeCinematicCaption = null;
    this.activeClimb = null;
    const mode = spawnMode === true ? 'home' : spawnMode === false ? 'village' : spawnMode;
    if (mode === 'home') {
      // Threshold inside Ayyur's family home (منزل عائلة أيور) facing the furnished interior
      this.playerX = 10.3;
      this.playerZ = 48.0;
      this.playerYaw = Math.PI * 0.5;
      this.camYaw = Math.PI * 0.5;
      this.camPitch = 0.14;
    } else if (mode === 'lake') {
      // Standing cleanly on the open Cedar Lakeside Pier overlooking the glassy Alpine Lake, boat, bridge & waterfall
      this.playerX = 40.6;
      this.playerZ = 26.2;
      this.playerYaw = Math.PI * 0.58;
      this.camYaw = Math.PI * 0.58;
      this.camPitch = 0.12;
    } else if (mode === 'waterfall') {
      // Stone arch bridge vantage looking directly up at the mountain cliff spring grotto & waterfall cascade
      this.playerX = 45.2;
      this.playerZ = 12.6;
      this.playerYaw = Math.PI * 0.68;
      this.camYaw = Math.PI * 0.68;
      this.camPitch = 0.04;
    } else if (mode === 'snow') {
      // Open Snow Mountains ridge overlooking wind chimes, alpine peaks & Frost Stalker territory
      this.playerX = -36.5;
      this.playerZ = -40.5;
      this.playerYaw = Math.PI * 1.28;
      this.camYaw = Math.PI * 1.28;
      this.camPitch = 0.14;
    } else if (mode === 'shrine') {
      // Standing right at the base of the Village Watchtower Climbable Terrace facing the handholds
      this.playerX = 12.6;
      this.playerZ = 30.2;
      this.playerYaw = Math.PI * 0.8;
      this.camYaw = Math.PI * 0.8;
      this.camPitch = 0.16;
    } else {
      this.playerX = 0;
      this.playerZ = 46;
      this.playerYaw = Math.PI;
      this.camYaw = Math.PI;
      this.camPitch = 0.22;
    }
    this.playerY = this.getWalkableGroundY(this.playerX, this.playerZ, groundHeightAt(this.playerX, this.playerZ));
    this.playerVelX = 0;
    this.playerVelZ = 0;
    this.playerVy = 0;
    this.crouching = false;
    this.playerTurnVelocity = 0;
    this.currentUphillGrade = 0;
    this.lastGaitPhase = -1;
    this.activeInterior = findActiveInteriorZone(this.playerX, this.playerZ, this.world.interiorZones);
    this.indoorBlend = this.activeInterior ? 1 : 0;
    this.elapsedSeconds = 0;
    this.survival = createInitialSurvivalState();
    this.inventory = createInitialInventory();
    this.puzzles = createInitialPuzzleProgress();
    this.story = createInitialStoryFlags();
    this.creatures = createInitialCreatures();
    this.damageFlash = 0;
    this.lowBatteryWarned = false;
    this.heartbeatTimer = 0;
    this.frostShiverTimer = 0;
    this.trauma = 0;
    this.modalOpen = false;
    this.outcome = 'none';
    this.world.interactables.forEach((it) => {
      it.collected = false;
      if (it.mesh) it.mesh.visible = true;
    });
    this.syncWorldVisuals();
    this.snapCameraBehindPlayer();
    this.setPhase('playing', 'none');

    if (playIntroCinematic && mode === 'village' && !this.inspectCamMode) {
      this.story.playedCinematics = ['intro_arrival'];
      this.startCinematicSequence(
        'intro_arrival',
        { x: this.playerX, y: this.playerY, z: this.playerZ },
        () => {
          this.activeCinematicCaption = null;
          this.pushNotice('وصلتَ إلى تيزي ن إغرم. تحدّث إلى تسليت قرب موقد الساحة أو استكشف منازل القرية.');
          this.emitHud();
        }
      );
    } else {
      this.pushNotice(
        this.activeInterior
          ? `أنتَ داخل ${this.activeInterior.name}. يمكنك التجوّل في أرجاء المنزل أو الخروج إلى ساحة القرية.`
          : mode === 'lake'
            ? 'أنتَ على رصيف بحيرة الأطلس الصافية (أگلمام) — تأمّل صفاء المياه وانعكاس السماء.'
            : 'وصلتَ إلى تيزي ن إغرم. تحدّث إلى تسليت قرب موقد الساحة أو استكشف منازل القرية.'
      );
    }
    this.cb.onInventoryChange([...this.inventory]);
    this.cb.onPuzzlesChange({ ...this.puzzles });
    this.cb.onStoryChange({ ...this.story });
    this.emitHud();
  }

  private startCinematicSequence(
    id: 'intro_arrival' | 'cave_gate_open' | 'shrine_discovery' | 'amanar_climax',
    anchor?: { x: number; y: number; z: number; title?: string; loreText?: string },
    onComplete?: () => void
  ) {
    this.cinematics.start(id, anchor, onComplete);
    const frame0 = this.cinematics.step(0.001);
    if (frame0) {
      this.activeCinematicCaption = frame0.finished ? null : frame0.caption;
      this.camera.position.set(frame0.camPos[0], frame0.camPos[1], frame0.camPos[2]);
      this.camera.lookAt(frame0.lookAt[0], frame0.lookAt[1], frame0.lookAt[2]);
    }
    this.emitHud();
  }

  public skipCinematic() {
    if (this.cinematics.isActive()) {
      this.cinematics.skip();
      this.activeCinematicCaption = null;
      this.snapCameraBehindPlayer();
      this.emitHud();
    }
  }

  public craftItem(recipeId: string) {
    const res = craftRecipe(this.inventory, recipeId);
    if (res.craftedName) {
      this.inventory = res.nextInventory;
      this.sound.playInteract();
      this.pushNotice(`تمّ تصنيع: ${res.craftedName}.`);
      this.cb.onInventoryChange([...this.inventory]);
      this.emitHud();
    }
  }

  private snapCameraBehindPlayer() {
    const indoor = this.indoorBlend;
    const camDist = THREE.MathUtils.lerp(6.2, 2.35, indoor);
    const camHeight = THREE.MathUtils.lerp(2.6, 1.82, indoor) + Math.sin(this.camPitch) * THREE.MathUtils.lerp(3.1, 1.05, indoor);
    const horizDist = camDist * Math.cos(this.camPitch * 0.7);
    const rightX = -Math.cos(this.camYaw);
    const rightZ = Math.sin(this.camYaw);
    const shoulder = THREE.MathUtils.lerp(0.42, 0.48, indoor);
    let desiredX = this.playerX - Math.sin(this.camYaw) * horizDist + rightX * shoulder;
    let desiredZ = this.playerZ - Math.cos(this.camYaw) * horizDist + rightZ * shoulder;
    let desiredY = Math.max(groundHeightAt(desiredX, desiredZ) + 0.9, this.playerY + camHeight);
    if (this.activeInterior) {
      desiredY = Math.min(desiredY, this.activeInterior.ceilingY - 0.35);
    }
    const clamped = clampCameraAgainstWallBoxes(
      this.playerX,
      this.playerZ,
      desiredX,
      desiredZ,
      this.world.collidersBox,
      0.34
    );
    desiredX = clamped.x;
    desiredZ = clamped.z;
    this.camera.fov = THREE.MathUtils.lerp(56, 63, indoor);
    this.camera.updateProjectionMatrix();
    this.camera.position.set(desiredX, desiredY, desiredZ);
    this.camera.lookAt(
      this.playerX + rightX * (shoulder * 0.45),
      this.playerY + THREE.MathUtils.lerp(1.56, 1.48, indoor),
      this.playerZ + rightZ * (shoulder * 0.45)
    );
    this.playerRig.root.position.set(this.playerX, this.playerY, this.playerZ);
    this.playerRig.root.rotation.y = this.playerYaw;
    this.renderFrame();
  }

  public loadSavedGame(): boolean {
    this.sound.unlock();
    try {
      const loaded = deserializeSavePayload(localStorage.getItem(SAVE_STORAGE_KEY));
      if (!loaded) return false;
      this.playerX = loaded.playerX;
      this.playerZ = loaded.playerZ;
      this.playerY = groundHeightAt(this.playerX, this.playerZ);
      this.playerYaw = loaded.playerYaw;
      this.camYaw = loaded.playerYaw;
      this.elapsedSeconds = loaded.elapsedSeconds;
      this.survival = { ...loaded.survival };
      this.inventory = [...loaded.inventory];
      this.puzzles = { ...loaded.puzzles };
      this.story = { ...loaded.story };
      this.creatures = createInitialCreatures();
      this.activeInterior = findActiveInteriorZone(this.playerX, this.playerZ, this.world.interiorZones);
      this.indoorBlend = this.activeInterior ? 1 : 0;
      this.playerVelX = 0;
      this.playerVelZ = 0;
      this.playerTurnVelocity = 0;
      this.currentUphillGrade = 0;
      this.lastGaitPhase = -1;
      this.modalOpen = false;
      this.outcome = 'none';
      this.syncWorldVisuals();
      this.snapCameraBehindPlayer();
      this.setPhase('playing', 'none');
      this.sound.setPaused(false);
      this.pushNotice('تمّ تحميل الرحلة المحفوظة.');
      this.cb.onInventoryChange([...this.inventory]);
      this.cb.onPuzzlesChange({ ...this.puzzles });
      this.cb.onStoryChange({ ...this.story });
      this.emitHud();
      return true;
    } catch {
      return false;
    }
  }

  public saveGame(silent = false) {
    try {
      const payload: SavePayload = {
        version: 2,
        savedAt: new Date().toISOString(),
        playerX: this.playerX,
        playerZ: this.playerZ,
        playerYaw: this.playerYaw,
        elapsedSeconds: this.elapsedSeconds,
        survival: this.survival,
        inventory: this.inventory,
        puzzles: this.puzzles,
        story: this.story,
      };
      localStorage.setItem(SAVE_STORAGE_KEY, serializeSavePayload(payload));
      this.cb.onHasSaveChange(true);
      if (!silent) {
        this.pushNotice('تمّ حفظ التقدّم عند نقطة الاستراحة.');
        this.sound.playInteract();
      }
    } catch {
      this.pushNotice('تعذّر حفظ التقدّم في سياق هذا المتصفّح.');
    }
  }

  public setPhase(phase: GamePhase, outcome: GameOutcome = this.outcome) {
    this.phase = phase;
    this.outcome = outcome;
    document.body.dataset.state = phase;
    this.keys.clear();
    this.touchMoveX = 0;
    this.touchMoveY = 0;
    this.touchSprint = false;
    this.draggingLook = false;
    this.lookPointerId = null;
    if (phase !== 'playing') {
      if (document.pointerLockElement === this.renderer.domElement) {
        document.exitPointerLock?.();
      }
    }
    this.sound.setPaused(phase === 'paused');
    this.cb.onPhaseChange(phase, outcome);
    this.emitHud();
  }

  public setModalOpen(open: boolean) {
    this.modalOpen = open;
    if (open) {
      this.keys.clear();
      this.touchMoveX = 0;
      this.touchMoveY = 0;
      this.touchSprint = false;
      this.draggingLook = false;
      this.lookPointerId = null;
      if (document.pointerLockElement === this.renderer.domElement) {
        document.exitPointerLock?.();
      }
    }
  }

  public setTimeOfDay(hours: number, mode?: LightingCycleMode) {
    this.timeOfDay = ((hours % 24) + 24) % 24;
    if (mode) {
      this.settings = { ...this.settings, lightingCycle: mode };
    }
    this.updateAmbientWorld(0.016);
    this.emitHud();
  }

  public cycleTimeOfDayStep() {
    const presets: { mode: Exclude<LightingCycleMode, 'dynamic'>; hours: number; name: string }[] = [
      { mode: 'dawn', hours: LIGHTING_MODE_TARGET_HOURS.dawn, name: 'فجر الأطلس الذهبي' },
      { mode: 'day', hours: LIGHTING_MODE_TARGET_HOURS.day, name: 'شمس الظهيرة الجبلية' },
      { mode: 'dusk', hours: LIGHTING_MODE_TARGET_HOURS.dusk, name: 'شفق الغروب الدافئ' },
      { mode: 'night', hours: LIGHTING_MODE_TARGET_HOURS.night, name: 'ليل الأطلس المقمر' },
    ];
    // Find next preset strictly ahead of current timeOfDay
    let next = presets.find((p) => p.hours > this.timeOfDay + 0.6) ?? presets[0];
    this.timeOfDay = next.hours;
    this.updateAmbientWorld(0.016);
    this.sound.playInteract();
    this.pushNotice(`تغيّر وقت السماء إلى: ${next.name} (${this.latestLightSample.clockText}).`);
    this.emitHud();
  }

  public updateSettings(next: GameSettings) {
    const prevCycle = this.settings.lightingCycle;
    this.settings = { ...next };
    if (next.lightingCycle !== prevCycle && next.lightingCycle !== 'dynamic') {
      this.timeOfDay = LIGHTING_MODE_TARGET_HOURS[next.lightingCycle];
    }
    this.sound.applySettings(this.settings);
    const preset = GRAPHICS_PRESETS[next.graphicsQuality] ?? GRAPHICS_PRESETS.high;
    this.applyGraphicsPreset(preset);
    this.updateAmbientWorld(0.016);
  }

  private applyGraphicsPreset(preset: GraphicsPresetConfig) {
    this.activePreset = preset;
    this.camera.far = preset.cameraFar;
    this.camera.updateProjectionMatrix();

    // Scale active particle draw counts cleanly without allocating buffers
    const totalWeather = this.world.ambientParticles.geometry.attributes.position.count;
    this.world.ambientParticles.geometry.setDrawRange(
      0,
      Math.max(40, Math.floor(totalWeather * preset.particleRatio))
    );
    const totalEmbers = this.world.emberLeafParticles.geometry.attributes.position.count;
    this.world.emberLeafParticles.geometry.setDrawRange(
      0,
      Math.max(28, Math.floor(totalEmbers * preset.particleRatio))
    );

    if (!this.isSoftwareGl) {
      const w = Math.max(this.container.clientWidth, 320);
      const h = Math.max(this.container.clientHeight, 240);
      const effectiveCap = this.isMobileDevice ? Math.min(preset.pixelRatioCap, 1.0) : preset.pixelRatioCap;
      const pr = Math.min(window.devicePixelRatio || 1, effectiveCap);
      this.renderer.setPixelRatio(pr);
      this.renderer.setSize(w, h);
      this.renderer.shadowMap.enabled = preset.shadowMapEnabled;
      this.keyLight.castShadow = preset.shadowMapEnabled;

      const d = preset.shadowFrustum;
      this.keyLight.shadow.camera.left = -d;
      this.keyLight.shadow.camera.right = d;
      this.keyLight.shadow.camera.top = d;
      this.keyLight.shadow.camera.bottom = -d;
      this.keyLight.shadow.camera.updateProjectionMatrix();

      if (this.keyLight.shadow.mapSize.x !== preset.shadowMapSize) {
        this.keyLight.shadow.mapSize.set(preset.shadowMapSize, preset.shadowMapSize);
        if (this.keyLight.shadow.map) {
          this.keyLight.shadow.map.dispose();
          this.keyLight.shadow.map = null;
        }
      }

      if (preset.enablePostProcessing && !this.postProcessing) {
        try {
          this.postProcessing = createPostProcessingPipeline(
            this.renderer,
            this.scene,
            this.camera,
            w,
            h,
            preset
          );
        } catch {
          this.postProcessing = null;
        }
      }
      this.postProcessing?.applyPreset(preset, w, h, pr);
      if (this.world?.scalableInstances) {
        for (let i = 0; i < this.world.scalableInstances.length; i++) {
          const entry = this.world.scalableInstances[i];
          entry.mesh.count = computeDynamicInstancedCount(entry.maxCount, preset.id, this.avgFrameMs);
        }
      }
    }
  }

  private renderFrame() {
    if (this.contextLost || this.disposed) return;
    if (!this.isSoftwareGl && this.postProcessing && this.activePreset.enablePostProcessing) {
      try {
        this.postProcessing.render();
      } catch {
        this.postProcessing?.dispose();
        this.postProcessing = null;
        this.renderer.render(this.scene, this.camera);
      }
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  public selectOrToggleEquipment(id: EquipmentId) {
    this.sound.unlock();
    this.survival.equipped = id;
    if (id === 'lantern') {
      this.survival.lanternOn = !this.survival.lanternOn;
      this.pushNotice(this.survival.lanternOn ? 'أُشعل فانوس الاستكشاف.' : 'أُطفئ فانوس الاستكشاف.');
    } else if (id === 'fog_mask') {
      this.survival.maskOn = !this.survival.maskOn;
      this.pushNotice(this.survival.maskOn ? 'تمّ ارتداء قناع الضباب بإحكام.' : 'تمّ نزع قناع الضباب.');
    } else if (id === 'detector') {
      this.survival.detectorOn = !this.survival.detectorOn;
      this.pushNotice(this.survival.detectorOn ? 'تمّ تفعيل كاشف الآثار.' : 'تمّ إيقاف كاشف الآثار.');
    } else if (id === 'flashlight') {
      this.survival.flashlightOn = !this.survival.flashlightOn;
      this.pushNotice(this.survival.flashlightOn ? 'أُشعل شعاع كشاف الإشارة.' : 'أُطفئ كشاف الإشارة.');
    } else if (id === 'amulet') {
      this.survival.amuletEquipped = !this.survival.amuletEquipped;
      this.pushNotice(
        this.survival.amuletEquipped
          ? 'تمّ تقليد التميمة الواقية العتيقة (حماية من البرد والأذى).'
          : 'تمّ حفظ التميمة الواقية.'
      );
    } else if (id === 'pulse') {
      this.triggerDefensivePulse();
      return;
    }
    this.sound.playInteract();
    this.emitHud();
  }

  public triggerDefensivePulse() {
    this.sound.unlock();
    if (this.phase !== 'playing' || this.modalOpen) return;
    if (this.survival.pulseCooldown > 0) {
      this.pushNotice(`جاري إعادة شحن النبضة الدفاعية (${this.survival.pulseCooldown.toFixed(1)} ث).`);
      return;
    }
    this.survival.pulseCooldown = this.survival.pulseMaxCooldown;
    this.survival.equipped = 'pulse';
    this.pulseVisualTimer = 0.72;
    this.pulseCastTimer = 0.85;
    this.trauma = Math.min(1, this.trauma + 0.48);
    this.sound.playPulse();

    const res = applyDefensivePulse(this.creatures, this.playerX, this.playerZ, 13.5);
    this.creatures = res.creatures;
    if (res.hitCount > 0) {
      this.hitstopTimer = 0.055;
      this.pushNotice(`شَلّت النبضة الدفاعية ${res.hitCount} من المخلوقات العدائية!`);
    } else {
      this.pushNotice('أُطلقت موجة النبضة الدفاعية.');
    }
    this.emitHud();
  }

  public tryStartClimb(): boolean {
    if (this.phase !== 'playing' || this.modalOpen || this.activeClimb || this.cinematics.isActive()) {
      return false;
    }
    const ledge = this.nearestClimbLedge;
    if (!ledge) return false;
    this.activeClimb = {
      ledge,
      startX: this.playerX,
      startY: this.playerY,
      startZ: this.playerZ,
      elapsed: 0,
      duration: 1.12,
    };
    this.crouching = false;
    this.isGrounded = true;
    this.playerVy = 0;
    this.sound.playClimbMantle();
    this.pushNotice(`يتسلّق أيور: ${ledge.label}...`);
    this.emitHud();
    return true;
  }

  public interactNearest() {
    this.sound.unlock();
    if (this.phase !== 'playing' || this.modalOpen || this.cinematics.isActive()) return;
    if (!this.nearestInteractable) {
      if (this.nearestClimbLedge) {
        this.tryStartClimb();
      }
      return;
    }
    const target = this.nearestInteractable;
    this.interactAnimTimer = 0.82;
    this.sound.playInteract();

    if (target.kind === 'npc' && target.npcId) {
      this.setModalOpen(true);
      this.cb.onOpenDialogue(target.npcId);
      return;
    }

    if (target.kind === 'hearth') {
      this.survival.health = this.survival.maxHealth;
      this.survival.temperature = 37.0;
      this.survival.stamina = this.survival.maxStamina;
      this.survival.dread = 0;
      this.saveGame(false);
      this.emitHud();
      return;
    }

    if (target.kind === 'shrine') {
      const shrineId = target.id.replace(/^interact_/, '') as ShrineId;
      const meta = SECRET_SHRINES.find((s) => s.id === shrineId);
      if (meta) {
        if (!this.story.discoveredShrines.includes(shrineId)) {
          this.story = {
            ...this.story,
            discoveredShrines: [...this.story.discoveredShrines, shrineId],
          };
          this.survival.health = Math.min(this.survival.maxHealth, this.survival.health + 25);
          this.survival.temperature = 37.0;
          this.survival.battery = 100;
          this.survival.dread = 0;
          this.sound.playShrineAwaken();
          this.syncWorldVisuals();
          this.cb.onStoryChange({ ...this.story });
          this.startCinematicSequence(
            'shrine_discovery',
            {
              x: meta.x,
              y: this.getWalkableGroundY(meta.x, meta.z),
              z: meta.z,
              title: `${meta.name} (${meta.tifinagh})`,
              loreText: `${meta.loreText} — ${meta.blessingText}`,
            },
            () => {
              this.activeCinematicCaption = null;
              this.pushNotice(`أيقظتَ مزاراً سرياً (${this.story.discoveredShrines.length}/${SECRET_SHRINES.length}): ${meta.name}!`);
              this.emitHud();
            }
          );
        } else {
          this.pushNotice(`${meta.name}: ${meta.loreText}`);
        }
      }
      this.emitHud();
      return;
    }

    if (target.kind === 'brazier') {
      const bMeta = TRAIL_BRAZIERS.find((b) => b.id === target.id);
      if (bMeta && !this.story.litBraziers.includes(bMeta.id)) {
        this.story = {
          ...this.story,
          litBraziers: [...this.story.litBraziers, bMeta.id],
        };
        this.survival.temperature = Math.min(37.0, this.survival.temperature + 2.5);
        this.survival.dread = Math.max(0, this.survival.dread - 0.35);
        this.sound.playBrazierIgnite();
        this.syncWorldVisuals();
        this.cb.onStoryChange({ ...this.story });
        this.pushNotice(
          `أُشعل ${bMeta.name} (${this.story.litBraziers.length}/${TRAIL_BRAZIERS.length}) — أصبح نقطة دفء دائمة!`
        );
      } else {
        this.pushNotice('هذا الموقد متّقدٌ بالفعل ويمنح الدفء للممر.');
      }
      this.emitHud();
      return;
    }

    if (target.kind === 'chest') {
      const cMeta = SUPPLY_CHESTS.find((c) => c.id === target.id);
      if (cMeta && !this.story.openedChests.includes(cMeta.id)) {
        this.story = {
          ...this.story,
          openedChests: [...this.story.openedChests, cMeta.id],
        };
        target.collected = true;
        for (const reward of cMeta.rewardItems) {
          this.addItemById(reward.id, reward.quantity, reward);
        }
        this.sound.playChestOpen();
        this.syncWorldVisuals();
        this.cb.onStoryChange({ ...this.story });
        const summary = cMeta.rewardItems.map((r) => `${r.quantity}× ${r.name}`).join('، ');
        this.pushNotice(`فتحتَ ${cMeta.name}: ${summary}`);
      }
      this.emitHud();
      return;
    }

    if (target.kind === 'clue' && target.clueId) {
      const clue = WORLD_CLUES.find((c) => c.id === target.clueId);
      if (clue) {
        if (!this.story.foundClues.includes(clue.id)) {
          this.story.foundClues = [...this.story.foundClues, clue.id];
          this.cb.onStoryChange({ ...this.story });
        }
        this.pushNotice(
          `${clue.title}: ${clue.hintGlyph ?? 'سُجّل في الدفتر الميداني [J].'}`
        );
      }
      this.emitHud();
      return;
    }

    if (target.kind === 'pickup' && target.pickupItemId && !target.collected) {
      target.collected = true;
      if (target.mesh) target.mesh.visible = false;
      this.addItemById(target.pickupItemId, 1);
      this.pushNotice(`تمّ جمع: ${target.label.replace(/^جمع\s+/i, '')}.`);
      this.emitHud();
      return;
    }

    if (target.kind === 'conduit' && typeof target.conduitIndex === 'number') {
      if (!this.puzzles.cityConduits[target.conduitIndex]) {
        const next = [...this.puzzles.cityConduits];
        next[target.conduitIndex] = true;
        this.puzzles.cityConduits = next;
        this.sound.playPuzzleSolved();
        this.syncWorldVisuals();
        this.cb.onPuzzlesChange({ ...this.puzzles });
        const count = next.filter(Boolean).length;
        this.pushNotice(`تمّ تنشيط قناة الختم (${count}/3)!`);
        this.emitHud();
      } else {
        this.pushNotice('قناة الختم هذه نشطةٌ بالفعل.');
      }
      return;
    }

    if (target.kind === 'puzzle' && target.puzzleId) {
      if (target.puzzleId === 'fog_beacon_runes' && typeof target.beaconIndex === 'number') {
        const nextB = [...this.puzzles.fogBeacons];
        if (!nextB[target.beaconIndex]) {
          nextB[target.beaconIndex] = true;
          this.puzzles.fogBeacons = nextB;
          const lit = nextB.filter(Boolean).length;
          if (lit === 3) {
            this.puzzles.solved.fog_beacon_runes = true;
            this.sound.playPuzzleSolved();
            this.pushNotice('أُوقدت منارات الضباب الثلاث! استيقظ ختم إقليم الضباب.');
          } else {
            this.pushNotice(`أُوقدت منارة الضباب (${lit}/3).`);
          }
          this.syncWorldVisuals();
          this.cb.onPuzzlesChange({ ...this.puzzles });
          this.emitHud();
        }
        return;
      }
      this.setModalOpen(true);
      this.cb.onOpenPuzzle(target.puzzleId);
    }
  }

  public useConsumable(itemId: string) {
    const res = useInventoryConsumable(this.survival, this.inventory, itemId);
    this.survival = res.survival;
    this.inventory = res.inventory;
    if (res.message) {
      this.sound.playInteract();
      this.pushNotice(res.message);
    }
    this.cb.onInventoryChange([...this.inventory]);
    this.emitHud();
  }

  public grantDialogueReward(
    item?: InventoryItem,
    flag?: keyof Pick<StoryFlags, 'metTaslit' | 'metAksel' | 'metGuardian' | 'metIdir'>
  ) {
    if (flag) {
      this.story = { ...this.story, [flag]: true };
      this.cb.onStoryChange({ ...this.story });
    }
    if (item) {
      this.addItemById(item.id, item.quantity, item);
      this.pushNotice(`حصلتَ على: ${item.name}.`);
    }
    this.emitHud();
  }

  public rotateMirror(idx: number) {
    const next = [...this.puzzles.mirrors];
    next[idx] = (next[idx] + 1) % 4;
    this.puzzles.mirrors = next;
    this.sound.playInteract();
    if (checkMirrorsSolved(next)) {
      this.puzzles.solved.forest_light_mirrors = true;
      this.sound.playPuzzleSolved();
      this.pushNotice('اصطفّت عواكس الضوء في غابة الأرز! استيقظ ختم الغابة.');
    }
    this.syncWorldVisuals();
    this.cb.onPuzzlesChange({ ...this.puzzles });
    this.emitHud();
  }

  public adjustSluice(idx: number) {
    const next = [...this.puzzles.sluices];
    next[idx] = (next[idx] + 1) % 4;
    this.puzzles.sluices = next;
    this.sound.playInteract();
    if (checkSluicesSolved(next)) {
      this.puzzles.solved.valley_water_sluices = true;
      this.sound.playPuzzleSolved();
      this.pushNotice('توازنت قنوات الشلال! استيقظ ختم الوادي.');
    }
    this.cb.onPuzzlesChange({ ...this.puzzles });
    this.emitHud();
  }

  public strikeChime(noteIdx: number) {
    this.sound.playChimeNote(noteIdx);
    const nextInput = [...this.puzzles.chimeInput, noteIdx].slice(-6);
    this.puzzles.chimeInput = nextInput;
    if (checkChimesSolved(nextInput)) {
      this.puzzles.solved.snow_sound_chimes = true;
      this.sound.playPuzzleSolved();
      this.pushNotice('تردّدت أصداء أجراس الرياح الجبلية! استيقظ ختم القمم الثلجية.');
    }
    this.cb.onPuzzlesChange({ ...this.puzzles });
    this.emitHud();
  }

  public playWindChimeDemo() {
    this.sound.unlock();
    CHIME_SOLUTION.forEach((n, i) => {
      window.setTimeout(() => this.sound.playChimeNote(n), i * 380);
    });
  }

  public cycleTifinaghSlot(slotIdx: number) {
    const next = [...this.puzzles.tifinaghSlots];
    next[slotIdx] = (next[slotIdx] + 1) % 5;
    this.puzzles.tifinaghSlots = next;
    this.sound.playInteract();
    if (checkTifinaghSolved(next)) {
      this.puzzles.solved.cave_tifinagh_lock = true;
      this.puzzles.caveGateOpen = true;
      this.sound.playPuzzleSolved();
      this.syncWorldVisuals();
      this.setModalOpen(false);
      this.startCinematicSequence('cave_gate_open', undefined, () => {
        this.activeCinematicCaption = null;
        this.pushNotice('انفتحت بوابة التيفيناغ! أصبح الطريق إلى إغرم ن زيك مفتوحاً.');
        this.emitHud();
      });
    }
    this.cb.onPuzzlesChange({ ...this.puzzles });
    this.emitHud();
  }

  public solveVillageDoor() {
    this.puzzles.solved.village_hidden_door = true;
    this.puzzles.villageDoorOpen = true;
    this.sound.playPuzzleSolved();
    this.syncWorldVisuals();
    this.addItemById('item_thyme_salve', 1);
    this.pushNotice('انفتح باب المخزن الخفي (+1 مرهم زعتر الأطلس).');
    this.cb.onPuzzlesChange({ ...this.puzzles });
    this.emitHud();
  }

  public activateFinalSeal() {
    if (!this.puzzles.cityConduits.every(Boolean)) return;
    this.puzzles.solved.city_amanar_seal = true;
    this.creatures = this.creatures.map((c) =>
      c.archetype === 'ancient_mutant' ? { ...c, state: 'banished' } : c
    );
    this.cb.onPuzzlesChange({ ...this.puzzles });
    this.setModalOpen(false);
    this.sound.playVictoryFanfare();
    this.startCinematicSequence('amanar_climax', undefined, () => {
      this.activeCinematicCaption = null;
      this.setPhase('gameover', 'victory');
    });
  }

  public fastTravelToHearth(x: number, z: number, name: string) {
    this.playerX = x;
    this.playerZ = z;
    this.playerY = groundHeightAt(x, z);
    this.playerVy = 0;
    this.activeInterior = findActiveInteriorZone(this.playerX, this.playerZ, this.world.interiorZones);
    this.indoorBlend = this.activeInterior ? 1 : 0;
    this.playerRig.root.position.set(this.playerX, this.playerY, this.playerZ);
    const camDist = 5.4;
    const cx = this.playerX + Math.sin(this.camYaw) * camDist;
    const cz = this.playerZ + Math.cos(this.camYaw) * camDist;
    const cy = Math.max(groundHeightAt(cx, cz) + 1.2, this.playerY + 2.8);
    this.camera.position.set(cx, cy, cz);
    this.camera.lookAt(this.playerX, this.playerY + 1.45, this.playerZ);
    this.pushNotice(`عدتَ إلى: ${name}.`);
    this.emitHud();
  }

  private addItemById(id: string, qty: number, template?: InventoryItem) {
    const idx = this.inventory.findIndex((i) => i.id === id);
    if (idx >= 0) {
      this.inventory = this.inventory.map((it, i) =>
        i === idx ? { ...it, quantity: it.quantity + qty } : it
      );
    } else if (template) {
      this.inventory = [...this.inventory, { ...template, quantity: qty }];
    }
    this.cb.onInventoryChange([...this.inventory]);
  }

  private pushNotice(text: string) {
    this.noticeText = text;
    this.noticeTimer = 4.2;
  }

  private syncWorldVisuals() {
    // Hidden Village Door slides open
    this.world.villageDoorCollider.active = !this.puzzles.villageDoorOpen;
    this.world.villageDoorMesh.position.x = this.puzzles.villageDoorOpen ? 1.85 : 0;

    // Monumental Tifinagh Cave Gate parts open
    this.world.caveGateCollider.active = !this.puzzles.caveGateOpen;
    this.world.caveGateLeft.position.x = this.puzzles.caveGateOpen ? -5.6 : -2.1;
    this.world.caveGateRight.position.x = this.puzzles.caveGateOpen ? 5.6 : 2.1;

    // Mirror rotations
    this.world.mirrorHeads.forEach((h, i) => {
      h.rotation.y = (this.puzzles.mirrors[i] ?? 0) * (Math.PI / 2);
    });

    // Fog Beacons
    this.world.fogBeaconFlames.forEach((f, i) => {
      f.visible = !!this.puzzles.fogBeacons[i];
    });

    // City Conduits glow amber when energized
    this.world.cityConduitCores.forEach((core, i) => {
      const m = core.material as THREE.MeshStandardMaterial;
      if (this.puzzles.cityConduits[i]) {
        m.color.setHex(0xffc66d);
        m.emissive.setHex(0xe88b2c);
        m.emissiveIntensity = 2.4;
      } else {
        m.color.setHex(0x5c6878);
        m.emissive.setHex(0x26485e);
        m.emissiveIntensity = 0.7;
      }
    });
    // Sync Secret Shrines, Trail Braziers & Hinged Supply Chests
    if (this.world.landmarks) {
      this.world.landmarks.shrines.forEach((sv, id) => {
        const active = this.story.discoveredShrines.includes(id);
        sv.activated = active;
        sv.flame.visible = active;
        const om = sv.orb.material as THREE.MeshStandardMaterial;
        om.emissive.setHex(active ? 0xffaa38 : 0x2688a8);
        om.emissiveIntensity = active ? 2.8 : 1.2;
        (sv.halo.material as THREE.SpriteMaterial).color.setHex(active ? 0xffbe55 : 0x76e0ff);
      });

      this.world.landmarks.braziers.forEach((bv, id) => {
        const lit = this.story.litBraziers.includes(id);
        bv.lit = lit;
        bv.flame.visible = lit;
        const anchor = this.world.lightAnchors[bv.lightAnchorIndex];
        if (anchor) {
          anchor.baseIntensity = lit ? 7.8 : 0;
        }
      });

      this.world.landmarks.chests.forEach((cv, id) => {
        const opened = this.story.openedChests.includes(id);
        cv.opened = opened;
        cv.glint.visible = !opened;
        if (!opened) {
          cv.openProgress = 0;
          cv.lidPivot.rotation.x = 0;
        }
      });
    }
  }

  /* ---------------------------------------------------------------------- */
  /* INPUT & EVENT BINDING                                                  */
  /* ---------------------------------------------------------------------- */
  private onKeyDown = (e: KeyboardEvent) => {
    const code = e.code;

    // Prevent scrolling on game keys
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) {
      if (this.phase === 'playing' && !this.modalOpen) e.preventDefault();
    }

    if (this.phase === 'title') {
      if ((code === 'Enter' || code === 'Space') && !this.modalOpen) {
        e.preventDefault();
        this.startNewGame('village', true);
      }
      return;
    }

    if (this.cinematics.isActive()) {
      if (
        code === 'Space' ||
        code === 'Escape' ||
        code === 'Enter' ||
        code === 'KeyW' ||
        code === 'KeyA' ||
        code === 'KeyS' ||
        code === 'KeyD' ||
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight'
      ) {
        e.preventDefault();
        this.skipCinematic();
      }
      return;
    }

    if (this.phase !== 'playing' || this.modalOpen) return;

    if (!this.keys.has(code)) {
      // Edge-triggered one-shots
      if (code === 'Space') {
        if (!this.tryStartClimb()) {
          this.jumpBufferTimer = 0.14;
        }
      }
      if (code === 'KeyC') this.crouching = !this.crouching;
      if (code === 'KeyE') this.interactNearest();
      if (code === 'KeyF') this.triggerDefensivePulse();
      if (code === 'KeyT') this.cycleTimeOfDayStep();
      if (code === 'Digit1') this.selectOrToggleEquipment('lantern');
      if (code === 'Digit2') this.selectOrToggleEquipment('pulse');
      if (code === 'Digit3') this.selectOrToggleEquipment('fog_mask');
      if (code === 'Digit4') this.selectOrToggleEquipment('detector');
      if (code === 'Digit5') this.selectOrToggleEquipment('flashlight');
      if (code === 'Digit6') this.selectOrToggleEquipment('amulet');
    }

    this.keys.add(code);
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
    // Variable jump height cut when releasing jump early
    if (e.code === 'Space' && this.playerVy > 2.2) {
      this.playerVy *= 0.48;
    }
  };

  public setTouchMove(x: number, y: number) {
    this.sound.unlock();
    this.touchMoveX = Number.isFinite(x) ? THREE.MathUtils.clamp(x, -1, 1) : 0;
    this.touchMoveY = Number.isFinite(y) ? THREE.MathUtils.clamp(y, -1, 1) : 0;
  }

  public setTouchSprint(active: boolean) {
    this.sound.unlock();
    this.touchSprint = Boolean(active);
  }

  public triggerJump() {
    if (this.phase !== 'playing' || this.modalOpen) return;
    this.sound.unlock();
    if (!this.tryStartClimb()) {
      this.jumpBufferTimer = 0.14;
    }
  }

  public toggleCrouch() {
    if (this.phase !== 'playing' || this.modalOpen) return;
    this.sound.unlock();
    this.crouching = !this.crouching;
    this.emitHud();
  }

  private onPointerDown = (e: PointerEvent) => {
    if (this.phase !== 'playing' || this.modalOpen) return;
    this.sound.unlock();
    if (this.cinematics.isActive()) {
      this.skipCinematic();
    }
    if (e.pointerType === 'touch' || e.button === 0) {
      if (
        e.pointerType !== 'touch' &&
        document.pointerLockElement !== this.renderer.domElement &&
        typeof this.renderer.domElement.requestPointerLock === 'function'
      ) {
        try {
          const req = this.renderer.domElement.requestPointerLock() as unknown as Promise<void> | undefined;
          req?.catch?.(() => {});
        } catch {
          // Fallback to drag-look seamlessly
        }
      }
      if (this.lookPointerId === null) {
        this.draggingLook = true;
        this.lookPointerId = e.pointerId;
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;
      }
    } else if (e.button === 2) {
      this.triggerDefensivePulse();
    }
  };

  private onPointerMove = (e: PointerEvent) => {
    if (this.phase !== 'playing' || this.modalOpen) return;
    const sens = 0.0042 * this.settings.mouseSensitivity;
    const ySign = this.settings.invertY ? -1 : 1;
    if (document.pointerLockElement === this.renderer.domElement) {
      this.camYaw -= e.movementX * sens;
      this.camPitch = THREE.MathUtils.clamp(this.camPitch + e.movementY * sens * ySign, -0.18, 0.72);
    } else if (this.draggingLook && (this.lookPointerId === null || e.pointerId === this.lookPointerId)) {
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      const touchBoost = e.pointerType === 'touch' ? 1.55 : 1.35;
      this.camYaw -= dx * sens * touchBoost;
      this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * sens * 1.15 * ySign, -0.18, 0.72);
    }
  };

  private onPointerUp = (e: PointerEvent) => {
    if (this.lookPointerId === null || e.pointerId === this.lookPointerId) {
      this.draggingLook = false;
      this.lookPointerId = null;
    }
  };

  private onContextMenu = (e: MouseEvent) => {
    if (this.phase === 'playing') e.preventDefault();
  };

  private onWindowBlur = () => {
    this.keys.clear();
    this.draggingLook = false;
  };

  private onVisibilityChange = () => {
    if (document.hidden) {
      this.keys.clear();
      this.draggingLook = false;
    }
  };

  private handleResize = () => {
    if (this.disposed) return;
    const w = Math.max(this.container.clientWidth, 320);
    const h = Math.max(this.container.clientHeight, 240);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.postProcessing?.resize(w, h, this.renderer.getPixelRatio());
  };

  private onContextLost = (e: Event) => {
    e.preventDefault();
    this.contextLost = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
  };

  private onContextRestored = () => {
    this.contextLost = false;
    if (!this.disposed) {
      this.lastFrameTime = performance.now();
      this.scheduleNextFrame();
    }
  };

  private bindEvents() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onWindowBlur);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    this.renderer.domElement.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);
    this.renderer.domElement.addEventListener('contextmenu', this.onContextMenu);
    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.onContextRestored);

    this.resizeObserver = new ResizeObserver(this.handleResize);
    this.resizeObserver.observe(this.container);
  }

  /* ---------------------------------------------------------------------- */
  /* FRAME LOOP & SOFTWARE-WEBGL PACING                                     */
  /* ---------------------------------------------------------------------- */
  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (status === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private scheduleNextFrame() {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  }

  private tick = () => {
    if (this.disposed) return;
    const now = performance.now();
    const rawMs = now - this.lastFrameTime;
    const rawDt = rawMs / 1000;
    this.lastFrameTime = now;
    if (rawMs > 0 && rawMs < 1000) {
      this.avgFrameMs = this.avgFrameMs * 0.88 + rawMs * 0.12;
    }
    if (
      !this.perfAutoDowngraded &&
      this.settings.graphicsQuality !== 'low' &&
      rawMs > 0 &&
      rawMs < 1000
    ) {
      if (this.avgFrameMs > 48) {
        this.slowFrameSeconds += Math.min(rawDt, 0.25);
        if (this.slowFrameSeconds >= 2.0) {
          this.perfAutoDowngraded = true;
          this.settings = { ...this.settings, graphicsQuality: 'low' };
          this.applyGraphicsPreset(GRAPHICS_PRESETS.low);
          this.pushNotice('تمّ تفعيل وضع الأداء السريع تلقائيًا لتحسين سلاسة الحركة.');
        }
      } else {
        this.slowFrameSeconds = Math.max(0, this.slowFrameSeconds - rawDt * 0.5);
      }
    }
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

    this.updateAmbientWorld(dt);

    if (this.phase === 'title') {
      this.updateTitleCamera(now * 0.001);
    } else if (this.phase === 'playing') {
      if (this.cinematics.isActive()) {
        const prevText = this.activeCinematicCaption?.text ?? null;
        const cine = this.cinematics.step(dt, {
          windStrength: this.weather.windStrength,
          threatLevel: this.computeNearbyThreat().level,
        });
        if (cine) {
          this.activeCinematicCaption = cine.finished ? null : cine.caption;
          this.camera.position.set(cine.camPos[0], cine.camPos[1], cine.camPos[2]);
          this.camera.lookAt(cine.lookAt[0], cine.lookAt[1], cine.lookAt[2]);
          this.camera.fov = THREE.MathUtils.damp(this.camera.fov, 58 + cine.fovZoomDelta, 6, dt);
          this.camera.updateProjectionMatrix();
          if (this.activeCinematicCaption?.text !== prevText || cine.finished) {
            this.emitHud();
          }
        }
        animatePlayerRig(
          this.playerRig,
          dt,
          0,
          true,
          false,
          this.survival.lanternOn,
          this.survival.flashlightOn,
          this.survival.maskOn,
          this.survival.amuletEquipped,
          0
        );
      } else {
        if (this.hitstopTimer > 0) {
          this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
        } else if (!this.modalOpen) {
          this.stepGameplay(dt, now * 0.001);
        }
        this.updateThirdPersonCamera(dt);
      }
    }

    this.renderFrame();

    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.1) {
      this.hudEmitAccum = 0;
      if (this.phase === 'playing') {
        this.emitHud();
      }
    }

    this.scheduleNextFrame();
  };

  private updateTitleCamera(t: number) {
    // Live 3D Middle Atlas twilight flyover framing the glowing Kasbah watchtower, arch, hearth & moonlit peaks
    const sway = Math.sin(t * 0.14) * 4.2;
    const cx = 1.2 + sway;
    const cz = 56.5 + Math.cos(t * 0.12) * 2.2;
    const cy = groundHeightAt(cx, cz) + 8.6 + Math.sin(t * 0.22) * 0.5;
    this.camera.position.set(cx, cy, cz);
    this.camera.lookAt(-1.5, 4.2, 26);
  }

  private updateAmbientWorld(dt: number) {
    const t = performance.now() * 0.001;
    const biome = getBiomeAt(this.playerX, this.playerZ);

    // Step dynamic Middle Atlas weather cycle & real-time celestial lighting system
    this.weather = stepWeatherState(this.weather, biome, dt);
    const isUnderground = biome === 'underground_caves' || biome === 'ancient_city';
    this.timeOfDay = advanceTimeOfDay(this.timeOfDay, this.settings.lightingCycle, dt, 0.085);
    const prevLightningFlash = this.lightning.flash;
    this.lightning = stepStormLightning(
      this.lightning,
      this.weather.rainIntensity,
      this.weather.snowIntensity,
      isUnderground,
      dt,
      Math.random()
    );
    if (prevLightningFlash < 0.45 && this.lightning.flash >= 0.45) {
      this.sound.playThunderRumble(this.lightning.flash);
    }
    const pulseFlash = Math.min(1, this.pulseVisualTimer / 0.45);
    const lightSample = evaluateDynamicLighting({
      timeOfDay: this.timeOfDay,
      biome,
      weatherCondition: this.weather.condition,
      indoorBlend: this.indoorBlend,
      lightningFlash: this.lightning.flash,
      pulseFlash,
    });
    this.latestLightSample = lightSample;

    // Update GPU environment & celestial shaders (sun, moon, stars, clouds, water glint, height fog, light shafts)
    this.materials.updateEnvironment(
      t,
      this.weather.windStrength,
      this.weather.wetness,
      this.weather.fogMultiplier
    );
    this.materials.updateDynamicLighting(lightSample);
    this.world.skyDome.position.set(this.camera.position.x, 0, this.camera.position.z);

    // Apply real-time directional Sun/Moon light, moving shadow frustum, hemisphere fill, rim & eye-adaptation
    const shadowAnchorX = this.phase === 'title' ? 0 : this.playerX;
    const shadowAnchorY = this.phase === 'title' ? 2.5 : this.playerY;
    const shadowAnchorZ = this.phase === 'title' ? 32 : this.playerZ;
    this.keyLight.color.setRGB(lightSample.keyColor[0], lightSample.keyColor[1], lightSample.keyColor[2]);
    this.keyLight.intensity = lightSample.keyIntensity;
    this.keyLight.position.set(
      shadowAnchorX + lightSample.keyDir[0] * 62,
      shadowAnchorY + lightSample.keyDir[1] * 62,
      shadowAnchorZ + lightSample.keyDir[2] * 62
    );
    this.keyLight.target.position.set(shadowAnchorX, shadowAnchorY, shadowAnchorZ);
    this.keyLight.target.updateMatrixWorld();

    this.hemiLight.color.setRGB(lightSample.hemiSky[0], lightSample.hemiSky[1], lightSample.hemiSky[2]);
    this.hemiLight.groundColor.setRGB(
      lightSample.hemiGround[0],
      lightSample.hemiGround[1],
      lightSample.hemiGround[2]
    );
    this.hemiLight.intensity = lightSample.hemiIntensity;

    const alpenglow = computeAlpenglowRimTint(
      this.timeOfDay,
      getAltitudeMeters(this.playerY),
      this.weather.visibility,
      biome
    );
    this.rimLight.color.setRGB(
      Math.min(1, lightSample.rimColor[0] + alpenglow.r * 0.35),
      Math.min(1, lightSample.rimColor[1] + alpenglow.g * 0.28),
      Math.min(1, lightSample.rimColor[2] + alpenglow.b * 0.25)
    );
    this.rimLight.intensity = lightSample.rimIntensity + alpenglow.intensityBoost;

    this.renderer.toneMappingExposure = THREE.MathUtils.damp(
      this.renderer.toneMappingExposure,
      lightSample.exposure,
      3.5,
      dt
    );

    // Smooth atmospheric fog color synced to live sun/moon horizon & biome
    _targetFogColor.setRGB(lightSample.fogColor[0], lightSample.fogColor[1], lightSample.fogColor[2]);
    _fogColor.copy(this.fog.color).lerp(_targetFogColor, 1 - Math.exp(-3.2 * dt));
    this.fog.color.copy(_fogColor);
    (this.scene.background as THREE.Color).copy(_fogColor);

    // Rockstar/GTA-style camera-frustum & distance LOD streaming:
    // Objects behind/outside the camera drop to low proxy / cull interior detail and promote instantly when viewed.
    const sprintLodBias = computeSprintLodBias(
      this.currentSpeed,
      this.currentSpeed >= 5.8 && !this.crouching,
      this.avgFrameMs
    );
    const memBudgetBias = computeMemoryBudgetLodBias(
      this.world.streamingLod.stats.lod0Detail + this.world.streamingLod.stats.lod1Proxy,
      this.avgFrameMs,
      this.settings.graphicsQuality
    );
    const biomeBorderBlend = computeBiomeTransitionBlend(this.playerX, this.playerZ).blend;
    const borderPreload = computeBiomeTransitionPreloadRadius(
      biomeBorderBlend,
      this.currentSpeed,
      this.avgFrameMs
    );
    const effectiveLodMult =
      (this.settings.graphicsQuality === 'low'
        ? this.activePreset.lodDistanceMult * 0.72
        : this.activePreset.lodDistanceMult) *
      memBudgetBias *
      borderPreload.preloadRadiusBoost;
    this.world.streamingLod.update(
      this.camera,
      effectiveLodMult,
      this.activeInterior?.id ?? null,
      computeWeatherVisibilityFactor(this.weather, biome),
      sprintLodBias
    );
    for (let i = 0; i < this.world.lodObjects.length; i++) {
      this.world.lodObjects[i].update(this.camera);
    }

    // Drifting multi-layered ground mist banks (opacity scaled by preset & weather)
    const moonGlint = computeMoonbeamMistGlint(
      this.timeOfDay,
      computeWeatherVisibilityFactor(this.weather, biome),
      this.weather.snowIntensity,
      t
    );
    const mistBaseOpacity = Math.min(
      0.82,
      0.48 * this.activePreset.mistOpacityMult * this.weather.fogMultiplier + moonGlint.mistOpacityBoost
    );
    this.world.mistSprites.forEach((sp, i) => {
      sp.position.x += Math.sin(t * 0.25 + i * 1.3) * dt * (0.35 * this.weather.windStrength);
      (sp.material as THREE.SpriteMaterial).opacity = mistBaseOpacity;
    });

    // Billowing waterfall plunge-pool spray sprites (wind/rain/time-of-day responsive)
    const wfMist = computeWaterfallMistDensity(
      this.weather.windStrength,
      this.weather.rainIntensity,
      this.timeOfDay
    );
    this.world.waterfallSpraySprites.forEach((sp, i) => {
      const cycle = (t * wfMist.driftSpeed + i * 0.22) % 1;
      sp.position.y = 0.6 + cycle * 2.4;
      const sc = (6.2 + cycle * 3.2) * wfMist.spreadScale;
      sp.scale.set(sc, sc * 0.68, 1);
      (sp.material as THREE.SpriteMaterial).opacity =
        Math.sin(cycle * Math.PI) * 0.52 * wfMist.opacityScale * this.activePreset.mistOpacityMult;
    });

    // Calm, serene harmonic bobbing & rolling for the moored alpine lake cedar rowboat
    if (this.world.lakeBoat) {
      this.world.lakeBoat.position.y = WATER_LEVEL + 0.08 + Math.sin(t * 1.15) * 0.032 + Math.cos(t * 0.65) * 0.015;
      this.world.lakeBoat.rotation.z = Math.sin(t * 0.92 + 0.6) * 0.034;
      this.world.lakeBoat.rotation.x = Math.cos(t * 0.78) * 0.022;
      this.world.lakeBoat.rotation.y = 0.62 + Math.sin(t * 0.32) * 0.045;
    }

    // Peaceful drifting golden fireflies hovering above the alpine lake (brighten warmly at dusk/night)
    if (this.world.lakeFireflies) {
      const ffPos = this.world.lakeFireflies.geometry.attributes.position as THREE.BufferAttribute;
      const ffBase = this.world.lakeFireflyBasePositions;
      const ffMat = this.world.lakeFireflies.material as THREE.PointsMaterial;
      ffMat.opacity = (0.14 + lightSample.lampGlowFactor * 0.68) * (0.88 + Math.sin(t * 2.4) * 0.12);
      for (let i = 0; i < ffPos.count; i++) {
        const bx = ffBase[i * 3];
        const by = ffBase[i * 3 + 1];
        const bz = ffBase[i * 3 + 2];
        ffPos.setXYZ(
          i,
          bx + Math.sin(t * 0.55 + i * 1.3) * 0.85,
          by + Math.sin(t * 0.95 + i * 0.9) * 0.28,
          bz + Math.cos(t * 0.48 + i * 1.7) * 0.85
        );
      }
      ffPos.needsUpdate = true;
    }

    // Flickering volumetric hearths + 3-slot dynamic PointLight pooling (closest 3 active anchors to camera)
    const cullDistSq = this.activePreset.lightCullDistance * this.activePreset.lightCullDistance;
    this.world.hearthFlames.forEach((f, idx) => {
      const s = 0.9 + Math.sin(t * 11 + idx * 2.1) * 0.12;
      f.scale.set(s, 0.92 + Math.cos(t * 14 + idx) * 0.18, s);
    });

    const camX = this.camera.position.x;
    const camZ = this.camera.position.z;
    const anchors = this.world.lightAnchors;
    // Select up to 3 closest light anchors within cull range without allocating per-frame arrays
    let bestIdx0 = -1, bestIdx1 = -1, bestIdx2 = -1;
    let bestD0 = cullDistSq, bestD1 = cullDistSq, bestD2 = cullDistSq;
    for (let i = 0; i < anchors.length; i++) {
      const a = anchors[i];
      const dx = a.x - camX;
      const dz = a.z - camZ;
      const dSq = dx * dx + dz * dz;
      if (dSq < bestD0) {
        bestD2 = bestD1; bestIdx2 = bestIdx1;
        bestD1 = bestD0; bestIdx1 = bestIdx0;
        bestD0 = dSq; bestIdx0 = i;
      } else if (dSq < bestD1) {
        bestD2 = bestD1; bestIdx2 = bestIdx1;
        bestD1 = dSq; bestIdx1 = i;
      } else if (dSq < bestD2) {
        bestD2 = dSq; bestIdx2 = i;
      }
    }
    const chosen = [bestIdx0, bestIdx1, bestIdx2];
    const localLampMult = 0.35 + lightSample.lampGlowFactor * 0.72;
    for (let slot = 0; slot < this.worldLightPool.length; slot++) {
      const pl = this.worldLightPool[slot];
      const ai = chosen[slot];
      if (ai >= 0) {
        const a = anchors[ai];
        pl.visible = true;
        pl.position.set(a.x, a.y, a.z);
        let flameScale = 1.0;
        if (a.flickerAmp >= 0.4) {
          const fc = computeBrazierFlickerColor(t, this.weather.windStrength, ai);
          pl.color.setRGB(fc.r, fc.g, fc.b);
          flameScale = fc.intensityScale;
        } else {
          pl.color.setHex(a.color);
        }
        pl.distance = a.distance;
        pl.decay = a.decay;
        const targetIntensity =
          (a.baseIntensity + Math.sin(t * 9.5 + ai * 1.7) * a.flickerAmp + Math.cos(t * 21.3 + ai) * (a.flickerAmp * 0.35)) *
          localLampMult *
          flameScale;
        this.worldPoolSmoothIntensity[slot] = THREE.MathUtils.damp(
          this.worldPoolSmoothIntensity[slot],
          targetIntensity,
          7.5,
          dt
        );
        pl.intensity = this.worldPoolSmoothIntensity[slot];
      } else {
        this.worldPoolSmoothIntensity[slot] = THREE.MathUtils.damp(this.worldPoolSmoothIntensity[slot], 0, 8, dt);
        pl.intensity = this.worldPoolSmoothIntensity[slot];
        pl.visible = pl.intensity > 0.04;
      }
    }

    // Physical Ayyur oil-lantern flame flicker + wind sway + Defensive Pulse golden burst
    if (this.playerRig) {
      const lf = evaluateLanternFlicker(t, this.weather.windStrength, this.survival.dread);
      const hearthGlow = computeHearthWarmthGlow(
        this.survival.inSafeZone,
        this.lastNearestFireDist,
        this.lastSanctuaryRadius,
        t
      );
      const lanternBase = this.survival.lanternOn ? (5.4 + lightSample.lampGlowFactor * 2.2) : 0;
      const pulseBoost = pulseFlash * 11.5;
      this.playerRig.lanternLight.intensity =
        lanternBase * lf.intensityMult + pulseBoost + hearthGlow.lanternFillBoost;
      this.playerRig.lanternLight.position.set(-0.42 + lf.offsetX, 1.32 + lf.offsetY, 0.48);
      this.playerRig.lanternLight.color.setRGB(
        1.0,
        THREE.MathUtils.clamp(0.64 + lf.warmShift * 0.05 + pulseFlash * 0.16 + hearthGlow.warmTintBlend * 0.12, 0.52, 0.94),
        THREE.MathUtils.clamp(0.24 + lf.warmShift * 0.04 + pulseFlash * 0.22 - hearthGlow.warmTintBlend * 0.06, 0.14, 0.65)
      );
      const fogHalo = evaluateLanternFogHalo(
        computeWeatherVisibilityFactor(this.weather, biome),
        this.weather.fogMultiplier,
        this.weather.wetness,
        this.survival.dread
      );
      this.playerRig.lanternHalo.scale.setScalar(
        (0.84 + (lf.intensityMult - 1) * 0.45 + pulseFlash * 0.85) * fogHalo.haloScaleMult
      );
      (this.playerRig.lanternHalo.material as THREE.SpriteMaterial).opacity =
        this.survival.lanternOn ? fogHalo.haloOpacity : 0;

      // Aim Signal Flashlight SpotLight & Volumetric Beam smoothly along Ayyur's camera look direction
      if (this.survival.flashlightOn) {
        const flStress = evaluateFlashlightStress(
          t,
          this.survival.dread,
          this.survival.temperature,
          this.survival.battery
        );
        const relYaw = this.camYaw - this.playerYaw + flStress.tremorYaw;
        const relPitch = this.camPitch + flStress.tremorPitch;
        const aimDist = 14;
        const aimX = Math.sin(relYaw) * aimDist * Math.cos(relPitch * 0.5);
        const aimY = 1.38 - Math.sin(relPitch) * 6.5;
        const aimZ = Math.cos(relYaw) * aimDist * Math.cos(relPitch * 0.5);
        this.playerRig.flashlightTarget.position.set(aimX, aimY, aimZ);
        this.playerRig.flashlightTarget.updateMatrixWorld();
        this.playerRig.flashlightLight.intensity *= flStress.intensityMult;
        this.playerRig.flashlightBeam.rotation.set(relPitch * 0.48, relYaw, 0);
        const beamMat = this.playerRig.flashlightBeam.material as THREE.ShaderMaterial;
        beamMat.uniforms.uOpacity.value =
          (0.06 + lightSample.lampGlowFactor * 0.12) * flStress.beamOpacityMult;
      }
    }

    // Rotating subterranean astrolabe rings & bobbing clues
    this.world.astrolabeRings.forEach((ring, i) => {
      ring.rotation.y += dt * (0.28 + i * 0.16) * (i % 2 === 0 ? 1 : -1);
      ring.rotation.x += dt * (0.14 + i * 0.09);
    });
    this.world.clueMeshes.forEach((gem, id) => {
      gem.rotation.y += dt * 1.5;
      const found = this.story.foundClues.includes(id);
      gem.scale.setScalar(found ? 0.65 : this.survival.lanternOn ? 1.25 : 0.9);
    });

    // Animate new World Landmarks (shrines, lit braziers, hinged chests, wind banners, night stars & aurora)
    if (this.world.landmarks) {
      const nightFactor = Math.max(0, Math.min(1, lightSample.lampGlowFactor * 1.15 - 0.15));
      const landmarkVis = computeWeatherVisibilityFactor(this.weather, biome);

      this.world.landmarks.shrines.forEach((sv, idx) => {
        const dist = Math.hypot(sv.x - this.playerX, sv.z - this.playerZ);
        const beacon = computeLandmarkBeaconGlow(dist, landmarkVis, nightFactor, sv.activated);
        const resPulse = computeShrineResonancePulse(dist, sv.activated, this.survival.detectorOn, t);
        sv.orb.rotation.y += dt * (sv.activated ? 2.1 : 0.85) * resPulse.spinSpeedMult;
        sv.orb.position.y = 1.48 + Math.sin(t * beacon.pulseSpeed + idx.length) * resPulse.bobAmplitude;
        const orbMat = sv.orb.material as THREE.MeshStandardMaterial;
        orbMat.emissiveIntensity = beacon.emissiveIntensity + resPulse.emissiveBoost;
        const haloMat = sv.halo.material as THREE.SpriteMaterial;
        haloMat.opacity = beacon.haloOpacity;
        const hScale =
          beacon.haloScale *
          resPulse.haloScaleMult *
          (1 + Math.sin(t * beacon.pulseSpeed + idx.length) * 0.06);
        sv.halo.scale.set(hScale, hScale, 1);
        if (sv.activated) {
          const s = 0.92 + Math.sin(t * 10.5) * 0.12;
          sv.flame.scale.set(s, 0.94 + Math.cos(t * 13) * 0.15, s);
        }
      });

      this.world.landmarks.braziers.forEach((bv, key) => {
        if (bv.lit) {
          const dyn = computeBrazierFlameDynamics(
            this.weather.windStrength,
            this.weather.rainIntensity,
            t,
            key.length
          );
          bv.flame.scale.set(dyn.scaleX, dyn.scaleY, dyn.scaleZ);
          bv.flame.rotation.set(dyn.leanX, 0, dyn.leanZ);
        }
      });

      this.world.landmarks.chests.forEach((cv) => {
        if (cv.opened && cv.openProgress < 1) {
          cv.openProgress = Math.min(1, cv.openProgress + dt * 2.6);
          const ease = cv.openProgress * cv.openProgress * (3 - 2 * cv.openProgress);
          cv.lidPivot.rotation.x = -ease * 1.45;
        } else if (!cv.opened) {
          cv.glint.rotation.y += dt * 2.0;
        }
      });

      // Wind-swept Amazigh woven banners (gust-responsive flutter)
      for (let i = 0; i < this.world.landmarks.windBanners.length; i++) {
        const b = this.world.landmarks.windBanners[i];
        const ph = (b.userData.phase as number) || i;
        const flutter = computeWindBannerFlutter(this.weather.windStrength, t, ph);
        b.rotation.z = flutter.rotZ;
        b.rotation.x = flutter.rotX;
        b.scale.x = flutter.gustScale;
      }

      // Twinkling Middle Atlas starfield & alpine aurora veil (fade in cleanly at dusk/night)
      const starMat = this.world.landmarks.starField.material as THREE.PointsMaterial;
      starMat.opacity = isUnderground ? 0 : nightFactor * (0.72 + Math.sin(t * 1.8) * 0.08);
      this.world.landmarks.starField.visible = starMat.opacity > 0.03;
      this.world.landmarks.starField.position.set(this.camera.position.x, 0, this.camera.position.z);

      const auroraMat = this.world.landmarks.auroraVeil.material as THREE.ShaderMaterial;
      auroraMat.uniforms.uTime.value = t;
      auroraMat.uniforms.uOpacity.value = isUnderground ? 0 : nightFactor * 0.24;
      this.world.landmarks.auroraVeil.visible = !isUnderground && nightFactor > 0.15;
    }

    // Articulated NPC chest breathing, arm sway, lantern motion & smooth head-tracking toward Ayyur
    this.npcRigs.forEach((npc, i) => {
      animateNpcRig(npc, t, dt, this.playerX, this.playerZ, i);
    });

    // Pooled dynamic weather precipitation particles (adapts between mountain rain & alpine snow)
    const isRainDominant = this.weather.rainIntensity > this.weather.snowIntensity + 0.1;
    const weatherScale = computeWeatherParticleScale(
      this.weather.fogMultiplier,
      this.weather.snowIntensity,
      this.weather.rainIntensity
    );
    const pMat = this.world.ambientParticles.material as THREE.PointsMaterial;
    pMat.color.setHex(isRainDominant ? 0x9ab8d4 : 0xe0ebf6);
    pMat.size = (isRainDominant ? 0.28 : 0.38) * weatherScale.sizeMult;
    const baseOpacity = isRainDominant
      ? 0.42 + this.weather.rainIntensity * 0.25
      : 0.34 + this.weather.snowIntensity * 0.32;
    pMat.opacity = Math.min(0.92, baseOpacity * weatherScale.opacityMult);

    const fallSpeed = isRainDominant ? 7.8 : 1.35;
    const windDrift = this.weather.windStrength * (isRainDominant ? 2.4 : 1.15);
    const pos = this.world.ambientParticles.geometry.attributes.position as THREE.BufferAttribute;
    const base = this.world.particleBasePositions;
    const activeWeatherCount = Math.min(
      pos.count,
      Math.max(32, Math.floor(pos.count * this.activePreset.particleRatio * weatherScale.countMult))
    );
    this.world.ambientParticles.geometry.setDrawRange(0, activeWeatherCount);
    for (let i = 0; i < activeWeatherCount; i++) {
      const bx = base[i * 3];
      const by = base[i * 3 + 1];
      const bz = base[i * 3 + 2];
      const fall = (t * fallSpeed + i * 0.37) % 16;
      pos.setXYZ(
        i,
        bx + Math.sin(t * 0.7 + i) * windDrift + (isRainDominant ? fall * 0.22 : 0),
        Math.max(groundHeightAt(bx, bz) + 0.3, by - fall + 6.5),
        bz + Math.cos(t * 0.6 + i) * windDrift
      );
    }
    pos.needsUpdate = true;

    // Pooled rising warm hearth embers & windblown forest dust/leaves
    const ePos = this.world.emberLeafParticles.geometry.attributes.position as THREE.BufferAttribute;
    const eBase = this.world.emberBasePositions;
    const activeEmberCount = Math.min(
      ePos.count,
      Math.max(24, Math.floor(ePos.count * this.activePreset.particleRatio * weatherScale.countMult))
    );
    this.world.emberLeafParticles.geometry.setDrawRange(0, activeEmberCount);
    for (let i = 0; i < activeEmberCount; i++) {
      const bx = eBase[i * 3];
      const by = eBase[i * 3 + 1];
      const bz = eBase[i * 3 + 2];
      const isHearthEmber = i < 110;
      if (isHearthEmber) {
        const rise = (t * 0.95 + i * 0.43) % 5.2;
        ePos.setXYZ(
          i,
          bx + Math.sin(t * 1.9 + i) * 0.45 * this.weather.windStrength,
          by + rise * 0.85,
          bz + Math.cos(t * 1.6 + i) * 0.45
        );
      } else {
        ePos.setXYZ(
          i,
          bx + Math.sin(t * 0.55 + i) * 2.2 * this.weather.windStrength,
          by + Math.sin(t * 0.9 + i * 0.7) * 0.6,
          bz + Math.cos(t * 0.48 + i) * 2.0
        );
      }
    }
    ePos.needsUpdate = true;

    // Exposure is already smoothly adapted above from dynamic celestial lightSample.exposure!

    // Subtle fog- & proximity-adaptive shimmer on undiscovered story clues
    const clueVis = computeWeatherVisibilityFactor(this.weather, biome);
    for (let i = 0; i < this.world.interactables.length; i++) {
      const it = this.world.interactables[i];
      if (it.kind === 'clue' && !it.collected && it.mesh) {
        const dClue = Math.hypot(this.playerX - it.x, this.playerZ - it.z);
        const shimmer = computeClueBeaconShimmer(dClue, clueVis, t + i * 0.7);
        it.mesh.scale.setScalar(shimmer.scalePulse);
      }
    }

    // Update GPU post-processing dynamic uniforms (sprint/pulse motion blur, threat tension, hearth warmth)
    if (this.postProcessing) {
      const isSprintingNow =
        this.phase === 'playing' &&
        !this.modalOpen &&
        (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight')) &&
        this.currentSpeed > 6.2;
      const motionBlur = Math.min(
        1,
        (isSprintingNow ? 0.55 : 0) + (this.pulseVisualTimer > 0 ? 0.85 * (this.pulseVisualTimer / 0.72) : 0)
      );
      const threatLevel = this.phase === 'playing' ? this.computeNearbyThreat().level : 0;
      const exhaustion =
        this.phase === 'playing'
          ? computePhysicalExhaustionState(
              this.survival.health,
              this.survival.stamina,
              this.survival.inSafeZone
            )
          : null;
      const combinedThreat = Math.min(1, Math.max(threatLevel, exhaustion ? exhaustion.vignetteBoost : 0));
      const hearthGlowPost = computeHearthWarmthGlow(
        this.survival.inSafeZone,
        this.lastNearestFireDist,
        this.lastSanctuaryRadius,
        t
      );
      const thermalTint = computeThermalVignetteTint(
        this.survival.temperature,
        this.survival.inSafeZone,
        this.survival.lanternOn,
        hearthGlowPost.warmTintBlend
      );
      const pulseAberration = computePulseChromaticAberration(
        this.pulseVisualTimer,
        this.damageFlash,
        this.survival.dread
      );
      const playerBiome = getBiomeAt(this.playerX, this.playerZ);
      const subFocus = computeSubterraneanFocusProfile(
        playerBiome,
        this.indoorBlend,
        this.survival.lanternOn
      );
      const lightningGrade = computeLightningAfterimageGrade(
        this.lightning.flash,
        this.indoorBlend,
        playerBiome
      );
      this.postProcessing.updateDynamic(
        motionBlur,
        Math.min(
          1,
          combinedThreat +
            pulseAberration.threatPulseBoost +
            subFocus.vignetteDarken * 0.25 +
            lightningGrade.coolDesaturate * 0.3
        ),
        Math.max(0, thermalTint.warmthBoost - lightningGrade.exposureLift * 0.2)
      );
    }

    // Pulse shockwave ring expansion
    if (this.pulseVisualTimer > 0) {
      this.pulseVisualTimer = Math.max(0, this.pulseVisualTimer - dt);
      const p = 1 - this.pulseVisualTimer / 0.72;
      const scale = 1 + p * 12.5;
      this.playerRig.pulseRing.visible = true;
      this.playerRig.pulseRing.scale.set(scale, scale, scale);
      (this.playerRig.pulseRing.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.85;
    } else {
      this.playerRig.pulseRing.visible = false;
    }
  }

  private stepGameplay(dt: number, elapsed: number) {
    this.elapsedSeconds += dt;
    if (this.noticeTimer > 0) {
      this.noticeTimer -= dt;
      if (this.noticeTimer <= 0) this.noticeText = null;
    }
    if (this.worldEventDisplayTimer > 0) {
      this.worldEventDisplayTimer -= dt;
      if (this.worldEventDisplayTimer <= 0) this.worldEventLabel = null;
    }
    if (this.interactAnimTimer > 0) this.interactAnimTimer = Math.max(0, this.interactAnimTimer - dt);
    if (this.pulseCastTimer > 0) this.pulseCastTimer = Math.max(0, this.pulseCastTimer - dt);
    if (this.damageFlash > 0) this.damageFlash = Math.max(0, this.damageFlash - dt * 1.8);
    if (this.trauma > 0) this.trauma = Math.max(0, this.trauma - dt * 1.45);

    // Optional Q/R keyboard camera turn assist
    if (this.keys.has('KeyQ')) this.camYaw += 1.9 * dt;
    if (this.keys.has('KeyR')) this.camYaw -= 1.9 * dt;

    let actualSpeed = 0;
    let isSprinting = false;

    // 0. Active Ledge Climb / Mantle Arc (plays Ayyur's Climb skeletal clip!)
    if (this.activeClimb) {
      this.activeClimb.elapsed += dt;
      const u = Math.min(1, this.activeClimb.elapsed / this.activeClimb.duration);
      const ease = u * u * (3 - 2 * u);
      const { ledge, startX, startY, startZ } = this.activeClimb;
      this.playerX = THREE.MathUtils.lerp(startX, ledge.topX, ease);
      this.playerZ = THREE.MathUtils.lerp(startZ, ledge.topZ, ease);
      // Rise swiftly up rock face then crest over ledge lip
      const lift = Math.pow(ease, 0.72);
      this.playerY = THREE.MathUtils.lerp(startY, ledge.topY, lift) + Math.sin(u * Math.PI) * 0.28;
      this.playerYaw = ledge.facingYaw;
      this.isGrounded = true;
      this.currentSpeed = 0;

      if (u >= 1) {
        this.playerX = ledge.topX;
        this.playerY = ledge.topY;
        this.playerZ = ledge.topZ;
        this.playerVelX = 0;
        this.playerVelZ = 0;
        this.activeClimb = null;
        this.playerRig.squashY = 0.86;
      }
    } else {
      // 1. Movement input in camera-relative XZ plane (keyboard + mobile virtual joystick)
      let moveForward = this.touchMoveY;
      let moveRight = this.touchMoveX;
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) moveForward += 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) moveForward -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveRight += 1;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) moveRight -= 1;

      const isMoving = Math.hypot(moveForward, moveRight) > 0.05;
      const wantsSprint =
        (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.touchSprint) &&
        !this.crouching;
      isSprinting = wantsSprint && isMoving && this.survival.stamina > 3;

      const baseSpeed = this.crouching ? 3.0 : isSprinting ? 7.9 : 5.1;
      let desiredVx = 0;
      let desiredVz = 0;
      if (isMoving) {
        const fwdX = Math.sin(this.camYaw);
        const fwdZ = Math.cos(this.camYaw);
        const rightX = -fwdZ;
        const rightZ = fwdX;
        let dx = fwdX * moveForward + rightX * moveRight;
        let dz = fwdZ * moveForward + rightZ * moveRight;
        const len = Math.hypot(dx, dz) || 1;
        dx /= len;
        dz /= len;
        const slopeProfile = this.activeInterior
          ? { speedMult: 1.0, staminaCostMult: 1.0, grade: 0 }
          : computeSlopeMovementProfile(getTerrainSlope(this.playerX, this.playerZ), dx, dz);
        this.lastSlopeStaminaMult = slopeProfile.staminaCostMult;
        desiredVx = dx * baseSpeed * slopeProfile.speedMult;
        desiredVz = dz * baseSpeed * slopeProfile.speedMult;

        const prevYaw = this.playerYaw;
        const targetYaw = Math.atan2(dx, dz);
        let diff = targetYaw - this.playerYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.playerYaw += diff * (1 - Math.exp(-10.5 * dt));
        const rawTurnVel = THREE.MathUtils.clamp((this.playerYaw - prevYaw) / Math.max(dt, 0.004), -6, 6);
        this.playerTurnVelocity = THREE.MathUtils.damp(this.playerTurnVelocity, rawTurnVel, 9, dt);
      } else {
        this.lastSlopeStaminaMult = 1.0;
        this.playerTurnVelocity = THREE.MathUtils.damp(this.playerTurnVelocity, 0, 11, dt);
      }

      // 2. Realistic Middle Atlas slope physics (slower uphill, contour-slide on steep cliffs, gentle slip on sheer rock)
      const onManmadeDeck = this.isOnManmadeDeck(this.playerX, this.playerZ, this.playerY);
      const slopeWeather = {
        wetness: this.weather.wetness,
        snowIntensity: this.weather.snowIntensity,
      };
      const slopeMove = computeSlopeMovement(
        this.playerX,
        this.playerZ,
        desiredVx,
        desiredVz,
        onManmadeDeck,
        slopeWeather
      );
      const surfaceTraction = onManmadeDeck
        ? null
        : computeSurfaceTraction(
            this.weather.wetness,
            this.weather.snowIntensity,
            slopeMove.slopeAngleDeg
          );
      this.currentUphillGrade = THREE.MathUtils.damp(
        this.currentUphillGrade,
        isMoving ? slopeMove.uphillGrade : 0,
        8,
        dt
      );
      if (isSprinting && slopeMove.staminaMult > 1.05) {
        this.survival.stamina = Math.max(
          0,
          this.survival.stamina - (slopeMove.staminaMult - 1) * 11 * dt
        );
      }

      // Grounded velocity inertia for smooth, weighty acceleration & deceleration
      const baseAccelRate = !this.isGrounded ? 5.5 : isMoving ? 15.0 : 13.5;
      const accelRate = this.isGrounded && surfaceTraction ? baseAccelRate * surfaceTraction.accelScale : baseAccelRate;
      this.playerVelX = THREE.MathUtils.damp(this.playerVelX, slopeMove.vx, accelRate, dt);
      this.playerVelZ = THREE.MathUtils.damp(this.playerVelZ, slopeMove.vz, accelRate, dt);
      if (!isMoving && Math.hypot(this.playerVelX, this.playerVelZ) < 0.04) {
        this.playerVelX = 0;
        this.playerVelZ = 0;
      }

      // 3. Build height-aware active circle colliders (block walking through stone terrace sides until climbed!)
      const activeCircles = this.activeCircleColliders;
      activeCircles.length = 0;
      const baseCircles = this.world.collidersCircle;
      for (let i = 0; i < baseCircles.length; i++) {
        activeCircles.push(baseCircles[i]);
      }
      if (this.world.landmarks) {
        const plats = this.world.landmarks.climbPlatforms;
        for (let i = 0; i < plats.length; i++) {
          const plat = plats[i];
          if (this.playerY < plat.topY - 0.55) {
            activeCircles.push({
              id: `terrace_wall_${plat.id}`,
              x: plat.x,
              z: plat.z,
              radius: Math.max(1.2, plat.radius - 0.2),
            });
          }
        }
      }

      // 4. Substepped swept collision resolution (zero wall clipping or corner tunneling!)
      const resolved = moveWithSubsteppedCollisions(
        this.playerX,
        this.playerZ,
        this.playerVelX * dt,
        this.playerVelZ * dt,
        0.48,
        activeCircles,
        this.world.collidersBox
      );
      const movedX = resolved.x - this.playerX;
      const movedZ = resolved.z - this.playerZ;
      actualSpeed = Math.hypot(movedX, movedZ) / Math.max(dt, 0.001);
      if (resolved.collided && dt > 0.0005) {
        // Project inertia cleanly onto post-collision wall slide direction
        this.playerVelX = movedX / dt;
        this.playerVelZ = movedZ / dt;
      }
      this.currentSpeed = actualSpeed;
      if (this.isGrounded && actualSpeed > 0.4) {
        this.walkBobPhase += dt * (isSprinting ? 11.2 : 7.6);
      }
      this.playerX = resolved.x;
      this.playerZ = resolved.z;

      // Detect whether Ayyur is inside any walk-in Kasbah house, shelter, or storeroom
      const prevInteriorId = this.activeInterior?.id ?? null;
      const nextInterior = findActiveInteriorZone(this.playerX, this.playerZ, this.world.interiorZones);
      this.activeInterior = nextInterior;
      if (nextInterior && nextInterior.id !== prevInteriorId) {
        this.pushNotice(`دخلتَ إلى: ${nextInterior.name}`);
      }
      this.indoorBlend = THREE.MathUtils.damp(this.indoorBlend, nextInterior ? 1 : 0, 6.2, dt);

      // 5. Ground detection (including Pier, Bridge & Climb Terraces), coyote time, buffered jump & gravity
      const groundY = this.getWalkableGroundY(this.playerX, this.playerZ, this.playerY);
      if (this.isGrounded) {
        this.coyoteTimer = 0.1;
      } else {
        this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
      }
      if (this.jumpBufferTimer > 0) {
        this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
        if (this.coyoteTimer > 0 && this.survival.stamina > 8) {
          this.playerVy = 7.4;
          this.isGrounded = false;
          this.coyoteTimer = 0;
          this.jumpBufferTimer = 0;
          this.crouching = false;
          this.playerRig.squashY = 1.18;
          this.survival.stamina = Math.max(0, this.survival.stamina - 8);
        }
      }

      if (!this.isGrounded) {
        this.playerVy -= 19.5 * dt;
        this.playerY += this.playerVy * dt;
        if (this.playerY <= groundY) {
          this.playerY = groundY;
          this.playerVy = 0;
          this.isGrounded = true;
          this.playerRig.squashY = 0.8;
          const landBiome = getBiomeAt(this.playerX, this.playerZ);
          const landSurf = this.detectFootstepSurface(landBiome);
          this.sound.playFootstep(landSurf, 1.38, computeFootstepWeatherModulation(this.weather.windStrength, this.weather.wetness, this.weather.snowIntensity), computeSubterraneanAcousticProfile(landBiome, this.indoorBlend));
          this.footstepVfx.emitLanding(
            this.playerX,
            this.playerY,
            this.playerZ,
            this.playerYaw,
            landSurf,
            getTerrainSlope(this.playerX, this.playerZ),
            {
              wetness: this.weather.wetness,
              snowIntensity: this.weather.snowIntensity,
              windStrength: this.weather.windStrength,
            }
          );
        }
      } else {
        this.playerY = THREE.MathUtils.damp(this.playerY, groundY, 20, dt);
      }
    }

    // Subtle procedural head look-at toward nearby NPC or interactable within 6m
    let headLookYaw = 0;
    if (this.nearestInteractable && !this.activeClimb) {
      const dx = this.nearestInteractable.x - this.playerX;
      const dz = this.nearestInteractable.z - this.playerZ;
      const targetAngle = Math.atan2(dx, dz) - this.playerYaw;
      let rel = targetAngle;
      while (rel > Math.PI) rel -= Math.PI * 2;
      while (rel < -Math.PI) rel += Math.PI * 2;
      headLookYaw = THREE.MathUtils.clamp(rel * 0.65, -0.45, 0.45);
    }

    // Update Ayyur 3D rig with all 9 skeletal clips + slope posture lean + head look-at + snow/mud boot sink
    const snowDrift = computeSnowDriftDepth(
      this.playerX,
      this.playerZ,
      this.weather.snowIntensity,
      this.weather.windStrength
    );
    const footSink = computeFootprintSinkOffset(
      snowDrift.depthMeters,
      this.weather.wetness,
      this.currentBiome,
      this.isGrounded && this.activeClimb === null,
      actualSpeed,
      this.indoorBlend
    );
    this.playerRig.root.position.set(this.playerX, this.playerY - footSink.sinkOffsetY, this.playerZ);
    this.playerRig.root.rotation.y = this.playerYaw;
    animatePlayerRig(
      this.playerRig,
      dt,
      actualSpeed,
      this.isGrounded,
      this.crouching,
      this.survival.lanternOn,
      this.survival.flashlightOn,
      this.survival.maskOn,
      this.survival.amuletEquipped,
      this.playerTurnVelocity,
      {
        isClimbing: this.activeClimb !== null,
        interactTimer: this.interactAnimTimer,
        pulseCastTimer: this.pulseCastTimer,
        headLookYaw,
        uphillGrade: this.currentUphillGrade,
        stamina: this.survival.stamina,
        temperature: this.survival.temperature,
        health: this.survival.health,
        windStrength: this.weather.windStrength,
        isSprinting,
      }
    );

    const biome = getBiomeAt(this.playerX, this.playerZ);
    if (!this.story.visitedBiomes.includes(biome)) {
      this.story = { ...this.story, visitedBiomes: [...this.story.visitedBiomes, biome] };
      this.cb.onStoryChange({ ...this.story });
      this.pushNotice(`اكتشفتَ منطقة جديدة: ${BIOME_CATALOG[biome].title} — ${BIOME_CATALOG[biome].amazighName}`);
    }

    // Phase-locked realistic visual + audio footsteps (exact left/right boot heel-strike sync!)
    const triggerFootstep = (footSide: -1 | 1) => {
      const surf = this.detectFootstepSurface(biome);
      const intensity = this.crouching ? 0.54 : isSprinting ? 1.22 : 0.88;
      this.sound.playFootstep(surf, intensity, computeFootstepWeatherModulation(this.weather.windStrength, this.weather.wetness, this.weather.snowIntensity), computeSubterraneanAcousticProfile(biome, this.indoorBlend));
      // Offset boot contact left/right along Ayyur's hip width + slight forward stride placement
      const rightX = Math.cos(this.playerYaw);
      const rightZ = -Math.sin(this.playerYaw);
      const fwdX = Math.sin(this.playerYaw);
      const fwdZ = Math.cos(this.playerYaw);
      const footX = this.playerX + rightX * (0.14 * footSide) + fwdX * 0.1;
      const footZ = this.playerZ + rightZ * (0.14 * footSide) + fwdZ * 0.1;
      const footY = this.getWalkableGroundY(footX, footZ, this.playerY);
      this.footstepVfx.emitStep(
        footX,
        footY,
        footZ,
        this.playerYaw,
        surf,
        footSide,
        intensity,
        getTerrainSlope(footX, footZ),
        {
          wetness: this.weather.wetness,
          snowIntensity: this.weather.snowIntensity,
          windStrength: this.weather.windStrength,
          nightFactor: Math.max(0, Math.min(1, this.latestLightSample.lampGlowFactor * 1.15 - 0.15)),
        },
        isSprinting
      );
    };

    if (this.isGrounded && !this.activeClimb && actualSpeed > 0.45) {
      const gp = this.playerRig.gaitPhase;
      if (gp >= 0) {
        const prev = this.lastGaitPhase;
        if (prev >= 0) {
          const crossed = (mark: number) =>
            prev <= gp ? prev < mark && gp >= mark : prev < mark || gp >= mark;
          if (crossed(0.42)) {
            triggerFootstep(-1); // Left heel strike (matches sampleGaitLeg swingEnd = 0.42)
          } else if (crossed(0.92)) {
            triggerFootstep(1); // Right heel strike (offset by half cycle)
          }
        }
        this.lastGaitPhase = gp;
      } else {
        // Distance fallback before GLB finishes loading
        this.stepDistAccum += actualSpeed * dt;
        const stepStride = this.crouching ? 1.25 : isSprinting ? 1.75 : 1.45;
        if (this.stepDistAccum >= stepStride) {
          this.stepDistAccum = 0;
          this.fallbackFootSide = this.fallbackFootSide === 1 ? -1 : 1;
          triggerFootstep(this.fallbackFootSide);
        }
      }
    } else {
      this.lastGaitPhase = -1;
    }

    this.footstepVfx.update(dt);

    // 4. Survival update (lit trail braziers also act as warm safe fire zones with expanding sanctuary radius!)
    const litBrazierCount = this.story.litBraziers.length;
    const brazierRadius = computeSanctuaryRecoveryBonus(true, litBrazierCount, 0).warmthRadiusMeters;
    let nearestFireDist = Number.POSITIVE_INFINITY;
    for (const b of TRAIL_BRAZIERS) {
      if (!this.story.litBraziers.includes(b.id)) continue;
      const d = Math.hypot(this.playerX - b.x, this.playerZ - b.z);
      if (d < nearestFireDist) nearestFireDist = d;
    }
    const safeHearth = isPointInSafeHearth(this.playerX, this.playerZ);
    if (safeHearth) {
      const hd = Math.hypot(this.playerX - safeHearth.x, this.playerZ - safeHearth.z);
      if (hd < nearestFireDist) nearestFireDist = hd;
    }
    this.lastNearestFireDist = nearestFireDist;
    this.lastSanctuaryRadius = brazierRadius;
    const nearLitBrazier = nearestFireDist <= brazierRadius;
    const inSafeZone = safeHearth !== null || nearLitBrazier;
    const preThreat = this.computeNearbyThreat().level;
    this.survival = stepSurvival(this.survival, {
      dt,
      biome,
      inSafeZone,
      isMoving: actualSpeed > 0.3,
      isSprinting,
      isCrouching: this.crouching,
      nearbyThreatLevel: preThreat,
      litBrazierCount,
      distanceToFire: Number.isFinite(nearestFireDist) ? nearestFireDist : undefined,
      slopeStaminaMult: this.lastSlopeStaminaMult,
      altitudeMeters: getAltitudeMeters(this.playerY),
    });
    if (
      !this.lowBatteryWarned &&
      isLowBatteryWarning(
        this.survival.battery,
        this.survival.flashlightOn || this.survival.detectorOn
      )
    ) {
      this.lowBatteryWarned = true;
      this.sound.playLowBatteryAlert();
      this.pushNotice('تحذير: طاقة البطارية منخفضة (أقل من 18%) — الجأ إلى موقد آمن أو خلية شحن.');
    } else if (this.lowBatteryWarned && this.survival.battery >= LOW_BATTERY_RESET_THRESHOLD) {
      this.lowBatteryWarned = false;
    }
    let nearestCreatureDist = 999;
    for (let i = 0; i < this.creatures.length; i++) {
      const c = this.creatures[i];
      const d = Math.hypot(c.x - this.playerX, c.z - this.playerZ);
      if (d < nearestCreatureDist) nearestCreatureDist = d;
    }
    const hbMix = computeCreatureHeartbeatMix(nearestCreatureDist, this.survival.dread, inSafeZone);
    const hbInterval = computeHeartbeatInterval(this.survival.dread, this.survival.health, inSafeZone);
    const effectiveInterval =
      hbInterval !== null
        ? hbInterval
        : hbMix.active
          ? Number((60 / hbMix.bpm).toFixed(3))
          : null;
    if (effectiveInterval !== null) {
      this.heartbeatTimer -= dt;
      if (this.heartbeatTimer <= 0) {
        const intensity = Math.max(
          hbMix.heartbeatGain,
          this.survival.dread > 0.65 ? (this.survival.dread - 0.5) * 1.6 : 0,
          this.survival.health < 25 ? (25 - this.survival.health) / 25 : 0
        );
        this.sound.playHeartbeatPulse(Math.max(0.35, Math.min(1, intensity)));
        this.heartbeatTimer = effectiveInterval;
      }
    } else {
      this.heartbeatTimer = 0;
    }
    const frostInt = computeFrostShiverIntensity(this.survival.temperature, inSafeZone);
    if (frostInt > 0) {
      this.frostShiverTimer -= dt;
      if (this.frostShiverTimer <= 0) {
        this.sound.playFrostShiver(frostInt);
        this.trauma = Math.max(this.trauma, 0.06 * frostInt);
        this.frostShiverTimer = 3.4 - frostInt * 1.3;
      }
    } else {
      this.frostShiverTimer = 0;
    }

    // 5. Creature AI update (with atmospheric weather visibility & wind acoustic masking)
    const weatherVisibility = computeWeatherVisibilityFactor(this.weather, biome);
    const aiRes = stepCreatures(
      this.creatures,
      {
        x: this.playerX,
        z: this.playerZ,
        yaw: this.playerYaw,
        crouching: this.crouching,
        sprinting: isSprinting,
        lanternOn: this.survival.lanternOn,
        flashlightOn: this.survival.flashlightOn,
        inSafeZone,
        weatherVisibility,
        windStrength: this.weather.windStrength,
        distanceToFire: Number.isFinite(nearestFireDist) ? nearestFireDist : undefined,
        warmthRadiusMeters: brazierRadius,
        hasLineOfSight: (cx, cz, px, pz) =>
          hasLineOfSight2D(cx, cz, px, pz, this.world.collidersBox),
      },
      dt
    );
    this.creatures = aiRes.creatures;
    if (aiRes.triggeredAlert) {
      let nearestAlert = this.creatures[0];
      let nearestDist = Infinity;
      for (const cr of this.creatures) {
        if (cr.state === 'detect' || cr.state === 'investigate' || cr.state === 'chase') {
          const d = Math.hypot(cr.x - this.playerX, cr.z - this.playerZ);
          if (d < nearestDist) {
            nearestDist = d;
            nearestAlert = cr;
          }
        }
      }
      if (nearestAlert && nearestDist < Infinity) {
        const dx = nearestAlert.x - this.playerX;
        const dz = nearestAlert.z - this.playerZ;
        const rightX = Math.cos(this.playerYaw);
        const rightZ = -Math.sin(this.playerYaw);
        const pan = Math.max(-1, Math.min(1, (dx * rightX + dz * rightZ) / Math.max(1, nearestDist)));
        this.sound.playThreatWhisper(pan, Math.max(0.45, 1 - nearestDist / 32));
        const nightWeight = this.latestLightSample.lampGlowFactor;
        for (const mate of this.creatures) {
          if (mate.id === nearestAlert.id || mate.state === 'chase' || mate.state === 'stunned') continue;
          const packDist = Math.hypot(mate.x - nearestAlert.x, mate.z - nearestAlert.z);
          const prop = computePackAlertPropagation(0.88, packDist, nightWeight, this.pulseTimer > 0);
          if (prop.shouldInvestigate) {
            mate.state = 'investigate';
            mate.alertTimer = Math.max(mate.alertTimer, 4.5 * prop.propagatedAlert);
          }
        }
      }
    }
    if (aiRes.triggeredTelegraph) {
      this.sound.playCreatureTelegraph();
    }
    if (aiRes.damageDealt > 0) {
      this.survival = applyCreatureDamage(this.survival, aiRes.damageDealt);
      this.damageFlash = 0.85;
      this.trauma = Math.min(1, this.trauma + 0.65);
      this.hitstopTimer = 0.05;
      this.sound.playPlayerHurt();
      if (aiRes.attackerName) {
        this.pushNotice(`هاجمك ${aiRes.attackerName}! استعمل النبضة الدفاعية [F].`);
      }
    }
    this.creatures.forEach((cr, i) => syncCreatureRig(this.creatureRigs[i], cr, elapsed));

    // Check defeat
    if (this.survival.health <= 0) {
      this.setPhase('gameover', 'defeat');
      return;
    }

    // 6. Nearest interactable + nearest climbable ledge scan
    let best: WorldInteractable | null = null;
    let bestDist = Infinity;
    for (const item of this.world.interactables) {
      if (item.collected) continue;
      const dist = Math.hypot(this.playerX - item.x, this.playerZ - item.z);
      if (dist <= item.radius && dist < bestDist) {
        best = item;
        bestDist = dist;
      }
    }
    this.nearestInteractable = best;
    this.nearestClimbLedge = this.world.landmarks
      ? findNearestClimbLedge(this.playerX, this.playerZ, this.world.landmarks.climbLedges)
      : null;

    // 7. Artifact Detector proximity audio pings (tracks clues, shrines & creatures)
    if (this.survival.detectorOn) {
      const det = this.computeDetectorReading();
      const detWeatherMod = computeDetectorWeatherModulation(
        computeWeatherVisibilityFactor(this.weather, biome),
        Math.max(this.weather.rainIntensity, this.weather.snowIntensity)
      );
      this.detectorPingTimer -= dt;
      if (this.detectorPingTimer <= 0 && det.strength > 0.08) {
        this.detectorPingTimer = Math.max(
          0.24,
          (1.45 - det.strength * 1.1) * detWeatherMod.pingIntervalScale
        );
        if (
          det.distanceMeters !== null &&
          det.distanceMeters <= 8 &&
          (det.targetKind === 'shrine' || det.targetKind === 'clue')
        ) {
          this.sound.playDetectorProximityChime(det.targetKind);
        } else {
          this.sound.playDetectorPing(det.strength);
        }
      }
    }

    // 8. Dynamic Atmospheric Mountain Events (Atlas tremors, eerie fog whispers, wind gusts)
    this.worldEventTimer -= dt;
    if (this.worldEventTimer <= 0 && !inSafeZone && !this.activeClimb) {
      this.worldEventTimer = 36 + Math.random() * 28;
      if (biome === 'underground_caves' || biome === 'ancient_city' || Math.random() < 0.45) {
        this.trauma = Math.min(1, this.trauma + 0.32);
        this.sound.playMountainTremor();
        this.worldEventLabel = 'ارتجافٌ عميق من صدع الأطلس الجوفي...';
        this.worldEventDisplayTimer = 4.5;
      } else if (biome === 'fog_region' || biome === 'cedar_forest') {
        this.survival.dread = Math.min(1, this.survival.dread + 0.16);
        this.worldEventLabel = 'همسٌ بعيد يتردّد بين الضباب وجذوع الأرز...';
        this.worldEventDisplayTimer = 4.5;
      } else {
        this.worldEventLabel = 'هبّة ريح جبلية باردة تجتاح القمم';
        this.worldEventDisplayTimer = 4.0;
      }
    }

    // 9. Dynamic biome fog density & Middle Atlas audio ambience + dread heartbeat
    const bInfo = BIOME_CATALOG[biome];
    const biomeBlend = computeBiomeTransitionBlend(this.playerX, this.playerZ, 8);
    const primaryDensity =
      biome === 'fog_region' && this.survival.maskOn ? 0.019 : bInfo.fogDensity;
    const secondaryDensity =
      biomeBlend.secondaryBiome === 'fog_region' && this.survival.maskOn
        ? 0.019
        : BIOME_CATALOG[biomeBlend.secondaryBiome].fogDensity;
    const baseDensity =
      primaryDensity * (1 - biomeBlend.blendWeight) + secondaryDensity * biomeBlend.blendWeight;
    const targetDensity = Math.min(0.036, baseDensity * this.weather.fogMultiplier);
    this.fog.density = THREE.MathUtils.damp(this.fog.density, targetDensity, 2.2, dt);

    const threat = this.computeNearbyThreat().level;
    const echoProfile = computeEchoReverbWetness(biome, this.indoorBlend, this.activeInterior ? 4 : 14);
    this.sound.updateAmbience(biome, Math.max(threat, echoProfile.wetness * 0.15), dt, this.survival.dread, this.weather.windStrength, this.weather.wetness, this.weather.snowIntensity, getAltitudeMeters(this.playerY), this.survival.inSafeZone);

    // Rhythmic exhaustion & critical-wound breathing driven by computePhysicalExhaustionState
    const physExhaustion = computePhysicalExhaustionState(
      this.survival.health,
      this.survival.stamina,
      inSafeZone
    );
    if (physExhaustion.breathIntervalSec !== null) {
      this.breathTimer -= dt;
      if (this.breathTimer <= 0) {
        this.breathTimer = physExhaustion.breathIntervalSec;
        const breathIntensity = Math.max(
          0.35,
          physExhaustion.healthCritical,
          physExhaustion.staminaExhaustion
        );
        this.sound.playExhaustedBreath(breathIntensity);
      }
    } else {
      this.breathTimer = Math.min(this.breathTimer, 0.35);
    }

    // Dynamic FOV: widens smoothly indoors for architectural clarity & slightly during sprint
    const outdoorFov = isSprinting ? 63 : 58;
    const targetFov = THREE.MathUtils.lerp(outdoorFov, 64.5, this.indoorBlend);
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 7, dt);
      this.camera.updateProjectionMatrix();
    }
  }

  private updateThirdPersonCamera(dt: number) {
    if (this.inspectCamMode) {
      const sinY = Math.sin(this.playerYaw);
      const cosY = Math.cos(this.playerYaw);
      const rightX = -cosY;
      const rightZ = sinY;
      if (this.inspectCamMode === 'front') {
        // Full-body 3/4 front portrait showing face, coat, hands, lantern, boots & shadows
        this.camera.position.set(
          this.playerX + sinY * 2.45 + rightX * 0.72,
          this.playerY + 1.24,
          this.playerZ + cosY * 2.45 + rightZ * 0.72
        );
        this.camera.lookAt(this.playerX, this.playerY + 1.02, this.playerZ);
      } else if (this.inspectCamMode === 'closeup') {
        // Close-up bust & portrait showing sculpted face, eyes, hair, beard, scarf & Amazigh collar
        this.camera.position.set(
          this.playerX + sinY * 0.88 + rightX * 0.28,
          this.playerY + 1.66,
          this.playerZ + cosY * 0.88 + rightZ * 0.28
        );
        this.camera.lookAt(this.playerX, this.playerY + 1.56, this.playerZ);
      } else {
        // Rear 3/4 view showing backpack, bedroll, leather straps, scarf tail, coat & boots
        this.camera.position.set(
          this.playerX - sinY * 2.25 + rightX * 0.65,
          this.playerY + 1.38,
          this.playerZ - cosY * 2.25 + rightZ * 0.65
        );
        this.camera.lookAt(this.playerX, this.playerY + 1.08, this.playerZ);
      }
      return;
    }

    // Cinematic third-person over-shoulder camera with automatic indoor angle pull-in & solid wall collision clamping
    const ib = this.indoorBlend;
    const outdoorDist = this.modalOpen ? 4.65 : this.crouching ? 5.4 : 6.2;
    const indoorDist = this.modalOpen ? 2.35 : 2.55;
    const camDist = THREE.MathUtils.lerp(outdoorDist, indoorDist, ib);
    const shoulderOffset = THREE.MathUtils.lerp(this.modalOpen ? 0.58 : 0.42, 0.48, ib);
    const rightX = -Math.cos(this.camYaw);
    const rightZ = Math.sin(this.camYaw);
    const walkBob =
      !this.modalOpen && this.isGrounded && this.currentSpeed > 0.5
        ? Math.sin(this.walkBobPhase) * 0.052 * (1 - ib * 0.45)
        : 0;

    // Clamp pitch tighter indoors so overhead cedar roof beams never block view of Ayyur
    const effectivePitch = THREE.MathUtils.lerp(
      this.camPitch,
      THREE.MathUtils.clamp(this.camPitch, -0.1, 0.34),
      ib
    );
    const baseHeight = THREE.MathUtils.lerp(this.modalOpen ? 2.15 : 2.6, 1.62, ib);
    const pitchLift = THREE.MathUtils.lerp(3.1, 1.35, ib);
    const camHeight = baseHeight + Math.sin(effectivePitch) * pitchLift + walkBob;
    const horizDist = camDist * Math.cos(effectivePitch * 0.7);
    const rawX = this.playerX - Math.sin(this.camYaw) * horizDist + rightX * shoulderOffset;
    const rawZ = this.playerZ - Math.cos(this.camYaw) * horizDist + rightZ * shoulderOffset;

    // Prevent camera from clipping outside solid walls or house masonry
    const clamped = clampCameraAgainstWallBoxes(
      this.playerX,
      this.playerZ,
      rawX,
      rawZ,
      this.world.collidersBox,
      0.42
    );
    const terrainAtCam = groundHeightAt(clamped.x, clamped.z);
    let desiredY = Math.max(terrainAtCam + (ib > 0.3 ? 0.45 : 0.9), this.playerY + camHeight);
    if (this.activeInterior) {
      desiredY = Math.min(desiredY, this.activeInterior.ceilingY - 0.55);
    }

    _camDesired.set(clamped.x, desiredY, clamped.z);
    const smooth = 1 - Math.exp(-(this.modalOpen ? 5.5 : 10.5) * dt);
    this.camera.position.lerp(_camDesired, smooth);

    // Decaying trauma^2 multi-harmonic camera shake on pulse/damage/lightning
    const shake = computeCameraShakeEnvelope(this.trauma, this.elapsedSeconds);
    if (shake.active) {
      this.camera.position.x += shake.offsetX;
      this.camera.position.y += shake.offsetY;
    }

    _camLook.set(
      this.playerX + rightX * (shoulderOffset * 0.45),
      this.playerY + THREE.MathUtils.lerp(this.modalOpen ? 1.62 : 1.56, 1.48, ib),
      this.playerZ + rightZ * (shoulderOffset * 0.45)
    );
    this.camera.lookAt(_camLook);
  }

  private computeDetectorReading() {
    const biome = getBiomeAt(this.playerX, this.playerZ);
    return computeDetectorReading(
      this.playerX,
      this.playerZ,
      this.playerYaw,
      this.story.foundClues,
      this.story.discoveredShrines,
      this.creatures,
      48,
      {
        weatherVisibility: computeWeatherVisibilityFactor(this.weather, biome),
        stormIntensity: Math.max(this.weather.rainIntensity, this.weather.snowIntensity),
      }
    );
  }

  private computeDetectorStrength(): number {
    return this.computeDetectorReading().strength;
  }

  private computeNearbyThreat(): { level: number; name: string | null } {
    let maxLevel = 0;
    let name: string | null = null;
    for (const c of this.creatures) {
      if (c.state === 'banished') continue;
      const d = Math.hypot(this.playerX - c.x, this.playerZ - c.z);
      const stateBoost =
        c.state === 'chase' || c.state === 'telegraph' || c.state === 'attack'
          ? 0.95
          : c.state === 'detect'
            ? 0.65
            : Math.max(0, (18 - d) / 28);
      if (stateBoost > maxLevel) {
        maxLevel = stateBoost;
        name = c.name;
      }
    }
    return { level: maxLevel, name };
  }

  private emitHud() {
    const biome: BiomeId = getBiomeAt(this.playerX, this.playerZ);
    const bInfo = BIOME_CATALOG[biome];
    const obj = getActiveObjective(this.puzzles, this.story);
    const threat = this.computeNearbyThreat();
    const detectorReading = this.survival.detectorOn
      ? this.computeDetectorReading()
      : { strength: 0, relativeAngleRad: null, distanceMeters: null, targetKind: null };

    const hint: InteractableHint | null = this.nearestInteractable
      ? {
          id: this.nearestInteractable.id,
          label: this.nearestInteractable.label,
          sublabel: this.nearestInteractable.sublabel,
          kind: this.nearestInteractable.kind,
          distance: Math.hypot(
            this.playerX - this.nearestInteractable.x,
            this.playerZ - this.nearestInteractable.z
          ),
        }
      : null;

    const radarCreatures = this.creatures
      .filter((c) => {
        if (c.state === 'banished') return false;
        if (this.survival.detectorOn) return true;
        return Math.hypot(this.playerX - c.x, this.playerZ - c.z) < 28;
      })
      .map((c) => ({ x: c.x, z: c.z, state: c.state, archetype: c.archetype }));

    this.cb.onHudUpdate({
      phase: this.phase,
      outcome: this.outcome,
      endingType: evaluateEnding(this.story, this.puzzles),
      biome,
      biomeTitle: bInfo.title,
      biomeAmazigh: bInfo.amazighName,
      weatherLabel: getWeatherDisplayName(this.weather.condition, biome),
      weatherVisibility: computeWeatherVisibilityFactor(this.weather, biome),
      windStrength: this.weather.windStrength,
      altitudeMeters: getAltitudeMeters(this.playerY),
      health: this.survival.health,
      maxHealth: this.survival.maxHealth,
      stamina: this.survival.stamina,
      maxStamina: this.survival.maxStamina,
      temperature: this.survival.temperature,
      battery: this.survival.battery,
      pulseCooldown: this.survival.pulseCooldown,
      pulseMaxCooldown: this.survival.pulseMaxCooldown,
      inSafeZone: this.survival.inSafeZone,
      fogExposure: this.survival.fogExposure,
      dread: this.survival.dread ?? 0,
      crouching: this.crouching,
      sprinting: this.keys.has('ShiftLeft') || this.keys.has('ShiftRight'),
      isClimbing: this.activeClimb !== null,
      equipped: this.survival.equipped,
      lanternOn: this.survival.lanternOn,
      maskOn: this.survival.maskOn,
      flashlightOn: this.survival.flashlightOn,
      detectorOn: this.survival.detectorOn,
      amuletEquipped: this.survival.amuletEquipped,
      unlockedEquipment: this.survival.unlockedEquipment,
      playerX: this.playerX,
      playerZ: this.playerZ,
      playerYaw: this.playerYaw,
      objectiveTitle: obj.title,
      objectiveDetail: obj.detail,
      sealsSolved: countSolvedPuzzles(this.puzzles),
      sealsTotal: 7,
      cluesFound: this.story.foundClues.length,
      cluesTotal: WORLD_CLUES.length,
      shrinesFound: this.story.discoveredShrines.length,
      shrinesTotal: SECRET_SHRINES.length,
      braziersLit: this.story.litBraziers.length,
      braziersTotal: TRAIL_BRAZIERS.length,
      chestsOpened: this.story.openedChests.length,
      chestsTotal: SUPPLY_CHESTS.length,
      regionsVisited: this.story.visitedBiomes.length,
      elapsedSeconds: this.elapsedSeconds,
      damageFlash: this.damageFlash,
      nearestInteractable: hint,
      climbPrompt:
        this.nearestClimbLedge && !this.activeClimb ? this.nearestClimbLedge.label : null,
      cinematicCaption: this.activeCinematicCaption,
      detectorPingStrength: this.survival.detectorOn ? detectorReading.strength : 0,
      detectorTargetAngle: this.survival.detectorOn ? detectorReading.relativeAngleRad : null,
      detectorTargetDistance: this.survival.detectorOn ? detectorReading.distanceMeters : null,
      detectorTargetKind: this.survival.detectorOn ? detectorReading.targetKind : null,
      nearbyThreatLevel: threat.level,
      nearbyThreatName: threat.name,
      stealthStatus: computeStealthStatus(this.creatures),
      creatureRadar: radarCreatures,
      noticeText: this.noticeText,
      activeInteriorName: this.activeInterior?.name ?? null,
      timeOfDayText: this.latestLightSample.clockText,
      lightingPhaseLabel: this.latestLightSample.phaseLabel,
      worldEventLabel: this.worldEventLabel,
      avgFrameMs: Number(this.avgFrameMs.toFixed(1)),
      slopeStaminaMult: Number(this.lastSlopeStaminaMult.toFixed(2)),
    });
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onWindowBlur);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);
    this.renderer.domElement.removeEventListener('contextmenu', this.onContextMenu);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.onContextRestored);
    this.resizeObserver?.disconnect();
    this.sound.dispose();
    this.footstepVfx.dispose();
    this.playerRig?.dispose();
    this.npcRigs.forEach((r) => r.dispose());
    this.creatureRigs.forEach((r) => r.dispose());
    this.world?.dispose();
    this.postProcessing?.dispose();
    this.materials.dispose();
    this.renderer.dispose();
    delete (window as unknown as Record<string, unknown>).__amanarPerf;
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
