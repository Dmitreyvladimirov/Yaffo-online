// The change itself, seen in the city the player still stands in: a wall of light runs from the strange lantern, and whoever it passes
// changes on the spot. The player gets the cloak, the hat and the small lantern (or loses them); passers-by who may wear one get a hat.
// Religious people keep their own dress and are only touched by the light. Then turn.js takes the picture and the other look loads.
import * as THREE from 'three';
import { patch } from './env.js';
import { wardrobe } from './walker/walker.js';

const HATS = [
    ['#6a2c4f', '#ffd27a'],
    ['#22405e', '#59e0cf'],
    ['#7a3a1f', '#ffe2a6'],
    ['#3f5a2c', '#ff8a2e'],
    ['#41256b', '#ffc861'],
  ],
  MAY = ['tee', 'summer', 'cargo', 'jeansw', 'jacket', 'runner', 'shorts'];
// who becomes whom: people of the same kind keep their place and their character
const TO = {
    hijab: 'thobe',
    haredi: 'litvak',
    abaya: 'abaya',
    dati: 'dati',
    saba: 'elder',
    datia: 'haredit',
    ethiop: 'sous',
    ethiopw: 'ethiopian',
    savta: 'settler',
    jeansw: 'singer',
    tee: 'fisher',
    jacket: 'lamper',
    cargo: 'dj',
    summer: 'student',
    runner: 'mage',
    shorts: 'player',
  },
  BACK = {
    ...Object.fromEntries(Object.entries(TO).map(([a, b]) => [b, a])),
    hasid: 'haredi',
    yemenite: 'saba',
    priest: 'jacket',
    abaya2: 'hijab',
  };
