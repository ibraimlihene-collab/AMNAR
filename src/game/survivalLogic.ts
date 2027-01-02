import { BIOME_CATALOG } from './terrainMath';
import {
  BiomeId,
  InventoryItem,
  SavePayload,
  SurvivalState,
} from './types';

export const SAVE_STORAGE_KEY = 'amanar_save_v1';
export const LOW_BATTERY_THRESHOLD = 18;
export const LOW_BATTERY_RESET_THRESHOLD = 25;

/**
 * Pure helper determining whether the low-battery warning state should activate.
 */
export function isLowBatteryWarning(
  battery: number,
  hasActiveDrain = true
): boolean {
  if (!hasActiveDrain) return false;
  if (!Number.isFinite(battery)) return false;
  return battery > 0 && battery < LOW_BATTERY_THRESHOLD;
}

/**
 * Computes the rhythmic heartbeat audio interval (seconds) when dread is high (> 0.65)
 * or health is critical (< 25) outside safe zones. Returns null when calm or safe.
 */
export function computeHeartbeatInterval(
  dread: number,
  health: number,
  inSafeZone: boolean
): number | null {
  if (inSafeZone) return null;
  const safeDread = Number.isFinite(dread) ? Math.max(0, Math.min(1, dread)) : 0;
  const safeHealth = Number.isFinite(health) ? Math.max(0, Math.min(100, health)) : 100;
  const dreadStress = safeDread > 0.65 ? (safeDread - 0.65) / 0.35 : 0;
  const healthStress = safeHealth < 25 ? (25 - safeHealth) / 25 : 0;
  const stress = Math.max(dreadStress, healthStress);
  if (stress <= 0) return null;
  return Number((0.95 - stress * 0.47).toFixed(3));
}

/**
 * Returns frost shiver intensity (0..1) when body temperature drops below 32.0°C outside safe zones.
 */
export function computeFrostShiverIntensity(
  temperature: number,
  inSafeZone: boolean
): number {
  if (inSafeZone) return 0;
  if (!Number.isFinite(temperature) || temperature >= 32.0) return 0;
  return Number(Math.max(0, Math.min(1, (32.0 - temperature) / 3.5)).toFixed(3));
}

export interface PhysicalExhaustionState {
  healthCritical: number;
  staminaExhaustion: number;
  vignetteBoost: number;
  breathIntervalSec: number | null;
}

/**
 * Pure, NaN-safe evaluator for critical low-health (<30) and stamina-exhaustion (<15)
 * visual vignette darkening and heavy-breathing cadence.
 */
export function computePhysicalExhaustionState(
  healthRaw: number,
  staminaRaw: number,
  inSafeZone: boolean
): PhysicalExhaustionState {
  const health = Number.isFinite(healthRaw) ? Math.max(0, Math.min(100, healthRaw)) : 100;
  const stamina = Number.isFinite(staminaRaw) ? Math.max(0, Math.min(100, staminaRaw)) : 100;

  const healthCritical = health < 30 ? Number(((30 - health) / 30).toFixed(3)) : 0;
  const staminaExhaustion = stamina < 15 ? Number(((15 - stamina) / 15).toFixed(3)) : 0;
  const rawVignette = Math.min(0.65, healthCritical * 0.55 + staminaExhaustion * 0.25);

  if (inSafeZone) {
    return {
      healthCritical,
      staminaExhaustion,
      vignetteBoost: Number((rawVignette * 0.35).toFixed(3)),
      breathIntervalSec: null,
    };
  }

  const peakStress = Math.max(healthCritical, staminaExhaustion);
  const breathIntervalSec =
    healthCritical > 0 || staminaExhaustion > 0.25
      ? Number((1.65 - peakStress * 0.9).toFixed(3))
      : null;

  return {
    healthCritical,
    staminaExhaustion,
    vignetteBoost: Number(rawVignette.toFixed(3)),
    breathIntervalSec,
  };
}

