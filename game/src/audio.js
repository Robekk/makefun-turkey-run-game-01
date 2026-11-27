// audio.js — all-synthesised WebAudio: gobbles, pickups, stings, fanfare.
let ctx = null, master = null;
export function initAudio() {
  if (ctx) { ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
  } catch { /* silent game is fine */ }
}
function tone(freq, dur, type = 'sine', vol = 0.3, slideTo = null, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(vol, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + 0.05);
}
export const sfx = {
  gobble() { // the signature sound: rapid descending warble
    for (let i = 0; i < 5; i++) tone(620 - i * 60, 0.09, 'sawtooth', 0.12, 300, i * 0.07);
  },
  pickup() { tone(880, 0.12, 'sine', 0.3); tone(1320, 0.2, 'sine', 0.28, null, 0.09); tone(1760, 0.3, 'sine', 0.2, null, 0.18); },
  gate() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.35, 'triangle', 0.3, null, i * 0.11)); },
  alert() { tone(196, 0.25, 'square', 0.22, 98); tone(185, 0.3, 'square', 0.2, 92, 0.16); },
  caught() { [440, 415, 392, 370].forEach((f, i) => tone(f, 0.22, 'sawtooth', 0.2, f * 0.94, i * 0.13)); },
  win() { [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => tone(f, 0.4, 'triangle', 0.3, null, i * 0.13)); },
  step(run) { tone(run ? 130 : 110, 0.05, 'sine', 0.05, 70); },
};
