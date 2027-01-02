import { getTerrainSlope, groundHeightAt, isPointInSafeHearth, SAFE_HEARTHS } from './terrainMath';
import { CreatureArchetype, CreatureState, StealthStatus } from './types';

export interface PlayerPerception {
  x: number;
  z: number;
  yaw: number;
  crouching: boolean;
  sprinting: boolean;
  lanternOn: boolean;
  flashlightOn: boolean;
  inSafeZone: boolean;
  weatherVisibility?: number; // 0.35..1.0 atmospheric visibility factor (default 1.0)
  windStrength?: number; // 0..2.0 wind intensity that acoustically masks footsteps (default 0.5)
  distanceToFire?: number; // meters to nearest lit hearth or brazier (optional)
  warmthRadiusMeters?: number; // active fire sanctuary radius (default 5.8)
  hasLineOfSight?: (creatureX: number, creatureZ: number, playerX: number, playerZ: number) => boolean;
}

export interface CreatureStepResult {
  creatures: CreatureState[];
  damageDealt: number;
  attackerName: string | null;
  triggeredAlert: boolean;
  triggeredTelegraph: boolean;
}

const MAX_ATTACK_TOKENS = 2;

export function createInitialCreatures(): CreatureState[] {
  const mk = (
    id: string,
    name: string,
    archetype: CreatureState['archetype'],
    biome: CreatureState['biome'],
    patrolPoints: { x: number; z: number }[],
    cfg: {
      hp: number;
      speed: number;
      sight: number;
      hearing: number;
      attackRange: number;
      damage: number;
    }
  ): CreatureState => {
    const home = patrolPoints[0];
    return {
      id,
      name,
      archetype,
      biome,
      x: home.x,
      y: groundHeightAt(home.x, home.z),
      z: home.z,
      yaw: 0,
      homeX: home.x,
      homeZ: home.z,
      patrolPoints,
      patrolIndex: 1 % patrolPoints.length,
      state: 'patrol',
      stateTimer: 0,
      alertLevel: 0,
      stunTimer: 0,
      attackCooldown: 0,
      investigateX: home.x,
      investigateZ: home.z,
      hp: cfg.hp,
      maxHp: cfg.hp,
      hitFlash: 0,
      telegraphProgress: 0,
      speed: cfg.speed,
      sightRange: cfg.sight,
      hearingRange: cfg.hearing,
      attackRange: cfg.attackRange,
      damage: cfg.damage,
      hasAttackToken: false,
    };
  };

  return [
    // 1. Forest Guardian — stalker patrolling Cedar Forest glades
    mk(
      'creature_forest_guardian',
      'حارس الغابة',
      'forest_guardian',
      'cedar_forest',
      [
        { x: -56, z: 6 },
        { x: -38, z: -2 },
        { x: -58, z: -12 },
        { x: -64, z: 14 },
      ],
      { hp: 100, speed: 4.1, sight: 18, hearing: 13, attackRange: 2.8, damage: 18 }
    ),
    // 2. Cave Dweller — subterranean ambush lurker inside Underground Caves
    mk(
      'creature_cave_dweller',
      'ساكن الكهوف',
      'cave_dweller',
      'underground_caves',
      [
        { x: -6, z: -30 },
        { x: 6, z: -42 },
        { x: -5, z: -48 },
        { x: 5, z: -28 },
      ],
      { hp: 90, speed: 4.6, sight: 15, hearing: 16, attackRange: 2.6, damage: 22 }
    ),
    // 3. Fog Shadow — erratic flanker/orbiter in The Fog Region (recoils from Signal Flashlight)
    mk(
      'creature_fog_shadow',
      'ظل الضباب',
      'fog_shadow',
      'fog_region',
      [
        { x: 40, z: -34 },
        { x: 56, z: -44 },
        { x: 48, z: -56 },
        { x: 34, z: -48 },
      ],
      { hp: 80, speed: 5.0, sight: 20, hearing: 14, attackRange: 2.9, damage: 16 }
    ),
    // 4. Snow Stalker — frost-furred apex predator stalking Snow Mountains passes
    mk(
      'creature_snow_stalker',
      'مطارد الثلوج',
      'snow_stalker',
      'snow_mountains',
      [
        { x: -50, z: -42 },
        { x: -34, z: -52 },
        { x: -56, z: -54 },
        { x: -46, z: -30 },
      ],
      { hp: 110, speed: 4.8, sight: 21, hearing: 15, attackRange: 3.0, damage: 20 }
    ),
    // 5. Ancient Mutant — major subterranean boss guarding the Underground Ancient City seal
    mk(
      'creature_ancient_mutant',
      'المتحوّل العتيق',
      'ancient_mutant',
      'ancient_city',
      [
        { x: -10, z: -80 },
        { x: 10, z: -80 },
        { x: 10, z: -94 },
        { x: -10, z: -94 },
      ],
      { hp: 180, speed: 4.4, sight: 24, hearing: 18, attackRange: 3.6, damage: 28 }
    ),
  ];
}

/**
 * Pure terrain slope speed multiplier for creatures.
 * Steep Middle Atlas ridges slow ordinary pursuers (down to 0.68x), while
 * alpine-adapted Snow Stalkers retain high traction (down to 0.88x).
 */
/**
 * Scales a creature's visual detection range by active atmospheric visibility.
 * Fog Shadows and Snow Stalkers retain partial atmospheric adaptation, while
 * ordinary predators lose significant sight range in dense fog or blizzards.
 */
