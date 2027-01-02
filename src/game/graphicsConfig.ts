import { BiomeId, GraphicsQuality, WeatherCondition } from './types';

export interface GraphicsPresetConfig {
  id: GraphicsQuality;
  label: string;
  description: string;
  pixelRatioCap: number;
  shadowMapEnabled: boolean;
  shadowMapSize: number;
  shadowFrustum: number;
  enablePostProcessing: boolean;
  enableBloom: boolean;
  bloomStrength: number;
  enableFxaa: boolean;
  enableDofSoftness: number; // 0..1 subtle edge depth softness
  enableMotionBlur: boolean;
  particleRatio: number; // 0.35..1.0
  lightCullDistance: number;
  mistOpacityMult: number;
  lodDistanceMult: number;
  cameraFar: number;
}

export const GRAPHICS_PRESETS: Record<GraphicsQuality, GraphicsPresetConfig> = {
  low: {
    id: 'low',
    label: 'منخفض',
    description: 'أعلى سرعة إطارات · تقليل الظلال والجسيمات',
    pixelRatioCap: 0.85,
    shadowMapEnabled: false,
    shadowMapSize: 512,
    shadowFrustum: 24,
    enablePostProcessing: false,
    enableBloom: false,
    bloomStrength: 0,
    enableFxaa: false,
    enableDofSoftness: 0,
    enableMotionBlur: false,
    particleRatio: 0.35,
    lightCullDistance: 46,
    mistOpacityMult: 0.65,
    lodDistanceMult: 0.72,
    cameraFar: 240,
  },
  medium: {
    id: 'medium',
    label: 'متوسط',
    description: 'توازن مثالي بين الظلال وتنعيم الحواف والألوان',
    pixelRatioCap: 1.0,
    shadowMapEnabled: true,
    shadowMapSize: 1024,
    shadowFrustum: 32,
    enablePostProcessing: true,
    enableBloom: false,
    bloomStrength: 0,
    enableFxaa: true,
    enableDofSoftness: 0,
    enableMotionBlur: false,
    particleRatio: 0.65,
    lightCullDistance: 68,
    mistOpacityMult: 0.85,
    lodDistanceMult: 0.9,
    cameraFar: 280,
  },
  high: {
    id: 'high',
    label: 'عالي',
    description: 'ظلال ناعمة وتوهّج متوازن وأجواء كاملة',
    pixelRatioCap: 1.5,
    shadowMapEnabled: true,
    shadowMapSize: 2048,
    shadowFrustum: 40,
    enablePostProcessing: true,
    enableBloom: true,
    bloomStrength: 0.34,
    enableFxaa: true,
    enableDofSoftness: 0.25,
    enableMotionBlur: true,
    particleRatio: 0.85,
    lightCullDistance: 92,
    mistOpacityMult: 1.0,
    lodDistanceMult: 1.08,
    cameraFar: 320,
  },
  ultra: {
    id: 'ultra',
    label: 'فائق',
    description: 'أقصى دقّة للخامات والإضاءة وعمق المجال والضباب الكامل',
    pixelRatioCap: 2.0,
    shadowMapEnabled: true,
    shadowMapSize: 2048,
    shadowFrustum: 48,
    enablePostProcessing: true,
    enableBloom: true,
    bloomStrength: 0.42,
    enableFxaa: true,
    enableDofSoftness: 0.45,
    enableMotionBlur: true,
    particleRatio: 1.0,
    lightCullDistance: 130,
    mistOpacityMult: 1.15,
    lodDistanceMult: 1.3,
    cameraFar: 360,
  },
};

export interface WeatherState {
  condition: WeatherCondition;
  timer: number;
  duration: number;
  wetness: number; // 0..1 darkened specular wet sheen on rocks & terrain
  windStrength: number; // 0.3..1.8 drives cedar foliage & precipitation slant
  fogMultiplier: number; // 0.85..1.55
  snowIntensity: number; // 0..1
  rainIntensity: number; // 0..1
}

export function createInitialWeatherState(): WeatherState {
  return {
    condition: 'clear_dusk',
    timer: 0,
    duration: 55,
    wetness: 0.15,
    windStrength: 0.65,
    fogMultiplier: 1.0,
    snowIntensity: 0.15,
    rainIntensity: 0,
  };
}

const WEATHER_ORDER: WeatherCondition[] = ['clear_dusk', 'mist', 'rain', 'snow'];

