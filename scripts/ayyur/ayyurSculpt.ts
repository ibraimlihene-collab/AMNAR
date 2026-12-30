import { BONE } from './ayyurSkeleton';
import { BoneNodeDef, computeSmoothNormals, SkinnedPrimitiveData } from './glbWriter';

/* -------------------------------------------------------------------------- */
/* GEOMETRY ACCUMULATOR & PARAMETRIC SCULPTED LOFTING ENGINE                  */
/* (Zero primitives: every surface is smoothly lofted & anatomically shaped)  */
/* -------------------------------------------------------------------------- */

interface BoneInfluence {
  joints: [number, number, number, number];
  weights: [number, number, number, number];
}

function normInf(
  j0: number,
  w0: number,
  j1 = 0,
  w1 = 0,
  j2 = 0,
  w2 = 0,
  j3 = 0,
  w3 = 0
): BoneInfluence {
  const sum = w0 + w1 + w2 + w3 || 1;
  return {
    joints: [j0, j1, j2, j3],
    weights: [w0 / sum, w1 / sum, w2 / sum, w3 / sum],
  };
}

function clamp01(x: number): number {
  return x < 0 ? 0 : x > 1 ? 1 : x;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function gauss(x: number, center: number, sigma: number): number {
  const d = (x - center) / sigma;
  return Math.exp(-d * d);
}

class SculptBuilder {
  positions: number[] = [];
  uvs: number[] = [];
  joints: number[] = [];
  weights: number[] = [];
  indices: number[] = [];
  readonly materialKey: string;
  readonly name: string;

  constructor(name: string, materialKey: string) {
    this.name = name;
    this.materialKey = materialKey;
  }

  addVertex(
    x: number,
    y: number,
    z: number,
    u: number,
    v: number,
    inf: BoneInfluence
  ): number {
    const idx = this.positions.length / 3;
    this.positions.push(x, y, z);
    this.uvs.push(u, v);
    this.joints.push(inf.joints[0], inf.joints[1], inf.joints[2], inf.joints[3]);
    this.weights.push(inf.weights[0], inf.weights[1], inf.weights[2], inf.weights[3]);
    return idx;
  }

  addTri(a: number, b: number, c: number) {
    this.indices.push(a, b, c);
  }

  /**
   * Builds a smooth parametric surface grid (uSegs x vSegs) with optional closed U wrap
   * and optional smooth pole caps.
   */
  addSurfaceGrid(
    uSegs: number,
    vSegs: number,
    closedU: boolean,
    evalVert: (
      iu: number,
      iv: number,
      u: number,
      v: number
    ) => { x: number; y: number; z: number; uvU: number; uvV: number; inf: BoneInfluence },
    flipWinding = false
  ) {
    const cols = uSegs + 1;
    const baseIdx = this.positions.length / 3;

    for (let iv = 0; iv <= vSegs; iv++) {
      const v = iv / vSegs;
      for (let iu = 0; iu <= uSegs; iu++) {
        const u = closedU && iu === uSegs ? 1.0 : iu / uSegs;
        const p = evalVert(iu, iv, u, v);
        this.addVertex(p.x, p.y, p.z, p.uvU, p.uvV, p.inf);
      }
    }

    for (let iv = 0; iv < vSegs; iv++) {
      for (let iu = 0; iu < uSegs; iu++) {
        const a = baseIdx + iv * cols + iu;
        const b = a + 1;
        const c = a + cols;
        const d = c + 1;
        if (!flipWinding) {
          this.addTri(a, b, d);
          this.addTri(a, d, c);
        } else {
          this.addTri(a, d, b);
          this.addTri(a, c, d);
        }
      }
    }
  }

  /**
   * Builds a sculpted 3D organic tube/strap/ribbon along an arbitrary 3D centerline curve.
   */
  addLoftedCurve(
    pathPts: Array<{
      p: [number, number, number];
      rx: number;
      rz: number;
      inf: BoneInfluence;
      twist?: number;
      uScale?: number;
    }>,
    radialSegs: number,
    capStart = true,
    capEnd = true,
    uvVScale = 1.0
  ) {
    const n = pathPts.length;
    if (n < 2) return;

    // Compute Frenet-like stable frames along the curve
    const tangents: [number, number, number][] = [];
    for (let i = 0; i < n; i++) {
      const prev = pathPts[Math.max(0, i - 1)].p;
      const next = pathPts[Math.min(n - 1, i + 1)].p;
      let tx = next[0] - prev[0],
        ty = next[1] - prev[1],
        tz = next[2] - prev[2];
      const len = Math.hypot(tx, ty, tz) || 1;
      tangents.push([tx / len, ty / len, tz / len]);
    }

    const normals: [number, number, number][] = [];
    const binormals: [number, number, number][] = [];
    for (let i = 0; i < n; i++) {
      const [tx, ty, tz] = tangents[i];
      // Pick stable reference vector
      let refX = 0,
        refY = 0,
        refZ = 1;
      if (Math.abs(tz) > 0.92) {
        refX = 1;
        refZ = 0;
      }
      // n = normalize(ref x t)
      let nx = refY * tz - refZ * ty;
      let ny = refZ * tx - refX * tz;
      let nz = refX * ty - refY * tx;
      const nLen = Math.hypot(nx, ny, nz) || 1;
      nx /= nLen;
      ny /= nLen;
      nz /= nLen;
      // b = t x n
      const bx = ty * nz - tz * ny;
      const by = tz * nx - tx * nz;
      const bz = tx * ny - ty * nx;
      normals.push([nx, ny, nz]);
      binormals.push([bx, by, bz]);
    }

    const cols = radialSegs + 1;
    const baseIdx = this.positions.length / 3;

    for (let i = 0; i < n; i++) {
      const pt = pathPts[i];
      const [nx, ny, nz] = normals[i];
      const [bx, by, bz] = binormals[i];
      const twist = pt.twist ?? 0;
      const vCoord = (i / (n - 1)) * uvVScale;

      for (let j = 0; j <= radialSegs; j++) {
        const u = j / radialSegs;
        const ang = u * Math.PI * 2 + twist;
        const ca = Math.cos(ang) * pt.rx;
        const sa = Math.sin(ang) * pt.rz;
        const vx = pt.p[0] + nx * ca + bx * sa;
        const vy = pt.p[1] + ny * ca + by * sa;
        const vz = pt.p[2] + nz * ca + bz * sa;
        this.addVertex(vx, vy, vz, u * (pt.uScale ?? 1), vCoord, pt.inf);
      }
    }

    for (let i = 0; i < n - 1; i++) {
      for (let j = 0; j < radialSegs; j++) {
        const a = baseIdx + i * cols + j;
        const b = a + 1;
        const c = a + cols;
        const d = c + 1;
        this.addTri(a, c, d);
        this.addTri(a, d, b);
      }
    }

    if (capStart) {
      const p0 = pathPts[0];
      const cIdx = this.addVertex(p0.p[0], p0.p[1], p0.p[2], 0.5, 0, p0.inf);
      for (let j = 0; j < radialSegs; j++) {
        this.addTri(cIdx, baseIdx + j, baseIdx + j + 1);
      }
    }
    if (capEnd) {
      const pEnd = pathPts[n - 1];
      const endRow = baseIdx + (n - 1) * cols;
      const cIdx = this.addVertex(pEnd.p[0], pEnd.p[1], pEnd.p[2], 0.5, uvVScale, pEnd.inf);
      for (let j = 0; j < radialSegs; j++) {
        this.addTri(cIdx, endRow + j + 1, endRow + j);
      }
    }
  }

  /**
   * Builds a sculpted organic super-ellipsoid / pillowed leather-canvas form (never a flat box!).
   */
  addSculptedSuperEllipsoid(opts: {
    cx: number;
    cy: number;
    cz: number;
    rx: number;
    ry: number;
    rz: number;
    powerH: number; // 1 = ellipsoid, 0.55 = soft rounded satchel/pack
    powerV: number;
    uSegs: number;
    vSegs: number;
    inf: BoneInfluence;
    deform?: (
      x: number,
      y: number,
      z: number,
      u: number,
      v: number
    ) => [number, number, number];
  }) {
    const spow = (val: number, p: number) => Math.sign(val) * Math.pow(Math.abs(val), p);
    this.addSurfaceGrid(opts.uSegs, opts.vSegs, true, (_iu, _iv, u, v) => {
      const phi = (v - 0.5) * Math.PI; // -pi/2..pi/2
      const theta = u * Math.PI * 2;
      const cp = Math.cos(phi);
      let x = opts.rx * spow(cp, opts.powerV) * spow(Math.cos(theta), opts.powerH);
      let y = opts.ry * spow(Math.sin(phi), opts.powerV);
      let z = opts.rz * spow(cp, opts.powerV) * spow(Math.sin(theta), opts.powerH);
      if (opts.deform) {
        [x, y, z] = opts.deform(x, y, z, u, v);
      }
      return {
        x: opts.cx + x,
        y: opts.cy + y,
        z: opts.cz + z,
        uvU: u * 2.0,
        uvV: v * 2.0,
        inf: opts.inf,
      };
    });
  }

  toPrimitive(): SkinnedPrimitiveData {
    return {
      name: this.name,
      materialKey: this.materialKey,
      positions: this.positions,
      normals: computeSmoothNormals(this.positions, this.indices),
      uvs: this.uvs,
      joints: this.joints,
      weights: this.weights,
      indices: this.indices,
    };
  }
}

/* -------------------------------------------------------------------------- */
/* 1. ANATOMICALLY SCULPTED HEAD, FACE, NECK, EARS, EYES, BEARD & HAIR        */
/* -------------------------------------------------------------------------- */

function sculptHeadAndFace(
  skinFace: SculptBuilder,
  eyes: SculptBuilder,
  hair: SculptBuilder
) {
  // Continuous sculpted head + face + ears + neck loft (60 radial x 46 vertical rings = 5500+ tris!)
  // Angle theta = 0 is +Z (nose bridge / center of face) so u = 0.5 maps cleanly to face center!
  const neckBaseY = 1.445;
  const crownTopY = 1.82;
  const totalH = crownTopY - neckBaseY;

  skinFace.addSurfaceGrid(
    60,
    46,
    true,
    (_iu, _iv, u, v) => {
      // Map u=0.5 -> theta=0 (+Z face center), u=0 and u=1 -> theta=±PI (-Z back of skull)
      const theta = (u - 0.5) * Math.PI * 2;
      const sinT = Math.sin(theta); // +X left, -X right
      const cosT = Math.cos(theta); // +Z front, -Z back
      const absTheta = Math.abs(theta);
      const y = neckBaseY + v * totalH;

      // Base anatomical cross-section radii (rx width, rz depth)
      let rx = 0.068;
      let rz = 0.066;
      let zShift = 0.0;

      if (v < 0.28) {
        // Muscular neck tapering up from trapezius/clavicle base (v=0..0.28 -> y=1.445..1.55)
        const nt = v / 0.28;
        const trapFlare = Math.pow(1 - nt, 2.2) * 0.048;
        rx = 0.056 + trapFlare;
        rz = 0.058 + trapFlare * 0.65;
        // Sternocleidomastoid tendons on front-sides of neck
        const scm = gauss(absTheta, 0.72, 0.35) * (1 - nt * 0.6) * 0.0055;
        rx += scm;
        zShift = -0.006 + nt * 0.012;
      } else {
        // Head ovoid profile from chin/jaw underside (v=0.28) to cranial crown (v=1.0)
        const ht = (v - 0.28) / 0.72; // 0..1
        // Smooth closure at top of crown (v -> 1.0)
        const dome = Math.sin(Math.pow(clamp01(ht), 0.74) * Math.PI);
        const chinBlend = smoothstep(0.0, 0.14, ht);
        const crownPinch = smoothstep(1.0, 0.96, ht);

        rx = (0.046 + 0.052 * dome) * crownPinch + (1 - chinBlend) * 0.014;
        rz = (0.055 + 0.059 * dome) * crownPinch + (1 - chinBlend) * 0.012;
        // Slight masculine cranial elongation front-to-back & fuller occiput
        if (cosT < 0) {
          rz += Math.abs(cosT) * Math.sin(clamp01((ht - 0.22) / 0.78) * Math.PI) * 0.014;
        }
        // Subtle jawline squared taper at lower face (ht = 0.08..0.38)
        const jawBand = gauss(ht, 0.22, 0.14);
        rx += jawBand * gauss(absTheta, 1.15, 0.45) * 0.012;
        zShift = 0.008 - ht * 0.01;
      }

      // Compute radial base point
      let x = sinT * rx;
      let z = cosT * rz + zShift;

      // ---- REAL 3D FACIAL ANATOMY SCULPTING (Front hemisphere cosT > -0.1) ----
      const frontMask = smoothstep(-0.1, 0.35, cosT);

      // 1. Chin projection & mandibular contour (v ~ 0.33)
      const chinBump = gauss(v, 0.34, 0.045) * gauss(absTheta, 0, 0.32) * 0.015;
      z += chinBump * frontMask;

      // 2. Under-lip labiomental fold indent (v ~ 0.39)
      const labioIndent = gauss(v, 0.395, 0.022) * gauss(absTheta, 0, 0.26) * 0.007;
      z -= labioIndent * frontMask;

      // 3. Sculpted upper & lower lips + natural mouth parting crease (v ~ 0.432)
      const mouthWidth = gauss(absTheta, 0, 0.24);
      const lowerLip = gauss(v, 0.418, 0.014) * mouthWidth * 0.0095;
      const upperLip = gauss(v, 0.445, 0.013) * mouthWidth * (0.0085 + gauss(absTheta, 0.07, 0.05) * 0.002);
      const mouthCrease = gauss(v, 0.432, 0.0055) * gauss(absTheta, 0, 0.25) * 0.0065;
      z += (lowerLip + upperLip - mouthCrease) * frontMask;

      // 4. Sculpted anatomical nose: dorsal bridge, tip, and flared nostrils (v = 0.49..0.64)
      const noseBridge =
        smoothstep(0.49, 0.54, v) * smoothstep(0.665, 0.60, v) * gauss(absTheta, 0, 0.11) * 0.025;
      const noseTip = gauss(v, 0.515, 0.026) * gauss(absTheta, 0, 0.105) * 0.0175;
      const nostrils = gauss(v, 0.502, 0.018) * gauss(absTheta, 0.135, 0.056) * 0.008;
      const nostrilHollow = gauss(v, 0.486, 0.01) * gauss(absTheta, 0.085, 0.036) * 0.0045;
      z += (noseBridge + noseTip + nostrils - nostrilHollow) * frontMask;

      // 5. Deeply Recessed Orbital Eye Sockets (v ~ 0.605, theta ~ ±0.34) so eyeballs seat cleanly inside without occlusion
      const eyeSocket = gauss(v, 0.605, 0.046) * gauss(absTheta, 0.34, 0.175) * 0.026;
      z -= eyeSocket * frontMask;

      // 6. Masculine Supraorbital Brow Ridge & Glabella (v ~ 0.675)
      const browRidge = gauss(v, 0.675, 0.028) * gauss(absTheta, 0.28, 0.34) * 0.013;
      z += browRidge * frontMask;

      // 7. Prominent Zygomatic Cheekbones (v ~ 0.545, theta ~ ±0.64)
      const cheekBone = gauss(v, 0.545, 0.048) * gauss(absTheta, 0.64, 0.24) * 0.0115;
      x += Math.sign(sinT) * cheekBone * 0.65;
      z += cheekBone * 0.72 * frontMask;

      // 8. Slight temple hollow above cheekbones (v ~ 0.69, theta ~ ±0.88)
      const templeHollow = gauss(v, 0.69, 0.055) * gauss(absTheta, 0.9, 0.22) * 0.0055;
      x -= Math.sign(sinT) * templeHollow;

      // 9. Sculpted Outer Ears (helix rim & lobe around theta ~ ±1.56, v ~ 0.50..0.64)
      const earZone = gauss(v, 0.565, 0.055) * gauss(absTheta, 1.56, 0.14);
      const earBowl = gauss(v, 0.565, 0.028) * gauss(absTheta, 1.53, 0.075);
      const earOut = Math.max(0, earZone * 0.024 - earBowl * 0.011);
      x += Math.sign(sinT) * earOut;
      z -= earZone * 0.008;

      // Smooth skinning blend between Spine2 -> Neck -> Head
      let inf: BoneInfluence;
      if (v < 0.14) {
        const t = v / 0.14;
        inf = normInf(BONE.Spine2, 1 - t, BONE.Neck, t);
      } else if (v < 0.34) {
        const t = (v - 0.14) / 0.2;
        inf = normInf(BONE.Neck, 1 - t, BONE.Head, t);
      } else {
        inf = normInf(BONE.Head, 1);
      }

      return { x, y, z, uvU: u, uvV: v, inf };
    },
    false
  );

  // ---- REALISTIC EYES + UPPER/LOWER SCULPTED EYELIDS SEATED PROUDLY IN ORBITAL SOCKETS ----
  const headInf = normInf(BONE.Head, 1);
  for (const side of [-1, 1]) {
    const ex = side * 0.0322;
    const ey = 1.671;
    const ez = 0.0942;
    const eyeR = 0.0142;

    // Eyeball sphere with polar UV centered directly on +Z front iris (invertWinding=true so normals face OUTWARD!)
    eyes.addSurfaceGrid(
      18,
      14,
      true,
      (_iu, _iv, u, v) => {
        const phi = v * Math.PI; // 0 = +Z front iris center, PI = -Z back of eyeball
        const ang = u * Math.PI * 2;
        const sinP = Math.sin(phi);
        const cosP = Math.cos(phi);
        const lx = Math.cos(ang) * sinP * eyeR;
        const ly = Math.sin(ang) * sinP * eyeR;
        const lz = cosP * eyeR;
        // Front-projected UV for crisp circular iris texture centered at (0.5, 0.5)
        const radUv = Math.min(0.49, (phi / (Math.PI * 0.48)) * 0.48);
        const uvU = 0.5 + Math.cos(ang) * radUv;
        const uvV = 0.5 + Math.sin(ang) * radUv;
        return {
          x: ex + lx,
          y: ey + ly,
          z: ez + lz,
          uvU,
          uvV,
          inf: headInf,
        };
      },
      true
    );

    // Sculpted upper & lower eyelid rims framing each iris naturally (almond shape, alert focused gaze)
    const upperLidPts = [];
    const lowerLidPts = [];
    for (let i = 0; i <= 8; i++) {
      const t = i / 8;
      const s = (t - 0.5) * 2; // -1..1
      const arch = Math.cos(s * Math.PI * 0.5);
      upperLidPts.push({
        p: [ex + s * 0.0155, ey + 0.003 + arch * 0.0072, ez + 0.0068 + arch * 0.0068] as [number, number, number],
        rx: 0.0029 * (0.45 + 0.55 * arch),
        rz: 0.0034 * (0.45 + 0.55 * arch),
        inf: headInf,
      });
      lowerLidPts.push({
        p: [ex + s * 0.0148, ey - 0.0048 - arch * 0.0044, ez + 0.006 + arch * 0.0056] as [number, number, number],
        rx: 0.0022 * (0.45 + 0.55 * arch),
        rz: 0.0026 * (0.45 + 0.55 * arch),
        inf: headInf,
      });
    }
    skinFace.addLoftedCurve(upperLidPts, 6, true, true, 0.2);
    skinFace.addLoftedCurve(lowerLidPts, 6, true, true, 0.2);

    // Sculpted 3D masculine eyebrow ridge curve
    const browPts = [];
    for (let i = 0; i <= 6; i++) {
      const t = i / 6;
      const s = (t - 0.5) * 2;
      const arch = Math.cos(s * Math.PI * 0.5);
      browPts.push({
        p: [
          ex + side * (s * 0.019 + 0.001),
          ey + 0.0205 + arch * 0.004 - (s > 0 ? s * 0.0028 : 0),
          ez + 0.0115 + arch * 0.005 - Math.abs(s) * 0.0055,
        ] as [number, number, number],
        rx: 0.0038 * (0.55 + 0.45 * arch),
        rz: 0.0038 * (0.55 + 0.45 * arch),
        inf: headInf,
      });
    }
    hair.addLoftedCurve(browPts, 6, true, true, 0.4);
  }

  // ---- SCULPTED LAYERED WINDSWEPT MIDDLE ATLAS HAIR VOLUME + 36 INDIVIDUAL CURVED HAIR LOCKS ----
  // 1. Full volumetric sculpted hair dome completely enclosing the 1.82m skull crown cleanly
  hair.addSurfaceGrid(36, 22, true, (_iu, _iv, u, v) => {
    const theta = (u - 0.5) * Math.PI * 2; // 0 = front forehead, ±PI = back of head
    const absT = Math.abs(theta);
    // Hairline sits naturally across forehead (y ~ 1.724 at theta=0) and sweeps lower behind ears & nape
    const sideBurnDrop = gauss(absT, 1.34, 0.2) * 0.064;
    const hairlineY =
      1.724 - smoothstep(0.42, 1.85, absT) * 0.175 - sideBurnDrop + Math.sin(theta * 5) * 0.004;
    const topY = 1.834;
    // Ease v near crown so hair dome rounds broadly over the 1.82m cranium before closing cleanly at the pole
    const y = hairlineY + Math.pow(v, 0.92) * (topY - hairlineY);

    const ht = clamp01((y - 1.545) / 0.292);
    const dome = Math.sin(Math.pow(ht, 0.68) * Math.PI);
    const crownClose = smoothstep(1.0, 0.985, v);
    const waveLock = Math.sin(theta * 14 + v * 5) * 0.003 * (1 - v * 0.8);

    const rx = (0.056 + 0.056 * dome + waveLock) * crownClose;
    const rz = (0.064 + 0.062 * dome + waveLock) * crownClose;
    const x = Math.sin(theta) * rx;
    const z = Math.cos(theta) * rz - 0.005;
    return { x, y, z, uvU: u * 4, uvV: v * 2.5, inf: headInf };
  });

  // 2. 36 Individual sculpted tapered hair-lock strands with natural side-sweep across forehead
  for (let i = 0; i < 36; i++) {
    const frac = i / 36;
    const baseAng = -Math.PI + frac * Math.PI * 2;
    const isFront = Math.abs(baseAng) < 1.15;
    const strandPts = [];
    const segs = 7;
    const sweepDir = baseAng >= 0 ? 1 : -1;
    for (let s = 0; s <= segs; s++) {
      const t = s / segs;
      const ang =
        baseAng +
        (isFront ? 0.22 * t : sweepDir * 0.1 * t) +
        Math.sin(i * 1.7 + t * 3.2) * 0.035;
      const startY = isFront ? 1.816 - Math.abs(baseAng) * 0.018 : 1.798 - (i % 3) * 0.018;
      const dropLen = isFront ? 0.095 + (i % 2) * 0.022 : 0.172 + (i % 4) * 0.022;
      const y = startY - Math.pow(t, 1.1) * dropLen;
      const ht = clamp01((y - 1.545) / 0.292);
      const dome = Math.sin(Math.pow(ht, 0.7) * Math.PI);
      const loft = 0.006 + Math.sin(t * Math.PI) * 0.008 + (isFront ? 0.004 : 0);
      const rx = 0.054 + 0.054 * dome + loft;
      const rz = 0.061 + 0.060 * dome + loft;
      const taper = Math.sin(Math.pow(t, 0.7) * Math.PI * 0.92 + 0.12);
      strandPts.push({
        p: [Math.sin(ang) * rx, y, Math.cos(ang) * rz - 0.005] as [number, number, number],
        rx: (isFront ? 0.014 : 0.0125) * Math.max(0.18, taper),
        rz: (isFront ? 0.0075 : 0.0065) * Math.max(0.18, taper),
        inf: headInf,
      });
    }
    hair.addLoftedCurve(strandPts, 6, true, true, 1.2);
  }
}

/* -------------------------------------------------------------------------- */
/* 2. MIDDLE ATLAS LAYERED SURVIVAL COAT, TUNIC, AMAZIGH TRIM, HOOD & ARMS    */
/* -------------------------------------------------------------------------- */

function getTorsoInfluence(y: number, z: number): BoneInfluence {
  if (y < 0.94) {
    // Split rear coat skirt follows CoatTailBack -> CoatTailBackLow smoothly, side skirts follow Hips
    if (z < -0.04) {
      const t = clamp01((0.94 - y) / 0.34);
      if (t < 0.5) {
        const k = t * 2;
        return normInf(BONE.Hips, 1 - k, BONE.CoatTailBack, k);
      }
      const k = (t - 0.5) * 2;
      return normInf(BONE.CoatTailBack, 1 - k, BONE.CoatTailBackLow, k);
    }
    return normInf(BONE.Hips, 1);
  }
  if (y < 1.07) {
    const t = (y - 0.94) / 0.13;
    return normInf(BONE.Hips, 1 - t, BONE.Spine, t);
  }
  if (y < 1.21) {
    const t = (y - 1.07) / 0.14;
    return normInf(BONE.Spine, 1 - t, BONE.Spine1, t);
  }
  if (y < 1.37) {
    const t = (y - 1.21) / 0.16;
    return normInf(BONE.Spine1, 1 - t, BONE.Spine2, t);
  }
  const t = clamp01((y - 1.37) / 0.14);
  return normInf(BONE.Spine2, 1 - t * 0.25, BONE.Neck, t * 0.25);
}

function sculptMountainCoatAndOutfit(
  coat: SculptBuilder,
  trim: SculptBuilder,
  scarf: SculptBuilder,
  leather: SculptBuilder,
  bronze: SculptBuilder,
  skinHands: SculptBuilder,
  bones: BoneNodeDef[]
) {
  // 1. CONTINUOUS SCULPTED LAYERED MIDDLE ATLAS SURVIVAL COAT (Open front split below waist!)
  // u = 0..1 sweeps around torso from front-right edge (+0.11 rad) around back to front-left edge (-0.11 rad)
  const hemY = 0.62;
  const collarY = 1.495;

  coat.addSurfaceGrid(44, 42, false, (_iu, _iv, u, v) => {
    const y = hemY + v * (collarY - hemY);
    // Coat opens cleanly in an inverted V below the belt (y < 0.96) so striding legs never clip!
    const skirtOpen = smoothstep(0.99, 0.64, y) * 0.56 + smoothstep(1.36, 1.495, y) * 0.26;
    const minAng = 0.08 + skirtOpen;
    const theta = minAng + u * (Math.PI * 2 - minAng * 2); // 0 is +Z front center, PI is -Z back center
    const sinT = Math.sin(theta);
    const cosT = Math.cos(theta);

    // Athletic tapered male silhouette: flared mountain skirt -> cinched utility waist -> broad chest -> smoothly rounded trapezius shoulders -> collar
    let rx: number;
    let rz: number;
    if (y < 0.99) {
      const st = (y - hemY) / (0.99 - hemY); // 0 hem -> 1 waist
      rx = 0.245 - st * 0.072;
      rz = 0.175 - st * 0.048;
    } else if (y < 1.38) {
      const ct = (y - 0.99) / (1.38 - 0.99); // 0 waist -> 1 upper chest
      const chestCurve = Math.sin(ct * Math.PI * 0.68);
      rx = 0.173 + chestCurve * 0.056;
      rz = 0.127 + chestCurve * 0.030;
    } else {
      const nt = (y - 1.38) / (collarY - 1.38); // 0 upper chest -> 1 collar (smooth cosine shoulder roll)
      const ease = 0.5 - 0.5 * Math.cos(nt * Math.PI);
      const topRx = 0.173 + Math.sin(Math.PI * 0.68) * 0.056;
      const topRz = 0.127 + Math.sin(Math.PI * 0.68) * 0.030;
      rx = topRx - ease * (topRx - 0.105);
      rz = topRz - ease * (topRz - 0.090);
    }

    // Real 3D sculpted fabric folds: vertical coat drapes below belt + waist cinch tension creases + chest lapel fullness
    const waistProx = gauss(y, 0.99, 0.085);
    const skirtFactor = smoothstep(1.02, 0.65, y);
    const drapeFolds =
      (Math.sin(theta * 9 + y * 5) * 0.0085 + Math.cos(theta * 15 - y * 8) * 0.0045) *
      (0.35 + skirtFactor * 0.9 + waistProx * 0.7);
    const pectoralFullness =
      gauss(y, 1.32, 0.075) * gauss(Math.abs(theta - Math.PI) < 1.5 ? 9 : Math.abs(theta), 0.45, 0.35) * 0.012;
    const shoulderBlade = gauss(y, 1.35, 0.08) * gauss(Math.abs(theta - Math.PI), 0.42, 0.32) * 0.01;
    // Slight inward cinch directly under the leather utility belt
    const beltCinch = gauss(y, 0.995, 0.032) * 0.012;

    const rXFinal = rx + drapeFolds + pectoralFullness + shoulderBlade - beltCinch;
    const rZFinal = rz + drapeFolds * 0.85 + pectoralFullness - beltCinch;

    const x = sinT * rXFinal;
    const z = cosT * rZFinal - 0.004;
    return {
      x,
      y,
      z,
      uvU: u * 3.0,
      uvV: v * 2.6,
      inf: getTorsoInfluence(y, z),
    };
  });

  // 2. INNER LAYERED THERMAL WOOL TUNIC (Visible inside front coat V-opening & neckline)
  coat.addSurfaceGrid(24, 18, true, (_iu, _iv, u, v) => {
    const y = 0.95 + v * 0.535;
    const theta = u * Math.PI * 2;
    const ct = clamp01((y - 0.95) / 0.46);
    const chestCurve = Math.sin(ct * Math.PI * 0.75);
    const neckTaper = smoothstep(1.38, 1.485, y);
    const rx = (0.156 + chestCurve * 0.044) * (1 - neckTaper * 0.56);
    const rz = (0.114 + chestCurve * 0.025) * (1 - neckTaper * 0.44);
    return {
      x: Math.sin(theta) * rx,
      y,
      z: Math.cos(theta) * rz - 0.003,
      uvU: u * 2,
      uvV: v * 2,
      inf: getTorsoInfluence(y, Math.cos(theta) * rz),
    };
  });

  // 3. EMBROIDERED MIDDLE ATLAS AMAZIGH FRONT LAPELS & LOWER HEM BORDER
  for (const side of [-1, 1]) {
    const lapelPts = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      const y = 0.64 + t * 0.83;
      const skirtOpen = smoothstep(0.99, 0.64, y) * 0.56 + smoothstep(1.36, 1.495, y) * 0.26;
      const ang = side * (0.09 + skirtOpen);
      const st = clamp01((y - hemY) / (0.99 - hemY));
      const ct = clamp01((y - 0.99) / (1.41 - 0.99));
      const rx = y < 0.99 ? 0.248 - st * 0.072 : 0.176 + Math.sin(ct * Math.PI * 0.72) * 0.06 - smoothstep(1.41, 1.495, y) * 0.105;
      const rz = y < 0.99 ? 0.18 - st * 0.048 : 0.132 + Math.sin(ct * Math.PI * 0.72) * 0.032 - smoothstep(1.41, 1.495, y) * 0.055;
      const x = Math.sin(ang) * rx;
      const z = Math.cos(ang) * rz;
      lapelPts.push({
        p: [x, y, z] as [number, number, number],
        rx: 0.019,
        rz: 0.011,
        inf: getTorsoInfluence(y, z),
      });
    }
    trim.addLoftedCurve(lapelPts, 8, true, true, 3.2);
  }

  // Embroidered lower coat hem border wrapping around split skirt
  const hemPts = [];
  for (let i = 0; i <= 24; i++) {
    const u = i / 24;
    const minAng = 0.64;
    const theta = minAng + u * (Math.PI * 2 - minAng * 2);
    const x = Math.sin(theta) * 0.248;
    const z = Math.cos(theta) * 0.178 - 0.004;
    hemPts.push({
      p: [x, 0.635, z] as [number, number, number],
      rx: 0.012,
      rz: 0.022,
      inf: getTorsoInfluence(0.635, z),
    });
  }
  trim.addLoftedCurve(hemPts, 8, true, true, 5.0);

  // 4. DRAPED MIDDLE ATLAS BURNOUS-STYLE DROPPED HOOD RESTING ON UPPER BACK
  const spine2Inf = normInf(BONE.Spine2, 1);
  coat.addSurfaceGrid(22, 14, false, (_iu, _iv, u, v) => {
    const ang = (u - 0.5) * Math.PI * 1.15; // wraps behind neck & shoulders
    const foldWave = Math.sin(v * Math.PI * 3) * 0.012;
    const rad = 0.112 + v * 0.068 + foldWave;
    const x = Math.sin(ang) * rad * 1.05;
    const y = 1.495 - v * 0.125 + Math.cos(ang) * 0.018;
    const z = -0.055 - Math.cos(ang) * (0.045 + v * 0.065) - foldWave * 0.6;
    return { x, y, z, uvU: u * 2, uvV: v * 1.5, inf: spine2Inf };
  });

  // 5. LAYERED CRIMSON-TERRACOTTA MIDDLE ATLAS SCARF + 3-BONE FLOWING TAIL
  // Sculpted folded neck wrap around collar
  const scarfWrapPts = [];
  for (let i = 0; i <= 26; i++) {
    const t = i / 26;
    const ang = t * Math.PI * 2.15;
    const waveY = Math.sin(ang * 3) * 0.009;
    const rX = 0.118 + Math.sin(ang * 2) * 0.008;
    const rZ = 0.114 + Math.cos(ang * 2) * 0.008;
    scarfWrapPts.push({
      p: [Math.sin(ang) * rX, 1.482 + waveY - t * 0.012, Math.cos(ang) * rZ + 0.008] as [number, number, number],
      rx: 0.028 + Math.sin(t * Math.PI * 4) * 0.004,
      rz: 0.036,
      inf: normInf(BONE.Spine2, 0.72, BONE.Neck, 0.28),
    });
  }
  scarf.addLoftedCurve(scarfWrapPts, 10, true, true, 4.5);

  // Flowing draped scarf tail skinned across Scarf1 -> Scarf2 -> Scarf3
  scarf.addSurfaceGrid(12, 22, false, (_iu, _iv, u, v) => {
    const halfW = 0.046 + v * 0.014;
    const s = (u - 0.5) * 2;
    const curl = Math.sin(v * Math.PI * 2.5 + s * 1.2) * 0.008;
    const x = 0.125 + v * 0.018 + s * halfW;
    const y = 1.485 - v * 0.42;
    const z = -0.095 - v * 0.055 + curl + (1 - s * s) * 0.008;
    let inf: BoneInfluence;
    if (v < 0.45) {
      const k = v / 0.45;
      inf = normInf(BONE.Scarf1, 1 - k, BONE.Scarf2, k);
    } else {
      const k = (v - 0.45) / 0.55;
      inf = normInf(BONE.Scarf2, 1 - k, BONE.Scarf3, k);
    }
    return { x, y, z, uvU: u, uvV: v * 2.4, inf };
  });

  // 6. CONTOURED LEATHER UTILITY BELT, AMAZIGH BRONZE BUCKLE & HIP SURVIVAL POUCHES
  const beltInf = normInf(BONE.Hips, 0.55, BONE.Spine, 0.45);
  const beltPts = [];
  for (let i = 0; i <= 28; i++) {
    const ang = (i / 28) * Math.PI * 2;
    beltPts.push({
      p: [Math.sin(ang) * 0.172, 0.992, Math.cos(ang) * 0.128 - 0.004] as [number, number, number],
      rx: 0.014,
      rz: 0.028,
      inf: beltInf,
    });
  }
  leather.addLoftedCurve(beltPts, 8, false, false, 6.0);

  // Forged octagonal Amazigh bronze belt buckle frame
  bronze.addSculptedSuperEllipsoid({
    cx: 0,
    cy: 0.992,
    cz: 0.132,
    rx: 0.042,
    ry: 0.035,
    rz: 0.014,
    powerH: 0.42,
    powerV: 0.42,
    uSegs: 16,
    vSegs: 10,
    inf: beltInf,
  });

  // Left hip stitched leather field-journal pouch + brass clasp
  leather.addSculptedSuperEllipsoid({
    cx: 0.195,
    cy: 0.945,
    cz: 0.02,
    rx: 0.038,
    ry: 0.072,
    rz: 0.056,
    powerH: 0.52,
    powerV: 0.48,
    uSegs: 14,
    vSegs: 10,
    inf: beltInf,
  });
  bronze.addSculptedSuperEllipsoid({
    cx: 0.232,
    cy: 0.955,
    cz: 0.022,
    rx: 0.009,
    ry: 0.014,
    rz: 0.012,
    powerH: 0.5,
    powerV: 0.5,
    uSegs: 10,
    vSegs: 8,
    inf: beltInf,
  });

  // Right hip compass case & short mountain utility knife sheath
  leather.addSculptedSuperEllipsoid({
    cx: -0.192,
    cy: 0.95,
    cz: 0.026,
    rx: 0.032,
    ry: 0.052,
    rz: 0.045,
    powerH: 0.65,
    powerV: 0.65,
    uSegs: 12,
    vSegs: 10,
    inf: beltInf,
  });

  // Diagonal cross-body leather bandolier strap with clean radial clearance over chest & back
  const bandoPts = [];
  for (let i = 0; i <= 28; i++) {
    const t = i / 28;
    const ang = t * Math.PI * 2;
    const frontBack = Math.cos(ang);
    const y = 1.245 + Math.sin(ang) * 0.235;
    const x = Math.sin(ang) * 0.156;
    const ct = clamp01((y - 0.99) / 0.44);
    const chestLift = frontBack > 0 ? gauss(y, 1.32, 0.12) * 0.014 : 0.008;
    const zDepth = 0.162 + Math.sin(ct * Math.PI * 0.78) * 0.024 + chestLift;
    const z = frontBack * zDepth - 0.004;
    bandoPts.push({
      p: [x, y, z] as [number, number, number],
      rx: 0.022,
      rz: 0.007,
      inf: getTorsoInfluence(y, z),
    });
  }
  leather.addLoftedCurve(bandoPts, 6, false, false, 6.0);

  // 7. CONTINUOUS SCULPTED ARMS, ROUNDED DELTOID CAPS, ELBOW FOLDS, LACED LEATHER BRACERS & 10-FINGER HANDS
  for (const isLeft of [true, false]) {
    const side = isLeft ? 1 : -1;
    const bSh = isLeft ? BONE.LeftShoulder : BONE.RightShoulder;
    const bArm = isLeft ? BONE.LeftArm : BONE.RightArm;
    const bFore = isLeft ? BONE.LeftForeArm : BONE.RightForeArm;
    const bHand = isLeft ? BONE.LeftHand : BONE.RightHand;

    const pSh = bones[bSh].worldRestPos;
    const pArm = bones[bArm].worldRestPos;
    const pFore = bones[bFore].worldRestPos;
    const pHand = bones[bHand].worldRestPos;

    // Continuous smooth-skinned sleeve with rounded anatomical deltoid shoulder cap (24 radial x 28 length rings)
    coat.addSurfaceGrid(24, 28, true, (_iu, _iv, u, v) => {
      const ang = u * Math.PI * 2;
      const cosA = Math.cos(ang);
      const sinA = Math.sin(ang);
      let cx: number, cy: number, cz: number, rX: number, rZ: number;
      let ySlope = 0;
      let inf: BoneInfluence;

      if (v < 0.18) {
        const t = v / 0.18;
        const capAng = t * Math.PI * 0.5;
        // Start tucked smoothly inside the clavicle/torso shoulder and dome smoothly outward & down into upper arm!
        cx = pSh[0] * 0.72 + (pArm[0] - pSh[0] * 0.72) * Math.sin(capAng);
        cy = pSh[1] + 0.016 - (0.016 + pSh[1] - pArm[1] + 0.025) * (1 - Math.cos(capAng));
        cz = pSh[2] + (pArm[2] - pSh[2]) * t;
        // Smooth hemispherical deltoid dome: closes softly at v=0 inside coat shoulder (zero 90-degree flat corner!)
        const domeRad = Math.sin(capAng);
        rX = 0.016 + 0.052 * domeRad;
        rZ = 0.016 + 0.054 * domeRad;
        // Curve outer deltoid shoulder naturally downward
        ySlope = -Math.max(0, cosA * side) * 0.036 * domeRad * (1 - t * 0.45);
        inf = normInf(BONE.Spine2, (1 - t) * 0.55, bSh, 0.3, bArm, t * 0.7);
      } else if (v < 0.58) {
        const t = (v - 0.18) / 0.4;
        const armTopY = pArm[1] - 0.025;
        cx = pArm[0] + (pFore[0] - pArm[0]) * t;
        cy = armTopY + (pFore[1] - armTopY) * t;
        cz = pArm[2] + (pFore[2] - pArm[2]) * t;
        // Natural deltoid taper -> bicep contour -> elbow
        const deltoid = Math.exp(-Math.pow(t / 0.25, 2)) * 0.008;
        const bicep = Math.sin(t * Math.PI) * 0.0065;
        rX = 0.060 - t * 0.007 + deltoid + bicep;
        rZ = 0.062 - t * 0.007 + deltoid + bicep;
        const elbowBlend = smoothstep(0.72, 1.0, t);
        inf = normInf(bArm, 1 - elbowBlend * 0.5, bFore, elbowBlend * 0.5);
      } else {
        const t = (v - 0.58) / 0.42;
        const endT = 0.72; // Sleeve ends cleanly inside leather wrist bracer
        const ft = t * endT;
        cx = pFore[0] + (pHand[0] - pFore[0]) * ft;
        cy = pFore[1] + (pHand[1] - pFore[1]) * ft;
        cz = pFore[2] + (pHand[2] - pFore[2]) * ft;
        const forearmMuscle = Math.sin(t * Math.PI * 0.85) * 0.007;
        rX = 0.055 - t * 0.008 + forearmMuscle;
        rZ = 0.056 - t * 0.008 + forearmMuscle;
        const elbowBlend = smoothstep(0.28, 0.0, t);
        inf = normInf(bFore, 1 - elbowBlend * 0.5, bArm, elbowBlend * 0.5);
      }

      // 3D Sculpted elbow crease wrinkles & gathered sleeve folds near cuff
      const elbowFolds = gauss(v, 0.58, 0.08) * Math.sin(v * 72 + ang * 2) * 0.0042;
      const cuffGather = gauss(v, 0.94, 0.05) * Math.cos(ang * 7) * 0.0038;
      const rF = 1 + (elbowFolds + cuffGather) / Math.max(0.03, rX);

      return {
        x: cx + cosA * rX * rF,
        y: cy + ySlope,
        z: cz + sinA * rZ * rF,
        uvU: u * 2.0,
        uvV: v * 2.6,
        inf,
      };
    });

    // Sculpted laced dark leather mountain wrist bracer (from 0.65 forearm to wrist)
    leather.addSurfaceGrid(18, 12, true, (_iu, _iv, u, v) => {
      const ang = u * Math.PI * 2;
      const ft = 0.62 + v * 0.36;
      const cx = pFore[0] + (pHand[0] - pFore[0]) * ft;
      const cy = pFore[1] + (pHand[1] - pFore[1]) * ft;
      const cz = pFore[2] + (pHand[2] - pFore[2]) * ft;
      const ridge = (gauss(v, 0.1, 0.06) + gauss(v, 0.9, 0.06)) * 0.004;
      const r = 0.052 - v * 0.009 + ridge;
      const handW = smoothstep(0.75, 1.0, v) * 0.45;
      return {
        x: cx + Math.cos(ang) * r,
        y: cy,
        z: cz + Math.sin(ang) * r * 0.96,
        uvU: u * 1.5,
        uvV: v * 1.2,
        inf: normInf(bFore, 1 - handW, bHand, handW),
      };
    });

    // Sculpted anatomical human hand: contoured palm + dorsal knuckles + all 5 tapered fingers!
    const handInf = normInf(bHand, 1);
    skinHands.addSurfaceGrid(18, 14, true, (_iu, _iv, u, v) => {
      const ang = u * Math.PI * 2;
      const sinA = Math.sin(ang);
      const cosA = Math.cos(ang);
      // v = 0 wrist -> 1 metacarpal knuckle edge
      const y = pHand[1] + 0.008 - v * 0.094;
      const width = 0.028 + Math.sin(Math.pow(v, 0.72) * Math.PI * 0.88) * 0.014;
      const thick = 0.019 - v * 0.004 + gauss(v, 0.35, 0.18) * (cosA * side < 0 ? 0.009 : 0); // thumb pad (thenar eminence)
      const capEnd = smoothstep(1.0, 0.94, v);
      // Notice hand palm naturally faces inward toward thighs (width along Z, thickness along X)
      return {
        x: pHand[0] + cosA * thick * capEnd,
        y,
        z: pHand[2] + sinA * width * capEnd,
        uvU: u * 1.4,
        uvV: v * 1.2,
        inf: handInf,
      };
    });

    // Individually lofted, anatomically tapered 5 fingers skinned to their exact finger bones!
    const fingerSpecs = [
      {
        b1: isLeft ? BONE.LeftThumb1 : BONE.RightThumb1,
        b2: isLeft ? BONE.LeftThumb2 : BONE.RightThumb2,
        tipOffset: [side * -0.012, -0.032, 0.02] as [number, number, number],
        baseR: 0.0105,
        midR: 0.0088,
        tipR: 0.0068,
      },
      {
        b1: isLeft ? BONE.LeftIndex1 : BONE.RightIndex1,
        b2: isLeft ? BONE.LeftIndex2 : BONE.RightIndex2,
        tipOffset: [side * -0.002, -0.036, 0.004] as [number, number, number],
        baseR: 0.0082,
        midR: 0.007,
        tipR: 0.0052,
      },
      {
        b1: isLeft ? BONE.LeftMiddle1 : BONE.RightMiddle1,
        b2: isLeft ? BONE.LeftMiddle2 : BONE.RightMiddle2,
        tipOffset: [0, -0.041, 0.004] as [number, number, number],
        baseR: 0.0085,
        midR: 0.0072,
        tipR: 0.0054,
      },
      {
        b1: isLeft ? BONE.LeftRing1 : BONE.RightRing1,
        b2: isLeft ? BONE.LeftRing2 : BONE.RightRing2,
        tipOffset: [0, -0.037, 0.003] as [number, number, number],
        baseR: 0.008,
        midR: 0.0068,
        tipR: 0.005,
      },
      {
        b1: isLeft ? BONE.LeftPinky1 : BONE.RightPinky1,
        b2: isLeft ? BONE.LeftPinky2 : BONE.RightPinky2,
        tipOffset: [0, -0.028, 0.002] as [number, number, number],
        baseR: 0.0072,
        midR: 0.006,
        tipR: 0.0045,
      },
    ];

    for (const f of fingerSpecs) {
      const p1 = bones[f.b1].worldRestPos;
      const p2 = bones[f.b2].worldRestPos;
      const p3: [number, number, number] = [
        p2[0] + f.tipOffset[0],
        p2[1] + f.tipOffset[1],
        p2[2] + f.tipOffset[2],
      ];
      const fPts = [];
      for (let k = 0; k <= 6; k++) {
        const t = k / 6;
        let px: number, py: number, pz: number;
        let r: number;
        let inf: BoneInfluence;
        if (t <= 0.5) {
          const u = t * 2;
          px = p1[0] + (p2[0] - p1[0]) * u;
          py = p1[1] + (p2[1] - p1[1]) * u;
          pz = p1[2] + (p2[2] - p1[2]) * u;
          // Subtle anatomical knuckle swell at proximal joint
          const knuckle = gauss(u, 0.95, 0.16) * 0.0012;
          r = f.baseR + (f.midR - f.baseR) * u + knuckle;
          inf = normInf(bHand, (1 - u) * 0.35, f.b1, 0.65 + u * 0.35);
        } else {
          const u = (t - 0.5) * 2;
          px = p2[0] + (p3[0] - p2[0]) * u;
          py = p2[1] + (p3[1] - p2[1]) * u;
          pz = p2[2] + (p3[2] - p2[2]) * u;
          r = f.midR + (f.tipR - f.midR) * u;
          inf = normInf(f.b1, (1 - u) * 0.25, f.b2, 0.75 + u * 0.25);
        }
        fPts.push({ p: [px, py, pz] as [number, number, number], rx: r, rz: r * 0.92, inf });
      }
      skinHands.addLoftedCurve(fPts, 8, true, true, 0.8);
    }
  }
}

