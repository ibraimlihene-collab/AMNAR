import { BiomeId, GameSettings } from './types';

export type FootstepSurface = 'dirt' | 'snow' | 'stone' | 'wood' | 'water' | 'cave';

/**
 * Procedural Web Audio API sound & Middle Atlas music engine for AMANAR.
 * Generates layered alpine wind, cave resonance, Outar (lute) pentatonic phrases,
 * Bendir frame-drum pulses, breathy Ney flute wisps, horror dread heartbeats,
 * surface-aware footsteps, and physical interaction Foley with zero external assets.
 */
export interface SanitizedAmbienceInputs {
  dt: number;
  threatLevel: number;
  dreadLevel: number;
}

/**
 * Pure input sanitizer for procedural ambience timers and Web Audio automation targets.
 * Guarantees finite, bounded values even after frame spikes or malformed inputs.
 */
export function sanitizeAmbienceInputs(
  dt: number,
  threatLevel: number,
  dreadLevel = 0
): SanitizedAmbienceInputs {
  const safeDt = Number.isFinite(dt) ? Math.min(Math.max(dt, 0), 0.25) : 0;
  const safeThreat = Number.isFinite(threatLevel) ? Math.min(Math.max(threatLevel, 0), 1) : 0;
  const safeDread = Number.isFinite(dreadLevel) ? Math.min(Math.max(dreadLevel, 0), 1) : 0;
  return {
    dt: safeDt,
    threatLevel: safeThreat,
    dreadLevel: safeDread,
  };
}

export interface SubterraneanAcousticProfile {
  echoGain: number;
  echoDelaySec: number;
  tapCount: 0 | 1 | 2 | 3;
  dampingHz: number;
  isSubterranean: boolean;
}

/**
 * Pure, NaN-safe subterranean & indoor masonry acoustic reverb profile.
 * Produces expansive 3-tap stone reverberation in the Ancient City, tighter 3-tap
 * cavern slapback in Underground Caves, and subtle 1-tap room warmth inside Kasbah interiors.
 */
export function computeSubterraneanAcousticProfile(
  biome: BiomeId,
  indoorBlendRaw = 0
): SubterraneanAcousticProfile {
  const indoor = Number.isFinite(indoorBlendRaw)
    ? Math.max(0, Math.min(1, indoorBlendRaw))
    : 0;

  if (biome === 'ancient_city') {
    return {
      echoGain: 0.36,
      echoDelaySec: 0.145,
      tapCount: 3,
      dampingHz: 920,
      isSubterranean: true,
    };
  }
  if (biome === 'underground_caves') {
    return {
      echoGain: 0.3,
      echoDelaySec: 0.115,
      tapCount: 3,
      dampingHz: 780,
      isSubterranean: true,
    };
  }
  if (indoor > 0.4) {
    return {
      echoGain: Number((0.14 * indoor).toFixed(3)),
      echoDelaySec: 0.068,
      tapCount: 1,
      dampingHz: 680,
      isSubterranean: false,
    };
  }
  return {
    echoGain: 0,
    echoDelaySec: 0,
    tapCount: 0,
    dampingHz: 1200,
    isSubterranean: false,
  };
}

export interface FootstepWeatherModulation {
  gainScale: number;
  freqScale: number;
  windAmbienceGainMult: number;
  windAmbienceFreqMult: number;
}

/**
 * Computes weather-reactive acoustic modulation for footsteps and ambient mountain wind.
 * Heavy winds softly attenuate footstep clarity (matching AI wind-hearing masking), while
 * snow and wetness brighten surface crunch/splash texture and lift ambient storm howl.
 */
export function computeFootstepWeatherModulation(
  windStrengthRaw?: number,
  wetnessRaw?: number,
  snowIntensityRaw?: number
): FootstepWeatherModulation {
  const wind = Number.isFinite(windStrengthRaw)
    ? Math.max(0, Math.min(2.0, windStrengthRaw as number))
    : 0.5;
  const wet = Number.isFinite(wetnessRaw)
    ? Math.max(0, Math.min(1.0, wetnessRaw as number))
    : 0;
  const snow = Number.isFinite(snowIntensityRaw)
    ? Math.max(0, Math.min(1.0, snowIntensityRaw as number))
    : 0;

  const windExcess = Math.max(0, wind - 0.6);
  const rawGain = 1.0 - windExcess * 0.28 + wet * 0.08 + snow * 0.06;
  const gainScale = Number(Math.max(0.65, Math.min(1.12, rawGain)).toFixed(3));
  const rawFreq = 1.0 + snow * 0.14 + wet * 0.1 - Math.max(0, wind - 0.8) * 0.08;
  const freqScale = Number(Math.max(0.85, Math.min(1.24, rawFreq)).toFixed(3));
  const windAmbienceGainMult = Number(
    Math.max(0.7, Math.min(1.85, 0.72 + wind * 0.42 + snow * 0.18 + wet * 0.1)).toFixed(3)
  );
  const windAmbienceFreqMult = Number(
    Math.max(0.8, Math.min(1.55, 0.84 + wind * 0.28 + snow * 0.14)).toFixed(3)
  );

  return { gainScale, freqScale, windAmbienceGainMult, windAmbienceFreqMult };
}

export interface WindAltitudeProfile {
  freqMult: number;
  gainMult: number;
}

/**
 * Pure, NaN-safe altitude-driven wind pitch & intensity modulator for Middle Atlas elevations.
 * High snow peaks raise alpine wind whistle frequency and gain; subterranean caves muffle wind.
 */
