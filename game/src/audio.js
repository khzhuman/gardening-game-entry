// Bunyi synth WebAudio kecil tanpa file eksternal: satu nada pendek untuk
// menanam, gemericik turun untuk menyiram, dan arpeggio naik untuk panen.
// AudioContext dibuat saat interaksi pertama pemain (aturan autoplay browser).
let context = null;

function ensureContext() {
  if (context) return context;
  try {
    const AudioContextClass = window.AudioContext ?? window.webkitAudioContext;
    if (!AudioContextClass) return null;
    context = new AudioContextClass();
  } catch {
    return null;
  }
  return context;
}

function blip(frequency, duration, type, volume, when = 0) {
  const ctx = ensureContext();
  if (!ctx) return;
  try {
    if (ctx.state === 'suspended') void ctx.resume();
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(volume, ctx.currentTime + when);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + when + duration);
    oscillator.connect(gain);
    gain.connect(ctx.destination);
    oscillator.start(ctx.currentTime + when);
    oscillator.stop(ctx.currentTime + when + duration);
  } catch {
    // Bunyi gagal (tab tanpa suara): permainan tetap jalan tanpa bunyi.
  }
}

/** Nada tanam: ketuk lembut. */
export function playPlantSound() {
  blip(220, 0.12, 'triangle', 0.12);
}

/** Nada siram: tiga tetes turun. */
export function playWaterSound() {
  blip(660, 0.09, 'sine', 0.1, 0);
  blip(520, 0.09, 'sine', 0.1, 0.08);
  blip(390, 0.12, 'sine', 0.1, 0.16);
}

/** Nada panen: tiga nada naik. */
export function playHarvestSound() {
  blip(523, 0.1, 'triangle', 0.12, 0);
  blip(659, 0.1, 'triangle', 0.12, 0.09);
  blip(784, 0.16, 'triangle', 0.12, 0.18);
}

/** Nada akhir hari: lonceng kecil. */
export function playDayEndSound() {
  blip(392, 0.2, 'sine', 0.1, 0);
  blip(523, 0.25, 'sine', 0.1, 0.15);
}
