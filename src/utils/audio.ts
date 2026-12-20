// Web Audio API Synthesizer for Mechanical Keyboard Keypress Audio
let audioCtx: AudioContext | null = null;
let masterGainNode: GainNode | null = null;

let soundEnabled = true;
let currentVolume = 70; // 0-100 scale
let preMuteVolume = 70; // Remembers volume level before mute

// Defines the available sound themes for the application
export type SoundTheme = 'mechanical' | 'click' | 'piano' | 'guitar' | 'nature';

// Module-level variable to store the currently active sound theme
let currentTheme: SoundTheme = 'mechanical';

// Apply gain value to masterGainNode using perceptual curve (v / 100)^2
function applyMasterVolume(): void {
  if (!masterGainNode || !audioCtx) return;
  const effectiveVol = soundEnabled ? currentVolume : 0;
  // Perceptual curve: gain = (v / 100)^2 to prevent clipping and distortion
  const gainVal = Math.pow(effectiveVol / 100, 2);
  masterGainNode.gain.setValueAtTime(gainVal, audioCtx.currentTime);
}

// Get master gain node, creating it if needed
export function getMasterGainNode(): GainNode | null {
  const ctx = ensureAudioContext();
  if (!ctx) return null;
  if (!masterGainNode) {
    masterGainNode = ctx.createGain();
    masterGainNode.connect(ctx.destination);
    applyMasterVolume();
  }
  return masterGainNode;
}

// Returns whether the master audio toggle is currently enabled
export function isAudioEnabled(): boolean {
  return soundEnabled && currentVolume > 0;
}

// Returns current volume (0-100)
export function getVolume(): number {
  return currentVolume;
}

// Sets volume (0-100) and persists in localStorage
export function setVolume(vol: number): void {
  const newVol = Math.max(0, Math.min(100, Math.round(vol)));
  currentVolume = newVol;

  if (newVol > 0) {
    soundEnabled = true;
    preMuteVolume = newVol;
  } else {
    soundEnabled = false;
  }

  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem('ptt_audio_volume', String(currentVolume));
      localStorage.setItem('ptt_audio_enabled', soundEnabled ? '1' : '0');
    } catch {
      // ignore
    }
  }

  applyMasterVolume();
}

// Toggles the master audio switch on/off and persists state
export function toggleAudio(): boolean {
  soundEnabled = !soundEnabled;
  if (soundEnabled) {
    if (currentVolume === 0) {
      currentVolume = preMuteVolume > 0 ? preMuteVolume : 70;
    }
  }

  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem('ptt_audio_enabled', soundEnabled ? '1' : '0');
      localStorage.setItem('ptt_audio_volume', String(currentVolume));
    } catch {
      // ignore
    }
  }

  applyMasterVolume();
  return soundEnabled;
}

// Returns icon state for UI rendering
export function getSoundIconState(): 'muted' | 'low' | 'high' {
  if (!soundEnabled || currentVolume === 0) return 'muted';
  return currentVolume < 50 ? 'low' : 'high';
}

// Reads master audio toggle & volume state from localStorage on initial page load
export function initAudioFromStorage(): { enabled: boolean; volume: number; iconState: 'muted' | 'low' | 'high' } {
  if (typeof window !== 'undefined') {
    try {
      const savedVol = localStorage.getItem('ptt_audio_volume');
      if (savedVol !== null) {
        const parsed = parseInt(savedVol, 10);
        if (!isNaN(parsed)) {
          currentVolume = Math.max(0, Math.min(100, parsed));
          if (currentVolume > 0) preMuteVolume = currentVolume;
        }
      }

      const savedEnabled = localStorage.getItem('ptt_audio_enabled');
      if (savedEnabled !== null) {
        soundEnabled = savedEnabled === '1' && currentVolume > 0;
      } else if (currentVolume === 0) {
        soundEnabled = false;
      }
    } catch {
      // ignore
    }
  }
  initSoundThemeFromStorage();
  return {
    enabled: soundEnabled && currentVolume > 0,
    volume: currentVolume,
    iconState: getSoundIconState(),
  };
}

// Retrieves the current sound theme
export function getSoundTheme(): SoundTheme {
  return currentTheme;
}

