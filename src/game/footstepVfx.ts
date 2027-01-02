import * as THREE from 'three';
import { FootstepSurface } from './soundEngine';

interface PrintSlot {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  age: number;
  maxAge: number;
  baseOpacity: number;
  active: boolean;
}

interface PuffSlot {
  sprite: THREE.Sprite;
  mat: THREE.SpriteMaterial;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  maxAge: number;
  startScale: number;
  endScale: number;
  baseOpacity: number;
  active: boolean;
}

const _upVec = new THREE.Vector3(0, 1, 0);
const _normVec = new THREE.Vector3();
const _alignQuat = new THREE.Quaternion();
const _yawQuat = new THREE.Quaternion();

export interface FootstepVfxWeatherProfile {
  extraPuffs: number;
  scaleMult: number;
  opacityMult: number;
  windDriftX: number;
  windDriftZ: number;
  printDurationMult: number;
}

/**
 * Computes weather-reactive footstep VFX scaling for snow powder kicks, wet splashes,
 * wind-blown drift, and snow-covered footprint fade rates.
 */
export function computeFootstepVfxWeatherProfile(
  surface: FootstepSurface,
  wetnessRaw?: number,
  snowIntensityRaw?: number,
  windStrengthRaw?: number
): FootstepVfxWeatherProfile {
  const wet = Number.isFinite(wetnessRaw) ? Math.max(0, Math.min(1, wetnessRaw as number)) : 0;
  const snow = Number.isFinite(snowIntensityRaw)
    ? Math.max(0, Math.min(1, snowIntensityRaw as number))
    : 0;
  const wind = Number.isFinite(windStrengthRaw)
    ? Math.max(0, Math.min(2.0, windStrengthRaw as number))
    : 0.5;

  const extraPuffs = wet > 0.55 || snow > 0.55 ? 1 : 0;
  const scaleMult = Number(
    Math.max(0.85, Math.min(1.36, 1.0 + snow * 0.22 + wet * 0.16)).toFixed(3)
  );
  const opacityMult = Number(
    Math.max(0.8, Math.min(1.28, 1.0 + snow * 0.18 + wet * 0.14)).toFixed(3)
  );
  const windExcess = Math.max(0, wind - 0.5);
  const windDriftX = Number((windExcess * 0.42).toFixed(3));
  const windDriftZ = Number((windExcess * 0.26).toFixed(3));

  let printDurationMult = 1.0;
  if (surface === 'snow') {
    // Heavy snowfall gradually fills in fresh boot tracks
    printDurationMult = Math.max(0.65, 1.0 - snow * 0.35);
  } else if (surface === 'dirt') {
    // Damp earth holds sharper boot impressions slightly longer
    printDurationMult = Math.min(1.25, 1.0 + wet * 0.25);
  }
  printDurationMult = Number(printDurationMult.toFixed(3));

  return { extraPuffs, scaleMult, opacityMult, windDriftX, windDriftZ, printDurationMult };
}

export interface FootstepKineticProfile {
  densityCount: number;
  opacity: number;
  spreadRadius: number;
  loftBoost: number;
}

/**
 * Pure, NaN-safe helper scaling footstep dust/snow/splash puff density, opacity,
 * lateral spread, and upward loft from terrain surface, stride intensity, wetness, and sprint state.
 */