export function createInitialSurvivalState(): SurvivalState {
  return {
    health: 100,
    maxHealth: 100,
    stamina: 100,
    maxStamina: 100,
    temperature: 36.8,
    pulseCooldown: 0,
    pulseMaxCooldown: 7.5,
    battery: 100,
    inSafeZone: true,
    fogExposure: 0,
    dread: 0,
    equipped: 'lantern',
    lanternOn: true,
    maskOn: false,
    flashlightOn: false,
    detectorOn: false,
    amuletEquipped: false,
    unlockedEquipment: ['lantern', 'pulse', 'fog_mask', 'detector', 'flashlight', 'amulet'],
  };
}

export function createInitialInventory(): InventoryItem[] {
  return [
    {
      id: 'item_thyme_salve',
      name: 'مرهم زعتر الأطلس',
      category: 'resource',
      quantity: 3,
      description: 'زعتر جبلي برّي مسحوق مع راتنج الأرز لتضميد الجراح.',
      effectText: 'يستعيد +38 من الصحة',
    },
    {
      id: 'item_spiced_tea',
      name: 'قارورة شاي النعناع والميرمية',
      category: 'resource',
      quantity: 2,
      description: 'قارورة نحاسية معزولة تحفظ منقوعاً جبلياً دافئاً.',
      effectText: 'تمنح +4.5°م دفئاً و +50 طاقة تحمّل',
    },
    {
      id: 'item_cell_charge',
      name: 'خلية شحن يدوية',
      category: 'resource',
      quantity: 2,
      description: 'بطارية احتياطية لشحن كشّاف الإشارة وكاشف الآثار.',
      effectText: 'تشحن +60% من البطارية',
    },
    {
      id: 'atlas_thyme',
      name: 'زعتر الأطلس البري',
      category: 'resource',
      quantity: 2,
      description: 'أعشاب جبلية عطرية تُستخدم في التصنيع الميداني لتحضير الشاي والمراهم.',
    },
    {
      id: 'item_family_letter',
      name: 'رسالة العائلة المختومة',
      category: 'key_item',
      quantity: 1,
      description:
        'رقعة عتيقة تحمل أربعة حروف تيفيناغ: ⴰ · ⵎ · ⵏ · ⵔ — «عُد إلى تيزي ن إغرم قبل أن يستيقظ الجبل.»',
    },
  ];
}

export interface SurvivalStepInput {
  dt: number;
  biome: BiomeId;
  inSafeZone: boolean;
  isMoving: boolean;
  isSprinting: boolean;
  isCrouching: boolean;
  nearbyThreatLevel?: number;
  litBrazierCount?: number;
  distanceToFire?: number;
  slopeStaminaMult?: number;
  altitudeMeters?: number;
}

export interface BatteryStepResult {
  battery: number;
  flashlightOn: boolean;
  detectorOn: boolean;
  autoTurnedOff: boolean;
}

/**
 * Deterministic battery drain/recharge helper with zero-battery tool cutoff
 * enforced consistently both inside and outside safe hearth zones.
 */
/**
 * Scales flashlight/detector battery drain in freezing Atlas temperatures (< 33°C).
 * Normal warmth (>= 33°C) returns 1.0; severe cold (<= 29°C) increases drain up to 1.42x.
 */
export function computeColdBatteryDrainScale(temperatureRaw?: number): number {
  if (!Number.isFinite(temperatureRaw) || (temperatureRaw as number) >= 33) {
    return 1.0;
  }
  const t = Math.max(0, Math.min(1, (33 - (temperatureRaw as number)) / 4));
  return Number((1 + t * 0.42).toFixed(3));
}

