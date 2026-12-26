export type SfxKey =
  | 'click'
  | 'dice_roll'
  | 'strike'
  | 'ball'
  | 'foul'
  | 'c'
  | 'ht'
  | 'hit'
  | 'extra_hit'
  | 'homerun'
  | 'out'
  | 'double_play'
  | 'score'
  | 'card_play'
  | 'challenge_confirm'
  | 'challenge_reverse'
  | 'inning_change'
  | 'game_over';

export interface SoundSettings {
  sfxEnabled: boolean;
  sfxVolume: number; // 0 ~ 1
  hapticEnabled: boolean;
}

const STORAGE_KEY = 'bob_sound_settings';

const DEFAULT_SETTINGS: SoundSettings = {
  sfxEnabled: true,
  sfxVolume: 0.8,
  hapticEnabled: true,
};

const HAPTIC_PATTERNS: Partial<Record<SfxKey, number | number[]>> = {
  dice_roll: [20, 30, 20, 30, 20],
  strike: [30],
  c: [35],
  ht: [45],
  hit: [45],
  extra_hit: [50, 30, 50],
  homerun: [80, 40, 80, 40, 150],
  out: [60],
  double_play: [50, 40, 80],
  score: [40, 30, 70],
  card_play: [35],
  challenge_reverse: [40, 40, 100],
  game_over: [60, 40, 120],
};

// ==========================================
// Settings Store (localStorage + Listeners)
// ==========================================

let currentSettings: SoundSettings = loadSoundSettings();
const listeners = new Set<(s: SoundSettings) => void>();

function loadSoundSettings(): SoundSettings {
  if (typeof window === 'undefined') return { ...DEFAULT_SETTINGS };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<SoundSettings>;
    return {
      sfxEnabled:
        typeof parsed.sfxEnabled === 'boolean'
          ? parsed.sfxEnabled
          : DEFAULT_SETTINGS.sfxEnabled,
      sfxVolume:
        typeof parsed.sfxVolume === 'number'
          ? Math.max(0, Math.min(1, parsed.sfxVolume))
          : DEFAULT_SETTINGS.sfxVolume,
      hapticEnabled:
        typeof parsed.hapticEnabled === 'boolean'
          ? parsed.hapticEnabled
          : DEFAULT_SETTINGS.hapticEnabled,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

function persistSoundSettings(next: SoundSettings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore quota errors
  }
}

export function getSoundSettings(): SoundSettings {
  return currentSettings;
}

export function updateSoundSettings(patch: Partial<SoundSettings>): SoundSettings {
  currentSettings = {
    ...currentSettings,
    ...patch,
    sfxVolume:
      patch.sfxVolume !== undefined
        ? Math.max(0, Math.min(1, patch.sfxVolume))
        : currentSettings.sfxVolume,
  };
  persistSoundSettings(currentSettings);
  listeners.forEach((fn) => fn(currentSettings));
  return currentSettings;
}

export function subscribeSoundSettings(
  listener: (settings: SoundSettings) => void
): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

// ==========================================
// AudioContext Management & Mobile Unlock
// ==========================================

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

if (typeof window !== 'undefined') {
  const unlockAudio = () => {
    const ctx = getAudioContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    window.removeEventListener('pointerdown', unlockAudio);
    window.removeEventListener('touchstart', unlockAudio);
  };
  window.addEventListener('pointerdown', unlockAudio, { passive: true, once: true });
  window.addEventListener('touchstart', unlockAudio, { passive: true, once: true });
}

// ==========================================
// Haptic Feedback (Android / Vibration API)
// ==========================================

export function triggerHaptic(pattern: number | number[]): void {
  if (!currentSettings.hapticEnabled) return;
  try {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate(pattern);
    }
  } catch {
    // Safely ignore on unsupported browsers/devices
  }
}

// ==========================================
// Hybrid MP3 Cache + Web Audio API Fallback
// ==========================================

const mp3StatusCache = new Map<SfxKey, 'exists' | 'missing'>();
const mp3ProbeInFlight = new Map<SfxKey, Promise<'exists' | 'missing'>>();

