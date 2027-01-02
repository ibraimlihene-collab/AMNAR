import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { BiomeId } from './types';

export type AyyurClipName =
  | 'Idle'
  | 'Walk'
  | 'Run'
  | 'CrouchIdle'
  | 'CrouchWalk'
  | 'Jump'
  | 'Climb'
  | 'Interact'
  | 'PulseCast';

export interface AyyurAnimWeights {
  Idle: number;
  Walk: number;
  Run: number;
  CrouchIdle: number;
  CrouchWalk: number;
  Jump: number;
  Climb: number;
  Interact: number;
  PulseCast: number;
  walkTimeScale: number;
  runTimeScale: number;
  crouchWalkTimeScale: number;
}

/**
 * Pure, unit-tested blend weight solver for Ayyur's 9 embedded glTF skeletal animations.
 */
export function computeAyyurAnimationWeights(params: {
  horizontalSpeed: number;
  isGrounded: boolean;
  isCrouching: boolean;
  isClimbing?: boolean;
  interactTimer?: number;
  pulseCastTimer?: number;
}): AyyurAnimWeights {
  const {
    horizontalSpeed: rawSpeed,
    isGrounded,
    isCrouching,
    isClimbing = false,
    interactTimer: rawInteractTimer = 0,
    pulseCastTimer: rawPulseCastTimer = 0,
  } = params;

  const horizontalSpeed = Number.isFinite(rawSpeed) ? Math.max(0, rawSpeed) : 0;
  const interactTimer = Number.isFinite(rawInteractTimer) ? Math.max(0, rawInteractTimer) : 0;
  const pulseCastTimer = Number.isFinite(rawPulseCastTimer) ? Math.max(0, rawPulseCastTimer) : 0;

  const base: AyyurAnimWeights = {
    Idle: 0,
    Walk: 0,
    Run: 0,
    CrouchIdle: 0,
    CrouchWalk: 0,
    Jump: 0,
    Climb: 0,
    Interact: 0,
    PulseCast: 0,
    walkTimeScale: 1,
    runTimeScale: 1,
    crouchWalkTimeScale: 1,
  };

  if (isClimbing) {
    return { ...base, Climb: 1 };
  }

  if (pulseCastTimer > 0.02) {
    return { ...base, PulseCast: 1 };
  }

  if (interactTimer > 0.02 && horizontalSpeed < 1.2) {
    return { ...base, Interact: 1 };
  }

  if (!isGrounded) {
    return { ...base, Jump: 1 };
  }

  if (isCrouching) {
    const moveT = Math.max(0, Math.min(1, horizontalSpeed / 2.2));
    return {
      ...base,
      CrouchIdle: 1 - moveT,
      CrouchWalk: moveT,
      crouchWalkTimeScale: Math.max(0.55, Math.min(1.38, horizontalSpeed / 2.35)),
    };
  }

  if (horizontalSpeed <= 0.08) {
    return { ...base, Idle: 1 };
  }

  if (horizontalSpeed < 5.3) {
    const walkT = Math.max(0, Math.min(1, horizontalSpeed / 3.8));
    return {
      ...base,
      Idle: 1 - walkT,
      Walk: walkT,
      // Matched to Walk clip's 1.04s stride so uphill slowdown visibly slows leg cadence with zero foot-skating
      walkTimeScale: Math.max(0.52, Math.min(1.42, horizontalSpeed / 3.4)),
    };
  }

  const runT = Math.max(0, Math.min(1, (horizontalSpeed - 5.3) / 2.1));
  return {
    ...base,
    Walk: 1 - runT,
    Run: runT,
    walkTimeScale: 1.32,
    runTimeScale: Math.max(0.8, Math.min(1.32, horizontalSpeed / 6.9)),
  };
}

export interface LoadedAyyurGlb {
  scene: THREE.Group;
  mixer: THREE.AnimationMixer;
  actions: Record<AyyurClipName, THREE.AnimationAction>;
  bones: Map<string, THREE.Bone>;
  skinnedMeshes: THREE.SkinnedMesh[];
}

const AYYUR_GLB_URL = `${import.meta.env?.BASE_URL ?? './'}assets/models/ayyur.glb`;

/**
 * Safely disposes all geometries, materials, and PBR texture maps in an Object3D subtree.
 */
