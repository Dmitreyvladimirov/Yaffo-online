// Car-radio for the game: stations keep "broadcasting" by the clock, so coming back to one never restarts its first track.
// const radio = new Tuner({ base: 'radio/', lang: 'en', world: 'magic', audio: () => ({ ctx, out }) }); await radio.ready; radio.power(true) from a tap.
const css = `
#tuner{position:fixed;right:max(14px,env(safe-area-inset-right));top:74px;z-index:30;width:min(340px,calc(100vw - 28px));max-height:calc(100dvh - 90px);overflow:auto;background:var(--panel,#1f140df2);color:var(--bone,#fff1cf);border-radius:16px;padding:12px;font:600 16px/1.3 "Alegreya Sans",system-ui,sans-serif}
#tuner[hidden]{display:none}#tuner button{font:inherit;color:inherit;background:none;border:0;cursor:pointer;min-height:44px;border-radius:10px;text-align:start}
#tuner button:focus-visible,#tuner input:focus-visible,#tuner a:focus-visible{outline:2px solid var(--gold,#ffc766);outline-offset:1px}
#tuner .st{display:grid;grid-template-columns:14px 1fr;gap:10px;align-items:center;width:100%;padding:6px 10px}#tuner .st:hover{background:#ffffff14}#tuner .st i{width:12px;height:12px;border-radius:50%;border:2px solid var(--c)}
#tuner .st[aria-pressed=true]{background:#ffffff1f}#tuner .st[aria-pressed=true] i{background:var(--c)}#tuner small{display:block;font-weight:400;font-size:14px;opacity:.8}
#tuner .st:not([aria-pressed=true]) small{display:none}
#tuner .bar{display:flex;gap:8px;align-items:center;margin-top:8px;padding:0 10px}#tuner .bar button{padding:0 10px;background:#ffffff14}#tuner input{flex:1;min-width:0;height:44px;accent-color:var(--gold,#ffc766)}
#tuner .now{margin:8px 10px 4px;font-size:15px;min-height:2.6em}#tuner a{color:inherit}
#tunerSay{position:fixed;left:50%;top:78px;transform:translateX(-50%);z-index:29;pointer-events:none;opacity:0;transition:opacity .3s;background:var(--panel,#1f140de6);color:var(--bone,#fff1cf);border-radius:14px;padding:10px 18px;text-align:center;font:600 16px/1.3 "Alegreya Sans",system-ui,sans-serif;max-width:92vw}#tunerSay.on{opacity:1}#tunerSay b{display:block;font-size:21px}
#tv{position:fixed;right:max(14px,env(safe-area-inset-right));bottom:max(14px,env(safe-area-inset-bottom));z-index:28;background:#17100b;color:#fff1cf;border-radius:14px;padding:8px;width:min(496px,40vw);min-width:216px;font:600 15px/1.3 "Alegreya Sans",system-ui,sans-serif}#tv[hidden]{display:none}
#tv .scr{width:100%;aspect-ratio:16/9;min-height:200px;background:#000}#tv iframe{display:block;width:100%;height:100%;border:0}#tv .row{display:flex;gap:6px;align-items:center;padding-top:6px}#tv .row span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#tv button{min-width:44px;min-height:44px;font:inherit;color:inherit;background:#ffffff1c;border:0;border-radius:9px;cursor:pointer}
#tv .scr.mx{aspect-ratio:auto;height:120px;min-height:120px}
@media(max-width:700px){#tv{top:70px;bottom:auto;width:min(372px,calc(100vw - 28px))}}`;
const T = {
  en: {
    off: 'Street sounds only',
    offA: 'Radio is off',
    skip: 'Next song',
    vol: 'Volume',
    close: 'Close',
    by: 'by',
    src: 'source',
    tap: 'If it is silent, press play in the picture',
    live: 'live',
    liveBy: 'The station’s own broadcast',
    dead: 'No signal. Switched to ',
    dj: 'plays in the Mixcloud player',
  },
  ru: {
    off: 'Только звуки улицы',
    offA: 'Радио выключено',
    skip: 'Другая песня',
    vol: 'Громкость',
    close: 'Закрыть',
    by: '',
    src: 'источник',
    tap: 'Если тихо, нажми «играть» на самой картинке',
    live: 'прямой эфир',
    liveBy: 'Собственный эфир станции',
    dead: 'Нет сигнала. Включаю: ',
    dj: 'играет в плеере Mixcloud',
  },
};
const E = (t, a = {}, ...k) => {
  const e = document.createElement(t);
  for (const n in a)
    n.startsWith('on')
      ? e.addEventListener(n.slice(2), a[n])
      : n === 'text'
        ? (e.textContent = a[n])
        : e.setAttribute(n, a[n]);
  e.append(...k);
  return e;
};
const KEY = 'jaffa-radio-2';

