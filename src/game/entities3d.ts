import * as THREE from 'three';
import {
  AyyurClipName,
  computeAyyurAnimationWeights,
  disposeObject3DResources,
  loadAyyurGlb,
  LoadedAyyurGlb,
  computeAyyurVitalPosture,
  computeAyyurSlopeLeanAngle,
  computeWindCloakSway,
} from './ayyurCharacter';
import { CreatureArchetype, CreatureState } from './types';
import { WorldMaterialLibrary } from './materials';

export interface PlayerRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  glbModel: THREE.Group | null;
  mixer: THREE.AnimationMixer | null;
  actions: Record<AyyurClipName, THREE.AnimationAction> | null;
  bones: Map<string, THREE.Bone>;
  animWeights: Record<AyyurClipName, number>;
  activeClipName: AyyurClipName;
  characterLoaded: boolean;
  readyPromise: Promise<void>;
  lanternMesh: THREE.Group;
  lanternLight: THREE.PointLight;
  lanternHalo: THREE.Sprite;
  flashlightSpot: THREE.SpotLight;
  flashlightTarget: THREE.Object3D;
  flashlightBeam: THREE.Mesh;
  amuletMesh: THREE.Mesh;
  maskMesh: THREE.Mesh;
  pulseRing: THREE.Mesh;
  idlePhase: number;
  lanternCarryBlend: number;
  turnBank: number;
  squashY: number;
  slopePitch: number;
  gaitPhase: number;
  dispose: () => void;
}

export interface NpcRig {
  id: 'taslit' | 'aksel' | 'guardian' | 'idir';
  name: string;
  root: THREE.Group;
  upperBody: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  accentProp: THREE.Object3D;
  x: number;
  z: number;
  dispose: () => void;
}

export interface CreatureRig {
  id: string;
  archetype: CreatureArchetype;
  root: THREE.Group;
  body: THREE.Group;
  limbs: THREE.Object3D[];
  telegraphRing: THREE.Mesh;
  flashMaterials: THREE.MeshStandardMaterial[];
  baseEmissiveColors: number[];
  dispose: () => void;
}

function makeContactShadow(mat: THREE.MeshBasicMaterial, radius: number): THREE.Mesh {
  const geo = new THREE.CircleGeometry(radius, 20);
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 0.025;
  mesh.renderOrder = 1;
  return mesh;
}

/**
 * Creates a smooth organic LatheGeometry draped robe/mantle profile.
 */
function createDrapedCloakGeometry(
  topR: number,
  bottomR: number,
  height: number,
  arc = Math.PI * 1.45
): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [];
  const steps = 8;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const r = topR + (bottomR - topR) * Math.pow(t, 1.15) + Math.sin(t * Math.PI * 2) * 0.015;
    pts.push(new THREE.Vector2(r, height * (1 - t)));
  }
  return new THREE.LatheGeometry(pts, 14, -arc * 0.5, arc);
}

/**
 * Helper to build a sculpted anatomical human head with jaw taper, neck, ears,
 * nose bridge, brow, eyes, and optional hair/beard.
 */
function buildSculptedHumanHead(opts: {
  skinMat: THREE.Material;
  hairMat: THREE.Material;
  eyeMat: THREE.Material;
  beard?: boolean;
  hairStyle: 'windswept' | 'headscarf' | 'beanie' | 'mask';
  headwearMat?: THREE.Material;
  trimMat?: THREE.Material;
  ownedMaterials?: THREE.Material[];
}): THREE.Group {
  const head = new THREE.Group();

  // Neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.066, 0.13, 10), opts.skinMat);
  neck.position.set(0, -0.04, -0.005);
  head.add(neck);

  // Cranium + tapered jaw/chin (true ovoid human head, not a sphere!)
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.112, 16, 14), opts.skinMat);
  cranium.scale.set(0.92, 1.06, 0.98);
  cranium.position.set(0, 0.11, 0);
  cranium.castShadow = true;
  head.add(cranium);

  const jaw = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.056, 0.11, 12), opts.skinMat);
  jaw.scale.set(0.92, 1.0, 1.05);
  jaw.position.set(0, 0.04, 0.015);
  head.add(jaw);

  const chin = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), opts.skinMat);
  chin.scale.set(0.95, 0.78, 0.9);
  chin.position.set(0, -0.002, 0.035);
  head.add(chin);

  if (opts.hairStyle !== 'mask') {
    // Sculpted ears & cheekbones
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), opts.skinMat);
      ear.scale.set(0.42, 1.38, 0.85);
      ear.position.set(side * 0.102, 0.095, -0.004);
      head.add(ear);

      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 6), opts.skinMat);
      cheek.scale.set(1.0, 0.82, 0.72);
      cheek.position.set(side * 0.056, 0.084, 0.078);
      head.add(cheek);
    }

    // Brow ridge, nasal bridge & nostrils
    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.078, 4, 6), opts.skinMat);
    brow.rotation.z = Math.PI / 2;
    brow.position.set(0, 0.132, 0.096);
    head.add(brow);

    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.052, 7), opts.skinMat);
    nose.rotation.x = Math.PI * 0.42;
    nose.position.set(0, 0.092, 0.111);
    head.add(nose);

    const noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), opts.skinMat);
    noseTip.position.set(0, 0.082, 0.118);
    head.add(noseTip);

    // Realistic layered eyes: sclera + iris/pupil + upper eyelid + eyebrow
    const scleraMat = new THREE.MeshStandardMaterial({
      color: 0xe6dfd6,
      roughness: 0.25,
      metalness: 0.04,
      envMapIntensity: 0.3,
    });
    opts.ownedMaterials?.push(scleraMat);
    for (const side of [-1, 1]) {
      const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.0135, 10, 8), scleraMat);
      sclera.scale.set(1.15, 0.82, 0.8);
      sclera.position.set(side * 0.036, 0.113, 0.094);
      head.add(sclera);

      const iris = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 8, 6), opts.eyeMat);
      iris.position.set(side * 0.036, 0.113, 0.103);
      head.add(iris);

      const lid = new THREE.Mesh(new THREE.CapsuleGeometry(0.0055, 0.022, 4, 6), opts.skinMat);
      lid.rotation.z = Math.PI / 2;
      lid.position.set(side * 0.036, 0.122, 0.098);
      head.add(lid);

      const eyebrow = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.0075, 0.011), opts.hairMat);
      eyebrow.position.set(side * 0.037, 0.134, 0.102);
      eyebrow.rotation.z = side * -0.07;
      head.add(eyebrow);
    }

    // Modeled mouth / lips contour
    const lipMat = new THREE.MeshStandardMaterial({
      color: 0x865445,
      roughness: 0.65,
      metalness: 0.02,
      envMapIntensity: 0.14,
    });
    opts.ownedMaterials?.push(lipMat);
    const lips = new THREE.Mesh(new THREE.CapsuleGeometry(0.007, 0.028, 4, 6), lipMat);
    lips.rotation.z = Math.PI / 2;
    lips.position.set(0, 0.052, 0.095);
    head.add(lips);

    // Subtle trimmed jawline beard & mustache (leaves cheeks, eyes & lips cleanly readable)
    if (opts.beard) {
      const mustache = new THREE.Mesh(new THREE.CapsuleGeometry(0.007, 0.036, 4, 6), opts.hairMat);
      mustache.rotation.z = Math.PI / 2;
      mustache.position.set(0, 0.062, 0.097);
      head.add(mustache);

      const beardJaw = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.056, 0.052, 12), opts.hairMat);
      beardJaw.scale.set(0.93, 1.0, 1.04);
      beardJaw.position.set(0, 0.012, 0.022);
      head.add(beardJaw);

      const beardChin = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 8), opts.hairMat);
      beardChin.scale.set(0.95, 0.78, 0.94);
      beardChin.position.set(0, -0.008, 0.038);
      head.add(beardChin);
    }
  }

  // Hair / Headwear styles
  if (opts.hairStyle === 'windswept') {
    // Full sculpted dark windswept hair crown + nape + side locks (leaves forehead clear!)
    const hairCrown = new THREE.Mesh(
      new THREE.SphereGeometry(0.118, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.52),
      opts.hairMat
    );
    hairCrown.scale.set(0.95, 1.02, 1.02);
    hairCrown.position.set(0, 0.135, -0.012);
    hairCrown.rotation.x = -0.22;
    head.add(hairCrown);

    // Layered back hair locks covering the nape cleanly
    const backHair = new THREE.Mesh(new THREE.SphereGeometry(0.108, 12, 10), opts.hairMat);
    backHair.scale.set(0.96, 1.02, 0.72);
    backHair.position.set(0, 0.088, -0.048);
    head.add(backHair);

    const napeHair = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.066, 0.075, 10), opts.hairMat);
    napeHair.scale.set(1.0, 1.0, 0.68);
    napeHair.position.set(0, 0.025, -0.055);
    head.add(napeHair);

    // Swept front hair tuft
    const tuft1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.075, 5, 8), opts.hairMat);
    tuft1.rotation.set(0.25, 0.15, 1.15);
    tuft1.position.set(-0.025, 0.195, 0.048);
    const tuft2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.065, 5, 8), opts.hairMat);
    tuft2.rotation.set(0.2, -0.25, 1.38);
    tuft2.position.set(0.04, 0.188, 0.042);
    head.add(tuft1, tuft2);
  } else if (opts.hairStyle === 'headscarf' && opts.headwearMat) {
    // Traditional Middle Atlas draped headscarf framing the face
    const wrap = new THREE.Mesh(
      new THREE.SphereGeometry(0.126, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.72),
      opts.headwearMat
    );
    wrap.position.set(0, 0.115, -0.012);
    wrap.rotation.x = -0.26;
    head.add(wrap);

    const band = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.018, 8, 16), opts.trimMat ?? opts.headwearMat);
    band.rotation.x = Math.PI * 0.44;
    band.position.set(0, 0.155, 0.005);
    head.add(band);

    const veilBack = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.13, 0.22, 10, 1, true, Math.PI * 0.6, Math.PI * 0.8), opts.headwearMat);
    veilBack.position.set(0, 0.02, -0.02);
    head.add(veilBack);
  } else if (opts.hairStyle === 'beanie' && opts.headwearMat) {
    // Knitted mountain explorer cap
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.122, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
      opts.headwearMat
    );
    cap.position.set(0, 0.125, -0.006);
    cap.rotation.x = -0.14;
    head.add(cap);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.108, 0.022, 8, 16), opts.trimMat ?? opts.headwearMat);
    rim.rotation.x = Math.PI * 0.48;
    rim.position.set(0, 0.135, 0);
    head.add(rim);
  } else if (opts.hairStyle === 'mask' && opts.headwearMat) {
    // Ceremonial carved bronze funerary helm/mask for The Ancient Guardian
    const helm = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.102, 0.28, 8), opts.headwearMat);
    helm.position.set(0, 0.115, 0);
    head.add(helm);
    const crown = new THREE.Mesh(new THREE.ConeGeometry(0.128, 0.14, 8), opts.trimMat ?? opts.headwearMat);
    crown.position.set(0, 0.31, 0);
    head.add(crown);
    for (const side of [-1, 1]) {
      const slit = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.014, 0.02), opts.eyeMat);
      slit.position.set(side * 0.04, 0.12, 0.112);
      head.add(slit);
    }
  }

  return head;
}