const DEBOUNCE_MS = 80;
const lastPlayedAt = new Map<SfxKey, number>();

const PITCH_JUDGMENT_KEYS = new Set<SfxKey>(['strike', 'ball', 'foul', 'c']);
let activePitchAudio: HTMLAudioElement | null = null;

function stopActivePitchAudio(): void {
  if (activePitchAudio) {
    try {
      activePitchAudio.pause();
      activePitchAudio.currentTime = 0;
    } catch {
      // ignore
    }
    activePitchAudio = null;
  }
}

function probeMp3(key: SfxKey): Promise<'exists' | 'missing'> {
  const cached = mp3StatusCache.get(key);
  if (cached) return Promise.resolve(cached);
  const existing = mp3ProbeInFlight.get(key);
  if (existing) return existing;

  const p = fetch(`/sounds/${key}.mp3`, { method: 'HEAD' })
    .then((res) => {
      const ct = (res.headers.get('content-type') ?? '').toLowerCase();
      // Guard against SPA HTML fallback returning 200 text/html for missing files
      const isAudio =
        res.ok &&
        (ct.startsWith('audio/') ||
          ct.includes('mpeg') ||
          ct === 'application/octet-stream');
      const status: 'exists' | 'missing' = isAudio ? 'exists' : 'missing';
      mp3StatusCache.set(key, status);
      mp3ProbeInFlight.delete(key);
      return status;
    })
    .catch(() => {
      mp3StatusCache.set(key, 'missing');
      mp3ProbeInFlight.delete(key);
      return 'missing' as const;
    });

  mp3ProbeInFlight.set(key, p);
  return p;
}

function playMp3File(key: SfxKey, volume: number): void {
  try {
    if (PITCH_JUDGMENT_KEYS.has(key)) {
      stopActivePitchAudio();
    }
    const audio = new Audio(`/sounds/${key}.mp3`);
    audio.volume = volume;
    if (PITCH_JUDGMENT_KEYS.has(key)) {
      activePitchAudio = audio;
      audio.addEventListener(
        'ended',
        () => {
          if (activePitchAudio === audio) activePitchAudio = null;
        },
        { once: true }
      );
    }
    audio.play().catch(() => {
      playWebAudioSynth(key, volume);
    });
  } catch {
    playWebAudioSynth(key, volume);
  }
}

export function playSfx(key: SfxKey): void {
  const now = Date.now();
  const prevTime = lastPlayedAt.get(key) ?? 0;
  if (now - prevTime < DEBOUNCE_MS) {
    return;
  }
  lastPlayedAt.set(key, now);

  const pattern = HAPTIC_PATTERNS[key];
  if (pattern !== undefined) {
    triggerHaptic(pattern);
  }

  if (!currentSettings.sfxEnabled || currentSettings.sfxVolume <= 0) {
    return;
  }

  if (PITCH_JUDGMENT_KEYS.has(key)) {
    stopActivePitchAudio();
  }

  const vol = currentSettings.sfxVolume;
  const cached = mp3StatusCache.get(key);

  if (cached === 'exists') {
    playMp3File(key, vol);
    return;
  }
  if (cached === 'missing') {
    playWebAudioSynth(key, vol);
    return;
  }

  // First time for this key: probe MP3 once and play MP3 or synth fallback
  probeMp3(key).then((status) => {
    if (!currentSettings.sfxEnabled || currentSettings.sfxVolume <= 0) return;
    if (status === 'exists') {
      playMp3File(key, currentSettings.sfxVolume);
    } else {
      playWebAudioSynth(key, currentSettings.sfxVolume);
    }
  });
}

// ==========================================
// Web Audio API Synthesized SFX (16 Keys)
// ==========================================

