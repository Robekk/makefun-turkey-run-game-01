// main.js — The Pardon Run: stealth-escape game loop.
// Reginald the turkey must gather 3 golden Pardon Feathers and reach the
// Freedom Gate while the Farmer and Biscuit the dog patrol the farm.
import * as THREE from 'three';
import { buildWorld, ARENA, GATE, FARMER_ROUTE, DOG_ROUTE } from './world.js';
import { buildTurkey, buildFarmer, buildDog } from './actors.js';
import { Enemy, FARMER_OPTS, DOG_OPTS } from './enemies.js';
import { readInput, bindTouch, bindMouse, camCtl } from './input.js';
import * as hud from './hud.js';
import { initAudio, sfx } from './audio.js';

const params = new URLSearchParams(location.search);
const DEMO = params.get('demo');

const canvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xf9c46b);
scene.fog = new THREE.Fog(0xf9c46b, 85, 215);
const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 16, 12),
  new THREE.MeshBasicMaterial({ color: 0xfc4a1a, fog: false, transparent: true, opacity: 0.16, side: THREE.BackSide }));
scene.add(sky);
scene.add(new THREE.HemisphereLight(0xffe6bb, 0x51703a, 1.05));
const sun = new THREE.DirectionalLight(0xffd9a0, 1.5);
sun.position.set(-40, 55, -25); scene.add(sun);

const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 500);

const world = buildWorld(scene);
const turkeyA = buildTurkey(); scene.add(turkeyA.group);
const farmerA = buildFarmer(); scene.add(farmerA.group);
const dogA = buildDog(); scene.add(dogA.group);
const farmer = new Enemy(farmerA, FARMER_ROUTE, FARMER_OPTS, world.colliders);
const dog = new Enemy(dogA, DOG_ROUTE, DOG_OPTS, world.colliders);
const enemies = [farmer, dog];

// ---------------- game state ----------------
const S = {
  mode: 'title',            // title | play | caught | win
  heading: Math.PI,         // turkey faces the yard (south, +z toward camera start)
  camYaw: Math.PI, camPitch: 0.54, camDist: 11.1, dragIdle: 99,
  speed: 0, stamina: 100, crouch: false, sprinting: false, hidden: false,
  feathers: 0, clock: 0, spotted: 0, stepT: 0, wasChase: false, t: 0,
  score: 0, best: 0,
};
try { S.best = Number(localStorage.getItem('pardon-run-best') || 0) || 0; } catch { /* private mode */ }
const startPos = { x: 0, z: 34 };
turkeyA.group.position.set(startPos.x, 0, startPos.z);

function turkeyHiddenAt(x, z) {
  for (const b of world.bushes) if (Math.hypot(x - b.x, z - b.z) < b.r) return true;
  for (const c of world.cornZones) if (x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1) return true;
  return false;
}

function reset() {
  turkeyA.group.position.set(startPos.x, 0, startPos.z);
  S.heading = Math.PI; S.camYaw = Math.PI; S.camPitch = 0.54; S.camDist = 11.1; S.dragIdle = 99; S.speed = 0; S.stamina = 100;
  S.feathers = 0; S.clock = 0; S.spotted = 0; S.wasChase = false; S.score = 0;
  for (const f of world.feathers) { f.taken = false; f.group.visible = true; }
  world.gate.unlocked = false; world.gate.openAmount = 0;
  for (const e of enemies) {
    const p = e.route[0]; e.group.position.set(p[0], 0, p[1]);
    e.suspicion = 0; e.state = 'patrol'; e.wp = Math.min(1, e.route.length - 1); e.lastSeen = null; e.hearPos = null; e.diffMul = 1;
  }
  hud.setFeathers(0); hud.setAlert(0); hud.setStamina(100); hud.setClock(0); hud.setScore(0);
  hud.setObjective('Find the 3 golden feathers, then reach the Freedom Gate');
}

function startGame() {
  initAudio(); reset();
  document.getElementById('title').classList.add('hidden');
  document.getElementById('caught').classList.add('hidden');
  document.getElementById('win').classList.add('hidden');
  hud.showHud(); S.mode = 'play';
  hud.banner('ESCAPE, REGINALD! 🦃', 1800);
}
document.getElementById('btn-start').addEventListener('click', startGame);
document.getElementById('btn-retry').addEventListener('click', startGame);
document.getElementById('btn-again').addEventListener('click', startGame);
bindTouch(); bindMouse(canvas); hud.initHud();

