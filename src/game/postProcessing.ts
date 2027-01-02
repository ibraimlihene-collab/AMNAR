import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js';
import { GraphicsPresetConfig } from './graphicsConfig';

/**
 * Balanced cinematic post-processing shader for AMANAR:
 * - Local micro-contrast / screen-space crevice darkening (lightweight AO feel)
 * - Middle Atlas twilight color grading (cool slate shadows, warm amber highlights)
 * - Subtle peripheral depth-of-field softness (keeps center & Ayyur crisp)
 * - Dynamic radial motion blur during sprinting or shockwave impacts
 * - Controlled cinematic vignette (never muddies readability)
 */
const AmanarCinematicShader = {
  uniforms: {
    tDiffuse: { value: null },
    uResolution: { value: new THREE.Vector2(1440, 900) },
    uVignetteStrength: { value: 0.32 },
    uDofSoftness: { value: 0.25 },
    uMotionBlur: { value: 0.0 },
    uWarmthBoost: { value: 0.08 },
    uThreatPulse: { value: 0.0 },
    uLowQuality: { value: 0.0 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform vec2 uResolution;
    uniform float uVignetteStrength;
    uniform float uDofSoftness;
    uniform float uMotionBlur;
    uniform float uWarmthBoost;
    uniform float uThreatPulse;
    uniform float uLowQuality;
    varying vec2 vUv;

    float luma(vec3 c) {
      return dot(c, vec3(0.299, 0.587, 0.114));
    }

    void main() {
      vec2 texel = 1.0 / max(uResolution, vec2(1.0));
      vec2 centered = vUv - 0.5;
      float radial = length(centered);

      vec3 col = texture2D(tDiffuse, vUv).rgb;

      // 1. Subtle peripheral Depth-of-Field softness (skipped on low-quality preset)
      if (uLowQuality < 0.5 && uDofSoftness > 0.01) {
        float edgeMask = smoothstep(0.32, 0.72, radial) * uDofSoftness;
        if (edgeMask > 0.005) {
          vec2 off = texel * (1.8 * edgeMask);
          vec3 blur = (
            texture2D(tDiffuse, vUv + vec2(off.x, off.y)).rgb +
            texture2D(tDiffuse, vUv + vec2(-off.x, off.y)).rgb +
            texture2D(tDiffuse, vUv + vec2(off.x, -off.y)).rgb +
            texture2D(tDiffuse, vUv + vec2(-off.x, -off.y)).rgb
          ) * 0.25;
          col = mix(col, blur, edgeMask * 0.65);
        }
      }

      // 2. Dynamic radial motion blur when sprinting or emitting Defensive Pulse
      if (uMotionBlur > 0.004) {
        vec2 dir = centered * (0.018 * uMotionBlur);
        vec3 mb = col * 0.4;
        mb += texture2D(tDiffuse, vUv - dir * 0.5).rgb * 0.25;
        mb += texture2D(tDiffuse, vUv - dir).rgb * 0.2;
        mb += texture2D(tDiffuse, vUv - dir * 1.5).rgb * 0.15;
        col = mix(col, mb, smoothstep(0.14, 0.62, radial));
      }

      // 3. Lightweight local micro-contrast / crevice AO reinforcement (skipped on low-quality preset)
      float lumC = luma(col);
      if (uLowQuality < 0.5) {
        float lumAvg = (
          luma(texture2D(tDiffuse, vUv + vec2(texel.x * 2.0, 0.0)).rgb) +
          luma(texture2D(tDiffuse, vUv - vec2(texel.x * 2.0, 0.0)).rgb) +
          luma(texture2D(tDiffuse, vUv + vec2(0.0, texel.y * 2.0)).rgb) +
          luma(texture2D(tDiffuse, vUv - vec2(0.0, texel.y * 2.0)).rgb)
        ) * 0.25;
        float crevice = clamp((lumAvg - lumC) * 1.85, 0.0, 0.2);
        col *= (1.0 - crevice);

        // Subtle crispness boost on local high-frequency detail (masonry, ripples, foliage)
        float detailDelta = clamp((lumC - lumAvg) * 0.35, -0.04, 0.055);
        col += col * detailDelta;
      }

      // 4. Balanced Middle Atlas Filmic Color Grading (clear alpine teal/slate shadows, sunlit amber highlights)
      float shadowMask = 1.0 - smoothstep(0.08, 0.48, lumC);
      float highlightMask = smoothstep(0.45, 0.92, lumC);
      col += vec3(-0.008, 0.007, 0.02) * shadowMask;
      col += vec3(0.036, 0.016, -0.012) * highlightMask * (1.0 + uWarmthBoost);

      // Gentle vibrance boost (lifts muted turquoise water, cedar greens & terracotta without clipping)
      float satLuma = luma(col);
      col = mix(vec3(satLuma), col, 1.12);

      // Gentle contrast S-curve (keeps dark detail readable)
      col = mix(col, col * col * (3.0 - 2.0 * col), 0.14);

      // 5. Soft cinematic vignette + subtle threat edge tension
      float vig = smoothstep(0.45, 0.94, radial) * (uVignetteStrength * 0.88);
      col *= (1.0 - vig);
      col.r += smoothstep(0.46, 0.88, radial) * uThreatPulse * 0.12;

      gl_FragColor = vec4(max(col, vec3(0.0)), 1.0);
    }
  `,
};

export interface ThermalVignetteTint {
  warmthBoost: number;
  frostEdgeTint: number;
  hearthGlowTint: number;
}

/**
 * Pure, NaN-safe thermal post-processing color grade helper.
 * Blends warm amber hearth glow inside fire sanctuaries against crisp frost cooling
 * when body temperature drops below 34°C outdoors.
 */
export function computeThermalVignetteTint(
  temperatureRaw: number,
  inSafeZone: boolean,
  lanternOn: boolean,
  hearthWarmthBlendRaw = 0
): ThermalVignetteTint {
  const temp = Number.isFinite(temperatureRaw)
    ? Math.max(24, Math.min(40, temperatureRaw))
    : 36.5;
  const hearthWarmth = Number.isFinite(hearthWarmthBlendRaw)
    ? Math.max(0, Math.min(1, hearthWarmthBlendRaw))
    : 0;

  if (inSafeZone) {
    const hearthGlowTint = Number(Math.min(0.28, 0.08 + hearthWarmth * 0.45).toFixed(3));
    const warmthBoost = Number(
      Math.min(0.55, 0.14 + hearthWarmth * 0.72 + (lanternOn ? 0.06 : 0)).toFixed(3)
    );
    return { warmthBoost, frostEdgeTint: 0, hearthGlowTint };
  }

  const coldFactor = temp < 34.0 ? Math.max(0, Math.min(1, (34.0 - temp) / 5.0)) : 0;
  const frostEdgeTint = Number((coldFactor * 0.35).toFixed(3));
  const baseWarmth = lanternOn ? 0.12 : 0.04;
  const warmthBoost = Number(Math.max(-0.35, baseWarmth - coldFactor * 0.38).toFixed(3));

  return { warmthBoost, frostEdgeTint, hearthGlowTint: 0 };
}

export interface SanitizedPostDynamicParams {
  motionBlur: number;
  threatPulse: number;
  warmthBoost: number;
}

/**
 * Sanitizes per-frame post-processing uniforms against NaN/Infinity so GPU shaders never black out.
 */
export function sanitizePostDynamicParams(
  motionBlurRaw: number,
  threatLevelRaw: number,
  warmthBoostRaw: number,
  allowMotionBlur: boolean
): SanitizedPostDynamicParams {
  const safeMotion = Number.isFinite(motionBlurRaw)
    ? Math.max(0, Math.min(1.5, motionBlurRaw))
    : 0;
  const threatPulse = Number.isFinite(threatLevelRaw)
    ? Math.max(0, Math.min(1.0, threatLevelRaw))
    : 0;
  const warmthBoost = Number.isFinite(warmthBoostRaw)
    ? Math.max(-0.5, Math.min(1.0, warmthBoostRaw))
    : 0.08;
  return {
    motionBlur: allowMotionBlur ? safeMotion : 0,
    threatPulse,
    warmthBoost,
  };
}

/**
 * Sanitizes UnrealBloomPass strength against NaN/Infinity and extreme values.
 */
export function sanitizeBloomStrength(bloomStrengthRaw: number): number {
  if (!Number.isFinite(bloomStrengthRaw)) return 0.35;
  return Number(Math.max(0, Math.min(2.0, bloomStrengthRaw)).toFixed(3));
}

export interface PostProcessingPipeline {
  composer: EffectComposer;
  bloomPass: UnrealBloomPass;
  cinematicPass: ShaderPass;
  fxaaPass: ShaderPass;
  applyPreset: (preset: GraphicsPresetConfig, width: number, height: number, pixelRatio: number) => void;
  resize: (width: number, height: number, pixelRatio: number) => void;
  updateDynamic: (motionBlur: number, threatLevel: number, warmthBoost: number) => void;
  render: () => void;
  dispose: () => void;
}

export interface PulseChromaticAberration {
  aberrationStrength: number;
  threatPulseBoost: number;
  active: boolean;
}

/**
 * Pure, NaN-safe short-lived chromatic aberration & edge-vignette surge evaluator.
 * Triggers a crisp sensory shockwave when Ayyur unleashes the defensive pulse [F]
 * or absorbs a creature strike, plus subtle peripheral dread shimmer.
 */
export function computePulseChromaticAberration(
  pulseTimerRaw: number,
  damageFlashRaw: number,
  dreadLevelRaw = 0
): PulseChromaticAberration {
  const pulse = Number.isFinite(pulseTimerRaw) ? Math.max(0, Math.min(1, pulseTimerRaw / 0.72)) : 0;
  const dmg = Number.isFinite(damageFlashRaw) ? Math.max(0, Math.min(1, damageFlashRaw)) : 0;
  const rawDread = Number.isFinite(dreadLevelRaw) ? Math.max(0, dreadLevelRaw) : 0;
  const dreadNorm = Math.min(1, rawDread > 1 ? rawDread / 100 : rawDread);
  const dreadEdge = dreadNorm > 0.65 ? (dreadNorm - 0.65) / 0.35 : 0;

  const aberrationStrength = Number(
    Math.min(1, pulse * 0.75 + dmg * 0.85 + dreadEdge * 0.28).toFixed(3)
  );
  const threatPulseBoost = Number(
    Math.min(0.45, pulse * 0.32 + dmg * 0.38 + dreadEdge * 0.12).toFixed(3)
  );
  return {
    aberrationStrength,
    threatPulseBoost,
    active: aberrationStrength > 0.02,
  };
}

export function createPostProcessingPipeline(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.Camera,
  width: number,
  height: number,
  preset: GraphicsPresetConfig
): PostProcessingPipeline {
  const supportsHalfFloat =
    renderer.capabilities.isWebGL2 &&
    (renderer.extensions.has('EXT_color_buffer_float') ||
      renderer.extensions.has('EXT_color_buffer_half_float'));
  const rt = new THREE.WebGLRenderTarget(Math.max(1, width), Math.max(1, height), {
    type: supportsHalfFloat ? THREE.HalfFloatType : THREE.UnsignedByteType,
    depthBuffer: true,
  });
  const composer = new EffectComposer(renderer, rt);
  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);

  // Half-res balanced UnrealBloomPass for lanterns, campfires & Tifinagh runes
  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(Math.max(1, Math.floor(width * 0.5)), Math.max(1, Math.floor(height * 0.5))),
    sanitizeBloomStrength(preset.bloomStrength),
    0.45,
    0.86
  );
  bloomPass.enabled = preset.enableBloom;
  composer.addPass(bloomPass);

  const pr = renderer.getPixelRatio();

  // Custom balanced color grading, micro-AO contrast, subtle DOF & sprint motion blur
  const cinematicPass = new ShaderPass(AmanarCinematicShader);
  cinematicPass.uniforms.uResolution.value.set(
    Math.max(1, width * pr),
    Math.max(1, height * pr)
  );
  cinematicPass.uniforms.uDofSoftness.value = preset.enableDofSoftness;
  cinematicPass.uniforms.uLowQuality.value = !preset.enableBloom && preset.enableDofSoftness <= 0.01 ? 1.0 : 0.0;
  composer.addPass(cinematicPass);

  // OutputPass applies renderer's ACESFilmicToneMapping + sRGB conversion cleanly
  const outputPass = new OutputPass();
  composer.addPass(outputPass);

  // FXAA anti-aliasing (runs after tone mapping on sRGB buffer)
  const fxaaPass = new ShaderPass(FXAAShader);
  fxaaPass.material.uniforms['resolution'].value.set(
    1 / Math.max(1, width * pr),
    1 / Math.max(1, height * pr)
  );
  fxaaPass.enabled = preset.enableFxaa;
  composer.addPass(fxaaPass);

  let allowMotionBlur = preset.enableMotionBlur;

  return {
    composer,
    bloomPass,
    cinematicPass,
    fxaaPass,
    applyPreset(next, w, h, pixelRatio) {
      bloomPass.enabled = next.enableBloom;
      bloomPass.strength = sanitizeBloomStrength(next.bloomStrength);
      cinematicPass.uniforms.uDofSoftness.value = next.enableDofSoftness;
      cinematicPass.uniforms.uLowQuality.value = !next.enableBloom && next.enableDofSoftness <= 0.01 ? 1.0 : 0.0;
      allowMotionBlur = next.enableMotionBlur;
      fxaaPass.enabled = next.enableFxaa;
      composer.setPixelRatio(pixelRatio);
      composer.setSize(w, h);
      bloomPass.resolution.set(Math.max(1, Math.floor(w * 0.5)), Math.max(1, Math.floor(h * 0.5)));
      cinematicPass.uniforms.uResolution.value.set(w * pixelRatio, h * pixelRatio);
      fxaaPass.material.uniforms['resolution'].value.set(
        1 / Math.max(1, w * pixelRatio),
        1 / Math.max(1, h * pixelRatio)
      );
    },
    resize(w, h, pixelRatio) {
      const safeW = Number.isFinite(w) ? Math.max(1, w) : 1;
      const safeH = Number.isFinite(h) ? Math.max(1, h) : 1;
      const safePR = Number.isFinite(pixelRatio) ? Math.max(0.5, Math.min(3, pixelRatio)) : 1;
      composer.setPixelRatio(safePR);
      composer.setSize(safeW, safeH);
      bloomPass.resolution.set(Math.max(1, Math.floor(safeW * 0.5)), Math.max(1, Math.floor(safeH * 0.5)));
      cinematicPass.uniforms.uResolution.value.set(safeW * safePR, safeH * safePR);
      fxaaPass.material.uniforms['resolution'].value.set(
        1 / Math.max(1, safeW * safePR),
        1 / Math.max(1, safeH * safePR)
      );
    },
    updateDynamic(motionBlur, threatLevel, warmthBoost) {
      const safe = sanitizePostDynamicParams(motionBlur, threatLevel, warmthBoost, allowMotionBlur);
      cinematicPass.uniforms.uMotionBlur.value = safe.motionBlur;
      cinematicPass.uniforms.uThreatPulse.value = safe.threatPulse;
      cinematicPass.uniforms.uWarmthBoost.value = safe.warmthBoost;
    },
    render() {
      composer.render();
    },
    dispose() {
      bloomPass.dispose();
      cinematicPass.material.dispose();
      outputPass.dispose();
      fxaaPass.material.dispose();
      composer.dispose();
    },
  };
}


export interface SubterraneanFocusProfile {
  vignetteDarken: number;
  contrastBoost: number;
  bloomScale: number;
  active: boolean;
}

/**
 * Pure, NaN-safe atmospheric vignette & contrast tuner for subterranean caves, ancient city vaults,
 * and dim Kasbah interiors. Carrying an active lantern softens edge darkness so light carves cleanly through gloom.
 */
export function computeSubterraneanFocusProfile(
  biome: string,
  indoorBlendRaw: number,
  lanternOn: boolean
): SubterraneanFocusProfile {
  const indoor = Number.isFinite(indoorBlendRaw) ? Math.max(0, Math.min(1, indoorBlendRaw)) : 0;
  const isDeep = biome === 'underground_caves' || biome === 'ancient_city';
  const depthFactor = isDeep ? (biome === 'underground_caves' ? 1.0 : 0.85) : indoor * 0.62;

  if (depthFactor <= 0.05) {
    return { vignetteDarken: 0, contrastBoost: 0, bloomScale: 1.0, active: false };
  }

  const lanternRelief = lanternOn ? 0.74 : 1.0;
  const vignetteDarken = Number(Math.min(0.45, depthFactor * 0.36 * lanternRelief).toFixed(3));
  const contrastBoost = Number(Math.min(0.18, depthFactor * 0.14).toFixed(3));
  const bloomScale = Number(Math.max(0.72, 1.0 - depthFactor * 0.18).toFixed(3));

  return {
    vignetteDarken,
    contrastBoost,
    bloomScale,
    active: true,
  };
}


export interface LightningAfterimageGrade {
  exposureLift: number;
  coolDesaturate: number;
  bloomSurge: number;
  active: boolean;
}

/**
 * Pure, NaN-safe retinal afterimage & exposure grade evaluator for mountain storm lightning strikes.
 * Suppresses cleanly underground and attenuates indoors while delivering crisp blue-white flash contrast outdoors.
 */
export function computeLightningAfterimageGrade(
  lightningFlashRaw: number,
  indoorBlendRaw: number,
  biome: string
): LightningAfterimageGrade {
  if (biome === 'underground_caves' || biome === 'ancient_city') {
    return { exposureLift: 0, coolDesaturate: 0, bloomSurge: 0, active: false };
  }
  const flash = Number.isFinite(lightningFlashRaw) ? Math.max(0, Math.min(1, lightningFlashRaw)) : 0;
  if (flash <= 0.02) {
    return { exposureLift: 0, coolDesaturate: 0, bloomSurge: 0, active: false };
  }
  const indoor = Number.isFinite(indoorBlendRaw) ? Math.max(0, Math.min(1, indoorBlendRaw)) : 0;
  const outdoorFactor = Math.max(0.18, 1 - indoor * 0.82);
  const shaped = Math.pow(flash, 0.82) * outdoorFactor;

  return {
    exposureLift: Number(Math.min(0.38, shaped * 0.36).toFixed(3)),
    coolDesaturate: Number(Math.min(0.42, shaped * 0.4).toFixed(3)),
    bloomSurge: Number(Math.min(0.55, shaped * 0.52).toFixed(3)),
    active: shaped > 0.02,
  };
}


export interface FrostVignetteOverlayProfile {
  frostIntensity: number;
  crystalEdgeSpread: number;
  desaturationShift: number;
  active: boolean;
}

/**
 * Pure, NaN-safe hypothermia screen-edge frost vignette evaluator.
 * Creeps crystalline frost inward when Ayyur's body warmth drops below 45% in freezing peaks,
 * clearing cleanly inside safe hearth sanctuaries.
 */
export function computeFrostVignetteOverlay(
  bodyWarmthRaw: number,
  snowIntensityRaw: number,
  inSafeZone: boolean
): FrostVignetteOverlayProfile {
  if (inSafeZone) {
    return { frostIntensity: 0, crystalEdgeSpread: 0, desaturationShift: 0, active: false };
  }
  const warmth = Number.isFinite(bodyWarmthRaw) ? Math.max(0, Math.min(100, bodyWarmthRaw)) : 60;
  if (warmth >= 45) {
    return { frostIntensity: 0, crystalEdgeSpread: 0, desaturationShift: 0, active: false };
  }

  const snow = Number.isFinite(snowIntensityRaw) ? Math.max(0, Math.min(1, snowIntensityRaw)) : 0;
  const coldRatio = (45 - warmth) / 45;
  const stormBoost = 1 + snow * 0.25;

  const frostIntensity = Number(
    Math.max(0, Math.min(0.85, Math.pow(coldRatio, 1.15) * 0.72 * stormBoost)).toFixed(3)
  );
  const crystalEdgeSpread = Number(
    Math.max(0, Math.min(0.62, coldRatio * 0.52 * stormBoost)).toFixed(3)
  );
  const desaturationShift = Number(
    Math.max(0, Math.min(0.38, coldRatio * 0.34)).toFixed(3)
  );

  return {
    frostIntensity,
    crystalEdgeSpread,
    desaturationShift,
    active: frostIntensity > 0.02,
  };
}


export interface DreadHeartbeatVignetteProfile {
  vignetteAlpha: number;
  crimsonMix: number;
  beatBpm: number;
  active: boolean;
}

/**
 * Pure, NaN-safe dread-synced crimson heartbeat vignette evaluator.
 * Pulses dark crimson screen-edge framing in sync with Ayyur's accelerating heartbeat
 * during Atlas shadow encounters, clearing immediately inside safe sanctuaries.
 */
export function computeDreadHeartbeatVignette(
  dreadLevelRaw: number,
  elapsedSecRaw = 0,
  inSafeZone = false
): DreadHeartbeatVignetteProfile {
  if (inSafeZone) {
    return { vignetteAlpha: 0, crimsonMix: 0, beatBpm: 62, active: false };
  }
  const dread = Number.isFinite(dreadLevelRaw) ? Math.max(0, Math.min(1, dreadLevelRaw)) : 0;
  if (dread < 0.25) {
    return { vignetteAlpha: 0, crimsonMix: 0, beatBpm: 62, active: false };
  }

  const elapsed = Number.isFinite(elapsedSecRaw) ? Math.max(0, elapsedSecRaw) : 0;
  const dreadNorm = (dread - 0.25) / 0.75;
  const beatBpm = Math.round(72 + dreadNorm * 76);
  const beatPhase = (elapsed * (beatBpm / 60)) % 1;
  // Double-thump heartbeat envelope (lub-dub)
  const lub = Math.exp(-Math.pow((beatPhase - 0.14) / 0.06, 2));
  const dub = 0.65 * Math.exp(-Math.pow((beatPhase - 0.3) / 0.055, 2));
  const pulse = Math.min(1, lub + dub);

  const vignetteAlpha = Number(
    Math.max(0, Math.min(0.78, (0.16 + dreadNorm * 0.42) * (0.78 + pulse * 0.45))).toFixed(3)
  );
  const crimsonMix = Number(
    Math.max(0, Math.min(0.85, (0.2 + dreadNorm * 0.55) * (0.85 + pulse * 0.25))).toFixed(3)
  );

  return {
    vignetteAlpha,
    crimsonMix,
    beatBpm,
    active: vignetteAlpha > 0.02,
  };
}
