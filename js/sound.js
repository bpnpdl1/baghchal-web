import { readPreference, writePreference } from './storage.js';

const SOUND_PREFERENCE_KEY = 'baghchal:soundEnabled';

let enabled = readPreference(SOUND_PREFERENCE_KEY) === 'true';
let audioContext = null;

export function isSoundEnabled() {
  return enabled;
}

export function setSoundEnabled(value) {
  enabled = Boolean(value);
  writePreference(SOUND_PREFERENCE_KEY, String(enabled));
}

function getAudioContext() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return null;
  audioContext ||= new AudioContextClass();
  if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
  return audioContext;
}

function createEnvelope(ctx, at, duration, volume) {
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(.0001, at);
  gain.gain.exponentialRampToValueAtTime(volume, at + Math.min(.03, duration / 4));
  gain.gain.exponentialRampToValueAtTime(.0001, at + duration);
  gain.connect(ctx.destination);
  return gain;
}

function addVibrato(ctx, oscillator, at, rate, depth, duration) {
  const lfo = ctx.createOscillator();
  const lfoGain = ctx.createGain();
  lfo.type = 'sine';
  lfo.frequency.setValueAtTime(rate, at);
  lfoGain.gain.setValueAtTime(depth, at);
  lfo.connect(lfoGain);
  lfoGain.connect(oscillator.frequency);
  lfo.start(at);
  lfo.stop(at + duration);
}

// Goat: bright bleat with fast vibrato and a falling pitch.
function goatVoice(ctx, at, { pitch = 640, duration = .28, volume = .045 } = {}) {
  const oscillator = ctx.createOscillator();
  const gain = createEnvelope(ctx, at, duration, volume);
  oscillator.type = 'triangle';
  oscillator.frequency.setValueAtTime(pitch, at);
  oscillator.frequency.exponentialRampToValueAtTime(pitch * .78, at + duration);
  addVibrato(ctx, oscillator, at, 14, pitch * .06, duration);
  oscillator.connect(gain);
  oscillator.start(at);
  oscillator.stop(at + duration);
}

// Tiger: deep growl with slow vibrato and a darkening low-pass filter.
function tigerVoice(ctx, at, { pitch = 100, duration = .42, volume = .07 } = {}) {
  const oscillator = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = createEnvelope(ctx, at, duration, volume);
  oscillator.type = 'sawtooth';
  oscillator.frequency.setValueAtTime(pitch, at);
  oscillator.frequency.exponentialRampToValueAtTime(pitch * .62, at + duration);
  addVibrato(ctx, oscillator, at, 6.5, pitch * .12, duration);
  filter.type = 'lowpass';
  filter.Q.value = 4;
  filter.frequency.setValueAtTime(620, at);
  filter.frequency.exponentialRampToValueAtTime(180, at + duration);
  oscillator.connect(filter);
  filter.connect(gain);
  oscillator.start(at);
  oscillator.stop(at + duration);
}

function noiseSwipe(ctx, at, { duration = .24, volume = .035 } = {}) {
  const frameCount = Math.floor(ctx.sampleRate * duration);
  const buffer = ctx.createBuffer(1, frameCount, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let index = 0; index < frameCount; index += 1) {
    data[index] = (Math.random() * 2 - 1) * (1 - index / frameCount);
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.value = 1.2;
  filter.frequency.setValueAtTime(900, at);
  filter.frequency.exponentialRampToValueAtTime(300, at + duration);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(volume, at);
  gain.gain.exponentialRampToValueAtTime(.0001, at + duration);
  source.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  source.start(at);
  source.stop(at + duration);
}

function tone(ctx, at, frequency, duration, { type = 'sine', volume = .04 } = {}) {
  const oscillator = ctx.createOscillator();
  const gain = createEnvelope(ctx, at, duration, volume);
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, at);
  oscillator.connect(gain);
  oscillator.start(at);
  oscillator.stop(at + duration);
}

export function playSound(kind, piece = 'goat') {
  if (!enabled) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const at = ctx.currentTime;
    switch (kind) {
      case 'placement':
        goatVoice(ctx, at, { pitch: 560, duration: .26 });
        break;
      case 'move':
        if (piece === 'tiger') tigerVoice(ctx, at);
        else goatVoice(ctx, at, { pitch: 660, duration: .24 });
        break;
      case 'capture':
        noiseSwipe(ctx, at);
        tigerVoice(ctx, at, { pitch: 120, duration: .5, volume: .08 });
        tigerVoice(ctx, at + .18, { pitch: 82, duration: .42, volume: .06 });
        break;
      case 'select':
        tone(ctx, at, piece === 'tiger' ? 170 : 880, .12, {
          type: piece === 'tiger' ? 'sawtooth' : 'triangle',
          volume: .025
        });
        break;
      case 'victory':
        [523.25, 659.25, 783.99, 1046.5].forEach((frequency, index) => {
          tone(ctx, at + index * .12, frequency, .32, { type: 'triangle', volume: .045 });
        });
        break;
      default:
        tone(ctx, at, 440, .15);
    }
  } catch {
    // Audio is an optional enhancement and must never interrupt gameplay.
  }
}
