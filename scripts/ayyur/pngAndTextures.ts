import zlib from 'zlib';

export interface EncodedPbrTextureSet {
  name: string;
  baseColorPng: Uint8Array;
  normalPng: Uint8Array;
  metallicRoughnessPng: Uint8Array;
  metallicFactor: number;
  roughnessFactor: number;
  normalScale: number;
  doubleSided?: boolean;
}

/* -------------------------------------------------------------------------- */
/* FAST PURE-NODE PNG ENCODER (RGBA8 -> VALID SPEC PNG BUFFER)                */
/* -------------------------------------------------------------------------- */

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makePngChunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, data.length, false);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  const crc = crc32(out.subarray(4, 8 + data.length));
  view.setUint32(8 + data.length, crc, false);
  return out;
}

export function encodePngRGBA(width: number, height: number, rgba: Uint8Array): Uint8Array {
  // Prefix each scanline with filter byte 1 (Sub filter) for high compression ratio on textures
  const stride = width * 4;
  const raw = new Uint8Array((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowOut = y * (stride + 1);
    const rowIn = y * stride;
    raw[rowOut] = 1; // Sub filter
    for (let x = 0; x < stride; x++) {
      const cur = rgba[rowIn + x];
      const prev = x >= 4 ? rgba[rowIn + x - 4] : 0;
      raw[rowOut + 1 + x] = (cur - prev) & 0xff;
    }
  }

  const compressed = zlib.deflateSync(raw, { level: 6 });

  const ihdr = new Uint8Array(13);
  const ihdrView = new DataView(ihdr.buffer);
  ihdrView.setUint32(0, width, false);
  ihdrView.setUint32(4, height, false);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const sig = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
  const cIhdr = makePngChunk('IHDR', ihdr);
  const cIdat = makePngChunk('IDAT', compressed);
  const cIend = makePngChunk('IEND', new Uint8Array(0));

  const total = sig.length + cIhdr.length + cIdat.length + cIend.length;
  const png = new Uint8Array(total);
  let off = 0;
  png.set(sig, off);
  off += sig.length;
  png.set(cIhdr, off);
  off += cIhdr.length;
  png.set(cIdat, off);
  off += cIdat.length;
  png.set(cIend, off);
  return png;
}

/* -------------------------------------------------------------------------- */
/* DETERMINISTIC SEAMLESS NOISE & HEIGHTFIELD -> NORMAL MAP UTILITIES         */
/* -------------------------------------------------------------------------- */

function hash2(ix: number, iy: number, seed: number): number {
  let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function tileNoise(u: number, v: number, period: number, seed: number): number {
  const x = u * period;
  const y = v * period;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const x0 = ((ix % period) + period) % period;
  const x1 = (x0 + 1) % period;
  const y0 = ((iy % period) + period) % period;
  const y1 = (y0 + 1) % period;
  const n00 = hash2(x0, y0, seed);
  const n10 = hash2(x1, y0, seed);
  const n01 = hash2(x0, y1, seed);
  const n11 = hash2(x1, y1, seed);
  const nx0 = n00 + (n10 - n00) * sx;
  const nx1 = n01 + (n11 - n01) * sx;
  return nx0 + (nx1 - nx0) * sy;
}

function fbmTile(u: number, v: number, basePeriod: number, octaves: number, seed: number): number {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let p = basePeriod;
  for (let o = 0; o < octaves; o++) {
    sum += tileNoise(u, v, p, seed + o * 31) * amp;
    norm += amp;
    amp *= 0.5;
    p *= 2;
  }
  return sum / norm;
}

function clamp01(x: number): number {
  return x < 0 ? 0 : x > 1 ? 1 : x;
}

function smoothstep(e0: number, e1: number, x: number): number {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
}

function clampByte(x: number): number {
  const v = Math.round(x * 255);
  return v < 0 ? 0 : v > 255 ? 255 : v;
}

function heightToNormalRgba(
  w: number,
  h: number,
  heightField: Float32Array,
  strength: number,
  tileable = true
): Uint8Array {
  const out = new Uint8Array(w * h * 4);
  const sample = (x: number, y: number) => {
    const sx = tileable ? ((x % w) + w) % w : Math.max(0, Math.min(w - 1, x));
    const sy = tileable ? ((y % h) + h) % h : Math.max(0, Math.min(h - 1, y));
    return heightField[sy * w + sx];
  };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);
      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      let nx = -dx;
      let ny = -dy;
      let nz = 1.0;
      const invLen = 1 / Math.hypot(nx, ny, nz);
      nx *= invLen;
      ny *= invLen;
      nz *= invLen;
      const idx = (y * w + x) * 4;
      out[idx] = clampByte(nx * 0.5 + 0.5);
      out[idx + 1] = clampByte(ny * 0.5 + 0.5);
      out[idx + 2] = clampByte(nz * 0.5 + 0.5);
      out[idx + 3] = 255;
    }
  }
  return out;
}

