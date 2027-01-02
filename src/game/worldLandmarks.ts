import * as THREE from 'three';
import {
  ColliderCircle,
  groundHeightAt,
} from './terrainMath';
import { WorldMaterialLibrary, createGlyphPlaqueTexture } from './materials';
import {
  ClimbLedge,
  SECRET_SHRINES,
  SUPPLY_CHESTS,
  TRAIL_BRAZIERS,
  WORLD_CLIMB_LEDGES,
} from './questSystem';
import { ShrineId } from './types';
import { WorldInteractable, WorldLightAnchor } from './worldBuilder';

export interface ShrineVisual {
  id: ShrineId;
  orb: THREE.Mesh;
  flame: THREE.Group;
  halo: THREE.Sprite;
  activated: boolean;
  x: number;
  z: number;
}

export interface LandmarkBeaconGlow {
  emissiveIntensity: number;
  haloOpacity: number;
  haloScale: number;
  pulseSpeed: number;
}

export interface WindBannerFlutter {
  rotZ: number;
  rotX: number;
  gustScale: number;
}

/**
 * Pure, NaN-safe helper that boosts shrine/landmark beacon glow across distance,
 * mountain fog, and night darkness so undiscovered shrines act as diegetic wayfinding beacons.
 */
export function computeLandmarkBeaconGlow(
  distanceRaw: number,
  weatherVisibilityRaw: number,
  nightFactorRaw: number,
  activated: boolean
): LandmarkBeaconGlow {
  const distance = Number.isFinite(distanceRaw) && distanceRaw >= 0 ? distanceRaw : 0;
  const visibility = Number.isFinite(weatherVisibilityRaw)
    ? Math.max(0.25, Math.min(1, weatherVisibilityRaw))
    : 1;
  const nightFactor = Number.isFinite(nightFactorRaw)
    ? Math.max(0, Math.min(1, nightFactorRaw))
    : 0;

  const fogBoost = 1 - visibility;
  const distFactor = Math.min(1, Math.max(0, (distance - 6) / 48));

  if (activated) {
    return {
      emissiveIntensity: Math.max(1.2, Math.min(2.8, 1.65 + fogBoost * 0.35 + nightFactor * 0.25)),
      haloOpacity: Math.min(0.88, 0.58 + fogBoost * 0.18 + nightFactor * 0.12),
      haloScale: 1.85 + distFactor * 0.45 + fogBoost * 0.3,
      pulseSpeed: 2.6 + nightFactor * 0.4,
    };
  }

  return {
    emissiveIntensity: Math.max(
      0.8,
      Math.min(3.2, 1.15 + distFactor * 0.65 + fogBoost * 0.7 + nightFactor * 0.45)
    ),
    haloOpacity: Math.min(0.92, 0.44 + distFactor * 0.22 + fogBoost * 0.24 + nightFactor * 0.14),
    haloScale: 1.45 + distFactor * 0.85 + fogBoost * 0.55,
    pulseSpeed: 1.9 + fogBoost * 0.85,
  };
}

/**
 * Pure, NaN-safe helper for wind-swept Amazigh woven banners.
 * Mountain gales accelerate flutter frequency, deepen sway amplitude, and add organic gust tension.
 */
export function computeWindBannerFlutter(
  windStrengthRaw: number,
  elapsedRaw: number,
  phaseRaw: number
): WindBannerFlutter {
  const wind = Number.isFinite(windStrengthRaw)
    ? Math.max(0, Math.min(2.5, windStrengthRaw))
    : 0.35;
  const elapsed = Number.isFinite(elapsedRaw) ? elapsedRaw : 0;
  const phase = Number.isFinite(phaseRaw) ? phaseRaw : 0;

  const gust = 0.5 + 0.5 * Math.sin(elapsed * 0.9 + phase * 1.7);
  const freq = 2.4 + wind * 1.45;
  const amp = (0.12 + wind * 0.19) * (0.78 + gust * 0.42);

  return {
    rotZ: Math.sin(elapsed * freq + phase) * amp,
    rotX: Math.cos(elapsed * (freq * 0.72) + phase * 1.3) * (amp * 0.52),
    gustScale: 1 + wind * 0.08 * gust,
  };
}

export interface BrazierFlameDynamics {
  scaleX: number;
  scaleY: number;
  scaleZ: number;
  leanX: number;
  leanZ: number;
  emberIntensity: number;
}

/**
 * Pure, NaN-safe helper for lit trail braziers under mountain wind and rain.
 * Gales tilt and stretch the flame; rain accelerates sizzle flicker and trims peak height
 * slightly while keeping safe-hearth embers reliably burning.
 */