export function getWeatherDisplayName(condition: WeatherCondition, biome: BiomeId): string {
  if (biome === 'underground_caves' || biome === 'ancient_city') {
    return 'هواء جوفيّ رطب';
  }
  if (biome === 'snow_mountains') {
    return condition === 'snow' ? 'عاصفة ثلجية جبلية كثيفة' : 'تساقط ثلجي بارد على القمم';
  }
  if (biome === 'fog_region') {
    return condition === 'rain' ? 'رذاذ مشبع بالأبواغ' : 'ضباب وادٍ خانق';
  }
  switch (condition) {
    case 'clear_dusk':
      return 'غسق الأطلس المقمر';
    case 'mist':
      return 'ضباب الأرز المتهادِي';
    case 'rain':
      return 'مطر جبليّ بارد';
    case 'snow':
      return 'تساقط ثلوج المرتفعات';
  }
}

export function stepWeatherState(
  prev: WeatherState,
  biome: BiomeId,
  dt: number
): WeatherState {
  const safeDt = Number.isFinite(dt) ? Math.max(0, dt) : 0;
  let condition = prev.condition;
  let timer = (Number.isFinite(prev.timer) ? prev.timer : 0) + safeDt;
  let duration = Number.isFinite(prev.duration) && prev.duration > 0 ? prev.duration : 60;

  if (timer >= duration) {
    timer = 0;
    duration = 48 + ((Math.floor(duration * 17) + 13) % 30);
    const idx = WEATHER_ORDER.indexOf(condition);
    condition = WEATHER_ORDER[(idx >= 0 ? idx + 1 : 0) % WEATHER_ORDER.length];
  }

  // Biome bias blends natural regional climate with the global weather cycle
  const isUnderground = biome === 'underground_caves' || biome === 'ancient_city';
  const targetRain = isUnderground
    ? 0
    : biome === 'snow_mountains'
      ? 0
      : condition === 'rain'
        ? 1.0
        : biome === 'valley_waterfall'
          ? 0.25
          : 0;
  const targetSnow = isUnderground
    ? 0
    : biome === 'snow_mountains'
      ? 1.0
      : condition === 'snow'
        ? 0.85
        : 0.08;
  const targetWetness = isUnderground
    ? 0.45
    : biome === 'valley_waterfall'
      ? 0.78
      : condition === 'rain'
        ? 0.92
        : condition === 'mist'
          ? 0.42
          : 0.14;
  const targetWind = isUnderground
    ? 0.2
    : condition === 'rain' || condition === 'snow'
      ? 1.45
      : condition === 'mist'
        ? 0.8
        : 0.58;
  const targetFogMult = isUnderground
    ? 1.0
    : condition === 'mist'
      ? 1.38
      : condition === 'rain'
        ? 1.22
        : condition === 'snow'
          ? 1.26
          : 0.95;

  const alpha = 1 - Math.exp(-0.45 * safeDt);
  const safeWet = Number.isFinite(prev.wetness) ? prev.wetness : targetWetness;
  const safeWind = Number.isFinite(prev.windStrength) ? prev.windStrength : targetWind;
  const safeFog = Number.isFinite(prev.fogMultiplier) ? prev.fogMultiplier : targetFogMult;
  const safeSnow = Number.isFinite(prev.snowIntensity) ? prev.snowIntensity : targetSnow;
  const safeRain = Number.isFinite(prev.rainIntensity) ? prev.rainIntensity : targetRain;

  return {
    condition,
    timer,
    duration,
    wetness: safeWet + (targetWetness - safeWet) * alpha,
    windStrength: safeWind + (targetWind - safeWind) * alpha,
    fogMultiplier: safeFog + (targetFogMult - safeFog) * alpha,
    snowIntensity: safeSnow + (targetSnow - safeSnow) * alpha,
    rainIntensity: safeRain + (targetRain - safeRain) * alpha,
  };
}

/**
 * Computes a normalized atmospheric visibility factor (0.35..1.0) from active weather & biome.
 */