export function computeFootstepKineticProfile(
  surface: FootstepSurface,
  rawIntensity?: number,
  wetnessRaw?: number,
  isSprinting = false
): FootstepKineticProfile {
  const intensity = Number.isFinite(rawIntensity)
    ? Math.max(0.1, Math.min(2.0, rawIntensity as number))
    : 1.0;
  const wet = Number.isFinite(wetnessRaw)
    ? Math.max(0, Math.min(1, wetnessRaw as number))
    : 0;
  const sprintBonus = isSprinting ? 1 : 0;

  const baseCount =
    surface === 'water'
      ? 3
      : surface === 'snow' || surface === 'dirt'
        ? 2
        : 1;
  const wetExtra = wet >= 0.5 && (surface === 'dirt' || surface === 'stone' || surface === 'water') ? 1 : 0;
  const heavyExtra = sprintBonus === 1 || intensity >= 1.25 ? 1 : 0;
  const densityCount = Math.max(1, Math.min(5, baseCount + wetExtra + heavyExtra));

  const baseOp =
    surface === 'water'
      ? 0.42
      : surface === 'snow'
        ? 0.38
        : surface === 'dirt'
          ? 0.32
          : surface === 'wood'
            ? 0.24
            : 0.22;
  const rawOpacity =
    baseOp * (0.62 + 0.48 * Math.min(1.5, intensity)) +
    wet * 0.1 +
    (isSprinting ? 0.06 : 0);
  const opacity = Number(Math.max(0.14, Math.min(0.72, rawOpacity)).toFixed(3));

  const surfSpread = surface === 'water' ? 1.15 : surface === 'snow' ? 1.08 : 0.92;
  const spreadRadius = Number(
    Math.max(
      0.25,
      Math.min(1.45, surfSpread * (0.45 + 0.42 * intensity + (isSprinting ? 0.18 : 0)))
    ).toFixed(3)
  );

  const surfLoft = surface === 'water' ? 1.18 : surface === 'snow' ? 1.08 : 0.95;
  const loftBoost = Number(
    Math.max(
      0.85,
      Math.min(1.45, surfLoft * (0.88 + 0.16 * Math.min(1.6, intensity) + (isSprinting ? 0.1 : 0)))
    ).toFixed(3)
  );

  return { densityCount, opacity, spreadRadius, loftBoost };
}

