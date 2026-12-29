// The walk: six places spread over Jaffa, each with one true story and one hidden thing, and what keeps the player from getting lost.
// press.js owns the button, the camera and the memory; this file knows the places. Metres, x east, z south.
// Facts and their sources: shared-play/route-v1.md. What a source only claims is worded as a claim.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { std, patch, canvasTex } from './env.js';
import { KIND } from './trees.js';

const L = (en, ru) => [en, ru];
// place: id of a great lantern of quest.js, which gives the position. plain: ordinary look only. fly: only where the player can fly
export const WALK = [
  {
    id: 'clock',
    place: 1,
    near: 8,
    n: L('Clock Tower', 'Часовая башня'),
    t: L('Check the time at the Clock Tower', 'Сверь время с Часовой башней'),
    y: '1900–1903',
    s: L('The tower paid for by the town', 'Башня на деньги горожан'),
    b: L(
      'Joseph Bey Moyal gave much of the money, and residents, Arabs and Jews, gave too. Walk round it: the clockmaker had an odd plan.',
      'Большую часть денег дал Йосеф-бей Мояль, скидывались и жители, арабы и евреи. Обойди башню кругом: у часовщика был странный замысел.',
    ),
  },
  {
    id: 'sabil',
    x: -242.2,
    z: -307.7,
    near: 7,
    n: L('Sabil Suleiman', 'Сабиль Сулеймана'),
    t: L('Find the old street fountain in the mosque wall', 'Найди старый уличный фонтан в стене мечети'),
    y: '1809',
    s: L('Water for anyone who passed', 'Вода для каждого прохожего'),
    b: L(
      'A public fountain in the wall of the Mahmoudiya Mosque. Guides name it after Suleiman Pasha, governor of Acre. Scholars who read its inscriptions found another Suleiman there: King Solomon. The oval at the upper right names seven people and a dog. Look at it.',
      'Общественный фонтан в стене мечети Махмудия. Гиды связывают его имя с Сулейман-пашой, правителем Акры. Учёные прочли надписи и нашли там другого Сулеймана: царя Соломона. В овале справа вверху названы семь человек и собака. Посмотри на него.',
    ),
    more: L(' Then try the Reveal spell.', ' Потом попробуй заклинание «Проявление».'),
  },
  {
    id: 'flea',
    x: -161,
    z: -236,
    near: 32,
    photo: 1,
    n: L('Flea market', 'Блошиный рынок'),
    t: L('Take a picture at the flea market', 'Сделай снимок на блошином рынке'),
    y: '',
    s: L('Shuk HaPishpeshim', 'Шук ха-Пишпешим'),
    b: L(
      'Old things change owners in these streets. One local never pays and never leaves. Look for whiskers.',
      'На этих улицах старые вещи меняют хозяев. Один местный житель никогда не платит и никогда не уходит. Ищи усы.',
    ),
  },
  {
    id: 'tatosian',
    place: 1,
    near: 16,
    n: L('Tatosian House', 'Дом Татосяна'),
    t: L('Find the round window of Tatosian House', 'Найди круглое окно дома Татосяна'),
    y: '',
    s: L('An engineer’s own house', 'Дом, который инженер построил себе'),
    b: L(
      'Engineer Hachadur Tatosian designed and built this Art Nouveau house for his own family. The round windows sit right under the roof. Look up.',
      'Инженер Хачадур Татосян спроектировал и построил этот дом в стиле модерн для своей семьи. Круглые окна прячутся под самой крышей. Посмотри вверх.',
    ),
  },
  {
    id: 'alhambra',
    place: 1,
    near: 16,
    n: L('Alhambra', 'Альгамбра'),
    t: L('See the cinema where Umm Kulthum sang', 'Посмотри на кинотеатр, где пела Умм Кульсум'),
    y: '1937',
    s: L('Alhambra Cinema', 'Кинотеатр «Альгамбра»'),
    b: L(
      'Opened in May 1937, architect Elias Al-Mor. Umm Kulthum sang here. Light bulbs used to burn on top of the turret. Look up at it.',
      'Открылся в мае 1937 года, архитектор Элиас Аль-Мор. Здесь пела Умм Кульсум. На верхушке башенки горели лампочки. Посмотри на неё.',
    ),
  },
  {
    id: 'nabil',
    place: 1,
    near: 16,
    tram: 1,
    n: L('Gesher Theatre', 'Театр «Гешер»'),
    t: L(
      'Find the old Nabil cinema, now the Gesher Theatre',
      'Найди старый кинотеатр «Набиль», теперь это театр «Гешер»',
    ),
    t2: L('Take the tram towards the Gesher Theatre', 'Поезжай на трамвае к театру «Гешер»'),
    y: '',
    s: L('Once the Nabil cinema', 'Раньше кинотеатр «Набиль»'),
    b: L(
      'Before the theatre company came, this was the Nabil cinema. The house has not forgotten its first name. Look up at the front.',
      'До театра здесь был кинотеатр «Набиль». Дом помнит своё первое имя. Посмотри на фасад.',
    ),
  },
  {
    id: 'lantern',
    plain: 1,
    x: 115.6,
    z: -314.6,
    near: 0,
    n: L('Green flame', 'Зелёный огонь'),
    t: L('Find the street lamp with a green flame and touch it', 'Найди уличный фонарь с зелёным огнём и коснись его'),
  },
  {
    id: 'sky',
    fly: 1,
    n: L('Sky', 'Небо'),
    t: L('Take the broom above the roofs', 'Поднимись на метле над крышами'),
    h: L(
      'The outlines and heights of the houses come from the city register',
      'Контуры и высоты домов взяты из городского реестра',
    ),
  },
];
// hidden things. No marker leads to them, only the note of the nearest place
const FINDS = {
  clock: L(
    'Found: two kinds of time on one tower. Two faces show the hour in Jaffa, two count from sunset. Clockmaker Moritz Schoenberg planned it so in his diary',
    'Находка: два времени на одной башне. Два циферблата показывают время Яффо, два считают часы от заката. Так задумал в дневнике часовщик Мориц Шёнберг',
  ),
  sabil: L('Found: the water of Sabil Suleiman runs again', 'Находка: в сабиле Сулеймана снова течёт вода'),
  sleepers: L(
    'Found: the Seven Sleepers and their dog Qitmir. Their names were written here to guard the fountain from fire and demons',
    'Находка: семь спящих отроков и их пёс Китмир. Их имена написали здесь, чтобы уберечь фонтан от огня и демонов',
  ),
  flea: L('Found: the owner of the flea market', 'Находка: хозяин блошиного рынка'),
  tatosian: L('Found: the round window under the roof', 'Находка: круглое окно под крышей'),
  alhambra: L('Found: the bulbs on the turret burn again', 'Находка: лампочки на башенке снова горят'),
  nabil: L('Found: the name of the old cinema', 'Находка: имя старого кинотеатра'),
  bakery: L(
    'Found: Abulafia, Yefet 7. By the family’s own account, baking since 1879',
    'Находка: пекарня Абулафия, Йефет 7. Семья говорит, что печёт с 1879 года',
  ),
  tram: L(
    'Found: one stop by tram. Tracks and stops follow the real Red Line',
    'Находка: одна остановка на трамвае. Пути и остановки повторяют настоящую Красную линию',
  ),
};
// signposts: x, z, then twice: place, metres on foot, the direction in which the way starts. Computed over the free ground of the city, not as the crow flies
const POSTS = [
  [-190, -380, 'clock', 47, -0.24, 'sabil', 111, -0.56],
  [-208, -292, 'sabil', 36, -2.21, 'clock', 40, 2.5],
  [-159, -239, 'clock', 103, -2.36, 'sabil', 107, -2.6],
  [-175, -138, 'flea', 123, -2.78, 'sabil', 210, -2.98],
  [-82, -133, 'flea', 132, -2.42, 'tatosian', 218, 2.36],
  [-56, -27, 'alhambra', 162, 0.75, 'tatosian', 167, 1.1],
  [26, 65, 'alhambra', 113, 0.79, 'tatosian', 197, -2.36],
  [-43, -357, 'clock', 166, -1.82, 'flea', 179, -0.51],
  [43, -337, 'nabil', 206, 1.76, 'flea', 242, -1.39],
  [118, -321, 'nabil', 158, 2.36, 'tatosian', 249, -0.72],
  [-323, -182, 'sabil', 175, 2.36, 'flea', 184, 1.27],
  [-414, -130, 'sabil', 288, 2.3, 'flea', 293, 2.5],
  [87, -160, 'tatosian', 76, -0.24, 'alhambra', 177, 0.02],
  [64, 190, 'alhambra', 178, 2.42, 'tatosian', 276, 2.68],
];
const paint = (g, c) => {
  g = g.index ? g.toNonIndexed() : g;
  const n = g.attributes.position.count,
    a = new Float32Array(n * 3),
    q = new THREE.Color(c);
  for (let i = 0; i < n; i++) q.toArray(a, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
};

export class Stroll {
  // p: the Press, which carries everything the core has passed to it. built (optional): { sabil: {x, z, basin: {x, y, z}}, flea: {x, z}, cat: {x, y, z, ry} } once those things are modelled
  constructor(p) {
    this.p = p;
    this.i = p.i;
    this.t = 0;
    this.look = 0;
    this.seen = new Set();
    this.v = new THREE.Vector3();
    this.w = new THREE.Vector3();
    this.f = new THREE.Vector3();
    this.wait = 60;
    this.calm = 20;
    this.still = 0;
    this.water = 0;
    const s = p.built || {};
    this.list = WALK.filter((q) => (!q.fly || p.canFly) && (!q.plain || !p.canFly)).map((q) => {
      const r = q.place ? p.quest.R.find((r) => r.p.id === q.id) : s[q.id] || (q.id === 'lantern' && p.lantern) || q;
      return { ...q, x: r.x, z: r.z, e: r.e, r };
    });
    this.finds = Object.keys(FINDS).filter((k) => k !== 'sabil' || p.canFly);
    this.by = Object.fromEntries(this.list.map((q) => [q.id, q]));
    // the light over the next place, and over no other
    const day = !p.canFly;
    this.beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.9, 0.9, 130, 18, 1, true).translate(0, 67, 0),
      patch(
        new THREE.MeshBasicMaterial({
          color: day ? '#ff8a1e' : '#ffb45a',
          transparent: true,
          depthWrite: false,
          side: THREE.DoubleSide,
          fog: false,
          blending: day ? THREE.NormalBlending : THREE.AdditiveBlending,
        }),
        {
          key: 'nextbeam',
          vHead: 'varying float vY; varying vec3 vNw;',
          vMain: 'vY=uv.y; vNw=normal;',
          fHead: 'varying float vY; varying vec3 vNw;',
          color: `float bf=abs(dot(normalize(vNw.xz),normalize(vFogW.xz))); diffuseColor.a*=(1.-smoothstep(.35,1.,vY))*smoothstep(0.,.05,vY)*bf*bf*${day ? '.8' : '1.1'};`,
        },
      ),
    );
    this.beam.material.defines = { USE_UV: '' };
    this.beam.renderOrder = 3;
    this.beam.visible = false;
    p.scene.add(this.beam);
    this.posts();
    this.bulbs();
    this.catSpot = s.cat;
    this.puss();
  }
  // names and metres on blades that point along the street
  posts() {
    const p = this.p,
      N = POSTS.length * 2,
      W = 1024,
      h = 96,
      dark = p.canFly,
      R = Math.ceil(N / 2),
      map = canvasTex(W, h * R, (g, w, H) => {
        POSTS.forEach((q, a) =>
          [0, 1].forEach((b) => {
            const x = (b * w) / 2,
              y = a * h,
              [id, m] = q.slice(2 + b * 3);
            g.fillStyle = dark ? '#3a2717' : '#17457c';
            g.fillRect(x, y, w / 2, h);
            g.strokeStyle = dark ? '#e0b362' : '#f4f6f8';
            g.lineWidth = 5;
            g.strokeRect(x + 9, y + 9, w / 2 - 18, h - 18);
            g.fillStyle = dark ? '#ffdf9c' : '#ffffff';
            g.textBaseline = 'middle';
            g.textAlign = 'left';
            const f = (s) =>
                `${dark ? 400 : 700} ${s}px ${dark ? '"Yeseva One",Georgia,serif' : '"Alegreya Sans",Rubik,Arial,sans-serif'}`,
              t = this.by[id].n[this.i];
            let s = 46;
            g.font = f(s);
            const l = g.measureText(t).width;
            if (l > 330) g.font = f((s * 330) / l);
            g.fillText(t, x + 28, y + h / 2 + 2);
            g.font = f(38);
            g.textAlign = 'right';
            g.fillText(`${Math.round(m / 10) * 10} ${L('m', 'м')[this.i]}`, x + w / 2 - 26, y + h / 2 + 2);
          }),
        );
      });
    const blades = [],
      poles = [],
      P = 1.72,
      HB = 0.32;
    POSTS.forEach((q, a) => {
      const [x, z] = q,
        c = dark ? '#5a4128' : '#4c5358';
      poles.push(
        paint(new THREE.CylinderGeometry(0.045, 0.06, 3.1, 10).translate(x, 1.55, z), c),
        paint(new THREE.SphereGeometry(0.085, 12, 8).translate(x, 3.13, z), dark ? '#d9a64a' : c),
        paint(new THREE.CylinderGeometry(0.11, 0.13, 0.16, 12).translate(x, 0.1, z), c),
      );
      p.G.circle(x, z, 0.1);
      p.G.block(x, z, 0, 0.1, 0, 0, 3);
      [0, 1].forEach((b) => {
        const an = q[4 + b * 3],
          y = 2.78 - b * 0.4,
          u0 = b / 2,
          u1 = u0 + 0.5,
          v1 = 1 - a / R,
          v0 = v1 - 1 / R;
        poles.push(
          paint(
            new THREE.BoxGeometry(P, HB + 0.03, 0.03)
              .translate(P / 2 + 0.02, y, 0)
              .rotateY(an - Math.PI / 2)
              .translate(x, 0, z),
            dark ? '#2a1b0f' : '#e8ebee',
          ),
        );
        {
          const s = new THREE.Shape();
          s.moveTo(0, HB / 2 + 0.015);
          s.lineTo(0.17, 0);
          s.lineTo(0, -HB / 2 - 0.015);
          poles.push(
            paint(
              new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false })
                .translate(P + 0.02, y, -0.015)
                .rotateY(an - Math.PI / 2)
                .translate(x, 0, z),
              dark ? '#e0b362' : '#17457c',
            ),
          );
        }
        for (const f of [0, 1]) {
          const g = new THREE.PlaneGeometry(P, HB),
            U = g.attributes.uv;
          for (let i = 0; i < 4; i++) U.setXY(i, U.getX(i) ? u1 : u0, U.getY(i) ? v1 : v0);
          blades.push(
            g
              .translate(0, 0, 0.018)
              .rotateY(f * Math.PI)
              .translate(P / 2 + 0.02, y, 0)
              .rotateY(an - Math.PI / 2)
              .translate(x, 0, z),
          );
        }
      });
    });
    for (const g of poles)
      for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k);
    const m = new THREE.Mesh(mergeGeometries(poles), std({ vertexColors: true, roughness: 0.5 }, { key: 'post' }));
    m.castShadow = true;
    this.signs = new THREE.Mesh(
      mergeGeometries(blades),
      std(
        { map, roughness: 0.55 },
        { key: 'blade', emissive: 'totalEmissiveRadiance+=diffuseColor.rgb*(.06+uNight*.3);' },
      ),
    );
    p.scene.add(m, this.signs);
  }
  // a ring of bulbs on the turret of the Alhambra, dark until somebody looks up
  bulbs() {
    const e = this.by.alhambra.e,
      X = -e.L / 2 + 2.1,
      Z = -2.7,
      a = 1.75,
      b = 2.35,
      P = [];
    const at = (x, y, z) => [e.x + e.nx * z + e.nz * x, y, e.z + e.nz * z - e.nx * x];
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) P.push([((i / 5) * 2 - 1) * a, s * b]);
    for (let i = 1; i < 7; i++) for (const s of [-1, 1]) P.push([s * a, ((i / 7) * 2 - 1) * b]);
    this.lampM = new THREE.MeshBasicMaterial({ color: '#8d8578' });
    patch(this.lampM, { key: 'bulbs' });
    const m = new THREE.InstancedMesh(new THREE.SphereGeometry(0.13, 10, 8), this.lampM, P.length),
      o = new THREE.Object3D();
    P.forEach(([x, z], i) => {
      o.position.set(...at(X + x, 22.17, Z + z));
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    this.p.scene.add(m);
    const o8 = this.by.tatosian.e,
      top = (this.p.byId.get(25523)?.[4] || 110) / 10,
      n = this.by.nabil.e,
      on = (e, x, y, z) => [e.x + e.nx * z + e.nz * x, y, e.z + e.nz * z - e.nx * x];
    this.targets = {
      alhambra: [at(X, 21.4, Z + 2.8)],
      tatosian: [-0.455, 0.43].map((u) => on(o8, u * o8.L, top - 1.5, 0.2)),
      nabil: [on(n, 0, 8.2, 1.1)],
      sleepers: [[-239.57, 2.9, -310.97]],
    };
    if (this.p.mem.finds.includes('alhambra')) this.shine();
  }
  shine() {
    this.lampM.color.set('#ffcf7a').multiplyScalar(2.4);
  }
  // the cat of the market. Until there is a stall for it, it has a crate of its own
  puss() {
    const c = this.catSpot || { x: -171.36, z: -257.3, y: 0.91, ry: -0.9 },
      g = [];
    this.pus = c;
    let y = c.y;
    if (c.crate) {
      if (this.p.G.at(c.x, c.z) === 2) return;
      for (const [w, h, d, r] of [
        [0.72, 0.4, 0.52, 0],
        [0.6, 0.36, 0.46, 0.22],
      ]) {
        for (let k = 0; k < 3; k++)
          for (const s of [-1, 1])
            g.push(
              paint(
                new THREE.BoxGeometry(w, h / 3 - 0.025, 0.025)
                  .translate(0, y + (h / 3) * (k + 0.5), (s * d) / 2)
                  .rotateY(r),
                k % 2 ? '#a87d4d' : '#b98d5a',
              ),
              paint(
                new THREE.BoxGeometry(0.025, h / 3 - 0.025, d)
                  .translate((s * w) / 2, y + (h / 3) * (k + 0.5), 0)
                  .rotateY(r),
                '#9c7143',
              ),
            );
        g.push(paint(new THREE.BoxGeometry(w, 0.03, d).translate(0, y + h - 0.02, 0).rotateY(r), '#b98d5a'));
        y += h;
      }
      g.push(paint(new THREE.BoxGeometry(0.5, 0.05, 0.4).translate(0, y + 0.02, 0).rotateY(0.2), '#9c2f2c'));
      y += 0.045;
      this.p.G.circle(c.x, c.z, 0.4);
    }
    c.top = y;
    const M = new THREE.Group();
    M.position.set(c.x, 0, c.z);
    M.rotation.y = c.ry;
    if (g.length) {
      for (const q of g)
        for (const k of Object.keys(q.attributes))
          if (!['position', 'normal', 'color'].includes(k)) q.deleteAttribute(k);
      const m = new THREE.Mesh(mergeGeometries(g), std({ vertexColors: true }, { key: 'post' }));
      m.castShadow = m.receiveShadow = true;
      M.add(m);
    }
    const k = this.kitty();
    k.position.y = y;
    M.add(k);
    this.p.scene.add(M);
  }
  // an ordinary sitting cat, no wings: the cats of the roofs belong to the magic look
  kitty() {
    const G = [],
      O = '#d08a45',
      D = '#a8632b',
      C = '#f0e2cb',
      b = (r, x, y, z, sx, sy, sz, c = O) =>
        G.push(paint(new THREE.SphereGeometry(r, 18, 14).scale(sx, sy, sz).translate(x, y, z), c));
    b(0.1, 0, 0.1, -0.03, 1, 1.05, 1.1);
    b(0.078, 0, 0.19, 0.02, 0.92, 1.35, 0.88);
    b(0.05, 0, 0.17, 0.075, 0.85, 1.5, 0.6, C);
    b(0.066, 0, 0.325, 0.055, 1, 0.92, 0.95);
    b(0.03, 0, 0.307, 0.11, 1.05, 0.75, 0.8, C);
    b(0.008, 0, 0.318, 0.134, 1.2, 0.8, 0.8, '#b5615c');
    for (const s of [-1, 1]) {
      G.push(
        paint(
          new THREE.ConeGeometry(0.026, 0.062, 4)
            .rotateY(0.78)
            .rotateZ(-s * 0.2)
            .translate(s * 0.042, 0.392, 0.045),
          O,
        ),
      );
      b(0.012, s * 0.026, 0.336, 0.106, 1, 1.1, 0.6, '#7fa03a');
      b(0.0055, s * 0.026, 0.336, 0.1125, 0.7, 1.6, 0.5, '#15120e');
      b(0.021, s * 0.036, 0.1, 0.085, 0.95, 4.2, 0.95);
      b(0.024, s * 0.038, 0.018, 0.105, 1, 0.7, 1.35, C);
      b(0.052, s * 0.075, 0.06, 0.0, 0.8, 1, 1.4);
    }
    for (const y of [0.14, 0.2, 0.26]) b(0.079, 0, y, -0.012, 0.9, 0.1, 0.9, D);
    G.push(
      paint(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3(
            [
              [0.02, 0.035, -0.12],
              [0.13, 0.03, -0.11],
              [0.17, 0.03, 0.02],
              [0.1, 0.03, 0.12],
            ].map((q) => new THREE.Vector3(...q)),
          ),
          18,
          0.019,
          8,
        ),
        O,
      ),
    );
    for (const q of G)
      for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'color'].includes(k)) q.deleteAttribute(k);
    const m = new THREE.Mesh(
      mergeGeometries(G.map((q) => (q.index ? q.toNonIndexed() : q))),
      std({ vertexColors: true, roughness: 0.95 }, { key: 'post' }),
    );
    m.castShadow = true;
    return m;
  }

  /* ---------- the next place ---------- */
  get left() {
    return this.list.filter((q) => !this.p.mem.walk.includes(q.id));
  }
  // the player's choice, or else the nearest place; it does not change while the player walks
  get step() {
    const l = this.left,
      P = this.p.pos;
    if (!l.length) return null;
    const n = l.find((q) => q.id === this.next);
    if (n) return n;
    const q =
      l.find((q) => q.id === 'clock') ||
      l
        .filter((q) => q.x !== undefined)
        .sort(
          (a, b) =>
            !!a.plain - !!b.plain /* the lantern leads to the other world, so it comes last */ ||
            Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z),
        )[0] ||
      l[0];
    this.next = q.id;
    return q;
  }
  pick(id) {
    if (!this.left.some((q) => q.id === id)) return false;
    this.next = id;
    this.t = 0;
    this.still = 0;
    this.min = 1e9;
    this.p.label();
    return true;
  }
  // far from the theatre the way leads to the tram first
  goal(q = this.step) {
    if (!q || q.x === undefined) return null;
    const P = this.p.pos;
    if (!this.toTram(q)) return q;
    const s = this.p.trams.stops.reduce((a, b) =>
      Math.hypot(b.x - P.x, b.z - P.z) < Math.hypot(a.x - P.x, a.z - P.z) ? b : a,
    );
    return { x: s.x, z: s.z, s, n: L('Tram stop', 'Остановка трамвая') };
  }
  toTram(q) {
    return !!q?.tram && !this.p.mem.finds.includes('tram') && Math.hypot(q.x - this.p.pos.x, q.z - this.p.pos.z) > 330;
  }
  text(q) {
    return (this.toTram(q) ? q.t2 : q.t)[this.i];
  }
  // places for the map that are not great lanterns, and marks for those that are
  pins(P) {
    const done = (id) => this.p.mem.walk.includes(id),
      next = this.step?.id,
      me = (q) => ({
        note: [
          q.id === next
            ? L('next on your walk', 'следующая точка')[this.i]
            : done(q.id)
              ? L('seen', 'уже видели')[this.i]
              : L('on your walk', 'точка прогулки')[this.i],
        ].join(),
        done: done(q.id),
      });
    return [
      ...P.map((p) =>
        this.by[p.id]
          ? { ...p, name: this.by[p.id].n[this.i], note: [p.note, me(this.by[p.id]).note].filter(Boolean).join(' · ') }
          : p,
      ),
      ...this.list
        .filter((q) => !q.place && q.x !== undefined)
        .map((q) => ({ id: q.id, x: q.x, z: q.z, name: q.n[this.i], color: '#ffc766', kind: 'place', ...me(q) })),
    ];
  }

  /* ---------- notes and finds ---------- */
  note(q) {
    const m = this.p.canFly && q.more,
      f = (i) => q.b[i] + (m ? m[i] : ''),
      y = Array.isArray(q.y) ? q.y : [q.y, q.y],
      base = q.r.p || { id: q.id, he: '', addr: '', en: ['', ''], ru: ['', ''] };
    this.p.note?.({
      p: {
        ...base,
        id: 'walk-' + q.id,
        en: [q.n[0], ''],
        ru: [q.n[1], ''],
        past: { ...base.past, y: y[this.i], en: [q.s[0], f(0)], ru: [q.s[1], f(1)] },
      },
    });
  }
  find(k) {
    const F = this.p.mem.finds;
    if (F.includes(k) || !this.finds.includes(k)) return;
    F.push(k);
    this.p.store();
    this.p.label();
    this.p.radio?.sfx?.('light');
    this.p.hint?.(`${FINDS[k][this.i]} · ${F.filter((f) => this.finds.includes(f)).length}/${this.finds.length}`, 9000);
    this.calm = 30;
    if (k === 'alhambra') this.shine();
  }
  // the Reveal spell: call it with the player's position; true when the fountain answers
  reveal(pos) {
    const q = this.by.sabil;
    if (!this.p.canFly || Math.hypot(q.x - pos.x, q.z - pos.z) > 14) return false;
    this.water = 14;
    this.find('sabil');
    return true;
  }
  arrive(q) {
    const m = this.p.mem;
    m.walk.push(q.id);
    if (this.next === q.id) this.next = null;
    this.min = 1e9;
    this.still = 0;
    this.calm = 30;
    this.p.store();
    this.p.label();
    this.p.radio?.sfx?.('light');
    if (q.b) this.note(q);
    else if (q.h) this.p.hint?.(q.h[this.i], 6500);
  }
  // a picture was taken; the market is a place to be photographed, not only visited
  shot() {
    const q = this.by.flea,
      P = this.p.pos;
    if (this.left.includes(q) && Math.hypot(q.x - P.x, q.z - P.z) < q.near) this.photo = q;
  }

  /* ---------- every frame ---------- */
  update(dt) {
    const p = this.p,
      P = p.pos;
    this.drip(dt);
    if (!p.on && !p.page) this.watch(dt);
    if ((this.t -= dt) > 0 || p.page || !document.body.classList.contains('play')) return;
    this.t = 0.25;
    const on = !!p.riding?.(),
      fly = !!p.flying?.();
    for (const r of p.quest.R) r.beam.visible = false;
    if (this.photo) {
      const q = this.photo;
      this.photo = null;
      return this.arrive(q);
    }
    if (on) {
      this.from ||= { x: P.x, z: P.z };
      this.rode = Math.hypot(P.x - this.from.x, P.z - this.from.z) > 150;
    } else {
      if (this.rode) this.find('tram');
      this.from = null;
      this.rode = false;
    }
    if (on !== this.was) {
      this.was = on;
      p.label();
    }
    const far = (q) => Math.hypot(q.x - P.x, q.z - P.z);
    if (!on)
      for (const q of this.left) {
        if (q.id === 'sky' ? P.y > 25 && fly : q.near && !q.photo && !fly && far(q) < q.near) return this.arrive(q);
      }
    // nobody likes to wait: a tram comes soon after the player reaches the stop
    if (!on && !fly) {
      const st = this.goal()?.s;
      if (st && !this.called && far(st) < 30) {
        this.called = 1;
        p.trams.call?.(st);
      }
    }
    const F = this.by.flea;
    if (!on && !fly && !this.asked && this.left.includes(F) && far(F) < 24) {
      this.asked = 1;
      p.hint?.(
        matchMedia('(pointer:coarse)').matches
          ? L('The flea market. Tap Camera and take a picture', 'Блошиный рынок. Нажми «Камера» и сделай снимок')[
              this.i
            ]
          : L('The flea market. Press P and take a picture', 'Блошиный рынок. Нажми P и сделай снимок')[this.i],
        8000,
      );
      this.calm = 15;
    }
    // hidden things that are found by walking
    if (!on && !fly) {
      const c = this.by.clock,
        C = c.r.e || c,
        a = Math.floor((Math.atan2(P.x + 190.6, P.z + 336.4) / Math.PI + 1) * 2) % 4;
      if (Math.hypot(P.x + 190.6, P.z + 336.4) < 22) {
        this.seen.add(a);
        if (this.seen.size === 4) this.find('clock');
      }
      if (Math.hypot(P.x - this.pus.x, P.z - this.pus.z) < 3.4) this.find('flea');
      if (Math.hypot(P.x + 225, P.z + 283) < 11) this.find('bakery');
    }
    const g = this.goal();
    this.beam.visible = !!g && !on && far(g) > 14;
    if (g) {
      const k = Math.max(1, far(g) / 70);
      this.beam.position.set(g.x, 0, g.z);
      this.beam.scale.set(k, 1, k);
      this.beam.material.opacity = Math.min(1, (far(g) - 14) / 45);
    }
    p.way();
    this.lead(g, on || fly);
  }
  // nothing is found through a tree crown or a house: crowns are taken as ellipsoids
  hidden(c, t) {
    const X = t[0] - c.x,
      Y = t[1] - c.y,
      Z = t[2] - c.z;
    if (this.p.trees)
      for (let k = 0; k < KIND.length; k++) {
        const K = KIND[k],
          lo = K.lo ?? K.H - 2.4;
        for (const q of this.p.trees.L[k]) {
          if (Math.abs(q[0] - c.x) > 55 || Math.abs(q[1] - c.z) > 55) continue;
          const a = K.R * q[2] * 0.8,
            b = ((K.H - lo) / 2) * q[3] * 0.9,
            u = [(c.x - q[0]) / a, (c.y - ((K.H + lo) / 2) * q[3]) / b, (c.z - q[1]) / a],
            v = [X / a, Y / b, Z / a],
            m = Math.max(
              0,
              Math.min(1, -(u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / (v[0] * v[0] + v[1] * v[1] + v[2] * v[2])),
            );
          if ((u[0] + v[0] * m) ** 2 + (u[1] + v[1] * m) ** 2 + (u[2] + v[2] * m) ** 2 < 1) return true;
        }
      }
    this.w.set(...t);
    const L = Math.hypot(X, Y, Z);
    return (1 - this.p.G.clear(c, this.w)) * L > 2.5;
  }
  // looking at a thing for a moment finds it
  watch(dt) {
    if ((this.wn = (this.wn || 0) + dt) < 0.15) return;
    dt = this.wn;
    this.wn = 0;
    const p = this.p,
      P = p.pos,
      c = p.cam;
    if (p.riding?.()) return;
    c.getWorldDirection(this.f);
    let hit = null;
    for (const k in this.targets) {
      if (p.mem.finds.includes(k)) continue;
      for (const t of this.targets[k]) {
        if (Math.hypot(t[0] - P.x, t[2] - P.z) > (k === 'sleepers' ? 9 : 48)) continue;
        this.v.set(...t).sub(c.position);
        const d = this.v.length();
        if (
          this.v.dot(this.f) / d > (k === 'sleepers' ? 0.985 : t[1] > 15 ? 0.92 : 0.95) &&
          !this.hidden(c.position, t)
        )
          hit = k;
      }
    }
    this.look = hit && hit === this.at ? this.look + dt : 0;
    this.at = hit;
    if (this.look > 0.8) {
      this.look = 0;
      if (hit === 'nabil') p.sign?.(this.by.nabil);
      this.find(hit);
    }
  }
  drip(dt) {
    if (this.water <= 0) return;
    this.water -= dt;
    const s = this.p.built?.sabil?.basin || { x: -241.4, y: 0.43, z: -310.6 },
      f = this.p.fx;
    if (f && (this.wd = (this.wd || 0) - dt) < 0) {
      this.wd = 0.03;
      for (const u of [-0.35, 0, 0.35])
        f.one(
          s.x + u + (Math.random() - 0.5) * 0.06,
          s.y + 0.75,
          s.z + 0.1,
          (Math.random() - 0.5) * 0.15,
          0.1,
          0.5,
          0.55,
          0.1,
          '#8fe6ff',
          -5,
        );
    }
  }
  // one quiet line when the player loses the way. It gives up politely: every line doubles the pause to the next one
  lead(g, busy) {
    const p = this.p;
    this.calm -= 0.25;
    if (
      !g ||
      busy ||
      p.on ||
      p.sitting() ||
      p.blocked?.() ||
      document.getElementById('story')?.classList.contains('on')
    ) {
      this.still = 0;
      return;
    }
    const d = Math.hypot(g.x - p.pos.x, g.z - p.pos.z);
    if (d < this.min - 5 || this.min === undefined || this.min > 1e8) {
      this.min = d;
      this.still = 0;
      if (((this.good = (this.good || 0) + 1), this.good > 8)) this.wait = 60;
      return;
    }
    if (d < 25) return;
    if ((this.still += 0.25) < 25 || this.calm > 0) return;
    this.still = 0;
    this.min = d;
    this.good = 0;
    this.calm = this.wait;
    this.wait = Math.min(480, this.wait * 2);
    const a = p.bearing(g),
      s =
        Math.abs(a) < 0.6
          ? L('is ahead of you', 'впереди')
          : Math.abs(a) > 2.4
            ? L('is behind you', 'позади')
            : a > 0
              ? L('is to your right', 'справа')
              : L('is to your left', 'слева');
    p.hint?.(`${g.n[this.i]} ${s[this.i]}, ${p.metres(d)}`, 6000);
  }
}
