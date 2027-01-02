import { computeLanternPostBeaconRange } from './worldLandmarks';
import { computeStalkerLineOfSightMemory } from './creatureAI';
import { computeStaminaExhaustionRecovery } from './survivalLogic';
import { computeStreamCrossingDepth } from './terrainMath';
import { computeAdaptiveShadowProfile, computeDynamicResolutionScale, computeParticleBudgetScale } from './graphicsConfig';
import { computeBossIntroFraming, computeCameraShakeEnvelope, computeCinematicDollyEase, computeSanctuaryArrivalPan } from './cinematicDirector';
import { computeAncientDialHarmonic, computeMirrorBeamAlignmentScore, computeRuneSequenceHintProgress, computeTifinaghResonanceHint } from './puzzleLogic';
import { computeBiomeDiscoveryReward, computeExpeditionReadinessBanner, computeObjectiveCompassBearing, computeRegionalCompletionBadge, computeStoryClueCompletionRate } from './questSystem';
import { computeBlizzardHowlPitch, computeCaveReverbMix, computeCreatureHeartbeatMix, computeEchoReverbWetness, computeWaterfallRoarAttenuation, computeWindChimeHarmony } from './soundEngine';
import { computeAmbushStalkPace, computeLanternAvoidanceVector, computePackAlertPropagation, computeSoundDecoyDistraction, computeTerritoryPatrolSpeed } from './creatureAI';
import { computeAuroraNightIntensity, computeInscriptionGlow, computeKasbahTorchSync, computeRuinsDustMoteDrift, computeWaterfallMistDensity } from './worldLandmarks';
import { computeCaveBioluminescence, computeFrostRimRoughness, computeMossCoverageBlend, computeWetMossEmissiveTint, computeWetSurfaceRoughness } from './materials';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { computeAyyurAnimationWeights, computeAyyurSlopeLeanAngle, computeAyyurVitalPosture, computeWindCloakSway, computeBreathVaporProfile, computeFootprintSinkOffset, computeLanternArmStabilization, disposeObject3DResources } from './ayyurCharacter';
import { computeCreatureEyeGlowPulse } from './entities3d';
import { computeFootstepDustTint, computeFootstepKineticProfile, computeFootstepVfxWeatherProfile, computeMudSplatDragProfile, computeSnowFootprintDecay, computeSplashRippleProfile, computeStreamSplashProfile, FootstepVfxSystem } from './footstepVfx';
import { computeDreadHeartbeatVignette, computeFrostVignetteOverlay, computeLightningAfterimageGrade, computePulseChromaticAberration, computeSubterraneanFocusProfile, computeThermalVignetteTint, sanitizeBloomStrength, sanitizePostDynamicParams } from './postProcessing';
import { computeBrazierFlameDynamics, computeLandmarkBeaconGlow, computeShrineResonancePulse, computeWindBannerFlutter } from './worldLandmarks';
import {
  clampCameraAgainstWallBoxes,
  computeSlopeMovement,
  computeSurfaceTraction,
  findActiveInteriorZone,
  getBiomeAt,
  computeSlopeMovementProfile,
  getTerrainSlope,
  getWaterDepthAt,
  groundHeightAt,
  hasLineOfSight2D,
  findNearestSafeHearth,
  isPointInSafeHearth,
  moveWithSubsteppedCollisions,
  resolveWorldCollisions,
  WATER_LEVEL,
  WORLD_PLAY_RADIUS,
  computeBiomeTransitionBlend,
  computeNearestSanctuaryBearing,
  computeSnowDriftDepth,
  computeCliffEdgeWarning,
  computeAvalancheZoneRisk,
} from './terrainMath';
import { computeBiomeTransitionPreloadRadius, computeMemoryBudgetLodBias, computePropCullDistance, computeShadowCascadeBudget, computeSprintLodBias, computeWeatherLodScale, evaluateStreamingLod, StreamingLodController } from './streamingLod';
import {
  advanceTimeOfDay,
  formatClockHours,
  evaluateDynamicLighting,
  evaluateLanternFlicker,
  computeHearthWarmthGlow,
  evaluateFlashlightStress,
  evaluateLanternFogHalo,
  stepStormLightning,
  computeWeatherParticleScale,
  computeMoonbeamMistGlint,
  computeAlpenglowRimTint,
  computeBrazierFlickerColor,
  computeMoonlightShadowShift,
  computeCampfireBounceFill,
} from './dynamicLighting';
import {
  applyCreatureDamage,
  computeColdBatteryDrainScale,
  createInitialInventory,
  createInitialSurvivalState,
  deserializeSavePayload,
  computeWindChillFactor,
  computeCampfireWarmthRecovery,
  serializeSavePayload,
  computeAmuletWardBonus,
  computeFrostShiverIntensity,
  computePhysicalExhaustionState,
  computeAltitudeHypothermiaRisk,
  computeRemedySynergyBonus,
  computeSanctuaryRecoveryBonus,
  computeHeartbeatInterval,
  isLowBatteryWarning,
  LOW_BATTERY_THRESHOLD,
  stepBattery,
  stepSurvival,
  useInventoryConsumable,
} from './survivalLogic';
import {
  applyDefensivePulse,
  computeCreatureSlopeSpeedScale,
  computeHearthRecoil,
  computeStealthStatus,
  computeFlashlightDazzleFactor,
  computeSanctuaryRepelFactor,
  isFlashlightAimedAtCreature,
  isWithinCreatureVisionCone,
  createInitialCreatures,
  stepCreatures,
  computeCreatureWeatherSightScale,
  computeWindHearingScale,
  computePackAlertSpread,
} from './creatureAI';
import {
  checkChimesSolved,
  checkMirrorsSolved,
  checkSluicesSolved,
  checkTifinaghSolved,
  CHIME_SOLUTION,
  createInitialPuzzleProgress,
  getOuterSealCount,
  getPuzzleClueHint,
  createInitialStoryFlags,
  getActiveObjective,
  MIRROR_SOLUTION,
  SLUICE_SOLUTION,
  TIFINAGH_SOLUTION,
  computeClueBeaconShimmer,
  WORLD_CLUES,
  computePuzzleProgressPercent,
} from './puzzleLogic';
import {
  computeWeatherVisibilityFactor,
  createInitialWeatherState,
  getWeatherDisplayName,
  computeDynamicInstancedCount,
  GRAPHICS_PRESETS,
  recommendGraphicsQuality,
  stepWeatherState,
} from './graphicsConfig';
import {
  canCraftRecipe,
  computeDetectorReading,
  computeDetectorWeatherModulation,
  computeExpeditionCompletion,
  computeNextExpeditionMilestone,
  findNearestUnsolvedPuzzle,
  getArabicCompassDirection,
  summarizePuzzleProgress,
  craftRecipe,
  evaluateEnding,
  evaluateQuests,
  findNearestClimbLedge,
  SECRET_SHRINES,
  TRAIL_BRAZIERS,
  WORLD_CLIMB_LEDGES,
} from './questSystem';
import { CinematicDirector, computeCinematicCameraDrift, computeCinematicLetterboxProgress } from './cinematicDirector';
import { AmanarSoundEngine, computeFootstepWeatherModulation, computeSubterraneanAcousticProfile, computeThreatHeartbeatProfile, computeWindAltitudePitch, sanitizeAmbienceInputs } from './soundEngine';

test('terrain heightfield is continuous and classifies all 7 biomes accurately', () => {
  assert.equal(getBiomeAt(0, 34), 'village');
  assert.equal(getBiomeAt(-48, 12), 'cedar_forest');
  assert.equal(getBiomeAt(48, 12), 'valley_waterfall');
  assert.equal(getBiomeAt(-42, -44), 'snow_mountains');
  assert.equal(getBiomeAt(46, -42), 'fog_region');
  assert.equal(getBiomeAt(0, -34), 'underground_caves');
  assert.equal(getBiomeAt(0, -86), 'ancient_city');

  // Snow mountains should be significantly higher than village and underground city
  const yVillage = groundHeightAt(0, 34);
  const ySnow = groundHeightAt(-44, -48);
  const yCity = groundHeightAt(0, -84);
  assert.ok(ySnow > yVillage + 5, `Expected snow (${ySnow}) > village (${yVillage})`);
  assert.ok(yCity < yVillage - 5, `Expected ancient city (${yCity}) < village (${yVillage})`);
});

test('safe hearth detection and collision clamping work deterministically', () => {
  assert.ok(isPointInSafeHearth(0, 34) !== null);
  assert.equal(isPointInSafeHearth(30, 30), null);

  const resolvedCircle = resolveWorldCollisions(
    0.5,
    0,
    0.5,
    [{ id: 'pillar', x: 0, z: 0, radius: 1.0 }],
    []
  );
  assert.equal(resolvedCircle.collided, true);
  assert.ok(Math.hypot(resolvedCircle.x, resolvedCircle.z) >= 1.49);

  const clampedOuter = resolveWorldCollisions(WORLD_PLAY_RADIUS + 40, 0, 0.5, [], []);
  assert.equal(clampedOuter.collided, true);
  assert.ok(Math.hypot(clampedOuter.x, clampedOuter.z) <= WORLD_PLAY_RADIUS);
});

test('survival system balances cold, fog mask mitigation, amulet ward, consumables, and save/load', () => {
  let state = createInitialSurvivalState();
  state.inSafeZone = false;
  state.lanternOn = false;

  // Cold drains temperature in Snow Mountains
  for (let i = 0; i < 60; i++) {
    state = stepSurvival(state, {
      dt: 0.1,
      biome: 'snow_mountains',
      inSafeZone: false,
      isMoving: true,
      isSprinting: true,
      isCrouching: false,
    });
  }
  assert.ok(state.temperature < 36.0);
  assert.ok(state.stamina < 50);

  // Protective amulet reduces incoming creature damage by 35%
  const unwarded = applyCreatureDamage({ ...createInitialSurvivalState(), inSafeZone: false, amuletEquipped: false }, 20);
  const warded = applyCreatureDamage({ ...createInitialSurvivalState(), inSafeZone: false, amuletEquipped: true }, 20);
  assert.ok(warded.health > unwarded.health);

  // Fog mask prevents rapid toxic exposure buildup in Fog Region
  let noMask = { ...createInitialSurvivalState(), inSafeZone: false, maskOn: false };
  let withMask = { ...createInitialSurvivalState(), inSafeZone: false, maskOn: true };
  for (let i = 0; i < 40; i++) {
    noMask = stepSurvival(noMask, {
      dt: 0.1,
      biome: 'fog_region',
      inSafeZone: false,
      isMoving: false,
      isSprinting: false,
      isCrouching: false,
    });
    withMask = stepSurvival(withMask, {
      dt: 0.1,
      biome: 'fog_region',
      inSafeZone: false,
      isMoving: false,
      isSprinting: false,
      isCrouching: false,
    });
  }
  assert.ok(noMask.fogExposure > withMask.fogExposure * 3);

  // Consumables restore health and decrement inventory quantity
  const inv = createInitialInventory();
  const healed = useInventoryConsumable({ ...unwarded, health: 50 }, inv, 'item_thyme_salve');
  assert.equal(healed.survival.health, 88);
  assert.equal(healed.inventory.find((i) => i.id === 'item_thyme_salve')?.quantity, 2);

  // Save/load round trip
  const raw = serializeSavePayload({
    version: 1,
    savedAt: '2026-12-27T00:00:00Z',
    playerX: 12,
    playerZ: -18,
    playerYaw: 1.2,
    elapsedSeconds: 145,
    survival: healed.survival,
    inventory: healed.inventory,
    puzzles: createInitialPuzzleProgress(),
    story: createInitialStoryFlags(),
  });
  const loaded = deserializeSavePayload(raw);
  assert.ok(loaded !== null);
  assert.equal(loaded?.playerX, 12);
  assert.equal(loaded?.survival.health, 88);
});

test('creature AI transitions through detect/chase/telegraph/attack and responds to pulse stun', () => {
  let creatures = createInitialCreatures();
  assert.equal(creatures.length, 5);
  assert.ok(
    creatures.some((c) => c.archetype === 'snow_stalker' && c.biome === 'snow_mountains'),
    'Expected 5th Frost Stalker creature in snow_mountains'
  );

  // Place player close to Forest Guardian outside safe zone -> should alert and chase
  const fg = creatures[0];
  let result = stepCreatures(
    creatures,
    {
      x: fg.x + 2.0,
      z: fg.z,
      yaw: 0,
      crouching: false,
      sprinting: true,
      lanternOn: true,
      flashlightOn: false,
      inSafeZone: false,
    },
    0.05
  );
  for (let i = 0; i < 45; i++) {
    result = stepCreatures(
      result.creatures,
      {
        x: result.creatures[0].x + 1.5,
        z: result.creatures[0].z,
        yaw: 0,
        crouching: false,
        sprinting: true,
        lanternOn: true,
        flashlightOn: false,
        inSafeZone: false,
      },
      0.05
    );
  }
  assert.ok(['detect', 'chase', 'telegraph', 'attack'].includes(result.creatures[0].state));

  // Defensive pulse stuns creatures within radius
  const pulsed = applyDefensivePulse(result.creatures, result.creatures[0].x, result.creatures[0].z, 10);
  assert.equal(pulsed.hitCount, 1);
  assert.equal(pulsed.creatures[0].state, 'stunned');
  assert.ok(pulsed.creatures[0].stunTimer > 4.0);
});

test('puzzle validation verifies Tifinagh lock, mirrors, sluices, chimes, and objective progression', () => {
  assert.equal(checkTifinaghSolved([0, 0, 0, 0]), false);
  assert.equal(checkTifinaghSolved([...TIFINAGH_SOLUTION]), true);
  assert.equal(checkMirrorsSolved([...MIRROR_SOLUTION]), true);
  assert.equal(checkSluicesSolved([...SLUICE_SOLUTION]), true);
  assert.equal(checkChimesSolved([1, ...CHIME_SOLUTION]), true);

  const puzzles = createInitialPuzzleProgress();
  const story = createInitialStoryFlags();
  assert.match(getActiveObjective(puzzles, story).title, /تسليت/);
  story.metTaslit = true;
  assert.match(getActiveObjective(puzzles, story).title, /أقاليم الجبل/);
  puzzles.solved.cave_tifinagh_lock = true;
  assert.match(getActiveObjective(puzzles, story).title, /قنوات/);
});

test('4 graphics quality presets scale monotonically and weather engine transitions across biomes', () => {
  const { low, medium, high, ultra } = GRAPHICS_PRESETS;
  assert.equal(low.shadowMapEnabled, false);
  assert.equal(medium.shadowMapEnabled, true);
  assert.equal(low.enablePostProcessing, false);
  assert.equal(high.enableBloom, true);
  assert.ok(low.particleRatio < medium.particleRatio);
  assert.ok(medium.particleRatio < high.particleRatio);
  assert.ok(high.particleRatio < ultra.particleRatio);
  assert.ok(low.cameraFar < medium.cameraFar && medium.cameraFar < high.cameraFar && high.cameraFar < ultra.cameraFar);

  let weather = createInitialWeatherState();
  const startCond = weather.condition;
  // Advance past initial weather duration to verify cycle progression
  for (let i = 0; i < 65; i++) {
    weather = stepWeatherState(weather, 'valley_waterfall', 1.0);
  }
  assert.notEqual(weather.condition, startCond);
  assert.ok(weather.wetness > 0.5, `Expected waterfall valley wetness > 0.5, got ${weather.wetness}`);

  const snowLabel = getWeatherDisplayName('snow', 'snow_mountains');
  const caveLabel = getWeatherDisplayName('rain', 'underground_caves');
  assert.match(snowLabel, /ثلجية/);
  assert.match(caveLabel, /جوفيّ/);
});

test('Rockstar-style frustum LOD streaming demotes out-of-view objects and promotes when viewed', () => {
  // Out of frustum at close-mid distance -> immediately hides full detail & interior furniture
  const behindClose = evaluateStreamingLod({
    inFrustum: false,
    dist: 20,
    nearDist: 44,
    farDist: 120,
    interiorDist: 34,
    lodMult: 1,
    prevLod: 0,
    isPlayerInside: false,
  });
  assert.equal(behindClose.lod, 2);
  assert.equal(behindClose.showDetail, false);
  assert.equal(behindClose.showProxy, true);
  assert.equal(behindClose.showInterior, false);
  assert.equal(behindClose.culledOutOfView, true);

  // Out of frustum beyond close radius -> culled completely to save GPU draw work
  const behindFar = evaluateStreamingLod({
    inFrustum: false,
    dist: 62,
    nearDist: 44,
    farDist: 120,
    interiorDist: 34,
    lodMult: 1,
    prevLod: 1,
    isPlayerInside: false,
  });
  assert.equal(behindFar.lod, 2);
  assert.equal(behindFar.showDetail, false);
  assert.equal(behindFar.showProxy, false);
  assert.equal(behindFar.culledOutOfView, true);

  // Immediately promotes back to full LOD0 detail & interior furniture when camera rotates toward it
  const inViewNear = evaluateStreamingLod({
    inFrustum: true,
    dist: 24,
    nearDist: 44,
    farDist: 120,
    interiorDist: 34,
    lodMult: 1,
    prevLod: 2,
    isPlayerInside: false,
  });
  assert.equal(inViewNear.lod, 0);
  assert.equal(inViewNear.showDetail, true);
  assert.equal(inViewNear.showInterior, true);

  // Far object inside camera view renders low-detail LOD1 proxy
  const inViewFar = evaluateStreamingLod({
    inFrustum: true,
    dist: 75,
    nearDist: 44,
    farDist: 120,
    interiorDist: 34,
    lodMult: 1,
    prevLod: 0,
    isPlayerInside: false,
  });
  assert.equal(inViewFar.lod, 1);
  assert.equal(inViewFar.showDetail, false);
  assert.equal(inViewFar.showProxy, true);
  assert.equal(inViewFar.showInterior, false);

  // When player is inside the building, always stay LOD0 with interior visible
  const inside = evaluateStreamingLod({
    inFrustum: false,
    dist: 4,
    nearDist: 44,
    farDist: 120,
    interiorDist: 34,
    lodMult: 1,
    prevLod: 2,
    isPlayerInside: true,
  });
  assert.equal(inside.lod, 0);
  assert.equal(inside.showDetail, true);
  assert.equal(inside.showInterior, true);
});

test('interior zone detection and camera wall clamping prevent wall clipping indoors', () => {
  const zones = [
    { id: 'home', name: 'منزل عائلة أيور', minX: 9, maxX: 15, minZ: 45, maxZ: 51, floorY: 2.0, ceilingY: 6.5 },
  ];
  assert.equal(findActiveInteriorZone(12, 48, zones)?.id, 'home');
  assert.equal(findActiveInteriorZone(0, 46, zones), null);

  // Camera ray from inside house (12, 48) trying to reach (18, 48) through east wall at x=[14.8..15.3]
  const wallBoxes = [{ id: 'east_wall', minX: 14.8, maxX: 15.3, minZ: 44.5, maxZ: 51.5, active: true, height: 4.5 }];
  const clamped = clampCameraAgainstWallBoxes(12, 48, 18, 48, wallBoxes, 0.4);
  assert.equal(clamped.clipped, true);
  assert.ok(clamped.x < 14.8, `Expected camera x (${clamped.x}) clamped inside wall (< 14.8)`);

  // Unobstructed camera ray passes untouched
  const clear = clampCameraAgainstWallBoxes(12, 48, 12, 46, wallBoxes, 0.4);
  assert.equal(clear.clipped, false);
  assert.equal(clear.x, 12);
  assert.equal(clear.z, 46);
});

test('dynamic lighting adapts celestial key light, sky, lamps, indoor exposure, lantern flicker & lightning', () => {
  const night = evaluateDynamicLighting({
    timeOfDay: 22.5,
    biome: 'village',
    weatherCondition: 'clear_dusk',
    indoorBlend: 0,
    lightningFlash: 0,
    pulseFlash: 0,
  });
  const dawn = evaluateDynamicLighting({
    timeOfDay: 6.45,
    biome: 'village',
    weatherCondition: 'clear_dusk',
    indoorBlend: 0,
    lightningFlash: 0,
    pulseFlash: 0,
  });
  const midday = evaluateDynamicLighting({
    timeOfDay: 13.0,
    biome: 'village',
    weatherCondition: 'clear_dusk',
    indoorBlend: 0,
    lightningFlash: 0,
    pulseFlash: 0,
  });
  const indoors = evaluateDynamicLighting({
    timeOfDay: 13.0,
    biome: 'village',
    weatherCondition: 'clear_dusk',
    indoorBlend: 1,
    lightningFlash: 0,
    pulseFlash: 0,
  });

  // Midday sun must be brighter than moonlight, hide stars, and soften village lamps
  assert.ok(midday.keyIntensity > night.keyIntensity * 1.8);
  assert.ok(midday.sunDiscVisibility > 0.85 && midday.starVisibility < 0.05);
  assert.ok(night.starVisibility > 0.7 && night.moonDiscVisibility > 0.7);
  assert.ok(night.lampGlowFactor > midday.lampGlowFactor);
  assert.equal(dawn.phaseLabel, 'فجر الأطلس');
  assert.equal(midday.phaseLabel, 'ضوء النهار');
  assert.equal(night.phaseLabel, 'ليل مقمر');

  // Indoor eye-adaptation damps harsh outdoor sun & raises cozy interior lamp/exposure balance
  assert.ok(indoors.keyIntensity < midday.keyIntensity * 0.6);
  assert.ok(indoors.lampGlowFactor > midday.lampGlowFactor);
  assert.ok(indoors.exposure > midday.exposure);

  // Storm lightning spikes illumination and decays cleanly
  const strike = stepStormLightning({ flash: 0, cooldown: 0.02 }, 0.9, 0, false, 0.05, 0.5);
  assert.ok(strike.flash > 0.5);
  const litByBolt = evaluateDynamicLighting({
    timeOfDay: 22.5,
    biome: 'village',
    weatherCondition: 'rain',
    indoorBlend: 0,
    lightningFlash: strike.flash,
    pulseFlash: 0,
  });
  assert.ok(litByBolt.keyIntensity > night.keyIntensity + 1.5);

  // Time advancement & physical lantern flicker stay well-bounded
  assert.ok(advanceTimeOfDay(23.95, 'dynamic', 2.0, 0.1) < 0.3);
  const flicker = evaluateLanternFlicker(12.34, 1.4);
  assert.ok(flicker.intensityMult >= 0.76 && flicker.intensityMult <= 1.22);
});

test('Middle Atlas Alpine Lake basin and plunge pool hold deep water while shores and village remain dry', () => {
  assert.equal(WATER_LEVEL, -0.32);
  const lakeCenterDepth = getWaterDepthAt(48, 27);
  const plungePoolDepth = getWaterDepthAt(50.5, 4.5);
  const villageDepth = getWaterDepthAt(0, 34);
  const pierBankDepth = getWaterDepthAt(31.2, 26.2);

  assert.ok(lakeCenterDepth > 1.5, `Expected deep alpine lake (>1.5m), got ${lakeCenterDepth}`);
  assert.ok(plungePoolDepth > 1.0, `Expected deep plunge pool (>1.0m), got ${plungePoolDepth}`);
  assert.equal(villageDepth, 0);
  assert.equal(pierBankDepth, 0);
});

test('Ayyur GLB model is a valid binary glTF 2.0 rigged humanoid with PBR textures and 9 animations', () => {
  const glbPath = path.resolve(process.cwd(), 'public/assets/models/ayyur.glb');
  assert.ok(fs.existsSync(glbPath), 'Expected public/assets/models/ayyur.glb to exist');
  const buf = fs.readFileSync(glbPath);
  assert.equal(buf.readUInt32LE(0), 0x46546c67, 'Invalid glTF magic header');
  assert.equal(buf.readUInt32LE(4), 2, 'Expected glTF version 2');
  assert.equal(buf.readUInt32LE(8), buf.byteLength, 'GLB total length mismatch');

  const jsonLen = buf.readUInt32LE(12);
  assert.equal(buf.readUInt32LE(16), 0x4e4f534a, 'Expected JSON chunk');
  const gltf = JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8'));

  assert.ok(gltf.skins && gltf.skins.length === 1, 'Expected rigged skin');
  assert.ok(gltf.skins[0].joints.length >= 47, `Expected >= 47 bones, got ${gltf.skins[0].joints.length}`);
  assert.ok(gltf.images.length >= 36, `Expected >= 36 embedded PBR PNG textures, got ${gltf.images.length}`);
  assert.ok(gltf.materials.length >= 10, `Expected >= 10 PBR materials, got ${gltf.materials.length}`);

  const animNames = (gltf.animations as Array<{ name: string }>).map((a) => a.name);
  for (const required of [
    'Idle',
    'Walk',
    'Run',
    'CrouchIdle',
    'CrouchWalk',
    'Jump',
    'Climb',
    'Interact',
    'PulseCast',
  ]) {
    assert.ok(animNames.includes(required), `Missing required skeletal clip: ${required}`);
  }
});

test('computeAyyurAnimationWeights smoothly covers idle, walk, run, crouch, jump, climb, interact, and pulse', () => {
  const idle = computeAyyurAnimationWeights({ horizontalSpeed: 0, isGrounded: true, isCrouching: false });
  assert.equal(idle.Idle, 1);
  assert.equal(idle.Walk, 0);

  const walk = computeAyyurAnimationWeights({ horizontalSpeed: 4.8, isGrounded: true, isCrouching: false });
  assert.equal(walk.Walk, 1);
  assert.equal(walk.Run, 0);

  const run = computeAyyurAnimationWeights({ horizontalSpeed: 8.1, isGrounded: true, isCrouching: false });
  assert.equal(run.Run, 1);
  assert.ok(run.runTimeScale > 1.0);

  const crouchIdle = computeAyyurAnimationWeights({ horizontalSpeed: 0, isGrounded: true, isCrouching: true });
  assert.equal(crouchIdle.CrouchIdle, 1);
  assert.equal(crouchIdle.CrouchWalk, 0);

  const crouchWalk = computeAyyurAnimationWeights({ horizontalSpeed: 2.9, isGrounded: true, isCrouching: true });
  assert.equal(crouchWalk.CrouchWalk, 1);

  const jump = computeAyyurAnimationWeights({ horizontalSpeed: 5.0, isGrounded: false, isCrouching: false });
  assert.equal(jump.Jump, 1);
  assert.equal(jump.Idle, 0);

  const climb = computeAyyurAnimationWeights({
    horizontalSpeed: 0,
    isGrounded: true,
    isCrouching: false,
    isClimbing: true,
  });
  assert.equal(climb.Climb, 1);
  assert.equal(climb.Idle, 0);

  const interact = computeAyyurAnimationWeights({
    horizontalSpeed: 0,
    isGrounded: true,
    isCrouching: false,
    interactTimer: 0.4,
  });
  assert.equal(interact.Interact, 1);

  const pulse = computeAyyurAnimationWeights({
    horizontalSpeed: 2.0,
    isGrounded: true,
    isCrouching: false,
    pulseCastTimer: 0.5,
  });
  assert.equal(pulse.PulseCast, 1);
});

test('quests, field crafting, dual endings, climb ledges, dread, and cinematics operate deterministically', () => {
  // 10 world clues, 3 shrines, 5 trail braziers, 4 climbable ledges
  assert.equal(WORLD_CLUES.length, 10);
  assert.equal(SECRET_SHRINES.length, 3);
  assert.equal(TRAIL_BRAZIERS.length, 5);
  assert.equal(WORLD_CLIMB_LEDGES.length, 4);

  // Crafting consumes starter atlas_thyme and produces usable spiced tea
  const startInv = createInitialInventory();
  assert.equal(canCraftRecipe(startInv, 'craft_warm_tea'), true);
  assert.equal(canCraftRecipe(startInv, 'craft_battery'), false);
  const teaBefore = startInv.find((i) => i.id === 'item_spiced_tea')?.quantity ?? 0;
  const thymeBefore = startInv.find((i) => i.id === 'atlas_thyme')?.quantity ?? 0;
  const crafted = craftRecipe(startInv, 'craft_warm_tea');
  assert.ok(crafted.craftedName !== null);
  assert.equal(crafted.nextInventory.find((i) => i.id === 'item_spiced_tea')?.quantity, teaBefore + 1);
  assert.equal(crafted.nextInventory.find((i) => i.id === 'atlas_thyme')?.quantity, thymeBefore - 1);

  // Quest evaluation & Dual Endings
  const story = createInitialStoryFlags();
  const puzzles = createInitialPuzzleProgress();
  const initialQuests = evaluateQuests(story, puzzles);
  assert.ok(initialQuests.length >= 8);
  assert.equal(evaluateEnding(story, puzzles), 'none');

  puzzles.solved.city_amanar_seal = true;
  assert.equal(evaluateEnding(story, puzzles), 'standard_seal');

  story.discoveredShrines = ['shrine_cedar', 'shrine_waterfall', 'shrine_snow'];
  story.foundClues = WORLD_CLUES.slice(0, 7).map((c) => c.id);
  assert.equal(evaluateEnding(story, puzzles), 'true_awakening');

  // Climb ledge detection near village terrace base
  const ledge = findNearestClimbLedge(13.0, 29.6);
  assert.equal(ledge?.id, 'ledge_village_terrace');
  assert.equal(findNearestClimbLedge(0, 46), null);

  // Psychological dread escalates in dark/danger and dissipates in safe hearth zones
  let dreadState = { ...createInitialSurvivalState(), inSafeZone: false, lanternOn: false };
  for (let i = 0; i < 30; i++) {
    dreadState = stepSurvival(dreadState, {
      dt: 0.2,
      biome: 'fog_region',
      inSafeZone: false,
      isMoving: false,
      isSprinting: false,
      isCrouching: false,
      nearbyThreatLevel: 0.85,
    });
  }
  assert.ok(dreadState.dread > 0.4, `Expected elevated dread > 0.4, got ${dreadState.dread}`);
  for (let i = 0; i < 30; i++) {
    dreadState = stepSurvival(dreadState, {
      dt: 0.2,
      biome: 'village',
      inSafeZone: true,
      isMoving: false,
      isSprinting: false,
      isCrouching: false,
      nearbyThreatLevel: 0,
    });
  }
  assert.ok(dreadState.dread < 0.05, `Expected dread to subside near hearth, got ${dreadState.dread}`);

  // CinematicDirector playback, interpolation & skip
  const director = new CinematicDirector();
  let completed = false;
  director.start('intro_arrival', { x: 0, y: 2, z: 46 }, () => {
    completed = true;
  });
  assert.equal(director.isActive(), true);
  const frame1 = director.step(1.2);
  assert.ok(frame1 && !frame1.finished && frame1.caption && frame1.caption.progress > 0);
  director.skip();
  assert.equal(director.isActive(), false);
  assert.equal(completed, true);
});

test('mountain slope physics slows uphill climbs, increases stamina drain, and bypasses flat decks', () => {
  // Sample a real rising slope heading northwest into the Snow Mountains
  let slopeX = -26;
  let slopeZ = -26;
  let bestAngle = 0;
  for (let x = -54; x <= -18; x += 2) {
    for (let z = -54; z <= -18; z += 2) {
      const s = getTerrainSlope(x, z);
      if (s.slopeAngleDeg > bestAngle && s.slopeAngleDeg < 34) {
        bestAngle = s.slopeAngleDeg;
        slopeX = x;
        slopeZ = z;
      }
    }
  }
  const sample = getTerrainSlope(slopeX, slopeZ);
  assert.ok(sample.slopeAngleDeg > 6, `Expected measurable mountain slope, got ${sample.slopeAngleDeg}`);

  // Push straight uphill along gradient
  const upDirX = sample.gradX / (sample.slopeTan || 1);
  const upDirZ = sample.gradZ / (sample.slopeTan || 1);
  const uphill = computeSlopeMovement(slopeX, slopeZ, upDirX * 8.0, upDirZ * 8.0, false);
  const uphillSpeed = Math.hypot(uphill.vx, uphill.vz);
  assert.ok(uphill.uphillGrade > 0.1, `Expected positive uphillGrade, got ${uphill.uphillGrade}`);
  assert.ok(uphillSpeed < 7.6, `Expected uphill slowdown (< 7.6 m/s), got ${uphillSpeed}`);
  assert.ok(uphill.staminaMult > 1.1, `Expected extra uphill stamina burn, got ${uphill.staminaMult}`);

  // Walking across a manmade bridge/deck bypasses natural terrain slope penalties
  const onDeck = computeSlopeMovement(slopeX, slopeZ, upDirX * 8.0, upDirZ * 8.0, true);
  assert.equal(Math.hypot(onDeck.vx, onDeck.vz), 8.0);
  assert.equal(onDeck.staminaMult, 1);
});

test('substepped collision solver prevents high-speed tunneling through thin house walls and corner wedges', () => {
  // Thin 0.42m Kasbah house wall spanning x=[10.0, 10.42], z=[40, 50]
  const thinWall = [{ id: 'thin_house_wall', minX: 10.0, maxX: 10.42, minZ: 40, maxZ: 50, height: 4.5 }];
  // Extreme single-frame impulse (1.6m straight across the 0.42m wall!) MUST stop strictly on the west side
  const res = moveWithSubsteppedCollisions(9.4, 45, 1.6, 0, 0.48, [], thinWall);
  assert.equal(res.collided, true);
  assert.ok(res.x <= 9.53, `Actor tunneled through thin wall! Expected x <= 9.53, got ${res.x}`);

  // 90-degree interior wall corner wedge: actor pushed diagonally into corner stays strictly outside BOTH walls
  const cornerWalls = [
    { id: 'wall_east', minX: 10.0, maxX: 10.5, minZ: 40, maxZ: 50.5, height: 4.5 },
    { id: 'wall_south', minX: 0, maxX: 10.5, minZ: 50.0, maxZ: 50.5, height: 4.5 },
  ];
  const cornerRes = moveWithSubsteppedCollisions(9.3, 49.3, 1.2, 1.2, 0.48, [], cornerWalls);
  assert.equal(cornerRes.collided, true);
  assert.ok(cornerRes.x <= 9.53, `Actor clipped east corner wall! x=${cornerRes.x}`);
  assert.ok(cornerRes.z <= 49.53, `Actor clipped south corner wall! z=${cornerRes.z}`);
});

test('Cycle 1: substepped collisions prevent tunneling even on extreme >2m impulses', () => {
  const thinWall = [{ id: 'extreme_wall', minX: 10.0, maxX: 10.35, minZ: 40, maxZ: 50, height: 4.5 }];
  const res = moveWithSubsteppedCollisions(9.2, 45, 3.6, 0, 0.48, [], thinWall);
  assert.equal(res.collided, true);
  assert.ok(res.x <= 9.53, `Extreme impulse tunneled through thin wall! Expected x <= 9.53, got ${res.x}`);
});