export function computeWeatherVisibilityFactor(
  weather: WeatherState,
  biome: BiomeId
): number {
  const fog = Number.isFinite(weather.fogMultiplier) ? Math.max(0.5, weather.fogMultiplier) : 1.0;
  const snow = Number.isFinite(weather.snowIntensity) ? Math.max(0, Math.min(1, weather.snowIntensity)) : 0;
  const rain = Number.isFinite(weather.rainIntensity) ? Math.max(0, Math.min(1, weather.rainIntensity)) : 0;
  const biomePenalty =
    biome === 'fog_region' ? 0.25 : biome === 'underground_caves' ? 0.18 : biome === 'snow_mountains' ? 0.1 : 0;
  const fogPenalty = Math.max(0, fog - 0.95) * 0.35;
  const precipPenalty = snow * 0.18 + rain * 0.12;
  return Number(Math.max(0.35, Math.min(1.0, 1.0 - biomePenalty - fogPenalty - precipPenalty)).toFixed(3));
}

export interface GraphicsRecommendation {
  recommended: GraphicsQuality;
  reason: 'downgrade' | 'upgrade' | 'optimal';
  estimatedFps: number;
}

const QUALITY_TIERS: GraphicsQuality[] = ['low', 'medium', 'high', 'ultra'];

/**
 * Pure, NaN-safe automatic graphics quality recommender based on rolling average frame time.
 * Suggests stepping down below ~35.7 FPS (>28ms) or stepping up above ~69 FPS (<14.5ms).
 */
export function recommendGraphicsQuality(
  avgFrameMsRaw: number,
  currentQuality: GraphicsQuality
): GraphicsRecommendation {
  const safeMs =
    Number.isFinite(avgFrameMsRaw) && avgFrameMsRaw > 0.5 && avgFrameMsRaw < 1000
      ? avgFrameMsRaw
      : 16.67;
  const estimatedFps = Math.max(1, Math.min(240, Math.round(1000 / safeMs)));
  const idx = Math.max(0, QUALITY_TIERS.indexOf(currentQuality));

  if (safeMs > 28 && idx > 0) {
    return {
      recommended: QUALITY_TIERS[idx - 1],
      reason: 'downgrade',
      estimatedFps,
    };
  }
  if (safeMs < 14.5 && idx < QUALITY_TIERS.length - 1) {
    return {
      recommended: QUALITY_TIERS[idx + 1],
      reason: 'upgrade',
      estimatedFps,
    };
  }
  return {
    recommended: QUALITY_TIERS[idx],
    reason: 'optimal',
    estimatedFps,
  };
}

export function isTouchOrMobileViewport(): boolean {
  if (typeof window === 'undefined') return false;
  const coarse =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: coarse)').matches;
  const touchPoints = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
  return coarse || touchPoints || window.innerWidth <= 900;
}

export function getDefaultGraphicsQuality(): GraphicsQuality {
  return isTouchOrMobileViewport() ? 'low' : 'medium';
}

/**
 * Pure, NaN-safe dynamic InstancedMesh instance-count scaler for PC & mobile GPUs.
 */
export function computeDynamicInstancedCount(
  maxCountRaw: number,
  quality: GraphicsQuality,
  avgFrameMsRaw = 16.6
): number {
  const maxCount = Number.isFinite(maxCountRaw) ? Math.max(0, Math.floor(maxCountRaw)) : 0;
  if (maxCount <= 1) return maxCount;
  const frameMs = Number.isFinite(avgFrameMsRaw) && avgFrameMsRaw > 0 ? avgFrameMsRaw : 16.6;

  const baseRatio =
    quality === 'low' ? 0.36 : quality === 'medium' ? 0.68 : quality === 'high' ? 0.88 : 1.0;
  const pressureScale = frameMs > 32 ? Math.max(0.55, 1 - ((frameMs - 32) / 48) * 0.45) : 1.0;
  const ratio = Math.max(0.25, Math.min(1.0, baseRatio * pressureScale));
  return Math.max(1, Math.min(maxCount, Math.round(maxCount * ratio)));
}


export interface AdaptiveShadowProfile {
  frustumHalfSpan: number;
  bias: number;
  updateEveryNFrames: number;
}

/**
 * Pure, NaN-safe adaptive shadow frustum & update-cadence optimizer for PC & mobile GPUs.
 * Tightens shadow span under dense fog/storms or frame pressure (> 28ms) to keep shadows crisp
 * without stalling GPU fillrate.
 */