export const LAST = 2.9; // seconds from the touch to the picture
export class Change {
  constructor(o) {
    Object.assign(this, o);
    this.t = -1;
    this.gold = this.plain ? ['#ffb14d', '#ffe2a6', '#ff8a2e'] : ['#e8f6ff', '#9fd8ff', '#ffffff'];
    this.v = new THREE.Vector3();
  }
  // called while the player walks towards the lantern: everything heavy is ready before the touch
  warm() {
    if (this.hot) return;
    this.hot = true;
    const { scene, me } = this;
    const m = patch(
      new THREE.MeshBasicMaterial({
        color: this.plain ? '#ffb45a' : '#dff3ff',
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        fog: false,
      }),
      {
        key: 'changewall',
        uniforms: { uFade: (this.fade = { value: 0 }) },
        vHead: 'varying vec2 vQ;',
        vMain: 'vQ=uv;',
        fHead: 'varying vec2 vQ; uniform float uFade;',
        color:
          'float cy=max(0.,1.-vQ.y); float ln=.6+.4*sin(vQ.x*240.+uTime*3.)*sin(vQ.x*97.-uTime*2.); diffuseColor.a*=uFade*(cy*cy*.55*ln+cy*cy*cy*cy*cy*cy*.9);',
      },
    );
    m.defines = { USE_UV: '' };
    this.wall = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 9, 96, 1, true).translate(0, 4.5, 0), m);
    this.wall.position.set(this.at.x, 0.1, this.at.z);
    this.wall.frustumCulled = false;
    this.wall.visible = false;
    this.wall.renderOrder = 4;
    scene.add(this.wall);
    wardrobe(me)
      .then((w) => {
        if (!w) return;
        this.top = w;
        for (const o of w.list)
          for (const k of ['map', 'normalMap', 'bumpMap']) if (o.material[k]) this.renderer.initTexture(o.material[k]);
        this.compile?.(w.list);
      })
      .catch(() => {});
    if (!this.plain) return;
    import('./hero.js')
      .then(({ Hero, HAT, wearHat }) => {
        const h = (this.h = new Hero(scene, me));
        h.lan.scale.setScalar(0.001);
        h.ls = 1;
        this.show(0);
        this.wear = wearHat;
        this.hats = HATS.map((c) => HAT(...c));
        this.compile?.([h.cloak, h.collar, h.lan, h.hat, h.wand, this.wall]);
      })
      .catch(() => {});
  }
  show(k) {
    const h = this.h;
    if (!h) return;
    h.cloak.visible = h.collar.visible = k > 0.32;
    h.hat.visible = h.wand.visible = k > 0.5;
    h.lan.visible = k > 0.62;
  }
  start(end) {
    this.warm();
    this.end = end;
    this.t = 0;
    this.done = new Set();
    this.hk = 0;
    this.wall.visible = true;
  }
  // where the light has got to
  reach() {
    const u = Math.max(0, this.t - 0.25) / (LAST - 0.25);
    return 0.3 + 46 * u * u * (1.25 - 0.25 * u) + 5 * u;
  }
  update(dt, pos) {
    if (this.t < 0) return;
    this.t += dt;
    if (this.t > LAST && this.end) {
      const e = this.end;
      this.end = null;
      requestAnimationFrame(e);
    }
    const { fx, at, me } = this,
      r = this.reach(),
      t = this.t;
    this.wall.scale.set(r, 1, r);
    this.fade.value = Math.min(1, t * 3) * (1 - 0.35 * Math.min(1, t / LAST));
    for (let i = 0; i < 5; i++) {
      const a = Math.random() * 6.283;
      fx.one(
        at.x + Math.cos(a) * r,
        0.2 + Math.random() * 2.5,
        at.z + Math.sin(a) * r,
        Math.cos(a) * 1.5,
        1 + Math.random() * 2,
        Math.sin(a) * 1.5,
        0.9,
        0.13,
        this.gold[i % 3],
      );
    }
    // the player: sparks climb round the body, and the dress follows them from the shoulders up
    if (r > Math.hypot(pos.x - at.x, pos.z - at.z) - 0.4) {
      if (!this.hk) this.boom?.();
      const k = (this.hk = Math.min(1, this.hk + dt / 1.25));
      if (k < 1)
        for (let i = 0; i < 7; i++) {
          const a = t * 11 + i * 2.09,
            y = k * 2.1 + (i % 3) * 0.12,
            R = 0.55 - 0.12 * k;
          fx.one(
            pos.x + Math.cos(a) * R,
            pos.y + y,
            pos.z + Math.sin(a) * R,
            -Math.sin(a) * 1.2,
            0.5,
            Math.cos(a) * 1.2,
            0.75,
            0.15,
            this.gold[i % 3],
          );
        }
      if (k > 0.35 && this.top && !this.worn) {
        this.worn = true;
        {
          this.top.on();
          fx.burst(this.v.set(pos.x, pos.y + 1.2, pos.z), 40, 2.4, this.gold, 0.8);
        }
      }
      if (this.plain) {
        if (this.h) {
          const h = this.h,
            was = h.cloak.visible,
            hat = h.hat.visible;
          this.show(k);
          if (h.cloak.visible && !was) h.reset = true;
          if (h.hat.visible && !hat) fx.burst(this.v.set(pos.x, pos.y + 1.9, pos.z), 36, 2, this.gold, 0.8);
          const e = Math.min(1, Math.max(0, (k - 0.5) / 0.3)),
            s = e < 1 ? 1 + 2.7 * (e - 1) ** 3 + 1.7 * (e - 1) ** 2 : 1;
          h.hat.scale.setScalar(1.12 * Math.max(0.01, s));
          h.ls = Math.max(0.01, Math.min(1, (k - 0.62) / 0.3));
          h.lan.scale.setScalar(h.ls);
        }
      } else {
        const h = this.hero;
        h.hat.scale.setScalar(1.12 * Math.max(0.001, 1 - k * 2.6));
        if (k > 0.38) {
          h.cloak.material.visible = h.collar.material.visible = false;
          h.wand.visible = false;
        }
        h.ls = Math.max(0.001, 1 - k * 1.8);
        h.lan.scale.setScalar(h.ls);
      }
    }
    if (this.plain && this.h && this.hk > 0.3) {
      this.h.update(dt, true, false);
      const see = me.m.visible;
      if (!see) this.h.cloak.visible = this.h.collar.visible = false;
    }
    this.crowd.a.forEach((o, i) => {
      if (this.done.has(o) || o.x > 1e8 || Math.hypot(o.x - at.x, o.z - at.z) > r) return;
      this.done.add(o);
      const y = o.p.m.position.y;
      if (Math.hypot(o.x - pos.x, o.z - pos.z) > 45) return;
      fx.burst(this.v.set(o.x, y + 1.1, o.z), 34, 2.6, this.gold, 1.1);
      fx.burst(this.v.set(o.x, y + 1.75, o.z), 16, 1.4, this.gold, 0.8);
      if (this.plain) {
        if (this.wear && MAY.includes(o.p.cast)) {
          const h = this.wear(o.p, this.hats[i % 5]);
          h.position.x += 0.02;
        }
      } else if (o.p.comp) o.p.comp.visible = false;
    });
  }
  // the people around, for the same places in the other look
  folk(pos) {
    const map = this.plain ? TO : BACK,
      f = (v) => +v.toFixed(2);
    return this.crowd.a
      .filter((o) => o.x < 1e8)
      .map((o) => ({ o, d: Math.hypot(o.x - pos.x, o.z - pos.z) }))
      .filter((q) => q.d < 60)
      .sort((a, b) => a.d - b.d)
      .slice(0, 18)
      .map(({ o }) => [map[o.p.cast] || '', f(o.x), f(o.z), f(o.p.m.rotation.y), o.pair >= 0 ? 1 : 0]);
  }
}
// files of the other look, fetched quietly beforehand
let asked = 0;
export async function fetchOther(list) {
  if (asked++ || navigator.connection?.saveData) return;
  for (const u of list) {
    try {
      await (await fetch(u, { priority: 'low' })).arrayBuffer();
    } catch {
      return;
    }
  }
}