export function stepBattery(
  battery: number,
  flashlightOn: boolean,
  detectorOn: boolean,
  dt: number,
  inSafeZone: boolean,
  temperature?: number
): BatteryStepResult {
  const safeDt = Number.isFinite(dt) ? Math.min(Math.max(dt, 0), 0.1) : 0;
  let nextBattery = Number.isFinite(battery) ? Math.max(0, Math.min(100, battery)) : 0;
  let nextFlashlight = flashlightOn;
  let nextDetector = detectorOn;
  let autoTurnedOff = false;

  // Enforce zero-battery cutoff immediately even if entering/loading in a safe zone
  if (nextBattery <= 0 && (nextFlashlight || nextDetector)) {
    nextFlashlight = false;
    nextDetector = false;
    autoTurnedOff = true;
  }

  let batteryDrain = 0;
  if (nextFlashlight) batteryDrain += 2.6;
  if (nextDetector) batteryDrain += 1.4;

  if (inSafeZone) {
    nextBattery = Math.min(100, nextBattery + 8 * safeDt);
  } else if (batteryDrain > 0) {
    const coldMult = computeColdBatteryDrainScale(temperature);
    nextBattery = Math.max(0, nextBattery - batteryDrain * coldMult * safeDt);
    if (nextBattery <= 0) {
      nextFlashlight = false;
      nextDetector = false;
      autoTurnedOff = true;
    }
  } else {
    // Slow trickle recharge when tools are off so exploration never hard-locks
    nextBattery = Math.min(100, nextBattery + 1.1 * safeDt);
  }

  return {
    battery: nextBattery,
    flashlightOn: nextFlashlight,
    detectorOn: nextDetector,
    autoTurnedOff,
  };
}

export interface AmuletWardBonus {
  dreadMultiplier: number;
  dreadDecayBoost: number;
  damageMultiplier: number;
}

/**
 * Single source of truth for the Amanar Amulet protective aura:
 * dampens psychological dread build-up, speeds calm recovery, and reduces creature damage.
 */
export function computeAmuletWardBonus(amuletEquipped: boolean): AmuletWardBonus {
  return amuletEquipped
    ? { dreadMultiplier: 0.62, dreadDecayBoost: 0.14, damageMultiplier: 0.65 }
    : { dreadMultiplier: 1.0, dreadDecayBoost: 0, damageMultiplier: 1.0 };
}

export interface SanctuaryRecoveryBonus {
  warmthRadiusMeters: number;
  staminaRecoveryMult: number;
  dreadCalmBoost: number;
  healthRegenBonus: number;
}

/**
 * Pure, NaN-safe evaluator for fire sanctuary warmth radius and recovery boosts
 * scaled by the number of lit Atlas trail braziers and proximity to the active fire.
 */
export function computeSanctuaryRecoveryBonus(
  inSafeZone: boolean,
  litBrazierCountRaw?: number,
  distanceToFireRaw?: number
): SanctuaryRecoveryBonus {
  const litCount = Number.isFinite(litBrazierCountRaw)
    ? Math.max(0, Math.min(8, Math.floor(litBrazierCountRaw as number)))
    : 0;
  const warmthRadiusMeters = Number((5.8 + Math.min(6, litCount) * 0.35).toFixed(2));

  if (!inSafeZone) {
    return {
      warmthRadiusMeters,
      staminaRecoveryMult: 1.0,
      dreadCalmBoost: 0,
      healthRegenBonus: 0,
    };
  }

  const dist = Number.isFinite(distanceToFireRaw)
    ? Math.max(0, Math.min(20, distanceToFireRaw as number))
    : warmthRadiusMeters * 0.5;
  const proximity = Math.max(0.25, Math.min(1.0, 1 - dist / warmthRadiusMeters));
  const networkBonus = Math.min(6, litCount) * 0.06;

  return {
    warmthRadiusMeters,
    staminaRecoveryMult: Number((1.0 + proximity * 0.28 + networkBonus).toFixed(3)),
    dreadCalmBoost: Number((proximity * 0.16 + networkBonus * 0.45).toFixed(3)),
    healthRegenBonus: Number((proximity * 1.4 + networkBonus * 2.5).toFixed(3)),
  };
}


export interface AltitudeHypothermiaRisk {
  extraCoolingRate: number;
  targetTempDropC: number;
  riskLevel: 'none' | 'mild' | 'severe';
}

/**
 * Pure, NaN-safe evaluator for high-altitude Atlas hypothermia acceleration above 2,100m.
 * Snow peaks amplify chilling; safe hearths/braziers negate risk; amulet & lantern mitigate it.
 */
