// The hero with the new body and the new motion. Same methods as Person (pose, sit, reach, m, b), so the game can use either.
// HERO below, or #hero=old and #hero=new in the address, chooses between them.
import * as THREE from 'three';
import { lib, folk, Person } from '../people.js';
import { std } from '../env.js';
import { loadClips } from './clips.js';
import { human } from './human.js';
import { Mover, Gait } from './gait.js';
import { WORLD } from '../skin.js';
import { Camera } from './things.js';
export const HERO = /hero=(old|new)/.exec(location.hash)?.[1] || 'new';
const EDGE =
  'vec3 pv=normalize(vFogW); float rim=pow(max(0.,1.-abs(dot((vec4(normal,0.)*viewMatrix).xyz,pv))),3.); totalEmissiveRadiance+=diffuseColor.rgb*uNight*uNight*vec3(.34,.24,.26); totalEmissiveRadiance+=diffuseColor.rgb*rim*uSunFog*(.12+.9*pow(max(dot(pv,uSunDir),0.),2.));';
const OWN = ['skin', 'eyes', 'lashes', 'brows', 'hair'],
  MAKE = (o, k) =>
    std(o, {
      key: 'hero' + k.replace('~', ''),
      emissive:
        k === 'skin' || k === 'eyes'
          ? EDGE.replace('diffuseColor.rgb*rim', 'diffuseColor.rgb*(1.-smoothstep(.2,.6,vIn))*rim')
          : EDGE,
    });
// scene; floor(x, z): height of the ground there. Falls back to the old hero when the files do not arrive
export async function makeHero(scene, floor) {
  if (HERO === 'old') return new Person(scene);
  try {
    const [C, H] = await Promise.all([
      loadClips('data/walk.json', lib.av.Male_Adult_01.rest),
      WORLD === 'magic'
        ? human('data/hero-magic', Object.fromEntries(OWN.map((k) => [k, { map: '../hero/' + k }])), MAKE)
        : human('data/hero', {}, MAKE),
    ]);
    return new Walker(scene, H, C, floor);
  } catch (e) {
    console.warn('new hero', e);
    return new Person(scene);
  }
}
// the dress of the other look on the same body, ready to be put on in the middle of the change
export async function wardrobe(me) {
  if (!me.own) return null;
  const to = WORLD === 'magic' ? 'hero' : 'hero-magic',
    H = await human('data/' + to, Object.fromEntries(OWN.map((k) => [k, { map: '../hero/' + k }])), MAKE),
    P = ['skin', 'top', 'boots'],
    sk = me.parts.skin.skeleton;
  for (const k of P) {
    const o = H.parts[k];
    o.bind(sk, new THREE.Matrix4());
    o.visible = false;
    me.m.add(o);
  }
  return {
    list: P.map((k) => H.parts[k]),
    on() {
      for (const k of P) {
        const was = me.parts[k];
        me.parts[k] = H.parts[k];
        me.parts[k].visible = true;
        was.visible = false;
      }
      if (me.cam) me.cam.m.visible = me.cam.s.visible = false;
    },
  };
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
    this.folk = null;
    this.seen = { yaw: 0, pitch: 0, k: 0 };
    if (WORLD !== 'magic') this.cam = new Camera(this);
    const o = new Person(new THREE.Scene());
    this.s = o.s;
    this.m.add(this.s);
    o.mx.uncacheRoot(o.m);
    folk.delete(o);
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
    this.notice(dt, s);
    this.gait.ik = !carried;
    this.gait.update(dt, s);
    this.cam?.update(dt);
    this.sat = false;
    this.s.visible = !air;
  }
  // a look at whoever passes close by; folk: the people of the crowd, [{ x, z, p }]
  notice(dt, s) {
    let best = 4.2,
      o = null;
    if (this.folk)
      for (const q of this.folk) {
        const dx = q.x - s.pos.x,
          dz = q.z - s.pos.z,
          d = Math.hypot(dx, dz);
        if (d > best || d < 0.5) continue;
        const a = Math.atan2(dx, dz) - s.yaw;
        if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 1.35) {
          best = d;
          o = q;
        }
      }
    const L = this.seen;
    if (o !== this.who) {
      this.who = o;
      this.since = 0;
    }
    this.since = (this.since || 0) + dt;
    const on = o && this.since < 3.2;
    if (on) {
      const a = Math.atan2(o.x - s.pos.x, o.z - s.pos.z),
        d = a - L.yaw;
      L.yaw = L.k < 0.02 ? a : L.yaw + Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, dt * 6);
    }
    L.k += ((on ? 0.8 : 0) - L.k) * Math.min(1, dt * 3.5);
    s.look = L.k > 0.01 ? L : null;
  }
  sit(seat) {
    Person.prototype.sit.call(this, seat);
    this.sat = true;
  }
  reach(...a) {
    Person.prototype.reach.apply(this, a);
  }
}
