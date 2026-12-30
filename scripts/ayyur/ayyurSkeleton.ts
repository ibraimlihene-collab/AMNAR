import { AnimChannelDef, AnimClipDef, BoneNodeDef } from './glbWriter';

export const BONE = {
  Hips: 0,
  Spine: 1,
  Spine1: 2,
  Spine2: 3,
  Neck: 4,
  Head: 5,
  LeftShoulder: 6,
  LeftArm: 7,
  LeftForeArm: 8,
  LeftHand: 9,
  LeftThumb1: 10,
  LeftThumb2: 11,
  LeftIndex1: 12,
  LeftIndex2: 13,
  LeftMiddle1: 14,
  LeftMiddle2: 15,
  LeftRing1: 16,
  LeftRing2: 17,
  LeftPinky1: 18,
  LeftPinky2: 19,
  RightShoulder: 20,
  RightArm: 21,
  RightForeArm: 22,
  RightHand: 23,
  RightThumb1: 24,
  RightThumb2: 25,
  RightIndex1: 26,
  RightIndex2: 27,
  RightMiddle1: 28,
  RightMiddle2: 29,
  RightRing1: 30,
  RightRing2: 31,
  RightPinky1: 32,
  RightPinky2: 33,
  Scarf1: 34,
  Scarf2: 35,
  Scarf3: 36,
  LeftUpLeg: 37,
  LeftLeg: 38,
  LeftFoot: 39,
  LeftToeBase: 40,
  RightUpLeg: 41,
  RightLeg: 42,
  RightFoot: 43,
  RightToeBase: 44,
  CoatTailBack: 45,
  CoatTailBackLow: 46,
} as const;

interface RawBoneSpec {
  name: string;
  parent: number;
  world: [number, number, number];
}

export function buildAyyurSkeleton(): BoneNodeDef[] {
  // Anatomical 1.82m North African mountain explorer proportions (Y-up, +Z forward, +X character left)
  const raw: RawBoneSpec[] = [
    { name: 'Hips', parent: -1, world: [0, 0.96, 0] }, // 0
    { name: 'Spine', parent: 0, world: [0, 1.07, 0] }, // 1
    { name: 'Spine1', parent: 1, world: [0, 1.21, 0] }, // 2
    { name: 'Spine2', parent: 2, world: [0, 1.37, 0] }, // 3
    { name: 'Neck', parent: 3, world: [0, 1.505, 0.004] }, // 4
    { name: 'Head', parent: 4, world: [0, 1.595, 0.012] }, // 5

    // Left Arm + 5 Fingers (+X side)
    { name: 'LeftShoulder', parent: 3, world: [0.068, 1.465, -0.01] }, // 6
    { name: 'LeftArm', parent: 6, world: [0.205, 1.455, -0.014] }, // 7
    { name: 'LeftForeArm', parent: 7, world: [0.232, 1.165, -0.022] }, // 8
    { name: 'LeftHand', parent: 8, world: [0.244, 0.905, -0.006] }, // 9
    { name: 'LeftThumb1', parent: 9, world: [0.219, 0.878, 0.022] }, // 10
    { name: 'LeftThumb2', parent: 10, world: [0.205, 0.85, 0.04] }, // 11
    { name: 'LeftIndex1', parent: 9, world: [0.228, 0.822, 0.018] }, // 12
    { name: 'LeftIndex2', parent: 12, world: [0.227, 0.786, 0.023] }, // 13
    { name: 'LeftMiddle1', parent: 9, world: [0.243, 0.818, 0.009] }, // 14
    { name: 'LeftMiddle2', parent: 14, world: [0.243, 0.778, 0.014] }, // 15
    { name: 'LeftRing1', parent: 9, world: [0.258, 0.821, -0.002] }, // 16
    { name: 'LeftRing2', parent: 16, world: [0.258, 0.784, 0.002] }, // 17
    { name: 'LeftPinky1', parent: 9, world: [0.271, 0.829, -0.012] }, // 18
    { name: 'LeftPinky2', parent: 18, world: [0.271, 0.8, -0.009] }, // 19

    // Right Arm + 5 Fingers (-X side)
    { name: 'RightShoulder', parent: 3, world: [-0.068, 1.465, -0.01] }, // 20
    { name: 'RightArm', parent: 20, world: [-0.205, 1.455, -0.014] }, // 21
    { name: 'RightForeArm', parent: 21, world: [-0.232, 1.165, -0.022] }, // 22
    { name: 'RightHand', parent: 22, world: [-0.244, 0.905, -0.006] }, // 23
    { name: 'RightThumb1', parent: 23, world: [-0.219, 0.878, 0.022] }, // 24
    { name: 'RightThumb2', parent: 24, world: [-0.205, 0.85, 0.04] }, // 25
    { name: 'RightIndex1', parent: 23, world: [-0.228, 0.822, 0.018] }, // 26
    { name: 'RightIndex2', parent: 26, world: [-0.227, 0.786, 0.023] }, // 27
    { name: 'RightMiddle1', parent: 23, world: [-0.243, 0.818, 0.009] }, // 28
    { name: 'RightMiddle2', parent: 28, world: [-0.243, 0.778, 0.014] }, // 29
    { name: 'RightRing1', parent: 23, world: [-0.258, 0.821, -0.002] }, // 30
    { name: 'RightRing2', parent: 30, world: [-0.258, 0.784, 0.002] }, // 31
    { name: 'RightPinky1', parent: 23, world: [-0.271, 0.829, -0.012] }, // 32
    { name: 'RightPinky2', parent: 32, world: [-0.271, 0.8, -0.009] }, // 33

    // Draped Middle Atlas Scarf Tail (3-bone secondary chain)
    { name: 'Scarf1', parent: 3, world: [0.125, 1.48, -0.095] }, // 34
    { name: 'Scarf2', parent: 34, world: [0.135, 1.33, -0.125] }, // 35
    { name: 'Scarf3', parent: 35, world: [0.14, 1.18, -0.14] }, // 36

    // Left Leg (+X side)
    { name: 'LeftUpLeg', parent: 0, world: [0.104, 0.915, 0] }, // 37
    { name: 'LeftLeg', parent: 37, world: [0.104, 0.49, 0.01] }, // 38
    { name: 'LeftFoot', parent: 38, world: [0.104, 0.088, -0.012] }, // 39
    { name: 'LeftToeBase', parent: 39, world: [0.104, 0.028, 0.112] }, // 40

    // Right Leg (-X side)
    { name: 'RightUpLeg', parent: 0, world: [-0.104, 0.915, 0] }, // 41
    { name: 'RightLeg', parent: 41, world: [-0.104, 0.49, 0.01] }, // 42
    { name: 'RightFoot', parent: 42, world: [-0.104, 0.088, -0.012] }, // 43
    { name: 'RightToeBase', parent: 43, world: [-0.104, 0.028, 0.112] }, // 44

    // Rear Coat Skirt Secondary Chain
    { name: 'CoatTailBack', parent: 0, world: [0, 0.93, -0.115] }, // 45
    { name: 'CoatTailBackLow', parent: 45, world: [0, 0.74, -0.135] }, // 46
  ];

  return raw.map((b) => {
    const parentWorld = b.parent >= 0 ? raw[b.parent].world : [0, 0, 0];
    return {
      name: b.name,
      parent: b.parent,
      translation: [
        b.world[0] - parentWorld[0],
        b.world[1] - parentWorld[1],
        b.world[2] - parentWorld[2],
      ],
      worldRestPos: b.world,
    };
  });
}

