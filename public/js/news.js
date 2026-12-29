// "The Jaffa Night Moth": the paper of the magical city. Its photographs move, because they are taken of the people who walk here.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { std } from './env.js';
import { lib } from './people.js';

// what the sitter looks like now: k = sitter, q = place inside the picture (0..1, y up), h = seed of the print, so that twins do not move together.
// The sitter looks somewhere, rests, looks elsewhere, sometimes greets you, and blinks: the skin above the eye is drawn down over it.
// Two neighbouring steps are always blended, so there are no jumps
export const film = (
  p,
) => `uniform sampler2D uEyes; float fh(float n){ return fract(sin(n*12.9898)*4375.85); } float fg(float i,float s){ return step(.84,fh(i*1.7+s)); }
  vec3 film(float k,vec2 q,float h){ float s=h*7.31+k*3.7, t=uTime*.3+s, i=floor(t), e=t-i, g=fg(i,s-floor(s)), a0=max(g,fg(i-1.,s-floor(s))), a1=max(fg(i+1.,s-floor(s)),g), m=smoothstep(.35,1.,e);
    float x=mix(mix(fh(i+h),.5,a0),mix(fh(i+1.+h),.5,a1),m); x=clamp(x*.9+.05+.035*sin(uTime*1.3+h*5.)*(1.-mix(a0,a1,m)),0.,1.)*${(p.F - 1).toFixed(1)};
    float f=min(floor(x),${(p.F - 2).toFixed(1)}); if(g>.5){ x=${p.F.toFixed(1)}+smoothstep(.08,.38,e)*(1.-smoothstep(.55,.92,e))*${(p.B - 1).toFixed(1)}; f=min(floor(x),${(p.S - 2).toFixed(1)}); } x-=f;
    q=clamp(q,.01,.99); float b=uTime*(.2+.07*fh(k+h))+s*1.9, bi=floor(b), c=(b-bi)/(.2+.07*fh(k+h)), w=.2; if(fh(bi+k)>.75&&c>.3) c-=.3; float lid=smoothstep(0.,.07,c)*(1.-smoothstep(.1,w,c)), dk=1.;
    if(lid>.01){ vec4 y=mix(texelFetch(uEyes,ivec2(int(f),int(k)),0),texelFetch(uEyes,ivec2(int(f)+1,int(k)),0),x); vec2 r=vec2(.027,.0125), d0=(q-y.xy)/r, d1=(q-y.zw)/r, d=dot(d0,d0)<dot(d1,d1)?d0:d1; float edge=1.-2.*lid, in_=1.-smoothstep(.75,1.15,length(d));
      if(in_>0.&&d.y>edge){ q.y+=in_*r.y*(1.35-d.y)*.95; dk=1.-.45*in_*(1.-smoothstep(0.,.5,d.y-edge)); } }
    vec2 a=vec2(q.x,1.-(k+1.-q.y)/${p.rows}.); return dk*mix(texture2D(uFilm,vec2((f+a.x)/${p.S}.,a.y)).rgb,texture2D(uFilm,vec2((f+1.+a.x)/${p.S}.,a.y)).rgb,x); }`;

