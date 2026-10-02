/* ------------------------------------------------------------------ */
/* TypeMaster — Sound Engine v2 (Web Audio API, zero external files)   */
/*                                                                     */
/* Rich, attractive synthesized sounds with 4 switchable profiles:     */
/*   • mechanical — sharp click transient + deep "thock" body          */
/*   • typewriter — bright clacky snap with a subtle ring              */
/*   • soft       — muted rounded thock, minimal noise                 */
/*   • digital    — clean retro terminal blip                          */
/* All non-keystroke sounds (complete / achievement / countdown ...)   */
/* are profile-independent musical cues.                               */
/* ------------------------------------------------------------------ */

'use client';

export type SoundProfile = 'mechanical' | 'typewriter' | 'soft' | 'digital';

export const SOUND_PROFILES: { value: SoundProfile; label: string; hint: string }[] = [
  { value: 'mechanical', label: 'Mechanical', hint: 'Clicky switches with a deep thock' },
  { value: 'typewriter', label: 'Typewriter', hint: 'Bright clacky snaps, vintage feel' },
  { value: 'soft', label: 'Soft', hint: 'Muted rounded thocks, easy on the ears' },
  { value: 'digital', label: 'Digital', hint: 'Clean retro terminal blips' },
];

type SoundName =
  | 'correct'
  | 'space'
  | 'error'
  | 'complete'
  | 'achievement'
  | 'unlock'
  | 'countdown'
  | 'go'
  | 'click';

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let noise: AudioBuffer | null = null;
let lastKeyAt = 0;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    if (!ctx) {
      const AC =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();

      /* master chain: gentle limiter so overlapping sounds never clip */
      master = ctx.createGain();
      master.gain.value = 1;
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -18;
      comp.knee.value = 24;
      comp.ratio.value = 6;
      comp.attack.value = 0.003;
      comp.release.value = 0.2;
      master.connect(comp);
      comp.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function getNoise(audio: AudioContext): AudioBuffer | null {
  if (noise) return noise;
  try {
    const len = Math.floor(audio.sampleRate * 0.25);
    const buf = audio.createBuffer(1, len, audio.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
    noise = buf;
    return buf;
  } catch {
    return null;
  }
}

interface ToneSpec {
  freq: number;
  duration: number;
  type: OscillatorType;
  gain: number;
  delay?: number;
  sweep?: number; // target freq for a quick sweep
  detune?: number; // cents
}

interface NoiseSpec {
  duration: number;
  gain: number;
  delay?: number;
  type: BiquadFilterType; // filter for the noise burst
  freq: number;
  q?: number;
  sweepTo?: number; // filter sweep target
}

/* ------------------------------------------------------------------ */
/* Keystroke synthesis per profile                                     */
/* ------------------------------------------------------------------ */

const KEYSTROKES: Record<SoundProfile, { tones: ToneSpec[]; noises: NoiseSpec[] }> = {
  mechanical: {
    tones: [
      { freq: 165, duration: 0.05, type: 'sine', gain: 0.5, sweep: 105 },
      { freq: 950, duration: 0.016, type: 'triangle', gain: 0.1 },
    ],
    noises: [
      { duration: 0.022, gain: 0.55, type: 'highpass', freq: 2200 },
      { duration: 0.045, gain: 0.22, type: 'lowpass', freq: 900, delay: 0.002 },
    ],
  },
  typewriter: {
    tones: [
      { freq: 2100, duration: 0.014, type: 'triangle', gain: 0.16 },
      { freq: 1350, duration: 0.05, type: 'sine', gain: 0.18, sweep: 900 },
    ],
    noises: [
      { duration: 0.03, gain: 0.7, type: 'bandpass', freq: 3400, q: 0.9 },
      { duration: 0.06, gain: 0.12, type: 'bandpass', freq: 5200, q: 2, delay: 0.004 },
    ],
  },
  soft: {
    tones: [
      { freq: 190, duration: 0.055, type: 'sine', gain: 0.42, sweep: 140 },
    ],
    noises: [
      { duration: 0.02, gain: 0.16, type: 'lowpass', freq: 1100 },
    ],
  },
  digital: {
    tones: [
      { freq: 640, duration: 0.022, type: 'square', gain: 0.16, sweep: 540 },
      { freq: 1280, duration: 0.012, type: 'sine', gain: 0.07 },
    ],
    noises: [],
  },
};

/* spacebar = deeper, rounder "THOCK" */
const SPACE_STROKES: Record<SoundProfile, { tones: ToneSpec[]; noises: NoiseSpec[] }> = {
  mechanical: {
    tones: [
      { freq: 120, duration: 0.07, type: 'sine', gain: 0.62, sweep: 78 },
    ],
    noises: [
      { duration: 0.03, gain: 0.4, type: 'highpass', freq: 1200 },
      { duration: 0.07, gain: 0.3, type: 'lowpass', freq: 620, delay: 0.002 },
    ],
  },
  typewriter: {
    tones: [
      { freq: 980, duration: 0.03, type: 'triangle', gain: 0.2 },
      { freq: 170, duration: 0.065, type: 'sine', gain: 0.34, sweep: 120 },
    ],
    noises: [
      { duration: 0.035, gain: 0.6, type: 'bandpass', freq: 2400, q: 1 },
    ],
  },
  soft: {
    tones: [
      { freq: 135, duration: 0.08, type: 'sine', gain: 0.5, sweep: 95 },
    ],
    noises: [
      { duration: 0.028, gain: 0.14, type: 'lowpass', freq: 750 },
    ],
  },
  digital: {
    tones: [
      { freq: 420, duration: 0.03, type: 'square', gain: 0.16, sweep: 330 },
    ],
    noises: [],
  },
};

/* ------------------------------------------------------------------ */
/* Musical cues (profile-independent)                                  */
/* ------------------------------------------------------------------ */

const TONES: Record<Exclude<SoundName, 'correct' | 'space'>, ToneSpec[]> = {
  error: [
    { freq: 200, duration: 0.07, type: 'triangle', gain: 0.34, sweep: 165 },
    { freq: 145, duration: 0.1, type: 'triangle', gain: 0.3, delay: 0.06, sweep: 120 },
  ],
  complete: [
    { freq: 523.25, duration: 0.11, type: 'sine', gain: 0.22 },            // C5
    { freq: 659.25, duration: 0.11, type: 'sine', gain: 0.22, delay: 0.09 }, // E5
    { freq: 783.99, duration: 0.11, type: 'sine', gain: 0.22, delay: 0.18 }, // G5
    { freq: 1046.5, duration: 0.3, type: 'sine', gain: 0.24, delay: 0.27 },  // C6
    { freq: 1318.51, duration: 0.34, type: 'triangle', gain: 0.12, delay: 0.27 }, // E6 sparkle
    { freq: 1567.98, duration: 0.38, type: 'sine', gain: 0.09, delay: 0.31 }, // G6 shimmer
  ],
  achievement: [
    { freq: 587.33, duration: 0.1, type: 'triangle', gain: 0.2 },   // D5
    { freq: 739.99, duration: 0.1, type: 'triangle', gain: 0.2, delay: 0.09 },   // F#5
    { freq: 880, duration: 0.1, type: 'triangle', gain: 0.2, delay: 0.18 },      // A5
    { freq: 1174.66, duration: 0.32, type: 'triangle', gain: 0.22, delay: 0.27 },// D6
    { freq: 1479.98, duration: 0.34, type: 'sine', gain: 0.11, delay: 0.27 },    // F#6 harmony
    { freq: 293.66, duration: 0.4, type: 'sine', gain: 0.12, delay: 0.27 },      // D4 bass
  ],
  unlock: [
    { freq: 1046.5, duration: 0.28, type: 'sine', gain: 0.18 },           // C6 bell
    { freq: 2093, duration: 0.2, type: 'sine', gain: 0.05 },              // partial
    { freq: 1318.51, duration: 0.36, type: 'sine', gain: 0.16, delay: 0.09 }, // E6
    { freq: 2637, duration: 0.22, type: 'sine', gain: 0.04, delay: 0.09 },
  ],
  countdown: [
    { freq: 740, duration: 0.06, type: 'sine', gain: 0.2 },
    { freq: 1480, duration: 0.04, type: 'sine', gain: 0.06 },
  ],
  go: [
    { freq: 620, duration: 0.2, type: 'triangle', gain: 0.24, sweep: 1240 },
    { freq: 1240, duration: 0.16, type: 'sine', gain: 0.12, delay: 0.08, sweep: 1860 },
  ],
  click: [
    { freq: 900, duration: 0.018, type: 'sine', gain: 0.14 },
  ],
};

/* ------------------------------------------------------------------ */
/* Playback                                                            */
/* ------------------------------------------------------------------ */

function playTone(audio: AudioContext, tone: ToneSpec, at: number, vol: number, detune = 0): void {
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  const start = at + (tone.delay ?? 0);
  const end = start + tone.duration;
  osc.type = tone.type;
  osc.frequency.setValueAtTime(tone.freq, start);
  if (tone.sweep) osc.frequency.exponentialRampToValueAtTime(Math.max(30, tone.sweep), end);
  if (tone.detune || detune) osc.detune.value = (tone.detune ?? 0) + detune;
  const peak = Math.max(0.0001, tone.gain * vol);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(peak, start + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, end);
  osc.connect(gain);
  gain.connect(master ?? audio.destination);
  osc.start(start);
  osc.stop(end + 0.03);
}

function playNoise(audio: AudioContext, spec: NoiseSpec, at: number, vol: number): void {
  const buf = getNoise(audio);
  if (!buf) return;
  const src = audio.createBufferSource();
  src.buffer = buf;
  const filter = audio.createBiquadFilter();
  filter.type = spec.type;
  const start = at + (spec.delay ?? 0);
  const end = start + spec.duration;
  filter.frequency.setValueAtTime(spec.freq, start);
  if (spec.sweepTo) filter.frequency.exponentialRampToValueAtTime(spec.sweepTo, end);
  if (spec.q) filter.Q.value = spec.q;
  const gain = audio.createGain();
  const peak = Math.max(0.0001, spec.gain * vol);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(peak, start + 0.002);
  gain.gain.exponentialRampToValueAtTime(0.0001, end);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(master ?? audio.destination);
  src.start(start, Math.random() * 0.1);
  src.stop(end + 0.02);
}

/**
 * Play a named sound.
 * @param name sound id
 * @param enabled global sound on/off
 * @param volume master volume 0..1
 * @param profile keystroke synth profile (only affects correct/space)
 */
export function playSound(
  name: SoundName,
  enabled: boolean,
  volume: number,
  profile: SoundProfile = 'mechanical'
): void {
  if (!enabled) return;
  const audio = getCtx();
  if (!audio || !master) return;

  /* rate-limit rapid keystrokes so high WPM stays crisp, not mushy */
  if (name === 'correct' || name === 'space') {
    const now = performance.now();
    if (now - lastKeyAt < 16) return;
    lastKeyAt = now;
  }

  const vol = Math.max(0, Math.min(1, volume));
  if (vol <= 0) return;
  const now = audio.currentTime;

  if (name === 'correct' || name === 'space') {
    const spec = (name === 'space' ? SPACE_STROKES : KEYSTROKES)[profile] ?? KEYSTROKES.mechanical;
    /* natural feel: tiny random pitch variation on every keystroke */
    const detune = (Math.random() * 2 - 1) * (profile === 'digital' ? 18 : 42);
    for (const tone of spec.tones) {
      try {
        playTone(audio, tone, now, vol, detune);
      } catch {
        /* ignore individual tone failures */
      }
    }
    for (const n of spec.noises) {
      try {
        playNoise(audio, n, now, vol);
      } catch {
        /* ignore */
      }
    }
    return;
  }

  const spec = TONES[name as Exclude<SoundName, 'correct' | 'space'>];
  if (!spec) return;
  for (const tone of spec) {
    try {
      playTone(audio, tone, now, vol);
    } catch {
      /* ignore individual tone failures */
    }
  }
}