export function computeWindAltitudePitch(
  altitudeMetersRaw?: number,
  windStrengthRaw?: number,
  isSubterranean = false
): WindAltitudeProfile {
  if (isSubterranean) {
    return { freqMult: 0.88, gainMult: 0.85 };
  }
  const alt = Number.isFinite(altitudeMetersRaw)
    ? Math.max(1000, Math.min(3500, altitudeMetersRaw as number))
    : 1650;
  const wind = Number.isFinite(windStrengthRaw)
    ? Math.max(0, Math.min(2.0, windStrengthRaw as number))
    : 0.5;
  const altFactor = Math.max(0, Math.min(1, (alt - 1750) / 850));
  const freqMult = Number(Math.max(0.85, Math.min(1.38, 1.0 + altFactor * (0.24 + wind * 0.07))).toFixed(3));
  const gainMult = Number(Math.max(0.85, Math.min(1.32, 1.0 + altFactor * (0.2 + wind * 0.06))).toFixed(3));
  return { freqMult, gainMult };
}

export interface ThreatHeartbeatProfile {
  active: boolean;
  bpm: number;
  intervalSec: number;
  volume: number;
}

/**
 * Pure, NaN-safe psychological horror heartbeat cadence evaluator.
 * - Silences heartbeat inside safe hearth sanctuaries.
 * - Escalates BPM (74..146) and volume (0.03..0.20) smoothly as creature threat or dread rises above 0.34.
 */
export function computeThreatHeartbeatProfile(
  threatLevelRaw: number,
  dreadLevelRaw: number,
  inSafeZone = false
): ThreatHeartbeatProfile {
  if (inSafeZone) {
    return { active: false, bpm: 64, intervalSec: 0.938, volume: 0 };
  }
  const threat = Number.isFinite(threatLevelRaw) ? Math.max(0, Math.min(1, threatLevelRaw)) : 0;
  const rawDread = Number.isFinite(dreadLevelRaw) ? Math.max(0, dreadLevelRaw) : 0;
  const dreadNorm = Math.min(1, rawDread > 1 ? rawDread / 100 : rawDread);
  const tension = Math.max(threat, dreadNorm * 0.92);

  if (tension <= 0.34) {
    return { active: false, bpm: 66, intervalSec: 0.909, volume: 0 };
  }

  const norm = Math.min(1, (tension - 0.34) / 0.66);
  const bpm = Math.round(74 + norm * 72);
  const intervalSec = Number(Math.max(0.41, 60 / bpm).toFixed(3));
  const volume = Number(Math.min(0.2, 0.03 + norm * 0.17).toFixed(3));
  return { active: true, bpm, intervalSec, volume };
}