export function computeCreatureWeatherSightScale(
  archetype: CreatureArchetype,
  weatherVisibility?: number
): number {
  const vis = Number.isFinite(weatherVisibility)
    ? Math.max(0.35, Math.min(1.0, weatherVisibility as number))
    : 1.0;
  let scale: number;
  switch (archetype) {
    case 'fog_shadow':
      scale = 0.78 + 0.22 * vis;
      break;
    case 'snow_stalker':
      scale = 0.45 + 0.55 * vis;
      break;
    case 'ancient_mutant':
      scale = 0.5 + 0.5 * vis;
      break;
    default:
      scale = vis;
      break;
  }
  return Number(Math.max(0.35, Math.min(1.0, scale)).toFixed(3));
}

/**
 * Scales creature hearing range when howling mountain winds mask footsteps.
 * Calm winds (<= 0.6) apply no penalty; gales (>= 1.6) muffle hearing down to 0.68x.
 */
export function computeWindHearingScale(windStrength?: number): number {
  const wind = Number.isFinite(windStrength)
    ? Math.max(0, Math.min(2.0, windStrength as number))
    : 0.5;
  const excess = Math.max(0, wind - 0.6);
  return Number(Math.max(0.68, 1.0 - excess * 0.32).toFixed(3));
}

export function computeCreatureSlopeSpeedScale(
  archetype: CreatureArchetype,
  slopeTan: number
): number {
  const safeTan = Number.isFinite(slopeTan) ? Math.max(0, slopeTan) : 0;
  if (safeTan <= 0.18) return 1.0;
  const excess = Math.min(1, (safeTan - 0.18) / 0.55);
  const maxPenalty = archetype === 'snow_stalker' ? 0.12 : 0.32;
  return Math.max(1 - maxPenalty, 1 - excess * maxPenalty);
}

/**
 * Checks whether a creature has encroached on a lit safe hearth fire perimeter.
 * Returns an outward unit recoil vector so stalkers visibly flinch away from sacred firelight.
 */
export function computeHearthRecoil(
  rawX: number,
  rawZ: number,
  margin = 1.6
): { repelled: boolean; pushX: number; pushZ: number; hearthName: string | null } {
  const x = Number.isFinite(rawX) ? rawX : 0;
  const z = Number.isFinite(rawZ) ? rawZ : 0;
  const safeMargin = Number.isFinite(margin) ? Math.max(0, margin) : 1.6;
  for (const hearth of SAFE_HEARTHS) {
    const dx = x - hearth.x;
    const dz = z - hearth.z;
    const dist = Math.hypot(dx, dz);
    if (dist <= hearth.radius + safeMargin) {
      const len = dist > 0.001 ? dist : 1;
      return {
        repelled: true,
        pushX: dist > 0.001 ? dx / len : 1,
        pushZ: dist > 0.001 ? dz / len : 0,
        hearthName: hearth.name,
      };
    }
  }
  return { repelled: false, pushX: 0, pushZ: 0, hearthName: null };
}

function moveToward(
  cx: number,
  cz: number,
  tx: number,
  tz: number,
  speed: number,
  dt: number
): { x: number; z: number; yaw: number; dist: number } {
  const dx = tx - cx;
  const dz = tz - cz;
  const dist = Math.hypot(dx, dz);
  if (dist < 0.001) return { x: cx, z: cz, yaw: 0, dist: 0 };
  const step = Math.min(dist, speed * dt);
  return {
    x: cx + (dx / dist) * step,
    z: cz + (dz / dist) * step,
    yaw: Math.atan2(dx, dz),
    dist,
  };
}

/**
 * Trigger the Defensive Pulse Device around (px, pz), stunning creatures within radius
 * and interrupting active telegraphs or chases.
 */
export interface PackAlertSpread {
  alertBoost: number;
  investigateRadiusScale: number;
  shouldInvestigate: boolean;
}

/**
 * Pure, NaN-safe acoustic pack alert propagation evaluator.
 * Scales alert boost and investigation urgency smoothly with distance from a defensive pulse
 * or combat clash so nearby packmates react realistically without unfair map-wide aggro.
 */
export function computePackAlertSpread(
  distanceRaw: number,
  maxRadiusRaw = 26,
  sourceIntensityRaw = 1.0
): PackAlertSpread {
  if (!Number.isFinite(distanceRaw) || distanceRaw < 0) {
    return { alertBoost: 0, investigateRadiusScale: 1.0, shouldInvestigate: false };
  }
  const maxRadius = Number.isFinite(maxRadiusRaw) && maxRadiusRaw > 0 ? maxRadiusRaw : 26;
  const intensity = Number.isFinite(sourceIntensityRaw)
    ? Math.max(0, Math.min(1.5, sourceIntensityRaw))
    : 1.0;
  if (distanceRaw > maxRadius || intensity <= 0.05) {
    return { alertBoost: 0, investigateRadiusScale: 1.0, shouldInvestigate: false };
  }
  const falloff = Math.max(0, Math.min(1, 1 - distanceRaw / maxRadius));
  const alertBoost = Number(Math.min(0.85, (0.50 + falloff * 0.35) * intensity).toFixed(3));
  const investigateRadiusScale = Number((1.0 + falloff * 0.35 * intensity).toFixed(3));
  return {
    alertBoost,
    investigateRadiusScale,
    shouldInvestigate: alertBoost >= 0.25,
  };
}