const fmtTime = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function saveBest() {
  if (S.score > S.best) {
    S.best = Math.floor(S.score);
    try { localStorage.setItem('pardon-run-best', String(S.best)); } catch { /* ignore */ }
  }
}
// kind: 'farmer' | 'dog' | 'oven' | 'knife'
function endGame(kind) {
  S.mode = 'caught'; sfx.caught(); saveBest();
  const V = {
    farmer: ['CAUGHT!', 'THE FARMER SENDS HIS REGARDS', 'The farmer grabbed Reginald'],
    dog: ['CAUGHT!', 'BISCUIT EARNS HIS SUPPER', 'Biscuit the dog ran Reginald down'],
    oven: ['ROASTED!', 'INTO THE OVEN', 'Reginald stepped into the oven\'s glow — one step too close to dinner'],
    knife: ['CARVED!', 'THE CARVING KNIFE', 'The great carving knife came down exactly where Reginald was standing'],
  }[kind];
  document.getElementById('caught-title').textContent = V[0];
  document.getElementById('caught-kicker').textContent = V[1];
  document.getElementById('caught-text').textContent =
    `${V[2]} after ${fmtTime(S.clock)} with ${S.feathers} of 3 feathers. ` +
    `Score ${Math.floor(S.score)} · best ${S.best}. The oven stays cold tonight — barely.`;
  document.getElementById('caught').classList.remove('hidden');
}
function endWin() {
  S.mode = 'win'; S.score += 500; saveBest(); sfx.win(); hud.setScore(S.score);
  document.getElementById('win-text').textContent =
    `Reginald slipped through the Freedom Gate in ${fmtTime(S.clock)}, spotted ${S.spotted} time${S.spotted === 1 ? '' : 's'}. ` +
    `Final score ${Math.floor(S.score)} · best ${S.best}. Pardoned, free, and never tastier-looking.`;
  document.getElementById('win').classList.remove('hidden');
}

// ---------------- demo staging (screenshots) ----------------
function stageDemo(name) {
  S.demo = name;
  if (name !== 'title') { hud.showHud(); S.mode = 'play'; }
  document.getElementById('title').classList.add('hidden');
  const tp = turkeyA.group.position;
  if (name === 'stealth') {
    tp.set(-6, 0, -24.6); S.heading = 2.6; S.crouch = true;
    farmer.group.position.set(-13, 0, -30); farmer.heading = 2.2; farmer.group.rotation.y = 2.2; farmer.suspicion = 42;
    dog.group.position.set(24, 0, 6);
    hud.setObjective('Stay hidden — the farmer is close…'); hud.setClock(74); hud.setFeathers(1); hud.setAlert(42); hud.setScore(390);
    S.camYaw = 2.6;
  } else if (name === 'chase') {
    tp.set(2.5, 0, -18); S.heading = Math.PI; S.sprinting = true;
    farmer.group.position.set(0.2, 0, -12.6); farmer.heading = Math.PI; farmer.group.rotation.y = Math.PI;
    farmer.state = 'chase'; farmer.suspicion = 100;
    dog.group.position.set(6.8, 0, -13.2); dog.heading = 2.95; dog.group.rotation.y = 2.95; dog.suspicion = 64;
    hud.setObjective('RUN! Reach the Freedom Gate!'); hud.setClock(131); hud.setFeathers(3); hud.setAlert(100); hud.setStamina(46); hud.setScore(1180);
    world.gate.unlocked = true;
    S.camYaw = Math.PI;
  } else if (name === 'hazards') {
    // crouched by the west knife block, the brick oven glowing ahead
    tp.set(-27, 0, -11); S.heading = -2.36; S.crouch = true;
    world.hazards[2].phase = 2.3;   // knife B just slammed
    farmer.group.position.set(-38, 0, -2); farmer.heading = 1.2; farmer.group.rotation.y = 1.2; farmer.suspicion = 30;
    dog.group.position.set(2, 0, 20);
    hud.setObjective('Dodge the carving knife — and never step into the oven\'s glow!');
    hud.setClock(88); hud.setFeathers(1); hud.setScore(640); hud.setStamina(70);
    world.feathers[1].taken = true; world.feathers[1].group.visible = false;
    S.camYaw = -2.36;
  } else if (name === 'win') {
    tp.set(0, 0, -43.2); S.heading = Math.PI;
    world.gate.unlocked = true;
    farmer.group.position.set(-20, 0, -18); dog.group.position.set(14, 0, -24);
    hud.setObjective('The gate is open — RUN for the north fence!'); hud.setClock(131); hud.setFeathers(3); hud.setScore(1970); hud.setStamina(38);
    S.score = 1470; S.clock = 131; S.spotted = 2;
    document.getElementById('win-text').textContent =
      'Reginald slipped through the Freedom Gate in 2:11, spotted 2 times. Final score 1970 · best 1970. Pardoned, free, and never tastier-looking.';
    document.getElementById('win').classList.remove('hidden');
    S.camYaw = Math.PI;
  } else { // title vista
    document.getElementById('title').classList.remove('hidden');
    tp.set(0, 0, 16); S.heading = Math.PI;
    farmer.group.position.set(-16, 0, -6); dog.group.position.set(12, 0, 20);
  }
  // paint the vision cones to match the staged alert state (enemy.update is skipped in demos)
  const paint = (e, hex, op) => { e.cone.material.color.setHex(hex); e.cone.material.opacity = op; };
  if (name === 'stealth') { paint(farmer, 0xff9a2a, 0.17); paint(dog, 0xffd94d, 0.12); }
  if (name === 'chase') { paint(farmer, 0xff3b1f, 0.17); paint(dog, 0xff9a2a, 0.14); }
  if (name === 'hazards') { paint(farmer, 0xffd94d, 0.12); paint(dog, 0xffd94d, 0.12); }
  if (name === 'win') { paint(farmer, 0xffd94d, 0.12); paint(dog, 0xffd94d, 0.12); }
  turkeyA.group.rotation.y = S.heading;
}
if (DEMO) stageDemo(DEMO);