test('Cycle 1: deserializeSavePayload sanitizes corrupted or out-of-range survival numbers', () => {
  const initial = createInitialSurvivalState();
  const raw = JSON.stringify({
    version: 2,
    savedAt: '2026-12-30T14:40:00Z',
    playerX: 5,
    playerZ: -10,
    playerYaw: 0,
    elapsedSeconds: 120,
    survival: {
      ...initial,
      health: 'corrupted',
      stamina: 9999,
      temperature: -50,
      battery: -20,
      fogExposure: 5,
      dread: Number.NaN,
    },
    inventory: [],
    puzzles: createInitialPuzzleProgress(),
    story: createInitialStoryFlags(),
  });
  const loaded = deserializeSavePayload(raw);
  assert.ok(loaded, 'Expected valid save payload with sanitized survival fields');
  assert.equal(loaded.survival.health, initial.health);
  assert.equal(loaded.survival.stamina, loaded.survival.maxStamina);
  assert.equal(loaded.survival.temperature, 25);
  assert.equal(loaded.survival.battery, 0);
  assert.equal(loaded.survival.fogExposure, 1);
  assert.equal(loaded.survival.dread, 0);
});

test('Cycle 2: hasLineOfSight2D blocks sight across solid walls while allowing low curbs and inactive barriers', () => {
  const solidWall = [{ id: 'kasbah_wall', minX: 4, maxX: 5, minZ: -5, maxZ: 5, height: 3.8 }];
  assert.equal(hasLineOfSight2D(0, 0, 10, 0, solidWall), false);
  assert.equal(hasLineOfSight2D(0, 0, 3.5, 0, solidWall), true);

  const lowCurb = [{ id: 'low_fence', minX: 4, maxX: 5, minZ: -5, maxZ: 5, height: 0.9 }];
  assert.equal(hasLineOfSight2D(0, 0, 10, 0, lowCurb), true);

  const openGate = [{ id: 'open_gate', minX: 4, maxX: 5, minZ: -5, maxZ: 5, height: 4.0, active: false }];
  assert.equal(hasLineOfSight2D(0, 0, 10, 0, openGate), true);
});

test('Cycle 2: evaluateLanternFlicker adds deeper dread sputter when threatLevel is high', () => {
  let minCalm = Infinity;
  let minThreat = Infinity;
  for (let i = 0; i < 400; i++) {
    const t = i * 0.05;
    minCalm = Math.min(minCalm, evaluateLanternFlicker(t, 1.0, 0).intensityMult);
    minThreat = Math.min(minThreat, evaluateLanternFlicker(t, 1.0, 0.95).intensityMult);
  }
  assert.ok(minCalm >= 0.75, `Calm lantern dipped too low: ${minCalm}`);
  assert.ok(minThreat < minCalm - 0.1, `Expected threat dread dips below calm flicker (${minThreat} vs ${minCalm})`);
});

test('Cycle 2: getOuterSealCount accurately counts the 4 regional outer seals', () => {
  const p = createInitialPuzzleProgress();
  assert.equal(getOuterSealCount(p), 0);
  p.solved.village_hidden_door = true;
  assert.equal(getOuterSealCount(p), 0);
  p.solved.forest_light_mirrors = true;
  p.solved.snow_sound_chimes = true;
  assert.equal(getOuterSealCount(p), 2);
});

test('Cycle 3: pack howl propagates investigation alert within 18m while leaving distant creatures calm', () => {
  const creatures = createInitialCreatures();
  const alpha = { ...creatures[0], x: 50, z: 50, homeX: 50, homeZ: 50, state: 'detect' as const, stateTimer: 0.6, alertLevel: 1 };
  const nearbyAlly = { ...creatures[1], x: 60, z: 50, homeX: 60, homeZ: 50, state: 'patrol' as const, stateTimer: 0, alertLevel: 0 };
  const farCreature = { ...creatures[2], x: 120, z: 50, homeX: 120, homeZ: 50, state: 'patrol' as const, stateTimer: 0, alertLevel: 0 };

  const res = stepCreatures(
    [alpha, nearbyAlly, farCreature],
    {
      x: 52,
      z: 50,
      yaw: 0,
      crouching: false,
      sprinting: false,
      lanternOn: true,
      flashlightOn: false,
      inSafeZone: false,
    },
    0.1
  );

  assert.equal(res.creatures[0].state, 'chase');
  assert.equal(res.creatures[1].state, 'investigate');
  assert.ok(res.creatures[1].alertLevel >= 0.55);
  assert.equal(res.creatures[2].state, 'patrol');
});

test('Cycle 3: computeStealthStatus accurately classifies hidden, caution, and hunted states', () => {
  const base = createInitialCreatures();
  assert.equal(computeStealthStatus(base), 'hidden');
  const investigating = base.map((c, i) => (i === 0 ? { ...c, state: 'investigate' as const } : c));
  assert.equal(computeStealthStatus(investigating), 'caution');
  const chasing = base.map((c, i) => (i === 0 ? { ...c, state: 'chase' as const } : c));
  assert.equal(computeStealthStatus(chasing), 'hunted');
});

test('Cycle 4: creature vision cone detects front targets, ignores distant back targets, and keeps 3.2m close sense', () => {
  // Creature at origin facing +Z (yaw = 0)
  const watcher = { x: 0, z: 0, yaw: 0 };
  assert.equal(isWithinCreatureVisionCone(watcher, 0, 10), true);
  assert.equal(isWithinCreatureVisionCone(watcher, 4, 8), true);
  assert.equal(isWithinCreatureVisionCone(watcher, 0, -10), false);
  assert.equal(isWithinCreatureVisionCone(watcher, 0, -2.5), true);
});

test('Cycle 4: crouched player sneaking behind a patrolling creature stays undetected by sight', () => {
  const base = createInitialCreatures()[0];
  const patroller = {
    ...base,
    x: 60,
    z: 60,
    homeX: 60,
    homeZ: 60,
    yaw: 0, // facing +Z
    state: 'patrol' as const,
    alertLevel: 0,
  };
  const res = stepCreatures(
    [patroller],
    {
      x: 60,
      z: 50, // 10m directly behind creature (-Z)
      yaw: 0,
      crouching: true,
      sprinting: false,
      lanternOn: false,
      flashlightOn: false,
      inSafeZone: false,
    },
    0.25
  );
  assert.equal(res.creatures[0].alertLevel, 0);
  assert.equal(res.creatures[0].state, 'patrol');
});

test('Cycle 5: isFlashlightAimedAtCreature accurately detects direct spotlight glare vs off-axis aim', () => {
  // Player at origin facing +Z (yaw = 0)
  assert.equal(isFlashlightAimedAtCreature(0, 0, 0, 0, 12), true);
  assert.equal(isFlashlightAimedAtCreature(0, 0, 0, 2, 12), true);
  assert.equal(isFlashlightAimedAtCreature(0, 0, 0, 12, 0), false);
  assert.equal(isFlashlightAimedAtCreature(0, 0, 0, 0, -12), false);
});

test('Cycle 5: shining Signal Flashlight directly at a patrolling creature alerts it even from behind', () => {
  const base = createInitialCreatures()[0];
  const patroller = {
    ...base,
    archetype: 'snow_stalker' as const,
    x: 60,
    z: 60,
    homeX: 60,
    homeZ: 60,
    yaw: 0, // facing +Z (away from player at z=50)
    state: 'patrol' as const,
    alertLevel: 0,
  };
  const res = stepCreatures(
    [patroller],
    {
      x: 60,
      z: 50,
      yaw: 0, // player facing +Z directly into creature's back with flashlight ON
      crouching: true,
      sprinting: false,
      lanternOn: false,
      flashlightOn: true,
      inSafeZone: false,
    },
    0.25
  );
  assert.ok(res.creatures[0].alertLevel > 0, 'Expected direct flashlight glare to raise creature alertLevel');
});

test('Cycle 6: stepSurvival & stepBattery enforce zero-battery tool cutoff even in safe zones', () => {
  const depleted = {
    ...createInitialSurvivalState(),
    battery: 0,
    flashlightOn: true,
    detectorOn: true,
  };
  const next = stepSurvival(depleted, {
    dt: 0.1,
    biome: 'village',
    inSafeZone: true,
    isMoving: false,
    isSprinting: false,
    isCrouching: false,
  });
  assert.equal(next.flashlightOn, false);
  assert.equal(next.detectorOn, false);
  assert.ok(next.battery > 0, 'Expected battery to recharge inside safe zone after cutoff');

  const direct = stepBattery(0, true, false, NaN, true);
  assert.equal(direct.autoTurnedOff, true);
  assert.equal(direct.flashlightOn, false);
  assert.equal(Number.isFinite(direct.battery), true);
});

test('Cycle 6: evaluateStreamingLod uses bounds-aware surface distance for large structures', () => {
  const res = evaluateStreamingLod({
    inFrustum: true,
    dist: 48,
    boundingRadius: 22,
    nearDist: 35,
    farDist: 75,
    interiorDist: 30,
    lodMult: 1,
    prevLod: 1,
    isPlayerInside: false,
  });
  assert.equal(res.lod, 0);
  assert.equal(res.showDetail, true);
  assert.equal(res.showInterior, true);
});

test('Cycle 6: evaluateEnding validates unique known shrine and clue IDs against duplicates', () => {
  const puzzles = createInitialPuzzleProgress();
  puzzles.solved.city_amanar_seal = true;
  const dupStory = {
    ...createInitialStoryFlags(),
    discoveredShrines: [SECRET_SHRINES[0].id, SECRET_SHRINES[0].id, SECRET_SHRINES[0].id],
    foundClues: ['clue_1', 'clue_1', 'clue_1', 'clue_1', 'clue_1', 'clue_1', 'clue_1'],
  };
  assert.equal(evaluateEnding(dupStory, puzzles), 'standard_seal');

  const validStory = {
    ...createInitialStoryFlags(),
    discoveredShrines: SECRET_SHRINES.map((s) => s.id),
    foundClues: WORLD_CLUES.slice(0, 7).map((c) => c.id),
  };
  assert.equal(evaluateEnding(validStory, puzzles), 'true_awakening');
});

test('Cycle 6: CinematicDirector.step sanitizes NaN dt without poisoning camera or completion', () => {
  const director = new CinematicDirector();
  let completed = false;
  director.start('intro_arrival', { x: 0, y: 2, z: 46 }, () => {
    completed = true;
  });
  const nanStep = director.step(Number.NaN);
  assert.ok(nanStep !== null);
  assert.ok(nanStep.camPos.every((v) => Number.isFinite(v)));
  assert.ok(Number.isFinite(nanStep.caption.progress));
  assert.equal(completed, false);

  for (let i = 0; i < 400 && !completed; i++) {
    director.step(0.1);
  }
  assert.equal(completed, true);
});

test('Cycle 7: clampCameraAgainstWallBoxes clips ray starting inside an expanded wall box', () => {
  const boxes = [{ minX: -2, maxX: 2, minZ: -2, maxZ: 2, height: 4, active: true }];
  const clamped = clampCameraAgainstWallBoxes(0, 0, 10, 0, boxes, 0.42);
  assert.equal(clamped.clipped, true);
  assert.ok(Number.isFinite(clamped.x) && Number.isFinite(clamped.z));
  assert.ok(clamped.x < 3, 'Expected camera to stay clipped near origin instead of crossing far side of wall');
});

test('Cycle 7: computeAyyurAnimationWeights sanitizes NaN horizontalSpeed and timers', () => {
  const w = computeAyyurAnimationWeights({
    horizontalSpeed: Number.NaN,
    isGrounded: true,
    isCrouching: false,
    interactTimer: Number.NaN,
    pulseCastTimer: Number.NaN,
  });
  for (const val of Object.values(w)) {
    assert.equal(Number.isFinite(val), true);
  }
  assert.equal(w.Idle, 1);
});

test('Cycle 7: stepCreatures sanitizes NaN dtRaw without corrupting creature state', () => {
  const initial = createInitialCreatures();
  const res = stepCreatures(
    initial,
    {
      x: 0,
      z: 0,
      yaw: 0,
      crouching: false,
      sprinting: false,
      lanternOn: true,
      flashlightOn: false,
      inSafeZone: false,
    },
    Number.NaN
  );
  for (const c of res.creatures) {
    assert.ok(Number.isFinite(c.x) && Number.isFinite(c.z) && Number.isFinite(c.alertLevel));
    assert.ok(Number.isFinite(c.stateTimer));
  }
});

test('Cycle 7: stepWeatherState sanitizes NaN dt keeping timer and intensities finite', () => {
  const initial = createInitialWeatherState();
  const next = stepWeatherState(initial, 'cedar_forest', Number.NaN);
  assert.ok(Number.isFinite(next.timer));
  assert.ok(Number.isFinite(next.rainIntensity));
  assert.ok(Number.isFinite(next.snowIntensity));
  assert.ok(Number.isFinite(next.fogMultiplier));
});

test('Cycle 7: evaluateQuests deduplicates repeated clue, brazier, and shrine IDs', () => {
  const puzzles = createInitialPuzzleProgress();
  const dupStory = {
    ...createInitialStoryFlags(),
    litBraziers: [TRAIL_BRAZIERS[0].id, TRAIL_BRAZIERS[0].id, 'unknown_brazier'],
    foundClues: [WORLD_CLUES[0].id, WORLD_CLUES[0].id, WORLD_CLUES[0].id, '   '],
    discoveredShrines: [SECRET_SHRINES[0].id, SECRET_SHRINES[0].id],
  };
  const quests = evaluateQuests(dupStory, puzzles);
  const braziersQ = quests.find((q) => q.id === 'side_braziers')!;
  const cluesQ = quests.find((q) => q.id === 'side_archive_clues')!;
  const shrinesQ = quests.find((q) => q.id === 'secret_shrines')!;
  assert.equal(braziersQ.progress, 1);
  assert.equal(cluesQ.progress, 1);
  assert.equal(shrinesQ.progress, 1);
});

test('Cycle 8: sanitizeAmbienceInputs clamps NaN, Infinity, and out-of-range values', () => {
  const nanOut = sanitizeAmbienceInputs(Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY);
  assert.deepEqual(nanOut, { dt: 0, threatLevel: 0, dreadLevel: 0 });

  const clamped = sanitizeAmbienceInputs(3.5, 2.4, -0.5);
  assert.deepEqual(clamped, { dt: 0.25, threatLevel: 1, dreadLevel: 0 });

  const normal = sanitizeAmbienceInputs(0.016, 0.45, 0.3);
  assert.deepEqual(normal, { dt: 0.016, threatLevel: 0.45, dreadLevel: 0.3 });
});

test('Cycle 8: stepSurvival sanitizes NaN dt and NaN nearbyThreatLevel without poisoning state', () => {
  const initial = createInitialSurvivalState();
  const next = stepSurvival(initial, {
    dt: Number.NaN,
    biome: 'snow_mountains',
    inSafeZone: false,
    isMoving: true,
    isSprinting: true,
    isCrouching: false,
    nearbyThreatLevel: Number.NaN,
  });
  assert.equal(next.health, initial.health);
  assert.equal(next.stamina, initial.stamina);
  assert.equal(next.battery, initial.battery);
  assert.equal(Number.isFinite(next.temperature), true);
  assert.equal(Number.isFinite(next.dread), true);
  assert.equal(Number.isFinite(next.fogExposure), true);
});

test('Cycle 8: evaluateStreamingLod culls out-of-frustum nodes even inside nearDist', () => {
  const res = evaluateStreamingLod({
    inFrustum: false,
    dist: 14,
    boundingRadius: 4,
    nearDist: 35,
    farDist: 75,
    interiorDist: 30,
    lodMult: 1,
    prevLod: 0,
    isPlayerInside: false,
  });
  assert.equal(res.lod, 2);
  assert.equal(res.showDetail, false);
  assert.equal(res.showInterior, false);
  assert.equal(res.culledOutOfView, true);
});

test('Cycle 9: evaluateQuests and evaluateEnding reject fabricated/unknown clue IDs', () => {
  const puzzles = createInitialPuzzleProgress();
  puzzles.solved.city_amanar_seal = true;
  const fakeStory = {
    ...createInitialStoryFlags(),
    discoveredShrines: SECRET_SHRINES.map((s) => s.id),
    foundClues: ['fake_1', 'fake_2', 'fake_3', 'fake_4', 'fake_5', 'fake_6', 'fake_7', 'fake_8', 'fake_9', 'fake_10'],
  };
  const quests = evaluateQuests(fakeStory, puzzles);
  const cluesQ = quests.find((q) => q.id === 'side_archive_clues')!;
  assert.equal(cluesQ.progress, 0);
  assert.equal(cluesQ.completed, false);
  assert.equal(evaluateEnding(fakeStory, puzzles), 'standard_seal');
});

test('Cycle 9: evaluateLanternFlicker sanitizes NaN and Infinity inputs', () => {
  const sample = evaluateLanternFlicker(Number.NaN, Number.POSITIVE_INFINITY, Number.NaN);
  assert.equal(Number.isFinite(sample.intensityMult), true);
  assert.equal(Number.isFinite(sample.offsetX), true);
  assert.equal(Number.isFinite(sample.offsetY), true);
  assert.equal(Number.isFinite(sample.warmShift), true);
  assert.ok(sample.intensityMult >= 0.48 && sample.intensityMult <= 1.24);
});

test('Cycle 9: applyCreatureDamage ignores NaN and non-positive damage without corrupting health', () => {
  const state = { ...createInitialSurvivalState(), inSafeZone: false, health: 80 };
  const afterNan = applyCreatureDamage(state, Number.NaN);
  assert.equal(afterNan.health, 80);
  const afterZero = applyCreatureDamage(state, 0);
  assert.equal(afterZero.health, 80);
  const afterNeg = applyCreatureDamage(state, -15);
  assert.equal(afterNeg.health, 80);
});

test('Cycle 9: stepWeatherState recovers from corrupted NaN duration', () => {
  const corrupted = { ...createInitialWeatherState(), duration: Number.NaN, timer: 5 };
  const next = stepWeatherState(corrupted, 'village', 1.0);
  assert.equal(Number.isFinite(next.duration), true);
  assert.ok(next.duration > 0);
  assert.equal(Number.isFinite(next.timer), true);
});

test('Cycle 10: clampCameraAgainstWallBoxes never overshoots a short ray starting inside a wall box', () => {
  const boxes = [{ minX: -2, maxX: 2, minZ: -2, maxZ: 2, height: 4, active: true }];
  const clamped = clampCameraAgainstWallBoxes(0, 0, 0.15, 0, boxes, 0.42);
  assert.equal(clamped.clipped, true);
  assert.ok(clamped.x >= 0 && clamped.x <= 0.15 + 1e-6);
});

test('Cycle 10: CinematicDirector.start sanitizes NaN/Infinity anchor coordinates', () => {
  const director = new CinematicDirector();
  director.start('intro_arrival', { x: Number.NaN, y: Number.POSITIVE_INFINITY, z: Number.NEGATIVE_INFINITY });
  const frame = director.step(0.05);
  assert.ok(frame !== null);
  assert.ok(frame.camPos.every((v) => Number.isFinite(v)));
  assert.ok(frame.lookAt.every((v) => Number.isFinite(v)));
});

test('Cycle 10: evaluateDynamicLighting sanitizes NaN timeOfDay and flash inputs', () => {
  const sample = evaluateDynamicLighting({
    timeOfDay: Number.NaN,
    biome: 'village',
    weatherCondition: 'clear',
    indoorBlend: Number.NaN,
    lightningFlash: Number.NaN,
    pulseFlash: Number.POSITIVE_INFINITY,
  });
  assert.equal(Number.isFinite(sample.timeOfDay), true);
  assert.equal(Number.isFinite(sample.keyIntensity), true);
  assert.equal(Number.isFinite(sample.hemiIntensity), true);
  assert.equal(Number.isFinite(sample.rimIntensity), true);
  assert.ok(sample.keyColor.every((v) => Number.isFinite(v)));
});

test('Cycle 10: evaluateStreamingLod falls back cleanly when lodMult is NaN', () => {
  const res = evaluateStreamingLod({
    inFrustum: true,
    dist: 18,
    boundingRadius: 4,
    nearDist: 35,
    farDist: 75,
    interiorDist: 30,
    lodMult: Number.NaN,
    prevLod: 0,
    isPlayerInside: false,
  });
  assert.equal(res.lod, 0);
  assert.equal(res.showDetail, true);
});

test('Cycle 10: canCraftRecipe and craftRecipe aggregate and consume across split inventory stacks', () => {
  const splitInv = [
    { id: 'atlas_thyme', name: 'زعتر الأطلس', category: 'resource' as const, quantity: 0, description: '' },
    { id: 'atlas_thyme', name: 'زعتر الأطلس', category: 'resource' as const, quantity: 1, description: '' },
    { id: 'atlas_thyme', name: 'زعتر الأطلس', category: 'resource' as const, quantity: 1, description: '' },
  ];
  assert.equal(canCraftRecipe(splitInv, 'craft_warm_tea'), true);
  const { nextInventory, craftedName } = craftRecipe(splitInv, 'craft_warm_tea');
  assert.ok(craftedName !== null);
  const remainingThyme = nextInventory
    .filter((i) => i.id === 'atlas_thyme')
    .reduce((s, i) => s + i.quantity, 0);
  assert.equal(remainingThyme, 1);
});

test('Cycle 11: disposeObject3DResources frees alphaMap, bumpMap, aoMap, standard maps, materials & geometry once', () => {
  const group = new THREE.Group();
  const geo = new THREE.BoxGeometry(1, 1, 1);
  let geoDisposed = 0;
  let matDisposed = 0;
  const texDisposed = new Map<string, number>();

  const makeTrackedTex = (key: string) => {
    const t = new THREE.Texture();
    t.dispose = () => {
      texDisposed.set(key, (texDisposed.get(key) ?? 0) + 1);
    };
    return t;
  };

  const sharedAlpha = makeTrackedTex('alphaMap');
  const mat = new THREE.MeshStandardMaterial({
    map: makeTrackedTex('map'),
    normalMap: makeTrackedTex('normalMap'),
    alphaMap: sharedAlpha,
    bumpMap: makeTrackedTex('bumpMap'),
    aoMap: makeTrackedTex('aoMap'),
  });
  mat.dispose = () => {
    matDisposed++;
  };
  geo.dispose = () => {
    geoDisposed++;
  };

  const meshA = new THREE.Mesh(geo, mat);
  const meshB = new THREE.Mesh(geo, mat);
  group.add(meshA, meshB);

  disposeObject3DResources(group);
  assert.equal(geoDisposed, 1);
  assert.equal(matDisposed, 1);
  assert.equal(texDisposed.get('map'), 1);
  assert.equal(texDisposed.get('normalMap'), 1);
  assert.equal(texDisposed.get('alphaMap'), 1);
  assert.equal(texDisposed.get('bumpMap'), 1);
  assert.equal(texDisposed.get('aoMap'), 1);
});

test('Cycle 11: evaluateStreamingLod frustum-edge hysteresis holds LOD0 during grace frames before culling', () => {
  const held = evaluateStreamingLod({
    inFrustum: false,
    dist: 20,
    boundingRadius: 4,
    nearDist: 32,
    farDist: 72,
    interiorDist: 24,
    lodMult: 1,
    prevLod: 0,
    isPlayerInside: false,
    outOfFrustumFrames: 2,
    frustumGraceFrames: 4,
  });
  assert.equal(held.lod, 0);
  assert.equal(held.showDetail, true);
  assert.equal(held.culledOutOfView, false);

  const culled = evaluateStreamingLod({
    inFrustum: false,
    dist: 20,
    boundingRadius: 4,
    nearDist: 32,
    farDist: 72,
    interiorDist: 24,
    lodMult: 1,
    prevLod: 0,
    isPlayerInside: false,
    outOfFrustumFrames: 4,
    frustumGraceFrames: 4,
  });
  assert.equal(culled.lod, 2);
  assert.equal(culled.showDetail, false);
  assert.equal(culled.culledOutOfView, true);
});

test('Cycle 11: StreamingLodController retains detail across rapid camera turn grace frames then culls', () => {
  const ctrl = new StreamingLodController();
  const detailGroup = new THREE.Group();
  const proxyGroup = new THREE.Group();
  ctrl.register({
    id: 'kasbah_test',
    center: new THREE.Vector3(0, 0, -18),
    boundingRadius: 4,
    detailGroup,
    proxyGroup,
    nearDist: 32,
    farDist: 72,
    interiorDist: 24,
  });

  const cam = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 200);
  cam.position.set(0, 2, 0);
  cam.lookAt(0, 0, -18);
  cam.updateMatrixWorld();

  // Frame 1: in view -> LOD0
  ctrl.update(cam, 1, null);
  assert.equal(detailGroup.visible, true);
  assert.equal(ctrl.stats.culledOutOfView, 0);

  // Turn camera 180 degrees away: held for 4 grace frames (frames 1..4 out of frustum)
  cam.lookAt(0, 0, 18);
  cam.updateMatrixWorld();
  for (let i = 0; i < 4; i++) {
    ctrl.update(cam, 1, null);
    assert.equal(detailGroup.visible, true, `expected detail held during grace frame ${i + 1}`);
  }

  // Frame 5 out of frustum: now culled
  ctrl.update(cam, 1, null);
  assert.equal(detailGroup.visible, false);
  assert.equal(ctrl.stats.culledOutOfView, 1);
});

test('Cycle 11: creature detect transition sets triggeredAlert and search sweeps yaw cleanly to return', () => {
  const creatures = createInitialCreatures();
  const c = {
    ...creatures[0],
    state: 'patrol' as const,
    alertLevel: 0.9,
    x: 0,
    z: 0,
    yaw: 0,
    homeX: 15,
    homeZ: 15,
  };
  const detectStep = stepCreatures(
    [c],
    {
      x: 0,
      z: 6,
      yaw: 0,
      crouching: false,
      sprinting: false,
      lanternOn: true,
      flashlightOn: false,
      inSafeZone: false,
    },
    0.1
  );
  assert.equal(detectStep.creatures[0].state, 'detect');
  assert.equal(detectStep.triggeredAlert, true);

  let searching = { ...detectStep.creatures[0], state: 'search' as const, stateTimer: 0, alertLevel: 0 };
  const initialYaw = searching.yaw;
  for (let i = 0; i < 90; i++) {
    const res = stepCreatures(
      [searching],
      {
        x: 90,
        z: 90,
        yaw: 0,
        crouching: true,
        sprinting: false,
        lanternOn: false,
        flashlightOn: false,
        inSafeZone: false,
      },
      0.1
    );
    searching = res.creatures[0];
    assert.equal(Number.isFinite(searching.yaw), true);
  }
  assert.notEqual(searching.yaw, initialYaw);
  assert.equal(searching.state, 'return');
});

test('Cycle 11: puzzle solver checks reject NaN and malformed inputs safely', () => {
  assert.equal(checkMirrorsSolved([Number.NaN, 1, 2]), false);
  assert.equal(checkSluicesSolved([1, Number.POSITIVE_INFINITY, 2]), false);
  assert.equal(checkChimesSolved([Number.NaN, 1, 2, 3]), false);
  assert.equal(checkTifinaghSolved([0, 1, Number.NaN, 3]), false);
  assert.equal(checkMirrorsSolved(null as unknown as number[]), false);
});

test('Cycle 12: computeDetectorReading tracks undiscovered secret shrines, clues, and relative bearing accurately', () => {
  // Place player just south of the first secret shrine (shrine_cedar_altar) facing north (yaw = Math.PI -> fwdZ = -1)
  const shrine = SECRET_SHRINES[0];
  const reading = computeDetectorReading(
    shrine.x,
    shrine.z + 12,
    Math.PI,
    [],
    [],
    []
  );
  assert.equal(reading.targetKind, 'shrine');
  assert.equal(reading.distanceMeters, 12);
  assert.ok(reading.strength > 0.7 && reading.strength <= 1);
  assert.ok(reading.relativeAngleRad !== null && Math.abs(reading.relativeAngleRad) < 0.05);

  // Once the shrine is discovered, it is ignored
  const afterDiscovery = computeDetectorReading(
    shrine.x,
    shrine.z + 12,
    Math.PI,
    WORLD_CLUES.map((c) => c.id),
    SECRET_SHRINES.map((s) => s.id),
    []
  );
  assert.equal(afterDiscovery.targetKind, null);
  assert.equal(afterDiscovery.strength, 0);
  assert.equal(afterDiscovery.relativeAngleRad, null);
});

test('Cycle 12: computeDetectorReading computes right/left signed bearing correctly', () => {
  // Player at (0, 0) facing +Z (yaw = 0 -> fwd=(0,1), right=(1,0)); creature at (10, 0) is directly to the right (+PI/2)
  const rightReading = computeDetectorReading(
    0,
    0,
    0,
    WORLD_CLUES.map((c) => c.id),
    SECRET_SHRINES.map((s) => s.id),
    [{ x: 10, z: 0, state: 'patrol' }]
  );
  assert.equal(rightReading.targetKind, 'creature');
  assert.equal(rightReading.distanceMeters, 10);
  assert.ok(rightReading.relativeAngleRad !== null && rightReading.relativeAngleRad > 1.4);
});

test('Cycle 12: applyDefensivePulse stuns close creatures and alerts outer echo-ring stalkers without disturbing far ones', () => {
  const base = createInitialCreatures();
  const closeCreature = { ...base[0], id: 'close', state: 'chase' as const, x: 5, z: 0 };
  const echoCreature = { ...base[1], id: 'echo', state: 'patrol' as const, x: 20, z: 0, alertLevel: 0 };
  const farCreature = { ...base[2], id: 'far', state: 'patrol' as const, x: 40, z: 0, alertLevel: 0 };

  const res = applyDefensivePulse([closeCreature, echoCreature, farCreature], 0, 0, 12.5, 26);
  assert.equal(res.hitCount, 1);
  assert.equal(res.alertedCount, 1);
  assert.equal(res.creatures[0].state, 'stunned');
  assert.equal(res.creatures[1].state, 'investigate');
  assert.equal(res.creatures[1].investigateX, 0);
  assert.equal(res.creatures[1].investigateZ, 0);
  assert.ok(res.creatures[1].alertLevel >= 0.52);
  assert.equal(res.creatures[2].state, 'patrol');
  assert.equal(res.creatures[2].alertLevel, 0);
});

test('Cycle 12: groundHeightAt sanitizes NaN and Infinity coordinates to finite terrain height', () => {
  const originH = groundHeightAt(0, 0);
  const nanH = groundHeightAt(Number.NaN, Number.POSITIVE_INFINITY);
  assert.equal(Number.isFinite(nanH), true);
  assert.equal(nanH, originH);
});

test('Cycle 12: computeDetectorReading handles NaN player coordinates and excludes banished creatures', () => {
  const res = computeDetectorReading(
    Number.NaN,
    Number.NaN,
    Number.NaN,
    WORLD_CLUES.map((c) => c.id),
    SECRET_SHRINES.map((s) => s.id),
    [{ x: 2, z: 2, state: 'banished' }]
  );
  assert.equal(res.strength, 0);
  assert.equal(res.targetKind, null);
  assert.equal(res.distanceMeters, null);
});

test('Cycle 13: computeCreatureSlopeSpeedScale slows ordinary creatures on steep ridges while snow_stalker keeps traction', () => {
  assert.equal(computeCreatureSlopeSpeedScale('forest_guardian', 0.1), 1.0);
  const guardianSteep = computeCreatureSlopeSpeedScale('forest_guardian', 0.65);
  const snowStalkerSteep = computeCreatureSlopeSpeedScale('snow_stalker', 0.65);
  assert.ok(guardianSteep < 0.78);
  assert.ok(snowStalkerSteep > guardianSteep);
  assert.ok(snowStalkerSteep >= 0.88);
  assert.equal(computeCreatureSlopeSpeedScale('fog_shadow', Number.NaN), 1.0);
});

test('Cycle 13: computeExpeditionCompletion scores full completion at 100% with legendary rank', () => {
  const full = computeExpeditionCompletion({
    sealsSolved: 7,
    sealsTotal: 7,
    cluesFound: 7,
    cluesTotal: 7,
    shrinesFound: 3,
    shrinesTotal: 3,
    braziersLit: 6,
    braziersTotal: 6,
    chestsOpened: 5,
    chestsTotal: 5,
    regionsVisited: 7,
    regionsTotal: 7,
  });
  assert.equal(full.percent, 100);
  assert.equal(full.rankTitle, 'حارس أمانار الأسطوري');
});

test('Cycle 13: computeExpeditionCompletion clamps NaN/negative values and assigns progressive Arabic ranks', () => {
  const bad = computeExpeditionCompletion({
    sealsSolved: Number.NaN,
    sealsTotal: 7,
    cluesFound: -4,
    cluesTotal: 7,
    shrinesFound: 0,
    shrinesTotal: 0,
    braziersLit: 0,
    braziersTotal: 6,
    chestsOpened: 0,
    chestsTotal: 5,
    regionsVisited: 1,
  });
  assert.ok(bad.percent >= 0 && bad.percent < 45);
  assert.equal(bad.rankTitle, 'عابر الضباب');

  const mid = computeExpeditionCompletion({
    sealsSolved: 4,
    sealsTotal: 7,
    cluesFound: 4,
    cluesTotal: 7,
    shrinesFound: 1,
    shrinesTotal: 3,
    braziersLit: 3,
    braziersTotal: 6,
    chestsOpened: 2,
    chestsTotal: 5,
    regionsVisited: 5,
  });
  assert.ok(mid.percent >= 45 && mid.percent < 75);
  assert.equal(mid.rankTitle, 'مستكشف الجبال');
});

test('Cycle 13: computeDetectorReading triggers <= 8m proximity threshold cleanly for shrine chime', () => {
  const shrine = SECRET_SHRINES[1];
  const near = computeDetectorReading(shrine.x + 3, shrine.z + 4, 0, [], [], []);
  assert.equal(near.targetKind, 'shrine');
  assert.equal(near.distanceMeters, 5);
  assert.ok(near.distanceMeters !== null && near.distanceMeters <= 8);
});

test('Cycle 13: stepCreatures keeps valid finite positions on steep mountain coordinates', () => {
  const base = createInitialCreatures();
  const steepSnow = {
    ...base[2],
    archetype: 'snow_stalker' as const,
    state: 'chase' as const,
    x: -44,
    z: -48,
    homeX: -44,
    homeZ: -48,
  };
  const res = stepCreatures(
    [steepSnow],
    {
      x: -36,
      z: -42,
      yaw: 0,
      crouching: false,
      sprinting: false,
      lanternOn: true,
      flashlightOn: false,
      inSafeZone: false,
    },
    0.05
  );
  assert.equal(Number.isFinite(res.creatures[0].x), true);
  assert.equal(Number.isFinite(res.creatures[0].y), true);
  assert.equal(Number.isFinite(res.creatures[0].z), true);
});

// ======================== CYCLE 14 UNIT TESTS ========================