export function applyDefensivePulse(
  creatures: CreatureState[],
  px: number,
  pz: number,
  radius = 12.5,
  echoRadius = 26
): { creatures: CreatureState[]; hitCount: number; alertedCount: number } {
  const safePx = Number.isFinite(px) ? px : 0;
  const safePz = Number.isFinite(pz) ? pz : 0;
  const safeRadius = Number.isFinite(radius) && radius > 0 ? radius : 12.5;
  const safeEchoRadius = Number.isFinite(echoRadius) ? Math.max(safeRadius, echoRadius) : 26;

  let hitCount = 0;
  let alertedCount = 0;
  const updated = creatures.map((c) => {
    if (c.state === 'banished') return c;
    const dist = Math.hypot(c.x - safePx, c.z - safePz);
    if (dist <= safeRadius) {
      hitCount++;
      const pushDirX = dist > 0.01 ? (c.x - safePx) / dist : 1;
      const pushDirZ = dist > 0.01 ? (c.z - safePz) / dist : 0;
      const nx = c.x + pushDirX * 2.2;
      const nz = c.z + pushDirZ * 2.2;
      return {
        ...c,
        x: nx,
        z: nz,
        y: groundHeightAt(nx, nz),
        state: 'stunned' as const,
        stunTimer: c.archetype === 'ancient_mutant' ? 4.2 : 5.0,
        telegraphProgress: 0,
        hitFlash: 0.35,
        hasAttackToken: false,
        hp: Math.max(15, c.hp - 25),
      };
    }
    // Outer acoustic echo ring: nearby un-stunned stalkers hear the shockwave and investigate its origin
    const packSpread = computePackAlertSpread(dist, safeEchoRadius, 1.0);
    if (
      packSpread.shouldInvestigate &&
      (c.state === 'idle' || c.state === 'patrol' || c.state === 'search')
    ) {
      alertedCount++;
      return {
        ...c,
        state: 'investigate' as const,
        stateTimer: 0,
        alertLevel: Math.max(c.alertLevel, packSpread.alertBoost),
        investigateX: safePx,
        investigateZ: safePz,
      };
    }
    return c;
  });
  return { creatures: updated, hitCount, alertedCount };
}

/**
 * Pure finite-state-machine update for all 4 creature archetypes.
 * Implements distinct movement/detection behaviors, visible attack telegraphs,
 * and a shared attack token pool so encounters stay tense yet fair.
 */
export interface SanctuaryRepelProfile {
  sightScale: number;
  approachScale: number;
  repelStrength: number;
}

/**
 * Pure, NaN-safe fire sanctuary deterrent evaluator for Atlas creatures.
 * Creatures approaching the outer halo of a lit hearth or brazier suffer reduced sight
 * and cautious approach speed, with fog_shadow and snow_stalker most averse to fire.
 */
export function computeSanctuaryRepelFactor(
  distanceToFireRaw: number | undefined,
  warmthRadiusRaw: number | undefined,
  archetype: CreatureArchetype
): SanctuaryRepelProfile {
  if (!Number.isFinite(distanceToFireRaw)) {
    return { sightScale: 1.0, approachScale: 1.0, repelStrength: 0 };
  }
  const radius =
    Number.isFinite(warmthRadiusRaw) && (warmthRadiusRaw as number) > 0
      ? Math.max(3.0, Math.min(12.0, warmthRadiusRaw as number))
      : 5.8;
  const dist = Math.max(0, distanceToFireRaw as number);
  const outerRadius = radius * 2.1;
  if (dist >= outerRadius) {
    return { sightScale: 1.0, approachScale: 1.0, repelStrength: 0 };
  }

  const aversion =
    archetype === 'fog_shadow'
      ? 1.0
      : archetype === 'snow_stalker'
        ? 0.85
        : archetype === 'forest_guardian'
          ? 0.72
          : archetype === 'cave_dweller'
            ? 0.65
            : 0.42;
  const proximity = Math.max(0, Math.min(1, 1 - dist / outerRadius));
  const repelStrength = Number((proximity * aversion).toFixed(3));
  const sightScale = Number(Math.max(0.45, 1 - repelStrength * 0.52).toFixed(3));
  const approachScale = Number(Math.max(0.55, 1 - repelStrength * 0.42).toFixed(3));

  return { sightScale, approachScale, repelStrength };
}

