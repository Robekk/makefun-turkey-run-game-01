// world.js — Harvest Moon Farm: ground, fences, buildings, corn, bushes,
// the Freedom Gate and the three golden Pardon Feathers.
// The yard is flat; stealth cover comes from bushes and the corn block.
import * as THREE from 'three';

export const ARENA = { x: 64, z: 46 };          // playable half-extents
export const GATE = { x: 0, z: -46, halfWidth: 4.5 };

const M = {
  grass: new THREE.MeshLambertMaterial({ color: 0x69a344 }),
  dirt: new THREE.MeshLambertMaterial({ color: 0xa9804f }),
  dirtDark: new THREE.MeshLambertMaterial({ color: 0x8a6538 }),
  fence: new THREE.MeshLambertMaterial({ color: 0x8a6a42 }),
  barnRed: new THREE.MeshLambertMaterial({ color: 0xa33327 }),
  roofDark: new THREE.MeshLambertMaterial({ color: 0x4c3a28 }),
  houseWall: new THREE.MeshLambertMaterial({ color: 0xf0e2c4 }),
  wood: new THREE.MeshLambertMaterial({ color: 0x7d5a33 }),
  trunk: new THREE.MeshLambertMaterial({ color: 0x6b4a2a }),
  leaf: new THREE.MeshLambertMaterial({ color: 0x3e7d2c }),
  leafDark: new THREE.MeshLambertMaterial({ color: 0x2f6121 }),
  corn: new THREE.MeshLambertMaterial({ color: 0x7fae3f }),
  cornDry: new THREE.MeshLambertMaterial({ color: 0xc9a83f }),
  hay: new THREE.MeshLambertMaterial({ color: 0xd9b95c }),
  pumpkin: new THREE.MeshLambertMaterial({ color: 0xe07b24 }),
  tractor: new THREE.MeshLambertMaterial({ color: 0x3f7d3a }),
  tyre: new THREE.MeshLambertMaterial({ color: 0x22201e }),
  gold: new THREE.MeshStandardMaterial({ color: 0xffc93c, emissive: 0xa86e00, emissiveIntensity: 0.9, metalness: 0.6, roughness: 0.3 }),
  gateGlow: new THREE.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: 0.35 }),
};

function box(w, h, d, mat, x, y, z, ry = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); m.rotation.y = ry; return m;
}
function cyl(rt, rb, h, mat, x, y, z, seg = 10) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  m.position.set(x, y, z); return m;
}
function sph(r, mat, x, y, z, sy = 1) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), mat);
  m.position.set(x, y, z); m.scale.y = sy; return m;
}

