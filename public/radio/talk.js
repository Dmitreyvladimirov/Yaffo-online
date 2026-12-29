// Talk of passers-by: two people who stand together start talking when the player comes near.
// Shares are by seconds heard: Hebrew 40%, Arabic 40%, English 10%, Russian 10%. Real recorded voices, see CREDITS-sounds.md.
// people: objects with x and z (y is optional). p.cast names the figure; WHO says who it is, unknown figures may speak any language.
const SHARE = { he: 0.4, ar: 0.4, en: 0.1, ru: 0.1 },
  HEAR = 9,
  LOSE = 15,
  CLOSE = 2.4;
const f = 'f',
  m = 'm',
  AR = ['ar'],
  HE = ['he'],
  ANY = ['he', 'ar', 'en', 'ru'];
export const WHO = {
  // ordinary look
  hijab: [f, AR],
  abaya: [f, AR],
  tee: [m, ANY],
  jeansw: [f, ANY],
  summer: [f, ANY],
  shorts: [m, ANY],
  cargo: [m, ANY],
  runner: [m, ANY],
  jacket: [m, ANY],
  saba: [m, ANY],
  savta: [f, ANY],
  haredi: [m, HE],
  dati: [m, HE],
  datia: [f, HE],
  ethiop: [m, HE],
  ethiopw: [f, HE],
  // magical look
  thobe: [f, AR],
  abaya2: [f, AR],
  elder: [m, ANY],
  sous: [m, ANY],
  hasid: [m, HE],
  litvak: [m, HE],
  yemenite: [m, HE],
  haredit: [f, HE],
  settler: [f, ANY],
  ethiopian: [f, ANY],
  singer: [f, ANY],
  dj: [f, ANY],
  student: [f, ANY],
  player: [m, ANY],
  fisher: [m, ANY],
  lamper: [m, ANY],
  mage: [m, ANY],
  priest: [m, ANY],
};
const who = (o) => WHO[o.cast || o.p?.cast] || [o.sex, ANY],
  any = (a) => a[(Math.random() * a.length) | 0];
