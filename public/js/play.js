// Things to do between the great lanterns: sit down at a café table and drink, take something from a counter, light the
// beacons on the roofs, follow the pigeons, make friends with sixteen cats. One button does it all.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { SETS, cat, cup } from './wares.js';

const S = 45,
  DRINKS = [
    {
      k: 'run',
      c: '#c98b4a',
      n: ['cardamom coffee', 'кофе с кардамоном'],
      d: [
        'Your feet are ahead of your thoughts: you run twice as fast',
        'Ноги опережают мысли: ты бежишь вдвое быстрее',
      ],
    },
    {
      k: 'jump',
      c: '#cfe8ff',
      n: ['moon tea with sage', 'лунный чай с шалфеем'],
      d: ['You weigh next to nothing: jump right on to a roof', 'Ты почти ничего не весишь: прыгай прямо на крышу'],
    },
    {
      k: 'glow',
      c: '#ff5a6e',
      n: ['pomegranate fire', 'гранатовый огонь'],
      d: ['Street lamps light up as you walk past', 'Фонари зажигаются сами, когда ты идёшь мимо'],
    },
    {
      k: 'sight',
      c: '#59e0cf',
      n: ['far-sighted lemonade', 'дальновидный лимонад'],
      d: [
        'Follow the sparks: they lead to the nearest dark beacon',
        'Иди за искрами: они ведут к ближайшему тёмному маяку',
      ],
    },
    {
      k: 'fizz',
      c: '#ff9a3e',
      n: ['orange fizz', 'апельсиновая шипучка'],
      d: ['Hiccups. Very bright ones', 'Икота. Очень яркая'],
    },
  ],
  BY = Object.fromEntries(DRINKS.map((d) => [d.k, d]));
// from a counter: a companion for a while, a taste with an effect, or a change of looks
const PAL = {
  bakery: ['a pastry with wings', 'крылатую булку'],
  pets: ['a small dragon', 'дракончика'],
  books: ['a migrating book', 'перелётную книгу'],
  quill: ['a book of letters', 'книгу писем'],
  fish: ['a fish in a bubble', 'рыбу в пузыре'],
  gifts: ['a parcel with wings', 'крылатую посылку'],
  wood: ['a chair that follows you', 'стул, который ходит за тобой'],
};
const TASTE = {
  meat: ['run', 'a trained sausage', 'дрессированную сосиску'],
  soup: ['glow', 'fire soup', 'огненный суп'],
  fruit: ['jump', 'a weightless orange', 'невесомый апельсин'],
  sweets: ['fizz', 'a giggling lollipop', 'хихикающий леденец'],
  shoes: ['run', 'boots that know the way', 'сапоги, знающие дорогу'],
  carpet: ['jump', 'a test flight', 'пробный полёт'],
  bolt: ['glow', 'a jar of lightning', 'банку молний'],
  garage: ['run', 'a spare spring', 'запасную пружину'],
  potion: ['', 'a potion, any', 'зелье наугад'],
  tea: ['', 'whatever is pouring', 'что нальётся'],
};
const LOOK = {
  dress: ['cloak', 'a new cloak', 'новый плащ'],
  hair: ['hat', 'a new hat', 'новую шляпу'],
  art: ['trail', 'new sparks', 'новые искры'],
  gems: ['time', 'another hour', 'другой час'],
};
const PINK = ['#ff7a9c', '#ffb3c4', '#ffd6de'],
  V = () => new THREE.Vector3();
const flat = (a) => mergeGeometries(a.map((g) => (g.index ? g.toNonIndexed() : g)));
// one thing out of a set, moved to the origin together with the pivots it turns around
const alone = (a, s = 1) => {
  const g = flat(a);
  g.computeBoundingBox();
  const c = g.boundingBox.getCenter(V()),
    lo = g.boundingBox.min.y,
    m = g.attributes.mo;
  g.translate(-c.x, -lo, -c.z);
  for (let i = 0; i < m.count; i++)
    if (m.getX(i) > 0.5) m.setXYZW(i, m.getX(i), m.getY(i) - c.x, m.getZ(i) - lo, m.getW(i) - c.z);
  return g;
};

