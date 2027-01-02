import { BiomeId } from './types';

export interface BiomeInfo {
  id: BiomeId;
  title: string;
  amazighName: string;
  centerX: number;
  centerZ: number;
  weatherLabel: string;
  ambientTempC: number;
  fogDensity: number;
  fogColorHex: number;
}

export const BIOME_CATALOG: Record<BiomeId, BiomeInfo> = {
  village: {
    id: 'village',
    title: 'القرية الجبلية المهجورة',
    amazighName: 'تيزي نْ إغرم',
    centerX: 0,
    centerZ: 34,
    weatherLabel: 'نسيم الغسق الجبلي البارد',
    ambientTempC: 6,
    fogDensity: 0.011,
    fogColorHex: 0x151b24,
  },
  cedar_forest: {
    id: 'cedar_forest',
    title: 'غابة الأرز العتيقة',
    amazighName: 'تاكانت نْ إدكل',
    centerX: -48,
    centerZ: 12,
    weatherLabel: 'ضباب الأرز المتصاعد',
    ambientTempC: 4,
    fogDensity: 0.017,
    fogColorHex: 0x121c1d,
  },
  valley_waterfall: {
    id: 'valley_waterfall',
    title: 'الوادي والشلالات',
    amazighName: 'آسيف نْ أمان',
    centerX: 48,
    centerZ: 12,
    weatherLabel: 'رذاذ الشلال البارد',
    ambientTempC: 5,
    fogDensity: 0.013,
    fogColorHex: 0x131d27,
  },
  snow_mountains: {
    id: 'snow_mountains',
    title: 'جبال الثلوج العالية',
    amazighName: 'أدرار نْ أودفل',
    centerX: -42,
    centerZ: -44,
    weatherLabel: 'تساقط ثلجي جبلي',
    ambientTempC: -8,
    fogDensity: 0.016,
    fogColorHex: 0x1b2430,
  },
  fog_region: {
    id: 'fog_region',
    title: 'إقليم الضباب الكثيف',
    amazighName: 'تاكوت تامقرانت',
    centerX: 46,
    centerZ: -42,
    weatherLabel: 'ضباب خانق كثيف',
    ambientTempC: 1,
    fogDensity: 0.044,
    fogColorHex: 0x20282c,
  },
  underground_caves: {
    id: 'underground_caves',
    title: 'الكهوف الجوفية المظلمة',
    amazighName: 'إفري نْ تيلاس',
    centerX: 0,
    centerZ: -34,
    weatherLabel: 'هواء جوفي رطب',
    ambientTempC: 3,
    fogDensity: 0.025,
    fogColorHex: 0x0b0f16,
  },
  ancient_city: {
    id: 'ancient_city',
    title: 'المدينة الجوفية العتيقة',
    amazighName: 'إغرم نْ زيك',
    centerX: 0,
    centerZ: -86,
    weatherLabel: 'رنين الأعماق الصخرية',
    ambientTempC: 5,
    fogDensity: 0.018,
    fogColorHex: 0x0c1018,
  },
};

export interface HearthZone {
  id: string;
  name: string;
  x: number;
  z: number;
  radius: number;
}

export const SAFE_HEARTHS: HearthZone[] = [
  { id: 'hearth_village', name: 'موقد ساحة القرية', x: 0, z: 34, radius: 6.5 },
  { id: 'hearth_aksel', name: 'نار مخيم أكسل في الأرز', x: -46, z: 22, radius: 5.5 },
  { id: 'hearth_valley_bridge', name: 'موقد جسر الشلال', x: 37, z: 16, radius: 5.5 },
  { id: 'hearth_shelter', name: 'موقد الملجأ الثلجي', x: -38, z: -38, radius: 5.5 },
  { id: 'hearth_city_terrace', name: 'مجمرة المدينة الجوفية', x: 0, z: -64, radius: 5.5 },
];

export interface InteriorZone {
  id: string;
  name: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  floorY: number;
  ceilingY: number;
}

export interface ColliderCircle {
  id: string;
  x: number;
  z: number;
  radius: number;
  active?: boolean;
}

export interface ColliderBox {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  active?: boolean;
  /** Optional height ceiling for wall-vs-camera collision clamping (defaults to 4.5m). */
  height?: number;
}

export const WORLD_PLAY_RADIUS = 108;
export const WATER_LEVEL = -0.32;

export function findActiveInteriorZone(
  x: number,
  z: number,
  zones: InteriorZone[]
): InteriorZone | null {
  for (let i = 0; i < zones.length; i++) {
    const zBox = zones[i];
    if (x >= zBox.minX && x <= zBox.maxX && z >= zBox.minZ && z <= zBox.maxZ) {
      return zBox;
    }
  }
  return null;
}

/**
 * Ray-vs-AABB 2D slab check from player head (ox, oz) to desired camera (tx, tz).
 * Pulls the camera smoothly inward whenever a wall or solid house barrier sits between them,
 * preventing camera clipping outside rooms or through masonry walls.
 */
