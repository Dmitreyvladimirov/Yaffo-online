// The reporter's camera. P raises it, the game looks at what really is in the frame, and the paper writes itself.
// Shared by both looks: everything that differs comes through o.skin. Needs from the core only positions, never the insides of the hero or of the camera.
// Nothing leaves the browser: no server, no upload. The name is drawn on the player's own picture and kept in this browser.
import * as THREE from 'three';

const W = 1080,
  H = 1280,
  PW = 1200,
  PH = 900,
  S = '"Yeseva One",Georgia,serif',
  B = '"Alegreya",Georgia,serif',
  INK = '#22150c',
  KEY = 'jaffa-press';
const L = (en, ru) => [en, ru];
const UI = {
  cam: L('Camera', 'Камера'),
  walk: L('Walk', 'Прогулка'),
  over: L('You have seen it all. Now take a picture for a friend', 'Всё увидено. Теперь сделай снимок для друга'),
  free: L('Any picture will do', 'Подойдёт любой кадр'),
  mine: L('Your front page', 'Твоя первая полоса'),
  shoot: L('Take the picture', 'Снять'),
  lens: L('Lens', 'Объектив'),
  back: L('Put away', 'Убрать'),
  tip: L(
    'You turn to the lens by yourself. Look around to frame the shot',
    'К объективу ты повернёшься сам собой. Веди взгляд, чтобы выбрать кадр',
  ),
  save: L('Save', 'Сохранить'),
  copy: L('Copy', 'Копировать'),
  share: L('Share', 'Поделиться'),
  again: L('Back to the street', 'Обратно на улицу'),
  name: L('Your name in the headline', 'Твоё имя в заголовке'),
  who: L('Our reporter', 'Наш репортёр'),
  whoM: L('Lamplighter', 'Фонарщик'),
  dark: L('Dark here. A lamp nearby would help the picture', 'Темновато. Фонарь рядом сделает снимок лучше'),
  copied: L('Copied', 'Скопировано'),
  hold: L(
    'Press and hold the picture, or right-click it, to save it',
    'Чтобы сохранить, задержи палец на картинке или нажми правой кнопкой',
  ),
};

// A walk of a few easy steps to the best places: go there, look, read. The texts behind 'place' are the sourced notes of landmarks.js
const WALK = [
  { id: 'clock', place: 1, t: L('Check the time at the Clock Tower', 'Сверь время с Часовой башней') },
  {
    id: 'lantern',
    plain: 1,
    t: L('Find the street lamp with a green flame and touch it', 'Найди уличный фонарь с зелёным огнём и коснись его'),
  },
  {
    id: 'tram',
    t: L('Ride the tram for one stop', 'Проедь одну остановку на трамвае'),
    n: L('The tracks and the stops follow the real Red Line', 'Пути и остановки повторяют настоящую Красную линию'),
  },
  {
    id: 'alhambra',
    place: 1,
    t: L('See the cinema where Umm Kulthum sang', 'Посмотри на кинотеатр, где пела Умм Кульсум'),
  },
  { id: 'tatosian', place: 1, t: L('Find the round window of Tatosian House', 'Найди круглое окно дома Татосяна') },
  {
    id: 'sky',
    fly: 1,
    t: L('Take the broom above the roofs', 'Поднимись на метле над крышами'),
    n: L(
      'The outlines and heights of the houses come from the city register',
      'Контуры и высоты домов взяты из городского реестра',
    ),
  },
];

