// Ember Clash — synthesized sound. No audio files: every effect is a
// short WebAudio oscillator/noise burst built at runtime, so the game
// stays a handful of static files and plays fully offline.

let audioCtx = null;
let muted = false;
let musicTimer = null;
let musicStep = 0;

export function ensureAudio() {
  if (!audioCtx) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AC();
    } catch {
      audioCtx = null;
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') void audioCtx.resume();
  return audioCtx;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone(freq, dur, type, vol, slideTo) {
  if (muted) return;
  const ctx = ensureAudio();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), ctx.currentTime + dur);
  gain.gain.setValueAtTime(vol, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + dur);
}

function noiseBurst(dur, vol, lowpass) {
  if (muted) return;
  const ctx = ensureAudio();
  if (!ctx) return;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  src.connect(filter).connect(gain).connect(ctx.destination);
  src.start();
}

export function playSwing() { tone(320, 0.09, 'square', 0.08, 140); }
export function playHit() { noiseBurst(0.12, 0.35, 1800); tone(180, 0.12, 'sawtooth', 0.16, 60); }
export function playHeavyHit() { noiseBurst(0.2, 0.5, 1200); tone(120, 0.22, 'sawtooth', 0.24, 40); }
export function playBlock() { tone(520, 0.07, 'triangle', 0.14, 380); noiseBurst(0.05, 0.12, 3000); }
export function playJump() { tone(240, 0.14, 'sine', 0.1, 520); }
export function playSpecial() {
  tone(90, 0.45, 'sawtooth', 0.22, 720);
  noiseBurst(0.4, 0.3, 2400);
}
export function playKo() {
  tone(440, 0.1, 'square', 0.2, 440);
  tone(330, 0.1, 'square', 0.2, 330);
  tone(220, 0.5, 'square', 0.22, 110);
  noiseBurst(0.5, 0.4, 900);
}
export function playRoundStart() { tone(523, 0.12, 'square', 0.14); setTimeout(() => tone(784, 0.2, 'square', 0.16), 130); }
export function playSelect() { tone(660, 0.06, 'triangle', 0.12, 880); }

// A quiet looping bass-and-hat groove for the menu and fights.
const BASS = [55, 0, 55, 65.4, 55, 0, 82.4, 73.4];
export function startMusic() {
  if (musicTimer || muted) return;
  ensureAudio();
  musicTimer = setInterval(() => {
    if (muted || !audioCtx) return;
    const note = BASS[musicStep % BASS.length];
    if (note) tone(note, 0.22, 'triangle', 0.07);
    if (musicStep % 2 === 0) noiseBurst(0.03, 0.04, 6000);
    musicStep++;
  }, 240);
}

export function stopMusic() {
  if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
}