function playTone(
  ctx: AudioContext,
  opts: {
    type?: OscillatorType;
    freqStart: number;
    freqEnd?: number;
    startOffset?: number;
    duration: number;
    gain: number;
  }
) {
  const now = ctx.currentTime + (opts.startOffset ?? 0);
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = opts.type ?? 'sine';
  osc.frequency.setValueAtTime(opts.freqStart, now);
  if (opts.freqEnd !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(20, opts.freqEnd),
      now + opts.duration
    );
  }
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(Math.max(0.0001, opts.gain), now + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, now + opts.duration);

  osc.connect(g);
  g.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + opts.duration + 0.015);
}

function playNoiseBurst(
  ctx: AudioContext,
  opts: {
    startOffset?: number;
    duration: number;
    gain: number;
    filterType?: BiquadFilterType;
    frequency?: number;
    Q?: number;
  }
) {
  const now = ctx.currentTime + (opts.startOffset ?? 0);
  const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * opts.duration));
  const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < sampleCount; i++) {
    data[i] = Math.random() * 2 - 1;
  }

  const src = ctx.createBufferSource();
  src.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = opts.filterType ?? 'bandpass';
  filter.frequency.setValueAtTime(opts.frequency ?? 1200, now);
  if (opts.Q) filter.Q.setValueAtTime(opts.Q, now);

  const g = ctx.createGain();
  g.gain.setValueAtTime(Math.max(0.0001, opts.gain), now);
  g.gain.exponentialRampToValueAtTime(0.0001, now + opts.duration);

  src.connect(filter);
  filter.connect(g);
  g.connect(ctx.destination);
  src.start(now);
  src.stop(now + opts.duration + 0.01);
}

