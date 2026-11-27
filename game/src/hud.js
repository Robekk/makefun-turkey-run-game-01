// hud.js — DOM heads-up display: feathers, clock, alert meter, stamina.
const $ = (id) => document.getElementById(id);
const els = {};
let bannerT = null;

export function initHud() {
  for (const id of ['hud', 'feathers', 'fpips', 'objective', 'clock', 'score', 'alertwrap', 'alertfill', 'stamfill', 'banner', 'statushint'])
    els[id] = $(id);
}
let lastScore = -1;
export function setScore(v) {
  const n = Math.floor(v);
  if (n === lastScore) return; lastScore = n;
  els.score.textContent = `SCORE ${n}`;
}

export function setFeathers(n) {
  const pips = els.fpips.children;
  for (let i = 0; i < pips.length; i++) pips[i].classList.toggle('got', i < n);
}
export function setObjective(text) { els.objective.textContent = text; }
export function setClock(sec) {
  const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
  els.clock.textContent = `${m}:${String(s).padStart(2, '0')}`;
}
export function setAlert(v) {
  els.alertwrap.classList.toggle('on', v > 2);
  els.alertfill.style.width = `${Math.min(100, v)}%`;
}
export function setStamina(v) { els.stamfill.style.width = `${Math.max(0, Math.min(100, v))}%`; }
export function banner(text, ms = 2200) {
  els.banner.textContent = text; els.banner.classList.remove('hidden');
  clearTimeout(bannerT);
  bannerT = setTimeout(() => els.banner.classList.add('hidden'), ms);
}
export function showHud() { els.hud.classList.remove('hidden'); }