export function stepCreatures(
  creatures: CreatureState[],
  player: PlayerPerception,
  dtRaw: number
): CreatureStepResult {
  const dt = Number.isFinite(dtRaw) ? Math.min(Math.max(dtRaw, 0), 0.05) : 0;
  let damageDealt = 0;
  let attackerName: string | null = null;
  let triggeredAlert = false;
  let triggeredTelegraph = false;
  const packHowlSources: { x: number; z: number }[] = [];

  // Count currently held attack tokens
  let usedTokens = creatures.filter((c) => c.hasAttackToken && c.state !== 'banished').length;

  const playerSafe = player.inSafeZone || isPointInSafeHearth(player.x, player.z) !== null;
  const nextCreatures = creatures.map((orig) => {
    if (orig.state === 'banished') return orig;
    const c: CreatureState = { ...orig };
    c.stateTimer += dt;
    if (c.attackCooldown > 0) c.attackCooldown = Math.max(0, c.attackCooldown - dt);
    if (c.hitFlash > 0) c.hitFlash = Math.max(0, c.hitFlash - dt);

    // 1. Stunned state takes precedence
    if (c.state === 'stunned') {
      c.stunTimer -= dt;
      c.telegraphProgress = 0;
      if (c.stunTimer <= 0) {
        c.state = 'search';
        c.stateTimer = 0;
        c.investigateX = player.x;
        c.investigateZ = player.z;
      }
      return c;
    }

    const dxToPlayer = player.x - c.x;
    const dzToPlayer = player.z - c.z;
    const distToPlayer = Math.hypot(dxToPlayer, dzToPlayer);
    const distFromHome = Math.hypot(c.x - c.homeX, c.z - c.homeZ);

    // Player visibility/stealth modifiers
    const flashlightHit =
      player.flashlightOn &&
      distToPlayer < 18 &&
      isFlashlightAimedAtCreature(player.x, player.z, player.yaw, c.x, c.z);
    const stealthMult = player.crouching ? 0.52 : player.sprinting ? 1.38 : 1.0;
    const lightSightBoost = flashlightHit
      ? 1.48
      : player.lanternOn || player.flashlightOn
        ? 1.18
        : 0.9;
    const weatherSightScale = computeCreatureWeatherSightScale(c.archetype, player.weatherVisibility);
    const windHearingScale = computeWindHearingScale(player.windStrength);
    const sanctuaryRepel = computeSanctuaryRepelFactor(
      player.distanceToFire,
      player.warmthRadiusMeters,
      c.archetype
    );
    const effectiveSight =
      c.sightRange * stealthMult * lightSightBoost * weatherSightScale * sanctuaryRepel.sightScale;
    const effectiveHearing =
      c.hearingRange * (player.sprinting ? 1.45 : player.crouching ? 0.35 : 0.85) * windHearingScale;

    // Check if Fog Shadow is hit directly by Signal Flashlight beam -> recoils!
    if (c.archetype === 'fog_shadow' && flashlightHit && distToPlayer < 16) {
      const toCreatureX = (c.x - player.x) / (distToPlayer || 1);
      const toCreatureZ = (c.z - player.z) / (distToPlayer || 1);
      {
        // Beam repels Fog Shadow
        c.x += toCreatureX * c.speed * 1.15 * dt;
        c.z += toCreatureZ * c.speed * 1.15 * dt;
        c.y = groundHeightAt(c.x, c.z);
        c.hitFlash = 0.15;
        c.telegraphProgress = 0;
        if (c.state === 'chase' || c.state === 'telegraph') {
          c.state = 'search';
          c.stateTimer = 0;
          if (c.hasAttackToken) {
            c.hasAttackToken = false;
            usedTokens = Math.max(0, usedTokens - 1);
          }
        }
        return c;
      }
    }

    // Safe hearth protection: creatures never enter safe hearth radii
    if (playerSafe && (c.state === 'chase' || c.state === 'telegraph' || c.state === 'detect')) {
      c.state = 'return';
      c.stateTimer = 0;
      c.telegraphProgress = 0;
      if (c.hasAttackToken) {
        c.hasAttackToken = false;
        usedTokens = Math.max(0, usedTokens - 1);
      }
    }

    // Sacred hearth fire recoil: pursuing creatures physically flinch back from hearth perimeters
    if (c.state === 'chase' || c.state === 'investigate' || c.state === 'detect' || c.state === 'telegraph') {
      const recoil = computeHearthRecoil(c.x, c.z);
      if (recoil.repelled) {
        c.x += recoil.pushX * c.speed * 1.45 * dt;
        c.z += recoil.pushZ * c.speed * 1.45 * dt;
        c.y = groundHeightAt(c.x, c.z);
        c.hitFlash = Math.max(c.hitFlash, 0.22);
        c.telegraphProgress = 0;
        c.state = 'return';
        c.stateTimer = 0;
        if (c.hasAttackToken) {
          c.hasAttackToken = false;
          usedTokens = Math.max(0, usedTokens - 1);
        }
        return c;
      }
    }

    // Perception update (forward vision cone when patrolling/searching; full awareness when already locked on)
    const inVisionCone =
      c.state === 'chase' ||
      c.state === 'detect' ||
      c.state === 'attack_windup' ||
      flashlightHit ||
      isWithinCreatureVisionCone(c, player.x, player.z);
    const canSee =
      !playerSafe &&
      distToPlayer < effectiveSight &&
      inVisionCone &&
      (!player.hasLineOfSight || player.hasLineOfSight(c.x, c.z, player.x, player.z));
    const canHear = !playerSafe && distToPlayer < effectiveHearing;

    if (canSee) {
      c.alertLevel = Math.min(1, c.alertLevel + dt * (distToPlayer < 9 ? 1.5 : 0.75));
      c.investigateX = player.x;
      c.investigateZ = player.z;
    } else if (canHear) {
      c.alertLevel = Math.min(0.85, c.alertLevel + dt * 0.5);
      c.investigateX = player.x;
      c.investigateZ = player.z;
    } else {
      c.alertLevel = Math.max(0, c.alertLevel - dt * 0.28);
    }

    const slopeScale = computeCreatureSlopeSpeedScale(
      c.archetype,
      getTerrainSlope(c.x, c.z).slopeTan
    );

    // State machine transitions & archetype-specific movement policies
    switch (c.state) {
      case 'idle': {
        if (c.alertLevel > 0.35) {
          c.state = 'investigate';
          c.stateTimer = 0;
        } else if (c.stateTimer > 2.2) {
          c.state = 'patrol';
          c.stateTimer = 0;
        }
        break;
      }

      case 'patrol': {
        const wp = c.patrolPoints[c.patrolIndex];
        const m = moveToward(c.x, c.z, wp.x, wp.z, c.speed * 0.48 * slopeScale, dt);
        c.x = m.x;
        c.z = m.z;
        c.yaw = m.yaw;
        if (m.dist < 1.2) {
          c.patrolIndex = (c.patrolIndex + 1) % c.patrolPoints.length;
          c.state = 'idle';
          c.stateTimer = 0;
        }
        if (c.alertLevel >= 0.8) {
          c.state = 'detect';
          c.stateTimer = 0;
          triggeredAlert = true;
        } else if (c.alertLevel >= 0.35) {
          c.state = 'investigate';
          c.stateTimer = 0;
        }
        break;
      }

      case 'investigate': {
        const m = moveToward(c.x, c.z, c.investigateX, c.investigateZ, c.speed * 0.65 * slopeScale, dt);
        c.x = m.x;
        c.z = m.z;
        c.yaw = m.yaw;
        if (c.alertLevel >= 0.82 && !playerSafe) {
          c.state = 'detect';
          c.stateTimer = 0;
          triggeredAlert = true;
        } else if (m.dist < 1.5 || c.stateTimer > 5.5) {
          c.state = 'search';
          c.stateTimer = 0;
        }
        break;
      }

      case 'detect': {
        // Brief 0.55s roar/lock-on stance before full chase
        c.yaw = Math.atan2(dxToPlayer, dzToPlayer);
        if (c.stateTimer >= 0.55) {
          c.state = 'chase';
          c.stateTimer = 0;
          packHowlSources.push({ x: c.x, z: c.z });
        }
        break;
      }

      case 'chase': {
        // Leash back to biome territory so creatures stay grounded in their regions
        if (distFromHome > 38 || (!canSee && c.stateTimer > 6.5)) {
          c.state = 'search';
          c.stateTimer = 0;
          if (c.hasAttackToken) {
            c.hasAttackToken = false;
            usedTokens = Math.max(0, usedTokens - 1);
          }
          break;
        }

        // Distinct per-archetype movement policy:
        // When line-of-sight is broken behind walls, stalk the player's last-known position
        let targetX = canSee ? player.x : c.investigateX;
        let targetZ = canSee ? player.z : c.investigateZ;
        const dazzle = computeFlashlightDazzleFactor(c.archetype, flashlightHit, distToPlayer);
        let moveSpeed = c.speed * slopeScale * dazzle.speedScale;
        if (dazzle.dazzled && distToPlayer < 12) {
          c.hitFlash = Math.max(c.hitFlash, 0.08);
        }

        if (c.archetype === 'fog_shadow' && canSee) {
          // Flanker/Orbiter: spirals laterally around the player before striking
          const orbitAngle = Math.atan2(c.z - player.z, c.x - player.x) + dt * 1.9;
          const desiredR = Math.max(c.attackRange * 0.85, distToPlayer - 2.2);
          targetX = player.x + Math.cos(orbitAngle) * desiredR;
          targetZ = player.z + Math.sin(orbitAngle) * desiredR;
        } else if (c.archetype === 'cave_dweller') {
          // Ambush Lunge: slows slightly when bathed in Discovery Lantern light
          if (player.lanternOn && distToPlayer < 10) {
            moveSpeed *= 0.68;
          } else {
            moveSpeed *= 1.12;
          }
        } else if (c.archetype === 'snow_stalker') {
          // Frost Prowler: creeps swiftly and bursts forward in short closing pounces
          if (distToPlayer < 10.5 && distToPlayer > c.attackRange) {
            moveSpeed *= 1.24;
          }
        } else if (c.archetype === 'ancient_mutant') {
          // Heavy Line-of-Sight Charger: steady inexorable stride, surges when mid-range
          if (distToPlayer > 5 && distToPlayer < 14) {
            moveSpeed *= 1.2;
          }
        }

        const m = moveToward(c.x, c.z, targetX, targetZ, moveSpeed, dt);
        // Prevent crossing into safe hearth radius
        if (!isPointInSafeHearth(m.x, m.z)) {
          c.x = m.x;
          c.z = m.z;
        }
        c.yaw = Math.atan2(dxToPlayer, dzToPlayer);

        // Request an attack token before entering windup telegraph
        if (distToPlayer <= c.attackRange && c.attackCooldown <= 0) {
          if (!c.hasAttackToken && usedTokens < MAX_ATTACK_TOKENS) {
            c.hasAttackToken = true;
            usedTokens++;
          }
          if (c.hasAttackToken) {
            c.state = 'telegraph';
            c.stateTimer = 0;
            c.telegraphProgress = 0;
            triggeredTelegraph = true;
          }
        }
        break;
      }

      case 'telegraph': {
        // 0.65s readable visual + audio attack windup so player can sprint away or fire Defensive Pulse
        const windupDuration = c.archetype === 'ancient_mutant' ? 0.78 : 0.62;
        c.yaw = Math.atan2(dxToPlayer, dzToPlayer);
        c.telegraphProgress = Math.min(1, c.stateTimer / windupDuration);
        if (c.stateTimer >= windupDuration) {
          c.state = 'attack';
          c.stateTimer = 0;
          c.telegraphProgress = 0;
          if (!playerSafe && distToPlayer <= c.attackRange + 1.15) {
            damageDealt += c.damage;
            attackerName = c.name;
          }
        }
        break;
      }

      case 'attack': {
        // Recovery pause after strike
        if (c.stateTimer >= 0.7) {
          c.attackCooldown = c.archetype === 'ancient_mutant' ? 2.4 : 2.0;
          if (c.hasAttackToken) {
            c.hasAttackToken = false;
            usedTokens = Math.max(0, usedTokens - 1);
          }
          c.state = distToPlayer < effectiveSight ? 'chase' : 'search';
          c.stateTimer = 0;
        }
        break;
      }

      case 'search': {
        // Look left and right around last known position
        c.yaw += Math.sin(c.stateTimer * 2.4) * dt * 1.4;
        if (c.alertLevel >= 0.8 && !playerSafe) {
          c.state = 'chase';
          c.stateTimer = 0;
        } else if (c.stateTimer > 4.2) {
          c.state = 'return';
          c.stateTimer = 0;
        }
        break;
      }

      case 'return': {
        const m = moveToward(c.x, c.z, c.homeX, c.homeZ, c.speed * 0.58 * slopeScale, dt);
        c.x = m.x;
        c.z = m.z;
        c.yaw = m.yaw;
        if (m.dist < 2.0) {
          c.state = 'patrol';
          c.stateTimer = 0;
          c.alertLevel = 0;
        } else if (c.alertLevel >= 0.88 && !playerSafe) {
          c.state = 'chase';
          c.stateTimer = 0;
        }
        break;
      }
    }

    c.y = groundHeightAt(c.x, c.z);
    return c;
  });

  // Pack Howl / Cave Echo: when a creature locks onto the player, nearby creatures within 18m investigate
  if (packHowlSources.length > 0 && !playerSafe) {
    for (const ally of nextCreatures) {
      if (ally.state === 'chase' || ally.state === 'attack_windup' || ally.state === 'stunned' || ally.state === 'flee') {
        continue;
      }
      for (const src of packHowlSources) {
        const d = Math.hypot(ally.x - src.x, ally.z - src.z);
        if (d > 0.1 && d <= 18) {
          ally.alertLevel = Math.max(ally.alertLevel, 0.55);
          ally.investigateX = player.x;
          ally.investigateZ = player.z;
          if (ally.state === 'idle' || ally.state === 'patrol') {
            ally.state = 'investigate';
            ally.stateTimer = 0;
            triggeredAlert = true;
          }
          break;
        }
      }
    }
  }

  return {
    creatures: nextCreatures,
    damageDealt,
    attackerName,
    triggeredAlert,
    triggeredTelegraph,
  };
}

