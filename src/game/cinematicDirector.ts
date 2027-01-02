import { CinematicCaption } from './types';

export type CinematicId =
  | 'intro_arrival'
  | 'cave_gate_open'
  | 'shrine_discovery'
  | 'amanar_climax';

export interface CinematicKeyframe {
  duration: number;
  camPos: [number, number, number];
  lookAt: [number, number, number];
  speaker?: string;
  text: string;
}

export interface CinematicSequence {
  id: CinematicId;
  title: string;
  keyframes: CinematicKeyframe[];
}

export interface ActiveCinematicState {
  id: CinematicId;
  title: string;
  elapsed: number;
  totalDuration: number;
  keyframes: CinematicKeyframe[];
}

export function buildCinematicSequence(
  id: CinematicId,
  anchor?: { x: number; y: number; z: number; title?: string; loreText?: string }
): CinematicSequence {
  if (id === 'intro_arrival') {
    const ax = anchor?.x ?? 0;
    const ay = anchor?.y ?? 2;
    const az = anchor?.z ?? 44;
    return {
      id,
      title: 'تيزي ن إغرم — جبال الأطلس المتوسط',
      keyframes: [
        {
          duration: 3.4,
          camPos: [ax + 15, ay + 11.5, az + 17],
          lookAt: [ax, ay + 2.0, az - 8],
          speaker: 'أيور',
          text: 'بعد سبع سنوات من الصمت، عادت الجبال تهمس باسم عائلتنا... تيزي ن إغرم ما زالت صامدة وسط الضباب.',
        },
        {
          duration: 3.2,
          camPos: [ax - 4.8, ay + 3.8, az + 6.8],
          lookAt: [ax, ay + 1.5, az - 1.5],
          speaker: 'أيور',
          text: 'رسالة أبي الأخيرة أشارت إلى خمسة أختام عتيقة وإلى بوابةٍ تحت القمم. عليّ لقاء تسليت عند موقد القرية.',
        },
      ],
    };
  }

  if (id === 'cave_gate_open') {
    return {
      id,
      title: 'انفتاح بوابة أمانار',
      keyframes: [
        {
          duration: 3.0,
          camPos: [9, 6.2, -6],
          lookAt: [0, 3.0, -18],
          speaker: 'صدى الكهف',
          text: 'تتجاوب نقوش التيفيناغ «ⴰ ⵎ ⵏ ⵔ» مع نبض الأرض... وتنفرج صخرة الدهور أمام طريق المدينة المنسية.',
        },
        {
          duration: 2.6,
          camPos: [-6, 4.4, -10],
          lookAt: [0, 2.0, -28],
          speaker: 'أيور',
          text: 'الهواء القادم من الأعماق دافئ ومشحون بالبرونز... الحقيقة تنتظرني في الأسفل.',
        },
      ],
    };
  }

  if (id === 'shrine_discovery') {
    const sx = anchor?.x ?? 0;
    const sy = anchor?.y ?? 2;
    const sz = anchor?.z ?? 0;
    return {
      id,
      title: anchor?.title ?? 'مزار أمازيغي عتيق',
      keyframes: [
        {
          duration: 3.4,
          camPos: [sx + 6.5, sy + 4.2, sz + 6.5],
          lookAt: [sx, sy + 1.8, sz],
          speaker: 'نقش المزار',
          text:
            anchor?.loreText ??
            'تتوهّج رموز الأجداد تحت ضوء الفانوس وتمنحك السكينة والدفء.',
        },
      ],
    };
  }

  // amanar_climax
  return {
    id: 'amanar_climax',
    title: 'يقظة أسطرلاب أمانار',
    keyframes: [
      {
        duration: 3.2,
        camPos: [13, 2.2, -77],
        lookAt: [0, -0.5, -88],
        speaker: 'الحارس العتيق',
        text: 'اكتملت الدوائر الثلاث! ها هو نجم سهيل (أمانار) يعود إلى مداره ويُهدّئ صدع الأطلس العظيم.',
      },
      {
        duration: 3.0,
        camPos: [-10, 4.2, -78],
        lookAt: [0, 0.2, -88],
        speaker: 'أيور',
        text: 'انتهت العتمة... عاد الدفء إلى القمم، ولم تذهب تضحية أبي هباءً.',
      },
    ],
  };
}

export interface CinematicCameraDrift {
  dx: number;
  dy: number;
  dz: number;
}

/**
 * Pure, NaN-safe handheld cinematic camera drift modulated by mountain wind and threat tension.
 * Keeps cutscenes organically grounded in live Atlas weather without jarring motion.
 */