export class Talk {
  constructor({ ctx, out, base = '', max = 2 }) {
    Object.assign(this, {
      ctx,
      out,
      base,
      max,
      buf: {},
      on: [],
      memo: new WeakMap(),
      rest: new WeakMap(),
      heard: { he: 0, ar: 0, en: 0, ru: 0 },
      last: [],
      acc: 0,
    });
    fetch(base + 'speech/speech.json')
      .then((r) => r.json())
      .then((d) => (this.d = d))
      .catch(() => {});
  }
  load(n) {
    return (this.buf[n] ||= fetch(`${this.base}speech/${n}.mp3`)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(Error(n))))
      .then((b) => this.ctx.decodeAudioData(b))
      .catch(() => null));
  }
  // the language furthest behind its share, among those this pair may speak
  lang(a, b) {
    const A = who(a)[1],
      B = who(b)[1];
    let L = A.filter((l) => B.includes(l));
    if (!L.length) L = [...A, ...B];
    const sum = Object.values(this.heard).reduce((s, v) => s + v, 0) + 12;
    return L.reduce((x, l) => (SHARE[l] * sum - this.heard[l] > SHARE[x] * sum - this.heard[x] ? l : x));
  }
  // lines for a pair: [clip, who says it]
  script(l, a, b) {
    const C = this.d.clips,
      ga = who(a)[0],
      gb = who(b)[0],
      fit = (c, g) => !g || C[c][0] === g,
      fresh = (c) => !this.last.includes(c);
    if (l !== 'ar') {
      // a voice must fit the figure first, then the talk should be fresh; either person may open it
      let best = null,
        top = -99;
      for (const t of this.d.talks)
        if (t.l === l)
          for (const sw of [0, 1]) {
            const v =
              t.say.reduce((s, c, i) => s + (fit(c, (i + sw) % 2 ? gb : ga) ? 6 : 0), 0) / t.say.length -
              t.say.reduce((s, c) => s + (fresh(c) ? 0 : 2), 0) +
              Math.random();
            if (v > top) {
              top = v;
              best = t.say.map((c, i) => [c, (i + sw) % 2]);
            }
          }
      return best;
    }
    const S = any(Object.values(this.d.topics)),
      pick = (g, not) => {
        const w = S.filter((c) => C[c][1] !== not);
        for (const t of [(c) => fit(c, g) && fresh(c), (c) => fit(c, g), fresh, () => true]) {
          const q = w.filter(t);
          if (q.length) return any(q);
        }
      },
      x = pick(ga),
      y = pick(gb, C[x][1]),
      z = S.filter((c) => C[c][1] === C[x][1] && c !== x);
    return [[x, 0], [y, 1], ...(z.length && Math.random() < 0.5 ? [[any(z), 0]] : [])];
  }
  async begin(a, b) {
    let r = this.memo.get(a);
    if (!r || r.b !== b || Math.hypot(r.x - a.x, r.z - a.z) > 6) {
      if (Math.random() < 0.5) [a, b] = [b, a];
      r = { l: this.lang(a, b), b, x: a.x, z: a.z };
      this.memo.set(a, r);
      this.memo.set(b, { ...r, b: a, x: b.x, z: b.z });
    }
    const C = this.ctx,
      t = { a, b, l: r.l, g: C.createGain(), p: C.createPanner(), live: true };
    Object.assign(t.p, { panningModel: 'equalpower', distanceModel: 'inverse', refDistance: 1.8, rolloffFactor: 1.6 });
    t.g.gain.value = 1.5;
    t.g.connect(t.p).connect(this.out);
    this.on.push(t);
    const say = this.script(r.l, a, b);
    for (const [c, i] of say) {
      const q = await this.load(c);
      if (!t.live) break;
      if (!q) continue;
      t.who = i ? b : a;
      this.last = [c, ...this.last].slice(0, 24);
      this.place(t);
      const s = (t.s = C.createBufferSource());
      s.buffer = q;
      s.connect(t.g);
      this.heard[r.l] += q.duration;
      await new Promise((end) => {
        s.onended = end;
        s.start();
      });
      if (!t.live) break;
      await new Promise((k) => setTimeout(k, 250 + Math.random() * 600));
    }
    t.live = false;
    this.on = this.on.filter((q) => q !== t);
    this.rest.set(a, 3 + Math.random() * 6);
    this.rest.set(b, 3);
    setTimeout(() => t.p.disconnect(), 500);
  }
  place(t) {
    const o = t.who,
      y = (o.y ?? o.p?.m?.position.y ?? 0) + 1.6,
      p = t.p;
    if (p.positionX) {
      p.positionX.value = o.x;
      p.positionY.value = y;
      p.positionZ.value = o.z;
    } else p.setPosition(o.x, y, o.z);
  }
  stop(t) {
    t.live = false;
    t.g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.15);
    const s = t.s;
    setTimeout(() => {
      try {
        s?.stop();
      } catch {}
    }, 600);
  }
  update(dt, { x, z }, people) {
    if (!this.d || (this.acc += dt) < 0.3) return;
    const step = this.acc,
      far = (o) => Math.hypot(o.x - x, o.z - z);
    this.acc = 0;
    for (const t of this.on)
      if (t.live) {
        if (t.who) this.place(t);
        if (far(t.a) > LOSE || Math.hypot(t.a.x - t.b.x, t.a.z - t.b.z) > 4) this.stop(t);
      }
    const N = people.filter((o) => far(o) < HEAR).sort((p, q) => far(p) - far(q)),
      busy = new Set(this.on.flatMap((t) => [t.a, t.b]));
    for (const o of N) {
      const r = this.rest.get(o);
      if (r > 0) this.rest.set(o, r - step);
    }
    for (const a of N) {
      if (this.on.length >= this.max) return;
      if (busy.has(a) || this.rest.get(a) > 0) continue;
      const b = people
        .filter((q) => q !== a && !busy.has(q) && !(this.rest.get(q) > 0) && Math.hypot(q.x - a.x, q.z - a.z) < CLOSE)
        .sort((p, q) => Math.hypot(p.x - a.x, p.z - a.z) - Math.hypot(q.x - a.x, q.z - a.z))[0];
      if (!b) {
        a.near2 = null;
        continue;
      }
      // people who only pass each other do not start talking
      if (a.near2 !== b) {
        a.near2 = b;
        a.since = 0;
        continue;
      }
      if ((a.since += step) < 0.6) continue;
      busy.add(a);
      busy.add(b);
      this.begin(a, b);
    }
  }
}
