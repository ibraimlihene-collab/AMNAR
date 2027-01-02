import { BIOME_CATALOG } from './terrainMath';
import { BiomeId, LightingCycleMode, WeatherCondition } from './types';

export interface DynamicLightSample {
  timeOfDay: number; // 0..24 hours
  sunDir: [number, number, number];
  moonDir: [number, number, number];
  keyDir: [number, number, number];
  keyColor: [number, number, number]; // linear-ish 0..1 sRGB triplet
  keyIntensity: number;
  hemiSky: [number, number, number];
  hemiGround: [number, number, number];
  hemiIntensity: number;
  rimColor: [number, number, number];
  rimIntensity: number;
  skyZenith: [number, number, number];
  skyMid: [number, number, number];
  skyHorizon: [number, number, number];
  fogColor: [number, number, number];
  waterReflect: [number, number, number];
  starVisibility: number; // 0..1
  sunDiscVisibility: number; // 0..1
  moonDiscVisibility: number; // 0..1
  lampGlowFactor: number; // 0.22..1.0 (street lamps, windows, sconces)
  exposure: number; // ACES tone mapping eye-adaptation
  phaseLabel: string; // Modern Standard Arabic sky phase
  clockText: string; // HH:MM
}

export interface LanternFlickerSample {
  intensityMult: number;
  offsetX: number;
  offsetY: number;
  warmShift: number; // -1..1 subtle color temperature pulse
}

export interface StormLightningState {
  flash: number; // 0..1 decaying illumination burst
  cooldown: number; // seconds until next possible strike
}