export function computeCinematicCameraDrift(
  elapsedRaw: number,
  windStrengthRaw = 0.25,
  threatLevelRaw = 0
): CinematicCameraDrift {
  const elapsed = Number.isFinite(elapsedRaw) ? elapsedRaw : 0;
  const wind = Number.isFinite(windStrengthRaw)
    ? Math.max(0, Math.min(2.5, windStrengthRaw))
    : 0.25;
  const threat = Number.isFinite(threatLevelRaw)
    ? Math.max(0, Math.min(1, threatLevelRaw))
    : 0;

  const amp = Math.min(0.16, 0.018 + wind * 0.032 + threat * 0.075);
  const freq = 1.45 + threat * 2.1 + wind * 0.45;
  const clamp = (v: number) => Number(Math.max(-0.18, Math.min(0.18, v)).toFixed(4));

  return {
    dx: clamp(Math.sin(elapsed * freq) * amp),
    dy: clamp(Math.cos(elapsed * (freq * 1.31) + 0.7) * amp * 0.72),
    dz: clamp(Math.sin(elapsed * (freq * 0.83) + 1.4) * amp * 0.55),
  };
}

export interface CinematicLetterboxProfile {
  letterboxAlpha: number;
  fovZoomDelta: number;
}

/**
 * Pure, NaN-safe ease-in/ease-out cinematic framing curve.
 * Smoothly ramps letterbox opacity (0..1) and telephoto FOV tightening (0..-6.5 deg)
 * at the start and end of landmark/seal discovery cinematics.
 */
export function computeCinematicLetterboxProgress(
  elapsedRaw: number,
  durationRaw: number,
  fadeWindowRaw = 0.65
): CinematicLetterboxProfile {
  if (!Number.isFinite(elapsedRaw) || !Number.isFinite(durationRaw) || durationRaw <= 0) {
    return { letterboxAlpha: 0, fovZoomDelta: 0 };
  }
  const elapsed = Math.max(0, Math.min(durationRaw, elapsedRaw));
  const safeFade =
    Number.isFinite(fadeWindowRaw) && fadeWindowRaw > 0
      ? Math.min(fadeWindowRaw, durationRaw * 0.45)
      : Math.min(0.65, durationRaw * 0.45);
  const edgeDist = Math.min(elapsed, durationRaw - elapsed);
  const t = safeFade > 0.0001 ? Math.max(0, Math.min(1, edgeDist / safeFade)) : 1;
  const alpha = t * t * (3 - 2 * t);
  return {
    letterboxAlpha: Number(alpha.toFixed(3)),
    fovZoomDelta: Number((-6.5 * alpha).toFixed(3)),
  };
}


export interface CinematicDollyEase {
  easeT: number;
  dollyPush: number;
  dramaticTiltRad: number;
}

/**
 * Pure, NaN-safe quintic smootherstep dolly & crane-tilt curve for AMANAR cinematics.
 * Eliminates velocity kinks at keyframe boundaries when revealing shrines or puzzle gates.
 */
export function computeCinematicDollyEase(
  localTRaw: number,
  isFinalSegment: boolean,
  dramaWeightRaw = 1
): CinematicDollyEase {
  const t = Number.isFinite(localTRaw) ? Math.max(0, Math.min(1, localTRaw)) : 0;
  const drama = Number.isFinite(dramaWeightRaw) ? Math.max(0.2, Math.min(1.5, dramaWeightRaw)) : 1;
  // Ken Perlin quintic smootherstep: 6t^5 - 15t^4 + 10t^3
  const easeT = Number((t * t * t * (t * (t * 6 - 15) + 10)).toFixed(4));
  const segScale = isFinalSegment ? 0.28 : 0.68;
  const dollyPush = Number(Math.min(0.75, easeT * segScale).toFixed(4));
  const dramaticTiltRad = Number(
    Math.min(0.045, Math.sin(t * Math.PI) * 0.028 * drama).toFixed(4)
  );
  return { easeT, dollyPush, dramaticTiltRad };
}

export class CinematicDirector {
  private active: ActiveCinematicState | null = null;
  private onComplete: (() => void) | null = null;

  public isActive(): boolean {
    return this.active !== null;
  }

  public getActiveId(): CinematicId | null {
    return this.active?.id ?? null;
  }

  public start(
    id: CinematicId,
    anchor?: { x: number; y: number; z: number; title?: string; loreText?: string },
    onComplete?: () => void
  ): void {
    const safeAnchor = anchor
      ? {
          ...anchor,
          x: Number.isFinite(anchor.x) ? anchor.x : 0,
          y: Number.isFinite(anchor.y) ? anchor.y : 2,
          z: Number.isFinite(anchor.z) ? anchor.z : 46,
        }
      : undefined;
    const seq = buildCinematicSequence(id, safeAnchor);
    const totalDuration = seq.keyframes.reduce((acc, k) => acc + k.duration, 0);
    this.active = {
      id: seq.id,
      title: seq.title,
      elapsed: 0,
      totalDuration,
      keyframes: seq.keyframes,
    };
    this.onComplete = onComplete ?? null;
  }