function buildPbrSet(
  name: string,
  size: number,
  evalPixel: (
    u: number,
    v: number
  ) => { r: number; g: number; b: number; h: number; rough: number; metal: number },
  normalStrength: number,
  tileable = true,
  doubleSided = false
): EncodedPbrTextureSet {
  const albedo = new Uint8Array(size * size * 4);
  const mr = new Uint8Array(size * size * 4);
  const height = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const p = evalPixel(u, v);
      const i = y * size + x;
      const idx = i * 4;
      albedo[idx] = clampByte(p.r);
      albedo[idx + 1] = clampByte(p.g);
      albedo[idx + 2] = clampByte(p.b);
      albedo[idx + 3] = 255;
      height[i] = p.h;
      // glTF MetallicRoughnessTexture: G = roughness, B = metallic
      mr[idx] = 255;
      mr[idx + 1] = clampByte(p.rough);
      mr[idx + 2] = clampByte(p.metal);
      mr[idx + 3] = 255;
    }
  }

  const normalRgba = heightToNormalRgba(size, size, height, normalStrength, tileable);

  return {
    name,
    baseColorPng: encodePngRGBA(size, size, albedo),
    normalPng: encodePngRGBA(size, size, normalRgba),
    metallicRoughnessPng: encodePngRGBA(size, size, mr),
    metallicFactor: 1.0,
    roughnessFactor: 1.0,
    normalScale: 1.0,
    doubleSided,
  };
}

/* -------------------------------------------------------------------------- */
/* 11 REALISTIC PBR TEXTURE SUITES FOR AYYUR (MIDDLE ATLAS SURVIVAL)          */
/* -------------------------------------------------------------------------- */

