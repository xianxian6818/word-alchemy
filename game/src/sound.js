// sound.js — tiny WebAudio beeps, generated in code, no audio files.
// Sound is created on the first user gesture; the toggle in the header
// mutes it. Nothing here loads over the network.

let ctx = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

function tone(freq, when, length, type = 'sine', volume = 0.08) {
  if (muted) return;
  try {
    ctx = ctx ?? new (window.AudioContext ?? window.webkitAudioContext)();
    if (ctx.state === 'suspended') void ctx.resume();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(volume, ctx.currentTime + when);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + when + length);
    osc.connect(gain).connect(ctx.destination);
    osc.start(ctx.currentTime + when);
    osc.stop(ctx.currentTime + when + length);
  } catch {
    // No audio device or autoplay blocked: the game plays silently.
  }
}

export function playPick() {
  tone(660, 0, 0.07, 'triangle', 0.05);
}

export function playForge() {
  tone(523, 0, 0.12);
  tone(659, 0.08, 0.12);
  tone(784, 0.16, 0.2);
}

export function playWrong() {
  // Dull and low on purpose: a soft thud, clearly below the success chime.
  tone(150, 0, 0.2, 'sawtooth', 0.04);
  tone(110, 0.12, 0.26, 'sawtooth', 0.04);
}

/** Bright success arpeggio for a forged compound: higher, sparkling. */
export function playSuccess() {
  [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.07, 0.22, 'triangle', 0.09));
  tone(2093, 0.36, 0.3, 'sine', 0.05);
}

export function playWin() {
  [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.12, 0.22));
}