  public skip(): void {
    if (!this.active) return;
    const cb = this.onComplete;
    this.active = null;
    this.onComplete = null;
    cb?.();
  }

  public step(
    dt: number,
    env?: { windStrength?: number; threatLevel?: number }
  ): {
    camPos: [number, number, number];
    lookAt: [number, number, number];
    caption: CinematicCaption;
    letterboxAlpha: number;
    fovZoomDelta: number;
    finished: boolean;
  } | null {
    if (!this.active) return null;

    const safeDt = Number.isFinite(dt) ? Math.min(Math.max(dt, 0), 0.1) : 0;
    this.active.elapsed += safeDt;
    if (this.active.elapsed >= this.active.totalDuration) {
      const last = this.active.keyframes[this.active.keyframes.length - 1];
      const finishedCaption: CinematicCaption = {
        id: this.active.id,
        title: this.active.title,
        speaker: last.speaker,
        text: last.text,
        progress: 1,
      };
      const cb = this.onComplete;
      this.active = null;
      this.onComplete = null;
      cb?.();
      return {
        camPos: last.camPos,
        lookAt: last.lookAt,
        caption: finishedCaption,
        letterboxAlpha: 0,
        fovZoomDelta: 0,
        finished: true,
      };
    }

    let acc = 0;
    let kfIdx = 0;
    for (let i = 0; i < this.active.keyframes.length; i++) {
      const dur = this.active.keyframes[i].duration;
      if (this.active.elapsed <= acc + dur || i === this.active.keyframes.length - 1) {
        kfIdx = i;
        break;
      }
      acc += dur;
    }

    const curr = this.active.keyframes[kfIdx];
    const next = this.active.keyframes[Math.min(kfIdx + 1, this.active.keyframes.length - 1)];
    const safeDur = Number.isFinite(curr.duration) && curr.duration > 0.001 ? curr.duration : 1;
    const localT = Math.max(0, Math.min(1, (this.active.elapsed - acc) / safeDur));
    // Quintic smootherstep easing for studio cinematic dolly
    const dolly = computeCinematicDollyEase(
      localT,
      kfIdx === this.active.keyframes.length - 1,
      env?.threatLevel ? 1 + env.threatLevel * 0.35 : 1
    );
    const blend = dolly.dollyPush;
    const drift = env
      ? computeCinematicCameraDrift(this.active.elapsed, env.windStrength ?? 0.25, env.threatLevel ?? 0)
      : { dx: 0, dy: 0, dz: 0 };

    const camPos: [number, number, number] = [
      curr.camPos[0] + (next.camPos[0] - curr.camPos[0]) * blend + drift.dx,
      curr.camPos[1] + (next.camPos[1] - curr.camPos[1]) * blend + Math.sin(localT * Math.PI) * 0.35 + drift.dy,
      curr.camPos[2] + (next.camPos[2] - curr.camPos[2]) * blend + drift.dz,
    ];
    const lookAt: [number, number, number] = [
      curr.lookAt[0] + (next.lookAt[0] - curr.lookAt[0]) * blend,
      curr.lookAt[1] + (next.lookAt[1] - curr.lookAt[1]) * blend,
      curr.lookAt[2] + (next.lookAt[2] - curr.lookAt[2]) * blend,
    ];

    const framing = computeCinematicLetterboxProgress(
      this.active.elapsed,
      this.active.totalDuration
    );
    return {
      camPos,
      lookAt,
      caption: {
        id: this.active.id,
        title: this.active.title,
        speaker: curr.speaker,
        text: curr.text,
        progress: Math.min(1, this.active.elapsed / this.active.totalDuration),
      },
      letterboxAlpha: framing.letterboxAlpha,
      fovZoomDelta: framing.fovZoomDelta,
      finished: false,
    };
  }
}


export interface CameraShakeEnvelope {
  offsetX: number;
  offsetY: number;
  rollRad: number;
  active: boolean;
}

/**
 * Pure, NaN-safe trauma-squared multi-harmonic camera shake envelope for lightning strikes,
 * creature roars/impacts, and Amanar defensive pulse casts. Eliminates jagged random jitter.
 */