export function clampCameraAgainstWallBoxes(
  ox: number,
  oz: number,
  tx: number,
  tz: number,
  boxes: ColliderBox[],
  margin = 0.42
): { x: number; z: number; clipped: boolean } {
  const dx = tx - ox;
  const dz = tz - oz;
  const totalLen = Math.hypot(dx, dz);
  if (totalLen < 0.05) return { x: tx, z: tz, clipped: false };

  let bestT = 1.0;
  let clipped = false;

  for (let i = 0; i < boxes.length; i++) {
    const b = boxes[i];
    if (b.active === false) continue;
    // Skip low furniture or dwarf walls below eye level
    if (b.height !== undefined && b.height < 1.7) continue;

    const minX = b.minX - margin;
    const maxX = b.maxX + margin;
    const minZ = b.minZ - margin;
    const maxZ = b.maxZ + margin;

    let tmin = 0.0;
    let tmax = bestT;

    if (Math.abs(dx) < 1e-6) {
      if (ox < minX || ox > maxX) continue;
    } else {
      const invD = 1.0 / dx;
      let t1 = (minX - ox) * invD;
      let t2 = (maxX - ox) * invD;
      if (t1 > t2) {
        const tmp = t1;
        t1 = t2;
        t2 = tmp;
      }
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) continue;
    }

    if (Math.abs(dz) < 1e-6) {
      if (oz < minZ || oz > maxZ) continue;
    } else {
      const invD = 1.0 / dz;
      let t1 = (minZ - oz) * invD;
      let t2 = (maxZ - oz) * invD;
      if (t1 > t2) {
        const tmp = t1;
        t1 = t2;
        t2 = tmp;
      }
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) continue;
    }

    // If ray origin is already inside the expanded wall box (tmin <= 0.04 && tmax > 0.04),
    // clip to the near side so the camera never passes through to the far side of the wall.
    const originInside =
      ox >= minX && ox <= maxX && oz >= minZ && oz <= maxZ;
    if (originInside && tmax > 0.04) {
      bestT = Math.min(bestT, 0.22);
      clipped = true;
    } else if (tmin > 0.04 && tmin < bestT) {
      bestT = tmin;
      clipped = true;
    }
  }

  if (!clipped) return { x: tx, z: tz, clipped: false };
  const minSafeT = Math.min(bestT, 0.22);
  const safeT = Math.min(bestT, Math.max(minSafeT, bestT - 0.04));
  return {
    x: ox + dx * safeT,
    z: oz + dz * safeT,
    clipped: true,
  };
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function distToSegment(px: number, pz: number, ax: number, az: number, bx: number, bz: number): number {
  const vx = bx - ax;
  const vz = bz - az;
  const wx = px - ax;
  const wz = pz - az;
  const lenSq = vx * vx + vz * vz;
  const t = lenSq > 1e-6 ? Math.max(0, Math.min(1, (wx * vx + wz * vz) / lenSq)) : 0;
  const cx = ax + vx * t;
  const cz = az + vz * t;
  return Math.hypot(px - cx, pz - cz);
}

/**
 * Deterministic Middle Atlas heightfield:
 * - Village plateau around (0, 34) at y ~ 2.0
 * - Cedar forest gently rolling hills to the west (-48, 12)
 * - River valley & waterfall basin to the east (48, 12) with cliff wall behind it
 * - Snow mountain ridge rising to the north-west (-42, -44)
 * - Eerie misty moorland plateau to the north-east (46, -42)
 * - Sunken cave canyon descending north from (0, -14) through (0, -38) into Underground Ancient City (0, -86)
 * - Natural steep mountain rim outside WORLD_PLAY_RADIUS so the world is bounded organically
 */