export function computeAltitudeHypothermiaRisk(
  altitudeMetersRaw: number,
  biome: BiomeId,
  inSafeZone: boolean,
  amuletEquipped: boolean,
  lanternOn: boolean
): AltitudeHypothermiaRisk {
  if (inSafeZone || !Number.isFinite(altitudeMetersRaw) || altitudeMetersRaw <= 2100) {
    return { extraCoolingRate: 0, targetTempDropC: 0, riskLevel: 'none' };
  }
  const excess = Math.max(0, Math.min(800, altitudeMetersRaw - 2100));
  const t = excess / 800;
  const biomeMult = biome === 'snow_mountains' ? 1.25 : 1.0;
  let mitigation = 1.0;
  if (amuletEquipped) mitigation *= 0.58;
  if (lanternOn) mitigation *= 0.78;
  const extraCoolingRate = Number((t * 0.22 * biomeMult * mitigation).toFixed(3));
  const targetTempDropC = Number((t * 2.4 * biomeMult * mitigation).toFixed(2));
  const riskLevel: 'none' | 'mild' | 'severe' =
    extraCoolingRate >= 0.11 ? 'severe' : extraCoolingRate > 0 ? 'mild' : 'none';
  return { extraCoolingRate, targetTempDropC, riskLevel };
}

export function stepSurvival(state: SurvivalState, input: SurvivalStepInput): SurvivalState {
  const dt = Number.isFinite(input.dt) ? Math.min(Math.max(input.dt, 0), 0.1) : 0;
  const next: SurvivalState = { ...state, inSafeZone: input.inSafeZone };
  const sanctuary = computeSanctuaryRecoveryBonus(
    input.inSafeZone,
    input.litBrazierCount,
    input.distanceToFire
  );

  // Pulse cooldown
  if (next.pulseCooldown > 0) {
    next.pulseCooldown = Math.max(0, next.pulseCooldown - dt);
  }

  // Stamina drain / recovery (scales with Atlas uphill slope effort)
  const slopeStaminaMult = Number.isFinite(input.slopeStaminaMult)
    ? Math.max(0.85, Math.min(1.45, input.slopeStaminaMult as number))
    : 1.0;
  if (input.isSprinting && input.isMoving && !input.isCrouching) {
    next.stamina = Math.max(0, next.stamina - 22 * slopeStaminaMult * dt);
  } else {
    const recovery = input.inSafeZone ? 28 * sanctuary.staminaRecoveryMult : input.isMoving ? 14 : 22;
    next.stamina = Math.min(next.maxStamina, next.stamina + recovery * dt);
  }

  // Battery consumption, recharge, and deterministic zero-battery cutoff
  const bat = stepBattery(next.battery, next.flashlightOn, next.detectorOn, dt, input.inSafeZone, next.temperature);
  next.battery = bat.battery;
  next.flashlightOn = bat.flashlightOn;
  next.detectorOn = bat.detectorOn;

  // Temperature simulation (balanced, fair survival)
  const biomeInfo = BIOME_CATALOG[input.biome];
  let targetTemp = 36.8;
  let rate = 0.08;

  if (input.inSafeZone) {
    targetTemp = 37.0;
    rate = 0.75;
    // Gentle hearth healing
    next.health = Math.min(next.maxHealth, next.health + (4.5 + sanctuary.healthRegenBonus) * dt);
  } else {
    if (biomeInfo.ambientTempC <= -5) {
      // Snow Mountains cold
      targetTemp = 30.2;
      rate = 0.24;
    } else if (biomeInfo.ambientTempC <= 2) {
      targetTemp = 34.4;
      rate = 0.08;
    } else {
      targetTemp = 36.2;
      rate = 0.05;
    }

    // Lantern & Amulet warmth mitigations
    if (next.lanternOn) {
      targetTemp += 2.2;
      rate *= 0.72;
    }
    if (next.amuletEquipped) {
      targetTemp += 1.8;
      rate *= 0.65;
    }

    const altitudeRisk = computeAltitudeHypothermiaRisk(
      input.altitudeMeters ?? 0,
      input.biome,
      input.inSafeZone,
      next.amuletEquipped,
      next.lanternOn
    );
    targetTemp -= altitudeRisk.targetTempDropC;
    rate += altitudeRisk.extraCoolingRate;
  }

  targetTemp = Math.min(37.0, targetTemp);
  if (next.temperature > targetTemp) {
    next.temperature = Math.max(targetTemp, next.temperature - rate * dt);
  } else {
    next.temperature = Math.min(targetTemp, next.temperature + Math.max(rate, 0.22) * dt);
  }

  // Hypothermia health drain only below 32°C
  if (next.temperature < 32.0 && !input.inSafeZone) {
    const severity = (32.0 - next.temperature) / 2.0;
    next.health = Math.max(0, next.health - (2.2 + severity * 2.5) * dt);
  }

  // Fog Region choking spore exposure (mitigated 85% by Fog Mask)
  if (input.biome === 'fog_region' && !input.inSafeZone) {
    const exposureRate = next.maskOn ? 0.04 : 0.24;
    next.fogExposure = Math.min(1, next.fogExposure + exposureRate * dt);
    if (!next.maskOn && next.fogExposure > 0.65) {
      next.health = Math.max(0, next.health - 3.6 * dt);
    }
  } else {
    next.fogExposure = Math.max(0, next.fogExposure - 0.35 * dt);
  }

  // Psychological dread / horror tension (rises in dark caves/fog & near creatures, eases near fire)
  const threat = Number.isFinite(input.nearbyThreatLevel) ? Math.max(0, Math.min(1, input.nearbyThreatLevel!)) : 0;
  const eerieBiome =
    input.biome === 'fog_region' ||
    input.biome === 'underground_caves' ||
    input.biome === 'ancient_city' ||
    input.biome === 'snow_mountains';
  const unlitPenalty = !next.lanternOn && !next.flashlightOn ? 0.14 : 0;
  const ward = computeAmuletWardBonus(next.amuletEquipped);

  if (input.inSafeZone) {
    next.dread = Math.max(0, (next.dread ?? 0) - (0.38 + ward.dreadDecayBoost + sanctuary.dreadCalmBoost) * dt);
  } else {
    const targetDread = Math.min(
      1,
      (threat * 0.78 + (eerieBiome ? 0.18 : 0.02) + unlitPenalty + next.fogExposure * 0.28) * ward.dreadMultiplier
    );
    const curDread = next.dread ?? 0;
    const rateD = targetDread > curDread ? 0.42 : 0.22 + ward.dreadDecayBoost;
    next.dread = curDread + (targetDread - curDread) * Math.min(1, rateD * dt * 2.2);
  }

  return next;
}

