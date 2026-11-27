// actors.js — Reginald the turkey, the Farmer and Biscuit the dog,
// all built from primitives with procedural run/walk animation.
import * as THREE from 'three';

const mat = (c) => new THREE.MeshLambertMaterial({ color: c });
function box(w, h, d, m, x, y, z) { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); return o; }
function sph(r, m, x, y, z, sx = 1, sy = 1, sz = 1) { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); return o; }
function cyl(rt, rb, h, m, x, y, z, seg = 8) { const o = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m); o.position.set(x, y, z); return o; }
function cone(r, h, m, x, y, z, seg = 10) { const o = new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), m); o.position.set(x, y, z); return o; }

function blobShadow(r) {
  const s = new THREE.Mesh(new THREE.CircleGeometry(r, 18),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28 }));
  s.rotation.x = -Math.PI / 2; s.position.y = 0.03; return s;
}

// ---------------- TURKEY ----------------
export function buildTurkey() {
  const g = new THREE.Group();
  const bodyM = mat(0x8a6742), darkM = mat(0x5f4527), lightM = mat(0xb08c58);
  const body = new THREE.Group(); body.position.y = 0.78; g.add(body);
  body.add(sph(0.52, bodyM, 0, 0, 0.05, 1, 0.92, 1.25));                 // body
  body.add(sph(0.34, lightM, 0, -0.08, 0.42, 1, 0.9, 0.9));              // breast
  // tail fan
  const tail = new THREE.Group(); tail.position.set(0, 0.18, -0.55); body.add(tail);
  for (let i = -2; i <= 2; i++) {
    const f = box(0.3, 0.85, 0.07, i % 2 ? darkM : bodyM, i * 0.21, 0.34, 0);
    f.rotation.x = -0.5; f.rotation.z = i * 0.16; tail.add(f);
  }
  // neck + head
  const neck = cyl(0.09, 0.13, 0.5, mat(0x7a7f8c), 0, 0.34, 0.52); neck.rotation.x = 0.5; body.add(neck);
  const head = sph(0.21, mat(0x8b93a5), 0, 0.62, 0.68); body.add(head);
  const beak = cone(0.09, 0.3, mat(0xf0a51f), 0, 0.6, 0.92); beak.rotation.x = Math.PI / 2; body.add(beak);
  body.add(sph(0.09, mat(0xd63a2a), 0, 0.42, 0.78, 0.7, 1.3, 0.7));      // wattle
  body.add(sph(0.055, mat(0x14100c), 0.1, 0.68, 0.8));                  // eyes
  body.add(sph(0.055, mat(0x14100c), -0.1, 0.68, 0.8));
  // wings
  const wingGeo = new THREE.BoxGeometry(0.1, 0.5, 0.72);
  const wingL = new THREE.Mesh(wingGeo, darkM); wingL.position.set(0.5, 0.05, -0.02); body.add(wingL);
  const wingR = new THREE.Mesh(wingGeo, darkM); wingR.position.set(-0.5, 0.05, -0.02); body.add(wingR);
  // legs
  const legGeo = new THREE.CylinderGeometry(0.045, 0.045, 0.62, 6);
  const legL = new THREE.Mesh(legGeo, mat(0xf0a51f)); legL.position.set(0.18, -0.62, 0.05); body.add(legL);
  const legR = new THREE.Mesh(legGeo, mat(0xf0a51f)); legR.position.set(-0.18, -0.62, 0.05); body.add(legR);
  g.add(blobShadow(0.62));
  return {
    group: g,
    animate(t, speedN, crouch) {
      const run = Math.min(1, speedN);
      body.position.y = 0.78 + Math.abs(Math.sin(t * (6 + run * 8))) * 0.09 * run - (crouch ? 0.22 : 0);
      body.scale.y = crouch ? 0.8 : 1;
      const sw = Math.sin(t * (6 + run * 9)) * 0.65 * run;
      legL.rotation.x = sw; legR.rotation.x = -sw;
      legL.visible = legR.visible = !crouch;
      const flap = run > 0.75 ? Math.sin(t * 22) * 0.7 : Math.sin(t * 2.2) * 0.06;
      wingL.rotation.z = 0.15 + flap; wingR.rotation.z = -0.15 - flap;
      tail.rotation.x = -0.12 + Math.sin(t * 3.1) * 0.05 - run * 0.25;
      head.position.y = 0.62 + Math.sin(t * (6 + run * 9) * 2) * 0.02 * run;
    },
  };
}

