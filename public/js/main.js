import { beds, Riders } from './strip.js';
import { Roofs } from './roofs.js';
import { Play } from './play.js';
import { Press } from './press.js';
import { Rig } from './camera.js';
import { Spots } from './spots.js';
import { Tuner } from '../radio/tuner.js';
import { StreetSound } from '../radio/street.js';
import { Square, plant } from './square.js';
import * as THREE from 'three';
import { Env, U } from './env.js';
import { buildCity, INSIDE, cull, pack, watch } from './city.js';
import { openShops } from './shopfront.js';
import { Person, Crowd, loadPeople } from './people.js';
import { makeHero } from './walker/walker.js';
import { skin, loadSkin, WORLD } from './skin.js';
import { picture } from './post.js';
import { Air } from './air.js';
import { Traffic } from './traffic.js';
import { Venue } from './venue.js';
import { Radio } from './radio.js';
import { loadBay } from './bay.js';
import { Landmarks, LM, plate } from './landmarks.js';
import { houses, HOUSES, tidy } from './houses.js';
import { Trams } from './tram.js';
import { Saloon, GAP, N as CARS, FLOOR } from './saloon.js';
import { Quest } from './quest.js';
import { Streets } from './street.js';
import { Past } from './past.js';
import { Lamps } from './lamps.js';
import { BigMap } from './bigmap.js';
import { INK, chart, icon, feet } from './ink.js';
import { portraits } from './cast.js';
import { Shade } from './shade.js';
import { Warm } from './warm.js';
import { book } from './book.js';
import { Thin } from './walker/thin.js';
import { Wares } from './wares.js';
import { Turn, JUMP, reveal } from './turn.js';
import { Change, fetchOther } from './change.js';
import { OTHER } from './other.js';

const $ = (id) => document.getElementById(id),
  ru = (() => {
    try {
      return localStorage.getItem('jaffa-ui') === 'ru';
    } catch {
      return false;
    }
  })(); // English unless the player chose Russian
const T = ru
  ? {
      walk: 'Войти в город',
      view: 'Снаружи / внутри',
      wait: 'Трамвай через',
      sec: 'с',
      here: 'Трамвай у платформы',
      call: 'Вызвать трамвай',
      came: 'Трамвай вызван',
      load: 'Строю ночной город',
      up: 'Подняться на крышу',
      down: 'Спуститься в зал',
      on: 'Сесть в трамвай',
      off: 'Выйти',
      ride: 'По вагонам можно ходить, выйти можно на остановке',
      near: 'До ближайшего',
      all: 'Город горит. Теперь в «Театральный клуб», бывший кинотеатр «Рашид»',
      done: 'Твой фильм показан',
      tram: 'Красная линия',
      bar: 'Кинотеатр',
      roof: 'Крыша',
      night: 'Ночь',
      dusk: 'Сумерки',
      toStop: 'К трамваю',
      music: 'Радио',
      notes: 'Справка',
      src: 'Данные',
      broom: 'Метла',
      land: 'Слезть',
      keys: 'WASD бежать · мышь смотреть · клик колдовать · 1 2 3 заклинания · F метла · M карта · Пробел прыжок или вверх',
      touch: 'Слева бежать, справа смотреть. Кнопки справа внизу: заклинания и метла.',
      goal: 'Гуляй, куда хочешь: подсказка слева вверху. Погасшие фонари по пути можно зажигать',
      lead: 'Настоящий Яффо, в котором водится волшебство. Гуляй, летай на метле, снимай.',
      light: 'Свет',
      lift: 'Полёт вещей',
      show: 'Проявление',
      lamps: 'Фонари',
      moths: 'Мотыльки пьют свет. Бей по ним «Светом»',
      top: 'Мотыльки у верхушки башни. Взлетай на метле и бей «Светом»',
      hidden: 'Здесь спрятаны фонари. Примени «Проявление», потом зажги их «Светом»',
      crates: 'Фонарь завален апельсинами. Убери ящики «Полётом вещей»',
      open: 'Путь свободен. Зажги большой фонарь «Светом»',
      left: 'осталось',
      fly: 'Лети туда, куда смотришь. Быстрее: Shift. На любую крышу можно сесть',
      fly1: 'Держи палец внизу экрана, и метла летит. Вбок поворот, вверх и вниз высота',
      flyT: 'Лети туда, куда смотришь. На любую крышу можно сесть',
      market: 'В небе открылся рынок',
      map: 'Карта',
      chart: 'Яффо при фонарях',
      close: 'Закрыть',
      hide: 'скрыть',
      here0: 'Где я',
      mark: 'Отметить на карте',
      unmark: 'Убрать отметку',
      lit: 'фонарь горит',
      market0: 'Рынок в небе',
      market2: 'Он над бульваром, к югу от фонтана. Лети на метле',
      cloak: 'Сменить плащ',
      trail: 'Сменить искры',
      hat: 'Сменить шляпу',
      err: 'Не загрузилось: ',
      nogl: 'Нужен браузер с WebGL 2.',
    }
  : {
      walk: 'Walk in',
      view: 'Outside / inside',
      wait: 'Tram in',
      sec: 's',
      here: 'Tram at the platform',
      call: 'Call the tram',
      came: 'Tram is on its way',
      load: 'Building the night',
      up: 'Take the lift to the roof',
      down: 'Back down to the hall',
      on: 'Board the tram',
      off: 'Get off',
      ride: 'You can walk through the cars and get off at a stop',
      near: 'Nearest',
      all: 'The city is alight. Now go to the Theater Club, once the Rashid cinema',
      done: 'Your film has been shown',
      tram: 'Red Line',
      bar: 'The cinema',
      roof: 'Rooftop',
      night: 'Night',
      dusk: 'Dusk',
      toStop: 'To the tram',
      music: 'Radio',
      notes: 'Notes',
      src: 'Data',
      broom: 'Broom',
      land: 'Get off',
      keys: 'WASD run · mouse look · click cast · 1 2 3 spells · F broom · M map · Space jump or rise',
      touch: 'Left side runs, right side looks. Buttons at the lower right: spells and broom.',
      goal: 'Walk where you like: the top left tells what to see. Dark lamps on the way can be lit',
      lead: 'The real Jaffa with some magic in it. Walk, fly a broom, take pictures.',
      light: 'Light',
      lift: 'Lift',
      show: 'Reveal',
      lamps: 'Lamps',
      moths: 'Moths are drinking the light. Hit them with Light',
      top: 'Moths circle the top of the tower. Take the broom and hit them with Light',
      hidden: 'Lanterns are hidden here. Cast Reveal, then light them with Light',
      crates: 'The lantern is buried in oranges. Move the crates with Lift',
      open: 'The way is clear. Light the great lantern with Light',
      left: 'left',
      fly: 'You fly where you look. Shift is faster. You can land on any roof',
      fly1: 'Hold a finger low on the screen and the broom flies. Sideways turns it, up and down changes the height',
      flyT: 'You fly where you look. You can land on any roof',
      market: 'A market has opened in the sky',
      map: 'Map',
      chart: 'Jaffa by Lamplight',
      close: 'Close',
      hide: 'hide',
      here0: 'Where am I',
      mark: 'Mark on the map',
      unmark: 'Remove the mark',
      lit: 'lantern is lit',
      market0: 'Sky market',
      market2: 'It floats over the boulevard, south of the fountain. Take the broom',
      cloak: 'Change cloak',
      trail: 'Change sparks',
      hat: 'Change hat',
      err: 'Could not load: ',
      nogl: 'This needs a browser with WebGL 2.',
    };
document.documentElement.lang = ru ? 'ru' : 'en';
$('ui').textContent = ru ? 'English' : 'Русский';
$('ui').lang = ru ? 'en' : 'ru';
$('ui').onclick = () => {
  try {
    localStorage.setItem('jaffa-ui', ru ? 'en' : 'ru');
  } catch {}
  location.reload();
};
if (ru) document.title = $('h1').textContent = 'Фонарщик из Яффо';
document.querySelectorAll('[data-t]').forEach((e) => (e.textContent = T[e.dataset.t]));
const touch = matchMedia('(pointer: coarse)').matches,
  low = touch || (navigator.hardwareConcurrency || 8) < 4;
const T1 = ru
    ? 'Веди пальцем внизу экрана: герой идёт, вид поворачивается сам. Палец вверху крутит взгляд.'
    : 'Drag a finger low on the screen to walk, the view follows. Drag high up to look around.',
  WAYS = ru
    ? { one: 'Управление: 1 палец', two: 'Управление: 2 пальца' }
    : { one: 'Controls: 1 finger', two: 'Controls: 2 fingers' };
$('keys').textContent = touch ? T1 : T.keys;
const bar = (v) => ($('bar').style.width = v * 100 + '%'),
  tick = () => new Promise((r) => setTimeout(r, 20));