export class Play {
  constructor(o) {
    Object.assign(this, o);
    this.i = this.ru ? 1 : 0;
    this.on = {};
    this.rest = null;
    this.sip = 0;
    this.pal = null;
    this.met = new Set();
    this.a = V();
    this.b = V();
    this.q = new THREE.Quaternion();
    this.acc = 0;
    this.told = {};
    const m = this.wares.m,
      make = (g) => {
        const q = new THREE.InstancedMesh(g, m, 1);
        q.setMatrixAt(0, new THREE.Matrix4());
        q.frustumCulled = false;
        q.visible = false;
        this.scene.add(q);
        return q;
      };
    this.make = make;
    this.cup = make(flat(cup(0, 0, 0, '#f3e4c6', 0.5)));
    // cats of five coats, in one place each; they purr back
    const C = this.roofs.cats,
      coat = ['#2b2733', '#d98a3f', '#e9e2d6', '#8a8792', '#6b4a35'];
    coat.forEach((c, i) => {
      const L = C.filter((q) => q.c === i);
      if (!L.length) return;
      const q = new THREE.InstancedMesh(flat(cat(0, 0, 0, c, i * 0.2)), m, L.length),
        O = new THREE.Object3D();
      L.forEach((l, j) => {
        O.position.set(l.x, l.y, l.z);
        O.rotation.y = l.ry;
        O.scale.setScalar(1.45);
        O.updateMatrix();
        q.setMatrixAt(j, O.matrix);
      });
      q.castShadow = true;
      q.computeBoundingSphere();
      q.boundingSphere.radius += 2;
      this.scene.add(q);
    });
    this.T = this.ru
      ? {
          sit: 'Сесть за столик',
          drink: 'Выпить',
          take: 'Взять',
          bea: 'Зажечь маяк',
          loft: 'Выпустить голубей',
          cat: 'Погладить кошку',
          up: 'Чтобы встать, просто иди',
          beacon: 'Маяк',
          lamps: 'Фонари вокруг загорелись',
          fol: 'Голуби летят к ближайшему тёмному маяку. Лети за ними',
          free: 'Голуби на свободе',
          all: 'Горят все двенадцать маяков. Посмотри на небо',
          cats: 'Знакомых кошек',
          allc: 'Все кошки Яффо тебя знают',
          roof: 'На крышах двенадцать маяков, голубятни и кошки. Голуби знают, где темно',
          sec: 'с',
          gone: 'Спутник полетел домой',
          kitty: 'Кошка',
        }
      : {
          sit: 'Sit down at the table',
          drink: 'Drink',
          take: 'Take',
          bea: 'Light the beacon',
          loft: 'Let the pigeons out',
          cat: 'Pet the cat',
          up: 'Walk to stand up',
          beacon: 'Beacon',
          lamps: 'The lamps around it are lit',
          fol: 'The pigeons fly to the nearest dark beacon. Follow them',
          free: 'The pigeons are out',
          all: 'All twelve beacons are burning. Look at the sky',
          cats: 'Cats who know you',
          allc: 'Every cat in Jaffa knows you',
          roof: 'The roofs hold twelve beacons, pigeon lofts and cats. Pigeons know where it is dark',
          sec: 's',
          gone: 'Your companion flew home',
          kitty: 'Cat',
        };
  }
  get run() {
    return this.on.run > 0;
  }
  get jump() {
    return this.on.jump > 0;
  }
  // what is within reach: { t: text on the button, f: what it does }
  find(p) {
    const T = this.T,
      i = this.i;
    if (this.rest) return this.sip > 0 ? null : { t: `${T.drink}: ${this.next().n[i]}`, f: () => this.drink() };
    const s = this.roofs.near(p);
    if (s)
      return s.k === 'beacon'
        ? { t: T.bea, f: () => this.beacon(s) }
        : s.k === 'loft'
          ? { t: T.loft, f: () => this.loft(s) }
          : { t: T.cat, f: () => this.pet(s) };
    let b = null,
      d = 1.5;
    for (const [j, t] of this.G.tables.entries()) {
      if (Math.abs(t[1] - p.y) > 0.6) continue;
      const e = Math.hypot(t[0] - p.x, t[2] - p.z);
      if (e < d) {
        d = e;
        b = [j, t];
      }
    }
    if (b) return { t: T.sit, f: () => this.sit(b[0], b[1], p) };
    if (p.y > 0.7) return null;
    let w = null;
    d = 1.35;
    for (const q of this.wares.L) {
      if (q.k === 'table') continue;
      const e = Math.hypot(q.x + Math.sin(q.ry) * 0.3 - p.x, q.z + Math.cos(q.ry) * 0.3 - p.z);
      if (e < d) {
        d = e;
        w = q;
      }
    }
    if (!w || this.busy > 0) return null;
    const n = PAL[w.k] || TASTE[w.k]?.slice(1) || LOOK[w.k]?.slice(1);
    return n ? { t: `${T.take}: ${n[i]}`, f: () => this.take(w) } : null;
  }
  offer(p) {
    return this.find(p)?.t || '';
  }
  act(p) {
    const q = this.find(p);
    if (!q) return false;
    q.f();
    return true;
  }
  status() {
    let b = null;
    for (const k in this.on) if (this.on[k] > 0 && (!b || this.on[k] > this.on[b])) b = k;
    return b
      ? `${BY[b].n[this.i][0].toUpperCase() + BY[b].n[this.i].slice(1)} · ${Math.ceil(this.on[b])} ${this.T.sec}`
      : '';
  }

