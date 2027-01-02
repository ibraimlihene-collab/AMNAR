import * as THREE from 'three';
import { DynamicLightSample } from './dynamicLighting';

// Exact generated seamless Middle Atlas PBR albedo texture paths
const ASSET_BASE = import.meta.env?.BASE_URL ?? './';

export const ASSET_TEXTURES = {
  masonry: `${ASSET_BASE}src/assets/images/tex_atlas_masonry_1798376026174.jpg`,
  cedarWood: `${ASSET_BASE}src/assets/images/tex_cedar_wood_1798376026371.jpg`,
  mountainGround: `${ASSET_BASE}src/assets/images/tex_mountain_ground_1798376025494.jpg`,
  cedarBark: `${ASSET_BASE}src/assets/images/tex_cedar_bark_1798384212972.jpg`,
  atlasGranite: `${ASSET_BASE}src/assets/images/tex_atlas_granite_1798384214413.jpg`,
} as const;

export interface AssetRegisterEntry {
  name: string;
  source: string;
  license: string;
  location: string;
  usage: string;
}

export const ASSET_REGISTER: AssetRegisterEntry[] = [
  {
    name: 'Middle Atlas Rammed-Earth & Limestone Masonry',
    source: 'Bespoke Generated Seamless Texture + Runtime Sobel Normal/Roughness',
    license: 'Project Original (Royalty-Free)',
    location: ASSET_TEXTURES.masonry,
    usage: 'Battered Kasbah walls, arches, watchtowers, ruins, stone bridges',
  },
  {
    name: 'Aged Middle Atlas Cedar Timber Planks',
    source: 'Bespoke Generated Seamless Texture + Runtime Sobel Normal/Roughness',
    license: 'Project Original (Royalty-Free)',
    location: ASSET_TEXTURES.cedarWood,
    usage: 'Doors, roof joists, shutters, furniture, bridge rails, lantern posts',
  },
  {
    name: 'Middle Atlas Slate & Pine-Needle Terrain Soil',
    source: 'Bespoke Generated Seamless Texture + Runtime Sobel Normal/Roughness',
    license: 'Project Original (Royalty-Free)',
    location: ASSET_TEXTURES.mountainGround,
    usage: 'Continuous Middle Atlas heightfield ground with biome vertex blending',
  },
  {
    name: 'Ancient Cedrus Atlantica Furrowed Bark',
    source: 'Bespoke Generated Seamless Texture + Runtime Sobel Normal/Roughness',
    license: 'Project Original (Royalty-Free)',
    location: ASSET_TEXTURES.cedarBark,
    usage: 'Cedar trunks, spreading surface roots, fallen logs, Forest Guardian',
  },
  {
    name: 'Weathered Middle Atlas Fractured Granite & Frost Slate',
    source: 'Bespoke Generated Seamless Texture + Runtime Sobel Normal/Roughness',
    license: 'Project Original (Royalty-Free)',
    location: ASSET_TEXTURES.atlasGranite,
    usage: 'Mountain boulders, wet waterfall cliffs, snow ridges, karst caverns',
  },
  {
    name: 'Procedural Shaders, Volumetric Glow Sprites, Grass & Carved Relief Maps',
    source: 'Procedural GLSL & HTML5 Canvas2D Generator',
    license: 'MIT (Project Code)',
    location: 'src/game/materials.ts',
    usage: 'Sky dome, water/waterfall, volumetric light shafts, wild grass, height fog',
  },
];

/**
 * Generates a real tangent-space Normal Map and Roughness Map on the fly
 * from a loaded photographic albedo image using a 3x3 Sobel luminance operator.
 */
function buildNormalAndRoughnessFromImage(
  img: HTMLImageElement,
  strength: number,
  repX: number,
  repY: number,
  maxAniso: number
): { normalMap: THREE.CanvasTexture; roughnessMap: THREE.CanvasTexture } {
  const size = 192;
  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = size;
  srcCanvas.height = size;
  const srcCtx = srcCanvas.getContext('2d')!;
  srcCtx.drawImage(img, 0, 0, size, size);
  const src = srcCtx.getImageData(0, 0, size, size).data;

  const lum = new Float32Array(size * size);
  for (let i = 0; i < size * size; i++) {
    lum[i] = (src[i * 4] * 0.299 + src[i * 4 + 1] * 0.587 + src[i * 4 + 2] * 0.114) / 255;
  }

  const normCanvas = document.createElement('canvas');
  normCanvas.width = size;
  normCanvas.height = size;
  const normCtx = normCanvas.getContext('2d')!;
  const normData = normCtx.createImageData(size, size);

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const roughCtx = roughCanvas.getContext('2d')!;
  const roughData = roughCtx.createImageData(size, size);

  const sample = (x: number, y: number) => {
    const wx = ((x % size) + size) % size;
    const wy = ((y % size) + size) % size;
    return lum[wy * size + wx];
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const c = sample(x, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dX = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dY = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const dZ = 1.0;
      const invLen = 1 / Math.hypot(dX, dY, dZ);

      const idx = (y * size + x) * 4;
      normData.data[idx] = Math.round((-dX * invLen * 0.5 + 0.5) * 255);
      normData.data[idx + 1] = Math.round((-dY * invLen * 0.5 + 0.5) * 255);
      normData.data[idx + 2] = Math.round((dZ * invLen * 0.5 + 0.5) * 255);
      normData.data[idx + 3] = 255;

      // Dark crevices are rougher; raised stone highlights slightly smoother for moody moonlight sheen
      const rVal = Math.max(135, Math.min(250, Math.round((1.0 - c * 0.42) * 245)));
      roughData.data[idx] = rVal;
      roughData.data[idx + 1] = rVal;
      roughData.data[idx + 2] = rVal;
      roughData.data[idx + 3] = 255;
    }
  }

  normCtx.putImageData(normData, 0, 0);
  roughCtx.putImageData(roughData, 0, 0);

  const normalMap = new THREE.CanvasTexture(normCanvas);
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(repX, repY);
  normalMap.anisotropy = maxAniso;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(repX, repY);
  roughnessMap.anisotropy = maxAniso;

  return { normalMap, roughnessMap };
}

function createNoiseBumpTexture(size = 256, contrast = 1.15, grainX = 2, grainY = 2): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const d = img.data;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const nx = (x / size) * Math.PI * 2 * grainX;
      const ny = (y / size) * Math.PI * 2 * grainY;
      const v1 = Math.sin(nx * 3 + Math.cos(ny * 2)) * 0.5 + 0.5;
      const v2 = Math.sin(nx * 13 - ny * 9) * 0.25 + 0.25;
      const hash = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
      const noise = hash - Math.floor(hash);
      const val = Math.max(
        0,
        Math.min(255, Math.round((v1 * 0.42 + v2 * 0.28 + noise * 0.3 - 0.5) * 255 * contrast + 128))
      );
      const idx = (y * size + x) * 4;
      d[idx] = val;
      d[idx + 1] = val;
      d[idx + 2] = val;
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/**
 * Weathered carved limestone & terracotta relief band (muted earthy patina, never loud cartoon colors).
 */
function createCarvedStoneFriezeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  // Aged rammed-earth ochre base with weather grime gradient
  const bg = ctx.createLinearGradient(0, 0, 0, 128);
  bg.addColorStop(0, '#4f4134');
  bg.addColorStop(0.5, '#685543');
  bg.addColorStop(1, '#3e3329');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 128);

  // Subtle speckles/erosion
  for (let i = 0; i < 900; i++) {
    const px = ((i * 73) % 512);
    const py = ((i * 41) % 128);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(20,16,12,0.22)' : 'rgba(180,155,120,0.12)';
    ctx.fillRect(px, py, 2, 2);
  }

  // Deep-shadowed carved geometric recesses
  ctx.lineWidth = 3;
  for (let i = 0; i < 8; i++) {
    const cx = 32 + i * 64;
    // Shadow edge
    ctx.strokeStyle = 'rgba(18, 13, 10, 0.72)';
    ctx.beginPath();
    ctx.moveTo(cx, 22);
    ctx.lineTo(cx + 22, 64);
    ctx.lineTo(cx, 106);
    ctx.lineTo(cx - 22, 64);
    ctx.closePath();
    ctx.stroke();

    // Subtle recessed relief highlight
    ctx.strokeStyle = 'rgba(168, 138, 100, 0.42)';
    ctx.beginPath();
    ctx.moveTo(cx + 1, 25);
    ctx.lineTo(cx + 20, 64);
    ctx.lineTo(cx + 1, 103);
    ctx.stroke();

    ctx.fillStyle = i % 2 === 0 ? 'rgba(92, 46, 33, 0.55)' : 'rgba(38, 44, 48, 0.52)';
    ctx.beginPath();
    ctx.moveTo(cx, 42);
    ctx.lineTo(cx + 10, 64);
    ctx.lineTo(cx, 86);
    ctx.lineTo(cx - 10, 64);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/**
 * Woven Berber wool cloth texture for Ayyur's burnous cloak & NPC robes.
 */
function createWovenFabricTexture(baseHex: string, threadHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 128, 128);

  // Diagonal herringbone twill weave
  ctx.strokeStyle = threadHex;
  ctx.lineWidth = 1.25;
  for (let i = -128; i < 256; i += 6) {
    ctx.globalAlpha = 0.28;
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 64, 64);
    ctx.lineTo(i, 128);
    ctx.stroke();
  }
  // Horizontal woven wool slubs
  for (let y = 0; y < 128; y += 3) {
    ctx.globalAlpha = y % 9 === 0 ? 0.32 : 0.14;
    ctx.strokeStyle = y % 18 === 0 ? '#14171d' : threadHex;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(128, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  return tex;
}

/**
 * Dense conifer needle-cluster texture for Middle Atlas Cedars & alpine undergrowth.
 */
function createCedarNeedleTexture(): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const size = 256;
  const cColor = document.createElement('canvas');
  cColor.width = size;
  cColor.height = size;
  const ctx = cColor.getContext('2d')!;

  const cBump = document.createElement('canvas');
  cBump.width = size;
  cBump.height = size;
  const bCtx = cBump.getContext('2d')!;

  ctx.fillStyle = '#18241d';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#242424';
  bCtx.fillRect(0, 0, size, size);

  let s = 918273;
  const rnd = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };

  // Layer dark woody twigs beneath needle sprays
  for (let i = 0; i < 42; i++) {
    const x = rnd() * size;
    const y = rnd() * size;
    const ang = rnd() * Math.PI * 2;
    const len = 18 + rnd() * 28;
    ctx.strokeStyle = '#2d241b';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }

  // Paint ~1200 layered Atlas Cedar blue-green needle tufts with high micro-contrast
  for (let i = 0; i < 1200; i++) {
    const cx = rnd() * size;
    const cy = rnd() * size;
    const baseAng = rnd() * Math.PI * 2;
    const tone = rnd();
    const r = Math.floor(24 + tone * 34);
    const g = Math.floor(48 + tone * 52);
    const b = Math.floor(38 + tone * 42);
    ctx.strokeStyle = `rgb(${r},${g},${b})`;
    ctx.lineWidth = 1.4;
    const br = Math.floor(70 + tone * 175);
    bCtx.strokeStyle = `rgb(${br},${br},${br})`;
    bCtx.lineWidth = 1.5;

    for (let n = -2; n <= 2; n++) {
      const a = baseAng + n * 0.24;
      const len = 6 + rnd() * 9;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len);
      ctx.stroke();

      bCtx.beginPath();
      bCtx.moveTo(cx, cy);
      bCtx.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len);
      bCtx.stroke();
    }
  }

  const map = new THREE.CanvasTexture(cColor);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 3);

  const bump = new THREE.CanvasTexture(cBump);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(3, 3);
  return { map, bump };
}