/* -------------------------------------------------------------------------- */
/* QUATERNION & BIOMECHANICAL KEYFRAME ANIMATION BAKING                       */
/* -------------------------------------------------------------------------- */

function eulerXYZToQuat(rx: number, ry: number, rz: number): [number, number, number, number] {
  const cx = Math.cos(rx * 0.5),
    sx = Math.sin(rx * 0.5);
  const cy = Math.cos(ry * 0.5),
    sy = Math.sin(ry * 0.5);
  const cz = Math.cos(rz * 0.5),
    sz = Math.sin(rz * 0.5);
  // Intrinsic XYZ order matching Three.js default Euler('XYZ')
  const qx = sx * cy * cz + cx * sy * sz;
  const qy = cx * sy * cz - sx * cy * sz;
  const qz = cx * cy * sz + sx * sy * cz;
  const qw = cx * cy * cz - sx * sy * sz;
  const len = Math.hypot(qx, qy, qz, qw) || 1;
  return [qx / len, qy / len, qz / len, qw / len];
}

interface PoseFrame {
  hipsPos?: [number, number, number];
  rot: Map<number, [number, number, number]>;
}

function bakeClipFromSampler(
  name: string,
  duration: number,
  steps: number,
  restHips: [number, number, number],
  samplePose: (u: number) => PoseFrame
): AnimClipDef {
  const times: number[] = [];
  const frames: PoseFrame[] = [];
  const animatedBones = new Set<number>();
  let hasHipsTrans = false;

  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    times.push(u * duration);
    const frame = samplePose(u);
    frames.push(frame);
    if (frame.hipsPos) hasHipsTrans = true;
    for (const bIdx of frame.rot.keys()) animatedBones.add(bIdx);
  }

  const channels: AnimChannelDef[] = [];

  if (hasHipsTrans) {
    const vals: number[] = [];
    for (const f of frames) {
      const p = f.hipsPos ?? [0, 0, 0];
      vals.push(restHips[0] + p[0], restHips[1] + p[1], restHips[2] + p[2]);
    }
    channels.push({ boneIndex: BONE.Hips, path: 'translation', times, values: vals });
  }

  for (const bIdx of animatedBones) {
    const vals: number[] = [];
    for (const f of frames) {
      const e = f.rot.get(bIdx) ?? [0, 0, 0];
      const q = eulerXYZToQuat(e[0], e[1], e[2]);
      vals.push(q[0], q[1], q[2], q[3]);
    }
    channels.push({ boneIndex: bIdx, path: 'rotation', times, values: vals });
  }

  return { name, channels };
}

/**
 * Biomechanical 2-phase human gait curve (42% swing, 58% stance) in +Z forward space:
 * Negative hipX lifts thigh forward; positive kneeX bends shin backward.
 */