/**
 * Summarizes overall player stealth state from active creature AI states for HUD feedback.
 */
export function computeStealthStatus(creatures: readonly CreatureState[]): StealthStatus {
  let caution = false;
  for (let i = 0; i < creatures.length; i++) {
    const st = creatures[i].state;
    if (st === 'chase' || st === 'attack_windup' || st === 'detect') {
      return 'hunted';
    }
    if (st === 'investigate' || st === 'search' || creatures[i].alertLevel >= 0.3) {
      caution = true;
    }
  }
  return caution ? 'caution' : 'hidden';
}

/**
 * Checks whether a target point lies inside a creature's forward field-of-view cone
 * (default ~132 deg total FOV) or within a close peripheral sixth-sense radius (3.2m).
 */
export function isWithinCreatureVisionCone(
  creature: Pick<CreatureState, 'x' | 'z' | 'yaw'>,
  targetX: number,
  targetZ: number,
  halfAngleRad = 1.15,
  closeSenseRadius = 3.2
): boolean {
  const dx = targetX - creature.x;
  const dz = targetZ - creature.z;
  const dist = Math.hypot(dx, dz);
  if (dist <= closeSenseRadius) return true;
  const fwdX = Math.sin(creature.yaw);
  const fwdZ = Math.cos(creature.yaw);
  const dot = (dx * fwdX + dz * fwdZ) / dist;
  return dot >= Math.cos(halfAngleRad);
}