export function computeCameraShakeEnvelope(
  traumaRaw: number,
  elapsedRaw: number,
  maxOffsetMetersRaw = 0.28
): CameraShakeEnvelope {
  const trauma = Number.isFinite(traumaRaw) ? Math.max(0, Math.min(1, traumaRaw)) : 0;
  if (trauma <= 0.01) {
    return { offsetX: 0, offsetY: 0, rollRad: 0, active: false };
  }
  const elapsed = Number.isFinite(elapsedRaw) ? elapsedRaw : 0;
  const maxOffset = Number.isFinite(maxOffsetMetersRaw)
    ? Math.max(0.05, Math.min(0.6, maxOffsetMetersRaw))
    : 0.28;

  const power = trauma * trauma;
  const amp = power * maxOffset;
  const waveX = Math.sin(elapsed * 37.0) * 0.65 + Math.cos(elapsed * 61.3 + 1.1) * 0.35;
  const waveY = Math.cos(elapsed * 43.7 + 0.4) * 0.65 + Math.sin(elapsed * 53.1 + 2.3) * 0.35;
  const waveRoll = Math.sin(elapsed * 29.4 + 0.8);

  return {
    offsetX: Number((waveX * amp).toFixed(4)),
    offsetY: Number((waveY * amp * 0.85).toFixed(4)),
    rollRad: Number((waveRoll * power * 0.038).toFixed(4)),
    active: true,
  };
}


export interface BossIntroFramingProfile {
  cameraDistanceMeters: number;
  pitchUpDeg: number;
  fovDeg: number;
  dutchRollDeg: number;
  vignetteBoost: number;
}

/**
 * Pure, NaN-safe cinematic framing evaluator for the ancient boss first-reveal sequence
 * inside the subterranean Amazigh city. Sweeps low-angle pitch, focal FOV compression,
 * and subtle dread Dutch roll smoothly across normalized progress [0..1].
 */
export function computeBossIntroFraming(
  progressRaw: number,
  bossHeightMetersRaw = 4.2,
  dreadRaw = 0.7
): BossIntroFramingProfile {
  const t = Number.isFinite(progressRaw) ? Math.max(0, Math.min(1, progressRaw)) : 0;
  const height = Number.isFinite(bossHeightMetersRaw)
    ? Math.max(2.0, Math.min(9.0, bossHeightMetersRaw))
    : 4.2;
  const dread = Number.isFinite(dreadRaw) ? Math.max(0, Math.min(1, dreadRaw)) : 0.7;

  const smooth = t * t * (3 - 2 * t);
  const apex = Math.sin(smooth * Math.PI);
  const heightScale = Math.max(0.6, Math.min(1.5, height / 4.2));

  const cameraDistanceMeters = Number(
    Math.max(4.2, Math.min(11.5, 9.6 - apex * 3.8 + smooth * 0.9)).toFixed(3)
  );
  const pitchUpDeg = Number(
    Math.max(4, Math.min(24, (6.5 + apex * 11.5) * heightScale)).toFixed(2)
  );
  const fovDeg = Number(
    Math.max(46, Math.min(64, 62 - apex * 13)).toFixed(2)
  );
  const dutchRollDeg = Number(
    Math.max(-4.5, Math.min(4.5, Math.sin(smooth * Math.PI * 1.5) * 3.6 * dread)).toFixed(3)
  );
  const vignetteBoost = Number(
    Math.max(0, Math.min(0.45, apex * (0.2 + dread * 0.25))).toFixed(3)
  );

  return {
    cameraDistanceMeters,
    pitchUpDeg,
    fovDeg,
    dutchRollDeg,
    vignetteBoost,
  };
}


export interface SanctuaryArrivalPanProfile {
  yawSweepDeg: number;
  fovBoostDeg: number;
  elevationLiftM: number;
  letterboxAlpha: number;
  active: boolean;
}

/**
 * Pure, NaN-safe serene wide-angle discovery camera pan evaluator for Atlas sanctuaries.
 * Lifts gently into a wide letterboxed panorama and returns smoothly to third-person gameplay.
 */
export function computeSanctuaryArrivalPan(
  elapsedSecRaw: number,
  durationSecRaw = 3.8
): SanctuaryArrivalPanProfile {
  const duration = Number.isFinite(durationSecRaw) && durationSecRaw > 0.2 ? durationSecRaw : 3.8;
  const elapsed = Number.isFinite(elapsedSecRaw) ? Math.max(0, elapsedSecRaw) : 0;

  if (elapsed <= 0 || elapsed >= duration) {
    return {
      yawSweepDeg: 0,
      fovBoostDeg: 0,
      elevationLiftM: 0,
      letterboxAlpha: 0,
      active: false,
    };
  }

  const t = elapsed / duration;
  const bell = Math.sin(t * Math.PI);
  const smoothT = t * t * (3 - 2 * t);

  const yawSweepDeg = Number((-14 + smoothT * 28).toFixed(2));
  const fovBoostDeg = Number((bell * 6.5).toFixed(2));
  const elevationLiftM = Number((bell * 1.35).toFixed(3));
  const letterboxAlpha = Number(Math.min(0.72, bell * 0.85).toFixed(3));

  return {
    yawSweepDeg,
    fovBoostDeg,
    elevationLiftM,
    letterboxAlpha,
    active: true,
  };
}