export function groundHeightAt(rawX: number, rawZ: number): number {
  const x = Number.isFinite(rawX) ? rawX : 0;
  const z = Number.isFinite(rawZ) ? rawZ : 0;
  // Base organic Atlas mountain undulation
  let h =
    2.1 +
    Math.sin(x * 0.038) * Math.cos(z * 0.034) * 2.4 +
    Math.sin(x * 0.092 + 1.2) * Math.sin(z * 0.085 - 0.7) * 0.75 +
    Math.cos((x + z) * 0.025) * 1.1;

  // Village terrace leveling (0, 36)
  const dVillage = Math.hypot(x - 0, z - 36);
  const villageFlat = 1 - smoothstep(14, 28, dVillage);
  h = h * (1 - villageFlat) + 2.0 * villageFlat;

  // Spawn lane & central village path (0, 48 -> 0, 14)
  const dSpawnPath = distToSegment(x, z, 0, 52, 0, 12);
  const spawnFlat = 1 - smoothstep(3.5, 9, dSpawnPath);
  h = h * (1 - spawnFlat) + 2.0 * spawnFlat;

  // Snow Mountains ascent (north-west: -44, -48)
  const dSnow = Math.hypot(x + 44, z + 48);
  const snowLift = (1 - smoothstep(12, 46, dSnow)) * 8.5;
  h += snowLift;
  // Flatten mountain shelter terrace (-38, -38)
  const dShelter = Math.hypot(x + 38, z + 38);
  const shelterFlat = 1 - smoothstep(5, 11, dShelter);
  h = h * (1 - shelterFlat) + 7.2 * shelterFlat;

  // Valley & Waterfall river channel + tranquil plunge pool + Middle Atlas Alpine Lake (Aguelmam)
  const dRiver = distToSegment(x, z, 54, -8, 45, 36);
  const riverCarve = (1 - smoothstep(4.2, 13.5, dRiver)) * 4.5;
  h -= riverCarve;

  // Wide serene alpine lake basin centered around (48, 27) with organic scalloped shoreline
  const lakeAngle = Math.atan2(z - 27, x - 48);
  const lakeShoreWarp = 1 + 0.14 * Math.sin(lakeAngle * 3 + 0.6) + 0.08 * Math.cos(lakeAngle * 5 - 0.4);
  const dLake = Math.hypot((x - 48) / (15.8 * lakeShoreWarp), (z - 27) / (13.4 * lakeShoreWarp));
  const lakeMask = 1 - smoothstep(0.42, 1.18, dLake);
  // Smooth bowl descending to -2.75m at lake center while keeping gentle crystal-clear pebbled shallows
  const lakeBed = -2.75 + smoothstep(0.0, 0.95, dLake) * 2.15;
  h = h * (1 - lakeMask * 0.92) + Math.min(h, lakeBed) * (lakeMask * 0.92);

  // Waterfall cliff rise behind river source (east-north-east: 68, -4)
  const dCliff = Math.hypot(x - 68, z + 4);
  h += (1 - smoothstep(6, 22, dCliff)) * 13.0;

  // Calm turquoise waterfall plunge pool centered at (50.5, 4.5) carved cleanly at the cliff foot
  const dPool = Math.hypot((x - 50.5) / 8.2, (z - 4.5) / 7.2);
  const poolMask = 1 - smoothstep(0.35, 1.15, dPool);
  h = h * (1 - poolMask * 0.92) + Math.min(h, -2.35) * (poolMask * 0.92);

  // Underground Cave Chasm & Ancient City Basin (north center: x ~ 0, z < -14)
  const dCaveGorge = distToSegment(x, z, 0, -14, 0, -56);
  const caveT = smoothstep(-10, -28, z);
  const caveFloorMask = (1 - smoothstep(9.5, 19, dCaveGorge)) * caveT;
  h = h * (1 - caveFloorMask) + -4.5 * caveFloorMask;

  // Underground Ancient City grand amphitheater plateau (0, -84)
  const dCity = Math.hypot(x - 0, z + 84);
  const cityFlat = 1 - smoothstep(19, 30, dCity);
  h = h * (1 - cityFlat) + -5.5 * cityFlat;

  // Fog region sunken eerie hollow (46, -44)
  const dFog = Math.hypot(x - 46, z + 44);
  const fogFlat = 1 - smoothstep(12, 26, dFog);
  h = h * (1 - fogFlat) + 1.6 * fogFlat;

  // Smooth connected trail corridors so walking between every biome is never blocked by jagged slopes
  const trailSegments: [number, number, number, number][] = [
    [0, 34, -46, 18], // Village -> Cedar Forest
    [-46, 18, -38, -38], // Cedar Forest -> Snow Mountains
    [0, 34, 42, 14], // Village -> Valley & Waterfall Bridge
    [46, 10, 46, -42], // Valley -> Fog Region
    [0, 18, 0, -34], // Village -> Cave Entrance
    [0, -34, 0, -84], // Caves -> Ancient City
    [-38, -38, 0, -34], // Snow Pass -> Cave Chasm rim
    [46, -42, 0, -34], // Fog Pass -> Cave Chasm rim
  ];
  let minTrail = 999;
  for (const [ax, az, bx, bz] of trailSegments) {
    const d = distToSegment(x, z, ax, az, bx, bz);
    if (d < minTrail) minTrail = d;
  }
  if (minTrail < 4.5) {
    // Soften high-frequency roughness right along trails
    const smoothFactor = 1 - smoothstep(1.8, 4.5, minTrail);
    const fineNoise = Math.sin(x * 0.092 + 1.2) * Math.sin(z * 0.085 - 0.7) * 0.75;
    h -= fineNoise * smoothFactor * 0.85;
  }

  // Natural Atlas mountain ring outside playable perimeter
  const radial = Math.hypot(x, z);
  if (radial > WORLD_PLAY_RADIUS - 8) {
    const rim = smoothstep(WORLD_PLAY_RADIUS - 8, WORLD_PLAY_RADIUS + 42, radial);
    const peakDetail = 1 + 0.45 * Math.sin(Math.atan2(z, x) * 9 + radial * 0.06);
    h += rim * rim * 38 * peakDetail;
  }

  return h;
}

/**
 * Returns positive depth (in meters) below the tranquil lake/river surface at (x, z), or 0 on dry land.
 */
export function getWaterDepthAt(x: number, z: number): number {
  if (x < 22 || z < -18 || z > 52) return 0;
  const bed = groundHeightAt(x, z);
  return Math.max(0, WATER_LEVEL - bed);
}

export function getBiomeAt(x: number, z: number): BiomeId {
  if (Math.abs(x) < 25 && z < -60) return 'ancient_city';
  if (Math.abs(x) < 22 && z < -16 && z >= -60) return 'underground_caves';
  if (x < -16 && z < -16) return 'snow_mountains';
  if (x > 18 && z < -16) return 'fog_region';
  if (x < -20 && z >= -16) return 'cedar_forest';
  if (x > 20 && z >= -16) return 'valley_waterfall';
  return 'village';
}

export function isPointInSafeHearth(x: number, z: number): HearthZone | null {
  for (const hearth of SAFE_HEARTHS) {
    if (Math.hypot(x - hearth.x, z - hearth.z) <= hearth.radius) {
      return hearth;
    }
  }
  return null;
}

/**
 * Finds the nearest safe hearth fire to (rawX, rawZ) with its distance in meters.
 */
export function findNearestSafeHearth(
  rawX: number,
  rawZ: number
): { hearth: HearthZone; distanceMeters: number } {
  const x = Number.isFinite(rawX) ? rawX : 0;
  const z = Number.isFinite(rawZ) ? rawZ : 0;
  let best = SAFE_HEARTHS[0];
  let bestDist = Infinity;
  for (const hearth of SAFE_HEARTHS) {
    const d = Math.hypot(x - hearth.x, z - hearth.z);
    if (d < bestDist) {
      bestDist = d;
      best = hearth;
    }
  }
  return {
    hearth: best,
    distanceMeters: Math.max(0, Math.round(bestDist)),
  };
}

export function getAltitudeMeters(y: number): number {
  return Math.round(1680 + y * 24);
}

export interface TerrainSlopeSample {
  nx: number;
  ny: number;
  nz: number;
  gradX: number;
  gradZ: number;
  slopeTan: number;
  slopeAngleDeg: number;
}

/**
 * Samples local terrain gradient and surface normal using central finite differences.
 */
export function getTerrainSlope(x: number, z: number): TerrainSlopeSample {
  const eps = 0.6;
  const hx1 = groundHeightAt(x + eps, z);
  const hx0 = groundHeightAt(x - eps, z);
  const hz1 = groundHeightAt(x, z + eps);
  const hz0 = groundHeightAt(x, z - eps);
  const gradX = (hx1 - hx0) / (eps * 2);
  const gradZ = (hz1 - hz0) / (eps * 2);
  const slopeTan = Math.hypot(gradX, gradZ);
  const invLen = 1 / Math.hypot(-gradX, 1, -gradZ);
  return {
    nx: -gradX * invLen,
    ny: invLen,
    nz: -gradZ * invLen,
    gradX,
    gradZ,
    slopeTan,
    slopeAngleDeg: Math.atan(slopeTan) * (180 / Math.PI),
  };
}

