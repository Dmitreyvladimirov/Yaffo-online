// Everyday wonders: oranges that float and glow, owls with the post, film stills that look back.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { U, std, patch } from './env.js';
import { thin } from './city.js';
import { film } from './news.js';

const paint = (g, c, wing = 0, head = 0) => {
  g = g.index ? g.toNonIndexed() : g;
  g.deleteAttribute('uv');
  const n = g.attributes.position.count,
    o = new THREE.Color(c),
    a = new Float32Array(n * 3),
    m = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    a.set([o.r, o.g, o.b], i * 3);
    m.set([wing, head], i * 2);
  }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  g.setAttribute('mv', new THREE.BufferAttribute(m, 2));
  return g;
};
const ball = (r, x, y, z, a, b, c) => new THREE.SphereGeometry(r, 14, 10).scale(a, b, c).translate(x, y, z);
// feathers with uneven ends; s = side
const wing = (s, col, tip) => {
  const P = [],
    tri = (a, b, c) => P.push(...a, ...b, ...c),
    N = 9;
  for (let i = 0; i < N; i++) {
    const u = i / N,
      v = (i + 1) / N,
      x = (q) => s * (0.05 + q * 0.5),
      f = (q) => 0.1 - q * q * 0.1,
      b = (q) => -0.13 - 0.07 * Math.sin(q * 3.1);
    tri([x(u), 0.012, f(u)], [x(v), 0.012, f(v)], [x(v), 0, b(v) + 0.05]);
    tri([x(u), 0.012, f(u)], [x(v), 0, b(v) + 0.05], [x(u), 0, b(u) + 0.05]);
    tri(
      [x(u), 0.001, b(u) + 0.051],
      [x(v), 0.001, b(v) + 0.051],
      [x((u + v) / 2 + 0.03), -0.006, b((u + v) / 2) - 0.035],
    );
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.computeVertexNormals();
  return paint(g, col, s);
};
const face = (y, z) => [
  paint(ball(0.088, 0, y, z, 1.1, 0.95, 0.95), '#ffffff', 0, 1),
  ...[-1, 1].flatMap((s) => [
    paint(ball(0.045, s * 0.038, y + 0.008, z + 0.058, 1, 1, 0.5), '#f7ecd6', 0, 1),
    paint(ball(0.021, s * 0.037, y + 0.01, z + 0.078, 1, 1, 0.6), '#ff9a1e', 0, 1),
    paint(ball(0.0115, s * 0.037, y + 0.01, z + 0.09, 1, 1, 0.5), '#0d0806', 0, 1),
    paint(new THREE.ConeGeometry(0.02, 0.06, 5).rotateZ(-s * 0.35).translate(s * 0.06, y + 0.09, z), '#d8c8ac', 0, 1),
  ]),
  paint(new THREE.ConeGeometry(0.012, 0.035, 5).rotateX(2.2).translate(0, y - 0.014, z + 0.09), '#c98b3a', 0, 1),
];
const owl = (fly) =>
  mergeGeometries(
    fly
      ? [
          paint(ball(0.095, 0, 0, -0.03, 1, 0.85, 1.9), '#ffffff'),
          ...face(0.05, 0.15),
          wing(1, '#e4d3b4'),
          wing(-1, '#e4d3b4'),
          paint(
            new THREE.ConeGeometry(0.08, 0.16, 6, 1).scale(1.3, 1, 0.25).rotateX(-1.5).translate(0, 0, -0.25),
            '#d8c8ac',
          ),
          paint(new THREE.BoxGeometry(0.15, 0.1, 0.012).rotateX(0.3).translate(0, -0.13, 0.04), '#fff6dc'),
          paint(ball(0.016, 0, -0.13, 0.054, 1, 1, 0.5), '#a82a1c'),
        ]
      : [
          paint(ball(0.105, 0, 0.16, 0, 1, 1.5, 0.9), '#ffffff'),
          ...face(0.35, 0.02),
          ...[-1, 1].flatMap((s) => [
            paint(ball(0.07, s * 0.085, 0.17, -0.015, 0.5, 1.75, 1.05).rotateX(0.12), '#cdb48c'),
            paint(ball(0.018, s * 0.035, 0.012, 0.05, 1, 0.6, 1.7), '#c98b3a'),
          ]),
          ...[0, 1, 2, 3, 4, 5, 6].map((i) =>
            paint(
              ball(
                0.011,
                ((i % 3) - 1) * 0.04,
                0.1 + ((i / 3) | 0) * 0.055,
                0.088 - ((i / 3) | 0) * 0.003,
                1,
                1.4,
                0.4,
              ),
              '#7a5a34',
            ),
          ),
        ],
  );
const FEATHER = ['#d8d0c0', '#a87c4c', '#8d7b68', '#bf9f70', '#7d6248'];

export class Wonder {
  constructor(scene, w, G, { quest, venue, trams, news, photos, near, low }) {
    this.G = G;
    this.o = new THREE.Object3D();
    const r = Math.random,
      R = [near, ...quest.R];
    /* glowing Jaffa oranges: above the squares while lamps burn around them, always in the great hall */
    const cg = mergeGeometries([
      paint(new THREE.SphereGeometry(0.088, 9, 6).scale(1, 0.94, 1).translate(0, 0.12, 0), '#ff7a14'),
      paint(new THREE.CylinderGeometry(0.005, 0.007, 0.05, 5).translate(0, 0.22, 0), '#4d5a22'),
      ...[-1, 1].map((q) =>
        paint(
          new THREE.SphereGeometry(0.05, 7, 4)
            .scale(1, 0.12, 0.45)
            .rotateZ(q * 0.5)
            .translate(q * 0.045, 0.225 + q * 0.006, 0),
          '#4f8a34',
        ),
      ),
    ]);
    const cm = (hall) =>
      patch(new THREE.MeshBasicMaterial({ vertexColors: true }), {
        key: 'candle' + hall,
        vHead: 'varying float vCy; varying float vCp;',
        vPos: `{ float ph=instanceMatrix[3].x*3.1+instanceMatrix[3].z*1.7; vCp=ph; vCy=position.y; transformed.y+=sin(uTime*.8+ph)*.14; }`,
        fHead: 'varying float vCy; varying float vCp;',
        color: `{ float k=${hall ? '1.' : 'smoothstep(.03,.2,lampAt((cameraPosition+vFogW).xz))*(.25+.75*uNight)'}; if(k<.03) discard; diffuseColor.rgb*=diffuseColor.r>.5?mix(2.6,.75,clamp((vCy-.04)/.17,0.,1.))*(1.+.12*sin(uTime*2.3+vCp)):.8; diffuseColor.rgb*=k; }`,
      });
    const put = (L, hall) => {
      const m = new THREE.InstancedMesh(cg, cm(hall), L.length);
      L.forEach(([x, y, z, s], i) => {
        this.o.position.set(x, y, z);
        this.o.rotation.set(0, i, 0);
        this.o.scale.setScalar(s);
        this.o.updateMatrix();
        m.setMatrixAt(i, this.o.matrix);
      });
      m.frustumCulled = false;
      scene.add(m);
      return m;
    };
    const L = [];
    for (let i = 0, n = low ? 200 : 620; i < n * 3 && L.length < n; i++) {
      const c = R[i % R.length],
        a = r() * 6.283,
        d = 1.5 + r() ** 0.7 * 17,
        x = c.x + Math.cos(a) * d,
        z = c.z + Math.sin(a) * d;
      if (G.at(x, z) === 2 || G.at(x + 0.6, z) === 2 || G.at(x - 0.6, z) === 2) continue;
      L.push([x, 3.5 + r() * 3.6 + d * 0.06, z, 1.1 + r() * 0.6]);
    }
    this.out = put(L, 0);
    const I = [];
    for (let i = 0; i < (low ? 110 : 260); i++) {
      const v = venue.toWorld((r() - 0.5) * 2 * (venue.HW - 1), -venue.V - 1 - r() * (venue.DZ - venue.V - 4));
      I.push([v.x, 4.5 + r() * 1.9, v.z, 0.8 + r() * 0.5]);
    }
    this.hall = put(I, 1);
    thin(this.out, 75);
    /* owls */
    const om = (f) =>
      std(
        { vertexColors: true, roughness: 0.85, side: THREE.DoubleSide },
        {
          key: 'owl' + f,
          vHead: 'attribute vec2 mv;',
          vPos: `{ float ph=instanceMatrix[3].${f ? 'y*0.' : 'x*2.3+instanceMatrix[3].z'}; ${f ? 'ph=float(gl_InstanceID)*2.4; float glide=smoothstep(-.2,.5,sin(uTime*.7+ph)); float a=mv.x*(sin(uTime*9.+ph)*.75*glide+.12); float c=cos(a), s=sin(a); if(mv.x!=0.){ transformed.xy=mat2(c,s,-s,c)*transformed.xy; } transformed.y-=sin(uTime*9.+ph)*.03*glide;' : 'float h=floor(uTime*.45+ph), q=fract(uTime*.45+ph); float a0=(fract(sin(h*12.9)*437.5)-.5)*3.2, a1=(fract(sin((h+1.)*12.9)*437.5)-.5)*3.2; float a=mix(a0,a1,smoothstep(.82,.95,q))*mv.y; float c=cos(a), s=sin(a); transformed.xz=mat2(c,-s,s,c)*transformed.xz;'} }`,
          emissive: 'totalEmissiveRadiance+=diffuseColor.rgb*(.05+.09*uNight);',
        },
      );
    const birds = (f, n) => {
      const m = new THREE.InstancedMesh(owl(f), om(f ? 1 : 0), n);
      for (let i = 0; i < n; i++) m.setColorAt(i, new THREE.Color(FEATHER[i % 5]));
      m.frustumCulled = false;
      m.castShadow = !f;
      scene.add(m);
      return m;
    };
    const S = [
      ...news.cols.map((c) => [c.x, 3.33, c.z]),
      ...trams.stops
        .flatMap((q) => {
          const p = trams.platform(q);
          return [[p.x, 0, p.z]];
        })
        .filter(() => false),
    ];
    this.per = birds(false, Math.max(1, S.length));
    S.forEach((p, i) => {
      this.o.position.set(...p);
      this.o.rotation.set(0, i * 2.1, 0);
      this.o.scale.setScalar(1.25);
      this.o.updateMatrix();
      this.per.setMatrixAt(i, this.o.matrix);
    });
    thin(this.per, 90);
    this.fl = Array.from({ length: low ? 6 : 14 }, (_, i) => {
      const c = R[i % R.length];
      return {
        c,
        a: r() * 6.283,
        d: i % 2 ? 1 : -1,
        r: 9 + r() * 16,
        v: 5 + r() * 2.5,
        h: 4.5 + r() * 5,
        y: 14,
        k: 1.3 + r() * 0.7,
      };
    });
    this.air = birds(true, this.fl.length);
    /* film stills in the hall: dark frames with perforation, like strips of film, in three rows between the pilasters */
    const fr = [],
      pic = [],
      N = photos.N;
    let k = 0;
    for (const s of [-1, 1])
      for (let i = 0; i < 5; i++) {
        const z0 = -venue.V - 4.25 - i * 3.5;
        for (const [dz, y, W] of [
          [-0.8, 2.15, 0.95],
          [0.62, 1.95, 0.7],
          [0.7, 3.15, 0.95],
          [-0.75, 3.75, 0.8],
          [0.55, 4.6, 0.75],
          [-0.5, 5.2, 0.95],
        ]) {
          const H = W * 1.25,
            x = s * (venue.HW - 0.1),
            ry = (-s * Math.PI) / 2,
            M = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y + 0.15, z0 + dz);
          const t = 0.075,
            prof = (w, h, d, a, c) => {
              for (const q of [-1, 1]) {
                fr.push(
                  paint(new THREE.BoxGeometry(a, h + a, d).translate((q * w) / 2, 0, d / 2), c).applyMatrix4(M),
                  paint(new THREE.BoxGeometry(w + a, a, d).translate(0, (q * h) / 2, d / 2), c).applyMatrix4(M),
                );
              }
            };
          prof(W + t, H + t, 0.05, t * 1.5, '#15120f');
          for (let q = 0, n = Math.round(H / 0.11); q < n; q++)
            for (const a of [-1, 1])
              fr.push(
                paint(
                  new THREE.BoxGeometry(0.045, 0.05, 0.004).translate(
                    a * (W / 2 + t * 0.55),
                    (q / (n - 1) - 0.5) * H,
                    0.052,
                  ),
                  '#ffe2a6',
                ).applyMatrix4(M),
              );
          const p = new THREE.PlaneGeometry(W, H).translate(0, 0, 0.03).applyMatrix4(M);
          p.setAttribute(
            'who',
            new THREE.Float32BufferAttribute(
              [0, 1, 2, 3].flatMap(() => [(k * 5) % N, k]),
              2,
            ),
          );
          pic.push(p);
          k++;
        }
      }
    const fm = new THREE.Mesh(
        mergeGeometries(fr),
        std(
          { vertexColors: true, roughness: 0.5, metalness: 0.1 },
          { key: 'gilt', emissive: 'totalEmissiveRadiance+=diffuseColor.rgb*.16;' },
        ),
      ),
      pm = (this.por = new THREE.Mesh(
        mergeGeometries(pic),
        std(
          { roughness: 0.85 },
          {
            key: 'portrait' + photos.F,
            uniforms: { uFilm: { value: photos.tex }, uEyes: { value: photos.eyes } },
            vHead: 'attribute vec2 who; varying vec4 vWho;',
            vMain: 'vWho=vec4(uv,who);',
            fHead: 'varying vec4 vWho; uniform sampler2D uFilm;' + film(photos),
            color:
              '{ vec3 f=film(floor(vWho.z+.5),vWho.xy,floor(vWho.w+.5)); vec2 cr=vWho.xy*vec2(38.,48.); float n=fract(sin(dot(floor(cr*4.),vec2(12.9,78.2)))*437.5); f=pow(max(f,0.),vec3(1.1))*vec3(1.1,.98,.8)*(.9+.14*n); diffuseColor.rgb=f; }',
            emissive: 'totalEmissiveRadiance+=diffuseColor.rgb*.42;',
          },
        ),
      ));
    venue.g.add(fm, pm);
  }
  update(dt, room) {
    this.hall.visible = room;
    if (room) this.out.visible = false;
    else this.out.visible = this.out.count > 0;
    this.air.visible = this.per.visible = !room;
    if (room) return;
    this.fl.forEach((f, i) => {
      f.a += ((f.d * f.v) / f.r) * dt;
      const el = 1.5,
        x = f.c.x + Math.cos(f.a) * f.r,
        z = f.c.z + Math.sin(f.a) * f.r * el,
        ax = f.a + f.d * 0.35,
        q = Math.max(
          this.G.roof(x, z)?.top || 0,
          this.G.roof(f.c.x + Math.cos(ax) * f.r, f.c.z + Math.sin(ax) * f.r * el)?.top || 0,
        ),
        to = (q ? q + 1.6 : f.h) + Math.sin(U.uTime.value * 0.5 + i) * 0.8,
        dy = (to - f.y) * Math.min(1, dt * 1.6);
      f.y += dy;
      this.o.position.set(x, f.y, z);
      this.o.rotation.order = 'YXZ';
      this.o.rotation.set(
        -Math.max(-0.5, Math.min(0.5, (dy / Math.max(dt, 0.001)) * 0.1)),
        Math.atan2(-Math.sin(f.a) * f.d, Math.cos(f.a) * el * f.d),
        -f.d * 0.3,
      );
      this.o.scale.setScalar(f.k);
      this.o.updateMatrix();
      this.air.setMatrixAt(i, this.o.matrix);
    });
    this.air.instanceMatrix.needsUpdate = true;
  }
}