let START = -0.12;
// height of everything that stands still, one pixel per metre; the light uses it for long shadows and for shading between houses
function heights(w, B, G, park) {
  const c = document.createElement('canvas');
  c.width = Math.ceil(G.W);
  c.height = Math.ceil(G.H);
  const g = c.getContext('2d');
  g.fillStyle = '#000';
  g.fillRect(0, 0, c.width, c.height);
  g.translate(-G.x0, -G.z0);
  g.globalCompositeOperation = 'lighten';
  for (const b of B) {
    g.fillStyle = g.strokeStyle = `rgb(${Math.min(255, Math.round((b[4] / 10 - (b[0] === 4869 ? 0 : 0.9)) * 4))},0,0)`;
    g.beginPath();
    for (let i = 0; i < b[6].length; i += 2) g[i ? 'lineTo' : 'moveTo'](b[6][i] / 10, b[6][i + 1] / 10);
    g.closePath();
    g.fill();
  }
  for (const [x, z, , r] of w.trees) {
    const X = x / 10,
      Z = z / 10,
      R = Math.max(1.2, (r / 10) * 1.25),
      q = g.createRadialGradient(X, Z, 0, X, Z, R);
    q.addColorStop(0, 'rgb(0,0,215)');
    q.addColorStop(0.6, 'rgb(0,0,105)');
    q.addColorStop(1, 'rgb(0,0,0)');
    g.fillStyle = q;
    g.fillRect(X - R, Z - R, R * 2, R * 2);
  }
  g.fillStyle = 'rgb(0,0,235)';
  for (const [x, , z, a] of park) {
    g.save();
    g.translate(x, z);
    g.rotate(-a);
    g.fillRect(-0.85, -2.05, 1.7, 4.1);
    g.restore();
  }
  return c;
}
async function boot() {
  book(`${WORLD}-${low ? 'low' : 'high'}`);
  const cv = $('c');
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: cv, powerPreference: 'high-performance', antialias: false });
  } catch {
    throw Error(T.nogl);
  }
  renderer.debug.checkShaderErrors = /test/.test(location.hash); // reading the log would stop everything until the program is built
  const get = async (u, a, b) => {
    const r = await fetch(u);
    if (!r.ok) throw Error(u + ' ' + r.status);
    const t = await r.json();
    bar(b);
    return t;
  };
  const { Magic, SPELLS, Hero, HAT, News, Wonder } = await loadSkin(),
    { dressed, quality, ORDER, LOWCAST, ALLCAST, NAMES } = skin.people;
  if (skin.text) {
    Object.assign(T, skin.text[ru ? 'ru' : 'en']);
    document.querySelectorAll('[data-t]').forEach((e) => (e.textContent = T[e.dataset.t]));
    document.title = $('h1').textContent = T.title;
    $('keys').textContent = touch ? T1 : T.keys;
  }
  document.body.classList.add('world-' + skin.name);
  const people = loadPeople(low, (k) => k === 1 || bar(0.2 * k), low ? LOWCAST : ALLCAST);
  people.catch(() => 0);
  const [B, w] = await Promise.all([
    get('data/buildings.json', 0, 0.15),
    get('data/world.json', 0.15, 0.25).then(async (w) => {
      w.facades = await (await fetch('data/facades.json')).json();
      return w;
    }),
    document.fonts.load('700 40px "Secular One"', 'קפה').catch(() => 0),
    ...[
      ['700 40px "David Libre"', 'רחוב'],
      ['600 40px "Noto Kufi Arabic"', 'شارع'],
      ['700 40px Rubik', 'רחוב'],
      ['500 40px Rubik', 'Street'],
      ['400 40px "Yeseva One"', '400 40px "Pirata One"', 'City Город'],
    ].map((f) => document.fonts.load(...f).catch(() => 0)),
  ]);
  await tick();
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  let stale = false,
    fov = 52,
    most = Math.min(devicePixelRatio, 1.75),
    ratio = Math.min(most, Math.max(1, low ? 1.4 : Math.sqrt(19e5 / (innerWidth * innerHeight))));
  const base = low ? ratio : 9,
    canvasK = low ? Math.min(devicePixelRatio, 2) : 0; // a phone always shows a sheet of the same size, the scene inside it is drawn at `ratio`
  const scene = new THREE.Scene(),
    cam = new THREE.PerspectiveCamera(58, 1, 0.2, 5200);
  const env = new Env(scene, renderer, low ? 1024 : 2048),
    shade1 = new Shade(renderer, scene, env, low);
  // keep landmark fronts free of trees, lamps and benches
  const { facing, edges } = await import('./landmarks.js'),
    keep = [
      [w.enter, 1, 0],
      [35628, 1, 0],
      [36846, -1, 0],
      [5756, -1, 0],
      [25523, 1, 0],
      [32824, -1, 0],
      [4869, 0.3, 1],
    ].map(([id, x, z]) => {
      const e = facing(B.find((b) => b[0] === id)[6], x, z);
      return [(e.x + e.nx * 5) * 10, (e.z + e.nz * 5) * 10];
    }),
    dx = keep[0][0],
    dz = keep[0][1];
  const door = (a) => a.filter((t) => keep.every((k) => Math.hypot(t[0] - k[0], t[1] - k[1]) > 40));
  w.trees = w.trees.filter((t) => keep.every((k) => Math.hypot(t[0] - k[0], t[1] - k[1]) > 35));
  w.lamps = door(w.lamps);
  w.bench = door(w.bench);
  const { plan } = await import('./market.js'),
    { names } = await import('./names.js'),
    { Bazaar } = await import('./bazaar.js'),
    { Mosque, court } = await import('./mosque.js'),
    gesher = await import('./gesher.js');
  openShops(w, low);
  await tick();
  tidy(B, w);
  plant(w);
  names(w);
  plan(w);
  court(w);
  gesher.noga(w);
  const { G, trees, fm } = buildCity(scene, w, B, low, bar, { ...LM, ...HOUSES });
  houses(scene, B, G, plate);
  await tick();
  await people;
  quality(low);
  const crew = ORDER.slice(0, low ? 9 : 99),
    crowd = new Crowd(scene, w, G, low ? 9 : 22, (i, slow) => dressed(scene, crew[i % crew.length], slow)),
    riders = new Riders(scene, w, low),
    life = skin.Life && new skin.Life(scene, w, B, G, low);
  beds(scene, w, G, low);
  const venue = new Venue(scene, w, B, G, fm),
    lm = new Landmarks(scene, B, G, await loadBay()),
    trams = new Trams(scene, w, G, low),
    streets = new Streets(
      scene,
      w,
      G,
      B.filter((b) => b[0] !== 35628 && !HOUSES[b[0]] && !LM[b[0]]).flatMap((b) => {
        const h = b[4] / 10,
          f = h / b[3] > 5.5 ? Math.round(h / 3.8) : b[3];
        return edges(b[6]).map((e) => ({
          ...e,
          fy: Math.min(h - 0.85, Math.max(b[5] & 1 ? 3.72 : 3.1, Math.min(4.6, Math.max(2.7, (h - 0.9) / f) + 0.1))),
          top: h - 0.85,
          min: b[5] & 1 ? 3.7 : 2.2,
          low: h - 0.85 < (b[5] & 1 ? 3.7 : 2.2),
        }));
      }),
      low,
    ),
    quest = new Quest(scene, G, lm, ru, venue);
  const traffic = new Traffic(scene, w, G, low ? 7 : 18, (x, z) => Math.hypot(x - dx / 10, z - dz / 10) < 9);
  const me = await makeHero(scene, (x, z) => floorNear(x, z)),
    SD = 5.6,
    SS = 6.4,
    F0 = venue.f,
    pos = new THREE.Vector3(F0.x + F0.nx * SD - F0.nz * SS, 0.18, F0.z + F0.nz * SD + F0.nx * SS),
    vel = new THREE.Vector3(),
    radio = new Radio();
  const thin = new Thin(low);
  me.folk = crowd.a; // the hero glances at people who pass
  START = Math.atan2(F0.nx, F0.nz) - 0.42;
  if (!skin.start) skin.start = [-200, -314, -0.39];
  if (skin.start) {
    pos.set(skin.start[0], 0.18, skin.start[1]);
    START = skin.start[2];
  }
  if (JUMP) {
    pos.set(JUMP.p[0], 0.18, JUMP.p[1]);
    START = JUMP.yaw;
  }
  let turn = 0,
    lean = 0,
    yaw = START,
    pitch = JUMP ? JUMP.pitch : -0.2,
    ride = null,
    snap = 0,
    pend = null,
    vy = 0,
    ground = true,
    onRoof = false,
    room = false,
    dist = 4,
    started = false,
    busy = false;
  const MODES = skin.modes || ['night', 'dusk'];
  let mode = MODES[skin.plain ? 0 : 1];
  const lamps = new Lamps(scene, renderer, G),
    hero = new Hero(scene, me),
    magic = new Magic(scene, G, B, { quest, venue, lm, traffic, crowd, lamps, low, radio, cam, pos, me });
  let flying = false,
    dark = 0,
    bright = 0,
    spd = 0;
  // hookah café by the flea market and the things in front of the shops; who sits there is chosen from the cast
  const { jaffa } = await import('./jaffa.js'),
    idle = crew.filter((c) => !/hared|hasid|litvak|dati|rabbi|saba|savta|priest|abaya|runner/.test(c)),
    kit = jaffa(scene, G, { low, make: (i) => dressed(scene, idle[i % idle.length], true) });
  const square = new Square(scene, w, G, low, skin.plain),
    bazaar = new Bazaar(scene, G, low),
    mosque = new Mosque(scene, G, low);
  await mosque.ready;
  gesher.names(scene);
  crowd.spots = square.spots;
  if (JUMP?.folk) crowd.place(JUMP.folk);
  if (JUMP?.ry !== undefined) me.m.rotation.y = JUMP.ry;
  G.collide(pos, 0.35);
  crowd.update(0.016, pos, true);
  riders.update(0.016, pos);
  trees.update(pos);
  bar(0.96);

  env.city(G, heights(w, B, G, traffic.park));
  env.bake();
  await Promise.race([
    Promise.all(
      ['400 40px "Yeseva One"', '700 20px Alegreya', 'italic 500 20px Alegreya'].map((f) =>
        document.fonts.load(f, 'Aя'),
      ),
    ),
    new Promise((r) => setTimeout(r, 2500)),
  ]).catch(() => {});
  const spineD = (() => {
      const P = w.spine.flatMap((l) => {
        const o = [];
        for (let i = 0; i + 3 < l.length; i += 2)
          for (let k = 0; k < 6; k++)
            o.push([(l[i] + ((l[i + 2] - l[i]) * k) / 6) / 10, (l[i + 1] + ((l[i + 3] - l[i + 1]) * k) / 6) / 10]);
        return o;
      });
      return (x, z) => {
        let d = 1e9;
        for (const p of P) d = Math.min(d, Math.hypot(p[0] - x, p[1] - z));
        return d;
      };
    })(),
    roofs = new Roofs(
      scene,
      G,
      B,
      (id) => id === w.enter || LM[id] || (HOUSES[id] && !HOUSES[id].bare) || id === 4869,
      spineD,
      low,
      magic.fx,
    );
  const faces = portraits(renderer, scene, crowd, low, U.uTime, skin, (q) => {
      INSIDE.uCast.value = q.tex;
      INSIDE.uCastN.value.set(q.F, q.N);
    }),
    film = faces.film,
    near = { x: pos.x, z: pos.z },
    news = new News(
      scene,
      w,
      G,
      B.filter((b) => !HOUSES[b[0]] && !LM[b[0]] && b[0] !== w.enter).flatMap((b) =>
        edges(b[6]).map((e) => ({ ...e, st: b[1] })),
      ),
      quest.R,
      ru,
      low,
      film,
      near,
    ),
    wares = new Wares(
      scene,
      w,
      G,
      low,
      (s) => s[6] === w.enter || Math.hypot(s[0] / 10 - venue.c.x, s[1] / 10 - venue.c.z) < 7,
    ),
    wonder = new Wonder(scene, w, G, { quest, venue, trams, news, photos: film, near, low });
  const { comp, view, grade } = picture(renderer, scene, cam, low, env),
    air = new Air(scene, low, w),
    warm = new Warm(renderer, scene, cam, view.rt);
  const size = () => {
    const W = innerWidth,
      H = innerHeight;
    renderer.setPixelRatio(Math.max(canvasK, ratio));
    renderer.setSize(W, H, false);
    comp.setPixelRatio(ratio);
    comp.setSize(W, H);
    grade.uniforms.s.value.set(1 / (W * ratio), 1 / (H * ratio));
    cam.aspect = W / H;
    cam.fov = fov = W < H ? 70 : 52;
    cam.updateProjectionMatrix();
  };
  addEventListener('resize', size);
  size();

  // input
  let noLock = false;
  const K = {},
    joy = { x: 0, y: 0 },
    RAD = 48;
  let rest = 9,
    rise = 0;
  // on a phone: one finger (drag low to walk, the view follows; drag high to look) or two (stick on the left, view on the right)
  let way = 'two';
  try {
    way = localStorage.getItem('jaffa-way') || way;
  } catch {}
  const one = () => touch && way === 'one',
    solo = () => flying && one();
  addEventListener('keydown', (e) => {
    if (!started || e.ctrlKey || e.metaKey || (map.on && e.code !== 'KeyM')) return;
    if (/^(Key[WASD]|Arrow|Space|Shift)/.test(e.code)) e.preventDefault();
    if (!e.repeat) {
      if (e.code === 'KeyE') act();
      if (e.code === 'KeyT') cycle();
      if (!skin.plain && e.code === 'KeyF') mount();
      if (!skin.plain && e.code === 'KeyQ') cast();
      const d = /^Digit([123])$/.exec(e.code);
      if (d) pick(d[1] - 1);
      if (e.code === 'KeyN') tuner.next();
      if (e.code === 'KeyX') note();
      if (e.code === 'KeyM') map.toggle();
    }
    K[e.code] = 1;
  });
  addEventListener('keyup', (e) => (K[e.code] = 0));
  addEventListener('blur', () => {
    for (const k in K) K[k] = 0;
  });
  // the stick rests in sight until it has been used once, then it comes up under the thumb
  const stick = (p) => {
    const j = $('joy');
    j.classList.toggle('off', !p);
    j.classList.toggle('run', !!p && Math.hypot(joy.x, joy.y) >= 0.95);
    if (!p) return;
    j.style.left = p.sx - 58 + 'px';
    j.style.top = p.sy - 58 + 'px';
    j.style.bottom = 'auto';
    j.firstChild.style.transform = `translate(${joy.x * 40}px,${joy.y * 40}px)`;
  };
  const look = (x, y, s) => {
      rest = 0;
      yaw -= x * s;
      pitch = Math.max(-0.62, Math.min(1.1, pitch + y * s));
    },
    ptr = new Map();
  cv.addEventListener('pointerdown', (e) => {
    if (!started) return;
    if (document.pointerLockElement === cv) {
      if (e.button === 0) cast();
      return;
    }
    ptr.set(e.pointerId, {
      t: performance.now(),
      mouse: e.pointerType === 'mouse',
      x: e.clientX,
      y: e.clientY,
      sx: e.clientX,
      sy: e.clientY,
      l:
        e.pointerType === 'touch' &&
        ![...ptr.values()].some((p) => p.l) &&
        (one() ? e.clientY > innerHeight * 0.4 : e.clientX < innerWidth * 0.45),
    });
    {
      const p = ptr.get(e.pointerId);
      if (p.l) {
        p.sy = Math.min(innerHeight - 76, p.sy);
        if (!one()) {
          p.go = 1;
          stick(p);
        }
      }
    }
    try {
      cv.setPointerCapture(e.pointerId);
    } catch {}
    if (e.pointerType === 'mouse' && !document.pointerLockElement) {
      const q = ptr.get(e.pointerId),
        no = () => {
          q.free = noLock = true;
        };
      if (noLock) q.free = true;
      try {
        const l = cv.requestPointerLock();
        l?.catch?.(no);
        if (!cv.requestPointerLock) no();
      } catch {
        no();
      }
    }
  });
  cv.addEventListener('pointermove', (e) => {
    if (document.pointerLockElement === cv) return look(e.movementX, e.movementY, 0.0023);
    const p = ptr.get(e.pointerId);
    if (!p) return;
    if (p.l) {
      if (!p.go && Math.hypot(e.clientX - p.sx, e.clientY - p.sy) < 10) return;
      p.go = 1;
      let x = (e.clientX - p.sx) / RAD,
        y = (e.clientY - p.sy) / RAD;
      const m = Math.hypot(x, y);
      if (m > 1) {
        if (one()) {
          p.sx += (x - x / m) * RAD;
          p.sy += (y - y / m) * RAD;
        }
        x /= m;
        y /= m;
      }
      joy.x = x;
      joy.y = y;
      stick(p);
    } else look(e.clientX - p.x, e.clientY - p.y, 0.005);
    p.x = e.clientX;
    p.y = e.clientY;
  });
  const up = (e) => {
    const q = ptr.get(e.pointerId);
    if (
      q?.map &&
      e.type === 'pointerup' &&
      performance.now() - q.t < 400 &&
      Math.hypot(e.clientX - q.x0, e.clientY - q.y0) < 10
    )
      setTimeout(() => map.open());
    if (
      q?.mouse &&
      performance.now() - q.t < 260 &&
      Math.hypot(e.clientX - q.sx, e.clientY - q.sy) < 6 &&
      document.pointerLockElement !== cv &&
      q.free
    )
      cast();
    if (ptr.get(e.pointerId)?.l) {
      joy.x = joy.y = 0;
      stick();
    }
    ptr.delete(e.pointerId);
  };
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', up);
  // a finger that lands on a button may go on to turn the view
  // the small map lies where the left thumb rests: a drag on it walks, a tap opens the map
  if (touch)
    $('map').addEventListener('pointerdown', (e) => {
      cv.dispatchEvent(new PointerEvent('pointerdown', e));
      const p = ptr.get(e.pointerId);
      if (p) {
        p.map = 1;
        p.x0 = e.clientX;
        p.y0 = e.clientY;
      }
    });
  function drags(b, start, stop) {
    let far = 0;
    b.addEventListener('pointerdown', (e) => {
      start?.();
      far = 0;
      ptr.set(e.pointerId, { t: 0, x: e.clientX, y: e.clientY });
      try {
        b.setPointerCapture(e.pointerId);
      } catch {}
    });
    b.addEventListener('pointermove', (e) => {
      const p = ptr.get(e.pointerId);
      if (!p) return;
      far += Math.abs(e.clientX - p.x) + Math.abs(e.clientY - p.y);
      if (touch && far > 8) look(e.clientX - p.x, e.clientY - p.y, 0.005);
      p.x = e.clientX;
      p.y = e.clientY;
    });
    for (const n of ['pointerup', 'pointercancel'])
      b.addEventListener(n, (e) => {
        stop?.();
        ptr.delete(e.pointerId);
      });
    b.addEventListener(
      'click',
      (e) => {
        if (touch && far > 30) e.stopImmediatePropagation();
      },
      true,
    );
  }
  const cycle = () => {
    mode = MODES[(MODES.indexOf(mode) + 1) % MODES.length];
    env.set(mode);
    $('time').textContent = T[mode];
  };
  // the radio with its stations, and the sounds of the city around the player; foreign players do not run inside claude.ai
  let street1 = null,
    bell = 0;
  const tuner = new Tuner({
    base: 'radio/',
    lang: ru ? 'ru' : 'en',
    world: skin.name,
    youtube: !/claude|anthropic/.test(location.hostname),
    audio: () =>
      radio.ctx && {
        ctx: radio.ctx,
        out: (radio.mid ||= (() => {
          const g = radio.ctx.createGain();
          g.gain.value = 1.7;
          g.connect(radio.out);
          return g;
        })()),
      },
    onchange: (t) => {
      $('radio').setAttribute('aria-pressed', t.on);
      street1?.duck(t.on && t.framed());
    },
  });
  const { Keepers } = await import('./keepers.js'),
    keepers = new Keepers({ scene, G, low, shops: wares.L, stalls: bazaar.people, seats: !!skin.goods });
  const spots = new Spots(ru),
    music = () => tuner.open(),
    sounds = () => {
      radio.start();
      tuner.begin();
      street1 = new StreetSound({ ctx: radio.ctx, out: radio.mid || radio.out, base: 'radio/', world: skin.name });
    };
  const talkers = [
    ...crowd.a,
    ...(kit.who || []).map((q) => ({ x: q.p.m.position.x, y: q.p.m.position.y, z: q.p.m.position.z, cast: q.p.cast })),
  ];
  const hear = (dt) => {
    if (!street1 || document.hidden) return;
    const v = Math.hypot(vel.x, vel.z);
    let c = 0;
    for (const t of G.tables || []) {
      const d = Math.hypot(t[0] - pos.x, t[2] - pos.z);
      if (d < 16) c = Math.max(c, 1 - d / 16);
    }
    const h = Math.max(0, 1 - Math.max(0, pos.y - 2) / 40);
    street1.update(dt, {
      people: talkers,
      x: pos.x,
      y: pos.y,
      z: pos.z,
      yaw,
      night: mode === 'night',
      moving: v > 0.6 && !flying && !ride && ground && !play.rest,
      running: v > 3.5,
      surface: pos.y > 2 ? 'Roof' : room ? 'Tile' : 'Stone',
      zones: {
        cafe: c * 0.7 * h,
        market: Math.max(0, 1 - Math.hypot(pos.x + 185, pos.z + 325) / 60) * 0.45 * h,
        sea: Math.max(0, Math.min(0.7, (-215 - pos.x) / 250)),
      },
    });
    if ((bell -= dt) < 0 && !ride) {
      const t = trams.cars.find((q) => !q.hide && Math.hypot(q.x - pos.x, q.z - pos.z) < 45);
      bell = 0.5;
      if (t) {
        bell = 24;
        street1.at('tramPass', t.x, 1.5, t.z, 0.8).then((s) => {
          if (!s) return;
          const k = setInterval(() => s.move(t.x, 1.5, t.z), 100);
          setTimeout(() => clearInterval(k), 17000);
        });
      }
    }
  };
  T.day = ru ? 'День' : 'Day';
  $('time').textContent = T[mode];
  $('time').onclick = cycle;
  $('radio').onclick = music;
  $('act').onclick = () => act();
  if (touch) {
    $('credits').prepend($('lang'));
    $('radio').classList.add('ic');
  }
  {
    const b = $('way');
    b.hidden = !touch;
    b.textContent = WAYS[way];
    b.onclick = () => {
      way = way === 'one' ? 'two' : 'one';
      try {
        localStorage.setItem('jaffa-way', way);
      } catch {}
      joy.x = joy.y = 0;
      b.textContent = WAYS[way];
      hint(way === 'one' ? T1 : T.touch, 6000);
    };
  }
  $('info').onclick = () => {
    const o = $('credits').toggleAttribute('hidden');
    $('info').setAttribute('aria-expanded', !o);
  };
  const pick = (i) => {
    magic.choose(i);
    document.querySelectorAll('[data-s]').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.s === i));
  };
  const cast = () => {
    if (!started || busy || ride) return;
    const free = magic.cool <= 0;
    magic.fire(hero);
    if (free && magic.spell === 2) {
      const l = past.reveal(pos);
      if (press.walk.reveal(pos));
      else if (l) {
        if (read.has(l.r.p.id + '+')) {
          card.r = l.r;
          card.open = true;
          $('sh').textContent = l.r.p[hist ? 'ru' : 'en'][0];
          shut();
        } else card(l.r, true);
      }
    }
  };
  document.querySelectorAll('[data-s]').forEach((b) => {
    b.onclick = () => {
      if (!touch) pick(+b.dataset.s);
    };
    if (touch)
      b.addEventListener('pointerdown', () => {
        pick(+b.dataset.s);
        cast();
      });
    drags(b);
  });
  // the broom: flight follows the view, and stepping off in the air means a slow fall
  const mount = () => {
    if (busy || ride || room || !started) return;
    if (play.rest) play.stand(pos);
    flying = !flying;
    hero.fly = flying;
    $('broomT').textContent = flying ? T.land : T.broom;
    document.body.classList.toggle('fly', flying);
    radio.sfx('fly');
    if (flying) {
      onRoof = false;
      vy = 3;
      ground = false;
      rise = 0;
      if (touch) {
        rise = pos.y + 5;
        for (let x = -30; x <= 30; x += 5)
          for (let z = -30; z <= 30; z += 5) rise = Math.max(rise, (G.roof(pos.x + x, pos.z + z)?.top || 0) + 3);
      }
      if (!mount.told) {
        mount.told = true;
        hint(one() ? T.fly1 : touch ? T.flyT : T.fly, 6500);
      }
    } else {
      vy = Math.min(0, vy);
      ground = false;
      me.m.rotation.x = 0;
    }
  };
  const hint = (t, ms = 5000) => {
    $('hint').textContent = t;
    $('hint').classList.add('on');
    clearTimeout(hint.t);
    hint.t = setTimeout(() => $('hint').classList.remove('on'), ms);
  };
  $('broom').onclick = mount;
  drags($('broom'));
  for (const [id, k] of [
    ['rise', 'Space'],
    ['sink', 'KeyC'],
  ])
    drags(
      $(id),
      () => (K[k] = 1),
      () => (K[k] = 0),
    );
  const LOOKS = {
      cloak: ['#1c5660', '#6a2c4f', '#8f3b1f', '#26345f', '#3f5a2c'],
      trail: ['#ffb14d', '#59e0cf', '#ff7a9c', '#c7a2ff', '#eaf6ff'],
      hat: [
        ['#22423f', '#ff8a2e'],
        ['#6a2c4f', '#ffd27a'],
        ['#8f3b1f', '#59e0cf'],
        ['#22262b', '#e8e2d4'],
      ],
    },
    look1 = { cloak: 0, trail: 0, hat: 0 };
  const wear = (id) => {
    const L = LOOKS[id],
      q = L[(look1[id] = (look1[id] + 1) % L.length)];
    if (id === 'cloak') hero.col.value.set(q);
    if (id === 'trail') hero.trail.set(q);
    if (id === 'hat') {
      hero.hat.geometry.dispose();
      hero.hat.geometry = HAT(...q);
    }
    magic.fx.burst(new THREE.Vector3(pos.x, pos.y + 1.2, pos.z), 50, 3, id === 'trail' ? q : '#ffe2a6', 1.2);
    radio.sfx('show');
  };
  const { liftTop, liftIn } = venue,
    nearLift = () =>
      Math.hypot(pos.x - (onRoof ? liftTop : liftIn).x, pos.z - (onRoof ? liftTop : liftIn).z) < 1.9 &&
      (onRoof || room);
  // the call button of a stop is offered to a waiting player while no tram is near
  const callable = () => {
    if (pos.y > 1.5) return false;
    const e = trams.eta(pos);
    return e !== null && e > 18;
  };
  if (skin.plain) {
    quest.R.forEach((r) => r.g.scale.setScalar(1e-4));
    air.dust.scale.setScalar(0);
    air.dust.visible = false;
  } // the ordinary look has no lanterns to find
  const play = new Play({
    cam,
    yaw: () => yaw,
    scene,
    G,
    wares,
    roofs,
    lamps,
    radio,
    pos,
    me,
    hero,
    ru,
    hint,
    toast: (a, b) => toast(a, b),
    wear,
    cycle,
    count: () => count(),
    fx: magic.fx,
    ground: () => ground && !flying,
    speed: () => Math.hypot(vel.x, vel.z),
    clock: () => U.uTime.value,
  });
  const press = new Press({
    scene,
    cam,
    comp,
    renderer,
    size,
    G,
    w,
    B,
    skin,
    quest,
    trams,
    crowd,
    roofs,
    play,
    pos,
    me,
    lamps,
    ru,
    radio,
    hint,
    note: (r) => card(r, true),
    sign: (q) => past.reveal(q),
    fx: magic.fx,
    trees,
    done: JUMP?.walk,
    lantern: { x: 115.6, z: -314.6 },
    canFly: skin.name === 'magic',
    flying: () => flying,
    riding: () => !!ride,
    blocked: () => busy || map.on || (fly > 0 && !test),
  });
  const turn1 = new Turn(scene, G, !skin.plain),
    TURN = ru
      ? { real: 'Коснуться странного фонаря', magic: 'Погасить волшебство' }
      : { real: 'Touch the strange lantern', magic: 'Put the magic out' };
  const swap = new Change({
    scene,
    me,
    crowd,
    hero,
    fx: magic.fx,
    plain: skin.plain,
    at: turn1,
    renderer,
    boom: () => radio.sfx('light'),
    compile: (L) => {
      const g = new THREE.Group();
      for (const o of L) g.add(o.clone());
      g.traverse((o) => {
        o.visible = true;
      });
      try {
        renderer.compileAsync(g, cam, scene)?.catch?.(() => {});
      } catch {}
    },
  });
  const change = () => {
    if (turn1.go) return;
    turn1.go = 1;
    for (const k in K) K[k] = false;
    joy.x = joy.y = 0;
    radio.sfx('show');
    swap.start(() => {
      comp.render();
      if (
        !turn1.leave(cv, cam, {
          w: skin.plain ? 'magic' : 'real',
          p: [pos.x, pos.z],
          yaw,
          pitch,
          mode,
          ry: +me.m.rotation.y.toFixed(3),
          folk: swap.folk(pos),
          walk: [...press.mem.walk, 'lantern'],
          found: skin.plain ? JUMP?.found : [...quest.found],
          lit: skin.plain ? JUMP?.lit : lamps.L.map((l, i) => (l.lit ? i : -1)).filter((i) => i >= 0),
        })
      ) {
        turn1.go = turn1.k = 0;
      }
    });
  };
  const offer = () =>
    flying
      ? ''
      : !ride && !room && !onRoof && !play.rest && turn1.near(pos)
        ? TURN[skin.name]
        : play.rest
          ? play.offer(pos)
          : magic.stall()
            ? T[magic.stall().id]
            : ride
              ? ride.t.wait > 0.3
                ? T.off
                : ''
              : nearLift()
                ? onRoof
                  ? T.down
                  : T.up
                : !onRoof && !room
                  ? pos.y < 1.5 && trams.board(pos)
                    ? T.on
                    : (!skin.plain && play.offer(pos)) || (callable() ? T.call : '')
                  : '';
  async function act() {
    if (busy || flying || turn1.go) return;
    if (!ride && !room && !onRoof && !play.rest && turn1.near(pos)) return change();
    if (play.rest) {
      play.act(pos);
      return;
    }
    const shop = !ride && magic.stall();
    if (shop) return wear(shop.id);
    if (ride) {
      if (ride.t.wait <= 0.3) return;
      const q = trams.leave(ride);
      ride = null;
      pos.set(q.x, 0.2, q.z);
      G.collide(pos, 0.32);
      vy = 0;
      ground = true;
      vel.set(0, 0, 0);
      return;
    }
    if (!nearLift()) {
      const c = !onRoof && !room && pos.y < 1.5 && trams.board(pos);
      if (c) {
        ride = c;
        const s = Math.sign((pos.x - c.x) * Math.cos(c.ry) - (pos.z - c.z) * Math.sin(c.ry)) || 1;
        seat(s);
        toast(T.tram, T.ride);
      } else if (!onRoof && !room && play.act(pos)) return;
      else if (!onRoof && !room && callable()) {
        trams.call(trams.nearest(pos));
        radio.chime?.();
        toast(T.came, '');
      }
      return;
    }
    busy = true;
    $('fade').classList.add('on');
    await new Promise((r) => setTimeout(r, 420));
    onRoof = !onRoof;
    const q = onRoof ? liftTop : liftIn;
    pos.set(q.x, onRoof ? venue.Y + 0.1 : 0.18, q.z);
    vy = 0;
    yaw = venue.ry + Math.PI * (onRoof ? 1 : 0) + (onRoof ? 0 : -1.57);
    me.m.rotation.y = yaw + Math.PI;
    toast(onRoof ? T.roof : T.bar, '');
    $('fade').classList.remove('on');
    busy = false;
  }
  // on board: rp is the place in the train, x across and u along it (see saloon.js)
  let rideRy = 0,
    out = false;
  const rp = { x: 0, u: 0 },
    seat = (side = 1) => {
      rp.u = -ride.i * GAP + (ride.i === 0 ? -0.7 : ride.i === CARS - 1 ? 0.7 : 0);
      rp.x = side * 0.45;
      aboard();
      view0(side);
      me.m.rotation.y = ride.ry - side * 0.5;
      vel.set(0, 0, 0);
    };
  const view0 = (side = rp.x < 0 ? -1 : 1) => {
      rideRy = ride.ry;
      out = false;
      yaw = ride.ry + Math.PI - side * 0.42;
      pitch = 0.12;
    },
    aboard = () => {
      ride = Saloon.place(trams.train(ride.t), rp.x, rp.u, pos);
      pos.y = FLOOR + 0.025;
    };
  // as in the main game: a button leads to the nearest tram stop
  $('tramB').onclick = () => {
    if (busy || ride || onRoof || room || !started) return;
    if (play.rest) play.stand(pos);
    if (flying) mount();
    const q = trams.nearest(pos),
      p = trams.platform(q);
    pos.set(p.x, 0.2, p.z);
    G.collide(pos, 0.32);
    vel.set(0, 0, 0);
    vy = 0;
    lookAt.copy(pos);
    trees.last.x = 1e9;
    yaw = p.ry + Math.PI;
    pitch = 0.06;
    trams.hurry(q, 55);
    toast(q.he, q.en, q.ar);
    $('tramB').blur();
  };
  $('viewB').onclick = () => {
    out = !out;
    if (!out && ride) view0();
  };
  const eta = () => {
    const m = play.status();
    if (m) return m;
    if (ride || onRoof || room || flying) return '';
    const e = trams.eta(pos);
    return e === null ? '' : e < 1 ? T.here : `${T.wait} ${Math.ceil(e)} ${T.sec}`;
  };
  const count = () => {
      $('n').textContent = quest.found.size;
      $('ln').textContent = lamps.count.toLocaleString(ru ? 'ru' : 'en');
      $('lt').textContent = lamps.L.length.toLocaleString(ru ? 'ru' : 'en');
    },
    card = (r, open = false) => {
      card.r = r;
      card.open = open;
      $('hint').classList.remove('on');
      const p = r.p,
        l = hist ? 'ru' : 'en',
        [h, b] = p[l],
        q = p.past;
      $('sh').textContent = h;
      $('sa').textContent = [p.he, p.addr && `Jerusalem Blvd ${p.addr}`].filter(Boolean).join(' · ');
      $('sb').textContent = b;
      $('sp').hidden = !open;
      $('sr').hidden = open;
      $('sr').textContent = hist
        ? 'Что здесь было раньше? Заклинание «Проявление» рядом с домом'
        : 'What was here before? Cast Reveal next to the house';
      if (open) {
        $('sy').textContent = [q.y, q[l][0]].filter(Boolean).join(' · ');
        $('st').textContent = q[l][1];
      }
      $('story').lang = l;
      $('story').classList.add('on');
      clearTimeout(card.t);
      card.t = setTimeout(() => shut(), open ? 24000 : 15000);
      $('again').hidden = true;
    },
    shut = (by) => {
      clearTimeout(card.t);
      $('story').classList.remove('on');
      if (by && card.r) read.add(card.r.p.id + (card.open ? '+' : ''));
      if (card.r) {
        $('againT').textContent = $('sh').textContent;
        $('again').hidden = false;
      }
    },
    note = () => {
      if (!card.r) return;
      $('story').classList.contains('on') ? shut(1) : card(card.r, card.open);
    },
    read = new Set();
  $('shut').onclick = () => shut(1);
  $('again').onclick = note;
  // language of the history notes, separate from the language of the game
  let hist = ru;
  try {
    const s = localStorage.getItem('jaffa-notes2');
    if (s) hist = s === 'ru';
  } catch {}
  const setHist = (v) => {
    hist = v;
    $('lang').textContent = `${T.notes}: ${v ? 'RU' : 'EN'}`;
    try {
      (v === ru && !setHist.k) || localStorage.setItem('jaffa-notes2', v ? 'ru' : 'en');
    } catch {}
    if ($('story').classList.contains('on') && card.r) card(card.r, card.open);
  };
  setHist(hist);
  $('lang').onclick = () => {
    setHist.k = 1;
    setHist(!hist);
  };
  const past = new Past(scene, quest);
  let tt;
  const toast = (a, b = '', c = '', n = '') => {
    $('place').textContent = n ? `${a} ${n}` : a;
    $('place2').textContent = n && b ? `${b} ${n}` : b;
    $('place3').textContent = c && n ? `${c} ${n}` : c;
    $('toast').classList.add('on');
    clearTimeout(tt);
    tt = setTimeout(() => $('toast').classList.remove('on'), 3800);
  };

  magic.on.place = (P) => {
    count();
    pend = P.q;
    snap = 1.3;
    card(P.q);
    if (quest.found.size === 7) {
      bright = 1;
      for (const l of lamps.L)
        if (!l.lit) {
          l.lit = true;
          lamps.count++;
        }
      setTimeout(() => hint(T.all, 9000), 4000);
    }
  };
  magic.on.note = (k) => {
    count();
    if (k === 'market') {
      toast(T.market, T.market2);
    }
  };
  // the large map: M or a tap on the small one; a marked place stays on the small map and in the task line
  const trail = [],
    walks = () => {
      for (const o of crowd.a) {
        if (o.x > 1e8) {
          o.tr = null;
          continue;
        }
        const t = (o.tr ||= []),
          e = t.at(-1);
        if (e && Math.hypot(e[0] - o.x, e[1] - o.z) > 20) t.length = 0;
        if (!e || Math.hypot(e[0] - o.x, e[1] - o.z) > 0.8) {
          t.push([o.x, o.z, o.p.m.rotation.y]);
          if (t.length > 24) t.shift();
        }
      }
    },
    folk = () => {
      walks();
      return crowd.a.filter((o) => o.tr?.length).map((o) => ({ n: NAMES[o.p.cast][ru ? 1 : 0], t: o.tr }));
    };
  const map = new BigMap({
    w,
    B,
    onTarget: (q) => q && press.walk.pick(q.id),
    folk,
    trail: () => trail,
    lit: () => lamps.L.filter((l) => l.lit).map((l) => [l.x, l.z]),
    me: () => ({ x: pos.x, z: pos.z, a: me.m.rotation.y }),
    text: {
      title: T.chart,
      close: T.close,
      me: T.here0,
      mark: T.mark,
      unmark: T.unmark,
      m: ru ? 'м' : 'm',
      north: ru ? 'С ↑' : 'N ↑',
      far: (d) => `${d.toLocaleString(ru ? 'ru' : 'en')} ${ru ? 'м от тебя' : 'm from you'}`,
      font: '"Alegreya Sans",Rubik,sans-serif',
    },
    pins: () => [
      ...press.walk.pins(
        quest.R.map((r) => ({
          id: r.p.id,
          x: r.x,
          z: r.z,
          name: r.p[ru ? 'ru' : 'en'][0],
          note: [r.p.addr && `Jerusalem Blvd ${r.p.addr}`, quest.found.has(r.p.id) ? T.lit : '']
            .filter(Boolean)
            .join(' · '),
          color: '#ffc766',
          kind: 'place',
          done: quest.found.has(r.p.id),
        })),
      ),
      ...trams.stops.map((q, i) => ({
        id: 'stop' + i,
        x: q.x,
        z: q.z,
        name: ru ? q.en || q.he : q.en || q.he,
        note: T.tram,
        color: '#e5484d',
        kind: 'stop',
      })),
      ...roofs.beacons.map((b) => ({
        id: 'beacon',
        x: b.x,
        z: b.z,
        name: `${play.T.beacon} ${b.n}`,
        note: b.lit ? T.lit : '',
        color: '#ffb14d',
        kind: 'extra',
        done: b.lit,
      })),
      ...(magic.mk.on
        ? [
            {
              id: 'market',
              x: magic.mk.c.x,
              z: magic.mk.c.z,
              name: T.market0,
              note: '',
              color: '#59e0cf',
              kind: 'extra',
            },
          ]
        : []),
    ],
  });
  map.onOpen = () => {
    for (const k in K) K[k] = 0;
    joy.x = joy.y = 0;
    ptr.clear();
    document.exitPointerLock?.();
    $('map').setAttribute('aria-expanded', true);
  };
  map.onClose = () => $('map').setAttribute('aria-expanded', false);
  $('map').addEventListener('click', () => started && map.open());
  // minimap
  const mc = $('map'),
    mg = mc.getContext('2d');
  const MS = 168;
  mc.width = mc.height = MS * 2;
  const sheet = chart(w, B, [G.x0, G.z0, G.x0 + G.W, G.z0 + G.H]),
    R0 = MS / 2,
    RI = R0 - 17,
    OY = 13;
  const mini = () => {
    mg.setTransform(2, 0, 0, 2, 0, 0);
    mg.clearRect(0, 0, MS, MS);
    mg.save();
    mg.beginPath();
    mg.arc(R0, R0, RI + 2, 0, 7);
    mg.clip();
    mg.fillStyle = INK.paper;
    mg.fillRect(0, 0, MS, MS);
    mg.translate(R0, R0 + OY);
    mg.rotate(yaw);
    const s = 1.05;
    mg.scale(s, s);
    mg.translate(-pos.x, -pos.z);
    mg.imageSmoothingQuality = 'high';
    mg.drawImage(sheet, G.x0, G.z0, G.W, G.H);
    mg.restore();
    // who walks where: footprints
    const e = trail.at(-1);
    if (started && !ride && (!e || Math.hypot(e[0] - pos.x, e[1] - pos.z) > 0.9)) {
      trail.push([pos.x, pos.z, me.m.rotation.y]);
      if (trail.length > 400) trail.shift();
    }
    const a = yaw,
      m = RI - 7,
      at = (x, z) => {
        const X = x - pos.x,
          Z = z - pos.z;
        return [(X * Math.cos(a) - Z * Math.sin(a)) * 1.05, (X * Math.sin(a) + Z * Math.cos(a)) * 1.05 + OY];
      },
      place = (x, z, far) => {
        let [mx, my] = at(x, z);
        const l = Math.hypot(mx, my);
        if (l > m) {
          if (!far) return null;
          mx *= m / l;
          my *= m / l;
        }
        return [R0 + mx, R0 + my, l > m];
      },
      dot = (x, z, col, r, far) => {
        const q = place(x, z, far);
        if (!q) return;
        mg.fillStyle = col;
        mg.strokeStyle = INK.ink;
        mg.lineWidth = 1.5;
        mg.beginPath();
        mg.arc(q[0], q[1], r, 0, 7);
        mg.fill();
        mg.stroke();
      };
    walks();
    const steps = (t, col, gap) => {
      let l = null,
        n = 0;
      for (let i = t.length - 1; i >= 0; i--) {
        const q = place(t[i][0], t[i][1]);
        if (!q) continue;
        if (l && Math.hypot(q[0] - l[0], q[1] - l[1]) < gap) continue;
        l = q;
        if (++n > 7) break;
        feet(mg, q[0], q[1], yaw - t[i][2] + Math.PI, 5, 1.1 - n * 0.13, col);
      }
    };
    for (const o of crowd.a) if (o.tr) steps(o.tr, INK.ink, 9);
    steps(trail, INK.red, 9);
    for (const q of trams.stops) {
      const p = place(q.x, q.z, true);
      icon(mg, 'stop', p[0], p[1], p[2] ? 22 : 30);
    }
    for (const c of trams.cars) if (!c.hide && c.i % 2 === 0) dot(c.x, c.z, '#ff5a5a', 3);
    const nr = quest.nearest(pos);
    for (const l of lamps.L)
      if (l.lit && Math.abs(l.x - pos.x) < 85 && Math.abs(l.z - pos.z) < 85) {
        const q = place(l.x, l.z);
        if (q) {
          mg.fillStyle = 'rgba(255,160,40,.35)';
          mg.beginPath();
          mg.arc(q[0], q[1], 6, 0, 7);
          mg.fill();
          mg.fillStyle = INK.gold;
          mg.fillRect(q[0] - 1.2, q[1] - 1.2, 2.4, 2.4);
        }
      }
    for (const r of quest.R) {
      const lit = quest.found.has(r.p.id),
        p = place(r.x, r.z, !lit && r === nr?.r);
      if (p) icon(mg, r.p.id, p[0], p[1] + 9, p[2] ? 20 : 26, lit);
    }
    for (const b of roofs.beacons) {
      const q = place(b.x, b.z);
      if (q) icon(mg, 'beacon', q[0], q[1] + 7, 21, b.lit);
    }
    if (map.target) dot(map.target.x, map.target.z, '#fff1cf', 8, true);
    if (magic.mk.on) dot(magic.mk.c.x, magic.mk.c.z, '#59e0cf', 7, true);
    if (!nr) dot(venue.c.x, venue.c.z, '#ff4fa3', 7, true);
    const P = magic.near(),
      tk = P && T[P.open ? 'open' : P.t.top ? 'top' : P.t.k];
    $('goal').textContent = tk
      ? tk + (P.open ? '' : ` (${T.left}: ${P.left})`)
      : nr
        ? `${T.near}: ${Math.round(nr.d)} ${ru ? 'м' : 'm'}`
        : T[quest.shown ? 'done' : 'all'];
    mg.save();
    mg.translate(R0, R0 + OY);
    mg.rotate(yaw - me.m.rotation.y + Math.PI);
    mg.shadowColor = '#ffb23a';
    mg.shadowBlur = 10;
    mg.fillStyle = '#ffb23a';
    mg.strokeStyle = INK.ink;
    mg.lineWidth = 1.5;
    mg.beginPath();
    mg.moveTo(0, -10);
    mg.lineTo(7, 7.5);
    mg.lineTo(0, 3.5);
    mg.lineTo(-7, 7.5);
    mg.closePath();
    mg.fill();
    mg.shadowBlur = 0;
    mg.stroke();
    mg.restore();
    // shade at the rim, then a brass compass case that turns with the view
    {
      const q = mg.createRadialGradient(R0, R0, RI * 0.6, R0, R0, RI + 2);
      q.addColorStop(0, 'rgba(80,40,10,0)');
      q.addColorStop(1, 'rgba(60,28,5,.6)');
      mg.fillStyle = q;
      mg.beginPath();
      mg.arc(R0, R0, RI + 2, 0, 7);
      mg.fill();
      const b = mg.createLinearGradient(0, 0, MS, MS);
      for (const [t, c] of [
        [0, '#f3cd83'],
        [0.3, '#a8702a'],
        [0.55, '#e0ab55'],
        [0.8, '#7a4c18'],
        [1, '#c99342'],
      ])
        b.addColorStop(t, c);
      mg.strokeStyle = b;
      mg.lineWidth = 14;
      mg.beginPath();
      mg.arc(R0, R0, R0 - 9, 0, 7);
      mg.stroke();
      mg.strokeStyle = '#3a2210';
      mg.lineWidth = 1.2;
      for (const r of [R0 - 2, R0 - 16]) {
        mg.beginPath();
        mg.arc(R0, R0, r, 0, 7);
        mg.stroke();
      }
      mg.save();
      mg.translate(R0, R0);
      mg.rotate(yaw);
      for (let i = 0; i < 48; i++) {
        const l = i % 12 ? (i % 6 ? 3 : 5) : 0;
        mg.rotate(Math.PI / 24);
        if (l) {
          mg.beginPath();
          mg.moveTo(0, -R0 + 5);
          mg.lineTo(0, -R0 + 5 + l);
          mg.stroke();
        }
      }
      mg.font = '400 13px "Yeseva One",Georgia,serif';
      mg.textAlign = 'center';
      mg.textBaseline = 'middle';
      (ru ? 'СВЮЗ' : 'NESW').split('').forEach((c, i) => {
        mg.save();
        mg.rotate((i * Math.PI) / 2);
        mg.fillStyle = i ? '#2e1808' : '#9c1c10';
        mg.fillText(c, 0, -R0 + 9.5);
        mg.restore();
      });
      mg.restore();
    }
  };
  let street = '';
  const where = () => {
    if (onRoof || ride || room || pos.y > 12) return;
    let b = 15,
      n;
    for (const s of w.names)
      for (let i = 0; i + 3 < s[2].length; i += 2) {
        const ax = s[2][i] / 10,
          az = s[2][i + 1] / 10,
          X = s[2][i + 2] / 10 - ax,
          Z = s[2][i + 3] / 10 - az,
          t = Math.max(0, Math.min(1, ((pos.x - ax) * X + (pos.z - az) * Z) / (X * X + Z * Z || 1))),
          d = Math.hypot(ax + X * t - pos.x, az + Z * t - pos.z) + (s[0] === street ? -4 : 0);
        if (d < b) {
          b = d;
          n = s;
        }
      }
    const h = n && house(n[0]);
    if (n && (n[0] !== street || (h && h !== num && now0() - told > 5000))) {
      street = n[0];
      num = h;
      told = now0();
      toast(n[0], n[1], n[3], h);
    }
  };
  // the nearest house number that belongs to this street
  let num = '',
    told = 0;
  const now0 = () => performance.now(),
    house = (he) => {
      const k = w.streets.indexOf(he);
      let b = 17,
        r = '';
      for (const q of w.nums)
        if (q[4] === k) {
          const d = Math.hypot(q[0] / 10 - pos.x, q[1] / 10 - pos.z);
          if (d < b) {
            b = d;
            r = q[3];
          }
        }
      return r;
    };

  trams.inn.eye = cam.position;
  const target = new THREE.Vector3(),
    f = new THREE.Vector3(),
    eye = new THREE.Vector3(),
    lookAt = new THREE.Vector3().copy(pos);
  let lift = 0,
    swing = 0,
    acc = 0,
    slow = 0,
    gaps = [],
    sum = 0,
    tries = 0,
    fpsT = performance.now(),
    trial = null,
    climb = null,
    most1 = 4,
    floor = 0,
    top = most,
    easy = 0,
    since0 = 0,
    again = 0,
    probe = null,
    wait = 6;
  const meter =
    /fps/.test(location.hash) &&
    document.body.appendChild(
      Object.assign(document.createElement('div'), {
        style:
          'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:99;font:600 15px monospace;color:#fff;background:#000a;padding:4px 8px;pointer-events:none',
      }),
    );
  me.m.rotation.y = yaw + Math.PI;
  // what the player stands on: street, any roof of the district or a platform of the market
  const floorAt = () => {
    let r = G.roof(pos.x, pos.z);
    if (r?.deck && pos.y < r.top - 1.1) r = r.below;
    return r && pos.y > r.top - 1.1 ? r.top : G.ground(pos.x, pos.z, pos.y) + (G.at(pos.x, pos.z) === 1 ? 0 : 0.2);
  };
  // ground under any point near the player, asked by the feet of the new hero
  function floorNear(x, z) {
    let r = G.roof(x, z);
    if (r?.deck && pos.y < r.top - 1.1) r = r.below;
    return r && pos.y > r.top - 1.1 ? r.top : G.ground(x, z, pos.y) + (G.at(x, z) === 1 ? 0 : 0.2);
  }
  const RUN = 6.6;
  const mount1 = () => {
    flying = hero.fly = false;
    $('broomT').textContent = T.broom;
    document.body.classList.remove('fly');
    me.m.rotation.x = 0;
  };
  let bank = 0,
    tilt = 0;
  const flightPose = (dt) => {
    me.sit(1.02);
    const a = me.m.rotation.y,
      d = Math.atan2(Math.sin(a - turn), Math.cos(a - turn)) / Math.max(dt, 0.001);
    turn = a;
    bank += (Math.max(-0.6, Math.min(0.6, -d * 0.22)) - bank) * Math.min(1, dt * 4);
    tilt +=
      (Math.max(-0.5, Math.min(0.5, -vy * 0.045)) + Math.min(0.12, vel.length() * 0.008) - tilt) * Math.min(1, dt * 4);
    me.m.rotation.set(tilt, a, bank);
    me.m.position.y += Math.sin(U.uTime.value * 2.2) * 0.05;
  };
  let held1 = 1,
    cullT = 0,
    cullA = 0;
  function step(dt) {
    U.uTime.value += dt;
    turn1.update(dt, U.uTime.value);
    {
      const d = Math.hypot(pos.x - turn1.x, pos.z - turn1.z);
      if (started && d < 90) fetchOther(OTHER[skin.name]);
      if (started && d < 32) swap.warm();
    }
    square.update(dt, pos, U.uTime.value);
    life?.update(U.uTime.value, dt, pos);
    if ((cullT -= dt) < 0 || Math.abs(yaw - cullA) > 0.35) {
      cullT = 0.25;
      cullA = yaw;
      cull(pos, yaw);
    }
    past.update(dt);
    trams.inside = !!ride && !out;
    trams.update(dt, pos, ride?.t);
    quest.found.size < 7 ||
      !room ||
      venue.vestibule(pos) ||
      ((venue.beam.visible = true), $('story').classList.remove('on'), quest.film(dt) && (quest.shown = true));
    lamps.update(dt, pos);
    if (dark) {
      const W = U.uWave.value;
      W.z = bright ? Math.max(0, W.z - dt * 260) : Math.min(1700, W.z + dt * (14 + W.z * 0.9));
      if (bright && !W.z) {
        W.w = 0;
        dark = 0;
      }
    }
    let mx = (K.KeyD || K.ArrowRight ? 1 : 0) - (K.KeyA || K.ArrowLeft ? 1 : 0) + joy.x,
      mz = (K.KeyS || K.ArrowDown ? 1 : 0) - (K.KeyW || K.ArrowUp ? 1 : 0) + joy.y,
      m = Math.min(1, Math.hypot(mx, mz));
    const S1 = solo() && !ride,
      held = S1 && joy.x * joy.x + joy.y * joy.y > 0.01;
    if (S1) {
      if (held) yaw -= joy.x * Math.abs(joy.x) * 1.9 * dt;
      mx = 0;
      mz = held ? -1 : 0;
      m = held ? 0.8 : 0;
      pitch += (0.12 - pitch) * Math.min(1, dt * 1.5);
    }
    if (turn1.go) mx = mz = m = 0;
    if (rise && (pos.y > rise - 1 || K.KeyC)) rise = 0;
    if (rise) {
      m *= 0.25;
      pitch += (0.1 - pitch) * Math.min(1, dt * 4);
    }
    const push = Math.hypot(joy.x, joy.y),
      runs = !(K.ShiftLeft || K.ShiftRight || (push > 0 && push < 0.95)),
      sp =
        m > 0.08
          ? flying
            ? (K.ShiftLeft || K.ShiftRight ? 23 : 14) * m
            : ride
              ? 2.1
              : runs
                ? room
                  ? 4
                  : play.run
                    ? 12.5
                    : RUN
                : (me.own ? 1.6 : 2.1) * Math.max(0.5, m) +
                  (room ? 2.4 : RUN - 1.6) * Math.min(1, Math.max(0, (push - 0.7) / 0.25)) ** 1.5
          : 0;
    // yaw is where the camera sits; walking forward goes away from it
    const s = Math.sin(yaw),
      c = Math.cos(yaw),
      n = Math.hypot(mx, mz) || 1;
    f.set(((mz * s + mx * c) / n) * sp, 0, ((mz * c - mx * s) / n) * sp);
    if (me.own && !flying && !ride && ground) me.steer(dt, vel, f, true);
    else vel.lerp(f, 1 - Math.exp(-dt * (flying ? 2.2 : ground ? 10 : 2)));
    if (sp && !(me.own && !flying && !ride && ground)) {
      const a = Math.atan2(f.x, f.z),
        d = a - me.m.rotation.y;
      me.m.rotation.y += Math.atan2(Math.sin(d), Math.cos(d)) * (1 - Math.exp(-dt * 11));
    }
    if (ride) {
      // the floor moves: walk in the train's own coordinates and turn with it
      const a = ride.ry,
        da = Math.atan2(Math.sin(a - rideRy), Math.cos(a - rideRy));
      rideRy = a;
      yaw += da;
      me.m.rotation.y += da;
      if (!out)
        Saloon.walk(
          rp,
          (vel.x * Math.cos(a) - vel.z * Math.sin(a)) * dt,
          (vel.x * Math.sin(a) + vel.z * Math.cos(a)) * dt,
        );
      aboard();
      me.m.position.copy(pos);
      me.m.rotation.z = 0;
      me.pose(dt, out ? 0 : vel.length(), false, false, true);
      hero.update(dt, true, true, true);
      magic.update(dt, hero);
      wonder.update(dt, room);
      wares.update(dt, pos, room);
      play.update(dt, pos, true);
      hero.cloak.visible = hero.lan.visible = !out;
      crowd.update(dt, pos);
      keepers.update(dt, pos);
      kit.update(dt, pos);
      riders.update(dt, pos);
      traffic.update(dt, { x: pos.x, y: 9, z: pos.z }, trams.cars);
      trees.update(pos);
      env.update(dt, pos, cam);
      air.update(dt, cam);
      return;
    }
    if (play.rest) {
      if (sp || K.Space) play.stand(pos);
      else {
        me.m.rotation.z = 0;
        me.pose(dt, 0, false);
        play.pose(dt, pos);
        vel.set(0, 0, 0);
        vy = 0;
        ground = true;
        hero.update(dt, true, false);
        magic.update(dt, hero);
        wares.update(dt, pos, false);
        play.update(dt, pos, false);
        crowd.update(dt, pos);
        keepers.update(dt, pos);
        kit.update(dt, pos);
        riders.update(dt, pos);
        traffic.update(dt, pos, trams.cars);
        trees.update(pos);
        env.update(dt, pos, cam);
        air.update(dt, cam);
        return;
      }
    }
    const px = pos.x,
      pz = pos.z,
      N = Math.max(1, Math.ceil((vel.length() * dt) / 0.2));
    for (let i = 0; i < N; i++) {
      pos.x += (vel.x * dt) / N;
      pos.z += (vel.z * dt) / N;
      if (onRoof) venue.roofCollide(pos, 0.35);
      else {
        if (pos.y < 2.5) {
          traffic.push(pos);
          trams.push(pos);
        }
        G.collide(pos, 0.32);
        roofs.collide(pos, 0.28);
        if (room) venue.hallCollide(pos, 0.3);
      }
    }
    {
      const v = vel.length(),
        q = Math.hypot(pos.x - px, pos.z - pz) / Math.max(dt, 0.001);
      held1 += ((v > 0.4 && q < v * 0.85 ? q / v : 1) - held1) * (1 - Math.exp(-dt * 12));
    } // held by a wall: the legs slow down with the body
    room = !onRoof && pos.y < 6 && venue.inRoom(pos);
    if (room && flying) mount1();
    // safety net: never end a step deep inside a house
    if (
      !onRoof &&
      !room &&
      pos.y < floorAt() - 0.5 &&
      [
        [0.4, 0],
        [-0.4, 0],
        [0, 0.4],
        [0, -0.4],
      ].every((q) => G.at(pos.x + q[0], pos.z + q[1]) === 2)
    ) {
      pos.x = px;
      pos.z = pz;
      vel.set(0, 0, 0);
    }
    const gy = onRoof ? venue.Y + 0.1 : room ? 0.18 : floorAt();
    if (flying) {
      // height follows the look: ahead and up when the camera looks up
      const fw = Math.max(-1, Math.min(1, -mz)),
        want =
          (rise ? 9 : S1 ? (held ? -joy.y * 7 : 0) : -Math.sin(pitch - 0.1) * fw * sp * 1.15) +
          (K.Space ? 8 : 0) -
          (K.KeyC || K.ControlLeft ? 8 : 0);
      vy += (want - vy) * (1 - Math.exp(-dt * 3.2));
      pos.y += vy * dt;
      if (pos.y < gy + 0.12) {
        pos.y = gy + 0.12;
        vy = Math.max(0, vy);
      }
      if (pos.y > 85) {
        pos.y = 85;
        vy = Math.min(0, vy);
      }
    } else {
      if (ground && pos.y > gy + 0.7) {
        ground = false;
        vy = 0;
      }
      if (ground && K.Space) {
        vy = play.jump ? 11.4 : 4.6;
        ground = false;
      }
      if (!ground) {
        vy = play.jump ? Math.max(-4, vy - 5.6 * dt) : Math.max(-7.5, vy - 12.5 * dt);
        pos.y += vy * dt;
        if (pos.y <= gy && vy < 0) {
          pos.y = gy;
          ground = true;
          vy = 0;
        }
      } else pos.y += (gy - pos.y) * Math.min(1, dt * 16);
    }
    me.flat = room || onRoof || flying;
    me.m.position.copy(pos);
    me.pose(dt, flying ? 0 : Math.hypot(vel.x, vel.z) * held1, !flying && !ground);
    if (flying) flightPose(dt);
    else {
      const a = me.m.rotation.y,
        d = Math.atan2(Math.sin(a - turn), Math.cos(a - turn)) / Math.max(dt, 0.001);
      turn = a;
      lean +=
        (Math.max(-1, Math.min(1, -d * 0.06)) * Math.min(1, vel.length() / 6) * 0.16 - lean) * Math.min(1, dt * 7);
      if (!me.own) me.m.rotation.z = lean;
    }
    hero.update(dt, true, room);
    magic.update(dt, hero);
    wonder.update(dt, room);
    wares.update(dt, pos, room || onRoof);
    play.update(dt, pos, room || onRoof);
    if (flying && Math.random() < dt * 40) {
      const s2 = Math.sin(me.m.rotation.y),
        c2 = Math.cos(me.m.rotation.y),
        q = () => (Math.random() - 0.5) * 0.5;
      magic.fx.one(
        pos.x - s2 * 1.1 + q() * 0.5,
        pos.y + 0.85 + q() * 0.5,
        pos.z - c2 * 1.1 + q() * 0.5,
        q(),
        -0.35,
        q(),
        1.5,
        0.17,
        hero.trail,
        0.2,
      );
    }
    swap.update(dt, pos);
    crowd.update(dt, pos);
    keepers.update(dt, pos);
    kit.update(dt, pos);
    riders.update(dt, pos);
    traffic.update(dt, pos, trams.cars);
    trees.update(pos);
    thin.update(cam, renderer.domElement.height, me.m);
    env.update(dt, pos, cam);
    air.update(dt, cam);
  }
  // third person inside the carriage: the lens stays between the walls and under the ceiling, and slips through the gangways
  function aboardCam(dt) {
    U.uIndoor.value = 0;
    const T0 = trams.train(ride.t),
      a = yaw - ride.ry,
      cp = Math.cos(pitch),
      H = FLOOR + 1.6,
      bob = Math.sin(U.uTime.value * 9) * 0.004 * Math.min(1, ride.t.v / 6),
      L = (d) => {
        let x = rp.x + Math.sin(a) * cp * d + Math.cos(a) * 0.28 * Math.min(1, d),
          u = rp.u + Math.cos(a) * cp * d - Math.sin(a) * 0.28 * Math.min(1, d),
          y = H - 0.1 + Math.sin(pitch) * d;
        const g = Math.abs(u + Saloon.car(u) * GAP) > 2.7,
          w = g ? 0.7 : 0.98;
        return [Math.max(-w, Math.min(w, x)), Math.max(0.95, Math.min(1.93, y)), u];
      };
    let d = 0.2;
    while (d < 2.3 && Saloon.lens(...L(d + 0.06))) d += 0.06;
    dist += (d - dist) * (1 - Math.exp(-dt * (d < dist ? 14 : 4)));
    dist = Math.min(dist, 2.4);
    const [x, y, u] = L(dist);
    Saloon.place(T0, x, u, cam.position);
    cam.position.y = y + bob;
    const gap = Math.hypot(x - rp.x, u - rp.u),
      F = 1.1;
    target.set(pos.x - Math.sin(yaw) * cp * F, H - 0.1 - Math.sin(pitch) * F, pos.z - Math.cos(yaw) * cp * F);
    if (Math.abs(cam.fov - fov - 10) > 0.1) {
      cam.fov = fov + 10;
      cam.updateProjectionMatrix();
    }
    cam.lookAt(target);
    me.m.visible = gap > 0.55;
    if (fly > 0) fly = 0;
  }
  // near camera between walls (js/camera.js); #oldcam in the address brings the former one back
  const RIG = !location.hash.includes('oldcam');
  let rigMov = [],
    shown = 1;
  const rig = new Rig({
    clear: (a, b) => {
      const lo = 0.3,
        t = G.clear(a, b);
      return b.y < lo && a.y > lo ? Math.min(t, (a.y - lo) / (a.y - b.y)) : t;
    },
    soft: (a, b) => G.soft(a, b, rigMov),
  });
  function camera(dt) {
    if (ride && !out) return aboardCam(dt);
    if (RIG && !ride && !room && !onRoof && !play.rest) {
      U.uIndoor.value = 0;
      rigMov = [...traffic.solid(), ...trams.solid()];
      const v = Math.hypot(vel.x, vel.z);
      rest += dt;
      yaw = rig.update(dt, {
        p: pos,
        yaw,
        pitch,
        sp: v,
        dir: v > 0.4 ? Math.atan2(vel.x, vel.z) : null,
        rest,
        follow: one() && !flying ? 0.75 : 0,
        slope: 0,
        fly: flying,
        base: fov,
        tall: cam.aspect < 1,
      });
      dist = rig.dist;
      lookAt.copy(pos);
      lift = swing = 0;
      cam.position.copy(rig.eye);
      if (Math.abs(cam.fov - rig.fov) > 0.02) {
        cam.fov = rig.fov;
        cam.updateProjectionMatrix();
      }
      {
        const r = G.roof(cam.position.x, cam.position.z),
          q = r?.deck && pos.y < r.top - 1 ? r.below : r;
        if (q && rig.target.y > q.top) cam.position.y = Math.max(cam.position.y, q.top + 0.35);
      }
      cam.lookAt(rig.target.x, rig.target.y, rig.target.z);
      intro(dt);
      me.m.visible = hero.cloak.visible = rig.fade > 0.4;
      return;
    }
    U.uIndoor.value = room ? 1 : 0;
    const sp = Math.hypot(vel.x, vel.z),
      wide = fov + (ride ? 4 : Math.max(0, Math.min(sp, 16) - 2.4) * 1.5);
    if (Math.abs(cam.fov - wide) > 0.02) {
      cam.fov += (wide - cam.fov) * (1 - Math.exp(-dt * 4));
      cam.updateProjectionMatrix();
    }
    const hall = room && !venue.vestibule(pos),
      want = ride ? 13 : flying ? 5.6 : hall ? 3.2 : room ? 2.2 : 4.3,
      k = 1 - Math.exp(-dt * 9),
      sh = flying ? 0.5 : hall ? 1.25 : room ? 0.3 : 0.8;
    ride ? lookAt.copy(pos) : lookAt.lerp(pos, k);
    if (lookAt.distanceTo(pos) > 6) lookAt.copy(pos);
    target.set(
      lookAt.x + Math.cos(yaw) * sh,
      lookAt.y + (ride ? 2.8 : flying ? 1.75 : play.rest ? 1.12 : 1.52 - Math.max(0, sp - 2.4) * 0.05),
      lookAt.z - Math.sin(yaw) * sh,
    );
    const mov = ride || onRoof || room ? [] : [...traffic.solid(), ...trams.solid()];
    // the point over the shoulder must not slip into a wall either: go there from the head of the player
    if (!ride && !onRoof) {
      eye.set(pos.x, target.y, pos.z);
      target.lerpVectors(eye, target.clone(), Math.min(G.clear(eye, target), room ? 1 : G.soft(eye, target, mov)));
    }
    // pressed between the player and an obstacle the camera first swings along the wall or looks over a car, and only then moves in
    const place = (p, a) => {
      const q = Math.cos(p);
      eye.set(target.x + Math.sin(a) * q * want, target.y + Math.sin(p) * want, target.z + Math.cos(a) * q * want);
    };
    let up = 0,
      side = 0;
    if (!ride && !onRoof && !room) {
      const free = (p, a) => {
        place(p, a);
        return want * Math.min(G.clear(target, eye), G.soft(target, eye, mov));
      };
      if (free(pitch, yaw) < 1.9) {
        const g = swing < 0 ? -1 : 1;
        for (const [u, v] of [
          [0, 0.16 * g],
          [0, -0.16 * g],
          [0, 0.34 * g],
          [0, -0.34 * g],
          [0.3, 0],
          [0.3, 0.16 * g],
          [0.3, -0.16 * g],
          [0.3, 0.34 * g],
          [0.3, -0.34 * g],
          [0.55, 0],
          [0.55, 0.2 * g],
          [0.55, -0.2 * g],
          [0.8, 0],
        ])
          if ((!u || pitch + u < 1.25) && free(pitch + u, yaw + v) > 2.4) {
            up = u;
            side = v;
            break;
          }
      }
    }
    lift += (up - lift) * (1 - Math.exp(-dt * (up > lift ? 9 : 3)));
    swing += (side - swing) * (1 - Math.exp(-dt * (side ? 9 : 3)));
    place(pitch + lift, yaw + swing);
    let t = onRoof ? venue.roofClear(target, eye) : G.clear(target, eye);
    const lo = (onRoof ? venue.Y : 0) + 0.3,
      hi = hall ? 6.6 : room ? 3.2 : 1e9;
    if (eye.y < lo) t = Math.min(t, (target.y - lo) / (target.y - eye.y));
    if (eye.y > hi) t = Math.min(t, (hi - target.y) / (eye.y - target.y));
    const d = want * t;
    if (d < dist) dist = d;
    // walls stop the camera at once; trunks, cars and trams that come between push it in quickly but without a jump
    const e = ride || onRoof || room ? d : Math.min(d, want * G.soft(target, eye, mov));
    dist += (e - dist) * (1 - Math.exp(-dt * (e < dist ? 22 : 4)));
    cam.position.lerpVectors(target, eye, dist / want);
    if (!ride && !room && !onRoof) {
      const r = G.roof(cam.position.x, cam.position.z),
        q = r?.deck && pos.y < r.top - 1 ? r.below : r;
      if (q && target.y > q.top) cam.position.y = Math.max(cam.position.y, q.top + 0.35);
    }
    cam.lookAt(target);
    intro(dt);
    me.m.visible = hero.cloak.visible = dist > 0.75 && !ride;
  }
  // opening: a slow glide along the boulevard, which flows into play without a cut
  const g0 = new THREE.Vector3(),
    g1 = new THREE.Vector3(),
    g2 = new THREE.Vector3(),
    q0 = new THREE.Quaternion();
  let gt = 0,
    fly = 1;
  function intro(dt) {
    if (started) fly = Math.max(0, fly - dt / 2.4);
    if (fly <= 0 || (test && !window.glide)) return;
    gt += dt;
    const k = fly * fly * (3 - 2 * fly);
    // from a rooftop above the boulevard: moon, sea, roofs
    const u = calm ? 0 : Math.sin(gt * 0.09) * 3;
    g0.set(-152 + u, 20 + u * 0.3, -314 + u);
    g2.set(-214, 14.5, -322);
    g1.copy(cam.position);
    q0.copy(cam.quaternion);
    cam.position.copy(g0);
    cam.lookAt(g2);
    cam.position.lerpVectors(g1, g0, k);
    cam.position.y += Math.sin(k * Math.PI) * 6;
    cam.quaternion.slerpQuaternions(q0, cam.quaternion.clone(), k);
  }
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let last = performance.now(),
    test = location.hash.startsWith('#test');
  let opening = null,
    even = 0,
    since = 0;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!started) yaw = START + Math.sin(now / 6000) * 0.06;
    step(dt);
    camera(dt);
    press.lens(dt);
    hear(dt);
    spots.update(pos, !document.body.classList.contains('play') || flying || ride || room);
    grade.uniforms.t.value = (now % 997) / 997;
    if (stale) {
      stale = false;
      size();
    }
    /* resizing clears the canvas, so only right before drawing */ shade1.update(dt, pos);
    comp.render();
    if (pend && (snap -= dt) < 0) {
      quest.shot(pend.p.id, cv);
      pend = null;
    }
    {
      const q = started && !ride ? magic.aim() : null,
        R = $('tgt');
      R.hidden = !q;
      if (q) {
        eye.copy(q.p).project(cam);
        if (eye.z > 1) R.hidden = true;
        R.style.transform = `translate(${(eye.x * 0.5 + 0.5) * innerWidth}px,${(0.5 - eye.y * 0.5) * innerHeight}px)`;
        R.style.setProperty('--c', SPELLS[magic.spell].c);
      }
    }
    if ((acc += dt) > 0.06) {
      acc = 0;
      mini();
      if (started && (slow = (slow + 1) % 5) === 0) {
        where();
        const l = offer(),
          e = l && l !== T.call ? '' : eta();
        $('act').hidden = !l;
        if (l) $('actT').textContent = l;
        $('eta').hidden = !e;
        if (e) $('eta').textContent = e;
        $('broom').hidden = !!ride || room;
        $('viewB').hidden = !ride;
        $('tramB').hidden = !!ride || onRoof || room;
      }
    }
    // trade sharpness for smoothness: the pace of the middle frame of a short stretch decides, and the first stretches are short so that
    // a slow machine finds its size within two seconds. A step that did not help (a 30 Hz limit, for instance) is taken back;
    // with time to spare the picture sharpens again, and at full sharpness the edges get real multisampling
    if (started && warm.done && !document.hidden) {
      const now = performance.now(),
        g = now - fpsT;
      fpsT = now;
      since0 ||= now;
      if (g < 250 && now - since0 > 4000) gaps.push(g);
      /* the first seconds are busy with loading and say nothing about the size */ if (
        (sum += g) > (tries < 4 ? 700 : 2000) &&
        gaps.length > 12
      ) {
        const m = gaps.sort((a, b) => a - b)[gaps.length >> 1];
        gaps = [];
        sum = 0;
        tries++;
        const least = low ? Math.min(base, 1.1) : 0.72,
          slowMs = ratio > base + 0.01 ? 19.5 : low ? 27 : 19.5,
          fastMs = ratio < base - 0.01 ? 24 : 17.6;
        again++;
        if (tries % 60 === 0) floor = 0;
        if (low && again > 20 && ratio >= base - 0.01) {
          again = 0;
          top = most;
        } // on a phone sharpness goes first: below the starting size only when there are fewer than 37 frames a second
        if (meter)
          meter.textContent = `${Math.round(1000 / m)} fps  ${m.toFixed(1)} ms  x${ratio.toFixed(2)} of ${devicePixelRatio}`;
        // a low size is checked again from time to time: when the starting size is no slower, the slowness had another cause (loading, a 30 Hz limit)
        if (probe) {
          if (m > 27 && m > probe.m * 1.08) {
            ratio = probe.ratio;
            wait = Math.min(60, wait * 2);
          } else {
            floor = base;
            easy = 0;
          }
          probe = null;
          again = 0;
          stale = true;
        } else if (low && ratio < base - 0.01 && !trial && !climb && again > wait) {
          probe = { m, ratio };
          ratio = base;
          stale = true;
        } else if (trial) {
          if (m > trial.m * 0.94) {
            ratio = trial.ratio;
            view.ao = trial.ao;
            view.samples = trial.samples;
            floor = ratio;
            stale = true;
          }
          trial = null;
        } else if (m > slowMs) {
          easy = 0;
          if (climb) {
            ratio = top = climb.ratio;
            view.samples = climb.samples;
            most1 = climb.samples;
            climb = null;
            stale = true;
          } else if (ratio > Math.max(floor, least) + 0.01 || view.ao || view.samples) {
            trial = { m, ratio, ao: view.ao, samples: view.samples };
            if (view.samples) view.samples = 0;
            else {
              if (view.ao && (m > 30 || ratio < 1.05)) view.ao = false;
              ratio = Math.max(
                least,
                ratio * Math.max(0.7, Math.min(0.92, Math.sqrt((low && ratio <= base + 0.01 ? 23 : 15) / m))),
              );
            }
            stale = true;
          }
        } else if (m < fastMs && ++easy > 3) {
          easy = 0;
          climb = null;
          if (ratio < top - 0.01) {
            climb = { ratio, samples: view.samples };
            ratio = Math.min(top, ratio * 1.1);
            stale = true;
          } else if (!low && !view.samples && most1 > 0) {
            climb = { ratio, samples: 0 };
            view.samples = most1;
            stale = true;
          }
        }
      }
    } else {
      gaps = [];
      sum = 0;
      fpsT = performance.now();
    }
    if (opening) {
      since ||= now;
      even = dt < 0.049 ? even + 1 : 0;
      if (even > 5 || now - since > 2500) opening();
    }
    if (!test) requestAnimationFrame(frame);
  }
  env.set(mode);
  env.update(9, pos, cam);
  camera(1);
  env.update(0, pos, cam);
  shade1.update(1, pos);
  // the opening glide and the first steps: only what they see has to be ready before the button lights up
  {
    const v = fly;
    await warm.start(
      [
        () => {
          fly = 1;
          camera(1);
        },
        () => {
          fly = 0;
          camera(1);
        },
      ],
      (k) => bar(0.96 + 0.04 * k),
      [me.m, hero.lan, hero.cloak, hero.collar],
    );
    fly = v;
    camera(0);
  }
  frame(performance.now());
  warm.finish(pos).then(() => {
    pack();
    watch(scene);
    faces.load();
  });
  bar(1);
  $('go').disabled = false;
  $('go').textContent = T.walk;
  document.body.classList.add('ready');
  count();
  pick(0);
  // the game opens in a lit city; then the moths come and the dark runs outwards from the player
  const go = () => {
    if (started) return;
    started = true;
    yaw = START;
    document.body.classList.add('play');
    $('go').blur();
    sounds();
    setTimeout(where, 700);
    if (!skin.dark) return;
    if (JUMP?.lit?.length) return;
    setTimeout(
      () => {
        U.uWave.value.set(pos.x, pos.z, 0, 1);
        dark = 1;
        radio.sfx('dark');
        for (let i = 0; i < 90; i++) {
          const a = Math.random() * 6.283,
            R = 2 + Math.random() * 9;
          magic.fx.one(
            pos.x + Math.cos(a) * R,
            0.5 + Math.random() * 5,
            pos.z + Math.sin(a) * R,
            Math.cos(a) * 9,
            2 + Math.random() * 3,
            Math.sin(a) * 9,
            2,
            0.2,
            '#59e0cf',
          );
        }
      },
      JUMP ? 4500 : 1500,
    );
    setTimeout(() => hint(T.goal, 8000), JUMP ? 6500 : 3200);
  };
  if (skin.plain) setTimeout(() => started && hint(T.goal, 7000), 3200);
  $('go').onclick = go;
  $('world').textContent = skin.plain
    ? ru
      ? 'Волшебный Яффо'
      : 'Magical Jaffa'
    : ru
      ? 'Обычный Яффо'
      : 'Ordinary Jaffa';
  $('world').onclick = () => {
    try {
      sessionStorage.setItem('jaffa-jump', JSON.stringify({ w: skin.plain ? 'magic' : 'real' }));
    } catch {
      location.hash = skin.plain ? 'magic' : 'real';
    }
    location.reload();
  };
  if (JUMP) {
    // through the lantern: no title, the same place and hour, what was won is still won
    if (JUMP.mode && MODES.includes(JUMP.mode) && JUMP.mode !== mode) {
      mode = JUMP.mode;
      env.set(mode);
      env.update(9, pos, cam);
      $('time').textContent = T[mode];
    }
    if (!skin.plain) {
      for (const r of quest.R) if (JUMP.found?.includes(r.p.id)) quest.take(r);
      if (JUMP.lit?.length) {
        U.uWave.value.set(pos.x, pos.z, 1700, 1);
        for (const i of JUMP.lit) lamps.L[i] && lamps.light(lamps.L[i], 0);
      }
      count();
    }
    go();
    for (let i = 0; i < 3; i++) camera(1);
    opening = () => {
      opening = null;
      reveal(() => {});
    }; // the picture opens once the new city really moves: see frame()
  }
  if (test)
    window.game = {
      pack,
      book,
      keepers,
      faces,
      warm,
      shade: shade1,
      gov: () => ratio,
      open: () => opening?.(),
      press,
      riders,
      play,
      roofs,
      wares,
      news,
      wonder,
      film,
      toStop: () => $('tramB').click(),
      streets,
      past,
      card,
      toast,
      setHist,
      U,
      THREE,
      lamps,
      hero,
      magic,
      mount,
      cast,
      pick,
      fly: () => flying,
      wave: (z, on = 1) => {
        U.uWave.value.set(pos.x, pos.z, z, on);
        dark = 0;
      },
      comp,
      eta,
      view,
      me,
      air,
      scene,
      trams,
      quest,
      lm,
      map,
      offer,
      grab: () => {
        comp.render();
        if (pend) {
          quest.shot(pend.p.id, cv);
          pend = null;
        }
      },
      ride: () => ride,
      pos,
      K,
      env,
      venue,
      G,
      cam,
      traffic,
      crowd,
      renderer,
      go,
      act,
      step,
      camera,
      nearLift,
      where,
      mini,
      set: (o) => {
        if ('yaw' in o) yaw = o.yaw;
        if ('pitch' in o) pitch = o.pitch;
        if (o.mode) {
          env.set(o.mode);
          env.update(9, pos, cam);
        }
        if (o.p) {
          pos.x = o.p[0];
          pos.z = o.p[1];
          if (o.p.length > 2) pos.y = o.p[2];
          hero.reset = true;
          lookAt.copy(pos);
          trees.last.x = 1e9;
        }
        dist = 4;
        rig.reset(pos);
      },
      rig,
      full: () => {
        renderer.info.autoReset = false;
        renderer.info.reset();
        comp.render();
        renderer.info.autoReset = true;
        return { ...renderer.info.render, parked: traffic.parked };
      },
      state: () => ({ room, onRoof, y: pos.y, x: pos.x, z: pos.z, dist, info: renderer.info.render }),
      draw: () => comp.render(),
      one: () => frame(last + 16),
    };
  else
    requestAnimationFrame((t) => {
      last = t;
      frame(t);
    });
}
boot().catch((e) => {
  console.error(e);
  $('go').textContent = T.err + e.message;
});