test('Cycle 14: isLowBatteryWarning triggers below 18% with active drain and sanitizes NaN', () => {
  assert.equal(isLowBatteryWarning(LOW_BATTERY_THRESHOLD - 0.5, true), true);
  assert.equal(isLowBatteryWarning(LOW_BATTERY_THRESHOLD, true), false);
  assert.equal(isLowBatteryWarning(10, false), false);
  assert.equal(isLowBatteryWarning(0, true), false);
  assert.equal(isLowBatteryWarning(Number.NaN, true), false);
});

test('Cycle 14: computeWeatherParticleScale scales snow/rain/fog density monotonically and sanitizes NaN', () => {
  const clear = computeWeatherParticleScale(0.85, 0, 0);
  const blizzard = computeWeatherParticleScale(2.1, 0.95, 0);
  const bad = computeWeatherParticleScale(Number.NaN, Number.POSITIVE_INFINITY, Number.NaN);

  assert.ok(blizzard.countMult > clear.countMult, 'Blizzard should increase active particle count multiplier');
  assert.ok(blizzard.opacityMult > clear.opacityMult, 'Blizzard should thicken particle opacity');
  assert.ok(blizzard.sizeMult > clear.sizeMult, 'Blizzard should scale flake size slightly');
  assert.ok(blizzard.countMult <= 1.0 && clear.countMult >= 0.55);
  assert.ok(Number.isFinite(bad.countMult) && Number.isFinite(bad.opacityMult) && Number.isFinite(bad.sizeMult));
});

test('Cycle 14: computeSlopeMovement sanitizes NaN/Infinity coordinates and velocity without propagating NaN', () => {
  const res = computeSlopeMovement(Number.NaN, Number.POSITIVE_INFINITY, Number.NaN, -Number.POSITIVE_INFINITY, false);
  assert.ok(Number.isFinite(res.vx) && Number.isFinite(res.vz));
  assert.ok(Number.isFinite(res.speedMult) && Number.isFinite(res.slopeAngleDeg));
  const deck = computeSlopeMovement(Number.NaN, 0, Number.NaN, 3.2, true);
  assert.equal(deck.vx, 0);
  assert.equal(deck.vz, 3.2);
});

test('Cycle 14: resolveWorldCollisions sanitizes NaN coordinates and invalid actorRadius safely', () => {
  const res = resolveWorldCollisions(Number.NaN, Number.NEGATIVE_INFINITY, Number.NaN, [], []);
  assert.ok(Number.isFinite(res.x) && Number.isFinite(res.z));
  assert.equal(res.x, 0);
  assert.equal(res.z, 0);
});

test('Cycle 14: moveWithSubsteppedCollisions handles NaN deltas cleanly without throwing or producing NaN', () => {
  const res = moveWithSubsteppedCollisions(5, 10, Number.NaN, Number.POSITIVE_INFINITY, 0.45, [], []);
  assert.ok(Number.isFinite(res.x) && Number.isFinite(res.z));
  assert.equal(res.x, 5);
  assert.equal(res.z, 10);
});

// ======================== CYCLE 15 UNIT TESTS ========================

test('Cycle 15: findNearestSafeHearth locates closest hearth and sanitizes NaN coordinates', () => {
  const nearVillage = findNearestSafeHearth(0, 36);
  assert.equal(nearVillage.hearth.id, 'hearth_village');
  assert.equal(nearVillage.distanceMeters, 2);

  const nearShelter = findNearestSafeHearth(-38, -40);
  assert.equal(nearShelter.hearth.id, 'hearth_shelter');
  assert.equal(nearShelter.distanceMeters, 2);

  const bad = findNearestSafeHearth(Number.NaN, Number.POSITIVE_INFINITY);
  assert.ok(Number.isFinite(bad.distanceMeters));
  assert.ok(bad.hearth.id.length > 0);
});

test('Cycle 15: computeHearthRecoil repels creatures inside safe hearth fire perimeter', () => {
  // Village hearth is at (0, 34), radius 6.5 -> margin 1.6 => repels within 8.1m
  const inside = computeHearthRecoil(3, 34);
  assert.equal(inside.repelled, true);
  assert.ok(inside.pushX > 0.9);
  assert.equal(inside.hearthName, 'موقد ساحة القرية');

  const outside = computeHearthRecoil(0, 50);
  assert.equal(outside.repelled, false);
  assert.equal(outside.hearthName, null);
});

test('Cycle 15: chasing creature entering a safe hearth perimeter recoils outward and transitions to return', () => {
  const base = createInitialCreatures()[0];
  const chaser = {
    ...base,
    x: 4,
    z: 34, // 4m from village hearth (0, 34), inside radius 6.5 + margin 1.6
    homeX: 28,
    homeZ: 34,
    state: 'chase' as const,
    hasAttackToken: true,
    alertLevel: 1,
  };
  const res = stepCreatures(
    [chaser],
    {
      x: 15,
      z: 34,
      yaw: 0,
      crouching: false,
      sprinting: false,
      lanternOn: true,
      flashlightOn: false,
      inSafeZone: false,
    },
    0.05
  );
  assert.equal(res.creatures[0].state, 'return');
  assert.equal(res.creatures[0].hasAttackToken, false);
  assert.ok(res.creatures[0].x > chaser.x, 'Creature should recoil outward away from hearth center');
  assert.ok(res.creatures[0].hitFlash >= 0.2);
});

test('Cycle 15: computeHeartbeatInterval stays silent in safe/calm states and accelerates with dread or critical health', () => {
  assert.equal(computeHeartbeatInterval(0.95, 10, true), null);
  assert.equal(computeHeartbeatInterval(0.4, 80, false), null);

  const mildDread = computeHeartbeatInterval(0.72, 100, false);
  const peakDread = computeHeartbeatInterval(1.0, 100, false);
  const critHealth = computeHeartbeatInterval(0.0, 8, false);

  assert.ok(mildDread !== null && peakDread !== null && critHealth !== null);
  assert.ok(peakDread! < mildDread!, 'Higher dread should accelerate heartbeat interval');
  assert.ok(peakDread! >= 0.45 && peakDread! <= 0.55);
  assert.ok(critHealth! < 0.7);
});

test('Cycle 15: computeHeartbeatInterval sanitizes NaN/Infinity inputs safely', () => {
  assert.equal(computeHeartbeatInterval(Number.NaN, Number.NaN, false), null);
  const safe = computeHeartbeatInterval(Number.POSITIVE_INFINITY, 100, false);
  assert.equal(safe, null);
});

// ======================== CYCLE 16 UNIT TESTS ========================

test('Cycle 16: computeFrostShiverIntensity activates below 32°C outside safe zones and sanitizes NaN', () => {
  assert.equal(computeFrostShiverIntensity(35.0, false), 0);
  assert.equal(computeFrostShiverIntensity(30.0, true), 0);
  assert.equal(computeFrostShiverIntensity(Number.NaN, false), 0);

  const mild = computeFrostShiverIntensity(31.2, false);
  const severe = computeFrostShiverIntensity(29.0, false);
  assert.ok(mild > 0 && severe > mild && severe <= 1);
});

test('Cycle 16: getArabicCompassDirection maps 8 cardinal/intercardinal directions cleanly', () => {
  assert.equal(getArabicCompassDirection(0, -10), 'شمال');
  assert.equal(getArabicCompassDirection(10, 0), 'شرق');
  assert.equal(getArabicCompassDirection(0, 10), 'جنوب');
  assert.equal(getArabicCompassDirection(-10, 0), 'غرب');
  assert.equal(getArabicCompassDirection(10, -10), 'شمال شرق');
  assert.equal(getArabicCompassDirection(0, 0), 'في موقعك');
});

test('Cycle 16: findNearestUnsolvedPuzzle picks closest unsolved puzzle and gates ancient city behind caveGateOpen', () => {
  const puzzles = createInitialPuzzleProgress();
  const nearVillage = findNearestUnsolvedPuzzle(0, 34, puzzles);
  assert.ok(nearVillage !== null);
  assert.equal(nearVillage!.id, 'village_hidden_door');

  // Solve village door -> next nearest from (-40, 4) should be forest_light_mirrors
  puzzles.solved.village_hidden_door = true;
  const nearForest = findNearestUnsolvedPuzzle(-40, 4, puzzles);
  assert.equal(nearForest!.id, 'forest_light_mirrors');

  // Even near ancient city (0, -82), city_amanar_seal stays gated until caveGateOpen is true
  const gated = findNearestUnsolvedPuzzle(0, -82, puzzles);
  assert.equal(gated!.id, 'cave_tifinagh_lock');
  puzzles.caveGateOpen = true;
  const unlocked = findNearestUnsolvedPuzzle(0, -82, puzzles);
  assert.equal(unlocked!.id, 'city_amanar_seal');
});

test('Cycle 16: advanceTimeOfDay and formatClockHours sanitize NaN/Infinity inputs safely', () => {
  const h1 = advanceTimeOfDay(Number.NaN, 'dynamic', Number.POSITIVE_INFINITY);
  assert.ok(Number.isFinite(h1) && h1 >= 0 && h1 < 24);
  const h2 = advanceTimeOfDay(18, 'night', Number.NaN);
  assert.ok(Number.isFinite(h2) && h2 >= 0 && h2 < 24);
  assert.equal(formatClockHours(Number.NaN), '12:00');
});

test('Cycle 16: evaluateDynamicLighting remains completely finite under NaN timeOfDay and flashes', () => {
  const sample = evaluateDynamicLighting({
    timeOfDay: Number.NaN,
    biome: 'snow_mountains',
    weatherCondition: 'snow',
    indoorBlend: Number.NaN,
    lightningFlash: Number.POSITIVE_INFINITY,
    pulseFlash: Number.NEGATIVE_INFINITY,
  });
  assert.ok(Number.isFinite(sample.keyIntensity));
  assert.ok(Number.isFinite(sample.exposure));
  assert.equal(sample.clockText, '12:00');
});

// ======================== CYCLE 17 UNIT TESTS ========================

test('Cycle 17: computeAmuletWardBonus reduces dread buildup and accelerates calm recovery', () => {
  const withoutAmulet = computeAmuletWardBonus(false);
  const withAmulet = computeAmuletWardBonus(true);
  assert.ok(withAmulet.dreadMultiplier < withoutAmulet.dreadMultiplier);
  assert.ok(withAmulet.dreadDecayBoost > withoutAmulet.dreadDecayBoost);
  assert.ok(withAmulet.damageMultiplier < withoutAmulet.damageMultiplier);

  const baseCalm = { ...createInitialSurvivalState(), dread: 0.7, amuletEquipped: false, lanternOn: true };
  const wardCalm = { ...createInitialSurvivalState(), dread: 0.7, amuletEquipped: true, lanternOn: true };
  const stepA = stepSurvival(baseCalm, {
    dt: 0.1,
    biome: 'village',
    inSafeZone: false,
    isMoving: false,
    isSprinting: false,
    isCrouching: false,
    nearbyThreatLevel: 0,
  });
  const stepB = stepSurvival(wardCalm, {
    dt: 0.1,
    biome: 'village',
    inSafeZone: false,
    isMoving: false,
    isSprinting: false,
    isCrouching: false,
    nearbyThreatLevel: 0,
  });
  assert.ok(stepB.dread < stepA.dread, 'Equipped amulet should calm dread faster');
});

test('Cycle 17: summarizePuzzleProgress tracks solved, available, and cave-gated puzzles accurately', () => {
  const puzzles = createInitialPuzzleProgress();
  const s0 = summarizePuzzleProgress(puzzles);
  assert.equal(s0.solvedCount, 0);
  assert.equal(s0.totalCount, 7);
  const cityItem0 = s0.items.find((i) => i.id === 'city_amanar_seal');
  assert.equal(cityItem0?.locked, true);

  puzzles.solved.village_hidden_door = true;
  puzzles.solved.forest_light_mirrors = true;
  puzzles.caveGateOpen = true;
  const s1 = summarizePuzzleProgress(puzzles);
  assert.equal(s1.solvedCount, 2);
  const cityItem1 = s1.items.find((i) => i.id === 'city_amanar_seal');
  assert.equal(cityItem1?.locked, false);
});

test('Cycle 17: evaluateStreamingLod handles NaN/Infinity distances and lodMult safely', () => {
  const res = evaluateStreamingLod({
    inFrustum: true,
    dist: Number.NaN,
    boundingRadius: Number.POSITIVE_INFINITY,
    nearDist: Number.NaN,
    farDist: Number.NaN,
    interiorDist: Number.NaN,
    lodMult: Number.NaN,
    prevLod: 0,
    isPlayerInside: false,
  });
  assert.equal(res.lod, 0);
  assert.equal(res.showDetail, true);
});

test('Cycle 17: StreamingLodController.update handles non-finite camera position without breaking visibility', () => {
  const ctrl = new StreamingLodController();
  const detail = new THREE.Group();
  const proxy = new THREE.Group();
  ctrl.register({
    id: 'test_node',
    center: new THREE.Vector3(0, 0, 0),
    boundingRadius: 4,
    detailGroup: detail,
    proxyGroup: proxy,
    nearDist: 30,
    farDist: 70,
    interiorDist: 20,
  });
  const cam = new THREE.PerspectiveCamera(60, 1.5, 0.1, 200);
  cam.position.set(Number.NaN, Number.NaN, Number.NaN);
  ctrl.update(cam, 1.0, null);
  assert.equal(ctrl.stats.totalNodes, 1);
  assert.equal(detail.visible, true);
});

test('Cycle 17: applyCreatureDamage enforces Amulet mitigation and ignores non-finite damage', () => {
  const base = { ...createInitialSurvivalState(), inSafeZone: false, health: 100, amuletEquipped: false };
  const warded = { ...base, amuletEquipped: true };
  assert.equal(applyCreatureDamage(base, Number.NaN).health, 100);
  assert.ok(applyCreatureDamage(warded, 20).health > applyCreatureDamage(base, 20).health);
});

// ======================== CYCLE 18 UNIT TESTS ========================

test('Cycle 18: stepWeatherState heals NaN duration on rollover and sanitizes NaN intensities', () => {
  const corrupted = {
    ...createInitialWeatherState(),
    timer: 99,
    duration: Number.NaN,
    wetness: Number.NaN,
    windStrength: Number.POSITIVE_INFINITY,
    fogMultiplier: Number.NaN,
    snowIntensity: Number.NaN,
    rainIntensity: Number.NaN,
  };
  const next = stepWeatherState(corrupted, 'snow_mountains', 0.5);
  assert.ok(Number.isFinite(next.duration) && next.duration >= 48);
  assert.ok(Number.isFinite(next.wetness));
  assert.ok(Number.isFinite(next.windStrength));
  assert.ok(Number.isFinite(next.fogMultiplier));
  assert.ok(Number.isFinite(next.snowIntensity));
  assert.ok(Number.isFinite(next.rainIntensity));
});

test('Cycle 18: computeWeatherVisibilityFactor lowers visibility in fog/blizzards and stays finite under NaN', () => {
  const clear = computeWeatherVisibilityFactor(createInitialWeatherState(), 'village');
  const foggy = computeWeatherVisibilityFactor(
    { ...createInitialWeatherState(), fogMultiplier: 1.5, snowIntensity: 0.9 },
    'fog_region'
  );
  const bad = computeWeatherVisibilityFactor(
    { ...createInitialWeatherState(), fogMultiplier: Number.NaN, snowIntensity: Number.NaN },
    'village'
  );
  assert.ok(clear > foggy, 'Foggy storm should have lower visibility than clear village dusk');
  assert.ok(foggy >= 0.35 && clear <= 1.0);
  assert.ok(Number.isFinite(bad));
});

test('Cycle 18: getPuzzleClueHint returns non-empty Arabic hints for all 7 puzzles', () => {
  const ids: Array<keyof ReturnType<typeof createInitialPuzzleProgress>['solved']> = [
    'village_hidden_door',
    'forest_light_mirrors',
    'valley_water_sluices',
    'snow_sound_chimes',
    'fog_beacon_runes',
    'cave_tifinagh_lock',
    'city_amanar_seal',
  ];
  for (const id of ids) {
    const hint = getPuzzleClueHint(id);
    assert.ok(hint.length > 15, `Hint for ${id} should be descriptive`);
  }
});

test('Cycle 18: computeAyyurAnimationWeights sanitizes NaN/Infinity speed and timers safely', () => {
  const w = computeAyyurAnimationWeights({
    horizontalSpeed: Number.NaN,
    isGrounded: true,
    isCrouching: false,
    interactTimer: Number.POSITIVE_INFINITY,
    pulseCastTimer: Number.NaN,
  });
  assert.ok(Number.isFinite(w.Idle) && Number.isFinite(w.Walk) && Number.isFinite(w.Run));
  assert.equal(w.Idle, 1);
});

test('Cycle 18: CinematicDirector.step handles NaN dt and non-finite anchor safely', () => {
  const dir = new CinematicDirector();
  dir.start('shrine_discovery', { x: Number.NaN, y: Number.POSITIVE_INFINITY, z: Number.NaN });
  const frame = dir.step(Number.NaN);
  assert.ok(frame !== null);
  assert.ok(frame!.camPos.every((v) => Number.isFinite(v)));
  assert.ok(frame!.lookAt.every((v) => Number.isFinite(v)));
});

test('Cycle 19: computeCreatureWeatherSightScale differentiates archetypes and sanitizes NaN', () => {
  const forestLow = computeCreatureWeatherSightScale('forest_guardian', 0.4);
  const fogLow = computeCreatureWeatherSightScale('fog_shadow', 0.4);
  const snowLow = computeCreatureWeatherSightScale('snow_stalker', 0.4);
  const mutantLow = computeCreatureWeatherSightScale('ancient_mutant', 0.4);
  assert.equal(forestLow, 0.4);
  assert.ok(fogLow > snowLow && snowLow > forestLow, 'fog_shadow should pierce fog best, followed by snow_stalker');
  assert.ok(mutantLow > forestLow, 'ancient_mutant should retain partial weather resistance');
  assert.equal(computeCreatureWeatherSightScale('forest_guardian', Number.NaN), 1);
  assert.equal(computeCreatureWeatherSightScale('forest_guardian', undefined), 1);
});

test('Cycle 19: computeWindHearingScale masks footsteps in gales and handles invalid inputs', () => {
  assert.equal(computeWindHearingScale(0.4), 1);
  assert.equal(computeWindHearingScale(0.6), 1);
  const storm = computeWindHearingScale(1.45);
  assert.ok(storm < 0.8 && storm >= 0.68, `Expected storm wind hearing scale in [0.68, 0.8), got ${storm}`);
  assert.equal(computeWindHearingScale(2.0), 0.68);
  assert.equal(computeWindHearingScale(Number.NaN), 1);
});

test('Cycle 19: dense storm visibility conceals unlit player from forest_guardian at mid-range', () => {
  const base = createInitialCreatures().find((c) => c.archetype === 'forest_guardian')!;
  const makeCreature = () => ({
    ...base,
    x: 95,
    z: 95,
    homeX: 95,
    homeZ: 95,
    patrolPoints: [{ x: 95, z: 95 }, { x: 95, z: 120 }],
    yaw: 0,
    state: 'patrol' as const,
    alertLevel: 0,
    sightRange: 18,
    hearingRange: 8,
  });
  const playerBase = {
    x: 95,
    z: 106, // 11m ahead along +Z, outside hearingRange (8 * 0.85 = 6.8m)
    yaw: Math.PI,
    crouching: false,
    sprinting: false,
    lanternOn: false,
    flashlightOn: false,
    inSafeZone: false,
  };
  let stormC = [makeCreature()];
  let clearC = [makeCreature()];
  for (let i = 0; i < 20; i++) {
    stormC = stepCreatures(stormC, { ...playerBase, weatherVisibility: 0.4 }, 0.05).creatures;
    clearC = stepCreatures(clearC, { ...playerBase, weatherVisibility: 1.0 }, 0.05).creatures;
  }
  assert.equal(stormC[0].alertLevel, 0, 'Dense storm should prevent visual detection at 11m');
  assert.ok(clearC[0].alertLevel > 0.35 && clearC[0].state !== 'patrol', 'Clear weather should visually detect player at 11m');
});

test('Cycle 19: howling storm wind masks footsteps behind a creature compared to calm air', () => {
  const base = createInitialCreatures().find((c) => c.archetype === 'forest_guardian')!;
  const makeCreature = () => ({
    ...base,
    x: 95,
    z: 95,
    homeX: 95,
    homeZ: 95,
    patrolPoints: [{ x: 95, z: 95 }, { x: 95, z: 120 }],
    yaw: 0,
    state: 'patrol' as const,
    alertLevel: 0,
    hearingRange: 13,
  });
  const playerBehind = {
    x: 95,
    z: 85.5, // 9.5m behind creature (-Z, outside vision cone); calm hearing = 13*0.85 = 11.05m, gale = 7.51m
    yaw: 0,
    crouching: false,
    sprinting: false,
    lanternOn: false,
    flashlightOn: false,
    inSafeZone: false,
  };
  let galeC = [makeCreature()];
  let calmC = [makeCreature()];
  for (let i = 0; i < 20; i++) {
    galeC = stepCreatures(galeC, { ...playerBehind, windStrength: 1.6 }, 0.05).creatures;
    calmC = stepCreatures(calmC, { ...playerBehind, windStrength: 0.4 }, 0.05).creatures;
  }
  assert.equal(galeC[0].alertLevel, 0, 'Gale wind should mask footsteps at 9.5m behind creature');
  assert.ok(calmC[0].alertLevel > 0.35, 'Calm air should allow hearing footsteps at 9.5m');
});

test('Cycle 19: fog_shadow still detects player in heavy fog where forest_guardian fails', () => {
  const fogBase = createInitialCreatures().find((c) => c.archetype === 'fog_shadow')!;
  let fogC = [{
    ...fogBase,
    x: 95,
    z: 95,
    homeX: 95,
    homeZ: 95,
    patrolPoints: [{ x: 95, z: 95 }, { x: 95, z: 120 }],
    yaw: 0,
    state: 'patrol' as const,
    alertLevel: 0,
    sightRange: 18,
    hearingRange: 8,
  }];
  const playerMid = {
    x: 95,
    z: 106, // 11m ahead: fog_shadow effectiveSight = 18 * 0.9 * 0.868 = 14.06m > 11m
    yaw: Math.PI,
    crouching: false,
    sprinting: false,
    lanternOn: false,
    flashlightOn: false,
    inSafeZone: false,
    weatherVisibility: 0.4,
  };
  for (let i = 0; i < 20; i++) {
    fogC = stepCreatures(fogC, playerMid, 0.05).creatures;
  }
  assert.ok(fogC[0].alertLevel > 0.35 && fogC[0].state !== 'patrol', 'Fog Shadow should retain mist-piercing vision at 11m');
});

test('Cycle 20: computeFootstepWeatherModulation attenuates footsteps in gales and boosts storm wind ambience', () => {
  const calm = computeFootstepWeatherModulation(0.4, 0, 0);
  const gale = computeFootstepWeatherModulation(1.6, 0, 0);
  const blizzard = computeFootstepWeatherModulation(1.5, 0.4, 0.9);
  assert.equal(calm.gainScale, 1);
  assert.ok(gale.gainScale < 0.78 && gale.gainScale >= 0.65, `Expected gale gainScale in [0.65, 0.78), got ${gale.gainScale}`);
  assert.ok(blizzard.windAmbienceGainMult > calm.windAmbienceGainMult * 1.4, 'Blizzard should significantly boost wind ambience gain');
  assert.ok(blizzard.windAmbienceFreqMult > calm.windAmbienceFreqMult, 'Blizzard should raise wind howl pitch');
  const nanSafe = computeFootstepWeatherModulation(Number.NaN, Number.POSITIVE_INFINITY, undefined);
  assert.ok(Number.isFinite(nanSafe.gainScale) && Number.isFinite(nanSafe.freqScale));
});

test('Cycle 20: computeFootstepWeatherModulation sharpens freqScale on snowy and wet terrain', () => {
  const dry = computeFootstepWeatherModulation(0.5, 0, 0);
  const snowyWet = computeFootstepWeatherModulation(0.5, 0.85, 0.9);
  assert.ok(snowyWet.freqScale > dry.freqScale, 'Snow and wetness should sharpen surface crunch/splash frequency');
  assert.ok(snowyWet.gainScale >= dry.gainScale, 'Calm snow/wetness should enrich tactile surface presence');
});

test('Cycle 20: evaluateLanternFogHalo expands volumetric halo in dense fog and rain', () => {
  const clear = evaluateLanternFogHalo(1.0, 0.95, 0.1, 0);
  const denseFog = evaluateLanternFogHalo(0.4, 1.38, 0.85, 0);
  assert.ok(denseFog.haloScaleMult > clear.haloScaleMult * 1.25, 'Dense fog & rain should expand lantern halo');
  assert.ok(denseFog.haloOpacity > clear.haloOpacity + 0.18, 'Dense fog should visibly lift halo scatter opacity');
  const extreme = evaluateLanternFogHalo(Number.NaN, Number.POSITIVE_INFINITY, -5, Number.NaN);
  assert.ok(extreme.haloScaleMult >= 0.88 && extreme.haloScaleMult <= 1.52);
  assert.ok(extreme.haloOpacity >= 0.38 && extreme.haloOpacity <= 0.88);
});

test('Cycle 20: evaluateLanternFogHalo tightens scatter warmth subtly under high dread', () => {
  const calmFog = evaluateLanternFogHalo(0.5, 1.3, 0.5, 0);
  const dreadFog = evaluateLanternFogHalo(0.5, 1.3, 0.5, 0.95);
  assert.ok(dreadFog.scatterWarmth < calmFog.scatterWarmth, 'High dread should cool/tighten lantern scatter warmth');
  assert.ok(dreadFog.haloScaleMult <= calmFog.haloScaleMult, 'High dread should subtly tighten lantern halo');
});

test('Cycle 20: AmanarSoundEngine handles weather-modulated ambience and footsteps safely without AudioContext', () => {
  const snd = new AmanarSoundEngine();
  assert.doesNotThrow(() => {
    snd.updateAmbience('snow_mountains', 0.4, 0.016, 0.6, 1.5, 0.3, 0.9);
    snd.playFootstep('snow', 1.1, computeFootstepWeatherModulation(1.5, 0.3, 0.9));
  });
});

test('Cycle 21: computeFootstepVfxWeatherProfile boosts snow powder and wet spray puffs', () => {
  const dry = computeFootstepVfxWeatherProfile('dirt', 0.1, 0, 0.5);
  const snowStorm = computeFootstepVfxWeatherProfile('snow', 0.2, 0.9, 1.5);
  const heavyRain = computeFootstepVfxWeatherProfile('dirt', 0.9, 0, 1.2);
  assert.equal(dry.extraPuffs, 0);
  assert.equal(snowStorm.extraPuffs, 1);
  assert.equal(heavyRain.extraPuffs, 1);
  assert.ok(snowStorm.scaleMult > dry.scaleMult && snowStorm.opacityMult > dry.opacityMult);
  assert.ok(snowStorm.windDriftX > 0.35 && snowStorm.windDriftZ > 0.2);
});

test('Cycle 21: computeFootstepVfxWeatherProfile tunes footprint persistence for snow vs damp dirt', () => {
  const heavySnow = computeFootstepVfxWeatherProfile('snow', 0.1, 0.95, 1.2);
  const dampDirt = computeFootstepVfxWeatherProfile('dirt', 0.9, 0, 0.5);
  assert.ok(heavySnow.printDurationMult < 0.75, 'Heavy snowfall should cover boot prints faster');
  assert.ok(dampDirt.printDurationMult > 1.15, 'Damp mud should retain boot prints longer');
});

test('Cycle 21: computeFootstepVfxWeatherProfile sanitizes NaN and out-of-range weather inputs', () => {
  const safe = computeFootstepVfxWeatherProfile('snow', Number.NaN, Number.POSITIVE_INFINITY, -3);
  assert.ok(Number.isFinite(safe.scaleMult) && safe.scaleMult >= 0.85 && safe.scaleMult <= 1.36);
  assert.ok(Number.isFinite(safe.opacityMult) && safe.opacityMult >= 0.8 && safe.opacityMult <= 1.28);
  assert.equal(safe.windDriftX, 0);
  assert.equal(safe.windDriftZ, 0);
});

test('Cycle 21: FootstepVfxSystem handles headless instantiation, weather steps, and NaN dt safely', () => {
  const vfx = new FootstepVfxSystem(6, 8);
  assert.doesNotThrow(() => {
    vfx.emitStep(10, 2, 15, 0.5, 'snow', -1, 1.1, { nx: 0, ny: 1, nz: 0 }, {
      wetness: 0.3,
      snowIntensity: 0.9,
      windStrength: 1.5,
    });
    vfx.emitLanding(12, 2, 16, 0.5, 'dirt', { nx: Number.NaN, ny: 1, nz: 0 }, {
      wetness: 0.85,
      snowIntensity: 0,
      windStrength: 1.1,
    });
    vfx.update(Number.NaN);
    vfx.update(-0.5);
    vfx.update(0.05);
    vfx.dispose();
  });
});

test('Cycle 21: FootstepVfxSystem ignores non-finite coordinates without throwing', () => {
  const vfx = new FootstepVfxSystem(4, 4);
  assert.doesNotThrow(() => {
    vfx.emitStep(Number.NaN, 0, 0, 0, 'dirt', 1, 1);
    vfx.emitLanding(0, Number.POSITIVE_INFINITY, 0, 0, 'snow');
    vfx.update(0.016);
    vfx.dispose();
  });
});

test('Cycle 22: computeSurfaceTraction reduces grip and lowers slip threshold in snowy/wet weather', () => {
  const dry = computeSurfaceTraction(0, 0, 20);
  const blizzard = computeSurfaceTraction(0.4, 0.95, 28);
  assert.equal(dry.traction, 1);
  assert.equal(dry.accelScale, 1);
  assert.equal(dry.slideThresholdDeg, 44);
  assert.ok(blizzard.traction < 0.78 && blizzard.traction >= 0.62);
  assert.ok(blizzard.accelScale < 0.75 && blizzard.accelScale >= 0.58);
  assert.ok(blizzard.slideThresholdDeg < 40 && blizzard.slideThresholdDeg >= 37);
  assert.ok(blizzard.uphillPenaltyMult > 1.1);
});

test('Cycle 22: computeSurfaceTraction sanitizes NaN, Infinity, and negative weather values', () => {
  const safe = computeSurfaceTraction(Number.NaN, Number.POSITIVE_INFINITY, -15);
  assert.equal(safe.traction, 1);
  assert.equal(safe.accelScale, 1);
  assert.equal(safe.slideThresholdDeg, 44);
  assert.equal(safe.uphillPenaltyMult, 1);
});

test('Cycle 22: computeSlopeMovement increases uphill stamina effort on snowy/wet mountain slopes', () => {
  // Find a sloped terrain point outside flat plaza
  let sx = 60;
  let sz = 60;
  let slope = getTerrainSlope(sx, sz);
  for (let r = 40; r <= 120; r += 8) {
    const s = getTerrainSlope(r, r * 0.6);
    if (s.slopeTan > slope.slopeTan) {
      sx = r;
      sz = r * 0.6;
      slope = s;
    }
  }
  const len = Math.hypot(slope.gradX, slope.gradZ) || 1;
  const upVx = (slope.gradX / len) * 6;
  const upVz = (slope.gradZ / len) * 6;
  const dryMove = computeSlopeMovement(sx, sz, upVx, upVz, false, { wetness: 0, snowIntensity: 0 });
  const snowyMove = computeSlopeMovement(sx, sz, upVx, upVz, false, { wetness: 0.5, snowIntensity: 0.95 });
  assert.ok(snowyMove.staminaMult > dryMove.staminaMult, 'Snowy uphill climb should demand more stamina');
  assert.ok(snowyMove.speedMult <= dryMove.speedMult, 'Snowy uphill climb should reduce traction speed');
});

test('Cycle 22: computeSlopeMovement on manmade deck stays stable regardless of storm wetness', () => {
  const deck = computeSlopeMovement(80, 50, 4.5, -2.0, true, { wetness: 1.0, snowIntensity: 1.0 });
  assert.equal(deck.speedMult, 1);
  assert.equal(deck.slidingDownhill, false);
  assert.equal(deck.vx, 4.5);
  assert.equal(deck.vz, -2.0);
});

test('Cycle 22: computeSlopeMovement handles NaN inside surfaceWeather safely', () => {
  const res = computeSlopeMovement(55, 45, 5, 3, false, {
    wetness: Number.NaN,
    snowIntensity: Number.POSITIVE_INFINITY,
  });
  assert.ok(Number.isFinite(res.vx) && Number.isFinite(res.vz));
  assert.ok(Number.isFinite(res.speedMult) && Number.isFinite(res.staminaMult));
});

test('Cycle 23: computeColdBatteryDrainScale ramps drain in freezing cold and sanitizes NaN', () => {
  assert.equal(computeColdBatteryDrainScale(36.8), 1);
  assert.equal(computeColdBatteryDrainScale(33.0), 1);
  const chilly = computeColdBatteryDrainScale(31.0);
  const freezing = computeColdBatteryDrainScale(28.5);
  assert.ok(chilly > 1.15 && chilly < 1.3, `Expected chilly scale around 1.21, got ${chilly}`);
  assert.equal(freezing, 1.42);
  assert.equal(computeColdBatteryDrainScale(Number.NaN), 1);
  assert.equal(computeColdBatteryDrainScale(undefined), 1);
});

test('Cycle 23: stepBattery drains faster in freezing weather while preserving safe-zone recharge', () => {
  const warmDrain = stepBattery(50, true, false, 0.1, false, 36.8);
  const coldDrain = stepBattery(50, true, false, 0.1, false, 29.0);
  assert.ok(coldDrain.battery < warmDrain.battery, 'Freezing temperature should accelerate flashlight drain');
  const safeWarm = stepBattery(50, true, false, 0.1, true, 36.8);
  const safeCold = stepBattery(50, true, false, 0.1, true, 29.0);
  assert.equal(safeCold.battery, safeWarm.battery, 'Safe hearth recharge should remain consistent');
});

test('Cycle 23: stepSurvival applies cold-weather battery drain in freezing snow mountains', () => {
  const base = createInitialSurvivalState();
  const warmState = { ...base, battery: 60, flashlightOn: true, temperature: 36.5 };
  const coldState = { ...base, battery: 60, flashlightOn: true, temperature: 29.2 };
  const inp = {
    biome: 'snow_mountains' as const,
    inSafeZone: false,
    isMoving: false,
    isSprinting: false,
    isCrouching: false,
    nearCreatureDist: 50,
    dt: 0.1,
  };
  const nextWarm = stepSurvival(warmState, inp);
  const nextCold = stepSurvival(coldState, inp);
  assert.ok(nextCold.battery < nextWarm.battery, 'stepSurvival should drain battery faster when hypothermia cold');
});

