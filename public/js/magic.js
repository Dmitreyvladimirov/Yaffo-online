// The magic: light-drinking moths, three spells, seven riddles, what wakes up behind them, and the market in the sky.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { std, patch, canvasTex, U } from './env.js';
import { Sparks } from './fx.js';
import { lanternGeo, brass, flame, WIZHAT as HAT } from './hero.js';
import { dressed } from './folk.js';
const SELL = ['thobe', 'dati', 'haredit', 'sous', 'elder'];
import { plate } from './landmarks.js';
import { rng, behind } from './city.js';

export const SPELLS = [
  { id: 'light', c: '#ffb14d' },
  { id: 'lift', c: '#59e0cf' },
  { id: 'show', c: '#bfe3ff' },
];
// kind of riddle at each place: h = heights of hidden lanterns, y and r = where the moths circle
const TASK = {
  post: { k: 'moths', n: 3, y: 3.4, r: 3 },
  rashid: { k: 'hidden', h: [2.6, 6.2, 9.4] },
  nabil: { k: 'moths', n: 5, y: 5, r: 4.2 },
  tatosian: { k: 'crates', n: 3 },
  alhambra: { k: 'hidden', h: [5, 11.5, 22.6] },
  khalaf: { k: 'crates', n: 4 },
  clock: { k: 'moths', n: 4, y: 17.5, r: 5, top: true },
};
const V = (x, y, z) => new THREE.Vector3(x, y, z),
  ease = (x) => {
    x = Math.max(0, Math.min(1, x));
    return x * x * (3 - 2 * x);
  };
const paint = (g, col) => {
  g = g.index ? g.toNonIndexed() : g;
  const c = new THREE.Color(col),
    n = g.attributes.position.count,
    a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  g.deleteAttribute('uv');
  return g;
};
const tri = (pts) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(), 3));
  g.computeVertexNormals();
  return g;
};

/* ---------- many small copies that move: birds of paper, oranges, sparks of water ---------- */
class Flock {
  constructor(scene, geo, mat, n, move) {
    this.m = new THREE.InstancedMesh(geo, mat, n);
    this.m.frustumCulled = false;
    this.m.visible = false;
    this.n = n;
    this.move = move;
    this.o = new THREE.Object3D();
    this.o.rotation.order = 'YXZ';
    this.k = 0;
    this.r = Array.from({ length: n }, (_, i) => (i * 0.618) % 1);
    scene.add(this.m);
  }
  update(dt, t) {
    this.k = Math.min(1, this.k + dt / 3);
    for (let i = 0; i < this.n; i++) {
      this.o.scale.setScalar(ease(this.k * 2 - this.r[i]));
      this.move(this.o, i, t, this.r[i], this.n);
      this.o.updateMatrix();
      this.m.setMatrixAt(i, this.o.matrix);
    }
    this.m.instanceMatrix.needsUpdate = true;
  }
}
const FLAP = (f, a) => ({
  vPos: `transformed.y+=abs(position.x)*sin(uTime*${f.toFixed(1)}+instanceMatrix[3].x*3.+instanceMatrix[3].z*2.)*${a.toFixed(2)};`,
});

