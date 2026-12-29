// A person of the magical crowd: the old bodies and sewn dress, moved by the same gait as the hero. Without the recordings it moves as before.
import * as THREE from 'three';
import { lib, Person } from '../people.js';
import { ready } from './clips.js';
import { Gait } from './gait.js';
const SETS = new Map(),
  sets = (C) => {
    if (!SETS.has(C)) {
      const F = { ...C, stroll: C.fstroll, walk: C.fwalk, idle: C.fidle };
      SETS.set(C, { m: [C, { ...C, idle: C.mtalk, look: C.mtalk }], f: [F, { ...F, idle: C.ftalk, look: C.ftalk }] });
    }
    return SETS.get(C);
  };
export class Strider extends Person {
  constructor(scene, id, slow) {
    super(scene, id, slow);
    this.near = true;
    this.wake();
  }
  // the recordings may arrive after the crowd was made
  wake() {
    const A = lib.av[this.name],
      base = lib.av.Male_Adult_01.rest,
      C = ready(base);
    if (!C) return false;
    this.set = sets(C)[A.fem ? 'f' : 'm'];
    this.st = {
      pos: new THREE.Vector3(),
      vel: new THREE.Vector3(),
      yaw: 0,
      vy: 0,
      ground: true,
      floor: () => this.st.pos.y,
    };
    this.mx.stopAllAction();
    this.gait = new Gait(
      { m: this.m, b: this.b, rest: A.rest, bones: lib.bones, k: A.rest[0][2] / base[0][2] },
      this.set[0],
    );
    return true;
  }
  pose(dt, v, air, talk) {
    if (!this.gait && !this.wake()) return super.pose(dt, v, air, talk);
    if (dt <= 0) return;
    const s = this.st,
      m = this.m,
      went = Math.hypot(m.position.x - s.pos.x, m.position.z - s.pos.z) / dt;
    s.pos.copy(m.position);
    s.yaw = m.rotation.y;
    s.vel.set(Math.sin(s.yaw) * v, 0, Math.cos(s.yaw) * v);
    // on a bicycle, in a tram or behind a counter the feet are not tied to places on the ground
    this.gait.C = this.set[talk ? 1 : 0];
    this.gait.ik = this.near && Math.abs(went - v) < 0.8;
    this.gait.update(dt, s);
    this.s.visible = !air;
  }
  after(far) {
    this.near = far < 30;
  }
}