function sampleGaitLeg(
  phaseRad: number,
  sprint: number,
  crouch: number
): { hipX: number; kneeX: number; footX: number; toeX: number } {
  const twoPi = Math.PI * 2;
  const norm = (((phaseRad % twoPi) + twoPi) % twoPi) / twoPi;
  const swingEnd = 0.42;
  const strideFront = -(0.46 + sprint * 0.34 - crouch * 0.12);
  const strideBack = 0.34 + sprint * 0.28 - crouch * 0.1;

  let hipX = 0;
  let kneeX = 0.06;
  let footX = 0;
  let toeX = 0;

  if (norm < swingEnd) {
    const u = norm / swingEnd;
    const su = u * u * (3 - 2 * u);
    hipX = strideBack + (strideFront - strideBack) * su;
    const lift = Math.sin(Math.pow(u, 0.84) * Math.PI);
    kneeX = 0.1 + lift * (0.82 + sprint * 0.48);
    footX = u < 0.55 ? 0.2 * (1 - u / 0.55) : -0.15 * ((u - 0.55) / 0.45);
    toeX = 0.06;
  } else {
    const v = (norm - swingEnd) / (1 - swingEnd);
    hipX = strideFront + (strideBack - strideFront) * v;
    const absorb = Math.exp(-Math.pow((v - 0.16) / 0.14, 2)) * (0.17 + sprint * 0.12);
    const toeOff = v > 0.72 ? Math.pow((v - 0.72) / 0.28, 1.5) * (0.35 + sprint * 0.22) : 0;
    kneeX = 0.05 + absorb + toeOff;
    footX = v < 0.14 ? -0.14 * (1 - v / 0.14) : v > 0.74 ? ((v - 0.74) / 0.26) * (0.32 + sprint * 0.15) : 0;
    toeX = v > 0.72 ? -((v - 0.72) / 0.28) * 0.36 : 0;
  }

  return {
    hipX: hipX - crouch * 0.46,
    kneeX: kneeX + crouch * 0.74,
    footX: footX - crouch * 0.22,
    toeX,
  };
}

function addRelaxedFingerCurl(rot: Map<number, [number, number, number]>, leftCurl: number, rightCurl: number) {
  // Natural anatomical finger flexion cascade (index less curled -> pinky more curled)
  const leftBones: [number, number][] = [
    [BONE.LeftIndex1, BONE.LeftIndex2],
    [BONE.LeftMiddle1, BONE.LeftMiddle2],
    [BONE.LeftRing1, BONE.LeftRing2],
    [BONE.LeftPinky1, BONE.LeftPinky2],
  ];
  const rightBones: [number, number][] = [
    [BONE.RightIndex1, BONE.RightIndex2],
    [BONE.RightMiddle1, BONE.RightMiddle2],
    [BONE.RightRing1, BONE.RightRing2],
    [BONE.RightPinky1, BONE.RightPinky2],
  ];
  for (let i = 0; i < 4; i++) {
    const lc = leftCurl + i * 0.08;
    const rc = rightCurl + i * 0.08;
    rot.set(leftBones[i][0], [0, 0, -lc]);
    rot.set(leftBones[i][1], [0, 0, -lc * 1.15]);
    rot.set(rightBones[i][0], [0, 0, rc]);
    rot.set(rightBones[i][1], [0, 0, rc * 1.15]);
  }
  rot.set(BONE.LeftThumb1, [0.18, -0.22, -leftCurl * 0.4]);
  rot.set(BONE.LeftThumb2, [0.12, 0, -leftCurl * 0.45]);
  rot.set(BONE.RightThumb1, [0.18, 0.22, rightCurl * 0.4]);
  rot.set(BONE.RightThumb2, [0.12, 0, rightCurl * 0.45]);
}