test('Cycle 23: sanitizePostDynamicParams clamps uniforms, respects allowMotionBlur, and blocks NaN', () => {
  const disabled = sanitizePostDynamicParams(0.8, 0.5, 0.2, false);
  assert.equal(disabled.motionBlur, 0);
  assert.equal(disabled.threatPulse, 0.5);
  assert.equal(disabled.warmthBoost, 0.2);

  const nanSafe = sanitizePostDynamicParams(Number.NaN, Number.POSITIVE_INFINITY, -Number.POSITIVE_INFINITY, true);
  assert.equal(nanSafe.motionBlur, 0);
  assert.equal(nanSafe.threatPulse, 0);
  assert.equal(nanSafe.warmthBoost, 0.08);

  const clamped = sanitizePostDynamicParams(5.0, 3.0, 4.0, true);
  assert.equal(clamped.motionBlur, 1.5);
  assert.equal(clamped.threatPulse, 1.0);
  assert.equal(clamped.warmthBoost, 1.0);
});

test('Cycle 23: sanitizeBloomStrength clamps extremes and recovers cleanly from NaN/Infinity', () => {
  assert.equal(sanitizeBloomStrength(0.6), 0.6);
  assert.equal(sanitizeBloomStrength(-1.5), 0);
  assert.equal(sanitizeBloomStrength(9.9), 2);
  assert.equal(sanitizeBloomStrength(Number.NaN), 0.35);
  assert.equal(sanitizeBloomStrength(Number.POSITIVE_INFINITY), 0.35);
});

test('Cycle 24: computeLandmarkBeaconGlow boosts undiscovered shrine visibility in fog, night, and distance', () => {
  const closeClearDay = computeLandmarkBeaconGlow(4, 1.0, 0.0, false);
  const farFogNight = computeLandmarkBeaconGlow(54, 0.3, 1.0, false);
  assert.ok(farFogNight.emissiveIntensity > closeClearDay.emissiveIntensity);
  assert.ok(farFogNight.haloOpacity > closeClearDay.haloOpacity);
  assert.ok(farFogNight.haloScale > closeClearDay.haloScale);
  assert.ok(farFogNight.pulseSpeed > closeClearDay.pulseSpeed);
});

test('Cycle 24: computeLandmarkBeaconGlow distinguishes activated vs dormant shrines cleanly', () => {
  const dormantNear = computeLandmarkBeaconGlow(4, 1.0, 0.0, false);
  const activeNear = computeLandmarkBeaconGlow(4, 1.0, 0.0, true);
  assert.ok(activeNear.emissiveIntensity > dormantNear.emissiveIntensity);
  assert.ok(activeNear.haloScale > dormantNear.haloScale);
  assert.ok(activeNear.pulseSpeed > dormantNear.pulseSpeed);
});

test('Cycle 24: computeLandmarkBeaconGlow sanitizes NaN, Infinity, and negative inputs', () => {
  const res = computeLandmarkBeaconGlow(-50, Number.NaN, Number.POSITIVE_INFINITY, false);
  assert.ok(Number.isFinite(res.emissiveIntensity) && res.emissiveIntensity >= 0.8 && res.emissiveIntensity <= 3.2);
  assert.ok(Number.isFinite(res.haloOpacity) && res.haloOpacity >= 0 && res.haloOpacity <= 0.92);
  assert.ok(Number.isFinite(res.haloScale) && res.haloScale > 0);
  assert.ok(Number.isFinite(res.pulseSpeed) && res.pulseSpeed > 0);
});

test('Cycle 24: computeWindBannerFlutter intensifies sway envelope and gust scale under mountain gales', () => {
  let maxCalmZ = 0;
  let maxGaleZ = 0;
  let maxCalmScale = 0;
  let maxGaleScale = 0;
  for (let i = 0; i < 60; i++) {
    const t = i * 0.15;
    const calm = computeWindBannerFlutter(0.15, t, 0.4);
    const gale = computeWindBannerFlutter(1.5, t, 0.4);
    maxCalmZ = Math.max(maxCalmZ, Math.abs(calm.rotZ));
    maxGaleZ = Math.max(maxGaleZ, Math.abs(gale.rotZ));
    maxCalmScale = Math.max(maxCalmScale, calm.gustScale);
    maxGaleScale = Math.max(maxGaleScale, gale.gustScale);
  }
  assert.ok(maxGaleZ > maxCalmZ * 1.8, 'Gale winds should noticeably increase banner sway amplitude');
  assert.ok(maxGaleScale > maxCalmScale, 'Gale winds should stretch banner gust scale');
});

test('Cycle 24: computeWindBannerFlutter stays finite and bounded under NaN/Infinity inputs', () => {
  const res = computeWindBannerFlutter(Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY);
  assert.ok(Number.isFinite(res.rotZ));
  assert.ok(Number.isFinite(res.rotX));
  assert.ok(Number.isFinite(res.gustScale) && res.gustScale >= 1);
});

test('Cycle 25: computeDetectorWeatherModulation boosts fog range and tightens storm ping cadence', () => {
  const clear = computeDetectorWeatherModulation(1.0, 0.0);
  const stormFog = computeDetectorWeatherModulation(0.3, 0.9);
  assert.equal(clear.rangeScale, 1);
  assert.equal(clear.pingIntervalScale, 1);
  assert.equal(clear.signalJitter, 0);
  assert.ok(stormFog.rangeScale > 1.1 && stormFog.rangeScale <= 1.18);
  assert.ok(stormFog.pingIntervalScale < 0.85 && stormFog.pingIntervalScale >= 0.76);
  assert.ok(stormFog.signalJitter > 0.1 && stormFog.signalJitter <= 0.18);
});

test('Cycle 25: computeDetectorWeatherModulation sanitizes NaN and out-of-range inputs', () => {
  const res = computeDetectorWeatherModulation(Number.NaN, Number.POSITIVE_INFINITY);
  assert.equal(res.rangeScale, 1);
  assert.equal(res.pingIntervalScale, 1);
  assert.equal(res.signalJitter, 0);
});

test('Cycle 25: computeDetectorReading extends detection reach in dense fog when weatherMod is supplied', () => {
  const shrine = SECRET_SHRINES[0];
  // Stand 51m away: outside base 48m range in clear weather, inside ~56m range in dense fog
  const px = shrine.x + 51;
  const pz = shrine.z;
  const allClues = WORLD_CLUES.map((c) => c.id);
  const clearReading = computeDetectorReading(px, pz, 0, allClues, [], [], 48, {
    weatherVisibility: 1.0,
    stormIntensity: 0,
  });
  const fogReading = computeDetectorReading(px, pz, 0, allClues, [], [], 48, {
    weatherVisibility: 0.3,
    stormIntensity: 0.8,
  });
  assert.equal(clearReading.strength, 0);
  assert.ok(fogReading.strength > 0, 'Dense fog weatherMod should extend detector resonance range');
  assert.equal(fogReading.targetKind, 'shrine');
});

test('Cycle 25: computeBrazierFlameDynamics tilts flame with wind and keeps embers alive in rain', () => {
  const calmDry = computeBrazierFlameDynamics(0.1, 0.0, 1.0, 0.5);
  const galeRain = computeBrazierFlameDynamics(1.8, 0.9, 1.0, 0.5);
  assert.ok(galeRain.leanZ > calmDry.leanZ + 0.15, 'Strong wind should noticeably tilt brazier flame');
  assert.ok(galeRain.scaleY >= 0.68 && galeRain.emberIntensity >= 0.72, 'Rain should never extinguish lit braziers');
});

test('Cycle 25: computeBrazierFlameDynamics stays finite and bounded under NaN/Infinity inputs', () => {
  const res = computeBrazierFlameDynamics(Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, Number.NaN);
  assert.ok(Number.isFinite(res.scaleX) && res.scaleX >= 0.68);
  assert.ok(Number.isFinite(res.scaleY) && res.scaleY >= 0.68);
  assert.ok(Number.isFinite(res.scaleZ) && res.scaleZ >= 0.68);
  assert.ok(Number.isFinite(res.leanX) && Math.abs(res.leanX) <= 0.32);
  assert.ok(Number.isFinite(res.leanZ) && Math.abs(res.leanZ) <= 0.48);
  assert.ok(Number.isFinite(res.emberIntensity) && res.emberIntensity >= 0.72);
});

test('Cycle 26: evaluateFlashlightStress stays steady in calm warm full-battery conditions', () => {
  const calm = evaluateFlashlightStress(4.2, 0, 36.8, 100);
  assert.equal(calm.tremorYaw, 0);
  assert.equal(calm.tremorPitch, 0);
  assert.equal(calm.intensityMult, 1);
  assert.equal(calm.beamOpacityMult, 1);
});

test('Cycle 26: evaluateFlashlightStress adds tremor and sputter under dread, cold, and low battery', () => {
  let maxTremor = 0;
  let minIntensity = 1;
  let minOpacity = 1;
  for (let i = 0; i < 60; i++) {
    const s = evaluateFlashlightStress(i * 0.13, 0.9, 29.5, 8);
    maxTremor = Math.max(maxTremor, Math.abs(s.tremorYaw), Math.abs(s.tremorPitch));
    minIntensity = Math.min(minIntensity, s.intensityMult);
    minOpacity = Math.min(minOpacity, s.beamOpacityMult);
  }
  assert.ok(maxTremor > 0.02 && maxTremor <= 0.08, `Expected noticeable tremor, got ${maxTremor}`);
  assert.ok(minIntensity < 0.8 && minIntensity >= 0.42, `Expected sputter dip, got ${minIntensity}`);
  assert.ok(minOpacity < 0.8 && minOpacity >= 0.45, `Expected beam opacity dip, got ${minOpacity}`);
});

test('Cycle 26: evaluateFlashlightStress sanitizes NaN and Infinity inputs safely', () => {
  const res = evaluateFlashlightStress(Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, Number.NaN);
  assert.ok(Number.isFinite(res.tremorYaw) && Math.abs(res.tremorYaw) <= 0.08);
  assert.ok(Number.isFinite(res.tremorPitch) && Math.abs(res.tremorPitch) <= 0.08);
  assert.ok(Number.isFinite(res.intensityMult) && res.intensityMult >= 0.42 && res.intensityMult <= 1);
  assert.ok(Number.isFinite(res.beamOpacityMult) && res.beamOpacityMult >= 0.45 && res.beamOpacityMult <= 1);
});

test('Cycle 26: computeExpeditionCompletion awards Arabic exploration badges when milestones are completed', () => {
  const full = computeExpeditionCompletion({
    sealsSolved: 6,
    sealsTotal: 6,
    cluesFound: 8,
    cluesTotal: 8,
    shrinesFound: 3,
    shrinesTotal: 3,
    braziersLit: 5,
    braziersTotal: 5,
    chestsOpened: 5,
    chestsTotal: 5,
    regionsVisited: 7,
    regionsTotal: 7,
  });
  assert.equal(full.percent, 100);
  assert.deepEqual(full.badges, [
    'فاتح الأختام',
    'كاشف المزارات',
    'حارس المواقد',
    'حافظ الحكايا',
    'رحّالة الأطلس',
  ]);
});

test('Cycle 26: computeExpeditionCompletion returns empty badges on partial/zero stats and sanitizes NaN', () => {
  const partial = computeExpeditionCompletion({
    sealsSolved: 2,
    sealsTotal: 6,
    cluesFound: Number.NaN,
    cluesTotal: 8,
    shrinesFound: 1,
    shrinesTotal: 3,
    braziersLit: 2,
    braziersTotal: 5,
    chestsOpened: 0,
    chestsTotal: 5,
    regionsVisited: 3,
    regionsTotal: 7,
  });
  assert.deepEqual(partial.badges, []);
  assert.ok(Number.isFinite(partial.percent) && partial.percent > 0 && partial.percent < 45);
});

test('Cycle 27: computePhysicalExhaustionState stays calm when health >= 30 and stamina >= 15', () => {
  const calm = computePhysicalExhaustionState(85, 60, false);
  assert.equal(calm.healthCritical, 0);
  assert.equal(calm.staminaExhaustion, 0);
  assert.equal(calm.vignetteBoost, 0);
  assert.equal(calm.breathIntervalSec, null);
});

test('Cycle 27: computePhysicalExhaustionState ramps vignetteBoost and accelerates breathing under critical health', () => {
  const low = computePhysicalExhaustionState(20, 80, false);
  const critical = computePhysicalExhaustionState(5, 80, false);
  assert.ok(low.healthCritical > 0 && critical.healthCritical > low.healthCritical);
  assert.ok(critical.vignetteBoost > low.vignetteBoost && critical.vignetteBoost <= 0.65);
  assert.ok(low.breathIntervalSec !== null && critical.breathIntervalSec !== null);
  assert.ok(critical.breathIntervalSec! < low.breathIntervalSec!);
});

test('Cycle 27: computePhysicalExhaustionState activates exhaustion stress when stamina drops below 15', () => {
  const winded = computePhysicalExhaustionState(100, 4, false);
  assert.ok(winded.staminaExhaustion > 0.7);
  assert.ok(winded.vignetteBoost > 0.15);
  assert.ok(winded.breathIntervalSec !== null && winded.breathIntervalSec < 1.1);
});

test('Cycle 27: computePhysicalExhaustionState softens vignette and clears heavy breathing inside safe zones', () => {
  const outside = computePhysicalExhaustionState(10, 5, false);
  const safe = computePhysicalExhaustionState(10, 5, true);
  assert.ok(safe.vignetteBoost < outside.vignetteBoost);
  assert.equal(safe.breathIntervalSec, null);
});

test('Cycle 27: computePhysicalExhaustionState sanitizes NaN, Infinity, and negative inputs safely', () => {
  const nanSafe = computePhysicalExhaustionState(Number.NaN, Number.POSITIVE_INFINITY, false);
  assert.equal(nanSafe.healthCritical, 0);
  assert.equal(nanSafe.staminaExhaustion, 0);
  assert.equal(nanSafe.vignetteBoost, 0);
  assert.equal(nanSafe.breathIntervalSec, null);

  const negSafe = computePhysicalExhaustionState(-20, -10, false);
  assert.equal(negSafe.healthCritical, 1);
  assert.equal(negSafe.staminaExhaustion, 1);
  assert.equal(negSafe.vignetteBoost, 0.65);
  assert.equal(negSafe.breathIntervalSec, 0.75);
});

test('Cycle 28: computeWeatherLodScale returns 1.0 in clear weather and tightens smoothly down to 0.68 in dense fog', () => {
  assert.equal(computeWeatherLodScale(1.0), 1.0);
  const misty = computeWeatherLodScale(0.625);
  const dense = computeWeatherLodScale(0.25);
  assert.ok(misty > 0.8 && misty < 0.9, `Expected misty scale ~0.84, got ${misty}`);
  assert.equal(dense, 0.68);
});

test('Cycle 28: computeWeatherLodScale clamps extreme values and recovers cleanly from NaN/Infinity', () => {
  assert.equal(computeWeatherLodScale(0.05), 0.68);
  assert.equal(computeWeatherLodScale(2.5), 1.0);
  assert.equal(computeWeatherLodScale(Number.NaN), 1.0);
  assert.equal(computeWeatherLodScale(Number.POSITIVE_INFINITY), 1.0);
});

test('Cycle 28: StreamingLodController.update tightens LOD promotion distances under dense fog visibility', () => {
  const cam = new THREE.PerspectiveCamera(60, 1.6, 0.1, 200);
  cam.position.set(0, 2, 0);
  cam.lookAt(0, 2, -50);
  cam.updateMatrixWorld();

  const detail = new THREE.Group();
  const proxy = new THREE.Group();
  const ctrl = new StreamingLodController();
  ctrl.register({
    id: 'fog_test_ruin',
    center: new THREE.Vector3(0, 2, -28),
    boundingRadius: 1,
    detailGroup: detail,
    proxyGroup: proxy,
    nearDist: 32,
    farDist: 70,
    interiorDist: 20,
  });

  // In clear weather (vis=1.0), 27m surfaceDist <= 32m -> LOD0 detail visible
  ctrl.update(cam, 1.0, null, 1.0);
  assert.equal(ctrl.stats.lod0Detail, 1);
  assert.equal(detail.visible, true);

  // In dense fog (vis=0.25 -> scale 0.68 -> nearLimit ~21.76m), 27m demotes to LOD1 proxy
  ctrl.update(cam, 1.0, null, 0.25);
  assert.equal(ctrl.stats.lod1Proxy, 1);
  assert.equal(detail.visible, false);
  assert.equal(proxy.visible, true);
});

test('Cycle 28: StreamingLodController.update keeps player-occupied interiors at LOD0 even in dense fog', () => {
  const cam = new THREE.PerspectiveCamera(60, 1.6, 0.1, 200);
  cam.position.set(0, 2, 0);
  cam.lookAt(0, 2, -50);
  cam.updateMatrixWorld();

  const detail = new THREE.Group();
  const proxy = new THREE.Group();
  const interior = new THREE.Group();
  const ctrl = new StreamingLodController();
  ctrl.register({
    id: 'hearth_house',
    center: new THREE.Vector3(0, 2, -35),
    boundingRadius: 2,
    detailGroup: detail,
    proxyGroup: proxy,
    interiorGroup: interior,
    interiorZoneId: 'zone_hearth_house',
    nearDist: 28,
    farDist: 64,
    interiorDist: 18,
  });

  ctrl.update(cam, 1.0, 'zone_hearth_house', 0.25);
  assert.equal(ctrl.stats.lod0Detail, 1);
  assert.equal(ctrl.stats.interiorsStreamed, 1);
  assert.equal(detail.visible, true);
  assert.equal(interior.visible, true);
});

test('Cycle 28: StreamingLodController.update stays safe when passed NaN lodMult and NaN weatherVisibility', () => {
  const cam = new THREE.PerspectiveCamera(60, 1.6, 0.1, 200);
  cam.position.set(0, 2, 0);
  cam.lookAt(0, 2, -20);
  cam.updateMatrixWorld();

  const detail = new THREE.Group();
  const proxy = new THREE.Group();
  const ctrl = new StreamingLodController();
  ctrl.register({
    id: 'nan_safe_node',
    center: new THREE.Vector3(0, 2, -15),
    boundingRadius: 1,
    detailGroup: detail,
    proxyGroup: proxy,
    nearDist: 30,
    farDist: 65,
    interiorDist: 18,
  });

  ctrl.update(cam, Number.NaN, null, Number.NaN);
  assert.equal(ctrl.stats.lod0Detail, 1);
  assert.equal(detail.visible, true);
});

test('Cycle 29: computeFlashlightDazzleFactor returns neutral values when beam is not hitting or out of range', () => {
  const miss = computeFlashlightDazzleFactor('cave_dweller', false, 6);
  assert.equal(miss.speedScale, 1);
  assert.equal(miss.telegraphSlowScale, 1);
  assert.equal(miss.dazzled, false);

  const far = computeFlashlightDazzleFactor('cave_dweller', true, 24);
  assert.equal(far.speedScale, 1);
  assert.equal(far.dazzled, false);
});

test('Cycle 29: computeFlashlightDazzleFactor slows cave_dweller and fog_shadow much more than ancient_mutant', () => {
  const cave = computeFlashlightDazzleFactor('cave_dweller', true, 5);
  const fog = computeFlashlightDazzleFactor('fog_shadow', true, 5);
  const mutant = computeFlashlightDazzleFactor('ancient_mutant', true, 5);
  assert.equal(cave.dazzled, true);
  assert.ok(fog.speedScale < cave.speedScale && cave.speedScale < mutant.speedScale);
  assert.ok(cave.speedScale < 0.72 && mutant.speedScale > 0.88);
});

test('Cycle 29: computeFlashlightDazzleFactor intensifies closer to the player and sanitizes NaN/negative distances', () => {
  const near = computeFlashlightDazzleFactor('forest_stalker', true, 3);
  const mid = computeFlashlightDazzleFactor('forest_stalker', true, 15);
  assert.ok(near.speedScale < mid.speedScale);

  const nanSafe = computeFlashlightDazzleFactor('cave_dweller', true, Number.NaN);
  assert.equal(nanSafe.speedScale, 1);
  assert.equal(nanSafe.dazzled, false);

  const negSafe = computeFlashlightDazzleFactor('cave_dweller', true, -5);
  assert.equal(negSafe.speedScale, 1);
  assert.equal(negSafe.dazzled, false);
});

test('Cycle 29: stepCreatures applies flashlight dazzle slowdown to chasing cave_dweller when aimed directly', () => {
  const base = createInitialCreatures().find((c) => c.archetype === 'cave_dweller')!;
  const cNoLight = { ...base, x: 0, z: -40, homeX: 0, homeZ: -40, state: 'chase' as const, alertLevel: 1 };
  const cLit = { ...base, x: 0, z: -40, homeX: 0, homeZ: -40, state: 'chase' as const, alertLevel: 1 };

  const playerCommon = {
    x: 0,
    z: -48,
    yaw: 0, // facing +Z directly toward (0, -40)
    crouching: false,
    sprinting: false,
    lanternOn: false,
    inSafeZone: false,
    hasLineOfSight: () => true,
    weatherVisibility: 1,
    windStrength: 0.2,
  };

  const resNoLight = stepCreatures([cNoLight], { ...playerCommon, flashlightOn: false }, 0.25);
  const resLit = stepCreatures([cLit], { ...playerCommon, flashlightOn: true }, 0.25);
  const movedNoLight = Math.abs(resNoLight.creatures[0].z - -40);
  const movedLit = Math.abs(resLit.creatures[0].z - -40);
  assert.ok(movedLit < movedNoLight * 0.8, `Expected dazzled cave_dweller (${movedLit}) to move slower than dark (${movedNoLight})`);
});

test('Cycle 29: isFlashlightAimedAtCreature handles NaN coordinates safely without throwing', () => {
  assert.equal(isFlashlightAimedAtCreature(Number.NaN, 0, 0, 0, 5), false);
  assert.equal(isFlashlightAimedAtCreature(0, 0, Number.POSITIVE_INFINITY, 0, 5), false);
  assert.equal(isFlashlightAimedAtCreature(0, 0, 0, 0, 5), true);
});

test('Cycle 30: computeSubterraneanAcousticProfile yields deep 3-tap reverb for ancient_city and underground_caves', () => {
  const city = computeSubterraneanAcousticProfile('ancient_city', 0);
  const cave = computeSubterraneanAcousticProfile('underground_caves', 0);
  assert.equal(city.tapCount, 3);
  assert.equal(cave.tapCount, 3);
  assert.equal(city.isSubterranean, true);
  assert.equal(cave.isSubterranean, true);
  assert.ok(city.echoGain > cave.echoGain);
});

test('Cycle 30: computeSubterraneanAcousticProfile gives longer echo delay in ancient_city than tighter underground_caves', () => {
  const city = computeSubterraneanAcousticProfile('ancient_city', 0);
  const cave = computeSubterraneanAcousticProfile('underground_caves', 0);
  assert.ok(city.echoDelaySec > cave.echoDelaySec);
  assert.ok(city.dampingHz > cave.dampingHz);
});

test('Cycle 30: computeSubterraneanAcousticProfile adds subtle 1-tap room reflection indoors and 0 taps outdoors', () => {
  const outdoor = computeSubterraneanAcousticProfile('village', 0);
  const indoor = computeSubterraneanAcousticProfile('village', 0.9);
  assert.equal(outdoor.tapCount, 0);
  assert.equal(outdoor.echoGain, 0);
  assert.equal(indoor.tapCount, 1);
  assert.ok(indoor.echoGain > 0.1 && indoor.echoGain < 0.2);
  assert.equal(indoor.isSubterranean, false);
});

test('Cycle 30: computeSubterraneanAcousticProfile sanitizes NaN, Infinity, and out-of-range indoorBlend safely', () => {
  const nanRes = computeSubterraneanAcousticProfile('forest', Number.NaN);
  assert.equal(nanRes.tapCount, 0);
  assert.equal(nanRes.echoGain, 0);

  const highRes = computeSubterraneanAcousticProfile('village', 5.0);
  assert.equal(highRes.tapCount, 1);
  assert.equal(highRes.echoGain, 0.14);

  const negRes = computeSubterraneanAcousticProfile('village', -2.0);
  assert.equal(negRes.tapCount, 0);
});

test('Cycle 30: computeSubterraneanAcousticProfile keeps outdoor snow/fog biomes non-subterranean', () => {
  const snow = computeSubterraneanAcousticProfile('snow_mountains', 0.2);
  const fog = computeSubterraneanAcousticProfile('fog_region', 0.35);
  assert.equal(snow.isSubterranean, false);
  assert.equal(snow.tapCount, 0);
  assert.equal(fog.isSubterranean, false);
  assert.equal(fog.tapCount, 0);
});

test('Cycle 31: computeCinematicCameraDrift produces subtle bounded sway that intensifies with wind and threat', () => {
  let maxCalm = 0;
  let maxTense = 0;
  for (let i = 0; i < 40; i++) {
    const t = i * 0.17;
    const calm = computeCinematicCameraDrift(t, 0.1, 0);
    const tense = computeCinematicCameraDrift(t, 2.0, 0.9);
    maxCalm = Math.max(maxCalm, Math.abs(calm.dx), Math.abs(calm.dy), Math.abs(calm.dz));
    maxTense = Math.max(maxTense, Math.abs(tense.dx), Math.abs(tense.dy), Math.abs(tense.dz));
  }
  assert.ok(maxCalm > 0 && maxCalm < 0.04);
  assert.ok(maxTense > maxCalm * 3 && maxTense <= 0.18);
});

test('Cycle 31: computeCinematicCameraDrift sanitizes NaN and Infinity inputs safely', () => {
  const res = computeCinematicCameraDrift(Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY);
  assert.ok(Number.isFinite(res.dx) && Math.abs(res.dx) <= 0.18);
  assert.ok(Number.isFinite(res.dy) && Math.abs(res.dy) <= 0.18);
  assert.ok(Number.isFinite(res.dz) && Math.abs(res.dz) <= 0.18);
});

test('Cycle 31: CinematicDirector.step applies environmental drift while staying finite on NaN dt/env', () => {
  const dir = new CinematicDirector();
  dir.start('shrine_discovery', { x: 10, y: 2, z: -12 });
  const f1 = dir.step(0.05, { windStrength: 1.8, threatLevel: 0.7 });
  const f2 = dir.step(Number.NaN, { windStrength: Number.NaN, threatLevel: Number.POSITIVE_INFINITY });
  assert.ok(f1 !== null && f2 !== null);
  assert.ok(f1!.camPos.every((v) => Number.isFinite(v)));
  assert.ok(f2!.camPos.every((v) => Number.isFinite(v)));
});

test('Cycle 31: computeClueBeaconShimmer boosts clue shimmer in dense fog and close proximity', () => {
  const farClear = computeClueBeaconShimmer(40, 1.0, 1.0);
  const nearFog = computeClueBeaconShimmer(4, 0.3, 1.0);
  assert.equal(farClear.visibilityBoost, 0);
  assert.ok(nearFog.visibilityBoost > 0.85 && nearFog.visibilityBoost <= 1);
  assert.ok(nearFog.scalePulse >= 0.95 && nearFog.scalePulse <= 1.2);
});

test('Cycle 31: computeClueBeaconShimmer sanitizes NaN, Infinity, and negative inputs safely', () => {
  const res = computeClueBeaconShimmer(Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY);
  assert.equal(res.visibilityBoost, 0);
  assert.ok(Number.isFinite(res.scalePulse) && res.scalePulse >= 0.95 && res.scalePulse <= 1.2);
  assert.ok(Number.isFinite(res.floatOffsetY) && Math.abs(res.floatOffsetY) <= 0.08);
});

test('Cycle 32: computeAyyurVitalPosture keeps breathing calm and zero shiver/hunch when healthy and warm', () => {
  const calm = computeAyyurVitalPosture(100, 36.8, 100, 1.0);
  assert.equal(calm.breathRateHz, 0.32);
  assert.equal(calm.shoulderShiverZ, 0);
  assert.equal(calm.fatigueHunchX, 0);
  assert.ok(Math.abs(calm.breathHeaveY) <= 0.006);
});

test('Cycle 32: computeAyyurVitalPosture accelerates breathing, adds hunch under fatigue/wounds, and shivers in cold', () => {
  let maxShiver = 0;
  let peakBreathRate = 0;
  let hunch = 0;
  for (let i = 0; i < 30; i++) {
    const p = computeAyyurVitalPosture(5, 29.2, 20, i * 0.11);
    maxShiver = Math.max(maxShiver, Math.abs(p.shoulderShiverZ));
    peakBreathRate = Math.max(peakBreathRate, p.breathRateHz);
    hunch = Math.max(hunch, p.fatigueHunchX);
  }
  assert.ok(peakBreathRate > 0.8 && peakBreathRate <= 0.95);
  assert.ok(maxShiver > 0.01 && maxShiver <= 0.032);
  assert.ok(hunch > 0.1 && hunch <= 0.14);
});

test('Cycle 32: computeAyyurVitalPosture sanitizes NaN and Infinity inputs safely', () => {
  const res = computeAyyurVitalPosture(Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, Number.NaN);
  assert.equal(res.breathRateHz, 0.32);
  assert.equal(res.shoulderShiverZ, 0);
  assert.equal(res.fatigueHunchX, 0);
  assert.ok(Number.isFinite(res.breathHeaveY));
});

test('Cycle 32: recommendGraphicsQuality suggests downgrade when frame time > 28ms and upgrade when < 14.5ms', () => {
  const slow = recommendGraphicsQuality(34, 'high');
  assert.equal(slow.recommended, 'medium');
  assert.equal(slow.reason, 'downgrade');
  assert.ok(slow.estimatedFps < 32);

  const fast = recommendGraphicsQuality(12, 'medium');
  assert.equal(fast.recommended, 'high');
  assert.equal(fast.reason, 'upgrade');
  assert.ok(fast.estimatedFps > 75);

  const steady = recommendGraphicsQuality(18, 'high');
  assert.equal(steady.recommended, 'high');
  assert.equal(steady.reason, 'optimal');
});

test('Cycle 32: recommendGraphicsQuality respects low/ultra bounds and sanitizes NaN/zero/negative frame times', () => {
  assert.equal(recommendGraphicsQuality(45, 'low').reason, 'optimal');
  assert.equal(recommendGraphicsQuality(8, 'ultra').reason, 'optimal');

  const nanSafe = recommendGraphicsQuality(Number.NaN, 'medium');
  assert.equal(nanSafe.recommended, 'medium');
  assert.equal(nanSafe.reason, 'optimal');
  assert.equal(nanSafe.estimatedFps, 60);

  const negSafe = recommendGraphicsQuality(-10, 'high');
  assert.equal(negSafe.recommended, 'high');
  assert.equal(negSafe.reason, 'optimal');
});

// --- Cycle 33: Footstep kinetic VFX profile & live graphics recommendation integration ---
test('Cycle 33: computeFootstepKineticProfile gives denser, brighter splashes on water/snow than dry stone', () => {
  const water = computeFootstepKineticProfile('water', 1.0, 0.2, false);
  const snow = computeFootstepKineticProfile('snow', 1.0, 0.0, false);
  const stone = computeFootstepKineticProfile('stone', 1.0, 0.0, false);

  assert.ok(water.densityCount > stone.densityCount);
  assert.ok(water.opacity > stone.opacity);
  assert.ok(water.loftBoost > stone.loftBoost);
  assert.ok(snow.densityCount >= stone.densityCount);
  assert.ok(snow.opacity > stone.opacity);
});

test('Cycle 33: computeFootstepKineticProfile scales up for sprinting and wetness and softens when crouching', () => {
  const crouch = computeFootstepKineticProfile('dirt', 0.54, 0.0, false);
  const sprintWet = computeFootstepKineticProfile('dirt', 1.22, 0.8, true);

  assert.ok(sprintWet.densityCount > crouch.densityCount);
  assert.ok(sprintWet.opacity > crouch.opacity);
  assert.ok(sprintWet.spreadRadius > crouch.spreadRadius);
  assert.ok(sprintWet.loftBoost > crouch.loftBoost);
});

test('Cycle 33: computeFootstepKineticProfile sanitizes NaN, Infinity, and negative inputs safely', () => {
  const bad = computeFootstepKineticProfile('cave', Number.NaN, Number.POSITIVE_INFINITY, false);
  assert.ok(Number.isInteger(bad.densityCount) && bad.densityCount >= 1 && bad.densityCount <= 5);
  assert.ok(Number.isFinite(bad.opacity) && bad.opacity >= 0.14 && bad.opacity <= 0.72);
  assert.ok(Number.isFinite(bad.spreadRadius) && bad.spreadRadius >= 0.25 && bad.spreadRadius <= 1.45);
  assert.ok(Number.isFinite(bad.loftBoost) && bad.loftBoost >= 0.85 && bad.loftBoost <= 1.45);

  const neg = computeFootstepKineticProfile('dirt', -5, -2, true);
  assert.ok(neg.opacity >= 0.14 && neg.spreadRadius >= 0.25);
});

test('Cycle 33: FootstepVfxSystem.emitStep handles sprint flag and ignores NaN coordinates safely', () => {
  const vfx = new FootstepVfxSystem(6, 12);
  assert.doesNotThrow(() => {
    vfx.emitStep(1, 2, 3, 0.5, 'snow', 1, 1.22, { nx: 0, ny: 1, nz: 0 }, { wetness: 0.6, snowIntensity: 0.8, windStrength: 1.2 }, true);
    vfx.emitStep(Number.NaN, 2, 3, 0, 'dirt', -1, 1.0, undefined, undefined, false);
    vfx.update(0.016);
  });
  vfx.dispose();
});

test('Cycle 33: recommendGraphicsQuality step-down and step-up chain stays consistent across all quality tiers', () => {
  const fromUltra = recommendGraphicsQuality(35, 'ultra');
  assert.equal(fromUltra.recommended, 'high');
  assert.equal(fromUltra.reason, 'downgrade');

  const fromMediumSlow = recommendGraphicsQuality(33, 'medium');
  assert.equal(fromMediumSlow.recommended, 'low');
  assert.equal(fromMediumSlow.reason, 'downgrade');

  const fromLowFast = recommendGraphicsQuality(11, 'low');
  assert.equal(fromLowFast.recommended, 'medium');
  assert.equal(fromLowFast.reason, 'upgrade');
});

// --- Cycle 34: Sanctuary fire recovery bonus & thermal resilience ---
test('Cycle 34: computeSanctuaryRecoveryBonus expands warmth radius with lit braziers and stays neutral outside safe zones', () => {
  const noneLit = computeSanctuaryRecoveryBonus(false, 0, 1);
  const fourLit = computeSanctuaryRecoveryBonus(false, 4, 1);

  assert.equal(noneLit.warmthRadiusMeters, 5.8);
  assert.ok(fourLit.warmthRadiusMeters > noneLit.warmthRadiusMeters);
  assert.equal(fourLit.staminaRecoveryMult, 1.0);
  assert.equal(fourLit.dreadCalmBoost, 0);
  assert.equal(fourLit.healthRegenBonus, 0);
});