function playWebAudioSynth(key: SfxKey, volume: number): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const v = Math.max(0.05, Math.min(1, volume)) * 0.45;

  switch (key) {
    case 'click':
      playTone(ctx, { type: 'triangle', freqStart: 780, freqEnd: 460, duration: 0.04, gain: v * 0.45 });
      break;

    case 'dice_roll':
      [0, 0.08, 0.17, 0.27].forEach((offset, idx) => {
        playNoiseBurst(ctx, {
          startOffset: offset,
          duration: 0.045,
          gain: v * 0.65,
          filterType: 'bandpass',
          frequency: 950 + idx * 140,
          Q: 2.5,
        });
        playTone(ctx, {
          type: 'triangle',
          freqStart: 360 + idx * 45,
          freqEnd: 210,
          startOffset: offset,
          duration: 0.04,
          gain: v * 0.35,
        });
      });
      break;

    case 'strike':
      // Deep catcher's mitt pop
      playTone(ctx, { type: 'sine', freqStart: 175, freqEnd: 68, duration: 0.14, gain: v * 1.1 });
      playNoiseBurst(ctx, { duration: 0.06, gain: v * 0.6, filterType: 'lowpass', frequency: 650 });
      break;

    case 'ball':
      playTone(ctx, { type: 'sine', freqStart: 350, freqEnd: 410, duration: 0.11, gain: v * 0.65 });
      break;

    case 'foul':
      playTone(ctx, { type: 'triangle', freqStart: 1180, freqEnd: 620, duration: 0.075, gain: v * 0.7 });
      playNoiseBurst(ctx, { duration: 0.04, gain: v * 0.5, filterType: 'highpass', frequency: 1800 });
      break;

    case 'c':
      // Light bat contact tap
      playNoiseBurst(ctx, { duration: 0.032, gain: v * 0.75, filterType: 'bandpass', frequency: 1700, Q: 1.6 });
      playTone(ctx, { type: 'triangle', freqStart: 460, freqEnd: 210, duration: 0.065, gain: v * 0.7 });
      break;

    case 'ht':
      // Crisp solid bat crack (clean hit)
      playNoiseBurst(ctx, { duration: 0.048, gain: v * 1.05, filterType: 'highpass', frequency: 1450 });
      playTone(ctx, { type: 'triangle', freqStart: 620, freqEnd: 200, duration: 0.095, gain: v * 1.0 });
      playTone(ctx, { type: 'sine', freqStart: 300, freqEnd: 140, duration: 0.1, gain: v * 0.75 });
      break;

    case 'hit':
      // Crisp wooden bat crack
      playNoiseBurst(ctx, { duration: 0.045, gain: v * 1.0, filterType: 'highpass', frequency: 1500 });
      playTone(ctx, { type: 'triangle', freqStart: 540, freqEnd: 190, duration: 0.09, gain: v * 0.95 });
      playTone(ctx, { type: 'sine', freqStart: 260, freqEnd: 120, duration: 0.1, gain: v * 0.7 });
      break;

    case 'extra_hit':
      playNoiseBurst(ctx, { duration: 0.05, gain: v * 1.05, filterType: 'highpass', frequency: 1600 });
      playTone(ctx, { type: 'triangle', freqStart: 580, freqEnd: 200, duration: 0.1, gain: v * 0.95 });
      playTone(ctx, { type: 'triangle', freqStart: 523.25, duration: 0.12, startOffset: 0.08, gain: v * 0.7 });
      playTone(ctx, { type: 'triangle', freqStart: 783.99, duration: 0.2, startOffset: 0.18, gain: v * 0.85 });
      break;

    case 'homerun':
      // Big bat crack + fanfare arpeggio
      playNoiseBurst(ctx, { duration: 0.06, gain: v * 1.15, filterType: 'highpass', frequency: 1400 });
      playTone(ctx, { type: 'triangle', freqStart: 620, freqEnd: 180, duration: 0.12, gain: v });
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        playTone(ctx, {
          type: 'triangle',
          freqStart: freq,
          startOffset: 0.09 + i * 0.085,
          duration: i === 3 ? 0.36 : 0.14,
          gain: v * 0.85,
        });
      });
      break;

    case 'out':
      playTone(ctx, { type: 'triangle', freqStart: 310, freqEnd: 165, duration: 0.18, gain: v * 0.9 });
      playTone(ctx, { type: 'sine', freqStart: 190, freqEnd: 115, startOffset: 0.06, duration: 0.16, gain: v * 0.75 });
      break;

    case 'double_play':
      playTone(ctx, { type: 'sawtooth', freqStart: 280, freqEnd: 170, duration: 0.12, gain: v * 0.65 });
      playTone(ctx, { type: 'sawtooth', freqStart: 220, freqEnd: 105, startOffset: 0.13, duration: 0.22, gain: v * 0.8 });
      break;

    case 'score':
      [587.33, 739.99, 880, 1174.66].forEach((freq, i) => {
        playTone(ctx, {
          type: 'sine',
          freqStart: freq,
          startOffset: i * 0.075,
          duration: i === 3 ? 0.28 : 0.12,
          gain: v * 0.8,
        });
      });
      break;

    case 'card_play':
      playNoiseBurst(ctx, { duration: 0.055, gain: v * 0.8, filterType: 'bandpass', frequency: 2200, Q: 1.8 });
      playTone(ctx, { type: 'triangle', freqStart: 420, freqEnd: 680, duration: 0.07, gain: v * 0.6 });
      break;

    case 'challenge_confirm':
      playTone(ctx, { type: 'sine', freqStart: 520, duration: 0.09, gain: v * 0.7 });
      playTone(ctx, { type: 'sine', freqStart: 520, startOffset: 0.12, duration: 0.14, gain: v * 0.7 });
      break;

    case 'challenge_reverse':
      [392, 523.25, 659.25, 880].forEach((freq, i) => {
        playTone(ctx, {
          type: 'triangle',
          freqStart: freq,
          startOffset: i * 0.065,
          duration: i === 3 ? 0.28 : 0.1,
          gain: v * 0.85,
        });
      });
      break;

    case 'inning_change':
      [392, 493.88, 587.33].forEach((freq, i) => {
        playTone(ctx, {
          type: 'triangle',
          freqStart: freq,
          startOffset: i * 0.09,
          duration: 0.18,
          gain: v * 0.7,
        });
      });
      break;

    case 'game_over':
      [523.25, 392, 523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        playTone(ctx, {
          type: 'triangle',
          freqStart: freq,
          startOffset: i * 0.095,
          duration: i === 5 ? 0.45 : 0.13,
          gain: v * 0.85,
        });
      });
      break;
  }
}