// ---------------- update ----------------
const hintEl = document.getElementById('statushint');
function update(dt) {
  S.t += dt;
  const tp = turkeyA.group.position;

  if (S.mode === 'title') {
    // slow orbit vista (frozen at a flattering angle for the title screenshot)
    const a = S.demo === 'title' ? 0.15 : S.t * 0.07;
    camera.position.set(Math.sin(a) * 34, 15, 20 + Math.cos(a) * 26);
    camera.lookAt(0, 1, -4);
    turkeyA.animate(S.t, 0.12, false);
    farmerA.animate(S.t, 0.3); dogA.animate(S.t, 0.3);
    world.update(dt, S.t);
    return;
  }
  if (S.mode !== 'play' && !DEMO) { world.update(dt, S.t); return; }

  const inp = DEMO ? { x: 0, y: 0, sprint: false, crouch: S.crouch } : readInput();
  const moving = Math.hypot(inp.x, inp.y) > 0.12;

  // stamina + speeds
  S.crouch = !!inp.crouch;
  const wantSprint = inp.sprint && moving && !S.crouch && S.stamina > 2;
  S.sprinting = wantSprint;
  if (wantSprint) S.stamina = Math.max(0, S.stamina - 26 * dt);
  else S.stamina = Math.min(100, S.stamina + (moving ? 10 : 17) * dt);
  const maxSpeed = S.crouch ? 2.5 : wantSprint ? 8.8 : 5.4;

  // camera-relative move direction
  let targetSpeed = 0;
  if (moving) {
    // camera forward F = (sin, cos) of camYaw in world xz; screen-right R = (-cos, sin).
    // input y is screen-down, so screen-up (-y) maps to forward.
    const dirx = -Math.cos(S.camYaw) * inp.x - Math.sin(S.camYaw) * inp.y;
    const dirz = Math.sin(S.camYaw) * inp.x - Math.cos(S.camYaw) * inp.y;
    const want = Math.atan2(dirx, dirz);
    let diff = ((want - S.heading) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI;
    S.heading += THREE.MathUtils.clamp(diff, -11 * dt, 11 * dt);
    targetSpeed = maxSpeed * Math.min(1, Math.hypot(inp.x, inp.y));
  }
  S.speed += (targetSpeed - S.speed) * Math.min(1, dt * 8);
  if (S.speed > 0.05) {
    tp.x += Math.sin(S.heading) * S.speed * dt;
    tp.z += Math.cos(S.heading) * S.speed * dt;
    S.stepT -= dt;
    if (S.stepT <= 0) { sfx.step(S.sprinting); S.stepT = S.sprinting ? 0.21 : 0.34; }
  }
  // collisions + bounds (gate gap in the north fence)
  for (const c of world.colliders) {
    const dx = tp.x - c.x, dz = tp.z - c.z, d = Math.hypot(dx, dz);
    if (d < c.r + 0.55 && d > 0.001) { tp.x = c.x + dx / d * (c.r + 0.55); tp.z = c.z + dz / d * (c.r + 0.55); }
  }
  tp.x = THREE.MathUtils.clamp(tp.x, -ARENA.x + 0.7, ARENA.x - 0.7);
  const inGap = Math.abs(tp.x) < GATE.halfWidth;
  if (tp.z < -ARENA.z + 0.7) {
    if (!inGap || !world.gate.unlocked) tp.z = -ARENA.z + 0.7;
  }
  tp.z = Math.min(tp.z, ARENA.z - 0.7);
  turkeyA.group.rotation.y = S.heading;
  S.hidden = turkeyHiddenAt(tp.x, tp.z) && (S.crouch || S.speed < 3.4);
  turkeyA.animate(S.t, S.demo === 'chase' ? 0.95 : S.speed / 8.8, S.crouch);

  // camera: drag the mouse to swing it (yaw + pitch), wheel zooms, Q/E turn it.
  // It eases back behind the turkey only after 2.5 s without a manual move.
  S.camYaw += camCtl.yaw;
  S.camPitch = THREE.MathUtils.clamp(S.camPitch + camCtl.pitch, 0.10, 1.15);
  if (camCtl.zoom) S.camDist = THREE.MathUtils.clamp(S.camDist + camCtl.zoom * 0.9, 7, 15);
  if (camCtl.dragging || camCtl.yaw || camCtl.pitch || inp.camTurn) S.dragIdle = 0; else S.dragIdle += dt;
  camCtl.yaw = 0; camCtl.pitch = 0; camCtl.zoom = 0;
  if (inp.camTurn) S.camYaw += inp.camTurn * dt * 1.8;
  if (moving && S.dragIdle > 2.5) {
    let diff = ((S.heading - S.camYaw) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI;
    S.camYaw += diff * Math.min(1, dt * 1.4);
  }
  const back = Math.cos(S.camPitch) * S.camDist;
  const up = 1.3 + Math.sin(S.camPitch) * S.camDist * 0.92;
  const cx = tp.x - Math.sin(S.camYaw) * back, cz = tp.z - Math.cos(S.camYaw) * back;
  camera.position.lerp(new THREE.Vector3(cx, up, cz), DEMO ? 1 : Math.min(1, dt * 5));
  camera.lookAt(tp.x + Math.sin(S.camYaw) * 3.5, 1.1, tp.z + Math.cos(S.camYaw) * 3.5);

  if (DEMO) {
    if (S.demo === 'chase') { farmerA.animate(S.t, 1); dogA.animate(S.t, 1); }
    world.update(dt, S.t); return;
  }

  // enemies + detection
  S.clock += dt;
  const tkState = { x: tp.x, z: tp.z, hidden: S.hidden, crouch: S.crouch, sprinting: S.sprinting && S.speed > 6 };
  let maxSus = 0, anyChase = false;
  for (const e of enemies) {
    const r = e.update(dt, tkState, S.t);
    maxSus = Math.max(maxSus, r.suspicion);
    if (r.state === 'chase') {
      anyChase = true;
      if (r.dist < 1.1) { endGame(e === dog ? 'dog' : 'farmer'); return; }
    } else if (r.dist < 1.0) { endGame(e === dog ? 'dog' : 'farmer'); return; }
  }
  if (anyChase && !S.wasChase) { sfx.alert(); S.spotted++; hud.banner('SPOTTED! RUN! 🦃💨', 1400); }
  if (!anyChase && S.wasChase && maxSus < 30) { S.score += 50; hud.banner('LOST THEM! +50', 1300); sfx.gobble(); }
  S.wasChase = anyChase;
  S.score += S.speed * dt * 2;   // distance points: running earns its keep
  hud.setAlert(maxSus);
  hud.setStamina(S.stamina);
  hud.setClock(S.clock);
  hud.setScore(S.score);

  // kitchen hazards: the oven's glow and the slamming carving knives
  for (const h of world.hazards) {
    const d = Math.hypot(tp.x - h.x, tp.z - h.z);
    if (h.kind === 'oven' && d < h.r) { endGame('oven'); return; }
    if (h.kind === 'knife' && h.justSlammed && d < h.r) { endGame('knife'); return; }
  }
  hintEl.textContent = S.hidden ? '🌿 HIDDEN — they can\'t see you in here' :
    S.crouch ? '🦆 Crouching — quieter, slower, harder to spot' : 'WASD move · SHIFT sprint · C crouch · hide in bushes';

  // feathers
  for (const f of world.feathers) {
    if (f.taken) continue;
    if (Math.hypot(tp.x - f.x, tp.z - f.z) < 1.8) {
      f.taken = true; f.group.visible = false; S.feathers++;
      S.score += 250;
      for (const e of enemies) e.diffMul = 1 + S.feathers * 0.08;  // the farm wakes up
      hud.setFeathers(S.feathers); sfx.pickup(); sfx.gobble();
      if (S.feathers >= 3) {
        world.gate.unlocked = true; sfx.gate();
        hud.banner('🪶 ALL FEATHERS! THE FREEDOM GATE IS OPEN!', 3000);
        hud.setObjective('The gate is open — RUN for the north fence!');
      } else {
        hud.banner(`🪶 PARDON FEATHER ${S.feathers} OF 3! +250`, 2200);
      }
    }
  }
  // win
  if (world.gate.unlocked && Math.abs(tp.x) < GATE.halfWidth && tp.z < -ARENA.z + 1.6) { endWin(); return; }
  world.update(dt, S.t);
}

// debug/testing handle (harmless in production; used by automated play-tests)
window.__game = { S, turkey: turkeyA, farmer, dog, world, camCtl };

// ---------------- loop ----------------
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  update(dt);
  renderer.render(scene, camera);
}
requestAnimationFrame(frame);
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