/**
 * Checks whether Ayyur's Signal Flashlight beam is aimed directly at a creature.
 */
export function isFlashlightAimedAtCreature(
  playerX: number,
  playerZ: number,
  playerYaw: number,
  creatureX: number,
  creatureZ: number,
  cosThreshold = 0.78
): boolean {
  if (
    !Number.isFinite(playerX) ||
    !Number.isFinite(playerZ) ||
    !Number.isFinite(playerYaw) ||
    !Number.isFinite(creatureX) ||
    !Number.isFinite(creatureZ)
  ) {
    return false;
  }
  const thresh = Number.isFinite(cosThreshold) ? cosThreshold : 0.78;
  const dx = creatureX - playerX;
  const dz = creatureZ - playerZ;
  const dist = Math.hypot(dx, dz);
  if (dist < 0.001) return true;
  const fwdX = Math.sin(playerYaw);
  const fwdZ = Math.cos(playerYaw);
  return (dx * fwdX + dz * fwdZ) / dist > thresh;
}

export interface FlashlightDazzleEffect {
  speedScale: number;
  telegraphSlowScale: number;
  dazzled: boolean;
}

/**
 * Pure, NaN-safe tactical Signal Flashlight dazzle calculator per creature archetype.
 * Subterranean & spectral creatures lose speed and attack telegraph pace when blinded up close,
 * while the ancient stone guardian resists most light glare.
 */
export function computeFlashlightDazzleFactor(
  archetype: CreatureState['archetype'],
  flashlightHit: boolean,
  distanceRaw: number
): FlashlightDazzleEffect {
  if (!flashlightHit || !Number.isFinite(distanceRaw) || distanceRaw < 0 || distanceRaw > 18) {
    return { speedScale: 1, telegraphSlowScale: 1, dazzled: false };
  }
  const prox = Math.max(0, Math.min(1, 1 - distanceRaw / 18));
  let maxSpeedDrop = 0.24;
  let maxTeleDrop = 0.2;
  if (archetype === 'fog_shadow') {
    maxSpeedDrop = 0.48;
    maxTeleDrop = 0.45;
  } else if (archetype === 'cave_dweller') {
    maxSpeedDrop = 0.42;
    maxTeleDrop = 0.38;
  } else if (archetype === 'ancient_mutant') {
    maxSpeedDrop = 0.1;
    maxTeleDrop = 0.08;
  }
  const speedScale = Number(Math.max(0.5, 1 - maxSpeedDrop * (0.35 + prox * 0.65)).toFixed(3));
  const telegraphSlowScale = Number(Math.max(0.52, 1 - maxTeleDrop * (0.35 + prox * 0.65)).toFixed(3));
  return { speedScale, telegraphSlowScale, dazzled: true };
}

export interface PackAlertPropagation {
  propagatedAlert: number;
  shouldInvestigate: boolean;
  effectiveRange: number;
}

/**
 * Pure, NaN-safe pack coordination & acoustic alert propagation between Middle Atlas creatures.
 */
