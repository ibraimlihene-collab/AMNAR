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
    preset.bloomStrength,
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
      bloomPass.strength = next.bloomStrength;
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
      composer.setPixelRatio(pixelRatio);
      composer.setSize(w, h);
      bloomPass.resolution.set(Math.max(1, Math.floor(w * 0.5)), Math.max(1, Math.floor(h * 0.5)));
      cinematicPass.uniforms.uResolution.value.set(w * pixelRatio, h * pixelRatio);
      fxaaPass.material.uniforms['resolution'].value.set(
        1 / Math.max(1, w * pixelRatio),
        1 / Math.max(1, h * pixelRatio)
      );
    },
    updateDynamic(motionBlur, threatLevel, warmthBoost) {
      cinematicPass.uniforms.uMotionBlur.value = allowMotionBlur ? motionBlur : 0;
      cinematicPass.uniforms.uThreatPulse.value = threatLevel;
      cinematicPass.uniforms.uWarmthBoost.value = warmthBoost;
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