export interface SlopeMovementResult {
  vx: number;
  vz: number;
  speedMult: number;
  uphillGrade: number;
  slopeAngleDeg: number;
  slidingDownhill: boolean;
  staminaMult: number;
}

/**
 * Computes realistic Middle Atlas mountain slope physics:
 * - Smoothly slows movement when climbing hills and drains extra sprint stamina
 * - Blocks running straight up steep cliffs (> 36°) by projecting movement along the contour
 * - Gently slides down sheer natural rock faces (> 44°)
 * - Moderates steep downhill speed so Ayyur descends naturally
 */
export interface SurfaceTractionProfile {
  traction: number;
  accelScale: number;
  slideThresholdDeg: number;
  uphillPenaltyMult: number;
}

/**
 * Computes surface traction and slope slip parameters from weather wetness and snow accumulation.
 * Dry ground returns full traction (1.0) and a 44° sheer-slide threshold; icy/muddy storms
 * lower traction and acceleration damping so mountain slopes feel tactile and treacherous.
 */
export function computeSurfaceTraction(
  wetnessRaw?: number,
  snowIntensityRaw?: number,
  slopeAngleDegRaw?: number
): SurfaceTractionProfile {
  const wet = Number.isFinite(wetnessRaw) ? Math.max(0, Math.min(1, wetnessRaw as number)) : 0;
  const snow = Number.isFinite(snowIntensityRaw)
    ? Math.max(0, Math.min(1, snowIntensityRaw as number))
    : 0;
  const slopeDeg = Number.isFinite(slopeAngleDegRaw)
    ? Math.max(0, Math.min(90, slopeAngleDegRaw as number))
    : 0;

  const slickness = Math.min(1, snow * 0.72 + wet * 0.48);
  const slopeFactor = Math.min(1, Math.max(0, (slopeDeg - 10) / 30));
  const traction = Number(
    Math.max(0.62, Math.min(1.0, 1.0 - slickness * (0.26 + slopeFactor * 0.12))).toFixed(3)
  );
  const accelScale = Number(
    Math.max(0.58, Math.min(1.0, 1.0 - slickness * 0.42)).toFixed(3)
  );
  const slideThresholdDeg = Number(Math.max(37, 44 - slickness * 7).toFixed(2));
  const uphillPenaltyMult = Number(Math.min(1.18, 1.0 + slickness * 0.18).toFixed(3));

  return { traction, accelScale, slideThresholdDeg, uphillPenaltyMult };
}

export function computeSlopeMovement(
  rawX: number,
  rawZ: number,
  rawDesiredVx: number,
  rawDesiredVz: number,
  onManmadeDeck = false,
  surfaceWeather?: { wetness?: number; snowIntensity?: number }
): SlopeMovementResult {
  const x = Number.isFinite(rawX) ? rawX : 0;
  const z = Number.isFinite(rawZ) ? rawZ : 0;
  const desiredVx = Number.isFinite(rawDesiredVx) ? rawDesiredVx : 0;
  const desiredVz = Number.isFinite(rawDesiredVz) ? rawDesiredVz : 0;

  if (onManmadeDeck) {
    return {
      vx: desiredVx,
      vz: desiredVz,
      speedMult: 1,
      uphillGrade: 0,
      slopeAngleDeg: 0,
      slidingDownhill: false,
      staminaMult: 1,
    };
  }

  const slope = getTerrainSlope(x, z);
  const surfaceTraction = surfaceWeather
    ? computeSurfaceTraction(surfaceWeather.wetness, surfaceWeather.snowIntensity, slope.slopeAngleDeg)
    : null;
  const speed = Math.hypot(desiredVx, desiredVz);
  let vx = desiredVx;
  let vz = desiredVz;
  let speedMult = 1;
  let uphillGrade = 0;
  let slidingDownhill = false;
  let staminaMult = 1;

  if (speed > 0.001) {
    const dirX = desiredVx / speed;
    const dirZ = desiredVz / speed;
    uphillGrade = slope.gradX * dirX + slope.gradZ * dirZ;

    // Uphill slowdown & realistic climbing effort
    if (uphillGrade > 0.05) {
      const climbEffort = Math.min(1, (uphillGrade - 0.05) / 0.68);
      const slickDrag = surfaceTraction ? surfaceTraction.traction : 1.0;
      const slickStamina = surfaceTraction ? surfaceTraction.uphillPenaltyMult : 1.0;
      speedMult = Math.max(0.28, (1 - climbEffort * 0.66) * (0.75 + 0.25 * slickDrag));
      staminaMult = (1 + Math.min(0.95, uphillGrade * 1.45)) * slickStamina;
      vx *= speedMult;
      vz *= speedMult;
    } else if (uphillGrade < -0.22) {
      // Braced controlled descent on steep downhill slopes
      const downEffort = Math.min(1, (-uphillGrade - 0.22) / 0.55);
      speedMult = 1 - downEffort * 0.18;
      vx *= speedMult;
      vz *= speedMult;
    }

    // Steep cliff (> 36°): cannot sprint straight uphill; redirect along the contour
    if (slope.slopeAngleDeg > 36 && slope.slopeTan > 0.001) {
      const upX = slope.gradX / slope.slopeTan;
      const upZ = slope.gradZ / slope.slopeTan;
      const uphillComp = vx * upX + vz * upZ;
      if (uphillComp > 0) {
        const blockT = Math.min(1, (slope.slopeAngleDeg - 36) / 7);
        vx -= upX * uphillComp * blockT;
        vz -= upZ * uphillComp * blockT;
      }
    }
  }

  // Sheer cliff face (> 44°, or lower when icy/wet): gentle downhill traction loss
  const slideThreshold = surfaceTraction ? surfaceTraction.slideThresholdDeg : 44;
  if (slope.slopeAngleDeg > slideThreshold && slope.slopeTan > 0.001) {
    const downX = -slope.gradX / slope.slopeTan;
    const downZ = -slope.gradZ / slope.slopeTan;
    const slideSpeed = Math.min(3.8, (slope.slopeAngleDeg - slideThreshold) * 0.26 + 0.9);
    vx += downX * slideSpeed;
    vz += downZ * slideSpeed;
    slidingDownhill = true;
  }

  return {
    vx,
    vz,
    speedMult,
    uphillGrade,
    slopeAngleDeg: slope.slopeAngleDeg,
    slidingDownhill,
    staminaMult,
  };
}