export class Tuner {
  constructor({
    base = '',
    lang = 'en',
    world = 'real',
    audio = null,
    youtube = true,
    mixcloud = youtube,
    live = false,
    onchange = () => {},
  } = {}) {
    Object.assign(this, { base, world, audio, youtube, mixcloud, live, onchange });
    this.lang = T[lang] ? lang : 'en';
    this.t = T[this.lang];
    this.on = false;
    this.shift = {};
    this.volume = 0.7;
    let s = {};
    try {
      s = JSON.parse(localStorage.getItem(KEY)) || {};
    } catch {}
    if (s.volume >= 0 && s.volume <= 1) this.volume = s.volume;
    this.saved = s;
    this.id = s[world] || (world === 'magic' ? 'magic' : live ? 'mizrachit' : 'jaffa');
    document.head.append(E('style', { text: css }));
    this.say = E('div', { id: 'tunerSay', 'aria-live': 'polite' });
    document.body.append(this.say);
    const a = (this.el = new Audio());
    a.preload = 'none';
    a.addEventListener('ended', () => this.play());
    a.addEventListener('error', () => this.fail());
    a.addEventListener('timeupdate', () => {
      if (this.cur && a.currentTime > this.cur.len) this.play();
    });
    a.addEventListener('playing', () => (this.bad = 0));
    // real stations play through a plain element of their own: no WebAudio, so a station without CORS headers or Safari's handling of endless streams cannot silence them
    const l = (this.air1 = new Audio());
    l.preload = 'none';
    l.addEventListener('playing', () => clearTimeout(this.liveT));
    l.addEventListener('error', () => {
      if (l.getAttribute('src')) this.dead();
    });
    l.addEventListener('ended', () => this.dead());
    l.addEventListener('waiting', () => this.watch());
    document.addEventListener('visibilitychange', () => {
      if (!this.on) return;
      if (document.hidden) {
        this.el.pause();
        this.liveOff();
        this.yt?.pauseVideo?.();
        this.mx?.pause?.();
      } else if (this.id === 'ya') this.yt?.playVideo?.();
      else if (this.id === 'mix') this.mx?.play?.();
      else this.play();
    });
    this.ready = fetch(base + 'stations.json')
      .then((r) => (r.ok ? r.json() : Promise.reject(Error(r.status))))
      .then((d) => {
        this.d = d;
        this.st = d.stations.filter((s) => (s.id === 'ya' ? youtube : s.id === 'mix' ? mixcloud : !s.live || live));
        if (!this.st.some((s) => s.id === this.id)) this.id = this.id === 'off' ? 'off' : 'jaffa';
        if (this.id !== 'off') this.last = this.id;
        return true;
      });
  }
  station(id = this.id) {
    return this.st.find((s) => s.id === id);
  }
  save() {
    try {
      this.saved = { ...this.saved, volume: this.volume, [this.world]: this.on ? this.id : 'off' };
      localStorage.setItem(KEY, JSON.stringify(this.saved));
    } catch {}
  }
  // the day's running order: every station shuffles once a day, and the clock says what is on air now
  air(id) {
    const now = Date.now() / 1000,
      day = Math.floor(now / 86400),
      L = this.d.tracks.filter((t) => t.st === id);
    let h = [...(id + day)].reduce((a, c) => Math.imul(a ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
    for (let i = L.length - 1; i > 0; i--) {
      h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0;
      const j = h % (i + 1);
      [L[i], L[j]] = [L[j], L[i]];
    }
    // a station with "lead" tracks opens with them the first time it is tuned in, then runs by the clock as usual
    const lead = this.station(id).lead,
      all = L.reduce((a, t) => a + t.len, 0);
    if (lead) {
      L.sort((a, b) => (lead.indexOf(a.id) + 1 || 99) - (lead.indexOf(b.id) + 1 || 99));
      this.shift[id] ??= -(now % all);
    }
    let s = (((now + (this.shift[id] || 0)) % all) + all) % all;
    for (const t of L) {
      if (s < t.len - 1) return { t, at: s };
      s -= t.len;
      if (s < 0) s = 0;
    }
    return { t: L[0], at: 0 };
  }
  wire() {
    if (this.node || !this.audio) return;
    const { ctx, out } = this.audio() || {};
    if (!ctx) return;
    this.ctx = ctx;
    this.g = ctx.createGain();
    this.node = ctx.createMediaElementSource(this.el);
    this.node.connect(this.g).connect(out || ctx.destination);
  }
  level() {
    const v = this.volume ** 1.6;
    if (this.g) this.g.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05);
    else this.el.volume = v;
    this.air1.volume = v;
    this.mx?.setVolume?.(this.volume);
    this.yt?.setVolume?.(Math.round(this.volume * 100));
  }
  hiss() {
    if (!this.ctx) return;
    const C = this.ctx,
      n = (C.sampleRate * 0.35) | 0,
      b = C.createBuffer(1, n, C.sampleRate),
      d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.sin((i / n) * Math.PI);
    const s = C.createBufferSource(),
      f = C.createBiquadFilter(),
      v = C.createGain();
    s.buffer = b;
    f.type = 'bandpass';
    f.frequency.setValueAtTime(900, C.currentTime);
    f.frequency.linearRampToValueAtTime(3200, C.currentTime + 0.35);
    v.gain.value = 0.12 * this.volume;
    s.connect(f).connect(v).connect(this.g);
    s.start();
  }
  play() {
    if (!this.on || this.framed()) return;
    if (this.station().live) return this.liveOn();
    this.wire();
    this.level();
    const { t, at } = this.air(this.id),
      a = this.el,
      fresh = this.cur !== t;
    this.cur = t;
    if (fresh || !a.src) a.src = `${this.base}tracks/${t.id}.mp3`;
    const go = () => {
      if (at > 3 && Math.abs(a.currentTime - at) > 4 && a.seekable.length && a.seekable.end(0) > at)
        try {
          a.currentTime = at;
        } catch {}
    };
    a.readyState > 0 ? go() : a.addEventListener('loadedmetadata', go, { once: true });
    a.play()?.catch((e) => {
      if (e.name === 'NotAllowedError') this.blocked = true;
    });
    this.paint();
  }
  framed(id = this.id) {
    return id === 'ya' || id === 'mix';
  }
  // --- a real station: the player's browser connects straight to the station's public stream, nothing passes through our server and nothing is recorded
  liveOn() {
    const l = this.air1;
    this.level();
    l.src = this.station().live;
    this.watch();
    l.play()?.catch((e) => {
      if (e.name === 'NotAllowedError') {
        this.blocked = true;
        clearTimeout(this.liveT);
      }
    });
    this.paint();
  }
  liveOff() {
    clearTimeout(this.liveT);
    const l = this.air1;
    if (!l.getAttribute('src')) return;
    l.pause();
    l.removeAttribute('src');
    l.load();
  }
  watch() {
    clearTimeout(this.liveT);
    this.liveT = setTimeout(() => this.dead(), 12000);
  }
  dead() {
    if (!this.on || !this.station()?.live) return;
    this.set('jaffa');
    this.tell(this.t.dead + this.station().name[this.lang]);
  }
  fail() {
    if (!this.on || this.framed() || this.station().live || !this.el.getAttribute('src')) return;
    if ((this.bad = (this.bad || 0) + 1) > 4) return this.power(false);
    this.shift[this.id] = (this.shift[this.id] || 0) + this.cur.len;
    this.cur = null;
    setTimeout(() => this.play(), 400);
  }
  skip() {
    if (!this.on) return;
    if (this.framed()) return this.tvNext();
    if (this.station().live) return this.next();
    const { t, at } = this.air(this.id);
    this.shift[this.id] = (this.shift[this.id] || 0) + t.len - at + 0.1;
    this.play();
    this.tell();
  }
  set(id) {
    if (id === 'off') return this.power(false);
    const was = this.id;
    this.on = true;
    this.id = this.last = id;
    this.cur = null;
    this.wire();
    if (was !== id) this.hiss();
    this.liveOff();
    this.tvOff();
    if (this.framed()) {
      this.el.pause();
      this.id === 'ya' ? this.tv() : this.dj();
    } else {
      if (this.station().live) this.el.pause();
      this.play();
    }
    this.save();
    this.tell();
    this.paint();
    this.onchange(this);
  }
  power(on = !this.on) {
    if (on) return this.set(this.last || (this.world === 'magic' ? 'magic' : 'jaffa'));
    this.on = false;
    this.el.pause();
    this.liveOff();
    this.tvOff();
    this.save();
    this.tell();
    this.paint();
    this.onchange(this);
  }
  // first tap in the game: play unless the player had switched the radio off last time
  begin() {
    return this.ready.then(() => {
      if (this.id !== 'off') this.set(this.id);
    });
  }
  // N: next station, and after the last one silence
  next(d = 1) {
    const L = [...this.st.map((s) => s.id), 'off'],
      i = L.indexOf(this.on ? this.id : 'off');
    this.set(L[(i + d + L.length) % L.length]);
  }
  setVolume(v) {
    this.volume = Math.max(0, Math.min(1, v));
    this.level();
    this.save();
  }
  now() {
    if (!this.on) return null;
    if (this.id === 'ya') {
      const y = this.d.youtube[this.yi];
      return y && { t: y.t, by: y.by, src: 'https://www.youtube.com/watch?v=' + y.id, lic: 'YouTube' };
    }
    if (this.id === 'mix') {
      const m = this.d.mixcloud[this.mi];
      return m && { t: m.t, by: m.by, src: 'https://www.mixcloud.com' + m.key, lic: this.t.dj };
    }
    const s = this.station();
    if (s.live) return { t: this.t.live, by: s.by, src: s.site, lic: this.t.liveBy };
    return this.cur;
  }
  tell(msg) {
    const s = this.on && this.station(),
      n = this.now();
    this.say.replaceChildren(
      E('b', { text: msg || (s ? s.name[this.lang] : this.t.offA) }),
      !msg && n ? `${n.by}, ${n.t}` : '',
    );
    this.say.classList.add('on');
    clearTimeout(this.sayT);
    this.sayT = setTimeout(() => this.say.classList.remove('on'), 2600);
  }

  // --- the panel
  open(show = !this.p || this.p.hidden) {
    if (!this.p) {
      const v = E('input', {
        type: 'range',
        min: 0,
        max: 100,
        value: Math.round(this.volume * 100),
        'aria-label': this.t.vol,
        id: 'tunerVol',
        oninput: () => this.setVolume(v.value / 100),
      });
      this.b = {};
      const L = [
        ...this.st,
        { id: 'off', name: { [this.lang]: this.t.off }, about: { [this.lang]: '' }, color: '#aaa' },
      ];
      this.p = E(
        'div',
        { id: 'tuner', role: 'dialog', 'aria-label': 'Radio', hidden: '' },
        ...L.map(
          (s) =>
            (this.b[s.id] = E(
              'button',
              { class: 'st', type: 'button', style: `--c:${s.color}`, onclick: () => this.set(s.id) },
              E('i'),
              E('span', {}, s.name[this.lang], E('small', { text: s.about[this.lang] })),
            )),
        ),
        (this.w = E('div', { class: 'now' })),
        E(
          'div',
          { class: 'bar' },
          v,
          E('button', { type: 'button', text: this.t.skip, onclick: () => this.skip() }),
          E('button', { type: 'button', text: this.t.close, onclick: () => this.open(false) }),
        ),
      );
      // keys pressed inside the panel stay in the panel
      for (const k of ['keydown', 'keyup'])
        this.p.addEventListener(k, (e) => {
          if (e.key === 'Escape' && k === 'keydown') this.open(false);
          e.stopPropagation();
        });
      for (const k of ['pointerdown', 'wheel', 'touchstart'])
        this.p.addEventListener(k, (e) => e.stopPropagation(), { passive: true });
      document.body.append(this.p);
    }
    this.p.hidden = !show;
    if (show) {
      if (document.pointerLockElement) document.exitPointerLock();
      this.paint();
      this.b[this.on ? this.id : 'off']?.focus();
    }
  }
  paint() {
    if (!this.p) return;
    for (const k in this.b) this.b[k].setAttribute('aria-pressed', (this.on ? this.id : 'off') === k);
    const n = this.now();
    this.w.replaceChildren();
    if (!n) return;
    this.w.append(`${n.by}, ${n.t}${n.y ? ' (' + n.y + ')' : ''} `);
    if (n.lic)
      this.w.append(
        E(
          'small',
          {},
          n.lic,
          ...(n.src ? [', ', E('a', { href: n.src, target: '_blank', rel: 'noopener', text: this.t.src })] : []),
        ),
      );
  }

  // --- famous songs: the official YouTube player, in sight for as long as it plays. YouTube's rules: at least 200x200, nothing on top of it, no hidden or sound-only playback.
  frame() {
    if (this.box) return;
    this.scr = E('div', { class: 'scr' });
    this.mscr = E('div', { class: 'scr mx', hidden: '' });
    this.cap = E('span');
    this.box = E(
      'div',
      { id: 'tv' },
      this.scr,
      this.mscr,
      E(
        'div',
        { class: 'row' },
        this.cap,
        E('button', { type: 'button', text: '⏭', 'aria-label': this.t.skip, onclick: () => this.tvNext() }),
        E('button', { type: 'button', text: '✕', 'aria-label': this.t.close, onclick: () => this.power(false) }),
      ),
    );
    for (const k of ['pointerdown', 'wheel', 'touchstart'])
      this.box.addEventListener(k, (e) => e.stopPropagation(), { passive: true });
    document.body.append(this.box);
    this.yi = this.mi = 0;
  }
  show(yt) {
    this.frame();
    this.box.hidden = false;
    this.scr.style.display = yt ? '' : 'none';
    this.mscr.style.display = yt ? 'none' : '';
    this.mscr.hidden = false;
  }
  // DJ mixes: the official Mixcloud widget. Mixcloud's rules: whole widget in sight, its logo clickable, personal non-commercial site only.
  dj() {
    this.show(false);
    this.tvCap();
    clearTimeout(this.tvT);
    this.tvT = setTimeout(() => this.tvGone('mix'), 15000);
    const mine = (this.mt = {});
    const f = E('iframe', {
      src:
        'https://player-widget.mixcloud.com/widget/iframe/?hide_cover=1&autoplay=1&feed=' +
        encodeURIComponent(this.d.mixcloud[this.mi].key),
      allow: 'autoplay; encrypted-media',
      title: 'Mixcloud',
    });
    this.mscr.replaceChildren(f);
    const make = () => {
      if (this.mt !== mine) return;
      const w = Mixcloud.PlayerWidget(f);
      w.ready.then(() => {
        if (this.mt !== mine) return;
        clearTimeout(this.tvT);
        this.mx = w;
        w.setVolume?.(this.volume);
        w.play?.();
        w.events.ended.on(() => {
          if (this.mt === mine) this.tvNext();
        });
      });
    };
    if (window.Mixcloud?.PlayerWidget) return make();
    document.head.append(
      E('script', {
        src: 'https://widget.mixcloud.com/media/js/widgetApi.js',
        onload: make,
        onerror: () => this.tvGone('mix'),
      }),
    );
  }
  tv() {
    this.show(true);
    this.tvCap();
    this.tvBad = 0;
    clearTimeout(this.tvT);
    this.tvT = setTimeout(() => {
      if (!this.yt?.getPlayerState) this.tvGone();
    }, 9000);
    if (this.yt?.loadVideoById) return this.yt.loadVideoById(this.d.youtube[this.yi].id);
    const make = () => {
      if (this.yt || !this.on || this.id !== 'ya') return;
      const m = E('div');
      this.scr.replaceChildren(m);
      this.yt = new YT.Player(m, {
        width: '100%',
        height: '100%',
        host: 'https://www.youtube-nocookie.com',
        videoId: this.d.youtube[this.yi].id,
        playerVars: { autoplay: 1, playsinline: 1, rel: 0, origin: location.origin },
        events: {
          onReady: () => {
            this.level();
            if (this.on && this.id === 'ya') this.yt.playVideo();
          },
          onStateChange: (e) => {
            if (e.data === 1) this.tvBad = 0;
            if (e.data === 0) this.tvNext();
          },
          onError: () => {
            if (++this.tvBad > 4) this.tvGone();
            else this.tvNext();
          },
        },
      });
    };
    if (window.YT?.Player) return make();
    const old = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      old?.();
      make();
    };
    if (!this.asked) {
      this.asked = 1;
      const s = E('script', { src: 'https://www.youtube.com/iframe_api', onerror: () => this.tvGone() });
      document.head.append(s);
    }
  }
  tvCap() {
    const y = this.id === 'mix' ? this.d.mixcloud[this.mi] : this.d.youtube[this.yi];
    this.cap.textContent = `${y.by}, ${y.t}`;
    this.cap.title = this.t.tap;
    this.paint();
  }
  tvNext() {
    if (this.id === 'mix') {
      this.mi = (this.mi + 1) % this.d.mixcloud.length;
      this.dj();
      return this.tell();
    }
    this.yi = (this.yi + 1) % this.d.youtube.length;
    this.yt?.loadVideoById?.(this.d.youtube[this.yi].id);
    this.tvCap();
    this.tell();
  }
  tvOff() {
    clearTimeout(this.tvT);
    if (!this.box) return;
    this.yt?.stopVideo?.();
    this.mt = this.mx = null;
    this.mscr.replaceChildren();
    this.box.hidden = true;
  }
  tvGone(id = 'ya') {
    if (!this.on || this.id !== id) return;
    if (id === 'ya') this.asked = 0;
    this.set('jaffa');
    this.tell(this.t.dead + this.station().name[this.lang]);
  }
}