/**
 * Builds an articulated 3D human hand with contoured palm, thumb, and 4 fingers
 * (can be posed relaxed or gripping a lantern/staff).
 */
function buildArticulatedHand(
  skinMat: THREE.Material,
  side: -1 | 1,
  gripping: boolean
): THREE.Group {
  const hand = new THREE.Group();
  const palm = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.068, 0.032), skinMat);
  palm.position.set(0, -0.034, 0);
  hand.add(palm);

  // Opposable angled thumb
  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.009, 0.032, 4, 6), skinMat);
  thumb.position.set(side * -0.031, -0.038, 0.016);
  thumb.rotation.set(gripping ? 0.6 : 0.2, 0, side * (gripping ? 0.35 : 0.55));
  hand.add(thumb);

  // 4 sculpted fingers with natural length gradation & curl
  const fingerLens = [0.042, 0.048, 0.045, 0.035];
  for (let f = 0; f < 4; f++) {
    const fx = (f - 1.5) * 0.0145;
    const fLen = fingerLens[f];
    const finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.007, fLen, 4, 6), skinMat);
    const curl = gripping ? 1.15 : 0.22 + f * 0.05;
    finger.position.set(fx, -0.068 - Math.cos(curl) * fLen * 0.45, Math.sin(curl) * fLen * 0.45);
    finger.rotation.x = -curl;
    hand.add(finger);
  }
  return hand;
}

// Reusable zero-GC scratch quaternions/eulers for bone animation overrides
const _carryEuler = new THREE.Euler();
const _carryQuat = new THREE.Quaternion();
const _fingerEuler = new THREE.Euler();
const _fingerQuat = new THREE.Quaternion();

/**
 * Loads Ayyur (Protagonist) from the genuine sculpted & skeletal-rigged glTF 2.0 binary
 * model (/assets/models/ayyur.glb) via GLTFLoader, binds THREE.AnimationMixer across all
 * 6 embedded clips (Idle, Walk, Run, CrouchIdle, CrouchWalk, Jump), and mounts gameplay
 * equipment (brass lantern, fog respirator mask, protective silver amulet) onto real bones.
 */