/* -------------------------------------------------------------------------- */
/* 3. SURVIVAL TROUSERS, LEATHER KNEE PADS & REALISTIC MOUNTAINEERING BOOTS   */
/* -------------------------------------------------------------------------- */

function sculptTrousersAndBoots(
  trousers: SculptBuilder,
  leather: SculptBuilder,
  rubber: SculptBuilder,
  bronze: SculptBuilder,
  bones: BoneNodeDef[]
) {
  // Continuous sculpted pelvis / upper trouser seat seamlessly joining legs
  const hipsInf = normInf(BONE.Hips, 1);
  trousers.addSurfaceGrid(28, 12, true, (_iu, _iv, u, v) => {
    const ang = u * Math.PI * 2;
    const y = 0.84 + v * 0.18;
    const rx = 0.175 + Math.sin(v * Math.PI) * 0.012;
    const rz = 0.125 + Math.sin(v * Math.PI) * 0.014;
    return {
      x: Math.sin(ang) * rx,
      y,
      z: Math.cos(ang) * rz - 0.004,
      uvU: u * 2,
      uvV: v,
      inf: hipsInf,
    };
  });

  for (const isLeft of [true, false]) {
    const side = isLeft ? 1 : -1;
    const bUp = isLeft ? BONE.LeftUpLeg : BONE.RightUpLeg;
    const bLow = isLeft ? BONE.LeftLeg : BONE.RightLeg;
    const bFoot = isLeft ? BONE.LeftFoot : BONE.RightFoot;
    const bToe = isLeft ? BONE.LeftToeBase : BONE.RightToeBase;

    const pUp = bones[bUp].worldRestPos;
    const pLow = bones[bLow].worldRestPos;
    const pFoot = bones[bFoot].worldRestPos;

    // 1. CONTINUOUS SCULPTED SURVIVAL TROUSER LEG (Hip -> Thigh -> Knee Folds -> Calf -> Boot Tuck)
    trousers.addSurfaceGrid(26, 28, true, (_iu, _iv, u, v) => {
      const ang = u * Math.PI * 2;
      const sinA = Math.sin(ang);
      const cosA = Math.cos(ang);
      // v = 0 hip top (y=0.95) -> 1 boot shaft tuck (y=0.27)
      const y = 0.95 - v * 0.68;
      let cx: number, cz: number, rX: number, rZ: number;
      let inf: BoneInfluence;

      if (y >= pLow[1]) {
        const t = (0.95 - y) / (0.95 - pLow[1]); // 0 hip -> 1 knee
        cx = pUp[0] + (pLow[0] - pUp[0]) * t;
        cz = pUp[2] + (pLow[2] - pUp[2]) * t;
        const quadBulk = Math.sin(t * Math.PI * 0.85) * 0.014;
        rX = 0.095 - t * 0.022 + quadBulk * 0.6;
        rZ = 0.1 - t * 0.022 + quadBulk;
        const hipBlend = smoothstep(0.18, 0.0, t);
        const kneeBlend = smoothstep(0.76, 1.0, t);
        if (hipBlend > 0) {
          inf = normInf(BONE.Hips, hipBlend * 0.55, bUp, 1 - hipBlend * 0.55);
        } else {
          inf = normInf(bUp, 1 - kneeBlend * 0.5, bLow, kneeBlend * 0.5);
        }
      } else {
        const t = (pLow[1] - y) / (pLow[1] - 0.27); // 0 knee -> 1 boot cuff
        cx = pLow[0] + (pFoot[0] - pLow[0]) * t * 0.55;
        cz = pLow[2] + (pFoot[2] - pLow[2]) * t * 0.55;
        // Gastrocnemius calf fullness tapering into boot collar
        const calf = Math.sin(Math.pow(t, 0.85) * Math.PI) * 0.012 * (cosA < 0 ? 1.35 : 0.6);
        rX = 0.072 - t * 0.012 + calf * 0.65;
        rZ = 0.075 - t * 0.012 + calf;
        const kneeBlend = smoothstep(0.28, 0.0, t);
        inf = normInf(bLow, 1 - kneeBlend * 0.5, bUp, kneeBlend * 0.5);
      }

      // 3D Sculpted knee fabric pleats & trouser blousing above boot collar
      const kneeFolds = gauss(y, pLow[1], 0.06) * Math.sin(y * 85 + cosA * 1.5) * 0.0045;
      const bootBlouse = gauss(y, 0.31, 0.035) * (0.0075 + Math.cos(ang * 5) * 0.003);
      return {
        x: cx + sinA * (rX + kneeFolds + bootBlouse),
        y,
        z: cz + cosA * (rZ + kneeFolds + bootBlouse),
        uvU: u * 2.2,
        uvV: v * 2.8,
        inf,
      };
    });

    // Stitched reinforced leather mountain knee pad
    const kneeInf = normInf(bUp, 0.4, bLow, 0.6);
    leather.addSurfaceGrid(12, 10, false, (_iu, _iv, u, v) => {
      const ang = (u - 0.5) * Math.PI * 0.82; // front knee arc
      const y = pLow[1] - 0.055 + v * 0.11;
      const edge = Math.sin(u * Math.PI) * Math.sin(v * Math.PI);
      const r = 0.079 + edge * 0.007;
      return {
        x: pLow[0] + Math.sin(ang) * r,
        y,
        z: pLow[2] + Math.cos(ang) * r,
        uvU: u,
        uvV: v,
        inf: kneeInf,
      };
    });

    // 2. REALISTIC SCULPTED MOUNTAINEERING BOOT (Padded Collar -> Laced Shaft -> Anatomical Last -> Lugged Sole!)
    // A. Upper Leather Boot Shaft & Padded Ankle Collar (y = 0.295 down to ankle y = 0.085)
    leather.addSurfaceGrid(24, 16, true, (_iu, _iv, u, v) => {
      const ang = u * Math.PI * 2;
      const sinA = Math.sin(ang);
      const cosA = Math.cos(ang);
      const y = 0.295 - v * 0.21;
      const t = v;
      // Padded leather roll collar at top (v < 0.18), slim anatomical ankle waist (v ~ 0.72), flare to heel/instep
      const collarPuff = gauss(t, 0.08, 0.075) * 0.011;
      const heelSwell = smoothstep(0.65, 1.0, t) * (cosA < 0 ? 0.016 : 0.022);
      const rX = 0.064 - t * 0.007 + collarPuff;
      const rZ = 0.068 - t * 0.004 + collarPuff + heelSwell;
      const cx = pFoot[0];
      const cz = pFoot[2] + smoothstep(0.6, 1.0, t) * 0.012;
      const footW = smoothstep(0.58, 1.0, t);
      return {
        x: cx + sinA * rX,
        y,
        z: cz + cosA * rZ,
        uvU: u * 2.0,
        uvV: v * 1.6,
        inf: normInf(bLow, 1 - footW, bFoot, footW),
      };
    });

    // B. Anatomical Boot Shoe-Last Upper (heel counter -> instep arch -> rounded toe box!)
    leather.addSurfaceGrid(24, 18, true, (_iu, _iv, u, v) => {
      // v = 0 heel back (-0.078) -> 1 toe tip (+0.195)
      const zLocal = -0.078 + v * 0.273;
      const zWorld = pFoot[2] + zLocal;
      // Anatomical shoe-last cross-section width & vamp height along length of foot
      const endPinch = Math.sin(Math.pow(clamp01(v), 0.75) * Math.PI);
      const ballWidth = 0.056 + gauss(v, 0.66, 0.22) * 0.009 - gauss(v, 0.36, 0.14) * 0.007;
      const halfW = Math.max(0.004, ballWidth * Math.pow(endPinch, 0.42));
      // Vamp height drops naturally from ankle instep down to rounded toe cap
      const vampH =
        (0.088 * (1 - smoothstep(0.28, 0.84, v)) + 0.044 * smoothstep(0.28, 0.84, v)) *
        Math.pow(endPinch, 0.32);

      const ang = u * Math.PI * 2;
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      // Flat bottom edge seated solidly onto the lugged sole at y = 0.032, rounded dome top
      const yBottom = 0.032;
      const yLocal = sa >= 0 ? yBottom + Math.pow(sa, 0.85) * vampH : yBottom + sa * 0.004;
      const xWorld = pFoot[0] + ca * halfW + side * gauss(v, 0.68, 0.2) * 0.005;

      const toeW = smoothstep(0.55, 0.82, v);
      return {
        x: xWorld,
        y: yLocal,
        z: zWorld,
        uvU: u * 2.0,
        uvV: v * 2.2,
        inf: normInf(bFoot, 1 - toeW, bToe, toeW),
      };
    });

    // C. Deeply Lugged Vibram-Style Rubber Outsole (contacts ground flush at y = 0.000!)
    rubber.addSurfaceGrid(24, 16, true, (_iu, _iv, u, v) => {
      const zLocal = -0.084 + v * 0.288;
      const zWorld = pFoot[2] + zLocal;
      const endPinch = Math.sin(Math.pow(clamp01(v), 0.72) * Math.PI);
      const halfW = Math.max(0.005, (0.062 + gauss(v, 0.66, 0.22) * 0.009 - gauss(v, 0.36, 0.14) * 0.008) * Math.pow(endPinch, 0.38));
      const ang = u * Math.PI * 2;
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      // Subtle arch undercut on bottom + carved traction tread lugs + toe rocker lift at tip
      const archLift = gauss(v, 0.38, 0.09) * 0.008;
      const toeRocker = smoothstep(0.86, 1.0, v) * 0.011;
      const treadLug = Math.sin(v * Math.PI * 16) > 0 ? 0 : 0.0045;
      const yBottom = Math.max(0.0, archLift + toeRocker + treadLug);
      const yTop = 0.036 + toeRocker * 0.5;
      const y = sa >= 0 ? yBottom + (yTop - yBottom) * (0.5 + 0.5 * sa) : yBottom + (yTop - yBottom) * (0.5 + 0.5 * sa);
      const toeW = smoothstep(0.55, 0.82, v);
      return {
        x: pFoot[0] + ca * halfW,
        y: Math.max(0.0, y),
        z: zWorld,
        uvU: u * 2.0,
        uvV: v * 2.4,
        inf: normInf(bFoot, 1 - toeW, bToe, toeW),
      };
    });

    // D. 3D Crisscrossing Boot Laces & Forged Brass Speed-Hooks up Vamp & Shaft
    for (let k = 0; k < 5; k++) {
      const ly = 0.105 + k * 0.034;
      const lz = pFoot[2] + (k < 2 ? 0.072 - k * 0.012 : 0.056);
      const lInf = k < 2 ? normInf(bFoot, 1) : normInf(bLow, 0.7, bFoot, 0.3);
      leather.addLoftedCurve(
        [
          { p: [pFoot[0] - 0.032, ly, lz - 0.006], rx: 0.004, rz: 0.004, inf: lInf },
          { p: [pFoot[0], ly + 0.008, lz + 0.012], rx: 0.0042, rz: 0.0042, inf: lInf },
          { p: [pFoot[0] + 0.032, ly, lz - 0.006], rx: 0.004, rz: 0.004, inf: lInf },
        ],
        6,
        true,
        true,
        0.5
      );
      for (const ex of [-0.034, 0.034]) {
        bronze.addSculptedSuperEllipsoid({
          cx: pFoot[0] + ex,
          cy: ly,
          cz: lz - 0.002,
          rx: 0.0065,
          ry: 0.0065,
          rz: 0.005,
          powerH: 0.8,
          powerV: 0.8,
          uSegs: 8,
          vSegs: 6,
          inf: lInf,
        });
      }
    }
  }
}