// Sets a new sound theme and saves the preference to localStorage
export function setSoundTheme(theme: SoundTheme): void {
  currentTheme = theme;
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem('ptt_sound_theme', theme);
    } catch {
      // ignore
    }
  }
}

// Reads the preferred sound theme from localStorage on initial page load
export function initSoundThemeFromStorage(): SoundTheme {
  if (typeof window !== 'undefined') {
    try {
      const saved = localStorage.getItem('ptt_sound_theme') as SoundTheme;
      if ((saved as any) === 'default') {
        currentTheme = 'click';
      } else if (saved === 'mechanical' || saved === 'click' || saved === 'piano' || saved === 'guitar' || saved === 'nature') {
        currentTheme = saved;
      }
    } catch {
      // ignore
    }
  }
  return currentTheme;
}

// Resume or create AudioContext strictly on user gesture
export function ensureAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextClass) return null;

  if (!audioCtx && window.navigator?.userActivation?.hasBeenActive === false) return null;
  if (!audioCtx) {
    audioCtx = new AudioContextClass({ latencyHint: "interactive" });
    getMasterGainNode();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => { });
  }
  return audioCtx;
}

// Ensure audio context is unlocked globally on the first user interaction
if (typeof window !== 'undefined') {
  const unlockAudio = () => {
    if (!ensureAudioContext()) return;

    window.removeEventListener('click', unlockAudio);
    window.removeEventListener('keydown', unlockAudio);
  };
  window.addEventListener('click', unlockAudio);
  window.addEventListener('keydown', unlockAudio);
}

// A pentatonic range keeps overlapping notes consonant even during fast runs.
const notes = [196, 220, 261.63, 293.66, 329.63, 392, 440, 523.25];
type Voice = Exclude<SoundTheme, 'mechanical'>;

// Karplus–Strong string. Reuse the short rendered notes across keystrokes.
const strings = new Map<number, AudioBuffer>();
function pluck(ctx: AudioContext, hz: number): AudioBuffer {
  const cached = strings.get(hz);
  if (cached) return cached;
  const period = Math.round(ctx.sampleRate / hz + .5);
  const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const samples = buffer.getChannelData(0);
  const pick = .19;
  for (let i = 0; i < period; i++) {
    const phase = i / period;
    const displacement = phase < pick ? phase / pick : (1 - phase) / (1 - pick);
    samples[i] = displacement - .5 + .13 * (Math.random() - .5);
  }
  const loss = Math.exp(-4.6 / hz);
  for (let i = period; i < samples.length; i++) {
    samples[i] = loss * .5 * (samples[i-period] + samples[i-period+1]);
  }
  strings.set(hz, buffer);
  return buffer;
}

function playVoice(ctx: AudioContext, theme: Voice, key: string, space: boolean, error: boolean) {
  const output = getMasterGainNode();
  if (!output) return;
  const now = ctx.currentTime;
  const pitch = notes[space ? 0 : (key.toLowerCase().charCodeAt(0) || 0) % notes.length] * (error ? .5 : 1);
  const level = error ? .45 : 1;
  function partial(hz: number, volume: number, length: number, attack: number, endHz = hz) {
    const tone = ctx.createOscillator();
    const envelope = ctx.createGain();
    tone.frequency.setValueAtTime(hz, now);
    if (hz !== endHz) tone.frequency.exponentialRampToValueAtTime(endHz, now + length * .43);
    envelope.gain.setValueAtTime(0, now);
    envelope.gain.linearRampToValueAtTime(volume * level, now + attack);
    envelope.gain.exponentialRampToValueAtTime(.00005, now + length);
    tone.connect(envelope).connect(output!);
    tone.start(now);
    tone.stop(now + length);
  }
  if (theme === 'click') {
    partial(space ? 690 : 1140, .16, .046, .0008, 395);
    partial(3160, .052, .018, .0005, 1700);
  } else if (theme === 'nature') {
    // Small rising drop with a softer, longer reflection.
    partial(pitch * 1.6, .115, .23, .008, pitch * 2.65);
    partial(pitch * 3.2, .028, .31, .018, pitch * 5.3);
  } else if (theme === 'guitar') {
    const string = ctx.createBufferSource();
    string.buffer = pluck(ctx, pitch * .75);
    const body = ctx.createBiquadFilter();
    body.type = 'lowpass';
    body.frequency.value = 3400;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(.36 * level, now + .002);
    gain.gain.exponentialRampToValueAtTime(.001, now + .95);
    string.connect(body).connect(gain).connect(output);
    string.start(now);
    partial(1750, .03, .039, .001, 410);
  } else {
    // Paired strings with a slight beat and stretched upper partials.
    partial(pitch, .096, 1.26, .006);
    partial(pitch * 1.003, .062, 1.08, .008);
    partial(pitch * 2.002, .041, .67, .004);
    partial(pitch * 3.009, .018, .44, .003);
    partial(pitch * 4.018, .01, .21, .002);
  }
}