test('Cycle 34: computeSanctuaryRecoveryBonus grants stronger recovery closer to fire and with more lit braziers', () => {
  const edgeSingle = computeSanctuaryRecoveryBonus(true, 0, 5.5);
  const closeNetwork = computeSanctuaryRecoveryBonus(true, 5, 0.4);

  assert.ok(closeNetwork.staminaRecoveryMult > edgeSingle.staminaRecoveryMult);
  assert.ok(closeNetwork.dreadCalmBoost > edgeSingle.dreadCalmBoost);
  assert.ok(closeNetwork.healthRegenBonus > edgeSingle.healthRegenBonus);
});

test('Cycle 34: computeSanctuaryRecoveryBonus sanitizes NaN, Infinity, and negative values safely', () => {
  const res = computeSanctuaryRecoveryBonus(true, Number.NaN, Number.POSITIVE_INFINITY);
  assert.equal(res.warmthRadiusMeters, 5.8);
  assert.ok(Number.isFinite(res.staminaRecoveryMult) && res.staminaRecoveryMult >= 1.0);
  assert.ok(Number.isFinite(res.dreadCalmBoost) && res.dreadCalmBoost >= 0);
  assert.ok(Number.isFinite(res.healthRegenBonus) && res.healthRegenBonus >= 0);

  const neg = computeSanctuaryRecoveryBonus(true, -3, -10);
  assert.equal(neg.warmthRadiusMeters, 5.8);
  assert.ok(neg.staminaRecoveryMult > 1.2);
});

test('Cycle 34: stepSurvival accelerates stamina, health, and dread recovery inside fire sanctuary network', () => {
  const baseState = {
    ...createInitialSurvivalState(),
    health: 50,
    stamina: 30,
    dread: 0.7,
    inSafeZone: true,
  };
  const edgeRes = stepSurvival(baseState, {
    dt: 0.1,
    biome: 'snow_mountains',
    inSafeZone: true,
    isMoving: false,
    isSprinting: false,
    isCrouching: false,
    litBrazierCount: 0,
    distanceToFire: 5.4,
  });
  const closeNetRes = stepSurvival(baseState, {
    dt: 0.1,
    biome: 'snow_mountains',
    inSafeZone: true,
    isMoving: false,
    isSprinting: false,
    isCrouching: false,
    litBrazierCount: 5,
    distanceToFire: 0.5,
  });

  assert.ok(closeNetRes.stamina > edgeRes.stamina);
  assert.ok(closeNetRes.health > edgeRes.health);
  assert.ok(closeNetRes.dread < edgeRes.dread);
});

test('Cycle 34: stepSurvival remains backward-compatible when optional litBrazierCount and distanceToFire are omitted', () => {
  const baseState = {
    ...createInitialSurvivalState(),
    health: 60,
    stamina: 40,
    dread: 0.5,
    inSafeZone: true,
  };
  const res = stepSurvival(baseState, {
    dt: 0.1,
    biome: 'village',
    inSafeZone: true,
    isMoving: false,
    isSprinting: false,
    isCrouching: false,
  });
  assert.ok(res.health > 60 && Number.isFinite(res.health));
  assert.ok(res.stamina > 40 && Number.isFinite(res.stamina));
  assert.ok(res.dread < 0.5 && Number.isFinite(res.dread));
});

// --- Cycle 35: Hearth warmth glow & creature fire-sanctuary repulsion ---
test('Cycle 35: computeHearthWarmthGlow stays neutral outside safe zones and warms up closer to fire inside safe zones', () => {
  const outside = computeHearthWarmthGlow(false, 1.0, 6.0, 2.0);
  assert.equal(outside.ambientWarmthBoost, 0);
  assert.equal(outside.lanternFillBoost, 0);
  assert.equal(outside.emberPulse, 1.0);
  assert.equal(outside.warmTintBlend, 0);

  const edge = computeHearthWarmthGlow(true, 5.4, 6.0, 1.0);
  const close = computeHearthWarmthGlow(true, 0.5, 6.0, 1.0);
  assert.ok(close.ambientWarmthBoost > edge.ambientWarmthBoost);
  assert.ok(close.lanternFillBoost > edge.lanternFillBoost);
  assert.ok(close.warmTintBlend > edge.warmTintBlend);
  assert.ok(close.emberPulse >= 0.92 && close.emberPulse <= 1.08);
});

test('Cycle 35: computeHearthWarmthGlow sanitizes NaN, Infinity, and negative values safely', () => {
  const res = computeHearthWarmthGlow(true, Number.NaN, Number.POSITIVE_INFINITY, Number.NaN);
  assert.ok(Number.isFinite(res.ambientWarmthBoost) && res.ambientWarmthBoost >= 0 && res.ambientWarmthBoost <= 0.45);
  assert.ok(Number.isFinite(res.lanternFillBoost) && res.lanternFillBoost >= 0 && res.lanternFillBoost <= 1.4);
  assert.ok(Number.isFinite(res.emberPulse) && res.emberPulse >= 0.92 && res.emberPulse <= 1.08);
  assert.ok(Number.isFinite(res.warmTintBlend) && res.warmTintBlend >= 0 && res.warmTintBlend <= 0.38);
});

test('Cycle 35: computeSanctuaryRepelFactor repels fog_shadow more strongly than ancient_mutant and is neutral far away', () => {
  const far = computeSanctuaryRepelFactor(25, 6.0, 'fog_shadow');
  assert.equal(far.sightScale, 1.0);
  assert.equal(far.approachScale, 1.0);
  assert.equal(far.repelStrength, 0);

  const fogNear = computeSanctuaryRepelFactor(3.0, 6.0, 'fog_shadow');
  const mutantNear = computeSanctuaryRepelFactor(3.0, 6.0, 'ancient_mutant');
  assert.ok(fogNear.repelStrength > mutantNear.repelStrength);
  assert.ok(fogNear.sightScale < mutantNear.sightScale);
  assert.ok(fogNear.approachScale < mutantNear.approachScale);
});

test('Cycle 35: computeSanctuaryRepelFactor sanitizes undefined, NaN, and negative distances cleanly', () => {
  const undef = computeSanctuaryRepelFactor(undefined, 6.0, 'snow_stalker');
  assert.equal(undef.sightScale, 1.0);
  assert.equal(undef.repelStrength, 0);

  const nan = computeSanctuaryRepelFactor(Number.NaN, Number.NEGATIVE_INFINITY, 'forest_guardian');
  assert.equal(nan.sightScale, 1.0);

  const neg = computeSanctuaryRepelFactor(-4, 6.0, 'fog_shadow');
  assert.ok(neg.sightScale >= 0.45 && neg.sightScale < 0.6);
  assert.ok(neg.approachScale >= 0.55 && neg.approachScale < 0.65);
});

test('Cycle 35: stepCreatures reduces detection near lit fire sanctuaries and remains backward-compatible when omitted', () => {
  const fogBase = createInitialCreatures().find((c) => c.archetype === 'fog_shadow')!;
  const positioned = { ...fogBase, x: 0, z: 0, state: 'patrol' as const, alertLevel: 0 };

  // At 12m with lantern off and crouching, fog_shadow outside fire vs right next to fire outer halo
  const noFire = stepCreatures(
    [positioned],
    {
      x: 11,
      z: 0,
      yaw: 0,
      crouching: false,
      sprinting: false,
      lanternOn: false,
      flashlightOn: false,
      inSafeZone: false,
      hasLineOfSight: () => true,
    },
    0.05
  );
  const nearFire = stepCreatures(
    [positioned],
    {
      x: 11,
      z: 0,
      yaw: 0,
      crouching: false,
      sprinting: false,
      lanternOn: false,
      flashlightOn: false,
      inSafeZone: false,
      distanceToFire: 1.5,
      warmthRadiusMeters: 6.5,
      hasLineOfSight: () => true,
    },
    0.05
  );

  assert.ok(nearFire.creatures[0].alertLevel <= noFire.creatures[0].alertLevel);
  assert.ok(Number.isFinite(nearFire.creatures[0].x) && Number.isFinite(nearFire.creatures[0].z));
});

// --- Cycle 36: Thermal post-processing vignette tint & sanctuary network telemetry ---
test('Cycle 36: computeThermalVignetteTint emits warm hearth glow with zero frost inside safe zones', () => {
  const hearth = computeThermalVignetteTint(36.2, true, true, 0.34);
  assert.equal(hearth.frostEdgeTint, 0);
  assert.ok(hearth.hearthGlowTint > 0.2 && hearth.hearthGlowTint <= 0.28);
  assert.ok(hearth.warmthBoost > 0.35 && hearth.warmthBoost <= 0.55);
});

test('Cycle 36: computeThermalVignetteTint cools warmthBoost and raises frostEdgeTint below 34°C outdoors', () => {
  const mild = computeThermalVignetteTint(36.5, false, false, 0);
  const freezing = computeThermalVignetteTint(29.0, false, false, 0);

  assert.equal(mild.frostEdgeTint, 0);
  assert.ok(freezing.frostEdgeTint >= 0.3 && freezing.frostEdgeTint <= 0.35);
  assert.ok(freezing.warmthBoost < mild.warmthBoost);
  assert.ok(freezing.warmthBoost >= -0.35);
  assert.equal(freezing.hearthGlowTint, 0);
});

test('Cycle 36: computeThermalVignetteTint keeps lantern warmer than darkness outdoors', () => {
  const lit = computeThermalVignetteTint(33.0, false, true, 0);
  const dark = computeThermalVignetteTint(33.0, false, false, 0);
  assert.ok(lit.warmthBoost > dark.warmthBoost);
});

test('Cycle 36: computeThermalVignetteTint sanitizes NaN, Infinity, and out-of-range temperatures safely', () => {
  const bad = computeThermalVignetteTint(Number.NaN, false, false, Number.POSITIVE_INFINITY);
  assert.ok(Number.isFinite(bad.warmthBoost) && bad.warmthBoost >= -0.35 && bad.warmthBoost <= 0.55);
  assert.equal(bad.frostEdgeTint, 0);
  assert.equal(bad.hearthGlowTint, 0);

  const extreme = computeThermalVignetteTint(-999, true, true, 999);
  assert.ok(extreme.warmthBoost <= 0.55 && extreme.hearthGlowTint <= 0.28);
});

test('Cycle 36: sanitizePostDynamicParams accepts thermalTint warmthBoost across frost and hearth extremes', () => {
  const frostTint = computeThermalVignetteTint(28.5, false, false, 0);
  const hearthTint = computeThermalVignetteTint(37.0, true, true, 0.38);

  const frostParams = sanitizePostDynamicParams(0.2, 0.4, frostTint.warmthBoost, true);
  const hearthParams = sanitizePostDynamicParams(0.0, 0.0, hearthTint.warmthBoost, true);

  assert.ok(frostParams.warmthBoost < 0 && frostParams.warmthBoost >= -0.5);
  assert.ok(hearthParams.warmthBoost > 0.3 && hearthParams.warmthBoost <= 1.0);
});

// --- Cycle 37: Atlas slope movement physics & altitude-reactive wind ambience ---
test('Cycle 37: computeSlopeMovementProfile slows steep uphill climbs and adds gentle downhill momentum', () => {
  // Normal points -X (downhill is -X, uphill is +X)
  const slope = { nx: -0.45, ny: 0.893, nz: 0 };
  const uphill = computeSlopeMovementProfile(slope, 1, 0);
  const downhill = computeSlopeMovementProfile(slope, -1, 0);

  assert.ok(uphill.grade > 0.4);
  assert.ok(uphill.speedMult < 0.85 && uphill.speedMult >= 0.72);
  assert.ok(uphill.staminaCostMult > 1.15 && uphill.staminaCostMult <= 1.35);

  assert.ok(downhill.grade < -0.4);
  assert.ok(downhill.speedMult > 1.02 && downhill.speedMult <= 1.08);
  assert.ok(downhill.staminaCostMult < 1.0 && downhill.staminaCostMult >= 0.92);
});

test('Cycle 37: computeSlopeMovementProfile stays neutral on flat ground and zero movement vector', () => {
  const flat = computeSlopeMovementProfile({ nx: 0, ny: 1, nz: 0 }, 1, 0);
  assert.equal(flat.speedMult, 1.0);
  assert.equal(flat.staminaCostMult, 1.0);
  assert.equal(flat.grade, 0);

  const idle = computeSlopeMovementProfile({ nx: -0.5, ny: 0.866, nz: 0 }, 0, 0);
  assert.equal(idle.speedMult, 1.0);
  assert.equal(idle.staminaCostMult, 1.0);
});

test('Cycle 37: computeSlopeMovementProfile sanitizes NaN, Infinity, and undefined slope normals cleanly', () => {
  const nanSlope = computeSlopeMovementProfile({ nx: Number.NaN, ny: 1, nz: Number.POSITIVE_INFINITY }, 1, 0);
  assert.equal(nanSlope.speedMult, 1.0);
  assert.equal(nanSlope.staminaCostMult, 1.0);
  assert.equal(nanSlope.grade, 0);

  const undefSlope = computeSlopeMovementProfile(undefined, Number.NaN, 1);
  assert.equal(undefSlope.speedMult, 1.0);
});

test('Cycle 37: computeWindAltitudePitch raises alpine wind pitch/gain on high snow peaks and muffles caves', () => {
  const valley = computeWindAltitudePitch(1650, 0.8, false);
  const peak = computeWindAltitudePitch(2550, 1.4, false);
  const cave = computeWindAltitudePitch(2550, 1.4, true);

  assert.equal(valley.freqMult, 1.0);
  assert.equal(valley.gainMult, 1.0);
  assert.ok(peak.freqMult > 1.25 && peak.freqMult <= 1.38);
  assert.ok(peak.gainMult > 1.2 && peak.gainMult <= 1.32);
  assert.equal(cave.freqMult, 0.88);
  assert.equal(cave.gainMult, 0.85);
});

test('Cycle 37: computeWindAltitudePitch sanitizes NaN, Infinity, and negative inputs safely', () => {
  const bad = computeWindAltitudePitch(Number.NaN, Number.POSITIVE_INFINITY, false);
  assert.equal(bad.freqMult, 1.0);
  assert.equal(bad.gainMult, 1.0);

  const neg = computeWindAltitudePitch(-500, -2, false);
  assert.equal(neg.freqMult, 1.0);
  assert.equal(neg.gainMult, 1.0);
});

// --- Cycle 38: Slope sprint stamina effort & secret shrine resonance pulse ---
test('Cycle 38: stepSurvival drains more stamina sprinting uphill than flat and slightly less downhill', () => {
  const baseState = { ...createInitialSurvivalState(), stamina: 80, inSafeZone: false };
  const flat = stepSurvival(baseState, {
    dt: 0.1,
    biome: 'snow_mountains',
    inSafeZone: false,
    isMoving: true,
    isSprinting: true,
    isCrouching: false,
    slopeStaminaMult: 1.0,
  });
  const uphill = stepSurvival(baseState, {
    dt: 0.1,
    biome: 'snow_mountains',
    inSafeZone: false,
    isMoving: true,
    isSprinting: true,
    isCrouching: false,
    slopeStaminaMult: 1.35,
  });
  const downhill = stepSurvival(baseState, {
    dt: 0.1,
    biome: 'snow_mountains',
    inSafeZone: false,
    isMoving: true,
    isSprinting: true,
    isCrouching: false,
    slopeStaminaMult: 0.92,
  });

  assert.ok(uphill.stamina < flat.stamina);
  assert.ok(downhill.stamina > flat.stamina);
});

test('Cycle 38: stepSurvival sanitizes NaN/Infinity/negative slopeStaminaMult safely', () => {
  const baseState = { ...createInitialSurvivalState(), stamina: 70, inSafeZone: false };
  const nanRes = stepSurvival(baseState, {
    dt: 0.1,
    biome: 'cedar_forest',
    inSafeZone: false,
    isMoving: true,
    isSprinting: true,
    isCrouching: false,
    slopeStaminaMult: Number.NaN,
  });
  const negRes = stepSurvival(baseState, {
    dt: 0.1,
    biome: 'cedar_forest',
    inSafeZone: false,
    isMoving: true,
    isSprinting: true,
    isCrouching: false,
    slopeStaminaMult: -5,
  });
  assert.ok(Number.isFinite(nanRes.stamina) && nanRes.stamina < 70);
  assert.ok(Number.isFinite(negRes.stamina) && negRes.stamina < 70);
});

test('Cycle 38: computeShrineResonancePulse stays baseline far away and amplifies near a shrine', () => {
  const far = computeShrineResonancePulse(45, false, true, 1.0);
  assert.equal(far.emissiveBoost, 0);
  assert.equal(far.haloScaleMult, 1.0);
  assert.equal(far.bobAmplitude, 0.12);
  assert.equal(far.spinSpeedMult, 1.0);

  const close = computeShrineResonancePulse(3, false, false, 1.0);
  assert.ok(close.emissiveBoost > 0.4);
  assert.ok(close.haloScaleMult > 1.12);
  assert.ok(close.bobAmplitude > 0.15);
  assert.ok(close.spinSpeedMult > 1.25);
});

test('Cycle 38: computeShrineResonancePulse resonates stronger for undiscovered shrines when Relic Detector is active', () => {
  const off = computeShrineResonancePulse(10, false, false, 0.3);
  const on = computeShrineResonancePulse(10, false, true, 0.3);
  const midRangeOff = computeShrineResonancePulse(24, false, false, 0.3);
  const midRangeOn = computeShrineResonancePulse(24, false, true, 0.3);

  assert.ok(on.emissiveBoost > off.emissiveBoost);
  assert.ok(on.haloScaleMult > off.haloScaleMult);
  assert.equal(midRangeOff.emissiveBoost, 0);
  assert.ok(midRangeOn.emissiveBoost > 0);
});

test('Cycle 38: computeShrineResonancePulse sanitizes NaN, Infinity, and negative inputs cleanly', () => {
  const nanRes = computeShrineResonancePulse(Number.NaN, false, true, Number.POSITIVE_INFINITY);
  assert.equal(nanRes.emissiveBoost, 0);
  assert.equal(nanRes.haloScaleMult, 1.0);

  const negRes = computeShrineResonancePulse(-12, false, true, 0.25);
  assert.ok(negRes.emissiveBoost > 0 && negRes.emissiveBoost <= 1.4);
  assert.ok(negRes.haloScaleMult >= 1.0 && negRes.haloScaleMult <= 1.42);
  assert.ok(negRes.bobAmplitude >= 0.12 && negRes.bobAmplitude <= 0.24);
  assert.ok(negRes.spinSpeedMult >= 1.0 && negRes.spinSpeedMult <= 1.85);
});

// --- Cycle 39: Next expedition milestone navigator & sprint LOD bias ---
test('Cycle 39: computeNextExpeditionMilestone selects the nearest remaining target with Arabic compass direction', () => {
  const story = createInitialStoryFlags();
  const puzzles = createInitialPuzzleProgress();
  // Stand near brazier_village_gate (-12, 24)
  const nearBrazier = computeNextExpeditionMilestone(-12, 25, story, puzzles);
  assert.ok(nearBrazier !== null);
  assert.equal(nearBrazier.kind, 'brazier');
  assert.equal(nearBrazier.id, 'brazier_village_gate');
  assert.equal(nearBrazier.distanceMeters, 1);
  assert.equal(nearBrazier.directionLabel, 'شمال');

  // After lighting that brazier, nearest shifts to another nearby village target
  const afterLit = computeNextExpeditionMilestone(
    -12,
    25,
    { ...story, litBraziers: ['brazier_village_gate'] },
    puzzles
  );
  assert.ok(afterLit !== null);
  assert.notEqual(afterLit.id, 'brazier_village_gate');
});

test('Cycle 39: computeNextExpeditionMilestone returns null when 100% complete and sanitizes NaN coords', () => {
  const baseStory = createInitialStoryFlags();
  const basePuzzles = createInitialPuzzleProgress();
  const nanRes = computeNextExpeditionMilestone(Number.NaN, Number.POSITIVE_INFINITY, baseStory, basePuzzles);
  assert.ok(nanRes !== null && Number.isFinite(nanRes.distanceMeters));

  const allDoneStory = {
    ...baseStory,
    discoveredShrines: SECRET_SHRINES.map((s) => s.id),
    litBraziers: TRAIL_BRAZIERS.map((b) => b.id),
    foundClues: WORLD_CLUES.map((c) => c.id),
  };
  const allDonePuzzles = {
    ...basePuzzles,
    caveGateOpen: true,
    solved: Object.fromEntries(
      Object.keys(basePuzzles.solved).map((k) => [k, true])
    ) as typeof basePuzzles.solved,
  };
  assert.equal(computeNextExpeditionMilestone(0, 0, allDoneStory, allDonePuzzles), null);
});

test('Cycle 39: computeSprintLodBias boosts distance and grace frames during smooth sprinting', () => {
  const walk = computeSprintLodBias(4.0, false, 16.6);
  const sprint = computeSprintLodBias(7.9, true, 16.6);
  assert.equal(walk.distanceMult, 1.0);
  assert.equal(walk.graceFrames, 4);
  assert.ok(sprint.distanceMult > 1.08 && sprint.distanceMult <= 1.12);
  assert.equal(sprint.graceFrames, 5);
});

test('Cycle 39: computeSprintLodBias trims LOD distance and grace frames under frame-time pressure', () => {
  const mildPressure = computeSprintLodBias(7.9, true, 32);
  const heavyPressure = computeSprintLodBias(7.9, true, 52);
  assert.ok(mildPressure.distanceMult < 1.0 && mildPressure.distanceMult > 0.85);
  assert.equal(mildPressure.graceFrames, 3);
  assert.equal(heavyPressure.distanceMult, 0.78);
  assert.equal(heavyPressure.graceFrames, 2);
});

test('Cycle 39: computeSprintLodBias sanitizes NaN, Infinity, and negative inputs safely', () => {
  const nanRes = computeSprintLodBias(Number.NaN, true, Number.POSITIVE_INFINITY);
  assert.equal(nanRes.distanceMult, 1.0);
  assert.equal(nanRes.graceFrames, 4);

  const negRes = computeSprintLodBias(-10, true, -5);
  assert.equal(negRes.distanceMult, 1.0);
  assert.equal(negRes.graceFrames, 4);
});

// --- Cycle 40: Psychological threat heartbeat cadence & safe-zone calming ---
test('Cycle 40: computeThreatHeartbeatProfile stays inactive at calm baseline and escalates with creature threat', () => {
  const calm = computeThreatHeartbeatProfile(0.15, 0.1, false);
  assert.equal(calm.active, false);
  assert.equal(calm.volume, 0);

  const tense = computeThreatHeartbeatProfile(0.55, 0.2, false);
  const panic = computeThreatHeartbeatProfile(0.95, 0.85, false);
  assert.equal(tense.active, true);
  assert.equal(panic.active, true);
  assert.ok(panic.bpm > tense.bpm && panic.bpm <= 146);
  assert.ok(panic.intervalSec < tense.intervalSec && panic.intervalSec >= 0.41);
  assert.ok(panic.volume > tense.volume && panic.volume <= 0.2);
});

test('Cycle 40: computeThreatHeartbeatProfile calms completely inside safe hearth sanctuaries', () => {
  const inside = computeThreatHeartbeatProfile(0.95, 95, true);
  assert.equal(inside.active, false);
  assert.equal(inside.bpm, 64);
  assert.equal(inside.volume, 0);
});

test('Cycle 40: computeThreatHeartbeatProfile accepts both 0..1 and 0..100 dread scales consistently', () => {
  const unitScale = computeThreatHeartbeatProfile(0, 0.8, false);
  const pctScale = computeThreatHeartbeatProfile(0, 80, false);
  assert.equal(unitScale.active, true);
  assert.deepEqual(unitScale, pctScale);
});

test('Cycle 40: computeThreatHeartbeatProfile sanitizes NaN, Infinity, and negative inputs safely', () => {
  const nanRes = computeThreatHeartbeatProfile(Number.NaN, Number.POSITIVE_INFINITY, false);
  assert.equal(nanRes.active, false);
  assert.equal(nanRes.volume, 0);

  const negRes = computeThreatHeartbeatProfile(-2, -50, false);
  assert.equal(negRes.active, false);
  assert.equal(negRes.volume, 0);
});

test('Cycle 40: computeThreatHeartbeatProfile keeps intervalSec mathematically aligned with 60/bpm', () => {
  const mid = computeThreatHeartbeatProfile(0.7, 0.4, false);
  assert.equal(mid.active, true);
  const expectedInterval = Number((60 / mid.bpm).toFixed(3));
  assert.equal(mid.intervalSec, expectedInterval);
});

// --- Cycle 41: Cinematic letterbox framing curve & acoustic pack alert propagation ---
test('Cycle 41: computeCinematicLetterboxProgress eases smoothly in, holds full framing mid-scene, and eases out', () => {
  const start = computeCinematicLetterboxProgress(0, 6.0, 0.65);
  const rampIn = computeCinematicLetterboxProgress(0.325, 6.0, 0.65);
  const mid = computeCinematicLetterboxProgress(3.0, 6.0, 0.65);
  const end = computeCinematicLetterboxProgress(6.0, 6.0, 0.65);

  assert.equal(start.letterboxAlpha, 0);
  assert.equal(start.fovZoomDelta, 0);
  assert.ok(rampIn.letterboxAlpha > 0.4 && rampIn.letterboxAlpha < 0.6);
  assert.equal(mid.letterboxAlpha, 1);
  assert.equal(mid.fovZoomDelta, -6.5);
  assert.equal(end.letterboxAlpha, 0);
});

test('Cycle 41: computeCinematicLetterboxProgress sanitizes NaN, Infinity, and zero/negative durations', () => {
  const nanRes = computeCinematicLetterboxProgress(Number.NaN, 5, 0.65);
  assert.equal(nanRes.letterboxAlpha, 0);
  assert.equal(nanRes.fovZoomDelta, 0);

  const zeroDur = computeCinematicLetterboxProgress(1, 0, 0.65);
  assert.equal(zeroDur.letterboxAlpha, 0);
  assert.equal(zeroDur.fovZoomDelta, 0);
});

test('Cycle 41: computePackAlertSpread attenuates alert boost with distance and stops outside maxRadius', () => {
  const close = computePackAlertSpread(5, 26, 1.0);
  const far = computePackAlertSpread(22, 26, 1.0);
  const outside = computePackAlertSpread(30, 26, 1.0);

  assert.equal(close.shouldInvestigate, true);
  assert.equal(far.shouldInvestigate, true);
  assert.ok(close.alertBoost > far.alertBoost);
  assert.ok(close.investigateRadiusScale > far.investigateRadiusScale);
  assert.equal(outside.shouldInvestigate, false);
  assert.equal(outside.alertBoost, 0);
});

test('Cycle 41: computePackAlertSpread sanitizes NaN, Infinity, negative distances, and zero intensity', () => {
  const nanRes = computePackAlertSpread(Number.NaN, 26, 1.0);
  assert.equal(nanRes.shouldInvestigate, false);
  assert.equal(nanRes.alertBoost, 0);

  const negRes = computePackAlertSpread(-4, 26, 1.0);
  assert.equal(negRes.shouldInvestigate, false);

  const silentRes = computePackAlertSpread(5, 26, 0);
  assert.equal(silentRes.shouldInvestigate, false);
  assert.equal(silentRes.alertBoost, 0);
});

test('Cycle 41: applyDefensivePulse uses distance-attenuated pack alert spread on outer echo ring', () => {
  const base = createInitialCreatures()[0];
  const nearEcho = { ...base, id: 'near_echo', x: 16, z: 0, state: 'patrol' as const, alertLevel: 0 };
  const farEcho = { ...base, id: 'far_echo', x: 25, z: 0, state: 'patrol' as const, alertLevel: 0 };
  const res = applyDefensivePulse([nearEcho, farEcho], 0, 0, 12.5, 26);
  assert.equal(res.alertedCount, 2);
  assert.ok(res.creatures[0].alertLevel > res.creatures[1].alertLevel);
});

// --- Cycle 42: Ayyur slope posture lean & nocturnal moonbeam mist glint ---
test('Cycle 42: computeAyyurSlopeLeanAngle leans forward uphill, braces back downhill, and zeroes when idle/airborne', () => {
  const uphill = computeAyyurSlopeLeanAngle(0.55, 6.5, true, false, false);
  const downhill = computeAyyurSlopeLeanAngle(-0.5, 5.4, true, false, false);
  const crouched = computeAyyurSlopeLeanAngle(0.55, 3.0, true, false, true);

  assert.ok(uphill > 0.15 && uphill <= 0.28);
  assert.ok(downhill < -0.1 && downhill >= -0.16);
  assert.ok(crouched > 0 && crouched < uphill);
  assert.equal(computeAyyurSlopeLeanAngle(0.6, 0.1, true, false, false), 0);
  assert.equal(computeAyyurSlopeLeanAngle(0.6, 6.0, false, false, false), 0);
  assert.equal(computeAyyurSlopeLeanAngle(0.6, 6.0, true, true, false), 0);
});

test('Cycle 42: computeAyyurSlopeLeanAngle sanitizes NaN and Infinity inputs safely', () => {
  assert.equal(computeAyyurSlopeLeanAngle(Number.NaN, 5.0, true, false, false), 0);
  assert.equal(computeAyyurSlopeLeanAngle(0.5, Number.POSITIVE_INFINITY, true, false, false), 0);
});

test('Cycle 42: computeMoonbeamMistGlint stays off in daytime and shines during clear Atlas nights', () => {
  const noon = computeMoonbeamMistGlint(13.0, 0.95, 0.5, 1.0);
  assert.equal(noon.active, false);
  assert.equal(noon.mistOpacityBoost, 0);

  const clearNight = computeMoonbeamMistGlint(23.0, 0.95, 0, 1.5);
  const snowyNight = computeMoonbeamMistGlint(23.0, 0.95, 0.8, 1.5);
  assert.equal(clearNight.active, true);
  assert.ok(clearNight.mistOpacityBoost > 0.06);
  assert.ok(snowyNight.lunarShimmer >= clearNight.lunarShimmer);
});

test('Cycle 42: computeMoonbeamMistGlint dims in heavy storm fog and wraps midnight hours cleanly', () => {
  const heavyFog = computeMoonbeamMistGlint(2.0, 0.2, 0.5, 1.0);
  assert.equal(heavyFog.active, false);
  assert.equal(heavyFog.mistOpacityBoost, 0);

  const wrappedNight = computeMoonbeamMistGlint(25.5, 0.9, 0.2, 1.0);
  assert.equal(wrappedNight.active, true);
  assert.ok(wrappedNight.mistOpacityBoost > 0.05);
});

test('Cycle 42: computeMoonbeamMistGlint sanitizes NaN and Infinity inputs safely', () => {
  const nanHour = computeMoonbeamMistGlint(Number.NaN, 0.9, 0.2, 1.0);
  assert.equal(nanHour.active, false);
  assert.equal(nanHour.mistOpacityBoost, 0);

  const nanExtras = computeMoonbeamMistGlint(23.0, Number.POSITIVE_INFINITY, Number.NaN, Number.NaN);
  assert.equal(nanExtras.active, true);
  assert.ok(Number.isFinite(nanExtras.mistOpacityBoost) && nanExtras.mistOpacityBoost <= 0.14);
});

// --- Cycle 43: Atmospheric footstep dust tint & puzzle progress overview ---
test('Cycle 43: computeFootstepDustTint darkens wet dirt and dims particles at night', () => {
  const dryDay = computeFootstepDustTint('dirt', 0, 0);
  const wetDay = computeFootstepDustTint('dirt', 1, 0);
  const dryNight = computeFootstepDustTint('dirt', 0, 1);

  assert.equal(dryDay.colorHex, 0xc2ab88);
  assert.ok((wetDay.colorHex >> 16) < (dryDay.colorHex >> 16));
  assert.ok((dryNight.colorHex >> 16) < (dryDay.colorHex >> 16));
  assert.ok(dryNight.opacityScale < dryDay.opacityScale);
});

test('Cycle 43: computeFootstepDustTint preserves snow/water contrast and sanitizes NaN/Infinity', () => {
  const snow = computeFootstepDustTint('snow', 0, 0);
  const water = computeFootstepDustTint('water', 0, 0);
  assert.equal(snow.colorHex, 0xe8f2fc);
  assert.equal(water.colorHex, 0x9ce3ea);

  const nanRes = computeFootstepDustTint('dirt', Number.NaN, Number.POSITIVE_INFINITY);
  assert.equal(nanRes.colorHex, 0xc2ab88);
  assert.equal(nanRes.opacityScale, 1.0);
});

test('Cycle 43: computePuzzleProgressPercent reports 0% at start and updates status as seals are solved', () => {
  const initial = createInitialPuzzleProgress();
  const startOverview = computePuzzleProgressPercent(initial);
  assert.equal(startOverview.solvedCount, 0);
  assert.equal(startOverview.percent, 0);
  assert.equal(startOverview.caveGateOpen, false);
  assert.equal(startOverview.statusLabel, 'بداية البحث عن ألغاز الأطلس');

  const partial = {
    ...initial,
    solved: { ...initial.solved, village_hidden_door: true, forest_chimes: true },
  };
  const midOverview = computePuzzleProgressPercent(partial);
  assert.equal(midOverview.solvedCount, 2);
  assert.ok(midOverview.percent > 0 && midOverview.percent < 100);
  assert.equal(midOverview.statusLabel, 'ابحث عن الأختام لفتح بوابة الكهف');
});

test('Cycle 43: computePuzzleProgressPercent reflects caveGateOpen readiness before final seal', () => {
  const initial = createInitialPuzzleProgress();
  const gateOpen = {
    ...initial,
    caveGateOpen: true,
    solved: { ...initial.solved, village_hidden_door: true },
  };
  const overview = computePuzzleProgressPercent(gateOpen);
  assert.equal(overview.caveGateOpen, true);
  assert.equal(overview.statusLabel, 'بوابة الكهف مفتوحة · نحو ختم أمانار');
});

test('Cycle 43: computePuzzleProgressPercent reaches 100% when all puzzles are solved', () => {
  const initial = createInitialPuzzleProgress();
  const allSolved = {
    ...initial,
    caveGateOpen: true,
    solved: Object.fromEntries(
      Object.keys(initial.solved).map((k) => [k, true])
    ) as typeof initial.solved,
  };
  const done = computePuzzleProgressPercent(allSolved);
  assert.equal(done.percent, 100);
  assert.equal(done.solvedCount, done.totalCount);
  assert.equal(done.statusLabel, 'اكتملت جميع الأختام والألغاز');
});