export class AmanarSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private windGain: GainNode | null = null;
  private droneOsc: OscillatorNode | null = null;
  private droneGain: GainNode | null = null;
  private initialized = false;
  private paused = false;
  private settings: GameSettings = {
    graphicsQuality: 'medium',
    lightingCycle: 'dynamic',
    masterVolume: 0.75,
    musicVolume: 0.55,
    sfxVolume: 0.8,
    mouseSensitivity: 1.0,
    invertY: false,
    muted: false,
  };
  private motifTimer = 3.5;
  private bendirTimer = 6.0;
  private neyTimer = 11.0;
  private heartbeatTimer = 0.8;

  public unlock() {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      this.ctx = ctx;

      const master = ctx.createGain();
      master.connect(ctx.destination);
      this.masterGain = master;

      const sfx = ctx.createGain();
      sfx.connect(master);
      this.sfxGain = sfx;

      const music = ctx.createGain();
      music.connect(master);
      this.musicGain = music;

      // Shared white-noise buffer for wind, surface footsteps, whispers, fire crackles
      const bufSize = ctx.sampleRate * 2;
      const noiseBuf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = noiseBuf;

      // Continuous alpine wind noise bed
      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuf;
      noise.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 320;
      filter.Q.value = 2.4;
      this.windFilter = filter;

      const windG = ctx.createGain();
      windG.gain.value = 0.06;
      this.windGain = windG;

      noise.connect(filter);
      filter.connect(windG);
      windG.connect(music);
      noise.start();

      // Subterranean / mountain harmonic drone
      const drone = ctx.createOscillator();
      drone.type = 'triangle';
      drone.frequency.value = 73.42; // D2
      const droneG = ctx.createGain();
      droneG.gain.value = 0.028;
      const droneLP = ctx.createBiquadFilter();
      droneLP.type = 'lowpass';
      droneLP.frequency.value = 175;
      drone.connect(droneLP);
      droneLP.connect(droneG);
      droneG.connect(music);
      drone.start();
      this.droneOsc = drone;
      this.droneGain = droneG;

      this.initialized = true;
      this.applySettings(this.settings);
    } catch {
      // Transactional cleanup so partial AudioContext/nodes never leak on init failure
      try {
        this.droneOsc?.stop();
        this.droneOsc?.disconnect();
      } catch {
        // ignore
      }
      if (this.ctx) {
        void this.ctx.close().catch(() => {});
      }
      this.ctx = null;
      this.masterGain = null;
      this.sfxGain = null;
      this.musicGain = null;
      this.windFilter = null;
      this.windGain = null;
      this.droneOsc = null;
      this.droneGain = null;
      this.noiseBuffer = null;
      this.initialized = false;
    }
  }

  public applySettings(settings: GameSettings) {
    this.settings = { ...settings };
    if (!this.ctx || !this.masterGain || !this.sfxGain || !this.musicGain) return;
    const now = this.ctx.currentTime;
    const targetMaster = settings.muted || this.paused ? 0 : settings.masterVolume;
    this.masterGain.gain.setTargetAtTime(targetMaster, now, 0.05);
    this.sfxGain.gain.setTargetAtTime(settings.sfxVolume, now, 0.05);
    this.musicGain.gain.setTargetAtTime(settings.musicVolume, now, 0.05);
  }

  public setPaused(paused: boolean) {
    this.paused = paused;
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const target = paused || this.settings.muted ? 0 : this.settings.masterVolume;
    this.masterGain.gain.setTargetAtTime(target, now, 0.08);
  }

  public updateAmbience(
    biome: BiomeId,
    threatLevelRaw: number,
    dtRaw: number,
    dreadLevelRaw = 0,
    windStrengthRaw = 0.5,
    wetnessRaw = 0,
    snowIntensityRaw = 0,
    altitudeMetersRaw = 1650,
    inSafeZone = false
  ) {
    if (!this.ctx || !this.windFilter || !this.windGain || !this.droneOsc || !this.droneGain) return;
    const weatherAudio = computeFootstepWeatherModulation(
      windStrengthRaw,
      wetnessRaw,
      snowIntensityRaw
    );
    const { dt, threatLevel, dreadLevel } = sanitizeAmbienceInputs(
      dtRaw,
      threatLevelRaw,
      dreadLevelRaw
    );
    const now = this.ctx.currentTime;

    let windFreq = 320;
    let windVol = 0.06;
    let droneFreq = 73.42; // D2
    let droneVol = 0.026;

    if (biome === 'snow_mountains') {
      windFreq = 680;
      windVol = 0.14;
      droneFreq = 82.41;
    } else if (biome === 'valley_waterfall') {
      windFreq = 920;
      windVol = 0.15;
    } else if (biome === 'underground_caves' || biome === 'ancient_city') {
      windFreq = 155;
      windVol = 0.04;
      droneFreq = 55.0; // A1
      droneVol = 0.068;
    } else if (biome === 'fog_region') {
      windFreq = 250;
      windVol = 0.095;
      droneFreq = 65.41; // C2
      droneVol = 0.055;
    }

    const tension = Math.max(threatLevel, dreadLevel * 0.85);
    if (tension > 0.25) {
      droneVol += tension * 0.065;
      droneFreq *= 1 + tension * 0.06;
    }

    const altPitch = computeWindAltitudePitch(
      altitudeMetersRaw,
      windStrengthRaw,
      biome === 'underground_caves' || biome === 'ancient_city'
    );
    const modWindFreq = Math.min(1850, windFreq * weatherAudio.windAmbienceFreqMult * altPitch.freqMult);
    const modWindVol = Math.min(0.28, windVol * weatherAudio.windAmbienceGainMult * altPitch.gainMult);
    this.windFilter.frequency.setTargetAtTime(modWindFreq, now, 0.4);
    this.windGain.gain.setTargetAtTime(modWindVol, now, 0.4);
    this.droneOsc.frequency.setTargetAtTime(droneFreq, now, 0.5);
    this.droneGain.gain.setTargetAtTime(droneVol, now, 0.35);

    // 1. Middle Atlas Outar (3-string Amazigh lute) 2-3 note sparse pentatonic phrase
    this.motifTimer -= dt;
    if (this.motifTimer <= 0 && this.musicGain) {
      this.motifTimer = 8 + Math.random() * 7;
      if (threatLevel < 0.52) {
        const scale =
          biome === 'ancient_city' || biome === 'underground_caves'
            ? [146.83, 164.81, 174.61, 220.0, 233.08, 293.66] // Dark D Phrygian/Hijaz tint
            : [146.83, 174.61, 196.0, 220.0, 261.63, 293.66]; // Middle Atlas D minor pentatonic
        const rootIdx = Math.floor(Math.random() * (scale.length - 1));
        const phrase = [scale[rootIdx], scale[Math.min(scale.length - 1, rootIdx + 1)]];
        if (Math.random() > 0.4) {
          phrase.push(scale[Math.max(0, rootIdx - 1)]);
        }
        phrase.forEach((f, idx) => {
          window.setTimeout(() => {
            if (this.musicGain) this.playOutarPluck(f, 0.055, 1.9, this.musicGain);
          }, idx * 290);
        });
      }
    }

    // 2. Gentle Bendir (Middle Atlas frame drum) soft pulse during calm exploration
    this.bendirTimer -= dt;
    if (this.bendirTimer <= 0 && this.musicGain) {
      this.bendirTimer = 4.6 + Math.random() * 3.8;
      if (threatLevel < 0.4 && (biome === 'village' || biome === 'cedar_forest' || biome === 'valley_waterfall')) {
        this.playBendirTap(0.045, this.musicGain);
        window.setTimeout(() => {
          if (this.musicGain) this.playBendirTap(0.028, this.musicGain, 118);
        }, 320);
      }
    }

    // 3. Breathy Alpine Ney flute wisp in high mountains & waterfall valleys
    this.neyTimer -= dt;
    if (this.neyTimer <= 0 && this.musicGain) {
      this.neyTimer = 14 + Math.random() * 11;
      if (threatLevel < 0.35 && (biome === 'snow_mountains' || biome === 'valley_waterfall' || biome === 'village')) {
        const neyScale = [587.33, 659.25, 698.46, 880.0];
        const freq = neyScale[Math.floor(Math.random() * neyScale.length)];
        this.playNeyBreath(freq, 0.028, 2.8, this.musicGain);
      }
    }

    // 4. Psychological Dread Heartbeat when tension or dread is elevated (silenced in safe hearths)
    const hb = computeThreatHeartbeatProfile(threatLevel, dreadLevel, inSafeZone);
    if (hb.active && this.sfxGain) {
      this.heartbeatTimer -= dt;
      if (this.heartbeatTimer <= 0) {
        this.heartbeatTimer = hb.intervalSec;
        this.playHeartbeat(hb.volume);
      }
    }
  }

  private playOutarPluck(freq: number, vol: number, duration: number, dest: AudioNode) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();

    osc1.type = 'triangle';
    osc2.type = 'sawtooth';
    osc1.frequency.setValueAtTime(freq, now);
    osc2.frequency.setValueAtTime(freq * 2.002, now); // subtle plucked string overtone

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(freq * 5.2, now);
    filter.frequency.exponentialRampToValueAtTime(freq * 1.4, now + duration * 0.7);

    const g2 = this.ctx.createGain();
    g2.gain.value = 0.22;

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.014);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc1.connect(filter);
    osc2.connect(g2);
    g2.connect(filter);
    filter.connect(g);
    g.connect(dest);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + duration + 0.05);
    osc2.stop(now + duration + 0.05);
  }

  private playBendirTap(vol: number, dest: AudioNode, pitch = 84) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(pitch * 1.25, now);
    osc.frequency.exponentialRampToValueAtTime(pitch * 0.58, now + 0.22);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
    osc.connect(g);
    g.connect(dest);
    osc.start(now);
    osc.stop(now + 0.28);
  }

  private playNeyBreath(freq: number, vol: number, duration: number, dest: AudioNode) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const vib = this.ctx.createOscillator();
    const vibG = this.ctx.createGain();
    const g = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    vib.frequency.value = 4.6;
    vibG.gain.value = 6.5;
    vib.connect(vibG);
    vibG.connect(osc.frequency);

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + duration * 0.35);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(g);
    g.connect(dest);
    osc.start(now);
    vib.start(now);
    osc.stop(now + duration + 0.05);
    vib.stop(now + duration + 0.05);
  }

  private playHeartbeat(vol: number) {
    if (!this.ctx || !this.sfxGain) return;
    const pulse = (delay: number, gainMult: number) => {
      if (!this.ctx || !this.sfxGain) return;
      const t = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(62, t);
      osc.frequency.exponentialRampToValueAtTime(32, t + 0.14);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(vol * gainMult, t + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.2);
    };
    pulse(0, 1.0);
    pulse(0.18, 0.65);
  }

  public playFootstep(
    surface: FootstepSurface | boolean,
    isCaveOrIntensity: boolean | number = 1.0,
    weatherMod?: Partial<FootstepWeatherModulation>,
    acoustic?: SubterraneanAcousticProfile
  ) {
    if (!this.ctx || !this.sfxGain) return;
    const weatherGain = Number.isFinite(weatherMod?.gainScale)
      ? Math.max(0.5, Math.min(1.25, weatherMod!.gainScale as number))
      : 1.0;
    const weatherFreq = Number.isFinite(weatherMod?.freqScale)
      ? Math.max(0.75, Math.min(1.35, weatherMod!.freqScale as number))
      : 1.0;
    const isCaveLegacy = typeof isCaveOrIntensity === 'boolean' ? isCaveOrIntensity : false;
    const intensity =
      typeof isCaveOrIntensity === 'number'
        ? Math.max(0.35, Math.min(1.5, isCaveOrIntensity))
        : 1.0;

    const surf: FootstepSurface =
      typeof surface === 'boolean'
        ? surface
          ? 'snow'
          : isCaveLegacy
            ? 'cave'
            : 'dirt'
        : surface;

    const now = this.ctx.currentTime;
    const jitter = 0.91 + Math.random() * 0.18;

    // 1. Grounded heel-strike low impact thud
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    const basePitch =
      surf === 'wood'
        ? 142
        : surf === 'stone' || surf === 'cave'
          ? 128
          : surf === 'snow'
            ? 82
            : surf === 'water'
              ? 108
              : 94;
    osc.type = surf === 'wood' ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(basePitch * jitter, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.088);
    const heelGain = (surf === 'snow' ? 0.052 : surf === 'wood' ? 0.095 : 0.082) * intensity * weatherGain;
    g.gain.setValueAtTime(heelGain, now);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.105);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.115);

    // 2. Surface texture crunch / gravel grit / snow compression / water splash
    if (this.noiseBuffer) {
      const triggerTextureLayer = (delay: number, freqMult: number, gainMult: number, dur: number) => {
        if (!this.ctx || !this.sfxGain || !this.noiseBuffer) return;
        const t = now + delay;
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value =
          (surf === 'snow'
            ? 1720
            : surf === 'water'
              ? 1280
              : surf === 'stone' || surf === 'cave'
                ? 980
                : surf === 'wood'
                  ? 520
                  : 720) *
          jitter *
          freqMult *
          weatherFreq;
        bp.Q.value = surf === 'snow' ? 1.25 : surf === 'water' ? 0.82 : surf === 'wood' ? 2.6 : 1.9;
        const ng = this.ctx.createGain();
        const peak =
          (surf === 'snow' ? 0.068 : surf === 'water' ? 0.072 : surf === 'dirt' ? 0.044 : 0.036) *
          intensity *
          gainMult *
          weatherGain;
        ng.gain.setValueAtTime(0.001, t);
        ng.gain.linearRampToValueAtTime(peak, t + 0.012);
        ng.gain.exponentialRampToValueAtTime(0.0008, t + dur);
        src.connect(bp);
        bp.connect(ng);
        ng.connect(this.sfxGain);
        src.start(t, Math.random() * 1.4, dur + 0.03);
      };

      // Heel contact crunch
      const mainDur = surf === 'water' ? 0.18 : surf === 'snow' ? 0.13 : 0.075;
      triggerTextureLayer(0, 1.0, 1.0, mainDur);

      // Delayed forefoot/toe weight roll-off (+38ms) for realistic human stride cadence
      const toeDelay = surf === 'snow' ? 0.044 : 0.036;
      triggerTextureLayer(toeDelay, surf === 'snow' ? 1.28 : 1.15, 0.58, mainDur * 0.78);

      // Multi-tap stone cavern & indoor masonry slapback reverberation
      if (acoustic && acoustic.tapCount > 0 && acoustic.echoGain > 0) {
        const baseDelay = acoustic.echoDelaySec;
        const baseGain = acoustic.echoGain;
        for (let tap = 1; tap <= acoustic.tapCount; tap++) {
          const decay = Math.pow(0.56, tap - 1);
          triggerTextureLayer(
            baseDelay * tap * (1 + (tap - 1) * 0.08),
            Math.max(0.55, 0.9 - (tap - 1) * 0.13),
            baseGain * decay,
            0.072 + tap * 0.014
          );
        }
      } else if (surf === 'cave') {
        triggerTextureLayer(0.115, 0.88, 0.30, 0.075);
        triggerTextureLayer(0.245, 0.74, 0.17, 0.09);
        triggerTextureLayer(0.41, 0.62, 0.09, 0.11);
      }
    }
  }

  public playClimbMantle() {
    if (!this.ctx || !this.sfxGain) return;
    this.playFootstep('stone');
    window.setTimeout(() => this.playFootstep('dirt'), 240);
    window.setTimeout(() => this.playFootstep('stone'), 520);
  }

  public playChestOpen() {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    // Wooden creak + bronze latch click
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.linearRampToValueAtTime(290, now + 0.28);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 620;
    g.gain.setValueAtTime(0.07, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    osc.connect(lp);
    lp.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.36);
    window.setTimeout(() => {
      if (this.sfxGain) this.playOutarPluck(440, 0.11, 0.6, this.sfxGain);
    }, 180);
  }

  public playBrazierIgnite() {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(340, now);
      bp.frequency.exponentialRampToValueAtTime(1150, now + 0.22);
      bp.frequency.exponentialRampToValueAtTime(280, now + 0.72);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.22, now + 0.08);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.78);
      src.connect(bp);
      bp.connect(g);
      g.connect(this.sfxGain);
      src.start(now, 0, 0.8);
    }
    this.playOutarPluck(293.66, 0.12, 1.2, this.sfxGain);
  }

  public playShrineAwaken() {
    if (!this.ctx || !this.sfxGain) return;
    const chord = [220.0, 293.66, 349.23, 440.0, 587.33];
    chord.forEach((f, idx) => {
      window.setTimeout(() => {
        if (this.sfxGain) this.playOutarPluck(f, 0.14, 2.2, this.sfxGain);
      }, idx * 140);
    });
  }

  public playMountainTremor() {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(48, now);
    osc.frequency.linearRampToValueAtTime(32, now + 1.8);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.18, now + 0.35);
    g.gain.exponentialRampToValueAtTime(0.001, now + 2.1);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 2.15);
  }

  public playPulse() {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(72, now + 0.65);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1400, now);
    lp.frequency.exponentialRampToValueAtTime(220, now + 0.65);
    g.gain.setValueAtTime(0.24, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
    osc.connect(lp);
    lp.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.75);
  }

  public playDetectorPing(strength: number) {
    if (!this.ctx || !this.sfxGain) return;
    const safeStrength = Number.isFinite(strength) ? Math.max(0, Math.min(1, strength)) : 0;
    const freq = 660 + safeStrength * 580;
    this.playOutarPluck(freq, 0.08, 0.14, this.sfxGain);
  }

  public playDetectorProximityChime(kind: 'shrine' | 'clue') {
    if (!this.ctx || !this.sfxGain) return;
    const root = kind === 'shrine' ? 587.33 : 523.25;
    const harmonic = kind === 'shrine' ? 880.0 : 659.25;
    this.playOutarPluck(root, 0.095, 0.42, this.sfxGain);
    const delayMs = 95;
    setTimeout(() => {
      if (!this.ctx || !this.sfxGain || this.paused) return;
      this.playOutarPluck(harmonic, 0.08, 0.55, this.sfxGain);
    }, delayMs);
  }

  public playLowBatteryAlert() {
    if (!this.ctx || !this.sfxGain || this.paused) return;
    const now = this.ctx.currentTime;
    const notes = [440, 329.63];
    notes.forEach((freq, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const start = now + idx * 0.14;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.92, start + 0.11);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.065, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.12);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(start);
      osc.stop(start + 0.13);
    });
  }

  public playHeartbeatPulse(intensity = 0.6) {
    if (!this.ctx || !this.sfxGain || this.paused) return;
    const safeInt = Number.isFinite(intensity) ? Math.max(0.15, Math.min(1, intensity)) : 0.6;
    const now = this.ctx.currentTime;
    const beats: Array<{ offset: number; startHz: number; endHz: number; peak: number }> = [
      { offset: 0, startHz: 58, endHz: 36, peak: 0.17 * safeInt },
      { offset: 0.165, startHz: 66, endHz: 40, peak: 0.12 * safeInt },
    ];
    for (const b of beats) {
      const t0 = now + b.offset;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(b.startHz, t0);
      osc.frequency.exponentialRampToValueAtTime(b.endHz, t0 + 0.11);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(b.peak, t0 + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.13);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t0);
      osc.stop(t0 + 0.14);
    }
  }

  public playFrostShiver(intensity = 0.5) {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer || this.paused) return;
    const safeInt = Number.isFinite(intensity) ? Math.max(0.15, Math.min(1, intensity)) : 0.5;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1150, now);
    filter.Q.setValueAtTime(3.6, now);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.075 * safeInt, now + 0.08);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.62);

    // Subtle 13Hz shiver tremor modulation
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(13, now);
    lfoGain.gain.setValueAtTime(0.032 * safeInt, now);
    lfo.connect(lfoGain);
    lfoGain.connect(env.gain);

    src.connect(filter);
    filter.connect(env);
    env.connect(this.sfxGain);

    src.start(now);
    lfo.start(now);
    src.stop(now + 0.66);
    lfo.stop(now + 0.66);
  }

  public playChimeNote(noteIndex: number) {
    if (!this.ctx || !this.sfxGain) return;
    const notes = [293.66, 349.23, 440.0, 523.25];
    const freq = notes[noteIndex % notes.length];
    this.playOutarPluck(freq, 0.16, 1.4, this.sfxGain);
  }

  public playCreatureTelegraph() {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.linearRampToValueAtTime(240, now + 0.45);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.14, now + 0.18);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.58);
  }

  public playPlayerHurt() {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.35);
    g.gain.setValueAtTime(0.28, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.4);
  }

  public playPuzzleSolved() {
    if (!this.ctx || !this.sfxGain) return;
    const chord = [293.66, 369.99, 440.0, 587.33];
    chord.forEach((f, idx) => {
      window.setTimeout(() => {
        if (this.sfxGain) this.playOutarPluck(f, 0.14, 1.8, this.sfxGain);
      }, idx * 110);
    });
  }

  public playVictoryFanfare() {
    if (!this.ctx || !this.sfxGain) return;
    const notes = [293.66, 349.23, 440.0, 523.25, 587.33];
    notes.forEach((f, idx) => {
      window.setTimeout(() => {
        if (this.sfxGain) this.playOutarPluck(f, 0.16, 2.4, this.sfxGain);
      }, idx * 150);
    });
  }

  /**
   * Procedural spatial horror whisper panned toward an alerting or stalking creature.
   * pan: -1 (left) to +1 (right), intensity: 0..1.
   */
  public playThreatWhisper(pan = 0, intensity = 0.55) {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const clampedPan = Math.max(-1, Math.min(1, pan));
    const gainPeak = Math.max(0.02, Math.min(0.22, intensity * 0.18));

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(780, now);
    filter.frequency.exponentialRampToValueAtTime(1650, now + 0.38);
    filter.frequency.exponentialRampToValueAtTime(520, now + 1.05);
    filter.Q.setValueAtTime(5.2, now);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(gainPeak, now + 0.24);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 1.1);

    src.connect(filter);
    filter.connect(env);

    if (typeof this.ctx.createStereoPanner === 'function') {
      const panner = this.ctx.createStereoPanner();
      panner.pan.setValueAtTime(clampedPan, now);
      env.connect(panner);
      panner.connect(this.sfxGain);
    } else {
      env.connect(this.sfxGain);
    }

    src.start(now);
    src.stop(now + 1.15);
  }

  /**
   * Procedural delayed storm thunder rumble synchronized with lightning flashes.
   */
  public playThunderRumble(intensity = 0.7) {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer) return;
    const clamped = Math.max(0.25, Math.min(1, intensity));
    const delay = 0.35 + (1 - clamped) * 0.45;
    const start = this.ctx.currentTime + delay;

    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(160, start);
    filter.frequency.exponentialRampToValueAtTime(52, start + 2.4);

    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, start);
    nGain.gain.linearRampToValueAtTime(0.24 * clamped, start + 0.18);
    nGain.gain.exponentialRampToValueAtTime(0.0001, start + 2.6);

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.sfxGain);
    noise.start(start);
    noise.stop(start + 2.7);

    // Sub-bass distant crack boom
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(52, start);
    osc.frequency.exponentialRampToValueAtTime(26, start + 1.4);

    const oGain = this.ctx.createGain();
    oGain.gain.setValueAtTime(0.0001, start);
    oGain.gain.linearRampToValueAtTime(0.16 * clamped, start + 0.08);
    oGain.gain.exponentialRampToValueAtTime(0.0001, start + 1.5);

    osc.connect(oGain);
    oGain.connect(this.sfxGain);
    osc.start(start);
    osc.stop(start + 1.6);
  }

  /**
   * Procedural exhausted breathing swell played rhythmically when stamina drops critically low.
   */
  public playExhaustedBreath(intensity = 0.6) {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer || this.paused) return;
    const now = this.ctx.currentTime;
    const clamped = Number.isFinite(intensity) ? Math.max(0.2, Math.min(1, intensity)) : 0.6;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(540, now);
    filter.frequency.exponentialRampToValueAtTime(320, now + 0.55);
    filter.Q.setValueAtTime(2.8, now);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.085 * clamped, now + 0.16);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.62);

    src.connect(filter);
    filter.connect(env);
    env.connect(this.sfxGain);
    src.start(now, Math.random() * 1.2, 0.68);
  }

  public playInteract() {
    if (!this.ctx || !this.sfxGain) return;
    this.playOutarPluck(520, 0.09, 0.18, this.sfxGain);
  }

  public dispose() {
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
      this.initialized = false;
    }
  }
}

