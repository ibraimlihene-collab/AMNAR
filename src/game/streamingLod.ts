import * as THREE from 'three';

export interface StreamingLodEvalInput {
  inFrustum: boolean;
  dist: number;
  boundingRadius?: number;
  nearDist: number;
  farDist: number;
  interiorDist: number;
  lodMult: number;
  prevLod: 0 | 1 | 2;
  isPlayerInside: boolean;
  outOfFrustumFrames?: number;
  frustumGraceFrames?: number;
}

export interface StreamingLodEvalResult {
  lod: 0 | 1 | 2;
  showDetail: boolean;
  showProxy: boolean;
  showInterior: boolean;
  culledOutOfView: boolean;
}

/**
 * Pure Rockstar RAGE-inspired Frustum + Distance Hierarchical LOD evaluation.
 * - Objects outside the camera frustum (behind camera or off-screen) drop immediately
 *   to lowest proxy / culled detail and hide interior furniture to save GPU & CPU work.
 * - Objects inside the active camera view cone seamlessly promote to full detail (LOD0)
 *   or mid-range proxy (LOD1) using a hysteresis band to prevent flicker.
 */
/**
 * Pure, NaN-safe weather-visibility LOD distance scaler.
 * In dense mountain fog or blizzards, tightens LOD draw distances down to 0.68x
 * to save GPU geometry/draw-call overhead without visible pop-in.
 */
export interface SprintLodBias {
  distanceMult: number;
  graceFrames: number;
}

/**
 * Pure, NaN-safe dynamic streaming LOD bias for rapid sprint traversal across Atlas biomes.
 * - While sprinting smoothly (avgFrameMs <= 22ms), gently boosts forward LOD distance up to 1.12x
 *   and holds frustum grace frames (5) to reduce landmark pop-in.
 * - Under frame-time pressure (avgFrameMs > 26ms), trims LOD distance down to 0.78x
 *   and tightens grace frames (2-3) to protect frame pacing.
 */
export function computeSprintLodBias(
  speedRaw: number,
  isSprinting: boolean,
  avgFrameMsRaw = 16.6
): SprintLodBias {
  const speed = Number.isFinite(speedRaw) ? Math.max(0, speedRaw) : 0;
  const frameMs = Number.isFinite(avgFrameMsRaw) && avgFrameMsRaw > 0 ? avgFrameMsRaw : 16.6;

  if (frameMs > 26) {
    const pressure = Math.min(1, (frameMs - 26) / 24);
    const distanceMult = Number(Math.max(0.78, 1.0 - pressure * 0.22).toFixed(3));
    const graceFrames = pressure >= 0.45 ? 2 : 3;
    return { distanceMult, graceFrames };
  }

  if (isSprinting && speed >= 4.2 && frameMs <= 22) {
    const sprintFactor = Math.min(1, (speed - 4.2) / 3.8);
    const distanceMult = Number((1.0 + sprintFactor * 0.12).toFixed(3));
    return { distanceMult, graceFrames: 5 };
  }

  return { distanceMult: 1.0, graceFrames: 4 };
}

export function computeWeatherLodScale(weatherVisibilityRaw: number): number {
  if (!Number.isFinite(weatherVisibilityRaw)) return 1.0;
  const vis = Math.max(0.25, Math.min(1.0, weatherVisibilityRaw));
  const scaled = 0.68 + ((vis - 0.25) / 0.75) * 0.32;
  return Number(Math.max(0.68, Math.min(1.0, scaled)).toFixed(3));
}