export function computeAdaptiveShadowProfile(
  quality: GraphicsQuality,
  avgFrameMsRaw = 16.6,
  weatherVisibilityRaw = 1.0
): AdaptiveShadowProfile {
  const frameMs = Number.isFinite(avgFrameMsRaw) && avgFrameMsRaw > 0 ? avgFrameMsRaw : 16.6;
  const vis = Number.isFinite(weatherVisibilityRaw)
    ? Math.max(0.2, Math.min(1.0, weatherVisibilityRaw))
    : 1.0;

  const baseSpan =
    quality === 'low' ? 28 : quality === 'medium' ? 40 : quality === 'high' ? 54 : 66;
  const pressureScale = frameMs > 28 ? Math.max(0.68, 1 - ((frameMs - 28) / 36) * 0.32) : 1.0;
  const visScale = 0.65 + vis * 0.35;
  const frustumHalfSpan = Math.max(18, Math.min(68, Math.round(baseSpan * pressureScale * visScale)));

  const bias = Number(
    (quality === 'low' ? -0.00075 : quality === 'medium' ? -0.00055 : -0.00042).toFixed(5)
  );
  const updateEveryNFrames =
    frameMs > 38 ? 3 : quality === 'low' || frameMs > 28 ? 2 : 1;

  return { frustumHalfSpan, bias, updateEveryNFrames };
}


export interface DynamicResolutionProfile {
  scale: number;
  shouldResize: boolean;
  tier: 'native' | 'balanced' | 'performance';
}

/**
 * Pure, NaN-safe dynamic resolution scaler (DRS) for PC and mobile WebGL viewports.
 * Smoothly steps render scale between 0.72x and 1.0x with hysteresis to keep frame pacing steady
 * without constant render-target reallocation.
 */
export function computeDynamicResolutionScale(
  currentScaleRaw: number,
  avgFrameMsRaw: number,
  quality: GraphicsQuality,
  isMobile = false
): DynamicResolutionProfile {
  const current = Number.isFinite(currentScaleRaw) ? Math.max(0.72, Math.min(1.0, currentScaleRaw)) : 1.0;
  const frameMs = Number.isFinite(avgFrameMsRaw) && avgFrameMsRaw > 0 ? avgFrameMsRaw : 16.6;
  const targetMs = isMobile ? 22.0 : quality === 'ultra' ? 18.0 : 16.6;

  let next = current;
  if (frameMs > targetMs * 1.35) {
    next = Math.max(0.72, current - 0.06);
  } else if (frameMs > targetMs * 1.15) {
    next = Math.max(0.78, current - 0.04);
  } else if (frameMs < targetMs * 0.92 && current < 1.0) {
    next = Math.min(1.0, current + 0.04);
  }

  const maxCap = quality === 'low' ? 0.88 : 1.0;
  const scale = Number(Math.max(0.72, Math.min(maxCap, next)).toFixed(3));
  const shouldResize = Math.abs(scale - current) >= 0.035;
  const tier: 'native' | 'balanced' | 'performance' =
    scale >= 0.96 ? 'native' : scale >= 0.84 ? 'balanced' : 'performance';

  return { scale, shouldResize, tier };
}


export interface ParticleBudgetProfile {
  scaleFactor: number;
  snowMax: number;
  rainMax: number;
  emberMax: number;
}

/**
 * Pure, NaN-safe ambient weather & ember particle budget scaler.
 * Keeps Middle Atlas snowstorms, rain showers, and brazier embers fluid by scaling
 * particle caps smoothly across quality presets, mobile GPUs, and live frame-time spikes.
 */
export function computeParticleBudgetScale(
  quality: GraphicsQuality,
  avgFrameMsRaw: number,
  isMobile = false
): ParticleBudgetProfile {
  const frameMs = Number.isFinite(avgFrameMsRaw) && avgFrameMsRaw > 0 ? avgFrameMsRaw : 16.6;
  const presetScale =
    quality === 'low' ? 0.45 : quality === 'medium' ? 0.68 : quality === 'high' ? 0.88 : 1.0;
  const mobileScale = isMobile ? 0.78 : 1.0;
  const frameThrottle =
    frameMs > 22 ? Math.max(0.55, 1.0 - ((frameMs - 22) / 30) * 0.45) : 1.0;

  const scaleFactor = Number(
    Math.max(0.35, Math.min(1.0, presetScale * mobileScale * frameThrottle)).toFixed(3)
  );
  const snowMax = Math.max(120, Math.min(900, Math.round(900 * scaleFactor)));
  const rainMax = Math.max(140, Math.min(1000, Math.round(1000 * scaleFactor)));
  const emberMax = Math.max(24, Math.min(160, Math.round(160 * scaleFactor)));

  return {
    scaleFactor,
    snowMax,
    rainMax,
    emberMax,
  };
}