export interface EchoReverbProfile {
  wetness: number; // 0.05..0.85 acoustic echo mix
  decaySeconds: number; // 0.35..2.8 tail length
  lowpassHz: number; // 1400..4600 acoustic damping
}

/**
 * Pure, NaN-safe dynamic acoustic echo/reverb profile across Atlas environments.
 */
export function computeEchoReverbWetness(
  biome: BiomeId,
  indoorBlendRaw: number,
  wallProximityRaw = 12
): EchoReverbProfile {
  const indoor = Number.isFinite(indoorBlendRaw) ? Math.max(0, Math.min(1, indoorBlendRaw)) : 0;
  const wallDist = Number.isFinite(wallProximityRaw) ? Math.max(0.5, Math.min(40, wallProximityRaw)) : 12;

  let baseWet = 0.14;
  let baseDecay = 0.55;
  let baseLp = 4200;

  if (biome === 'underground_caves') {
    baseWet = 0.72;
    baseDecay = 2.45;
    baseLp = 1950;
  } else if (biome === 'ancient_city') {
    baseWet = 0.64;
    baseDecay = 2.15;
    baseLp = 2250;
  } else if (biome === 'mountain_ruins') {
    baseWet = 0.36;
    baseDecay = 1.25;
    baseLp = 3100;
  } else if (biome === 'snow_mountains') {
    baseWet = 0.22;
    baseDecay = 0.95;
    baseLp = 3650;
  } else if (biome === 'fog_valley') {
    baseWet = 0.26;
    baseDecay = 1.05;
    baseLp = 2900;
  } else if (biome === 'village') {
    baseWet = 0.18;
    baseDecay = 0.68;
    baseLp = 3850;
  }

  const wallBoost = Math.max(0, 1 - wallDist / 16) * 0.14;
  const indoorWet = baseWet + indoor * (0.42 - baseWet) * 0.65 + wallBoost;
  const wetness = Number(Math.max(0.05, Math.min(0.85, indoorWet)).toFixed(3));
  const decaySeconds = Number(
    Math.max(0.35, Math.min(2.8, baseDecay * (1 - indoor * 0.22) + wallBoost * 0.8)).toFixed(3)
  );
  const lowpassHz = Math.round(Math.max(1400, Math.min(4600, baseLp - indoor * 650)));

  return { wetness, decaySeconds, lowpassHz };
}