/* ---------- the pages ---------- */
const CW = 512,
  CH = 704,
  PAGE = (ru, id) => {
    const T = (a, b) => (ru ? b : a),
      NAME = T('The Jaffa Night Moth', 'Яффский ночной мотылёк'),
      first = (...k) => k.find((x) => x in id) ?? Object.keys(id)[0];
    return [
      {
        k: 'front',
        name: NAME,
        price: T('2 oranges', '2 апельсина'),
        head: T('CITY LIGHT STOLEN!', 'СВЕТ ГОРОДА УКРАДЕН!'),
        sub: T('1,919 lamps dark in one night', 'За одну ночь погасло 1919 фонарей'),
        who: first('lamper', 'sous'),
        cap: T('“They were only thirsty,” says a lamplighter', '«Они просто хотели пить», говорит фонарщик'),
      },
      {
        k: 'wanted',
        head: T('HAVE YOU SEEN THIS MOTH?', 'ВЫ ВИДЕЛИ ЭТОГО МОТЫЛЬКА?'),
        art: 'moth',
        sub: T('Drinks light. Do not approach with a lantern.', 'Пьёт свет. С фонарём не приближаться.'),
        foot: T('REWARD: 40 ORANGES', 'НАГРАДА: 40 АПЕЛЬСИНОВ'),
      },
      {
        k: 'front',
        name: NAME,
        price: T('2 oranges', '2 апельсина'),
        head: T('POT NEVER RUNS DRY', 'КУВШИН БЕЗ ДНА'),
        sub: T('Seller has poured one jug since 1909', 'Продавец разливает один кувшин с 1909 года'),
        who: first('sous', 'elder'),
        cap: T('Tamarind or liquorice? The pot decides', 'Тамаринд или солодка, решает кувшин'),
      },
      {
        k: 'ad',
        head: T('BROOMS FOR HIRE', 'МЁТЛЫ НАПРОКАТ'),
        art: 'broom',
        sub: T('By the hour. Sweeps on its own. Mind the overhead wire.', 'На час. Метут сами. Берегитесь проводов.'),
        foot: T('No parking on balconies', 'На балконах не парковаться'),
      },
      {
        k: 'ad',
        head: T('OWL POST', 'СОВИНАЯ ПОЧТА'),
        art: 'owl',
        sub: T(
          'Letters delivered yesterday. Parcels by orange crate.',
          'Письма доставим вчера. Посылки в ящике из-под апельсинов.',
        ),
        foot: T('Jerusalem Boulevard, at the old post office', 'Бульвар Иерушалаим, старая почта'),
      },
      {
        k: 'show',
        head: T('TONIGHT ONLY', 'ТОЛЬКО СЕГОДНЯ'),
        who: first('singer', 'thobe'),
        sub: T('The Rashid cinema', 'Кинотеатр «Рашид»'),
        foot: T('The film watches you back', 'Фильм тоже на вас посмотрит'),
      },
      {
        k: 'front',
        name: NAME,
        price: T('2 oranges', '2 апельсина'),
        head: T('TRAM KEEPS TO RAILS', 'ТРАМВАЙ НЕ ВЗЛЕТЕЛ'),
        sub: T('Night line grounded after complaints from owls', 'Ночную линию вернули на землю по жалобе сов'),
        who: first('dj', 'student', 'litvak'),
        cap: T('Passengers: “At least it is on time”', 'Пассажиры: «Зато по расписанию»'),
      },
      {
        k: 'wanted',
        head: T('LOST CAT', 'ПРОПАЛ КОТ'),
        art: 'cat',
        sub: T('Grey, or invisible. Answers to fish.', 'Серый или невидимый. Отзывается на рыбу.'),
        foot: T('If found, he found you', 'Если нашли, это он вас нашёл'),
      },
    ];
  };