/**
 * Resolves circular actor position against circular & AABB world obstacles plus outer mountain boundary.
 * Uses 4 iterative relaxation passes so corner wedges never pop through adjacent walls.
 */
export function resolveWorldCollisions(
  rawX: number,
  rawZ: number,
  rawActorRadius: number,
  circles: ColliderCircle[],
  boxes: ColliderBox[]
): { x: number; z: number; collided: boolean } {
  let nx = Number.isFinite(rawX) ? rawX : 0;
  let nz = Number.isFinite(rawZ) ? rawZ : 0;
  const actorRadius = Number.isFinite(rawActorRadius) ? Math.max(0.05, rawActorRadius) : 0.45;
  let collided = false;
  const maxR = WORLD_PLAY_RADIUS - 3;

  for (let iter = 0; iter < 4; iter++) {
    let passHit = false;

    for (const c of circles) {
      if (c.active === false) continue;
      const dx = nx - c.x;
      const dz = nz - c.z;
      const minDist = actorRadius + c.radius;
      const distSq = dx * dx + dz * dz;
      if (distSq < minDist * minDist) {
        const dist = Math.sqrt(distSq) || 0.0001;
        const push = minDist - dist + 0.0005;
        nx += (dx / dist) * push;
        nz += (dz / dist) * push;
        collided = true;
        passHit = true;
      }
    }

    for (const b of boxes) {
      if (b.active === false) continue;
      const closestX = Math.max(b.minX, Math.min(nx, b.maxX));
      const closestZ = Math.max(b.minZ, Math.min(nz, b.maxZ));
      const dx = nx - closestX;
      const dz = nz - closestZ;
      const distSq = dx * dx + dz * dz;
      if (distSq < actorRadius * actorRadius) {
        collided = true;
        passHit = true;
        if (distSq > 1e-6) {
          const dist = Math.sqrt(distSq);
          const push = actorRadius - dist + 0.0005;
          nx += (dx / dist) * push;
          nz += (dz / dist) * push;
        } else {
          // Inside AABB: push cleanly to nearest exterior face
          const dLeft = Math.abs(nx - b.minX);
          const dRight = Math.abs(b.maxX - nx);
          const dTop = Math.abs(nz - b.minZ);
          const dBottom = Math.abs(b.maxZ - nz);
          const minEdge = Math.min(dLeft, dRight, dTop, dBottom);
          if (minEdge === dLeft) nx = b.minX - actorRadius - 0.001;
          else if (minEdge === dRight) nx = b.maxX + actorRadius + 0.001;
          else if (minEdge === dTop) nz = b.minZ - actorRadius - 0.001;
          else nz = b.maxZ + actorRadius + 0.001;
        }
      }
    }

    // Clamp inside natural mountain bowl perimeter
    const radial = Math.hypot(nx, nz);
    if (radial > maxR) {
      const scale = maxR / radial;
      nx *= scale;
      nz *= scale;
      collided = true;
      passHit = true;
    }

    if (!passHit) break;
  }

  return { x: nx, z: nz, collided };
}

/**
 * Moves an actor from (fromX, fromZ) by (deltaX, deltaZ) using substepped swept collision resolution
 * (max <= 0.11m per micro-step) so sprinting or frame drops can NEVER tunnel through thin walls.
 */
export function moveWithSubsteppedCollisions(
  rawFromX: number,
  rawFromZ: number,
  rawDeltaX: number,
  rawDeltaZ: number,
  rawActorRadius: number,
  circles: ColliderCircle[],
  boxes: ColliderBox[]
): { x: number; z: number; collided: boolean } {
  const fromX = Number.isFinite(rawFromX) ? rawFromX : 0;
  const fromZ = Number.isFinite(rawFromZ) ? rawFromZ : 0;
  const deltaX = Number.isFinite(rawDeltaX) ? rawDeltaX : 0;
  const deltaZ = Number.isFinite(rawDeltaZ) ? rawDeltaZ : 0;
  const actorRadius = Number.isFinite(rawActorRadius) ? Math.max(0.05, rawActorRadius) : 0.45;
  const moveDist = Math.hypot(deltaX, deltaZ);
  const steps = Math.max(1, Math.ceil(moveDist / 0.11));
  const stepX = deltaX / steps;
  const stepZ = deltaZ / steps;
  let cx = fromX;
  let cz = fromZ;
  let anyCollided = false;

  for (let s = 0; s < steps; s++) {
    const res = resolveWorldCollisions(cx + stepX, cz + stepZ, actorRadius, circles, boxes);
    cx = res.x;
    cz = res.z;
    if (res.collided) anyCollided = true;
  }

  return { x: cx, z: cz, collided: anyCollided };
}

/**
 * 2D Slab-Method segment-vs-AABB line-of-sight test for creature stealth & vision.
 * Ignores inactive boxes and low walls/curbs shorter than minObstacleHeight (default 1.35m).
 */