export function applyCreatureDamage(state: SurvivalState, rawDamage: number): SurvivalState {
  if (state.inSafeZone || !Number.isFinite(rawDamage) || rawDamage <= 0) return state;
  const mitigation = computeAmuletWardBonus(state.amuletEquipped).damageMultiplier;
  const finalDamage = Math.max(1, Math.round(rawDamage * mitigation));
  return {
    ...state,
    health: Math.max(0, state.health - finalDamage),
  };
}

export interface RemedySynergyBonus {
  healMultiplier: number;
  warmthBonusC: number;
  dreadRelief: number;
  active: boolean;
}

/**
 * Pure, NaN-safe hearthside remedy synergy evaluator.
 * Using Atlas thyme salve or spiced tea inside a warm safe sanctuary amplifies recovery
 * and soothes lingering psychological dread.
 */
export function computeRemedySynergyBonus(
  inSafeZone: boolean,
  temperatureRaw: number,
  dreadRaw = 0
): RemedySynergyBonus {
  if (!inSafeZone) {
    return { healMultiplier: 1.0, warmthBonusC: 0, dreadRelief: 0, active: false };
  }
  const temp = Number.isFinite(temperatureRaw) ? Math.max(25, Math.min(42, temperatureRaw)) : 36.8;
  const dread = Number.isFinite(dreadRaw) ? Math.max(0, Math.min(1, dreadRaw)) : 0;

  const coldNeed = temp < 35.5 ? Math.min(1, (35.5 - temp) / 4.5) : 0;
  const healMultiplier = Number((1.22 + coldNeed * 0.13).toFixed(3));
  const warmthBonusC = Number((0.9 + coldNeed * 1.1).toFixed(2));
  const dreadRelief = Number(Math.min(0.28, 0.12 + dread * 0.16).toFixed(3));

  return { healMultiplier, warmthBonusC, dreadRelief, active: true };
}

