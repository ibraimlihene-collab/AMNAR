import * as THREE from 'three';
import {
  ColliderBox,
  ColliderCircle,
  getBiomeAt,
  getWaterDepthAt,
  groundHeightAt,
  InteriorZone,
  SAFE_HEARTHS,
  WATER_LEVEL,
} from './terrainMath';
import { WorldMaterialLibrary, createGlyphPlaqueTexture } from './materials';
import { WORLD_CLUES } from './puzzleLogic';
import { StreamingLodController } from './streamingLod';
import { PuzzleId } from './types';
import { buildWorldLandmarks, WorldLandmarksResult } from './worldLandmarks';

export interface WorldInteractable {
  id: string;
  x: number;
  y: number;
  z: number;
  radius: number;
  kind:
    | 'npc'
    | 'clue'
    | 'puzzle'
    | 'hearth'
    | 'pickup'
    | 'door'
    | 'conduit'
    | 'shrine'
    | 'brazier'
    | 'chest'
    | 'climb';
  label: string;
  sublabel?: string;
  puzzleId?: PuzzleId;
  clueId?: string;
  npcId?: 'taslit' | 'aksel' | 'guardian' | 'idir';
  beaconIndex?: number;
  conduitIndex?: number;
  pickupItemId?: string;
  mesh?: THREE.Object3D;
  collected?: boolean;
}

export interface WorldLightAnchor {
  x: number;
  y: number;
  z: number;
  color: number;
  baseIntensity: number;
  distance: number;
  decay: number;
  flickerAmp: number;
}

export interface BuiltWorld {
  group: THREE.Group;
  collidersCircle: ColliderCircle[];
  collidersBox: ColliderBox[];
  interiorZones: InteriorZone[];
  streamingLod: StreamingLodController;
  interactables: WorldInteractable[];
  villageDoorMesh: THREE.Mesh;
  villageDoorCollider: ColliderBox;
  caveGateLeft: THREE.Mesh;
  caveGateRight: THREE.Mesh;
  caveGateCollider: ColliderBox;
  fogBeaconFlames: THREE.Object3D[];
  cityConduitCores: THREE.Mesh[];
  astrolabeRings: THREE.Object3D[];
  waterfallMesh: THREE.Mesh;
  riverMesh: THREE.Mesh;
  lakeBoat: THREE.Group;
  lakeFireflies: THREE.Points;
  lakeFireflyBasePositions: Float32Array;
  hearthFlames: THREE.Object3D[];
  lightAnchors: WorldLightAnchor[];
  ambientParticles: THREE.Points;
  particleBasePositions: Float32Array;
  emberLeafParticles: THREE.Points;
  emberBasePositions: Float32Array;
  clueMeshes: Map<string, THREE.Object3D>;
  mirrorHeads: THREE.Object3D[];
  skyDome: THREE.Mesh;
  mistSprites: THREE.Sprite[];
  waterfallSpraySprites: THREE.Sprite[];
  lodObjects: THREE.LOD[];
  scalableInstances: { mesh: THREE.InstancedMesh; maxCount: number }[];
  landmarks: WorldLandmarksResult;
  dispose: () => void;
}

/**
 * Generates an organic multi-faceted Middle Atlas granite boulder geometry
 * with sharp ridge planes and weathered crevices instead of a primitive dodecahedron.
 */
function createSculptedBoulderGeometry(radius: number, detail = 2, seed = 1.7): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(radius, detail);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const len = Math.hypot(x, y, z) || 1;
    const nx = x / len;
    const ny = y / len;
    const nz = z / len;
    // Layered craggy stone fracture planes + subtle horizontal sedimentary ledges
    const strata = Math.sin(ny * 6.5 + seed) * 0.08;
    const crag1 = Math.sin(nx * 3.4 + nz * 2.9 + seed) * Math.cos(ny * 3.1 - nx * 2.2) * 0.22;
    const crag2 = Math.cos(nx * 7.2 - ny * 5.8 + nz * 6.4) * 0.09;
    const flatBottom = ny < -0.35 ? 0.84 : 1.0;
    const disp = (1.0 + crag1 + crag2 + strata) * flatBottom;
    pos.setXYZ(i, x * disp, y * disp, z * disp);
  }
  geo.computeVertexNormals();
  return geo;
}

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Builds a volumetric layered campfire / brazier flame using crossed additive flame cards + radial glow halo.
 */
function buildVolumetricFlame(mats: WorldMaterialLibrary, scale = 1.0): THREE.Group {
  const fg = new THREE.Group();
  const planeMat = new THREE.MeshBasicMaterial({
    map: mats.fireBillboardTex,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const cardGeo = new THREE.PlaneGeometry(1.15 * scale, 1.65 * scale);
  cardGeo.translate(0, 0.72 * scale, 0);

  for (let i = 0; i < 3; i++) {
    const card = new THREE.Mesh(cardGeo, planeMat);
    card.rotation.y = (i / 3) * Math.PI;
    fg.add(card);
  }

  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: mats.warmGlowTex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0.75,
    })
  );
  halo.position.y = 0.65 * scale;
  halo.scale.set(2.4 * scale, 2.4 * scale, 1);
  fg.add(halo);

  return fg;
}

/**
 * Builds a hanging wrought-iron & cedar street lantern post with warm radial glow halo.
 */
function buildStreetLantern(x: number, z: number, rotY: number, mats: WorldMaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const y = groundHeightAt(x, z);
  g.position.set(x, y, z);
  g.rotation.y = rotY;

  const baseGeo = new THREE.CylinderGeometry(0.24, 0.34, 0.52, 4);
  baseGeo.rotateY(Math.PI / 4);
  const base = new THREE.Mesh(baseGeo, mats.masonry);
  base.position.y = 0.26;
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 3.4, 7), mats.cedarWood);
  post.position.y = 1.75;
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.1, 0.1), mats.cedarWood);
  arm.position.set(0.38, 3.25, 0);
  const brace = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.08, 0.08), mats.cedarWood);
  brace.position.set(0.24, 2.95, 0);
  brace.rotation.z = 0.7;

  const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.35, 5), mats.wroughtIron);
  chain.position.set(0.75, 3.05, 0);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.14, 6), mats.wroughtIron);
  cap.position.set(0.75, 2.86, 0);
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.09, 0.24, 6), mats.glowAmber);
  glass.position.set(0.75, 2.68, 0);

  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: mats.warmGlowTex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0.72,
    })
  );
  halo.position.set(0.75, 2.68, 0);
  halo.scale.set(2.1, 2.1, 1);

  g.add(base, post, arm, brace, chain, cap, glass, halo);
  return g;
}

type DoorSide = 'west' | 'east' | 'south' | 'north';
type HouseTheme = 'salon' | 'garrison' | 'apothecary' | 'weaver' | 'lanterns' | 'refuge' | 'shelter';

interface WalkInHouseConfig {
  id: string;
  name: string;
  hx: number;
  hz: number;
  w: number;
  h: number;
  d: number;
  doorSide: DoorSide;
  tallTower?: boolean;
  theme: HouseTheme;
}

/**
 * Builds a complete walk-in furnished Middle Atlas Kasbah house with:
 * - Open 2.4m cardinal doorway ('west' | 'east' | 'south' | 'north')
 * - Separate detailGroup (exterior), interiorGroup (furniture/plaster), and proxyGroup (distant/out-of-frustum LOD)
 * - Exact world-space transformed AABB wall & furniture colliders (impossible to walk through walls!)
 * - Registered InteriorZone for automatic Indoor Camera angle transition
 * - Registered StreamingLodNode for Rockstar-style Frustum + Distance LOD streaming
 */