export function hasLineOfSight2D(
  fromX: number,
  fromZ: number,
  toX: number,
  toZ: number,
  boxes: readonly ColliderBox[],
  minObstacleHeight = 1.35
): boolean {
  const dx = toX - fromX;
  const dz = toZ - fromZ;
  if (Math.hypot(dx, dz) < 0.001) return true;

  for (let i = 0; i < boxes.length; i++) {
    const b = boxes[i];
    if (b.active === false) continue;
    if (typeof b.height === 'number' && b.height < minObstacleHeight) continue;

    let tMin = 0;
    let tMax = 1;

    if (Math.abs(dx) < 1e-8) {
      if (fromX < b.minX || fromX > b.maxX) continue;
    } else {
      const invDx = 1 / dx;
      let tx1 = (b.minX - fromX) * invDx;
      let tx2 = (b.maxX - fromX) * invDx;
      if (tx1 > tx2) {
        const tmp = tx1;
        tx1 = tx2;
        tx2 = tmp;
      }
      tMin = Math.max(tMin, tx1);
      tMax = Math.min(tMax, tx2);
      if (tMin > tMax) continue;
    }

    if (Math.abs(dz) < 1e-8) {
      if (fromZ < b.minZ || fromZ > b.maxZ) continue;
    } else {
      const invDz = 1 / dz;
      let tz1 = (b.minZ - fromZ) * invDz;
      let tz2 = (b.maxZ - fromZ) * invDz;
      if (tz1 > tz2) {
        const tmp = tz1;
        tz1 = tz2;
        tz2 = tmp;
      }
      tMin = Math.max(tMin, tz1);
      tMax = Math.min(tMax, tz2);
      if (tMin > tMax) continue;
    }

    if (tMax >= 0 && tMin <= 1) {
      return false;
    }
  }
  return true;
}

export interface SlopeMovementProfile {
  speedMult: number;
  staminaCostMult: number;
  grade: number;
}

/**
 * Pure, NaN-safe Atlas slope movement evaluator.
 * Steep uphill grades slow stride speed and raise stamina effort, while gentle descents add subtle momentum.
 */
export function computeSlopeMovementProfile(
  slope: { nx: number; ny: number; nz: number } | undefined,
  moveDirX: number,
  moveDirZ: number
): SlopeMovementProfile {
  if (
    !slope ||
    !Number.isFinite(slope.nx) ||
    !Number.isFinite(slope.ny) ||
    !Number.isFinite(slope.nz) ||
    !Number.isFinite(moveDirX) ||
    !Number.isFinite(moveDirZ)
  ) {
    return { speedMult: 1.0, staminaCostMult: 1.0, grade: 0 };
  }
  const len = Math.hypot(moveDirX, moveDirZ);
  if (len < 1e-5) {
    return { speedMult: 1.0, staminaCostMult: 1.0, grade: 0 };
  }
  const dx = moveDirX / len;
  const dz = moveDirZ / len;
  // Terrain normal points downhill in XZ, so -(nx*dx + nz*dz) is positive uphill
  const rawGrade = -(slope.nx * dx + slope.nz * dz);
  const grade = Number(Math.max(-1, Math.min(1, rawGrade)).toFixed(3));

  if (grade > 0.08) {
    const excess = grade - 0.08;
    const speedMult = Number(Math.max(0.72, Math.min(1.0, 1.0 - excess * 0.52)).toFixed(3));
    const staminaCostMult = Number(Math.max(1.0, Math.min(1.35, 1.0 + excess * 0.65)).toFixed(3));
    return { speedMult, staminaCostMult, grade };
  }
  if (grade < -0.08) {
    const excess = -grade - 0.08;
    const speedMult = Number(Math.max(1.0, Math.min(1.08, 1.0 + excess * 0.16)).toFixed(3));
    const staminaCostMult = Number(Math.max(0.92, Math.min(1.0, 1.0 - excess * 0.14)).toFixed(3));
    return { speedMult, staminaCostMult, grade };
  }
  return { speedMult: 1.0, staminaCostMult: 1.0, grade };
}

export interface BiomeTransitionBlend {
  primaryBiome: BiomeId;
  secondaryBiome: BiomeId;
  blendWeight: number;
}

/**
 * Pure, NaN-safe biome boundary transition evaluator across the 7 Middle Atlas regions.
 * Probes cardinal neighbors at sampleOffset meters to return a smooth border blendWeight (0..0.5)
 * for seamless fog and atmospheric transitions when crossing between regions.
 */
export function computeBiomeTransitionBlend(
  xRaw: number,
  zRaw: number,
  sampleOffsetRaw = 8
): BiomeTransitionBlend {
  const x = Number.isFinite(xRaw) ? xRaw : 0;
  const z = Number.isFinite(zRaw) ? zRaw : 0;
  const offset =
    Number.isFinite(sampleOffsetRaw) && sampleOffsetRaw > 0
      ? Math.max(2, Math.min(24, sampleOffsetRaw))
      : 8;

  const primaryBiome = getBiomeAt(x, z);
  const neighbors: BiomeId[] = [
    getBiomeAt(x + offset, z),
    getBiomeAt(x - offset, z),
    getBiomeAt(x, z + offset),
    getBiomeAt(x, z - offset),
  ];

  const counts = new Map<BiomeId, number>();
  for (const nb of neighbors) {
    if (nb !== primaryBiome) {
      counts.set(nb, (counts.get(nb) ?? 0) + 1);
    }
  }

  let secondaryBiome: BiomeId = primaryBiome;
  let bestCount = 0;
  counts.forEach((cnt, bId) => {
    if (cnt > bestCount) {
      bestCount = cnt;
      secondaryBiome = bId;
    }
  });

  const blendWeight = Number(Math.min(0.5, (bestCount / 4) * 0.5).toFixed(3));
  return { primaryBiome, secondaryBiome, blendWeight };
}


