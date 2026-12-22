import type { SoundTheme } from './sound-presets.ts';
export type { SoundTheme };

// Web Audio API Synthesizer for Mechanical Keyboard Keypress Audio
let audioCtx: AudioContext | null = null;
let masterGainNode: GainNode | null = null;

let soundEnabled = false;
let currentVolume = 70; // 0-100 scale
let preMuteVolume = 70; // Remembers volume level before mute

// Module-level variable to store the currently active sound theme
let currentTheme: SoundTheme = 'nature';

// Apply gain value to masterGainNode using perceptual curve (v / 100)^2
function applyMasterVolume(): void {
  if (!soundEnabled) stopVoices();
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
  if (currentTheme !== theme) stopVoices();
  currentTheme = theme;
  // Selecting a sound explicitly previews it from either page.
  if (!isAudioEnabled()) toggleAudio();
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem('ptt_sound_theme', theme);
    } catch {
      return; // Storage is unavailable. Keep the in-memory choice.
    }
    window.dispatchEvent(new Event('instanttyping:audioupdate'));
  }
}

// Reads the preferred sound theme from localStorage on initial page load
export function initSoundThemeFromStorage(): SoundTheme {
  if (typeof window !== 'undefined') {
    try {
      const saved = localStorage.getItem('ptt_sound_theme');
      if (saved === 'thock' || saved === 'tactile') {
        currentTheme = 'mechanical';
        localStorage.setItem('ptt_sound_theme', currentTheme);
      } else if (saved === 'piano' || saved === 'steinway') {
        currentTheme = 'piano';
      } else {
        currentTheme = saved === 'classic_piano' || saved === 'mechanical' ? saved : 'nature';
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
    if (!isAudioEnabled() || !ensureAudioContext()) return;

    if (currentTheme === 'mechanical' && audioCtx) warmMechanical(audioCtx);
    window.removeEventListener('click', unlockAudio);
    window.removeEventListener('keydown', unlockAudio);
  };
  window.addEventListener('click', unlockAudio);
  window.addEventListener('keydown', unlockAudio);
}

// A pentatonic range keeps overlapping notes consonant even during fast runs.
const notes = [196, 220, 261.63, 293.66, 329.63, 392, 440, 523.25];
// A flowing, original piano phrase built around C major, A minor, F and G.
const pianoMelody = [0, 4, 7, 11, 12, 7, 4, 2, 0, 4, 9, 12, 16, 12, 9, 7,
  5, 9, 12, 16, 17, 12, 9, 7, 2, 7, 11, 14, 12, 11, 7, 4];
let melodyPosition = 0;
let melodyTime = -Infinity;

function playVoice(ctx: AudioContext, theme: SoundTheme, key: string, space: boolean, error: boolean) {
  const output = getMasterGainNode();
  if (!output) return;
  const now = ctx.currentTime;
  let pitch = notes[space ? 0 : (key.toLowerCase().charCodeAt(0) || 0) % notes.length];
  if (theme !== 'nature') {
    if (now - melodyTime > 3) melodyPosition = 0;
    melodyTime = now;
    const note = pianoMelody[melodyPosition % pianoMelody.length];
    if (!error) melodyPosition++;
    pitch = 261.63 * 2 ** ((note - (space ? 12 : 0)) / 12);
  }
  if (error) pitch *= .5;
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
  if (theme === 'nature') {
    // Small rising drop with a softer, longer reflection.
    partial(pitch * 1.6, .035, .23, .008, pitch * 2.65);
    partial(pitch * 3.2, .008, .31, .018, pitch * 5.3);
  } else {
    // Paired strings with a slight beat and stretched upper partials.
    partial(pitch, .086, .94, .008);
    partial(pitch * 1.003, .045, .82, .009);
    partial(pitch * 2.002, .033, .49, .004);
    partial(pitch * 3.009, .014, .28, .003);
    partial(pitch * 4.018, .009, .17, .002);
  }
}

// Only fetch recordings on first use. A new selection invalidates pending starts.
const samples = new Map<string, Promise<AudioBuffer>>();
const playing = new Set<AudioBufferSourceNode>();
let generation = 0;
let phraseIndex = 0;
let lastNote = -Infinity;
let ambience: GainNode | undefined;
let quietTimer = 0;
let loadingAmbience = false;

function stopVoices() {
  generation++;
  waitingForSwitch = false;
  window.clearTimeout(quietTimer);
  for (const source of playing) source.stop();
  playing.clear();
  ambience = undefined;
  loadingAmbience = false;
  phraseIndex = 0;
  melodyPosition = 0;
  melodyTime = -Infinity;
}

if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', stopVoices);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopVoices();
  });
}

function sample(ctx: AudioContext, name: string) {
  const cached = samples.get(name);
  if (cached) return cached;
  const url = name.startsWith('nk-cream/') ? '/sounds/' + name + '.wav' : '/sounds/studio/' + name + '.mp3';
  const request = fetch(url)
    .then(response => {
      if (!response.ok) throw new Error(name);
      return response.arrayBuffer();
    })
    .then(bytes => ctx.decodeAudioData(bytes))
    .catch(error => {
      samples.delete(name);
      throw error;
    });
  samples.set(name, request);
  return request;
}

function sourceFor(ctx: AudioContext, buffer: AudioBuffer) {
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  playing.add(source);
  source.onended = () => playing.delete(source);
  return source;
}

// Broken chords in C major. The typist supplies the tempo.
const phrase = [0, 4, 7, 12, 16, 12, 7, 4, -3, 0, 4, 9, 12, 9, 4, 0,
  -7, 0, 5, 9, 12, 9, 5, 0, -5, 2, 7, 11, 14, 11, 7, 2];

