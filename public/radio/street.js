// Sounds of the city: beds that fade with the place, single sounds from a point in space, and steps by surface.
// const city = new StreetSound({ ctx, out, base: 'radio/', world: 'magic' }); every frame: city.update(dt, { x, y, z, yaw, night, zones: { sea: .4, market: 0 }, moving, running, surface: 'Stone', people: crowd.a });
import { Talk } from './talk.js';
const WORLDS = {
  real: {
    day: { street: 0.8, park: 0.25 },
    night: { night: 0.8, street: 0.15 },
    now: [
      ['crow', 25, 60],
      ['parakeets', 30, 80],
      ['swifts', 25, 70],
      ['cat1', 60, 150],
    ],
    dark: [
      ['cat2', 40, 110],
      ['cat1', 60, 140],
    ],
    tone: 16000,
  },
  // no engines and no crowd from today: a muffled quarter, torches, chimes, owls
  magic: {
    day: { park: 0.5, torch: 0.2 },
    night: { night: 0.3, torch: 0.5 },
    now: [
      ['swifts', 25, 60],
      ['chimes', 30, 80],
      ['broom', 50, 120],
      ['cat1', 60, 140],
    ],
    dark: [
      ['owl', 20, 60],
      ['chimes', 25, 70],
      ['cat2', 45, 120],
    ],
    tone: 3200,
  },
};
export class StreetSound {
  constructor({ ctx, out, base = '', world = 'real' }) {
    Object.assign(this, { ctx, base, w: WORLDS[world] || WORLDS.real });
    const C = ctx;
    this.out = C.createGain();
    this.out.gain.value = 0.6;
    this.out.connect(out || C.destination);
    this.bedOut = C.createBiquadFilter();
    this.bedOut.type = 'lowpass';
    this.bedOut.frequency.value = this.w.tone;
    this.bedOut.connect(this.out);
    this.buf = {};
    this.beds = {};
    this.wait = {};
    this.walk = 0;
    this.n = 0;
    this.pos = { x: 0, y: 0, z: 0 };
    this.ready = fetch(base + 'sounds/sounds.json')
      .then((r) => r.json())
      .then((m) => (this.m = m));
  }
  load(n) {
    return (this.buf[n] ||= fetch(`${this.base}sounds/${n}.mp3`)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(Error(n))))
      .then((b) => this.ctx.decodeAudioData(b))
      .catch(() => null));
  }
  duck(on) {
    this.out.gain.setTargetAtTime(on ? 0.12 : 0.6, this.ctx.currentTime, 0.3);
  } // while a YouTube song plays
  bed(n, v) {
    let b = this.beds[n];
    if (!b) {
      if (v < 0.02) return;
      const g = this.ctx.createGain();
      g.gain.value = 0;
      g.connect(this.bedOut);
      b = this.beds[n] = { g, v: 0 };
      this.load(n).then((q) => {
        if (!q) return;
        const s = this.ctx.createBufferSource();
        s.buffer = q;
        s.loop = true;
        s.loopStart = 0.06;
        s.loopEnd = Math.min(q.duration, this.m.beds[n]) - 0.02;
        s.connect(g);
        s.start(0, Math.random() * s.loopEnd);
      });
    }
    if (Math.abs(b.v - v) > 0.01) {
      b.v = v;
      b.g.gain.setTargetAtTime(v, this.ctx.currentTime, 1.2);
    }
  }
  // one sound at a point; returns { move(x, y, z), stop() } so a tram can carry its own
  async at(n, x, y, z, v = 1, { near = 6, rate = 1 } = {}) {
    const q = await this.load(n);
    if (!q) return null;
    const C = this.ctx,
      s = C.createBufferSource(),
      g = C.createGain(),
      p = C.createPanner();
    s.buffer = q;
    s.playbackRate.value = rate;
    g.gain.value = v;
    Object.assign(p, { panningModel: 'equalpower', distanceModel: 'inverse', refDistance: near, rolloffFactor: 1.2 });
    const move = (x, y, z) => {
      if (p.positionX) {
        p.positionX.value = x;
        p.positionY.value = y;
        p.positionZ.value = z;
      } else p.setPosition(x, y, z);
    };
    move(x, y, z);
    s.connect(g).connect(p).connect(this.out);
    s.start();
    return {
      move,
      stop: () => {
        try {
          s.stop();
        } catch {}
      },
      node: s,
    };
  }
  async step(surface = 'Stone', loud = 0.5) {
    const n = 'step' + surface,
      k = this.m?.steps[n];
    if (!k) return;
    const q = await this.load(n);
    if (!q) return;
    const C = this.ctx,
      s = C.createBufferSource(),
      g = C.createGain();
    let i = (Math.random() * k.n) | 0;
    if (i === this.li) i = (i + 1) % k.n;
    this.li = i;
    s.buffer = q;
    s.playbackRate.value = 0.93 + Math.random() * 0.14;
    g.gain.value = loud * (0.8 + Math.random() * 0.3);
    s.connect(g).connect(this.out);
    s.start(0, i * k.len + 0.02, k.len - 0.03);
  }
  update(
    dt,
    {
      x = 0,
      y = 0,
      z = 0,
      yaw = 0,
      night = false,
      zones = {},
      moving = false,
      running = false,
      surface = 'Stone',
      people = null,
    },
  ) {
    if (!this.m) return;
    this.pos = { x, y, z };
    const L = this.ctx.listener,
      fx = -Math.sin(yaw),
      fz = -Math.cos(yaw);
    if (L.positionX) {
      L.positionX.value = x;
      L.positionY.value = y + 1.6;
      L.positionZ.value = z;
      L.forwardX.value = fx;
      L.forwardY.value = 0;
      L.forwardZ.value = fz;
    } else {
      L.setPosition(x, y + 1.6, z);
      L.setOrientation(fx, 0, fz, 0, 1, 0);
    }
    if (people)
      (this.talk ||= new Talk({ ctx: this.ctx, out: this.out, base: this.base })).update(dt, { x, z }, people);
    if ((this.acc = (this.acc || 0) + dt) > 0.25) {
      this.acc = 0;
      const want = { ...this.w[night ? 'night' : 'day'] },
        max = Math.max(0, ...Object.values(zones));
      for (const k in want) want[k] *= 1 - 0.6 * max;
      for (const k in zones) want[k] = Math.max(want[k] || 0, zones[k]);
      for (const k of new Set([...Object.keys(this.beds), ...Object.keys(want)]))
        if (this.m.beds[k]) this.bed(k, want[k] || 0);
    }
    for (const [n, a, b] of this.w[night ? 'dark' : 'now']) {
      if (this.wait[n] === undefined) this.wait[n] = a * Math.random() + 4;
      if ((this.wait[n] -= dt) < 0) {
        this.wait[n] = a + Math.random() * (b - a);
        const t = Math.random() * 6.283,
          r = 10 + Math.random() * 18;
        this.at(n, x + Math.cos(t) * r, y + (/crow|swift|parak|owl|gull/.test(n) ? 9 : 1), z + Math.sin(t) * r, 0.8, {
          near: 8,
          rate: 0.95 + Math.random() * 0.1,
        });
      }
    }
    if (moving) {
      this.walk += dt;
      if (this.walk > (running ? 0.31 : 0.5)) {
        this.walk = 0;
        this.step(surface, running ? 0.6 : 0.38);
      }
    } else this.walk = 0.4;
  }
}
