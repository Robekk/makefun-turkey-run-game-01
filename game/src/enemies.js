// enemies.js — patrol / investigate / chase AI with vision cones and a
// per-enemy suspicion meter. The farmer is slow with long sight; Biscuit
// the dog is fast, short-sighted, but hears sprinting from far away.
import * as THREE from 'three';

function coneMesh(range, halfAngle) {
  const seg = 22, pts = [new THREE.Vector3(0, 0, 0)];
  for (let i = 0; i <= seg; i++) {
    const a = -halfAngle + (2 * halfAngle * i) / seg;
    pts.push(new THREE.Vector3(Math.sin(a) * range, 0, Math.cos(a) * range));
  }
  const idx = [];
  for (let i = 1; i <= seg; i++) idx.push(0, i, i + 1);
  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  geo.setIndex(idx); geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
    color: 0xffd94d, transparent: true, opacity: 0.13, depthWrite: false, side: THREE.DoubleSide,
  }));
  mesh.position.y = 0.06;
  return mesh;
}

const CONE_COLORS = { calm: 0xffd94d, wary: 0xff9a2a, chase: 0xff3b1f };

export class Enemy {
  constructor(actor, route, opts, colliders) {
    this.actor = actor; this.group = actor.group;
    this.route = route; this.wp = 0; this.pauseT = 0;
    this.colliders = colliders;
    Object.assign(this, opts); // patrolSpeed, chaseSpeed, range, halfAngle, smell, turnRate
    this.heading = 0; this.suspicion = 0;
    this.state = 'patrol'; this.stateT = 0;
    this.lastSeen = null; this.hearPos = null; this.loseT = 0;
    this.cone = coneMesh(opts.range, opts.halfAngle);
    this.group.add(this.cone);
    const p = route[0]; this.group.position.set(p[0], 0, p[1]);
  }