export function useInventoryConsumable(
  survival: SurvivalState,
  inventory: InventoryItem[],
  itemId: string
): { survival: SurvivalState; inventory: InventoryItem[]; message: string | null } {
  const idx = inventory.findIndex((i) => i.id === itemId);
  if (idx < 0 || inventory[idx].category !== 'resource' || inventory[idx].quantity <= 0) {
    return { survival, inventory, message: null };
  }

  const nextSurvival = { ...survival };
  let message: string | null = null;

  const synergy = computeRemedySynergyBonus(
    nextSurvival.inSafeZone,
    nextSurvival.temperature,
    nextSurvival.dread
  );

  if (itemId === 'item_thyme_salve') {
    const healAmt = Math.round(38 * synergy.healMultiplier);
    nextSurvival.health = Math.min(nextSurvival.maxHealth, nextSurvival.health + healAmt);
    if (synergy.active) {
      nextSurvival.dread = Math.max(0, nextSurvival.dread - synergy.dreadRelief);
    }
    message = synergy.active
      ? `تمّ استعمال مرهم زعتر الأطلس قرب الموقد (+${healAmt} صحة، تهدئة الرهبة).`
      : 'تمّ استعمال مرهم زعتر الأطلس (+38 صحة).';
  } else if (itemId === 'item_spiced_tea') {
    nextSurvival.temperature = Math.min(37.0, nextSurvival.temperature + 4.5 + synergy.warmthBonusC);
    nextSurvival.stamina = Math.min(nextSurvival.maxStamina, nextSurvival.stamina + Math.round(50 * synergy.healMultiplier));
    if (synergy.active) {
      nextSurvival.dread = Math.max(0, nextSurvival.dread - synergy.dreadRelief);
    }
    message = synergy.active
      ? 'شربتَ الشاي الدافئ قرب الموقد (+دفء مضاعف، +طاقة، تهدئة الرهبة).'
      : 'شربتَ من قارورة الشاي الدافئ (+دفء، +طاقة تحمّل).';
  } else if (itemId === 'item_cell_charge') {
    nextSurvival.battery = Math.min(100, nextSurvival.battery + 60);
    message = 'تمّ استبدال خلية الشحن (+60% بطارية).';
  } else {
    return { survival, inventory, message: null };
  }

  const nextInv = inventory
    .map((item, i) => (i === idx ? { ...item, quantity: item.quantity - 1 } : item))
    .filter((item) => item.category !== 'resource' || item.quantity > 0);

  return { survival: nextSurvival, inventory: nextInv, message };
}

export function serializeSavePayload(payload: SavePayload): string {
  return JSON.stringify(payload);
}

function sanitizeFiniteNumber(value: unknown, fallback: number, min: number, max: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, value));
}

