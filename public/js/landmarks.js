// Seven real places. Positions and outlines come from the municipal map; the facades are stylised from written descriptions.
import { stone } from './stone.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { std, patch, canvasTex } from './env.js';
import { dress } from './bay.js';

// soft plaster variation in world space
// sunset in Jaffa today, minutes after midnight by the clock (NOAA approximation): the Ottoman hour was counted from it
const sunset = () => {
  const d = new Date(),
    n = (Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - Date.UTC(d.getUTCFullYear(), 0, 1)) / 864e5,
    b = (2 * Math.PI * (n - 80)) / 365.25,
    dec = 0.4091 * Math.sin(b),
    eq = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b),
    la = (32.054 * Math.PI) / 180,
    h = Math.acos((Math.sin(-0.01454) - Math.sin(la) * Math.sin(dec)) / (Math.cos(la) * Math.cos(dec))),
    z =
      +new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jerusalem', hour: 'numeric', hourCycle: 'h23' }).format(d) -
      d.getUTCHours();
  return 720 - 4 * 34.755 - eq + (h * 720) / Math.PI + ((z + 24) % 24) * 60;
};
export const WALL = {
  key: 'lmwall',
  fHead:
    'float wh(vec3 p){ p=fract(p*.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); } float wn(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(wh(i),wh(i+vec3(1,0,0)),f.x),mix(wh(i+vec3(0,1,0)),wh(i+vec3(1,1,0)),f.x),f.y),mix(mix(wh(i+vec3(0,0,1)),wh(i+vec3(1,0,1)),f.x),mix(wh(i+vec3(0,1,1)),wh(i+vec3(1,1,1)),f.x),f.y),f.z); }',
  color:
    'vec3 lp=cameraPosition+vFogW; diffuseColor.rgb*=.8+.2*wn(lp*vec3(.5,.7,.5))+.13*wn(lp*vec3(3.,.5,3.)); diffuseColor.rgb*=mix(.72,1.,smoothstep(0.,1.3,lp.y));',
};
export const LM = {
  35628: { style: 6, color: '#ecd6b4' },
  36846: { style: 5, color: '#efe8de' },
  8342: { style: 5, color: '#d8cbb4' },
  2231: { style: 0, color: '#f0c894' },
  32824: { style: 1, color: '#efe0cc' },
  4869: { skip: true },
};
export const PLACES = [
  // en, ru: today's name and text; past: name on the ghost sign (Hebrew or English, Arabic where a source has it), then the history
  {
    id: 'post',
    b: 35628,
    he: 'בית הדואר',
    addr: '12',
    en: ['Jaffa Post Office', 'Still a post office: the branch is on the ground floor.'],
    ru: ['Почта Яффо', 'Здесь и сейчас почта: отделение на первом этаже.'],
    past: {
      y: '1931',
      sign: ['JAFFA POST OFFICE'],
      en: [
        'Built for the British Mandate post',
        'Opened on 31 March 1931 to a design by Austen St. Barbe Harrison. After 1948 it passed to the Israeli post and reopened in January 1949. The ground floor is about twice as tall as the others, hence the huge arches.',
      ],
      ru: [
        'Почтамт британского мандата',
        'Открыт 31 марта 1931 года, архитектор Остин Сент-Барб Харрисон. После 1948 года перешёл израильской почте и открылся снова в январе 1949-го. Первый этаж почти вдвое выше остальных, отсюда огромные арки.',
      ],
    },
  },
  {
    id: 'rashid',
    b: 5249,
    he: 'מועדון התיאטרון',
    addr: '10',
    en: ['Theater Club', 'A two-storey venue for parties and concerts in a former cinema.'],
    ru: ['Театральный клуб', 'Двухэтажная площадка для вечеринок и концертов в бывшем кинотеатре.'],
    past: {
      y: '1947',
      sign: ['RASHID CINEMA', 'سينما رشيد'],
      en: [
        'Rashid Cinema, later Tslil',
        'Built in 1947 for Khalil Falha, then the Tslil cinema. In this game it shows films again, for anyone who brings back the light.',
      ],
      ru: [
        'Кинотеатр «Рашид», позже «Цлиль»',
        'Построен в 1947 году для Халиля Фальхи, потом стал кинотеатром «Цлиль». В этой игре тут снова крутят кино для тех, кто вернул городу свет.',
      ],
    },
  },
  {
    id: 'nabil',
    b: 8342,
    he: 'תיאטרון גשר',
    addr: '9',
    en: ['Gesher Theatre', 'The home of the Gesher company, founded by actors from the Soviet Union.'],
    ru: ['Театр «Гешер»', 'Дом театра «Гешер», который основали актёры из Советского Союза.'],
    past: {
      y: '1922–1948',
      sign: ['NABIL CINEMA', 'سينما نبيل'],
      en: [
        'Nabil Cinema, later Noga',
        'A cinema of about a thousand seats. Sources disagree on its age: one gives 1922, another says the Nabil opened about two years before 1948. Later it was the Noga.',
      ],
      ru: [
        'Кинотеатр «Набиль», позже «Нога»',
        'Кинотеатр примерно на тысячу мест. Источники расходятся: в одном указан 1922 год, в другом «Набиль» открылся года за два до 1948-го. Позже здесь была «Нога».',
      ],
    },
  },
  {
    id: 'tatosian',
    b: 25523,
    he: 'מאפיית עטיה',
    addr: '28',
    en: ['Atia Bakery', 'The bakery takes the ground floor of Tatosian House.'],
    ru: ['Пекарня «Атия»', 'Пекарня занимает первый этаж дома Татосяна.'],
    past: {
      y: '',
      sign: ['TATOSIAN HOUSE'],
      en: [
        'Tatosian House',
        'Engineer Hachadur Tatosian designed and built this Art Nouveau house for his own family. Look for the tall arched windows and the round vent.',
      ],
      ru: [
        'Дом Татосяна',
        'Инженер Хачадур Татосян спроектировал и построил этот дом в стиле модерн для своей семьи. Ищи высокие арочные окна и круглое вентиляционное окно.',
      ],
    },
  },
  {
    id: 'alhambra',
    b: 36846,
    he: '',
    addr: '',
    en: [
      'Center of Scientology',
      'The Church of Scientology bought the building in 2010 and opened its centre here in 2012.',
    ],
    ru: ['Центр сайентологии', 'Церковь сайентологии купила здание в 2010 году и открыла здесь центр в 2012-м.'],
    past: {
      y: '1937',
      sign: ['ALHAMBRA', 'سينما الحمراء'],
      en: [
        'Alhambra Cinema',
        'Opened in May 1937, architect Elias Al-Mor. Umm Kulthum sang here, and light bulbs burned on top of the turret. From 1963 Giora Godik ran it as a theatre.',
      ],
      ru: [
        'Кинотеатр «Альгамбра»',
        'Открылась в мае 1937 года, архитектор Элиас Аль-Мор. Здесь пела Умм Кульсум, а на верхушке башенки горели лампочки. С 1963 года Гиора Годик держал здесь театр.',
      ],
    },
  },
  {
    id: 'khalaf',
    b: 32824,
    he: '',
    addr: '71',
    en: ['Student housing', 'Students live in the house today.'],
    ru: ['Студенческое жильё', 'Сейчас в доме живут студенты.'],
    past: {
      y: '1933',
      sign: ['ZAKI KHALAF HOUSE'],
      en: ['Zaki Khalaf House', 'Built in 1933 among orchards, one of the first houses on this stretch.'],
      ru: ['Дом Заки Халафа', 'Построен в 1933 году посреди садов, один из первых домов на этом отрезке.'],
    },
  },
  {
    id: 'clock',
    b: 4869,
    he: 'כיכר השעון',
    addr: '',
    en: [
      'Clock Square',
      'The tower still keeps time. Walk around it: two faces show the real hour in Jaffa. The other two count the hours from sunset, as the clockmaker Moritz Schoenberg wanted, by his own diary.',
    ],
    ru: [
      'Площадь Часов',
      'Башня и сейчас показывает время. Обойди её: два циферблата показывают настоящее время Яффо, два других считают часы от заката, как хотел по записи в дневнике часовщик Мориц Шёнберг.',
    ],
    past: {
      y: '1903',
      sign: ['CLOCK TOWER'],
      en: [
        'Tower for the sultan’s jubilee',
        'The cornerstone was laid in 1900 for the jubilee of Sultan Abdul Hamid II, and it was finished in 1903. Arabs, Armenians, Maronites and Jews all chipped in.',
      ],
      ru: [
        'Башня к юбилею султана',
        'Заложена в 1900 году к юбилею султана Абдул-Хамида II, закончена в 1903-м. Скидывались арабы, армяне, марониты и евреи.',
      ],
    },
  },
];