export function computePackAlertPropagation(
  sourceAlertnessRaw: number,
  distanceBetweenRaw: number,
  nightFactorRaw = 0.5,
  pulseTriggered = false
): PackAlertPropagation {
  const srcAlert = Number.isFinite(sourceAlertnessRaw)
    ? Math.max(0, Math.min(1, sourceAlertnessRaw))
    : 0;
  const dist = Number.isFinite(distanceBetweenRaw) ? Math.max(0, distanceBetweenRaw) : 999;
  const night = Number.isFinite(nightFactorRaw) ? Math.max(0, Math.min(1, nightFactorRaw)) : 0.5;

  const effectiveRange = Number((18 + night * 10 + (pulseTriggered ? 12 : 0)).toFixed(2));
  if (dist >= effectiveRange || (srcAlert < 0.35 && !pulseTriggered)) {
    return { propagatedAlert: 0, shouldInvestigate: false, effectiveRange };
  }

  const falloff = Math.max(0, 1 - dist / effectiveRange);
  const baseSignal = pulseTriggered ? Math.max(srcAlert, 0.78) : srcAlert;
  const nightBoost = 0.85 + night * 0.35;
  const propagatedAlert = Number(Math.min(1, baseSignal * falloff * nightBoost * 0.75).toFixed(3));
  return {
    propagatedAlert,
    shouldInvestigate: propagatedAlert >= 0.24,
    effectiveRange,
  };
}


export interface LanternAvoidanceVector {
  steerX: number;
  steerZ: number;
  avoidWeight: number;
  active: boolean;
}

/**
 * Pure, NaN-safe light-cone & brazier flanking avoidance vector for Middle Atlas shadow creatures.
 * Blends radial repulsion with a tangential flanking stride so creatures circle warily around
 * active lantern light and lit braziers rather than stalling rigidly in place.
 */
export function computeLanternAvoidanceVector(
  creatureXRaw: number,
  creatureZRaw: number,
  lightXRaw: number,
  lightZRaw: number,
  lightRadiusRaw: number,
  lightActive: boolean
): LanternAvoidanceVector {
  if (
    !lightActive ||
    !Number.isFinite(creatureXRaw) ||
    !Number.isFinite(creatureZRaw) ||
    !Number.isFinite(lightXRaw) ||
    !Number.isFinite(lightZRaw) ||
    !Number.isFinite(lightRadiusRaw) ||
    lightRadiusRaw <= 0.25
  ) {
    return { steerX: 0, steerZ: 0, avoidWeight: 0, active: false };
  }

  const radius = Math.min(28, lightRadiusRaw);
  const dx = creatureXRaw - lightXRaw;
  const dz = creatureZRaw - lightZRaw;
  const dist = Math.hypot(dx, dz);
  if (dist >= radius) {
    return { steerX: 0, steerZ: 0, avoidWeight: 0, active: false };
  }

  const safeDist = Math.max(0.05, dist);
  const nx = dist < 0.05 ? 1 : dx / safeDist;
  const nz = dist < 0.05 ? 0 : dz / safeDist;
  const rx = nx * 0.72 - nz * 0.694;
  const rz = nz * 0.72 + nx * 0.694;
  const len = Math.hypot(rx, rz) || 1;
  const avoidWeight = Number(Math.max(0, Math.min(1, 1 - dist / radius)).toFixed(3));

  return {
    steerX: Number(((rx / len) * avoidWeight).toFixed(4)),
    steerZ: Number(((rz / len) * avoidWeight).toFixed(4)),
    avoidWeight,
    active: avoidWeight > 0.02,
  };
}


export interface AmbushStalkPace {
  speedMultiplier: number;
  phase: 'creep' | 'stalk' | 'pounce';
  whisperThreatBoost: number;
}

/**
 * Pure, NaN-safe predator ambush pacing evaluator for shadow & fog stalkers.
 * Slows creature approach to an eerie creep in mist/cover (7.5..22m) before bursting into
 * a sudden pounce (< 7.5m) when closing in on Ayyur.
 */
export function computeAmbushStalkPace(
  distToPlayerRaw: number,
  fogVisibilityRaw: number,
  playerHasLineOfSight: boolean,
  archetype: CreatureArchetype = 'fog_shadow'
): AmbushStalkPace {
  const dist = Number.isFinite(distToPlayerRaw) ? Math.max(0, distToPlayerRaw) : 25;
  const vis = Number.isFinite(fogVisibilityRaw) ? Math.max(0.15, Math.min(1, fogVisibilityRaw)) : 0.7;
  const stealthBonus = archetype === 'fog_shadow' || archetype === 'cave_dweller' ? 1.0 : 0.82;

  if (dist < 7.5) {
    const closeness = 1 - dist / 7.5;
    const speedMultiplier = Number(Math.min(1.32, 1.14 + closeness * 0.18).toFixed(3));
    return {
      speedMultiplier,
      phase: 'pounce',
      whisperThreatBoost: Number((0.28 * stealthBonus).toFixed(3)),
    };
  }

  if (dist <= 22 && (!playerHasLineOfSight || vis < 0.55)) {
    const fogFactor = Math.max(0, Math.min(1, (0.75 - vis) / 0.6));
    const coverSlow = !playerHasLineOfSight ? 0.08 : 0;
    const speedMultiplier = Number(
      Math.max(0.38, Math.min(0.76, 0.68 - fogFactor * 0.24 - coverSlow)).toFixed(3)
    );
    const whisperThreatBoost = Number(
      Math.min(0.35, (0.18 + fogFactor * 0.17) * stealthBonus).toFixed(3)
    );
    return {
      speedMultiplier,
      phase: 'creep',
      whisperThreatBoost,
    };
  }

  return {
    speedMultiplier: 1.0,
    phase: 'stalk',
    whisperThreatBoost: 0.06,
  };
}


export interface SoundDecoyDistractionProfile {
  isDistracted: boolean;
  durationSec: number;
  investigationRadius: number;
  priorityScore: number;
}

/**
 * Pure, NaN-safe acoustic decoy evaluator for stealth play.
 * Determines whether a thrown stone or noise lure pulls a nearby Atlas creature off patrol,
 * accounting for archetype hearing sensitivity and current chase alert level.
 */