async function piano(ctx: AudioContext, error: boolean) {
  const token = generation;
  const instrument = 'kawai';
  const time = ctx.currentTime;
  if (time - lastNote > 4) phraseIndex = 0;
  lastNote = time;
  const note = phrase[phraseIndex++ % phrase.length];
  const high = note >= 7;
  const buffer = await sample(ctx, instrument + (high ? 'C5' : 'C4'));
  if (token !== generation || time < lastNote - .15) return;
  const output = getMasterGainNode();
  if (!output) return;
  const source = sourceFor(ctx, buffer);
  source.playbackRate.value = 2 ** ((note - (high ? 12 : 0)) / 12);
  const gain = ctx.createGain();
  const trim = high ? 6 : 3.3;
  const now = ctx.currentTime;
  gain.gain.setValueAtTime(trim * (error ? .35 : 1), now);
  gain.gain.exponentialRampToValueAtTime(.0001, now + 1.45);
  source.connect(gain).connect(output);
  source.start();
  source.stop(now + 1.5);
}

async function nature(ctx: AudioContext) {
  if (loadingAmbience) return;
  if (!ambience) {
    const token = generation;
    loadingAmbience = true;
    const names = ['stream', 'birds'];
    const buffers = await Promise.all(names.map(name => sample(ctx, name)));
    if (token !== generation) return;
    loadingAmbience = false;
    const output = getMasterGainNode();
    if (!output) return;
    ambience = ctx.createGain();
    ambience.gain.value = 0;
    ambience.connect(output);
    buffers.forEach((buffer, i) => {
      const source = sourceFor(ctx, buffer);
      source.loop = true;
      const level = ctx.createGain();
      level.gain.value = i === 0 ? 2.4 : .48;
      source.connect(level).connect(ambience!);
      source.start();
    });
  }
  const now = ctx.currentTime;
  ambience.gain.cancelScheduledValues(now);
  ambience.gain.setTargetAtTime(1, now, .09);
  ambience.gain.setTargetAtTime(0, now + 3.5, .55);
  window.clearTimeout(quietTimer);
  quietTimer = window.setTimeout(stopVoices, 6500);
}

let previewTimer: number | undefined;
function endPreview() {
  if (previewTimer === undefined) return;
  window.clearTimeout(previewTimer);
  previewTimer = undefined;
  stopVoices();
  applyMasterVolume();
}

// An explicit audition is independent of the saved typing sound and mute state.
export function previewSound(theme: SoundTheme) {
  const ctx = ensureAudioContext();
  if (!ctx) return;
  endPreview();
  stopVoices();
  getMasterGainNode()?.gain.setValueAtTime(((currentVolume || preMuteVolume) / 100) ** 2, ctx.currentTime);
  previewTimer = window.setTimeout(endPreview, 1800);
  playTone(theme, "a", false, false);
}

export function playKeyStrokeSound(key: string, isSpace = false, isError = false): void {
  endPreview();
  if (!soundEnabled || currentVolume === 0) return;
  playTone(currentTheme, key, isSpace, isError);
}

// Only load these short recordings on a Mechanical selection or audition.
const switches = ['s', 'd', 'j', 'space'] as const;
const keycaps = new Map<string, AudioBuffer>();
let waitingForSwitch = false;

function warmMechanical(ctx: AudioContext) {
  for (const id of switches) {
    if (keycaps.has(id)) continue;
    sample(ctx, 'nk-cream/' + id).then(buffer => keycaps.set(id, buffer)).catch(() => {});
  }
}

function playMechanical(ctx: AudioContext, key: string, space: boolean, error: boolean) {
  const id = space ? 'space' : switches[key.charCodeAt(0) % 3];
  const hit = (buffer: AudioBuffer) => {
    const output = getMasterGainNode();
    if (!output) return;
    const source = sourceFor(ctx, buffer);
    const gain = ctx.createGain();
    gain.gain.value = (buffer === keycaps.get('space') ? 1.65 : 2.4) * (error ? .78 : 1);
    source.playbackRate.value = (error || key === 'Backspace' ? .84 : .94) + Math.random() * .035;
    source.connect(gain).connect(output);
    source.start();
  };
  const ready = keycaps.get(id) ?? keycaps.get('d') ?? keycaps.get('s') ?? keycaps.get('j');
  if (ready) return hit(ready);
  // One pending hit maximum. Never replay a burst when the network catches up.
  if (waitingForSwitch) return;
  const token = generation;
  waitingForSwitch = true;
  warmMechanical(ctx);
  sample(ctx, 'nk-cream/' + id).then(buffer => {
    if (token === generation) hit(buffer);
  }).catch(() => {}).finally(() => {
    if (token === generation) waitingForSwitch = false;
  });
}

function playTone(theme: SoundTheme, key: string, isSpace: boolean, isError: boolean) {
  try {
    const ctx = ensureAudioContext();
    if (!ctx) return;
    if (theme === 'mechanical') {
      playMechanical(ctx, key, isSpace, isError);
    } else if (theme === 'piano') {
      const token = generation;
      void piano(ctx, isError).catch(() => {
        if (token === generation) playVoice(ctx, 'piano', key, isSpace, isError);
      });
    } else if (theme === 'classic_piano') {
      playVoice(ctx, 'classic_piano', key, isSpace, isError);
    } else {
      const token = generation;
      void nature(ctx).catch(() => {
        if (token === generation) loadingAmbience = false;
      });
      playVoice(ctx, 'nature', key, isSpace, isError);
    }
  } catch {
    // A blocked audio device must never interrupt input.
  }
}