export interface SanctuaryBearing {
  name: string;
  distanceMeters: number;
  bearingDeg: number;
  directionLabel: string;
  x: number;
  z: number;
}

const ARABIC_COMPASS_8 = [
  'شمال',
  'شمال شرق',
  'شرق',
  'جنوب شرق',
  'جنوب',
  'جنوب غرب',
  'غرب',
  'شمال غرب',
] as const;

/**
 * Pure, NaN-safe evaluator returning distance, compass bearing (0..359°), and Arabic cardinal direction
 * to the nearest safe hearth or lit trail brazier for survival orientation in storms and high dread.
 */
export function computeNearestSanctuaryBearing(
  rawX: number,
  rawZ: number,
  extraSanctuaries?: ReadonlyArray<{ name: string; x: number; z: number }>
): SanctuaryBearing {
  const x = Number.isFinite(rawX) ? rawX : 0;
  const z = Number.isFinite(rawZ) ? rawZ : 0;

  let bestName = SAFE_HEARTHS[0].name;
  let bestX = SAFE_HEARTHS[0].x;
  let bestZ = SAFE_HEARTHS[0].z;
  let bestDist = Infinity;

  for (const h of SAFE_HEARTHS) {
    const d = Math.hypot(h.x - x, h.z - z);
    if (d < bestDist) {
      bestDist = d;
      bestName = h.name;
      bestX = h.x;
      bestZ = h.z;
    }
  }

  if (Array.isArray(extraSanctuaries)) {
    for (const s of extraSanctuaries) {
      if (!s || !Number.isFinite(s.x) || !Number.isFinite(s.z)) continue;
      const d = Math.hypot(s.x - x, s.z - z);
      if (d < bestDist) {
        bestDist = d;
        bestName = s.name || 'موقد درب';
        bestX = s.x;
        bestZ = s.z;
      }
    }
  }

  const dx = bestX - x;
  const dz = bestZ - z;
  // World North is -Z, East is +X
  const rawDeg = (Math.atan2(dx, -dz) * 180) / Math.PI;
  const bearingDeg = Math.round(((rawDeg % 360) + 360) % 360) % 360;
  const dirIdx = Math.round(bearingDeg / 45) % 8;

  return {
    name: bestName,
    distanceMeters: Math.max(0, Math.round(bestDist)),
    bearingDeg,
    directionLabel: ARABIC_COMPASS_8[dirIdx],
    x: bestX,
    z: bestZ,
  };
}


export interface SnowDriftProfile {
  depthMeters: number;
  speedMultiplier: number;
  sinkOffsetY: number;
  isDeepDrift: boolean;
}

/**
 * Pure, NaN-safe mountain snow-drift depth & wading resistance evaluator.
 * Produces deterministic wind-sculpted snowbanks on high Middle Atlas snow passes (snow_mountains)
 * while leaving lower valleys and subterranean chambers unobstructed.
 */
export function computeSnowDriftDepth(
  rawX: number,
  rawZ: number,
  snowIntensityRaw = 0.5,
  windStrengthRaw = 0.4
): SnowDriftProfile {
  const x = Number.isFinite(rawX) ? rawX : 0;
  const z = Number.isFinite(rawZ) ? rawZ : 0;
  const biome = getBiomeAt(x, z);
  if (biome !== 'snow_mountains') {
    return { depthMeters: 0, speedMultiplier: 1.0, sinkOffsetY: 0, isDeepDrift: false };
  }

  const snow = Number.isFinite(snowIntensityRaw) ? Math.max(0, Math.min(1, snowIntensityRaw)) : 0.5;
  const wind = Number.isFinite(windStrengthRaw) ? Math.max(0, Math.min(2, windStrengthRaw)) : 0.4;

  const ridgeWave = 0.5 + 0.5 * Math.sin(x * 0.14 + z * 0.11) * Math.cos(x * 0.07 - z * 0.16);
  const rawDepth = (0.14 + ridgeWave * 0.34) * (0.72 + snow * 0.38) * (0.85 + Math.min(1, wind) * 0.25);
  const depthMeters = Number(Math.max(0.05, Math.min(0.65, rawDepth)).toFixed(3));
  const speedMultiplier = Number(Math.max(0.72, Math.min(1.0, 1.0 - depthMeters * 0.42)).toFixed(3));
  const sinkOffsetY = Number(Math.min(0.18, depthMeters * 0.28).toFixed(3));

  return {
    depthMeters,
    speedMultiplier,
    sinkOffsetY,
    isDeepDrift: depthMeters >= 0.36,
  };
}


export interface CliffEdgeWarningProfile {
  dropMeters: number;
  dangerIntensity: number;
  isNearCliff: boolean;
  severity: 'safe' | 'caution' | 'critical';
  warningLabel: string;
}

/**
 * Pure, NaN-safe cliff-edge lookahead detector for Middle Atlas mountain trails.
 * Probes terrain height ahead of Ayyur's travel vector to trigger early visual/tactile warnings
 * before stepping off steep gorges or alpine ledges.
 */