export function computeBrazierFlameDynamics(
  windStrengthRaw: number,
  rainIntensityRaw: number,
  elapsedRaw: number,
  phaseRaw: number
): BrazierFlameDynamics {
  const wind = Number.isFinite(windStrengthRaw)
    ? Math.max(0, Math.min(2.5, windStrengthRaw))
    : 0.25;
  const rain = Number.isFinite(rainIntensityRaw)
    ? Math.max(0, Math.min(1, rainIntensityRaw))
    : 0;
  const elapsed = Number.isFinite(elapsedRaw) ? elapsedRaw : 0;
  const phase = Number.isFinite(phaseRaw) ? phaseRaw : 0;

  const flickerFreq = 10.5 + wind * 3.2 + rain * 4.5;
  const waveA = Math.sin(elapsed * flickerFreq + phase);
  const waveB = Math.cos(elapsed * (flickerFreq * 1.24) + phase * 1.3);

  const rainTrim = 1 - rain * 0.16;
  const scaleX = Math.max(0.68, (0.9 + waveA * (0.11 + wind * 0.04)) * (1 - rain * 0.06));
  const scaleY = Math.max(0.68, (0.94 + waveB * (0.15 + rain * 0.06) + wind * 0.08) * rainTrim);
  const scaleZ = Math.max(0.68, (0.9 - waveA * (0.09 + wind * 0.03)) * (1 - rain * 0.06));

  const leanZ = Math.max(-0.48, Math.min(0.48, wind * 0.18 + waveA * (0.04 + wind * 0.05)));
  const leanX = Math.max(-0.32, Math.min(0.32, waveB * (0.03 + wind * 0.06)));
  const emberIntensity = Math.max(0.72, Math.min(1.25, 1.0 + wind * 0.08 - rain * 0.14 + waveA * 0.05));

  return { scaleX, scaleY, scaleZ, leanX, leanZ, emberIntensity };
}

export interface BrazierVisual {
  id: string;
  flame: THREE.Group;
  lightAnchorIndex: number;
  lit: boolean;
  x: number;
  z: number;
}

export interface ChestVisual {
  id: string;
  lidPivot: THREE.Group;
  glint: THREE.Mesh;
  opened: boolean;
  openProgress: number;
}

export interface ClimbPlatform {
  id: string;
  x: number;
  z: number;
  radius: number;
  topY: number;
}

export interface WorldLandmarksResult {
  shrines: Map<ShrineId, ShrineVisual>;
  braziers: Map<string, BrazierVisual>;
  chests: Map<string, ChestVisual>;
  climbLedges: ClimbLedge[];
  climbPlatforms: ClimbPlatform[];
  windBanners: THREE.Mesh[];
  starField: THREE.Points;
  auroraVeil: THREE.Mesh;
  dispose: () => void;
}