export function evaluateStreamingLod(input: StreamingLodEvalInput): StreamingLodEvalResult {
  if (input.isPlayerInside) {
    return {
      lod: 0,
      showDetail: true,
      showProxy: false,
      showInterior: true,
      culledOutOfView: false,
    };
  }

  const safeLodMult = Number.isFinite(input.lodMult) && input.lodMult > 0 ? input.lodMult : 1.0;
  const safeNear = Number.isFinite(input.nearDist) ? input.nearDist : 32;
  const safeFar = Number.isFinite(input.farDist) ? input.farDist : 72;
  const safeInterior = Number.isFinite(input.interiorDist) ? input.interiorDist : 24;
  const safeDist = Number.isFinite(input.dist) ? Math.max(0, input.dist) : 0;
  const nearLimit = Math.max(12, safeNear * safeLodMult);
  const farLimit = Math.max(nearLimit + 18, safeFar * safeLodMult);
  const interiorLimit = Math.max(10, safeInterior * safeLodMult);
  const radius = Number.isFinite(input.boundingRadius) ? Math.max(0, input.boundingRadius!) : 0;
  const surfaceDist = Math.max(0, safeDist - radius);

  const graceFrames =
    Number.isFinite(input.frustumGraceFrames) && (input.frustumGraceFrames ?? 0) > 0
      ? Math.floor(input.frustumGraceFrames!)
      : 0;
  const outFrames =
    Number.isFinite(input.outOfFrustumFrames) && (input.outOfFrustumFrames ?? 0) >= 0
      ? Math.floor(input.outOfFrustumFrames!)
      : 0;

  if (!input.inFrustum) {
    // Frustum-edge hysteresis: hold recently visible nearby nodes for a few grace frames
    // to eliminate popping during rapid camera turns before culling out-of-view geometry.
    if (
      graceFrames > 0 &&
      outFrames < graceFrames &&
      (input.prevLod === 0 || input.prevLod === 1) &&
      surfaceDist <= nearLimit + 4
    ) {
      return {
        lod: input.prevLod,
        showDetail: input.prevLod === 0,
        showProxy: input.prevLod === 1,
        showInterior: input.prevLod === 0 && surfaceDist <= interiorLimit,
        culledOutOfView: false,
      };
    }

    // Behind or outside camera view: drop full detail & interior props
    return {
      lod: 2,
      showDetail: false,
      showProxy: surfaceDist < nearLimit * 0.65,
      showInterior: false,
      culledOutOfView: true,
    };
  }

  // Smooth hysteresis band (±2.5m) prevents flickering when straddling a distance boundary
  const hysteresis = 2.5;
  const effectiveNear = input.prevLod === 0 ? nearLimit + hysteresis : nearLimit - hysteresis;
  const effectiveFar = input.prevLod === 1 ? farLimit + hysteresis : farLimit - hysteresis;

  if (surfaceDist <= effectiveNear) {
    return {
      lod: 0,
      showDetail: true,
      showProxy: false,
      showInterior: surfaceDist <= interiorLimit,
      culledOutOfView: false,
    };
  }

  if (surfaceDist <= effectiveFar) {
    return {
      lod: 1,
      showDetail: false,
      showProxy: true,
      showInterior: false,
      culledOutOfView: false,
    };
  }

  return {
    lod: 2,
    showDetail: false,
    showProxy: false,
    showInterior: false,
    culledOutOfView: false,
  };
}

export interface StreamingLodNode {
  id: string;
  center: THREE.Vector3;
  boundingRadius: number;
  detailGroup: THREE.Object3D;
  proxyGroup: THREE.Object3D;
  interiorGroup?: THREE.Object3D;
  interiorZoneId?: string;
  nearDist: number;
  farDist: number;
  interiorDist: number;
  currentLod: 0 | 1 | 2;
  outOfFrustumFrames: number;
}

export interface StreamingLodStats {
  totalNodes: number;
  lod0Detail: number;
  lod1Proxy: number;
  culledOutOfView: number;
  interiorsStreamed: number;
}

/**
 * Manages frustum-aware LOD promotion/demotion and interior prop streaming across the world.
 */
export class StreamingLodController {
  private nodes: StreamingLodNode[] = [];
  private frustum = new THREE.Frustum();
  private projScreenMatrix = new THREE.Matrix4();
  private scratchSphere = new THREE.Sphere();
  private readonly cameraWorldPos = new THREE.Vector3();
  public stats: StreamingLodStats = {
    totalNodes: 0,
    lod0Detail: 0,
    lod1Proxy: 0,
    culledOutOfView: 0,
    interiorsStreamed: 0,
  };

  public register(node: Omit<StreamingLodNode, 'currentLod' | 'outOfFrustumFrames'>) {
    this.nodes.push({
      ...node,
      currentLod: 0,
      outOfFrustumFrames: 0,
    });
    this.stats.totalNodes = this.nodes.length;
  }