/* -------------------------------------------------------------------------- */
/* 4. DETAILED SCULPTED EXPEDITION BACKPACK, BEDROLL, HARNESS, ROPE & CANTEEN */
/* -------------------------------------------------------------------------- */

function sculptExpeditionBackpack(
  canvas: SculptBuilder,
  leather: SculptBuilder,
  scarf: SculptBuilder,
  bronze: SculptBuilder,
  trim: SculptBuilder
) {
  const packInf = normInf(BONE.Spine1, 0.35, BONE.Spine2, 0.65);

  // 1. Sculpted Organic Soft-Shell Waxed Canvas Rucksack Body (rounded contours, gravity sag & fabric tension creases!)
  canvas.addSculptedSuperEllipsoid({
    cx: 0,
    cy: 1.245,
    cz: -0.215,
    rx: 0.168,
    ry: 0.21,
    rz: 0.095,
    powerH: 0.56,
    powerV: 0.52,
    uSegs: 28,
    vSegs: 20,
    inf: packInf,
    deform: (x, y, z, u, v) => {
      // Natural bottom pack weight sag + narrower top draw-cinch + vertical seam fabric creases
      const bottomSag = smoothstep(0.05, -0.2, y) * 0.022;
      const topNarrow = smoothstep(0.05, 0.2, y) * 0.018;
      const crease = Math.sin(u * Math.PI * 10 + v * 4) * 0.0055 * Math.sin(v * Math.PI);
      const backFlat = z > 0 ? z * 0.58 : z - bottomSag; // hugs Ayyur's upper back flush!
      return [x * (1 + bottomSag * 0.5 - topNarrow) + crease, y, backFlat + crease * 0.5];
    },
  });

  // 2. Contoured Molded Full-Grain Leather Top Storm Flap draping cleanly over pack top & rear face
  leather.addSurfaceGrid(22, 16, false, (_iu, _iv, u, v) => {
    const s = (u - 0.5) * 2; // -1..1 width
    const arch = Math.cos(s * Math.PI * 0.48);
    const theta = v * Math.PI * 0.92;
    const x = s * (0.172 - v * 0.012);
    const y = 1.388 + Math.sin(theta) * 0.092 - v * 0.125 + arch * 0.015;
    const z = -0.158 - (1 - Math.cos(theta)) * 0.104 - arch * 0.018;
    return { x, y, z, uvU: u * 1.6, uvV: v * 1.6, inf: packInf };
  });

  // 3. Twin Sculpted Side Bellows Pockets + Leather Pocket Flaps & Brass Snaps
  for (const side of [-1, 1]) {
    canvas.addSculptedSuperEllipsoid({
      cx: side * 0.184,
      cy: 1.18,
      cz: -0.21,
      rx: 0.044,
      ry: 0.088,
      rz: 0.058,
      powerH: 0.58,
      powerV: 0.54,
      uSegs: 14,
      vSegs: 10,
      inf: packInf,
    });
    leather.addSculptedSuperEllipsoid({
      cx: side * 0.188,
      cy: 1.242,
      cz: -0.21,
      rx: 0.046,
      ry: 0.026,
      rz: 0.062,
      powerH: 0.55,
      powerV: 0.5,
      uSegs: 12,
      vSegs: 8,
      inf: packInf,
    });
    bronze.addSculptedSuperEllipsoid({
      cx: side * 0.232,
      cy: 1.23,
      cz: -0.21,
      rx: 0.008,
      ry: 0.008,
      rz: 0.008,
      powerH: 0.9,
      powerV: 0.9,
      uSegs: 8,
      vSegs: 6,
      inf: packInf,
    });
  }

  // 4. Twin Vertical Leather Compression Straps & Forged Aged-Bronze Buckles on Rear Face
  for (const sx of [-0.086, 0.086]) {
    const strapPts = [];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      const y = 1.445 - t * 0.39;
      const bulge = Math.sin(t * Math.PI) * 0.028;
      strapPts.push({
        p: [sx, y, -0.296 - bulge] as [number, number, number],
        rx: 0.015,
        rz: 0.006,
        inf: packInf,
      });
    }
    leather.addLoftedCurve(strapPts, 6, true, true, 2.8);

    // Forged bronze cinch buckle
    bronze.addSculptedSuperEllipsoid({
      cx: sx,
      cy: 1.27,
      cz: -0.326,
      rx: 0.022,
      ry: 0.02,
      rz: 0.009,
      powerH: 0.42,
      powerV: 0.42,
      uSegs: 10,
      vSegs: 8,
      inf: packInf,
    });
  }

  // 5. Rolled Middle Atlas Woven Wool Blanket / Bedroll Strapped Atop Pack
  const rollPts = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    const x = -0.19 + t * 0.38;
    // Slight realistic cinched waist where the two leather bedroll straps compress the blanket!
    const cinch = (gauss(x, -0.1, 0.022) + gauss(x, 0.1, 0.022)) * 0.009;
    const endRound = Math.sin(Math.pow(clamp01(t), 0.5) * Math.PI);
    const r = (0.056 - cinch) * Math.max(0.75, Math.pow(endRound, 0.18));
    rollPts.push({
      p: [x, 1.485, -0.228] as [number, number, number],
      rx: r,
      rz: r * 0.96,
      inf: packInf,
    });
  }
  scarf.addLoftedCurve(rollPts, 16, true, true, 2.2);

  // Twin leather cinch loops around bedroll
  for (const sx of [-0.1, 0.1]) {
    const loopPts = [];
    for (let i = 0; i <= 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      loopPts.push({
        p: [sx, 1.485 + Math.sin(a) * 0.053, -0.228 + Math.cos(a) * 0.051] as [number, number, number],
        rx: 0.011,
        rz: 0.006,
        inf: packInf,
      });
    }
    leather.addLoftedCurve(loopPts, 6, false, false, 2.0);
  }

  // 6. Sculpted Coiled Hemp Climbing Rope Slung at Pack Bottom-Right + Forged Brass Expedition Canteen on Left
  const ropePts = [];
  for (let i = 0; i <= 32; i++) {
    const t = i / 32;
    const a = t * Math.PI * 4.0; // Double coil
    const coilOffset = (t - 0.5) * 0.028;
    ropePts.push({
      p: [-0.155 + coilOffset, 1.07 + Math.sin(a) * 0.068, -0.245 + Math.cos(a) * 0.058] as [number, number, number],
      rx: 0.011,
      rz: 0.011,
      inf: packInf,
    });
  }
  trim.addLoftedCurve(ropePts, 8, true, true, 7.0);

  // Vintage hammered brass mountain canteen hanging on lower-left pack corner
  bronze.addSculptedSuperEllipsoid({
    cx: 0.175,
    cy: 1.06,
    cz: -0.255,
    rx: 0.044,
    ry: 0.052,
    rz: 0.026,
    powerH: 0.78,
    powerV: 0.78,
    uSegs: 14,
    vSegs: 10,
    inf: packInf,
  });

  // 7. Padded Contoured Leather Shoulder Harness Straps & Chest Sternum Strap with Clean Clearance Outside Coat
  for (const side of [-1, 1]) {
    const hPts = [];
    for (let i = 0; i <= 18; i++) {
      const t = i / 18;
      // Curves from upper pack back -> cleanly over trapezius/shoulder -> proud over front chest -> wraps outside side ribs to lower pack!
      let x: number, y: number, z: number;
      if (t < 0.36) {
        const u = t / 0.36;
        x = side * (0.118 + u * 0.036);
        y = 1.385 + Math.sin(u * Math.PI * 0.5) * 0.098;
        z = -0.158 + u * 0.215;
      } else if (t < 0.78) {
        const u = (t - 0.36) / 0.42;
        x = side * (0.154 - Math.sin(u * Math.PI * 0.6) * 0.014);
        y = 1.483 - u * 0.382;
        z = 0.057 + Math.sin(u * Math.PI * 0.82) * 0.132;
      } else {
        const u = (t - 0.78) / 0.22;
        x = side * (0.146 + Math.sin(u * Math.PI) * 0.052 + u * 0.034);
        y = 1.101 - u * 0.03;
        z = 0.128 - u * 0.325;
      }
      hPts.push({
        p: [x, y, z] as [number, number, number],
        rx: 0.022,
        rz: 0.0085,
        inf: getTorsoInfluence(y, z),
      });
    }
    leather.addLoftedCurve(hPts, 6, true, true, 5.0);
  }

  // Horizontal leather sternum strap + brass clip connecting both shoulder straps cleanly outside front chest
  const sternPts = [];
  for (let i = 0; i <= 8; i++) {
    const s = (i / 8 - 0.5) * 2;
    sternPts.push({
      p: [s * 0.144, 1.305, 0.194 - s * s * 0.016] as [number, number, number],
      rx: 0.008,
      rz: 0.014,
      inf: normInf(BONE.Spine2, 1),
    });
  }
  leather.addLoftedCurve(sternPts, 6, true, true, 1.5);
  bronze.addSculptedSuperEllipsoid({
    cx: 0,
    cy: 1.305,
    cz: 0.20,
    rx: 0.019,
    ry: 0.016,
    rz: 0.009,
    powerH: 0.45,
    powerV: 0.45,
    uSegs: 10,
    vSegs: 8,
    inf: normInf(BONE.Spine2, 1),
  });
}