  // returns { visible, gain } for this frame
  perceive(dt, tk) {
    const p = this.group.position;
    const dx = tk.x - p.x, dz = tk.z - p.z;
    const dist = Math.hypot(dx, dz);
    let visible = false, gain = 0;
    if (dist < this.range) {
      const ang = Math.atan2(dx, dz);
      let diff = Math.abs(((ang - this.heading) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI);
      if (diff < this.halfAngle) {
        // bushes/corn hide a still or crouched turkey; a sprinting one rustles
        const hidden = tk.hidden && !(tk.sprinting && dist < 3.2) && dist > 2.1;
        if (!hidden) {
          visible = true;
          const near = 1 - dist / this.range;
          gain = (16 + 46 * near) * (tk.crouch ? 0.5 : 1) * (tk.sprinting ? 1.25 : 1);
        }
      }
    }
    // hearing: sprinting makes noise
    if (tk.sprinting && dist < this.smell) {
      gain += 11;
      this.hearPos = { x: tk.x, z: tk.z };
    }
    if (visible) {
      this.suspicion = Math.min(100, this.suspicion + gain * dt);
      this.lastSeen = { x: tk.x, z: tk.z }; this.loseT = 0;
    } else {
      this.suspicion = Math.max(0, this.suspicion - (this.state === 'chase' ? 6 : 15) * dt);
      if (gain > 0) this.suspicion = Math.min(99, this.suspicion + gain * dt * 0.6);
    }
    return { visible, dist };
  }

  steer(dt, tx, tz, speed) {
    const p = this.group.position;
    const dx = tx - p.x, dz = tz - p.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.15) return dist;
    const want = Math.atan2(dx, dz);
    let diff = ((want - this.heading) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI;
    const turn = THREE.MathUtils.clamp(diff, -this.turnRate * dt, this.turnRate * dt);
    this.heading += turn;
    const step = Math.min(dist, speed * dt * (Math.abs(diff) > 1.2 ? 0.35 : 1));
    p.x += Math.sin(this.heading) * step;
    p.z += Math.cos(this.heading) * step;
    for (const c of this.colliders) {
      const cx = p.x - c.x, cz = p.z - c.z, d = Math.hypot(cx, cz);
      if (d < c.r + 0.55 && d > 0.001) { p.x = c.x + (cx / d) * (c.r + 0.55); p.z = c.z + (cz / d) * (c.r + 0.55); }
    }
    p.x = THREE.MathUtils.clamp(p.x, -66, 66); p.z = THREE.MathUtils.clamp(p.z, -48, 48);
    this.group.rotation.y = this.heading;
    return dist;
  }

  faceToward(dt, tx, tz, rate = 2.2) {
    const p = this.group.position;
    const want = Math.atan2(tx - p.x, tz - p.z);
    let diff = ((want - this.heading) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI;
    this.heading += THREE.MathUtils.clamp(diff, -rate * dt, rate * dt);
    this.group.rotation.y = this.heading;
  }

  update(dt, tk, t) {
    const { visible, dist } = this.perceive(dt, tk);
    this.stateT += dt;
    let speedN = 0;
    const dp = this.patrolSpeed * (this.diffMul || 1);   // difficulty scaling (feathers collected)
    const dc = this.chaseSpeed * (this.diffMul || 1);

    if (this.suspicion >= 100 && this.state !== 'chase') { this.state = 'chase'; this.stateT = 0; this.loseT = 0; }
    if (this.state === 'chase' && !visible) this.loseT += dt; else if (visible) this.loseT = 0;

    switch (this.state) {
      case 'patrol': {
        if (this.suspicion > 38 && this.hearPos) { this.state = 'investigate'; this.stateT = 0; break; }
        if (this.suspicion > 25 && this.lastSeen) this.faceToward(dt, this.lastSeen.x, this.lastSeen.z);
        if (this.pauseT > 0) { this.pauseT -= dt; break; }
        const [wx, wz] = this.route[this.wp];
        const d = this.steer(dt, wx, wz, dp); speedN = 0.45;
        if (d < 0.8) { this.wp = (this.wp + 1) % this.route.length; this.pauseT = 0.7; }
        break;
      }
      case 'investigate': {
        const target = this.hearPos || this.lastSeen;
        if (!target || this.stateT > 6) { this.state = 'patrol'; this.suspicion = Math.min(this.suspicion, 30); break; }
        const d = this.steer(dt, target.x, target.z, dp * 1.5); speedN = 0.7;
        if (d < 1.2) { this.group.rotation.y = this.heading + Math.sin(this.stateT * 2.4) * 0.7; if (this.stateT > 2.6) { this.state = 'patrol'; this.suspicion = 25; } }
        break;
      }
      case 'chase': {
        const target = visible ? { x: tk.x, z: tk.z } : this.lastSeen;
        if (this.loseT > 3.2 || !target) {
          this.state = 'search'; this.stateT = 0; this.suspicion = 55; break;
        }
        this.steer(dt, target.x, target.z, dc); speedN = 1;
        break;
      }
      case 'search': {
        if (this.lastSeen) this.steer(dt, this.lastSeen.x, this.lastSeen.z, dp * 1.2);
        this.group.rotation.y = this.heading + Math.sin(this.stateT * 2.0) * 0.85;
        speedN = 0.3;
        if (this.stateT > 3.4) { this.state = 'patrol'; this.suspicion = 22; this.stateT = 0; }
        break;
      }
    }
    this.cone.material.color.setHex(this.state === 'chase' ? CONE_COLORS.chase : this.suspicion > 35 ? CONE_COLORS.wary : CONE_COLORS.calm);
    this.cone.material.opacity = this.state === 'chase' ? 0.22 : 0.12 + this.suspicion * 0.0008;
    this.actor.animate(t, speedN);
    return { state: this.state, dist, suspicion: this.suspicion };
  }
}

export const FARMER_OPTS = { patrolSpeed: 2.5, chaseSpeed: 7.3, range: 14, halfAngle: 0.62, smell: 6.5, turnRate: 2.6 };
export const DOG_OPTS = { patrolSpeed: 3.4, chaseSpeed: 9.4, range: 10.5, halfAngle: 0.78, smell: 11, turnRate: 3.8 };