function buildAccessibleKasbahInterior(
  cfg: WalkInHouseConfig,
  mats: WorldMaterialLibrary,
  collidersBox: ColliderBox[],
  interiorZones: InteriorZone[],
  lightAnchors: WorldLightAnchor[],
  streamingLod: StreamingLodController,
  isSoftwareGl: boolean,
  ownedMaterials?: THREE.Material[]
): THREE.Group {
  const { id, name, hx, hz, w, h, d, doorSide, tallTower = false, theme } = cfg;
  const g = new THREE.Group();
  const hy = groundHeightAt(hx, hz);
  g.position.set(hx, hy, hz);

  const rotY =
    doorSide === 'west'
      ? 0
      : doorSide === 'east'
        ? Math.PI
        : doorSide === 'south'
          ? Math.PI / 2
          : -Math.PI / 2;
  g.rotation.y = rotY;
  const cosR = Math.round(Math.cos(rotY));
  const sinR = Math.round(Math.sin(rotY));

  const detailGroup = new THREE.Group();
  const interiorGroup = new THREE.Group();
  const proxyGroup = new THREE.Group();
  proxyGroup.visible = false;
  g.add(detailGroup, interiorGroup, proxyGroup);

  const wallT = 0.42;
  const doorW = 2.4;
  const doorH = 2.85;
  const halfW = w * 0.5;
  const halfD = d * 0.5;
  const sideSegD = (d - doorW) * 0.5;

  // Helper to convert a local-space AABB [lx0..lx1] x [lz0..lz1] to exact world-space AABB
  const pushLocalCollider = (
    cid: string,
    lx0: number,
    lx1: number,
    lz0: number,
    lz1: number,
    height = h
  ) => {
    const corners: [number, number][] = [
      [lx0, lz0],
      [lx1, lz0],
      [lx0, lz1],
      [lx1, lz1],
    ];
    let minX = Infinity;
    let maxX = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;
    for (const [lx, lz] of corners) {
      const wx = hx + lx * cosR + lz * sinR;
      const wz = hz - lx * sinR + lz * cosR;
      if (wx < minX) minX = wx;
      if (wx > maxX) maxX = wx;
      if (wz < minZ) minZ = wz;
      if (wz > maxZ) maxZ = wz;
    }
    collidersBox.push({ id: cid, minX, maxX, minZ, maxZ, height });
  };

  // Distant / Out-of-Frustum lightweight proxy (single masonry box + optional tower)
  const proxyBody = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats.masonry);
  proxyBody.position.y = h * 0.5;
  proxyGroup.add(proxyBody);
  if (tallTower) {
    const pTower = new THREE.Mesh(new THREE.BoxGeometry(w * 0.45, h + 5.6, d * 0.45), mats.masonry);
    pTower.position.set(halfW * 0.55, (h + 5.6) * 0.5, -halfD * 0.45);
    proxyGroup.add(pTower);
  }

  // Stone foundation slab & raised flagstone interior floor
  const floor = new THREE.Mesh(new THREE.BoxGeometry(w + 0.35, 0.32, d + 0.35), mats.ancientStone);
  floor.position.set(0, -0.08, 0);
  floor.receiveShadow = true;
  detailGroup.add(floor);

  const addBox = (
    parent: THREE.Object3D,
    px: number,
    py: number,
    pz: number,
    sx: number,
    sy: number,
    sz: number,
    mat: THREE.Material,
    cast = !isSoftwareGl
  ) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat);
    m.position.set(px, py, pz);
    m.castShadow = cast;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  // Exterior masonry walls (East back, North, South, West-North jamb, West-South jamb, West header)
  addBox(detailGroup, halfW - wallT * 0.5, h * 0.5, 0, wallT, h, d, mats.masonry);
  addBox(detailGroup, 0, h * 0.5, -halfD + wallT * 0.5, w, h, wallT, mats.masonry);
  addBox(detailGroup, 0, h * 0.5, halfD - wallT * 0.5, w, h, wallT, mats.masonry);
  addBox(detailGroup, -halfW + wallT * 0.5, h * 0.5, -(doorW * 0.5 + sideSegD * 0.5), wallT, h, sideSegD, mats.masonry);
  addBox(detailGroup, -halfW + wallT * 0.5, h * 0.5, doorW * 0.5 + sideSegD * 0.5, wallT, h, sideSegD, mats.masonry);
  const headerH = h - doorH;
  addBox(detailGroup, -halfW + wallT * 0.5, doorH + headerH * 0.5, 0, wallT, headerH, doorW, mats.masonry);

  // Tapered corner buttresses & stepped merlons for rich architectural silhouette
  const buttressGeo = new THREE.CylinderGeometry(0.32, 0.48, h + 0.65, 4);
  buttressGeo.rotateY(Math.PI / 4);
  const merlonGeo = new THREE.ConeGeometry(0.3, 0.58, 4);
  merlonGeo.rotateY(Math.PI / 4);
  for (const mx of [-1, 1]) {
    for (const mz of [-1, 1]) {
      const b = new THREE.Mesh(buttressGeo, mats.masonry);
      b.position.set(mx * (halfW - 0.08), (h + 0.65) * 0.5, mz * (halfD - 0.08));
      b.castShadow = !isSoftwareGl;
      detailGroup.add(b);

      const m = new THREE.Mesh(merlonGeo, mats.ancientStone);
      m.position.set(mx * (halfW - 0.14), h + 0.92, mz * (halfD - 0.14));
      detailGroup.add(m);
    }
  }

  // Carved cedar doorway frame, threshold stone step & ajar cedar door leaf swung inward
  const step = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.22, doorW + 0.4), mats.ancientStone);
  step.position.set(-halfW - 0.25, 0.06, 0);
  const jambGeo = new THREE.BoxGeometry(0.56, doorH, 0.24);
  const jambN = new THREE.Mesh(jambGeo, mats.cedarWood);
  jambN.position.set(-halfW + wallT * 0.5, doorH * 0.5, -doorW * 0.5);
  const jambS = jambN.clone();
  jambS.position.z = doorW * 0.5;
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.28, doorW + 0.58), mats.cedarWood);
  lintel.position.set(-halfW + wallT * 0.5, doorH + 0.08, 0);
  // Cedar door leaf swung wide open inward against the inner north jamb (zero doorway obstruction)
  const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(1.12, doorH - 0.16, 0.11), mats.cedarWood);
  doorLeaf.position.set(-halfW + wallT + 0.62, (doorH - 0.16) * 0.5, -doorW * 0.5 + 0.1);
  doorLeaf.rotation.y = 0.08;
  detailGroup.add(step, jambN, jambS, lintel, doorLeaf);

  // Shuttered side windows with wrought-iron crossbars
  const winGlowMat = new THREE.MeshStandardMaterial({
    color: 0xd98c3e,
    emissive: 0xc26518,
    emissiveIntensity: 0.72,
    roughness: 0.4,
  });
  ownedMaterials?.push(winGlowMat);
  for (const wz of [-halfD * 0.56, halfD * 0.56]) {
    if (Math.abs(wz) < doorW * 0.5 + 0.5) continue;
    const wf = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.95, 0.85), mats.cedarWood);
    wf.position.set(-halfW - 0.02, h * 0.62, wz);
    const wp = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.68, 0.62), winGlowMat);
    wp.position.set(-halfW - 0.03, h * 0.62, wz);
    detailGroup.add(wf, wp);
  }

  // Exterior geometric Amazigh frieze band, flat cedar roof deck & overhanging timber rafters
  const frieze = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.5, d + 0.08), mats.frieze);
  frieze.position.y = h - 0.46;
  const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.24, 0.32, d + 0.24), mats.cedarWood);
  roof.position.y = h + 0.06;
  roof.castShadow = !isSoftwareGl;
  roof.receiveShadow = true;
  detailGroup.add(frieze, roof);

  const rafterGeo = new THREE.CylinderGeometry(0.08, 0.09, w + 0.76, 6);
  rafterGeo.rotateZ(Math.PI / 2);
  for (let r = 0; r < 5; r++) {
    const rz = -halfD + 0.85 + r * ((d - 1.7) / 4);
    const rafter = new THREE.Mesh(rafterGeo, mats.cedarBark);
    rafter.position.set(0, h - 0.14, rz);
    detailGroup.add(rafter);
  }

  // Optional tall battered Kasbah watchtower silhouette atop the Garrison house
  if (tallTower) {
    const tw = Math.min(w, d) * 0.52;
    const th = h + 6.2;
    const towerGeo = new THREE.CylinderGeometry(Math.SQRT1_2 * 0.84, Math.SQRT1_2 * 1.0, th, 4);
    towerGeo.rotateY(Math.PI / 4);
    towerGeo.scale(tw, 1, tw);
    const tower = new THREE.Mesh(towerGeo, mats.masonry);
    tower.position.set(halfW * 0.52, th * 0.5 + 0.1, -halfD * 0.42);
    tower.castShadow = !isSoftwareGl;
    detailGroup.add(tower);

    const towerFrieze = new THREE.Mesh(new THREE.BoxGeometry(tw * 0.9, 0.52, tw * 0.9), mats.frieze);
    towerFrieze.position.set(halfW * 0.52, th - 0.45, -halfD * 0.42);
    detailGroup.add(towerFrieze);

    const brazierBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.38, 0.42, 8), mats.wroughtIron);
    brazierBowl.position.set(halfW * 0.52, th + 0.32, -halfD * 0.42);
    const towerFlame = buildVolumetricFlame(mats, 0.95);
    towerFlame.position.set(halfW * 0.52, th + 0.42, -halfD * 0.42);
    detailGroup.add(brazierBowl, towerFlame);
  }

  // --- STREAMED FURNISHED INTERIOR GROUP ---
  const inW = w - wallT * 2 - 0.04;
  const inD = d - wallT * 2 - 0.04;
  const inH = h - 0.38;
  addBox(interiorGroup, halfW - wallT - 0.03, inH * 0.5 + 0.08, 0, 0.06, inH, inD, mats.interiorPlaster, false);
  addBox(interiorGroup, 0, inH * 0.5 + 0.08, -halfD + wallT + 0.03, inW, inH, 0.06, mats.interiorPlaster, false);
  addBox(interiorGroup, 0, inH * 0.5 + 0.08, halfD - wallT - 0.03, inW, inH, 0.06, mats.interiorPlaster, false);

  // Hand-woven Berber rug centered on floor
  const rugW = Math.min(3.2, inW * 0.58);
  const rugD = Math.min(2.4, inD * 0.52);
  const salonRug = new THREE.Mesh(new THREE.BoxGeometry(rugW, 0.03, rugD), mats.rugRed);
  salonRug.position.set(0.35, 0.095, 0);
  salonRug.receiveShadow = true;
  interiorGroup.add(salonRug);

  // Common clay pot geometry
  const potGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.06, 0),
      new THREE.Vector2(0.18, 0.18),
      new THREE.Vector2(0.16, 0.36),
      new THREE.Vector2(0.09, 0.46),
      new THREE.Vector2(0.12, 0.54),
    ],
    9
  );

  // Distinct interior furnishings per house theme (+ solid furniture colliders!)
  const tableX = 0.65;
  const tableZ = 0.15;
  if (theme === 'salon' || theme === 'refuge' || theme === 'shelter') {
    // Low carved cedar tea table + brass tea service + Berber cushions
    const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.68, 0.08, 12), mats.cedarWood);
    tableTop.position.set(tableX, 0.52, tableZ);
    interiorGroup.add(tableTop);
    for (let l = 0; l < 4; l++) {
      const a = (l / 4) * Math.PI * 2 + Math.PI / 4;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.038, 0.44, 6), mats.cedarWood);
      leg.position.set(tableX + Math.cos(a) * 0.45, 0.3, tableZ + Math.sin(a) * 0.45);
      interiorGroup.add(leg);
    }
    const brassTray = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.03, 12), mats.bronze);
    brassTray.position.set(tableX, 0.58, tableZ);
    const teapot = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), mats.bronze);
    teapot.position.set(tableX - 0.04, 0.71, tableZ - 0.02);
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.032, 0.11, 8), mats.glowAmber);
    glass.position.set(tableX + 0.18, 0.65, tableZ + 0.08);
    interiorGroup.add(brassTray, teapot, glass);

    const cushionGeo = new THREE.BoxGeometry(0.84, 0.22, 0.66);
    const c1 = new THREE.Mesh(cushionGeo, mats.cushionFabric);
    c1.position.set(halfW - 1.35, 0.21, -0.72);
    const c2 = new THREE.Mesh(cushionGeo, mats.cushionFabric);
    c2.position.set(halfW - 1.35, 0.21, 0.72);
    interiorGroup.add(c1, c2);
    pushLocalCollider(`${id}_table`, tableX - 0.75, tableX + 0.75, tableZ - 0.75, tableZ + 0.75, 0.8);
  } else if (theme === 'apothecary' || theme === 'lanterns') {
    // Tall cedar workshop bench with bronze lanterns / herb jars along back wall
    const bench = addBox(interiorGroup, halfW - wallT - 0.68, 0.52, 0, 0.88, 0.92, inD * 0.58, mats.cedarWood, false);
    bench.castShadow = false;
    for (let j = -1; j <= 1; j++) {
      const prop =
        theme === 'lanterns'
          ? new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.34, 6), mats.glowAmber)
          : new THREE.Mesh(potGeo, mats.masonry);
      prop.position.set(halfW - wallT - 0.68, 1.0 + (theme === 'lanterns' ? 0.18 : 0), j * 0.85);
      interiorGroup.add(prop);
    }
    pushLocalCollider(
      `${id}_bench`,
      halfW - wallT - 1.15,
      halfW - wallT - 0.2,
      -inD * 0.3,
      inD * 0.3,
      1.1
    );
  } else if (theme === 'garrison') {
    // Watchtower map table + iron brazier + storage chests
    addBox(interiorGroup, 0.6, 0.48, 0, 1.35, 0.88, 1.1, mats.cedarWood, false);
    const mapScroll = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.03, 0.72), mats.interiorPlaster);
    mapScroll.position.set(0.6, 0.94, 0);
    const chest = addBox(interiorGroup, halfW - wallT - 0.65, 0.38, -halfD + wallT + 0.8, 0.82, 0.68, 1.1, mats.cedarBark, false);
    interiorGroup.add(mapScroll, chest);
    pushLocalCollider(`${id}_maptable`, -0.1, 1.32, -0.58, 0.58, 1.0);
  } else if (theme === 'weaver') {
    // Traditional wooden Amazigh vertical carpet loom + woven tapestry + wool baskets
    const loomFrameL = addBox(interiorGroup, halfW - wallT - 0.62, 1.25, -0.95, 0.14, 2.35, 0.14, mats.cedarWood, false);
    const loomFrameR = addBox(interiorGroup, halfW - wallT - 0.62, 1.25, 0.95, 0.14, 2.35, 0.14, mats.cedarWood, false);
    const loomTop = addBox(interiorGroup, halfW - wallT - 0.62, 2.38, 0, 0.16, 0.14, 2.08, mats.cedarWood, false);
    const tapestry = addBox(interiorGroup, halfW - wallT - 0.62, 1.25, 0, 0.05, 1.85, 1.72, mats.cushionFabric, false);
    interiorGroup.add(loomFrameL, loomFrameR, loomTop, tapestry);
    pushLocalCollider(`${id}_loom`, halfW - wallT - 0.95, halfW - wallT - 0.25, -1.1, 1.1, 1.4);
  }

  // Cedar wall shelf along North interior wall with clay amphoras
  addBox(interiorGroup, 0.35, 0.98, -halfD + wallT + 0.34, Math.min(2.0, inW * 0.45), 1.82, 0.46, mats.cedarWood, false);
  const pot1 = new THREE.Mesh(potGeo, mats.masonry);
  pot1.position.set(-0.2, 1.9, -halfD + wallT + 0.34);
  const pot2 = new THREE.Mesh(potGeo, mats.masonry);
  pot2.scale.setScalar(0.82);
  pot2.position.set(0.85, 1.9, -halfD + wallT + 0.34);
  interiorGroup.add(pot1, pot2);
  pushLocalCollider(`${id}_shelf`, -0.7, 1.4, -halfD + wallT, -halfD + wallT + 0.65, 1.4);

  // Glowing wrought-iron wall oil sconce illuminating the warm interior
  const sconceBracket = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 0.28), mats.wroughtIron);
  sconceBracket.position.set(halfW - wallT - 0.14, 2.35, -0.35);
  const sconceBulb = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), mats.glowAmber);
  sconceBulb.position.set(halfW - wallT - 0.26, 2.52, -0.35);
  const sconceHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: mats.warmGlowTex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0.78,
    })
  );
  sconceHalo.position.set(halfW - wallT - 0.28, 2.55, -0.35);
  sconceHalo.scale.set(1.65, 1.65, 1);
  interiorGroup.add(sconceBracket, sconceBulb, sconceHalo);

  // Warm interior oil sconce anchor (pooled dynamically to active PointLight when nearby)
  lightAnchors.push({
    x: hx + 0.5 * cosR,
    y: hy + 2.45,
    z: hz - 0.5 * sinR,
    color: 0xff9436,
    baseIntensity: 3.9,
    distance: 12.5,
    decay: 1.55,
    flickerAmp: 0.35,
  });

  // 5 precise per-wall world-space AABB colliders leaving the 2.4m doorway 100% open to walk through!
  pushLocalCollider(`${id}_back`, halfW - wallT - 0.1, halfW + 0.1, -halfD, halfD, h);
  pushLocalCollider(`${id}_side_n`, -halfW, halfW, -halfD - 0.1, -halfD + wallT + 0.1, h);
  pushLocalCollider(`${id}_side_s`, -halfW, halfW, halfD - wallT - 0.1, halfD + 0.1, h);
  pushLocalCollider(`${id}_front_n`, -halfW - 0.1, -halfW + wallT + 0.1, -halfD, -doorW * 0.5, h);
  pushLocalCollider(`${id}_front_s`, -halfW - 0.1, -halfW + wallT + 0.1, doorW * 0.5, halfD, h);

  // Compute exact world-space InteriorZone for automatic Indoor Camera angle transition
  const izHalfX = doorSide === 'west' || doorSide === 'east' ? halfW - wallT * 0.4 : halfD - wallT * 0.4;
  const izHalfZ = doorSide === 'west' || doorSide === 'east' ? halfD - wallT * 0.4 : halfW - wallT * 0.4;
  interiorZones.push({
    id,
    name,
    minX: hx - izHalfX,
    maxX: hx + izHalfX,
    minZ: hz - izHalfZ,
    maxZ: hz + izHalfZ,
    floorY: hy,
    ceilingY: hy + h - 0.25,
  });

  // Register in Rockstar-style Frustum + Distance Hierarchical Streaming LOD Controller
  streamingLod.register({
    id,
    center: new THREE.Vector3(hx, hy + h * 0.5, hz),
    boundingRadius: Math.hypot(halfW, halfD, h * 0.5) + (tallTower ? 4.5 : 1.0),
    detailGroup,
    proxyGroup,
    interiorGroup,
    interiorZoneId: id,
    nearDist: 34,
    farDist: 105,
    interiorDist: 10,
  });

  return g;
}