  public update(
    camera: THREE.PerspectiveCamera,
    lodMult: number,
    activeInteriorZoneId: string | null,
    weatherVisibility = 1.0,
    sprintBias?: SprintLodBias
  ) {
    const safeBaseMult = Number.isFinite(lodMult) && lodMult > 0 ? lodMult : 1.0;
    const safeSprintMult =
      sprintBias && Number.isFinite(sprintBias.distanceMult) && sprintBias.distanceMult > 0
        ? Math.max(0.75, Math.min(1.2, sprintBias.distanceMult))
        : 1.0;
    const safeGraceFrames =
      sprintBias && Number.isFinite(sprintBias.graceFrames)
        ? Math.max(1, Math.min(8, Math.round(sprintBias.graceFrames)))
        : 4;
    const effectiveLodMult = safeBaseMult * computeWeatherLodScale(weatherVisibility) * safeSprintMult;
    camera.updateMatrixWorld();
    this.projScreenMatrix.multiplyMatrices(
      camera.projectionMatrix,
      camera.matrixWorldInverse
    );
    this.frustum.setFromProjectionMatrix(this.projScreenMatrix);

    let lod0Detail = 0;
    let lod1Proxy = 0;
    let culledOutOfView = 0;
    let interiorsStreamed = 0;

    const camPos = camera.getWorldPosition(this.cameraWorldPos);
    const camValid =
      Number.isFinite(camPos.x) && Number.isFinite(camPos.y) && Number.isFinite(camPos.z);

    for (let i = 0; i < this.nodes.length; i++) {
      const node = this.nodes[i];
      const safeRadius = Number.isFinite(node.boundingRadius) ? Math.max(0, node.boundingRadius) : 0;
      this.scratchSphere.set(node.center, safeRadius);
      const inFrustum = camValid ? this.frustum.intersectsSphere(this.scratchSphere) : true;
      node.outOfFrustumFrames = inFrustum ? 0 : node.outOfFrustumFrames + 1;
      const rawDist = camValid ? camPos.distanceTo(node.center) : 0;
      const dist = Number.isFinite(rawDist) ? rawDist : 0;
      const isPlayerInside =
        activeInteriorZoneId !== null && node.interiorZoneId === activeInteriorZoneId;

      const res = evaluateStreamingLod({
        inFrustum,
        dist,
        boundingRadius: node.boundingRadius,
        nearDist: node.nearDist,
        farDist: node.farDist,
        interiorDist: node.interiorDist,
        lodMult: effectiveLodMult,
        prevLod: node.currentLod,
        isPlayerInside,
        outOfFrustumFrames: node.outOfFrustumFrames - 1,
        frustumGraceFrames: safeGraceFrames,
      });

      node.currentLod = res.lod;
      node.detailGroup.visible = res.showDetail;
      node.proxyGroup.visible = res.showProxy;
      if (node.interiorGroup) {
        node.interiorGroup.visible = res.showInterior;
        if (res.showInterior) interiorsStreamed++;
      }

      if (res.culledOutOfView) {
        culledOutOfView++;
      } else if (res.lod === 0) {
        lod0Detail++;
      } else if (res.lod === 1) {
        lod1Proxy++;
      }
    }

    this.stats.totalNodes = this.nodes.length;
    this.stats.lod0Detail = lod0Detail;
    this.stats.lod1Proxy = lod1Proxy;
    this.stats.culledOutOfView = culledOutOfView;
    this.stats.interiorsStreamed = interiorsStreamed;
  }
}


/**
 * Pure, NaN-safe memory & entity-density LOD distance bias evaluator.
 * Trims streaming LOD range smoothly (down to 0.55x) when active node density or frame time spikes,
 * protecting PC and mobile frame pacing without visible popping.
 */
export function computeMemoryBudgetLodBias(
  activeNodeCountRaw: number,
  avgFrameMsRaw: number,
  quality: 'low' | 'medium' | 'high' | 'ultra' = 'medium'
): number {
  const nodes = Number.isFinite(activeNodeCountRaw) ? Math.max(0, activeNodeCountRaw) : 0;
  const frameMs = Number.isFinite(avgFrameMsRaw) ? Math.max(0, avgFrameMsRaw) : 16.6;

  const densityPenalty = nodes > 36 ? Math.min(0.22, ((nodes - 36) / 64) * 0.22) : 0;
  const framePenalty = frameMs > 26 ? Math.min(0.28, ((frameMs - 26) / 34) * 0.28) : 0;
  const qualityCap = quality === 'low' ? 0.85 : quality === 'medium' ? 0.94 : 1.0;

  const bias = Math.min(qualityCap, 1.0 - densityPenalty - framePenalty);
  return Number(Math.max(0.55, Math.min(1.0, bias)).toFixed(3));
}


export interface BiomePreloadProfile {
  preloadRadiusBoost: number;
  extraGraceFrames: number;
  active: boolean;
}

/**
 * Pure, NaN-safe biome-border streaming preload evaluator.
 * Expands LOD preload radius smoothly when Ayyur nears the boundary between any of AMANAR's 7 biomes
 * (transitionBlend > 0.1) while staying bounded under high frame-time pressure.
 */
export function computeBiomeTransitionPreloadRadius(
  transitionBlendRaw: number,
  horizontalSpeedRaw: number,
  avgFrameMsRaw = 16.6
): BiomePreloadProfile {
  const blend = Number.isFinite(transitionBlendRaw) ? Math.max(0, Math.min(1, transitionBlendRaw)) : 0;
  const speed = Number.isFinite(horizontalSpeedRaw) ? Math.max(0, Math.min(12, horizontalSpeedRaw)) : 0;
  const frameMs = Number.isFinite(avgFrameMsRaw) ? Math.max(0, avgFrameMsRaw) : 16.6;

  if (blend <= 0.1 || frameMs > 36) {
    return { preloadRadiusBoost: 1.0, extraGraceFrames: 0, active: false };
  }

  const normBlend = (blend - 0.1) / 0.9;
  const speedBonus = Math.min(1, speed / 6.5) * 0.12;
  const frameThrottle = frameMs > 24 ? Math.max(0.35, 1 - (frameMs - 24) / 18) : 1.0;
  const preloadRadiusBoost = Number(
    Math.min(1.28, 1.0 + (normBlend * 0.16 + speedBonus) * frameThrottle).toFixed(3)
  );
  const extraGraceFrames = Math.min(3, Math.round(normBlend * 2.5 * frameThrottle));

  return {
    preloadRadiusBoost,
    extraGraceFrames,
    active: preloadRadiusBoost > 1.01,
  };
}