export function buildAyyurAnimations(bones: BoneNodeDef[]): AnimClipDef[] {
  const restHips = bones[BONE.Hips].translation;

  // 1. IDLE (3.2s seamless loop: calm mountain breathing, weight poise, subtle vigilant head look, breeze scarf)
  const idle = bakeClipFromSampler('Idle', 3.2, 24, restHips, (u) => {
    const a = u * Math.PI * 2;
    const breath = Math.sin(a);
    const sway = Math.sin(a * 0.5);
    const rot = new Map<number, [number, number, number]>();

    rot.set(BONE.Hips, [0.015, 0.04 + sway * 0.015, 0.012]);
    rot.set(BONE.Spine, [0.02 + breath * 0.016, -0.02, -0.008]);
    rot.set(BONE.Spine1, [0.015 + breath * 0.022, -0.015, 0]);
    rot.set(BONE.Spine2, [-0.01 + breath * 0.026, -0.01, 0]);
    rot.set(BONE.Neck, [-0.015 - breath * 0.018, Math.sin(a) * 0.055, 0]);
    rot.set(BONE.Head, [-0.01 - breath * 0.012, Math.sin(a) * 0.075, Math.cos(a) * 0.018]);

    rot.set(BONE.LeftShoulder, [0, 0, -0.02 - breath * 0.018]);
    rot.set(BONE.RightShoulder, [0, 0, 0.02 + breath * 0.018]);
    rot.set(BONE.LeftArm, [0.05 + breath * 0.018, 0.04, 0.08 + breath * 0.012]);
    rot.set(BONE.RightArm, [0.04 - breath * 0.018, -0.04, -0.08 - breath * 0.012]);
    rot.set(BONE.LeftForeArm, [-0.22 - breath * 0.02, 0.05, 0.02]);
    rot.set(BONE.RightForeArm, [-0.24 - breath * 0.02, -0.05, -0.02]);
    rot.set(BONE.LeftHand, [0.04, 0, 0.05]);
    rot.set(BONE.RightHand, [0.04, 0, -0.05]);

    // Grounded asymmetrical stance
    rot.set(BONE.LeftUpLeg, [-0.055, 0.06, -0.025]);
    rot.set(BONE.LeftLeg, [0.09, 0, 0]);
    rot.set(BONE.LeftFoot, [-0.035, 0, 0.02]);
    rot.set(BONE.RightUpLeg, [0.035, -0.06, 0.022]);
    rot.set(BONE.RightLeg, [0.055, 0, 0]);
    rot.set(BONE.RightFoot, [-0.09, 0, -0.02]);

    // Mountain breeze ripple along scarf & coat tail
    rot.set(BONE.Scarf1, [0.08 + Math.sin(a) * 0.045, 0, Math.cos(a) * 0.035]);
    rot.set(BONE.Scarf2, [0.06 + Math.sin(a - 0.9) * 0.085, 0, Math.cos(a - 0.8) * 0.055]);
    rot.set(BONE.Scarf3, [0.04 + Math.sin(a - 1.8) * 0.12, 0, Math.cos(a - 1.6) * 0.075]);
    rot.set(BONE.CoatTailBack, [0.05 + Math.sin(a) * 0.025, 0, 0]);
    rot.set(BONE.CoatTailBackLow, [0.04 + Math.sin(a - 0.8) * 0.035, 0, 0]);

    addRelaxedFingerCurl(rot, 0.24, 0.26);

    return {
      hipsPos: [0, -0.008 + breath * 0.006, 0],
      rot,
    };
  });

  // 2. WALK (1.04s seamless biomechanical loop)
  const walk = bakeClipFromSampler('Walk', 1.04, 24, restHips, (u) => {
    const phase = u * Math.PI * 2;
    const wave = Math.sin(phase);
    const doubleStride = -Math.cos(phase * 2);
    const lLeg = sampleGaitLeg(phase, 0, 0);
    const rLeg = sampleGaitLeg(phase + Math.PI, 0, 0);
    const rot = new Map<number, [number, number, number]>();

    rot.set(BONE.Hips, [0.035, -wave * 0.085, wave * 0.032]);
    rot.set(BONE.Spine, [0.04, wave * 0.055, -wave * 0.022]);
    rot.set(BONE.Spine1, [0.035, wave * 0.06, -wave * 0.015]);
    rot.set(BONE.Spine2, [0.025, wave * 0.05, 0]);
    rot.set(BONE.Neck, [-0.045, -wave * 0.05, 0]);
    rot.set(BONE.Head, [-0.04, -wave * 0.065, -wave * 0.015]);

    rot.set(BONE.LeftUpLeg, [lLeg.hipX, 0.02, -0.015]);
    rot.set(BONE.LeftLeg, [lLeg.kneeX, 0, 0]);
    rot.set(BONE.LeftFoot, [lLeg.footX, 0, 0]);
    rot.set(BONE.LeftToeBase, [lLeg.toeX, 0, 0]);

    rot.set(BONE.RightUpLeg, [rLeg.hipX, -0.02, 0.015]);
    rot.set(BONE.RightLeg, [rLeg.kneeX, 0, 0]);
    rot.set(BONE.RightFoot, [rLeg.footX, 0, 0]);
    rot.set(BONE.RightToeBase, [rLeg.toeX, 0, 0]);

    // Natural opposite-phase arm swing
    const lFwd = Math.max(0, wave);
    const rFwd = Math.max(0, -wave);
    rot.set(BONE.LeftShoulder, [0, wave * 0.04, 0]);
    rot.set(BONE.RightShoulder, [0, wave * 0.04, 0]);
    rot.set(BONE.LeftArm, [-wave * 0.42 + 0.04, 0.04, 0.1]);
    rot.set(BONE.RightArm, [wave * 0.42 + 0.04, -0.04, -0.1]);
    rot.set(BONE.LeftForeArm, [-0.22 - lFwd * 0.45, 0.04, 0]);
    rot.set(BONE.RightForeArm, [-0.22 - rFwd * 0.45, -0.04, 0]);
    rot.set(BONE.LeftHand, [0.05, 0, 0.04]);
    rot.set(BONE.RightHand, [0.05, 0, -0.04]);

    rot.set(BONE.Scarf1, [0.24 + Math.sin(phase * 2) * 0.05, 0, -wave * 0.05]);
    rot.set(BONE.Scarf2, [0.22 + Math.sin(phase * 2 - 0.8) * 0.08, 0, -wave * 0.08]);
    rot.set(BONE.Scarf3, [0.2 + Math.sin(phase * 2 - 1.6) * 0.11, 0, -wave * 0.1]);
    rot.set(BONE.CoatTailBack, [0.2 + doubleStride * 0.05, 0, 0]);
    rot.set(BONE.CoatTailBackLow, [0.16 + Math.sin(phase * 2 - 0.7) * 0.06, 0, 0]);

    addRelaxedFingerCurl(rot, 0.28, 0.28);

    return {
      hipsPos: [wave * 0.022, -0.028 + (doubleStride * 0.5 + 0.5) * 0.042, 0],
      rot,
    };
  });

  // 3. RUN (0.68s seamless athletic mountain sprint)
  const run = bakeClipFromSampler('Run', 0.68, 24, restHips, (u) => {
    const phase = u * Math.PI * 2;
    const wave = Math.sin(phase);
    const doubleStride = -Math.cos(phase * 2);
    const lLeg = sampleGaitLeg(phase, 1.0, 0);
    const rLeg = sampleGaitLeg(phase + Math.PI, 1.0, 0);
    const rot = new Map<number, [number, number, number]>();

    rot.set(BONE.Hips, [0.09, -wave * 0.13, wave * 0.045]);
    rot.set(BONE.Spine, [0.095, wave * 0.085, -wave * 0.03]);
    rot.set(BONE.Spine1, [0.08, wave * 0.09, -wave * 0.02]);
    rot.set(BONE.Spine2, [0.055, wave * 0.075, 0]);
    rot.set(BONE.Neck, [-0.12, -wave * 0.07, 0]);
    rot.set(BONE.Head, [-0.11, -wave * 0.095, -wave * 0.02]);

    rot.set(BONE.LeftUpLeg, [lLeg.hipX, 0.02, -0.02]);
    rot.set(BONE.LeftLeg, [lLeg.kneeX, 0, 0]);
    rot.set(BONE.LeftFoot, [lLeg.footX, 0, 0]);
    rot.set(BONE.LeftToeBase, [lLeg.toeX, 0, 0]);

    rot.set(BONE.RightUpLeg, [rLeg.hipX, -0.02, 0.02]);
    rot.set(BONE.RightLeg, [rLeg.kneeX, 0, 0]);
    rot.set(BONE.RightFoot, [rLeg.footX, 0, 0]);
    rot.set(BONE.RightToeBase, [rLeg.toeX, 0, 0]);

    const lFwd = Math.max(0, wave);
    const rFwd = Math.max(0, -wave);
    rot.set(BONE.LeftArm, [-wave * 0.78 + 0.08, 0.06, 0.16]);
    rot.set(BONE.RightArm, [wave * 0.78 + 0.08, -0.06, -0.16]);
    rot.set(BONE.LeftForeArm, [-0.72 - lFwd * 0.58, 0.06, 0]);
    rot.set(BONE.RightForeArm, [-0.72 - rFwd * 0.58, -0.06, 0]);

    rot.set(BONE.Scarf1, [0.48 + Math.sin(phase * 2) * 0.08, 0, -wave * 0.08]);
    rot.set(BONE.Scarf2, [0.42 + Math.sin(phase * 2 - 0.8) * 0.12, 0, -wave * 0.12]);
    rot.set(BONE.Scarf3, [0.36 + Math.sin(phase * 2 - 1.6) * 0.15, 0, -wave * 0.15]);
    rot.set(BONE.CoatTailBack, [0.44 + doubleStride * 0.08, 0, 0]);
    rot.set(BONE.CoatTailBackLow, [0.32 + Math.sin(phase * 2 - 0.7) * 0.1, 0, 0]);

    addRelaxedFingerCurl(rot, 0.58, 0.58);

    return {
      hipsPos: [wave * 0.03, -0.055 + (doubleStride * 0.5 + 0.5) * 0.072, 0.03],
      rot,
    };
  });

  // 4. CROUCH IDLE (2.6s stealth vigilance)
  const crouchIdle = bakeClipFromSampler('CrouchIdle', 2.6, 20, restHips, (u) => {
    const a = u * Math.PI * 2;
    const breath = Math.sin(a);
    const rot = new Map<number, [number, number, number]>();

    rot.set(BONE.Hips, [0.14, 0.08, 0]);
    rot.set(BONE.Spine, [0.12 + breath * 0.015, -0.04, 0]);
    rot.set(BONE.Spine1, [0.1 + breath * 0.02, -0.03, 0]);
    rot.set(BONE.Spine2, [0.06 + breath * 0.02, -0.02, 0]);
    rot.set(BONE.Neck, [-0.18, Math.sin(a) * 0.07, 0]);
    rot.set(BONE.Head, [-0.16, Math.sin(a) * 0.08, 0]);

    rot.set(BONE.LeftUpLeg, [-0.62, 0.12, -0.06]);
    rot.set(BONE.LeftLeg, [1.05, 0, 0]);
    rot.set(BONE.LeftFoot, [-0.43, 0, 0.04]);

    rot.set(BONE.RightUpLeg, [-0.48, -0.1, 0.06]);
    rot.set(BONE.RightLeg, [0.92, 0, 0]);
    rot.set(BONE.RightFoot, [-0.44, 0, -0.04]);

    rot.set(BONE.LeftArm, [-0.16, 0.1, 0.16]);
    rot.set(BONE.LeftForeArm, [-0.56, 0.1, 0]);
    rot.set(BONE.RightArm, [-0.14, -0.1, -0.16]);
    rot.set(BONE.RightForeArm, [-0.58, -0.1, 0]);

    rot.set(BONE.Scarf1, [0.12 + Math.sin(a) * 0.035, 0, 0]);
    rot.set(BONE.Scarf2, [0.1 + Math.sin(a - 0.9) * 0.06, 0, 0]);
    rot.set(BONE.Scarf3, [0.08 + Math.sin(a - 1.7) * 0.09, 0, 0]);
    rot.set(BONE.CoatTailBack, [0.18, 0, 0]);
    rot.set(BONE.CoatTailBackLow, [0.14, 0, 0]);

    addRelaxedFingerCurl(rot, 0.38, 0.38);

    return {
      hipsPos: [0, -0.22 + breath * 0.008, 0.04],
      rot,
    };
  });

  // 5. CROUCH WALK (1.16s creeping stealth stride)
  const crouchWalk = bakeClipFromSampler('CrouchWalk', 1.16, 24, restHips, (u) => {
    const phase = u * Math.PI * 2;
    const wave = Math.sin(phase);
    const doubleStride = -Math.cos(phase * 2);
    const lLeg = sampleGaitLeg(phase, 0, 1.0);
    const rLeg = sampleGaitLeg(phase + Math.PI, 0, 1.0);
    const rot = new Map<number, [number, number, number]>();

    rot.set(BONE.Hips, [0.14, -wave * 0.1, wave * 0.04]);
    rot.set(BONE.Spine, [0.12, wave * 0.06, -wave * 0.025]);
    rot.set(BONE.Spine1, [0.1, wave * 0.06, 0]);
    rot.set(BONE.Spine2, [0.06, wave * 0.05, 0]);
    rot.set(BONE.Neck, [-0.18, -wave * 0.05, 0]);
    rot.set(BONE.Head, [-0.16, -wave * 0.07, 0]);

    rot.set(BONE.LeftUpLeg, [lLeg.hipX, 0.08, -0.05]);
    rot.set(BONE.LeftLeg, [lLeg.kneeX, 0, 0]);
    rot.set(BONE.LeftFoot, [lLeg.footX, 0, 0]);
    rot.set(BONE.LeftToeBase, [lLeg.toeX, 0, 0]);

    rot.set(BONE.RightUpLeg, [rLeg.hipX, -0.08, 0.05]);
    rot.set(BONE.RightLeg, [rLeg.kneeX, 0, 0]);
    rot.set(BONE.RightFoot, [rLeg.footX, 0, 0]);
    rot.set(BONE.RightToeBase, [rLeg.toeX, 0, 0]);

    rot.set(BONE.LeftArm, [-wave * 0.3 - 0.14, 0.08, 0.18]);
    rot.set(BONE.LeftForeArm, [-0.55 - Math.max(0, wave) * 0.25, 0.08, 0]);
    rot.set(BONE.RightArm, [wave * 0.3 - 0.14, -0.08, -0.18]);
    rot.set(BONE.RightForeArm, [-0.55 - Math.max(0, -wave) * 0.25, -0.08, 0]);

    rot.set(BONE.Scarf1, [0.24, 0, -wave * 0.05]);
    rot.set(BONE.Scarf2, [0.2, 0, -wave * 0.07]);
    rot.set(BONE.Scarf3, [0.16, 0, -wave * 0.09]);
    rot.set(BONE.CoatTailBack, [0.26 + doubleStride * 0.04, 0, 0]);
    rot.set(BONE.CoatTailBackLow, [0.2, 0, 0]);

    addRelaxedFingerCurl(rot, 0.42, 0.42);

    return {
      hipsPos: [wave * 0.025, -0.22 + (doubleStride * 0.5 + 0.5) * 0.032, 0.04],
      rot,
    };
  });

  // 6. JUMP (0.9s dynamic airborne leap & anticipation cycle)
  const jump = bakeClipFromSampler('Jump', 0.9, 18, restHips, (u) => {
    const arc = Math.sin(u * Math.PI);
    const rot = new Map<number, [number, number, number]>();

    rot.set(BONE.Hips, [0.06 - arc * 0.04, 0.05, 0]);
    rot.set(BONE.Spine, [0.08, -0.03, 0]);
    rot.set(BONE.Spine1, [0.06, -0.02, 0]);
    rot.set(BONE.Spine2, [0.04, 0, 0]);
    rot.set(BONE.Neck, [-0.08, 0, 0]);
    rot.set(BONE.Head, [-0.08, 0, 0]);

    // Athletic split airborne leap: left knee drives high, right leg trails cleanly
    rot.set(BONE.LeftUpLeg, [-0.52 - arc * 0.22, 0.04, -0.04]);
    rot.set(BONE.LeftLeg, [0.82 + arc * 0.32, 0, 0]);
    rot.set(BONE.LeftFoot, [0.24, 0, 0]);

    rot.set(BONE.RightUpLeg, [0.22 + arc * 0.14, -0.04, 0.04]);
    rot.set(BONE.RightLeg, [0.46 + arc * 0.18, 0, 0]);
    rot.set(BONE.RightFoot, [0.28, 0, 0]);

    // Stabilizing airborne arms
    rot.set(BONE.LeftArm, [-0.46 - arc * 0.2, 0.12, 0.34 + arc * 0.12]);
    rot.set(BONE.LeftForeArm, [-0.62, 0.08, 0]);
    rot.set(BONE.RightArm, [0.24 - arc * 0.14, -0.12, -0.32 - arc * 0.1]);
    rot.set(BONE.RightForeArm, [-0.54, -0.08, 0]);

    // Billowing scarf & mountain coat tail in air
    rot.set(BONE.Scarf1, [0.55 + arc * 0.2, 0, 0.08]);
    rot.set(BONE.Scarf2, [0.5 + arc * 0.22, 0, 0.12]);
    rot.set(BONE.Scarf3, [0.45 + arc * 0.25, 0, 0.16]);
    rot.set(BONE.CoatTailBack, [0.48 + arc * 0.18, 0, 0]);
    rot.set(BONE.CoatTailBackLow, [0.4 + arc * 0.2, 0, 0]);

    addRelaxedFingerCurl(rot, 0.22, 0.22);

    return {
      hipsPos: [0, 0.04 + arc * 0.05, 0],
      rot,
    };
  });

  // 7. CLIMB (1.1s rocky ledge mantle & arm-over-arm climbing cycle)
  const climb = bakeClipFromSampler('Climb', 1.1, 22, restHips, (u) => {
    const a = u * Math.PI * 2;
    const reachL = Math.sin(a);
    const reachR = Math.sin(a + Math.PI);
    const pullWave = Math.sin(u * Math.PI);
    const rot = new Map<number, [number, number, number]>();

    rot.set(BONE.Hips, [0.16 - pullWave * 0.08, reachL * 0.1, reachL * 0.05]);
    rot.set(BONE.Spine, [0.14 - pullWave * 0.06, -reachL * 0.08, 0]);
    rot.set(BONE.Spine1, [0.1, -reachL * 0.06, 0]);
    rot.set(BONE.Spine2, [0.08, 0, 0]);
    rot.set(BONE.Neck, [-0.26, 0, 0]);
    rot.set(BONE.Head, [-0.24, reachL * 0.06, 0]);

    // Alternating overhead handholds gripping cliff ledges
    rot.set(BONE.LeftShoulder, [0, 0, -0.14 - Math.max(0, reachL) * 0.12]);
    rot.set(BONE.RightShoulder, [0, 0, 0.14 + Math.max(0, reachR) * 0.12]);
    rot.set(BONE.LeftArm, [-1.85 - reachL * 0.45, 0.12, 0.24]);
    rot.set(BONE.LeftForeArm, [-0.62 + reachL * 0.34, 0.12, 0]);
    rot.set(BONE.RightArm, [-1.85 - reachR * 0.45, -0.12, -0.24]);
    rot.set(BONE.RightForeArm, [-0.62 + reachR * 0.34, -0.12, 0]);

    // Driving knees upward onto rock footholds
    rot.set(BONE.LeftUpLeg, [-0.72 - Math.max(0, reachR) * 0.42, 0.14, -0.08]);
    rot.set(BONE.LeftLeg, [0.95 + Math.max(0, reachR) * 0.46, 0, 0]);
    rot.set(BONE.LeftFoot, [-0.22, 0, 0]);

    rot.set(BONE.RightUpLeg, [-0.72 - Math.max(0, reachL) * 0.42, -0.14, 0.08]);
    rot.set(BONE.RightLeg, [0.95 + Math.max(0, reachL) * 0.46, 0, 0]);
    rot.set(BONE.RightFoot, [-0.22, 0, 0]);

    rot.set(BONE.Scarf1, [0.22 + pullWave * 0.08, 0, 0]);
    rot.set(BONE.Scarf2, [0.18 + pullWave * 0.1, 0, 0]);
    rot.set(BONE.Scarf3, [0.14 + pullWave * 0.12, 0, 0]);
    rot.set(BONE.CoatTailBack, [0.22, 0, 0]);
    rot.set(BONE.CoatTailBackLow, [0.16, 0, 0]);

    addRelaxedFingerCurl(rot, 0.88, 0.88);

    return {
      hipsPos: [reachL * 0.03, -0.06 + pullWave * 0.1, 0.06],
      rot,
    };
  });

  // 8. INTERACT (0.9s focused forward reach / examine / ignite gesture)
  const interact = bakeClipFromSampler('Interact', 0.9, 18, restHips, (u) => {
    const reach = Math.sin(u * Math.PI);
    const ease = reach * reach * (3 - 2 * reach);
    const rot = new Map<number, [number, number, number]>();

    rot.set(BONE.Hips, [0.06 + ease * 0.08, -ease * 0.08, 0]);
    rot.set(BONE.Spine, [0.08 + ease * 0.14, ease * 0.06, 0]);
    rot.set(BONE.Spine1, [0.06 + ease * 0.12, ease * 0.05, 0]);
    rot.set(BONE.Spine2, [0.04 + ease * 0.08, 0, 0]);
    rot.set(BONE.Neck, [-0.06 + ease * 0.08, 0, 0]);
    rot.set(BONE.Head, [-0.04 + ease * 0.1, 0, 0]);

    // Left hand extends naturally to touch runes, open chests, or kindle braziers
    rot.set(BONE.LeftArm, [-0.12 - ease * 1.08, 0.06 + ease * 0.18, 0.12 - ease * 0.06]);
    rot.set(BONE.LeftForeArm, [-0.26 - ease * 0.42, 0.08, 0]);
    rot.set(BONE.LeftHand, [0.1 - ease * 0.16, 0, 0.06]);

    // Right arm balances slightly back
    rot.set(BONE.RightArm, [0.08 + ease * 0.12, -0.06, -0.1]);
    rot.set(BONE.RightForeArm, [-0.3 - ease * 0.15, -0.05, 0]);

    rot.set(BONE.LeftUpLeg, [-0.12 - ease * 0.1, 0.05, -0.02]);
    rot.set(BONE.LeftLeg, [0.18 + ease * 0.16, 0, 0]);
    rot.set(BONE.LeftFoot, [-0.06 - ease * 0.06, 0, 0]);
    rot.set(BONE.RightUpLeg, [0.06 + ease * 0.06, -0.05, 0.02]);
    rot.set(BONE.RightLeg, [0.1 + ease * 0.1, 0, 0]);
    rot.set(BONE.RightFoot, [-0.16 - ease * 0.06, 0, 0]);

    rot.set(BONE.Scarf1, [0.12 + ease * 0.14, 0, 0]);
    rot.set(BONE.Scarf2, [0.1 + ease * 0.14, 0, 0]);
    rot.set(BONE.Scarf3, [0.08 + ease * 0.12, 0, 0]);
    rot.set(BONE.CoatTailBack, [0.12 + ease * 0.1, 0, 0]);

    addRelaxedFingerCurl(rot, 0.25 + ease * 0.4, 0.3);

    return {
      hipsPos: [0, -0.03 - ease * 0.04, ease * 0.06],
      rot,
    };
  });

  // 9. PULSE CAST (0.85s dramatic defensive bronze resonator shockwave release)
  const pulseCast = bakeClipFromSampler('PulseCast', 0.85, 18, restHips, (u) => {
    const surge = Math.sin(u * Math.PI);
    const windup = u < 0.32 ? Math.sin((u / 0.32) * Math.PI) : 0;
    const release = u >= 0.28 ? Math.sin(Math.min(1, (u - 0.28) / 0.72) * Math.PI) : 0;
    const rot = new Map<number, [number, number, number]>();

    rot.set(BONE.Hips, [0.08 + windup * 0.08 - release * 0.06, 0, 0]);
    rot.set(BONE.Spine, [0.06 + windup * 0.12 - release * 0.12, 0, 0]);
    rot.set(BONE.Spine1, [0.04 + windup * 0.1 - release * 0.14, 0, 0]);
    rot.set(BONE.Spine2, [-release * 0.12, 0, 0]);
    rot.set(BONE.Neck, [-0.04 - release * 0.08, 0, 0]);
    rot.set(BONE.Head, [-0.04 - release * 0.08, 0, 0]);

    // Arms gather inward then burst outward with sonic shockwave
    rot.set(BONE.LeftArm, [-0.55 - windup * 0.45 + release * 0.2, 0.25, 0.12 + release * 0.88]);
    rot.set(BONE.LeftForeArm, [-0.85 + release * 0.55, 0.12, 0]);
    rot.set(BONE.RightArm, [-0.55 - windup * 0.45 + release * 0.2, -0.25, -0.12 - release * 0.88]);
    rot.set(BONE.RightForeArm, [-0.85 + release * 0.55, -0.12, 0]);

    // Braced wide stance
    rot.set(BONE.LeftUpLeg, [-0.28 - surge * 0.1, 0.14, -0.12]);
    rot.set(BONE.LeftLeg, [0.46 + surge * 0.16, 0, 0]);
    rot.set(BONE.LeftFoot, [-0.18, 0, 0.08]);
    rot.set(BONE.RightUpLeg, [-0.24 - surge * 0.08, -0.14, 0.12]);
    rot.set(BONE.RightLeg, [0.42 + surge * 0.14, 0, 0]);
    rot.set(BONE.RightFoot, [-0.18, 0, -0.08]);

    // Dramatic outward wave through scarf & coat tail
    rot.set(BONE.Scarf1, [0.35 + release * 0.52, 0, release * 0.18]);
    rot.set(BONE.Scarf2, [0.3 + release * 0.55, 0, release * 0.22]);
    rot.set(BONE.Scarf3, [0.25 + release * 0.6, 0, release * 0.26]);
    rot.set(BONE.CoatTailBack, [0.32 + release * 0.45, 0, 0]);
    rot.set(BONE.CoatTailBackLow, [0.26 + release * 0.5, 0, 0]);

    addRelaxedFingerCurl(rot, 0.65 - release * 0.55, 0.65 - release * 0.55);

    return {
      hipsPos: [0, -0.06 - windup * 0.06 + release * 0.04, 0],
      rot,
    };
  });

  return [idle, walk, run, crouchIdle, crouchWalk, jump, climb, interact, pulseCast];
}