export function sign(t, c, W, H, fs, font = '"Secular One",Rubik,sans-serif') {
  return new THREE.Mesh(
    new THREE.PlaneGeometry(W, H),
    patch(
      new THREE.MeshBasicMaterial({
        transparent: true,
        depthWrite: false,
        map: canvasTex(1024, Math.max(64, ((1024 * H) / W) | 0), (q, w, h) => {
          q.font = `700 ${fs}px ${font}`;
          q.textAlign = 'center';
          q.textBaseline = 'middle';
          q.lineJoin = 'round';
          q.shadowColor = c;
          q.shadowBlur = 36;
          q.strokeStyle = c;
          q.lineWidth = fs * 0.08;
          q.strokeText(t, w / 2, h / 2, w * 0.94);
          q.shadowBlur = 8;
          q.strokeStyle = '#fff';
          q.lineWidth = fs * 0.028;
          q.strokeText(t, w / 2, h / 2, w * 0.94);
        }),
      }),
      { key: 'sign', color: 'diffuseColor.rgb*=1.1+uNight*.8;' },
    ),
  );
}
// plain painted or metal lettering, lit softly at night; bg null leaves only the letters
export function plate(t, fg, bg, W, H, fs, font = '"Secular One",Rubik,sans-serif') {
  return new THREE.Mesh(
    new THREE.PlaneGeometry(W, H),
    std(
      {
        transparent: !bg,
        alphaTest: bg ? 0 : 0.35,
        roughness: 0.5,
        map: canvasTex(1024, Math.max(64, ((1024 * H) / W) | 0), (q, w, h) => {
          if (bg) {
            q.fillStyle = bg;
            q.fillRect(0, 0, w, h);
          }
          q.font = `700 ${fs}px ${font}`;
          q.textAlign = 'center';
          q.textBaseline = 'middle';
          q.fillStyle = fg;
          q.fillText(t, w / 2, h / 2, w * 0.92);
        }),
      },
      { key: 'plate', emissive: 'totalEmissiveRadiance+=diffuseColor.rgb*(uNight*uNight*.5+.02);' },
    ),
  );
}
export const edges = (r) => {
  const a = [];
  for (let i = 0; i < r.length; i += 2) {
    const k = (i + 2) % r.length,
      ax = r[i] / 10,
      az = r[i + 1] / 10,
      bx = r[k] / 10,
      bz = r[k + 1] / 10,
      L = Math.hypot(bx - ax, bz - az);
    if (L > 0.3)
      a.push({ x: (ax + bx) / 2, z: (az + bz) / 2, L, nx: (bz - az) / L, nz: -(bx - ax) / L, ax, az, bx, bz });
  }
  return a;
};
export const facing = (r, nx, nz) =>
  edges(r).reduce(
    (a, e) => {
      const s = e.L * Math.max(0, e.nx * nx + e.nz * nz - 0.5);
      return s > a.s ? { s, e } : a;
    },
    { s: 0 },
  ).e;