// ---------------- FARMER ----------------
export function buildFarmer() {
  const g = new THREE.Group();
  const body = new THREE.Group(); g.add(body);
  const denim = mat(0x3a5a8c), plaid = mat(0xb03a2e), skin = mat(0xe8b98a), straw = mat(0xd9b95c);
  const legL = box(0.3, 1.0, 0.34, denim, 0.22, 0.5, 0); const legR = box(0.3, 1.0, 0.34, denim, -0.22, 0.5, 0);
  legL.geometry.translate(0, -0.5, 0); legL.position.y = 1.0;
  legR.geometry.translate(0, -0.5, 0); legR.position.y = 1.0;
  body.add(legL, legR);
  body.add(box(0.95, 1.05, 0.55, plaid, 0, 1.55, 0));                    // torso
  const armGeo = new THREE.BoxGeometry(0.24, 0.95, 0.28); armGeo.translate(0, -0.42, 0);
  const armL = new THREE.Mesh(armGeo, plaid); armL.position.set(0.62, 1.98, 0); body.add(armL);
  const armR = new THREE.Mesh(armGeo, plaid); armR.position.set(-0.62, 1.98, 0); body.add(armR);
  body.add(sph(0.3, skin, 0, 2.42, 0));                                  // head
  body.add(cyl(0.52, 0.52, 0.07, straw, 0, 2.58, 0, 14));                // hat brim
  body.add(cyl(0.3, 0.34, 0.3, straw, 0, 2.74, 0, 12));                  // hat top
  // pitchfork in right hand
  const fork = new THREE.Group(); fork.position.set(-0.66, 1.1, 0.15); fork.rotation.z = 0.25;
  fork.add(cyl(0.035, 0.035, 1.7, mat(0x7d5a33), 0, 0, 0, 6));
  for (let i = -1; i <= 1; i++) fork.add(box(0.05, 0.4, 0.05, mat(0xb9c0c7), i * 0.12, 1.0, 0));
  body.add(fork);
  g.add(blobShadow(0.55));
  return {
    group: g,
    animate(t, speedN) {
      const sw = Math.sin(t * 7) * 0.55 * Math.min(1, speedN + 0.15);
      legL.rotation.x = sw; legR.rotation.x = -sw;
      armL.rotation.x = -sw * 0.8; armR.rotation.x = sw * 0.8;
      body.position.y = Math.abs(Math.sin(t * 7)) * 0.05 * speedN;
    },
  };
}

// ---------------- DOG ----------------
export function buildDog() {
  const g = new THREE.Group();
  const body = new THREE.Group(); body.position.y = 0.62; g.add(body);
  const fur = mat(0xb0813f), furD = mat(0x8a6132);
  body.add(sph(0.42, fur, 0, 0, 0, 1, 0.82, 1.45));                      // body
  const headG = new THREE.Group(); headG.position.set(0, 0.22, 0.62); body.add(headG);
  headG.add(sph(0.27, fur, 0, 0, 0));
  headG.add(box(0.3, 0.22, 0.34, furD, 0, -0.06, 0.24));                 // snout
  headG.add(sph(0.07, mat(0x1c1512), 0, -0.02, 0.42));                  // nose
  const earGeo = new THREE.ConeGeometry(0.1, 0.3, 6);
  const eL = new THREE.Mesh(earGeo, furD); eL.position.set(0.16, 0.3, -0.02); headG.add(eL);
  const eR = new THREE.Mesh(earGeo, furD); eR.position.set(-0.16, 0.3, -0.02); headG.add(eR);
  body.add(cyl(0.3, 0.3, 0.1, mat(0xc22f1d), 0, 0.14, 0.48, 12)).children; // collar (approx)
  const tail = cyl(0.05, 0.03, 0.55, furD, 0, 0.16, -0.62, 6); tail.rotation.x = -0.8; body.add(tail);
  const legs = [];
  const legGeo = new THREE.CylinderGeometry(0.06, 0.05, 0.55, 6); legGeo.translate(0, -0.27, 0);
  for (const [x, z] of [[0.2, 0.35], [-0.2, 0.35], [0.2, -0.38], [-0.2, -0.38]]) {
    const l = new THREE.Mesh(legGeo, furD); l.position.set(x, -0.18, z); body.add(l); legs.push(l);
  }
  g.add(blobShadow(0.5));
  return {
    group: g,
    animate(t, speedN) {
      const f = 9 + speedN * 6, sw = Math.sin(t * f) * 0.6 * Math.min(1, speedN + 0.2);
      legs[0].rotation.x = sw; legs[3].rotation.x = sw;
      legs[1].rotation.x = -sw; legs[2].rotation.x = -sw;
      tail.rotation.z = Math.sin(t * 11) * 0.35;
      body.position.y = 0.62 + Math.abs(Math.sin(t * f)) * 0.04 * speedN;
      headG.rotation.x = Math.sin(t * 1.7) * 0.06;
    },
  };
}