export function disposeObject3DResources(root: THREE.Object3D): void {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    if (mesh.geometry) geometries.add(mesh.geometry);
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const m of mats) {
      if (!m) continue;
      materials.add(m);
      const std = m as THREE.MeshStandardMaterial;
      const maps = [
        std.map,
        std.normalMap,
        std.roughnessMap,
        std.metalnessMap,
        std.emissiveMap,
        std.alphaMap,
        std.bumpMap,
        std.aoMap,
        std.displacementMap,
        std.lightMap,
      ];
      for (const tex of maps) {
        if (tex) textures.add(tex);
      }
    }
  });

  textures.forEach((t) => t.dispose());
  materials.forEach((m) => m.dispose());
  geometries.forEach((g) => g.dispose());
}

export function loadAyyurGlb(maxAnisotropy: number): Promise<LoadedAyyurGlb> {
  return new Promise((resolve, reject) => {
    const loader = new GLTFLoader();
    loader.load(
      AYYUR_GLB_URL,
      (gltf) => {
        const model = gltf.scene;
        const bones = new Map<string, THREE.Bone>();
        const skinnedMeshes: THREE.SkinnedMesh[] = [];

        model.traverse((obj) => {
          if ((obj as THREE.Bone).isBone) {
            bones.set(obj.name, obj as THREE.Bone);
          }
          if ((obj as THREE.Mesh).isMesh) {
            const mesh = obj as THREE.Mesh;
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            mesh.frustumCulled = false;

            if ((mesh as THREE.SkinnedMesh).isSkinnedMesh) {
              skinnedMeshes.push(mesh as THREE.SkinnedMesh);
            }

            const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
            for (const m of mats) {
              if (m instanceof THREE.MeshStandardMaterial) {
                const isBronze = m.name.includes('Bronze');
                const isEye = m.name.includes('Eyes');
                const isLeather = m.name.includes('Leather');
                m.envMapIntensity = isBronze ? 0.85 : isEye ? 0.65 : isLeather ? 0.34 : 0.24;
                if (m.map) {
                  m.map.anisotropy = maxAnisotropy;
                  m.map.colorSpace = THREE.SRGBColorSpace;
                }
                if (m.normalMap) {
                  m.normalMap.anisotropy = maxAnisotropy;
                }
                if (m.roughnessMap) {
                  m.roughnessMap.anisotropy = maxAnisotropy;
                }
                m.needsUpdate = true;
              }
            }
          }
        });

        const clipNames: AyyurClipName[] = [
          'Idle',
          'Walk',
          'Run',
          'CrouchIdle',
          'CrouchWalk',
          'Jump',
          'Climb',
          'Interact',
          'PulseCast',
        ];
        const resolvedClips = new Map<AyyurClipName, THREE.AnimationClip>();
        for (const name of clipNames) {
          const clip = THREE.AnimationClip.findByName(gltf.animations, name);
          if (!clip) {
            disposeObject3DResources(model);
            reject(new Error(`Missing required animation clip "${name}" in ${AYYUR_GLB_URL}`));
            return;
          }
          resolvedClips.set(name, clip);
        }

        const mixer = new THREE.AnimationMixer(model);
        const actions = {} as Record<AyyurClipName, THREE.AnimationAction>;

        for (const name of clipNames) {
          const clip = resolvedClips.get(name)!;
          const action = mixer.clipAction(clip);
          action.loop = THREE.LoopRepeat;
          action.enabled = true;
          action.setEffectiveWeight(name === 'Idle' ? 1 : 0);
          action.play();
          actions[name] = action;
        }

        // Advance one micro-tick so the Idle bind pose evaluates immediately on first paint
        mixer.update(0.001);

        resolve({
          scene: model,
          mixer,
          actions,
          bones,
          skinnedMeshes,
        });
      },
      undefined,
      (err) => {
        reject(err instanceof Error ? err : new Error(String(err)));
      }
    );
  });
}

export interface AyyurVitalPosture {
  breathRateHz: number;
  breathHeaveY: number;
  shoulderShiverZ: number;
  fatigueHunchX: number;
}

/**
 * Pure, NaN-safe physiological posture evaluator for Ayyur.
 * Drives subtle chest breathing heave, fatigue/wound forward hunch,
 * and high-frequency cold shiver when body temperature drops below 32.5°C.
 */