// --- Cycle 44: Pulse chromatic aberration surge & biome border transition blend ---
test('Cycle 44: computePulseChromaticAberration stays inactive at calm baseline and surges on pulse or damage', () => {
  const calm = computePulseChromaticAberration(0, 0, 0.2);
  assert.equal(calm.active, false);
  assert.equal(calm.aberrationStrength, 0);

  const pulse = computePulseChromaticAberration(0.72, 0, 0.2);
  const hit = computePulseChromaticAberration(0, 0.9, 0.2);
  assert.equal(pulse.active, true);
  assert.ok(pulse.aberrationStrength >= 0.7 && pulse.threatPulseBoost >= 0.3);
  assert.equal(hit.active, true);
  assert.ok(hit.aberrationStrength > 0.7 && hit.threatPulseBoost > 0.3);
});

test('Cycle 44: computePulseChromaticAberration responds to extreme dread and sanitizes NaN/Infinity', () => {
  const highDread = computePulseChromaticAberration(0, 0, 95);
  assert.equal(highDread.active, true);
  assert.ok(highDread.aberrationStrength > 0.15);

  const nanRes = computePulseChromaticAberration(Number.NaN, Number.POSITIVE_INFINITY, Number.NaN);
  assert.equal(nanRes.active, false);
  assert.equal(nanRes.aberrationStrength, 0);
});

test('Cycle 44: computeBiomeTransitionBlend returns zero blend deep inside a region', () => {
  // Center of village (0, 32)
  const center = computeBiomeTransitionBlend(0, 32, 6);
  assert.equal(center.primaryBiome, 'village');
  assert.equal(center.secondaryBiome, 'village');
  assert.equal(center.blendWeight, 0);
});

test('Cycle 44: computeBiomeTransitionBlend detects smooth border blend between adjacent Atlas regions', () => {
  // Find a genuine border coordinate between village and cedar_forest along x < 0
  let foundBorder = false;
  for (let x = -5; x >= -45; x -= 2) {
    const res = computeBiomeTransitionBlend(x, 20, 8);
    if (res.blendWeight > 0 && res.secondaryBiome !== res.primaryBiome) {
      assert.ok(res.blendWeight > 0 && res.blendWeight <= 0.5);
      foundBorder = true;
      break;
    }
  }
  assert.equal(foundBorder, true);
});

test('Cycle 44: computeBiomeTransitionBlend sanitizes NaN, Infinity, and negative sampleOffset safely', () => {
  const nanRes = computeBiomeTransitionBlend(Number.NaN, Number.POSITIVE_INFINITY, -10);
  assert.ok(typeof nanRes.primaryBiome === 'string');
  assert.ok(Number.isFinite(nanRes.blendWeight) && nanRes.blendWeight >= 0 && nanRes.blendWeight <= 0.5);
});

test('computeWetSurfaceRoughness lowers roughness physically on wet rock/stone/wood and sanitizes NaN', () => {
  const dryRock = computeWetSurfaceRoughness(0.84, 0, 'rock');
  const wetRock = computeWetSurfaceRoughness(0.84, 1.0, 'rock');
  const wetWood = computeWetSurfaceRoughness(0.82, 1.0, 'wood');
  assert.equal(dryRock, 0.84);
  assert.ok(wetRock < dryRock && wetRock >= 0.22);
  assert.ok(wetWood < 0.82 && wetWood >= 0.34);
  assert.ok(wetRock < wetWood);
  const safe = computeWetSurfaceRoughness(Number.NaN, Number.POSITIVE_INFINITY, 'stone');
  assert.ok(Number.isFinite(safe) && safe >= 0.22 && safe <= 1.0);
});

test('computeAuroraNightIntensity is zero in daytime/heavy fog and strengthens on clear nights with braziers', () => {
  assert.equal(computeAuroraNightIntensity(13.0, 1.0, 4, 5), 0);
  assert.equal(computeAuroraNightIntensity(23.0, 0.15, 4, 5), 0);
  const baseNight = computeAuroraNightIntensity(23.0, 0.95, 0, 2.0);
  const litNight = computeAuroraNightIntensity(23.0, 0.95, 4, 2.0);
  assert.ok(baseNight > 0 && baseNight <= 1.0);
  assert.ok(litNight > baseNight && litNight <= 1.0);
});

test('computeAuroraNightIntensity sanitizes NaN and out-of-range hours safely', () => {
  const v = computeAuroraNightIntensity(Number.NaN, Number.NaN, -3, Number.NaN);
  assert.ok(Number.isFinite(v) && v >= 0 && v <= 1.0);
  const wrap = computeAuroraNightIntensity(47.0, 0.9, 2, 1.0);
  assert.ok(wrap > 0);
});

test('computeDynamicInstancedCount scales foliage/prop counts monotonically by quality preset', () => {
  const low = computeDynamicInstancedCount(520, 'low', 16.6);
  const med = computeDynamicInstancedCount(520, 'medium', 16.6);
  const high = computeDynamicInstancedCount(520, 'high', 16.6);
  const ultra = computeDynamicInstancedCount(520, 'ultra', 16.6);
  assert.ok(low < med && med < high && high < ultra);
  assert.equal(ultra, 520);
  assert.ok(low >= 120 && low <= 210);
});

test('computeDynamicInstancedCount reduces instance count further under high frame time pressure', () => {
  const smoothMed = computeDynamicInstancedCount(400, 'medium', 16.6);
  const stressedMed = computeDynamicInstancedCount(400, 'medium', 65.0);
  assert.ok(stressedMed < smoothMed);
  assert.ok(stressedMed >= 100);
});

test('computeDynamicInstancedCount handles zero, negative, and NaN counts safely', () => {
  assert.equal(computeDynamicInstancedCount(0, 'low', 16.6), 0);
  assert.equal(computeDynamicInstancedCount(-10, 'medium', 16.6), 0);
  assert.equal(computeDynamicInstancedCount(Number.NaN, 'high', Number.NaN), 0);
  assert.equal(computeDynamicInstancedCount(1, 'low', 90), 1);
});

test('computeEchoReverbWetness produces deep stone echo in caves/ancient city and crisp ambience outdoors', () => {
  const cave = computeEchoReverbWetness('underground_caves', 0, 4);
  const city = computeEchoReverbWetness('ancient_city', 0, 6);
  const forest = computeEchoReverbWetness('cedar_forest', 0, 18);
  assert.ok(cave.wetness > forest.wetness && cave.decaySeconds > 2.0);
  assert.ok(city.wetness > forest.wetness && city.lowpassHz < forest.lowpassHz);
  assert.ok(forest.wetness >= 0.05 && forest.wetness <= 0.25);
});

test('computeEchoReverbWetness blends Kasbah interior reflections and sanitizes NaN', () => {
  const outside = computeEchoReverbWetness('village', 0, 16);
  const inside = computeEchoReverbWetness('village', 1, 3);
  assert.ok(inside.wetness > outside.wetness);
  assert.ok(inside.lowpassHz < outside.lowpassHz);
  const safe = computeEchoReverbWetness('village', Number.NaN, Number.POSITIVE_INFINITY);
  assert.ok(Number.isFinite(safe.wetness) && Number.isFinite(safe.decaySeconds) && Number.isFinite(safe.lowpassHz));
});

test('computePackAlertPropagation transfers alertness to nearby packmates and drops to zero out of range', () => {
  const near = computePackAlertPropagation(0.9, 8, 0.8, false);
  const far = computePackAlertPropagation(0.9, 60, 0.8, false);
  assert.equal(near.shouldInvestigate, true);
  assert.ok(near.propagatedAlert > 0.3 && near.propagatedAlert <= 1.0);
  assert.equal(far.shouldInvestigate, false);
  assert.equal(far.propagatedAlert, 0);
});

test('computePackAlertPropagation extends hearing range at night and on defensive pulse', () => {
  const dayCalm = computePackAlertPropagation(0.8, 22, 0.0, false);
  const nightPulse = computePackAlertPropagation(0.8, 22, 1.0, true);
  assert.equal(dayCalm.shouldInvestigate, false);
  assert.equal(nightPulse.shouldInvestigate, true);
  assert.ok(nightPulse.effectiveRange > dayCalm.effectiveRange);
});

test('computePackAlertPropagation sanitizes NaN, negative distances, and low alertness safely', () => {
  const low = computePackAlertPropagation(0.15, 5, 0.5, false);
  assert.equal(low.shouldInvestigate, false);
  assert.equal(low.propagatedAlert, 0);
  const safe = computePackAlertPropagation(Number.NaN, Number.NaN, Number.NaN, false);
  assert.equal(safe.propagatedAlert, 0);
  assert.ok(Number.isFinite(safe.effectiveRange));
});

test('computeAltitudeHypothermiaRisk is zero below 2100m or inside a safe zone', () => {
  const lowAlt = computeAltitudeHypothermiaRisk(1850, 'snow_mountains', false, false, false);
  const safeHigh = computeAltitudeHypothermiaRisk(2750, 'snow_mountains', true, false, false);
  assert.equal(lowAlt.riskLevel, 'none');
  assert.equal(lowAlt.extraCoolingRate, 0);
  assert.equal(safeHigh.riskLevel, 'none');
  assert.equal(safeHigh.targetTempDropC, 0);
});

test('computeAltitudeHypothermiaRisk accelerates cooling on high snow peaks and mitigates with amulet/lantern', () => {
  const rawPeak = computeAltitudeHypothermiaRisk(2700, 'snow_mountains', false, false, false);
  const guardedPeak = computeAltitudeHypothermiaRisk(2700, 'snow_mountains', false, true, true);
  assert.equal(rawPeak.riskLevel, 'severe');
  assert.ok(rawPeak.extraCoolingRate > guardedPeak.extraCoolingRate);
  assert.ok(rawPeak.targetTempDropC > guardedPeak.targetTempDropC);
  assert.ok(guardedPeak.extraCoolingRate > 0);
});

test('computeAltitudeHypothermiaRisk sanitizes NaN and integrates into stepSurvival cooling', () => {
  const safe = computeAltitudeHypothermiaRisk(Number.NaN, 'snow_mountains', false, false, false);
  assert.equal(safe.riskLevel, 'none');
  assert.equal(safe.extraCoolingRate, 0);
  const baseState = createInitialSurvivalState();
  const valleyStep = stepSurvival(baseState, {
    dt: 0.1,
    biome: 'snow_mountains',
    inSafeZone: false,
    isMoving: false,
    isSprinting: false,
    isCrouching: false,
    altitudeMeters: 1900,
  });
  const peakStep = stepSurvival(baseState, {
    dt: 0.1,
    biome: 'snow_mountains',
    inSafeZone: false,
    isMoving: false,
    isSprinting: false,
    isCrouching: false,
    altitudeMeters: 2800,
  });
  assert.ok(peakStep.temperature < valleyStep.temperature);
});

test('computeRegionalCompletionBadge tracks unexplored, exploring, and mastered states for snow_mountains', () => {
  const emptyStory = {
    metTaslit: false,
    metAksel: false,
    metGuardian: false,
    metIdir: false,
    foundClues: [],
    visitedBiomes: [] as ('snow_mountains')[],
    openedDoors: [],
    discoveredShrines: [] as ('shrine_snow')[],
    litBraziers: [],
    openedChests: [],
    playedCinematics: [],
  };
  const basePuzzles = {
    solved: {
      village_hidden_door: false,
      forest_light_mirrors: false,
      valley_water_sluices: false,
      snow_sound_chimes: false,
      fog_beacon_runes: false,
      cave_tifinagh_lock: false,
      city_amanar_seal: false,
    },
    caveGateOpen: false,
  };
  const unexp = computeRegionalCompletionBadge('snow_mountains', emptyStory, basePuzzles);
  assert.equal(unexp.tier, 'unexplored');
  assert.equal(unexp.percent, 0);
  assert.equal(unexp.badgeTitle, 'إقليم مجهول');

  const partial = computeRegionalCompletionBadge(
    'snow_mountains',
    { ...emptyStory, visitedBiomes: ['snow_mountains'] },
    basePuzzles
  );
  assert.equal(partial.tier, 'exploring');
  assert.ok(partial.percent > 0 && partial.percent < 100);

  const mastered = computeRegionalCompletionBadge(
    'snow_mountains',
    {
      ...emptyStory,
      visitedBiomes: ['snow_mountains'],
      discoveredShrines: ['shrine_snow'],
      litBraziers: ['brazier_snow_ascent'],
    },
    { ...basePuzzles, solved: { ...basePuzzles.solved, snow_sound_chimes: true } }
  );
  assert.equal(mastered.tier, 'mastered');
  assert.equal(mastered.percent, 100);
  assert.equal(mastered.badgeTitle, 'قاهر قمم الثلج');
});

test('computeRegionalCompletionBadge awards distinct Arabic mastery badges across all seven Atlas biomes', () => {
  const allBiomes = [
    'village',
    'cedar_forest',
    'valley_waterfall',
    'snow_mountains',
    'fog_region',
    'underground_caves',
    'ancient_city',
  ] as const;
  const fullStory = {
    metTaslit: true,
    metAksel: true,
    metGuardian: true,
    metIdir: true,
    foundClues: [],
    visitedBiomes: [...allBiomes],
    openedDoors: [],
    discoveredShrines: ['shrine_cedar', 'shrine_waterfall', 'shrine_snow'] as (
      | 'shrine_cedar'
      | 'shrine_waterfall'
      | 'shrine_snow'
    )[],
    litBraziers: [
      'brazier_village_gate',
      'brazier_cedar_trail',
      'brazier_valley_bridge',
      'brazier_snow_ascent',
      'brazier_fog_watch',
    ],
    openedChests: [],
    playedCinematics: [],
  };
  const fullPuzzles = {
    solved: {
      village_hidden_door: true,
      forest_light_mirrors: true,
      valley_water_sluices: true,
      snow_sound_chimes: true,
      fog_beacon_runes: true,
      cave_tifinagh_lock: true,
      city_amanar_seal: true,
    },
    caveGateOpen: true,
  };
  const titles = new Set(
    allBiomes.map((b) => {
      const res = computeRegionalCompletionBadge(b, fullStory, fullPuzzles);
      assert.equal(res.tier, 'mastered');
      assert.equal(res.percent, 100);
      return res.badgeTitle;
    })
  );
  assert.equal(titles.size, 7);
});

test('computeWindCloakSway increases cloak pitch and flutter frequency under strong wind and sprinting', () => {
  const calm = computeWindCloakSway(0.1, 0, false, 1.2);
  const stormSprint = computeWindCloakSway(1.4, 5.5, true, 1.2);
  assert.ok(stormSprint.swayPitchX > calm.swayPitchX);
  assert.ok(stormSprint.flutterHz > calm.flutterHz);
  assert.ok(stormSprint.swayPitchX <= 0.42);
  assert.ok(Math.abs(stormSprint.swayRollZ) <= 0.26);
});

test('computeWindCloakSway sanitizes NaN and negative inputs safely', () => {
  const safe = computeWindCloakSway(Number.NaN, -5, false, Number.POSITIVE_INFINITY);
  assert.equal(safe.swayPitchX, 0);
  assert.equal(safe.swayRollZ, 0);
  assert.ok(Number.isFinite(safe.flutterHz));
});

test('computeAlpenglowRimTint activates rose-gold rim glow at dawn and dusk on Atlas snow peaks', () => {
  const duskPeak = computeAlpenglowRimTint(18.5, 2600, 0.95, 'snow_mountains');
  const dawnValley = computeAlpenglowRimTint(6.5, 1650, 0.95, 'village');
  assert.equal(duskPeak.active, true);
  assert.equal(dawnValley.active, true);
  assert.ok(duskPeak.intensityBoost > dawnValley.intensityBoost);
  assert.ok(duskPeak.r > duskPeak.g && duskPeak.g > duskPeak.b);
});

test('computeAlpenglowRimTint stays inactive underground, at midday/midnight, and in dense fog', () => {
  const cave = computeAlpenglowRimTint(18.5, 1800, 1.0, 'underground_caves');
  const city = computeAlpenglowRimTint(6.5, 1800, 1.0, 'ancient_city');
  const noon = computeAlpenglowRimTint(12.5, 2600, 1.0, 'snow_mountains');
  const fog = computeAlpenglowRimTint(18.5, 2600, 0.15, 'snow_mountains');
  assert.equal(cave.active, false);
  assert.equal(city.active, false);
  assert.equal(noon.active, false);
  assert.equal(fog.active, false);
});

test('computeAlpenglowRimTint sanitizes NaN time/altitude/visibility safely', () => {
  const badTime = computeAlpenglowRimTint(Number.NaN, 2400, 0.9, 'snow_mountains');
  assert.equal(badTime.active, false);
  assert.equal(badTime.intensityBoost, 0);
  const badAlt = computeAlpenglowRimTint(18.5, Number.NaN, Number.NaN, 'snow_mountains');
  assert.equal(badAlt.active, true);
  assert.ok(Number.isFinite(badAlt.intensityBoost));
});

test('computeCinematicDollyEase follows quintic smootherstep boundaries and dampens final segment', () => {
  const start = computeCinematicDollyEase(0, false, 1);
  const mid = computeCinematicDollyEase(0.5, false, 1);
  const endNormal = computeCinematicDollyEase(1, false, 1);
  const endFinal = computeCinematicDollyEase(1, true, 1);
  assert.equal(start.easeT, 0);
  assert.equal(mid.easeT, 0.5);
  assert.equal(endNormal.easeT, 1);
  assert.ok(endNormal.dollyPush > endFinal.dollyPush);
  assert.ok(mid.dramaticTiltRad > 0 && start.dramaticTiltRad === 0);
});

test('computeCinematicDollyEase scales tilt with drama weight and sanitizes NaN safely', () => {
  const calm = computeCinematicDollyEase(0.5, false, 0.5);
  const tense = computeCinematicDollyEase(0.5, false, 1.4);
  assert.ok(tense.dramaticTiltRad > calm.dramaticTiltRad);
  const safe = computeCinematicDollyEase(Number.NaN, false, Number.POSITIVE_INFINITY);
  assert.equal(safe.easeT, 0);
  assert.equal(safe.dollyPush, 0);
  assert.ok(Number.isFinite(safe.dramaticTiltRad));
});

test('computeTifinaghResonanceHint reports silence for zero matches and escalating hints for partial matches', () => {
  const zero = computeTifinaghResonanceHint([4, 4, 4, 4]);
  const two = computeTifinaghResonanceHint([0, 1, 4, 4]);
  const three = computeTifinaghResonanceHint([0, 1, 2, 4]);
  assert.equal(zero.matchedSlots, 0);
  assert.equal(zero.isSolved, false);
  assert.equal(two.matchedSlots, 2);
  assert.equal(three.matchedSlots, 3);
  assert.ok(three.toneHz > two.toneHz && two.toneHz > zero.toneHz);
  assert.notEqual(zero.hintText, three.hintText);
});

test('computeTifinaghResonanceHint recognizes full Amanar Tifinagh solution (0,1,2,3)', () => {
  const solved = computeTifinaghResonanceHint([0, 1, 2, 3]);
  assert.equal(solved.isSolved, true);
  assert.equal(solved.matchedSlots, 4);
  assert.equal(solved.resonanceRatio, 1);
  assert.equal(solved.toneHz, 528);
});

test('computeTifinaghResonanceHint sanitizes NaN, short arrays, and invalid slot values safely', () => {
  const bad = computeTifinaghResonanceHint([Number.NaN, 1, Number.POSITIVE_INFINITY]);
  assert.equal(bad.matchedSlots, 1);
  assert.equal(bad.isSolved, false);
  assert.ok(Number.isFinite(bad.resonanceRatio) && Number.isFinite(bad.toneHz));
});

test('computeMemoryBudgetLodBias preserves full range on healthy frames and trims under heavy load', () => {
  const healthy = computeMemoryBudgetLodBias(20, 16, 'high');
  const stressed = computeMemoryBudgetLodBias(90, 55, 'high');
  const lowPreset = computeMemoryBudgetLodBias(15, 16, 'low');
  assert.equal(healthy, 1);
  assert.ok(stressed < healthy && stressed >= 0.55);
  assert.ok(lowPreset <= 0.85);
});

test('computeMemoryBudgetLodBias sanitizes NaN and negative metrics safely', () => {
  const safe = computeMemoryBudgetLodBias(Number.NaN, Number.POSITIVE_INFINITY, 'medium');
  assert.ok(Number.isFinite(safe) && safe >= 0.55 && safe <= 0.94);
});

test('computeNearestSanctuaryBearing returns accurate Arabic compass direction and distance', () => {
  const toNorth = computeNearestSanctuaryBearing(0, 10, [{ name: 'موقد شمالي', x: 0, z: -10 }]);
  assert.equal(toNorth.name, 'موقد شمالي');
  assert.equal(toNorth.directionLabel, 'شمال');
  assert.equal(toNorth.distanceMeters, 20);
  assert.equal(toNorth.bearingDeg, 0);
});

test('computeNearestSanctuaryBearing prefers closer lit trail brazier over distant safe hearth', () => {
  const nearBrazier = computeNearestSanctuaryBearing(500, 500, [
    { name: 'موقد القمة المضاء', x: 510, z: 500 },
  ]);
  assert.equal(nearBrazier.name, 'موقد القمة المضاء');
  assert.equal(nearBrazier.directionLabel, 'شرق');
  assert.equal(nearBrazier.distanceMeters, 10);
});

test('computeNearestSanctuaryBearing sanitizes NaN player coordinates and malformed extra sanctuaries', () => {
  const safe = computeNearestSanctuaryBearing(Number.NaN, Number.POSITIVE_INFINITY, [
    { name: 'تالف', x: Number.NaN, z: 0 },
  ]);
  assert.ok(safe.name.length > 0);
  assert.ok(Number.isFinite(safe.distanceMeters) && Number.isFinite(safe.bearingDeg));
});

test('computeStreamSplashProfile returns zero on dry ground and scales spray with depth and sprint', () => {
  const dry = computeStreamSplashProfile(0, 1.0, false, 0.2);
  const walkShallow = computeStreamSplashProfile(0.25, 0.9, false, 0.3);
  const sprintDeep = computeStreamSplashProfile(0.75, 1.3, true, 0.8);
  assert.equal(dry.dropletCount, 0);
  assert.equal(dry.upwardVelocity, 0);
  assert.ok(sprintDeep.dropletCount > walkShallow.dropletCount);
  assert.ok(sprintDeep.upwardVelocity > walkShallow.upwardVelocity);
  assert.ok(sprintDeep.rippleRadius > walkShallow.rippleRadius);
});

test('computeStreamSplashProfile sanitizes NaN and negative water depths safely', () => {
  const neg = computeStreamSplashProfile(-0.5, Number.NaN, true, Number.POSITIVE_INFINITY);
  assert.equal(neg.dropletCount, 0);
  const safe = computeStreamSplashProfile(0.4, Number.NaN, false, Number.NaN);
  assert.ok(safe.dropletCount >= 2 && Number.isFinite(safe.foamOpacity));
});

test('computeMossCoverageBlend gives lush moss in waterfall/cedar biomes and zero on snow peaks', () => {
  const waterfall = computeMossCoverageBlend('valley_waterfall', 0.9, 2);
  const cedar = computeMossCoverageBlend('cedar_forest', 0.7, 3);
  const snow = computeMossCoverageBlend('snow_mountains', 0.9, 2);
  assert.ok(waterfall.mossFactor > cedar.mossFactor);
  assert.equal(waterfall.tintHex, 0x3f5e39);
  assert.equal(snow.mossFactor, 0);
  assert.equal(snow.roughnessDelta, 0);
});

test('computeMossCoverageBlend reduces moss at high elevations and vanishes above treeline', () => {
  const low = computeMossCoverageBlend('cedar_forest', 0.8, 2);
  const mid = computeMossCoverageBlend('cedar_forest', 0.8, 9);
  const peak = computeMossCoverageBlend('cedar_forest', 0.8, 16);
  assert.ok(low.mossFactor > mid.mossFactor);
  assert.equal(peak.mossFactor, 0);
});

test('computeMossCoverageBlend sanitizes NaN moisture and elevation safely', () => {
  const safe = computeMossCoverageBlend('valley_waterfall', Number.NaN, Number.POSITIVE_INFINITY);
  assert.ok(Number.isFinite(safe.mossFactor) && Number.isFinite(safe.roughnessDelta));
  assert.ok(safe.mossFactor >= 0 && safe.mossFactor <= 0.85);
});

test('computeInscriptionGlow awakens near obelisks and intensifies with lantern, amulet, and night', () => {
  const far = computeInscriptionGlow(25, true, true, 1.0, 1.0);
  const dayBare = computeInscriptionGlow(4, false, false, 0.0, 1.0);
  const nightAmulet = computeInscriptionGlow(4, true, true, 1.0, 1.0);
  assert.equal(far.active, false);
  assert.equal(far.emissiveIntensity, 0);
  assert.equal(dayBare.active, true);
  assert.ok(nightAmulet.emissiveIntensity > dayBare.emissiveIntensity);
  assert.ok(nightAmulet.pulseScale > 1.0);
});

test('computeInscriptionGlow extends detection range with amulet and sanitizes NaN/negative inputs', () => {
  const noAmuletMid = computeInscriptionGlow(16, true, false, 0.8, 0);
  const withAmuletMid = computeInscriptionGlow(16, true, true, 0.8, 0);
  assert.equal(noAmuletMid.active, false);
  assert.equal(withAmuletMid.active, true);
  const safe = computeInscriptionGlow(Number.NaN, true, true, Number.NaN, Number.POSITIVE_INFINITY);
  assert.equal(safe.active, false);
  assert.equal(safe.emissiveIntensity, 0);
});

test('computeWindChimeHarmony maps chime indices across the four-note Atlas pentatonic scale', () => {
  const notes = [0, 1, 2, 3].map((i) => computeWindChimeHarmony(0.6, 0.5, i).fundamentalHz);
  assert.deepEqual(notes, [392.0, 440.0, 523.25, 587.33]);
});

test('computeWindChimeHarmony increases sustain and gain with wind strength and solved progress', () => {
  const calmUnsolved = computeWindChimeHarmony(0.1, 0.0, 0);
  const galeSolved = computeWindChimeHarmony(1.5, 1.0, 0);
  assert.ok(galeSolved.sustainSeconds > calmUnsolved.sustainSeconds);
  assert.ok(galeSolved.gain > calmUnsolved.gain);
  assert.ok(galeSolved.overtoneHz > calmUnsolved.overtoneHz);
});

test('computeWindChimeHarmony sanitizes NaN and negative chime indices safely', () => {
  const negIdx = computeWindChimeHarmony(Number.NaN, Number.POSITIVE_INFINITY, -1);
  assert.equal(negIdx.fundamentalHz, 587.33);
  assert.ok(Number.isFinite(negIdx.sustainSeconds) && Number.isFinite(negIdx.gain));
});

test('computeLanternAvoidanceVector returns zero when light is off or creature is outside radius', () => {
  const off = computeLanternAvoidanceVector(2, 0, 0, 0, 10, false);
  const far = computeLanternAvoidanceVector(15, 0, 0, 0, 10, true);
  assert.equal(off.active, false);
  assert.equal(off.avoidWeight, 0);
  assert.equal(far.active, false);
  assert.equal(far.steerX, 0);
});

test('computeLanternAvoidanceVector steers creatures tangentially away from active lantern light', () => {
  const close = computeLanternAvoidanceVector(2, 0, 0, 0, 10, true);
  const edge = computeLanternAvoidanceVector(8, 0, 0, 0, 10, true);
  assert.equal(close.active, true);
  assert.ok(close.avoidWeight > edge.avoidWeight);
  assert.ok(close.steerX > 0 && close.steerZ !== 0);
});

test('computeLanternAvoidanceVector sanitizes NaN and zero-radius inputs safely', () => {
  const safe = computeLanternAvoidanceVector(Number.NaN, 0, 0, 0, 10, true);
  assert.equal(safe.active, false);
  const zeroRad = computeLanternAvoidanceVector(0, 0, 0, 0, 0, true);
  assert.equal(zeroRad.active, false);
});

test('computeSubterraneanFocusProfile deepens darkness in caves/ancient city and eases with lantern', () => {
  const caveDark = computeSubterraneanFocusProfile('underground_caves', 0, false);
  const caveLantern = computeSubterraneanFocusProfile('underground_caves', 0, true);
  const forest = computeSubterraneanFocusProfile('cedar_forest', 0, false);
  assert.equal(caveDark.active, true);
  assert.ok(caveDark.vignetteDarken > caveLantern.vignetteDarken);
  assert.ok(caveDark.bloomScale < 1.0);
  assert.equal(forest.active, false);
  assert.equal(forest.vignetteDarken, 0);
});

test('computeSubterraneanFocusProfile responds to Kasbah interior blend and sanitizes NaN', () => {
  const inside = computeSubterraneanFocusProfile('village', 1.0, false);
  assert.equal(inside.active, true);
  assert.ok(inside.vignetteDarken > 0 && inside.contrastBoost > 0);
  const safe = computeSubterraneanFocusProfile('village', Number.NaN, false);
  assert.equal(safe.active, false);
  assert.ok(Number.isFinite(safe.bloomScale));
});

test('computeAdaptiveShadowProfile scales shadow span and cadence by quality, FPS pressure, and fog', () => {
  const ultraClear = computeAdaptiveShadowProfile('ultra', 16, 1.0);
  const lowClear = computeAdaptiveShadowProfile('low', 16, 1.0);
  const stressedFog = computeAdaptiveShadowProfile('high', 44, 0.3);
  assert.ok(ultraClear.frustumHalfSpan > lowClear.frustumHalfSpan);
  assert.equal(ultraClear.updateEveryNFrames, 1);
  assert.equal(lowClear.updateEveryNFrames, 2);
  assert.equal(stressedFog.updateEveryNFrames, 3);
  assert.ok(stressedFog.frustumHalfSpan < ultraClear.frustumHalfSpan);
});

test('computeAdaptiveShadowProfile sanitizes NaN frame time and visibility safely', () => {
  const safe = computeAdaptiveShadowProfile('medium', Number.NaN, Number.POSITIVE_INFINITY);
  assert.ok(safe.frustumHalfSpan >= 18 && safe.frustumHalfSpan <= 68);
  assert.ok(Number.isFinite(safe.bias) && safe.updateEveryNFrames >= 1);
});

test('computeRemedySynergyBonus is neutral outdoors and boosts recovery inside safe zones', () => {
  const outdoor = computeRemedySynergyBonus(false, 31.5, 0.8);
  const hearth = computeRemedySynergyBonus(true, 31.5, 0.8);
  assert.equal(outdoor.active, false);
  assert.equal(outdoor.healMultiplier, 1.0);
  assert.equal(outdoor.dreadRelief, 0);
  assert.equal(hearth.active, true);
  assert.ok(hearth.healMultiplier > 1.2);
  assert.ok(hearth.warmthBonusC > 1.0);
  assert.ok(hearth.dreadRelief > 0.2);
});

test('useInventoryConsumable applies hearthside remedy synergy to thyme salve and spiced tea', () => {
  const inv = createInitialInventory();
  const coldSafe = { ...createInitialSurvivalState(), inSafeZone: true, health: 40, dread: 0.7, temperature: 32.0 };
  const salveRes = useInventoryConsumable(coldSafe, inv, 'item_thyme_salve');
  assert.ok(salveRes.survival.health > 78);
  assert.ok(salveRes.survival.dread < 0.7);
  const teaRes = useInventoryConsumable(coldSafe, inv, 'item_spiced_tea');
  assert.equal(teaRes.survival.temperature, 37.0);
  assert.ok(teaRes.survival.dread < 0.7);
});

test('computeRemedySynergyBonus sanitizes NaN temperature and dread safely', () => {
  const safe = computeRemedySynergyBonus(true, Number.NaN, Number.POSITIVE_INFINITY);
  assert.equal(safe.active, true);
  assert.ok(Number.isFinite(safe.healMultiplier) && Number.isFinite(safe.warmthBonusC) && Number.isFinite(safe.dreadRelief));
});

test('computeStoryClueCompletionRate deduplicates clues, ignores invalid IDs, and assigns Arabic ranks', () => {
  const baseStory = createInitialStoryFlags();
  const empty = computeStoryClueCompletionRate(baseStory);
  assert.equal(empty.foundCount, 0);
  assert.equal(empty.percent, 0);
  assert.equal(empty.isComplete, false);
  assert.equal(empty.rankTitle, 'باحث مبتدئ');

  const mid = computeStoryClueCompletionRate({
    ...baseStory,
    foundClues: [WORLD_CLUES[0].id, WORLD_CLUES[0].id, WORLD_CLUES[1].id, WORLD_CLUES[2].id, WORLD_CLUES[3].id, 'fake_id'],
  });
  assert.equal(mid.foundCount, 4);
  assert.equal(mid.rankTitle, 'مؤرّخ الدرب');
});

test('computeStoryClueCompletionRate awards full completion rank when all 10 world clues are found', () => {
  const full = computeStoryClueCompletionRate({
    ...createInitialStoryFlags(),
    foundClues: WORLD_CLUES.map((c) => c.id),
  });
  assert.equal(full.foundCount, WORLD_CLUES.length);
  assert.equal(full.percent, 100);
  assert.equal(full.isComplete, true);
  assert.equal(full.rankTitle, 'أمين حقيقة أمانار الكاملة');
});

test('computeSnowDriftDepth returns zero outside snow_mountains and slows movement on high snow passes', () => {
  const village = computeSnowDriftDepth(0, 24, 0.9, 1.2);
  const snowPass = computeSnowDriftDepth(-36, -44, 0.9, 1.2);
  assert.equal(village.depthMeters, 0);
  assert.equal(village.speedMultiplier, 1.0);
  assert.equal(village.isDeepDrift, false);
  assert.ok(snowPass.depthMeters > 0.1 && snowPass.depthMeters <= 0.65);
  assert.ok(snowPass.speedMultiplier < 1.0 && snowPass.speedMultiplier >= 0.72);
  assert.ok(snowPass.sinkOffsetY > 0);
});

test('computeSnowDriftDepth scales drift depth higher during heavy snowfall and strong wind', () => {
  const calmSnow = computeSnowDriftDepth(-40, -50, 0.0, 0.0);
  const blizzard = computeSnowDriftDepth(-40, -50, 1.0, 1.4);
  assert.ok(blizzard.depthMeters > calmSnow.depthMeters);
  assert.ok(blizzard.speedMultiplier < calmSnow.speedMultiplier);
});

test('computeSnowDriftDepth sanitizes NaN coordinates and weather parameters safely', () => {
  const badCoords = computeSnowDriftDepth(Number.NaN, Number.POSITIVE_INFINITY, 0.8, 0.8);
  assert.equal(badCoords.depthMeters, 0);
  const badWeather = computeSnowDriftDepth(-40, -50, Number.NaN, Number.NaN);
  assert.ok(Number.isFinite(badWeather.depthMeters) && Number.isFinite(badWeather.speedMultiplier));
});