type RGB = [number, number, number];

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function hexToRgb(hex: number): RGB {
  return [
    ((hex >> 16) & 255) / 255,
    ((hex >> 8) & 255) / 255,
    (hex & 255) / 255,
  ];
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpRgb(a: RGB, b: RGB, t: number): RGB {
  const k = clamp01(t);
  return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
}

function addRgb(a: RGB, b: RGB, scale = 1): RGB {
  return [
    clamp01(a[0] + b[0] * scale),
    clamp01(a[1] + b[1] * scale),
    clamp01(a[2] + b[2] * scale),
  ];
}

function normalize3(x: number, y: number, z: number): [number, number, number] {
  const len = Math.hypot(x, y, z) || 1;
  return [x / len, y / len, z / len];
}

export const LIGHTING_MODE_TARGET_HOURS: Record<Exclude<LightingCycleMode, 'dynamic'>, number> = {
  dawn: 6.45,
  day: 13.0,
  dusk: 17.75,
  night: 22.3,
};

export function formatClockHours(hours: number): string {
  const safeHours = Number.isFinite(hours) ? hours : 12;
  const wrapped = ((safeHours % 24) + 24) % 24;
  const h = Math.floor(wrapped);
  const m = Math.floor((wrapped - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function getLightingPhaseLabel(hours: number, biome: BiomeId): string {
  if (biome === 'underground_caves' || biome === 'ancient_city') {
    return 'ظلام الأعماق';
  }
  const safeHours = Number.isFinite(hours) ? hours : 12;
  const h = ((safeHours % 24) + 24) % 24;
  if (h >= 5.2 && h < 7.8) return 'فجر الأطلس';
  if (h >= 7.8 && h < 16.6) return 'ضوء النهار';
  if (h >= 16.6 && h < 19.6) return 'شفق الغروب';
  return 'ليل مقمر';
}

/**
 * Advances the celestial clock in 'dynamic' mode, or glides cleanly toward a locked preset hour.
 */
export function advanceTimeOfDay(
  currentHours: number,
  mode: LightingCycleMode,
  dt: number,
  hoursPerSecond = 0.085
): number {
  const safeCurrent = Number.isFinite(currentHours) ? currentHours : 12;
  const safeDt = Number.isFinite(dt) ? Math.max(0, dt) : 0;
  const safeRate = Number.isFinite(hoursPerSecond) ? hoursPerSecond : 0.085;
  const cur = ((safeCurrent % 24) + 24) % 24;
  if (mode === 'dynamic') {
    return (((cur + safeDt * safeRate) % 24) + 24) % 24;
  }
  const target = LIGHTING_MODE_TARGET_HOURS[mode];
  let diff = target - cur;
  if (diff > 12) diff -= 24;
  if (diff < -12) diff += 24;
  if (Math.abs(diff) < 0.02) return target;
  const step = diff * (1 - Math.exp(-3.2 * safeDt));
  return (((cur + step) % 24) + 24) % 24;
}

/**
 * Evaluates full real-time celestial, atmospheric, biome, weather, and indoor dynamic lighting.
 * Pure deterministic function suitable for unit testing and per-frame rendering with zero GC pressure.
 */
export function evaluateDynamicLighting(params: {
  timeOfDay: number;
  biome: BiomeId;
  weatherCondition: WeatherCondition;
  indoorBlend: number;
  lightningFlash: number;
  pulseFlash: number;
}): DynamicLightSample {
  const {
    timeOfDay: rawTimeOfDay,
    biome,
    weatherCondition,
    indoorBlend: rawIndoorBlend,
    lightningFlash: rawLightningFlash,
    pulseFlash: rawPulseFlash,
  } = params;
  const timeOfDay = Number.isFinite(rawTimeOfDay) ? rawTimeOfDay : 12;
  const lightningFlash = Number.isFinite(rawLightningFlash) ? clamp01(rawLightningFlash) : 0;
  const pulseFlash = Number.isFinite(rawPulseFlash) ? clamp01(rawPulseFlash) : 0;
  const h = ((timeOfDay % 24) + 24) % 24;
  const isUnderground = biome === 'underground_caves' || biome === 'ancient_city';
  const ib = Number.isFinite(rawIndoorBlend) ? clamp01(rawIndoorBlend) : 0;
  const stormDim =
    weatherCondition === 'rain' ? 0.68 : weatherCondition === 'snow' ? 0.78 : weatherCondition === 'mist' ? 0.84 : 1.0;

  // Celestial arc: 06:00 sunrise (+X East), 12:00 solar noon (+Y Zenith with Atlas southern tilt), 18:00 sunset (-X West)
  const sunAngle = ((h - 6) / 24) * Math.PI * 2;
  const sunY = Math.sin(sunAngle);
  const sunX = Math.cos(sunAngle);
  const sunZ = -0.36 - Math.abs(Math.sin(sunAngle)) * 0.24;
  const sunDir = normalize3(sunX, sunY, sunZ);

  // Moon orbits opposite the sun with slight orbital inclination
  const moonDir = normalize3(-sunX * 0.92, -sunY, -0.58);

  // Blend factors across night (-1..0), dawn/dusk twilight (~0), and full day (+0.3..1)
  const dayFactor = smoothstep(-0.08, 0.28, sunY);
  const nightFactor = 1 - smoothstep(-0.18, 0.1, sunY);
  const twilightFactor = clamp01(1 - Math.abs(sunY - 0.03) / 0.34) * (1 - nightFactor * 0.32);

  // Active directional key light vector (always elevated >= 0.22 so moving shadows stay crisp and never flip underneath)
  const useSunAsKey = sunY >= -0.04;
  const activeCelestial = useSunAsKey ? sunDir : moonDir;
  const keyDir = normalize3(
    activeCelestial[0],
    Math.max(0.24, Math.abs(activeCelestial[1])),
    activeCelestial[2]
  );

  // Color palettes for Middle Atlas sky & directional light
  const nightKey: RGB = hexToRgb(0x94b8e8);
  const twilightKey: RGB = hexToRgb(0xffa458);
  const dayKey: RGB = hexToRgb(0xfff2da);
  let keyColor = lerpRgb(nightKey, dayKey, dayFactor);
  keyColor = lerpRgb(keyColor, twilightKey, twilightFactor * 0.88);

  const skyZenithNight: RGB = hexToRgb(0x060b16);
  const skyMidNight: RGB = hexToRgb(0x101c30);
  const skyHorizonNight: RGB = hexToRgb(0x1e2c3e);

  const skyZenithTwilight: RGB = hexToRgb(0x21305c);
  const skyMidTwilight: RGB = hexToRgb(0x9e565e);
  const skyHorizonTwilight: RGB = hexToRgb(0xf59956);

  const skyZenithDay: RGB = hexToRgb(0x23599c);
  const skyMidDay: RGB = hexToRgb(0x5b95cc);
  const skyHorizonDay: RGB = hexToRgb(0xbdd8ea);

  let skyZenith = lerpRgb(skyZenithNight, skyZenithDay, dayFactor);
  let skyMid = lerpRgb(skyMidNight, skyMidDay, dayFactor);
  let skyHorizon = lerpRgb(skyHorizonNight, skyHorizonDay, dayFactor);

  skyZenith = lerpRgb(skyZenith, skyZenithTwilight, twilightFactor * 0.78);
  skyMid = lerpRgb(skyMid, skyMidTwilight, twilightFactor * 0.84);
  skyHorizon = lerpRgb(skyHorizon, skyHorizonTwilight, twilightFactor * 0.94);

  // Overcast storm desaturation toward cool slate
  if (stormDim < 0.95) {
    const stormSlate: RGB = lerpRgb(hexToRgb(0x16202b), hexToRgb(0x657482), dayFactor);
    const overcast = (1 - stormDim) * 1.15;
    skyZenith = lerpRgb(skyZenith, stormSlate, overcast);
    skyMid = lerpRgb(skyMid, stormSlate, overcast);
    skyHorizon = lerpRgb(skyHorizon, stormSlate, overcast * 0.8);
  }

  // Hemisphere fill (cool sky vs. warm mountain earth bounce)
  const hemiSkyNight: RGB = hexToRgb(0x3a547a);
  const hemiSkyDay: RGB = hexToRgb(0x9bc4eb);
  const hemiSkyTwilight: RGB = hexToRgb(0xb87a68);
  let hemiSky = lerpRgb(hemiSkyNight, hemiSkyDay, dayFactor);
  hemiSky = lerpRgb(hemiSky, hemiSkyTwilight, twilightFactor * 0.65);

  const hemiGroundNight: RGB = hexToRgb(0x14100d);
  const hemiGroundDay: RGB = hexToRgb(0x4c4032);
  const hemiGroundTwilight: RGB = hexToRgb(0x3d2a1e);
  let hemiGround = lerpRgb(hemiGroundNight, hemiGroundDay, dayFactor);
  hemiGround = lerpRgb(hemiGround, hemiGroundTwilight, twilightFactor * 0.55);

  // Rim backlight color & intensity
  const rimNight: RGB = hexToRgb(0xd99b5b);
  const rimDay: RGB = hexToRgb(0x9fc2e6);
  const rimTwilight: RGB = hexToRgb(0xff9c58);
  let rimColor = lerpRgb(rimNight, rimDay, dayFactor);
  rimColor = lerpRgb(rimColor, rimTwilight, twilightFactor * 0.7);

  // Intensities (scaled by elevation, weather, indoor shelter, and underground depth)
  let keyIntensity = lerp(0.86, 2.25, dayFactor) * stormDim;
  keyIntensity = lerp(keyIntensity, 1.48 * stormDim, twilightFactor * 0.5);
  let hemiIntensity = lerp(0.46, 0.88, dayFactor) * (0.8 + stormDim * 0.2);
  let rimIntensity = lerp(0.28, 0.44, dayFactor);

  // Biome mood tint for fog & underground darkness (clearer sunlit blue-gold atmospheric perspective)
  const biomeFog = hexToRgb(BIOME_CATALOG[biome].fogColorHex);
  let fogColor = lerpRgb(biomeFog, skyHorizon, isUnderground ? 0 : Math.min(0.86, dayFactor * 0.78 + twilightFactor * 0.58));

  if (isUnderground) {
    keyIntensity = 0.22;
    hemiIntensity = 0.32;
    rimIntensity = 0.16;
    hemiSky = hexToRgb(0x28384c);
    hemiGround = hexToRgb(0x121010);
    fogColor = biomeFog;
  } else if (ib > 0.01) {
    // Smooth indoor eye-adaptation: damp harsh outdoor sun/moonlight inside roofed rooms & warm interior bounce
    keyIntensity *= 1 - ib * 0.52;
    hemiIntensity = lerp(hemiIntensity, 0.36, ib);
    hemiSky = lerpRgb(hemiSky, hexToRgb(0x6b4b32), ib * 0.65);
    hemiGround = lerpRgb(hemiGround, hexToRgb(0x281b12), ib * 0.7);
  }

  // Real-time mountain storm lightning flash (brief cool electric blue-white spike)
  const lf = isUnderground ? 0 : clamp01(lightningFlash);
  if (lf > 0.005) {
    const boltColor: RGB = hexToRgb(0xdbeeff);
    keyColor = lerpRgb(keyColor, boltColor, lf * 0.82);
    keyIntensity += lf * 3.1 * (1 - ib * 0.65);
    hemiSky = lerpRgb(hemiSky, boltColor, lf * 0.75);
    hemiIntensity += lf * 0.95 * (1 - ib * 0.6);
    skyMid = addRgb(skyMid, boltColor, lf * 0.45);
    skyHorizon = addRgb(skyHorizon, boltColor, lf * 0.35);
    fogColor = lerpRgb(fogColor, boltColor, lf * 0.28);
  }

  // Defensive Pulse golden radial shockwave lighting flash
  const pf = clamp01(pulseFlash);
  if (pf > 0.005) {
    const pulseAmber: RGB = hexToRgb(0xffb858);
    rimColor = lerpRgb(rimColor, pulseAmber, pf * 0.9);
    rimIntensity += pf * 1.4;
    hemiGround = lerpRgb(hemiGround, pulseAmber, pf * 0.55);
  }

  const starVisibility = isUnderground ? 0 : clamp01(nightFactor * (1 - (1 - stormDim) * 1.6));
  const sunDiscVisibility = isUnderground ? 0 : smoothstep(-0.04, 0.14, sunY) * stormDim;
  const moonDiscVisibility = isUnderground ? 0 : smoothstep(-0.06, 0.16, moonDir[1]) * nightFactor;

  // Village street lanterns, windows & hearths burn bright at dusk/night/indoors and soften at bright noon
  const lampGlowFactor = isUnderground
    ? 1.0
    : clamp01(Math.max(1 - dayFactor * 0.74, ib * 0.95, (1 - stormDim) * 0.85));

  // Subtle camera eye-adaptation exposure
  let exposure = lerp(1.16, 1.04, dayFactor);
  if (twilightFactor > 0.2) exposure = lerp(exposure, 1.12, twilightFactor * 0.5);
  if (ib > 0.05) exposure = lerp(exposure, 1.22, ib);
  if (isUnderground) exposure = 1.2;

  const waterReflect = lerpRgb(skyMid, skyHorizon, 0.48);

  return {
    timeOfDay: h,
    sunDir,
    moonDir,
    keyDir,
    keyColor,
    keyIntensity,
    hemiSky,
    hemiGround,
    hemiIntensity,
    rimColor,
    rimIntensity,
    skyZenith,
    skyMid,
    skyHorizon,
    fogColor,
    waterReflect,
    starVisibility,
    sunDiscVisibility,
    moonDiscVisibility,
    lampGlowFactor,
    exposure,
    phaseLabel: getLightingPhaseLabel(h, biome),
    clockText: formatClockHours(h),
  };
}

/**
 * Physically inspired multi-frequency oil-lantern flame flicker modulated by mountain wind.
 */
export function evaluateLanternFlicker(
  elapsedRaw: number,
  windStrengthRaw: number,
  threatLevelRaw = 0
): LanternFlickerSample {
  const elapsed = Number.isFinite(elapsedRaw) ? elapsedRaw : 0;
  const wind = Number.isFinite(windStrengthRaw)
    ? Math.max(0.2, Math.min(2.0, windStrengthRaw))
    : 0.5;
  const threat = Number.isFinite(threatLevelRaw) ? clamp01(threatLevelRaw) : 0;
  const slow = Math.sin(elapsed * 5.7) * 0.06;
  const mid = Math.sin(elapsed * 13.3 + 1.1) * 0.045 * wind;
  const fast = Math.cos(elapsed * 27.1 + 0.4) * 0.025 * wind;
  const gust = Math.sin(elapsed * 2.1) * Math.sin(elapsed * 17.9) * 0.035 * wind;
  // Dread-driven lantern sputter dips when a creature stalks nearby
  const dreadWave = Math.sin(elapsed * 31.4) * Math.sin(elapsed * 7.3 + 0.8);
  const dreadDip = threat > 0.15 && dreadWave > 0.35 ? -threat * 0.34 * dreadWave : 0;
  const jitter = 1 + threat * 0.55;
  return {
    intensityMult: Math.max(0.48, Math.min(1.24, 1.0 + slow + mid + fast + gust + dreadDip)),
    offsetX: Math.sin(elapsed * 9.2) * 0.022 * wind * jitter,
    offsetY: Math.cos(elapsed * 11.6) * 0.018 * wind * jitter,
    warmShift: clamp01(0.5 + (slow + fast + dreadDip) * 3.5) * 2 - 1,
  };
}

/**
 * Steps storm lightning flashes during rain or blizzard conditions in outdoor Atlas regions.
 */
export function stepStormLightning(
  prev: StormLightningState,
  rainIntensity: number,
  snowIntensity: number,
  isUnderground: boolean,
  dt: number,
  randSample: number
): StormLightningState {
  // Exponentially decay any active flash
  const decayed = prev.flash * Math.exp(-9.5 * dt);
  const flash = decayed < 0.008 ? 0 : decayed;
  if (isUnderground || (rainIntensity < 0.45 && snowIntensity < 0.72)) {
    return { flash, cooldown: Math.max(4, prev.cooldown) };
  }
  const nextCooldown = prev.cooldown - dt;
  if (nextCooldown <= 0) {
    const stormSeverity = Math.max(rainIntensity, snowIntensity * 0.85);
    const triggerStrength = 0.65 + clamp01(randSample) * 0.35;
    return {
      flash: Math.max(flash, triggerStrength * stormSeverity),
      cooldown: 6.5 + clamp01(randSample) * 11.0,
    };
  }
  return { flash, cooldown: nextCooldown };
}

export interface WeatherParticleScale {
  countMult: number;
  opacityMult: number;
  sizeMult: number;
}

/**
 * Dynamically scales snow, rain, and ash particle density, opacity, and size
 * from the active weather fogMultiplier and precipitation intensity.
 */
export function computeWeatherParticleScale(
  fogMultiplier: number,
  snowIntensity: number,
  rainIntensity: number
): WeatherParticleScale {
  const safeFog = Number.isFinite(fogMultiplier) ? Math.max(0.5, Math.min(2.6, fogMultiplier)) : 1.0;
  const safeSnow = Number.isFinite(snowIntensity) ? clamp01(snowIntensity) : 0;
  const safeRain = Number.isFinite(rainIntensity) ? clamp01(rainIntensity) : 0;
  const precip = Math.max(safeSnow, safeRain);
  const fogFactor = clamp01((safeFog - 0.75) / 1.45);
  const combined = clamp01(precip * 0.65 + fogFactor * 0.55);
  return {
    countMult: Number((0.55 + combined * 0.45).toFixed(3)),
    opacityMult: Number((0.75 + fogFactor * 0.3 + precip * 0.2).toFixed(3)),
    sizeMult: Number((0.9 + fogFactor * 0.16 + precip * 0.14).toFixed(3)),
  };
}

export interface LanternFogHaloSample {
  haloScaleMult: number;
  haloOpacity: number;
  scatterWarmth: number;
}

/**
 * Evaluates volumetric oil-lantern halo expansion and atmospheric scatter in fog, rain, and dread.
 */
export function evaluateLanternFogHalo(
  weatherVisibilityRaw: number,
  fogMultiplierRaw: number,
  wetnessRaw: number,
  dreadRaw = 0
): LanternFogHaloSample {
  const vis = Number.isFinite(weatherVisibilityRaw)
    ? Math.max(0.35, Math.min(1.0, weatherVisibilityRaw))
    : 1.0;
  const fog = Number.isFinite(fogMultiplierRaw)
    ? Math.max(0.5, Math.min(2.6, fogMultiplierRaw))
    : 1.0;
  const wet = Number.isFinite(wetnessRaw) ? clamp01(wetnessRaw) : 0;
  const dread = Number.isFinite(dreadRaw) ? clamp01(dreadRaw) : 0;

  const mistDensity = clamp01((1.0 - vis) * 1.15 + Math.max(0, fog - 0.95) * 0.45);
  const haloScaleMult = Number(
    Math.max(0.88, Math.min(1.52, 1.0 + mistDensity * 0.42 + wet * 0.14 - dread * 0.08)).toFixed(3)
  );
  const haloOpacity = Number(
    Math.max(0.38, Math.min(0.88, 0.52 + mistDensity * 0.28 + wet * 0.1 - dread * 0.06)).toFixed(3)
  );
  const scatterWarmth = Number(
    clamp01(0.45 + mistDensity * 0.35 + wet * 0.12 - dread * 0.22).toFixed(3)
  );
  return { haloScaleMult, haloOpacity, scatterWarmth };
}

export interface FlashlightStressEffect {
  tremorYaw: number;
  tremorPitch: number;
  intensityMult: number;
  beamOpacityMult: number;
}

/**
 * Pure, NaN-safe survival-horror flashlight stress evaluator.
 * Dread and hypothermia cold introduce subtle hand tremor in the beam aim,
 * while critical dread or low battery (<20%) trigger organic beam sputter dips.
 */
export function evaluateFlashlightStress(
  elapsedRaw: number,
  dreadRaw: number,
  temperatureRaw: number,
  batteryRaw = 100
): FlashlightStressEffect {
  const elapsed = Number.isFinite(elapsedRaw) ? elapsedRaw : 0;
  const dread = Number.isFinite(dreadRaw) ? clamp01(dreadRaw) : 0;
  const temp = Number.isFinite(temperatureRaw) ? temperatureRaw : 36.5;
  const battery = Number.isFinite(batteryRaw) ? Math.max(0, Math.min(100, batteryRaw)) : 100;

  const coldStress = temp < 32.5 ? clamp01((32.5 - temp) / 3.5) : 0;
  const tremorAmp = Math.min(0.065, dread * 0.038 + coldStress * 0.035);
  const tremorYaw =
    tremorAmp > 0.001
      ? Math.max(-0.08, Math.min(0.08, Math.sin(elapsed * 19.3) * Math.cos(elapsed * 7.1) * tremorAmp))
      : 0;
  const tremorPitch =
    tremorAmp > 0.001
      ? Math.max(-0.08, Math.min(0.08, Math.cos(elapsed * 23.7 + 0.6) * Math.sin(elapsed * 8.9) * tremorAmp * 0.85))
      : 0;

  const lowBat = battery < 20 ? clamp01((20 - battery) / 20) : 0;
  const dreadFlicker = dread > 0.55 ? clamp01((dread - 0.55) / 0.45) : 0;
  const sputterWave = Math.sin(elapsed * 37.2) * Math.sin(elapsed * 11.4 + 0.5);
  const sputterDip =
    sputterWave > 0.28 ? (lowBat * 0.44 + dreadFlicker * 0.24) * sputterWave : 0;

  const intensityMult = Math.max(0.42, Math.min(1.0, 1.0 - lowBat * 0.14 - sputterDip));
  const beamOpacityMult = Math.max(0.45, Math.min(1.0, 1.0 - lowBat * 0.18 - sputterDip * 0.85));

  return { tremorYaw, tremorPitch, intensityMult, beamOpacityMult };
}

export interface HearthWarmthGlow {
  ambientWarmthBoost: number;
  lanternFillBoost: number;
  emberPulse: number;
  warmTintBlend: number;
}

/**
 * Pure, NaN-safe sanctuary firelight glow evaluator.
 * Enhances warm ambient fill and organic ember flicker when Ayyur shelters near a lit hearth or trail brazier.
 */
export function computeHearthWarmthGlow(
  inSafeZone: boolean,
  distanceToFireRaw?: number,
  warmthRadiusRaw?: number,
  elapsedRaw = 0
): HearthWarmthGlow {
  if (!inSafeZone) {
    return {
      ambientWarmthBoost: 0,
      lanternFillBoost: 0,
      emberPulse: 1.0,
      warmTintBlend: 0,
    };
  }

  const radius =
    Number.isFinite(warmthRadiusRaw) && (warmthRadiusRaw as number) > 0
      ? Math.max(3.0, Math.min(12.0, warmthRadiusRaw as number))
      : 5.8;
  const dist = Number.isFinite(distanceToFireRaw)
    ? Math.max(0, Math.min(20, distanceToFireRaw as number))
    : radius * 0.5;
  const elapsed = Number.isFinite(elapsedRaw) ? elapsedRaw : 0;

  const proximity = Math.max(0.2, Math.min(1.0, 1 - dist / radius));
  const rawPulse = 1.0 + Math.sin(elapsed * 5.2) * 0.045 + Math.cos(elapsed * 11.7) * 0.025;
  const emberPulse = Number(Math.max(0.92, Math.min(1.08, rawPulse)).toFixed(3));
  const ambientWarmthBoost = Number(Math.max(0, Math.min(0.45, proximity * 0.38 * emberPulse)).toFixed(3));
  const lanternFillBoost = Number(Math.max(0, Math.min(1.4, proximity * 1.2 * emberPulse)).toFixed(3));
  const warmTintBlend = Number(Math.max(0, Math.min(0.38, proximity * 0.34)).toFixed(3));

  return { ambientWarmthBoost, lanternFillBoost, emberPulse, warmTintBlend };
}

export interface MoonbeamMistGlint {
  mistOpacityBoost: number;
  lunarShimmer: number;
  active: boolean;
}

/**
 * Pure, NaN-safe nocturnal lunar shimmer evaluator for Middle Atlas mist and snowfields.
 * Produces a gentle silver-blue mist glint during clear Atlas nights (20:00..05:12),
 * softly amplified by mountain snow reflection and completely inactive during daytime.
 */
export function computeMoonbeamMistGlint(
  timeOfDayRaw: number,
  weatherVisibilityRaw: number,
  snowIntensityRaw = 0,
  elapsedRaw = 0
): MoonbeamMistGlint {
  if (!Number.isFinite(timeOfDayRaw)) {
    return { mistOpacityBoost: 0, lunarShimmer: 0, active: false };
  }
  const hour = ((timeOfDayRaw % 24) + 24) % 24;
  let nightWeight = 0;
  if (hour >= 21.5 || hour <= 4.0) {
    nightWeight = 1;
  } else if (hour > 20.0 && hour < 21.5) {
    nightWeight = (hour - 20.0) / 1.5;
  } else if (hour > 4.0 && hour < 5.2) {
    nightWeight = (5.2 - hour) / 1.2;
  }
  if (nightWeight <= 0.001) {
    return { mistOpacityBoost: 0, lunarShimmer: 0, active: false };
  }

  const vis = Number.isFinite(weatherVisibilityRaw) ? Math.max(0, Math.min(1, weatherVisibilityRaw)) : 0.7;
  const snow = Number.isFinite(snowIntensityRaw) ? Math.max(0, Math.min(1, snowIntensityRaw)) : 0;
  const elapsed = Number.isFinite(elapsedRaw) ? elapsedRaw : 0;

  const clarity = Math.max(0, Math.min(1, (vis - 0.25) / 0.75));
  if (clarity <= 0.01) {
    return { mistOpacityBoost: 0, lunarShimmer: 0, active: false };
  }

  const shimmerWave = 0.85 + 0.15 * Math.sin(elapsed * 0.9);
  const snowBonus = 1 + snow * 0.35;
  const lunarShimmer = Number(Math.min(1, nightWeight * clarity * shimmerWave * snowBonus).toFixed(3));
  const mistOpacityBoost = Number(Math.min(0.14, lunarShimmer * 0.11).toFixed(3));
  return {
    mistOpacityBoost,
    lunarShimmer,
    active: mistOpacityBoost > 0.005,
  };
}


export interface AlpenglowRimTint {
  r: number;
  g: number;
  b: number;
  intensityBoost: number;
  active: boolean;
}

/**
 * Pure, NaN-safe evaluator for Atlas dawn/dusk rose-gold alpenglow rim lighting on high peaks.
 * Activates near sunrise (05:24..07:36) and sunset (17:24..19:36) in open outdoor biomes,
 * scaling with altitude and clear visibility while remaining inactive underground or at noon/midnight.
 */
export function computeAlpenglowRimTint(
  timeOfDayRaw: number,
  altitudeMetersRaw: number,
  weatherVisibilityRaw: number,
  biome: BiomeId
): AlpenglowRimTint {
  if (
    biome === 'underground_caves' ||
    biome === 'ancient_city' ||
    !Number.isFinite(timeOfDayRaw)
  ) {
    return { r: 0, g: 0, b: 0, intensityBoost: 0, active: false };
  }

  const hour = ((timeOfDayRaw % 24) + 24) % 24;
  const dawnPeak = 6.5;
  const duskPeak = 18.5;
  const halfWindow = 1.1;

  const dawnWeight = Math.max(0, 1 - Math.abs(hour - dawnPeak) / halfWindow);
  const duskWeight = Math.max(0, 1 - Math.abs(hour - duskPeak) / halfWindow);
  const twilightWeight = Math.max(dawnWeight, duskWeight);
  if (twilightWeight <= 0.001) {
    return { r: 0, g: 0, b: 0, intensityBoost: 0, active: false };
  }

  const vis = Number.isFinite(weatherVisibilityRaw) ? Math.max(0, Math.min(1, weatherVisibilityRaw)) : 0.7;
  const clarity = Math.max(0, Math.min(1, (vis - 0.25) / 0.75));
  if (clarity <= 0.01) {
    return { r: 0, g: 0, b: 0, intensityBoost: 0, active: false };
  }

  const alt = Number.isFinite(altitudeMetersRaw) ? Math.max(1200, Math.min(3200, altitudeMetersRaw)) : 1650;
  const altScale = 0.65 + ((alt - 1200) / 2000) * 0.55;
  const snowBonus = biome === 'snow_mountains' ? 1.25 : 1.0;

  const strength = Math.min(1, twilightWeight * clarity * altScale * snowBonus);
  const intensityBoost = Number(Math.min(0.26, strength * 0.22).toFixed(3));
  return {
    r: Number((0.98 * strength).toFixed(3)),
    g: Number((0.52 * strength).toFixed(3)),
    b: Number((0.44 * strength).toFixed(3)),
    intensityBoost,
    active: intensityBoost > 0.005,
  };
}


export interface BrazierFlickerColor {
  r: number;
  g: number;
  b: number;
  intensityScale: number;
  emberBlend: number;
}

/**
 * Pure, NaN-safe evaluator for living ember-orange to golden-flame color gradient on trail & Kasbah braziers.
 * Combines multi-harmonic flicker with mountain wind gusts and per-brazier phase offset.
 */
export function computeBrazierFlickerColor(
  elapsedRaw: number,
  windStrengthRaw: number,
  phaseSeedRaw = 0
): BrazierFlickerColor {
  const elapsed = Number.isFinite(elapsedRaw) ? elapsedRaw : 0;
  const wind = Number.isFinite(windStrengthRaw) ? Math.max(0, Math.min(2, windStrengthRaw)) : 0.3;
  const phase = Number.isFinite(phaseSeedRaw) ? phaseSeedRaw : 0;

  const freq = 1 + wind * 0.45;
  const wave =
    0.5 +
    0.3 * Math.sin(elapsed * 6.8 * freq + phase * 1.9) +
    0.2 * Math.cos(elapsed * 15.3 * freq + phase * 3.1);
  const emberBlend = clamp01(wave);

  const r = Number(lerp(0.92, 1.0, emberBlend).toFixed(3));
  const g = Number(lerp(0.36, 0.72, emberBlend).toFixed(3));
  const b = Number(lerp(0.09, 0.26, emberBlend).toFixed(3));
  const rawIntensity = 0.84 + emberBlend * 0.30 + Math.min(0.04, wind * 0.02);
  const intensityScale = Number(Math.max(0.82, Math.min(1.18, rawIntensity)).toFixed(3));

  return {
    r,
    g,
    b,
    intensityScale,
    emberBlend: Number(emberBlend.toFixed(3)),
  };
}


export interface MoonlightShadowProfile {
  elevationDeg: number;
  shadowStretch: number;
  tintR: number;
  tintG: number;
  tintB: number;
  isMoonlit: boolean;
}

/**
 * Pure, NaN-safe nocturnal moonlight & ridge shadow evaluator for the Middle Atlas night sky.
 * Computes lunar arc elevation, elongated mountain shadow stretch, and cool silver-blue tint
 * while attenuating gracefully under dense storm cloud cover or during daytime hours.
 */
export function computeMoonlightShadowShift(
  timeOfDayRaw: number,
  cloudCoverRaw = 0.2
): MoonlightShadowProfile {
  const hour = Number.isFinite(timeOfDayRaw) ? ((timeOfDayRaw % 24) + 24) % 24 : 0;
  const cloud = Number.isFinite(cloudCoverRaw) ? Math.max(0, Math.min(1, cloudCoverRaw)) : 0.2;

  // Moon rises around 19:00 and sets around 05:00, peaking near 00:00
  const nightProgress =
    hour >= 19 ? (hour - 19) / 10 : hour <= 5 ? (hour + 5) / 10 : -1;

  if (nightProgress < 0 || nightProgress > 1) {
    return {
      elevationDeg: 0,
      shadowStretch: 1.0,
      tintR: 0.72,
      tintG: 0.78,
      tintB: 0.9,
      isMoonlit: false,
    };
  }

  const arc = Math.sin(nightProgress * Math.PI);
  const elevationDeg = Number(Math.max(8, Math.min(68, 8 + arc * 60)).toFixed(2));
  const rawStretch = 1.05 + (1 - arc) * 1.45;
  const shadowStretch = Number(Math.max(1.0, Math.min(2.6, rawStretch * (1 - cloud * 0.25))).toFixed(3));
  const clarity = 1 - cloud * 0.55;

  const tintR = Number((0.64 + 0.14 * arc * clarity).toFixed(3));
  const tintG = Number((0.74 + 0.14 * arc * clarity).toFixed(3));
  const tintB = Number((0.92 + 0.08 * arc * clarity).toFixed(3));

  return {
    elevationDeg,
    shadowStretch,
    tintR,
    tintG,
    tintB,
    isMoonlit: arc > 0.04 && cloud < 0.95,
  };
}


export interface CampfireBounceFillProfile {
  fillIntensity: number;
  tintR: number;
  tintG: number;
  tintB: number;
  active: boolean;
}

/**
 * Pure, NaN-safe warm ground-bounce fill light evaluator around village hearths and cave torches.
 * Approximates indirect amber bounce onto Ayyur's cloak and nearby stone masonry within 14m.
 */
export function computeCampfireBounceFill(
  distToFireRaw: number,
  fireIntensityRaw: number,
  elapsedSecRaw = 0
): CampfireBounceFillProfile {
  const dist = Number.isFinite(distToFireRaw) ? Math.max(0, distToFireRaw) : 999;
  const fire = Number.isFinite(fireIntensityRaw) ? Math.max(0, Math.min(2.0, fireIntensityRaw)) : 0;
  const elapsed = Number.isFinite(elapsedSecRaw) ? elapsedSecRaw : 0;

  if (fire <= 0.05 || dist >= 14.0) {
    return {
      fillIntensity: 0,
      tintR: 1.0,
      tintG: 0.56,
      tintB: 0.22,
      active: false,
    };
  }

  const falloff = Math.pow(Math.max(0, 1 - dist / 14.0), 1.6);
  const flicker = 0.92 + 0.08 * Math.sin(elapsed * 7.4) * Math.cos(elapsed * 3.1);
  const fillIntensity = Number(
    Math.max(0, Math.min(1.15, falloff * fire * 0.82 * flicker)).toFixed(3)
  );
  const warmthShift = Math.min(1, falloff * 0.7 + 0.3);

  return {
    fillIntensity,
    tintR: 1.0,
    tintG: Number((0.46 + warmthShift * 0.2).toFixed(3)),
    tintB: Number((0.14 + warmthShift * 0.14).toFixed(3)),
    active: fillIntensity > 0.01,
  };
}