export interface WindChimeHarmony {
  fundamentalHz: number;
  overtoneHz: number;
  sustainSeconds: number;
  gain: number;
}

const ATLAS_CHIME_SCALE_HZ = [392.0, 440.0, 523.25, 587.33] as const;

/**
 * Pure, NaN-safe pentatonic harmonic synthesizer profile for the high Atlas snow-peak bronze chimes.
 * Scales chime sustain, crystalline overtone alignment, and gain with mountain wind and puzzle progress.
 */
export function computeWindChimeHarmony(
  windStrengthRaw: number,
  solvedRatioRaw: number,
  chimeIndexRaw: number
): WindChimeHarmony {
  const wind = Number.isFinite(windStrengthRaw) ? Math.max(0, Math.min(2.0, windStrengthRaw)) : 0.4;
  const solved = Number.isFinite(solvedRatioRaw) ? Math.max(0, Math.min(1.0, solvedRatioRaw)) : 0;
  const idx = Number.isFinite(chimeIndexRaw)
    ? ((Math.floor(chimeIndexRaw) % ATLAS_CHIME_SCALE_HZ.length) + ATLAS_CHIME_SCALE_HZ.length) %
      ATLAS_CHIME_SCALE_HZ.length
    : 0;

  const fundamentalHz = ATLAS_CHIME_SCALE_HZ[idx];
  const overtoneRatio = 1.48 + solved * 0.02;
  const overtoneHz = Number((fundamentalHz * overtoneRatio).toFixed(2));
  const sustainSeconds = Number(
    Math.max(0.85, Math.min(2.8, 1.05 + solved * 1.15 + Math.min(1, wind) * 0.45)).toFixed(3)
  );
  const gain = Number(
    Math.max(0.06, Math.min(0.42, 0.08 + wind * 0.14 + solved * 0.09)).toFixed(3)
  );

  return { fundamentalHz, overtoneHz, sustainSeconds, gain };
}