export function generateAllAyyurTextures(): Record<string, EncodedPbrTextureSet> {
  const textures: Record<string, EncodedPbrTextureSet> = {};

  // 1. REALISTIC HUMAN SKIN (512x512 Face: rich North African olive-bronze complexion, sculptural AO, crisp lips & natural trimmed stubble)
  textures.skinFace = buildPbrSet(
    'Ayyur_Skin_Face',
    512,
    (u, v) => {
      const pores = fbmTile(u, v, 44, 3, 11);
      const toneVar = fbmTile(u, v, 6, 3, 29);

      // Calibrated warm North African olive-bronze skin (reads natural & rich under ACES daylight, never washed out!)
      let r = 0.51 + (toneVar - 0.5) * 0.05 + (pores - 0.5) * 0.018;
      let g = 0.345 + (toneVar - 0.5) * 0.04 + (pores - 0.5) * 0.015;
      let b = 0.245 + (toneVar - 0.5) * 0.032 + (pores - 0.5) * 0.012;
      let rough = 0.56 + (pores - 0.5) * 0.14;
      let h = pores * 0.32;

      const dx = (u - 0.5) * 2.0; // -1..1 (0 = nose bridge center)
      const adx = Math.abs(dx);

      // Warm subtle blood-flow undertones across cheeks, ears & nose tip
      const cheekDist = Math.hypot((adx - 0.14) / 0.11, (v - 0.53) / 0.085);
      const cheekFlush = Math.exp(-cheekDist * cheekDist * 1.4) * 0.095;
      const noseFlush = Math.exp(-(Math.pow(adx / 0.04, 2) + Math.pow((v - 0.53) / 0.07, 2))) * 0.06;
      r += (cheekFlush + noseFlush) * 0.36;
      g -= (cheekFlush + noseFlush) * 0.04;
      b -= (cheekFlush + noseFlush) * 0.06;

      // Sculptural ambient occlusion in orbital eye sockets & beneath brow ridge (v ~ 0.60, adx ~ 0.105)
      const eyeOrbit = Math.exp(-(Math.pow((adx - 0.106) / 0.062, 2) + Math.pow((v - 0.602) / 0.048, 2)));
      r *= 1 - eyeOrbit * 0.28;
      g *= 1 - eyeOrbit * 0.31;
      b *= 1 - eyeOrbit * 0.26;

      // Dark lash-line shading hugging the upper eyelid rim
      const lashLine = Math.exp(-(Math.pow((adx - 0.105) / 0.045, 2) + Math.pow((v - 0.618) / 0.0085, 2)));
      r *= 1 - lashLine * 0.65;
      g *= 1 - lashLine * 0.68;
      b *= 1 - lashLine * 0.65;

      // Sculptural nose side-wall & under-nostril AO so nose bridge reads sharply
      const noseSideAo = Math.exp(-(Math.pow((adx - 0.042) / 0.02, 2) + Math.pow((v - 0.555) / 0.065, 2)));
      const nostrilDark = Math.exp(-(Math.pow((adx - 0.024) / 0.011, 2) + Math.pow((v - 0.492) / 0.009, 2)));
      r *= 1 - noseSideAo * 0.16 - nostrilDark * 0.62;
      g *= 1 - noseSideAo * 0.18 - nostrilDark * 0.66;
      b *= 1 - noseSideAo * 0.16 - nostrilDark * 0.62;

      // Subtle cheekbone hollow shading beneath zygomatic arch
      const cheekHollow = Math.exp(-(Math.pow((adx - 0.185) / 0.075, 2) + Math.pow((v - 0.46) / 0.055, 2)));
      r *= 1 - cheekHollow * 0.14;
      g *= 1 - cheekHollow * 0.15;
      b *= 1 - cheekHollow * 0.12;

      // Crisp arched masculine dark eyebrows painted cleanly beneath 3D brow hairs
      const browY = 0.668 + Math.exp(-Math.pow((adx - 0.105) / 0.05, 2)) * 0.008 - adx * 0.035;
      const browDist = Math.pow((adx - 0.108) / 0.068, 2) + Math.pow((v - browY) / 0.013, 2);
      const browMask = Math.exp(-browDist * 3.2);
      if (browMask > 0.04) {
        const strand = Math.sin(u * 480 + v * 48) * 0.5 + 0.5;
        const k = browMask * (0.68 + strand * 0.28);
        r = r * (1 - k) + 0.065 * k;
        g = g * (1 - k) + 0.052 * k;
        b = b * (1 - k) + 0.046 * k;
        h += k * 0.35;
        rough = rough * (1 - k) + 0.8 * k;
      }

      // Contoured realistic natural lips (v ~ 0.432) with clear lip line & cupid's bow
      const lipCurveY = 0.432 + Math.exp(-Math.pow((adx - 0.022) / 0.02, 2)) * 0.005;
      const lipMask = Math.exp(-(Math.pow(adx / 0.062, 2) + Math.pow((v - lipCurveY) / 0.021, 2)) * 2.8);
      if (lipMask > 0.04) {
        r = r * (1 - lipMask) + 0.44 * lipMask;
        g = g * (1 - lipMask) + 0.235 * lipMask;
        b = b * (1 - lipMask) + 0.195 * lipMask;
        rough = rough * (1 - lipMask) + 0.36 * lipMask;
        const partLine =
          Math.exp(-Math.pow((v - 0.431) / 0.0045, 2)) * Math.exp(-Math.pow(adx / 0.064, 2));
        r *= 1 - partLine * 0.62;
        g *= 1 - partLine * 0.68;
        b *= 1 - partLine * 0.66;
        h -= partLine * 0.5;
      }

      // Natural close-trimmed mountain beard & rugged 5-o'clock stubble along lower jaw, chin & upper lip
      // Soft feathered gradient — NEVER a hard flat stripe!
      const chinGoatee =
        smoothstep(0.28, 0.33, v) *
        smoothstep(0.425, 0.365, v) *
        smoothstep(0.32, 0.18, adx) *
        (1 - lipMask * 0.96);
      const sideJaw =
        smoothstep(0.31, 0.38, v) *
        smoothstep(0.56, 0.44, v) *
        smoothstep(0.14, 0.24, adx) *
        smoothstep(0.42, 0.32, adx);
      const mustacheMask = Math.exp(
        -(Math.pow(adx / 0.072, 2) + Math.pow((v - 0.464 + adx * 0.09) / 0.0115, 2)) * 3.0
      );
      const follicle = 0.45 + 0.55 * tileNoise(u, v, 140, 73);
      const beardK = clamp01((chinGoatee * 0.62 + sideJaw * 0.42 + mustacheMask * 0.64) * follicle);
      if (beardK > 0.02) {
        r = r * (1 - beardK) + 0.08 * beardK;
        g = g * (1 - beardK) + 0.065 * beardK;
        b = b * (1 - beardK) + 0.056 * beardK;
        h += beardK * 0.28;
        rough = rough * (1 - beardK) + 0.84 * beardK;
      }

      // Natural under-jaw & neck shadow (v < 0.29)
      const neckAo = clamp01((0.29 - v) / 0.15) * 0.26;
      r *= 1 - neckAo;
      g *= 1 - neckAo;
      b *= 1 - neckAo;

      return { r: clamp01(r), g: clamp01(g), b: clamp01(b), h, rough: clamp01(rough), metal: 0.02 };
    },
    1.25,
    false
  );

  // 2. HUMAN HANDS SKIN (Warm weathered climber hands, matching olive-bronze complexion)
  textures.skinHands = buildPbrSet(
    'Ayyur_Skin_Hands',
    256,
    (u, v) => {
      const pores = fbmTile(u, v, 24, 3, 41);
      const crease = Math.sin(v * Math.PI * 18) * 0.5 + 0.5;
      const knuckle = Math.exp(-Math.pow((v - 0.52) / 0.08, 2)) * 0.06;
      const r = clamp01(0.49 + (pores - 0.5) * 0.045 + knuckle * 0.4);
      const g = clamp01(0.335 + (pores - 0.5) * 0.036 - knuckle * 0.08);
      const b = clamp01(0.24 + (pores - 0.5) * 0.03 - knuckle * 0.1);
      const h = pores * 0.4 + crease * 0.18;
      const rough = clamp01(0.64 + (pores - 0.5) * 0.12);
      return { r, g, b, h, rough, metal: 0.02 };
    },
    1.2,
    true
  );

  // 3. REALISTIC EYES (Warm North African hazel-amber iris with radial fibers, limbal ring, pupil & sclera)
  textures.eyes = buildPbrSet(
    'Ayyur_Eyes',
    256,
    (u, v) => {
      // Polar coordinates centered at (0.5, 0.5) for front of eye sphere
      const dx = (u - 0.5) * 2;
      const dy = (v - 0.5) * 2;
      const dist = Math.hypot(dx, dy);
      const angle = Math.atan2(dy, dx);

      let r = 0.89;
      let g = 0.86;
      let b = 0.82;
      let rough = 0.12;
      let h = 0.5;

      if (dist < 0.19) {
        // Deep pupil
        r = 0.03;
        g = 0.025;
        b = 0.025;
        rough = 0.05;
        h = 0.48;
      } else if (dist < 0.44) {
        // Detailed warm dark amber-hazel iris fibers
        const radial = (dist - 0.19) / 0.25;
        const fiber = Math.sin(angle * 36 + fbmTile(u, v, 12, 2, 91) * 4.5) * 0.5 + 0.5;
        const limbal = clamp01((radial - 0.78) / 0.22);
        const innerRing = clamp01(1 - radial * 2.5);
        r = (0.34 + fiber * 0.18 + innerRing * 0.16) * (1 - limbal * 0.72);
        g = (0.21 + fiber * 0.11 + innerRing * 0.11) * (1 - limbal * 0.72);
        b = (0.11 + fiber * 0.05) * (1 - limbal * 0.72);
        rough = 0.07;
        h = 0.52 + fiber * 0.08;
      } else {
        // Soft natural sclera with subtle edge shading
        const edgeShade = clamp01((dist - 0.44) / 0.56);
        r = 0.9 - edgeShade * 0.14;
        g = 0.86 - edgeShade * 0.18;
        b = 0.83 - edgeShade * 0.18;
        rough = 0.14;
      }
      return { r: clamp01(r), g: clamp01(g), b: clamp01(b), h, rough, metal: 0.04 };
    },
    0.4,
    false
  );

  // 4. LAYERED WINDSWEPT HAIR & BEARD (Deep raven-espresso strands with directional flow & sheen)
  textures.hair = buildPbrSet(
    'Ayyur_Hair',
    256,
    (u, v) => {
      const fineStrand = Math.sin(u * Math.PI * 64 + fbmTile(u, v, 8, 2, 53) * 5.0) * 0.5 + 0.5;
      const coarseLock = fbmTile(u * 4 % 1, v, 6, 3, 61);
      const streak = fineStrand * 0.65 + coarseLock * 0.35;
      const r = 0.08 + streak * 0.095;
      const g = 0.068 + streak * 0.078;
      const b = 0.062 + streak * 0.068;
      const rough = clamp01(0.52 + (1 - streak) * 0.3);
      return { r, g, b, h: streak, rough, metal: 0.04 };
    },
    2.2,
    true,
    true
  );

  // 5. MIDDLE ATLAS DARK MOUNTAIN SURVIVAL COAT (Deep charcoal-slate waxed heavy wool twill + folds + seam stitching)
  textures.coat = buildPbrSet(
    'Ayyur_Mountain_Coat',
    256,
    (u, v) => {
      // Diagonal heavy mountain wool twill weave
      const twill = Math.sin((u * 96 + v * 96) * Math.PI * 2) * 0.5 + 0.5;
      const cross = Math.sin((u * 96 - v * 96) * Math.PI * 2) * 0.5 + 0.5;
      const weave = twill * 0.65 + cross * 0.35;
      // Organic cloth folds & mountain weathering
      const folds = fbmTile(u, v, 6, 4, 107);
      const dustWear = fbmTile(u, v, 14, 3, 131);
      // Subtle tailored vertical panel seam lines
      const seamX = Math.min(Math.abs(((u * 4) % 1) - 0.5), 0.5);
      const seamGroove = seamX < 0.012 ? 1 : 0;
      const stitch = seamX >= 0.015 && seamX < 0.024 && Math.sin(v * Math.PI * 96) > 0.2 ? 1 : 0;

      // Deep dark Middle Atlas obsidian-charcoal waxed mountain coat (#13171e) with realistic fabric depth
      let r = 0.068 + folds * 0.038 + weave * 0.012 + dustWear * 0.014;
      let g = 0.082 + folds * 0.042 + weave * 0.014 + dustWear * 0.012;
      let b = 0.104 + folds * 0.048 + weave * 0.016 + dustWear * 0.01;

      if (seamGroove) {
        r *= 0.58;
        g *= 0.58;
        b *= 0.62;
      } else if (stitch) {
        r = 0.34;
        g = 0.26;
        b = 0.18;
      }

      const h = folds * 0.64 + weave * 0.26 - seamGroove * 0.4 + stitch * 0.18;
      const rough = clamp01(0.74 + (1 - folds) * 0.18 + weave * 0.05);
      return { r: clamp01(r), g: clamp01(g), b: clamp01(b), h, rough, metal: 0.04 };
    },
    2.6,
    true,
    true
  );

  // 6. AMAZIGH EMBROIDERED TRIM (Middle Atlas geometric diamond/chevron woven wool in ochre, bronze & crimson)
  textures.amazighTrim = buildPbrSet(
    'Ayyur_Amazigh_Trim',
    256,
    (u, v) => {
      const weave = (Math.sin(u * Math.PI * 80) * Math.sin(v * Math.PI * 80)) * 0.5 + 0.5;
      // Repeating Middle Atlas Amazigh geometric diamond + chevron motif
      const gx = ((u * 4) % 1) - 0.5;
      const gy = ((v * 12) % 1) - 0.5;
      const diamond = Math.abs(gx) * 1.45 + Math.abs(gy);
      const borderStripe = Math.abs(u - 0.5) > 0.39;

      let r = 0.18;
      let g = 0.14;
      let b = 0.12;
      let h = 0.3 + weave * 0.2;

      if (borderStripe) {
        r = 0.62;
        g = 0.41;
        b = 0.2;
        h = 0.68 + weave * 0.15;
      } else if (diamond > 0.28 && diamond < 0.42) {
        // Woven ochre-gold Amazigh diamond border
        r = 0.72;
        g = 0.49;
        b = 0.24;
        h = 0.78 + weave * 0.15;
      } else if (diamond <= 0.22) {
        // Inner crimson-terracotta diamond eye
        r = 0.56;
        g = 0.19;
        b = 0.16;
        h = 0.65 + weave * 0.15;
      } else if (Math.abs(diamond - 0.48) < 0.04) {
        // Ivory thread highlight
        r = 0.78;
        g = 0.72;
        b = 0.6;
        h = 0.74;
      }

      const noise = fbmTile(u, v, 8, 2, 149);
      const rough = clamp01(0.74 + noise * 0.16);
      return {
        r: clamp01(r * (0.9 + noise * 0.18)),
        g: clamp01(g * (0.9 + noise * 0.18)),
        b: clamp01(b * (0.9 + noise * 0.18)),
        h,
        rough,
        metal: 0.08,
      };
    },
    2.2,
    true,
    true
  );

  // 7. MIDDLE ATLAS MOUNTAIN SCARF & BEDROLL (Deep crimson-terracotta heavy woven wool with Amazigh stripes)
  textures.scarf = buildPbrSet(
    'Ayyur_Atlas_Scarf',
    256,
    (u, v) => {
      const knitU = Math.sin(u * Math.PI * 72) * 0.5 + 0.5;
      const knitV = Math.sin(v * Math.PI * 72 + (Math.floor(u * 36) % 2) * 1.4) * 0.5 + 0.5;
      const knit = knitU * 0.5 + knitV * 0.5;
      const softFold = fbmTile(u, v, 5, 3, 173);

      // Traditional woven Atlas stripe bands
      const bandPhase = (v * 5) % 1;
      let r = 0.46;
      let g = 0.145;
      let b = 0.125;
      let h = 0.45 + knit * 0.35 + softFold * 0.2;

      if (bandPhase > 0.78 && bandPhase < 0.86) {
        r = 0.66;
        g = 0.46;
        b = 0.24;
        h += 0.15;
      } else if (bandPhase > 0.89 && bandPhase < 0.94) {
        r = 0.74;
        g = 0.68;
        b = 0.56;
        h += 0.12;
      } else if (bandPhase > 0.72 && bandPhase <= 0.76) {
        r = 0.14;
        g = 0.12;
        b = 0.13;
      }

      const rough = clamp01(0.84 + (1 - knit) * 0.12);
      return {
        r: clamp01(r * (0.85 + softFold * 0.24)),
        g: clamp01(g * (0.85 + softFold * 0.24)),
        b: clamp01(b * (0.85 + softFold * 0.24)),
        h,
        rough,
        metal: 0.02,
      };
    },
    2.5,
    true,
    true
  );

  // 8. FULL-GRAIN WEATHERED LEATHER (Boots, Pack Flap, Straps, Bracers, Belt, Pouches)
  textures.leather = buildPbrSet(
    'Ayyur_FullGrain_Leather',
    256,
    (u, v) => {
      const grain = fbmTile(u, v, 28, 3, 197);
      const crease = fbmTile(u, v, 6, 4, 211);
      // Edge wear patina + fine saddle stitch near UV borders
      const edgeDist = Math.min(u, 1 - u, v, 1 - v);
      const edgeWear = clamp01((0.08 - edgeDist) / 0.08);
      const isStitch =
        Math.abs(edgeDist - 0.045) < 0.008 && Math.sin((u + v) * Math.PI * 64) > 0.15;

      let r = 0.155 + crease * 0.062 + grain * 0.022 + edgeWear * 0.08;
      let g = 0.088 + crease * 0.038 + grain * 0.016 + edgeWear * 0.048;
      let b = 0.054 + crease * 0.024 + grain * 0.012 + edgeWear * 0.028;
      let h = grain * 0.45 + crease * 0.4;
      let rough = clamp01(0.4 + (1 - crease) * 0.22 + edgeWear * 0.1);

      if (isStitch) {
        r = 0.48;
        g = 0.37;
        b = 0.24;
        h += 0.35;
        rough = 0.78;
      }
      return { r: clamp01(r), g: clamp01(g), b: clamp01(b), h, rough, metal: 0.06 };
    },
    2.6,
    true,
    false
  );

  // 9. HEAVY WAXED EXPEDITION CANVAS (Dark weathered charcoal-olive rucksack)
  textures.canvas = buildPbrSet(
    'Ayyur_Waxed_Canvas',
    256,
    (u, v) => {
      const warp = Math.sin(u * Math.PI * 110) * 0.5 + 0.5;
      const weft = Math.sin(v * Math.PI * 110) * 0.5 + 0.5;
      const duck = (warp + weft) * 0.5;
      const crease = fbmTile(u, v, 5, 4, 229);
      const dirt = fbmTile(u, v, 10, 3, 241);

      const r = clamp01(0.145 + crease * 0.055 + duck * 0.018 + dirt * 0.03);
      const g = clamp01(0.148 + crease * 0.052 + duck * 0.018 + dirt * 0.024);
      const b = clamp01(0.115 + crease * 0.042 + duck * 0.015 + dirt * 0.018);
      const h = crease * 0.55 + duck * 0.35;
      const rough = clamp01(0.76 + (1 - crease) * 0.18);
      return { r, g, b, h, rough, metal: 0.03 };
    },
    2.3,
    true,
    false
  );

  // 10. RUGGED SURVIVAL TROUSERS (Deep charcoal mountain canvas-wool)
  textures.trousers = buildPbrSet(
    'Ayyur_Survival_Trousers',
    256,
    (u, v) => {
      const twill = Math.sin((u * 90 - v * 90) * Math.PI * 2) * 0.5 + 0.5;
      const fold = fbmTile(u, v, 7, 4, 263);
      const kneeDust = fbmTile(u, v, 12, 2, 277) * 0.022;
      const r = clamp01(0.072 + fold * 0.034 + twill * 0.012 + kneeDust);
      const g = clamp01(0.078 + fold * 0.036 + twill * 0.013 + kneeDust * 0.9);
      const b = clamp01(0.092 + fold * 0.038 + twill * 0.015 + kneeDust * 0.7);
      const h = fold * 0.58 + twill * 0.28;
      const rough = clamp01(0.8 + (1 - fold) * 0.14);
      return { r, g, b, h, rough, metal: 0.02 };
    },
    2.1,
    true,
    false
  );

  // 11. LUGGED BOOT OUTSOLE RUBBER & FORGED AGED BRONZE HARDWARE
  textures.rubber = buildPbrSet(
    'Ayyur_Boot_Rubber',
    128,
    (u, v) => {
      const grit = fbmTile(u, v, 24, 3, 307);
      const lug = (Math.sin(u * Math.PI * 16) > 0 && Math.sin(v * Math.PI * 16) > 0) ? 1 : 0;
      const r = clamp01(0.08 + grit * 0.04 + lug * 0.015);
      const g = clamp01(0.078 + grit * 0.038 + lug * 0.015);
      const b = clamp01(0.078 + grit * 0.036 + lug * 0.014);
      return { r, g, b, h: grit * 0.35 + lug * 0.55, rough: clamp01(0.84 + grit * 0.12), metal: 0.04 };
    },
    2.8,
    true,
    false
  );

  textures.bronze = buildPbrSet(
    'Ayyur_Aged_Bronze',
    128,
    (u, v) => {
      const hammer = fbmTile(u, v, 14, 3, 331);
      const patina = fbmTile(u, v, 6, 2, 349);
      const r = clamp01(0.68 + hammer * 0.16 - patina * 0.16);
      const g = clamp01(0.5 + hammer * 0.13 - patina * 0.1);
      const b = clamp01(0.24 + hammer * 0.08 - patina * 0.04);
      const rough = clamp01(0.26 + patina * 0.24 + (1 - hammer) * 0.08);
      return { r, g, b, h: hammer * 0.75, rough, metal: 0.88 };
    },
    1.8,
    true,
    false
  );

  return textures;
}