export function buildConnectedWorld(
  mats: WorldMaterialLibrary,
  isSoftwareGl: boolean
): BuiltWorld {
  const group = new THREE.Group();
  const collidersCircle: ColliderCircle[] = [];
  const collidersBox: ColliderBox[] = [];
  const interiorZones: InteriorZone[] = [];
  const streamingLod = new StreamingLodController();
  const interactables: WorldInteractable[] = [];
  const hearthFlames: THREE.Object3D[] = [];
  const lightAnchors: WorldLightAnchor[] = [];
  const mistSprites: THREE.Sprite[] = [];
  const waterfallSpraySprites: THREE.Sprite[] = [];
  const lodObjects: THREE.LOD[] = [];
  const ownedMaterials: THREE.Material[] = [];
  const clueMeshes = new Map<string, THREE.Object3D>();
  const rand = seededRand(202604);

  // =========================================================================
  // 0. ATMOSPHERIC MOONLIT SKY DOME & CRAGGY SNOW-DUSTED ATLAS MOUNTAIN RING
  // =========================================================================
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(265, 32, 20), mats.skyDomeMat);
  group.add(skyDome);

  // Sweeping craggy Middle Atlas mountain massifs with moonlit snow-dusted ridges
  const buildCraggyPeakGeometry = (seedPhase: number) => {
    const geo = new THREE.ConeGeometry(48, 46, 18, 8);
    const p = geo.attributes.position as THREE.BufferAttribute;
    const vColors = new Float32Array(p.count * 3);
    const c = new THREE.Color();
    const baseSlate = new THREE.Color(0x16202c);
    const midGranite = new THREE.Color(0x314257);
    const snowCap = new THREE.Color(0xc4d9ec);

    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const y = p.getY(i);
      const z = p.getZ(i);
      const hNorm = Math.max(0, Math.min(1, (y + 23) / 46));
      const ang = Math.atan2(z, x);

      // Broad asymmetric alpine massif ridges & sculpted saddles (eliminates pointy cones)
      const ridge =
        1.0 +
        0.26 * Math.sin(ang * 2 + seedPhase) +
        0.18 * Math.cos(ang * 4 - hNorm * 2.8 + seedPhase * 1.4) +
        0.09 * Math.sin(ang * 7 + y * 0.22);
      const shoulder = hNorm > 0.15 && hNorm < 0.85 ? 1.0 + 0.22 * Math.sin(hNorm * Math.PI * 1.5 + ang * 2) : 1.0;
      const apexFlatten = hNorm > 0.84 ? 1.0 - (hNorm - 0.84) * 1.15 : 1.0;
      const nx = x * ridge * shoulder;
      const nz = z * ridge * shoulder;
      const ny = y * apexFlatten + Math.sin(ang * 3 + seedPhase) * (1 - hNorm) * 2.4;
      p.setXYZ(i, nx, ny, nz);

      // Moonlight snow dusting across upper ridges & crevices
      const snowLine = 0.5 + 0.14 * Math.sin(ang * 4 + seedPhase) + 0.06 * Math.cos(ang * 9);
      if (hNorm > snowLine) {
        const sFactor = Math.min(1, (hNorm - snowLine) / 0.26);
        c.copy(midGranite).lerp(snowCap, sFactor * 0.92);
      } else {
        c.copy(baseSlate).lerp(midGranite, Math.min(1, hNorm / snowLine));
      }
      vColors[i * 3] = c.r;
      vColors[i * 3 + 1] = c.g;
      vColors[i * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(vColors, 3));
    geo.computeVertexNormals();
    return geo;
  };

  const ridgePeakMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.92,
    metalness: 0.04,
    emissive: new THREE.Color(0x1b2838),
    emissiveIntensity: 0.35,
    envMapIntensity: 0.22,
  });
  const peakVariants = [
    buildCraggyPeakGeometry(0.4),
    buildCraggyPeakGeometry(2.1),
    buildCraggyPeakGeometry(4.3),
  ];
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const dist = 158 + (i % 3) * 18;
    const px = Math.cos(a) * dist;
    const pz = Math.sin(a) * dist;
    const peak = new THREE.Mesh(peakVariants[i % peakVariants.length], ridgePeakMat);
    const hScale = 0.65 + ((i * 37) % 100) / 100 * 0.72;
    peak.scale.set(1.25 + (i % 3) * 0.32, hScale, 1.12 + ((i + 1) % 3) * 0.28);
    peak.position.set(px, 14 * hScale - 6, pz);
    peak.rotation.y = i * 0.95;
    group.add(peak);
  }

  // =========================================================================
  // 1. CONTINUOUS MIDDLE ATLAS TERRAIN MESH (320m x 320m, vertex-colored biomes)
  // =========================================================================
  const terrainSize = 320;
  const segs = 168;
  const terrainGeo = new THREE.PlaneGeometry(terrainSize, terrainSize, segs, segs);
  terrainGeo.rotateX(-Math.PI / 2);

  const posAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(posAttr.count * 3);
  const col = new THREE.Color();

  const smoothstepVal = (edge0: number, edge1: number, x: number) => {
    const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
    return t * t * (3 - 2 * t);
  };
  const segDist = (px: number, pz: number, ax: number, az: number, bx: number, bz: number) => {
    const vx0 = bx - ax;
    const vz0 = bz - az;
    const lenSq = vx0 * vx0 + vz0 * vz0 || 1;
    const t = Math.max(0, Math.min(1, ((px - ax) * vx0 + (pz - az) * vz0) / lenSq));
    return Math.hypot(px - (ax + vx0 * t), pz - (az + vz0 * t));
  };
  const atlasRoadSegments: [number, number, number, number][] = [
    [0, 54, 0, 14],        // Tizi n'Ighrem main village avenue
    [0, 32, -26, 22],      // Village west road -> Cedar Forest
    [-26, 22, -48, 22],    // Cedar Forest trail -> Aksel camp
    [0, 30, 26, 18],       // Village east road -> Waterfall Valley
    [26, 18, 41, 14],      // Valley approach -> Stone Arch Bridge
    [0, 14, -14, -18],     // North road -> Snow Mountains pass
    [-14, -18, -36, -38],  // Snow Mountain switchback -> Shelter
    [0, 14, 18, -16],      // Northeast road -> Mist Region
    [18, -16, 0, -54],     // Fog Pass -> Underground Cave Gate
  ];
  const tmpCol = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vz = posAttr.getZ(i);
    const vy = groundHeightAt(vx, vz);
    posAttr.setY(i, vy);

    // Multi-frequency organic ground variation & slope calculation
    const hx = groundHeightAt(vx + 1.4, vz);
    const hz = groundHeightAt(vx, vz + 1.4);
    const slope = Math.hypot(hx - vy, hz - vy) / 1.4;
    const macroNoise =
      Math.sin(vx * 0.065 + vz * 0.055) * 0.55 + Math.cos(vx * 0.13 - vz * 0.11) * 0.45;
    const microNoise =
      Math.sin(vx * 0.24 + vz * 0.19) * 0.5 + Math.cos(vx * 0.47 - vz * 0.37) * 0.5;
    const depth = getWaterDepthAt(vx, vz);

    // Smooth regional weights (eliminates harsh rectangular biome seams!)
    const snowW = smoothstepVal(-8, -28, vx) * smoothstepVal(-6, -26, vz);
    const cedarW = smoothstepVal(-10, -28, vx) * smoothstepVal(-12, 8, vz);
    const valleyW = smoothstepVal(14, 30, vx) * smoothstepVal(-18, 4, vz);
    const fogW = smoothstepVal(8, 26, vx) * smoothstepVal(-4, -24, vz);
    const caveW = smoothstepVal(-42, -62, vz);

    // Base Middle Atlas village earth: warm packed terracotta & olive-sage meadow grass
    const turfMix = smoothstepVal(-0.2, 0.55, macroNoise + microNoise * 0.35);
    col.setHex(0x8a7459).lerp(tmpCol.setHex(0x636e4b), turfMix * 0.72);

    // Blend Cedar Forest: deep pine-needle humus & velvety alpine moss
    if (cedarW > 0.005) {
      tmpCol.setHex(macroNoise > 0.1 ? 0x455c39 : 0x5c4c39);
      col.lerp(tmpCol, cedarW * 0.92);
    }
    // Blend Waterfall Valley: lush emerald meadow grass
    if (valleyW > 0.005) {
      tmpCol.setHex(macroNoise > 0 ? 0x4d6e43 : 0x61764d);
      col.lerp(tmpCol, valleyW * 0.9);
    }
    // Blend Mist / Fog Region: cool highland heather & misty slate moss
    if (fogW > 0.005) {
      tmpCol.setHex(macroNoise > 0 ? 0x4c5d5c : 0x5b645c);
      col.lerp(tmpCol, fogW * 0.88);
    }
    // Blend Underground Caves & Ancient City approach: weathered basalt & stone
    if (caveW > 0.005) {
      tmpCol.setHex(slope > 0.3 ? 0x353c48 : 0x474f5c);
      col.lerp(tmpCol, caveW * 0.92);
    }

    // Interconnecting packed Middle Atlas ochre/limestone footpaths & village courtyard
    let minRoadDist = 999;
    for (let r = 0; r < atlasRoadSegments.length; r++) {
      const s = atlasRoadSegments[r];
      const d = segDist(vx, vz, s[0], s[1], s[2], s[3]);
      if (d < minRoadDist) minRoadDist = d;
    }
    const villagePlaza = smoothstepVal(14.5, 8.5, Math.hypot(vx, vz - 32));
    const roadMask = Math.max(
      smoothstepVal(3.4, 1.35, minRoadDist) * (1 - smoothstepVal(0.32, 0.52, slope)),
      villagePlaza * 0.72
    );
    if (roadMask > 0.01 && depth <= 0.02) {
      tmpCol.setHex(microNoise > 0.15 ? 0x9c8669 : 0x8d775b);
      col.lerp(tmpCol, roadMask * 0.86);
    }

    // Snow Mountains & high outer peaks ONLY (keeps Waterfall Valley hill lush & rocky!)
    const highSnowW = Math.max(snowW, smoothstepVal(12.8, 16.5, vy));
    if (highSnowW > 0.005) {
      if (slope > 0.4) {
        tmpCol.setHex(0x5c6876);
      } else {
        tmpCol.setHex(vy > 5.4 ? 0xe5eff8 : 0xb2c3d4);
      }
      col.lerp(tmpCol, highSnowW);
    }

    // Shoreline pebbles & submerged crystal-clear alpine lakebed
    if (vx > 24 && vz > -14 && vz < 48 && depth > 0.0) {
      const shallowT = Math.min(1, depth / 2.2);
      col.setHex(0x969f90).lerp(tmpCol.setHex(0x1f4752), shallowT);
    } else if (vx > 25 && vz > -14 && vz < 48 && vy < WATER_LEVEL + 0.65) {
      const shoreT = smoothstepVal(WATER_LEVEL + 0.65, WATER_LEVEL - 0.05, vy);
      col.lerp(tmpCol.setHex(microNoise > 0 ? 0x968b74 : 0x827b66), shoreT * 0.75);
    }

    // Subtle natural relief shading (no muddy darkening)
    col.offsetHSL(0, 0.015, microNoise * 0.024 - Math.min(0.08, slope * 0.06));
    colors[i * 3] = col.r;
    colors[i * 3 + 1] = col.g;
    colors[i * 3 + 2] = col.b;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const terrainMesh = new THREE.Mesh(terrainGeo, mats.terrain);
  terrainMesh.receiveShadow = true;
  group.add(terrainMesh);

  // Flagstone cobblestones leading through Tizi n'Ighrem village entrance & courtyard
  const cobbleGeo = new THREE.CylinderGeometry(0.68, 0.76, 0.08, 7);
  const cobblePositions: [number, number][] = [];
  for (let z = 49; z >= 25; z -= 2.1) {
    cobblePositions.push([-0.8 + (rand() - 0.5) * 0.5, z]);
    cobblePositions.push([0.9 + (rand() - 0.5) * 0.5, z - 0.9]);
  }
  const instCobbles = new THREE.InstancedMesh(cobbleGeo, mats.ancientStone, cobblePositions.length);
  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();
  cobblePositions.forEach(([cx, cz], idx) => {
    const cy = groundHeightAt(cx, cz);
    dummy.position.set(cx, cy + 0.02, cz);
    dummy.rotation.set(0, rand() * Math.PI, 0);
    dummy.scale.set(0.85 + rand() * 0.45, 1, 0.75 + rand() * 0.45);
    dummy.updateMatrix();
    instCobbles.setMatrixAt(idx, dummy.matrix);
  });
  instCobbles.instanceMatrix.needsUpdate = true;
  instCobbles.receiveShadow = true;
  instCobbles.computeBoundingSphere();
  group.add(instCobbles);

  // =========================================================================
  // 2. SAFE HEARTHS (Stacked Dark Fieldstones + Volumetric Fire + Warm PointLight)
  // =========================================================================
  const hearthStoneGeo = new THREE.DodecahedronGeometry(0.32, 0);
  const emberGeo = new THREE.CylinderGeometry(0.84, 0.94, 0.14, 12);
  const emberMat = new THREE.MeshStandardMaterial({
    color: 0x2b1008,
    emissive: 0xe64d10,
    emissiveIntensity: 1.9,
    roughness: 0.9,
  });
  const logGeo = new THREE.CylinderGeometry(0.11, 0.13, 1.48, 7);

  SAFE_HEARTHS.forEach((h, idx) => {
    const hy = groundHeightAt(h.x, h.z);
    const hg = new THREE.Group();
    hg.position.set(h.x, hy, h.z);

    for (let s = 0; s < 11; s++) {
      const a = (s / 11) * Math.PI * 2;
      const st = new THREE.Mesh(hearthStoneGeo, mats.caveRock);
      st.position.set(Math.cos(a) * 1.08, 0.18, Math.sin(a) * 1.08);
      st.scale.set(1.0 + (s % 3) * 0.15, 0.72, 0.95);
      st.rotation.set(s * 0.5, a, s * 0.3);
      hg.add(st);
    }

    const embers = new THREE.Mesh(emberGeo, emberMat);
    embers.position.y = 0.08;
    hg.add(embers);

    for (let l = 0; l < 4; l++) {
      const log = new THREE.Mesh(logGeo, mats.cedarBark);
      log.position.y = 0.24;
      log.rotation.z = Math.PI / 2 - 0.22;
      log.rotation.y = (l / 4) * Math.PI;
      hg.add(log);
    }

    const flame = buildVolumetricFlame(mats, 1.15);
    flame.position.y = 0.12;
    hg.add(flame);
    hearthFlames.push(flame);

    lightAnchors.push({
      x: h.x,
      y: hy + 1.85,
      z: h.z,
      color: 0xff8429,
      baseIntensity: 9.5,
      distance: 26,
      decay: 1.45,
      flickerAmp: 1.15,
    });

    group.add(hg);
    collidersCircle.push({ id: `col_${h.id}`, x: h.x, z: h.z, radius: 1.3 });
    interactables.push({
      id: h.id,
      x: h.x,
      y: hy + 1.0,
      z: h.z,
      radius: 3.6,
      kind: 'hearth',
      label: `الاستراحة والحفظ عند ${h.name}`,
      sublabel: idx === 0 ? 'منطقة آمنة · تستعيد الصحة والدفء' : 'نقطة حفظ · تحفظ التقدم وتدفع البرد',
    });
  });

  // =========================================================================
  // 3. REGION A: ABANDONED MOUNTAIN VILLAGE (Tizi n'Ighrem) — ALL 6 HOUSES WALK-IN!
  // =========================================================================
  const villageWalkInHouses: WalkInHouseConfig[] = [
    {
      id: 'kasbah_watchtower',
      name: 'برج الحراسة القديم',
      hx: -10.5,
      hz: 20.5,
      w: 7.4,
      h: 5.4,
      d: 6.4,
      doorSide: 'south',
      tallTower: true,
      theme: 'garrison',
    },
    {
      id: 'kasbah_apothecary',
      name: 'دار العطار الجبلي',
      hx: 15.6,
      hz: 20.8,
      w: 6.8,
      h: 4.9,
      d: 6.0,
      doorSide: 'south',
      theme: 'apothecary',
    },
    {
      id: 'kasbah_weaver',
      name: 'دار النسيج الأمازيغي',
      hx: -13.5,
      hz: 35.0,
      w: 7.0,
      h: 4.8,
      d: 6.2,
      doorSide: 'east',
      theme: 'weaver',
    },
    {
      id: 'kasbah_elder',
      name: 'مجلس شيخة القرية تسليت',
      hx: 13.4,
      hz: 35.6,
      w: 7.2,
      h: 4.9,
      d: 6.4,
      doorSide: 'west',
      theme: 'salon',
    },
    {
      id: 'kasbah_lanterns',
      name: 'ورشة صانع الفوانيس',
      hx: -11.5,
      hz: 47.5,
      w: 6.4,
      h: 4.6,
      d: 5.8,
      doorSide: 'east',
      theme: 'lanterns',
    },
    {
      id: 'kasbah_ayyur_home',
      name: 'منزل عائلة أيور',
      hx: 12.0,
      hz: 48.0,
      w: 6.6,
      h: 4.7,
      d: 6.0,
      doorSide: 'west',
      theme: 'refuge',
    },
  ];

  villageWalkInHouses.forEach((cfg) => {
    const houseGroup = buildAccessibleKasbahInterior(cfg,
      mats,
      collidersBox,
      interiorZones,
      lightAnchors,
      streamingLod, isSoftwareGl, ownedMaterials);
    group.add(houseGroup);
  });

  // Sculpted stone village gateway arch with tapered piers, timber corbels & hanging street lanterns
  const archGroup = new THREE.Group();
  const archY = groundHeightAt(0, 40);
  archGroup.position.set(0, archY, 40);
  const pierGeo = new THREE.CylinderGeometry(0.68, 0.92, 4.9, 4);
  pierGeo.rotateY(Math.PI / 4);
  const pilL = new THREE.Mesh(pierGeo, mats.masonry);
  pilL.position.set(-3.5, 2.45, 0);
  pilL.castShadow = true;
  const pilR = pilL.clone();
  pilR.position.x = 3.5;

  // Corbel arch shoulders
  const corbelGeo = new THREE.BoxGeometry(1.4, 0.75, 1.35);
  const corbelL = new THREE.Mesh(corbelGeo, mats.ancientStone);
  corbelL.position.set(-2.55, 4.4, 0);
  const corbelR = corbelL.clone();
  corbelR.position.x = 2.55;

  const archBeam = new THREE.Mesh(new THREE.BoxGeometry(8.8, 1.15, 1.5), mats.masonry);
  archBeam.position.set(0, 5.15, 0);
  const archTrim = new THREE.Mesh(new THREE.BoxGeometry(8.95, 0.45, 1.58), mats.frieze);
  archTrim.position.set(0, 5.18, 0);
  const archRoof = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.25, 1.8), mats.ancientStone);
  archRoof.position.set(0, 5.82, 0);

  archGroup.add(pilL, pilR, corbelL, corbelR, archBeam, archTrim, archRoof);
  group.add(archGroup);
  collidersCircle.push({ id: 'arch_l', x: -3.5, z: 40, radius: 0.98 });
  collidersCircle.push({ id: 'arch_r', x: 3.5, z: 40, radius: 0.98 });

  // Warm wrought-iron street lanterns lining the village path & courtyard (with solid post colliders!)
  const streetLanterns: [number, number, number][] = [
    [-4.8, 43.2, 0.3],
    [4.8, 43.2, Math.PI - 0.3],
    [-6.2, 31.0, 0.2],
    [6.5, 28.5, Math.PI - 0.2],
    [-18.5, 26.5, 0.5], // Trail west to Cedar Forest
    [18.5, 24.5, -0.5], // Trail east to Waterfall Valley
  ];
  streetLanterns.forEach(([lx, lz, rot], idx) => {
    group.add(buildStreetLantern(lx, lz, rot, mats));
    collidersCircle.push({ id: `street_lantern_${idx}`, x: lx, z: lz, radius: 0.48 });
  });

  // Low weathered dry-stone village boundary wing-walls beside gateway arch (leaving wide walkways to all houses!)
  const wallCoords: [number, number, number, number][] = [
    [-5.6, 40.0, 2.8, 0.0],
    [5.6, 40.0, 2.8, 0.0],
    [-6.6, 16.5, 4.4, 0.0],
    [7.2, 16.5, 4.4, 0.0],
  ];
  wallCoords.forEach(([wx, wz, len, rot], idx) => {
    const wy = groundHeightAt(wx, wz);
    const wall = new THREE.Mesh(new THREE.BoxGeometry(len, 1.15, 0.58), mats.masonry);
    wall.position.set(wx, wy + 0.52, wz);
    wall.rotation.y = rot;
    wall.castShadow = true;
    wall.receiveShadow = true;
    group.add(wall);
    collidersBox.push({
      id: `village_wall_${idx}`,
      minX: wx - len * 0.5,
      maxX: wx + len * 0.5,
      minZ: wz - 0.34,
      maxZ: wz + 0.34,
      height: 1.2,
    });
  });

  const rug = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.04, 2.1), mats.rugRed);
  rug.position.set(4.5, groundHeightAt(4.5, 33) + 0.04, 33);
  rug.rotation.y = 0.25;
  group.add(rug);

  // Instanced village micro-props (barrels, crates, terracotta amphoras) — batched into 3 InstancedMeshes!
  const barrelGeo = new THREE.CylinderGeometry(0.32, 0.28, 0.82, 10);
  const crateGeo = new THREE.BoxGeometry(0.72, 0.62, 0.66);
  const amphoraGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.08, 0),
      new THREE.Vector2(0.24, 0.24),
      new THREE.Vector2(0.22, 0.48),
      new THREE.Vector2(0.11, 0.62),
      new THREE.Vector2(0.15, 0.72),
    ],
    10
  );
  const propClusters: [number, number, number][] = [
    [-7.6, 36.8, 0.4],
    [8.6, 39.8, -0.3],
    [-6.8, 25.4, 0.7],
    [6.95, 22.4, -0.3],
    [-7.8, 44.5, 0.2],
  ];
  const propDummy = new THREE.Object3D();
  const instBarrels = new THREE.InstancedMesh(barrelGeo, mats.cedarWood, propClusters.length);
  const instCrates = new THREE.InstancedMesh(crateGeo, mats.cedarWood, propClusters.length);
  const instJars = new THREE.InstancedMesh(amphoraGeo, mats.masonry, propClusters.length);
  instBarrels.castShadow = !isSoftwareGl;
  propClusters.forEach(([px, pz, rot], i) => {
    const py = groundHeightAt(px, pz);
    const cosR = Math.cos(rot);
    const sinR = Math.sin(rot);
    propDummy.position.set(px, py + 0.41, pz);
    propDummy.rotation.set(0, rot, 0);
    propDummy.scale.set(1, 1, 1);
    propDummy.updateMatrix();
    instBarrels.setMatrixAt(i, propDummy.matrix);

    propDummy.position.set(px + cosR * 0.76 - sinR * 0.14, py + 0.31, pz + sinR * 0.76 + cosR * 0.14);
    propDummy.rotation.set(0, rot + 0.32, 0);
    propDummy.updateMatrix();
    instCrates.setMatrixAt(i, propDummy.matrix);

    propDummy.position.set(px - cosR * 0.56 - sinR * 0.28, py, pz - sinR * 0.56 + cosR * 0.28);
    propDummy.rotation.set(0, rot, 0);
    propDummy.updateMatrix();
    instJars.setMatrixAt(i, propDummy.matrix);

    // Solid physical collider around each barrel/crate/amphora cluster
    collidersCircle.push({ id: `village_props_${i}`, x: px, z: pz, radius: 1.02 });
  });
  [instBarrels, instCrates, instJars].forEach((m) => {
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
    group.add(m);
  });

  // Traditional Amazigh stacked stone trail cairns — batched into 1 InstancedMesh (32 stones -> 1 draw call!)
  const cairnCoords: [number, number][] = [
    [-14, 29],
    [-25, 22],
    [15, 27],
    [28, 19],
    [-6, 12],
    [6, 11],
    [-18, -12],
    [22, -16],
  ];
  const cairnStoneGeo = createSculptedBoulderGeometry(0.42, 1, 3.1);
  const instCairns = new THREE.InstancedMesh(cairnStoneGeo, mats.ancientStone, cairnCoords.length * 4);
  cairnCoords.forEach(([cx, cz], idx) => {
    const cy = groundHeightAt(cx, cz);
    for (let s = 0; s < 4; s++) {
      const sc = 1.0 - s * 0.21;
      propDummy.position.set(cx + Math.sin(idx + s) * 0.04, cy + 0.16 + s * 0.28, cz + Math.cos(idx + s) * 0.04);
      propDummy.rotation.set(0, s * 0.9 + idx, 0);
      propDummy.scale.set(sc * 1.15, sc * 0.56, sc);
      propDummy.updateMatrix();
      instCairns.setMatrixAt(idx * 4 + s, propDummy.matrix);
    }
    collidersCircle.push({ id: `cairn_${idx}`, x: cx, z: cz, radius: 0.62 });
  });
  instCairns.instanceMatrix.needsUpdate = true;
  instCairns.computeBoundingSphere();
  group.add(instCairns);

  // Interactive Village Hidden Storeroom — real enclosed stone vault (x: 5.8..10.6, z: 21.2..26.0)
  const vDoorY = groundHeightAt(8.2, 26);
  const vDoorFrame = new THREE.Group();
  vDoorFrame.position.set(8.2, vDoorY, 26);
  const jambL = new THREE.Mesh(new THREE.BoxGeometry(0.7, 3.4, 0.8), mats.masonry);
  jambL.position.set(-1.35, 1.7, 0);
  const jambR = jambL.clone();
  jambR.position.x = 1.35;
  const topCap = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.75, 0.9), mats.masonry);
  topCap.position.set(0, 3.55, 0);
  const villageDoorMesh = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.95, 0.22), mats.cedarWood);
  villageDoorMesh.position.set(0, 1.48, 0);
  // Enclosed masonry side/back walls, interior plaster, roof deck & interior rug
  const srWallL = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.8, 4.8), mats.masonry);
  srWallL.position.set(-2.2, 1.9, -2.4);
  const srWallR = srWallL.clone();
  srWallR.position.x = 2.2;
  const srWallBack = new THREE.Mesh(new THREE.BoxGeometry(4.8, 3.8, 0.45), mats.masonry);
  srWallBack.position.set(0, 1.9, -4.65);
  const srPlasterBack = new THREE.Mesh(new THREE.BoxGeometry(3.9, 3.4, 0.06), mats.interiorPlaster);
  srPlasterBack.position.set(0, 1.75, -4.38);
  const srRoof = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.34, 5.1), mats.cedarWood);
  srRoof.position.set(0, 3.92, -2.35);
  const srFloor = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.26, 4.8), mats.ancientStone);
  srFloor.position.set(0, -0.05, -2.35);
  const srLamp = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), mats.glowAmber);
  srLamp.position.set(0, 3.35, -2.6);
  vDoorFrame.add(jambL, jambR, topCap, villageDoorMesh, srWallL, srWallR, srWallBack, srPlasterBack, srRoof, srFloor, srLamp);
  group.add(vDoorFrame);

  lightAnchors.push({
    x: 8.2,
    y: vDoorY + 3.1,
    z: 23.4,
    color: 0xff9b48,
    baseIntensity: 3.6,
    distance: 11,
    decay: 1.5,
    flickerAmp: 0.3,
  });

  const villageDoorCollider: ColliderBox = {
    id: 'village_hidden_door_col',
    minX: 7.0,
    maxX: 9.4,
    minZ: 25.4,
    maxZ: 26.6,
    active: true,
    height: 3.5,
  };
  collidersBox.push(
    villageDoorCollider,
    { id: 'storeroom_west', minX: 5.7, maxX: 6.3, minZ: 21.1, maxZ: 26.4, height: 3.8 },
    { id: 'storeroom_east', minX: 10.1, maxX: 10.7, minZ: 21.1, maxZ: 26.4, height: 3.8 },
    { id: 'storeroom_back', minX: 5.7, maxX: 10.7, minZ: 21.0, maxZ: 21.6, height: 3.8 },
    { id: 'storeroom_jamb_l', minX: 6.1, maxX: 7.2, minZ: 25.4, maxZ: 26.5, height: 3.5 },
    { id: 'storeroom_jamb_r', minX: 9.2, maxX: 10.3, minZ: 25.4, maxZ: 26.5, height: 3.5 }
  );
  interiorZones.push({
    id: 'hidden_storeroom',
    name: 'المخزن الحجري السري',
    minX: 6.2,
    maxX: 10.2,
    minZ: 21.5,
    maxZ: 25.6,
    floorY: vDoorY,
    ceilingY: vDoorY + 3.7,
  });
  interactables.push({
    id: 'puzzle_village_door',
    x: 8.2,
    y: vDoorY + 1.4,
    z: 26.8,
    radius: 3.4,
    kind: 'puzzle',
    puzzleId: 'village_hidden_door',
    label: 'فتح باب المخزن السري',
    sublabel: 'قفل ميكانيكي · إمدادات داخلية',
  });

  // =========================================================================
  // 4. REGION B: CEDAR FOREST — Realistic Flat-Crowned Cedrus Atlantica + Shrubs
  // =========================================================================
  const cedarCoords: { x: number; z: number; scale: number; dead?: boolean }[] = [];
  for (let i = 0; i < 185; i++) {
    let cx = 0;
    let cz = 0;
    let dead = false;
    if (i < 115) {
      cx = -23 - rand() * 72;
      cz = -22 + rand() * 70;
    } else if (i < 155) {
      // Dense forested foothills encircling the village & northern hills
      const a = rand() * Math.PI * 2;
      const r = 36 + rand() * 58;
      cx = Math.cos(a) * r;
      cz = Math.sin(a) * r;
    } else {
      cx = 24 + rand() * 54;
      cz = -68 + rand() * 44;
      dead = true;
    }

    if (Math.hypot(cx, cz - 35) < 22) continue;
    if (Math.abs(cx) < 16 && cz < -10) continue;
    // Keep wide unobstructed clearings around every Safe Hearth so cameras & paths stay open
    let nearHearth = false;
    for (const h of SAFE_HEARTHS) {
      if (Math.hypot(cx - h.x, cz - h.z) < 13.5) {
        nearHearth = true;
        break;
      }
    }
    if (nearHearth) continue;
    if (Math.hypot(cx + 46, cz - 4) < 10) continue;
    if (Math.hypot(cx + 38, cz + 38) < 11) continue;
    if (Math.hypot(cx - 46, cz - 10) < 12) continue;
    // Never spawn cedar trees inside the Alpine Lake, river channel, plunge pool, or pier clearing
    if (getWaterDepthAt(cx, cz) > 0 || groundHeightAt(cx, cz) < WATER_LEVEL + 0.65) continue;
    if (cx > 32 && cx < 47 && cz > 20 && cz < 32) continue;
    cedarCoords.push({ x: cx, z: cz, scale: 0.85 + rand() * 0.48, dead });
  }

  const liveTrees = cedarCoords.filter((t) => !t.dead);
  const deadTrees = cedarCoords.filter((t) => t.dead);

  // Organic fluted & root-flared Atlas Cedar trunk (breaks straight cylinder look)
  const trunkGeo = new THREE.CylinderGeometry(0.2, 0.52, 6.8, 9, 6);
  const tPos = trunkGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < tPos.count; i++) {
    const x = tPos.getX(i);
    const y = tPos.getY(i);
    const z = tPos.getZ(i);
    const hNorm = (y + 3.4) / 6.8;
    const ang = Math.atan2(z, x);
    // Root buttress flare near ground + bark fluting
    const rootFlare = hNorm < 0.25 ? 1 + (0.25 - hNorm) * 2.2 * (0.65 + 0.35 * Math.cos(ang * 5)) : 1;
    const barkFlute = 1 + 0.08 * Math.sin(ang * 7 + y * 1.4);
    const bendX = Math.sin(hNorm * Math.PI) * 0.16;
    const bendZ = Math.cos(hNorm * Math.PI * 0.8) * 0.1;
    tPos.setXYZ(i, x * rootFlare * barkFlute + bendX, y + 3.4, z * rootFlare * barkFlute + bendZ);
  }
  trunkGeo.computeVertexNormals();

  // Jagged, asymmetrical multi-bough conifer needle tiers (no smooth mushroom domes!)
  const makeJaggedConiferTier = (
    radius: number,
    height: number,
    yOffset: number,
    lobes: number,
    phase: number
  ) => {
    const g = new THREE.ConeGeometry(radius, height, lobes * 3, 4);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const y = p.getY(i);
      const z = p.getZ(i);
      const r = Math.hypot(x, z);
      const ang = Math.atan2(z, x);
      const isOuter = r > radius * 0.22;
      // Alternating star-like Atlas cedar bough fronds reaching outward & drooping at tips
      const frondWave =
        0.74 +
        0.3 * Math.cos(ang * lobes + phase) +
        0.14 * Math.sin(ang * (lobes * 2 - 1) + phase * 0.6);
      const droop = isOuter ? -0.38 * (r / radius) * Math.max(0, Math.cos(ang * lobes + phase)) : 0;
      const jitter = Math.sin(ang * 13.7 + y * 5.3 + phase) * 0.16;
      p.setXYZ(i, x * frondWave, y + yOffset + droop + jitter * 0.42, z * frondWave);
    }
    g.computeVertexNormals();
    return g;
  };

  const bough1Geo = makeJaggedConiferTier(3.9, 2.25, 4.45, 7, 0.2);
  const bough2Geo = makeJaggedConiferTier(3.25, 2.05, 6.05, 6, 1.35);
  const bough3Geo = makeJaggedConiferTier(2.55, 1.85, 7.55, 6, 2.4);
  const bough4Geo = makeJaggedConiferTier(1.75, 1.45, 8.85, 5, 0.8);

  const instTrunks = new THREE.InstancedMesh(trunkGeo, mats.cedarBark, liveTrees.length);
  const instT1 = new THREE.InstancedMesh(bough1Geo, mats.cedarFoliage, liveTrees.length);
  const instT2 = new THREE.InstancedMesh(bough2Geo, mats.cedarFoliage, liveTrees.length);
  const instT3 = new THREE.InstancedMesh(bough3Geo, mats.cedarFoliage, liveTrees.length);
  const instT4 = new THREE.InstancedMesh(bough4Geo, mats.cedarFoliage, liveTrees.length);
  instTrunks.castShadow = !isSoftwareGl;
  instT1.castShadow = !isSoftwareGl;

  liveTrees.forEach((t, i) => {
    const ty = groundHeightAt(t.x, t.z);
    dummy.position.set(t.x, ty - 0.25, t.z);
    dummy.rotation.set(0, rand() * Math.PI * 2, (rand() - 0.5) * 0.06);
    dummy.scale.set(t.scale, t.scale * (0.9 + rand() * 0.24), t.scale);
    dummy.updateMatrix();
    instTrunks.setMatrixAt(i, dummy.matrix);
    instT1.setMatrixAt(i, dummy.matrix);
    instT2.setMatrixAt(i, dummy.matrix);
    instT3.setMatrixAt(i, dummy.matrix);
    instT4.setMatrixAt(i, dummy.matrix);

    const isSnowy = getBiomeAt(t.x, t.z) === 'snow_mountains';
    tint.setHex(isSnowy ? 0x8ea9b5 : 0x5c7d68);
    tint.offsetHSL((rand() - 0.5) * 0.03, (rand() - 0.5) * 0.08, (rand() - 0.5) * 0.08);
    instT1.setColorAt(i, tint);
    instT2.setColorAt(i, tint);
    instT3.setColorAt(i, isSnowy ? new THREE.Color(0xcbdbe8) : tint);
    instT4.setColorAt(i, isSnowy ? new THREE.Color(0xdbe8f2) : tint);

    if (Math.hypot(t.x, t.z) < 98) {
      collidersCircle.push({ id: `cedar_${i}`, x: t.x, z: t.z, radius: 0.55 * t.scale });
    }
  });
  [instTrunks, instT1, instT2, instT3, instT4].forEach((m) => {
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
    group.add(m);
  });
  if (instT1.instanceColor) instT1.instanceColor.needsUpdate = true;
  if (instT2.instanceColor) instT2.instanceColor.needsUpdate = true;
  if (instT3.instanceColor) instT3.instanceColor.needsUpdate = true;
  if (instT4.instanceColor) instT4.instanceColor.needsUpdate = true;

  // Spreading gnarled surface roots anchored at cedar tree bases (1 batched InstancedMesh)
  const rootGeo = new THREE.CylinderGeometry(0.05, 0.24, 1.95, 6);
  rootGeo.rotateZ(Math.PI * 0.36);
  rootGeo.translate(0.68, 0.22, 0);
  const rootTreeLimit = Math.min(liveTrees.length, 92);
  const instRoots = new THREE.InstancedMesh(rootGeo, mats.cedarBark, rootTreeLimit * 3);
  for (let i = 0; i < rootTreeLimit; i++) {
    const t = liveTrees[i];
    const ty = groundHeightAt(t.x, t.z);
    for (let r = 0; r < 3; r++) {
      const ang = (r / 3) * Math.PI * 2 + i * 0.7;
      dummy.position.set(t.x, ty - 0.14, t.z);
      dummy.rotation.set(0, ang, 0);
      dummy.scale.set(t.scale * 0.9, t.scale * 0.85, t.scale * 0.9);
      dummy.updateMatrix();
      instRoots.setMatrixAt(i * 3 + r, dummy.matrix);
    }
  }
  instRoots.instanceMatrix.needsUpdate = true;
  instRoots.computeBoundingSphere();
  group.add(instRoots);

  // Gnarled lateral Atlas Cedar woody limbs jutting out beneath the lower foliage tiers (1 InstancedMesh)
  const branchGeo = new THREE.CylinderGeometry(0.05, 0.14, 2.45, 6);
  branchGeo.rotateZ(Math.PI * 0.42);
  branchGeo.translate(1.12, 0.25, 0);
  const instBranches = new THREE.InstancedMesh(branchGeo, mats.cedarBark, rootTreeLimit * 2);
  for (let i = 0; i < rootTreeLimit; i++) {
    const t = liveTrees[i];
    const ty = groundHeightAt(t.x, t.z);
    for (let b = 0; b < 2; b++) {
      const ang = b * Math.PI + i * 1.45;
      dummy.position.set(t.x, ty + (3.25 + b * 1.4) * t.scale, t.z);
      dummy.rotation.set(0, ang, 0);
      dummy.scale.set(t.scale, t.scale, t.scale);
      dummy.updateMatrix();
      instBranches.setMatrixAt(i * 2 + b, dummy.matrix);
    }
  }
  instBranches.instanceMatrix.needsUpdate = true;
  instBranches.computeBoundingSphere();
  group.add(instBranches);

  // Instanced Alpine Undergrowth Shrubs & Crossed Alpha-Cutout Wild Mountain Grass Tufts (wind-animated)
  const shrubGeo = new THREE.DodecahedronGeometry(0.55, 0);
  shrubGeo.scale(1.32, 0.58, 1.18);
  const shrubCount = 380;
  const instShrubs = new THREE.InstancedMesh(shrubGeo, mats.shrubFoliage, shrubCount);
  for (let i = 0; i < shrubCount; i++) {
    const a = rand() * Math.PI * 2;
    const r = 9 + rand() * 88;
    const sx = Math.cos(a) * r;
    const sz = Math.sin(a) * r;
    const sy = groundHeightAt(sx, sz);
    // Skip cobblestone road center, village houses, lake water, pier clearing & underground city floor
    const inVillageCore = Math.abs(sx) < 18 && sz > 17 && sz < 51;
    const inLakeOrPier =
      getWaterDepthAt(sx, sz) > 0 ||
      sy < WATER_LEVEL + 0.45 ||
      (sx > 33 && sx < 46 && sz > 21 && sz < 31);
    if (inVillageCore || inLakeOrPier || (Math.abs(sx) < 16 && sz < -20)) {
      dummy.scale.set(0, 0, 0);
    } else {
      const sc = 0.62 + rand() * 1.25;
      dummy.position.set(sx, sy + 0.16 * sc, sz);
      dummy.rotation.set(0, rand() * Math.PI * 2, 0);
      dummy.scale.set(sc, sc * (0.68 + rand() * 0.55), sc);
    }
    dummy.updateMatrix();
    instShrubs.setMatrixAt(i, dummy.matrix);
    tint.setHex(getBiomeAt(sx, sz) === 'snow_mountains' ? 0x73848f : 0x2d3f28);
    tint.offsetHSL((rand() - 0.5) * 0.05, 0, (rand() - 0.5) * 0.09);
    instShrubs.setColorAt(i, tint);
  }
  instShrubs.instanceMatrix.needsUpdate = true;
  if (instShrubs.instanceColor) instShrubs.instanceColor.needsUpdate = true;
  instShrubs.computeBoundingSphere();
  group.add(instShrubs);

  // 520 Instanced Crossed-Blade Alpha-Cutout Wild Mountain Grass Tufts (1 draw call!)
  const makeCrossedGrassGeo = () => {
    const positions = new Float32Array([
      // Plane 1 (X)
      -0.46, 0, 0, 0.46, 0, 0, 0.46, 0.86, 0,
      -0.46, 0, 0, 0.46, 0.86, 0, -0.46, 0.86, 0,
      // Plane 2 (Z crossed 90deg)
      0, 0, -0.46, 0, 0, 0.46, 0, 0.86, 0.46,
      0, 0, -0.46, 0, 0.86, 0.46, 0, 0.86, -0.46,
    ]);
    const normals = new Float32Array([
      0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0,
      0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0,
    ]);
    const uvs = new Float32Array([
      0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1,
      0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1,
    ]);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    return g;
  };
  const grassGeo = makeCrossedGrassGeo();
  const grassCount = 520;
  const instGrass = new THREE.InstancedMesh(grassGeo, mats.grassTuft, grassCount);
  for (let i = 0; i < grassCount; i++) {
    const a = rand() * Math.PI * 2;
    const r = 10 + rand() * 82;
    const gx = Math.cos(a) * r;
    const gz = Math.sin(a) * r;
    const gy = groundHeightAt(gx, gz);
    const inVillageSquare = Math.abs(gx) < 18 && gz > 17 && gz < 52;
    const inLakeOrRiver =
      getWaterDepthAt(gx, gz) > 0 ||
      gy < WATER_LEVEL + 0.35 ||
      (gx > 34 && gx < 46 && gz > 22 && gz < 30);
    const inCaveOrCity = Math.abs(gx) < 17 && gz < -16;
    if (inVillageSquare || inLakeOrRiver || inCaveOrCity) {
      dummy.scale.set(0, 0, 0);
    } else {
      const sc = 0.72 + rand() * 0.92;
      dummy.position.set(gx, gy - 0.04, gz);
      dummy.rotation.set(0, rand() * Math.PI, 0);
      dummy.scale.set(sc, sc * (0.78 + rand() * 0.52), sc);
    }
    dummy.updateMatrix();
    instGrass.setMatrixAt(i, dummy.matrix);
    const biome = getBiomeAt(gx, gz);
    tint.setHex(biome === 'snow_mountains' ? 0x8ea3ad : biome === 'fog_region' ? 0x4b5c58 : 0x5d7a4f);
    tint.offsetHSL((rand() - 0.5) * 0.04, 0, (rand() - 0.5) * 0.08);
    instGrass.setColorAt(i, tint);
  }
  instGrass.instanceMatrix.needsUpdate = true;
  if (instGrass.instanceColor) instGrass.instanceColor.needsUpdate = true;
  instGrass.computeBoundingSphere();
  group.add(instGrass);

  // Subtle volumetric moonlight god-ray shafts slanting into Cedar Forest clearings & sunken Ancient City
  const shaftGeo = new THREE.CylinderGeometry(1.15, 3.8, 22, 12, 1, true);
  const shaftCoords: [number, number, number][] = [
    [-34, 24, 1.0],
    [-46, 6, 1.1],
    [-55, 16, 0.95],
    [47, 7, 1.05],
    [-3, -84, 1.25],
    [4, -84, 1.15],
  ];
  shaftCoords.forEach(([sx, sz, sc]) => {
    const sy = groundHeightAt(sx, sz);
    const shaft = new THREE.Mesh(shaftGeo, mats.lightShaftMat);
    shaft.position.set(sx, sy + 9.2, sz);
    shaft.rotation.set(0.22, 0, -0.26);
    shaft.scale.set(sc, 1, sc);
    group.add(shaft);
  });

  // Mossy fallen cedar trunks & exposed forest roots for natural woodland ground detail
  const fallenLogGeo = new THREE.CylinderGeometry(0.24, 0.36, 4.6, 8);
  fallenLogGeo.rotateZ(Math.PI / 2);
  const fallenLogCoords: [number, number, number][] = [];
  for (let i = 0; i < 24; i++) {
    const lx = i < 16 ? -24 - rand() * 58 : 20 + rand() * 44;
    const lz = -16 + rand() * 56;
    if (Math.hypot(lx, lz - 34) < 20) continue;
    if (getWaterDepthAt(lx, lz) > 0 || groundHeightAt(lx, lz) < WATER_LEVEL + 0.55) continue;
    if (lx > 32 && lx < 47 && lz > 20 && lz < 32) continue;
    fallenLogCoords.push([lx, lz, rand() * Math.PI]);
  }
  const instFallenLogs = new THREE.InstancedMesh(fallenLogGeo, mats.cedarBark, fallenLogCoords.length);
  fallenLogCoords.forEach(([lx, lz, rot], i) => {
    const ly = groundHeightAt(lx, lz);
    const scX = 0.85 + rand() * 0.55;
    dummy.position.set(lx, ly + 0.18, lz);
    dummy.rotation.set((rand() - 0.5) * 0.12, rot, (rand() - 0.5) * 0.15);
    dummy.scale.set(scX, 0.9 + rand() * 0.35, 0.9 + rand() * 0.35);
    dummy.updateMatrix();
    instFallenLogs.setMatrixAt(i, dummy.matrix);
    // Solid colliders along fallen cedar trunk so player steps around logs realistically
    const cR = Math.cos(rot);
    const sR = Math.sin(rot);
    collidersCircle.push(
      { id: `fallen_log_${i}_a`, x: lx - cR * 1.15 * scX, z: lz + sR * 1.15 * scX, radius: 0.62 },
      { id: `fallen_log_${i}_b`, x: lx + cR * 1.15 * scX, z: lz - sR * 1.15 * scX, radius: 0.62 }
    );
  });
  instFallenLogs.instanceMatrix.needsUpdate = true;
  instFallenLogs.computeBoundingSphere();
  group.add(instFallenLogs);

  // Dead Fog Region cedar snags
  const instDead = new THREE.InstancedMesh(trunkGeo, mats.deadWood, deadTrees.length);
  deadTrees.forEach((t, i) => {
    const ty = groundHeightAt(t.x, t.z);
    dummy.position.set(t.x, ty - 0.15, t.z);
    dummy.rotation.set((rand() - 0.5) * 0.22, rand() * Math.PI * 2, (rand() - 0.5) * 0.22);
    dummy.scale.set(t.scale * 0.85, t.scale * 1.05, t.scale * 0.85);
    dummy.updateMatrix();
    instDead.setMatrixAt(i, dummy.matrix);
    collidersCircle.push({ id: `dead_${i}`, x: t.x, z: t.z, radius: 0.45 * t.scale });
  });
  instDead.instanceMatrix.needsUpdate = true;
  instDead.computeBoundingSphere();
  group.add(instDead);

  // Low-lying Volumetric Ground Mist Banks across Forest, Waterfall & Fog Region
  const mistZones: [number, number, number][] = [
    [-38, 18, 16],
    [-54, 6, 18],
    [-44, -6, 16],
    [54, 4, 16],
    [40, -36, 22],
    [50, -48, 24],
    [34, -50, 20],
    [-6, 10, 15],
    [8, 6, 15],
  ];
  mistZones.forEach(([mx, mz, scale]) => {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: mats.mistSpriteTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.52,
      })
    );
    sp.position.set(mx, groundHeightAt(mx, mz) + 2.4, mz);
    sp.scale.set(scale, scale * 0.45, 1);
    group.add(sp);
    mistSprites.push(sp);
  });

  // Aksel's Mountain Explorer Tent (-49, 24)
  const tentY = groundHeightAt(-49, 24);
  const tent = new THREE.Group();
  tent.position.set(-49, tentY, 24);
  const tentCanvas = new THREE.Mesh(
    new THREE.ConeGeometry(2.3, 2.2, 4),
    new THREE.MeshStandardMaterial({ color: 0x5c4a35, roughness: 0.9, envMapIntensity: 0.14 })
  );
  tentCanvas.position.y = 1.1;
  tentCanvas.rotation.y = Math.PI / 4;
  tent.add(tentCanvas);
  group.add(tent);
  collidersCircle.push({ id: 'aksel_tent', x: -49, z: 24, radius: 1.9 });

  // Forest Light & Shadow Mirror Puzzle Altar (-46, 4)
  const mirrorHeads: THREE.Object3D[] = [];
  const mirrorY = groundHeightAt(-46, 4);
  const mirrorAltar = new THREE.Group();
  mirrorAltar.position.set(-46, mirrorY, 4);
  const altarSlab = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.8, 0.5, 12), mats.ancientStone);
  altarSlab.position.y = 0.25;
  mirrorAltar.add(altarSlab);
  for (let m = 0; m < 3; m++) {
    const a = (m / 3) * Math.PI * 2;
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 1.5, 8), mats.ancientStone);
    ped.position.set(Math.cos(a) * 2.1, 1.0, Math.sin(a) * 2.1);
    mirrorAltar.add(ped);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, 0.14), mats.bronze);
    head.position.set(Math.cos(a) * 2.1, 2.05, Math.sin(a) * 2.1);
    mirrorAltar.add(head);
    mirrorHeads.push(head);
  }
  const prismCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), mats.glowAmber);
  prismCore.position.y = 1.6;
  mirrorAltar.add(prismCore);
  group.add(mirrorAltar);
  collidersCircle.push({ id: 'mirror_altar_core', x: -46, z: 4, radius: 1.55 });
  interactables.push({
    id: 'puzzle_forest_mirrors',
    x: -46,
    y: mirrorY + 1.5,
    z: 4,
    radius: 4.5,
    kind: 'puzzle',
    puzzleId: 'forest_light_mirrors',
    label: 'ضبط مرايا الضوء في الغابة',
    sublabel: 'لغز الضوء والظل · ختم الأرز',
  });

  // =========================================================================
  // 5. REGION C: TRANQUIL ALPINE LAKE (Aguelmam), RIVER & SILKY WATERFALL (Asif n'Aman)
  // =========================================================================
  // Unified high-res depth-aware water surface spanning the waterfall plunge pool,
  // meandering mountain stream, and wide scalloped Middle Atlas Alpine Lake (48, 27).
  // Every vertex carries true terrain depth `aWaterDepth` so the shoreline feathers
  // 100% organically with zero straight mesh edges!
  const waterCenterX = 48;
  const waterCenterZ = 17;
  const waterW = 46;
  const waterD = 62;
  const riverGeo = new THREE.PlaneGeometry(waterW, waterD, 92, 112);
  riverGeo.rotateX(-Math.PI / 2);
  const wPos = riverGeo.attributes.position as THREE.BufferAttribute;
  const waterDepths = new Float32Array(wPos.count);
  for (let i = 0; i < wPos.count; i++) {
    const wx = waterCenterX + wPos.getX(i);
    const wz = waterCenterZ + wPos.getZ(i);
    const bedY = groundHeightAt(wx, wz);
    waterDepths[i] = WATER_LEVEL - bedY;
  }
  riverGeo.setAttribute('aWaterDepth', new THREE.BufferAttribute(waterDepths, 1));
  const riverMesh = new THREE.Mesh(riverGeo, mats.water);
  riverMesh.position.set(waterCenterX, WATER_LEVEL, waterCenterZ);
  riverMesh.renderOrder = 2;
  group.add(riverMesh);

  // ---- SCULPTED MOUNTAIN SPRING GROTTO & CLIFF-ANCHORED SILKY WATERFALL ----
  // Water visibly emerges from a rocky mountain spring cleft carved into the real cliff face
  // at (58.8, 8.7, 1.8) and cascades smoothly down the cliff contour into the plunge pool (51.8, -0.32, 3.6).
  const wetBoulderGeo = createSculptedBoulderGeometry(1.1, 2, 4.2);

  // Shimmering upper mountain spring pool nestled right inside the rocky cliff shelf at y=8.65
  const springPoolGeo = new THREE.CircleGeometry(3.4, 24);
  springPoolGeo.rotateX(-Math.PI / 2);
  const spPos = springPoolGeo.attributes.position as THREE.BufferAttribute;
  const spDepths = new Float32Array(spPos.count);
  for (let i = 0; i < spPos.count; i++) {
    const r = Math.hypot(spPos.getX(i), spPos.getZ(i));
    spDepths[i] = Math.max(0.05, (1.0 - r / 3.4) * 1.15);
  }
  springPoolGeo.setAttribute('aWaterDepth', new THREE.BufferAttribute(spDepths, 1));
  const springPoolMesh = new THREE.Mesh(springPoolGeo, mats.water);
  springPoolMesh.position.set(59.4, 8.65, 1.6);
  springPoolMesh.renderOrder = 2;
  group.add(springPoolMesh);

  // Heavy dark wet granite rock cleft, overhanging spring cave arch & flanking cliff ledges
  // so the waterfall spring source looks 100% physically anchored from above, beside, and below!
  const springCliffRocks: [number, number, number, number, number, number][] = [
    // Overhanging rocky spring cave hood & back cliff wall behind upper pool
    [62.2, 10.6, 1.4, 3.4, 2.8, 4.2],
    [60.8, 11.4, 1.6, 2.6, 1.9, 3.6],
    [60.4, 9.2, -1.6, 2.8, 2.6, 2.6],
    [60.0, 9.0, 4.8, 2.8, 2.5, 2.7],
    // Wet granite lip & north/south rocky channel walls guiding the stream over the ledge
    [57.6, 7.6, -1.3, 2.3, 2.2, 2.1],
    [57.2, 7.4, 4.6, 2.3, 2.2, 2.1],
    [55.6, 4.6, -0.7, 2.2, 2.6, 2.0],
    [55.0, 4.4, 5.2, 2.3, 2.5, 2.1],
    [53.8, 1.8, 0.0, 2.0, 2.0, 1.9],
    [53.4, 1.6, 5.6, 2.1, 2.0, 2.0],
  ];
  springCliffRocks.forEach(([sx, sy, sz, scx, scy, scz], idx) => {
    const cr = new THREE.Mesh(wetBoulderGeo, idx < 4 ? mats.rock : mats.wetRock);
    cr.position.set(sx, sy, sz);
    cr.scale.set(scx, scy, scz);
    cr.rotation.set(idx * 0.4, idx * 0.9, idx * 0.25);
    cr.castShadow = true;
    cr.receiveShadow = true;
    group.add(cr);
  });

  // Build parabolic cliff-hugging waterfall ribbon directly in world-aligned cascade coordinates
  // from the upper rocky spring lip (58.1, 8.7, 1.7) into the turquoise plunge pool (51.8, -0.65, 3.5)
  const buildCliffCascadeGeo = (width: number, zOffset: number) => {
    const g = new THREE.PlaneGeometry(width, 1.0, 18, 28);
    const p = g.attributes.position as THREE.BufferAttribute;
    // Cascade direction in XZ from lip (58.1, 1.7) to plunge (51.8, 3.5)
    const dirX = -0.962;
    const dirZ = 0.274;
    const sideX = -dirZ; // perpendicular across waterfall width
    const sideZ = dirX;
    for (let i = 0; i < p.count; i++) {
      const lx = p.getX(i); // across width [-width/2 .. +width/2]
      const ly = p.getY(i); // +0.5 at top spring lip -> -0.5 at bottom plunge
      const t = 0.5 - ly; // 0 at lip -> 1 at plunge pool
      // Natural ballistic gravity arc hugging the steep cliff face
      const horiz = t * 6.45 + Math.sin(t * Math.PI) * 0.72 + zOffset;
      const y = 8.68 - Math.pow(t, 1.28) * 9.35;
      // Narrow slightly at rocky lip, fan gently into plunge splash
      const widthScale = 0.78 + t * 0.34;
      const archBulge = (1.0 - Math.min(1, (lx / (width * 0.5)) ** 2)) * 0.32 * Math.sin(t * Math.PI);
      const wx = 58.1 + dirX * (horiz + archBulge) + sideX * (lx * widthScale);
      const wz = 1.7 + dirZ * (horiz + archBulge) + sideZ * (lx * widthScale);
      p.setXYZ(i, wx, y, wz);
    }
    g.computeVertexNormals();
    return g;
  };

  const wfGeo = buildCliffCascadeGeo(5.6, 0.0);
  const waterfallMesh = new THREE.Mesh(wfGeo, mats.waterfall);
  waterfallMesh.renderOrder = 3;
  group.add(waterfallMesh);

  // Secondary softer recessed veil behind main cascade for volumetric depth
  const wfInner = new THREE.Mesh(buildCliffCascadeGeo(4.6, -0.45), mats.waterfall);
  wfInner.renderOrder = 2;
  group.add(wfInner);

  // Damp reflective sculpted riverbank, plunge-pool & alpine-lake shoreline boulders (mats.wetRock)
  const wetBankCoords: [number, number, number][] = [
    [52.5, -1.2, 1.45],
    [56.2, 5.2, 1.5],
    [45.8, 3.8, 1.2],
    [54.2, 9.2, 1.15],
    [41.4, 8.6, 1.2],
    [58.8, 18.2, 1.35],
    [62.4, 24.8, 1.45],
    [60.6, 33.4, 1.35],
    [52.2, 39.2, 1.25],
    [42.4, 38.6, 1.2],
    [35.2, 35.6, 1.15],
    [35.2, 18.8, 1.1],
  ];
  wetBankCoords.forEach(([wx, wz, sc], idx) => {
    const wy = groundHeightAt(wx, wz);
    const b = new THREE.Mesh(wetBoulderGeo, mats.wetRock);
    // Embed firmly into slope so shoreline boulders never appear perched/floating
    b.position.set(wx, wy - sc * 0.04, wz);
    b.scale.set(sc * 1.22, sc * 0.68, sc);
    b.rotation.set(idx * 0.35, idx * 1.2, idx * 0.25);
    b.castShadow = true;
    b.receiveShadow = true;
    group.add(b);
    collidersCircle.push({ id: `wet_bank_rock_${idx}`, x: wx, z: wz, radius: sc * 1.05 });
  });

  // Billowing plunge-pool mist & spray sprites directly at the waterfall splash impact (51.8, 0.4, 3.5)
  for (let s = 0; s < 6; s++) {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: mats.mistSpriteTex,
        color: 0xd8eefc,
        transparent: true,
        depthWrite: false,
        opacity: 0.44,
      })
    );
    sp.position.set(51.8 + (s - 2.5) * 0.95, 0.55 + (s % 2) * 0.55, 3.5 + (s - 2.5) * 0.8);
    sp.scale.set(6.4 + s * 0.55, 4.4 + (s % 3) * 0.45, 1);
    group.add(sp);
    waterfallSpraySprites.push(sp);
  }

  // ---- CEDAR LAKESIDE OBSERVATION PIER (Aligned to real waterline x=38.4, extending cleanly to x=43.8) ----
  const pierGroup = new THREE.Group();
  const pierDeckY = WATER_LEVEL + 0.62;
  const pierZ = 26.2;
  const pierStartX = 37.3;
  const pierEndX = 43.8;
  const pierWidth = 2.6;

  // Support cedar pilings driven cleanly down into the lakebed
  const pilingGeo = new THREE.CylinderGeometry(0.11, 0.13, 1.0, 8);
  const pilingXs = [37.6, 39.6, 41.6, 43.5];
  for (const px of pilingXs) {
    for (const pz of [pierZ - 1.12, pierZ + 1.12]) {
      const bedY = Math.min(WATER_LEVEL - 0.65, groundHeightAt(px, pz) - 0.45);
      const topY = pierDeckY + 0.52;
      const h = Math.max(1.3, topY - bedY);
      const post = new THREE.Mesh(pilingGeo, mats.cedarWood);
      post.scale.set(1, h, 1);
      post.position.set(px, bedY + h * 0.5, pz);
      post.castShadow = true;
      post.receiveShadow = true;
      pierGroup.add(post);
      // Bronze bollard collar near top of pilings
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.08, 8), mats.bronze);
      cap.position.set(px, topY + 0.02, pz);
      pierGroup.add(cap);
    }
  }

  // Longitudinal stringer beams under planks
  for (const sz of [-0.95, 0, 0.95]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(pierEndX - pierStartX + 0.4, 0.16, 0.16), mats.cedarWood);
    beam.position.set((pierStartX + pierEndX) * 0.5, pierDeckY - 0.12, pierZ + sz);
    beam.castShadow = true;
    pierGroup.add(beam);
  }

  // Individual weathered cedar deck planks with natural spacing & slight organic height variation
  const plankCount = 20;
  const plankGeo = new THREE.BoxGeometry(0.28, 0.08, pierWidth);
  for (let p = 0; p < plankCount; p++) {
    const tP = p / (plankCount - 1);
    const px = pierStartX + tP * (pierEndX - pierStartX);
    const plank = new THREE.Mesh(plankGeo, mats.cedarWood);
    plank.position.set(px, pierDeckY + Math.sin(p * 2.1) * 0.008, pierZ);
    plank.rotation.y = Math.sin(p * 1.7) * 0.012;
    plank.receiveShadow = true;
    plank.castShadow = true;
    pierGroup.add(plank);
  }

  // Gently sloped wooden shoreline steps/ramp connecting dry grass bank (x=35.8) onto pier deck (x=37.3)
  const bankY = groundHeightAt(35.8, pierZ);
  const rampLen = Math.hypot(pierStartX - 35.8, pierDeckY - bankY);
  const rampSlope = Math.atan2(pierDeckY - bankY, pierStartX - 35.8);
  const rampMesh = new THREE.Mesh(new THREE.BoxGeometry(rampLen + 0.3, 0.12, pierWidth - 0.1), mats.cedarWood);
  rampMesh.position.set((35.8 + pierStartX) * 0.5, (bankY + pierDeckY) * 0.5, pierZ);
  rampMesh.rotation.z = rampSlope;
  rampMesh.receiveShadow = true;
  pierGroup.add(rampMesh);

  // Side rope rails along north/south pier edges (open at lakeside viewing end!)
  for (const sz of [-1.12, 1.12]) {
    const railBar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, pierEndX - pierStartX, 6), mats.cedarWood);
    railBar.rotation.z = Math.PI / 2;
    railBar.position.set((pierStartX + pierEndX) * 0.5, pierDeckY + 0.44, pierZ + sz);
    pierGroup.add(railBar);
  }

  // Warm wrought-bronze Lakeside Pier Lantern at northeast corner (43.5, pierDeckY, pierZ - 1.12)
  const lanternPostX = 43.5;
  const lanternPostZ = pierZ - 1.12;
  const lPost = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.35, 8), mats.cedarWood);
  lPost.position.set(lanternPostX, pierDeckY + 1.15, lanternPostZ);
  lPost.castShadow = true;
  pierGroup.add(lPost);
  const lArm = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.07, 0.07), mats.bronze);
  lArm.position.set(lanternPostX + 0.28, pierDeckY + 2.25, lanternPostZ);
  pierGroup.add(lArm);
  const lHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.34, 6), mats.glowAmber);
  lHousing.position.set(lanternPostX + 0.54, pierDeckY + 2.02, lanternPostZ);
  pierGroup.add(lHousing);
  const lCap = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.14, 6), mats.bronze);
  lCap.position.set(lanternPostX + 0.54, pierDeckY + 2.24, lanternPostZ);
  pierGroup.add(lCap);
  const lHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: mats.warmGlowTex,
      color: 0xffc66e,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0.72,
    })
  );
  lHalo.position.set(lanternPostX + 0.54, pierDeckY + 2.02, lanternPostZ);
  lHalo.scale.set(1.6, 1.6, 1);
  pierGroup.add(lHalo);
  lightAnchors.push({
    x: lanternPostX + 0.54,
    y: pierDeckY + 2.05,
    z: lanternPostZ,
    color: 0xffb252,
    baseIntensity: 5.8,
    distance: 22,
    decay: 1.5,
    flickerAmp: 0.42,
  });

  group.add(pierGroup);
  collidersCircle.push({ id: 'pier_lantern_post', x: lanternPostX, z: lanternPostZ, radius: 0.28 });

  // ---- CARVED CEDAR ROWBOAT MOORED CALMLY IN OPEN CRYSTAL WATER OFF THE PIER ----
  const lakeBoat = new THREE.Group();
  lakeBoat.position.set(45.8, WATER_LEVEL + 0.08, 23.0);
  lakeBoat.rotation.y = 0.58;
  // Boat hull shell (sculpted stretched curved ribs & pointed prow/stern)
  const hullBottom = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.42, 3.1, 10), mats.cedarWood);
  hullBottom.rotation.z = Math.PI / 2;
  hullBottom.scale.set(0.32, 1.0, 1.25);
  hullBottom.position.y = -0.02;
  hullBottom.castShadow = true;
  lakeBoat.add(hullBottom);
  // Left and right curved gunwale planks
  for (const side of [-1, 1]) {
    const gunwale = new THREE.Mesh(new THREE.BoxGeometry(3.25, 0.34, 0.09), mats.cedarWood);
    gunwale.position.set(0, 0.19, side * 0.62);
    gunwale.rotation.x = side * -0.18;
    gunwale.castShadow = true;
    lakeBoat.add(gunwale);
    const prowTip = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.34, 0.09), mats.cedarWood);
    prowTip.position.set(1.78, 0.24, side * 0.34);
    prowTip.rotation.y = side * 0.62;
    lakeBoat.add(prowTip);
    const sternTip = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.34, 0.09), mats.cedarWood);
    sternTip.position.set(-1.78, 0.24, side * 0.34);
    sternTip.rotation.y = side * -0.62;
    lakeBoat.add(sternTip);
  }
  // Cross seating thwarts & resting cedar oars
  for (const bx of [-0.75, 0.05, 0.85]) {
    const bench = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 1.18), mats.cedarWood);
    bench.position.set(bx, 0.22, 0);
    bench.receiveShadow = true;
    lakeBoat.add(bench);
  }
  for (const side of [-1, 1]) {
    const oarShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 2.35, 6), mats.cedarWood);
    oarShaft.rotation.z = Math.PI / 2;
    oarShaft.rotation.y = side * 0.14;
    oarShaft.position.set(-0.15, 0.31, side * 0.32);
    lakeBoat.add(oarShaft);
    const oarBlade = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.03, 0.16), mats.cedarWood);
    oarBlade.position.set(-1.18, 0.31, side * 0.45);
    oarBlade.rotation.y = side * 0.14;
    lakeBoat.add(oarBlade);
  }
  // Brass bow lantern resting softly in the boat prow
  const boatLamp = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.22, 6), mats.glowAmber);
  boatLamp.position.set(1.62, 0.36, 0);
  lakeBoat.add(boatLamp);
  group.add(lakeBoat);

  // ---- INSTANCED LAKESIDE REEDS, CATTAILS, WATER-LILIES & SUBMERGED PEBBLES ----
  const reedPositions: [number, number, number][] = [];
  const cattailPositions: [number, number, number][] = [];
  const lilyPositions: [number, number][] = [];
  const lotusPositions: [number, number][] = [];
  const pebblePositions: [number, number, number][] = [];

  for (let i = 0; i < 650; i++) {
    const rx = 29 + rand() * 38;
    const rz = -4 + rand() * 48;
    const groundY = groundHeightAt(rx, rz);
    const rawDepth = WATER_LEVEL - groundY;
    const depth = Math.max(0, rawDepth);
    const nearPier = rx < 47.0 && rx > 34.0 && rz > 21.5 && rz < 29.8;
    const nearBridge = rx > 39 && rx < 56 && rz > 9.5 && rz < 16.5;

    if (depth > 0.05 && depth < 0.56 && !nearPier && !nearBridge && reedPositions.length < 220) {
      reedPositions.push([rx, groundY, rz]);
      if (rand() < 0.36 && cattailPositions.length < 75) {
        cattailPositions.push([rx, groundY, rz]);
      }
    } else if (depth > 0.24 && depth < 1.35 && rz > 16 && !nearPier && lilyPositions.length < 52) {
      lilyPositions.push([rx, rz]);
      if (rand() < 0.32 && lotusPositions.length < 16) {
        lotusPositions.push([rx, rz]);
      }
    } else if (rawDepth > -0.14 && rawDepth < 0.45 && !nearPier && pebblePositions.length < 130) {
      pebblePositions.push([rx, groundY, rz]);
    }
  }

  // Slender swaying reeds using instanced grassTuft material
  const reedGeo = new THREE.ConeGeometry(0.055, 1.35, 4);
  reedGeo.translate(0, 0.65, 0);
  const instReeds = new THREE.InstancedMesh(reedGeo, mats.grassTuft, Math.max(1, reedPositions.length));
  reedPositions.forEach(([rx, ry, rz], idx) => {
    const hScale = 0.72 + rand() * 0.75;
    dummy.position.set(rx, ry - 0.05, rz);
    dummy.rotation.set((rand() - 0.5) * 0.18, rand() * Math.PI * 2, (rand() - 0.5) * 0.18);
    dummy.scale.set(0.85 + rand() * 0.4, hScale, 0.85 + rand() * 0.4);
    dummy.updateMatrix();
    instReeds.setMatrixAt(idx, dummy.matrix);
    tint.setHSL(0.25 + (rand() - 0.5) * 0.05, 0.42, 0.34 + rand() * 0.14);
    instReeds.setColorAt(idx, tint);
  });
  instReeds.instanceMatrix.needsUpdate = true;
  if (instReeds.instanceColor) instReeds.instanceColor.needsUpdate = true;
  instReeds.computeBoundingSphere();
  group.add(instReeds);

  // Velvety dark-brown cattail heads perched atop selected lakeside reeds
  const cattailGeo = new THREE.CylinderGeometry(0.042, 0.042, 0.28, 6);
  const cattailMat = new THREE.MeshStandardMaterial({ color: 0x4b2f1c, roughness: 0.92, metalness: 0.02 });
  const instCattails = new THREE.InstancedMesh(cattailGeo, cattailMat, Math.max(1, cattailPositions.length));
  cattailPositions.forEach(([cx, cy, cz], idx) => {
    dummy.position.set(cx, cy + 1.02 + rand() * 0.32, cz);
    dummy.rotation.set((rand() - 0.5) * 0.12, rand() * Math.PI, (rand() - 0.5) * 0.12);
    dummy.scale.setScalar(0.9 + rand() * 0.25);
    dummy.updateMatrix();
    instCattails.setMatrixAt(idx, dummy.matrix);
  });
  instCattails.instanceMatrix.needsUpdate = true;
  instCattails.computeBoundingSphere();
  group.add(instCattails);

  // Floating emerald water-lily pads resting serenely on the alpine lake surface
  const lilyGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.02, 11, 1, false, 0, Math.PI * 1.84);
  const lilyMat = new THREE.MeshStandardMaterial({ color: 0x2e683b, roughness: 0.46, metalness: 0.04 });
  const instLilies = new THREE.InstancedMesh(lilyGeo, lilyMat, Math.max(1, lilyPositions.length));
  lilyPositions.forEach(([lx, lz], idx) => {
    const sc = 0.68 + rand() * 0.65;
    dummy.position.set(lx, WATER_LEVEL + 0.022, lz);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    dummy.scale.set(sc, 1, sc);
    dummy.updateMatrix();
    instLilies.setMatrixAt(idx, dummy.matrix);
    tint.setHSL(0.33 + (rand() - 0.5) * 0.04, 0.46, 0.3 + rand() * 0.12);
    instLilies.setColorAt(idx, tint);
  });
  instLilies.instanceMatrix.needsUpdate = true;
  if (instLilies.instanceColor) instLilies.instanceColor.needsUpdate = true;
  instLilies.computeBoundingSphere();
  group.add(instLilies);

  // Delicate pale ivory/blush alpine lotus blossoms resting atop lily pads
  const lotusGeo = new THREE.OctahedronGeometry(0.11, 0);
  const lotusMat = new THREE.MeshStandardMaterial({
    color: 0xfff0e6,
    emissive: 0x442a22,
    emissiveIntensity: 0.25,
    roughness: 0.4,
  });
  const instLotuses = new THREE.InstancedMesh(lotusGeo, lotusMat, Math.max(1, lotusPositions.length));
  lotusPositions.forEach(([lx, lz], idx) => {
    dummy.position.set(lx, WATER_LEVEL + 0.085, lz);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    dummy.scale.set(1.1, 0.65, 1.1);
    dummy.updateMatrix();
    instLotuses.setMatrixAt(idx, dummy.matrix);
  });
  instLotuses.instanceMatrix.needsUpdate = true;
  instLotuses.computeBoundingSphere();
  group.add(instLotuses);

  // Smooth river-worn lakeside cobble pebbles visible in the crystal-clear shallows
  const pebbleGeo = new THREE.DodecahedronGeometry(0.24, 1);
  const instPebbles = new THREE.InstancedMesh(pebbleGeo, mats.wetRock, Math.max(1, pebblePositions.length));
  pebblePositions.forEach(([px, py, pz], idx) => {
    const sc = 0.65 + rand() * 1.15;
    dummy.position.set(px, py + 0.04, pz);
    dummy.rotation.set(rand() * Math.PI, rand() * Math.PI, rand() * Math.PI);
    dummy.scale.set(sc * 1.15, sc * 0.45, sc * 0.95);
    dummy.updateMatrix();
    instPebbles.setMatrixAt(idx, dummy.matrix);
  });
  instPebbles.instanceMatrix.needsUpdate = true;
  instPebbles.receiveShadow = true;
  instPebbles.computeBoundingSphere();
  group.add(instPebbles);

  // Soft golden fireflies drifting peacefully over the alpine lake & reed coves at twilight/night
  const fireflyCount = 58;
  const ffPositions = new Float32Array(fireflyCount * 3);
  const ffBase = new Float32Array(fireflyCount * 3);
  for (let i = 0; i < fireflyCount; i++) {
    const ang = rand() * Math.PI * 2;
    const rad = 3.0 + rand() * 15.5;
    const fx = 48 + Math.cos(ang) * rad;
    const fz = 26 + Math.sin(ang) * (rad * 0.85);
    const fy = WATER_LEVEL + 0.45 + rand() * 2.2;
    ffPositions[i * 3] = fx;
    ffPositions[i * 3 + 1] = fy;
    ffPositions[i * 3 + 2] = fz;
    ffBase[i * 3] = fx;
    ffBase[i * 3 + 1] = fy;
    ffBase[i * 3 + 2] = fz;
  }
  const ffGeo = new THREE.BufferGeometry();
  ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPositions, 3));
  const ffMat = new THREE.PointsMaterial({
    color: 0xffe484,
    map: mats.warmGlowTex,
    size: 0.42,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const lakeFireflies = new THREE.Points(ffGeo, ffMat);
  group.add(lakeFireflies);

  // Stone Arch Bridge spanning the clear stream between plunge pool and alpine lake
  const bridge = new THREE.Group();
  const bridgeY = Math.max(WATER_LEVEL + 1.15, groundHeightAt(40, 13));
  bridge.position.set(47, bridgeY - 0.1, 13);
  bridge.rotation.y = -0.18;
  const deck = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.55, 3.8), mats.masonry);
  deck.position.y = 0.25;
  deck.receiveShadow = true;
  deck.castShadow = true;
  bridge.add(deck);
  // Stone support piers descending firmly into the clear riverbed
  for (const bx of [-5.2, 0, 5.2]) {
    const pierSupport = new THREE.Mesh(new THREE.BoxGeometry(1.35, 3.2, 3.4), mats.wetRock);
    pierSupport.position.set(bx, -1.55, 0);
    pierSupport.castShadow = true;
    bridge.add(pierSupport);
  }
  for (const sz of [-1.75, 1.75]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.95, 0.35), mats.masonry);
    rail.position.set(0, 0.9, sz);
    rail.castShadow = true;
    bridge.add(rail);
  }
  group.add(bridge);
  // Solid segmented stone bridge side-railing colliders along bridge yaw (-0.18 rad) so Ayyur never clips through railings
  const bCos = Math.cos(-0.18);
  const bSin = Math.sin(-0.18);
  for (let seg = -6; seg <= 6; seg += 2) {
    for (const side of [-1.78, 1.78]) {
      const rx = 47 + seg * bCos - side * bSin;
      const rz = 13 + seg * bSin + side * bCos;
      collidersCircle.push({ id: `bridge_rail_${seg}_${side > 0 ? 's' : 'n'}`, x: rx, z: rz, radius: 0.42 });
    }
  }

  const sluiceY = groundHeightAt(54, 15);
  const sluiceGroup = new THREE.Group();
  sluiceGroup.position.set(54, sluiceY, 15);
  for (let s = 0; s < 3; s++) {
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.09, 8, 16), mats.bronze);
    wheel.position.set((s - 1) * 1.4, 1.25, 0);
    sluiceGroup.add(wheel);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.4, 0.45), mats.ancientStone);
    post.position.set((s - 1) * 1.4, 0.7, -0.35);
    sluiceGroup.add(post);
  }
  group.add(sluiceGroup);
  collidersBox.push({ id: 'valley_sluice_col', minX: 52.0, maxX: 56.0, minZ: 14.3, maxZ: 15.2, height: 1.5 });
  interactables.push({
    id: 'puzzle_valley_sluices',
    x: 54,
    y: sluiceY + 1.3,
    z: 15,
    radius: 4.2,
    kind: 'puzzle',
    puzzleId: 'valley_water_sluices',
    label: 'موازنة بوابات قناة المياه',
    sublabel: 'لغز تدفق المياه · ختم الوادي',
  });

  // =========================================================================
  // 6. REGION D: SNOW MOUNTAINS (Adrar n'Udfel) — Walk-In Mountain Shelter!
  // =========================================================================
  const shelter = buildAccessibleKasbahInterior({
      id: 'snow_shelter',
      name: 'ملجأ جبال الثلوج',
      hx: -44,
      hz: -40,
      w: 6.2,
      h: 4.4,
      d: 5.4,
      doorSide: 'east',
      theme: 'shelter',
    },
    mats,
    collidersBox,
    interiorZones,
    lightAnchors,
    streamingLod, isSoftwareGl, ownedMaterials);
  group.add(shelter);

  const chimeY = groundHeightAt(-34, -52);
  const chimeGroup = new THREE.Group();
  chimeGroup.position.set(-34, chimeY, -52);
  for (let c = 0; c < 4; c++) {
    const colStone = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.36, 2.2 + c * 0.55, 7),
      mats.snowRock
    );
    colStone.position.set((c - 1.5) * 1.4, (2.2 + c * 0.55) * 0.5, 0);
    chimeGroup.add(colStone);
    const bronzeBell = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.55, 8), mats.bronze);
    bronzeBell.position.set((c - 1.5) * 1.4, 2.3 + c * 0.55, 0);
    chimeGroup.add(bronzeBell);
  }
  group.add(chimeGroup);
  collidersBox.push({ id: 'snow_chimes_col', minX: -36.5, maxX: -31.5, minZ: -52.6, maxZ: -51.4, height: 2.8 });
  interactables.push({
    id: 'puzzle_snow_chimes',
    x: -34,
    y: chimeY + 1.6,
    z: -52,
    radius: 4.5,
    kind: 'puzzle',
    puzzleId: 'snow_sound_chimes',
    label: 'قرع أجراس الرياح الجبلية',
    sublabel: 'لغز الإيقاع الصوتي · ختم الثلوج',
  });

  // =========================================================================
  // 7. REGION E: THE FOG REGION (Tagut Tameqqrant) — 3 Volumetric Fog Beacons
  // =========================================================================
  const fogBeaconCoords: [number, number][] = [
    [36, -34],
    [54, -42],
    [44, -56],
  ];
  const fogBeaconFlames: THREE.Object3D[] = [];
  fogBeaconCoords.forEach(([bx, bz], idx) => {
    const by = groundHeightAt(bx, bz);
    const bg = new THREE.Group();
    bg.position.set(bx, by, bz);
    const brazierPed = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.72, 1.4, 8), mats.ancientStone);
    brazierPed.position.y = 0.7;
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.45, 0.45, 8), mats.bronze);
    bowl.position.y = 1.55;
    const flame = buildVolumetricFlame(mats, 0.9);
    flame.position.y = 1.65;
    flame.visible = false;
    bg.add(brazierPed, bowl, flame);
    group.add(bg);
    fogBeaconFlames.push(flame);
    collidersCircle.push({ id: `fog_beacon_${idx}`, x: bx, z: bz, radius: 0.95 });
    interactables.push({
      id: `fog_beacon_${idx}`,
      x: bx,
      y: by + 1.6,
      z: bz,
      radius: 3.6,
      kind: 'puzzle',
      puzzleId: 'fog_beacon_runes',
      beaconIndex: idx,
      label: `إشعال منارة الضباب ${idx + 1}/3`,
      sublabel: 'لغز الاستكشاف · يبدّد ختم الضباب',
    });
  });

  // =========================================================================
  // 8. REGION F: UNDERGROUND CAVES (Ifri n'Tillas) — Batched Instanced Karst Cavern
  // (Replaces 78 separate cave meshes with 3 InstancedMeshes -> saves 75 draw calls!)
  // =========================================================================
  const caveBoulderGeo = new THREE.DodecahedronGeometry(2.3, 0);
  const speleothemGeo = new THREE.ConeGeometry(0.38, 2.25, 6);
  const caveCrystalGeo = new THREE.ConeGeometry(0.28, 1.35, 5);

  const instCaveBoulders = new THREE.InstancedMesh(caveBoulderGeo, mats.caveRock, 6 * 9);
  const instSpeleothems = new THREE.InstancedMesh(speleothemGeo, mats.caveRock, 6 * 4);
  const instCaveCrystals = new THREE.InstancedMesh(caveCrystalGeo, mats.glowCyan, 6 * 4);

  let bIdx = 0;
  let spIdx = 0;
  let crIdx = 0;
  for (let r = 0; r < 6; r++) {
    const rz = -24 - r * 5.8;
    const ry = groundHeightAt(0, rz);
    const archSpan = 8.8;

    for (let b = 0; b < 9; b++) {
      const theta = (b / 8) * Math.PI;
      const bx = Math.cos(theta) * archSpan;
      const by = ry + Math.sin(theta) * 6.2 + 0.2;
      dummy.position.set(bx, by, rz + Math.sin(r * 2.1 + b) * 0.7);
      dummy.scale.set(
        1.1 + ((b + r) % 3) * 0.2,
        0.85 + (b % 2) * 0.25,
        1.3 + ((r * 2 + b) % 3) * 0.22
      );
      dummy.rotation.set(b * 0.6, r * 0.9, b * 0.4);
      dummy.updateMatrix();
      instCaveBoulders.setMatrixAt(bIdx++, dummy.matrix);
    }

    for (const side of [-1, 1]) {
      // Ceiling stalactite
      dummy.position.set(side * 3.0, ry + 5.75, rz + 0.6);
      dummy.rotation.set(Math.PI, r * 0.8, 0);
      dummy.scale.set(1, 0.9 + (r % 3) * 0.16, 1);
      dummy.updateMatrix();
      instSpeleothems.setMatrixAt(spIdx++, dummy.matrix);

      // Floor stalagmite along outer karst wall
      dummy.position.set(side * (archSpan - 1.35), ry + 0.85, rz - 0.9);
      dummy.rotation.set(0, r * 1.1, side * -0.08);
      dummy.scale.set(1.1, 0.75 + (r % 2) * 0.25, 1.1);
      dummy.updateMatrix();
      instSpeleothems.setMatrixAt(spIdx++, dummy.matrix);

      // Twin bioluminescent cyan cave crystals
      dummy.position.set(side * (archSpan - 1.65), ry + 0.75, rz + 1.4);
      dummy.rotation.set(0.1, r, side * 0.34);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      instCaveCrystals.setMatrixAt(crIdx++, dummy.matrix);

      dummy.position.set(side * (archSpan - 1.25), ry + 0.52, rz + 1.85);
      dummy.rotation.set(-0.22, r + 0.9, side * 0.52);
      dummy.scale.set(0.7, 0.72, 0.7);
      dummy.updateMatrix();
      instCaveCrystals.setMatrixAt(crIdx++, dummy.matrix);
    }
  }
  [instCaveBoulders, instSpeleothems, instCaveCrystals].forEach((m) => {
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
    group.add(m);
  });

  // Cool cyan subterranean cave light anchors (pooled dynamically)
  for (const cz of [-31, -46]) {
    lightAnchors.push({
      x: 0,
      y: groundHeightAt(0, cz) + 3.4,
      z: cz,
      color: 0x52c4e2,
      baseIntensity: 4.4,
      distance: 22,
      decay: 1.45,
      flickerAmp: 0.25,
    });
  }

  // Monumental Tifinagh Symbol Gate separating Caves (-56) from Underground Ancient City (-60)
  const gateY = groundHeightAt(0, -56);
  const gateFrame = new THREE.Group();
  gateFrame.position.set(0, gateY, -56);

  const gPillarL = new THREE.Mesh(new THREE.BoxGeometry(3.2, 8.2, 2.4), mats.ancientStone);
  gPillarL.position.set(-5.8, 4.1, 0);
  const gPillarR = gPillarL.clone();
  gPillarR.position.x = 5.8;
  const gLintel = new THREE.Mesh(new THREE.BoxGeometry(15.2, 2.0, 2.8), mats.ancientStone);
  gLintel.position.set(0, 8.5, 0);
  const gFrieze = new THREE.Mesh(new THREE.BoxGeometry(15.4, 0.9, 2.9), mats.frieze);
  gFrieze.position.set(0, 8.5, 0);

  const caveGateLeft = new THREE.Mesh(new THREE.BoxGeometry(4.2, 7.4, 0.9), mats.ancientStone);
  caveGateLeft.position.set(-2.1, 3.7, 0);
  const caveGateRight = new THREE.Mesh(new THREE.BoxGeometry(4.2, 7.4, 0.9), mats.ancientStone);
  caveGateRight.position.set(2.1, 3.7, 0);

  const plaqueTex = createGlyphPlaqueTexture('ⴰ', true);
  const plaqueMat = new THREE.MeshStandardMaterial({ map: plaqueTex, roughness: 0.65, envMapIntensity: 0.2 });
  const plaque = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.5, 0.18), plaqueMat);
  plaque.position.set(-4.6, 2.4, 1.3);

  gateFrame.add(gPillarL, gPillarR, gLintel, gFrieze, caveGateLeft, caveGateRight, plaque);
  group.add(gateFrame);

  const caveGateCollider: ColliderBox = {
    id: 'cave_tifinagh_gate_col',
    minX: -4.4,
    maxX: 4.4,
    minZ: -57.2,
    maxZ: -54.8,
    active: true,
  };
  collidersBox.push(caveGateCollider);
  collidersBox.push({ id: 'cave_gate_l', minX: -9.5, maxX: -4.2, minZ: -57.5, maxZ: -54.5 });
  collidersBox.push({ id: 'cave_gate_r', minX: 4.2, maxX: 9.5, minZ: -57.5, maxZ: -54.5 });

  interactables.push({
    id: 'puzzle_cave_tifinagh',
    x: 0,
    y: gateY + 1.8,
    z: -53.2,
    radius: 4.8,
    kind: 'puzzle',
    puzzleId: 'cave_tifinagh_lock',
    label: 'فتح بوابة تيفيناغ الصخرية',
    sublabel: 'قفل الرموز العتيقة · يفتح طريق إغرم نْ زيك',
  });

  // =========================================================================
  // 9. REGION G: UNDERGROUND ANCIENT CITY (Ighrem n'Zik, z ~ -84)
  // Recessed cleanly inside sunken amphitheater (no giant torus poking out on horizon!)
  // =========================================================================
  const cityY = groundHeightAt(0, -84);
  const cityGroup = new THREE.Group();
  cityGroup.position.set(0, cityY, -84);

  const plaza = new THREE.Mesh(new THREE.CylinderGeometry(19, 20, 0.4, 24), mats.ancientStone);
  plaza.position.y = 0.05;
  plaza.receiveShadow = true;
  cityGroup.add(plaza);

  for (let p = 0; p < 12; p++) {
    const a = (p / 12) * Math.PI * 2;
    const px = Math.cos(a) * 16.5;
    const pz = Math.sin(a) * 16.5;
    if (pz > 13.5 && Math.abs(px) < 6) continue;
    const colMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.92, 9.2, 10), mats.ancientStone);
    colMesh.position.set(px, 4.6, pz);
    colMesh.castShadow = !isSoftwareGl;
    cityGroup.add(colMesh);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.75, 2.1), mats.frieze);
    cap.position.set(px, 9.4, pz);
    cityGroup.add(cap);

    collidersCircle.push({ id: `city_col_${p}`, x: px, z: -84 + pz, radius: 1.05 });
  }

  // Central Astronomical Astrolabe ("The Amanar Seal")
  const astrolabeRings: THREE.Object3D[] = [];
  const dais = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.8, 0.9, 14), mats.ancientStone);
  dais.position.y = 0.45;
  cityGroup.add(dais);

  for (let r = 0; r < 3; r++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.4 + r * 0.65, 0.09, 8, 32), mats.bronze);
    ring.position.y = 3.2;
    cityGroup.add(ring);
    astrolabeRings.push(ring);
  }
  const sealHeart = new THREE.Mesh(new THREE.OctahedronGeometry(0.68, 0), mats.glowAmber);
  sealHeart.position.y = 3.2;
  const sealHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: mats.warmGlowTex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0.85,
    })
  );
  sealHalo.position.y = 3.2;
  sealHalo.scale.set(4.2, 4.2, 1);
  cityGroup.add(sealHeart, sealHalo);
  astrolabeRings.push(sealHeart);

  // Fallen fluted ruined column drums scattered on the subterranean plaza
  const drumGeo = new THREE.CylinderGeometry(0.68, 0.72, 2.35, 10);
  const fallenDrums: [number, number, number][] = [
    [-8.5, 6.2, 0.5],
    [9.4, 5.4, -0.8],
    [-10.2, -7.8, 1.1],
    [8.2, -9.2, -0.4],
  ];
  fallenDrums.forEach(([fx, fz, frot], idx) => {
    const drum = new THREE.Mesh(drumGeo, mats.ancientStone);
    drum.position.set(fx, 0.76, fz);
    drum.rotation.set(Math.PI / 2, 0, frot);
    cityGroup.add(drum);
    collidersCircle.push({ id: `city_drum_${idx}`, x: fx, z: -84 + fz, radius: 1.15 });
  });

  group.add(cityGroup);

  // Warm golden uplight anchor beneath the subterranean Amanar Astrolabe
  lightAnchors.push({
    x: 0,
    y: cityY + 3.6,
    z: -84,
    color: 0xffb452,
    baseIntensity: 6.2,
    distance: 26,
    decay: 1.35,
    flickerAmp: 0.55,
  });

  interactables.push({
    id: 'puzzle_city_seal',
    x: 0,
    y: cityY + 2.2,
    z: -84,
    radius: 5.0,
    kind: 'puzzle',
    puzzleId: 'city_amanar_seal',
    label: 'إحكام ختم أمانار الأعظم',
    sublabel: 'يتطلب تنشيط المسارات الثلاثة للمدينة',
  });

  // 3 Interactive Subterranean Seal Conduits around the Ancient City
  const conduitOffsets: [number, number][] = [
    [-11.5, -78],
    [11.5, -78],
    [0, -96],
  ];
  const cityConduitCores: THREE.Mesh[] = [];
  conduitOffsets.forEach(([cx, cz], idx) => {
    const cy = groundHeightAt(cx, cz);
    const cg = new THREE.Group();
    cg.position.set(cx, cy, cz);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.85, 1.8, 8), mats.ancientStone);
    base.position.y = 0.9;
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.45, 0),
      new THREE.MeshStandardMaterial({
        color: 0x5c6878,
        emissive: 0x26485e,
        emissiveIntensity: 0.7,
        roughness: 0.3,
      })
    );
    core.position.y = 2.4;
    cg.add(base, core);
    group.add(cg);
    cityConduitCores.push(core);
    collidersCircle.push({ id: `conduit_col_${idx}`, x: cx, z: cz, radius: 0.95 });
    interactables.push({
      id: `city_conduit_${idx}`,
      x: cx,
      y: cy + 1.8,
      z: cz,
      radius: 3.8,
      kind: 'conduit',
      conduitIndex: idx,
      label: `تنشيط مسار الختم ${idx + 1}/3`,
      sublabel: 'آلية جوفية قديمة',
    });
  });

  // =========================================================================
  // 10. SCULPTED INSTANCED MOUNTAIN BOULDERS WITH 100% SOLID PHYSICAL COLLIDERS
  // =========================================================================
  const rockGeo = createSculptedBoulderGeometry(1.15, 2, 2.3);
  const rockCoords: { x: number; z: number; sx: number; sy: number; sz: number }[] = [];
  for (let i = 0; i < 120; i++) {
    const a = rand() * Math.PI * 2;
    const r = 18 + rand() * 88;
    const rx = Math.cos(a) * r;
    const rz = Math.sin(a) * r;
    if (Math.hypot(rx, rz - 36) < 22) continue;
    if (Math.abs(rx) < 8 && rz < -14 && rz > -62) continue;
    if (Math.hypot(rx, rz + 84) < 17) continue;
    // Keep the Alpine Lake, river, waterfall plunge pool & lakeside pier corridor clear of generic hillside rocks
    if (getWaterDepthAt(rx, rz) > 0 || groundHeightAt(rx, rz) < WATER_LEVEL + 0.55) continue;
    if (rx > 31 && rx < 65 && rz > -6 && rz < 43) continue;
    // Never place boulders inside or clipping any walk-in house or shelter footprint
    if (
      interiorZones.some(
        (iz) =>
          rx >= iz.minX - 4.2 &&
          rx <= iz.maxX + 4.2 &&
          rz >= iz.minZ - 4.2 &&
          rz <= iz.maxZ + 4.2
      )
    ) {
      continue;
    }
    rockCoords.push({
      x: rx,
      z: rz,
      sx: 0.7 + rand() * 1.5,
      sy: 0.45 + rand() * 0.95,
      sz: 0.7 + rand() * 1.5,
    });
  }
  const instRocks = new THREE.InstancedMesh(rockGeo, mats.rock, rockCoords.length);
  rockCoords.forEach((rc, i) => {
    const ry = groundHeightAt(rc.x, rc.z);
    // Embed boulder base cleanly into terrain slopes so rocks never float on hillsides
    dummy.position.set(rc.x, ry - rc.sy * 0.12, rc.z);
    dummy.rotation.set(rand() * Math.PI, rand() * Math.PI, rand() * Math.PI);
    dummy.scale.set(rc.sx, rc.sy, rc.sz);
    dummy.updateMatrix();
    instRocks.setMatrixAt(i, dummy.matrix);
    const isSnow = getBiomeAt(rc.x, rc.z) === 'snow_mountains';
    tint.setHex(isSnow ? 0x9ab0c4 : 0x4b4c4f);
    tint.offsetHSL(0, 0, (rand() - 0.5) * 0.08);
    instRocks.setColorAt(i, tint);
    // Guarantee physical collision on EVERY mountain boulder (no walking through rocks!)
    collidersCircle.push({ id: `rock_${i}`, x: rc.x, z: rc.z, radius: Math.max(rc.sx, rc.sz) * 0.85 });
  });
  instRocks.instanceMatrix.needsUpdate = true;
  if (instRocks.instanceColor) instRocks.instanceColor.needsUpdate = true;
  instRocks.computeBoundingSphere();
  group.add(instRocks);

  // =========================================================================
  // 11. WORLD CLUE TABLETS & RESOURCE PICKUPS
  // =========================================================================
  WORLD_CLUES.forEach((clue) => {
    const cy = groundHeightAt(clue.x, clue.z);
    const cg = new THREE.Group();
    cg.position.set(clue.x, cy, clue.z);
    const stele = new THREE.Mesh(new THREE.BoxGeometry(0.72, 1.32, 0.24), mats.ancientStone);
    stele.position.y = 0.66;
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), mats.glowAmber);
    gem.position.y = 1.52;
    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: mats.warmGlowTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        opacity: 0.55,
      })
    );
    halo.position.y = 1.52;
    halo.scale.set(0.9, 0.9, 1);
    cg.add(stele, gem, halo);
    group.add(cg);
    clueMeshes.set(clue.id, gem);
    collidersCircle.push({ id: `stele_${clue.id}`, x: clue.x, z: clue.z, radius: 0.45 });

    interactables.push({
      id: clue.id,
      x: clue.x,
      y: cy + 1.2,
      z: clue.z,
      radius: 3.4,
      kind: 'clue',
      clueId: clue.id,
      label: `فحص: ${clue.title}`,
      sublabel: clue.biome,
      mesh: cg,
    });
  });

  const pickups: { id: string; itemId: string; label: string; x: number; z: number }[] = [
    { id: 'pickup_salve_1', itemId: 'item_thyme_salve', label: 'التقاط مرهم زعتر الأطلس', x: 8.2, z: 23.2 },
    { id: 'pickup_tea_1', itemId: 'item_spiced_tea', label: 'التقاط قارورة الشاي الجبلي الساخن', x: -41, z: -36 },
    { id: 'pickup_cell_1', itemId: 'item_cell_charge', label: 'التقاط بطارية الدينامو الاستكشافية', x: 38, z: 16 },
    { id: 'pickup_salve_2', itemId: 'item_thyme_salve', label: 'جمع أعشاب الكهوف العلاجية', x: 4, z: -44 },
  ];
  pickups.forEach((pk) => {
    const py = groundHeightAt(pk.x, pk.z);
    const crate = new THREE.Group();
    crate.position.set(pk.x, py, pk.z);
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.45, 0.5), mats.cedarWood);
    box.position.y = 0.23;
    const glint = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), mats.glowCyan);
    glint.position.y = 0.72;
    crate.add(box, glint);
    group.add(crate);
    interactables.push({
      id: pk.id,
      x: pk.x,
      y: py + 0.6,
      z: pk.z,
      radius: 3.0,
      kind: 'pickup',
      pickupItemId: pk.itemId,
      label: pk.label,
      sublabel: 'إمداد بقاء',
      mesh: crate,
    });
  });

  // =========================================================================
  // 12. DUAL POOLED ATMOSPHERIC PARTICLES (Dynamic Rain/Snow + Hearth Embers & Drifting Leaves)
  // =========================================================================
  const particleCount = 460;
  const pPositions = new Float32Array(particleCount * 3);
  const pBase = new Float32Array(particleCount * 3);
  for (let i = 0; i < particleCount; i++) {
    const px = (rand() - 0.5) * 195;
    const pz = (rand() - 0.5) * 195;
    const py = groundHeightAt(px, pz) + 1.0 + rand() * 16.0;
    pPositions[i * 3] = px;
    pPositions[i * 3 + 1] = py;
    pPositions[i * 3 + 2] = pz;
    pBase[i * 3] = px;
    pBase[i * 3 + 1] = py;
    pBase[i * 3 + 2] = pz;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
  const pMat = new THREE.PointsMaterial({
    color: 0xd9e6f4,
    map: mats.warmGlowTex,
    size: 0.36,
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const ambientParticles = new THREE.Points(pGeo, pMat);
  group.add(ambientParticles);

  // Rising warm campfire embers around Safe Hearths + drifting forest dust/leaf motes
  const emberCount = 180;
  const ePositions = new Float32Array(emberCount * 3);
  const eBase = new Float32Array(emberCount * 3);
  for (let i = 0; i < emberCount; i++) {
    let ex: number;
    let ez: number;
    if (i < 110) {
      const h = SAFE_HEARTHS[i % SAFE_HEARTHS.length];
      const ang = rand() * Math.PI * 2;
      const rad = 0.25 + rand() * 2.8;
      ex = h.x + Math.cos(ang) * rad;
      ez = h.z + Math.sin(ang) * rad;
    } else {
      ex = (rand() - 0.5) * 140;
      ez = (rand() - 0.5) * 140;
    }
    const ey = groundHeightAt(ex, ez) + 0.4 + rand() * 6.5;
    ePositions[i * 3] = ex;
    ePositions[i * 3 + 1] = ey;
    ePositions[i * 3 + 2] = ez;
    eBase[i * 3] = ex;
    eBase[i * 3 + 1] = ey;
    eBase[i * 3 + 2] = ez;
  }
  const eGeo = new THREE.BufferGeometry();
  eGeo.setAttribute('position', new THREE.BufferAttribute(ePositions, 3));
  const eMat = new THREE.PointsMaterial({
    color: 0xffb662,
    map: mats.warmGlowTex,
    size: 0.28,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const emberLeafParticles = new THREE.Points(eGeo, eMat);
  group.add(emberLeafParticles);

  // =========================================================================
  // 13. SECRET SHRINES, CLIMBABLE TERRACES, BRAZIERS, CHESTS, BANNERS & STARS
  // =========================================================================
  const landmarks = buildWorldLandmarks(
    group,
    mats,
    collidersCircle,
    interactables,
    lightAnchors,
    buildVolumetricFlame
  );

  // Ensure the village father's letter clue sits visibly on the elevated watchtower terrace!
  const fatherClueInteract = interactables.find((i) => i.id === 'clue_father_letter');
  const villageTerrace = landmarks.climbPlatforms.find((p) => p.id === 'ledge_village_terrace');
  if (fatherClueInteract && villageTerrace && fatherClueInteract.mesh) {
    fatherClueInteract.mesh.position.y = villageTerrace.topY;
    fatherClueInteract.y = villageTerrace.topY + 1.2;
  }

  return {
    group,
    collidersCircle,
    collidersBox,
    interiorZones,
    streamingLod,
    interactables,
    villageDoorMesh,
    villageDoorCollider,
    caveGateLeft,
    caveGateRight,
    caveGateCollider,
    fogBeaconFlames,
    cityConduitCores,
    astrolabeRings,
    waterfallMesh,
    riverMesh,
    lakeBoat,
    lakeFireflies,
    lakeFireflyBasePositions: ffBase,
    hearthFlames,
    lightAnchors,
    ambientParticles,
    particleBasePositions: pBase,
    emberLeafParticles,
    emberBasePositions: eBase,
    clueMeshes,
    mirrorHeads,
    skyDome,
    mistSprites,
    waterfallSpraySprites,
    lodObjects,
    scalableInstances: [
      { mesh: instGrass, maxCount: grassCount },
      { mesh: instShrubs, maxCount: shrubCount },
      { mesh: instCobbles, maxCount: cobblePositions.length },
      { mesh: instRoots, maxCount: rootTreeLimit * 3 },
      { mesh: instBranches, maxCount: rootTreeLimit * 2 },
      { mesh: instReeds, maxCount: Math.max(1, reedPositions.length) },
      { mesh: instLilies, maxCount: Math.max(1, lilyPositions.length) },
      { mesh: instLotuses, maxCount: Math.max(1, lotusPositions.length) },
      { mesh: instPebbles, maxCount: Math.max(1, pebblePositions.length) },
      { mesh: instRocks, maxCount: rockCoords.length },
    ],
    landmarks,
    dispose: (() => {
      let worldDisposed = false;
      return () => {
        if (worldDisposed) return;
        worldDisposed = true;
        landmarks.dispose();
        ownedMaterials.forEach((m) => m.dispose());
        const geometries = new Set<THREE.BufferGeometry>();
        group.traverse((obj) => {
          const geom = (obj as THREE.Mesh | THREE.Points | THREE.Line).geometry;
          if (geom) geometries.add(geom);
        });
        geometries.forEach((g) => g.dispose());
      };
    })(),
  };
}