export interface CreatureHeartbeatMix {
  bpm: number;
  heartbeatGain: number;
  whisperMix: number;
  active: boolean;
}

/**
 * Pure, NaN-safe audio horror tension mixer blending Ayyur's accelerating heartbeat (62..148 BPM)
 * and spatial dread whispers as shadow creatures close in within 24m.
 * Silences smoothly inside safe hearth sanctuaries.
 */
export function computeCreatureHeartbeatMix(
  nearestCreatureDistRaw: number,
  dreadRaw: number,
  inSafeZone: boolean
): CreatureHeartbeatMix {
  if (inSafeZone) {
    return { bpm: 62, heartbeatGain: 0, whisperMix: 0, active: false };
  }
  const dist = Number.isFinite(nearestCreatureDistRaw)
    ? Math.max(0, nearestCreatureDistRaw)
    : 999;
  const dread = Number.isFinite(dreadRaw) ? Math.max(0, Math.min(1, dreadRaw)) : 0;

  const prox = dist < 24 ? Math.max(0, Math.min(1, 1 - dist / 24)) : 0;
  const tension = Math.max(prox * 0.9 + dread * 0.25, dread * 0.85);
  const clampedTension = Math.max(0, Math.min(1, tension));

  if (clampedTension < 0.12) {
    return { bpm: 62, heartbeatGain: 0, whisperMix: 0, active: false };
  }

  const bpm = Math.round(62 + clampedTension * 86);
  const heartbeatGain = Number(Math.min(1, 0.22 + clampedTension * 0.78).toFixed(3));
  const whisperMix = Number(
    Math.max(0, Math.min(1, prox * 0.75 + dread * 0.45 - 0.18)).toFixed(3)
  );

  return {
    bpm,
    heartbeatGain,
    whisperMix,
    active: true,
  };
}