export function buildWorld(scene) {
  const g = new THREE.Group(); scene.add(g);
  const colliders = [];   // {x, z, r}
  const bushes = [];      // {x, z, r} hide zones
  const cornZones = [];   // {x0, x1, z0, z1} hide zones

  // --- ground ---
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(ARENA.x * 2 + 60, ARENA.z * 2 + 60), M.grass);
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.02; g.add(ground);
  // dirt yard patches
  const patches = [[0, -20, 30, 20], [-30, 10, 34, 22], [30, -8, 26, 18], [0, 26, 40, 16], [-46, -28, 20, 14]];
  for (const [x, z, w, d] of patches) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d), M.dirt);
    p.rotation.x = -Math.PI / 2; p.position.set(x, 0.0, z); g.add(p);
  }
  // dirt path: gate -> yard centre -> barn
  const path = new THREE.Mesh(new THREE.PlaneGeometry(6, ARENA.z), M.dirtDark);
  path.rotation.x = -Math.PI / 2; path.position.set(0, 0.01, -ARENA.z / 2 + 4); g.add(path);

  // --- fences (perimeter, gap at the gate) ---
  const fence = new THREE.Group();
  function fenceRun(x0, z0, x1, z1) {
    const len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(2, Math.round(len / 4));
    const ang = Math.atan2(z1 - z0, x1 - x0);
    for (let i = 0; i <= n; i++) {
      const t = i / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t;
      fence.add(box(0.28, 1.5, 0.28, M.fence, x, 0.75, z));
    }
    for (const ry of [0.5, 1.1]) {
      const rail = box(len, 0.16, 0.1, M.fence, (x0 + x1) / 2, ry, (z0 + z1) / 2);
      rail.rotation.y = -ang; fence.add(rail);
    }
  }
  fenceRun(-ARENA.x, -ARENA.z, -GATE.halfWidth - 1, -ARENA.z);
  fenceRun(GATE.halfWidth + 1, -ARENA.z, ARENA.x, -ARENA.z);
  fenceRun(-ARENA.x, ARENA.z, ARENA.x, ARENA.z);
  fenceRun(-ARENA.x, -ARENA.z, -ARENA.x, ARENA.z);
  fenceRun(ARENA.x, -ARENA.z, ARENA.x, ARENA.z);
  g.add(fence);

  // --- Freedom Gate ---
  const gateGroup = new THREE.Group();
  const postL = box(0.7, 4.6, 0.7, M.wood, -GATE.halfWidth - 0.6, 2.3, GATE.z);
  const postR = box(0.7, 4.6, 0.7, M.wood, GATE.halfWidth + 0.6, 2.3, GATE.z);
  const beam = box(GATE.halfWidth * 2 + 2.4, 0.6, 0.8, M.wood, 0, 4.7, GATE.z);
  gateGroup.add(postL, postR, beam);
  const doorGeo = new THREE.BoxGeometry(GATE.halfWidth, 3.6, 0.18);
  doorGeo.translate(GATE.halfWidth / 2, 0, 0);
  const doorL = new THREE.Mesh(doorGeo, M.barnRed);
  doorL.position.set(-GATE.halfWidth, 1.8, GATE.z);
  const doorR = new THREE.Mesh(doorGeo, M.barnRed);
  doorR.position.set(GATE.halfWidth, 1.8, GATE.z); doorR.rotation.y = Math.PI;
  gateGroup.add(doorL, doorR);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(GATE.halfWidth * 2, 4.2), M.gateGlow);
  glow.position.set(0, 2.1, GATE.z); glow.visible = false; gateGroup.add(glow);
  g.add(gateGroup);
  const gate = {
    openAmount: 0, unlocked: false,
    update(dt) {
      const target = this.unlocked ? 1 : 0;
      this.openAmount += (target - this.openAmount) * Math.min(1, dt * 1.6);
      doorL.rotation.y = -1.9 * this.openAmount;
      doorR.rotation.y = Math.PI + 1.9 * this.openAmount;
      glow.visible = this.unlocked;
      glow.material.opacity = 0.22 + 0.16 * Math.sin(performance.now() * 0.005) * this.openAmount;
    },
  };

  // --- barn (east) ---
  const barn = new THREE.Group(); barn.position.set(40, 0, -30); barn.rotation.y = -0.12;
  barn.add(box(15, 6, 10, M.barnRed, 0, 3, 0));
  const broof = box(16.5, 0.5, 7.5, M.roofDark, 0, 7.2, -2.2); broof.rotation.x = 0.62; barn.add(broof);
  const broof2 = box(16.5, 0.5, 7.5, M.roofDark, 0, 7.2, 2.2); broof2.rotation.x = -0.62; barn.add(broof2);
  barn.add(box(4.4, 4.4, 0.3, M.wood, 0, 2.2, 5.1));
  barn.add(box(3, 2.4, 0.2, M.houseWall, -4.5, 4.4, 5.05));
  g.add(barn); colliders.push({ x: 40, z: -30, r: 8.6 });

  // --- farmhouse (west) ---
  const house = new THREE.Group(); house.position.set(-44, 0, -30); house.rotation.y = 0.15;
  house.add(box(12, 5.4, 9, M.houseWall, 0, 2.7, 0));
  const hroof = box(13.6, 0.5, 6.6, M.roofDark, 0, 6.4, -1.9); hroof.rotation.x = 0.6; house.add(hroof);
  const hroof2 = box(13.6, 0.5, 6.6, M.roofDark, 0, 6.4, 1.9); hroof2.rotation.x = -0.6; house.add(hroof2);
  house.add(box(2.2, 3.4, 0.3, M.wood, 1.5, 1.7, 4.6));
  house.add(box(1.8, 1.8, 0.2, M.gateGlow, -3.4, 3.2, 4.55));
  g.add(house); colliders.push({ x: -44, z: -30, r: 7.6 });

  // --- tractor (mid-east) ---
  const tr = new THREE.Group(); tr.position.set(18, 0, 10); tr.rotation.y = 0.7;
  tr.add(box(3.4, 1.1, 1.7, M.tractor, 0, 1.0, 0));
  tr.add(box(1.7, 1.5, 1.6, M.tractor, -0.5, 2.2, 0));
  tr.add(box(1.9, 0.25, 1.8, M.roofDark, -0.5, 3.1, 0));
  const wgeo = new THREE.CylinderGeometry(0.95, 0.95, 0.5, 14);
  for (const [x, z, r] of [[-1.2, 1.0, 0.95], [-1.2, -1.0, 0.95], [1.25, 0.95, 0.6], [1.25, -0.95, 0.6]]) {
    const w = new THREE.Mesh(wgeo, M.tyre); w.scale.setScalar(r / 0.95);
    w.rotation.x = Math.PI / 2; w.position.set(x, r, z); tr.add(w);
  }
  g.add(tr); colliders.push({ x: 18, z: 10, r: 2.9 });

  // --- corn block (south-east): tall corn = visual cover ---
  const cornGeo = new THREE.ConeGeometry(0.55, 3.1, 6);
  const corn = new THREE.InstancedMesh(cornGeo, M.corn, 260);
  const dummy = new THREE.Object3D(); let ci = 0;
  for (let ix = 0; ix < 20; ix++) for (let iz = 0; iz < 13; iz++) {
    if (ci >= 260) break;
    const x = 32 + ix * 1.45 + (Math.sin(ix * 7.3 + iz * 3.1) * 0.3);
    const z = 20 + iz * 1.45 + (Math.cos(ix * 5.1 + iz * 9.7) * 0.3);
    dummy.position.set(x, 1.55, z);
    dummy.scale.setScalar(0.85 + ((ix * 13 + iz * 7) % 5) * 0.09);
    dummy.rotation.y = (ix + iz) * 0.7; dummy.updateMatrix();
    corn.setMatrixAt(ci++, dummy.matrix);
  }
  corn.count = ci; g.add(corn);
  cornZones.push({ x0: 30.5, x1: 61, z0: 18.5, z1: 39.5 });
  // dry corn accents at the block edge
  for (let i = 0; i < 8; i++) g.add(sph(0.5, M.cornDry, 31 + i * 3.6, 0.5, 17.6, 1.4));

  // --- hay bales ---
  for (const [x, z] of [[-14, -8], [-11.5, -10.5], [8, 30], [-30, 26], [52, -14], [-52, 6]]) {
    const h = cyl(1.5, 1.5, 1.6, M.hay, x, 1.5, z, 14); h.rotation.z = Math.PI / 2; h.rotation.y = x; g.add(h);
    colliders.push({ x, z, r: 1.9 });
  }

  // --- pumpkin patch (south-west) ---
  for (let i = 0; i < 14; i++) {
    const x = -52 + (i % 5) * 3.1, z = 28 + Math.floor(i / 5) * 3.0;
    g.add(sph(0.75 + (i % 3) * 0.16, M.pumpkin, x, 0.55, z, 0.8));
  }

  // --- trees around the edges ---
  const treeSpots = [[-58, -38], [-24, -40], [24, -40], [58, -36], [-58, 38], [58, 40], [-58, -6], [59, 12], [-20, 41], [14, 41]];
  for (const [x, z] of treeSpots) {
    const t = new THREE.Group(); t.position.set(x, 0, z);
    t.add(cyl(0.35, 0.5, 2.6, M.trunk, 0, 1.3, 0));
    t.add(sph(2.3, M.leaf, 0, 3.9, 0)); t.add(sph(1.7, M.leafDark, 1.2, 3.1, 0.5)); t.add(sph(1.5, M.leaf, -1.2, 3.2, -0.4));
    g.add(t); colliders.push({ x, z, r: 1.1 });
  }

  // --- bushes: the turkey's best friends ---
  const bushSpots = [[-6, -26], [12, -34], [-26, -14], [28, 2], [-38, 12], [-8, 14], [6, -2], [-20, 34],
                     [48, 6], [-48, -12], [22, 34], [-34, -34], [56, -26], [2, 38], [-56, 24], [36, 30]];
  for (const [x, z] of bushSpots) {
    const b = new THREE.Group(); b.position.set(x, 0, z);
    b.add(sph(1.5, M.leafDark, 0, 0.9, 0)); b.add(sph(1.1, M.leaf, 0.9, 0.7, 0.4)); b.add(sph(1.0, M.leafDark, -0.9, 0.65, -0.3));
    g.add(b); bushes.push({ x, z, r: 1.7 });
  }

  // --- the kitchen yard: brick oven (west, by the farmhouse) ---
  const hazards = [];
  const oven = new THREE.Group(); oven.position.set(-33, 0, -17); oven.rotation.y = 0.9;
  oven.add(box(4.6, 3.2, 3.6, new THREE.MeshLambertMaterial({ color: 0x7a4436 }), 0, 1.6, 0));
  oven.add(cyl(0.55, 0.7, 2.2, new THREE.MeshLambertMaterial({ color: 0x5f3428 }), -1.2, 4.2, -0.8, 10));
  oven.add(box(2.0, 1.9, 0.3, new THREE.MeshLambertMaterial({ color: 0x180c06 }), 0, 1.05, 1.85));
  const fire = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.5),
    new THREE.MeshBasicMaterial({ color: 0xff7a26 }));
  fire.position.set(0, 1.05, 2.02); oven.add(fire);
  const ovenLight = new THREE.PointLight(0xff8a3a, 30, 13, 1.8); ovenLight.position.set(0, 1.4, 2.6); oven.add(ovenLight);
  g.add(oven); colliders.push({ x: -33, z: -17, r: 2.0 });
  // supper table beside the oven: plates laid for a dinner the turkey declines
  const table = new THREE.Group(); table.position.set(-27.5, 0, -13); table.rotation.y = 0.4;
  table.add(box(3.4, 0.18, 1.6, M.wood, 0, 0.95, 0));
  for (const [lx, lz] of [[-1.4, -0.6], [1.4, -0.6], [-1.4, 0.6], [1.4, 0.6]]) table.add(box(0.16, 0.95, 0.16, M.wood, lx, 0.47, lz));
  for (let i = -1; i <= 1; i++) table.add(cyl(0.42, 0.42, 0.06, M.houseWall, i * 1.1, 1.07, 0, 14));
  g.add(table); colliders.push({ x: -27.5, z: -13, r: 1.8 });
  // the oven's danger ring: step inside the glow and you ARE dinner
  const ring = new THREE.Mesh(new THREE.RingGeometry(2.85, 3.1, 40),
    new THREE.MeshBasicMaterial({ color: 0xff4a1f, transparent: true, opacity: 0.55, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2; ring.position.set(-33, 0.04, -17); g.add(ring);
  hazards.push({ kind: 'oven', x: -33, z: -17, r: 3.1, ring, fire });

  // --- carving-knife chopping blocks: the knife slams on a cycle ---
  function knifeBlock(x, z, phase) {
    const grp = new THREE.Group(); grp.position.set(x, 0, z);
    grp.add(cyl(0.95, 1.05, 0.85, M.wood, 0, 0.42, 0, 14));
    grp.add(cyl(1.0, 1.0, 0.1, M.dirtDark, 0, 0.9, 0, 14));
    // gallows frame the knife swings from
    grp.add(box(0.22, 3.1, 0.22, M.wood, -1.25, 1.55, 0));
    grp.add(box(0.22, 3.1, 0.22, M.wood, 1.25, 1.55, 0));
    grp.add(box(2.9, 0.24, 0.3, M.wood, 0, 3.05, 0));
    const pivot = new THREE.Group(); pivot.position.set(0, 2.9, 0); grp.add(pivot);
    const blade = box(0.14, 1.7, 0.62, new THREE.MeshLambertMaterial({ color: 0xd7dde3 }), 0, -0.95, 0);
    pivot.add(blade);
    pivot.add(box(0.2, 0.55, 0.3, new THREE.MeshLambertMaterial({ color: 0x8a2f1d }), 0, 0.12, 0));
    const shadow = new THREE.Mesh(new THREE.CircleGeometry(1.55, 20),
      new THREE.MeshBasicMaterial({ color: 0x200800, transparent: true, opacity: 0.3 }));
    shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.03; grp.add(shadow);
    g.add(grp); colliders.push({ x, z, r: 1.05 });
    const h = { kind: 'knife', x, z, r: 1.85, pivot, shadow, phase, period: 3.4, justSlammed: false };
    hazards.push(h); return h;
  }
  knifeBlock(10, -4, 0);
  knifeBlock(-24, -8, 1.7);

  // --- golden Pardon Feathers ---
  function makeFeather(x, z, y) {
    const f = new THREE.Group(); f.position.set(x, y, z);
    const blade = new THREE.Mesh(new THREE.ConeGeometry(0.34, 1.5, 8), M.gold);
    blade.scale.z = 0.32; blade.position.y = 0.55; f.add(blade);
    const stem = cyl(0.045, 0.045, 1.1, M.gold, 0, -0.2, 0, 6); f.add(stem);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.05, 8, 28), M.gold);
    ring.rotation.x = Math.PI / 2; ring.position.y = -0.75; f.add(ring);
    g.add(f);
    return { x, z, y, group: f, taken: false };
  }
  const feathers = [
    makeFeather(33.5, -21.5, 1.6),   // barn yard
    makeFeather(18, 4.6, 1.6),       // by the tractor
    makeFeather(46, 29, 1.6),        // heart of the corn
  ];

  return {
    colliders, bushes, cornZones, feathers, gate, hazards,
    update(dt, t) {
      gate.update(dt);
      for (const f of feathers) {
        if (f.taken) continue;
        f.group.position.y = f.y + Math.sin(t * 2.2 + f.x) * 0.18;
        f.group.rotation.y = t * 1.4 + f.x;
      }
      for (const h of hazards) {
        if (h.kind === 'oven') {
          h.ring.material.opacity = 0.4 + 0.2 * Math.sin(t * 3.2);
          h.fire.material.color.setHSL(0.06 + Math.sin(t * 11) * 0.012, 1, 0.52 + Math.sin(t * 13.7) * 0.06);
        } else if (h.kind === 'knife') {
          // cycle: raise (0-1.4s) -> telegraph shake (1.4-2.2s) -> SLAM (2.2-2.35s) -> rest
          h.phase += dt;
          const ph = h.phase % h.period;
          h.justSlammed = false;
          let ang; // pivot rotation.x: -1.15 = raised high, 0.25 = slammed onto the block
          if (ph < 1.4) { const k = ph / 1.4; ang = 0.25 + (-1.15 - 0.25) * (1 - Math.pow(1 - k, 2)); }
          else if (ph < 2.2) ang = -1.15 + Math.sin(ph * 40) * 0.035;
          else if (ph < 2.35) { ang = -1.15 + (0.25 + 1.15) * ((ph - 2.2) / 0.15); if (h.prevPh < 2.2) h.justSlammed = true; }
          else ang = 0.25;
          h.prevPh = ph;
          h.pivot.rotation.x = ang;
          const heightN = (ang - 0.25) / (-1.15 - 0.25); // 1 raised, 0 slammed
          h.shadow.material.opacity = 0.12 + 0.3 * (1 - heightN);
          h.shadow.scale.setScalar(0.7 + 0.5 * (1 - heightN));
        }
      }
    },
  };
}

// patrol routes (waypoint loops) — farmer walks the yard, dog ranges wider
export const FARMER_ROUTE = [[-30, -18], [10, -26], [34, -14], [26, 12], [-2, 22], [-34, 8], [-38, -14]];
export const DOG_ROUTE = [[20, -34], [48, -6], [40, 22], [6, 34], [-24, 30], [-44, -2], [-16, -32]];