export function computeAyyurVitalPosture(
  staminaRaw: number,
  temperatureRaw: number,
  healthRaw: number,
  elapsedRaw: number
): AyyurVitalPosture {
  const stamina = Number.isFinite(staminaRaw) ? Math.max(0, Math.min(100, staminaRaw)) : 100;
  const temp = Number.isFinite(temperatureRaw) ? temperatureRaw : 36.8;
  const health = Number.isFinite(healthRaw) ? Math.max(0, Math.min(100, healthRaw)) : 100;
  const elapsed = Number.isFinite(elapsedRaw) ? elapsedRaw : 0;

  const staminaFatigue = stamina < 30 ? (30 - stamina) / 30 : 0;
  const healthFatigue = health < 35 ? (35 - health) / 35 : 0;
  const fatigue = Math.max(staminaFatigue, healthFatigue);
  const cold = temp < 32.5 ? Math.max(0, Math.min(1, (32.5 - temp) / 3.5)) : 0;

  const breathRateHz = Number((0.32 + fatigue * 0.63).toFixed(3));
  const breathAmp = 0.005 + fatigue * 0.012;
  const breathHeaveY = Number(
    Math.max(-0.018, Math.min(0.018, Math.sin(elapsed * Math.PI * 2 * breathRateHz) * breathAmp)).toFixed(4)
  );
  const shoulderShiverZ =
    cold > 0
      ? Number(
          Math.max(-0.032, Math.min(0.032, Math.sin(elapsed * 29.5) * Math.cos(elapsed * 11.2) * cold * 0.028)).toFixed(4)
        )
      : 0;
  const fatigueHunchX = Number(Math.max(0, Math.min(0.14, fatigue * 0.12 + cold * 0.035)).toFixed(4));

  return { breathRateHz, breathHeaveY, shoulderShiverZ, fatigueHunchX };
}

/**
 * Pure, NaN-safe mountain slope posture pitch evaluator for Ayyur's torso.
 * Leans naturally forward when climbing steep Atlas slopes (up to +0.28 rad when sprinting)
 * and braces slightly backward on descents (down to -0.16 rad), returning 0 when stationary or airborne.
 */
export function computeAyyurSlopeLeanAngle(
  uphillGradeRaw: number,
  horizontalSpeedRaw: number,
  isGrounded: boolean,
  isClimbing: boolean,
  isCrouching = false
): number {
  if (!isGrounded || isClimbing) return 0;
  const speed = Number.isFinite(horizontalSpeedRaw) ? Math.max(0, horizontalSpeedRaw) : 0;
  if (speed < 0.25) return 0;
  const grade = Number.isFinite(uphillGradeRaw) ? Math.max(-1.2, Math.min(1.2, uphillGradeRaw)) : 0;
  const speedFactor = Math.min(1.25, speed / 5.4);
  const crouchScale = isCrouching ? 0.65 : 1.0;
  const rawPitch = grade * 0.42 * speedFactor * crouchScale;
  return Number(Math.max(-0.16, Math.min(0.28, rawPitch)).toFixed(4));
}


export interface WindCloakSway {
  swayPitchX: number;
  swayRollZ: number;
  flutterHz: number;
}

/**
 * Pure, NaN-safe wind & sprint sway evaluator for Ayyur's Amazigh cloak/scarf and pendant.
 * Combines mountain wind strength with forward running speed for natural trailing pitch and lateral flutter.
 */