export interface CaveReverbMixProfile {
  wetMix: number;
  dryMix: number;
  decaySec: number;
  lowPassHz: number;
  isSubterranean: boolean;
}

/**
 * Pure, NaN-safe subterranean acoustics evaluator for underground caves and ancient ruins.
 * Scales reverb wetness, tail decay, and high-frequency damping smoothly with depth and chamber openness.
 */
export function computeCaveReverbMix(
  biome: BiomeId,
  depthMetersRaw: number,
  chamberOpennessRaw = 0.5,
  indoorBlendRaw = 0
): CaveReverbMixProfile {
  const depth = Number.isFinite(depthMetersRaw) ? Math.max(0, Math.min(60, depthMetersRaw)) : 0;
  const openness = Number.isFinite(chamberOpennessRaw)
    ? Math.max(0, Math.min(1, chamberOpennessRaw))
    : 0.5;
  const indoor = Number.isFinite(indoorBlendRaw) ? Math.max(0, Math.min(1, indoorBlendRaw)) : 0;

  const isSubterranean = biome === 'underground_caves' || biome === 'ancient_city';
  if (isSubterranean) {
    const depthRatio = depth / 60;
    const baseWet = biome === 'underground_caves' ? 0.38 : 0.32;
    const wetMix = Number(
      Math.max(0.25, Math.min(0.78, baseWet + depthRatio * 0.28 + openness * 0.14)).toFixed(3)
    );
    const dryMix = Number(Math.max(0.45, Math.min(0.92, 0.92 - wetMix * 0.45)).toFixed(3));
    const decaySec = Number(
      Math.max(1.4, Math.min(4.8, 1.6 + depthRatio * 1.9 + openness * 1.3)).toFixed(2)
    );
    const lowPassHz = Math.round(Math.max(1800, Math.min(4800, 4400 - depthRatio * 1800 - (1 - openness) * 600)));
    return { wetMix, dryMix, decaySec, lowPassHz, isSubterranean: true };
  }

  if (indoor >= 0.4) {
    const wetMix = Number((0.14 + indoor * 0.16).toFixed(3));
    const dryMix = Number((0.94 - indoor * 0.12).toFixed(3));
    const decaySec = Number((0.85 + indoor * 0.75).toFixed(2));
    const lowPassHz = Math.round(5200 - indoor * 1100);
    return { wetMix, dryMix, decaySec, lowPassHz, isSubterranean: false };
  }

  return {
    wetMix: 0.08,
    dryMix: 1.0,
    decaySec: 0.6,
    lowPassHz: 6500,
    isSubterranean: false,
  };
}