  /* ---------- the table ---------- */
  next() {
    const n = this.rest.n;
    return DRINKS[(this.rest.j + n) % DRINKS.length];
  }
  sit(j, t, p) {
    const [x, y, z, ry] = t,
      at = (s) => [x + Math.cos(ry) * 0.68 * s, z - Math.sin(ry) * 0.68 * s],
      s = [1, -1].sort(
        (a, b) => Math.hypot(at(a)[0] - p.x, at(a)[1] - p.z) - Math.hypot(at(b)[0] - p.x, at(b)[1] - p.z),
      )[0],
      [X, Z] = at(s);
    this.rest = { j, n: 0, x: X, z: Z, y, ry: Math.atan2(x - X, z - Z), tx: x, tz: z, s };
    this.sip = 0;
    this.hint(this.T.up, 3500);
    this.radio.sfx('lamp');
    return true;
  }
  // back on the feet beside the chair, on the side that is free
  stand(p) {
    const r = this.rest;
    if (!r) return;
    const a = r.ry + Math.PI;
    let best = null;
    for (const da of [0, 0.9, -0.9, 1.6, -1.6]) {
      const x = r.x + Math.sin(a + da) * 0.75,
        z = r.z + Math.cos(a + da) * 0.75,
        q = r.y > 2 ? this.G.roof(x, z)?.top + 0.02 : this.G.at(x, z) !== 2 ? r.y : NaN;
      if (Math.abs(q - r.y) < 0.3) {
        best = [x, z];
        break;
      }
    }
    best ||= [r.x, r.z];
    p.set(best[0], r.y + 0.02, best[1]);
    this.rest = null;
    this.sip = 0;
    this.cup.visible = false;
    this.hero.wand.visible = true;
  }
  drink() {
    this.sip = 3.4;
    this.d = this.next();
    this.rest.n++;
    this.radio.sfx('light');
  }
  pose(dt, p) {
    // called right after me.pose()
    const r = this.rest,
      me = this.me,
      L = [0.17, 0.64, 0.3];
    p.set(r.x, r.y, r.z);
    me.m.position.copy(p);
    me.m.rotation.set(0, r.ry, 0);
    me.sit(0.6);
    me.m.updateMatrixWorld(true);
    me.reach('L', L, [1, -0.2, -0.5], [-0.1, -0.25, 1], [0, -1, -0.2], 0.25);
    const e = (x) => {
      x = Math.max(0, Math.min(1, x));
      return x * x * (3 - 2 * x);
    };
    this.hero.wand.visible = false;
    let up = 0,
      out = 0;
    if (this.sip > 0) {
      const t = 3.4 - (this.sip -= dt);
      out = e(t / 0.5) * (1 - e((t - 3) / 0.4));
      up = e((t - 0.8) / 0.55) * (1 - e((t - 2.3) / 0.5));
      if (t > 2.1 && this.d) {
        this.give(this.d.k);
        this.d = null;
      }
    }
    const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k),
      at = mix(mix([-0.17, 0.64, 0.3], [-0.13, 0.9, 0.36], out), [-0.1, 1.13, 0.22], up),
      fin = mix(mix([0.1, -0.25, 1], [0.45, 0.15, 0.85], out), [0.62, 0.25, 0.5], up),
      palm = mix(mix([0, -1, -0.2], [0.9, 0, -0.4], out), [0.75, 0.1, -0.75], up);
    me.reach('R', at, [-1, -0.45, -0.3], fin, palm, 0.25 + 0.4 * out);
    const c = this.cup;
    c.visible = out > 0.02;
    if (c.visible) {
      const h = this.hero.B.ha;
      h.updateWorldMatrix(true, false);
      h.getWorldPosition(this.a);
      h.getWorldQuaternion(this.q);
      this.b.set(0.085, 0.05, 0).applyQuaternion(this.q);
      this.a.add(this.b);
      this.a.y -= 0.045;
      this.b.set(r.tx, r.y + 0.8, r.tz).lerp(this.a, Math.min(1, out * 1.02));
      c.position.copy(this.b);
      c.position.y += Math.sin(out * Math.PI) * 0.12;
      c.rotation.set(0, r.ry, 0);
      c.rotateX(-0.75 * up);
    }
  }

  /* ---------- effects ---------- */
  give(k) {
    if (!k) k = DRINKS[(Math.random() * DRINKS.length) | 0].k;
    const d = BY[k],
      p = this.pos;
    this.on = { [k]: S };
    this.toast(d.n[this.i][0].toUpperCase() + d.n[this.i].slice(1), '');
    this.hint(d.d[this.i], 5500);
    this.fx.burst(this.a.set(p.x, p.y + 1.1, p.z), 45, 2.6, [d.c, '#ffe2a6'], 1.3);
    this.radio.sfx('show');
  }
  take(w) {
    this.busy = 1.2;
    const n = LOOK[w.k];
    if (n) return n[0] === 'time' ? (this.cycle(), this.radio.sfx('show')) : this.wear(n[0]);
    if (TASTE[w.k]) return this.give(TASTE[w.k][0]);
    const parts = {
      bakery: (s) => s.slice(3, 6),
      pets: (s) => s.slice(0, -2),
      books: (s) => s.slice(0, 4),
      quill: (s) => s.slice(-4),
      fish: (s) => s.slice(-3),
      gifts: (s) => s.slice(0, 7),
      wood: (s) => s.slice(0, 9),
    };
    this.follow(w.k, () => this.geo(w.k), 90, [w.x, 1.5, w.z]);
    this.toast(
      PAL[w.k][this.i].replace(/^./, (c) => c.toUpperCase()),
      '',
    );
  }
  geo(k) {
    const s = SETS[k][1]();
    if (k === 'pets') return alone(dragonOnly(s));
    if (k === 'bakery') {
      const i = s.findIndex((g) => g.attributes.mo.getX(0) === 14);
      return alone(s.slice(i, i + 3));
    }
    if (k === 'books') return alone(s.slice(0, 4));
    if (k === 'quill') return alone(s.slice(-4));
    if (k === 'fish') return alone(still(s.slice(-3)));
    if (k === 'gifts') return alone(s.slice(0, 7));
    return alone(s.slice(0, 9));
  }
  follow(k, g, t, at) {
    if (this.pal) {
      this.scene.remove(this.pal.m);
      this.pal.m.geometry.dispose();
    }
    const m = this.make(g());
    m.visible = true;
    m.castShadow = true;
    m.position.set(...at);
    this.pal = { k, m, t, ry: 0, foot: k === 'wood' || k === 'cat', s: k === 'cat' ? 1.45 : k === 'wood' ? 1.3 : 1.35 };
    this.fx.burst(m.position, 40, 2.4, ['#ffe2a6', '#59e0cf'], 1.2);
    this.radio.sfx('light');
  }
  beacon(b) {
    this.roofs.light(b, this.lamps);
    this.count();
    this.radio.sfx('wake');
    const n = this.roofs.lit,
      N = this.roofs.beacons.length;
    this.toast(`${this.T.beacon} ${n} / ${N}`, this.T.lamps);
    if (n === N)
      setTimeout(() => {
        this.roofs.party();
        this.radio.sfx('wake');
        this.hint(this.T.all, 9000);
      }, 2600);
  }
  loft(l) {
    const to = this.roofs.free(l, this.pos);
    this.radio.sfx('fly');
    this.fx.burst(this.a.set(l.x, l.y + 1.4, l.z), 40, 3, ['#ffffff', '#ffe2a6'], 1.4, 0.12, 1);
    this.toast(this.T.free, '');
    if (to) this.hint(this.T.fol, 6500);
  }
  pet(c) {
    c.pet = 5;
    this.met.add(c.name[0]);
    this.fx.burst(this.a.set(c.x, c.y + 0.5, c.z), 26, 1.3, PINK, 1.6, 0.14, -0.4);
    this.radio.purr?.();
    const n = this.met.size,
      N = this.roofs.cats.length;
    this.toast(c.name[this.i], n === N ? this.T.allc : `${this.T.cats}: ${n} / ${N}`);
    if (n === N && !this.told.cats) {
      this.told.cats = 1;
      this.follow('cat', () => flat(cat(0, 0, 0, '#f3ead9', 0)), 1e9, [c.x, c.y, c.z]);
    }
  }

  update(dt, p, hidden) {
    this.busy = Math.max(0, (this.busy || 0) - dt);
    for (const k in this.on) this.on[k] = Math.max(0, this.on[k] - dt);
    this.roofs.update(dt, p);
    const O = this.on,
      fx = this.fx;
    this.acc += dt;
    if (!hidden && !this.rest && p.y > 2.6 && !this.told.roof && this.ground()) {
      this.told.roof = 1;
      this.hint(this.T.roof, 7000);
    }
    if (O.run > 0 && this.speed() > 3 && Math.random() < dt * 26)
      fx.one(
        p.x + (Math.random() - 0.5) * 0.3,
        p.y + 0.08,
        p.z + (Math.random() - 0.5) * 0.3,
        0,
        0.7,
        0,
        0.8,
        0.13,
        '#ffb14d',
        1,
      );
    if (O.jump > 0 && Math.random() < dt * 14)
      fx.one(
        p.x + (Math.random() - 0.5) * 0.8,
        p.y + Math.random() * 1.6,
        p.z + (Math.random() - 0.5) * 0.8,
        0,
        0.5,
        0,
        1.2,
        0.1,
        '#cfe8ff',
        -0.3,
      );
    if (O.glow > 0 && this.acc > 0.18) {
      const l = this.lamps.near(p, 15)[0];
      if (l) {
        this.lamps.light(l);
        this.radio.sfx('lamp');
        fx.burst(this.a.set(l.x, l.y, l.z), 12, 2.2, ['#ff5a6e', '#ffe2a6'], 0.9);
        this.count();
      }
    }
    if (O.fizz > 0 && (this.hic = (this.hic ?? 0.5) - dt) < 0) {
      this.hic = 1.6 + Math.random() * 1.8;
      fx.burst(this.a.set(p.x, p.y + 1.45, p.z), 60, 4.5, ['#ff9a3e', '#ffe27a', '#ff7a9c', '#59e0cf'], 1.3, 0.17, 1.5);
      this.radio.sweep(260, 620, 0.13, 0.14, 'triangle');
    }
    if (O.sight > 0 && this.acc > 0.05) {
      const b = this.roofs.next(p);
      if (b) {
        const x = b.x - p.x,
          y = b.y + 1 - p.y,
          z = b.z - p.z,
          l = Math.hypot(x, z) || 1,
          s = 1.5 + (this.sg = ((this.sg || 0) + 0.75) % 13);
        if (s < l + 1)
          fx.one(
            p.x + (x / l) * s,
            p.y + 1.3 + (l < 26 ? (y * s) / l : s * 0.12),
            p.z + (z / l) * s,
            (x / l) * 1.5,
            0.1,
            (z / l) * 1.5,
            0.9,
            0.2,
            '#59e0cf',
            0,
          );
      }
    }
    if (this.acc > 0.18) this.acc = 0;
    const c = this.pal;
    if (c) {
      c.t -= dt;
      c.m.visible = !hidden;
      const a = this.me.m.rotation.y,
        s = Math.sin(a),
        q = Math.cos(a),
        t = this.clock();
      if (c.t < 0) {
        c.m.position.y += dt * 6;
        c.m.position.x += dt * 3;
        if (c.t < -3) {
          this.scene.remove(c.m);
          c.m.geometry.dispose();
          this.pal = null;
          this.toast(this.T.gone, '');
        }
        return;
      }
      // on the left of the picture and a little ahead, so that it never flies between the player and the camera
      const w = this.yaw(),
        sw = Math.sin(w),
        cw = Math.cos(w);
      this.b.set(
        p.x - cw * 0.95 - sw * 0.45,
        p.y + (c.foot ? 0 : 1.2 + Math.sin(t * 1.9) * 0.08),
        p.z + sw * 0.95 - cw * 0.45,
      );
      const d = c.m.position.distanceTo(this.b);
      if (d > 25) c.m.position.copy(this.b);
      const k = 1 - Math.exp(-dt * (c.foot ? 3.5 : 4.5)),
        ox = c.m.position.x,
        oz = c.m.position.z;
      c.m.position.lerp(this.b, k);
      if (c.foot) c.m.position.y = this.b.y + Math.abs(Math.sin(t * 9)) * 0.12 * Math.min(1, d);
      const vx = c.m.position.x - ox,
        vz = c.m.position.z - oz,
        g = Math.hypot(vx, vz) > dt * 0.6 ? Math.atan2(vx, vz) : a;
      c.ry += Math.atan2(Math.sin(g - c.ry), Math.cos(g - c.ry)) * (1 - Math.exp(-dt * 6));
      c.m.rotation.y = c.ry - (['pets', 'fish'].includes(c.k) ? Math.PI / 2 : 0);
      c.m.scale.setScalar(c.s);
      c.m.visible = !hidden && c.m.position.distanceTo(this.cam.position) > 1.3;
    }
  }
}
// the dragon comes first in the set of the pet shop; its parts share one pivot
const dragonOnly = (s) => {
  const f = s[0].attributes.mo,
    k = [f.getY(0), f.getZ(0), f.getW(0)];
  return s.filter((g) => {
    const m = g.attributes.mo,
      P = g.attributes.position;
    let x = 0;
    for (let i = 0; i < P.count; i++) x += P.getX(i);
    return x / P.count < -0.15 && P.getY(0) > 1.12;
  });
};
// a fish that circles around its pivot would circle around the player's ear: let it sway instead
const still = (s) => {
  for (const g of s) {
    const m = g.attributes.mo,
      x = 0.3;
    for (let i = 0; i < m.count; i++) if (m.getX(i) === 4) m.setX(i, 14);
  }
  return s;
};