// Headlines. {N} name, {A} address or name of the house, {y} height, {n} number, {w} who else, {c} cat, {t} time. Russian ones stay in the present tense, so that they fit anybody.
const HEADS = {
  catfly: [
    L('{N} chases {c} by air', '{N} ловит кошку с воздуха'),
    L('{c} refuses air lift', '{c} отказывается от перевозки по воздуху'),
  ],
  cat: [
    L('{c} grants interview to {N}', '{c} даёт интервью. Спрашивает {N}'),
    L('{c}: “This is my roof”', '{c}: «Это моя крыша»'),
    L('{N} asks. {c} yawns', '{N} спрашивает, {c} зевает'),
    L('Roof has new owner: {c}', 'У крыши новый хозяин: {c}'),
  ],
  tramfly: [L('{N} races the tram. Tram unaware', '{N} обгоняет трамвай. Трамвай не в курсе')],
  ride: [
    L('{N} boards tram, forgets why', '{N} едет в трамвае и забывает куда'),
    L('Seat taken: {N} rides on', 'Место занято: едет {N}'),
    L('{N}: “Next stop, front page”', '{N}: «Следующая остановка: первая полоса»'),
  ],
  tram: [
    L('Tram arrives. {N} takes the credit', 'Трамвай пришёл. {N} принимает поздравления'),
    L('{N} spotted before tram', '{N} на линии раньше трамвая'),
    L('Tram poses with {N}', 'Трамвай позирует. Рядом {N}'),
    L('{N} blocks nothing, tram slows anyway', '{N} никому не мешает, трамвай всё равно тормозит'),
  ],
  high: [
    L('{N} looks down on Jaffa from {y} metres', '{N} смотрит на Яффо с {y} метров'),
    L('Object over Jaffa identified: {N}', 'Объект над Яффо опознан: это {N}'),
    L('{y} metres up and no parking', '{y} метров над землёй, а парковки нет'),
    L('Seagulls file complaint against {N}', 'Чайки жалуются: {N} мешает летать'),
  ],
  fly: [
    L('{N} skips the stairs', '{N} обходится без лестницы'),
    L('Pavement no longer good enough for {N}', '{N} больше не ходит по тротуару'),
    L('Low flight, high opinion: {N}', '{N} летает низко, но гордо'),
  ],
  roof: [
    L('{N} moves up in the world', '{N} идёт на повышение: на крышу'),
    L('Neighbours hear steps. It is {N}', 'Соседи слышат шаги. Это {N}'),
    L('Best view in Jaffa occupied', 'Лучший вид в Яффо уже занят'),
  ],
  sit: [
    L('{N} sits down. City waits', '{N} садится за столик. Город ждёт'),
    L('Table reserved for history', 'Столик заказан для истории'),
    L('{N} orders one, stays for hours', '{N} заказывает одно, сидит до утра'),
  ],
  crowd: [
    L('{n} strangers join {N}', 'Прохожих в кадре: {n}. В центре {N}'),
    L('{w} and {N}: who is behind this?', '{w} и {N}: что их связывает?'),
    L('Crowd of {n} denies knowing {N}', 'Свидетелей {n}, и никто не знает, кто такой {N}'),
    L('Street meeting goes on without agenda', 'Собрание на улице идёт без повестки'),
  ],
  one: [
    L('{w} walks into history', '{w} входит в историю'),
    L('{w} did not agree to this photo', '{w} на съёмку не соглашается'),
    L('{N} is not alone', '{N} здесь не в одиночестве'),
  ],
  clock: [
    L('It is {t}. {N} is on time', 'На часах {t}. {N} не опаздывает'),
    L('Tower checks its time against {N}', 'Башня сверяет время. Образец: {N}'),
    L('{t} in Jaffa. Nobody hurries', 'В Яффо {t}. Никто не спешит'),
  ],
  old: [
    L('House from {b} still stands. So does {N}', 'Дом {b} года стоит. {N} тоже'),
    L('Born in {b}, looks better than {N}', 'Дому {b} года к лицу вечер. {N} завидует'),
    L('{b} called. {N} answered', 'Звонит {b} год. Трубку берёт {N}'),
    L('{A} remembers everything', '{A} помнит всё'),
    L('Since {b}, nobody posed here like {N}', 'С {b} года никто не позирует здесь так, как {N}'),
    L('Shutters of {b} creak at {N}', 'Дом {b} года скрипит. {N} слушает'),
    L('House of {b} seeks someone its own age', 'Дом {b} года ищет ровесников'),
  ],
  tall: [
    L('{f} floors and no lift in sight', 'Этажей {f}, а лифта не видно'),
    L('{N} counts to {f}, then stops', '{N} считает этажи: {f}'),
  ],
  house: [
    L('{N} found at {A}', '{A}: на месте {N}'),
    L('{A}: nothing happened, says {N}', '{A}: ничего не случилось, уверяет {N}'),
    L('{N} and house exchange looks', '{N} и дом смотрят друг на друга'),
    L('Sensation at {A}: {N} stood still', 'Сенсация, {A}: {N} стоит на месте'),
    L('House at {A} asks not to be named', '{A}: дом просит не называть адрес'),
    L('{A} opens one eye, sees {N}', '{A}: дом приоткрывает ставни и видит, кто пришёл'),
    L('Walls have ears. {A} has {N}', 'У стен есть уши. Здесь есть ещё и {N}'),
    L('{N} leans on nothing at {A}', '{A}: {N} ни на что не опирается'),
    L('Quiet evening at {A} ruined', '{A}: тихий вечер испорчен'),
  ],
  road: [
    L('{N} photographed. Reasons unclear', '{N} на снимке. Причины неясны'),
    L('Empty street claims {N} was here', 'Пустая улица утверждает: {N} здесь'),
    L('{N} in search of a story', '{N} ищет сенсацию'),
    L('Nothing to see, {N} looks anyway', 'Смотреть не на что, но {N} смотрит'),
    L('{N} lost. Jaffa refuses to help', '{N} не знает дороги. Яффо молчит'),
    L('Wind changes, {N} does not', 'Ветер меняется, {N} нет'),
    L('Street longer than expected', 'Улица длиннее, чем кажется'),
    L('{N} waits for something to happen', '{N} ждёт, когда что-нибудь случится'),
    L('Pavement declared walkable', 'Тротуар признан пригодным для ходьбы'),
  ],
};
const SUBS = {
  cat: L('Cat could not be reached for comment twice', 'Второй раз кошка от комментариев отказалась'),
  tram: L('The Red Line is running as usual', 'Красная линия ходит как обычно'),
  crowd: L('Witnesses: {w}', 'Свидетели: {w}'),
  high: L('Height at the time of the picture: {y} m', 'Высота в момент съёмки: {y} м'),
  sit: L('The waiter saw nothing', 'Официант ничего не видел'),
  old: L('Built in {b}, according to the city register', 'Построен в {b} году, если верить городскому реестру'),
  pal: L('A companion of unknown origin was also present', 'Рядом замечен спутник неизвестного происхождения'),
  beacon: L('A roof beacon burned behind', 'На крыше позади горел маяк'),
  house: L('Location confirmed: {A}', 'Место подтверждено: {A}'),
  none: L('Our paper will follow the story', 'Газета следит за развитием событий'),
};
const css = `#pbtn{margin-top:10px;display:flex;align-items:center;gap:10px;max-width:100%;min-height:44px;padding:7px 14px;text-align:left;background:var(--panel);color:inherit;border:1px solid #b98336;border-radius:12px;font:600 16px/1.2 Alegreya,Georgia,serif}#pbtn b{border:1px solid currentColor;border-radius:5px;padding:0 6px;font-size:13px;opacity:.8}#pbtn .way,#pbtn .cam{text-align:center;min-width:40px;flex:none}#pbtn .way{margin-left:auto}#pbtn .cam{border-left:1px solid #b9833688;padding-left:10px}#pbtn .way i{display:block;font:800 22px/1 sans-serif;color:var(--gold)}#pbtn small{display:block;font:700 13px "Alegreya Sans",sans-serif;color:#ffdfa3}
#pview{position:fixed;inset:0;pointer-events:none;z-index:4}#pbox{position:absolute;left:50%;top:46%;transform:translate(-50%,-50%);box-shadow:0 0 0 200vmax #0009;border:2px solid #fff1cf}#pbox i{position:absolute;width:26px;height:26px;border:4px solid var(--gold)}#pbox i:nth-child(1){left:8px;top:8px;border-width:4px 0 0 4px}#pbox i:nth-child(2){right:8px;top:8px;border-width:4px 4px 0 0}#pbox i:nth-child(3){left:8px;bottom:8px;border-width:0 0 4px 4px}#pbox i:nth-child(4){right:8px;bottom:8px;border-width:0 4px 4px 0}
#pask{position:absolute;left:0;right:0;top:max(14px,env(safe-area-inset-top));text-align:center;font:600 19px/1.25 Alegreya,Georgia,serif;text-shadow:0 1px 5px #000;padding:0 16px}#pseen{color:var(--gold);font-size:17px}
#pbar{position:absolute;left:0;right:0;bottom:max(16px,env(safe-area-inset-bottom));display:flex;justify-content:center;gap:10px;pointer-events:none}#pbar button,#ppage button{pointer-events:auto;min-height:50px;padding:0 20px;border-radius:25px;background:var(--panel);border:1px solid #b98336;font-weight:700}#pbar .go,#ppage .go{background:var(--gold);color:var(--ink);font-weight:800}
#ppage{position:fixed;inset:0;z-index:5;background:#0b0f12e8;display:flex;align-items:center;justify-content:center;gap:28px;padding:16px;overflow:auto}#ppage img{display:block;max-height:calc(100vh - 32px);max-height:calc(100dvh - 32px);max-width:min(100%,72vw);box-shadow:0 18px 60px #000;user-select:auto;-webkit-user-select:auto;-webkit-touch-callout:default}#pside{width:270px;flex:none;display:flex;flex-direction:column;gap:12px;font-size:17px}#pside h2{margin:0;font:400 27px/1.12 "Yeseva One",Georgia,serif}#pside p{margin:0}#pside label{display:grid;gap:5px;font-weight:700;font-size:15px}#pside input{font:600 18px "Alegreya Sans",sans-serif;min-height:46px;padding:0 12px;border-radius:10px;border:1px solid #b98336;background:#efdfb6;color:#2e1d10;user-select:auto;-webkit-user-select:auto;width:100%}#pacts{display:flex;flex-wrap:wrap;gap:8px}
#pflash{position:fixed;inset:0;z-index:6;background:#fff;opacity:0;pointer-events:none}#pflash.on{animation:pf .55s ease-out}@keyframes pf{0%{opacity:1}100%{opacity:0}}body.lens .hud{visibility:hidden!important;opacity:0!important}
@media(max-width:760px){#ppage{flex-direction:column;justify-content:flex-start;gap:14px}#ppage img{max-width:100%;max-height:62dvh}#pside{width:min(100%,420px)}}@media(pointer:coarse){#pbtn b{display:none}}`;
const el = (tag, p = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), p);
  e.append(...kids);
  return e;
};

