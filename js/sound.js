import { readPreference, writePreference } from './storage.js';

// All effects are synthesised with the Web Audio API: no audio files to
// download, nothing to license, and they stay in tune with each other.
//
//   select     soft wooden tap as a piece is picked up
//   placement  a Goat set down on the board, with a short bleat
//   move       piece sliding along a line and landing (Tiger adds a growl)
//   capture    Tiger roar, a heavy thud and the Goat's cry
//   trap       a Tiger is blocked in: dull knock and a whimpering growl
//   invalid    two muted taps for a move that isn't allowed
//   phase      temple bell when all 20 Goats are placed
//   newgame    a short madal (hand drum) phrase and a bell
//   victory    singing bowl and rising bells
//   defeat     low bowl and falling tones

const SOUND_PREFERENCE_KEY = 'baghchal:soundEnabled';

// On unless the player has switched it off.
let enabled = readPreference(SOUND_PREFERENCE_KEY) !== 'false';
let audioContext = null;
let master = null;
let noiseBuffer = null;

export function isSoundEnabled() {
  return enabled;
}

export function setSoundEnabled(value) {
  enabled = Boolean(value);
  writePreference(SOUND_PREFERENCE_KEY, String(enabled));
  if (enabled) getAudioContext();
}

function getAudioContext() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return null;
  if (!audioContext) {
    audioContext = new AudioContextClass();
    // A gentle compressor keeps overlapping effects (roar + thud + cry) from clipping.
    const compressor = audioContext.createDynamicsCompressor();
    compressor.threshold.value = -16;
    compressor.knee.value = 12;
    compressor.ratio.value = 4;
    compressor.attack.value = .003;
    compressor.release.value = .2;
    master = audioContext.createGain();
    master.gain.value = .9;
    master.connect(compressor);
    compressor.connect(audioContext.destination);
  }
  if (audioContext.state === 'suspended' && !document.hidden) audioContext.resume().catch(() => {});
  return audioContext;
}

// Mobile browsers (iOS in particular) only start audio inside a user gesture,
// so unlock the context on the first touch or key press.
const UNLOCK_EVENTS = ['pointerdown', 'touchend', 'keydown'];
function unlockAudio() {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const source = ctx.createBufferSource();
  source.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
  source.connect(master);
  source.start();
  UNLOCK_EVENTS.forEach(type => window.removeEventListener(type, unlockAudio, true));
}

if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  UNLOCK_EVENTS.forEach(type => window.addEventListener(type, unlockAudio, true));
  // Go silent when the game is backgrounded (app switch, Facebook overlay, tab change).
  document.addEventListener('visibilitychange', () => {
    if (!audioContext) return;
    if (document.hidden) audioContext.suspend().catch(() => {});
    else if (enabled) audioContext.resume().catch(() => {});
  });
}

function getNoiseBuffer(ctx) {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) return noiseBuffer;
  noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = noiseBuffer.getChannelData(0);
  for (let index = 0; index < data.length; index += 1) data[index] = Math.random() * 2 - 1;
  return noiseBuffer;
}

// Building blocks ------------------------------------------------------------

function envelope(ctx, at, { attack = .004, decay = .2, volume = .1 }) {
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(.0001, at);
  gain.gain.exponentialRampToValueAtTime(Math.max(volume, .0002), at + attack);
  gain.gain.exponentialRampToValueAtTime(.0001, at + attack + decay);
  gain.connect(master);
  return gain;
}

function oscillator(ctx, at, { type = 'sine', frequency, endFrequency, attack, decay = .2, volume, vibrato, filter }) {
  const node = ctx.createOscillator();
  const output = envelope(ctx, at, { attack, decay, volume });
  const end = at + (attack || .004) + decay + .05;
  node.type = type;
  node.frequency.setValueAtTime(frequency, at);
  if (endFrequency) node.frequency.exponentialRampToValueAtTime(endFrequency, at + (attack || .004) + decay);
  if (vibrato) {
    const lfo = ctx.createOscillator();
    const depth = ctx.createGain();
    lfo.frequency.setValueAtTime(vibrato.rate, at);
    depth.gain.setValueAtTime(vibrato.depth, at);
    lfo.connect(depth);
    depth.connect(node.frequency);
    lfo.start(at);
    lfo.stop(end);
  }
  if (filter) {
    const biquad = ctx.createBiquadFilter();
    biquad.type = filter.type || 'lowpass';
    biquad.Q.value = filter.q ?? 1;
    biquad.frequency.setValueAtTime(filter.frequency, at);
    if (filter.endFrequency) biquad.frequency.exponentialRampToValueAtTime(filter.endFrequency, end - .05);
    node.connect(biquad);
    biquad.connect(output);
  } else {
    node.connect(output);
  }
  node.start(at);
  node.stop(end);
}