/* ---------- moths ---------- */
// soft rounded wings: the outline is a closed curve, the pattern is painted into the points of a fine net
function mothGeo() {
  const P = [],
    dark = new THREE.Color('#081c26'),
    mid = new THREE.Color('#1d5a68'),
    edge = new THREE.Color('#7fb9b0'),
    glow = new THREE.Color('#4df0e0'),
    c = new THREE.Color(),
    st = (a, b, x) => ease((x - a) / (b - a));
  const wing = (s, out, spots, lift) => {
    const cv = new THREE.CatmullRomCurve3(
        out.map((p) => new THREE.Vector3(p[0], 0, p[1])),
        true,
        'centripetal',
      ),
      N = 44,
      R = 11,
      pos = [],
      col = [],
      ix = [],
      q = new THREE.Vector3(),
      root = out[0];
    for (let r = 0; r <= R; r++)
      for (let i = 0; i <= N; i++) {
        cv.getPoint(i / N, q);
        const k = r / R,
          x = root[0] + (q.x - root[0]) * k,
          z = root[1] + (q.z - root[1]) * k,
          sc = 1 + 0.012 * Math.sin(i * 2.4) * k;
        pos.push(x * s * sc, lift + Math.sin(k * 2.6) * 0.035 + 0.012 * Math.sin(i * 0.9) * k, z * sc);
        c.copy(dark).lerp(mid, st(0.1, 0.75, k) * (0.65 + 0.35 * Math.sin(i * 1.5)));
        c.lerp(edge, st(0.86, 0.93, k) * (1 - st(0.95, 1, k)) * 0.75);
        c.lerp(dark, st(0.95, 1, k));
        for (const [a, b, w] of spots) {
          const d = Math.hypot(x - a, z - b) / w;
          c.lerp(dark, 1 - st(1.1, 1.7, d));
          c.lerp(glow, (1 - st(0.75, 1, d)) * st(0.25, 0.5, d));
          c.lerp(glow, 1 - st(0.12, 0.3, d));
        }
        col.push(c.r, c.g, c.b);
      }
    for (let r = 0; r < R; r++)
      for (let i = 0; i < N; i++) {
        const a = r * (N + 1) + i;
        ix.push(a, a + 1, a + N + 1, a + 1, a + N + 2, a + N + 1);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(ix);
    g.computeVertexNormals();
    P.push(g.toNonIndexed());
  };
  for (const s of [-1, 1]) {
    wing(
      s,
      [
        [0.02, 0.06],
        [0.14, 0.26],
        [0.36, 0.42],
        [0.58, 0.47],
        [0.66, 0.38],
        [0.6, 0.2],
        [0.46, 0.05],
        [0.24, -0.02],
      ],
      [[0.45, 0.27, 0.075]],
      0.02,
    );
    wing(
      s,
      [
        [0.02, 0],
        [0.2, 0.03],
        [0.4, -0.02],
        [0.5, -0.16],
        [0.44, -0.32],
        [0.3, -0.42],
        [0.23, -0.6],
        [0.17, -0.4],
        [0.08, -0.18],
      ],
      [[0.32, -0.18, 0.058]],
      0.005,
    );
    const an = new THREE.CatmullRomCurve3(
      [
        [0.02, 0.03, 0.2],
        [0.07, 0.1, 0.3],
        [0.15, 0.13, 0.38],
        [0.22, 0.1, 0.42],
      ].map((v) => new THREE.Vector3(v[0] * s, v[1], v[2])),
    );
    P.push(paint(new THREE.TubeGeometry(an, 10, 0.005, 5), '#9fd8c8'));
    for (let i = 2; i < 10; i++) {
      const q = an.getPoint(i / 10);
      for (const k of [-1, 1])
        P.push(
          paint(
            new THREE.CylinderGeometry(0.0008, 0.0022, 0.055 * (1.15 - i / 10), 3)
              .translate(0, 0.02, 0)
              .rotateZ(k * 1.1)
              .translate(q.x, q.y, q.z),
            '#9fd8c8',
          ),
        );
    }
  }
  // furry chest and a striped, tapering body
  const fur = new THREE.SphereGeometry(0.075, 20, 14),
    f = fur.attributes.position;
  for (let i = 0; i < f.count; i++) {
    const k = 1 + 0.1 * Math.sin(i * 2.7) * Math.sin(i * 0.9);
    f.setXYZ(i, f.getX(i) * k, f.getY(i) * k * 0.95, f.getZ(i) * k * 1.35 + 0.07);
  }
  fur.computeVertexNormals();
  P.push(paint(fur, '#5d7f78'));
  const ab = new THREE.LatheGeometry(
      [
        [0, -0.36],
        [0.018, -0.33],
        [0.036, -0.24],
        [0.05, -0.14],
        [0.055, -0.05],
        [0.045, 0.03],
      ].map((v) => new THREE.Vector2(...v)),
      14,
    ).rotateX(Math.PI / 2),
    g = paint(ab, '#12333d'),
    ap = g.attributes.position,
    ac = g.attributes.color;
  for (let i = 0; i < ap.count; i++) if (Math.sin(ap.getZ(i) * 85) > 0.2) ac.setXYZ(i, 0.16, 0.33, 0.32);
  P.push(g);
  P.push(paint(new THREE.SphereGeometry(0.036, 12, 10).translate(0, 0.012, 0.19), '#2b4a4a'));
  return mergeGeometries(P);
}

export class Magic {
  constructor(scene, G, B, { quest, venue, lm, traffic, crowd, lamps, low, radio, cam, pos, me }) {
    Object.assign(this, { scene, G, quest, venue, lm, traffic, crowd, lamps, low, radio, cam, pos, me });
    this.spell = 0;
    this.cool = 0;
    this.bolts = [];
    this.up = [];
    this.live = [];
    this.pulse = null;
    this.target = null;
    this.on = { place() {}, note() {} };
    this.fx = new Sparks(scene, low ? 700 : 1600);
    const r = rng(77);
    this.moth = new THREE.InstancedMesh(
      mothGeo(),
      std(
        { vertexColors: true, side: THREE.DoubleSide, roughness: 0.7 },
        {
          key: 'moth',
          ...FLAP(13, 0.95),
          emissive:
            'totalEmissiveRadiance+=diffuseColor.rgb*(.22+2.4*smoothstep(.45,.75,diffuseColor.g)*smoothstep(.5,.2,diffuseColor.r));',
        },
      ),
      40,
    );
    this.moth.frustumCulled = false;
    scene.add(this.moth);
    this.moths = [];
    this.mo = new THREE.Object3D();
    this.mo.rotation.order = 'YXZ';
    const lg = lanternGeo(),
      bm = brass(),
      crate = this.crate(),
      cm = std({ vertexColors: true, roughness: 0.8 });
    this.P = quest.R.map((q) => {
      const t = TASK[q.p.id],
        e = q.e,
        P = { q, t, id: q.p.id, left: 0, open: false, done: false, c: V(q.x, 0, q.z), hid: [], crates: [] };
      if (t.k === 'moths') {
        const c = t.top ? { x: -190.3, z: -338.5 } : q;
        if (t.top) {
          const b = B.find((b) => b[0] === 4869)[6];
          c.x = c.z = 0;
          for (let i = 0; i < b.length; i += 2) {
            c.x += b[i] / 5 / b.length;
            c.z += b[i + 1] / 5 / b.length;
          }
          P.tower = c;
          q.g.position.set(c.x, 21.6, c.z);
          q.beam.position.y = 2;
        }
        for (let i = 0; i < t.n; i++)
          this.moths.push({ P, i, n: t.n, c, y: t.y, r: t.r, ph: (i / t.n) * 6.283, p: V(c.x, t.y, c.z), a: 0, hp: 1 });
        P.left = t.n;
      }
      if (t.k === 'hidden') {
        P.left = t.h.length;
        t.h.forEach((y, i) => {
          const s = t.h.length > 2 && i === 2 && q.p.id === 'alhambra' ? 0 : (i - 1) * Math.min(6.5, e.L * 0.3),
            d = q.p.id === 'alhambra' && i === 2 ? 2.6 : 1.1,
            g = new THREE.Group(),
            a = new THREE.Mesh(lg, bm),
            f = new THREE.Mesh(
              new THREE.SphereGeometry(0.07, 12, 8).scale(1, 1.4, 1),
              new THREE.MeshBasicMaterial({ color: '#8fd8ff' }),
            );
          g.add(a, f);
          g.scale.setScalar(2.1);
          g.position.set(e.x + e.nx * d - e.nz * s, y, e.z + e.nz * d + e.nx * s);
          g.visible = false;
          scene.add(g);
          P.hid.push({ P, g, f, p: g.position, seen: false, lit: false, by: y });
        });
      }
      if (t.k === 'crates') {
        P.left = t.n;
        for (let i = 0; i < t.n; i++) {
          const a = (i * 6.283) / t.n + 0.4,
            m = new THREE.Mesh(crate, cm),
            y = i === t.n - 1 && t.n > 3 ? 1.02 : 0.18;
          m.position.set(q.x + (y > 1 ? 0 : Math.sin(a) * 0.85), y, q.z + (y > 1 ? 0 : Math.cos(a) * 0.85));
          m.rotation.y = a + 0.3;
          m.castShadow = m.receiveShadow = true;
          scene.add(m);
          P.crates.push({ P, m, p: V(m.position.x, y + 0.4, m.position.z) });
        }
        q.r.visible = false;
      }
      return P;
    });
    this.alive(B);
    this.market(r);
    this.v = V(0, 0, 0);
    this.w = V(0, 0, 0);
    this.u = V(0, 0, 0);
  }
  crate() {
    const P = [],
      b = (x, y, z, a, c, d, col) => P.push(paint(new THREE.BoxGeometry(a, c, d).translate(x, y, z), col));
    for (let i = 0; i < 4; i++) {
      const y = 0.09 + i * 0.16;
      for (const s of [-1, 1]) {
        b(0, y, s * 0.4, 0.86, 0.13, 0.03, i % 2 ? '#c89a5c' : '#b98a4e');
        b(s * 0.41, y, 0, 0.03, 0.13, 0.8, i % 2 ? '#b98a4e' : '#c89a5c');
      }
    }
    b(0, 0.03, 0, 0.82, 0.04, 0.8, '#8a6236');
    for (const x of [-1, 1]) for (const z of [-1, 1]) b(x * 0.39, 0.32, z * 0.38, 0.06, 0.64, 0.06, '#8a6236');
    for (let i = 0; i < 16; i++)
      P.push(
        paint(
          new THREE.IcosahedronGeometry(0.115, 1).translate(
            ((i % 4) - 1.5) * 0.2,
            0.62 + ((i * 7) % 5) * 0.012,
            ((i >> 2) - 1.5) * 0.19,
          ),
          ['#ff8a1e', '#ff9a32', '#f57a14'][i % 3],
        ),
      );
    return mergeGeometries(P);
  }

  /* ---------- what wakes up at each place; hidden until its lantern burns ---------- */
  alive(B) {
    const S = this.scene,
      at = (id) => this.P.find((p) => p.id === id),
      mid = (id) => {
        const r = B.find((b) => b[0] === id),
          a = r[6];
        let x = 0,
          z = 0;
        for (let i = 0; i < a.length; i += 2) {
          x += a[i] / 5 / a.length;
          z += a[i + 1] / 5 / a.length;
        }
        return { x, z, h: r[4] / 10 };
      };
    const glow = (c, k = 1) =>
        patch(new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide }), {
          key: 'flame',
        }),
      n = this.low ? 0.6 : 1;
    {
      // post office: letters fold themselves into birds
      const g = mergeGeometries([
          paint(
            tri([
              [0, 0, 0.3],
              [0.5, 0.02, -0.12],
              [0, 0, -0.2],
            ]),
            '#fff4dc',
          ),
          paint(
            tri([
              [0, 0, 0.3],
              [0, 0, -0.2],
              [-0.5, 0.02, -0.12],
            ]),
            '#f0dfbf',
          ),
          paint(
            tri([
              [0, 0, 0.1],
              [0, -0.16, -0.16],
              [0, 0, -0.34],
            ]),
            '#e0c9a0',
          ),
        ]),
        c = mid(35628);
      at('post').fx = new Flock(
        S,
        g,
        std(
          { vertexColors: true, side: THREE.DoubleSide, roughness: 0.8 },
          { key: 'paper', ...FLAP(9, 0.8), emissive: 'totalEmissiveRadiance+=diffuseColor.rgb*.42;' },
        ),
        (60 * n) | 0,
        (o, i, t, r) => {
          const a = t * (0.22 + r * 0.13) + i * 2.4,
            R = 13 + r * 13;
          o.position.set(
            c.x + Math.cos(a) * R,
            9 + ((i * 0.377) % 1) * 15 + Math.sin(t + i) * 1.1,
            c.z + Math.sin(a) * R,
          );
          o.rotation.set(Math.cos(t + i) * 0.2, -a, 0.35);
        },
      );
    }
    {
      // cinema: the projector paints the sky
      const g = new THREE.CylinderGeometry(3.4, 0.25, 55, 20, 1, true).translate(0, 27.5, 0),
        m = patch(
          new THREE.MeshBasicMaterial({
            transparent: true,
            depthWrite: false,
            side: THREE.DoubleSide,
            blending: THREE.AdditiveBlending,
          }),
          {
            key: 'proj',
            vHead: 'varying vec2 vB; varying vec3 vO; varying float vI;',
            vMain: 'vB=uv; vO=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal); vI=float(gl_InstanceID);',
            fHead: 'varying vec2 vB; varying vec3 vO; varying float vI;',
            color:
              'float pf=abs(dot(vO,normalize(vFogW))); vec3 pc=.55+.45*cos(vec3(0.,2.1,4.2)+vI*2.+uTime*.6+floor(vB.y*18.-uTime*2.)*.5); diffuseColor=vec4(pc,(1.-vB.y)*pf*pf*.4*(.75+.25*step(.12,fract(vB.y*18.-uTime*2.))));',
          },
        );
      m.defines = { USE_UV: '' };
      const c = this.venue.c,
        f = this.venue.f,
        h = mid(5249).h;
      const fl = new Flock(S, g, m, 3, (o, i, t) => {
        o.position.set(c.x - f.nx * 4 - f.nz * (i - 1) * 5, h, c.z - f.nz * 4 + f.nx * (i - 1) * 5);
        o.rotation.set(Math.sin(t * 0.31 + i * 2) * 0.5, i * 2.1 + t * 0.11, Math.cos(t * 0.23 + i) * 0.35);
      });
      fl.m.renderOrder = 4;
      at('rashid').fx = fl;
    }
    {
      // Gesher: the water of the real fountain climbs into the air
      const g = new THREE.OctahedronGeometry(0.13, 0).scale(0.7, 1.5, 0.7);
      at('nabil').fx = new Flock(S, g, glow('#6fe9ff', 1.5), (130 * n) | 0, (o, i, t, r) => {
        const u = (r + t * 0.045) % 1,
          a = u * 15 + (i % 3) * 2.094,
          R = 1.1 + Math.sin(u * Math.PI) * 5.5;
        o.position.set(153.7 + Math.cos(a) * R, 2 + u * 17, -438.2 + Math.sin(a) * R);
        o.scale.multiplyScalar(Math.sin(u * Math.PI) * 1.5);
        o.rotation.set(0, t * 2 + i, 0);
      });
    }
    {
      // Tatosian House: night flowers climb the walls
      const b = B.find((b) => b[0] === 25523),
        r = b[6],
        pts = [],
        R = rng(5);
      for (let i = 0; i < r.length; i += 2) {
        const k = (i + 2) % r.length,
          ax = r[i] / 10,
          az = r[i + 1] / 10,
          bx = r[k] / 10,
          bz = r[k + 1] / 10,
          L = Math.hypot(bx - ax, bz - az);
        if (L < 3) continue;
        const nx = (bz - az) / L,
          nz = -(bx - ax) / L;
        for (let j = 0; j < L * 2.6; j++) {
          const u = R(),
            y = 0.6 + R() ** 1.2 * (b[4] / 10 - 0.4),
            w = Math.sin(y * 1.1 + i) * 0.8,
            d = Math.max(0.3, Math.min(L - 0.3, Math.round((u * L) / 2.6) * 2.6 + w + (R() - 0.5) * 0.9));
          pts.push([
            ax + ((bx - ax) * d) / L + nx * 0.28,
            y,
            az + ((bz - az) * d) / L + nz * 0.28,
            Math.atan2(nx, nz),
            R(),
          ]);
        }
      }
      const P = [];
      for (let i = 0; i < 6; i++)
        P.push(
          paint(
            tri([
              [0, 0, 0],
              [0.09, 0.2, 0.1],
              [-0.09, 0.2, 0.1],
              [0.09, 0.2, 0.1],
              [0, 0.3, 0.06],
              [-0.09, 0.2, 0.1],
            ]).rotateZ((i * Math.PI) / 3),
            i % 2 ? '#ff8f4a' : '#ffb26b',
          ),
        );
      P.push(paint(new THREE.SphereGeometry(0.05, 8, 6).translate(0, 0, 0.05), '#fff0b0'));
      const L = pts.length;
      at('tatosian').fx = new Flock(
        S,
        mergeGeometries(P),
        std(
          { vertexColors: true, side: THREE.DoubleSide },
          {
            key: 'flower',
            emissive: 'totalEmissiveRadiance+=diffuseColor.rgb*(.75+.25*sin(uTime*1.4+instCol));',
            vHead: 'varying float vIc;',
            vMain: 'vIc=instanceMatrix[3].x*2.+instanceMatrix[3].y;',
            fHead: 'varying float vIc;\n#define instCol vIc\n',
          },
        ),
        L,
        (o, i, t) => {
          const p = pts[i];
          o.position.set(p[0], p[1], p[2]);
          o.rotation.set(0, p[3], p[4] * 6 + Math.sin(t + i) * 0.1);
          o.scale.multiplyScalar(0.75 + p[4] * 0.9);
        },
      );
    }
    {
      // Khalaf House once stood among orchards: the oranges are back
      const c = mid(32824);
      at('khalaf').fx = new Flock(
        S,
        mergeGeometries([
          paint(new THREE.IcosahedronGeometry(0.24, 2), '#ff8416'),
          paint(new THREE.SphereGeometry(0.1, 6, 4).scale(1.5, 0.25, 0.7).translate(0.1, 0.25, 0), '#4f8f3a'),
        ]),
        std(
          { vertexColors: true, roughness: 0.45 },
          { key: 'orange', emissive: 'totalEmissiveRadiance+=diffuseColor.rgb*.55;' },
        ),
        (110 * n) | 0,
        (o, i, t, r) => {
          const a = i * 2.39996 + t * 0.07,
            R = 7 + ((i * 0.377) % 1) * 13;
          o.position.set(c.x + Math.cos(a) * R, 1.6 + r * 17 + Math.sin(t * 0.8 + i) * 0.5, c.z + Math.sin(a) * R);
          o.rotation.set(t * 0.5 + i, i, 0);
          o.scale.multiplyScalar(0.8 + r * 0.9);
        },
      );
    }
    {
      // Clock Tower: wheels of time turn in the air
      const c = at('clock').tower,
        P = [new THREE.TorusGeometry(1, 0.012, 6, 90).rotateX(Math.PI / 2)];
      for (let i = 0; i < 12; i++)
        P.push(
          new THREE.BoxGeometry(0.014, 0.02, i % 3 ? 0.07 : 0.15).translate(0, 0, 0.93).rotateY((i * Math.PI) / 6),
        );
      for (let i = 0; i < 60; i++)
        P.push(new THREE.BoxGeometry(0.006, 0.012, 0.03).translate(0, 0, 0.97).rotateY((i * Math.PI) / 30));
      P.push(new THREE.BoxGeometry(0.03, 0.02, 0.7).translate(0, 0, 0.35));
      const g = mergeGeometries(
        P.map((p) => {
          p = p.toNonIndexed();
          p.deleteAttribute('uv');
          return p;
        }),
      );
      at('clock').fx = new Flock(S, g, glow('#ffc25e', 1.7), 3, (o, i, t) => {
        o.position.set(c.x, [9.5, 14.5, 20][i], c.z);
        o.rotation.set(Math.sin(t * 0.4 + i * 2) * 0.16, t * [0.5, -0.8, 0.35][i], Math.cos(t * 0.33 + i) * 0.16);
        o.scale.multiplyScalar([7, 9.5, 6][i]);
      });
    }
    {
      // Alhambra: the light bulbs of its turret leave the wall
      const e = this.lm.at.alhambra;
      at('alhambra').fx = new Flock(
        S,
        new THREE.SphereGeometry(0.12, 8, 6),
        glow('#ffe09a', 2),
        (90 * n) | 0,
        (o, i, t, r) => {
          const a = i * 0.21 + t * 0.5,
            u = (i * 0.0111 + t * 0.02) % 1;
          o.position.set(
            e.x + e.nx * 1.5 + Math.cos(a + u * 9) * (2.8 + u * 4),
            3 + u * 26,
            e.z + e.nz * 1.5 + Math.sin(a + u * 9) * (2.8 + u * 4),
          );
          o.scale.multiplyScalar(0.6 + 0.7 * Math.sin(t * 4 + i) ** 2);
        },
      );
      at('alhambra').rocket = V(e.x, 25, e.z);
    }
  }

  /* ---------- the market in the sky ---------- */
  market(r) {
    const G = this.G,
      S = this.scene,
      M = (this.mk = { on: false, k: 0, g: new THREE.Group(), c: V(122, 37, -232), stalls: [], who: [] });
    M.g.visible = false;
    S.add(M.g);
    const W = [],
      C = ['#8a5a34', '#9a683d', '#7a4e2c', '#a87445'];
    const decks = [
        [0, 0, 0, 9.2],
        [-19, 1.6, 6, 5.6],
        [10, -1.4, 20, 5.6],
      ],
      step = (a, b, n) => {
        for (let i = 1; i <= n; i++) {
          const u = i / (n + 1),
            A = decks[a],
            B = decks[b],
            L = Math.hypot(B[0] - A[0], B[2] - A[2]),
            s = (A[3] + (L - A[3] - B[3]) * u) / L;
          decks.push([A[0] + (B[0] - A[0]) * s, A[1] + (B[1] - A[1]) * u, A[2] + (B[2] - A[2]) * s, 1.15]);
        }
      };
    step(0, 1, 3);
    step(0, 2, 4);
    const box = (x, y, z, a, b, c, col, ry = 0) =>
        W.push(paint(new THREE.BoxGeometry(a, b, c).rotateY(ry).translate(x, y, z), col)),
      bulbs = [],
      silk = [];
    M.decks = decks.map(([x, y, z, R]) => {
      const n = Math.ceil((R * 2) / 0.42);
      for (let i = 0; i < n; i++) {
        const q = -R + ((i + 0.5) * R * 2) / n,
          l = Math.sqrt(Math.max(0.05, R * R - q * q)) * 2;
        box(x + q, y - 0.06, z, (R * 2) / n - 0.025, 0.12, l, C[(i * 7) % 4]);
      }
      W.push(paint(new THREE.TorusGeometry(R, 0.1, 6, 48).rotateX(Math.PI / 2).translate(x, y - 0.1, z), '#5b3720'));
      if (R > 3) {
        const m = (R * 2.2) | 0;
        for (let i = 0; i < m; i++) {
          const a = (i / m) * 6.283,
            X = x + Math.cos(a) * (R - 0.15),
            Z = z + Math.sin(a) * (R - 0.15);
          box(X, y + 0.5, Z, 0.08, 1, 0.08, '#5b3720');
          bulbs.push([X, y + 1.08, Z, 0.075]);
        }
        for (let i = 0; i < (R > 8 ? 5 : 3); i++) {
          const a = (i / (R > 8 ? 5 : 3)) * 6.283 + 0.5,
            X = x + Math.cos(a) * R * 0.8,
            Z = z + Math.sin(a) * R * 0.8,
            Y = y + 9 + r() * 3;
          silk.push([X, Y, Z, 1.7 + r() * 0.7]);
          W.push(paint(new THREE.CylinderGeometry(0.02, 0.02, Y - y, 4).translate(X, (Y + y) / 2, Z), '#5b3720'));
        }
      }
      return { x: M.c.x + x, y: M.c.y + y, z: M.c.z + z, r: R };
    });
    const stall = (d, a, id, sign, col, goods) => {
      const [x, y, z, R] = decks[d],
        q = R - 2,
        X = x + Math.cos(a) * q,
        Z = z + Math.sin(a) * q,
        ry = Math.atan2(-Math.cos(a), -Math.sin(a)),
        L = (u, v) => [X + Math.cos(ry) * u + Math.sin(ry) * v, Z - Math.sin(ry) * u + Math.cos(ry) * v],
        b = (u, h, v, w, hh, dd, c) => {
          const [p, s] = L(u, v);
          box(p, y + h, s, w, hh, dd, c, ry);
        };
      b(0, 0.5, 0.35, 2.7, 1, 0.7, '#6b4326');
      b(0, 1.03, 0.4, 2.9, 0.07, 0.95, '#b98a4e');
      for (const u of [-1.35, 1.35]) for (const v of [-0.75, 0.75]) b(u, 1.3, v, 0.08, 2.6, 0.08, '#5b3720');
      for (let i = 0; i < 8; i++) {
        const [p, s] = L(-1.4 + i * 0.4, 0);
        W.push(
          paint(
            new THREE.BoxGeometry(0.4, 0.05, 2.1)
              .rotateX(0.16)
              .rotateY(ry)
              .translate(p, y + 2.72, s),
            i % 2 ? '#fff0d2' : col,
          ),
        );
        const [p2, s2] = L(-1.4 + i * 0.4, 1.04);
        W.push(
          paint(
            new THREE.BoxGeometry(0.4, 0.28, 0.04).rotateY(ry).translate(p2, y + 2.42, s2),
            i % 2 ? '#fff0d2' : col,
          ),
        );
      }
      for (let i = 0; i < 12; i++) {
        const [p, s] = L(-1.15 + (i % 6) * 0.46, 0.22 + (i > 5 ? 0.32 : 0));
        goods(p, y + 1.07, s, i);
      }
      const l = plate(sign, '#ffe2a6', '#23404a', 2.5, 0.42, 110);
      const [p, s] = L(0, 1.12);
      l.position.set(p, y + 3.02, s);
      l.rotation.y = ry;
      M.g.add(l);
      const [kx, kz] = L(0, -0.35),
        [fx, fz] = L(0, 1.7);
      const w = dressed(S, SELL[M.who.length % SELL.length], true);
      w.m.scale.setScalar(0.98);
      w.m.visible = false;
      w.at = V(M.c.x + kx, M.c.y + y, M.c.z + kz);
      w.ry = ry;
      M.who.push(w);
      if (id) M.stalls.push({ id, p: V(M.c.x + fx, M.c.y + y, M.c.z + fz) });
    };
    const ball =
        (c, s, dy = 0) =>
        (x, y, z) =>
          W.push(paint(new THREE.IcosahedronGeometry(s, 1).translate(x, y + s + dy, z), c)),
      bottle = (x, y, z, i) => {
        const c = ['#59e0cf', '#ff8a5c', '#c7a2ff', '#ffd27a'][i % 4];
        bulbs.push([x, y + 0.12, z, 0.1, c]);
        W.push(paint(new THREE.CylinderGeometry(0.03, 0.05, 0.14, 8).translate(x, y + 0.27, z), '#8a5a34'));
      },
      roll = (x, y, z, i) =>
        W.push(
          paint(
            new THREE.CylinderGeometry(0.09, 0.09, 0.5, 10).rotateX(Math.PI / 2).translate(x, y + 0.09, z),
            ['#8c2f39', '#1c5660', '#d98b2b', '#3e4f8a', '#5f7a3a'][i % 5],
          ),
        ),
      hat = (x, y, z, i) =>
        i % 2 || W.push(HAT(['#5a2f4a', '#2b3f2f', '#8a3a1f'][i % 3], '#ffd27a').translate(x, y, z));
    stall(0, 0.9, 'cloak', 'גלימות · عباءات', '#1c7c80', roll);
    stall(0, 2.6, 'trail', 'ניצוצות · شرارات', '#d9632a', bottle);
    stall(0, 4.4, 'hat', 'כובעים · قبعات', '#8c2f55', hat);
    stall(1, 3.2, '', 'תפוזי יפו · برتقال يافا', '#d98b2b', ball('#ff8416', 0.13));
    stall(2, 1.4, '', 'פנסים · فوانيس', '#2f6f8f', (x, y, z, i) => {
      if (i % 2) return;
      W.push(lanternGeo().translate(x, y + 0.2, z));
      bulbs.push([x, y + 0.2, z, 0.06]);
    });
    const ms = std(
        { vertexColors: true, roughness: 0.8, side: THREE.DoubleSide },
        { key: 'market', emissive: 'totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.66,.36)*.3;' },
      ),
      wood = new THREE.Mesh(mergeGeometries(W), ms);
    wood.castShadow = wood.receiveShadow = true;
    M.g.add(wood);
    const sph = (list, geo, mat) => {
      const m = new THREE.InstancedMesh(geo, mat, list.length),
        o = new THREE.Object3D(),
        c = new THREE.Color();
      list.forEach((b, i) => {
        o.position.set(b[0], b[1], b[2]);
        o.scale.setScalar(b[3]);
        o.updateMatrix();
        m.setMatrixAt(i, o.matrix);
        m.setColorAt(i, c.set(b[4] || '#ffc06a'));
      });
      m.frustumCulled = false;
      M.g.add(m);
      return m;
    };
    sph(
      bulbs,
      new THREE.SphereGeometry(1, 10, 8),
      patch(new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 1.9, 1.9) }), { key: 'flame' }),
    );
    // big paper lanterns carry the platforms
    sph(
      silk.map((s, i) => [...s, ['#ff9a3c', '#f2653a', '#ffc861', '#2fa6a0'][i % 4]]),
      new THREE.SphereGeometry(1, 26, 18).scale(1, 1.12, 1),
      patch(new THREE.MeshBasicMaterial({}), {
        key: 'silk',
        vHead: 'varying vec3 vS; varying vec3 vSn;',
        vMain: 'vS=position; vSn=mat3(instanceMatrix)*normal;',
        fHead: 'varying vec3 vS; varying vec3 vSn;',
        color:
          'float sa=atan(vS.x,vS.z)*16./6.2832, rb=smoothstep(.03,.1,abs(fract(sa)-.5)); float ed=max(0.,-dot(normalize(vSn),normalize(vFogW))); diffuseColor.rgb*=mix(.35,1.,rb)*(.3+1.15*ed*ed)*(.75+.35*smoothstep(1.,-1.,vS.y)); diffuseColor.rgb*=.9+.1*sin(uTime*2.+vS.y*2.);',
      }),
    );
    M.g.position.copy(M.c);
  }
  openMarket(now) {
    if (this.mk.on) return;
    this.mk.on = true;
    this.mk.g.visible = true;
    this.G.decks = this.mk.decks;
    this.mk.who.forEach((w) => (w.m.visible = true));
    if (!now) {
      for (const d of this.mk.decks.slice(0, 3)) this.fx.ring(V(d.x, d.y, d.z), d.r, 60, 5, '#ffb14d', 2.2);
      this.radio.sfx('wake');
    } else this.mk.k = 1;
  }
  stall() {
    if (!this.mk.on) return null;
    return this.mk.stalls.find((s) => s.p.distanceTo(this.pos) < 1.9) || null;
  }

  /* ---------- spells ---------- */
  choose(i) {
    this.spell = i;
  }
  // everything the chosen spell could hit
  things() {
    const p = this.pos,
      out = [],
      near = (q, r) => Math.hypot(q.x - p.x, q.z - p.z) < r;
    if (this.spell === 0) {
      for (const m of this.moths) if (m.hp > 0 && near(m.p, 48)) out.push({ p: m.p, w: 0.12, hit: () => this.kill(m) });
      for (const P of this.P) {
        for (const h of P.hid)
          if (h.seen && !h.lit && near(h.p, 48)) out.push({ p: h.p, w: 0.12, hit: () => this.lightHidden(h) });
        if (P.open && !P.done && near(P.c, 40))
          out.push({
            p: (P.lp ||= V(0, 0, 0)),
            w: 0.15,
            pre: () => P.q.r.getWorldPosition(P.lp),
            hit: () => this.wake(P),
          });
      }
      for (const l of this.lamps.near(p, 34)) out.push({ p: l, w: 0, hit: () => this.lamp(l) });
    } else if (this.spell === 1) {
      for (const P of this.P)
        for (const c of P.crates) if (!c.up && near(c.p, 30)) out.push({ p: c.p, w: 0.15, hit: () => this.raise(c) });
      for (const c of this.traffic.park)
        if (!c.up && Math.hypot(c[0] - p.x, c[2] - p.z) < 26)
          out.push({ p: (c.v ||= V(c[0], 0.8, c[2])), w: 0, hit: () => this.raiseCar(c) });
      for (const o of this.crowd.a)
        if (o.x < 1e8 && !o.up && near(o, 24)) {
          (o.v ||= V(0, 0, 0)).set(o.x, 1.2, o.z);
          out.push({
            p: o.v,
            w: 0.02,
            hit: () => {
              o.up = 1;
              this.up.push({ o, t: 0, L: 4.5 });
              this.fx.burst(o.v, 16, 2, '#59e0cf', 1);
            },
          });
        }
    }
    return out;
  }
  aim() {
    // best target near the middle of the view
    if (this.spell === 2) return (this.target = null);
    this.cam.getWorldDirection(this.v);
    const L = [];
    for (const t of this.things()) {
      t.pre?.();
      this.w.copy(t.p).sub(this.cam.position);
      const d = this.w.length(),
        c = this.w.dot(this.v) / d;
      if (c > 0.87) L.push([c + t.w * 0.35 - d * 0.0006, t]);
    }
    L.sort((a, b) => b[0] - a[0]);
    this.u.set(this.pos.x, this.pos.y + 1.6, this.pos.z);
    for (const [, t] of L.slice(0, 5)) {
      const d = this.u.distanceTo(t.p),
        q = this.G.clear(this.u, t.p);
      if (q * d > d - 2.2) return (this.target = t);
    }
    return (this.target = null);
  }
  fire(hero) {
    if (this.cool > 0) return;
    this.cool = 0.28;
    const s = SPELLS[this.spell],
      from = hero.tipAt(V(0, 0, 0));
    hero.cast = 0.5;
    this.radio.sfx(s.id);
    if (s.id === 'show') {
      hero.dir.set(0, 1, 0);
      this.pulse = { p: this.pos.clone(), r: 0 };
      this.fx.burst(from, 20, 3, s.c, 0.8);
      this.cool = 1.1;
      return;
    }
    const t = this.aim(),
      to = t ? t.p : from.clone().addScaledVector(this.cam.getWorldDirection(V(0, 0, 0)), 34);
    hero.dir.subVectors(to, from).normalize();
    this.bolts.push({ p: from, to, t, c: s.c, v: 34, L: 0, life: 1.4 });
  }
  lamp(l) {
    if (!this.lamps.light(l)) return;
    this.radio.sfx('lamp');
    this.fx.burst(V(l.x, l.y, l.z), 14, 2.6, ['#ffb14d', '#ffe2a6'], 0.9);
    let n = 0;
    for (const o of this.lamps
      .near(l, 24)
      .sort((a, b) => Math.hypot(a.x - l.x, a.z - l.z) - Math.hypot(b.x - l.x, b.z - l.z))
      .slice(0, 2))
      this.lamps.light(o, 0.22 * ++n);
    this.on.note('lamp');
  }
  kill(m) {
    if (m.hp <= 0) return;
    m.hp = 0;
    this.radio.sfx('moth');
    this.fx.burst(m.p, 34, 4, ['#59e0cf', '#ffb14d', '#d8fff8'], 1.1);
    this.less(m.P);
  }
  lightHidden(h) {
    if (h.lit) return;
    h.lit = true;
    h.f.material.color.set('#ffb14d').multiplyScalar(2.5);
    this.radio.sfx('lamp');
    this.fx.burst(h.p, 24, 3, '#ffb14d', 1);
    this.less(h.P);
  }
  raise(c) {
    c.up = 1;
    this.up.push({ c, t: 0, L: 1.5 });
    this.fx.burst(c.p, 18, 2, '#59e0cf', 1);
    this.less(c.P);
  }
  raiseCar(c) {
    c.up = 1;
    this.up.push({ car: c, t: 0, L: 8 });
    this.fx.burst(c.v, 30, 3, '#59e0cf', 1.2);
    this.on.note('car');
  }
  less(P) {
    if (--P.left > 0) return;
    P.open = true;
    P.q.r.visible = true;
    this.radio.sfx('lamp');
  }
  wake(P) {
    if (P.done) return;
    P.done = true;
    this.quest.take(P.q);
    this.radio.sfx('wake');
    const c = P.lp || P.c;
    this.fx.burst(c, this.low ? 90 : 220, 9, ['#ffb14d', '#ffe2a6', '#ff7a2e'], 2, 0.24, 1.2);
    this.fx.ring(V(P.c.x, 0.5, P.c.z), 1, 70, 12, '#ffb14d', 1.6);
    this.lamps.wave(P.c, 120);
    if (P.fx) {
      P.fx.m.visible = true;
      this.live.push(P);
    }
    this.flash = { p: c, t: 0 };
    this.on.place(P);
    if (this.quest.found.size === 3)
      setTimeout(() => {
        this.openMarket();
        this.on.note('market');
      }, 5200);
  }
  // what to do here, for the line under the map of goals
  near() {
    let b = null;
    for (const P of this.P) {
      if (P.done) continue;
      const d = Math.hypot(P.c.x - this.pos.x, P.c.z - this.pos.z);
      if (d < 32 && (!b || d < b.d)) b = { P, d };
    }
    return b?.P || null;
  }

  update(dt, hero) {
    const t = U.uTime.value,
      fx = this.fx;
    this.cool -= dt;
    this.quest.update(t);
    // moths circle, and lunge at the lantern of the player when it comes close
    let seen = 0;
    this.moths.forEach((m, i) => {
      const o = this.mo;
      if (m.hp <= 0) return;
      m.ph += dt * (0.75 + 0.1 * (m.i % 3));
      const R = m.r * (1 + 0.3 * Math.sin(t * 0.9 + m.i * 2)),
        d = Math.hypot(this.pos.x - m.c.x, this.pos.z - m.c.z),
        k = d < 14 && !m.P.t.top ? 0.3 : 0;
      this.w.set(m.c.x + Math.cos(m.ph) * R, m.y + Math.sin(t * 1.6 + m.i * 1.7) * 1.1, m.c.z + Math.sin(m.ph) * R);
      this.w.lerp(hero.lan.position, k * (0.5 + 0.5 * Math.sin(t * 0.7 + m.i * 2.1)));
      this.u.copy(this.w).sub(m.p);
      m.p.lerp(this.w, 1 - Math.exp(-dt * 3));
      m.a = Math.atan2(this.u.x, this.u.z);
      o.position.copy(m.p);
      o.scale.setScalar(1.75);
      o.rotation.set(-0.25, m.a, Math.sin(t * 2 + m.i) * 0.25);
      if (Math.hypot(m.p.x - this.pos.x, m.p.z - this.pos.z) > 150 || behind(m.p.x, m.p.z, this.pos, 25)) return;
      o.updateMatrix();
      this.moth.setMatrixAt(seen++, o.matrix);
    });
    this.moth.count = seen;
    this.moth.instanceMatrix.needsUpdate = true;
    // reveal: a ring of light runs outwards
    if (this.pulse) {
      const q = this.pulse,
        r0 = q.r;
      q.r += dt * 26;
      for (let i = 0; i < (this.low ? 10 : 24); i++) {
        const a = Math.random() * 6.283;
        fx.one(
          q.p.x + Math.cos(a) * q.r,
          q.p.y + 0.3 + Math.random() * 1.6,
          q.p.z + Math.sin(a) * q.r,
          0,
          0.8,
          0,
          0.8,
          0.16,
          '#bfe3ff',
        );
      }
      for (const P of this.P)
        for (const h of P.hid)
          if (!h.seen && Math.hypot(h.p.x - q.p.x, h.p.z - q.p.z) < q.r) {
            h.seen = true;
            h.g.visible = true;
            h.k = 0;
            fx.burst(h.p, 26, 2.4, '#bfe3ff', 1.2);
            this.radio.sfx('lamp');
          }
      if (q.r > 34) this.pulse = null;
    }
    for (const P of this.P)
      for (const h of P.hid)
        if (h.seen) {
          h.k = Math.min(1, h.k + dt * 2);
          h.g.scale.setScalar(2.1 * ease(h.k));
          h.g.position.y = h.by + Math.sin(t * 1.5 + h.by) * 0.1;
          h.g.rotation.y = t * 0.6;
        }
    // bolts home in on their target
    U.uMC.value[1].setRGB(0, 0, 0);
    U.uMC.value[2].setRGB(0, 0, 0);
    this.bolts = this.bolts.filter((b, i) => {
      b.life -= dt;
      if (b.t) b.t.pre?.();
      this.w.copy(b.to).sub(b.p);
      const d = this.w.length(),
        s = b.v * dt;
      for (let k = 0; k < 5; k++) {
        const u = Math.random(),
          r = () => Math.random() - 0.5;
        fx.one(
          b.p.x + (this.w.x / d) * s * u,
          b.p.y + (this.w.y / d) * s * u,
          b.p.z + (this.w.z / d) * s * u,
          r(),
          r(),
          r(),
          0.5,
          0.2,
          b.c,
        );
      }
      if (i < 2) {
        U.uMP.value[1 + i].set(b.p.x, b.p.y, b.p.z, 9);
        U.uMC.value[1 + i].set(b.c).multiplyScalar(2.4);
      }
      if (d <= s + 0.15) {
        b.t?.hit();
        if (!b.t) fx.burst(b.p, 10, 2, b.c, 0.6);
        return false;
      }
      b.p.addScaledVector(this.w, s / d);
      fx.one(b.p.x, b.p.y, b.p.z, 0, 0, 0, 0.07, 0.75, b.c);
      return b.life > 0;
    });
    // things in the air
    this.up = this.up.filter((u) => {
      u.t += dt;
      const k = Math.min(ease(u.t / 1.2), ease((u.L - u.t) / 1.1)),
        o = this.mo;
      if (u.c) {
        const m = u.c.m,
          y = ease(u.t / u.L);
        m.position.y = u.c.p.y - 0.4 + y * 5.5;
        m.rotation.y += dt * 2;
        m.rotation.z = y * 0.5;
        if (u.t >= u.L) {
          m.visible = false;
          fx.burst(m.position, 50, 5, ['#ff8416', '#ffb14d', '#ff9a32'], 1.6, 0.26, 7);
          return false;
        }
        return true;
      }
      if (u.o) {
        u.o.p.m.position.y += k * 2.6 + Math.sin(u.t * 3) * 0.15 * k;
        if (u.t >= u.L) {
          u.o.up = 0;
          return false;
        }
        return true;
      }
      const c = u.car;
      o.position.set(c[0], k * 5.2 + Math.sin(u.t * 1.8) * 0.25 * k, c[2]);
      o.rotation.set(
        Math.sin(u.t * 1.3) * 0.16 * k,
        c[3] + Math.sin(u.t * 0.5) * 0.5 * k,
        Math.sin(u.t * 1.7) * 0.2 * k,
      );
      o.scale.set(c[4], c[5], c[6]);
      if (Math.random() < dt * 30 * k)
        fx.one(
          c[0] + Math.random() * 2 - 1,
          o.position.y,
          c[2] + Math.random() * 2 - 1,
          0,
          -1.4,
          0,
          1.1,
          0.16,
          '#59e0cf',
        );
      const done = u.t >= u.L;
      if (done) {
        o.position.y = 0;
        o.rotation.set(0, c[3], 0);
        c.up = 0;
        fx.ring(V(c[0], 0.3, c[2]), 1.4, 20, 3, '#59e0cf', 0.7);
      }
      o.updateMatrix();
      c.at.m.setMatrixAt(c.at.i, o.matrix);
      c.at.m.instanceMatrix.needsUpdate = true;
      return !done;
    });
    for (const P of this.live) {
      if (Math.hypot(P.c.x - this.pos.x, P.c.z - this.pos.z) > 420) {
        P.fx.m.visible = false;
        continue;
      }
      P.fx.m.visible = true;
      P.fx.update(dt, t);
      if (P.rocket && (P.rt = (P.rt || 0) - dt) < 0 && P.rocket.distanceTo(this.pos) < 220) {
        P.rt = 1.6 + Math.random() * 2;
        fx.burst(
          this.w.set(P.rocket.x + Math.random() * 16 - 8, 30 + Math.random() * 14, P.rocket.z + Math.random() * 16 - 8),
          this.low ? 36 : 80,
          9,
          [
            ['#ffb14d', '#ffe2a6'],
            ['#59e0cf', '#d8fff8'],
            ['#ff7a5c', '#ffd27a'],
          ][(Math.random() * 3) | 0],
          1.7,
          0.3,
          2.5,
        );
      }
    }
    {
      const f = this.flash,
        c = U.uMC.value[3];
      if (f) {
        f.t += dt;
        const k = Math.max(0, 1 - f.t / 2.5);
        U.uMP.value[3].set(f.p.x, f.p.y, f.p.z, 34);
        c.setRGB(4 * k, 2.3 * k, 0.9 * k);
        if (!k) this.flash = null;
      } else if (this.mk.on) {
        U.uMP.value[3].set(this.mk.c.x, this.mk.c.y + 5, this.mk.c.z, 26);
        c.setRGB(1.3, 0.8, 0.4);
      }
    }
    if (this.mk.on) {
      const M = this.mk;
      M.k = Math.min(1, M.k + dt / 3);
      M.g.scale.setScalar(Math.max(0.001, ease(M.k)));
      for (const w of M.who) {
        w.m.position.copy(w.at);
        w.m.rotation.y = w.ry;
        w.m.visible = M.k >= 1;
        if (w.at.distanceTo(this.pos) < 60) w.pose(dt, 0, false);
      }
    }
    fx.update(dt);
  }
}