export function computeCliffEdgeWarning(
  rawX: number,
  rawZ: number,
  dirXRaw: number,
  dirZRaw: number,
  probeDistRaw = 2.4
): CliffEdgeWarningProfile {
  const x = Number.isFinite(rawX) ? rawX : 0;
  const z = Number.isFinite(rawZ) ? rawZ : 0;
  const dx = Number.isFinite(dirXRaw) ? dirXRaw : 0;
  const dz = Number.isFinite(dirZRaw) ? dirZRaw : 0;
  const len = Math.hypot(dx, dz);
  if (len < 1e-4) {
    return {
      dropMeters: 0,
      dangerIntensity: 0,
      isNearCliff: false,
      severity: 'safe',
      warningLabel: '',
    };
  }

  const nx = dx / len;
  const nz = dz / len;
  const probeDist = Number.isFinite(probeDistRaw)
    ? Math.max(0.8, Math.min(5.0, probeDistRaw))
    : 2.4;

  const hNow = groundHeightAt(x, z);
  const hMid = groundHeightAt(x + nx * probeDist * 0.55, z + nz * probeDist * 0.55);
  const hFar = groundHeightAt(x + nx * probeDist, z + nz * probeDist);
  const minAhead = Math.min(hMid, hFar);
  const dropMeters = Number(Math.max(0, hNow - minAhead).toFixed(3));
  const dangerIntensity = Number(
    Math.max(0, Math.min(1, (dropMeters - 1.8) / 5.2)).toFixed(3)
  );
  const isNearCliff = dropMeters >= 2.2;
  const severity: 'safe' | 'caution' | 'critical' =
    dropMeters >= 4.5 ? 'critical' : isNearCliff ? 'caution' : 'safe';
  const warningLabel =
    severity === 'critical'
      ? 'حافة هاوية خطرة!'
      : severity === 'caution'
        ? 'منحدر حاد أمامك'
        : '';

  return {
    dropMeters,
    dangerIntensity,
    isNearCliff,
    severity,
    warningLabel,
  };
}


export interface AvalancheZoneRiskProfile {
  riskScore: number;
  rumbleIntensity: number;
  isDangerZone: boolean;
  isTriggered: boolean;
  warningLabel: string;
}

/**
 * Pure, NaN-safe alpine snow-slide & avalanche trigger evaluator for steep Middle Atlas chutes.
 * Combines slope steepness, accumulated snowpack depth, and kinetic/pulse noise impulses
 * to warn Ayyur before destabilizing an alpine ridge.
 */
export function computeAvalancheZoneRisk(
  biome: BiomeId,
  slopeDegRaw: number,
  snowDepthRaw: number,
  noiseImpulseRaw = 0
): AvalancheZoneRiskProfile {
  if (biome !== 'snow_mountains') {
    return {
      riskScore: 0,
      rumbleIntensity: 0,
      isDangerZone: false,
      isTriggered: false,
      warningLabel: '',
    };
  }

  const slope = Number.isFinite(slopeDegRaw) ? Math.max(0, Math.min(65, slopeDegRaw)) : 0;
  const depth = Number.isFinite(snowDepthRaw) ? Math.max(0, Math.min(0.65, snowDepthRaw)) : 0;
  const impulse = Number.isFinite(noiseImpulseRaw)
    ? Math.max(0, Math.min(1, noiseImpulseRaw))
    : 0;

  if (slope < 24 || depth < 0.15) {
    return {
      riskScore: 0,
      rumbleIntensity: 0,
      isDangerZone: false,
      isTriggered: false,
      warningLabel: '',
    };
  }

  const slopeFactor = Math.min(1, (slope - 24) / 26);
  const depthFactor = Math.min(1, (depth - 0.15) / 0.45);
  const rawRisk = slopeFactor * 0.44 + depthFactor * 0.31 + impulse * 0.35;
  const riskScore = Number(Math.max(0, Math.min(1, rawRisk)).toFixed(3));
  const isDangerZone = riskScore >= 0.45;
  const isTriggered = riskScore >= 0.82;
  const rumbleIntensity = isDangerZone
    ? Number(Math.max(0.15, Math.min(1, (riskScore - 0.35) / 0.65)).toFixed(3))
    : 0;
  const warningLabel = isTriggered
    ? 'انهيار ثلجي وشيك!'
    : isDangerZone
      ? 'ثلوج غير مستقرة — تحرّك بهدوء'
      : '';

  return {
    riskScore,
    rumbleIntensity,
    isDangerZone,
    isTriggered,
    warningLabel,
  };
}


export interface StreamCrossingDepthProfile {
  depthMeters: number;
  currentPushN: number;
  wadeSpeedMult: number;
  slipRisk: number;
  inStream: boolean;
}

/**
 * Pure, NaN-safe mountain stream wading depth, current pushback, and slippery-stone risk evaluator.
 * Models parabolic Middle Atlas stream beds that swell and quicken during heavy rain runoff.
 */
export function computeStreamCrossingDepth(
  distFromChannelCenterRaw: number,
  channelHalfWidthRaw = 4.2,
  stormFlowFactorRaw = 0
): StreamCrossingDepthProfile {
  const halfWidth =
    Number.isFinite(channelHalfWidthRaw) && channelHalfWidthRaw > 0.5 ? channelHalfWidthRaw : 4.2;
  const dist = Number.isFinite(distFromChannelCenterRaw)
    ? Math.abs(distFromChannelCenterRaw)
    : halfWidth + 5;
  const storm = Number.isFinite(stormFlowFactorRaw)
    ? Math.max(0, Math.min(1, stormFlowFactorRaw))
    : 0;

  const effectiveHalfWidth = halfWidth * (1 + storm * 0.25);
  if (dist >= effectiveHalfWidth) {
    return {
      depthMeters: 0,
      currentPushN: 0,
      wadeSpeedMult: 1.0,
      slipRisk: 0,
      inStream: false,
    };
  }

  const norm = dist / effectiveHalfWidth;
  const profile = Math.max(0, 1 - norm * norm);
  const depthMeters = Number(
    Math.max(0.05, Math.min(1.35, profile * (0.78 + storm * 0.52))).toFixed(3)
  );
  const currentPushN = Number(
    Math.max(0, Math.min(42, profile * (16 + storm * 26))).toFixed(2)
  );
  const wadeSpeedMult = Number(
    Math.max(0.52, Math.min(0.98, 1 - depthMeters * 0.36)).toFixed(3)
  );
  const slipRisk = Number(
    Math.max(0, Math.min(0.85, profile * (0.32 + storm * 0.48))).toFixed(3)
  );

  return {
    depthMeters,
    currentPushN,
    wadeSpeedMult,
    slipRisk,
    inStream: true,
  };
}