const ART = {
  moth(g) {
    g.fillStyle = '#3a2616';
    for (const s of [-1, 1]) {
      g.save();
      g.scale(s, 1);
      g.beginPath();
      g.moveTo(6, -30);
      g.bezierCurveTo(60, -120, 165, -110, 160, -50);
      g.bezierCurveTo(158, 0, 80, 12, 8, 4);
      g.fill();
      g.beginPath();
      g.moveTo(8, 0);
      g.bezierCurveTo(90, 10, 110, 60, 78, 104);
      g.bezierCurveTo(50, 110, 20, 70, 4, 30);
      g.fill();
      g.fillStyle = '#e9d5a6';
      for (const [x, y, r] of [
        [105, -58, 21],
        [62, 48, 14],
      ]) {
        g.beginPath();
        g.arc(x, y, r, 0, 7);
        g.fill();
        g.fillStyle = '#3a2616';
        g.beginPath();
        g.arc(x, y, r * 0.5, 0, 7);
        g.fill();
        g.fillStyle = '#e9d5a6';
      }
      g.fillStyle = '#3a2616';
      g.strokeStyle = '#3a2616';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(3, -40);
      g.quadraticCurveTo(12, -90, 44, -104);
      g.stroke();
      g.restore();
    }
    g.beginPath();
    g.ellipse(0, 6, 13, 52, 0, 0, 7);
    g.fill();
  },
  broom(g) {
    g.save();
    g.rotate(-0.5);
    g.strokeStyle = '#3a2616';
    g.lineCap = 'round';
    g.lineWidth = 9;
    g.beginPath();
    g.moveTo(-170, 6);
    g.quadraticCurveTo(-60, -14, 50, 0);
    g.stroke();
    g.lineWidth = 2.4;
    for (let i = 0; i < 46; i++) {
      const a = i / 45 - 0.5,
        l = 118 + Math.sin(i * 5.3) * 14;
      g.beginPath();
      g.moveTo(48, a * 14);
      g.quadraticCurveTo(80, a * 92, 48 + l, a * 70 + Math.sin(i * 9) * 5);
      g.stroke();
    }
    g.fillStyle = '#8f2a1c';
    g.fillRect(56, -21, 11, 42);
    g.fillRect(74, -29, 9, 58);
    g.restore();
    g.fillStyle = '#3a2616';
    for (const [x, y, s] of [
      [-110, -70, 9],
      [90, 80, 7],
      [-60, 84, 5],
      [130, -20, 5],
    ]) {
      g.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4,
          r = i % 2 ? s * 0.4 : s * 1.6;
        g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
      }
      g.fill();
    }
  },
  owl(g) {
    g.fillStyle = '#3a2616';
    for (const s of [-1, 1]) {
      g.save();
      g.scale(s, 1);
      g.beginPath();
      g.moveTo(20, -20);
      g.bezierCurveTo(80, -110, 160, -90, 190, -30);
      for (let i = 0; i < 6; i++) g.lineTo(178 - i * 27, 12 + (i % 2 ? 0 : 22) + i * 4);
      g.closePath();
      g.fill();
      g.restore();
    }
    g.beginPath();
    g.ellipse(0, 10, 40, 72, 0, 0, 7);
    g.fill();
    g.beginPath();
    g.ellipse(0, -58, 42, 36, 0, 0, 7);
    g.fill();
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(s * 18, -84);
      g.lineTo(s * 38, -108);
      g.lineTo(s * 40, -70);
      g.fill();
      g.fillStyle = '#efdfb6';
      g.beginPath();
      g.arc(s * 17, -58, 16, 0, 7);
      g.fill();
      g.fillStyle = '#c9761a';
      g.beginPath();
      g.arc(s * 17, -58, 10, 0, 7);
      g.fill();
      g.fillStyle = '#1c100a';
      g.beginPath();
      g.arc(s * 17, -58, 5, 0, 7);
      g.fill();
      g.fillStyle = '#3a2616';
    }
    g.fillStyle = '#c9761a';
    g.beginPath();
    g.moveTo(-6, -48);
    g.lineTo(6, -48);
    g.lineTo(0, -32);
    g.fill();
    g.strokeStyle = '#efdfb6';
    g.lineWidth = 2;
    for (let y = -8; y < 60; y += 15)
      for (let x = -20; x <= 20; x += 13) {
        g.beginPath();
        g.arc(x, y, 6, 0.3, 2.8);
        g.stroke();
      }
    g.fillStyle = '#fbf0d2';
    g.strokeStyle = '#3a2616';
    g.fillRect(-44, 82, 88, 44);
    g.strokeRect(-44, 82, 88, 44);
    g.beginPath();
    g.moveTo(-44, 82);
    g.lineTo(0, 108);
    g.lineTo(44, 82);
    g.stroke();
    g.fillStyle = '#8f2a1c';
    g.beginPath();
    g.arc(0, 106, 9, 0, 7);
    g.fill();
  },
  cat(g) {
    g.fillStyle = g.strokeStyle = '#2f2822';
    g.lineCap = 'round';
    g.lineWidth = 19;
    g.beginPath();
    g.moveTo(44, 118);
    g.bezierCurveTo(150, 130, 160, 40, 112, 14);
    g.bezierCurveTo(84, 0, 74, 34, 98, 40);
    g.stroke();
    g.beginPath();
    g.moveTo(-34, -30);
    g.bezierCurveTo(-48, 20, -76, 60, -66, 118);
    g.quadraticCurveTo(-62, 134, -40, 134);
    g.lineTo(46, 134);
    g.quadraticCurveTo(78, 132, 72, 92);
    g.bezierCurveTo(68, 40, 44, 20, 34, -30);
    g.fill();
    g.beginPath();
    g.ellipse(0, -50, 53, 45, 0, 0, 7);
    g.fill();
    for (const s of [-1, 1]) {
      g.fillStyle = '#2f2822';
      g.beginPath();
      g.moveTo(s * 14, -88);
      g.quadraticCurveTo(s * 34, -104, s * 46, -134);
      g.quadraticCurveTo(s * 58, -96, s * 50, -58);
      g.fill();
      g.beginPath();
      g.ellipse(s * 20 - 4, 130, 20, 10, 0, 0, 7);
      g.fill();
      g.strokeStyle = '#e9dcba';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(s * 20 - 4 - s * 16, 118);
      g.quadraticCurveTo(s * 6, 70, s * 12, 40);
      g.stroke();
      g.fillStyle = '#e8b93a';
      g.beginPath();
      g.ellipse(s * 21, -54, 13, 11, s * 0.3, 0, 7);
      g.fill();
      g.fillStyle = '#17110c';
      g.beginPath();
      g.ellipse(s * 21, -54, 3.4, 10, 0, 0, 7);
      g.fill();
      g.strokeStyle = '#7a6a58';
      g.lineWidth = 1.6;
      for (const y of [-36, -30, -24]) {
        g.beginPath();
        g.moveTo(s * 14, y);
        g.lineTo(s * 86, y * 1.5 + 4);
        g.stroke();
      }
    }
    g.fillStyle = '#b5605a';
    g.beginPath();
    g.moveTo(-6, -40);
    g.lineTo(6, -40);
    g.lineTo(0, -33);
    g.fill();
    g.fillStyle = '#8f2a1c';
    g.fillRect(-33, -14, 66, 9);
    g.fillStyle = '#c9761a';
    g.beginPath();
    g.arc(0, -2, 8, 0, 7);
    g.fill();
  },
};
const SHOT = { front: [54, 236, 236, 295], show: [116, 150, 280, 350] }; // where the moving photograph sits on the page
function page(g, d, x0, y0, seed) {
  let s = seed * 7919 + 17;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647,
    INK = '#22150c',
    S = '"Yeseva One",Georgia,serif',
    B = '"Alegreya",Georgia,serif',
    M = CW / 2;
  g.save();
  g.translate(x0, y0);
  g.beginPath();
  g.rect(0, 0, CW, CH);
  g.clip();
  g.fillStyle = d.k === 'show' ? '#e2bb74' : d.k === 'ad' ? '#e6d3a4' : '#e9dcba';
  g.fillRect(0, 0, CW, CH);
  for (let i = 0; i < 26; i++) {
    const x = r() * CW,
      y = r() * CH,
      R = 40 + r() * 140,
      q = g.createRadialGradient(x, y, 0, x, y, R);
    q.addColorStop(0, `rgba(120,76,30,${0.05 + r() * 0.1})`);
    q.addColorStop(1, 'rgba(120,76,30,0)');
    g.fillStyle = q;
    g.fillRect(x - R, y - R, 2 * R, 2 * R);
  }
  g.fillStyle = 'rgba(90,54,20,.13)';
  g.fillRect(0, CH / 2, CW, 2);
  g.fillRect(M, 0, 1.5, CH);
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  const fit = (t, y, size, w, f = S, c = INK, st = '400') => {
      g.fillStyle = c;
      do {
        g.font = `${st} ${size}px ${f}`;
        size -= 1;
      } while (g.measureText(t).width > w && size > 12);
      g.fillText(t, M, y);
      return size;
    },
    wrap = (t, x, y, w, size, lh, f = B, st = '700') => {
      g.font = `${st} ${size}px ${f}`;
      g.fillStyle = INK;
      let l = '';
      for (const q of t.split(' ')) {
        if (g.measureText(l + ' ' + q).width > w && l) {
          g.fillText(l, x, y);
          y += lh;
          l = q;
        } else l = l ? l + ' ' + q : q;
      }
      g.fillText(l, x, y);
      return y + lh;
    },
    rule = (y, h = 2, a = 26) => {
      g.fillStyle = INK;
      g.fillRect(a, y, CW - 2 * a, h);
    },
    col = (x, y, w, h) => {
      g.fillStyle = 'rgba(34,21,12,.62)';
      for (let q = y; q < y + h; q += 8.5) {
        let e = x;
        const end = x + w * (r() < 0.14 ? 0.3 + r() * 0.5 : 1);
        while (e < end) {
          const l = Math.min(end - e, 5 + r() * 20);
          g.fillRect(e, q, l, 3.4);
          e += l + 4;
        }
      }
    },
    star = (x, y, R) => {
      g.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4,
          q = i % 2 ? R * 0.36 : R;
        g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
      }
      g.fill();
    };
  if (d.k === 'front') {
    fit(d.name, 62, 62, CW - 70, `"Pirata One",${S}`);
    g.fillStyle = INK;
    for (const q of [22, CW - 22]) star(q, 46, 12);
    rule(76, 3);
    rule(82, 1);
    g.font = `italic 500 17px ${B}`;
    g.fillText(
      'No. 1919  ·  Jaffa  ·  \u2067יפו\u2069  ·  \u2067يافا\u2069  ·  2 oranges'.replace('2 oranges', d.price),
      M,
      101,
    );
    rule(109, 1);
    fit(d.head, 162, 60, CW - 44);
    g.font = `italic 500 24px ${B}`;
    g.fillText(d.sub, M, 197, CW - 50);
    rule(210, 2);
    const [x, y, w, h] = SHOT.front;
    g.fillStyle = INK;
    g.fillRect(x - 5, y - 5, w + 10, h + 10);
    g.textAlign = 'center';
    const e = wrap(d.cap, x + w / 2, y + h + 27, w + 26, 18, 20, B, 'italic 500');
    for (const [cx, cy, cw, ch] of [
      [318, 236, 82, 440],
      [412, 236, 74, 268],
      [30, Math.max(e, 588), 126, 90],
      [168, Math.max(e, 588), 128, 90],
    ])
      col(cx, cy, cw, Math.min(ch, 684 - cy));
    g.fillStyle = INK;
    g.fillRect(406, 520, 82, 156);
    g.fillStyle = '#e9dcba';
    star(447, 566, 28);
    g.font = `400 34px ${S}`;
    g.fillText('1919', 447, 650, 72);
  } else if (d.k === 'show') {
    g.fillStyle = '#5c1622';
    g.fillRect(0, 0, CW, CH);
    g.strokeStyle = '#e9b75a';
    g.lineWidth = 5;
    g.strokeRect(16, 16, CW - 32, CH - 32);
    g.lineWidth = 1.5;
    g.strokeRect(26, 26, CW - 52, CH - 52);
    fit(d.head, 104, 62, CW - 90, S, '#ffd98a');
    const [x, y, w, h] = SHOT.show;
    g.fillStyle = '#e9b75a';
    g.fillRect(x - 8, y - 8, w + 16, h + 16);
    fit(d.sub, 574, 50, CW - 80, S, '#ffe9bd');
    fit(d.foot, 622, 28, CW - 90, B, '#ffd98a', 'italic 500');
    g.fillStyle = '#ffd98a';
    for (let i = -2; i <= 2; i++) star(M + i * 46, 655, i ? 8 : 13);
  } else {
    g.strokeStyle = INK;
    g.lineWidth = 6;
    g.strokeRect(16, 16, CW - 32, CH - 32);
    g.lineWidth = 1.6;
    g.strokeRect(27, 27, CW - 54, CH - 54);
    g.fillStyle = INK;
    for (const [x, y] of [
      [44, 44],
      [CW - 44, 44],
    ])
      star(x, y, 11);
    g.textAlign = 'center';
    const L = d.head.length > 15;
    let y;
    if (L) {
      const q = d.head.split(' '),
        n = Math.ceil(q.length / 2);
      fit(q.slice(0, n).join(' '), 98, 56, CW - 110);
      fit(q.slice(n).join(' '), 152, 56, CW - 80);
      y = 172;
    } else {
      fit(d.head, 122, 74, CW - 90);
      y = 150;
    }
    rule(y, 2, 60);
    g.save();
    g.translate(M, y + 172);
    g.scale(1.12, 1.12);
    ART[d.art](g);
    g.restore();
    rule(520, 2, 60);
    wrap(d.sub, M, 552, CW - 110, 25, 27);
    g.fillStyle = d.k === 'wanted' ? '#8f2a1c' : INK;
    g.fillRect(44, 618, CW - 88, 46);
    fit(d.foot, 650, 30, CW - 120, S, '#f3e3bd');
  }
  const v = g.createLinearGradient(0, 0, CW, 0);
  v.addColorStop(0, 'rgba(70,40,10,.3)');
  v.addColorStop(0.06, 'rgba(70,40,10,0)');
  v.addColorStop(0.94, 'rgba(70,40,10,0)');
  v.addColorStop(1, 'rgba(70,40,10,.3)');
  g.fillStyle = v;
  g.fillRect(0, 0, CW, CH);
  g.restore();
}
export class News {
  constructor(scene, w, G, E, R, ru, low, P, near) {
    const D = PAGE(ru, P.id),
      k = low ? 0.5 : 1,
      cv = document.createElement('canvas');
    cv.width = CW * 4 * k;
    cv.height = CH * 2 * k;
    const g = cv.getContext('2d');
    g.scale(k, k);
    D.forEach((d, i) => page(g, d, (i % 4) * CW, (i >> 2) * CH, i + 1));
    this.cv = cv;
    const map = new THREE.CanvasTexture(cv);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    // one sheet: corners peel off the wall. f(a, y, d) puts a point (across, up, away) into the city
    const geo = [],
      sheet = (n, W, tilt, f) => {
        const H = (W * CH) / CW,
          q = new THREE.PlaneGeometry(W, H, 5, 6),
          p = q.attributes.position,
          u = q.attributes.uv,
          c = Math.cos(tilt),
          s = Math.sin(tilt),
          sh = new Float32Array(p.count * 3),
          d = D[n],
          b = SHOT[d.k],
          a1 = 1 + ((n * 7 + geo.length * 3) % 4);
        for (let i = 0; i < p.count; i++) {
          const x = p.getX(i),
            y = p.getY(i),
            X = (x / W) * 2,
            Y = (y / H) * 2,
            cur = Math.max(0, (a1 & 1 ? X : -X) * 0.55 + (a1 & 2 ? Y : -Y) * 0.55 - 0.62) ** 1.5 * W * 0.75;
          p.setXYZ(i, ...f(x * c - y * s, x * s + y * c, cur + 0.012 + (geo.length % 5) * 0.003));
          sh.set(
            b ? [P.id[d.who], (u.getX(i) * CW - b[0]) / b[2], 1 - ((1 - u.getY(i)) * CH - b[1]) / b[3]] : [-1, 0, 0],
            i * 3,
          );
          u.setXY(i, ((n % 4) + 0.003 + u.getX(i) * 0.994) / 4, 1 - ((n >> 2) + 0.003 + (1 - u.getY(i)) * 0.994) / 2);
        }
        q.setAttribute('shot', new THREE.BufferAttribute(sh, 3));
        q.computeVertexNormals();
        geo.push(q);
      };
    const used = [],
      free = (x, z, r) => used.every((q) => Math.hypot(q[0] - x, q[1] - z) > r),
      shop = w.signs.map((s) => [s[0] / 10, s[1] / 10, s[3] / 20]),
      clr = [w.trees, w.lamps, w.bench].flatMap((a) => a.map((t) => [t[0] / 10, t[1] / 10])),
      C = [near, ...R];
    this.at = [];
    this.cols = [];
    let n = 0,
      m0 = 0;
    // walls: a loose group of two to four pages near a corner, away from shop fronts
    for (const e of E) {
      if (e.L < 3) continue;
      const tx = -(e.bx - e.ax) / e.L,
        tz = -(e.bz - e.az) / e.L,
        step = e.st < 1 ? 2.6 : e.st < 2 ? 3.7 : e.st < 3 ? 3.1 : 3.4,
        nb = Math.max(1, Math.floor(e.L / step)),
        bw = e.L / nb; // windows sit in the middle of a bay, paper goes on the piers between them
      for (let q = nb > 1 ? 1 : 0; q < Math.max(1, nb); q++) {
        const s = nb > 1 ? q * bw : 0.5,
          x = e.bx + tx * (e.L - s),
          z = e.bz + tz * (e.L - s),
          dist = Math.min(...C.map((q) => Math.hypot(q.x - x, q.z - z)));
        if (
          dist > 120 ||
          !free(x, z, n % 3 ? 2.2 : dist < 45 ? 8 : 24) ||
          (n % 3 === 2 && used.length && Math.hypot(used.at(-1)[0] - x, used.at(-1)[1] - z) > 8 && !free(x, z, 9)) ||
          [0.9, 2.2].some((d) => G.at(x + e.nx * d, z + e.nz * d) !== 0) ||
          shop.some((q) => Math.hypot(q[0] - x, q[1] - z) < q[2] + 0.9)
        )
          continue;
        used.push([x, z]);
        this.at.push({ x, z, nx: e.nx, nz: e.nz });
        const one = (i, W, y) =>
          sheet((i * 3) % 8, W, (((n * 7 + i * 11) % 9) - 4) * 0.014, (a, b, d) => [
            x + tx * a + e.nx * d,
            y + b,
            z + tz * a + e.nz * d,
          ]);
        if (n % 3 === 1) {
          one(m0++, 0.52, 1.98);
          one(m0++, 0.55, 1.17);
        } else one(m0++, 0.78, 1.6);
        n++;
      }
    }
    // round columns stand by the start and by the seven places
    const iron = [],
      paint = (q, c) => {
        q = q.toNonIndexed();
        q.deleteAttribute('uv');
        const o = new THREE.Color(c);
        q.setAttribute(
          'color',
          new THREE.Float32BufferAttribute(
            Array.from({ length: q.attributes.position.count }, () => [o.r, o.g, o.b]).flat(),
            3,
          ),
        );
        return q;
      };
    for (const c of C) {
      let ok = null;
      for (const d of [6, 8, 10, 13, 16])
        for (let i = 0; i < 16 && !ok; i++) {
          const a = i * 2.4,
            x = c.x + Math.cos(a) * d,
            z = c.z + Math.sin(a) * d;
          if (
            free(x, z, 3) &&
            [
              [0, 0],
              [1.5, 0],
              [-1.5, 0],
              [0, 1.5],
              [0, -1.5],
            ].every((q) => G.at(x + q[0], z + q[1]) === 0) &&
            clr.every((q) => Math.hypot(q[0] - x, q[1] - z) > 1.9)
          )
            ok = [x, z];
        }
      if (!ok) continue;
      const [x, z] = ok;
      used.push(ok);
      this.cols.push({ x, z });
      G.circle(x, z, 0.62);
      const T = (q, col) => iron.push(paint(q.translate(x, 0, z), col)),
        L = (pts) =>
          new THREE.LatheGeometry(
            pts.map((p) => new THREE.Vector2(...p)),
            28,
          );
      T(
        L([
          [0, 0],
          [0.66, 0],
          [0.66, 0.1],
          [0.6, 0.16],
          [0.56, 0.34],
          [0.52, 0.36],
          [0.52, 2.5],
          [0.62, 2.56],
          [0.68, 2.66],
          [0.6, 2.72],
          [0.5, 2.95],
          [0.28, 3.12],
          [0.16, 3.2],
          [0.12, 3.3],
          [0, 3.32],
        ]),
        '#24483f',
      );
      T(new THREE.TorusGeometry(0.63, 0.035, 8, 32).rotateX(Math.PI / 2).translate(0, 2.62, 0), '#c98b3a');
      T(new THREE.TorusGeometry(0.57, 0.025, 8, 32).rotateX(Math.PI / 2).translate(0, 0.36, 0), '#c98b3a');
      for (let i = 0; i < 5; i++) {
        const A = i * 1.2566 + n,
          y = 1.52 + (i % 2 ? 0.12 : -0.04);
        sheet((n + i * 3) % 8, 0.66, ((i % 3) - 1) * 0.02, (a, b, d) => {
          const q = A + a / 0.53,
            r = 0.53 + d * 0.8;
          return [x + Math.sin(q) * r, y + b, z + Math.cos(q) * r];
        });
      }
      n++;
    }
    if (iron.length) {
      const m = new THREE.Mesh(
        mergeGeometries(iron),
        std(
          { vertexColors: true, roughness: 0.45, metalness: 0.35 },
          { key: 'column', emissive: 'totalEmissiveRadiance+=diffuseColor.rgb*.12*uNight;' },
        ),
      );
      m.castShadow = m.receiveShadow = true;
      scene.add(m);
    }
    const m = (this.m = new THREE.Mesh(
      mergeGeometries(geo),
      std(
        { map, roughness: 0.95, side: THREE.DoubleSide },
        {
          key: 'news' + P.F,
          uniforms: { uFilm: { value: P.tex }, uEyes: { value: P.eyes } },
          vHead: 'attribute vec3 shot; varying vec3 vShot;',
          vMain: 'vShot=shot;',
          vPos: '{ float wb=sin(uTime*2.1+position.x*3.+position.z*2.); transformed+=normal*.006*wb; }',
          fHead: 'varying vec3 vShot; uniform sampler2D uFilm;' + film(P),
          color:
            '{ vec2 q=vShot.yz; if(vShot.x>-.5&&min(q.x,q.y)>0.&&max(q.x,q.y)<1.){ vec3 f=film(floor(vShot.x+.5),q,0.); float l=pow(max(0.,dot(f,vec3(.3,.59,.11))),.8); l=l*1.25+.03; diffuseColor.rgb=mix(vec3(.035,.02,.012),vec3(.8,.68,.46),clamp(l,0.,1.)); } if(!gl_FrontFacing) diffuseColor.rgb=vec3(.55,.46,.3); }',
          emissive:
            'totalEmissiveRadiance+=diffuseColor.rgb*(.05+uNight*(.03+.13*smoothstep(.02,.4,lampAt((cameraPosition+vFogW).xz))));',
        },
      ),
    ));
    m.receiveShadow = true;
    scene.add(m);
    this.n = geo.length;
  }
}