/* -------------------------------------------------------------------------- */
/* MASTER SCULPT ENTRYPOINT                                                   */
/* -------------------------------------------------------------------------- */

export function buildAllAyyurMeshes(bones: BoneNodeDef[]): SkinnedPrimitiveData[] {
  const skinFace = new SculptBuilder('Ayyur_HeadFace', 'skinFace');
  const skinHands = new SculptBuilder('Ayyur_HandsFingers', 'skinHands');
  const eyes = new SculptBuilder('Ayyur_Eyes', 'eyes');
  const hair = new SculptBuilder('Ayyur_HairBeard', 'hair');
  const coat = new SculptBuilder('Ayyur_AtlasCoat', 'coat');
  const trim = new SculptBuilder('Ayyur_AmazighTrim', 'amazighTrim');
  const scarf = new SculptBuilder('Ayyur_MountainScarfBedroll', 'scarf');
  const leather = new SculptBuilder('Ayyur_LeatherGearBoots', 'leather');
  const canvas = new SculptBuilder('Ayyur_ExpeditionPack', 'canvas');
  const trousers = new SculptBuilder('Ayyur_SurvivalTrousers', 'trousers');
  const rubber = new SculptBuilder('Ayyur_BootOutsoles', 'rubber');
  const bronze = new SculptBuilder('Ayyur_BronzeHardware', 'bronze');

  sculptHeadAndFace(skinFace, eyes, hair);
  sculptMountainCoatAndOutfit(coat, trim, scarf, leather, bronze, skinHands, bones);
  sculptTrousersAndBoots(trousers, leather, rubber, bronze, bones);
  sculptExpeditionBackpack(canvas, leather, scarf, bronze, trim);

  return [
    skinFace,
    skinHands,
    eyes,
    hair,
    coat,
    trim,
    scarf,
    leather,
    canvas,
    trousers,
    rubber,
    bronze,
  ]
    .filter((b) => b.indices.length > 0)
    .map((b) => b.toPrimitive());
}