export class Press {
  constructor(o) {
    Object.assign(this, o);
    this.i = this.ru ? 1 : 0;
    this.t = (k) => UI[k === 'who' && this.skin.dark ? 'whoM' : k][this.i];
    this.on = false;
    this.zoom = 0;
    this.v = new THREE.Vector3();
    this.d = new THREE.Vector3();
    this.acc = 0;
    let m = {};
    try {
      m = JSON.parse(localStorage.getItem(KEY)) || {};
    } catch {}
    const T = (v) => (Array.isArray(v) ? v : []);
    this.mem = {
      name: typeof m.name === 'string' ? m.name.slice(0, 18) : '',
      used: T(m.used),
      walk: [...new Set([...T(m.walk), ...T(this.done)])],
    };
    this.list = WALK.filter((q) => (!q.fly || this.canFly) && (!q.plain || !this.canFly));
    this.byId = new Map(this.B.map((b) => [b[0], b]));
    this.en = new Map(this.w.names.map((n) => [n[0], n[1]]));
    this.places = new Map(this.quest.R.map((r) => [r.p.b, r.p]));
    this.addrs = new Map();
    if (!this.done && !this.step) this.mem.walk = [];
    document.head.append(el('style', { textContent: css }));
    this.flash = el('div', { id: 'pflash' });
    document.body.append(this.flash);
    this.btn = el('button', { id: 'pbtn' });
    this.btn.onclick = () => {
      this.btn.blur();
      this.toggle();
    };
    document.getElementById('q').after(this.btn);
    this.label();
    const box = (this.box = el('div', { id: 'pbox' }, el('i'), el('i'), el('i'), el('i'))),
      b = (k, f, c = '') => {
        const e = el('button', { textContent: this.t(k), className: c });
        e.onclick = () => {
          e.blur();
          f();
        };
        return e;
      };
    this.mk = b;
    this.seen = el('div', { id: 'pseen' });
    this.ask = el('div');
    this.view = el(
      'div',
      { id: 'pview', hidden: true },
      box,
      el('div', { id: 'pask' }, this.ask, this.seen),
      el(
        'div',
        { id: 'pbar' },
        b('back', () => this.toggle(false)),
        b('shoot', () => this.take(), 'go'),
        b('lens', () => (this.zoom = (this.zoom + 1) % 3)),
      ),
    );
    document.body.append(this.view);
    addEventListener('keydown', (e) => this.key(e), true);
    addEventListener(
      'keyup',
      (e) => {
        if (this.page) e.stopPropagation();
      },
      true,
    );
    addEventListener(
      'pointerdown',
      (e) => {
        if (this.on && document.pointerLockElement && e.button === 0) {
          e.stopImmediatePropagation();
          this.take();
        }
      },
      true,
    );
    addEventListener(
      'wheel',
      (e) => {
        if (this.on) this.zoom = Math.max(0, Math.min(2, this.zoom + Math.sign(-e.deltaY) * 0.34));
      },
      { passive: true },
    );
  }
  key(e) {
    if (!document.body.classList.contains('play') || e.ctrlKey || e.metaKey) return;
    if (this.page) {
      if (e.code === 'Escape') this.close();
      e.stopImmediatePropagation();
      return;
    }
    if (!this.on) {
      if (e.code === 'KeyP' && !e.repeat && !this.blocked?.()) {
        this.toggle(true);
        e.stopImmediatePropagation();
      }
      return;
    }
    if (/^(Key[WASD]|Arrow)/.test(e.code)) return this.toggle(false); // walking puts the camera away
    if (e.target?.tagName === 'BUTTON' && /Enter|Space/.test(e.code)) return e.stopImmediatePropagation();
    e.stopImmediatePropagation();
    if (e.repeat) return;
    if (/^(Enter|Space|KeyE)$/.test(e.code)) {
      e.preventDefault();
      this.take();
    }
    if (/^(Escape|KeyP)$/.test(e.code)) this.toggle(false);
    if (e.code === 'KeyZ') this.zoom = (Math.round(this.zoom) + 1) % 3;
  }
  get step() {
    return this.list.find((q) => !this.mem.walk.includes(q.id));
  }
  store() {
    try {
      localStorage.setItem(KEY, JSON.stringify(this.mem));
    } catch {}
  }
  // the line on the button: where to go next, which way and how far
  goal(q) {
    return q?.id === 'lantern'
      ? this.lantern
      : q?.place
        ? this.quest.R.find((r) => r.p.id === q.id)
        : q?.id === 'tram' && !this.riding?.()
          ? this.trams.stops.reduce((a, b) =>
              Math.hypot(b.x - this.pos.x, b.z - this.pos.z) < Math.hypot(a.x - this.pos.x, a.z - this.pos.z) ? b : a,
            )
          : null;
  }
  label() {
    const q = this.step,
      g = this.goal(q),
      done = this.list.filter((k) => this.mem.walk.includes(k.id)).length;
    this.arrow = el('i', { textContent: '↑' });
    this.dist = el('small');
    this.btn.replaceChildren(
      el(
        'span',
        {},
        el('small', { textContent: `${this.t('walk')} · ${done}/${this.list.length}` }),
        q ? q.t[this.i] : this.t('over'),
      ),
      ...(g ? [el('span', { className: 'way' }, this.arrow, this.dist)] : []),
      el('span', { className: 'cam' }, el('b', { textContent: 'P' }), el('small', { textContent: this.t('cam') })),
    );
    this.way();
  }
  way() {
    const g = this.goal(this.step);
    if (!g) return;
    const c = this.cam.position,
      a = Math.atan2(this.pos.x - c.x, this.pos.z - c.z) - Math.atan2(g.x - this.pos.x, g.z - this.pos.z);
    this.arrow.style.transform = `rotate(${a}rad)`;
    this.dist.textContent = `${Math.round(Math.hypot(g.x - this.pos.x, g.z - this.pos.z) / 5) * 5} ${L('m', 'м')[this.i]}`;
  }
  stroll(dt) {
    if ((this.wt = (this.wt || 0) - dt) > 0 || this.page || !document.body.classList.contains('play')) return;
    this.wt = 0.25;
    if (!this.step) return;
    const p = this.pos,
      on = !!this.riding?.();
    let q = null;
    const near = (k) => {
      if (k.place) {
        const g = this.goal(k);
        return Math.hypot(g.x - p.x, g.z - p.z) < (k.id === 'clock' ? 8 : 16);
      }
      return k.id === 'tram' ? !on && !!this.rode : k.id === 'sky' && p.y > 25 && !!this.flying?.();
    };
    if (on) {
      this.from ||= { x: p.x, z: p.z };
      this.rode = Math.hypot(p.x - this.from.x, p.z - this.from.z) > 150;
    }
    q = this.list.find((k) => !this.mem.walk.includes(k.id) && near(k));
    if (!on) {
      this.from = null;
      this.rode = false;
    }
    const ok = !!q;
    if (on !== this.was) {
      this.was = on;
      this.label();
    }
    this.way();
    if (!ok) return;
    this.mem.walk.push(q.id);
    this.store();
    this.label();
    this.radio?.sfx?.('light');
    if (q.place) this.note?.(q.id);
    else this.hint?.(q.n[this.i], 6500);
  }
  toggle(v = !this.on) {
    if (v && (this.blocked?.() || this.page)) return;
    this.on = v;
    this.view.hidden = !v;
    document.body.classList.toggle('lens', v);
    if (!v) return;
    this.ask.textContent = this.t('free');
    this.seen.textContent = this.t('tip');
    this.tipT = 3.5;
    this.frameBox();
  }
  frameBox() {
    const w = Math.min(innerWidth * 0.94, ((innerHeight - 190) * 4) / 3),
      h = w * 0.75;
    Object.assign(this.box.style, { width: w + 'px', height: h + 'px' });
    this.bh = h;
  }
  // call right after camera(dt), before the frame is drawn
  lens(dt) {
    this.stroll(dt);
    if (!this.on) return;
    if (this.blocked?.()) return this.toggle(false);
    this.frameBox();
    const z = this.zoom,
      own = z < 1 ? 43 + 18 * z : 61 - 38 * (z - 1),
      f = Math.min(112, (Math.atan((Math.tan((own * Math.PI) / 360) * innerHeight) / this.bh) * 360) / Math.PI); // the angle of the box, the same on every screen
    if (Math.abs(this.cam.fov - f) > 0.01) {
      this.cam.fov = f;
      this.cam.updateProjectionMatrix();
    }
    const a = Math.atan2(this.cam.position.x - this.pos.x, this.cam.position.z - this.pos.z),
      m = this.me.m;
    if (!this.sitting()) {
      const d = a - m.rotation.y;
      m.rotation.y += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, dt * 7);
    }
    if (!this.sitting() && !this.riding?.() && !this.flying?.()) {
      const w = Math.sin(performance.now() / 170) * 0.07;
      this.me.reach?.('R', [-0.4 - w, 1.62, 0.16], [-1, -0.5, -0.1], [-w * 2.5, 1, 0.1], [0, 0, 1], 0.1);
    } // a wave to the reader
    if (innerWidth < innerHeight && !this.riding?.()) {
      this.cam.updateMatrixWorld();
      this.d.setFromMatrixColumn(this.cam.matrixWorld, 0);
      this.cam.position.addScaledVector(this.d, -0.3);
    } // a tall screen: the player closer to the middle
    if ((this.tipT -= dt) < 0 && (this.acc += dt) > 0.4) {
      this.acc = 0;
      this.seen.textContent = this.gloom() ? this.t('dark') : this.facts(this.evidence());
    }
  }
  // the camera of the print sees exactly what stands in the box; it is the same camera for a moment
  through(f) {
    const c = this.cam,
      fov = c.fov,
      as = c.aspect,
      sh = this.box.offsetTop - innerHeight / 2;
    this.frameBox();
    const P = PH / this.bh;
    c.setViewOffset(
      innerWidth * P,
      innerHeight * P,
      (innerWidth * P - PW) / 2,
      (innerHeight * P - PH) / 2 + sh * P,
      PW,
      PH,
    );
    c.updateMatrixWorld(true);
    try {
      return f();
    } finally {
      c.clearViewOffset();
      c.fov = fov;
      c.aspect = as;
      c.updateProjectionMatrix();
    }
  }

  /* ---------- what is in the frame ---------- */
  sees(x, y, z, far, edge = 0.94) {
    const c = this.cam.position,
      v = this.v.set(x, y, z),
      D = v.distanceTo(c);
    if (D > far) return 0;
    v.project(this.cam);
    if (v.z > 1 || Math.abs(v.x) > edge || Math.abs(v.y) > edge) return 0;
    {
      const X = x - c.x,
        Z = z - c.z,
        n = X * X + Z * Z || 1,
        t = ((this.pos.x - c.x) * X + (this.pos.z - c.z) * Z) / n,
        h = c.y + (y - c.y) * t - this.pos.y;
      if (t > 0 && t < 1 && h > -0.1 && h < 1.9 && Math.hypot(c.x + X * t - this.pos.x, c.z + Z * t - this.pos.z) < 0.4)
        return 0;
    } // the player stands in front of it
    v.set(x, y, z);
    return (1 - this.G.clear(c, v)) * D < 1.3 ? D : 0;
  }
  addr(b) {
    if (this.addrs.has(b[0])) return this.addrs.get(b[0]);
    let best = null,
      d = 4;
    const r = b[6];
    for (const n of this.w.nums) {
      if (Math.abs(n[0] - r[0]) > 900 || Math.abs(n[1] - r[1]) > 900) continue;
      for (let i = 0; i < r.length; i += 2) {
        const k = (i + 2) % r.length,
          X = r[k] - r[i],
          Z = r[k + 1] - r[i + 1],
          t = Math.max(0, Math.min(1, ((n[0] - r[i]) * X + (n[1] - r[i + 1]) * Z) / (X * X + Z * Z || 1))),
          q = Math.hypot(r[i] + X * t - n[0], r[i + 1] + Z * t - n[1]) / 10;
        if (q < d) {
          d = q;
          best = n;
        }
      }
    }
    const he = best && this.w.streets[best[4]],
      s = he && (/ירושלים/.test(he) ? L('Jerusalem Blvd', 'Бульвар Иерушалаим')[this.i] : this.en.get(he) || he),
      a = s ? `${s} ${best[3]}` : '';
    this.addrs.set(b[0], a);
    return a;
  }
  evidence() {
    return this.through(() => {
      const c = this.cam.position,
        hit = new Map(),
        v = this.v,
        d = this.d;
      for (let i = 0; i < 9; i++)
        for (let j = 0; j < 7; j++) {
          const X = (i - 4) * 0.22,
            Y = (j - 3) * 0.28;
          d.set(X, Y, 0.5).unproject(this.cam).sub(c).normalize();
          for (let s = 1; s < 110; s += s < 30 ? 0.5 : 1) {
            v.copy(c).addScaledVector(d, s);
            if (v.y < 0) break;
            let r = this.G.roof(v.x, v.z);
            if (r?.deck) r = r.below;
            if (r && v.y < r.top + 0.9) {
              hit.set(r.id, (hit.get(r.id) || 0) + 1.3 - Math.hypot(X, Y));
              break;
            }
          }
        }
      let id = null,
        s = 2.4;
      for (const [k, n] of hit) {
        const q = n * (this.places.has(k) ? 1.8 : 1);
        if (q > s) {
          s = q;
          id = k;
        }
      }
      const b = this.byId.get(id),
        p = b && this.places.get(id),
        y0 = p && /^\d{4}$/.test(p.past.y) ? +p.past.y : 0,
        house = b && {
          id,
          name:
            p?.past[this.ru ? 'ru' : 'en'][0] ||
            '' /* the historic name: today's tenants stay out of invented headlines */,
          addr:
            id === 36846
              ? L('Jerusalem Blvd 39', 'Бульвар Иерушалаим 39')[this.i]
              : p?.addr
                ? `${L('Jerusalem Blvd', 'Бульвар Иерушалаим')[this.i]} ${p.addr}`
                : this.addr(b),
          year: y0 || (b[2] > 1799 && b[2] < 2030 ? b[2] : 0),
          floors: b[3],
        };
      const ride = this.riding?.(),
        P = this.pos,
        NM = this.skin.people.NAMES;
      return {
        house,
        ride,
        tram:
          !ride &&
          this.trams.cars.some(
            (q) =>
              !q.hide &&
              [-2.5, 0, 2.5].some((k) => this.sees(q.x + Math.sin(q.ry) * k, 1.8, q.z + Math.cos(q.ry) * k, 55)),
          ),
        people: this.crowd.a
          .filter((q) => q.x < 1e8 && this.sees(q.x, q.p.m.position.y + 1.3, q.z, 24))
          .map((q) => NM[q.p.cast]?.[this.i])
          .filter(Boolean),
        cats: ((this.canFly && this.roofs?.cats) || [])
          .filter((q) => this.sees(q.x, q.y + 0.3, q.z, 16))
          .map((q) => (Array.isArray(q.name) ? q.name[this.i] : q.name)),
        beacon: (this.roofs?.beacons || []).some((q) => q.lit && this.sees(q.x, q.y + 1.5, q.z, 90)),
        pal: !!this.play?.pal,
        y: Math.max(0, Math.round(P.y - this.G.ground(P.x, P.z, 0))),
        fly: !!this.flying?.(),
        sit: this.sitting(),
      };
    });
  }
  // where the look has put the lamps out, a picture is better near a burning lamp: only a tip
  gloom() {
    if (!this.skin.dark || this.pos.y > 12 || this.riding?.()) return false;
    let any = false;
    for (const l of this.lamps.L)
      if (Math.hypot(l.x - this.pos.x, l.z - this.pos.z) < 22) {
        if (l.lit) return false;
        any = true;
      }
    return any;
  }
  sitting() {
    return !!this.play?.rest;
  }
  place(e) {
    return e.house ? e.house.name || e.house.addr : '';
  }
  facts(e) {
    const h = e.house;
    return [
      h && [h.name, h.addr, h.year || ''].filter(Boolean).join(', '),
      e.tram && L('tram', 'трамвай')[this.i],
      ...e.cats.slice(0, 1),
      e.people.length && `${L('people', 'люди')[this.i]}: ${e.people.length}`,
      e.y > 2 && `${e.y} ${L('m up', 'м над землёй')[this.i]}`,
    ]
      .filter(Boolean)
      .join(' · ');
  }

  /* ---------- the words ---------- */
  // rarest thing first; a headline comes back only when the others of its kind are used up
  write(e) {
    const h = e.house,
      K = [];
    const add = (k, c) => c && K.push(k);
    add('catfly', e.cats.length && e.fly);
    add('cat', e.cats.length);
    add('tramfly', e.tram && e.fly);
    add('ride', e.ride);
    add('clock', h?.id === 4869);
    add('high', e.y >= 25);
    add('fly', e.fly && e.y < 25);
    add('roof', !e.fly && e.y > 3);
    add('sit', e.sit);
    add('tram', e.tram);
    add('crowd', e.people.length > 1);
    add('one', e.people.length === 1);
    add('old', h?.year && h.year < 1950);
    add('tall', h?.floors > 5);
    add('house', this.place(e));
    K.push('road');
    const fits = (k, j) => {
        const s = HEADS[k][j][this.i];
        return !(/\{A\}/.test(s) && !this.place(e)) && !(/\{b\}/.test(s) && !h?.year);
      },
      count = (q) => this.mem.used.filter((u) => u === q).length;
    let best = null;
    K.forEach((k, r) =>
      HEADS[k].forEach((_, j) => {
        if (!fits(k, j)) return;
        const q = k + j,
          s =
            count(q) * 6 + (this.mem.used.at(-1)?.replace(/\d+$/, '') === k ? 2.5 : 0) + r * 0.9 + Math.random() * 0.8;
        if (!best || s < best.s) best = { s, q, k, j };
      }),
    );
    this.mem.used.push(best.q);
    if (this.mem.used.length > 160) this.mem.used.splice(0, 60);
    const sub = [
      e.cats.length && 'cat',
      e.y >= 25 && 'high',
      e.tram && 'tram',
      e.people.length && 'crowd',
      e.sit && 'sit',
      h?.year && 'old',
      e.pal && 'pal',
      e.beacon && 'beacon',
      this.place(e) && 'house',
      'none',
    ]
      .filter(Boolean)
      .filter((k) => k !== best.k && !(k === 'crowd' && best.k === 'one'));
    return {
      k: best.k,
      j: best.j,
      sub: sub[0] === 'none' ? 'none' : sub[(Math.random() * Math.min(2, sub.filter((k) => k !== 'none').length)) | 0],
    };
  }
  fill(s, e) {
    const h = e.house,
      now = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jerusalem' }),
      q = {
        N: this.mem.name.trim() || this.t('who'),
        A: this.place(e),
        y: e.y,
        n: e.people.length,
        w: [...new Set(e.people)].slice(0, 2).join(this.ru ? ' и ' : ' and '),
        c: e.cats[0],
        t: now,
        b: h?.year,
        f: h?.floors,
      };
    s = s.replace(/\{(\w)\}/g, (_, k) => q[k] ?? '');
    return s[0].toUpperCase() + s.slice(1);
  }

  /* ---------- the picture ---------- */
  take() {
    if (!this.on || this.page || this.busyT > performance.now()) return;
    this.busyT = performance.now() + 600;
    const e = this.evidence(),
      c = el('canvas', { width: PW, height: PH }),
      r = this.renderer;
    const pr = r.getPixelRatio();
    try {
      this.through(() => {
        r.setPixelRatio(1);
        r.setSize(PW, PH, false);
        this.comp.setPixelRatio(1);
        this.comp.setSize(PW, PH);
        this.comp.render();
        c.getContext('2d').drawImage(r.domElement, 0, 0, PW, PH);
      });
    } finally {
      r.setPixelRatio(pr);
      this.size();
      this.comp.render();
    }
    this.flash.classList.remove('on');
    void this.flash.offsetWidth;
    this.flash.classList.add('on');
    this.radio?.sfx?.('show');
    if (this.skin.name !== 'magic') this.develop(c, e);
    const shot = { e, c, txt: this.write(e) };
    this.store();
    this.label();
    this.toggle(false);
    try {
      document.exitPointerLock?.();
    } catch {}
    this.show(shot);
  }
  // in the ordinary city magic shows only on the print
  develop(c, e) {
    const g = c.getContext('2d');
    g.save();
    const v = g.createRadialGradient(PW * 0.5, PH * 0.4, 100, PW * 0.5, PH * 0.4, PW * 0.7);
    v.addColorStop(0, 'rgba(255,190,90,.10)');
    v.addColorStop(1, 'rgba(18,60,80,.34)');
    g.fillStyle = v;
    g.fillRect(0, 0, PW, PH);
    g.globalCompositeOperation = 'screen';
    for (let i = 0; i < 9; i++) {
      const x = PW * (0.08 + Math.random() * 0.84),
        y = PH * (0.06 + Math.random() * 0.42),
        s = 9 + Math.random() * 22,
        a = Math.random() * 1.6 - 0.8,
        q = g.createRadialGradient(x, y, 0, x, y, s * 3.2);
      q.addColorStop(0, 'rgba(120,255,235,.5)');
      q.addColorStop(1, 'rgba(60,200,190,0)');
      g.fillStyle = q;
      g.fillRect(x - s * 4, y - s * 4, s * 8, s * 8);
      g.save();
      g.translate(x, y);
      g.rotate(a);
      g.filter = `blur(${s > 22 ? 2.5 : 1}px)`;
      g.fillStyle = `rgba(185,250,240,${0.5 + Math.random() * 0.3})`;
      for (const k of [-1, 1]) {
        g.save();
        g.scale(k * (0.5 + Math.random() * 0.5), 1);
        g.beginPath();
        g.moveTo(0, -s * 0.2);
        g.bezierCurveTo(s * 0.5, -s * 1.1, s * 1.5, -s, s * 1.35, -s * 0.3);
        g.bezierCurveTo(s * 1.2, s * 0.1, s * 0.5, s * 0.1, 0, 0);
        g.bezierCurveTo(s * 0.7, s * 0.1, s * 0.9, s * 0.7, s * 0.55, s * 0.9);
        g.bezierCurveTo(s * 0.3, s * 0.9, s * 0.1, s * 0.5, 0, s * 0.2);
        g.fill();
        g.restore();
      }
      g.restore();
    }
    g.restore();
  }

  /* ---------- the page ---------- */
  paper(shot, head, sub) {
    const c = el('canvas', { width: W, height: H }),
      g = c.getContext('2d'),
      magic = this.skin.name === 'magic',
      M = W / 2;
    g.fillStyle = magic ? '#eadcb8' : '#efece2';
    g.fillRect(0, 0, W, H);
    for (let i = 0; i < 22; i++) {
      const x = Math.random() * W,
        y = Math.random() * H,
        R = 90 + Math.random() * 260,
        q = g.createRadialGradient(x, y, 0, x, y, R);
      q.addColorStop(0, `rgba(120,76,30,${magic ? 0.1 : 0.04})`);
      q.addColorStop(1, 'rgba(120,76,30,0)');
      g.fillStyle = q;
      g.fillRect(x - R, y - R, 2 * R, 2 * R);
    }
    g.fillStyle = INK;
    g.textAlign = 'center';
    g.textBaseline = 'alphabetic';
    const rule = (y, h) => g.fillRect(44, y, W - 88, h),
      font = (s, f, st) => (g.font = `${st} ${s}px ${f}`);
    const lines = (t, w) => {
        const o = [];
        let l = '';
        for (const q of t.split(' ')) {
          if (l && g.measureText(l + ' ' + q).width > w) {
            o.push(l);
            l = q;
          } else l = l ? l + ' ' + q : q;
        }
        o.push(l);
        return o;
      },
      fit = (t, w, n, s, min, f, st) => {
        let a;
        do {
          font(s, f, st);
          a = lines(t, w);
          s -= 2;
        } while ((a.length > n || a.some((q) => g.measureText(q).width > w)) && s > min);
        return [a, s + 2];
      };
    const name = magic
      ? L('The Jaffa Night Moth', 'Яффский ночной мотылёк')[this.i]
      : L('The Jaffa Ordinary', 'Обычный Яффо')[this.i];
    fit(name, W - 100, 1, 92, 40, `"Pirata One",${S}`, 400);
    g.fillText(name, M, 100);
    rule(120, 5);
    rule(129, 2);
    const day = new Date().toLocaleDateString(this.ru ? 'ru' : 'en-GB', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'Asia/Jerusalem',
    });
    font(25, B, 'italic 500');
    g.fillText(`${L('Jaffa', 'Яффо')[this.i]}  ·  \u2067יפו\u2069  ·  \u2067يافا\u2069  ·  ${day}`, M, 162);
    rule(177, 2);
    const [a, s] = fit(head, W - 90, 2, 88, 40, S, 400);
    let y = 177 + (a.length > 1 ? 0 : 34);
    for (const l of a) {
      y += s * 1.03;
      g.fillText(l, M, y);
    }
    font(33, B, 'italic 500');
    const [b, s2] = fit(sub, W - 110, 1, 33, 20, B, 'italic 500');
    y = Math.max(y + 48, 372);
    g.fillText(b[0], M, y);
    y += 24;
    const w = W - 88,
      h = Math.min(w * 0.75, H - y - 128);
    g.fillRect(40, y - 4, w + 8, h + 8);
    const k = h / (w * 0.75);
    g.filter = magic ? 'sepia(.12) contrast(1.05)' : 'grayscale(.25) contrast(1.06)';
    g.drawImage(shot.c, 0, PH * (1 - k) * 0.45, PW, PH * k, 44, y, w, h);
    g.filter = 'none';
    y += h;
    const e = shot.e,
      q = e.house,
      cap =
        [
          q && [q.name, q.addr].filter(Boolean).join(', '),
          q?.year && L(`built ${q.year}`, `построен в ${q.year} году`)[this.i],
          q?.floors > 1 && L(`${q.floors} floors`, `этажей: ${q.floors}`)[this.i],
        ]
          .filter(Boolean)
          .join(' · ') || L('Somewhere in Jaffa', 'Где-то в Яффо')[this.i];
    const [ca] = fit(cap, W - 100, 1, 31, 18, B, 700);
    g.fillText(ca[0], M, y + 46);
    font(24, B, 'italic 500');
    const note = magic
      ? L('The house is real. The rest was a long night.', 'Дом настоящий. Остальное была долгая ночь.')
      : L('Nobody on the street saw the moths. The camera did.', 'На улице мотыльков никто не видел. Камера видела.');
    g.fillText(note[this.i], M, y + 84);
    rule(H - 26, 4);
    return c;
  }
  show(shot) {
    const t = this.t,
      img = el('img', { alt: '' }),
      side = el('div', { id: 'pside' }),
      msg = el('p', { role: 'status' });
    let cv;
    const e = shot.e;
    const draw = () => {
      const head = this.fill(HEADS[shot.txt.k][shot.txt.j][this.i], e),
        sub = this.fill(SUBS[shot.txt.sub][this.i], e);
      cv = this.paper(shot, head, sub);
      img.src = cv.toDataURL('image/jpeg', 0.9);
      img.alt = head;
    };
    draw();
    const h = el('h2', { textContent: t('mine') });
    const inp = el('input', {
      value: this.mem.name,
      maxLength: 18,
      placeholder: t('who'),
      autocomplete: 'off',
      spellcheck: false,
    });
    let dt;
    inp.oninput = () => {
      this.mem.name = inp.value;
      clearTimeout(dt);
      dt = setTimeout(() => {
        this.store();
        draw();
      }, 300);
    };
    const blob = () => {
        if (inp.value !== undefined) {
          clearTimeout(dt);
          this.store();
        }
        return new Promise((r) => cv.toBlob(r, 'image/png'));
      },
      file = async () => new File([await blob()], 'jaffa-front-page.png', { type: 'image/png' }),
      hold = () => (msg.textContent = t('hold'));
    const acts = el('div', { id: 'pacts' }),
      can = (() => {
        try {
          return navigator.canShare?.({ files: [new File([''], 'a.png', { type: 'image/png' })] });
        } catch {
          return false;
        }
      })();
    if (can)
      acts.append(
        this.mk(
          'share',
          async () => {
            try {
              await navigator.share({ files: [await file()] });
            } catch (x) {
              if (x.name !== 'AbortError') hold();
            }
          },
          'go',
        ),
      );
    acts.append(
      this.mk(
        'save',
        async () => {
          const f = await file();
          if (window.claude?.use) {
            try {
              const d = await Promise.race([window.claude.use('downloads'), new Promise((r) => setTimeout(r, 2500))]);
              if (!d) return hold();
              await d.save({ filename: f.name, data: f });
            } catch {
              hold();
            }
            return;
          }
          const a = el('a', { href: URL.createObjectURL(f), download: f.name });
          a.click();
          setTimeout(() => URL.revokeObjectURL(a.href), 9000);
        },
        can ? '' : 'go',
      ),
    );
    if (window.ClipboardItem && navigator.clipboard?.write)
      acts.append(
        this.mk('copy', async () => {
          try {
            await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob() })]);
            msg.textContent = t('copied');
          } catch {
            hold();
          }
        }),
      );
    side.append(h, el('label', {}, t('name'), inp), acts, msg);
    side.append(this.mk('again', () => this.close()));
    this.page = el('div', { id: 'ppage' }, img, side);
    this.page.setAttribute('role', 'dialog');
    document.body.append(this.page);
  }
  close() {
    this.page?.remove();
    this.page = null;
  }
}
