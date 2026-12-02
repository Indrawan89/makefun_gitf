// Tiny synthesized sound effects (WebAudio, no audio files): every action
// answers at once, and the year ends with a win fanfare or a lose descent.
let context = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

function audioContext() {
  if (context === null) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    context = new AudioCtx();
  }
  if (context.state === 'suspended') context.resume();
  return context;
}

/** Call once from the first user gesture so the browser unlocks audio. */
export function unlockAudio() {
  audioContext();
}

function tone(freq, startIn, duration, type, volume) {
  if (muted) return;
  const ctx = audioContext();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  const t0 = ctx.currentTime + startIn;
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(volume, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.05);
}

export function plantSound() {
  tone(520, 0, 0.12, 'sine', 0.16);
  tone(780, 0.07, 0.14, 'sine', 0.12);
}

export function waterSound() {
  tone(900, 0, 0.1, 'triangle', 0.1);
  tone(620, 0.08, 0.12, 'triangle', 0.1);
  tone(420, 0.16, 0.16, 'triangle', 0.09);
}

export function weedSound() {
  tone(300, 0, 0.08, 'square', 0.07);
  tone(180, 0.06, 0.12, 'square', 0.07);
}

export function harvestSound() {
  tone(660, 0, 0.12, 'sine', 0.18);
  tone(880, 0.09, 0.12, 'sine', 0.18);
  tone(1320, 0.18, 0.22, 'sine', 0.16);
}

export function daySound() {
  tone(440, 0, 0.12, 'triangle', 0.12);
  tone(587, 0.1, 0.18, 'triangle', 0.12);
}

export function winSound() {
  const notes = [523, 659, 784, 1047, 1319];
  notes.forEach((freq, i) => tone(freq, i * 0.13, 0.3, 'triangle', 0.16));
}

export function loseSound() {
  const notes = [392, 330, 262, 196];
  notes.forEach((freq, i) => tone(freq, i * 0.16, 0.3, 'sine', 0.14));
}