export function computeSoundDecoyDistraction(
  distToDecoyRaw: number,
  decoyLoudnessRaw: number,
  currentAlertRaw: number,
  archetype: CreatureArchetype = 'fog_shadow'
): SoundDecoyDistractionProfile {
  const dist = Number.isFinite(distToDecoyRaw) ? Math.max(0, distToDecoyRaw) : 999;
  const loudness = Number.isFinite(decoyLoudnessRaw)
    ? Math.max(0, Math.min(1, decoyLoudnessRaw))
    : 0;
  const alert = Number.isFinite(currentAlertRaw)
    ? Math.max(0, Math.min(1, currentAlertRaw))
    : 0;

  const hearingFactor =
    archetype === 'cave_dweller' || archetype === 'fog_shadow' ? 1.15 : 0.95;
  const investigationRadius = Number(
    Math.max(10, Math.min(34, (12 + loudness * 18) * hearingFactor)).toFixed(2)
  );

  if (loudness < 0.15 || dist > investigationRadius) {
    return {
      isDistracted: false,
      durationSec: 0,
      investigationRadius,
      priorityScore: 0,
    };
  }

  const prox = Math.max(0, 1 - dist / investigationRadius);
  const rawPriority = (loudness * 0.65 + prox * 0.45) * hearingFactor - alert * 0.45;
  const priorityScore = Number(Math.max(0, Math.min(1, rawPriority)).toFixed(3));

  const chaseResistant = alert >= 0.85 && (loudness < 0.75 || dist > 14);
  if (chaseResistant || priorityScore < 0.22) {
    return {
      isDistracted: false,
      durationSec: 0,
      investigationRadius,
      priorityScore,
    };
  }

  const durationSec = Number(
    Math.max(3.5, Math.min(11.5, 3.8 + priorityScore * 7.2)).toFixed(2)
  );

  return {
    isDistracted: true,
    durationSec,
    investigationRadius,
    priorityScore,
  };
}


export interface TerritoryPatrolSpeedProfile {
  speedMultiplier: number;
  alertnessBias: number;
  mode: 'recovering' | 'prowl' | 'aggressive_patrol';
}

/**
 * Pure, NaN-safe territory patrol pace modulator for Atlas shadow creatures.
 * Slows creatures recovering from an Amanar defensive pulse stun, while heightening
 * patrol speed and alertness during deep night darkness and elevated player dread.
 */
export function computeTerritoryPatrolSpeed(
  darknessRaw: number,
  dreadRaw: number,
  stunRecoverySecRaw = 0
): TerritoryPatrolSpeedProfile {
  const darkness = Number.isFinite(darknessRaw) ? Math.max(0, Math.min(1, darknessRaw)) : 0.3;
  const dread = Number.isFinite(dreadRaw) ? Math.max(0, Math.min(1, dreadRaw)) : 0;
  const stun = Number.isFinite(stunRecoverySecRaw) ? Math.max(0, Math.min(10, stunRecoverySecRaw)) : 0;

  if (stun > 0.05) {
    const stunNorm = Math.min(1, stun / 4.0);
    const speedMultiplier = Number(Math.max(0.45, Math.min(0.85, 0.85 - stunNorm * 0.4)).toFixed(3));
    const alertnessBias = Number(Math.max(0.4, Math.min(0.8, 0.8 - stunNorm * 0.4)).toFixed(3));
    return {
      speedMultiplier,
      alertnessBias,
      mode: 'recovering',
    };
  }

  const speedMultiplier = Number(
    Math.max(0.85, Math.min(1.35, 0.88 + darkness * 0.25 + dread * 0.22)).toFixed(3)
  );
  const alertnessBias = Number(
    Math.max(0.85, Math.min(1.45, 0.9 + darkness * 0.3 + dread * 0.25)).toFixed(3)
  );
  const mode: 'prowl' | 'aggressive_patrol' =
    speedMultiplier >= 1.16 ? 'aggressive_patrol' : 'prowl';

  return {
    speedMultiplier,
    alertnessBias,
    mode,
  };
}


export interface StalkerLineOfSightMemoryProfile {
  memoryConfidence: number;
  state: 'locked' | 'searching' | 'lost';
  remainingSearchSec: number;
}

/**
 * Pure, NaN-safe stalker line-of-sight memory decay evaluator.
 * Drops last-known position confidence when Ayyur breaks sight behind Atlas boulders or cedar trunks,
 * decaying faster when crouching in stealth with a dimmed lantern.
 */
export function computeStalkerLineOfSightMemory(
  secondsOutOfSightRaw: number,
  hasDirectSight: boolean,
  playerStealthFactorRaw = 0
): StalkerLineOfSightMemoryProfile {
  if (hasDirectSight) {
    return {
      memoryConfidence: 1.0,
      state: 'locked',
      remainingSearchSec: 8.0,
    };
  }

  const outSec = Number.isFinite(secondsOutOfSightRaw)
    ? Math.max(0, secondsOutOfSightRaw)
    : 0;
  const stealth = Number.isFinite(playerStealthFactorRaw)
    ? Math.max(0, Math.min(1, playerStealthFactorRaw))
    : 0;

  const decayRate = 0.125 * (1 + stealth * 0.85);
  const memoryConfidence = Number(Math.max(0, Math.min(1, 1 - outSec * decayRate)).toFixed(3));
  const state: 'searching' | 'lost' = memoryConfidence >= 0.2 ? 'searching' : 'lost';
  const remainingSearchSec =
    state === 'lost'
      ? 0
      : Number(Math.max(0, Math.min(8.0, ((memoryConfidence - 0.2) / decayRate))).toFixed(2));

  return {
    memoryConfidence,
    state,
    remainingSearchSec,
  };
}