/**
 * Soft radial volumetric glow sprite (used for fire halos, lanterns, mist, moon glow).
 */
export function createRadialGlowTexture(
  innerRgba: string,
  midRgba: string,
  outerRgba: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  grad.addColorStop(0, innerRgba);
  grad.addColorStop(0.36, midRgba);
  grad.addColorStop(1, outerRgba);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Soft painted billowing flame silhouette texture for volumetric campfires & torches.
 */
function createFireBillboardTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 192);

  // Outer warm orange glow
  const g1 = ctx.createRadialGradient(64, 128, 8, 64, 112, 64);
  g1.addColorStop(0, 'rgba(255, 224, 140, 0.95)');
  g1.addColorStop(0.35, 'rgba(245, 128, 34, 0.78)');
  g1.addColorStop(0.7, 'rgba(180, 48, 12, 0.28)');
  g1.addColorStop(1, 'rgba(90, 18, 4, 0)');
  ctx.fillStyle = g1;
  ctx.beginPath();
  ctx.moveTo(64, 14);
  ctx.bezierCurveTo(110, 74, 114, 152, 64, 180);
  ctx.bezierCurveTo(14, 152, 18, 74, 64, 14);
  ctx.fill();

  // Bright incandescent core tongue
  const g2 = ctx.createRadialGradient(64, 138, 4, 64, 126, 36);
  g2.addColorStop(0, 'rgba(255, 250, 220, 1)');
  g2.addColorStop(0.55, 'rgba(255, 185, 76, 0.8)');
  g2.addColorStop(1, 'rgba(255, 110, 20, 0)');
  ctx.fillStyle = g2;
  ctx.beginPath();
  ctx.moveTo(64, 60);
  ctx.bezierCurveTo(92, 102, 92, 155, 64, 174);
  ctx.bezierCurveTo(36, 155, 36, 102, 64, 60);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createGlyphPlaqueTexture(glyph: string, glowing = false): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#1d1915';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = glowing ? '#d99a45' : '#63503b';
  ctx.lineWidth = 8;
  ctx.strokeRect(16, 16, 224, 224);
  ctx.fillStyle = glowing ? '#f8ca78' : '#b28f5d';
  ctx.font = 'bold 126px serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(glyph, 128, 134);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(0,0,0,0.78)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.36)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(canvas);
}

/**
 * Custom GLSL Moonlit Middle Atlas Twilight Sky Dome Shader.
 * Renders a smooth indigo-to-misty-slate sky, drifting subtle cloud bands,
 * crisp alpine stars, and a soft atmospheric moon halo.
 */