export function buildPlayerRig(
  mats: WorldMaterialLibrary,
  maxAnisotropy = 4,
  onModelLoaded?: () => void
): PlayerRig {
  const root = new THREE.Group();
  root.name = 'Ayyur_PlayerRoot';
  root.add(makeContactShadow(mats.contactShadow, 0.72));

  const bodyGroup = new THREE.Group();
  bodyGroup.name = 'Ayyur_BodyGroup';
  root.add(bodyGroup);

  const leather = new THREE.MeshStandardMaterial({
    color: 0x3a2417,
    roughness: 0.56,
    metalness: 0.14,
    envMapIntensity: 0.28,
  });

  const silverMat = new THREE.MeshStandardMaterial({
    color: 0xd4dae2,
    roughness: 0.24,
    metalness: 0.9,
    envMapIntensity: 0.85,
  });

  // -------------------------------------------------------------------------
  // BONE-MOUNTABLE SURVIVAL EQUIPMENT (Attached to real GLB skeleton bones)
  // -------------------------------------------------------------------------
  // 1. Ornate Brass Filigree Discovery Lantern (attaches to RightHand bone)
  const lanternMesh = new THREE.Group();
  lanternMesh.name = 'Ayyur_DiscoveryLantern';
  lanternMesh.position.set(0.0, -0.075, 0.032);
  const handleLoop = new THREE.Mesh(
    new THREE.TorusGeometry(0.044, 0.007, 8, 16, Math.PI),
    mats.bronze
  );
  handleLoop.position.y = 0.012;
  const lanternCap = new THREE.Mesh(new THREE.ConeGeometry(0.078, 0.072, 6), mats.bronze);
  lanternCap.position.y = -0.038;
  const lanternCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.044, 0.04, 0.135, 6),
    mats.glowAmber
  );
  lanternCore.position.y = -0.13;
  const lanternBase = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.07, 0.038, 6), mats.bronze);
  lanternBase.position.y = -0.208;
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.148, 6), mats.wroughtIron);
    bar.position.set(Math.cos(a) * 0.052, -0.13, Math.sin(a) * 0.052);
    lanternMesh.add(bar);
  }
  const lanternHaloMat = new THREE.SpriteMaterial({
    map: mats.warmGlowTex,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    opacity: 0.78,
  });
  const lanternHalo = new THREE.Sprite(lanternHaloMat);
  lanternHalo.position.y = -0.13;
  lanternHalo.scale.set(0.88, 0.88, 0.88);
  lanternMesh.add(handleLoop, lanternCap, lanternCore, lanternBase, lanternHalo);

  // 2. Equipable Leather-and-Brass Mountain Fog Respirator Mask (attaches to Head bone)
  const maskMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.046, 0.064, 6, 10), leather);
  maskMesh.rotation.z = Math.PI / 2;
  maskMesh.position.set(0, 0.032, 0.098);
  const maskFilter = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.03, 10), mats.bronze);
  maskFilter.rotation.x = Math.PI / 2;
  maskFilter.position.set(0, 0, 0.038);
  maskMesh.add(maskFilter);
  maskMesh.visible = false;

  // 3. Protective Silver Amazigh Amulet Pendant (attaches to Spine2 bone)
  const amuletMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.038, 0), silverMat);
  amuletMesh.position.set(0, 0.0, 0.174);
  amuletMesh.visible = false;

  // 4. Dynamic PointLight, Signal Flashlight SpotLight + Volumetric Beam, Pulse Ring
  const lanternLight = new THREE.PointLight(0xffa442, 6.2, 24, 1.55);
  lanternLight.position.set(-0.36, 1.24, 0.44);
  root.add(lanternLight);

  const flashlightSpot = new THREE.SpotLight(0xdaf0ff, 12.5, 48, Math.PI / 5.2, 0.52, 1.25);
  flashlightSpot.position.set(-0.24, 1.48, 0.35);
  const flashlightTarget = new THREE.Object3D();
  flashlightTarget.position.set(0, 1.1, 14);
  root.add(flashlightSpot, flashlightTarget);
  flashlightSpot.target = flashlightTarget;
  flashlightSpot.visible = false;

  const beamGeo = new THREE.ConeGeometry(2.35, 11.5, 18, 1, true);
  beamGeo.translate(0, -5.75, 0);
  beamGeo.rotateX(-Math.PI / 2);
  const beamMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color(0xcce8ff) },
      uOpacity: { value: 0.14 },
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
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      void main() {
        float edge = pow(abs(dot(vNormalView, vViewDir)), 1.5);
        float along = smoothstep(0.0, 0.92, vUv.y) * (1.0 - smoothstep(0.88, 1.0, vUv.y));
        gl_FragColor = vec4(uColor, edge * along * uOpacity);
      }
    `,
  });
  const flashlightBeam = new THREE.Mesh(beamGeo, beamMat);
  flashlightBeam.position.copy(flashlightSpot.position);
  flashlightBeam.visible = false;
  root.add(flashlightBeam);

  const pulseGeo = new THREE.RingGeometry(0.82, 1.08, 40);
  pulseGeo.rotateX(-Math.PI / 2);
  const pulseMat = new THREE.MeshBasicMaterial({
    color: 0xf0ad4c,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const pulseRing = new THREE.Mesh(pulseGeo, pulseMat);
  pulseRing.position.y = 0.32;
  pulseRing.visible = false;
  root.add(pulseRing);

  const rig: PlayerRig = {
    root,
    bodyGroup,
    glbModel: null,
    mixer: null,
    actions: null,
    bones: new Map(),
    animWeights: {
      Idle: 1,
      Walk: 0,
      Run: 0,
      CrouchIdle: 0,
      CrouchWalk: 0,
      Jump: 0,
      Climb: 0,
      Interact: 0,
      PulseCast: 0,
    },
    activeClipName: 'Idle',
    characterLoaded: false,
    readyPromise: Promise.resolve(),
    lanternMesh,
    lanternLight,
    lanternHalo,
    flashlightSpot,
    flashlightTarget,
    flashlightBeam,
    amuletMesh,
    maskMesh,
    pulseRing,
    idlePhase: 0,
    lanternCarryBlend: 1,
    turnBank: 0,
    squashY: 1,
    slopePitch: 0,
    gaitPhase: -1,
    dispose: () => {
      if (rig.mixer && rig.glbModel) {
        rig.mixer.stopAllAction();
        rig.mixer.uncacheRoot(rig.glbModel);
      }
      leather.dispose();
      silverMat.dispose();
      lanternHaloMat.dispose();
      beamMat.dispose();
      beamGeo.dispose();
      pulseMat.dispose();
      pulseGeo.dispose();
      if (rig.glbModel) {
        disposeObject3DResources(rig.glbModel);
      }
    },
  };

  // Load genuine sculpted & rigged GLB character asynchronously via GLTFLoader
  rig.readyPromise = loadAyyurGlb(maxAnisotropy)
    .then((loaded: LoadedAyyurGlb) => {
      rig.glbModel = loaded.scene;
      rig.mixer = loaded.mixer;
      rig.actions = loaded.actions;
      rig.bones = loaded.bones;
      rig.characterLoaded = true;
      bodyGroup.add(loaded.scene);

      // Mount survival gear directly to Ayyur's real skeletal bones
      const rightHand = loaded.bones.get('RightHand');
      if (rightHand) {
        rightHand.add(lanternMesh);
      } else {
        bodyGroup.add(lanternMesh);
      }

      const headBone = loaded.bones.get('Head');
      if (headBone) {
        headBone.add(maskMesh);
      }

      const spine2Bone = loaded.bones.get('Spine2');
      if (spine2Bone) {
        spine2Bone.add(amuletMesh);
      }

      if (typeof document !== 'undefined' && document.body) {
        document.body.setAttribute('data-character-loaded', 'true');
      }
      onModelLoaded?.();
    })
    .catch((err) => {
      console.error('Failed to load Ayyur GLB model:', err);
    });

  return rig;
}

const ALL_CLIPS: AyyurClipName[] = [
  'Idle',
  'Walk',
  'Run',
  'CrouchIdle',
  'CrouchWalk',
  'Jump',
  'Climb',
  'Interact',
  'PulseCast',
];

const RIGHT_FINGER_CURL_BONES: Array<{ name: string; curl: number }> = [
  { name: 'RightIndex1', curl: 0.92 },
  { name: 'RightIndex2', curl: 1.05 },
  { name: 'RightMiddle1', curl: 0.98 },
  { name: 'RightMiddle2', curl: 1.1 },
  { name: 'RightRing1', curl: 0.96 },
  { name: 'RightRing2', curl: 1.08 },
  { name: 'RightPinky1', curl: 0.9 },
  { name: 'RightPinky2', curl: 1.02 },
];

export function animatePlayerRig(
  rig: PlayerRig,
  dt: number,
  horizontalSpeed: number,
  isGrounded: boolean,
  isCrouching: boolean,
  lanternOn: boolean,
  flashlightOn: boolean,
  maskOn: boolean,
  amuletOn: boolean,
  turnVelocity = 0,
  extra?: {
    isClimbing?: boolean;
    interactTimer?: number;
    pulseCastTimer?: number;
    headLookYaw?: number;
    uphillGrade?: number;
    stamina?: number;
    temperature?: number;
    health?: number;
    windStrength?: number;
    isSprinting?: boolean;
  }
) {
  rig.idlePhase += dt * 1.75;

  const isClimbing = Boolean(extra?.isClimbing);
  const interactTimer = extra?.interactTimer ?? 0;
  const pulseCastTimer = extra?.pulseCastTimer ?? 0;
  const headLookYaw = extra?.headLookYaw ?? 0;
  const uphillGrade = extra?.uphillGrade ?? 0;

  const move = Math.min(1, horizontalSpeed / 4.5);
  const desiredBank = isClimbing
    ? 0
    : THREE.MathUtils.clamp(turnVelocity * 0.052 * move, -0.14, 0.14);
  rig.turnBank = THREE.MathUtils.damp(rig.turnBank, desiredBank, 9, dt);

  // Realistic mountain posture: lean forward into uphill ascents and brace slightly back on steep descents
  const desiredSlopePitch = computeAyyurSlopeLeanAngle(
    uphillGrade,
    horizontalSpeed,
    isGrounded,
    isClimbing,
    crouching
  );
  rig.slopePitch = THREE.MathUtils.damp(rig.slopePitch, desiredSlopePitch, 7.5, dt);

  // Subtle physiological breathing heave, fatigue hunch & cold shoulder shiver
  const vitalPosture = computeAyyurVitalPosture(
    extra?.stamina ?? 100,
    extra?.temperature ?? 36.8,
    extra?.health ?? 100,
    rig.idlePhase
  );
  rig.bodyGroup.position.y = vitalPosture.breathHeaveY;
  rig.bodyGroup.rotation.z = rig.turnBank + vitalPosture.shoulderShiverZ;
  rig.bodyGroup.rotation.x = rig.slopePitch + vitalPosture.fatigueHunchX;

  // Dynamic Atlas mountain wind & sprint sway for Ayyur's cloak/scarf, pendant, and lantern
  const cloakSway = computeWindCloakSway(
    extra?.windStrength ?? 0,
    horizontalSpeed,
    Boolean(extra?.isSprinting),
    rig.idlePhase
  );
  rig.amuletMesh.rotation.x = cloakSway.swayPitchX * 0.65;
  rig.amuletMesh.rotation.z = cloakSway.swayRollZ * 0.75;
  rig.lanternMesh.rotation.z += cloakSway.swayRollZ * 0.25;
  const cloakBone = rig.bones.get('cloak') ?? rig.bones.get('scarf') ?? rig.bones.get('Cape');
  if (cloakBone) {
    cloakBone.rotation.x = cloakSway.swayPitchX;
    cloakBone.rotation.z = cloakSway.swayRollZ;
  }

  // Subtle landing/jump vertical impulse squash & recovery
  rig.squashY = THREE.MathUtils.damp(rig.squashY, 1.0, 11, dt);
  rig.bodyGroup.scale.set(
    1 + (1 - rig.squashY) * 0.06,
    rig.squashY,
    1 + (1 - rig.squashY) * 0.06
  );
  rig.bodyGroup.rotation.z = rig.turnBank;

  // Drive GLB skeletal AnimationMixer across all 9 embedded clips
  if (rig.mixer && rig.actions) {
    const target = computeAyyurAnimationWeights({
      horizontalSpeed,
      isGrounded,
      isCrouching,
      isClimbing,
      interactTimer,
      pulseCastTimer,
    });

    let topClip: AyyurClipName = 'Idle';
    let topWeight = -1;
    for (const name of ALL_CLIPS) {
      const nextW = THREE.MathUtils.damp(rig.animWeights[name], target[name], 9.5, dt);
      rig.animWeights[name] = nextW;
      const action = rig.actions[name];
      action.setEffectiveWeight(nextW);
      if (nextW > topWeight) {
        topWeight = nextW;
        topClip = name;
      }
    }
    rig.activeClipName = topClip;

    rig.actions.Walk.setEffectiveTimeScale(target.walkTimeScale);
    rig.actions.Run.setEffectiveTimeScale(target.runTimeScale);
    rig.actions.CrouchWalk.setEffectiveTimeScale(target.crouchWalkTimeScale);

    rig.mixer.update(dt);

    // Expose live normalized gait cycle phase [0..1) from dominant locomotion clip for exact heel-strike footsteps
    const locoAction =
      rig.animWeights.Run >= rig.animWeights.Walk && rig.animWeights.Run >= rig.animWeights.CrouchWalk
        ? rig.animWeights.Run > 0.25
          ? rig.actions.Run
          : null
        : rig.animWeights.CrouchWalk > rig.animWeights.Walk && rig.animWeights.CrouchWalk > 0.25
          ? rig.actions.CrouchWalk
          : rig.animWeights.Walk > 0.22
            ? rig.actions.Walk
            : null;
    if (locoAction && isGrounded && !isClimbing && horizontalSpeed > 0.35) {
      const dur = locoAction.getClip().duration || 1;
      rig.gaitPhase = ((locoAction.time % dur) + dur) % dur / dur;
    } else {
      rig.gaitPhase = -1;
    }

    // Apply natural uphill/downhill spine lean & counter-tilt head so Ayyur keeps eyes on the mountain trail
    if (Math.abs(rig.slopePitch) > 0.004) {
      const spine = rig.bones.get('Spine');
      const spine1 = rig.bones.get('Spine1');
      if (spine) {
        _carryEuler.set(rig.slopePitch * 0.55, 0, 0);
        _carryQuat.setFromEuler(_carryEuler);
        spine.quaternion.multiply(_carryQuat);
      }
      if (spine1) {
        _carryEuler.set(rig.slopePitch * 0.45, 0, 0);
        _carryQuat.setFromEuler(_carryEuler);
        spine1.quaternion.multiply(_carryQuat);
      }
    }

    // Layer smooth right-arm lantern/flashlight carrying pose & finger wrap on top of skeletal clip
    // Suppress carry pose while climbing or casting pulse so hands animate freely
    const wantsCarry = (lanternOn || flashlightOn) && !isClimbing && pulseCastTimer <= 0.02 ? 1 : 0;
    rig.lanternCarryBlend = THREE.MathUtils.damp(rig.lanternCarryBlend, wantsCarry, 9, dt);

    if (rig.lanternCarryBlend > 0.01) {
      const b = rig.lanternCarryBlend;
      const rightArm = rig.bones.get('RightArm');
      const rightFore = rig.bones.get('RightForeArm');
      const rightHand = rig.bones.get('RightHand');

      if (rightArm) {
        _carryEuler.set(-0.34 - move * 0.06, -0.06, -0.15);
        _carryQuat.setFromEuler(_carryEuler);
        rightArm.quaternion.slerp(_carryQuat, b * 0.88);
      }
      if (rightFore) {
        const carryBob = Math.sin(rig.idlePhase * 1.4) * 0.025;
        _carryEuler.set(-0.88 + carryBob, -0.12, 0.06);
        _carryQuat.setFromEuler(_carryEuler);
        rightFore.quaternion.slerp(_carryQuat, b * 0.92);
      }
      if (rightHand) {
        _carryEuler.set(0.18, 0.0, -0.08);
        _carryQuat.setFromEuler(_carryEuler);
        rightHand.quaternion.slerp(_carryQuat, b * 0.85);
      }

      // Wrap Ayyur's sculpted right fingers firmly around the lantern bail handle
      for (const f of RIGHT_FINGER_CURL_BONES) {
        const fb = rig.bones.get(f.name);
        if (fb) {
          _fingerEuler.set(0, 0, f.curl);
          _fingerQuat.setFromEuler(_fingerEuler);
          fb.quaternion.slerp(_fingerQuat, b);
        }
      }
      const thumb1 = rig.bones.get('RightThumb1');
      if (thumb1) {
        _fingerEuler.set(0.32, 0.28, 0.45);
        _fingerQuat.setFromEuler(_fingerEuler);
        thumb1.quaternion.slerp(_fingerQuat, b);
      }

      // Counter-rotate hanging lantern so gravity keeps it dangling naturally downward
      rig.lanternMesh.rotation.set(
        1.04 + Math.sin(rig.idlePhase * 1.8) * 0.04 * (0.3 + move),
        0,
        -rig.turnBank * 0.75 + Math.cos(rig.idlePhase * 1.4) * 0.03
      );
    }

    // Subtle procedural head look-at toward nearby NPCs/interactables, slope gaze leveling & corner counter-bank
    const headBone = rig.bones.get('Head');
    if (
      headBone &&
      (Math.abs(rig.turnBank) > 0.002 || Math.abs(headLookYaw) > 0.01 || Math.abs(rig.slopePitch) > 0.005)
    ) {
      _carryEuler.set(
        -rig.slopePitch * 0.52,
        THREE.MathUtils.clamp(headLookYaw, -0.52, 0.52),
        -rig.turnBank * 0.4
      );
      _carryQuat.setFromEuler(_carryEuler);
      headBone.quaternion.multiply(_carryQuat);
    }
  }

  // Equipment lights & visibility
  rig.lanternMesh.visible = lanternOn;
  const flicker = Math.sin(rig.idlePhase * 3.4) * 0.42 + Math.cos(rig.idlePhase * 5.7) * 0.22;
  rig.lanternLight.intensity = lanternOn ? 6.2 + flicker : 0;
  rig.lanternHalo.visible = lanternOn;
  rig.lanternHalo.scale.setScalar(0.86 + flicker * 0.08);
  rig.flashlightSpot.visible = flashlightOn;
  rig.flashlightBeam.visible = flashlightOn;
  rig.maskMesh.visible = maskOn;
  rig.amuletMesh.visible = amuletOn;
}

/**
 * Builds Taslit, Aksel, and The Ancient Guardian with realistic articulated human bodies,
 * sculpted faces/hair/headwear, layered cultural attire, and signature props.
 */
export function buildNpcRig(
  id: 'taslit' | 'aksel' | 'guardian' | 'idir',
  x: number,
  y: number,
  z: number,
  mats: WorldMaterialLibrary
): NpcRig {
  const root = new THREE.Group();
  root.position.set(x, y, z);
  root.add(makeContactShadow(mats.contactShadow, id === 'guardian' ? 0.92 : 0.68));

  const robeColor =
    id === 'taslit' ? 0x6b2722 : id === 'aksel' ? 0x2a3c35 : id === 'idir' ? 0x4b3b2c : 0x202632;
  const trimColor =
    id === 'taslit' ? 0xc29558 : id === 'aksel' ? 0x7d5836 : id === 'idir' ? 0xd2b48c : 0xb88b47;
  const robeMat = mats.woolCloak.clone();
  robeMat.color.setHex(robeColor);
  robeMat.roughness = 0.92;
  robeMat.envMapIntensity = 0.16;

  const trimMat = new THREE.MeshStandardMaterial({
    color: trimColor,
    roughness: 0.72,
    metalness: id === 'guardian' ? 0.65 : 0.12,
    envMapIntensity: id === 'guardian' ? 0.55 : 0.2,
  });

  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x332015,
    roughness: 0.62,
    metalness: 0.12,
    envMapIntensity: 0.2,
  });

  const skinMat = new THREE.MeshStandardMaterial({
    color: id === 'guardian' ? 0x5c6370 : id === 'taslit' ? 0xa57a5c : id === 'idir' ? 0x9b6f50 : 0xb0805e,
    roughness: id === 'guardian' ? 0.45 : 0.74,
    metalness: id === 'guardian' ? 0.45 : 0.02,
    envMapIntensity: 0.16,
  });

  const hairMat = new THREE.MeshStandardMaterial({
    color: id === 'taslit' || id === 'idir' ? 0xbcb6ac : 0x211b17,
    roughness: 0.85,
    metalness: 0.04,
  });

  const eyeMat =
    id === 'guardian'
      ? mats.glowAmber
      : new THREE.MeshStandardMaterial({ color: 0x120f0d, roughness: 0.22 });

  const heightScale = id === 'guardian' ? 1.18 : id === 'taslit' ? 0.93 : id === 'idir' ? 0.98 : 1.03;
  const figure = new THREE.Group();
  figure.scale.setScalar(heightScale);
  root.add(figure);

  // Legs / Lower Robe
  if (id === 'taslit') {
    // Graceful layered traditional Amazigh long skirt & leather slippers
    const skirt = new THREE.Mesh(createDrapedCloakGeometry(0.18, 0.34, 0.96, Math.PI * 2), robeMat);
    skirt.position.y = 0.02;
    skirt.castShadow = true;
    figure.add(skirt);

    const hemBand = new THREE.Mesh(new THREE.TorusGeometry(0.325, 0.024, 6, 16), trimMat);
    hemBand.rotation.x = Math.PI / 2;
    hemBand.position.y = 0.09;
    figure.add(hemBand);
  } else {
    // Articulated trouser legs & heavy boots for Aksel and armored greaves for Ancient Guardian
    const legMat = id === 'guardian' ? mats.wroughtIron : new THREE.MeshStandardMaterial({ color: 0x22252b, roughness: 0.92, envMapIntensity: 0.14 });
    for (const side of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.068, 0.86, 10), legMat);
      leg.position.set(side * 0.115, 0.46, 0);
      leg.castShadow = true;
      figure.add(leg);
      const boot = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.12, 5, 8), id === 'guardian' ? mats.bronze : leatherMat);
      boot.rotation.x = Math.PI / 2;
      boot.position.set(side * 0.115, 0.06, 0.05);
      figure.add(boot);
    }
    if (id === 'guardian') {
      const tabard = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.72, 0.04), trimMat);
      tabard.position.set(0, 0.56, 0.14);
      figure.add(tabard);
    }
  }

  // Articulated Upper Body Pivot for natural breathing & posture
  const upperBody = new THREE.Group();
  upperBody.position.y = 0.94;
  figure.add(upperBody);

  // Sculpted Anatomical Torso & Shoulders
  const torsoPts = [
    new THREE.Vector2(0.145, 0),
    new THREE.Vector2(0.165, 0.18),
    new THREE.Vector2(0.195, 0.38),
    new THREE.Vector2(0.135, 0.50),
  ];
  const torso = new THREE.Mesh(new THREE.LatheGeometry(torsoPts, 14), robeMat);
  torso.scale.set(1.06, 1.0, 0.76);
  torso.castShadow = true;
  upperBody.add(torso);

  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.028, 8, 16), id === 'taslit' ? trimMat : leatherMat);
  belt.rotation.x = Math.PI / 2;
  belt.scale.set(1.06, 0.8, 1);
  belt.position.y = 0.03;
  upperBody.add(belt);

  const shoulders = new THREE.Mesh(new THREE.CapsuleGeometry(0.082, 0.31, 6, 10), id === 'taslit' ? trimMat : robeMat);
  shoulders.rotation.z = Math.PI / 2;
  shoulders.position.set(0, 0.45, 0);
  upperBody.add(shoulders);

  // Signature shoulder garment: Handira shawl (Taslit), fur collar + pack (Aksel), bronze pauldrons (Guardian)
  if (id === 'taslit') {
    const shawl = new THREE.Mesh(createDrapedCloakGeometry(0.14, 0.31, 0.38, Math.PI * 1.65), trimMat);
    shawl.position.set(0, 0.11, -0.02);
    shawl.rotation.y = Math.PI;
    upperBody.add(shawl);
  } else if (id === 'aksel') {
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.046, 8, 14), trimMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.5, 0);
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.36, 0.14), leatherMat);
    pack.position.set(0, 0.28, -0.18);
    upperBody.add(collar, pack);
  } else {
    for (const side of [-1, 1]) {
      const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), mats.bronze);
      pauldron.position.set(side * 0.24, 0.48, 0);
      pauldron.rotation.z = side * -0.35;
      upperBody.add(pauldron);
    }
  }

  // Articulated Arms with Sculpted Hands & Fingers
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.235, 0.44, 0);
  const lUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.05, 0.28, 8), robeMat);
  lUpper.position.y = -0.14;
  const lFore = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.04, 0.24, 8), robeMat);
  lFore.position.set(0.06, -0.32, 0.08);
  lFore.rotation.set(-0.65, 0, 0.38);
  const lHand = buildArticulatedHand(skinMat, -1, false);
  lHand.position.set(0.11, -0.38, 0.16);
  leftArm.add(lUpper, lFore, lHand);
  upperBody.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.235, 0.44, 0);
  const rUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.05, 0.27, 8), robeMat);
  rUpper.position.y = -0.135;
  rUpper.rotation.x = -0.25;
  const rFore = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.04, 0.24, 8), robeMat);
  rFore.position.set(0.06, -0.28, 0.14);
  rFore.rotation.x = -0.95;
  const rHand = buildArticulatedHand(skinMat, 1, id !== 'guardian');
  rHand.position.set(0.08, -0.31, 0.24);
  rightArm.add(rUpper, rFore, rHand);
  upperBody.add(rightArm);

  // Sculpted Human Head with Distinct Cultural Silhouette
  const npcOwnedMaterials: THREE.Material[] = [];
  const head = buildSculptedHumanHead({
    skinMat,
    hairMat,
    eyeMat,
    beard: id === 'aksel' || id === 'idir',
    hairStyle:
      id === 'taslit' || id === 'idir' ? 'headscarf' : id === 'aksel' ? 'beanie' : 'mask',
    headwearMat: id === 'guardian' ? mats.bronze : id === 'idir' ? trimMat : robeMat,
    trimMat,
    ownedMaterials: npcOwnedMaterials,
  });
  head.position.set(0, 0.56, 0.01);
  upperBody.add(head);

  // Signature Prop (Staff + Hanging Glowing Lantern for Taslit/Aksel/Idir, Astrolabe Halo for Guardian)
  const accentProp = new THREE.Group();
  if (id === 'guardian') {
    accentProp.position.set(0, 0.68, -0.22);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.032, 8, 28), mats.bronze);
    accentProp.add(halo);
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), mats.glowAmber);
    accentProp.add(core);
    upperBody.add(accentProp);
  } else {
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.026, 1.72, 8), mats.cedarWood);
    staff.position.set(0.32, 0.86, 0.24);
    figure.add(staff);

    accentProp.position.set(0.32, 1.72, 0.24);
    const hook = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.025, 0.025), mats.wroughtIron);
    hook.position.set(0.06, 0, 0);
    const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.13, 6), mats.glowAmber);
    bulb.position.set(0.12, -0.1, 0);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.072, 0.06, 6), mats.bronze);
    cap.position.set(0.12, -0.02, 0);
    const haloMat = new THREE.SpriteMaterial({
      map: mats.warmGlowTex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0.72,
    });
    npcOwnedMaterials.push(haloMat);
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(0.12, -0.1, 0);
    halo.scale.set(0.88, 0.88, 0.88);
    accentProp.add(hook, bulb, cap, halo);
    figure.add(accentProp);
  }

  const name =
    id === 'taslit'
      ? 'تسليت'
      : id === 'aksel'
        ? 'أكسل'
        : id === 'idir'
          ? 'إدير'
          : 'الحارس العتيق';
  let npcDisposed = false;
  const dispose = () => {
    if (npcDisposed) return;
    npcDisposed = true;
    npcOwnedMaterials.forEach((m) => m.dispose());
    root.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.geometry?.dispose();
      }
    });
  };
  return { id, name, root, upperBody, head, leftArm, rightArm, accentProp, x, z, dispose };
}

/**
 * Smooth NPC idle breathing, gesture sway, lantern/halo motion, and head-tracking toward Ayyur.
 */
export function animateNpcRig(
  npc: NpcRig,
  elapsed: number,
  dt: number,
  playerX: number,
  playerZ: number,
  index: number
) {
  const phase = elapsed * 1.45 + index * 1.9;
  npc.upperBody.rotation.x = Math.sin(phase) * 0.028;
  npc.leftArm.rotation.x = Math.sin(phase * 0.85) * 0.07;
  npc.accentProp.rotation.y = Math.sin(elapsed * 1.2 + index) * 0.18;
  if (npc.id === 'guardian') {
    npc.accentProp.rotation.z += dt * 0.6;
  }

  // Smoothly turn head toward Ayyur when he approaches within 14m
  const dx = playerX - npc.x;
  const dz = playerZ - npc.z;
  const dist = Math.hypot(dx, dz);
  let targetHeadYaw = Math.sin(elapsed * 0.5 + index) * 0.16;
  if (dist < 14 && dist > 0.2) {
    const worldAngle = Math.atan2(dx, dz) - npc.root.rotation.y;
    let rel = worldAngle;
    while (rel > Math.PI) rel -= Math.PI * 2;
    while (rel < -Math.PI) rel += Math.PI * 2;
    targetHeadYaw = Math.max(-0.85, Math.min(0.85, rel));
  }
  npc.head.rotation.y = THREE.MathUtils.damp(npc.head.rotation.y, targetHeadYaw, 5, dt);
}

/**
 * Builds composite 8-12 part atmospheric 3D models for all 4 original fictional creatures.
 */
export function buildCreatureRig(state: CreatureState, mats: WorldMaterialLibrary): CreatureRig {
  const root = new THREE.Group();
  root.position.set(state.x, state.y, state.z);
  root.add(makeContactShadow(mats.contactShadow, state.archetype === 'ancient_mutant' ? 1.8 : 1.1));

  const body = new THREE.Group();
  root.add(body);
  const limbs: THREE.Object3D[] = [];
  const flashMaterials: THREE.MeshStandardMaterial[] = [];
  const baseEmissiveColors: number[] = [];

  const regMat = (
    opts: THREE.MeshStandardMaterialParameters,
    template?: THREE.MeshStandardMaterial
  ) => {
    const m = template
      ? template.clone()
      : new THREE.MeshStandardMaterial({ envMapIntensity: 0.24 });
    if (opts.color !== undefined) m.color.set(opts.color);
    if (opts.emissive !== undefined) m.emissive.set(opts.emissive);
    if (opts.emissiveIntensity !== undefined) m.emissiveIntensity = opts.emissiveIntensity;
    if (opts.roughness !== undefined) m.roughness = opts.roughness;
    if (opts.metalness !== undefined) m.metalness = opts.metalness;
    if (opts.envMapIntensity !== undefined) m.envMapIntensity = opts.envMapIntensity;
    flashMaterials.push(m);
    baseEmissiveColors.push(m.emissive.getHex());
    return m;
  };

  const makeGlowHalo = (scale: number, colorHex: number, opacity = 0.65) => {
    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: mats.warmGlowTex,
        color: colorHex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        opacity,
      })
    );
    halo.scale.set(scale, scale, 1);
    return halo;
  };

  if (state.archetype === 'forest_guardian') {
    const bark = regMat({ color: 0x3b3126, roughness: 0.92, metalness: 0.05 }, mats.cedarBark);
    const moss = regMat({ color: 0x2a442f, roughness: 0.88, metalness: 0.02 }, mats.shrubFoliage);
    const glow = regMat({ color: 0xf4b252, emissive: 0xe27216, emissiveIntensity: 2.3, roughness: 0.24 });

    const torso = new THREE.Mesh(createDrapedCloakGeometry(0.38, 0.24, 1.48, Math.PI * 2), bark);
    torso.position.y = 0.92;
    torso.castShadow = true;
    body.add(torso);

    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), glow);
    core.position.set(0, 1.72, 0.24);
    const coreHalo = makeGlowHalo(1.35, 0xffaa44, 0.62);
    coreHalo.position.copy(core.position);
    body.add(core, coreHalo);

    const shoulders = new THREE.Mesh(new THREE.CapsuleGeometry(0.25, 0.78, 6, 10), moss);
    shoulders.rotation.z = Math.PI / 2;
    shoulders.position.y = 2.34;
    shoulders.castShadow = true;
    body.add(shoulders);

    const skull = new THREE.Mesh(new THREE.ConeGeometry(0.23, 0.58, 7), bark);
    skull.position.set(0, 2.75, 0.08);
    skull.rotation.x = 0.28;
    body.add(skull);

    for (const side of [-1, 1]) {
      const antler = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.058, 1.12, 6), bark);
      antler.position.set(side * 0.34, 3.2, -0.05);
      antler.rotation.z = side * -0.48;
      body.add(antler);

      const tine = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.032, 0.48, 5), bark);
      tine.position.set(side * 0.56, 3.45, 0.05);
      tine.rotation.z = side * -0.15;
      body.add(tine);

      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 6), glow);
      eye.position.set(side * 0.09, 2.76, 0.24);
      body.add(eye);

      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.055, 1.18, 8), bark);
      leg.position.set(side * 0.24, 0.59, 0);
      leg.castShadow = true;
      body.add(leg);
      limbs.push(leg);

      const armGroup = new THREE.Group();
      armGroup.position.set(side * 0.62, 2.15, 0.08);
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.042, 1.44, 8), bark);
      arm.position.y = -0.58;
      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.26, 5), bark);
      claw.position.set(0, -1.36, 0.04);
      claw.rotation.x = Math.PI + 0.3;
      armGroup.add(arm, claw);
      body.add(armGroup);
      limbs.push(armGroup);
    }
  } else if (state.archetype === 'cave_dweller') {
    const chitin = regMat({ color: 0x626b7a, roughness: 0.44, metalness: 0.24 }, mats.caveRock);
    const spineMat = regMat({ color: 0x353b4a, roughness: 0.62, metalness: 0.28 }, mats.rock);
    const eyeGlow = regMat({ color: 0x94eeff, emissive: 0x34b8de, emissiveIntensity: 2.4, roughness: 0.2 });

    const back = new THREE.Mesh(new THREE.SphereGeometry(0.56, 14, 10), chitin);
    back.scale.set(0.96, 0.7, 1.45);
    back.position.set(0, 0.95, 0);
    back.castShadow = true;
    body.add(back);

    for (let i = 0; i < 5; i++) {
      const ridge = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.38, 6), spineMat);
      ridge.position.set(0, 1.34 - i * 0.05, 0.34 - i * 0.24);
      ridge.rotation.x = -0.35;
      body.add(ridge);
    }

    const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 1), chitin);
    head.position.set(0, 1.0, 0.74);
    body.add(head);

    const headHalo = makeGlowHalo(0.95, 0x6ce0ff, 0.45);
    headHalo.position.set(0, 1.08, 0.96);
    body.add(headHalo);

    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 6), eyeGlow);
      eye.position.set(side * 0.12, 1.08, 0.94);
      body.add(eye);

      const foreLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.045, 1.1, 8), chitin);
      foreLeg.position.set(side * 0.46, 0.54, 0.48);
      foreLeg.castShadow = true;
      body.add(foreLeg);
      limbs.push(foreLeg);

      const hindLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.098, 0.055, 0.98, 8), chitin);
      hindLeg.position.set(side * 0.4, 0.48, -0.45);
      hindLeg.castShadow = true;
      body.add(hindLeg);
      limbs.push(hindLeg);
    }
  } else if (state.archetype === 'fog_shadow') {
    const wisp = regMat({ color: 0x19212c, roughness: 0.82, metalness: 0.14 }, mats.woolCloak);
    const coreMat = regMat({ color: 0xc2e2f5, emissive: 0x72b0d4, emissiveIntensity: 2.3, roughness: 0.2 });

    const shroud = new THREE.Mesh(createDrapedCloakGeometry(0.26, 0.66, 2.32, Math.PI * 2), wisp);
    shroud.position.y = 0.35;
    shroud.material.side = THREE.DoubleSide;
    body.add(shroud);

    const mantle = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), wisp);
    mantle.position.y = 2.66;
    body.add(mantle);

    const heart = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), coreMat);
    heart.position.set(0, 1.96, 0.26);
    const heartHalo = makeGlowHalo(1.55, 0x8ad0f2, 0.6);
    heartHalo.position.copy(heart.position);
    body.add(heart, heartHalo);

    for (let i = 0; i < 4; i++) {
      const shard = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.72, 6), wisp);
      const a = (i / 4) * Math.PI * 2;
      shard.position.set(Math.cos(a) * 0.64, 1.55, Math.sin(a) * 0.64);
      body.add(shard);
      limbs.push(shard);
    }
  } else if (state.archetype === 'snow_stalker') {
    // 5th Archetype: Frost-furred horned alpine prowler with pale ice-crystal eyes
    const frostFur = regMat({ color: 0xb9c7d6, roughness: 0.86, metalness: 0.06 }, mats.snowRock);
    const slateBone = regMat({ color: 0x3b4858, roughness: 0.56, metalness: 0.22 }, mats.rock);
    const iceGlow = regMat({ color: 0xbdf4ff, emissive: 0x45c8f5, emissiveIntensity: 2.5, roughness: 0.18 });

    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.54, 14, 10), frostFur);
    torso.scale.set(0.86, 0.74, 1.56);
    torso.position.set(0, 1.05, 0);
    torso.castShadow = true;
    body.add(torso);

    const ruff = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 1), frostFur);
    ruff.scale.set(1.02, 0.92, 0.85);
    ruff.position.set(0, 1.18, 0.58);
    body.add(ruff);

    const snout = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.56, 7), slateBone);
    snout.rotation.x = Math.PI * 0.48;
    snout.position.set(0, 1.14, 0.96);
    body.add(snout);

    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.85, 7), frostFur);
    tail.rotation.x = -Math.PI * 0.36;
    tail.position.set(0, 1.0, -0.95);
    body.add(tail);

    const frostHalo = makeGlowHalo(1.15, 0x7ae2ff, 0.52);
    frostHalo.position.set(0, 1.24, 0.96);
    body.add(frostHalo);

    for (const side of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.62, 6), slateBone);
      horn.position.set(side * 0.22, 1.52, 0.64);
      horn.rotation.set(-0.42, 0, side * -0.35);
      body.add(horn);

      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 6), iceGlow);
      eye.position.set(side * 0.13, 1.24, 0.92);
      body.add(eye);

      const foreLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.052, 1.05, 8), frostFur);
      foreLeg.position.set(side * 0.36, 0.52, 0.52);
      foreLeg.castShadow = true;
      body.add(foreLeg);
      limbs.push(foreLeg);

      const hindLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.058, 1.02, 8), frostFur);
      hindLeg.position.set(side * 0.34, 0.5, -0.52);
      hindLeg.castShadow = true;
      body.add(hindLeg);
      limbs.push(hindLeg);
    }
  } else {
    const obsidian = regMat({ color: 0x222630, roughness: 0.42, metalness: 0.36 }, mats.caveRock);
    const goldPlate = regMat({ color: 0xa98242, roughness: 0.3, metalness: 0.84 }, mats.bronze);
    const fissure = regMat({ color: 0xffaa48, emissive: 0xeb5618, emissiveIntensity: 2.6, roughness: 0.22 });

    const chest = new THREE.Mesh(new THREE.DodecahedronGeometry(0.9, 1), obsidian);
    chest.scale.set(1.16, 1.26, 0.86);
    chest.position.y = 2.35;
    chest.castShadow = true;
    body.add(chest);

    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), fissure);
    core.position.set(0, 2.35, 0.56);
    const coreHalo = makeGlowHalo(2.3, 0xff8a2c, 0.75);
    coreHalo.position.copy(core.position);
    body.add(core, coreHalo);

    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.48, 0.58, 8), goldPlate);
    crown.position.set(0, 3.46, 0.1);
    body.add(crown);

    for (const side of [-1, 1]) {
      const pauldron = new THREE.Mesh(new THREE.DodecahedronGeometry(0.34, 0), goldPlate);
      pauldron.position.set(side * 0.92, 2.86, 0);
      body.add(pauldron);

      const spire = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.0, 6), fissure);
      spire.position.set(side * 0.98, 3.22, -0.05);
      spire.rotation.z = side * -0.4;
      body.add(spire);

      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.17, 1.48, 8), obsidian);
      leg.position.set(side * 0.46, 0.74, 0);
      leg.castShadow = true;
      body.add(leg);
      limbs.push(leg);

      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.13, 1.9, 8), obsidian);
      arm.position.set(side * 1.15, 2.0, 0.24);
      arm.castShadow = true;
      body.add(arm);
      limbs.push(arm);
    }
  }

  const ringGeo = new THREE.RingGeometry(state.attackRange * 0.62, state.attackRange * 0.95, 32);
  ringGeo.rotateX(-Math.PI / 2);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xe8482c,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const telegraphRing = new THREE.Mesh(ringGeo, ringMat);
  telegraphRing.position.y = 0.08;
  telegraphRing.visible = false;
  root.add(telegraphRing);

  let creatureDisposed = false;
  const dispose = () => {
    if (creatureDisposed) return;
    creatureDisposed = true;
    ringGeo.dispose();
    ringMat.dispose();
    flashMaterials.forEach((m) => m.dispose());
    root.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.isMesh && mesh !== telegraphRing) {
        mesh.geometry?.dispose();
      }
    });
  };

  return {
    id: state.id,
    archetype: state.archetype,
    root,
    body,
    limbs,
    telegraphRing,
    flashMaterials,
    baseEmissiveColors,
    dispose,
  };
}

export function syncCreatureRig(rig: CreatureRig, state: CreatureState, elapsed: number) {
  if (state.state === 'banished') {
    rig.root.visible = false;
    return;
  }
  rig.root.visible = true;
  rig.root.position.set(state.x, state.y, state.z);
  rig.root.rotation.y = state.yaw;

  const isChasing = state.state === 'chase' || state.state === 'telegraph';
  const freq = isChasing ? 8.5 : state.state === 'patrol' ? 4.2 : 2.0;

  if (state.state === 'stunned') {
    rig.body.rotation.z = Math.sin(elapsed * 18) * 0.16;
    rig.body.position.y = 0;
  } else if (state.state === 'telegraph') {
    const p = state.telegraphProgress;
    rig.body.rotation.x = -0.35 * p;
    rig.body.rotation.z = Math.sin(elapsed * 26) * 0.06;
    rig.body.position.y = 0.22 * p;
  } else if (state.state === 'attack') {
    rig.body.rotation.x = 0.42;
    rig.body.rotation.z = 0;
    rig.body.position.y = 0;
  } else {
    rig.body.rotation.x = isChasing ? 0.14 : 0;
    rig.body.rotation.z = 0;
    rig.body.position.y =
      state.archetype === 'fog_shadow'
        ? 0.28 + Math.sin(elapsed * 2.8) * 0.18
        : Math.abs(Math.sin(elapsed * freq)) * 0.08;
  }

  rig.limbs.forEach((limb, idx) => {
    if (state.archetype === 'fog_shadow') {
      const angle = elapsed * 1.8 + (idx / rig.limbs.length) * Math.PI * 2;
      limb.position.x = Math.cos(angle) * 0.68;
      limb.position.z = Math.sin(angle) * 0.68;
      limb.position.y = 1.45 + Math.sin(elapsed * 3.5 + idx) * 0.22;
    } else {
      const sign = idx % 2 === 0 ? 1 : -1;
      limb.rotation.x = Math.sin(elapsed * freq) * (isChasing ? 0.55 : 0.28) * sign;
    }
  });

  const ringMat = rig.telegraphRing.material as THREE.MeshBasicMaterial;
  if (state.state === 'telegraph') {
    rig.telegraphRing.visible = true;
    const s = 0.55 + state.telegraphProgress * 0.5;
    rig.telegraphRing.scale.set(s, s, s);
    ringMat.opacity = 0.25 + state.telegraphProgress * 0.55;
  } else {
    rig.telegraphRing.visible = false;
    ringMat.opacity = 0;
  }

  for (let i = 0; i < rig.flashMaterials.length; i++) {
    const m = rig.flashMaterials[i];
    if (state.hitFlash > 0) {
      m.emissive.setHex(0xffffff);
      m.emissiveIntensity = 1.4;
    } else if (state.state === 'stunned') {
      m.emissive.setHex(0xf0b254);
      m.emissiveIntensity = 0.55 + Math.sin(elapsed * 14) * 0.25;
    } else {
      m.emissive.setHex(rig.baseEmissiveColors[i]);
      m.emissiveIntensity = rig.baseEmissiveColors[i] === 0 ? 0 : 2.1;
    }
  }
}


export interface CreatureEyeGlowPulseProfile {
  emissiveIntensity: number;
  pulseHz: number;
  eyeTintHex: number;
  isHuntingGlow: boolean;
}

/**
 * Pure, NaN-safe nocturnal predator eye-glint pulse evaluator for Middle Atlas creatures.
 * Shifts from pale distant glints in fog to pulsing amber stalking and crimson pursuit eyes.
 */
export function computeCreatureEyeGlowPulse(
  alertnessRaw: number,
  distanceToPlayerRaw: number,
  elapsedSecRaw = 0,
  isChasing = false
): CreatureEyeGlowPulseProfile {
  const alert = Number.isFinite(alertnessRaw) ? Math.max(0, Math.min(1, alertnessRaw)) : 0;
  const dist = Number.isFinite(distanceToPlayerRaw) ? Math.max(0, distanceToPlayerRaw) : 40;
  const elapsed = Number.isFinite(elapsedSecRaw) ? elapsedSecRaw : 0;

  const prox = Math.max(0, Math.min(1, 1 - dist / 38));
  const isHuntingGlow = isChasing || alert >= 0.55;
  const pulseHz = Number(
    Math.max(0.8, Math.min(4.2, 0.9 + alert * 1.4 + (isChasing ? 1.5 : 0) + prox * 0.4)).toFixed(2)
  );
  const wave = 0.82 + 0.18 * Math.sin(elapsed * pulseHz * Math.PI * 2);
  const baseGlow = 0.35 + alert * 0.85 + prox * 0.55 + (isChasing ? 0.65 : 0);
  const emissiveIntensity = Number(Math.max(0.25, Math.min(2.4, baseGlow * wave)).toFixed(3));
  const eyeTintHex = isChasing ? 0xff3b2f : alert >= 0.45 ? 0xffaa2b : 0x6ee7d8;

  return {
    emissiveIntensity,
    pulseHz,
    eyeTintHex,
    isHuntingGlow,
  };
}