test('computeFootprintSinkOffset sinks Ayyur boots in deep Atlas snow drifts and stays firm indoors or airborne', () => {
  const drift = computeSnowDriftDepth(-40, -50, 0.9, 1.1);
  const snowSink = computeFootprintSinkOffset(drift.depthMeters, 0.2, 'snow_mountains', true, 3.8, 0);
  const airborne = computeFootprintSinkOffset(drift.depthMeters, 0.2, 'snow_mountains', false, 3.8, 0);
  const indoors = computeFootprintSinkOffset(drift.depthMeters, 0.2, 'snow_mountains', true, 3.8, 0.9);
  assert.equal(snowSink.surfaceType, 'snow');
  assert.ok(snowSink.sinkOffsetY > 0.04 && snowSink.sinkOffsetY <= 0.18);
  assert.ok(snowSink.strideDragFactor >= 0.78 && snowSink.strideDragFactor < 1);
  assert.equal(airborne.sinkOffsetY, 0);
  assert.equal(airborne.surfaceType, 'firm');
  assert.equal(indoors.sinkOffsetY, 0);
  assert.equal(indoors.surfaceType, 'firm');
});

test('computeFootprintSinkOffset detects wet mud on rain-soaked village/forest trails and stays firm in caves', () => {
  const mud = computeFootprintSinkOffset(0, 0.9, 'cedar_forest', true, 4.2, 0);
  const dry = computeFootprintSinkOffset(0, 0.1, 'cedar_forest', true, 4.2, 0);
  const cave = computeFootprintSinkOffset(0, 0.95, 'underground_caves', true, 4.2, 0);
  assert.equal(mud.surfaceType, 'mud');
  assert.ok(mud.sinkOffsetY > 0.02 && mud.sinkOffsetY <= 0.065);
  assert.ok(mud.strideDragFactor >= 0.88 && mud.strideDragFactor < 1);
  assert.equal(dry.surfaceType, 'firm');
  assert.equal(dry.sinkOffsetY, 0);
  assert.equal(cave.surfaceType, 'firm');
  assert.equal(cave.sinkOffsetY, 0);
});

test('computeFootprintSinkOffset sanitizes NaN and extreme inputs safely', () => {
  const safe = computeFootprintSinkOffset(Number.NaN, Number.POSITIVE_INFINITY, 'snow_mountains', true, Number.NaN, Number.NaN);
  assert.ok(Number.isFinite(safe.sinkOffsetY) && safe.sinkOffsetY >= 0);
  assert.ok(Number.isFinite(safe.strideDragFactor) && safe.strideDragFactor > 0 && safe.strideDragFactor <= 1);
});

test('computeBrazierFlickerColor oscillates smoothly between ember-orange and golden-flame hues', () => {
  const samples = Array.from({ length: 12 }, (_, i) => computeBrazierFlickerColor(i * 0.25, 0.6, 2));
  const minG = Math.min(...samples.map((s) => s.g));
  const maxG = Math.max(...samples.map((s) => s.g));
  assert.ok(maxG - minG > 0.12, 'Brazier flicker should span ember-orange to golden-flame green channel');
  for (const s of samples) {
    assert.ok(s.r >= 0.92 && s.r <= 1.0);
    assert.ok(s.g >= 0.36 && s.g <= 0.72);
    assert.ok(s.b >= 0.09 && s.b <= 0.26);
    assert.ok(s.intensityScale >= 0.82 && s.intensityScale <= 1.18);
    assert.ok(s.emberBlend >= 0 && s.emberBlend <= 1);
  }
});

test('computeBrazierFlickerColor sanitizes NaN elapsed time, wind, and phase seed', () => {
  const safe = computeBrazierFlickerColor(Number.NaN, Number.POSITIVE_INFINITY, Number.NaN);
  assert.ok(Number.isFinite(safe.r) && Number.isFinite(safe.g) && Number.isFinite(safe.b));
  assert.ok(safe.intensityScale >= 0.82 && safe.intensityScale <= 1.18);
  assert.ok(safe.emberBlend >= 0 && safe.emberBlend <= 1);
});

test('computeCameraShakeEnvelope returns inactive zero envelope below threshold and scales quadratically with trauma', () => {
  const calm = computeCameraShakeEnvelope(0.005, 1.2);
  const mild = computeCameraShakeEnvelope(0.35, 1.2);
  const heavy = computeCameraShakeEnvelope(0.9, 1.2);
  assert.equal(calm.active, false);
  assert.equal(calm.offsetX, 0);
  assert.equal(calm.offsetY, 0);
  assert.equal(calm.rollRad, 0);
  assert.equal(mild.active, true);
  assert.equal(heavy.active, true);
  const mildMag = Math.hypot(mild.offsetX, mild.offsetY);
  const heavyMag = Math.hypot(heavy.offsetX, heavy.offsetY);
  assert.ok(heavyMag > mildMag * 3, 'Trauma-squared envelope should grow much stronger at high trauma');
  assert.ok(Math.abs(heavy.rollRad) <= 0.038);
});

test('computeCameraShakeEnvelope sanitizes NaN and out-of-range inputs safely', () => {
  const nanTrauma = computeCameraShakeEnvelope(Number.NaN, 2.0);
  assert.equal(nanTrauma.active, false);
  const nanTime = computeCameraShakeEnvelope(0.8, Number.NaN, Number.POSITIVE_INFINITY);
  assert.equal(nanTime.active, true);
  assert.ok(Number.isFinite(nanTime.offsetX) && Number.isFinite(nanTime.offsetY) && Number.isFinite(nanTime.rollRad));
});

test('computeMirrorBeamAlignmentScore awards 100% and full glow when all 3 mirrors match MIRROR_SOLUTION', () => {
  const solved = computeMirrorBeamAlignmentScore([...MIRROR_SOLUTION]);
  assert.equal(solved.solved, true);
  assert.equal(solved.alignedCount, 3);
  assert.equal(solved.scorePercent, 100);
  assert.equal(solved.crystalGlow, 1);
  assert.ok(solved.statusLabel.includes('اشتعل'));
});

test('computeMirrorBeamAlignmentScore scores partial alignment and 90-degree proximity higher than opposite directions', () => {
  const opposite = MIRROR_SOLUTION.map((d) => (d + 2) % 4);
  const nearTwo = [MIRROR_SOLUTION[0], MIRROR_SOLUTION[1], (MIRROR_SOLUTION[2] + 1) % 4];
  const oppRes = computeMirrorBeamAlignmentScore(opposite);
  const nearRes = computeMirrorBeamAlignmentScore(nearTwo);
  assert.equal(oppRes.alignedCount, 0);
  assert.equal(oppRes.scorePercent, 0);
  assert.equal(nearRes.alignedCount, 2);
  assert.equal(nearRes.solved, false);
  assert.ok(nearRes.scorePercent > 75 && nearRes.scorePercent < 100);
  assert.ok(nearRes.crystalGlow > oppRes.crystalGlow);
});

test('computeMirrorBeamAlignmentScore handles negative wrap-around, NaN, and short arrays safely', () => {
  const wrapped = computeMirrorBeamAlignmentScore(MIRROR_SOLUTION.map((d) => d - 4));
  assert.equal(wrapped.solved, true);
  const bad = computeMirrorBeamAlignmentScore([Number.NaN]);
  assert.equal(bad.solved, false);
  assert.equal(bad.alignedCount, 0);
  assert.ok(Number.isFinite(bad.crystalGlow) && bad.scorePercent === 0);
});

test('computeCreatureHeartbeatMix accelerates BPM and whisperMix as a creature approaches and silences in safe zones', () => {
  const safe = computeCreatureHeartbeatMix(4, 0.9, true);
  const far = computeCreatureHeartbeatMix(45, 0.05, false);
  const close = computeCreatureHeartbeatMix(5, 0.75, false);
  assert.equal(safe.active, false);
  assert.equal(safe.heartbeatGain, 0);
  assert.equal(far.active, false);
  assert.equal(close.active, true);
  assert.ok(close.bpm >= 120 && close.bpm <= 148);
  assert.ok(close.heartbeatGain > 0.75);
  assert.ok(close.whisperMix > 0.5);
});

test('computeCreatureHeartbeatMix sanitizes NaN distance and dread safely', () => {
  const safe = computeCreatureHeartbeatMix(Number.NaN, Number.POSITIVE_INFINITY, false);
  assert.ok(Number.isFinite(safe.bpm) && safe.bpm >= 62 && safe.bpm <= 148);
  assert.ok(Number.isFinite(safe.heartbeatGain) && safe.heartbeatGain >= 0 && safe.heartbeatGain <= 1);
  assert.ok(Number.isFinite(safe.whisperMix) && safe.whisperMix >= 0 && safe.whisperMix <= 1);
});

test('computeWaterfallMistDensity thickens opacity and spread during windy rainstorms', () => {
  const calmDay = computeWaterfallMistDensity(0.15, 0.0, 12.0);
  const stormDay = computeWaterfallMistDensity(1.5, 0.9, 12.0);
  assert.ok(stormDay.opacityScale > calmDay.opacityScale);
  assert.ok(stormDay.spreadScale > calmDay.spreadScale);
  assert.ok(stormDay.driftSpeed > calmDay.driftSpeed);
  assert.ok(calmDay.sunlitGlint > stormDay.sunlitGlint);
});

test('computeWaterfallMistDensity lowers sunlit glint at night compared to midday', () => {
  const noon = computeWaterfallMistDensity(0.3, 0, 12.0);
  const midnight = computeWaterfallMistDensity(0.3, 0, 23.0);
  assert.ok(noon.sunlitGlint > midnight.sunlitGlint * 2);
});

test('computeWaterfallMistDensity sanitizes NaN wind, rain, and time-of-day safely', () => {
  const safe = computeWaterfallMistDensity(Number.NaN, Number.POSITIVE_INFINITY, Number.NaN);
  assert.ok(safe.opacityScale >= 0.55 && safe.opacityScale <= 1.45);
  assert.ok(safe.spreadScale >= 0.85 && safe.spreadScale <= 1.4);
  assert.ok(safe.sunlitGlint >= 0.18 && safe.sunlitGlint <= 1.0);
  assert.ok(safe.driftSpeed >= 0.4 && safe.driftSpeed <= 1.15);
});

test('computeCaveBioluminescence stays inactive outdoors and glows inside underground_caves and ancient_city', () => {
  const village = computeCaveBioluminescence('village', 4, 0.5, 1.0);
  const caveFar = computeCaveBioluminescence('underground_caves', 28, 0, 1.0);
  const caveNear = computeCaveBioluminescence('underground_caves', 4, 0, 1.0);
  const cityPulse = computeCaveBioluminescence('ancient_city', 6, 0.9, 1.0);
  assert.equal(village.active, false);
  assert.equal(village.emissiveIntensity, 0);
  assert.equal(caveFar.active, true);
  assert.ok(caveNear.emissiveIntensity > caveFar.emissiveIntensity);
  assert.ok(cityPulse.emissiveIntensity > caveNear.emissiveIntensity);
  assert.equal(cityPulse.tintHex, 0x6ef3d6);
});

test('computeCaveBioluminescence sanitizes NaN distance, pulseFlash, and elapsed time', () => {
  const safe = computeCaveBioluminescence('underground_caves', Number.NaN, Number.POSITIVE_INFINITY, Number.NaN);
  assert.equal(safe.active, true);
  assert.ok(safe.emissiveIntensity >= 0.08 && safe.emissiveIntensity <= 1.65);
  assert.ok(Number.isFinite(safe.pulseWave));
});

test('computeSnowFootprintDecay erases snow tracks much faster during heavy blizzards than calm frost', () => {
  const calm = computeSnowFootprintDecay('snow', 0, 0.1, 0);
  const blizzard = computeSnowFootprintDecay('snow', 0.95, 1.6, 0.2);
  assert.ok(calm.lifetimeSeconds > 10);
  assert.ok(blizzard.lifetimeSeconds < calm.lifetimeSeconds * 0.6);
  assert.ok(blizzard.fadeRateMultiplier > calm.fadeRateMultiplier * 1.8);
});

test('computeSnowFootprintDecay preserves wet mud tracks longer with stronger contrast than dry dirt', () => {
  const dry = computeSnowFootprintDecay('dirt', 0, 0.2, 0.0);
  const muddy = computeSnowFootprintDecay('dirt', 0, 0.2, 0.9);
  assert.ok(muddy.lifetimeSeconds > dry.lifetimeSeconds);
  assert.ok(muddy.initialOpacityBoost > dry.initialOpacityBoost);
});

test('computeSnowFootprintDecay sanitizes NaN weather inputs safely across surfaces', () => {
  const safeSnow = computeSnowFootprintDecay('snow', Number.NaN, Number.POSITIVE_INFINITY, Number.NaN);
  const safeStone = computeSnowFootprintDecay('stone', Number.NaN, Number.NaN, Number.NaN);
  assert.ok(safeSnow.lifetimeSeconds >= 3.6 && safeSnow.lifetimeSeconds <= 15.0);
  assert.equal(safeStone.lifetimeSeconds, 3.8);
  assert.equal(safeStone.fadeRateMultiplier, 1.0);
});

test('computeAmbushStalkPace creeps slowly in fog/cover and surges into pounce within 7.5m', () => {
  const creep = computeAmbushStalkPace(14, 0.35, false, 'fog_shadow');
  const openStalk = computeAmbushStalkPace(18, 0.9, true, 'fog_shadow');
  const pounce = computeAmbushStalkPace(4.2, 0.4, true, 'fog_shadow');
  assert.equal(creep.phase, 'creep');
  assert.ok(creep.speedMultiplier >= 0.38 && creep.speedMultiplier < 0.76);
  assert.ok(creep.whisperThreatBoost > openStalk.whisperThreatBoost);
  assert.equal(openStalk.phase, 'stalk');
  assert.equal(openStalk.speedMultiplier, 1.0);
  assert.equal(pounce.phase, 'pounce');
  assert.ok(pounce.speedMultiplier > 1.15 && pounce.speedMultiplier <= 1.32);
});

test('computeAmbushStalkPace sanitizes NaN distance and fog visibility safely', () => {
  const safe = computeAmbushStalkPace(Number.NaN, Number.POSITIVE_INFINITY, false);
  assert.equal(safe.phase, 'stalk');
  assert.ok(Number.isFinite(safe.speedMultiplier) && Number.isFinite(safe.whisperThreatBoost));
});

test('computeBiomeTransitionPreloadRadius expands LOD radius near biome borders and stays idle well inside a biome', () => {
  const interior = computeBiomeTransitionPreloadRadius(0.05, 5.0, 16.6);
  const borderWalk = computeBiomeTransitionPreloadRadius(0.75, 3.2, 16.6);
  const borderSprint = computeBiomeTransitionPreloadRadius(0.9, 6.5, 16.6);
  assert.equal(interior.active, false);
  assert.equal(interior.preloadRadiusBoost, 1.0);
  assert.equal(borderWalk.active, true);
  assert.ok(borderWalk.preloadRadiusBoost > 1.08 && borderWalk.preloadRadiusBoost <= 1.28);
  assert.ok(borderSprint.preloadRadiusBoost > borderWalk.preloadRadiusBoost);
  assert.ok(borderSprint.extraGraceFrames >= 2);
});

test('computeBiomeTransitionPreloadRadius backs off under heavy frame-time pressure (> 36ms)', () => {
  const smooth = computeBiomeTransitionPreloadRadius(0.85, 6.0, 16.6);
  const stressed = computeBiomeTransitionPreloadRadius(0.85, 6.0, 42.0);
  assert.equal(smooth.active, true);
  assert.equal(stressed.active, false);
  assert.equal(stressed.preloadRadiusBoost, 1.0);
  assert.equal(stressed.extraGraceFrames, 0);
});

test('computeBiomeTransitionPreloadRadius sanitizes NaN inputs safely', () => {
  const safe = computeBiomeTransitionPreloadRadius(Number.NaN, Number.POSITIVE_INFINITY, Number.NaN);
  assert.equal(safe.active, false);
  assert.equal(safe.preloadRadiusBoost, 1.0);
  assert.equal(safe.extraGraceFrames, 0);
});

test('computeLightningAfterimageGrade triggers crisp flash outdoors, attenuates indoors, and silences underground', () => {
  const outdoor = computeLightningAfterimageGrade(0.9, 0, 'snow_mountains');
  const indoor = computeLightningAfterimageGrade(0.9, 1.0, 'village');
  const cave = computeLightningAfterimageGrade(0.9, 0, 'underground_caves');
  assert.equal(outdoor.active, true);
  assert.ok(outdoor.exposureLift > indoor.exposureLift * 3);
  assert.ok(outdoor.bloomSurge > 0.35 && outdoor.bloomSurge <= 0.55);
  assert.equal(cave.active, false);
  assert.equal(cave.exposureLift, 0);
});

test('computeLightningAfterimageGrade sanitizes NaN and sub-threshold flash values safely', () => {
  const low = computeLightningAfterimageGrade(0.01, 0, 'cedar_forest');
  const nanVal = computeLightningAfterimageGrade(Number.NaN, Number.POSITIVE_INFINITY, 'cedar_forest');
  assert.equal(low.active, false);
  assert.equal(nanVal.active, false);
  assert.equal(nanVal.bloomSurge, 0);
});

test('computeExpeditionReadinessBanner marks full 100% readiness when seals, battery, warmth, and amulet are met', () => {
  const ready = computeExpeditionReadinessBanner({
    batteryRaw: 85,
    temperatureRaw: 36.6,
    outerSealsCountRaw: 3,
    amuletEquipped: true,
  });
  assert.equal(ready.score, 100);
  assert.equal(ready.readyForCaves, true);
  assert.equal(ready.level, 'ready');
  assert.equal(ready.missingHint, null);
});

test('computeExpeditionReadinessBanner returns caution without amulet and low when seals or battery are missing', () => {
  const noAmulet = computeExpeditionReadinessBanner({
    batteryRaw: 60,
    temperatureRaw: 36.0,
    outerSealsCountRaw: 2,
    amuletEquipped: false,
  });
  const lowPrep = computeExpeditionReadinessBanner({
    batteryRaw: 15,
    temperatureRaw: 32.0,
    outerSealsCountRaw: 1,
    amuletEquipped: false,
  });
  assert.equal(noAmulet.level, 'caution');
  assert.equal(noAmulet.readyForCaves, true);
  assert.ok(noAmulet.missingHint && noAmulet.missingHint.includes('التميمة'));
  assert.equal(lowPrep.level, 'low');
  assert.equal(lowPrep.readyForCaves, false);
  assert.ok(lowPrep.score < 50);
  assert.ok(lowPrep.missingHint && lowPrep.missingHint.includes('ختمَان'));
});

test('computeExpeditionReadinessBanner sanitizes NaN and out-of-range survival parameters safely', () => {
  const safe = computeExpeditionReadinessBanner({
    batteryRaw: Number.NaN,
    temperatureRaw: Number.POSITIVE_INFINITY,
    outerSealsCountRaw: -5,
    amuletEquipped: false,
  });
  assert.ok(Number.isFinite(safe.score) && safe.score >= 0 && safe.score <= 100);
  assert.equal(safe.readyForCaves, false);
});

test('computeWindChillFactor amplifies heat loss in snow_mountains blizzards and stays neutral in safe zones or indoors', () => {
  const safe = computeWindChillFactor('snow_mountains', 1.8, 1.0, true, 0);
  const indoor = computeWindChillFactor('snow_mountains', 1.8, 1.0, false, 0.85);
  const blizzard = computeWindChillFactor('snow_mountains', 1.6, 0.9, false, 0);
  const village = computeWindChillFactor('village', 0.4, 0.0, false, 0);
  assert.equal(safe.chillMultiplier, 1.0);
  assert.equal(safe.apparentDropC, 0);
  assert.equal(indoor.chillMultiplier, 1.0);
  assert.ok(blizzard.chillMultiplier >= 1.5 && blizzard.chillMultiplier <= 1.85);
  assert.ok(blizzard.apparentDropC > 5.0);
  assert.equal(blizzard.severityLabel, 'زمهرير عاصف');
  assert.ok(blizzard.chillMultiplier > village.chillMultiplier);
});

test('computeWindChillFactor sanitizes NaN wind, snow, and indoor blend safely', () => {
  const safe = computeWindChillFactor('snow_mountains', Number.NaN, Number.POSITIVE_INFINITY, false, Number.NaN);
  assert.ok(safe.chillMultiplier >= 1.0 && safe.chillMultiplier <= 1.85);
  assert.ok(Number.isFinite(safe.apparentDropC) && safe.apparentDropC >= 0);
});

test('computeDynamicResolutionScale steps down under heavy frame pressure and recovers when smooth', () => {
  const steady = computeDynamicResolutionScale(1.0, 16.6, 'high', false);
  const heavy = computeDynamicResolutionScale(1.0, 32.0, 'high', false);
  const recover = computeDynamicResolutionScale(0.84, 12.0, 'high', false);
  assert.equal(steady.scale, 1.0);
  assert.equal(steady.shouldResize, false);
  assert.equal(steady.tier, 'native');
  assert.ok(heavy.scale < 1.0 && heavy.scale >= 0.72);
  assert.equal(heavy.shouldResize, true);
  assert.ok(recover.scale > 0.84 && recover.shouldResize === true);
});

test('computeDynamicResolutionScale enforces low-quality cap and mobile frame target cleanly', () => {
  const lowCap = computeDynamicResolutionScale(1.0, 12.0, 'low', false);
  const mobileOk = computeDynamicResolutionScale(0.92, 23.0, 'medium', true);
  assert.equal(lowCap.scale, 0.88);
  assert.equal(lowCap.tier, 'balanced');
  assert.equal(mobileOk.shouldResize, false);
});

test('computeDynamicResolutionScale sanitizes NaN scale and negative frame time safely', () => {
  const safe = computeDynamicResolutionScale(Number.NaN, -10, 'medium', false);
  assert.ok(safe.scale >= 0.72 && safe.scale <= 1.0);
  assert.ok(typeof safe.shouldResize === 'boolean');
});

test('computeCliffEdgeWarning returns safe for zero direction and bounded metrics on terrain probes', () => {
  const idle = computeCliffEdgeWarning(0, 0, 0, 0, 2.4);
  const flat = computeCliffEdgeWarning(0, 0, 1, 0, 2.4);
  assert.equal(idle.dropMeters, 0);
  assert.equal(idle.isNearCliff, false);
  assert.equal(idle.severity, 'safe');
  assert.equal(idle.warningLabel, '');
  assert.ok(flat.dropMeters >= 0 && Number.isFinite(flat.dropMeters));
  assert.ok(flat.dangerIntensity >= 0 && flat.dangerIntensity <= 1);
});

test('computeCliffEdgeWarning sanitizes NaN coordinates, direction, and probe distance safely', () => {
  const safe = computeCliffEdgeWarning(Number.NaN, Number.POSITIVE_INFINITY, 1, Number.NaN, -5);
  assert.ok(Number.isFinite(safe.dropMeters) && safe.dropMeters >= 0);
  assert.ok(safe.dangerIntensity >= 0 && safe.dangerIntensity <= 1);
  assert.ok(safe.severity === 'safe' || safe.severity === 'caution' || safe.severity === 'critical');
});

test('computeLanternArmStabilization stays neutral when lantern is off and stabilizes during sprint and jump', () => {
  const off = computeLanternArmStabilization(6.0, 5.0, 25, false, 1.2);
  const walk = computeLanternArmStabilization(2.0, 0, 0, true, 1.0);
  const sprintJump = computeLanternArmStabilization(6.5, 6.0, 18, true, 1.0);
  assert.equal(off.pitchOffsetRad, 0);
  assert.equal(off.rollOffsetRad, 0);
  assert.equal(off.bobDampFactor, 1.0);
  assert.equal(off.stabilityScore, 1.0);
  assert.ok(sprintJump.bobDampFactor < walk.bobDampFactor);
  assert.ok(sprintJump.stabilityScore < walk.stabilityScore);
  assert.ok(sprintJump.bobDampFactor >= 0.42 && sprintJump.bobDampFactor <= 0.92);
});

test('computeLanternArmStabilization counter-pitches uphill vs downhill slopes cleanly', () => {
  const uphill = computeLanternArmStabilization(2.5, 0, 30, true, 0.5);
  const downhill = computeLanternArmStabilization(2.5, 0, -30, true, 0.5);
  assert.ok(uphill.pitchOffsetRad < 0);
  assert.ok(downhill.pitchOffsetRad > 0);
  assert.ok(Math.abs(uphill.rollOffsetRad) <= 0.22);
});

test('computeLanternArmStabilization sanitizes NaN velocity, slope, and time safely', () => {
  const safe = computeLanternArmStabilization(Number.NaN, Number.POSITIVE_INFINITY, Number.NaN, true, Number.NaN);
  assert.ok(Number.isFinite(safe.pitchOffsetRad) && Math.abs(safe.pitchOffsetRad) <= 0.35);
  assert.ok(Number.isFinite(safe.rollOffsetRad) && Math.abs(safe.rollOffsetRad) <= 0.22);
  assert.ok(safe.bobDampFactor >= 0.42 && safe.bobDampFactor <= 0.92);
  assert.ok(safe.stabilityScore >= 0.35 && safe.stabilityScore <= 1.0);
});

test('computeSoundDecoyDistraction pulls nearby creatures toward loud decoys and ignores out-of-range sounds', () => {
  const near = computeSoundDecoyDistraction(9, 0.85, 0.15, 'cave_dweller');
  const far = computeSoundDecoyDistraction(60, 0.85, 0.1, 'cave_dweller');
  assert.equal(near.isDistracted, true);
  assert.ok(near.durationSec >= 3.5 && near.durationSec <= 11.5);
  assert.ok(near.priorityScore >= 0.22 && near.priorityScore <= 1);
  assert.equal(far.isDistracted, false);
  assert.equal(far.durationSec, 0);
});

test('computeSoundDecoyDistraction resists weak decoys during high-alert chase and sanitizes NaN safely', () => {
  const chaseWeak = computeSoundDecoyDistraction(10, 0.4, 0.92, 'fog_shadow');
  const safe = computeSoundDecoyDistraction(Number.NaN, Number.POSITIVE_INFINITY, Number.NaN, 'fog_shadow');
  assert.equal(chaseWeak.isDistracted, false);
  assert.equal(safe.isDistracted, false);
  assert.ok(Number.isFinite(safe.investigationRadius) && safe.investigationRadius >= 10);
});

test('computeCaveReverbMix boosts wet echo and decay deep inside underground_caves and ancient_city', () => {
  const shallow = computeCaveReverbMix('underground_caves', 5, 0.3, 0);
  const deep = computeCaveReverbMix('underground_caves', 50, 0.9, 0);
  const ruins = computeCaveReverbMix('ancient_city', 28, 0.7, 0);
  assert.equal(deep.isSubterranean, true);
  assert.equal(ruins.isSubterranean, true);
  assert.ok(deep.wetMix > shallow.wetMix && deep.wetMix <= 0.78);
  assert.ok(deep.decaySec > shallow.decaySec && deep.decaySec <= 4.8);
  assert.ok(deep.lowPassHz < shallow.lowPassHz);
});

test('computeCaveReverbMix stays crisp outdoors and adds moderate stone reverb indoors', () => {
  const outdoor = computeCaveReverbMix('cedar_forest', 0, 0.5, 0);
  const indoor = computeCaveReverbMix('village', 0, 0.5, 0.85);
  assert.equal(outdoor.isSubterranean, false);
  assert.equal(outdoor.wetMix, 0.08);
  assert.equal(outdoor.dryMix, 1.0);
  assert.ok(indoor.wetMix > outdoor.wetMix && indoor.decaySec > outdoor.decaySec);
});

test('computeCaveReverbMix sanitizes NaN depth, openness, and indoor blend safely', () => {
  const safe = computeCaveReverbMix('underground_caves', Number.NaN, Number.POSITIVE_INFINITY, Number.NaN);
  assert.ok(safe.wetMix >= 0.08 && safe.wetMix <= 0.78);
  assert.ok(safe.decaySec >= 0.6 && safe.decaySec <= 4.8);
  assert.ok(safe.lowPassHz >= 1800 && safe.lowPassHz <= 6500);
});

test('computeMoonlightShadowShift peaks at midnight with high elevation and stretches shadows near moonrise', () => {
  const day = computeMoonlightShadowShift(12, 0.1);
  const moonrise = computeMoonlightShadowShift(19.5, 0.1);
  const midnight = computeMoonlightShadowShift(0, 0.1);
  assert.equal(day.isMoonlit, false);
  assert.equal(day.elevationDeg, 0);
  assert.equal(midnight.isMoonlit, true);
  assert.ok(midnight.elevationDeg > moonrise.elevationDeg);
  assert.ok(moonrise.shadowStretch > midnight.shadowStretch);
  assert.ok(midnight.tintB > midnight.tintR);
});

test('computeMoonlightShadowShift attenuates under heavy cloud cover and sanitizes NaN safely', () => {
  const overcast = computeMoonlightShadowShift(0, 0.98);
  const safe = computeMoonlightShadowShift(Number.NaN, Number.POSITIVE_INFINITY);
  assert.equal(overcast.isMoonlit, false);
  assert.ok(Number.isFinite(safe.elevationDeg) && safe.elevationDeg >= 0);
  assert.ok(safe.shadowStretch >= 1.0 && safe.shadowStretch <= 2.6);
});

test('computeRuinsDustMoteDrift boosts sparkle opacity and density in lit ruins vs open outdoors', () => {
  const outdoor = computeRuinsDustMoteDrift(1.0, 0.5, 1.0, false);
  const dimRuins = computeRuinsDustMoteDrift(0.15, 0.2, 1.0, true);
  const litRuins = computeRuinsDustMoteDrift(1.1, 0.8, 1.0, true);
  assert.ok(litRuins.sparkleOpacity > dimRuins.sparkleOpacity);
  assert.ok(litRuins.sparkleOpacity > outdoor.sparkleOpacity);
  assert.ok(litRuins.driftSpeed > dimRuins.driftSpeed);
  assert.ok(litRuins.densityScale > outdoor.densityScale);
});

test('computeRuinsDustMoteDrift keeps buoyancy and opacity within safe visual bounds across time', () => {
  const t0 = computeRuinsDustMoteDrift(0.8, 0.4, 0, true);
  const t1 = computeRuinsDustMoteDrift(0.8, 0.4, 2.4, true);
  assert.ok(t0.buoyancyY >= -0.12 && t0.buoyancyY <= 0.24);
  assert.ok(t1.buoyancyY >= -0.12 && t1.buoyancyY <= 0.24);
  assert.ok(t0.sparkleOpacity >= 0.12 && t0.sparkleOpacity <= 0.92);
});

test('computeRuinsDustMoteDrift sanitizes NaN light, draft wind, and elapsed time safely', () => {
  const safe = computeRuinsDustMoteDrift(Number.NaN, Number.POSITIVE_INFINITY, Number.NaN, true);
  assert.ok(safe.driftSpeed >= 0.15 && safe.driftSpeed <= 1.25);
  assert.ok(safe.sparkleOpacity >= 0.12 && safe.sparkleOpacity <= 0.92);
  assert.ok(safe.densityScale >= 0.45 && safe.densityScale <= 1.4);
});

test('computeBossIntroFraming sweeps dramatic pitch, FOV, and vignette across reveal progress', () => {
  const start = computeBossIntroFraming(0, 4.2, 0.8);
  const apex = computeBossIntroFraming(0.5, 4.2, 0.8);
  assert.ok(apex.cameraDistanceMeters < start.cameraDistanceMeters);
  assert.ok(apex.pitchUpDeg > start.pitchUpDeg);
  assert.ok(apex.fovDeg < start.fovDeg);
  assert.ok(apex.vignetteBoost > start.vignetteBoost && apex.vignetteBoost <= 0.45);
});

test('computeBossIntroFraming scales upward tilt with boss height and sanitizes NaN safely', () => {
  const shortBoss = computeBossIntroFraming(0.5, 2.5, 0.5);
  const tallBoss = computeBossIntroFraming(0.5, 7.5, 0.5);
  const safe = computeBossIntroFraming(Number.NaN, Number.POSITIVE_INFINITY, Number.NaN);
  assert.ok(tallBoss.pitchUpDeg > shortBoss.pitchUpDeg);
  assert.ok(safe.cameraDistanceMeters >= 4.2 && safe.cameraDistanceMeters <= 11.5);
  assert.ok(safe.fovDeg >= 46 && safe.fovDeg <= 64);
});

test('computeAncientDialHarmonic detects solved concentric rings with wrap-around 355 vs 2 degrees', () => {
  const solved = computeAncientDialHarmonic([355, 92, 184], [2, 90, 180], 12);
  assert.equal(solved.isSolved, true);
  assert.equal(solved.alignedRings, 3);
  assert.equal(solved.proximityRatio, 1);
  assert.equal(solved.harmonicGain, 1);
  assert.equal(solved.hintLabel, 'تطابق القرص الأمازيغي — انفتح الختم!');
});

test('computeAncientDialHarmonic increases harmonicGain and ringGlow as rings approach target alignment', () => {
  const far = computeAncientDialHarmonic([180, 270, 0], [0, 90, 180], 10);
  const close = computeAncientDialHarmonic([15, 85, 172], [0, 90, 180], 10);
  assert.equal(far.isSolved, false);
  assert.ok(close.proximityRatio > far.proximityRatio);
  assert.ok(close.harmonicGain > far.harmonicGain);
  assert.ok(close.ringGlow > far.ringGlow);
});

test('computeAncientDialHarmonic handles empty arrays, NaN angles, and invalid tolerance safely', () => {
  const empty = computeAncientDialHarmonic([], [], -10);
  const bad = computeAncientDialHarmonic([Number.NaN, 90], [0, Number.POSITIVE_INFINITY], Number.NaN);
  assert.equal(empty.isSolved, false);
  assert.equal(empty.totalRings, 0);
  assert.equal(bad.isSolved, false);
  assert.ok(bad.harmonicGain >= 0.08 && bad.harmonicGain <= 1);
});

test('computeFrostRimRoughness lowers roughness and boosts frostSheen in freezing snowstorms vs warm dry rock', () => {
  const warmDry = computeFrostRimRoughness(0.82, 0, 18, 0);
  const freezingStorm = computeFrostRimRoughness(0.82, 0.9, -10, 0.4);
  assert.equal(warmDry.isFrosted, false);
  assert.equal(warmDry.frostSheen, 0);
  assert.equal(warmDry.roughness, 0.82);
  assert.equal(freezingStorm.isFrosted, true);
  assert.ok(freezingStorm.frostSheen > 0.5 && freezingStorm.frostSheen <= 0.85);
  assert.ok(freezingStorm.roughness < warmDry.roughness);
  assert.equal(freezingStorm.rimTintHex, 0xd8ecff);
});