export function computeWindCloakSway(
  windStrengthRaw: number,
  horizontalSpeedRaw: number,
  isSprinting: boolean,
  elapsedRaw: number
): WindCloakSway {
  const wind = Number.isFinite(windStrengthRaw) ? Math.max(0, Math.min(2, windStrengthRaw)) : 0;
  const speed = Number.isFinite(horizontalSpeedRaw) ? Math.max(0, Math.min(12, horizontalSpeedRaw)) : 0;
  const elapsed = Number.isFinite(elapsedRaw) ? elapsedRaw : 0;

  const sprintBoost = isSprinting ? 1.28 : 1.0;
  const speedFactor = Math.min(1, speed / 5.5);
  const energy = Math.min(1.5, wind * 0.65 + speedFactor * 0.72 * sprintBoost);

  const flutterHz = Number((1.15 + energy * 2.35).toFixed(3));
  const waveA = Math.sin(elapsed * Math.PI * 2 * flutterHz);
  const waveB = Math.cos(elapsed * Math.PI * 1.37 * flutterHz);

  const rawPitch = energy * 0.24 + Math.max(0, waveA) * energy * 0.06;
  const swayPitchX = Number(Math.max(0, Math.min(0.42, rawPitch)).toFixed(4));
  const rawRoll = (waveA * 0.68 + waveB * 0.32) * (wind * 0.11 + speedFactor * 0.055 * sprintBoost);
  const swayRollZ = Number(Math.max(-0.26, Math.min(0.26, rawRoll)).toFixed(4));

  return { swayPitchX, swayRollZ, flutterHz };
}


export interface FootprintSinkOffset {
  sinkOffsetY: number;
  strideDragFactor: number;
  surfaceType: 'firm' | 'mud' | 'snow';
}

/**
 * Pure, NaN-safe evaluator for Ayyur's boot sink into deep Atlas snow drifts or wet mountain mud.
 * Integrates directly with snow drift depth and weather wetness, returning 0 when airborne or indoors.
 */
export function computeFootprintSinkOffset(
  snowDriftDepthRaw: number,
  wetnessRaw: number,
  biome: BiomeId,
  isGrounded: boolean,
  horizontalSpeedRaw = 0,
  indoorBlendRaw = 0
): FootprintSinkOffset {
  if (!isGrounded) {
    return { sinkOffsetY: 0, strideDragFactor: 1, surfaceType: 'firm' };
  }
  const indoor = Number.isFinite(indoorBlendRaw) ? Math.max(0, Math.min(1, indoorBlendRaw)) : 0;
  if (indoor >= 0.65) {
    return { sinkOffsetY: 0, strideDragFactor: 1, surfaceType: 'firm' };
  }

  const snowDepth = Number.isFinite(snowDriftDepthRaw) ? Math.max(0, Math.min(0.65, snowDriftDepthRaw)) : 0;
  const wetness = Number.isFinite(wetnessRaw) ? Math.max(0, Math.min(1, wetnessRaw)) : 0;
  const speed = Number.isFinite(horizontalSpeedRaw) ? Math.max(0, Math.min(12, horizontalSpeedRaw)) : 0;

  const outdoorScale = 1 - indoor;
  const moveScale = 0.85 + Math.min(1, speed / 5.5) * 0.15;

  if (biome === 'snow_mountains' && snowDepth > 0.02) {
    const rawSink = Math.max(0, Math.min(0.18, snowDepth * 0.28 * moveScale * outdoorScale));
    const strideDragFactor = Number(Math.max(0.78, Math.min(1, 1 - rawSink * 1.18)).toFixed(3));
    return {
      sinkOffsetY: Number(rawSink.toFixed(4)),
      strideDragFactor,
      surfaceType: 'snow',
    };
  }

  if (
    (biome === 'village' ||
      biome === 'cedar_forest' ||
      biome === 'valley_waterfall' ||
      biome === 'fog_region') &&
    wetness > 0.25
  ) {
    const mudDepth = (wetness - 0.25) / 0.75;
    const rawSink = Math.max(0, Math.min(0.065, mudDepth * 0.065 * moveScale * outdoorScale));
    const strideDragFactor = Number(Math.max(0.88, Math.min(1, 1 - rawSink * 1.65)).toFixed(3));
    return {
      sinkOffsetY: Number(rawSink.toFixed(4)),
      strideDragFactor,
      surfaceType: 'mud',
    };
  }

  return { sinkOffsetY: 0, strideDragFactor: 1, surfaceType: 'firm' };
}


export interface LanternArmStabilizationProfile {
  pitchOffsetRad: number;
  rollOffsetRad: number;
  bobDampFactor: number;
  stabilityScore: number;
}

/**
 * Pure, NaN-safe compensatory lantern-arm stabilizer for Ayyur.
 * Counter-pitches the held lantern on steep climbs/descents and vertical jumps while damping
 * stride bobbing so illumination stays legible across rugged Atlas terrain.
 */