export function buildWorldLandmarks(
  group: THREE.Group,
  mats: WorldMaterialLibrary,
  collidersCircle: ColliderCircle[],
  interactables: WorldInteractable[],
  lightAnchors: WorldLightAnchor[],
  buildVolumetricFlame: (mats: WorldMaterialLibrary, scale?: number) => THREE.Group
): WorldLandmarksResult {
  const shrines = new Map<ShrineId, ShrineVisual>();
  const braziers = new Map<string, BrazierVisual>();
  const chests = new Map<string, ChestVisual>();
  const climbPlatforms: ClimbPlatform[] = [];
  const windBanners: THREE.Mesh[] = [];

  // Resolved climb ledges with exact terrain-relative topY
  const climbLedges: ClimbLedge[] = WORLD_CLIMB_LEDGES.map((l) => {
    const baseY = groundHeightAt(l.baseX, l.baseZ);
    const topGroundY = groundHeightAt(l.topX, l.topZ);
    const topY = Math.max(baseY + l.platformHeight, topGroundY + l.platformHeight * 0.65);
    return { ...l, topY };
  });

  // =========================================================================
  // 1. CLIMBABLE STONE TERRACES & HANDHOLD MARKERS
  // =========================================================================
  const chalkMat = new THREE.MeshStandardMaterial({
    color: 0xe6d8be,
    emissive: 0xc29852,
    emissiveIntensity: 0.35,
    roughness: 0.85,
  });

  climbLedges.forEach((ledge) => {
    const topGround = groundHeightAt(ledge.topX, ledge.topZ);
    const deckH = Math.max(1.2, ledge.topY - topGround + 0.8);
    const platRadius = ledge.id === 'ledge_village_terrace' ? 3.2 : 3.8;

    const platGroup = new THREE.Group();
    platGroup.position.set(ledge.topX, ledge.topY - deckH * 0.5, ledge.topZ);

    // Sculpted octagonal stone terrace platform
    const masonry = new THREE.Mesh(
      new THREE.CylinderGeometry(platRadius, platRadius + 0.45, deckH, 8),
      mats.ancientStone
    );
    masonry.castShadow = true;
    masonry.receiveShadow = true;
    platGroup.add(masonry);

    // Carved coping rim around top edge
    const rim = new THREE.Mesh(
      new THREE.CylinderGeometry(platRadius + 0.14, platRadius + 0.1, 0.22, 8),
      mats.masonry
    );
    rim.position.y = deckH * 0.5 - 0.08;
    rim.receiveShadow = true;
    platGroup.add(rim);
    group.add(platGroup);

    // Subtle climbable handhold rungs / chalked stone ledges on the climb approach face
    const dirX = ledge.baseX - ledge.topX;
    const dirZ = ledge.baseZ - ledge.topZ;
    const len = Math.hypot(dirX, dirZ) || 1;
    const nx = dirX / len;
    const nz = dirZ / len;
    const faceYaw = Math.atan2(nx, nz);

    // Weathered Atlas cedar climbing cleats anchored by wrought-iron/bronze pitons
    const baseY = groundHeightAt(ledge.baseX, ledge.baseZ);
    const cleatTrimMat = new THREE.MeshStandardMaterial({
      color: 0xb9aa92,
      roughness: 0.92,
      metalness: 0.04,
    });
    for (let step = 0; step < 4; step++) {
      const t = (step + 0.5) / 4;
      const rungY = baseY + (ledge.topY - baseY) * t;
      const cleatGroup = new THREE.Group();
      cleatGroup.position.set(
        ledge.topX + nx * (platRadius + 0.04),
        rungY,
        ledge.topZ + nz * (platRadius + 0.04)
      );
      cleatGroup.rotation.y = faceYaw;

      const timber = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.09, 0.17), mats.cedarWood);
      timber.castShadow = true;
      timber.receiveShadow = true;
      cleatGroup.add(timber);

      // Subtle weathered chalk grip strip on top edge only
      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.02, 0.06), cleatTrimMat);
      grip.position.set(0, 0.052, 0.04);
      cleatGroup.add(grip);

      // Twin bronze piton brackets anchoring cleat to masonry
      for (const sx of [-0.28, 0.28]) {
        const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.13, 0.2), mats.bronze);
        bracket.position.set(sx, 0, -0.01);
        cleatGroup.add(bracket);
      }

      group.add(cleatGroup);
    }

    climbPlatforms.push({
      id: ledge.id,
      x: ledge.topX,
      z: ledge.topZ,
      radius: platRadius + 0.35,
      topY: ledge.topY,
    });
  });

  // =========================================================================
  // 2. THREE SECRET ANCIENT AMAZIGH SHRINES (Carved Obelisks + Archways)
  // =========================================================================
  const shrineGlyphChars = ['ⴰ', 'ⵎ', 'ⵔ'];
  SECRET_SHRINES.forEach((shrine, idx) => {
    const plat = climbPlatforms.find(
      (p) => Math.hypot(p.x - shrine.x, p.z - shrine.z) < 4.5
    );
    const sy = plat ? plat.topY : groundHeightAt(shrine.x, shrine.z);
    const sg = new THREE.Group();
    sg.position.set(shrine.x, sy, shrine.z);

    // Stepped circular altar plinth
    const basePlinth = new THREE.Mesh(
      new THREE.CylinderGeometry(1.55, 1.85, 0.42, 8),
      mats.ancientStone
    );
    basePlinth.position.y = 0.21;
    basePlinth.castShadow = true;
    basePlinth.receiveShadow = true;
    sg.add(basePlinth);

    // Twin Amazigh carved stone pillars + lintel archway behind the altar
    for (const side of [-1, 1]) {
      const pillar = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 3.3, 0.46),
        mats.ancientStone
      );
      pillar.position.set(side * 1.45, 1.65, -0.95);
      pillar.castShadow = true;
      pillar.receiveShadow = true;
      sg.add(pillar);

      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.24, 0.62), mats.bronze);
      cap.position.set(side * 1.45, 3.35, -0.95);
      sg.add(cap);
    }
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.42, 0.56), mats.ancientStone);
    lintel.position.set(0, 3.6, -0.95);
    lintel.castShadow = true;
    sg.add(lintel);

    // Tifinagh plaque mounted on archway center
    const plaqueTex = createGlyphPlaqueTexture(shrineGlyphChars[idx % shrineGlyphChars.length]);
    const plaqueMat = new THREE.MeshStandardMaterial({
      map: plaqueTex,
      roughness: 0.42,
      metalness: 0.55,
      emissive: 0x3b2610,
      emissiveIntensity: 0.65,
    });
    const plaque = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.76), plaqueMat);
    plaque.position.set(0, 3.6, -0.65);
    sg.add(plaque);

    // Central bronze offering bowl + floating crystal orb + dormant volumetric flame
    const bowl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.56, 0.34, 0.52, 8),
      mats.bronze
    );
    bowl.position.y = 0.68;
    bowl.castShadow = true;
    sg.add(bowl);

    const orbMat = mats.glowCyan.clone();
    orbMat.emissiveIntensity = 1.2;
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), orbMat);
    orb.position.y = 1.48;
    sg.add(orb);

    const flame = buildVolumetricFlame(mats, 0.85);
    flame.position.y = 0.92;
    flame.visible = false;
    sg.add(flame);

    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: mats.warmGlowTex,
        color: 0x76e0ff,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        opacity: 0.52,
      })
    );
    halo.position.y = 1.48;
    halo.scale.set(1.6, 1.6, 1);
    sg.add(halo);

    group.add(sg);

    // Solid shrine altar plinth & twin archway pillars (prevent walking through sacred masonry)
    collidersCircle.push(
      { id: `col_shrine_altar_${shrine.id}`, x: shrine.x, z: shrine.z, radius: 1.45 },
      { id: `col_shrine_pil_l_${shrine.id}`, x: shrine.x - 1.45, z: shrine.z - 0.95, radius: 0.42 },
      { id: `col_shrine_pil_r_${shrine.id}`, x: shrine.x + 1.45, z: shrine.z - 0.95, radius: 0.42 }
    );

    shrines.set(shrine.id, {
      id: shrine.id,
      orb,
      flame,
      halo,
      activated: false,
      x: shrine.x,
      z: shrine.z,
    });

    interactables.push({
      id: `interact_${shrine.id}`,
      x: shrine.x,
      y: sy + 1.4,
      z: shrine.z,
      radius: 3.6,
      kind: 'shrine',
      label: `إيقاظ مزار: ${shrine.name}`,
      sublabel: shrine.tifinagh,
      mesh: sg,
    });
  });

  // =========================================================================
  // 3. FIVE INTERACTIVE TRAIL BRAZIERS (Ignite for permanent warmth & light)
  // =========================================================================
  TRAIL_BRAZIERS.forEach((b) => {
    const by = groundHeightAt(b.x, b.z);
    const bg = new THREE.Group();
    bg.position.set(b.x, by, b.z);

    // Carved octagonal stone pedestal + wrought-iron fire bowl
    const ped = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.56, 0.86, 8),
      mats.ancientStone
    );
    ped.position.y = 0.43;
    ped.castShadow = true;
    ped.receiveShadow = true;

    const bowl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.62, 0.32, 0.4, 8),
      mats.wroughtIron
    );
    bowl.position.y = 1.02;
    bowl.castShadow = true;

    const coals = new THREE.Mesh(
      new THREE.CylinderGeometry(0.5, 0.46, 0.14, 8),
      mats.caveRock
    );
    coals.position.y = 1.18;

    const flame = buildVolumetricFlame(mats, 0.92);
    flame.position.y = 1.24;
    flame.visible = false;

    bg.add(ped, bowl, coals, flame);
    group.add(bg);
    collidersCircle.push({ id: `col_${b.id}`, x: b.x, z: b.z, radius: 0.62 });

    // Pre-register dormant light anchor (intensity 0 until player ignites it!)
    const lightAnchorIndex = lightAnchors.length;
    lightAnchors.push({
      x: b.x,
      y: by + 2.0,
      z: b.z,
      color: 0xff9a38,
      baseIntensity: 0,
      distance: 22,
      decay: 1.45,
      flickerAmp: 1.3,
    });

    braziers.set(b.id, {
      id: b.id,
      flame,
      lightAnchorIndex,
      lit: false,
      x: b.x,
      z: b.z,
    });

    interactables.push({
      id: b.id,
      x: b.x,
      y: by + 1.2,
      z: b.z,
      radius: 3.3,
      kind: 'brazier',
      label: `إشعال ${b.name}`,
      sublabel: 'مهمة جانبية · درب المواقد',
      mesh: bg,
    });
  });

  // =========================================================================
  // 4. FOUR INTERACTIVE HINGED SUPPLY CHESTS (Lid physically swings open!)
  // =========================================================================
  SUPPLY_CHESTS.forEach((chest) => {
    const plat = climbPlatforms.find(
      (p) => Math.hypot(p.x - chest.x, p.z - chest.z) < 4.0
    );
    const cy = plat ? plat.topY : groundHeightAt(chest.x, chest.z);
    const cg = new THREE.Group();
    cg.position.set(chest.x, cy, chest.z);

    // Chest base box + bronze corner bands
    const baseBox = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.46, 0.58), mats.cedarWood);
    baseBox.position.y = 0.23;
    baseBox.castShadow = true;
    baseBox.receiveShadow = true;
    cg.add(baseBox);

    for (const sx of [-0.42, 0.42]) {
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.48, 0.61), mats.bronze);
      band.position.set(sx, 0.24, 0);
      cg.add(band);
    }

    // Hinged lid pivot at rear top edge
    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, 0.46, -0.29);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.16, 0.6), mats.cedarWood);
    lid.position.set(0, 0.08, 0.29);
    lid.castShadow = true;
    const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.06), mats.bronze);
    clasp.position.set(0, 0.02, 0.6);
    lidPivot.add(lid, clasp);
    cg.add(lidPivot);

    const glint = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), mats.glowAmber);
    glint.position.set(0, 0.96, 0);
    cg.add(glint);

    group.add(cg);
    collidersCircle.push({ id: `col_${chest.id}`, x: chest.x, z: chest.z, radius: 0.58 });

    chests.set(chest.id, {
      id: chest.id,
      lidPivot,
      glint,
      opened: false,
      openProgress: 0,
    });

    interactables.push({
      id: chest.id,
      x: chest.x,
      y: cy + 0.7,
      z: chest.z,
      radius: 3.1,
      kind: 'chest',
      label: `فتح: ${chest.name}`,
      sublabel: 'إمدادات ومكونات تصنيع',
      mesh: cg,
    });
  });

  // =========================================================================
  // 5. AMAZIGH WOVEN TRAIL BANNERS & TIFINAGH STONE WAYSTONES
  // =========================================================================
  const bannerMat = new THREE.MeshStandardMaterial({
    color: 0x8f2e24,
    roughness: 0.88,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });
  const bannerGoldMat = new THREE.MeshStandardMaterial({
    color: 0xc99a54,
    roughness: 0.78,
    side: THREE.DoubleSide,
  });

  const bannerSpots: [number, number, number][] = [
    [-8, 25, 0.3],
    [8, 25, -0.3],
    [-26, 20, 0.8],
    [24, 20, -0.7],
    [-34, -18, 0.4],
    [34, -18, -0.5],
    [-5, -15, 0.0],
    [5, -15, 0.0],
  ];

  bannerSpots.forEach(([bx, bz, rotY], idx) => {
    const by = groundHeightAt(bx, bz);
    const bg = new THREE.Group();
    bg.position.set(bx, by, bz);
    bg.rotation.y = rotY;

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 3.8, 7), mats.cedarWood);
    pole.position.y = 1.9;
    pole.castShadow = true;

    const crossBar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.9, 6), mats.cedarWood);
    crossBar.rotation.z = Math.PI / 2;
    crossBar.position.set(0.4, 3.55, 0);

    const clothGeo = new THREE.PlaneGeometry(0.72, 1.55, 2, 5);
    clothGeo.translate(0, -0.77, 0);
    const cloth = new THREE.Mesh(clothGeo, idx % 2 === 0 ? bannerMat : bannerGoldMat);
    cloth.position.set(0.42, 3.52, 0);
    cloth.userData.phase = idx * 1.13;
    windBanners.push(cloth);

    bg.add(pole, crossBar, cloth);
    group.add(bg);
    collidersCircle.push({ id: `col_banner_${idx}`, x: bx, z: bz, radius: 0.26 });
  });

  // Stone trail waystones guiding players naturally along mountain roads
  const waystoneSpots: [number, number][] = [
    [-18, 22],
    [-30, 14],
    [18, 22],
    [32, 14],
    [-16, -6],
    [-30, -20],
    [18, -8],
    [30, -20],
  ];
  waystoneSpots.forEach(([wx, wz], i) => {
    const wy = groundHeightAt(wx, wz);
    const wg = new THREE.Group();
    wg.position.set(wx, wy, wz);
    wg.rotation.y = i * 0.9;
    const s1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55, 0), mats.rock);
    s1.scale.set(1.1, 0.65, 1.0);
    s1.position.y = 0.25;
    const s2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.38, 0), mats.ancientStone);
    s2.position.y = 0.72;
    const s3 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), mats.rock);
    s3.position.y = 1.1;
    wg.add(s1, s2, s3);
    group.add(wg);
    collidersCircle.push({ id: `col_waystone_${i}`, x: wx, z: wz, radius: 0.62 });
  });

  // =========================================================================
  // 6. ENVIRONMENTAL STORYTELLING VIGNETTE: ABANDONED EXPEDITION CAMP
  // =========================================================================
  const campX = -52;
  const campZ = 24;
  const campY = groundHeightAt(campX, campZ);
  const campGroup = new THREE.Group();
  campGroup.position.set(campX, campY, campZ);
  campGroup.rotation.y = 0.6;

  // Weathered canvas A-frame mountain expedition tent
  const tentMat = new THREE.MeshStandardMaterial({
    color: 0x6b5c49,
    roughness: 0.94,
    side: THREE.DoubleSide,
  });
  const tentGeo = new THREE.ConeGeometry(1.75, 2.0, 4);
  tentGeo.rotateY(Math.PI / 4);
  const tent = new THREE.Mesh(tentGeo, tentMat);
  tent.scale.set(1.2, 1.0, 1.55);
  tent.position.set(-1.5, 1.0, -0.8);
  tent.castShadow = true;
  tent.receiveShadow = true;
  campGroup.add(tent);

  // Cold stone campfire ring in front of tent
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18, 0), mats.rock);
    stone.position.set(Math.cos(a) * 0.65, 0.1, Math.sin(a) * 0.65);
    campGroup.add(stone);
  }
  group.add(campGroup);
  // Solid collider at exact world-rotated tent footprint + campfire ring
  const campCos = Math.cos(0.6);
  const campSin = Math.sin(0.6);
  const tentWorldX = campX + -1.5 * campCos + -0.8 * campSin;
  const tentWorldZ = campZ - -1.5 * campSin + -0.8 * campCos;
  collidersCircle.push(
    { id: 'col_abandoned_camp_tent', x: tentWorldX, z: tentWorldZ, radius: 1.85 },
    { id: 'col_abandoned_camp_ring', x: campX, z: campZ, radius: 0.72 }
  );

  // =========================================================================
  // 7. MIDDLE ATLAS NIGHT STARFIELD & SUBTLE ALPINE AURORA VEIL
  // =========================================================================
  const starCount = 420;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = ((i * 2.399963) % (Math.PI * 2));
    const phi = Math.acos(0.18 + ((i * 0.618033) % 1) * 0.8); // Upper hemisphere
    const r = 182;
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.cos(phi);
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0xe6f0ff,
    size: 1.35,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    fog: false,
  });
  const starField = new THREE.Points(starGeo, starMat);
  group.add(starField);

  // Subtle translucent emerald-amber aurora ribbon arched above northern snow peaks
  const auroraGeo = new THREE.CylinderGeometry(135, 148, 28, 32, 1, true, Math.PI * 0.68, Math.PI * 0.64);
  const auroraMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0.22 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        float wave = sin(vUv.x * 16.0 + uTime * 0.35) * 0.5 + 0.5;
        float shimmer = sin(vUv.x * 31.0 - uTime * 0.55) * 0.5 + 0.5;
        float edgeX = smoothstep(0.0, 0.22, vUv.x) * (1.0 - smoothstep(0.78, 1.0, vUv.x));
        float edgeY = smoothstep(0.0, 0.35, vUv.y) * (1.0 - smoothstep(0.58, 1.0, vUv.y));
        vec3 col = mix(vec3(0.24, 0.78, 0.72), vec3(0.95, 0.72, 0.38), shimmer * 0.45);
        gl_FragColor = vec4(col, edgeX * edgeY * (0.45 + 0.55 * wave) * uOpacity);
      }
    `,
  });
  const auroraVeil = new THREE.Mesh(auroraGeo, auroraMat);
  auroraVeil.position.set(0, 62, 0);
  group.add(auroraVeil);

  const dispose = () => {
    shrines.forEach((sv) => {
      sv.orbMat.dispose();
    });
    starGeo.dispose();
    starMat.dispose();
    auroraGeo.dispose();
    auroraMat.dispose();
    group.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        const m = mesh.material;
        if (m instanceof THREE.MeshStandardMaterial && m.map instanceof THREE.CanvasTexture) {
          m.map.dispose();
          m.dispose();
        }
      }
    });
  };

  return {
    shrines,
    braziers,
    chests,
    climbLedges,
    climbPlatforms,
    windBanners,
    starField,
    auroraVeil,
    dispose,
  };
}

export interface ShrineResonancePulse {
  emissiveBoost: number;
  haloScaleMult: number;
  bobAmplitude: number;
  spinSpeedMult: number;
}

/**
 * Pure, NaN-safe resonance evaluator for secret Atlas shrines.
 * Amplifies crystal glow, halo size, levitation bob, and spin as Ayyur nears a shrine
 * or scans with the Relic Detector.
 */
export function computeShrineResonancePulse(
  distanceRaw: number,
  discovered: boolean,
  detectorOn: boolean,
  elapsedRaw = 0
): ShrineResonancePulse {
  const dist = Number.isFinite(distanceRaw) ? Math.max(0, distanceRaw) : 999;
  const elapsed = Number.isFinite(elapsedRaw) ? elapsedRaw : 0;
  const range = detectorOn ? 32 : 18;

  if (dist >= range) {
    return {
      emissiveBoost: 0,
      haloScaleMult: 1.0,
      bobAmplitude: 0.12,
      spinSpeedMult: 1.0,
    };
  }

  const proximity = Math.max(0, Math.min(1, 1 - dist / range));
  const detectorWeight = detectorOn && !discovered ? 1.25 : detectorOn ? 1.05 : 0.85;
  const wave = 0.78 + 0.22 * Math.sin(elapsed * (discovered ? 3.2 : 5.4));
  const intensity = proximity * detectorWeight * wave;

  return {
    emissiveBoost: Number(Math.min(1.4, intensity * 1.12).toFixed(3)),
    haloScaleMult: Number(Math.min(1.42, 1.0 + intensity * 0.34).toFixed(3)),
    bobAmplitude: Number(Math.min(0.24, 0.12 + intensity * 0.095).toFixed(3)),
    spinSpeedMult: Number(Math.min(1.85, 1.0 + intensity * 0.68).toFixed(3)),
  };
}

/**
 * Pure, NaN-safe Atlas night aurora ribbon intensity scaler.
 */
export function computeAuroraNightIntensity(
  timeOfDayRaw: number,
  weatherVisibilityRaw: number,
  litBraziersRaw: number,
  elapsedRaw = 0
): number {
  const hour = Number.isFinite(timeOfDayRaw) ? ((timeOfDayRaw % 24) + 24) % 24 : 22;
  const vis = Number.isFinite(weatherVisibilityRaw) ? Math.max(0, Math.min(1, weatherVisibilityRaw)) : 0.8;
  const braziers = Number.isFinite(litBraziersRaw) ? Math.max(0, Math.min(10, Math.floor(litBraziersRaw))) : 0;
  const elapsed = Number.isFinite(elapsedRaw) ? elapsedRaw : 0;

  let nightWeight = 0;
  if (hour >= 21.2 || hour <= 4.0) {
    nightWeight = 1.0;
  } else if (hour > 20.0 && hour < 21.2) {
    nightWeight = (hour - 20.0) / 1.2;
  } else if (hour > 4.0 && hour < 5.0) {
    nightWeight = (5.0 - hour) / 1.0;
  }
  if (nightWeight <= 0.001 || vis <= 0.25) return 0;

  const clarity = Math.max(0, Math.min(1, (vis - 0.25) / 0.75));
  const brazierBonus = 1.0 + Math.min(5, braziers) * 0.14;
  const shimmer = 0.82 + 0.18 * Math.sin(elapsed * 0.95);
  return Number(Math.min(1.0, nightWeight * clarity * 0.56 * brazierBonus * shimmer).toFixed(3));
}


export interface InscriptionGlow {
  emissiveIntensity: number;
  pulseScale: number;
  active: boolean;
}

/**
 * Pure, NaN-safe evaluator for glowing carved Tifinagh inscriptions on obelisks and ancient ruins.
 * Awakens softly when Ayyur approaches with the lantern or Amazigh amulet, intensifying at night.
 */
export function computeInscriptionGlow(
  distanceToPlayerRaw: number,
  lanternOn: boolean,
  amuletEquipped: boolean,
  nightFactorRaw = 0.5,
  elapsedRaw = 0
): InscriptionGlow {
  if (!Number.isFinite(distanceToPlayerRaw) || distanceToPlayerRaw < 0) {
    return { emissiveIntensity: 0, pulseScale: 1, active: false };
  }
  const maxRange = amuletEquipped ? 20 : 14;
  if (distanceToPlayerRaw >= maxRange) {
    return { emissiveIntensity: 0, pulseScale: 1, active: false };
  }

  const night = Number.isFinite(nightFactorRaw) ? Math.max(0, Math.min(1, nightFactorRaw)) : 0.5;
  const elapsed = Number.isFinite(elapsedRaw) ? elapsedRaw : 0;

  const proximity = Math.max(0, Math.min(1, 1 - distanceToPlayerRaw / maxRange));
  const lanternMult = lanternOn ? 1.28 : 0.85;
  const amuletMult = amuletEquipped ? 1.45 : 1.0;
  const nightMult = 0.72 + night * 0.58;
  const pulse = 0.85 + 0.15 * Math.sin(elapsed * 2.8);

  const rawGlow = proximity * 0.85 * lanternMult * amuletMult * nightMult * pulse;
  const emissiveIntensity = Number(Math.max(0, Math.min(1.85, rawGlow)).toFixed(3));
  const pulseScale = Number((1.0 + Math.min(0.18, emissiveIntensity * 0.08)).toFixed(3));

  return {
    emissiveIntensity,
    pulseScale,
    active: emissiveIntensity > 0.02,
  };
}


export interface WaterfallMistProfile {
  opacityScale: number;
  spreadScale: number;
  sunlitGlint: number;
  driftSpeed: number;
}

/**
 * Pure, NaN-safe evaluator for the Atlas valley waterfall plunge-pool mist cloud.
 * Scales mist opacity, billowing spread, golden sunlit/moonlit glint, and upward drift
 * with mountain wind, rain runoff, and sky time-of-day.
 */
export function computeWaterfallMistDensity(
  windStrengthRaw: number,
  rainIntensityRaw: number,
  timeOfDayRaw: number
): WaterfallMistProfile {
  const wind = Number.isFinite(windStrengthRaw) ? Math.max(0, Math.min(2.0, windStrengthRaw)) : 0.35;
  const rain = Number.isFinite(rainIntensityRaw) ? Math.max(0, Math.min(1.0, rainIntensityRaw)) : 0;
  const hour = Number.isFinite(timeOfDayRaw) ? ((timeOfDayRaw % 24) + 24) % 24 : 12;

  const sunElev = Math.max(0, Math.sin(((hour - 6) / 24) * Math.PI * 2));
  const sunlitGlint = Number(Math.max(0.18, Math.min(1.0, 0.22 + sunElev * 0.78 - rain * 0.22)).toFixed(3));

  const opacityScale = Number(
    Math.max(0.55, Math.min(1.45, 0.78 + rain * 0.42 + Math.min(1.2, wind) * 0.2)).toFixed(3)
  );
  const spreadScale = Number(
    Math.max(0.85, Math.min(1.4, 0.94 + wind * 0.18 + rain * 0.12)).toFixed(3)
  );
  const driftSpeed = Number(
    Math.max(0.4, Math.min(1.15, 0.52 + wind * 0.22 + rain * 0.16)).toFixed(3)
  );

  return { opacityScale, spreadScale, sunlitGlint, driftSpeed };
}


export interface RuinsDustMoteProfile {
  driftSpeed: number;
  sparkleOpacity: number;
  buoyancyY: number;
  densityScale: number;
}

/**
 * Pure, NaN-safe volumetric dust-mote atmospheric evaluator for ancient Amazigh ruins,
 * Kasbah halls, and subterranean sanctuaries lit by sunbeams or Ayyur's lantern.
 */
export function computeRuinsDustMoteDrift(
  lightIntensityRaw: number,
  draftWindRaw: number,
  elapsedSecRaw = 0,
  isIndoorOrRuins = true
): RuinsDustMoteProfile {
  const light = Number.isFinite(lightIntensityRaw)
    ? Math.max(0, Math.min(1.5, lightIntensityRaw))
    : 0.5;
  const draft = Number.isFinite(draftWindRaw) ? Math.max(0, Math.min(2.0, draftWindRaw)) : 0.2;
  const elapsed = Number.isFinite(elapsedSecRaw) ? elapsedSecRaw : 0;

  if (!isIndoorOrRuins) {
    return {
      driftSpeed: 0.12,
      sparkleOpacity: 0.08,
      buoyancyY: 0.02,
      densityScale: 0.35,
    };
  }

  const shimmer = 0.5 + 0.5 * Math.sin(elapsed * 2.1 + light * 1.4);
  const driftSpeed = Number(Math.max(0.15, Math.min(1.25, 0.22 + draft * 0.42)).toFixed(3));
  const sparkleOpacity = Number(
    Math.max(0.12, Math.min(0.92, 0.18 + Math.min(1, light) * 0.58 + shimmer * 0.16)).toFixed(3)
  );
  const buoyancyY = Number(
    Math.max(-0.12, Math.min(0.24, 0.05 + Math.cos(elapsed * 1.3) * 0.08 + Math.min(1, light) * 0.07)).toFixed(3)
  );
  const densityScale = Number(
    Math.max(0.45, Math.min(1.4, 0.65 + Math.min(1, light) * 0.45 + Math.min(1, draft) * 0.22)).toFixed(3)
  );

  return {
    driftSpeed,
    sparkleOpacity,
    buoyancyY,
    densityScale,
  };
}


export interface KasbahTorchSyncProfile {
  isLit: boolean;
  warmIntensity: number;
  ignitionDelayHours: number;
  phaseLabel: 'نهار' | 'إشعال الغسق' | 'مشتعل ليلاً' | 'خفوت الفجر';
}

/**
 * Pure, NaN-safe staggered dusk-ignition wave orchestrator for Kasbah courtyard torches.
 * Lights village torches sequentially after 17:45, holds steady through the Atlas night,
 * and dims smoothly in a dawn wave around 06:00.
 */
export function computeKasbahTorchSync(
  timeOfDayRaw: number,
  torchIndexRaw: number,
  totalTorchesRaw = 8
): KasbahTorchSyncProfile {
  const hour = Number.isFinite(timeOfDayRaw) ? ((timeOfDayRaw % 24) + 24) % 24 : 12;
  const total = Number.isFinite(totalTorchesRaw)
    ? Math.max(1, Math.min(32, Math.floor(totalTorchesRaw)))
    : 8;
  const idx = Number.isFinite(torchIndexRaw)
    ? Math.max(0, Math.min(total - 1, Math.floor(torchIndexRaw)))
    : 0;

  const slot = total > 1 ? idx / (total - 1) : 0;
  const ignitionDelayHours = Number((slot * 0.45).toFixed(3));
  const duskStart = 17.75 + ignitionDelayHours;
  const duskFull = duskStart + 0.35;
  const dawnStart = 5.75 + ignitionDelayHours;
  const dawnOff = dawnStart + 0.35;

  if (hour >= duskFull || hour < dawnStart) {
    return {
      isLit: true,
      warmIntensity: 1.0,
      ignitionDelayHours,
      phaseLabel: 'مشتعل ليلاً',
    };
  }

  if (hour >= duskStart && hour < duskFull) {
    const t = (hour - duskStart) / 0.35;
    const warmIntensity = Number(Math.max(0.05, Math.min(1, t)).toFixed(3));
    return {
      isLit: true,
      warmIntensity,
      ignitionDelayHours,
      phaseLabel: 'إشعال الغسق',
    };
  }

  if (hour >= dawnStart && hour < dawnOff) {
    const t = 1 - (hour - dawnStart) / 0.35;
    const warmIntensity = Number(Math.max(0, Math.min(1, t)).toFixed(3));
    return {
      isLit: warmIntensity > 0.05,
      warmIntensity,
      ignitionDelayHours,
      phaseLabel: 'خفوت الفجر',
    };
  }

  return {
    isLit: false,
    warmIntensity: 0,
    ignitionDelayHours,
    phaseLabel: 'نهار',
  };
}


export interface LanternPostBeaconRangeProfile {
  visibleRangeMeters: number;
  haloRadiusMeters: number;
  glowStrength: number;
  isVisibleInFog: boolean;
}

/**
 * Pure, NaN-safe Kasbah trail lantern post beacon range & fog-scatter halo evaluator.
 * Expands warm volumetric halo scatter in thick Middle Atlas mist while scaling clear sight range.
 */
export function computeLanternPostBeaconRange(
  fogDensityRaw: number,
  darknessRaw: number,
  isLit = true
): LanternPostBeaconRangeProfile {
  if (!isLit) {
    return {
      visibleRangeMeters: 0,
      haloRadiusMeters: 0,
      glowStrength: 0,
      isVisibleInFog: false,
    };
  }

  const fog = Number.isFinite(fogDensityRaw) ? Math.max(0, Math.min(1, fogDensityRaw)) : 0;
  const darkness = Number.isFinite(darknessRaw) ? Math.max(0, Math.min(1, darknessRaw)) : 0.5;

  const baseRange = 54 + darkness * 31;
  const visibleRangeMeters = Number(
    Math.max(18, Math.min(85, baseRange * (1 - fog * 0.68))).toFixed(2)
  );
  const haloRadiusMeters = Number(
    Math.max(1.6, Math.min(6.2, 1.8 + fog * 3.1 + darkness * 1.3)).toFixed(2)
  );
  const glowStrength = Number(
    Math.max(0.25, Math.min(1.25, 0.35 + darkness * 0.65 + fog * 0.25)).toFixed(3)
  );

  return {
    visibleRangeMeters,
    haloRadiusMeters,
    glowStrength,
    isVisibleInFog: visibleRangeMeters >= 18,
  };
}