export function deserializeSavePayload(raw: string | null): SavePayload | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<SavePayload>;
    if (
      (parsed.version !== 1 && parsed.version !== 2) ||
      typeof parsed.playerX !== 'number' ||
      !Number.isFinite(parsed.playerX) ||
      typeof parsed.playerZ !== 'number' ||
      !Number.isFinite(parsed.playerZ) ||
      !parsed.survival ||
      !parsed.puzzles ||
      !parsed.story
    ) {
      return null;
    }
    const defaults = createInitialSurvivalState();
    const rawSurvival = parsed.survival as Partial<SurvivalState>;
    const maxHealth = sanitizeFiniteNumber(rawSurvival.maxHealth, defaults.maxHealth, 1, 500);
    const maxStamina = sanitizeFiniteNumber(rawSurvival.maxStamina, defaults.maxStamina, 1, 500);
    const pulseMaxCooldown = sanitizeFiniteNumber(
      rawSurvival.pulseMaxCooldown,
      defaults.pulseMaxCooldown,
      0.5,
      60
    );
    const survival: SurvivalState = {
      ...defaults,
      ...rawSurvival,
      maxHealth,
      health: sanitizeFiniteNumber(rawSurvival.health, defaults.health, 0, maxHealth),
      maxStamina,
      stamina: sanitizeFiniteNumber(rawSurvival.stamina, defaults.stamina, 0, maxStamina),
      temperature: sanitizeFiniteNumber(rawSurvival.temperature, defaults.temperature, 25, 42),
      pulseMaxCooldown,
      pulseCooldown: sanitizeFiniteNumber(
        rawSurvival.pulseCooldown,
        defaults.pulseCooldown,
        0,
        pulseMaxCooldown
      ),
      battery: sanitizeFiniteNumber(rawSurvival.battery, defaults.battery, 0, 100),
      fogExposure: sanitizeFiniteNumber(rawSurvival.fogExposure, defaults.fogExposure, 0, 1),
      dread: sanitizeFiniteNumber(rawSurvival.dread, 0, 0, 1),
      unlockedEquipment: Array.isArray(rawSurvival.unlockedEquipment)
        ? rawSurvival.unlockedEquipment
        : defaults.unlockedEquipment,
    };
    const story: SavePayload['story'] = {
      metTaslit: Boolean(parsed.story.metTaslit),
      metAksel: Boolean(parsed.story.metAksel),
      metGuardian: Boolean(parsed.story.metGuardian),
      metIdir: Boolean(parsed.story.metIdir),
      foundClues: Array.isArray(parsed.story.foundClues) ? parsed.story.foundClues : [],
      visitedBiomes: Array.isArray(parsed.story.visitedBiomes)
        ? (parsed.story.visitedBiomes as SavePayload['story']['visitedBiomes'])
        : ['village'],
      openedDoors: Array.isArray(parsed.story.openedDoors) ? parsed.story.openedDoors : [],
      discoveredShrines: Array.isArray(parsed.story.discoveredShrines) ? parsed.story.discoveredShrines : [],
      litBraziers: Array.isArray(parsed.story.litBraziers) ? parsed.story.litBraziers : [],
      openedChests: Array.isArray(parsed.story.openedChests) ? parsed.story.openedChests : [],
      playedCinematics: Array.isArray(parsed.story.playedCinematics) ? parsed.story.playedCinematics : [],
    };
    return {
      ...(parsed as SavePayload),
      survival,
      story,
    };
  } catch {
    return null;
  }
}


export interface WindChillProfile {
  chillMultiplier: number;
  apparentDropC: number;
  severityLabel: string;
}

/**
 * Pure, NaN-safe alpine wind-chill evaluator for Middle Atlas mountain peaks.
 * Amplifies body-heat loss during snowy gales while staying neutral indoors or in safe hearth zones.
 */
export function computeWindChillFactor(
  biome: BiomeId,
  windStrengthRaw: number,
  snowIntensityRaw: number,
  inSafeZone: boolean,
  indoorBlendRaw = 0
): WindChillProfile {
  if (inSafeZone) {
    return { chillMultiplier: 1.0, apparentDropC: 0, severityLabel: 'ملاذ دافئ' };
  }
  const indoor = Number.isFinite(indoorBlendRaw) ? Math.max(0, Math.min(1, indoorBlendRaw)) : 0;
  if (indoor >= 0.7 || biome === 'underground_caves' || biome === 'ancient_city') {
    return { chillMultiplier: 1.0, apparentDropC: 0, severityLabel: 'محمي من الرياح' };
  }

  const wind = Number.isFinite(windStrengthRaw) ? Math.max(0, Math.min(2.0, windStrengthRaw)) : 0.3;
  const snow = Number.isFinite(snowIntensityRaw) ? Math.max(0, Math.min(1.0, snowIntensityRaw)) : 0;
  const outdoorScale = 1 - indoor;
  const biomeCold =
    biome === 'snow_mountains'
      ? 1.0
      : biome === 'fog_region'
        ? 0.55
        : biome === 'cedar_forest'
          ? 0.35
          : 0.2;

  const chillEnergy = (wind * 0.55 + snow * 0.65) * biomeCold * outdoorScale;
  const chillMultiplier = Number(Math.max(1.0, Math.min(1.85, 1.0 + chillEnergy * 0.52)).toFixed(3));
  const apparentDropC = Number(Math.max(0, Math.min(8.5, chillEnergy * 5.2)).toFixed(2));
  const severityLabel =
    chillMultiplier >= 1.5
      ? 'زمهرير عاصف'
      : chillMultiplier >= 1.22
        ? 'رياح قارسة'
        : 'نسيم جبلي بارد';

  return { chillMultiplier, apparentDropC, severityLabel };
}