export function createSkyDomeMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uZenithColor: { value: new THREE.Color(0x060a14) },
      uMidColor: { value: new THREE.Color(0x101a2c) },
      uHorizonColor: { value: new THREE.Color(0x1d2938) },
      uSunDir: { value: new THREE.Vector3(0.4, -0.35, -0.84).normalize() },
      uSunColor: { value: new THREE.Color(0xffdfa8) },
      uSunVis: { value: 0.0 },
      uMoonDir: { value: new THREE.Vector3(-0.32, 0.44, -0.84).normalize() },
      uMoonVis: { value: 1.0 },
      uStarVis: { value: 1.0 },
    },
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uZenithColor;
      uniform vec3 uMidColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform float uSunVis;
      uniform vec3 uMoonDir;
      uniform float uMoonVis;
      uniform float uStarVis;
      varying vec3 vWorldDir;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = clamp(dir.y, 0.0, 1.0);

        // Dynamic celestial atmospheric gradient (night -> dawn -> alpine day -> fiery dusk)
        vec3 sky = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.24, h));
        sky = mix(sky, uZenithColor, smoothstep(0.2, 0.78, h));

        // High-altitude drifting Atlas mountain clouds lit dynamically by sun/moon
        if (dir.y > 0.02) {
          vec2 uv = dir.xz / (dir.y + 0.25) * 1.45 + vec2(uTime * 0.006, -uTime * 0.003);
          float c1 = noise(uv * 2.2);
          float c2 = noise(uv * 5.0 + 3.1);
          float cloud = smoothstep(0.46, 0.82, c1 * 0.65 + c2 * 0.35) * smoothstep(0.02, 0.22, dir.y) * (1.0 - smoothstep(0.55, 0.92, dir.y));
          float sunEdge = pow(max(dot(dir, uSunDir), 0.0), 4.0) * uSunVis;
          vec3 cloudCol = mix(uHorizonColor * 1.15 + vec3(0.08, 0.1, 0.14), uSunColor * 1.08, clamp(uSunVis * 0.55 + sunEdge * 0.55, 0.0, 0.92));
          sky = mix(sky, cloudCol, cloud * (0.38 + uSunVis * 0.16));
        }

        // Dynamic Sun disc + warm Mie forward-scattering horizon bloom
        if (uSunVis > 0.005) {
          float sunDot = max(dot(dir, uSunDir), 0.0);
          float sunHalo = pow(sunDot, 6.0) * 0.34 + pow(sunDot, 48.0) * 0.55 + pow(sunDot, 220.0) * 0.95;
          float sunDisc = smoothstep(0.9978, 0.9991, sunDot);
          sky += uSunColor * sunHalo * uSunVis;
          sky = mix(sky, vec3(1.0, 0.98, 0.92), sunDisc * uSunVis);
        }

        // Dynamic Moon disc + atmospheric silver scattering halo
        if (uMoonVis > 0.005) {
          float moonDot = max(dot(dir, uMoonDir), 0.0);
          float moonHalo = pow(moonDot, 16.0) * 0.34 + pow(moonDot, 120.0) * 0.55;
          float moonDisc = smoothstep(0.9986, 0.9993, moonDot);
          sky += vec3(0.52, 0.63, 0.78) * moonHalo * uMoonVis;
          sky = mix(sky, vec3(0.96, 0.93, 0.86), moonDisc * uMoonVis);
        }

        // Crisp Atlas mountain stars fading out naturally at sunrise
        if (dir.y > 0.14 && uStarVis > 0.02) {
          vec2 starGrid = floor(dir.xz / (dir.y + 0.12) * 110.0);
          float s = hash21(starGrid);
          if (s > 0.9945) {
            float twinkle = 0.65 + 0.35 * sin(uTime * 2.2 + s * 90.0);
            sky += vec3(0.85, 0.9, 1.0) * twinkle * smoothstep(0.14, 0.38, dir.y) * 0.88 * uStarVis;
          }
        }

        // Subtle horizon rim scatter
        float horizonGlow = pow(1.0 - h, 6.5);
        sky += uHorizonColor * horizonGlow * 0.24;

        gl_FragColor = vec4(sky, 1.0);
      }
    `,
  });
}

/**
 * Serene, Physically-Inspired Alpine Lake & Tranquil River Water Shader (Beer-Lambert + Fresnel):
 * - Calm, relaxing multi-directional capillary ripples & gentle long-wavelength swell
 * - Analytical vertex water-depth (`aWaterDepth`) for seamless organic shoreline feathering (zero harsh edges)
 * - Beer-Lambert optical color absorption (clear turquoise shallows -> alpine jade -> deep sapphire)
 * - Reflected sky zenith/horizon gradient + shimmering Sun/Moon reflection path + subtle mountain silhouette reflection
 * - Dual-layer refracted underwater caustics, delicate shoreline lapping rings & waterfall plunge-pool concentric waves
 */
function createRiverWaterMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uWindStrength: { value: 0.6 },
      uDeepColor: { value: new THREE.Color(0x06253b) },
      uMidColor: { value: new THREE.Color(0x127b85) },
      uShallowColor: { value: new THREE.Color(0x36c8bd) },
      uSkyZenith: { value: new THREE.Color(0x1f4578) },
      uSkyReflectColor: { value: new THREE.Color(0x7aa6ca) },
      uMoonColor: { value: new THREE.Color(0xffe6bd) },
      uMoonDir: { value: new THREE.Vector3(-0.32, 0.44, -0.84).normalize() },
      uFogColor: { value: new THREE.Color(0x182534) },
      uFogDensity: { value: 0.012 },
      uLightIntensity: { value: 1.2 },
    },
    vertexShader: `
      attribute float aWaterDepth;
      uniform float uTime;
      uniform float uWindStrength;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying vec3 vWaveNormal;
      varying float vDepth;
      varying float vCrest;

      vec3 calmWave(vec4 wave, vec3 p, float speedScale, inout vec3 tangent, inout vec3 binormal) {
        float steepness = wave.z;
        float wavelength = wave.w;
        float k = 6.2831853 / wavelength;
        float c = sqrt(9.8 / k) * speedScale;
        vec2 d = normalize(wave.xy);
        float f = k * (dot(d, p.xz) - c * uTime);
        float a = steepness / k;

        tangent += vec3(
          -d.x * d.x * (steepness * sin(f)),
          d.x * (steepness * cos(f)),
          -d.x * d.y * (steepness * sin(f))
        );
        binormal += vec3(
          -d.x * d.y * (steepness * sin(f)),
          d.y * (steepness * cos(f)),
          -d.y * d.y * (steepness * sin(f))
        );
        return vec3(
          d.x * (a * cos(f)),
          a * sin(f),
          d.y * (a * cos(f))
        );
      }

      void main() {
        vUv = uv;
        vDepth = aWaterDepth;
        vec3 p = position;
        vec3 tangent = vec3(1.0, 0.0, 0.0);
        vec3 binormal = vec3(0.0, 0.0, 1.0);
        vec3 disp = vec3(0.0);

        // Dampen vertical displacement smoothly near shallow shore so water kisses the bank calmly
        float depthAmp = smoothstep(0.04, 0.9, max(aWaterDepth, 0.0));
        float calmWind = 0.65 + clamp(uWindStrength, 0.2, 1.4) * 0.28;

        // 3 gentle, relaxing long-wavelength swells (tranquil glassy lake feel)
        disp += calmWave(vec4(0.24, 0.97, 0.026 * depthAmp * calmWind, 7.6), p, 0.24, tangent, binormal);
        disp += calmWave(vec4(-0.68, 0.73, 0.018 * depthAmp * calmWind, 4.8), p, 0.22, tangent, binormal);
        disp += calmWave(vec4(0.84, -0.54, 0.012 * depthAmp * calmWind, 2.9), p, 0.26, tangent, binormal);

        vec3 displaced = p + disp;
        vCrest = clamp(disp.y * 12.0 + 0.5, 0.0, 1.0);
        vec3 localN = normalize(cross(binormal, tangent));
        vWaveNormal = normalize(mat3(modelMatrix) * localN);

        vec4 wp = modelMatrix * vec4(displaced, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uWindStrength;
      uniform vec3 uDeepColor;
      uniform vec3 uMidColor;
      uniform vec3 uShallowColor;
      uniform vec3 uSkyZenith;
      uniform vec3 uSkyReflectColor;
      uniform vec3 uMoonColor;
      uniform vec3 uMoonDir;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      uniform float uLightIntensity;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying vec3 vWaveNormal;
      varying float vDepth;
      varying float vCrest;

      float hash21(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 34.23);
        return fract(p.x * p.y);
      }

      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      float fbmRipple(vec2 p) {
        float v = 0.0;
        v += 0.55 * vnoise(p);
        v += 0.30 * vnoise(p * 2.13 + vec2(4.7, -2.3));
        v += 0.15 * vnoise(p * 4.35 - vec2(1.9, 6.1));
        return v;
      }

      float causticPattern(vec2 uv, float t) {
        float c1 = vnoise(uv * 2.8 + vec2(t * 0.22, -t * 0.38));
        float c2 = vnoise(uv * 4.6 - vec2(t * 0.31, t * 0.27) + c1 * 0.65);
        return pow(clamp(1.0 - abs(c1 - c2) * 3.1, 0.0, 1.0), 2.6);
      }

      void main() {
        // Discard fragments cleanly outside the natural carved shoreline (zero rectangular seams)
        if (vDepth <= 0.004) discard;

        vec3 toCam = cameraPosition - vWorldPos;
        float camDist = length(toCam);
        vec3 viewDir = toCam / max(camDist, 0.0001);

        // Relaxing slow multi-directional glassy capillary micro-ripples
        float t = uTime * (0.42 + clamp(uWindStrength, 0.2, 1.2) * 0.16);
        vec2 pA = vWorldPos.xz * 0.48 + vec2(t * 0.18, -t * 0.36);
        vec2 pB = vWorldPos.xz * 0.92 + vec2(-t * 0.26, -t * 0.19);
        float rA = fbmRipple(pA);
        float rB = fbmRipple(pB);
        float eps = 0.07;
        float dAx = fbmRipple(pA + vec2(eps, 0.0)) - rA;
        float dAz = fbmRipple(pA + vec2(0.0, eps)) - rA;
        float dBx = fbmRipple(pB + vec2(eps, 0.0)) - rB;
        float dBz = fbmRipple(pB + vec2(0.0, eps)) - rB;

        // Concentric calm ripples expanding softly from the waterfall plunge pool (51.2, 3.8)
        vec2 plungeVec = vWorldPos.xz - vec2(51.2, 3.8);
        float plungeDist = length(plungeVec);
        float plungeEnv = exp(-plungeDist * 0.13) * smoothstep(0.6, 2.4, plungeDist);
        float plungeWave = cos(plungeDist * 3.4 - uTime * 3.6) * plungeEnv * 0.22;
        vec2 plungeDir = plungeVec / max(plungeDist, 0.001);

        // Silky, serene mirror-glass normal perturbation
        vec3 N = normalize(
          vWaveNormal +
          vec3((dAx * 0.52 + dBx * 0.34) + plungeDir.x * plungeWave, 0.0, (dAz * 0.52 + dBz * 0.34) + plungeDir.y * plungeWave)
        );

        // Physically-based Schlick Fresnel (F0 = 0.025 for serene glassy mountain lake)
        float ndotv = max(dot(N, viewDir), 0.0);
        float fresnel = 0.025 + 0.975 * pow(1.0 - ndotv, 4.0);

        // Reflected sky gradient + soft reflected Atlas mountain silhouette for realistic mirror lake
        vec3 reflDir = reflect(-viewDir, N);
        float reflElev = clamp(reflDir.y, 0.0, 1.0);
        vec3 skyRefl = mix(uSkyReflectColor * 1.08, uSkyZenith * 1.06, smoothstep(0.02, 0.52, reflElev));
        float mtnWave = 0.065 + 0.05 * sin(atan(reflDir.z, reflDir.x) * 7.0 + 1.2) + 0.028 * cos(atan(reflDir.z, reflDir.x) * 13.0);
        float mtnMask = 1.0 - smoothstep(mtnWave - 0.02, mtnWave + 0.045, reflElev);
        vec3 mtnTint = mix(uSkyReflectColor * 0.34, vec3(0.07, 0.14, 0.16), 0.5);
        skyRefl = mix(skyRefl, mtnTint, mtnMask * 0.45);

        // Crisp sun/moon sparkle ribbon & soft wide silk sheen across the lake surface
        vec3 lightDir = normalize(uMoonDir);
        vec3 halfVec = normalize(lightDir + viewDir);
        float specPin = pow(max(dot(N, halfVec), 0.0), 210.0);
        float specGlint = pow(max(dot(N, halfVec), 0.0), 38.0) * 0.58;
        float specSheen = pow(max(dot(N, halfVec), 0.0), 9.0) * 0.2;
        float lightScale = clamp(uLightIntensity * 0.78, 0.5, 1.75);

        // Warm golden shimmer reflection cast onto the calm water by the Cedar Pier Lantern (44.04, 25.08)
        vec2 pierLampVec = vWorldPos.xz - vec2(44.04, 25.08);
        float pierLampDist = length(pierLampVec);
        float pierLampShimmer = exp(-pierLampDist * 0.28) * (0.55 + 0.45 * sin(pierLampDist * 5.2 - uTime * 2.3 + rA * 4.5));
        float duskLampFactor = clamp(1.65 - uLightIntensity * 0.55, 0.28, 1.25);

        // Beer-Lambert optical water depth attenuation (crystal turquoise shallows -> alpine jade -> deep sapphire)
        float d = max(vDepth, 0.0);
        float shallowFactor = exp(-d * 1.08);
        float midFactor = exp(-d * 0.38);
        vec3 bodyCol = mix(uDeepColor, uMidColor, midFactor);
        bodyCol = mix(bodyCol, uShallowColor, shallowFactor * 0.86);

        // Bright crystal light transmission in daytime / atmospheric deep glow at twilight
        bodyCol *= (0.72 + clamp(uLightIntensity, 0.5, 2.2) * 0.38);

        // Animated underwater caustics shimmering brightly in clear shallows
        float caustics = causticPattern(vWorldPos.xz * 0.52, uTime) * smoothstep(2.5, 0.1, d) * smoothstep(0.02, 0.2, d);
        bodyCol += mix(vec3(0.28, 0.82, 0.84), uMoonColor, 0.4) * caustics * (0.48 * lightScale);

        // Delicate organic shoreline lapping foam & waterfall plunge-pool aeration
        float shoreWave = sin(d * 20.0 - uTime * 1.85 + rA * 4.5) * 0.5 + 0.5;
        float shoreLine = (1.0 - smoothstep(0.02, 0.32, d)) * smoothstep(0.34, 0.82, shoreWave * 0.65 + rB * 0.55);
        float plungeFoam = exp(-plungeDist * 0.22) * smoothstep(0.25, 0.78, rA * 0.6 + rB * 0.4);
        float foam = clamp(shoreLine * 0.55 + plungeFoam * 0.85, 0.0, 1.0);

        // Combine transmitted lake body + mirror Fresnel sky reflection + specular path + lantern glow + foam
        vec3 col = mix(bodyCol, skyRefl, clamp(fresnel * 0.9 + 0.09, 0.0, 0.9));
        col += uMoonColor * (specPin * 2.1 + specGlint + specSheen) * lightScale;
        col += vec3(1.0, 0.68, 0.28) * pierLampShimmer * duskLampFactor * 0.58;
        vec3 foamTint = mix(vec3(0.86, 0.95, 0.99), uMoonColor * 1.05, 0.28);
        col = mix(col, foamTint, foam * 0.72);

        // Exponential distance fog match so distant lake melts naturally into the mountain atmosphere
        float fogAmt = 1.0 - exp(-pow(camDist * uFogDensity, 2.0));
        col = mix(col, uFogColor, clamp(fogAmt, 0.0, 0.9));

        // Feathered shoreline alpha: crystal-clear at water's edge, rich glass depth in the middle
        float shoreFeather = smoothstep(0.01, 0.24, d);
        float alpha = shoreFeather * clamp(0.46 + (1.0 - shallowFactor) * 0.48 + fresnel * 0.28 + foam * 0.35, 0.0, 0.97);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

/**
 * Silky Layered GLSL Alpine Waterfall Shader with dynamic sun/moon lighting, soft aerated veil & plunge mist.
 */
function createWaterfallShaderMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uLightColor: { value: new THREE.Color(0xdcecf8) },
      uSkyColor: { value: new THREE.Color(0x527a96) },
      uLightIntensity: { value: 1.2 },
    },
    vertexShader: `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 pos = position;
        pos.z += sin(uv.y * 10.0 + uTime * 5.2 + uv.x * 6.5) * 0.11;
        pos.z += cos(uv.y * 18.0 + uTime * 7.8 - uv.x * 4.5) * 0.045;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uLightColor;
      uniform vec3 uSkyColor;
      uniform float uLightIntensity;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }

      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      void main() {
        vec2 flowUv1 = vec2(vUv.x * 5.0, vUv.y * 3.4 + uTime * 2.15);
        vec2 flowUv2 = vec2(vUv.x * 10.5 + 1.7, vUv.y * 6.2 + uTime * 3.35);
        vec2 flowUv3 = vec2(vUv.x * 18.0 - 0.9, vUv.y * 9.5 + uTime * 4.4);
        float n1 = vnoise(flowUv1);
        float n2 = vnoise(flowUv2);
        float n3 = vnoise(flowUv3);
        float streaks = smoothstep(0.24, 0.82, n1 * 0.48 + n2 * 0.34 + n3 * 0.26);

        // Silky aerated foam at crest lip & soft billowing splash base
        float plungeFoam = smoothstep(0.32, 0.0, vUv.y) * (0.76 + n2 * 0.3);
        float crestFoam = smoothstep(0.76, 0.94, vUv.y) * smoothstep(1.0, 0.88, vUv.y) * 0.62;
        float edgeFade = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x);
        float topFade = smoothstep(1.0, 0.85, vUv.y);
        float bottomFade = smoothstep(0.0, 0.07, vUv.y);

        float lit = 0.55 + clamp(uLightIntensity, 0.4, 2.2) * 0.36;
        vec3 waterCol = mix(vec3(0.16, 0.56, 0.66), uSkyColor * 0.95, 0.35) * lit;
        vec3 foamCol = mix(vec3(0.86, 0.96, 1.0), uLightColor * 1.08, 0.38) * lit;
        vec3 col = mix(waterCol, foamCol, clamp(streaks * 0.72 + plungeFoam + crestFoam, 0.0, 1.0));
        float alpha = clamp((0.52 + streaks * 0.36 + plungeFoam * 0.42) * edgeFade * topFade * bottomFade, 0.0, 0.92);

        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

export interface WorldMaterialLibrary {
  terrain: THREE.MeshStandardMaterial;
  masonry: THREE.MeshStandardMaterial;
  ancientStone: THREE.MeshStandardMaterial;
  cedarWood: THREE.MeshStandardMaterial;
  cedarBark: THREE.MeshStandardMaterial;
  cedarFoliage: THREE.MeshStandardMaterial;
  shrubFoliage: THREE.MeshStandardMaterial;
  deadWood: THREE.MeshStandardMaterial;
  rock: THREE.MeshStandardMaterial;
  wetRock: THREE.MeshStandardMaterial;
  snowRock: THREE.MeshStandardMaterial;
  caveRock: THREE.MeshStandardMaterial;
  frieze: THREE.MeshStandardMaterial;
  bronze: THREE.MeshStandardMaterial;
  wroughtIron: THREE.MeshStandardMaterial;
  glowAmber: THREE.MeshStandardMaterial;
  glowCyan: THREE.MeshStandardMaterial;
  water: THREE.ShaderMaterial;
  waterfall: THREE.ShaderMaterial;
  lightShaftMat: THREE.ShaderMaterial;
  grassTuft: THREE.MeshStandardMaterial;
  interiorPlaster: THREE.MeshStandardMaterial;
  cushionFabric: THREE.MeshStandardMaterial;
  rugRed: THREE.MeshStandardMaterial;
  woolCloak: THREE.MeshStandardMaterial;
  linenTunic: THREE.MeshStandardMaterial;
  contactShadow: THREE.MeshBasicMaterial;
  fireBillboardTex: THREE.CanvasTexture;
  warmGlowTex: THREE.CanvasTexture;
  mistSpriteTex: THREE.CanvasTexture;
  skyDomeMat: THREE.ShaderMaterial;
  updateEnvironment: (elapsed: number, windStrength: number, wetness: number, fogDensityMult?: number) => void;
  updateDynamicLighting: (sample: DynamicLightSample) => void;
  dispose: () => void;
}

export function createWorldMaterials(renderer: THREE.WebGLRenderer): WorldMaterialLibrary {
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const loader = new THREE.TextureLoader();
  const texturesToDispose: THREE.Texture[] = [];

  const stoneBumpFallback = createNoiseBumpTexture(256, 1.3, 2, 2);
  const woodBumpFallback = createNoiseBumpTexture(256, 1.1, 1, 6);
  const friezeMap = createCarvedStoneFriezeTexture();
  friezeMap.anisotropy = maxAniso;
  const shadowTex = createContactShadowTexture();
  const fireBillboardTex = createFireBillboardTexture();
  const warmGlowTex = createRadialGlowTexture(
    'rgba(255, 220, 145, 0.92)',
    'rgba(235, 128, 42, 0.34)',
    'rgba(180, 65, 10, 0)'
  );
  const mistSpriteTex = createRadialGlowTexture(
    'rgba(175, 195, 210, 0.24)',
    'rgba(130, 152, 168, 0.10)',
    'rgba(90, 110, 125, 0)'
  );
  const woolTex = createWovenFabricTexture('#232730', '#3d4452');
  const linenTex = createWovenFabricTexture('#634732', '#8c694a');

  texturesToDispose.push(
    stoneBumpFallback,
    woodBumpFallback,
    friezeMap,
    shadowTex,
    fireBillboardTex,
    warmGlowTex,
    mistSpriteTex,
    woolTex,
    linenTex
  );

  // Calibrated dark survival-horror PBR materials (low envMapIntensity on matte surfaces so shadows stay deep!)
  const terrain = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    bumpMap: stoneBumpFallback,
    bumpScale: 0.06,
    vertexColors: true,
    roughness: 0.95,
    metalness: 0.01,
    envMapIntensity: 0.1,
  });

  const masonry = new THREE.MeshStandardMaterial({
    color: 0xd0c6b6,
    bumpMap: stoneBumpFallback,
    bumpScale: 0.28,
    roughness: 0.9,
    metalness: 0.04,
    envMapIntensity: 0.16,
  });

  const ancientStone = new THREE.MeshStandardMaterial({
    color: 0x7d766b,
    bumpMap: stoneBumpFallback,
    bumpScale: 0.32,
    roughness: 0.85,
    metalness: 0.08,
    envMapIntensity: 0.22,
  });

  const cedarWood = new THREE.MeshStandardMaterial({
    color: 0xbcb3a5,
    bumpMap: woodBumpFallback,
    bumpScale: 0.24,
    roughness: 0.84,
    metalness: 0.04,
    envMapIntensity: 0.16,
  });

  // Pre-bound 2x2 neutral normal & roughness textures so PBR materials compile ONCE (zero mid-boot shader recompile storms!)
  const neutralNormalData = new Uint8Array([
    128, 128, 255, 255, 128, 128, 255, 255,
    128, 128, 255, 255, 128, 128, 255, 255,
  ]);
  const neutralNormalTex = new THREE.DataTexture(neutralNormalData, 2, 2, THREE.RGBAFormat);
  neutralNormalTex.needsUpdate = true;

  const neutralRoughData = new Uint8Array([
    218, 218, 218, 255, 218, 218, 218, 255,
    218, 218, 218, 255, 218, 218, 218, 255,
  ]);
  const neutralRoughTex = new THREE.DataTexture(neutralRoughData, 2, 2, THREE.RGBAFormat);
  neutralRoughTex.needsUpdate = true;
  texturesToDispose.push(neutralNormalTex, neutralRoughTex);

  const pendingTimers: number[] = [];
  let materialsDisposed = false;
  let staggerIndex = 0;

  // Load photographic seamless textures AND compute Sobel Normal + Roughness maps on staggered frames without triggering shader recompiles
  const attachPhotoPbr = (
    url: string,
    repX: number,
    repY: number,
    strength: number,
    targets: THREE.MeshStandardMaterial[],
    normalScaleVal = 1.25
  ) => {
    const slotDelay = (staggerIndex++) * 75;
    const tex = loader.load(url, (loaded) => {
      const img = loaded.image as HTMLImageElement | undefined;
      if (!img || img.width <= 0 || materialsDisposed) return;
      const timerId = window.setTimeout(() => {
        if (materialsDisposed) return;
        const { normalMap, roughnessMap } = buildNormalAndRoughnessFromImage(
          img,
          strength,
          repX,
          repY,
          maxAniso
        );
        texturesToDispose.push(normalMap, roughnessMap);
        for (const m of targets) {
          m.normalMap = normalMap;
          m.roughnessMap = roughnessMap;
        }
      }, slotDelay);
      pendingTimers.push(timerId);
    });
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repX, repY);
    tex.anisotropy = maxAniso;
    texturesToDispose.push(tex);
    for (const m of targets) {
      m.map = tex;
      m.normalMap = neutralNormalTex;
      m.normalScale.set(normalScaleVal, normalScaleVal);
      m.roughnessMap = neutralRoughTex;
      m.bumpMap = null;
    }
  };

  const needlePbr = createCedarNeedleTexture();
  texturesToDispose.push(needlePbr.map, needlePbr.bump);

  const cedarBark = new THREE.MeshStandardMaterial({
    color: 0x6f5b4a,
    bumpMap: woodBumpFallback,
    bumpScale: 0.35,
    roughness: 0.94,
    metalness: 0.02,
    envMapIntensity: 0.12,
  });

  const cedarFoliage = new THREE.MeshStandardMaterial({
    color: 0xaec6b5,
    map: needlePbr.map,
    bumpMap: needlePbr.bump,
    bumpScale: 0.56,
    roughness: 0.9,
    metalness: 0.02,
    envMapIntensity: 0.16,
    side: THREE.DoubleSide,
  });

  const shrubFoliage = new THREE.MeshStandardMaterial({
    color: 0xa2b79f,
    map: needlePbr.map,
    bumpMap: needlePbr.bump,
    bumpScale: 0.44,
    roughness: 0.92,
    metalness: 0.01,
    envMapIntensity: 0.14,
  });

  const deadWood = new THREE.MeshStandardMaterial({
    color: 0x798088,
    bumpMap: woodBumpFallback,
    bumpScale: 0.3,
    roughness: 0.92,
    metalness: 0.04,
    envMapIntensity: 0.15,
  });

  const rock = new THREE.MeshStandardMaterial({
    color: 0x808790,
    bumpMap: stoneBumpFallback,
    bumpScale: 0.38,
    roughness: 0.9,
    metalness: 0.05,
    envMapIntensity: 0.16,
  });

  const snowRock = new THREE.MeshStandardMaterial({
    color: 0xcfdce8,
    bumpMap: stoneBumpFallback,
    bumpScale: 0.24,
    roughness: 0.72,
    metalness: 0.05,
    envMapIntensity: 0.26,
  });

  const caveRock = new THREE.MeshStandardMaterial({
    color: 0x4b5260,
    bumpMap: stoneBumpFallback,
    bumpScale: 0.4,
    roughness: 0.86,
    metalness: 0.09,
    envMapIntensity: 0.18,
  });

  attachPhotoPbr(ASSET_TEXTURES.masonry, 2, 2, 2.8, [masonry, ancientStone]);
  attachPhotoPbr(ASSET_TEXTURES.cedarWood, 1.5, 1.5, 2.5, [cedarWood]);
  attachPhotoPbr(ASSET_TEXTURES.cedarBark, 1.5, 2.8, 3.2, [cedarBark, deadWood]);
  attachPhotoPbr(ASSET_TEXTURES.mountainGround, 52, 52, 0.95, [terrain], 0.58);
  attachPhotoPbr(ASSET_TEXTURES.atlasGranite, 2, 2, 2.2, [rock, snowRock, caveRock]);

  const frieze = new THREE.MeshStandardMaterial({
    color: 0xc2b5a2,
    map: friezeMap,
    bumpMap: stoneBumpFallback,
    bumpScale: 0.22,
    roughness: 0.82,
    metalness: 0.1,
    envMapIntensity: 0.18,
  });

  const bronze = new THREE.MeshStandardMaterial({
    color: 0xa67c3e,
    roughness: 0.32,
    metalness: 0.86,
    envMapIntensity: 0.72,
  });

  const wroughtIron = new THREE.MeshStandardMaterial({
    color: 0x22252b,
    roughness: 0.48,
    metalness: 0.78,
    envMapIntensity: 0.55,
  });

  const glowAmber = new THREE.MeshStandardMaterial({
    color: 0xffc670,
    emissive: 0xe67a1e,
    emissiveIntensity: 2.3,
    roughness: 0.25,
    metalness: 0.15,
  });

  const glowCyan = new THREE.MeshStandardMaterial({
    color: 0x7ad6e8,
    emissive: 0x2a8ea8,
    emissiveIntensity: 1.7,
    roughness: 0.22,
    metalness: 0.18,
  });

  const wetRock = new THREE.MeshStandardMaterial({
    color: 0x56646e,
    bumpMap: stoneBumpFallback,
    bumpScale: 0.32,
    roughness: 0.3,
    metalness: 0.16,
    envMapIntensity: 0.62,
  });
  attachPhotoPbr(ASSET_TEXTURES.atlasGranite, 2, 2, 3.0, [wetRock]);

  // Warm interior lime-clay plaster & woven Berber cushion fabric for accessible house interiors
  const interiorPlaster = new THREE.MeshStandardMaterial({
    color: 0x705843,
    bumpMap: stoneBumpFallback,
    bumpScale: 0.18,
    roughness: 0.94,
    metalness: 0.02,
    envMapIntensity: 0.12,
  });
  attachPhotoPbr(ASSET_TEXTURES.masonry, 2, 2, 1.8, [interiorPlaster]);
  const cushionTex = createWovenFabricTexture('#6b2a22', '#b88c4a');
  texturesToDispose.push(cushionTex);
  const cushionFabric = new THREE.MeshStandardMaterial({
    color: 0xd0bca2,
    map: cushionTex,
    roughness: 0.9,
    metalness: 0.02,
    envMapIntensity: 0.14,
  });

  // Alpha-cutout wild Middle Atlas mountain grass blade tuft texture
  const grassCanvas = document.createElement('canvas');
  grassCanvas.width = 128;
  grassCanvas.height = 128;
  const gCtx = grassCanvas.getContext('2d')!;
  gCtx.clearRect(0, 0, 128, 128);
  for (let b = 0; b < 18; b++) {
    const bx = 14 + (b / 17) * 100 + Math.sin(b * 3.1) * 4;
    const h = 58 + ((b * 29) % 58);
    const lean = Math.sin(b * 1.7) * 18;
    const grad = gCtx.createLinearGradient(bx, 128, bx + lean, 128 - h);
    grad.addColorStop(0, '#1e2b1a');
    grad.addColorStop(0.65, '#3b5231');
    grad.addColorStop(1, '#6f7c4f');
    gCtx.strokeStyle = grad;
    gCtx.lineWidth = 3.2 - (b % 3) * 0.6;
    gCtx.lineCap = 'round';
    gCtx.beginPath();
    gCtx.moveTo(bx, 128);
    gCtx.quadraticCurveTo(bx + lean * 0.4, 128 - h * 0.55, bx + lean, 128 - h);
    gCtx.stroke();
  }
  const grassTex = new THREE.CanvasTexture(grassCanvas);
  grassTex.colorSpace = THREE.SRGBColorSpace;
  texturesToDispose.push(grassTex);

  const grassTuft = new THREE.MeshStandardMaterial({
    color: 0xb7c4a8,
    map: grassTex,
    alphaTest: 0.36,
    side: THREE.DoubleSide,
    roughness: 0.9,
    metalness: 0.02,
    envMapIntensity: 0.14,
  });

  // Volumetric moonlight god-ray shaft shader (soft Fresnel + vertical attenuation)
  const lightShaftMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(0x9bc0e6) },
      uOpacity: { value: 0.11 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormalView = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      void main() {
        float edgeFade = pow(abs(dot(vNormalView, vViewDir)), 1.7);
        float verticalFade = smoothstep(0.0, 0.25, vUv.y) * (1.0 - smoothstep(0.55, 1.0, vUv.y));
        float shimmer = 0.82 + 0.18 * sin(vUv.x * 12.0 + uTime * 0.65);
        float a = edgeFade * verticalFade * shimmer * uOpacity;
        gl_FragColor = vec4(uColor, a);
      }
    `,
  });

  // Multi-scale anti-tiling realistic soil detail + slope rock strata + wet shoreline pebbles + submerged lakebed caustics
  const heightFogUniforms = {
    uHeightFogDensity: { value: 0.24 },
    uHeightFogColor: { value: new THREE.Color(0x182534) },
    uTerrainTime: { value: 0 },
  };
  terrain.onBeforeCompile = (shader) => {
    shader.uniforms.uHeightFogDensity = heightFogUniforms.uHeightFogDensity;
    shader.uniforms.uHeightFogColor = heightFogUniforms.uHeightFogColor;
    shader.uniforms.uTerrainTime = heightFogUniforms.uTerrainTime;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         varying vec3 vTerrainWorldPos;
         varying vec3 vTerrainWorldNorm;
         varying float vCamDist;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         vec4 hfWp = modelMatrix * vec4(transformed, 1.0);
         vTerrainWorldPos = hfWp.xyz;
         vTerrainWorldNorm = normalize(mat3(modelMatrix) * objectNormal);
         vCamDist = length(cameraPosition - hfWp.xyz);`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform float uHeightFogDensity;
         uniform vec3 uHeightFogColor;
         uniform float uTerrainTime;
         varying vec3 vTerrainWorldPos;
         varying vec3 vTerrainWorldNorm;
         varying float vCamDist;

         float soilHash(vec2 p) {
           p = fract(p * vec2(123.34, 456.21));
           p += dot(p, p + 45.32);
           return fract(p.x * p.y);
         }
         float soilNoise(vec2 p) {
           vec2 i = floor(p);
           vec2 f = fract(p);
           f = f * f * (3.0 - 2.0 * f);
           return mix(
             mix(soilHash(i), soilHash(i + vec2(1.0, 0.0)), f.x),
             mix(soilHash(i + vec2(0.0, 1.0)), soilHash(i + vec2(1.0, 1.0)), f.x),
             f.y
           );
         }
         float soilFbm(vec2 p) {
           float v = 0.0;
           v += 0.55 * soilNoise(p);
           v += 0.30 * soilNoise(p * 2.13 + vec2(13.7, 7.1));
           v += 0.15 * soilNoise(p * 4.41 + vec2(5.2, 19.4));
           return v;
         }`
      )
      .replace(
        '#include <map_fragment>',
        `#ifdef USE_MAP
          // Anti-tiling multi-scale rotated photo sampling (fine soil, grit & earth variation)
          vec2 wpXZ_m = vTerrainWorldPos.xz;
          float macroBlend_m = soilFbm(wpXZ_m * 0.09);
          vec2 uvMacro_m = mat2(0.8, -0.6, 0.6, 0.8) * (vMapUv * 0.38);
          vec2 uvMicro_m = mat2(0.6, 0.8, -0.8, 0.6) * (vMapUv * 2.35);
          vec4 texP = texture2D(map, vMapUv);
          vec4 texM = texture2D(map, uvMacro_m);
          vec4 texS = texture2D(map, uvMicro_m);

          float nearD_m = 1.0 - smoothstep(14.0, 56.0, vCamDist);
          vec3 rawTex = mix(texP.rgb, texM.rgb, 0.42 + macroBlend_m * 0.22);
          rawTex = mix(rawTex, rawTex * (0.66 + texS.rgb * 0.72), nearD_m * 0.65);

          // High-contrast luminance-balanced earth micro-texture (preserves biome hues without flat grey wash)
          float texLum = dot(rawTex, vec3(0.299, 0.587, 0.114));
          vec3 texDetail = mix(
            vec3(0.95 + (texLum - 0.44) * 1.15),
            (rawTex / max(0.24, texLum)) * (0.94 + (texLum - 0.44) * 0.95),
            0.55
          );
          diffuseColor.rgb *= clamp(texDetail, vec3(0.56), vec3(1.42));
          diffuseColor.a *= texP.a;
        #endif`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        {
          // Rich world-space ground micro-detail applied AFTER vertex biome colors!
          vec2 wpXZ = vTerrainWorldPos.xz;
          float nearD = 1.0 - smoothstep(14.0, 58.0, vCamDist);
          float fbmMacro = soilFbm(wpXZ * 0.11);
          float fbmMid = soilFbm(wpXZ * 0.68);
          float fbmFine = soilFbm(wpXZ * 2.9);
          float pebbleGrit = soilNoise(wpXZ * 7.8);
          float grassStipple = soilNoise(wpXZ * 13.5);

          // Natural Middle Atlas earth clods, pebbles, and organic mottled patchiness
          float patchTone = 0.74 + fbmMacro * 0.28 + (fbmMid - 0.5) * 0.28;
          float fineTone = 1.0 + ((fbmFine - 0.5) * 0.30 + (pebbleGrit - 0.5) * 0.26) * nearD;
          vec3 groundCol = diffuseColor.rgb * patchTone * fineTone;

          // Subtle dry pebble specks & organic grass blade grain on natural ground
          float greenness = clamp((diffuseColor.g - diffuseColor.r * 0.88) * 5.0, 0.0, 1.0);
          vec3 grassDetail = mix(vec3(0.76, 0.88, 0.70), vec3(1.10, 1.16, 0.92), grassStipple);
          groundCol = mix(groundCol, groundCol * grassDetail, greenness * nearD * 0.65);
          // Warm packed limestone gravel specks on earthen trails
          float gravelSpeck = smoothstep(0.72, 0.92, pebbleGrit) * (1.0 - greenness * 0.65) * nearD;
          groundCol = mix(groundCol, groundCol * 1.28 + vec3(0.04, 0.03, 0.02), gravelSpeck * 0.52);

          // Steep slopes: crisp layered Middle Atlas limestone & slate strata (calibrated in TRUE linear RGB!)
          float slopeAmt = 1.0 - clamp(vTerrainWorldNorm.y, 0.0, 1.0);
          float slopeRock = smoothstep(0.10, 0.32, slopeAmt);
          float strataWave = 0.5 + 0.5 * sin(vTerrainWorldPos.y * 5.4 + fbmMid * 4.0 + fbmMacro * 2.8);
          float crack = smoothstep(0.12, 0.30, abs(fbmFine - 0.5) * 2.0);
          // Linear equivalents of sRGB #2b2926 (dark slate) -> #6e6559 (warm weathered Atlas limestone)
          vec3 cliffDark = vec3(0.028, 0.027, 0.026);
          vec3 cliffLight = vec3(0.145, 0.126, 0.102);
          vec3 atlasCliff = mix(cliffDark, cliffLight, strataWave * 0.68 + fbmMid * 0.32);
          atlasCliff *= (0.72 + 0.28 * crack) * (0.82 + pebbleGrit * 0.34 * nearD);
          groundCol = mix(groundCol, atlasCliff, slopeRock * 0.88);

          // NW Snow Mountains & high outer alpine summits ONLY (strictly edge0 < edge1 for standard GLSL!)
          float snowZone = (1.0 - smoothstep(-28.0, -8.0, wpXZ.x)) * (1.0 - smoothstep(-26.0, -6.0, wpXZ.y));
          float summitSnow = smoothstep(13.5, 17.5, vTerrainWorldPos.y + (fbmMacro - 0.5) * 1.8);
          float snowMask = clamp(max(snowZone * smoothstep(2.2, 5.0, vTerrainWorldPos.y), summitSnow), 0.0, 1.0);
          snowMask *= (1.0 - smoothstep(0.22, 0.42, slopeAmt));
          // Linear equivalents of sRGB #9bb0c8 (wind-drift shadow) -> #dbe6f2 (sunlit alpine powder)
          float sastrugi = 0.5 + 0.5 * sin(wpXZ.x * 1.45 + wpXZ.y * 0.85 + fbmMid * 3.8);
          float snowDrift = smoothstep(0.10, 0.90, sastrugi * 0.62 + fbmFine * 0.38);
          vec3 snowShadowTint = vec3(0.24, 0.31, 0.42);
          vec3 snowCrest = vec3(0.56, 0.63, 0.72);
          vec3 snowAlbedo = mix(snowShadowTint, snowCrest, 0.22 + snowDrift * 0.78);
          snowAlbedo *= (0.90 + pebbleGrit * 0.16 * nearD);
          groundCol = mix(groundCol, snowAlbedo, snowMask * 0.92);

          // Wet shoreline pebbled sand strictly along the alpine lake waterline & refracted lakebed caustics
          float inLakeRegion =
            smoothstep(20.0, 26.0, wpXZ.x) *
            smoothstep(-18.0, -10.0, wpXZ.y) *
            (1.0 - smoothstep(44.0, 52.0, wpXZ.y));
          float shoreBand = (1.0 - smoothstep(-0.32, 0.28, vTerrainWorldPos.y)) * inLakeRegion;
          vec3 wetPebble = mix(vec3(0.085, 0.080, 0.062), vec3(0.18, 0.16, 0.12), fbmFine) * (0.82 + 0.34 * pebbleGrit);
          groundCol = mix(groundCol, wetPebble, shoreBand * 0.68);

          float underwater = (1.0 - smoothstep(-0.58, -0.24, vTerrainWorldPos.y)) * inLakeRegion;
          if (underwater > 0.01) {
            float ca1 = soilNoise(wpXZ * 1.45 + vec2(uTerrainTime * 0.22, -uTerrainTime * 0.34));
            float ca2 = soilNoise(wpXZ * 2.4 - vec2(uTerrainTime * 0.28, uTerrainTime * 0.21) + ca1 * 0.6);
            float bedCaustic = pow(clamp(1.0 - abs(ca1 - ca2) * 3.0, 0.0, 1.0), 2.5);
            float depthFade = smoothstep(-2.8, -0.4, vTerrainWorldPos.y);
            groundCol = mix(groundCol * 0.76, groundCol * vec3(0.56, 0.86, 0.84), underwater * 0.55);
            groundCol += vec3(0.24, 0.62, 0.64) * bedCaustic * underwater * depthFade * 0.45;
          }

          diffuseColor.rgb = groundCol;
        }`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
         // Keep alpine soil, turf, and snow genuinely matte (eliminate glossy/plastic specular glare)
         float rSlope = 1.0 - clamp(vTerrainWorldNorm.y, 0.0, 1.0);
         float rSnow = clamp(smoothstep(5.4, 8.2, vTerrainWorldPos.y) * (1.0 - smoothstep(0.24, 0.48, rSlope)), 0.0, 1.0);
         roughnessFactor = clamp(max(roughnessFactor, 0.84), 0.76, 0.98);
         roughnessFactor = mix(roughnessFactor, 0.95, rSnow);`
      )
      .replace(
        '#include <fog_fragment>',
        `float valleyBand = 1.0 - smoothstep(-2.4, 3.8, vTerrainWorldPos.y);
         float distFactor = smoothstep(18.0, 82.0, vCamDist);
         float hfAmt = clamp(valleyBand * distFactor * uHeightFogDensity, 0.0, 0.42);
         gl_FragColor.rgb = mix(gl_FragColor.rgb, uHeightFogColor, hfAmt);
         #include <fog_fragment>`
      );
  };

  // Shared GPU Wind-Sway Uniforms injected via onBeforeCompile on cedar canopies, shrubs & wild grass
  const windUniforms = {
    uWindTime: { value: 0 },
    uWindStrength: { value: 0.65 },
  };
  const attachWindSway = (mat: THREE.MeshStandardMaterial, amplitude: number) => {
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uWindTime = windUniforms.uWindTime;
      shader.uniforms.uWindStrength = windUniforms.uWindStrength;
      shader.vertexShader =
        'uniform float uWindTime;\nuniform float uWindStrength;\n' + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        float swayMask = clamp(position.y * 0.25, 0.0, 1.5);
        float phase = position.x * 0.7 + position.z * 0.5;
        transformed.x += sin(uWindTime * 1.85 + phase) * ${amplitude.toFixed(3)} * swayMask * uWindStrength;
        transformed.z += cos(uWindTime * 1.45 + phase * 1.3) * ${(amplitude * 0.75).toFixed(3)} * swayMask * uWindStrength;
        `
      );
    };
  };
  attachWindSway(cedarFoliage, 0.13);
  attachWindSway(shrubFoliage, 0.09);
  attachWindSway(grassTuft, 0.12);

  const water = createRiverWaterMaterial();
  const waterfall = createWaterfallShaderMaterial();

  const rugRed = new THREE.MeshStandardMaterial({
    color: 0x6b2820,
    bumpMap: woodBumpFallback,
    bumpScale: 0.08,
    roughness: 0.95,
    metalness: 0.02,
    envMapIntensity: 0.1,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const woolCloak = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: woolTex,
    roughness: 0.92,
    metalness: 0.03,
    envMapIntensity: 0.14,
    side: THREE.DoubleSide,
  });

  const linenTunic = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: linenTex,
    roughness: 0.88,
    metalness: 0.04,
    envMapIntensity: 0.14,
  });

  const contactShadow = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.62,
  });

  const skyDomeMat = createSkyDomeMaterial();

  const allMats: THREE.Material[] = [
    terrain,
    masonry,
    ancientStone,
    cedarWood,
    cedarBark,
    cedarFoliage,
    shrubFoliage,
    grassTuft,
    deadWood,
    rock,
    wetRock,
    snowRock,
    caveRock,
    frieze,
    bronze,
    wroughtIron,
    glowAmber,
    glowCyan,
    water,
    waterfall,
    lightShaftMat,
    interiorPlaster,
    cushionFabric,
    rugRed,
    woolCloak,
    linenTunic,
    contactShadow,
    skyDomeMat,
  ];

  return {
    terrain,
    masonry,
    ancientStone,
    cedarWood,
    cedarBark,
    cedarFoliage,
    shrubFoliage,
    deadWood,
    rock,
    wetRock,
    snowRock,
    caveRock,
    frieze,
    bronze,
    wroughtIron,
    glowAmber,
    glowCyan,
    water,
    waterfall,
    lightShaftMat,
    grassTuft,
    interiorPlaster,
    cushionFabric,
    rugRed,
    woolCloak,
    linenTunic,
    contactShadow,
    fireBillboardTex,
    warmGlowTex,
    mistSpriteTex,
    skyDomeMat,
    updateEnvironment: (elapsed: number, windStrength: number, wetness: number, fogDensityMult = 1.0) => {
      skyDomeMat.uniforms.uTime.value = elapsed;
      windUniforms.uWindTime.value = elapsed;
      windUniforms.uWindStrength.value = windStrength;
      water.uniforms.uTime.value = elapsed;
      water.uniforms.uWindStrength.value = windStrength;
      waterfall.uniforms.uTime.value = elapsed;
      lightShaftMat.uniforms.uTime.value = elapsed;
      heightFogUniforms.uTerrainTime.value = elapsed;
      heightFogUniforms.uHeightFogDensity.value = 0.24 * Math.max(0.7, Math.min(1.6, fogDensityMult));
      water.uniforms.uFogDensity.value = 0.011 * Math.max(0.7, Math.min(1.6, fogDensityMult));

      // Dynamic wet-surface response during rain or near river/waterfall (keep soil matte!)
      const w = Math.max(0, Math.min(1, wetness));
      terrain.roughness = 0.95 - w * 0.16;
      terrain.envMapIntensity = 0.1 + w * 0.14;
      masonry.roughness = 0.88 - w * 0.22;
      masonry.envMapIntensity = 0.16 + w * 0.18;
      rock.roughness = 0.88 - w * 0.28;
      rock.envMapIntensity = 0.16 + w * 0.22;
    },
    updateDynamicLighting: (sample: DynamicLightSample) => {
      skyDomeMat.uniforms.uZenithColor.value.setRGB(sample.skyZenith[0], sample.skyZenith[1], sample.skyZenith[2]);
      skyDomeMat.uniforms.uMidColor.value.setRGB(sample.skyMid[0], sample.skyMid[1], sample.skyMid[2]);
      skyDomeMat.uniforms.uHorizonColor.value.setRGB(sample.skyHorizon[0], sample.skyHorizon[1], sample.skyHorizon[2]);
      skyDomeMat.uniforms.uSunDir.value.set(sample.sunDir[0], sample.sunDir[1], sample.sunDir[2]);
      skyDomeMat.uniforms.uSunColor.value.setRGB(sample.keyColor[0], sample.keyColor[1], sample.keyColor[2]);
      skyDomeMat.uniforms.uSunVis.value = sample.sunDiscVisibility;
      skyDomeMat.uniforms.uMoonDir.value.set(sample.moonDir[0], sample.moonDir[1], sample.moonDir[2]);
      skyDomeMat.uniforms.uMoonVis.value = sample.moonDiscVisibility;
      skyDomeMat.uniforms.uStarVis.value = sample.starVisibility;

      // Sync tranquil lake & river reflection, specular sun/moon path, sky zenith & distance fog
      water.uniforms.uMoonDir.value.set(sample.keyDir[0], sample.keyDir[1], sample.keyDir[2]);
      water.uniforms.uMoonColor.value.setRGB(sample.keyColor[0], sample.keyColor[1], sample.keyColor[2]);
      water.uniforms.uSkyZenith.value.setRGB(sample.skyZenith[0], sample.skyZenith[1], sample.skyZenith[2]);
      water.uniforms.uSkyReflectColor.value.setRGB(
        sample.waterReflect[0],
        sample.waterReflect[1],
        sample.waterReflect[2]
      );
      water.uniforms.uFogColor.value.setRGB(sample.fogColor[0], sample.fogColor[1], sample.fogColor[2]);
      water.uniforms.uLightIntensity.value = sample.keyIntensity;

      // Sync waterfall lighting & foam glint to live Sun/Moon
      waterfall.uniforms.uLightColor.value.setRGB(sample.keyColor[0], sample.keyColor[1], sample.keyColor[2]);
      waterfall.uniforms.uSkyColor.value.setRGB(
        sample.waterReflect[0],
        sample.waterReflect[1],
        sample.waterReflect[2]
      );
      waterfall.uniforms.uLightIntensity.value = sample.keyIntensity;

      // Sync terrain valley height-fog color & volumetric light shafts to live celestial palette
      heightFogUniforms.uHeightFogColor.value.setRGB(sample.fogColor[0], sample.fogColor[1], sample.fogColor[2]);
      lightShaftMat.uniforms.uColor.value.setRGB(sample.keyColor[0], sample.keyColor[1], sample.keyColor[2]);
      lightShaftMat.uniforms.uOpacity.value = 0.08 + sample.keyIntensity * 0.045;

      // Modulate glowing lanterns & amber glass brightness smoothly between midday and night
      glowAmber.emissiveIntensity = 0.95 + sample.lampGlowFactor * 1.45;
    },
    dispose: () => {
      materialsDisposed = true;
      pendingTimers.forEach((id) => clearTimeout(id));
      texturesToDispose.forEach((t) => t.dispose());
      allMats.forEach((m) => m.dispose());
    },
  };
}

export type WetSurfaceKind = 'rock' | 'stone' | 'wood' | 'terrain';

/**
 * Pure, NaN-safe physically-inspired surface roughness modulation under Atlas rain & snowmelt.
 */
export function computeWetSurfaceRoughness(
  baseRoughnessRaw: number,
  wetnessRaw: number,
  surfaceKind: WetSurfaceKind = 'rock'
): number {
  const base = Number.isFinite(baseRoughnessRaw) ? Math.max(0.08, Math.min(1.0, baseRoughnessRaw)) : 0.82;
  const wet = Number.isFinite(wetnessRaw) ? Math.max(0, Math.min(1, wetnessRaw)) : 0;
  if (wet <= 0.001) return Number(base.toFixed(3));
  const dropMult =
    surfaceKind === 'rock'
      ? 0.48
      : surfaceKind === 'stone'
        ? 0.42
        : surfaceKind === 'wood'
          ? 0.34
          : 0.28;
  const minFloor = surfaceKind === 'rock' || surfaceKind === 'stone' ? 0.22 : 0.34;
  const next = Math.max(minFloor, base * (1 - wet * dropMult));
  return Number(next.toFixed(3));
}


export interface MossCoverageBlend {
  mossFactor: number;
  tintHex: number;
  roughnessDelta: number;
}

/**
 * Pure, NaN-safe procedural moss coverage evaluator for ancient Atlas masonry and boulders.
 * Lush damp moss thrives in the waterfall valley and cedar forest at lower elevations,
 * moderates in foggy/cave zones, and vanishes on frozen high snow peaks.
 */
export function computeMossCoverageBlend(
  biome: string,
  moistureRaw: number,
  elevationYRaw: number
): MossCoverageBlend {
  const moisture = Number.isFinite(moistureRaw) ? Math.max(0, Math.min(1, moistureRaw)) : 0.4;
  const elev = Number.isFinite(elevationYRaw) ? elevationYRaw : 4;

  if (biome === 'snow_mountains' || elev > 14) {
    return { mossFactor: 0, tintHex: 0x8a857b, roughnessDelta: 0 };
  }

  const biomeBase =
    biome === 'valley_waterfall'
      ? 0.78
      : biome === 'cedar_forest'
        ? 0.66
        : biome === 'fog_region'
          ? 0.46
          : biome === 'underground_caves'
            ? 0.38
            : 0.22;

  const elevFactor = Math.max(0, Math.min(1, 1 - Math.max(0, elev - 2) / 12));
  const rawMoss = biomeBase * (0.45 + moisture * 0.55) * elevFactor;
  const mossFactor = Number(Math.max(0, Math.min(0.85, rawMoss)).toFixed(3));
  const tintHex = mossFactor >= 0.45 ? 0x3f5e39 : mossFactor >= 0.2 ? 0x5c6b4d : 0x7b7a69;
  const roughnessDelta = Number((mossFactor * 0.14).toFixed(3));

  return { mossFactor, tintHex, roughnessDelta };
}


export interface CaveBioluminescence {
  emissiveIntensity: number;
  tintHex: number;
  pulseWave: number;
  active: boolean;
}

/**
 * Pure, NaN-safe subterranean bioluminescence evaluator for glowing cave fungi & ancient crystal veins.
 * Awakens softly inside underground_caves and ancient_city as Ayyur approaches, surging when Amanar's
 * defensive pulse ripples across the cavern walls.
 */
export function computeCaveBioluminescence(
  biome: string,
  distanceToPlayerRaw: number,
  pulseFlashRaw = 0,
  elapsedRaw = 0
): CaveBioluminescence {
  if (biome !== 'underground_caves' && biome !== 'ancient_city') {
    return { emissiveIntensity: 0, tintHex: 0x000000, pulseWave: 0, active: false };
  }
  const dist = Number.isFinite(distanceToPlayerRaw) ? Math.max(0, distanceToPlayerRaw) : 25;
  const pulseFlash = Number.isFinite(pulseFlashRaw) ? Math.max(0, Math.min(1, pulseFlashRaw)) : 0;
  const elapsed = Number.isFinite(elapsedRaw) ? elapsedRaw : 0;

  const prox = dist < 24 ? Math.max(0, Math.min(1, 1 - dist / 24)) : 0;
  const breath = 0.85 + 0.15 * Math.sin(elapsed * 2.1);
  const baseGlow = (0.14 + prox * 0.56) * breath;
  const pulseBoost = pulseFlash * 0.88;
  const emissiveIntensity = Number(Math.max(0.08, Math.min(1.65, baseGlow + pulseBoost)).toFixed(3));
  const tintHex =
    pulseFlash > 0.35
      ? 0x6ef3d6
      : biome === 'ancient_city'
        ? 0x3ec8b8
        : 0x2ea69a;

  return {
    emissiveIntensity,
    tintHex,
    pulseWave: Number(breath.toFixed(3)),
    active: true,
  };
}


export interface FrostRimRoughnessProfile {
  roughness: number;
  frostSheen: number;
  rimTintHex: number;
  isFrosted: boolean;
}

/**
 * Pure, NaN-safe alpine frost-crystal sheen & glazed-stone roughness evaluator.
 * Blends freezing storm frost coating over Middle Atlas stonework and cedar bark
 * while keeping warm dry surfaces at their authored base roughness.
 */
export function computeFrostRimRoughness(
  baseRoughnessRaw: number,
  snowIntensityRaw: number,
  temperatureCRaw: number,
  wetnessRaw = 0
): FrostRimRoughnessProfile {
  const baseRough = Number.isFinite(baseRoughnessRaw)
    ? Math.max(0.18, Math.min(0.96, baseRoughnessRaw))
    : 0.78;
  const snow = Number.isFinite(snowIntensityRaw)
    ? Math.max(0, Math.min(1, snowIntensityRaw))
    : 0;
  const tempC = Number.isFinite(temperatureCRaw)
    ? Math.max(-25, Math.min(40, temperatureCRaw))
    : 12;
  const wet = Number.isFinite(wetnessRaw) ? Math.max(0, Math.min(1, wetnessRaw)) : 0;

  const freezeFactor = tempC < 2 ? Math.max(0, Math.min(1, (2 - tempC) / 14)) : 0;
  const frostCover = Math.max(0, Math.min(1, freezeFactor * (0.45 + snow * 0.55 + wet * 0.25)));
  const isFrosted = frostCover >= 0.18;

  const glazeDrop = frostCover * 0.26 + wet * 0.14;
  const roughness = Number(Math.max(0.18, Math.min(0.96, baseRough - glazeDrop)).toFixed(3));
  const frostSheen = Number(Math.max(0, Math.min(0.85, frostCover * 0.85)).toFixed(3));
  const rimTintHex = isFrosted ? 0xd8ecff : wet > 0.35 ? 0xb8d4e8 : 0xffffff;

  return {
    roughness,
    frostSheen,
    rimTintHex,
    isFrosted,
  };
}


export interface WetMossEmissiveTintProfile {
  saturationBoost: number;
  sheenRoughness: number;
  emissiveStrength: number;
  tintHex: number;
  active: boolean;
}

/**
 * Pure, NaN-safe wet emerald moss saturation & nocturnal damp-sheen evaluator.
 * Enriches moss-draped waterfall boulders and cedar roots during rainstorms and mist.
 */
export function computeWetMossEmissiveTint(
  wetnessRaw: number,
  mossCoverageRaw: number,
  nightFactorRaw = 0
): WetMossEmissiveTintProfile {
  const wet = Number.isFinite(wetnessRaw) ? Math.max(0, Math.min(1, wetnessRaw)) : 0;
  const moss = Number.isFinite(mossCoverageRaw) ? Math.max(0, Math.min(1, mossCoverageRaw)) : 0;
  const night = Number.isFinite(nightFactorRaw) ? Math.max(0, Math.min(1, nightFactorRaw)) : 0;

  if (moss < 0.15 || wet < 0.15) {
    return {
      saturationBoost: 0,
      sheenRoughness: 0.9,
      emissiveStrength: 0,
      tintHex: 0x4a6b4e,
      active: false,
    };
  }

  const blend = moss * wet;
  const saturationBoost = Number(Math.max(0, Math.min(0.45, blend * 0.45)).toFixed(3));
  const sheenRoughness = Number(Math.max(0.34, Math.min(0.92, 0.88 - blend * 0.5)).toFixed(3));
  const emissiveStrength = Number(
    Math.max(0, Math.min(0.28, blend * (0.06 + night * 0.22))).toFixed(3)
  );
  const tintHex = night >= 0.55 ? 0x3a9464 : 0x2d7a4f;

  return {
    saturationBoost,
    sheenRoughness,
    emissiveStrength,
    tintHex,
    active: true,
  };
}