function noise(ctx, at, { type = 'bandpass', frequency = 1000, endFrequency, q = 1, attack = .002, decay = .1, volume = .1 }) {
  const source = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const output = envelope(ctx, at, { attack, decay, volume });
  source.buffer = getNoiseBuffer(ctx);
  filter.type = type;
  filter.Q.value = q;
  filter.frequency.setValueAtTime(frequency, at);
  if (endFrequency) filter.frequency.exponentialRampToValueAtTime(endFrequency, at + attack + decay);
  source.connect(filter);
  filter.connect(output);
  source.start(at, Math.random() * .5);
  source.stop(at + attack + decay + .05);
}

// Struck metal: inharmonic partials, each a slightly detuned pair so the
// tone shimmers as it fades, like a temple bell or singing bowl.
function bell(ctx, at, { pitch, duration = 2, volume = .05, partials = [[1, 1], [2.76, .45], [5.4, .18]] }) {
  partials.forEach(([ratio, level]) => {
    [0, 1.7].forEach(detune => {
      oscillator(ctx, at, {
        frequency: pitch * ratio + detune,
        attack: .008,
        decay: duration / ratio ** .4,
        volume: volume * level * .6
      });
    });
  });
}

const TEMPLE_BELL = [[1, 1], [2, .5], [3, .22], [4.2, .14], [5.4, .08]];

// Pieces and board -----------------------------------------------------------

function woodTap(ctx, at, { pitch = 1, volume = 1 } = {}) {
  noise(ctx, at, { frequency: 2400 * pitch, q: 4, decay: .035, volume: .32 * volume });
  oscillator(ctx, at, { frequency: 420 * pitch, endFrequency: 320 * pitch, decay: .07, volume: .2 * volume });
  oscillator(ctx, at, { type: 'triangle', frequency: 1300 * pitch, decay: .025, volume: .05 * volume });
}

function pieceLand(ctx, at, { pitch = 1, volume = 1 } = {}) {
  woodTap(ctx, at, { pitch: pitch * .85, volume });
  oscillator(ctx, at, { frequency: 150 * pitch, endFrequency: 85 * pitch, decay: .12, volume: .26 * volume });
}

function slide(ctx, at, { duration = .14, volume = 1 } = {}) {
  noise(ctx, at, { frequency: 650, endFrequency: 1500, q: 1.4, attack: .03, decay: duration, volume: .07 * volume });
}

function goatBleat(ctx, at, { pitch = 560, duration = .3, volume = 1 } = {}) {
  oscillator(ctx, at, {
    type: 'sawtooth',
    frequency: pitch,
    endFrequency: pitch * .8,
    attack: .02,
    decay: duration,
    volume: .05 * volume,
    vibrato: { rate: 17, depth: pitch * .07 },
    filter: { type: 'bandpass', frequency: 1150, q: 2.2 }
  });
}

function tigerGrowl(ctx, at, { pitch = 95, duration = .45, volume = 1 } = {}) {
  oscillator(ctx, at, {
    type: 'sawtooth',
    frequency: pitch,
    endFrequency: pitch * .65,
    attack: .03,
    decay: duration,
    volume: .1 * volume,
    vibrato: { rate: 7, depth: pitch * .14 },
    filter: { frequency: 650, endFrequency: 200, q: 5 }
  });
  noise(ctx, at, { type: 'lowpass', frequency: 380, endFrequency: 160, q: 2, attack: .04, decay: duration * .9, volume: .1 * volume });
}