export interface CampfireWarmthRecoveryProfile {
  warmthPerSec: number;
  staminaBonusPerSec: number;
  proximityFactor: number;
  inWarmAura: boolean;
  statusLabel: string;
}

/**
 * Pure, NaN-safe hearth & trail-brazier recovery evaluator.
 * Restores Ayyur's body warmth and stamina smoothly within 9m of a lit fire,
 * while accounting for fierce alpine blizzard drafts.
 */
export function computeCampfireWarmthRecovery(
  distToFireRaw: number,
  fireLit: boolean,
  blizzardIntensityRaw = 0
): CampfireWarmthRecoveryProfile {
  const dist = Number.isFinite(distToFireRaw) ? Math.max(0, distToFireRaw) : 999;
  const blizzard = Number.isFinite(blizzardIntensityRaw)
    ? Math.max(0, Math.min(1, blizzardIntensityRaw))
    : 0;

  if (!fireLit || dist > 9.0) {
    return {
      warmthPerSec: 0,
      staminaBonusPerSec: 0,
      proximityFactor: 0,
      inWarmAura: false,
      statusLabel: 'خارج نطاق الدفء',
    };
  }

  const linear = Math.max(0, Math.min(1, 1 - dist / 9.0));
  const proximityFactor = Number((linear * linear * 0.5 + linear * 0.5).toFixed(3));
  const windPenalty = 1 - blizzard * 0.22;

  const warmthPerSec = Number(
    Math.max(0.4, Math.min(8.5, (0.8 + proximityFactor * 7.7) * windPenalty)).toFixed(3)
  );
  const staminaBonusPerSec = Number(
    Math.max(0.5, Math.min(6.0, 0.6 + proximityFactor * 5.4)).toFixed(3)
  );
  const statusLabel = dist <= 3.5 ? 'دفء الموقد المشتعل' : 'وهج دافئ قريب';

  return {
    warmthPerSec,
    staminaBonusPerSec,
    proximityFactor,
    inWarmAura: true,
    statusLabel,
  };
}


export interface StaminaExhaustionRecoveryProfile {
  regenPerSec: number;
  resumeDelaySec: number;
  isExhausted: boolean;
  statusLabel: string;
}

/**
 * Pure, NaN-safe stamina exhaustion & recovery pace evaluator.
 * Modulates Ayyur's stamina regeneration rate and breathing recovery delay across
 * full sprint exhaustion, deep snow wading, and warm village hearths.
 */
export function computeStaminaExhaustionRecovery(
  staminaPctRaw: number,
  nearHearth = false,
  inDeepSnow = false
): StaminaExhaustionRecoveryProfile {
  const stamina = Number.isFinite(staminaPctRaw) ? Math.max(0, Math.min(100, staminaPctRaw)) : 50;
  const isExhausted = stamina <= 15;

  let regen = isExhausted ? 10.5 : 16.5;
  let delay = isExhausted ? 2.1 : 0.85;

  if (nearHearth) {
    regen += 9.5;
    delay -= 0.45;
  }
  if (inDeepSnow && !nearHearth) {
    regen -= 4.0;
    delay += 0.5;
  }

  const regenPerSec = Number(Math.max(6.5, Math.min(28.0, regen)).toFixed(2));
  const resumeDelaySec = Number(Math.max(0.4, Math.min(2.6, delay)).toFixed(2));

  const statusLabel = nearHearth
    ? 'استراحة دافئة قرب الموقد'
    : isExhausted
      ? 'إرهاق شديد — التقط أنفاسك'
      : inDeepSnow
        ? 'ثقل الثلج يبطئ استعادة طاقتك'
        : 'استعادة طاقة طبيعية';

  return {
    regenPerSec,
    resumeDelaySec,
    isExhausted,
    statusLabel,
  };
}