export interface PropCullDistanceProfile {
  foliageCullMeters: number;
  rockCullMeters: number;
  shadowFadeMeters: number;
  fogTrimRatio: number;
}

/**
 * Pure, NaN-safe dynamic prop culling horizon evaluator for Middle Atlas biomes.
 * Pulls foliage and rock cull distances inward when dense mountain fog or subterranean walls
 * occlude distant silhouettes, preserving smooth frame pacing without visible pop-in.
 */
export function computePropCullDistance(
  fogDensityRaw: number,
  quality: 'low' | 'medium' | 'high' | 'ultra',
  biome: string,
  avgFrameMsRaw = 16.6
): PropCullDistanceProfile {
  const fog = Number.isFinite(fogDensityRaw) ? Math.max(0, Math.min(1, fogDensityRaw)) : 0.25;
  const frameMs = Number.isFinite(avgFrameMsRaw) && avgFrameMsRaw > 0 ? avgFrameMsRaw : 16.6;

  const baseFoliage =
    quality === 'low' ? 48 : quality === 'medium' ? 72 : quality === 'high' ? 96 : 120;
  const baseRock =
    quality === 'low' ? 62 : quality === 'medium' ? 92 : quality === 'high' ? 120 : 148;

  const biomeScale =
    biome === 'underground_caves' || biome === 'ancient_city'
      ? 0.62
      : biome === 'fog_region'
        ? 0.78
        : 1.0;

  const fogTrimRatio = Number(Math.max(0.55, Math.min(1.0, 1.0 - fog * 0.42)).toFixed(3));
  const frameThrottle = frameMs > 24 ? Math.max(0.72, 1.0 - ((frameMs - 24) / 36) * 0.28) : 1.0;
  const combined = biomeScale * fogTrimRatio * frameThrottle;

  const foliageCullMeters = Math.max(26, Math.min(125, Math.round(baseFoliage * combined)));
  const rockCullMeters = Math.max(34, Math.min(150, Math.round(baseRock * combined)));
  const shadowFadeMeters = Math.max(18, Math.min(85, Math.round(foliageCullMeters * 0.68)));

  return {
    foliageCullMeters,
    rockCullMeters,
    shadowFadeMeters,
    fogTrimRatio,
  };
}


export interface ShadowCascadeBudgetProfile {
  cascades: 1 | 2 | 3;
  mapSize: 512 | 1024 | 2048;
  shadowBias: number;
  throttled: boolean;
}

/**
 * Pure, NaN-safe directional shadow cascade & resolution budget evaluator.
 * Steps down cascade count and shadow map resolution smoothly under GPU frame-time spikes
 * or mobile constraints to keep Middle Atlas shadows flicker-free and fluid.
 */
export function computeShadowCascadeBudget(
  quality: 'low' | 'medium' | 'high' | 'ultra',
  avgFrameMsRaw: number,
  isMobile = false
): ShadowCascadeBudgetProfile {
  const frameMs = Number.isFinite(avgFrameMsRaw) && avgFrameMsRaw > 0 ? avgFrameMsRaw : 16.6;
  const heavySpike = frameMs > 28;
  const mildSpike = frameMs > 22;

  let tier: 0 | 1 | 2 | 3 =
    quality === 'low' ? 0 : quality === 'medium' ? 1 : quality === 'high' ? 2 : 3;

  if (isMobile && tier > 1) {
    tier = (tier - 1) as 0 | 1 | 2 | 3;
  }
  if (heavySpike && tier > 0) {
    tier = Math.max(0, tier - 2) as 0 | 1 | 2 | 3;
  } else if (mildSpike && tier > 0) {
    tier = (tier - 1) as 0 | 1 | 2 | 3;
  }

  const cascades: 1 | 2 | 3 = tier >= 3 ? 3 : tier >= 1 ? 2 : 1;
  const mapSize: 512 | 1024 | 2048 = tier >= 2 ? 2048 : tier === 1 ? 1024 : 512;
  const shadowBias = mapSize === 2048 ? -0.0004 : mapSize === 1024 ? -0.0007 : -0.0012;
  const throttled = heavySpike || mildSpike;

  return {
    cascades,
    mapSize,
    shadowBias,
    throttled,
  };
}
