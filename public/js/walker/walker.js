// The hero with the new body and the new motion. Same methods as Person (pose, sit, reach, m, b), so the game can use either.
// HERO below, or #hero=old and #hero=new in the address, chooses between them.
import * as THREE from 'three';
import { lib, Person } from '../people.js';
import { std } from '../env.js';
import { loadClips } from './clips.js';
import { human } from './human.js';
import { Mover, Gait } from './gait.js';
import { WORLD } from '../skin.js';
export const HERO = /hero=(old|new)/.exec(location.hash)?.[1] || 'new';
const EDGE =
  'vec3 pv=normalize(vFogW); float rim=pow(max(0.,1.-abs(dot((vec4(normal,0.)*viewMatrix).xyz,pv))),3.); totalEmissiveRadiance+=diffuseColor.rgb*uNight*uNight*vec3(.34,.24,.26); totalEmissiveRadiance+=diffuseColor.rgb*rim*uSunFog*(.12+.9*pow(max(dot(pv,uSunDir),0.),2.));';
// scene; floor(x, z): height of the ground there. Falls back to the old hero when the files do not arrive
export async function makeHero(scene, floor) {
  if (HERO === 'old') return new Person(scene);
  try {
    const [C, H] = await Promise.all([
      loadClips('data/walk.json', lib.av.Male_Adult_01.rest),
      human('data/hero', { top: { map: WORLD === 'magic' ? 'top-magic' : 'top' } }, (o, k) =>
        std(o, { key: 'hero' + k.replace('~', ''), emissive: EDGE }),
      ),
    ]);
    return new Walker(scene, H, C, floor);
  } catch (e) {
    console.warn('new hero', e);
    return new Person(scene);
  }
}
export class Walker {
  constructor(scene, H, C, floor) {
    Object.assign(this, H);
    this.name = 'walker';
    Object.defineProperty(lib.av, 'walker', { value: { rest: H.rest }, enumerable: false, configurable: true });
    this.own = true;
    this.ground = floor;
    this.flat = false;
    scene.add(this.m);
    this.m.rotation.order = 'YXZ';
    this.m.material = { map: {} };
    this.st = {
      pos: this.m.position.clone(),
      vel: new THREE.Vector3(),
      yaw: 0,
      vy: 0,
      ground: true,
      skid: false,
      floor: (x, z) => (this.flat || this.sat ? this.st.pos.y : floor(x, z)),
    };
    this.mover = new Mover(this.st);
    this.gait = new Gait(this, C);
    this.was = this.m.position.clone();
    const o = new Person(new THREE.Scene());
    this.s = o.s;
    this.m.add(this.s);
    o.mx.uncacheRoot(o.m);
  }
  // speed and heading from the wish of the player: vel is changed, the heading goes to m.rotation.y
  steer(dt, vel, want, ground) {
    const s = this.st;
    s.vel.copy(vel);
    s.yaw = this.m.rotation.y;
    s.ground = ground;
    this.mover.steer(dt, want);
    vel.copy(s.vel);
    this.m.rotation.y = s.yaw;
  }
  // carried: the floor itself moves (tram), so feet are not tied to places in the world
  pose(dt, v, air, talk, carried) {
    const s = this.st,
      m = this.m;
    if (dt <= 0) return;
    const up = (m.position.y - s.pos.y) / dt;
    s.pos.copy(m.position);
    s.yaw = m.rotation.y;
    s.vel.set(Math.sin(s.yaw) * v, 0, Math.cos(s.yaw) * v);
    s.hit = 0;
    if (air) s.vy = up;
    else if (!s.ground) {
      s.hit = Math.min(8, Math.abs(s.vy));
      s.vy = 0;
    }
    s.ground = !air;
    if (v < 0.05) s.skid = false;
    this.gait.ik = !carried;
    this.gait.update(dt, s);
    this.sat = false;
    this.s.visible = !air;
  }
  sit(seat) {
    Person.prototype.sit.call(this, seat);
    this.sat = true;
  }
  reach(...a) {
    Person.prototype.reach.apply(this, a);
  }
}