function createBootPrintTexture(): THREE.Texture {
  if (typeof document === 'undefined') {
    return new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  }
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 64, 128);
    // Lugged mountain boot sole silhouette (forefoot pad + waist + heel block)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    // Forefoot tread pad
    ctx.beginPath();
    ctx.ellipse(32, 38, 18, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    // Heel tread block
    ctx.beginPath();
    ctx.ellipse(32, 96, 15, 19, 0, 0, Math.PI * 2);
    ctx.fill();
    // Subtle arch bridge
    ctx.fillRect(22, 58, 20, 22);

    // Cut subtle boot lug grooves across sole for crisp close-up detail
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    for (let y = 20; y <= 54; y += 9) {
      ctx.fillRect(14, y, 36, 3);
    }
    ctx.fillRect(16, 86, 32, 3);
    ctx.fillRect(16, 98, 32, 3);
    ctx.globalCompositeOperation = 'source-over';
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createDustPuffTexture(): THREE.Texture {
  if (typeof document === 'undefined') {
    return new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  }
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(32, 32, 3, 32, 32, 30);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
    grad.addColorStop(0.45, 'rgba(255, 255, 255, 0.46)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Zero-GC pooled 3D footstep VFX system:
 * - Spawns terrain-aligned mountain-boot footprints on snow, dirt, and damp earth
 * - Emits subtle surface-matched dust puffs, snow powder kicks, and water splashes under each heel strike
 */
export interface FootstepDustTint {
  colorHex: number;
  opacityScale: number;
}

/**
 * Pure, NaN-safe atmospheric color & opacity tint evaluator for footstep dust, snow powder, and splashes.
 * Darkens earthy dust into rain-soaked mud when wet and cools snow/water highlights at night.
 */
export function computeFootstepDustTint(
  surface: FootstepSurface,
  wetnessRaw = 0,
  nightFactorRaw = 0
): FootstepDustTint {
  const wet = Number.isFinite(wetnessRaw) ? Math.max(0, Math.min(1, wetnessRaw)) : 0;
  const night = Number.isFinite(nightFactorRaw) ? Math.max(0, Math.min(1, nightFactorRaw)) : 0;

  let r = 0xc2;
  let g = 0xab;
  let b = 0x88;
  if (surface === 'snow') {
    r = 0xe8; g = 0xf2; b = 0xfc;
  } else if (surface === 'water') {
    r = 0x9c; g = 0xe3; b = 0xea;
  } else if (surface === 'cave') {
    r = 0x70; g = 0x78; b = 0x84;
  } else if (surface === 'wood') {
    r = 0xa3; g = 0x8b; b = 0x6d;
  }

  // Wet rain darkens earthy surfaces; nocturnal moonlight shifts dust slightly cooler/dimmer
  const wetDarken = surface === 'dirt' || surface === 'stone' || surface === 'wood' ? 1 - wet * 0.28 : 1;
  const nightDim = 1 - night * 0.22;
  const nightBlueLift = surface === 'snow' || surface === 'water' ? 1 + night * 0.06 : 1;

  const fr = Math.max(0, Math.min(255, Math.round(r * wetDarken * nightDim)));
  const fg = Math.max(0, Math.min(255, Math.round(g * wetDarken * nightDim)));
  const fb = Math.max(0, Math.min(255, Math.round(b * wetDarken * nightDim * nightBlueLift)));
  const colorHex = (fr << 16) | (fg << 8) | fb;

  const opacityScale = Number(
    Math.max(0.72, Math.min(1.12, 1.0 + wet * 0.1 - night * 0.14)).toFixed(3)
  );
  return { colorHex, opacityScale };
}


export interface StreamSplashProfile {
  dropletCount: number;
  upwardVelocity: number;
  rippleRadius: number;
  foamOpacity: number;
}

/**
 * Pure, NaN-safe shallow-stream & waterfall wading splash evaluator.
 * Scales droplet spray count, upward velocity, ripple expansion, and foam opacity with water depth and sprint momentum.
 */
export function computeStreamSplashProfile(
  waterDepthRaw: number,
  stepIntensityRaw: number,
  isSprinting: boolean,
  wetnessRaw = 0
): StreamSplashProfile {
  const depth = Number.isFinite(waterDepthRaw) ? Math.max(0, Math.min(1.5, waterDepthRaw)) : 0;
  if (depth <= 0.01) {
    return { dropletCount: 0, upwardVelocity: 0, rippleRadius: 0, foamOpacity: 0 };
  }
  const intensity = Number.isFinite(stepIntensityRaw)
    ? Math.max(0.2, Math.min(2.0, stepIntensityRaw))
    : 1.0;
  const wet = Number.isFinite(wetnessRaw) ? Math.max(0, Math.min(1, wetnessRaw)) : 0;
  const depthNorm = Math.min(1, depth / 0.85);
  const sprintMult = isSprinting ? 1.32 : 1.0;

  const dropletCount = Math.max(
    2,
    Math.min(7, Math.round(2 + depthNorm * 2.6 + (isSprinting ? 1.5 : 0) + (intensity >= 1.2 ? 1 : 0)))
  );
  const upwardVelocity = Number(
    Math.max(0.65, Math.min(2.1, (0.72 + depthNorm * 0.78) * intensity * sprintMult)).toFixed(3)
  );
  const rippleRadius = Number(
    Math.max(0.38, Math.min(1.35, (0.46 + depthNorm * 0.48) * sprintMult + wet * 0.08)).toFixed(3)
  );
  const foamOpacity = Number(
    Math.max(0.22, Math.min(0.78, 0.28 + depthNorm * 0.32 + (isSprinting ? 0.1 : 0) + wet * 0.06)).toFixed(3)
  );
  return { dropletCount, upwardVelocity, rippleRadius, foamOpacity };
}


export interface SnowFootprintDecay {
  lifetimeSeconds: number;
  fadeRateMultiplier: number;
  initialOpacityBoost: number;
}

/**
 * Pure, NaN-safe footprint persistence & weather erasure solver for Ayyur's tracks in snow and mud.
 * Heavy snowfall and mountain gales rapidly fill and erase snow prints, while calm frost preserves them.
 */
export function computeSnowFootprintDecay(
  surface: FootstepSurface,
  snowIntensityRaw = 0,
  windStrengthRaw = 0,
  wetnessRaw = 0
): SnowFootprintDecay {
  const snow = Number.isFinite(snowIntensityRaw) ? Math.max(0, Math.min(1, snowIntensityRaw)) : 0;
  const wind = Number.isFinite(windStrengthRaw) ? Math.max(0, Math.min(2, windStrengthRaw)) : 0;
  const wet = Number.isFinite(wetnessRaw) ? Math.max(0, Math.min(1, wetnessRaw)) : 0;

  if (surface === 'snow') {
    const blizzardFactor = snow * 0.65 + Math.min(1.5, wind) * 0.42;
    const fadeRateMultiplier = Number(Math.max(0.85, Math.min(2.6, 1.0 + blizzardFactor)).toFixed(3));
    const lifetimeSeconds = Number(Math.max(3.6, Math.min(15.0, 12.5 / fadeRateMultiplier)).toFixed(2));
    const initialOpacityBoost = Number(Math.max(0.88, Math.min(1.22, 1.08 - snow * 0.14)).toFixed(3));
    return { lifetimeSeconds, fadeRateMultiplier, initialOpacityBoost };
  }

  if (surface === 'dirt') {
    const mudHold = wet * 0.35;
    const fadeRateMultiplier = Number(Math.max(0.72, Math.min(1.5, 1.0 - mudHold + wind * 0.12)).toFixed(3));
    const lifetimeSeconds = Number(Math.max(4.5, Math.min(11.0, 7.2 / fadeRateMultiplier)).toFixed(2));
    const initialOpacityBoost = Number(Math.max(0.95, Math.min(1.25, 1.0 + wet * 0.22)).toFixed(3));
    return { lifetimeSeconds, fadeRateMultiplier, initialOpacityBoost };
  }

  return { lifetimeSeconds: 3.8, fadeRateMultiplier: 1.0, initialOpacityBoost: 1.0 };
}

export class FootstepVfxSystem {
  public readonly group = new THREE.Group();
  private readonly printGeo: THREE.PlaneGeometry;
  private readonly printTex: THREE.Texture;
  private readonly puffTex: THREE.Texture;
  private readonly prints: PrintSlot[] = [];
  private readonly puffs: PuffSlot[] = [];
  private printCursor = 0;
  private puffCursor = 0;

  constructor(printPoolSize = 30, puffPoolSize = 40) {
    this.group.name = 'Amanar_FootstepVfx';
    this.printTex = createBootPrintTexture();
    this.puffTex = createDustPuffTexture();
    this.printGeo = new THREE.PlaneGeometry(0.18, 0.34);
    this.printGeo.rotateX(-Math.PI / 2);

    for (let i = 0; i < printPoolSize; i++) {
      const mat = new THREE.MeshBasicMaterial({
        map: this.printTex,
        color: 0x2a2118,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      });
      const mesh = new THREE.Mesh(this.printGeo, mat);
      mesh.visible = false;
      mesh.renderOrder = 2;
      this.group.add(mesh);
      this.prints.push({
        mesh,
        mat,
        age: 0,
        maxAge: 6,
        baseOpacity: 0.45,
        active: false,
      });
    }

    for (let i = 0; i < puffPoolSize; i++) {
      const mat = new THREE.SpriteMaterial({
        map: this.puffTex,
        color: 0xc2b29b,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.visible = false;
      this.group.add(sprite);
      this.puffs.push({
        sprite,
        mat,
        vx: 0,
        vy: 0,
        vz: 0,
        age: 0,
        maxAge: 0.6,
        startScale: 0.25,
        endScale: 0.7,
        baseOpacity: 0.35,
        active: false,
      });
    }
  }

  public emitStep(
    x: number,
    y: number,
    z: number,
    yaw: number,
    surface: FootstepSurface,
    footSide: -1 | 1,
    rawIntensity = 1.0,
    normal?: { nx: number; ny: number; nz: number },
    weather?: { wetness?: number; snowIntensity?: number; windStrength?: number; nightFactor?: number },
    isSprinting = false
  ) {
    if (
      !Number.isFinite(x) ||
      !Number.isFinite(y) ||
      !Number.isFinite(z) ||
      !Number.isFinite(yaw)
    ) {
      return;
    }
    const intensity = Number.isFinite(rawIntensity) ? Math.max(0.1, Math.min(2.0, rawIntensity)) : 1.0;
    const weatherProfile = computeFootstepVfxWeatherProfile(
      surface,
      weather?.wetness,
      weather?.snowIntensity,
      weather?.windStrength
    );

    // 1. Spawn terrain-aligned boot print on deformable ground (snow, dirt, dusty stone)
    if (this.prints.length > 0 && (surface === 'snow' || surface === 'dirt' || surface === 'stone' || surface === 'cave')) {
      const slot = this.prints[this.printCursor];
      this.printCursor = (this.printCursor + 1) % this.prints.length;

      slot.active = true;
      slot.age = 0;
      const decayProfile = computeSnowFootprintDecay(
        surface,
        weather?.snowIntensity ?? 0,
        weather?.windStrength ?? 0,
        weather?.wetness ?? 0
      );
      slot.maxAge = decayProfile.lifetimeSeconds * weatherProfile.printDurationMult;
      slot.baseOpacity =
        surface === 'snow'
          ? Math.min(0.74, 0.58 * intensity)
          : surface === 'dirt'
            ? Math.min(0.54, 0.4 * intensity)
            : Math.min(0.28, 0.2 * intensity);

      slot.mat.color.setHex(
        surface === 'snow' ? 0x4b6482 : surface === 'dirt' ? 0x2f2115 : 0x282420
      );
      slot.mat.opacity = slot.baseOpacity;

      slot.mesh.position.set(x, y + 0.032, z);
      slot.mesh.scale.set(footSide < 0 ? 1.12 : -1.12, 1, 1.12);

      if (
        normal &&
        Number.isFinite(normal.nx) &&
        Number.isFinite(normal.ny) &&
        Number.isFinite(normal.nz) &&
        (normal.nx !== 0 || normal.ny !== 0 || normal.nz !== 0)
      ) {
        _normVec.set(normal.nx, normal.ny, normal.nz).normalize();
        _alignQuat.setFromUnitVectors(_upVec, _normVec);
      } else {
        _alignQuat.identity();
      }
      _yawQuat.setFromAxisAngle(_upVec, yaw);
      slot.mesh.quaternion.copy(_alignQuat).multiply(_yawQuat);
      slot.mesh.visible = true;
    }

    // 2. Spawn subtle dust / snow powder / water spray puffs around boot heel
    const kineticProfile = computeFootstepKineticProfile(
      surface,
      intensity,
      weather?.wetness,
      isSprinting
    );
    const streamSplash =
      surface === 'water'
        ? computeStreamSplashProfile(0.32, intensity, isSprinting, weather?.wetness ?? 0)
        : null;
    const puffCount = streamSplash
      ? Math.min(7, streamSplash.dropletCount)
      : Math.min(6, kineticProfile.densityCount + weatherProfile.extraPuffs);
    const dustTint = computeFootstepDustTint(surface, weather?.wetness, weather?.nightFactor);
    const puffColor = dustTint.colorHex;

    if (this.puffs.length === 0) return;
    for (let i = 0; i < puffCount; i++) {
      const puff = this.puffs[this.puffCursor];
      this.puffCursor = (this.puffCursor + 1) % this.puffs.length;

      const angle = yaw + Math.PI + (Math.random() - 0.5) * 1.6;
      const spread = (0.35 + Math.random() * 0.55) * kineticProfile.spreadRadius;
      puff.active = true;
      puff.age = 0;
      puff.maxAge = surface === 'water' ? 0.56 : 0.72 + Math.random() * 0.25;
      puff.vx = Math.sin(angle) * spread + weatherProfile.windDriftX;
      puff.vz = Math.cos(angle) * spread + weatherProfile.windDriftZ;
      puff.vy = streamSplash
        ? streamSplash.upwardVelocity * (0.82 + Math.random() * 0.36)
        : (0.45 + Math.random() * 0.35 * intensity) * kineticProfile.loftBoost;
      puff.startScale = (0.2 + Math.random() * 0.08) * Math.min(1.3, intensity) * weatherProfile.scaleMult;
      puff.endScale = streamSplash
        ? streamSplash.rippleRadius * weatherProfile.scaleMult
        : (surface === 'snow' ? 0.84 : 0.74) * Math.min(1.35, intensity) * weatherProfile.scaleMult;
      puff.baseOpacity = Math.min(0.72, kineticProfile.opacity * weatherProfile.opacityMult);

      puff.mat.color.setHex(puffColor);
      puff.mat.opacity = puff.baseOpacity;
      puff.sprite.position.set(
        x + (Math.random() - 0.5) * 0.08,
        y + 0.07,
        z + (Math.random() - 0.5) * 0.08
      );
      puff.sprite.scale.setScalar(puff.startScale);
      puff.sprite.visible = true;
    }
  }

  public emitLanding(
    x: number,
    y: number,
    z: number,
    yaw: number,
    surface: FootstepSurface,
    normal?: { nx: number; ny: number; nz: number },
    weather?: { wetness?: number; snowIntensity?: number; windStrength?: number }
  ) {
    if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z) || !Number.isFinite(yaw)) {
      return;
    }
    const rightX = Math.cos(yaw);
    const rightZ = -Math.sin(yaw);
    this.emitStep(x - rightX * 0.14, y, z - rightZ * 0.14, yaw, surface, -1, 1.35, normal, weather, true);
    this.emitStep(x + rightX * 0.14, y, z + rightZ * 0.14, yaw, surface, 1, 1.35, normal, weather, true);
  }

  public update(dtRaw: number) {
    if (!Number.isFinite(dtRaw) || dtRaw <= 0) return;
    const dt = Math.min(dtRaw, 0.1);
    for (let i = 0; i < this.prints.length; i++) {
      const p = this.prints[i];
      if (!p.active) continue;
      p.age += dt;
      if (p.age >= p.maxAge) {
        p.active = false;
        p.mesh.visible = false;
      } else {
        const lifeT = p.age / p.maxAge;
        // Hold crisp footprint for first 55% of lifetime then fade smoothly
        const fade = lifeT < 0.55 ? 1 : 1 - (lifeT - 0.55) / 0.45;
        p.mat.opacity = p.baseOpacity * fade;
      }
    }

    for (let i = 0; i < this.puffs.length; i++) {
      const pf = this.puffs[i];
      if (!pf.active) continue;
      pf.age += dt;
      if (pf.age >= pf.maxAge) {
        pf.active = false;
        pf.sprite.visible = false;
      } else {
        const t = pf.age / pf.maxAge;
        pf.sprite.position.x += pf.vx * dt;
        pf.sprite.position.y += pf.vy * dt;
        pf.sprite.position.z += pf.vz * dt;
        pf.vx *= Math.exp(-3.2 * dt);
        pf.vz *= Math.exp(-3.2 * dt);
        pf.vy = Math.max(-0.4, pf.vy - 1.45 * dt);

        const scale = pf.startScale + (pf.endScale - pf.startScale) * (1 - (1 - t) * (1 - t));
        pf.sprite.scale.setScalar(scale);
        pf.mat.opacity = pf.baseOpacity * (1 - t) * (1 - t * 0.4);
      }
    }
  }

  public dispose() {
    this.printGeo.dispose();
    this.printTex.dispose();
    this.puffTex.dispose();
    this.prints.forEach((p) => p.mat.dispose());
    this.puffs.forEach((p) => p.mat.dispose());
  }
}


export interface SplashRippleProfile {
  ringRadiusMeters: number;
  sprayCount: number;
  rippleOpacity: number;
  ringDurationSec: number;
  active: boolean;
}

/**
 * Pure, NaN-safe water-puddle and waterfall-basin footstep splash ripple evaluator.
 * Scales expanding ring radius, droplet spray count, and opacity with landing speed and wetness.
 */
export function computeSplashRippleProfile(
  landingSpeedRaw: number,
  wetnessRaw: number,
  isShallowWater = false
): SplashRippleProfile {
  const speed = Number.isFinite(landingSpeedRaw) ? Math.max(0, Math.min(12, landingSpeedRaw)) : 0;
  const wet = Number.isFinite(wetnessRaw) ? Math.max(0, Math.min(1, wetnessRaw)) : 0;

  if (!isShallowWater && wet < 0.35) {
    return {
      ringRadiusMeters: 0,
      sprayCount: 0,
      rippleOpacity: 0,
      ringDurationSec: 0,
      active: false,
    };
  }

  const waterStrength = isShallowWater ? 1.0 : (wet - 0.35) / 0.65;
  const impactRatio = Math.max(0.15, Math.min(1, speed / 8.0));
  const ringRadiusMeters = Number(
    Math.max(0.28, Math.min(1.35, 0.32 + impactRatio * 0.72 * waterStrength + (isShallowWater ? 0.25 : 0))).toFixed(3)
  );
  const sprayCount = Math.max(
    2,
    Math.min(12, Math.round(2 + impactRatio * 7 * waterStrength + (isShallowWater ? 3 : 0)))
  );
  const rippleOpacity = Number(
    Math.max(0.18, Math.min(0.88, 0.22 + impactRatio * 0.44 * waterStrength + (isShallowWater ? 0.18 : 0))).toFixed(3)
  );
  const ringDurationSec = Number(
    Math.max(0.35, Math.min(1.15, 0.42 + impactRatio * 0.52 + (isShallowWater ? 0.18 : 0))).toFixed(3)
  );

  return {
    ringRadiusMeters,
    sprayCount,
    rippleOpacity,
    ringDurationSec,
    active: true,
  };
}


export interface MudSplatDragProfile {
  splatScale: number;
  speedDragMult: number;
  mudDroplets: number;
  active: boolean;
}

/**
 * Pure, NaN-safe rainy cedar trail & riverbank mud splat + stride drag evaluator.
 * Adds tactile splash droplets and subtle movement drag when Ayyur crosses soaked earth.
 */
export function computeMudSplatDragProfile(
  wetnessRaw: number,
  isMuddyTerrain: boolean,
  speedMetersPerSecRaw = 0
): MudSplatDragProfile {
  const wet = Number.isFinite(wetnessRaw) ? Math.max(0, Math.min(1, wetnessRaw)) : 0;
  const speed = Number.isFinite(speedMetersPerSecRaw)
    ? Math.max(0, Math.min(10, speedMetersPerSecRaw))
    : 0;

  if (!isMuddyTerrain || wet < 0.3) {
    return {
      splatScale: 0,
      speedDragMult: 1.0,
      mudDroplets: 0,
      active: false,
    };
  }

  const mudIntensity = (wet - 0.3) / 0.7;
  const speedNorm = Math.min(1, speed / 6.5);
  const splatScale = Number(
    Math.max(0.35, Math.min(1.35, 0.38 + mudIntensity * 0.45 + speedNorm * 0.52)).toFixed(3)
  );
  const speedDragMult = Number(
    Math.max(0.76, Math.min(0.96, 0.96 - mudIntensity * 0.2)).toFixed(3)
  );
  const mudDroplets = Math.max(
    2,
    Math.min(10, Math.round(2 + mudIntensity * 4 + speedNorm * 4))
  );

  return {
    splatScale,
    speedDragMult,
    mudDroplets,
    active: true,
  };
}