function madal(ctx, at, { high = false, volume = 1 } = {}) {
  const pitch = high ? 330 : 125;
  oscillator(ctx, at, { frequency: pitch * 1.6, endFrequency: pitch, decay: high ? .12 : .28, volume: .32 * volume });
  noise(ctx, at, { frequency: high ? 3200 : 1400, q: 2, decay: .02, volume: .14 * volume });
}

// Public API -------------------------------------------------------------------

export function playSound(kind, piece = 'goat') {
  if (!enabled) return;
  try {
    const ctx = getAudioContext();
    if (!ctx || !master) return;
    const at = ctx.currentTime + .005;
    switch (kind) {
      case 'select':
        if (piece === 'tiger') {
          woodTap(ctx, at, { pitch: .8, volume: 1.6 });
          oscillator(ctx, at, { type: 'triangle', frequency: 92, endFrequency: 78, attack: .02, decay: .16, volume: .12 });
        } else {
          woodTap(ctx, at, { pitch: 1.2, volume: 1.6 });
        }
        break;
      case 'placement':
        pieceLand(ctx, at, { pitch: 1.1, volume: 1.7 });
        goatBleat(ctx, at + .06, { pitch: 600, duration: .22, volume: 1 });
        break;
      case 'move':
        slide(ctx, at);
        if (piece === 'tiger') {
          pieceLand(ctx, at + .14, { pitch: .85, volume: .75 });
          tigerGrowl(ctx, at + .1, { volume: .45, duration: .35 });
        } else {
          pieceLand(ctx, at + .14, { pitch: 1.15, volume: .7 });
        }
        break;
      case 'capture':
        slide(ctx, at, { duration: .1 });
        tigerGrowl(ctx, at + .02, { pitch: 120, duration: .6, volume: 1.1 });
        noise(ctx, at + .02, { frequency: 520, endFrequency: 220, q: .9, attack: .03, decay: .5, volume: .12 });
        pieceLand(ctx, at + .2, { pitch: .7, volume: 1.2 });
        goatBleat(ctx, at + .26, { pitch: 760, duration: .32, volume: .7 });
        // "Boom" under the CAPTURED! burst: a deep falling thump with a rumble.
        oscillator(ctx, at + .25, { frequency: 120, endFrequency: 36, attack: .005, decay: .6, volume: .42 });
        noise(ctx, at + .25, { type: 'lowpass', frequency: 420, endFrequency: 70, q: .7, attack: .004, decay: .5, volume: .22 });
        break;
      case 'trap':
        pieceLand(ctx, at, { pitch: .6, volume: 1.6 });
        tigerGrowl(ctx, at + .06, { pitch: 150, duration: .32, volume: .35 });
        break;
      case 'invalid':
        oscillator(ctx, at, { frequency: 190, endFrequency: 160, decay: .06, volume: .12 });
        oscillator(ctx, at + .1, { frequency: 160, endFrequency: 130, decay: .08, volume: .12 });
        break;
      case 'phase':
        bell(ctx, at, { pitch: 784, duration: 1.8, volume: .12, partials: TEMPLE_BELL });
        bell(ctx, at + .32, { pitch: 1046.5, duration: 1.5, volume: .08, partials: TEMPLE_BELL });
        break;
      case 'newgame':
        madal(ctx, at);
        madal(ctx, at + .15, { high: true, volume: .8 });
        madal(ctx, at + .3);
        bell(ctx, at + .45, { pitch: 880, duration: 1.2, volume: .04, partials: TEMPLE_BELL });
        break;
      case 'victory':
        bell(ctx, at, { pitch: 330, duration: 3.2, volume: .14 });
        [660, 784, 990].forEach((pitch, index) => {
          bell(ctx, at + .45 + index * .22, { pitch, duration: 1.6, volume: .07, partials: TEMPLE_BELL });
        });
        break;
      case 'defeat':
        bell(ctx, at, { pitch: 196, duration: 3, volume: .14 });
        [392, 330, 262].forEach((frequency, index) => {
          oscillator(ctx, at + .3 + index * .32, { type: 'triangle', frequency, endFrequency: frequency * .97, attack: .03, decay: .5, volume: .1 });
        });
        break;
      default:
        woodTap(ctx, at);
    }
  } catch {
    // Audio is an optional enhancement and must never interrupt gameplay.
  }
}