export class Landmarks {
  constructor(scene, B, G, bay) {
    this.scene = scene;
    this.G = G;
    this.bag = new Map();
    const by = Object.fromEntries(B.map((b) => [b[0], b]));
    const M = (this.M = {
      stone: std({ color: '#ecd7b4' }, WALL),
      white: std({ color: '#ebe1d3', roughness: 0.75 }, WALL),
      wood: std({ color: '#7a4a34', roughness: 0.6 }),
      dark: std({ color: '#2b2036', roughness: 0.4 }),
      red: std({ color: '#d6405f' }),
      gold: std({ color: '#e0b060', roughness: 0.3, metalness: 0.7 }),
      green: std({ color: '#2f8a70', roughness: 0.5 }),
      teal: std({ color: '#6d7477', roughness: 0.6 }),
      glass: std(
        { color: '#2a3050', roughness: 0.1, metalness: 0.2, side: THREE.DoubleSide },
        {
          key: 'lmglass',
          color:
            'vec3 lw=cameraPosition+vFogW; vec2 lg=vec2(fract((lw.x+lw.z)*1.1),fract(lw.y*1.05)); vec2 le=fwidth(vec2((lw.x+lw.z)*1.1,lw.y*1.05)); float lb=max(smoothstep(.05+le.x,.05,lg.x),smoothstep(.05+le.y,.05,lg.y)); diffuseColor.rgb=mix(vec3(.03,.035,.06),vec3(.45,.42,.4),lb*.75);',
          emissive:
            'vec3 gv0=normalize(vFogW), gn0=(vec4(normal,0.)*viewMatrix).xyz, gr0=reflect(gv0,gn0); float gf0=.08+.75*pow(max(0.,1.-abs(dot(gv0,gn0))),4.); totalEmissiveRadiance+=(1.-lb)*(skyAt(gr0)*gf0*.8*mix(.4,1.,smoothstep(-.02,.2,gr0.y))+uSunC*pow(max(dot(gr0,uSunDir),0.),200.)*8.*(1.-uNight)+vec3(1.,.6,.28)*uNight*uNight*(.35+.3*sin(floor((lw.x+lw.z)*1.1)*7.)));',
        },
      ),
      bulb: patch(new THREE.MeshBasicMaterial({ color: '#ffd89a' }), {
        key: 'lamp',
        color: 'diffuseColor.rgb*=.8+uNight*1.6;',
      }),
      stain: std(
        { color: '#ff5f7a', side: THREE.DoubleSide },
        {
          key: 'stain',
          color:
            'vec3 sp=cameraPosition+vFogW; vec2 sq=vec2((sp.x+sp.z)*2.6,sp.y*2.2), sf=fract(sq); float sh0=fract(sin(dot(floor(sq),vec2(12.9,78.2)))*437.5); diffuseColor.rgb=mix(mix(vec3(.5,.1,.13),vec3(.1,.27,.42),step(.35,sh0)),vec3(.62,.4,.1),step(.72,sh0)); diffuseColor.rgb*=smoothstep(.02,.1,sf.x)*smoothstep(.02,.1,sf.y);',
          emissive: 'totalEmissiveRadiance+=diffuseColor.rgb*(.15+uNight*.7);',
        },
      ),
    });
    this.at = {};
    const set = (b, nx, nz) => {
      const e = facing(by[b][6], nx, nz);
      this.frame(e);
      return e;
    };
    // post office: double-height arches below, small rectangular windows above
    {
      // post office: striped stone, five arches, red letters by the door and two red pillar boxes, after photographs
      const r = by[35628][6],
        front = facing(r, 1, 0),
        E = edges(r);
      E.front = E.find((e) => Math.hypot(e.x - front.x, e.z - front.z) < 0.1);
      dress(scene, E, bay);
      this.frame(front);
      const s = (front.L + 0.94) / Math.round((front.L + 0.94) / 4.78);
      ['בית דואר', 'יפו', 'POST OFFICE'].forEach((t, i) =>
        this.put(plate(t, '#a3211c', null, 1.5, 0.3, 150), -front.L / 2 - 0.47 + s, 2.95 - i * 0.32, 0.62),
      );
      for (const k of [0, 1]) {
        const g = new THREE.LatheGeometry(
            [
              [0, 0],
              [0.27, 0],
              [0.27, 0.12],
              [0.235, 0.16],
              [0.235, 1.24],
              [0.3, 1.28],
              [0.3, 1.38],
              [0.2, 1.49],
              [0, 1.55],
            ].map((q) => new THREE.Vector2(...q)),
            28,
          ),
          x = front.L / 2 + 0.1 - k * 0.7,
          m = new THREE.Mesh(g, std({ color: '#b3201c', roughness: 0.35 })),
          slot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.035, 0.03), std({ color: '#1a0c0a' }));
        m.castShadow = true;
        this.put(m, x, 0.14, 1.5);
        this.put(slot, x, 1.22, 1.735);
        const p = new THREE.Vector3(x, 0, 1.5).applyMatrix4(this.F);
        G.circle?.(p.x, p.z, 0.3, 1.6);
      }
      this.at.post = front;
    }
    // Alhambra: white from top to bottom, stepped tower with a fin, bulbs on the turret
    {
      const e = (this.at.alhambra = set(36846, -1, 0));
      this.put(
        new THREE.Mesh(
          new THREE.PlaneGeometry(0.95, 7),
          std(
            {
              transparent: true,
              alphaTest: 0.3,
              roughness: 0.5,
              map: canvasTex(140, 1024, (q, w, h) => {
                q.font = '700 132px "Secular One",Rubik,sans-serif';
                q.textAlign = 'center';
                q.textBaseline = 'middle';
                [...'ALHAMBRA'].forEach((t, i) => {
                  q.fillStyle = '#5b5a58';
                  q.fillText(t, w / 2 + 6, ((i + 0.5) * h) / 8 + 6);
                  q.fillStyle = '#f7f4ea';
                  q.fillText(t, w / 2, ((i + 0.5) * h) / 8);
                });
              }),
            },
            { key: 'plate', emissive: 'totalEmissiveRadiance+=diffuseColor.rgb*(uNight*uNight*.5+.02);' },
          ),
        ),
        -e.L / 2 + 3.4,
        17,
        0.14,
      );
    } // the house itself is in blvd.js
    // Nabil / Noga
    {
      const e = (this.at.nabil = set(8342, -1, 0));
      this.box(0, 3.7, 1.4, e.L * 0.8, 0.7, 2.8, M.teal);
      for (let i = 0; i < 44; i++) this.ball((i / 43 - 0.5) * e.L * 0.79, 3.42, 2.84, 0.07);
      for (let i = -2; i <= 2; i++) this.box(i * 2.7, 8.2, 0.1, 1.1, 6.4, 0.2, M.glass);
      for (const y of [4.7, 11.8]) this.box(0, y, 0.2, e.L, 0.3, 0.5, M.white);
      for (const x of [-3.2, -1.1, 1.1, 3.2]) this.box(x, 1.5, 0.06, 1.8, 2.7, 0.12, M.glass);
      this.box(e.L / 2 - 1.6, 8.5, 1, 0.5, 8, 1.8, M.teal);
      this.put(plate('תיאטרון גשר', '#ffffff', '#23272c', 6, 0.9, 130), 0, 4.95, 2.6);
      for (const x of [-7.5, 7.5]) {
        this.box(x, 1.7, 0.08, 1.7, 2.4, 0.1, M.gold);
        this.box(x, 1.7, 0.12, 1.45, 2.1, 0.1, M.red);
      }
    }
    this.at.tatosian = facing(by[25523][6], 1, 0); // the house itself is in houses.js
    // Khalaf house: ground-floor loggia
    this.at.khalaf = facing(by[32824][6], -1, 0); // blvd.js
    // clock tower after photographs: three tiers of dressed stone, a green copper roof with a clock in every gable, a lantern spire with a ball
    {
      const r = by[4869][6],
        c = { x: 0, z: 0 },
        E = edges(r),
        e = facing(r, 1, 0);
      E.forEach((q) => {
        c.x += q.x / E.length;
        c.z += q.z / E.length;
      });
      this.at.clock = facing(r, 0.3, 1);
      for (const q of E) G.wall(q.ax, q.az, q.bx, q.bz, 18);
      const kurkar = std(
          { color: '#c4ab86', roughness: 0.9 },
          stone('dressed', { at: [c.x, c.z], ledges: [4.7, 9.4, 13.4], course: 0.34, deep: 0.03 }),
        ),
        trim = std(
          { color: '#d0b994', roughness: 0.9 },
          stone('dressed', { at: [c.x, c.z], key: 't', size: 3.4, relief: 0.7 }),
        ),
        cop = std({ color: '#48695c', roughness: 0.55, metalness: 0.25 }, WALL),
        dk = std({ color: '#23262b', roughness: 0.25 }),
        marble = std({ color: '#e9e4d8', roughness: 0.5 }),
        glassT = canvasTex(256, 512, (g) => {
          let q = 7;
          const R = () => (q = (q * 16807) % 2147483647) / 2147483647;
          g.fillStyle = '#0c0d18';
          g.fillRect(0, 0, 256, 512);
          for (let j = 0; j < 22; j++)
            for (let i = 0; i < 9; i++) {
              const X = i * 28.4 + (j % 2) * 14,
                Y = j * 23.3;
              g.fillStyle = ['#27307e', '#3b3aa6', '#1c2560', '#5a3a93', '#2c4fae', '#7a4f8c', '#b98a45'][
                (R() * 6.35) | 0
              ];
              g.beginPath();
              g.moveTo(X, Y + 11);
              g.lineTo(X + 13, Y + 1);
              g.lineTo(X + 26, Y + 11);
              g.lineTo(X + 13, Y + 22);
              g.fill();
            }
        }),
        dg = std(
          { map: glassT, color: '#74748c', roughness: 0.18 },
          { key: 'towerglass', emissive: 'totalEmissiveRadiance+=diffuseColor.rgb*uNight*2.600;' },
        ),
        door = std({
          map: canvasTex(256, 512, (g) => {
            g.fillStyle = '#cdbcae';
            g.fillRect(0, 0, 256, 512);
            g.strokeStyle = '#7d6257';
            g.lineWidth = 5;
            for (let j = 0; j < 4; j++)
              for (const x of [8, 134]) {
                g.strokeRect(x, j * 126 + 8, 114, 110);
                g.beginPath();
                g.arc(x + 57, j * 126 + 63, 34, 0, 7);
                g.moveTo(x + 57, j * 126 + 22);
                g.lineTo(x + 57, j * 126 + 104);
                g.moveTo(x + 18, j * 126 + 63);
                g.lineTo(x + 96, j * 126 + 63);
                g.stroke();
                g.beginPath();
                g.arc(x + 57, j * 126 + 63, 13, 0, 7);
                g.fillStyle = '#94685c';
                g.fill();
                g.stroke();
              }
          }),
          roughness: 0.55,
          metalness: 0.15,
        });
      for (const m of [dg, door]) {
        m.map.wrapS = m.map.wrapT = THREE.RepeatWrapping;
        m.map.repeat.set(0.8, 0.32);
      }
      this.frame({ ...e, x: c.x, z: c.z });
      let y = 0;
      const T = [
        [3.95, 5.6],
        [3.72, 5.5],
        [3.52, 4.4],
      ];
      for (const [w, h] of T) {
        this.box(0, y + h / 2, 0, w, h, w, kurkar);
        for (const [x, z] of [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ])
          this.box(x * (w / 2 - 0.2), y + h / 2, z * (w / 2 - 0.2), 0.5, h, 0.5, kurkar);
        this.box(0, y + 0.18, 0, w + 0.22, 0.36, w + 0.22, trim);
        this.box(0, y + h - 0.42, 0, w + 0.2, 0.14, w + 0.2, trim);
        this.box(0, y + h - 0.14, 0, w + 0.42, 0.2, w + 0.42, trim);
        this.box(0, y + h + 0.02, 0, w + 0.6, 0.12, w + 0.6, trim);
        y += h;
      }
      const top = y;
      this.clocks = [];
      this.ctex = canvasTex(256, 256, () => {});
      this.ctex2 = canvasTex(256, 256, () => {});
      this.tickClock();
      const cone = (a, b, h, Y, n = 4) =>
        this.push(
          new THREE.CylinderGeometry(a, b, h, n).rotateY(n === 4 ? Math.PI / 4 : 0).translate(0, Y + h / 2, 0),
          cop,
        );
      cone(1.5, 2.55, 0.45, top + 0.05);
      cone(0.62, 1.5, 1.95, top + 0.5);
      cone(0.52, 0.6, 1.1, top + 2.4);
      cone(0.12, 0.72, 1.3, top + 3.5);
      this.push(new THREE.SphereGeometry(0.34, 14, 10).scale(1, 1.05, 1).translate(0, top + 5, 0), cop);
      cone(0.02, 0.05, 1.1, top + 5.2, 6);
      for (let k = 0; k < 4; k++) {
        const a = Math.atan2(e.nx, e.nz) + (k * Math.PI) / 2;
        this.frame({ x: c.x, z: c.z, nx: Math.sin(a), nz: Math.cos(a) });
        const z = [2.0, 1.88, 1.78],
          ar = (x, Y, w, h, Z, f) => {
            this.arch(x, Y, w, h, trim, f, Z);
          };
        ar(0, 0.55, 1.3, 3.7, z[0], k % 2 ? dg : door);
        ar(0, 6.2, 1.1, 3.1, z[1], dg);
        ar(0, 11.8, 0.98, 2.6, z[2], dg);
        this.box(0, 10.05, z[1] - 0.02, 0.95, 0.6, 0.1, trim);
        this.box(0, 10.05, z[1] + 0.02, 0.8, 0.46, 0.1, marble);
        this.box(0, 6.05, z[1], 1.6, 0.16, 0.3, trim);
        this.box(0, 11.65, z[2], 1.45, 0.15, 0.28, trim);
        for (const [Y, h, zz, w] of [
          [0.5, 4.6, 1.98, 3.95],
          [6, 4.4, 1.86, 3.72],
          [11.5, 3.4, 1.76, 3.52],
        ])
          for (const s of [-1, 1]) this.box(s * (w / 2 - 0.62), Y + h / 2, zz + 0.03, 0.5, h, 0.1, kurkar);
        const g = new THREE.Shape();
        g.moveTo(-1.45, 0);
        g.lineTo(1.45, 0);
        g.lineTo(1.45, 0.55);
        g.lineTo(0, 2.35);
        g.lineTo(-1.45, 0.55);
        this.push(
          new THREE.ExtrudeGeometry(g, { depth: 1.2, bevelEnabled: false }).translate(0, top + 0.12, 0.55),
          cop,
        );
        const m = new THREE.Mesh(
          new THREE.CircleGeometry(0.62, 32),
          patch(new THREE.MeshBasicMaterial({ map: k % 2 ? this.ctex2 : this.ctex }), {
            key: 'clock',
            color: 'diffuseColor.rgb*=.8+uNight*.6;',
          }),
        );
        this.put(m, 0, top + 0.92, 1.79);
        this.push(new THREE.TorusGeometry(0.65, 0.06, 8, 32).translate(0, top + 0.92, 1.77), trim);
        this.push(new THREE.CircleGeometry(0.2, 12).translate(0, top + 2.95, 0.43), dk);
      }
    }
    // minaret of the Mahmoudiya Mosque, seen from the square
    {
      this.frame({ x: -283, z: -328, nx: 0, nz: 1 });
      const c = (a, b, h, y, m, n = 12) =>
        this.push(new THREE.CylinderGeometry(a, b, h, n).translate(0, y + h / 2, 0), m);
      c(1.35, 1.6, 21, 0, M.stone);
      c(2.1, 1.4, 0.8, 21, M.white);
      c(2.1, 2.1, 0.8, 21.8, M.white);
      c(1, 1.1, 5, 22, M.stone);
      c(1.3, 1.1, 0.4, 27, M.white);
      c(0, 1.2, 3.4, 27.4, M.green);
    }
    for (const [m, l] of this.bag) {
      const o = new THREE.Mesh(mergeGeometries(l), m);
      o.castShadow = o.receiveShadow = true;
      scene.add(o);
    }
  }
  frame(e) {
    this.F = new THREE.Matrix4().makeRotationY(Math.atan2(e.nx, e.nz)).setPosition(e.x, 0, e.z);
  }
  push(g, m) {
    this.G.part(g, this.F);
    g = g.index ? g.toNonIndexed() : g;
    g.applyMatrix4(this.F);
    this.bag.has(m) || this.bag.set(m, []);
    this.bag.get(m).push(g);
  }
  put(o, x, y, z) {
    o.position.set(x, y, z).applyMatrix4(this.F);
    o.quaternion.setFromRotationMatrix(this.F);
    this.scene.add(o);
  }
  box(x, y, z, a, b, c, m) {
    this.push(new THREE.BoxGeometry(a, b, c).translate(x, y, z), m);
  }
  ball(x, y, z, r) {
    this.push(new THREE.SphereGeometry(r, 6, 5).translate(x, y, z), this.M.bulb);
  }
  win(x, y, w, h, m) {
    this.box(x, y + h / 2, 0.05, w + 0.24, h + 0.24, 0.1, m);
    this.box(x, y + h / 2, 0.08, w, h, 0.1, this.M.glass);
  }
  arch(x, y, w, h, frame, fill, z = 0) {
    const s = (a, b) => {
        const q = new THREE.Shape();
        q.moveTo(-a, 0);
        q.lineTo(a, 0);
        q.lineTo(a, b);
        q.absarc(0, b, a, 0, Math.PI);
        q.lineTo(-a, 0);
        return q;
      },
      o = s(w / 2 + 0.22, h - w / 2);
    o.holes.push(s(w / 2, h - w / 2));
    this.push(
      new THREE.ExtrudeGeometry(o, { depth: 0.22, bevelEnabled: false, curveSegments: 10 }).translate(x, y, z),
      frame,
    );
    this.push(new THREE.ShapeGeometry(s(w / 2, h - w / 2), 10).translate(x, y, z + 0.06), fill);
    this.box(x, y + h / 2, z + 0.1, 0.07, h - 0.1, 0.06, frame);
  }
  tickClock() {
    const t = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Jerusalem',
        hour: 'numeric',
        minute: 'numeric',
        hourCycle: 'h23',
      }).formatToParts(new Date()),
      v = (k) => +t.find((p) => p.type === k).value,
      H = v('hour'),
      m = v('minute');
    this.dial(this.ctex, H * 60 + m);
    this.dial(this.ctex2, H * 60 + m - sunset());
  }
  dial(tex, min) {
    const g = tex.image.getContext('2d'),
      H = (Math.floor(min / 60) + 24) % 12,
      m = ((min % 60) + 60) % 60;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#fff6e0';
    g.fillRect(0, 0, 256, 256);
    g.translate(128, 128);
    g.fillStyle = g.strokeStyle = '#2b2036';
    for (let i = 0; i < 12; i++) {
      g.rotate(Math.PI / 6);
      g.fillRect(-4, -118, 8, i % 3 === 2 ? 30 : 18);
    }
    const hand = (a, l, w) => {
      g.save();
      g.rotate(a);
      g.fillRect(-w / 2, -l, w, l + 14);
      g.restore();
    };
    hand((((H % 12) + m / 60) * Math.PI) / 6, 62, 14);
    hand((m * Math.PI) / 30, 98, 8);
    tex.needsUpdate = true;
  }
}