test('computeFrostRimRoughness sanitizes NaN roughness, snow, temperature, and wetness safely', () => {
  const safe = computeFrostRimRoughness(Number.NaN, Number.POSITIVE_INFINITY, Number.NaN, Number.NaN);
  assert.ok(safe.roughness >= 0.18 && safe.roughness <= 0.96);
  assert.ok(safe.frostSheen >= 0 && safe.frostSheen <= 0.85);
});

test('computeSplashRippleProfile scales ring radius and spray count with landing speed in shallow water', () => {
  const walk = computeSplashRippleProfile(1.8, 0.2, true);
  const jumpLand = computeSplashRippleProfile(8.0, 0.2, true);
  assert.equal(walk.active, true);
  assert.equal(jumpLand.active, true);
  assert.ok(jumpLand.ringRadiusMeters > walk.ringRadiusMeters && jumpLand.ringRadiusMeters <= 1.35);
  assert.ok(jumpLand.sprayCount > walk.sprayCount && jumpLand.sprayCount <= 12);
  assert.ok(jumpLand.ringDurationSec > walk.ringDurationSec);
});

test('computeSplashRippleProfile stays inactive on dry ground and activates on wet rain-soaked paths', () => {
  const dry = computeSplashRippleProfile(5.0, 0.15, false);
  const wet = computeSplashRippleProfile(5.0, 0.85, false);
  assert.equal(dry.active, false);
  assert.equal(dry.sprayCount, 0);
  assert.equal(wet.active, true);
  assert.ok(wet.ringRadiusMeters >= 0.28 && wet.rippleOpacity >= 0.18);
});

test('computeSplashRippleProfile sanitizes NaN landing speed and wetness safely', () => {
  const safe = computeSplashRippleProfile(Number.NaN, Number.POSITIVE_INFINITY, true);
  assert.equal(safe.active, true);
  assert.ok(safe.ringRadiusMeters >= 0.28 && safe.ringRadiusMeters <= 1.35);
  assert.ok(safe.sprayCount >= 2 && safe.sprayCount <= 12);
});

test('computePropCullDistance trims foliage and rock draw distances under dense fog and low quality', () => {
  const clearHigh = computePropCullDistance(0.05, 'high', 'cedar_forest', 16.6);
  const foggyHigh = computePropCullDistance(0.9, 'high', 'fog_region', 16.6);
  const lowClear = computePropCullDistance(0.05, 'low', 'cedar_forest', 16.6);
  assert.ok(foggyHigh.foliageCullMeters < clearHigh.foliageCullMeters);
  assert.ok(foggyHigh.rockCullMeters < clearHigh.rockCullMeters);
  assert.ok(lowClear.foliageCullMeters < clearHigh.foliageCullMeters);
  assert.ok(foggyHigh.fogTrimRatio >= 0.55 && foggyHigh.fogTrimRatio < 1.0);
});

test('computePropCullDistance scales up on ultra quality in clear air and sanitizes NaN safely', () => {
  const ultra = computePropCullDistance(0, 'ultra', 'snow_mountains', 14);
  const safe = computePropCullDistance(Number.NaN, 'medium', 'village', -5);
  assert.ok(ultra.foliageCullMeters >= 110 && ultra.rockCullMeters >= 140);
  assert.ok(safe.foliageCullMeters >= 26 && safe.foliageCullMeters <= 125);
  assert.ok(safe.shadowFadeMeters >= 18 && safe.shadowFadeMeters <= 85);
});

test('computeFrostVignetteOverlay stays off in safe zones or warm states and intensifies under hypothermia', () => {
  const safeZone = computeFrostVignetteOverlay(10, 1.0, true);
  const warm = computeFrostVignetteOverlay(70, 0.8, false);
  const freezing = computeFrostVignetteOverlay(12, 0.5, false);
  assert.equal(safeZone.active, false);
  assert.equal(warm.active, false);
  assert.equal(freezing.active, true);
  assert.ok(freezing.frostIntensity > 0.4 && freezing.frostIntensity <= 0.85);
  assert.ok(freezing.desaturationShift > 0.15 && freezing.desaturationShift <= 0.38);
});

test('computeFrostVignetteOverlay amplifies crystal edge spread during heavy snowstorms', () => {
  const calmCold = computeFrostVignetteOverlay(20, 0.0, false);
  const stormCold = computeFrostVignetteOverlay(20, 1.0, false);
  assert.ok(stormCold.crystalEdgeSpread > calmCold.crystalEdgeSpread);
  assert.ok(stormCold.frostIntensity > calmCold.frostIntensity);
});

test('computeFrostVignetteOverlay sanitizes NaN warmth and snow intensity safely', () => {
  const safe = computeFrostVignetteOverlay(Number.NaN, Number.POSITIVE_INFINITY, false);
  assert.equal(safe.active, false);
  assert.equal(safe.frostIntensity, 0);
});

test('computeObjectiveCompassBearing reports ahead, right, left, behind, and arrival cleanly', () => {
  const ahead = computeObjectiveCompassBearing(0, 0, 0, 0, -30);
  const right = computeObjectiveCompassBearing(0, 0, 0, 25, 0);
  const left = computeObjectiveCompassBearing(0, 0, 0, -25, 0);
  const behind = computeObjectiveCompassBearing(0, 0, 0, 0, 25);
  const arrived = computeObjectiveCompassBearing(10, 10, 0, 12, 11);
  assert.equal(ahead.directionLabel, 'أمامك مباشرة');
  assert.equal(right.directionLabel, 'إلى يمينك');
  assert.equal(left.directionLabel, 'إلى يسارك');
  assert.equal(behind.directionLabel, 'خلفك');
  assert.equal(arrived.isArrived, true);
  assert.equal(arrived.directionLabel, 'وصلت إلى الموقع');
});

test('computeObjectiveCompassBearing sanitizes NaN coordinates and yaw safely', () => {
  const safe = computeObjectiveCompassBearing(Number.NaN, Number.POSITIVE_INFINITY, Number.NaN, 10, -10);
  assert.ok(Number.isFinite(safe.distanceMeters) && safe.distanceMeters >= 0);
  assert.ok(safe.relativeBearingDeg >= -180 && safe.relativeBearingDeg <= 180);
});

test('computeCampfireWarmthRecovery restores warmth and stamina near lit hearths and stops when unlit or far', () => {
  const unlit = computeCampfireWarmthRecovery(2.0, false, 0);
  const far = computeCampfireWarmthRecovery(14.0, true, 0);
  const close = computeCampfireWarmthRecovery(1.5, true, 0);
  assert.equal(unlit.inWarmAura, false);
  assert.equal(unlit.warmthPerSec, 0);
  assert.equal(far.inWarmAura, false);
  assert.equal(close.inWarmAura, true);
  assert.ok(close.warmthPerSec > 5.0 && close.warmthPerSec <= 8.5);
  assert.ok(close.staminaBonusPerSec > 3.5 && close.staminaBonusPerSec <= 6.0);
  assert.equal(close.statusLabel, 'دفء الموقد المشتعل');
});

test('computeCampfireWarmthRecovery attenuates warmth recovery slightly during intense blizzards', () => {
  const calm = computeCampfireWarmthRecovery(2.5, true, 0);
  const blizzard = computeCampfireWarmthRecovery(2.5, true, 1.0);
  assert.ok(blizzard.warmthPerSec < calm.warmthPerSec);
  assert.ok(blizzard.warmthPerSec >= 0.4);
});

test('computeCampfireWarmthRecovery sanitizes NaN distance and blizzard intensity safely', () => {
  const safeFar = computeCampfireWarmthRecovery(Number.NaN, true, Number.POSITIVE_INFINITY);
  const safeNear = computeCampfireWarmthRecovery(2.0, true, Number.NaN);
  assert.equal(safeFar.inWarmAura, false);
  assert.equal(safeNear.inWarmAura, true);
  assert.ok(Number.isFinite(safeNear.warmthPerSec) && safeNear.warmthPerSec > 0);
});

test('computeAvalancheZoneRisk stays safe outside snow_mountains or on gentle slopes and triggers on steep snowpack under impulse', () => {
  const forest = computeAvalancheZoneRisk('cedar_forest', 45, 0.5, 0.9);
  const gentle = computeAvalancheZoneRisk('snow_mountains', 18, 0.5, 0.9);
  const danger = computeAvalancheZoneRisk('snow_mountains', 38, 0.45, 0.25);
  const triggered = computeAvalancheZoneRisk('snow_mountains', 48, 0.6, 0.95);
  assert.equal(forest.isDangerZone, false);
  assert.equal(gentle.isDangerZone, false);
  assert.equal(danger.isDangerZone, true);
  assert.equal(danger.isTriggered, false);
  assert.equal(triggered.isTriggered, true);
  assert.equal(triggered.warningLabel, 'انهيار ثلجي وشيك!');
});

test('computeAvalancheZoneRisk sanitizes NaN slope, snow depth, and noise impulse safely', () => {
  const safe = computeAvalancheZoneRisk('snow_mountains', Number.NaN, Number.POSITIVE_INFINITY, Number.NaN);
  assert.equal(safe.isDangerZone, false);
  assert.equal(safe.riskScore, 0);
});

test('computeKasbahTorchSync stays unlit at noon, lights in staggered dusk wave, and stays fully lit at midnight', () => {
  const noon = computeKasbahTorchSync(12, 0, 8);
  const duskFirst = computeKasbahTorchSync(17.9, 0, 8);
  const duskLast = computeKasbahTorchSync(17.9, 7, 8);
  const midnight = computeKasbahTorchSync(0, 4, 8);
  assert.equal(noon.isLit, false);
  assert.equal(noon.phaseLabel, 'نهار');
  assert.equal(duskFirst.isLit, true);
  assert.equal(duskLast.isLit, false);
  assert.equal(midnight.isLit, true);
  assert.equal(midnight.warmIntensity, 1.0);
  assert.equal(midnight.phaseLabel, 'مشتعل ليلاً');
});

test('computeKasbahTorchSync staggers ignition delay monotonically across torch indices', () => {
  const t0 = computeKasbahTorchSync(18.0, 0, 8);
  const t3 = computeKasbahTorchSync(18.0, 3, 8);
  const t7 = computeKasbahTorchSync(18.0, 7, 8);
  assert.ok(t0.ignitionDelayHours < t3.ignitionDelayHours);
  assert.ok(t3.ignitionDelayHours < t7.ignitionDelayHours);
});

test('computeKasbahTorchSync sanitizes NaN time, negative index, and zero total torches safely', () => {
  const safe = computeKasbahTorchSync(Number.NaN, -5, 0);
  assert.equal(safe.isLit, false);
  assert.equal(safe.ignitionDelayHours, 0);
});

test('computeBlizzardHowlPitch raises pitch and filter resonance on high windy ridges', () => {
  const calmValley = computeBlizzardHowlPitch(0.3, 4, 0);
  const highRidge = computeBlizzardHowlPitch(1.6, 65, 0);
  assert.equal(highRidge.isMuffled, false);
  assert.ok(highRidge.baseFreqHz > calmValley.baseFreqHz && highRidge.baseFreqHz <= 520);
  assert.ok(highRidge.filterQ > calmValley.filterQ && highRidge.filterQ <= 8.5);
  assert.ok(highRidge.howlGain > calmValley.howlGain && highRidge.howlGain <= 0.85);
});

test('computeBlizzardHowlPitch muffles frequency and gain indoors and sanitizes NaN safely', () => {
  const outdoor = computeBlizzardHowlPitch(1.2, 40, 0);
  const indoor = computeBlizzardHowlPitch(1.2, 40, 0.9);
  const safe = computeBlizzardHowlPitch(Number.NaN, Number.POSITIVE_INFINITY, Number.NaN);
  assert.equal(indoor.isMuffled, true);
  assert.ok(indoor.baseFreqHz < outdoor.baseFreqHz);
  assert.ok(indoor.howlGain < outdoor.howlGain);
  assert.equal(safe.howlGain, 0);
  assert.ok(safe.baseFreqHz >= 140 && safe.baseFreqHz <= 520);
});

test('computeParticleBudgetScale scales snow, rain, and ember caps across graphics presets', () => {
  const low = computeParticleBudgetScale('low', 16.6, false);
  const high = computeParticleBudgetScale('high', 16.6, false);
  const ultra = computeParticleBudgetScale('ultra', 16.6, false);
  assert.ok(low.snowMax < high.snowMax && high.snowMax < ultra.snowMax);
  assert.ok(low.rainMax < ultra.rainMax);
  assert.ok(low.emberMax < ultra.emberMax);
  assert.equal(ultra.scaleFactor, 1.0);
});

test('computeParticleBudgetScale throttles particle counts under heavy frame-time pressure and on mobile', () => {
  const smooth = computeParticleBudgetScale('high', 16.0, false);
  const heavy = computeParticleBudgetScale('high', 38.0, false);
  const mobile = computeParticleBudgetScale('high', 16.0, true);
  assert.ok(heavy.snowMax < smooth.snowMax);
  assert.ok(mobile.snowMax < smooth.snowMax);
  assert.ok(heavy.scaleFactor >= 0.35 && heavy.scaleFactor <= 1.0);
});

test('computeParticleBudgetScale sanitizes NaN and negative frame times safely', () => {
  const safe = computeParticleBudgetScale('medium', Number.NaN, false);
  const neg = computeParticleBudgetScale('medium', -20, false);
  assert.equal(safe.scaleFactor, neg.scaleFactor);
  assert.ok(safe.snowMax >= 120 && safe.snowMax <= 900);
});

test('computeTerritoryPatrolSpeed slows creatures during Amanar pulse stun recovery and accelerates in deep darkness', () => {
  const stunned = computeTerritoryPatrolSpeed(0.9, 0.8, 3.0);
  const daylight = computeTerritoryPatrolSpeed(0.1, 0.0, 0);
  const midnightDread = computeTerritoryPatrolSpeed(0.95, 0.85, 0);
  assert.equal(stunned.mode, 'recovering');
  assert.ok(stunned.speedMultiplier < daylight.speedMultiplier);
  assert.equal(midnightDread.mode, 'aggressive_patrol');
  assert.ok(midnightDread.speedMultiplier > daylight.speedMultiplier && midnightDread.speedMultiplier <= 1.35);
  assert.ok(midnightDread.alertnessBias > daylight.alertnessBias);
});

test('computeTerritoryPatrolSpeed sanitizes NaN darkness, dread, and stun recovery safely', () => {
  const safe = computeTerritoryPatrolSpeed(Number.NaN, Number.POSITIVE_INFINITY, Number.NaN);
  assert.ok(safe.speedMultiplier >= 0.45 && safe.speedMultiplier <= 1.35);
  assert.ok(safe.alertnessBias >= 0.4 && safe.alertnessBias <= 1.45);
});

test('computeBreathVaporProfile stays off in warm weather or indoors and activates in freezing peaks', () => {
  const warm = computeBreathVaporProfile(18, 0.5, 0);
  const indoor = computeBreathVaporProfile(-6, 0.3, 0.9);
  const cold = computeBreathVaporProfile(-8, 0.8, 0);
  assert.equal(warm.active, false);
  assert.equal(indoor.active, false);
  assert.equal(cold.active, true);
  assert.ok(cold.puffOpacity >= 0.12 && cold.puffOpacity <= 0.78);
});

test('computeBreathVaporProfile accelerates breathing cadence and puff scale under sprint exhaustion', () => {
  const rested = computeBreathVaporProfile(-5, 1.0, 0);
  const exhausted = computeBreathVaporProfile(-5, 0.1, 0);
  assert.ok(exhausted.cadenceSec < rested.cadenceSec && exhausted.cadenceSec >= 1.05);
  assert.ok(exhausted.puffScale > rested.puffScale && exhausted.puffScale <= 1.35);
});

test('computeBreathVaporProfile sanitizes NaN temperature, stamina, and indoor blend safely', () => {
  const safe = computeBreathVaporProfile(Number.NaN, Number.POSITIVE_INFINITY, Number.NaN);
  assert.equal(safe.active, false);
  assert.equal(safe.puffOpacity, 0);
});

test('computeCampfireBounceFill provides strong warm amber fill near hearths and fades to zero beyond 14m', () => {
  const close = computeCampfireBounceFill(2.0, 1.2, 0.5);
  const mid = computeCampfireBounceFill(8.0, 1.2, 0.5);
  const far = computeCampfireBounceFill(16.0, 1.2, 0.5);
  assert.equal(close.active, true);
  assert.ok(close.fillIntensity > mid.fillIntensity && close.fillIntensity <= 1.15);
  assert.ok(close.tintR > close.tintG && close.tintG > close.tintB);
  assert.equal(far.active, false);
  assert.equal(far.fillIntensity, 0);
});

test('computeCampfireBounceFill sanitizes NaN distance, intensity, and elapsed time safely', () => {
  const safe = computeCampfireBounceFill(Number.NaN, Number.POSITIVE_INFINITY, Number.NaN);
  assert.equal(safe.active, false);
  assert.equal(safe.fillIntensity, 0);
});

test('computeRuneSequenceHintProgress tracks partial matches, completion, and ascending chime pitch', () => {
  const target = ['ⵣ', 'ⴰ', 'ⵎ', 'ⵏ'];
  const partial = computeRuneSequenceHintProgress(['ⵣ', 'ⴰ'], target);
  const done = computeRuneSequenceHintProgress(['ⵣ', 'ⴰ', 'ⵎ', 'ⵏ'], target);
  assert.equal(partial.matchedCount, 2);
  assert.equal(partial.hasMismatch, false);
  assert.equal(partial.isComplete, false);
  assert.equal(done.isComplete, true);
  assert.equal(done.progressRatio, 1);
  assert.ok(done.chimePitchHz > partial.chimePitchHz);
  assert.equal(done.hintLabel, 'اكتمل نقش تيفيناغ — انفتح الباب!');
});

test('computeRuneSequenceHintProgress flags mismatch cleanly when an entered rune diverges', () => {
  const res = computeRuneSequenceHintProgress(['ⵣ', 'ⵔ'], ['ⵣ', 'ⴰ', 'ⵎ']);
  assert.equal(res.hasMismatch, true);
  assert.equal(res.isComplete, false);
  assert.equal(res.matchedCount, 1);
  assert.equal(res.chimePitchHz, 195);
  assert.equal(res.hintLabel, 'رمز غير متطابق — أعد المحاولة');
});

test('computeRuneSequenceHintProgress handles empty arrays and invalid entries safely', () => {
  const empty = computeRuneSequenceHintProgress([], []);
  const blank = computeRuneSequenceHintProgress(['', '   '], ['ⵣ', 'ⴰ']);
  assert.equal(empty.totalLength, 0);
  assert.equal(empty.isComplete, false);
  assert.equal(blank.matchedCount, 0);
  assert.equal(blank.hasMismatch, false);
});

test('computeWetMossEmissiveTint deepens saturation and lowers roughness on rain-soaked emerald moss', () => {
  const dayWet = computeWetMossEmissiveTint(0.85, 0.9, 0.1);
  const nightWet = computeWetMossEmissiveTint(0.85, 0.9, 0.9);
  assert.equal(dayWet.active, true);
  assert.ok(dayWet.saturationBoost > 0.25 && dayWet.saturationBoost <= 0.45);
  assert.ok(dayWet.sheenRoughness < 0.65 && dayWet.sheenRoughness >= 0.34);
  assert.ok(nightWet.emissiveStrength > dayWet.emissiveStrength && nightWet.emissiveStrength <= 0.28);
  assert.equal(nightWet.tintHex, 0x3a9464);
});

test('computeWetMossEmissiveTint stays inactive on dry bare rock and sanitizes NaN safely', () => {
  const dry = computeWetMossEmissiveTint(0.05, 0.8, 0.5);
  const safe = computeWetMossEmissiveTint(Number.NaN, Number.POSITIVE_INFINITY, Number.NaN);
  assert.equal(dry.active, false);
  assert.equal(dry.saturationBoost, 0);
  assert.equal(safe.active, false);
});

test('computeSanctuaryArrivalPan peaks wide-angle FOV and letterbox mid-pan and settles cleanly at completion', () => {
  const start = computeSanctuaryArrivalPan(0, 4.0);
  const mid = computeSanctuaryArrivalPan(2.0, 4.0);
  const end = computeSanctuaryArrivalPan(4.0, 4.0);
  assert.equal(start.active, false);
  assert.equal(mid.active, true);
  assert.ok(mid.fovBoostDeg > 5.5 && mid.fovBoostDeg <= 6.5);
  assert.ok(mid.elevationLiftM > 1.1 && mid.elevationLiftM <= 1.35);
  assert.ok(mid.letterboxAlpha > 0.6 && mid.letterboxAlpha <= 0.72);
  assert.equal(end.active, false);
  assert.equal(end.letterboxAlpha, 0);
});

test('computeSanctuaryArrivalPan sweeps yaw smoothly from left to right across the sanctuary vista', () => {
  const early = computeSanctuaryArrivalPan(0.8, 4.0);
  const late = computeSanctuaryArrivalPan(3.2, 4.0);
  assert.ok(early.yawSweepDeg < 0);
  assert.ok(late.yawSweepDeg > 0);
  assert.ok(late.yawSweepDeg > early.yawSweepDeg);
});

test('computeSanctuaryArrivalPan sanitizes NaN elapsed time and invalid duration safely', () => {
  const safe = computeSanctuaryArrivalPan(Number.NaN, -2);
  assert.equal(safe.active, false);
  assert.equal(safe.fovBoostDeg, 0);
});

test('computeCreatureEyeGlowPulse intensifies to crimson rapid pulse when chasing close to Ayyur', () => {
  const idle = computeCreatureEyeGlowPulse(0.1, 32, 0.5, false);
  const stalking = computeCreatureEyeGlowPulse(0.65, 14, 0.5, false);
  const chasing = computeCreatureEyeGlowPulse(0.95, 6, 0.5, true);
  assert.equal(idle.eyeTintHex, 0x6ee7d8);
  assert.equal(idle.isHuntingGlow, false);
  assert.equal(stalking.eyeTintHex, 0xffaa2b);
  assert.equal(stalking.isHuntingGlow, true);
  assert.equal(chasing.eyeTintHex, 0xff3b2f);
  assert.ok(chasing.pulseHz > stalking.pulseHz && chasing.pulseHz <= 4.2);
  assert.ok(chasing.emissiveIntensity > idle.emissiveIntensity && chasing.emissiveIntensity <= 2.4);
});

test('computeCreatureEyeGlowPulse sanitizes NaN alertness, distance, and elapsed time safely', () => {
  const safe = computeCreatureEyeGlowPulse(Number.NaN, Number.POSITIVE_INFINITY, Number.NaN, false);
  assert.ok(safe.emissiveIntensity >= 0.25 && safe.emissiveIntensity <= 2.4);
  assert.ok(safe.pulseHz >= 0.8 && safe.pulseHz <= 4.2);
});

test('computeMudSplatDragProfile activates sticky drag and mud droplets on wet muddy paths', () => {
  const walkMud = computeMudSplatDragProfile(0.85, true, 2.0);
  const sprintMud = computeMudSplatDragProfile(0.85, true, 6.2);
  assert.equal(walkMud.active, true);
  assert.ok(walkMud.speedDragMult >= 0.76 && walkMud.speedDragMult < 0.96);
  assert.ok(sprintMud.splatScale > walkMud.splatScale && sprintMud.splatScale <= 1.35);
  assert.ok(sprintMud.mudDroplets >= walkMud.mudDroplets && sprintMud.mudDroplets <= 10);
});

test('computeMudSplatDragProfile stays inactive on dry paths or non-muddy stone surfaces', () => {
  const dry = computeMudSplatDragProfile(0.15, true, 5.0);
  const stone = computeMudSplatDragProfile(0.95, false, 5.0);
  assert.equal(dry.active, false);
  assert.equal(dry.speedDragMult, 1.0);
  assert.equal(stone.active, false);
  assert.equal(stone.mudDroplets, 0);
});

test('computeMudSplatDragProfile sanitizes NaN wetness and speed safely', () => {
  const safe = computeMudSplatDragProfile(Number.NaN, true, Number.POSITIVE_INFINITY);
  assert.equal(safe.active, false);
  assert.equal(safe.speedDragMult, 1.0);
});

test('computeShadowCascadeBudget scales cascades and map size across presets and throttles on frame spikes', () => {
  const low = computeShadowCascadeBudget('low', 16.0, false);
  const ultra = computeShadowCascadeBudget('ultra', 16.0, false);
  const spiked = computeShadowCascadeBudget('ultra', 34.0, false);
  assert.equal(low.cascades, 1);
  assert.equal(low.mapSize, 512);
  assert.equal(ultra.cascades, 3);
  assert.equal(ultra.mapSize, 2048);
  assert.equal(ultra.throttled, false);
  assert.equal(spiked.throttled, true);
  assert.ok(spiked.cascades < ultra.cascades);
  assert.ok(spiked.mapSize < ultra.mapSize);
});

test('computeShadowCascadeBudget respects mobile budget and sanitizes NaN frame times safely', () => {
  const mobileUltra = computeShadowCascadeBudget('ultra', 16.0, true);
  const safe = computeShadowCascadeBudget('high', Number.NaN, false);
  assert.equal(mobileUltra.cascades, 2);
  assert.equal(safe.throttled, false);
  assert.ok(safe.mapSize === 2048);
});

test('computeDreadHeartbeatVignette stays off in safe zones or low dread and pulses under high terror', () => {
  const safeZone = computeDreadHeartbeatVignette(0.95, 0.2, true);
  const calm = computeDreadHeartbeatVignette(0.15, 0.2, false);
  const terror = computeDreadHeartbeatVignette(0.9, 0.14, false);
  assert.equal(safeZone.active, false);
  assert.equal(calm.active, false);
  assert.equal(terror.active, true);
  assert.ok(terror.vignetteAlpha > 0.3 && terror.vignetteAlpha <= 0.78);
  assert.ok(terror.crimsonMix > 0.4 && terror.crimsonMix <= 0.85);
});

test('computeDreadHeartbeatVignette accelerates BPM and crimson mix as dread approaches maximum', () => {
  const mid = computeDreadHeartbeatVignette(0.45, 0.1, false);
  const peak = computeDreadHeartbeatVignette(1.0, 0.1, false);
  assert.ok(peak.beatBpm > mid.beatBpm && peak.beatBpm <= 148);
  assert.ok(peak.crimsonMix > mid.crimsonMix);
});

test('computeDreadHeartbeatVignette sanitizes NaN dread and elapsed time safely', () => {
  const safe = computeDreadHeartbeatVignette(Number.NaN, Number.POSITIVE_INFINITY, false);
  assert.equal(safe.active, false);
  assert.equal(safe.vignetteAlpha, 0);
  assert.equal(safe.beatBpm, 62);
});

test('computeWaterfallRoarAttenuation attenuates gain with distance and drops lowpass behind waterfall curtain', () => {
  const close = computeWaterfallRoarAttenuation(4, false, 55);
  const mid = computeWaterfallRoarAttenuation(28, false, 55);
  const behind = computeWaterfallRoarAttenuation(4, true, 55);
  assert.equal(close.audible, true);
  assert.ok(close.roarGain > mid.roarGain && close.roarGain <= 0.92);
  assert.equal(behind.isBehindCurtain, true);
  assert.ok(behind.lowpassHz < close.lowpassHz && behind.lowpassHz <= 950);
  assert.ok(behind.rumbleGain > close.rumbleGain);
});

test('computeWaterfallRoarAttenuation returns silent beyond hearing range and sanitizes NaN safely', () => {
  const far = computeWaterfallRoarAttenuation(80, false, 55);
  const safe = computeWaterfallRoarAttenuation(Number.NaN, true, -10);
  assert.equal(far.audible, false);
  assert.equal(far.roarGain, 0);
  assert.equal(safe.audible, false);
  assert.equal(safe.roarGain, 0);
});

test('computeBiomeDiscoveryReward awards XP and Arabic discovery banner on first entry into a biome', () => {
  const res = computeBiomeDiscoveryReward('cedar_forest', ['village']);
  assert.equal(res.isNewDiscovery, true);
  assert.equal(res.xpBonus, 150);
  assert.equal(res.discoveredCount, 2);
  assert.equal(res.totalBiomes, 7);
  assert.equal(res.isAllExplored, false);
  assert.ok(res.bannerTitle.includes('غابة الأرز المظلمة'));
});

test('computeBiomeDiscoveryReward returns zero XP on revisit and awards completion bonus at 7/7 biomes', () => {
  const revisit = computeBiomeDiscoveryReward('village', ['village', 'cedar_forest']);
  const finalBiome = computeBiomeDiscoveryReward('ancient_city', [
    'village',
    'cedar_forest',
    'fog_region',
    'ancient_ruins',
    'snow_mountains',
    'underground_caves',
  ]);
  assert.equal(revisit.isNewDiscovery, false);
  assert.equal(revisit.xpBonus, 0);
  assert.equal(finalBiome.isAllExplored, true);
  assert.equal(finalBiome.explorationPct, 100);
  assert.equal(finalBiome.xpBonus, 550);
  assert.ok(finalBiome.bannerTitle.includes('جميع أقاليم الأطلس السبعة'));
});

test('computeBiomeDiscoveryReward ignores duplicate or unknown biome IDs safely', () => {
  const unknown = computeBiomeDiscoveryReward('mars_crater', ['village', 'village', 'unknown_zone']);
  assert.equal(unknown.isNewDiscovery, false);
  assert.equal(unknown.discoveredCount, 1);
  assert.equal(unknown.xpBonus, 0);
});

test('computeStaminaExhaustionRecovery slows recovery when exhausted in deep snow and boosts it near a hearth', () => {
  const snowExhausted = computeStaminaExhaustionRecovery(8, false, true);
  const normal = computeStaminaExhaustionRecovery(60, false, false);
  const hearth = computeStaminaExhaustionRecovery(40, true, false);
  assert.equal(snowExhausted.isExhausted, true);
  assert.ok(snowExhausted.regenPerSec < normal.regenPerSec);
  assert.ok(snowExhausted.resumeDelaySec > normal.resumeDelaySec);
  assert.ok(hearth.regenPerSec > normal.regenPerSec && hearth.regenPerSec <= 28);
  assert.ok(hearth.resumeDelaySec < normal.resumeDelaySec);
  assert.equal(hearth.statusLabel, 'استراحة دافئة قرب الموقد');
});

test('computeStaminaExhaustionRecovery sanitizes NaN and out-of-range stamina percentages safely', () => {
  const safe = computeStaminaExhaustionRecovery(Number.NaN, false, false);
  const neg = computeStaminaExhaustionRecovery(-40, false, false);
  assert.equal(safe.isExhausted, false);
  assert.equal(neg.isExhausted, true);
  assert.ok(safe.regenPerSec >= 6.5 && safe.regenPerSec <= 28);
});

test('computeStreamCrossingDepth peaks depth, current push, and slip risk at the channel center', () => {
  const center = computeStreamCrossingDepth(0, 4.0, 0);
  const edge = computeStreamCrossingDepth(3.2, 4.0, 0);
  assert.equal(center.inStream, true);
  assert.ok(center.depthMeters > edge.depthMeters);
  assert.ok(center.currentPushN > edge.currentPushN);
  assert.ok(center.wadeSpeedMult < edge.wadeSpeedMult);
  assert.ok(center.slipRisk > edge.slipRisk);
});

test('computeStreamCrossingDepth increases depth and current push during storm runoff and clears outside banks', () => {
  const dryFlow = computeStreamCrossingDepth(0.5, 4.0, 0);
  const stormFlow = computeStreamCrossingDepth(0.5, 4.0, 0.9);
  const bank = computeStreamCrossingDepth(10.0, 4.0, 0.5);
  assert.ok(stormFlow.depthMeters > dryFlow.depthMeters && stormFlow.depthMeters <= 1.35);
  assert.ok(stormFlow.currentPushN > dryFlow.currentPushN && stormFlow.currentPushN <= 42);
  assert.equal(bank.inStream, false);
  assert.equal(bank.depthMeters, 0);
  assert.equal(bank.wadeSpeedMult, 1.0);
});

test('computeStreamCrossingDepth sanitizes NaN distances and invalid widths safely', () => {
  const safe = computeStreamCrossingDepth(Number.NaN, -3, Number.POSITIVE_INFINITY);
  assert.equal(safe.inStream, false);
  assert.equal(safe.depthMeters, 0);
  assert.equal(safe.wadeSpeedMult, 1.0);
});

test('computeLanternPostBeaconRange expands halo scatter in fog while shrinking direct sight distance', () => {
  const clearNight = computeLanternPostBeaconRange(0.05, 0.9, true);
  const denseFog = computeLanternPostBeaconRange(0.9, 0.9, true);
  assert.equal(clearNight.isVisibleInFog, true);
  assert.ok(clearNight.visibleRangeMeters > denseFog.visibleRangeMeters);
  assert.ok(denseFog.haloRadiusMeters > clearNight.haloRadiusMeters && denseFog.haloRadiusMeters <= 6.2);
  assert.ok(denseFog.glowStrength >= clearNight.glowStrength && denseFog.glowStrength <= 1.25);
});

test('computeLanternPostBeaconRange returns zero when unlit and sanitizes NaN safely', () => {
  const unlit = computeLanternPostBeaconRange(0.5, 0.9, false);
  const safe = computeLanternPostBeaconRange(Number.NaN, Number.POSITIVE_INFINITY, true);
  assert.equal(unlit.isVisibleInFog, false);
  assert.equal(unlit.visibleRangeMeters, 0);
  assert.equal(safe.isVisibleInFog, true);
  assert.ok(safe.visibleRangeMeters >= 18 && safe.visibleRangeMeters <= 85);
});

test('computeStalkerLineOfSightMemory stays locked in direct sight and decays to searching then lost', () => {
  const locked = computeStalkerLineOfSightMemory(5, true, 0.5);
  const searching = computeStalkerLineOfSightMemory(3, false, 0);
  const lost = computeStalkerLineOfSightMemory(8, false, 0);
  assert.equal(locked.state, 'locked');
  assert.equal(locked.memoryConfidence, 1);
  assert.equal(searching.state, 'searching');
  assert.ok(searching.memoryConfidence > 0.2 && searching.remainingSearchSec > 0);
  assert.equal(lost.state, 'lost');
  assert.equal(lost.remainingSearchSec, 0);
});

test('computeStalkerLineOfSightMemory decays faster when Ayyur crouches in stealth', () => {
  const standing = computeStalkerLineOfSightMemory(3.5, false, 0);
  const crouching = computeStalkerLineOfSightMemory(3.5, false, 0.9);
  assert.ok(crouching.memoryConfidence < standing.memoryConfidence);
  assert.ok(crouching.remainingSearchSec < standing.remainingSearchSec);
});

test('computeStalkerLineOfSightMemory sanitizes NaN time and stealth values safely', () => {
  const safe = computeStalkerLineOfSightMemory(Number.NaN, false, Number.POSITIVE_INFINITY);
  assert.equal(safe.state, 'searching');
  assert.equal(safe.memoryConfidence, 1);
});