export function playKeyStrokeSound(key: string, isSpace = false, isError = false): void {
  if (!soundEnabled || currentVolume === 0) return;
  try {
    const ctx = ensureAudioContext();
    if (!ctx) return;
    if (currentTheme === 'mechanical') {
      void playMechanicalKey(key, isError).catch(() => {});
    } else playVoice(ctx, currentTheme, key, isSpace, isError);
  } catch {
    // A blocked audio device must never interrupt input.
  }
}

const mechAudioCache: Record<string, AudioBuffer> = {};
const pendingFetches: Record<string, Promise<AudioBuffer | null>> = {};

async function getMechBuffer(ctx: AudioContext, key: string): Promise<AudioBuffer | null> {
  let fileName = "a"; // Default fallback
  const normalizedKey = key.toLowerCase();
  
  if (normalizedKey.match(/^[a-z]$/)) {
    fileName = normalizedKey;
  } else if (normalizedKey === "backspace") {
    fileName = "backspace";
  } else if (normalizedKey === " " || normalizedKey === "space") {
    fileName = "space";
  } else if (normalizedKey === "enter") {
    fileName = "enter";
  } else if (normalizedKey === "tab") {
    fileName = "tab";
  } else if (normalizedKey === "capslock") {
    fileName = "caps lock";
  } else if (normalizedKey === "shift") {
    fileName = "shift";
  } else if (normalizedKey === "[" || normalizedKey === "]") {
    fileName = normalizedKey;
  } else {
    // For punctuation or symbols we don't have, fallback to a random letter
    const letters = "abcdefghijklmnopqrstuvwxyz";
    fileName = letters[Math.floor(Math.random() * letters.length)];
  }

  if (mechAudioCache[fileName]) {
    return mechAudioCache[fileName];
  }

  if (!pendingFetches[fileName]) {
    pendingFetches[fileName] = window.fetch(`/sounds/nk-cream/${fileName}.wav`)
      .then(res => {
        if (!res.ok) throw new Error("Not found");
        return res.arrayBuffer();
      })
      .then(buffer => ctx.decodeAudioData(buffer))
      .then(audioBuffer => {
        mechAudioCache[fileName] = audioBuffer;
        return audioBuffer;
      })
      .catch(e => {
        console.error("Failed to load mechanical sound", e);
        return null;
      });
  }

  return pendingFetches[fileName];
}

async function playMechanicalKey(key: string, isError: boolean) {
  if (typeof window === 'undefined') return;
  const ctx = ensureAudioContext();
  if (!ctx) return;
  
  const masterDest = getMasterGainNode() || ctx.destination;
  const now = ctx.currentTime;
  
  const buffer = await getMechBuffer(ctx, key);
  
  if (buffer) {
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    
    // Create a local gain node to handle error muting/pitching
    const localGain = ctx.createGain();
    localGain.gain.value = isError ? 0.6 : 1.0;
    
    if (isError) {
      // Add a slight pitch down for errors
      source.playbackRate.value = 0.85;
    } else {
      // Subtle pitch variation for realism
      source.playbackRate.value = 0.98 + Math.random() * 0.04;
    }
    
    source.connect(localGain);
    localGain.connect(masterDest);
    source.start(now);
  } else {
    // Fallback to synthesized click if buffer fails to load
    playVoice(ctx, "click", key, key === " " || key === "Space", isError);
  }
}
