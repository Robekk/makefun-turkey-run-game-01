// input.js — keyboard (WASD/arrows, SHIFT sprint, C crouch) plus a
// touch joystick and hold buttons for phone testing.
const keys = new Set();
const touch = { active: false, x: 0, y: 0, sprint: false, crouch: false };

addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  keys.add(e.code);
});
addEventListener('keyup', (e) => keys.delete(e.code));

export function bindTouch() {
  const stick = document.getElementById('stick');
  const knob = document.getElementById('stick-knob');
  if (!stick) return;
  let pid = null;
  const setKnob = (dx, dy) => { knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`; };
  stick.addEventListener('pointerdown', (e) => { pid = e.pointerId; stick.setPointerCapture(pid); move(e); });
  stick.addEventListener('pointermove', (e) => { if (e.pointerId === pid) move(e); });
  const end = (e) => { if (e.pointerId === pid) { pid = null; touch.active = false; touch.x = touch.y = 0; setKnob(0, 0); } };
  stick.addEventListener('pointerup', end); stick.addEventListener('pointercancel', end);
  function move(e) {
    const r = stick.getBoundingClientRect();
    let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    const max = r.width / 2 - 8, d = Math.hypot(dx, dy);
    if (d > max) { dx = dx / d * max; dy = dy / d * max; }
    touch.active = true; touch.x = dx / max; touch.y = dy / max; setKnob(dx, dy);
  }
  const hold = (id, prop) => {
    const el = document.getElementById(id); if (!el) return;
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); touch[prop] = true; el.classList.add('on'); });
    const off = () => { touch[prop] = false; el.classList.remove('on'); };
    el.addEventListener('pointerup', off); el.addEventListener('pointerleave', off); el.addEventListener('pointercancel', off);
  };
  hold('btn-sprint', 'sprint');
  const crouchBtn = document.getElementById('btn-crouch');
  if (crouchBtn) crouchBtn.addEventListener('click', () => { touch.crouch = !touch.crouch; crouchBtn.classList.toggle('on', touch.crouch); });
}

// mouse: hold the left button and the turkey runs toward the pointer;
// DRAG with any button held to swing the camera (yaw + pitch), wheel zooms.
// main.js consumes camCtl's deltas once per frame and zeroes them.
const mouse = { held: false, x: 0, y: 0 };
export const camCtl = { yaw: 0, pitch: 0, zoom: 0, dragging: false };
export function bindMouse(canvas) {
  let dragId = null, lastX = 0, lastY = 0, downX = 0, downY = 0;
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / 170));
    mouse.y = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / 170));
    if (dragId === e.pointerId) {
      const dx = e.clientX - lastX, dy = e.clientY - lastY;
      lastX = e.clientX; lastY = e.clientY;
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 5) camCtl.dragging = true;
      if (camCtl.dragging) { camCtl.yaw -= dx * 0.0052; camCtl.pitch -= dy * 0.004; }
    }
  });
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button === 0) mouse.held = true;
    if (dragId === null) { dragId = e.pointerId; lastX = downX = e.clientX; lastY = downY = e.clientY; }
  });
  const endDrag = (e) => { if (e.pointerId === dragId) { dragId = null; camCtl.dragging = false; } };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  addEventListener('pointerup', (e) => { if (e.button === 0) mouse.held = false; });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); camCtl.zoom += Math.sign(e.deltaY); }, { passive: false });
}

// movement vector in screen space: x = right, y = down (mapped to world by camera yaw in main)
export function readInput() {
  let x = 0, y = 0;
  if (mouse.held && !camCtl.dragging) { x += mouse.x; y += mouse.y; }
  if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
  if (keys.has('KeyW') || keys.has('ArrowUp')) y -= 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) y += 1;
  if (touch.active) { x += touch.x; y += touch.y; }
  const d = Math.hypot(x, y);
  if (d > 1) { x /= d; y /= d; }
  return {
    x, y,
    sprint: keys.has('ShiftLeft') || keys.has('ShiftRight') || touch.sprint,
    crouch: keys.has('KeyC') || touch.crouch,
    camTurn: (keys.has('KeyE') ? 1 : 0) - (keys.has('KeyQ') ? 1 : 0),
  };
}