export function computeLanternArmStabilization(
  horizontalSpeedRaw: number,
  verticalVelRaw: number,
  slopeDegRaw: number,
  lanternActive: boolean,
  timeSecRaw = 0
): LanternArmStabilizationProfile {
  if (!lanternActive) {
    return {
      pitchOffsetRad: 0,
      rollOffsetRad: 0,
      bobDampFactor: 1.0,
      stabilityScore: 1.0,
    };
  }

  const speed = Number.isFinite(horizontalSpeedRaw)
    ? Math.max(0, Math.min(12, horizontalSpeedRaw))
    : 0;
  const vy = Number.isFinite(verticalVelRaw)
    ? Math.max(-15, Math.min(15, verticalVelRaw))
    : 0;
  const slopeDeg = Number.isFinite(slopeDegRaw)
    ? Math.max(-45, Math.min(45, slopeDegRaw))
    : 0;
  const timeSec = Number.isFinite(timeSecRaw) ? timeSecRaw : 0;

  const slopeComp = (-slopeDeg / 45) * 0.24;
  const jumpComp = Math.max(-0.18, Math.min(0.18, -vy * 0.022));
  const pitchOffsetRad = Number(
    Math.max(-0.35, Math.min(0.35, slopeComp + jumpComp)).toFixed(4)
  );

  const strideRatio = Math.min(1, speed / 6.5);
  const swayAmp = 0.03 + strideRatio * 0.11;
  const rollOffsetRad = Number(
    Math.max(-0.22, Math.min(0.22, Math.sin(timeSec * (4.2 + strideRatio * 3.8)) * swayAmp)).toFixed(4)
  );

  const airtimePenalty = Math.min(1, Math.abs(vy) / 8.0);
  const bobDampFactor = Number(
    Math.max(0.42, Math.min(0.92, 0.92 - strideRatio * 0.34 - airtimePenalty * 0.16)).toFixed(3)
  );
  const stabilityScore = Number(
    Math.max(0.35, Math.min(1.0, 1.0 - strideRatio * 0.28 - airtimePenalty * 0.22 - (Math.abs(slopeDeg) / 45) * 0.15)).toFixed(3)
  );

  return {
    pitchOffsetRad,
    rollOffsetRad,
    bobDampFactor,
    stabilityScore,
  };
}


export interface BreathVaporProfile {
  puffOpacity: number;
  puffScale: number;
  cadenceSec: number;
  active: boolean;
}

/**
 * Pure, NaN-safe cold-air exhalation vapor evaluator for Ayyur.
 * Emits visible frost breath puffs in chilly Middle Atlas air (<= 6C) outdoors,
 * quickening breathing cadence and puff volume when stamina is depleted from sprinting.
 */
export function computeBreathVaporProfile(
  ambientTempCRaw: number,
  staminaRatioRaw: number,
  indoorBlendRaw = 0
): BreathVaporProfile {
  const tempC = Number.isFinite(ambientTempCRaw)
    ? Math.max(-25, Math.min(40, ambientTempCRaw))
    : 12;
  const stamina = Number.isFinite(staminaRatioRaw)
    ? Math.max(0, Math.min(1, staminaRatioRaw))
    : 1;
  const indoor = Number.isFinite(indoorBlendRaw) ? Math.max(0, Math.min(1, indoorBlendRaw)) : 0;

  if (tempC > 6 || indoor >= 0.75) {
    return { puffOpacity: 0, puffScale: 0, cadenceSec: 3.2, active: false };
  }

  const coldRatio = Math.max(0, Math.min(1, (6 - tempC) / 18));
  const exhaustion = 1 - stamina;
  const outdoorScale = 1 - indoor * 0.65;

  const puffOpacity = Number(
    Math.max(0.12, Math.min(0.78, (0.18 + coldRatio * 0.44 + exhaustion * 0.18) * outdoorScale)).toFixed(3)
  );
  const puffScale = Number(
    Math.max(0.55, Math.min(1.35, 0.62 + coldRatio * 0.36 + exhaustion * 0.37)).toFixed(3)
  );
  const cadenceSec = Number(
    Math.max(1.05, Math.min(3.2, 2.9 - exhaustion * 1.65 - coldRatio * 0.2)).toFixed(2)
  );

  return {
    puffOpacity,
    puffScale,
    cadenceSec,
    active: true,
  };
}