export interface BlizzardHowlPitchProfile {
  baseFreqHz: number;
  filterQ: number;
  howlGain: number;
  isMuffled: boolean;
}

/**
 * Pure, NaN-safe alpine blizzard wind-howl synthesizer parameter evaluator.
 * Modulates fundamental howl pitch and bandpass resonance with ridge altitude and gust strength,
 * while muffling cleanly behind Kasbah stone walls or cave entrances.
 */
export function computeBlizzardHowlPitch(
  windStrengthRaw: number,
  altitudeMetersRaw: number,
  indoorBlendRaw = 0
): BlizzardHowlPitchProfile {
  const wind = Number.isFinite(windStrengthRaw) ? Math.max(0, Math.min(2.0, windStrengthRaw)) : 0;
  const alt = Number.isFinite(altitudeMetersRaw) ? Math.max(0, Math.min(80, altitudeMetersRaw)) : 0;
  const indoor = Number.isFinite(indoorBlendRaw) ? Math.max(0, Math.min(1, indoorBlendRaw)) : 0;

  const isMuffled = indoor >= 0.5;
  const windNorm = Math.min(1, wind / 1.6);
  const altNorm = alt / 80;
  const muffleScale = 1 - indoor * 0.58;

  const rawFreq = (165 + windNorm * 235 + altNorm * 115) * (1 - indoor * 0.42);
  const baseFreqHz = Math.round(Math.max(140, Math.min(520, rawFreq)));
  const filterQ = Number(
    Math.max(1.6, Math.min(8.5, (2.1 + windNorm * 4.6 + altNorm * 1.4) * (1 - indoor * 0.35))).toFixed(2)
  );
  const howlGain =
    wind < 0.08
      ? 0
      : Number(Math.max(0, Math.min(0.85, (0.12 + windNorm * 0.62 + altNorm * 0.14) * muffleScale)).toFixed(3));

  return {
    baseFreqHz,
    filterQ,
    howlGain,
    isMuffled,
  };
}


export interface WaterfallRoarAttenuationProfile {
  roarGain: number;
  rumbleGain: number;
  lowpassHz: number;
  isBehindCurtain: boolean;
  audible: boolean;
}

/**
 * Pure, NaN-safe spatial waterfall roar & behind-curtain grotto muffling evaluator.
 * Shapes high-frequency spray rolloff across distance and drops cutoff sharply when Ayyur
 * steps behind the falling water curtain into a hidden Atlas cavern.
 */
export function computeWaterfallRoarAttenuation(
  distanceMetersRaw: number,
  behindCurtain = false,
  maxHearingRangeRaw = 55
): WaterfallRoarAttenuationProfile {
  const maxRange =
    Number.isFinite(maxHearingRangeRaw) && maxHearingRangeRaw > 5 ? maxHearingRangeRaw : 55;
  const dist = Number.isFinite(distanceMetersRaw) ? Math.max(0, distanceMetersRaw) : maxRange + 10;

  if (dist >= maxRange) {
    return {
      roarGain: 0,
      rumbleGain: 0,
      lowpassHz: 420,
      isBehindCurtain: false,
      audible: false,
    };
  }

  const prox = Math.max(0, Math.min(1, 1 - dist / maxRange));
  const curve = Math.pow(prox, 1.45);
  const isBehind = Boolean(behindCurtain && dist <= 12);

  const roarGain = Number(
    Math.max(0, Math.min(0.92, curve * (isBehind ? 0.68 : 0.92))).toFixed(3)
  );
  const rumbleGain = Number(
    Math.max(0, Math.min(0.75, Math.pow(prox, 1.15) * (isBehind ? 0.75 : 0.56))).toFixed(3)
  );
  const lowpassHz = isBehind
    ? Math.round(Math.max(380, Math.min(950, 440 + prox * 460)))
    : Math.round(Math.max(520, Math.min(6200, 620 + curve * 5580)));

  return {
    roarGain,
    rumbleGain,
    lowpassHz,
    isBehindCurtain: isBehind,
    audible: roarGain > 0.01,
  };
}
