// The theme, "The Lamplighter's Waltz", is our own piece, computed by build/music/theme.py. If it cannot be loaded, a simple generated tune plays.
// The sounds of the spells are made here.
export class Radio {
  toggle() {
    if (!this.ctx) {
      this.start();
      return (this.on = true);
    }
    this.on = !this.on;
    this.mus.gain.linearRampToValueAtTime(this.on ? 0.5 : 0, this.ctx.currentTime + 0.4);
    return this.on;
  }
  start() {
    if (this.ctx) return;
    const C = (this.ctx = new (window.AudioContext || window.webkitAudioContext)());
    this.on = true;
    this.out = C.createGain();
    this.out.gain.value = 0.42;
    this.mus = C.createGain();
    this.mus.gain.value = 0.5;
    const comp = C.createDynamicsCompressor();
    this.mus.connect(this.out);
    this.out.connect(comp).connect(C.destination);
    // room: a short generated echo tail
    const n = C.sampleRate * 2.4,
      b = C.createBuffer(2, n, C.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2);
    }
    const rv = (this.rv = C.createConvolver());
    rv.buffer = b;
    const rg = C.createGain();
    rg.gain.value = 0.3;
    rv.connect(rg).connect(this.out);
    const nb = C.createBuffer(1, C.sampleRate, C.sampleRate),
      d = nb.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.nb = nb;
    this.t = C.currentTime + 0.3;
    this.n = 0;
    const own = () =>
      setInterval(() => {
        if (document.hidden) return void (this.t = C.currentTime + 0.1);
        while (this.t < C.currentTime + 0.3) {
          if (this.on) this.step(this.n, this.t);
          this.n++;
          this.t += 60 / 84 / 2;
        }
      }, 80);
    this.ready = fetch('music/lamplighter.mp3')
      .then((q) => (q.ok ? q.arrayBuffer() : Promise.reject(Error(q.status))))
      .then((q) => C.decodeAudioData(q))
      .then((q) => {
        const s = (this.src = C.createBufferSource()),
          v = C.createGain();
        v.gain.setValueAtTime(0, C.currentTime);
        v.gain.linearRampToValueAtTime(1.7, C.currentTime + 1.5);
        s.buffer = q;
        s.loop = true;
        s.loopEnd = Math.min(205.7143, q.duration);
        s.connect(v).connect(this.mus);
        s.start();
        return true;
      })
      .catch((e) => {
        console.warn('music', e);
        this.t = C.currentTime + 0.1;
        own();
        return false;
      });
    document.addEventListener('visibilitychange', () => (document.hidden ? C.suspend() : C.resume()));
  }
  pluck(m, t, l, g, to = this.mus) {
    const C = this.ctx,
      f = 440 * 2 ** ((m - 69) / 12),
      v = C.createGain(),
      q = C.createBiquadFilter();
    q.type = 'lowpass';
    q.frequency.setValueAtTime(f * 7, t);
    q.frequency.exponentialRampToValueAtTime(f * 1.5, t + l * 0.6);
    v.gain.setValueAtTime(0, t);
    v.gain.linearRampToValueAtTime(g, t + 0.006);
    v.gain.exponentialRampToValueAtTime(0.0006, t + l);
    for (const [k, e] of [
      [1, 'sawtooth'],
      [1.003, 'triangle'],
      [2.002, 'triangle'],
    ]) {
      const o = C.createOscillator();
      o.type = e;
      o.frequency.value = f * k;
      o.connect(q);
      o.start(t);
      o.stop(t + l + 0.05);
    }
    q.connect(v);
    v.connect(to);
    v.connect(this.rv);
  }
  pad(m, t, l, g) {
    const C = this.ctx,
      v = C.createGain(),
      q = C.createBiquadFilter();
    q.type = 'lowpass';
    q.frequency.value = 620;
    v.gain.setValueAtTime(0, t);
    v.gain.linearRampToValueAtTime(g, t + l * 0.4);
    v.gain.linearRampToValueAtTime(0, t + l);
    for (const e of [-0.07, 0.07]) {
      const o = C.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = 440 * 2 ** ((m + e - 69) / 12);
      o.connect(q);
      o.start(t);
      o.stop(t + l);
    }
    q.connect(v).connect(this.mus);
    v.connect(this.rv);
  }
  step(n, t) {
    // D hijaz: d, e flat, f sharp, g, a, b flat, c
    const S = [50, 51, 54, 55, 57, 58, 60, 62, 63, 66, 67, 69],
      TUNE = [
        [4, , 3, 2, , 3, 4, , 5, 4, 3, 2, 1, , 0, ,],
        [0, , 2, 3, 4, , 6, 5, 4, , 3, 4, 2, , , ,],
        [7, , 6, 5, 4, , 5, 4, 3, , 2, 3, 1, , 0, ,],
        [2, 3, 4, , 5, 4, 3, 2, 1, , 2, 1, 0, , , ,],
      ],
      bar = n >> 4,
      s = n % 16,
      p = TUNE[[0, 1, 0, 2, 3, 1, 2, 3][bar % 8]][s];
    if (s === 0)
      for (const m of [
        [38, 45, 50],
        [38, 46, 51],
        [43, 50, 55],
        [38, 45, 54],
      ][bar % 4])
        this.pad(m, t, 6.2, 0.035);
    if (s % 8 === 0) this.pluck(38, t, 1.8, 0.16);
    if (s % 8 === 5) this.pluck(45, t, 1, 0.08);
    if (p !== undefined && bar % 9 !== 8) {
      this.pluck(S[p] + 12, t + Math.random() * 0.012, 1.5, 0.1);
      if (s % 4 === 2) this.pluck(S[p] + 12, t + 0.12, 0.6, 0.04);
    }
    if ([0, 6, 10].includes(s)) this.hit(t, 0.16, s ? 0.05 : 0.11, s ? 900 : 180, this.mus);
  }
  hit(t, l, g, f, to = this.out) {
    const C = this.ctx,
      s = C.createBufferSource(),
      v = C.createGain(),
      q = C.createBiquadFilter();
    s.buffer = this.nb;
    q.type = 'bandpass';
    q.frequency.value = f;
    q.Q.value = 1.2;
    v.gain.setValueAtTime(g, t);
    v.gain.exponentialRampToValueAtTime(0.001, t + l);
    s.connect(q).connect(v).connect(to);
    s.start(t);
    s.stop(t + l);
  }
  sweep(a, b, l, g, type = 'sine') {
    const C = this.ctx;
    if (!C) return;
    const t = C.currentTime,
      o = C.createOscillator(),
      v = C.createGain();
    o.type = type;
    o.frequency.setValueAtTime(a, t);
    o.frequency.exponentialRampToValueAtTime(b, t + l);
    v.gain.setValueAtTime(0, t);
    v.gain.linearRampToValueAtTime(g, t + 0.02);
    v.gain.exponentialRampToValueAtTime(0.0008, t + l);
    o.connect(v);
    v.connect(this.out);
    v.connect(this.rv);
    o.start(t);
    o.stop(t + l + 0.02);
  }
  sfx(k) {
    const C = this.ctx;
    if (!C) return;
    const t = C.currentTime;
    if (k === 'light') {
      this.sweep(420, 1500, 0.22, 0.12, 'triangle');
      this.hit(t, 0.25, 0.16, 3200);
    }
    if (k === 'lift') {
      this.sweep(110, 330, 0.7, 0.2);
      this.hit(t, 0.6, 0.08, 500);
    }
    if (k === 'show') {
      this.sweep(1200, 300, 1.1, 0.12);
      this.hit(t, 1, 0.1, 2200);
    }
    if (k === 'lamp') this.pluck([74, 75, 78, 79, 81, 82][(Math.random() * 6) | 0], t, 1.1, 0.09, this.out);
    if (k === 'moth') {
      this.sweep(900, 90, 0.3, 0.16, 'sawtooth');
      this.hit(t, 0.3, 0.3, 1500);
    }
    if (k === 'fly') {
      this.hit(t, 0.9, 0.25, 420);
      this.sweep(180, 420, 0.6, 0.08);
    }
    if (k === 'dark') {
      this.sweep(300, 38, 2.6, 0.3, 'triangle');
      this.hit(t, 2.2, 0.2, 240);
    }
    if (k === 'wake') [62, 66, 69, 74, 78, 81, 86].forEach((m, i) => this.pluck(m, t + i * 0.09, 2.6, 0.13, this.out));
  }
  purr() {
    const C = this.ctx;
    if (!C) return;
    const t = C.currentTime;
    for (let i = 0; i < 60; i++) {
      const k = i % 30,
        a = Math.sin((k / 30) * Math.PI);
      this.hit(t + i * 0.042, 0.035, 0.5 * a, i < 30 ? 95 : 78);
    }
  }
  chime() {
    this.sfx('lamp');
  }
}
