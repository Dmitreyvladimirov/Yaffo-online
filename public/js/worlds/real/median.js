// The walk between the tracks of Jerusalem Boulevard as photographs of April 2026 show it: hedges behind three steel rails, the cobbled strip with
// benches and palms beside the cycle path, parked bicycles, and the tram stops with their railings, dark roofs and yellow warnings on the floor.
// bx = metres from the middle line, positive to the east; the cycle path's own middle comes from the aerial photograph (w.bike).
import { prop } from '../../props.js';
import * as THREE from 'three';
import { mergeGeometries as M } from 'three/addons/utils/BufferGeometryUtils.js';
import { std, canvasTex } from '../../env.js';
import { inst, rng, KERB } from '../../city.js';
import { mats, CELL } from '../../trees.js';

const Y = KERB + 0.06,
  K = 0.1155,
  C = 0.9934,
  RY = -0.115,
  STEEL = '#7f8a90',
  DARK = '#3a3d42';
const geo = (g, col) => {
  g = g.index ? g.toNonIndexed() : g;
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  const c = new THREE.Color(col),
    n = g.attributes.position.count,
    a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
};
const box = (x, y, z, w, h, d, c) => geo(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c),
  cyl = (x, y, z, r, h, c, r2 = r, s = 14) =>
    geo(new THREE.CylinderGeometry(r2, r, h, s).translate(x, y + h / 2, z), c);
const bar = (a, b, r, c, s = 6) => {
  const A = new THREE.Vector3(...a),
    B = new THREE.Vector3(...b),
    d = B.clone().sub(A),
    g = new THREE.CylinderGeometry(r, r, d.length(), s);
  g.applyMatrix4(
    new THREE.Matrix4().compose(
      A.clone().add(B).multiplyScalar(0.5),
      new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()),
      new THREE.Vector3(1, 1, 1),
    ),
  );
  return geo(g, c);
};
export const at = (bx, z) => {
  const s = bx * C;
  return [116.9 - (z + 300) * K + s, z + bx * 0.1148];
};
const steel = () => std({ vertexColors: true, roughness: 0.5, metalness: 0.35 }, { key: 'medsteel' });

// called by the shared beds(): the outlines are the city's, the rails and the hedge are ours
export function beds(scene, bars, posts, bush, low) {
  const r = rng(77),
    m = steel(),
    L = bars.filter((b) => b[1] < Y + 0.3),
    P = posts;
  prop(
    scene,
    M([0.56, 0.36, 0.2].map((y, i) => box(0, y, 0, i ? 0.035 : 0.07, i ? 0.035 : 0.045, 1, STEEL))),
    m,
    L.map((b) => [b[0], Y, b[2], ...b.slice(3)]),
    true,
    150,
  );
  prop(
    scene,
    box(0, 0.28, 0, 0.06, 0.56, 0.06, STEEL),
    m,
    P.map((p) => [p[0], Y, ...p.slice(2)]),
    true,
    110,
  );
  // hedge: a body of leaf cards about a metre and a half across, seven tenths high
  const leaf = mats().leaf,
    mk = (n, s) => {
      const q = [],
        N = [],
        U = [],
        c = [],
        ix = [],
        R = rng(5),
        [u0, v0, u1, v1] = CELL.broad;
      for (let i = 0; i < n; i++) {
        const a = R() * 6.283,
          v = R(),
          k = Math.sqrt(R()),
          o = new THREE.Vector3(
            Math.cos(a) * k * 0.72,
            0.1 + 0.52 * Math.pow(v, 0.7) * (1 - 0.25 * k),
            Math.sin(a) * k * 0.8,
          ),
          d = new THREE.Vector3(
            Math.cos(a) * k + (R() - 0.5) * 0.8,
            0.35 + R() * 0.7,
            Math.sin(a) * k + (R() - 0.5) * 0.8,
          ).normalize(),
          X = d
            .clone()
            .cross(new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5))
            .normalize()
            .multiplyScalar(s / 2),
          e = o.clone().addScaledVector(d, s),
          b = q.length / 3,
          t = (0.42 + 0.75 * (o.y / 0.62)) * (0.85 + R() * 0.3),
          nn = d
            .clone()
            .add(new THREE.Vector3(0, 0.6, 0))
            .normalize();
        for (const [w, sg, uu, vv] of [
          [o, -1, u0, v0],
          [o, 1, u1, v0],
          [e, 1, u1, v1],
          [e, -1, u0, v1],
        ]) {
          q.push(w.x + X.x * sg, w.y + X.y * sg, w.z + X.z * sg);
          N.push(nn.x, nn.y, nn.z);
          U.push(uu, vv);
          c.push(t * 1.0, t * 1.02, t * 0.82);
        }
        ix.push(b, b + 1, b + 2, b, b + 2, b + 3);
      }
      const g = new THREE.BufferGeometry();
      for (const [k, v, z] of [
        ['position', q, 3],
        ['normal', N, 3],
        ['uv', U, 2],
        ['color', c, 3],
      ])
        g.setAttribute(k, new THREE.Float32BufferAttribute(v, z));
      g.setIndex(ix);
      return g;
    };
  const B = [[], []];
  for (const b of bush) {
    if (r() < 0.12) continue;
    const s = 0.8 + r() * 0.35;
    B[r() < 0.5 ? 0 : 1].push([
      b[0],
      Y - 0.02,
      b[2],
      r() * 6.28,
      s,
      s * (0.75 + r() * 0.45),
      s,
      ['#c9dba0', '#b4cf8c', '#dbe3a4', '#a9c48a'][(r() * 4) | 0],
    ]);
  }
  B.forEach((b, i) => prop(scene, mk(low ? 70 : 190, i ? 0.3 : 0.36), leaf, b, !low, low ? 60 : 105));
}

const bike = (c, bask) => {
  const g = [],
    y = 0.34,
    T = '#17181a';
  for (const s of [-1, 1]) {
    g.push(geo(new THREE.TorusGeometry(0.33, 0.017, 5, 28).translate(s * 0.52, y, 0), T));
    for (let k = 0; k < 9; k++)
      g.push(
        bar(
          [s * 0.52, y, 0],
          [s * 0.52 + Math.cos(k * 0.698) * 0.32, y + Math.sin(k * 0.698) * 0.32, 0],
          0.0028,
          '#aab0b3',
          3,
        ),
      );
    g.push(
      geo(
        new THREE.TorusGeometry(0.36, 0.012, 4, 12, 2.2)
          .scale(1, 1, 2.2)
          .rotateZ(0.5)
          .translate(s * 0.52, y, 0),
        c,
      ),
    );
  }
  for (const [a, b, q = 0.015] of [
    [
      [-0.52, 0, 0],
      [-0.2, 0.5, 0],
    ],
    [
      [-0.13, -0.05, 0],
      [-0.23, 0.6, 0],
    ],
    [[-0.2, 0.46, 0], [0.38, 0.47, 0], 0.016],
    [[-0.13, -0.05, 0], [0.4, 0.44, 0], 0.018],
    [
      [-0.52, 0, 0],
      [-0.13, -0.05, 0],
    ],
    [
      [0.52, 0, 0],
      [0.36, 0.66, 0],
    ],
  ])
    g.push(bar([a[0], y + a[1], a[2]], [b[0], y + b[1], b[2]], q, c));
  g.push(
    geo(
      new THREE.CapsuleGeometry(0.06, 0.15, 3, 8)
        .rotateZ(1.57)
        .scale(1, 0.6, 1.2)
        .translate(-0.25, y + 0.64, 0),
      '#2b1d14',
    ),
    bar([0.35, y + 0.7, -0.27], [0.35, y + 0.7, 0.27], 0.011, '#9a9ea0'),
    bar([0.27, y + 0.72, -0.29], [0.36, y + 0.7, -0.25], 0.015, T),
    bar([0.27, y + 0.72, 0.29], [0.36, y + 0.7, 0.25], 0.015, T),
    geo(new THREE.TorusGeometry(0.085, 0.01, 5, 16).translate(-0.13, y - 0.05, 0.05), '#8d9194'),
    bar([-0.13, y - 0.05, 0.05], [-0.04, y - 0.19, 0.09], 0.009, '#8d9194'),
    bar([-0.45, y, 0.05], [-0.42, 0.02, 0.16], 0.008, '#5a5d60'),
  );
  if (bask)
    for (let i = 0; i < 4; i++)
      (g.push(box(0.56, y + 0.46 + i * 0.06, 0, 0.27, 0.01, 0.32, '#4a4640')),
        g.push(
          box(
            0.56 + (i % 2 ? 0.13 : -0.13) * (i < 2),
            y + 0.55,
            i > 1 ? (i - 2.5) * 0.32 : 0,
            i < 2 ? 0.01 : 0.27,
            0.2,
            i < 2 ? 0.32 : 0.01,
            '#3b3833',
          ),
        ));
  return M(g);
};

const cobble = `{ vec2 p=(cameraPosition+vFogW).xz; float u=vR.x, z=vR.y; vec2 q=vec2(u,z)/.105, i=floor(q), f=abs(fract(q)-.5), wd=fwidth(q); float fd=1.-smoothstep(.3,.9,max(wd.x,wd.y)), j=max(smoothstep(.40-wd.x,.48,f.x),smoothstep(.40-wd.y,.48,f.y))*fd, h=mh(i); vec3 c=mix(vec3(.35,.315,.25),vec3(.25,.225,.185),h*fd)*(1.-.36*j); float k=step(1.2,u); vec2 q2=vec2(z/.6,0.); float j2=smoothstep(.475-fwidth(q2.x),.495,abs(fract(q2.x)-.5)); c=mix(c,vec3(.345,.31,.25)*(.85+.25*mh(floor(q2)))*(1.-.45*j2),k); c*=1.-.45*smoothstep(.02,.0,abs(u-1.2)); float d=mn(p*.4)*.55+mn(p*2.3)*.45; c*=.72+.5*d; c*=1.-.22*smoothstep(.6,.95,mn(p*7.)); diffuseColor.rgb=c; }`;

export function median(scene, w, G, low, met) {
  const r = rng(4021),
    V = w.bike,
    line = [];
  for (let i = 0; i < V.length; i += 2) {
    const x = V[i] / 10,
      z = V[i + 1] / 10;
    line.push([z, (x - 116.9 + (z + 300) * K) * C]);
  }
  line.sort((a, b) => a[0] - b[0]);
  const mid = (z) => {
    let i = line.findIndex((p) => p[0] >= z);
    if (i < 1) return line[0][1];
    const a = line[i - 1],
      b = line[i];
    return a[1] + ((b[1] - a[1]) * (z - a[0])) / (b[0] - a[0] || 1);
  };
  const st = w.plat.map(([q]) => {
      const z = q.filter((_, i) => i % 2).map((v) => v / 10);
      return [Math.min(...z), Math.max(...z)];
    }),
    stop = (z) => st.some((s) => z > s[0] - 9 && z < s[1] + 9),
    free = (b, z) => {
      const [x, y] = at(b, z);
      return G.at(x, y) === 0;
    };
  const cross = (z) => !free(mid(z) - 1.8, z) || !free(mid(z) + 0.3, z) || !free(mid(z) - 3, z),
    m = steel();
  // the cobbled strip and the pale kerb of the cycle path
  const P = [],
    U = [],
    I = [];
  let prev = -1;
  for (let z = -194; z < 726; z += 2) {
    if (stop(z) || cross(z)) {
      prev = -1;
      continue;
    }
    const c = mid(z) - 1.35,
      a = at(c - 1.55, z),
      b = at(c + 0.05, z),
      k = P.length / 3;
    P.push(a[0], Y + 0.016, a[1], b[0], Y + 0.016, b[1]);
    U.push(0, z, 1.6, z);
    if (prev >= 0) I.push(prev, k, prev + 1, prev + 1, k, k + 1);
    prev = k;
  }
  {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('uv2v', new THREE.Float32BufferAttribute(U, 2));
    g.setAttribute(
      'normal',
      new THREE.Float32BufferAttribute(
        P.map((_, i) => +(i % 3 === 1)),
        3,
      ),
    );
    g.setIndex(I);
    const s = new THREE.Mesh(
      g,
      std(
        { color: '#ffffff', roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -12 },
        {
          key: 'cobble',
          vHead: 'attribute vec2 uv2v; varying vec2 vR;',
          vMain: 'vR=uv2v;',
          fHead:
            'varying vec2 vR; float mh(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); } float mn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mh(i),mh(i+vec2(1,0)),f.x),mix(mh(i+vec2(0,1)),mh(i+vec2(1,1)),f.x),f.y); }',
          color: cobble,
        },
      ),
    );
    s.receiveShadow = true;
    s.frustumCulled = false;
    scene.add(s);
  }
  // benches of dark slats on steel legs, backs to the cycle path; bins; bicycles chained to the rails
  const WOOD = '#4b3a30',
    leg = (z) => [
      box(-0.02, 0.22, z, 0.07, 0.44, 0.05, STEEL),
      box(-0.16, 0.43, z, 0.46, 0.04, 0.05, STEEL),
      geo(new THREE.BoxGeometry(0.05, 0.5, 0.05).rotateZ(-0.2).translate(0.12, 0.68, z), STEEL),
      box(-0.02, 0.012, z, 0.3, 0.024, 0.12, STEEL),
    ];
  const bench = M([
    ...leg(-0.8),
    ...leg(0.8),
    ...[0, 1, 2, 3].map((i) => box(-0.33 + i * 0.115, 0.47, 0, 0.095, 0.035, 1.9, WOOD)),
    ...[0, 1, 2].map((i) =>
      geo(new THREE.BoxGeometry(0.03, 0.1, 1.9).rotateZ(-0.2).translate(0.105 + i * 0.026, 0.62 + i * 0.13, 0), WOOD),
    ),
    box(-0.2, 0.66, 0, 0.4, 0.03, 0.04, STEEL),
  ]);
  const bin = M([
    cyl(0, 0.03, 0, 0.23, 0.8, '#2f3133', 0.27, 18),
    geo(new THREE.TorusGeometry(0.3, 0.03, 6, 20).rotateX(1.5708).translate(0, 0.86, 0), '#2b2d2f'),
    ...Array.from({ length: 16 }, (_, i) =>
      box(Math.cos(i * 0.3927) * 0.262, 0.42, Math.sin(i * 0.3927) * 0.262, 0.022, 0.74, 0.022, '#1f2123'),
    ),
  ]);
  const bl = [],
    bn = [],
    bk = [[], [], [], []],
    put = (l, b, z, ry, s = 1) => {
      const [x, y] = at(b, z);
      l.push([x, Y, y, RY + ry, s, s, s]);
      return [x, y];
    };
  for (let z = -188; z < 720; z += 17 + r() * 9) {
    if (stop(z) || cross(z)) continue;
    const c = mid(z),
      [x, y] = put(bl, c - 1.75, z, 0);
    G.circle(x, y, 0.45);
    G.block(x, y, RY, 0.3, 0.95, 0, 0.8);
    if (r() < 0.4) {
      const q = put(bn, c - 5.4 + 0.1, z + 2, 0);
      G.circle(q[0], q[1], 0.3);
    }
  }
  // the gaps between beds and the ends of rails are where bicycles stand
  for (const [q] of w.beds) {
    const zs = q.filter((_, i) => i % 2).map((v) => v / 10),
      xs = q.filter((_, i) => !(i % 2)),
      z1 = Math.max(...zs),
      e = (xs.reduce((a, b) => a + b) / xs.length / 10 - 116.9 + ((Math.min(...zs) + z1) / 2 + 300) * K) * C;
    if (Math.abs(e) > 7 || r() < 0.42) continue;
    const n = 1 + ((r() * 4) | 0);
    for (let i = 0; i < n; i++) {
      const z = z1 + 0.55 + i * 0.62;
      if (z > z1 + 2.7 || !free(e, z)) break;
      const p = put(bk[(r() * 4) | 0], e + (r() - 0.5) * 0.25, z, (r() - 0.5) * 0.3 + (r() < 0.5 ? Math.PI : 0));
      G.circle(p[0], p[1], 0.4);
    }
  }
  // ---- tram stops
  const post = [],
    rail = [],
    pit = [],
    yel = [],
    tac = [],
    hut = [],
    tot = [],
    sign = [];
  st.forEach(([z0, z1], n) => {
    const zc = (z0 + z1) / 2,
      L = 2.4;
    for (const s of [-1, 1])
      for (let z = z0 + 1; z + L < z1 - 1; z += L) {
        const c = mid(z) + s * 1.4,
          d = mid(z + L) + s * 1.4;
        if (Math.abs(((z - z0) % 24) - 12) < 1.3) continue;
        const a = at(c, z),
          b = at(d, z + L);
        post.push([a[0], Y, a[1], RY, 1, 1, 1]);
        rail.push([
          (a[0] + b[0]) / 2,
          Y,
          (a[1] + b[1]) / 2,
          Math.atan2(b[0] - a[0], b[1] - a[1]),
          1,
          1,
          Math.hypot(b[0] - a[0], b[1] - a[1]),
        ]);
        G.wall(a[0], a[1], b[0], b[1], 0.95);
      }
    for (const z of [z0 + 6, zc - 14, zc + 12, z1 - 6]) put(yel, mid(z), z, z < zc ? 0 : Math.PI);
    for (const k of [-24, -10, 6, 20]) {
      const s = k === -24 || k === 6 ? 1 : -1,
        z = zc + k * 0.9,
        b = mid(z) + s * 2.75,
        q = put(hut, b, z, s > 0 ? 0 : Math.PI);
      G.block(q[0], q[1], RY, 0.7, 2.6, 0, 2.6);
      for (const v of [-2.2, -1.1, 0, 1.1, 2.2]) {
        const o = at(b - s * 0.55, z + v);
        G.circle(o[0], o[1], 0.35);
      }
    }
    for (const k of [-34, 30]) {
      const s = k < 0 ? 1 : -1,
        z = zc + k * 0.82,
        [x, y] = put(tot, mid(z) + s * 2.3, z, s > 0 ? 0 : Math.PI);
      tot.at(-1).n = n;
      G.block(x, y, RY, 0.08, 1.1, 0, 2.6);
      for (const v of [-0.8, 0, 0.8]) G.circle(...at(mid(z) + s * 2.3, z + v), 0.2);
    }
    for (const [z, s] of [
      [z0 + 0.6, 1],
      [z1 - 0.6, -1],
    ])
      put(sign, mid(z) - 2.4, z, s > 0 ? 0 : Math.PI);
    for (let z = z0 + 4; z < z1 - 3; z += 21) {
      const c = mid(z) - 2;
      if (hut.some((h) => Math.hypot(h[0] - at(c, z)[0], h[2] - at(c, z)[1]) < 4)) continue;
      const [x, y] = put(bl, c, z, 0);
      G.circle(x, y, 0.45);
      G.block(x, y, RY, 0.3, 0.95, 0, 0.8);
    }
  });
  prop(
    scene,
    M([box(0, 0.5, 0, 0.06, 1, 0.06, '#8c979c'), box(0, 0.012, 0, 0.14, 0.024, 0.14, '#6f7a7f')]),
    m,
    post,
    true,
    130,
  );
  prop(
    scene,
    M([
      box(0, 1.0, 0, 0.075, 0.05, 1, '#8c979c'),
      box(0, 0.62, 0, 0.04, 0.035, 1, '#8c979c'),
      box(0, 0.5, 0, 0.04, 0.035, 1, '#8c979c'),
    ]),
    m,
    rail,
    true,
    170,
  );
  prop(scene, bench, met, bl, true, 110);
  prop(scene, bin, met, bn, true, 110);
  ['#24407e', '#c9cccc', '#2f8f87', '#222426'].forEach((c, i) =>
    prop(scene, bike(c, i % 2 === 0), met, bk[i], true, low ? 45 : 85),
  );
  // roof: a thin dark wing on two round posts, glass with a dotted pattern, a steel cabinet with the map
  const wing = [],
    D = '#4a4d52';
  {
    const s = new THREE.Shape();
    s.moveTo(-1.5, 2.95);
    s.lineTo(0.35, 2.62);
    s.lineTo(1.05, 2.78);
    s.lineTo(1.05, 2.86);
    s.lineTo(0.35, 2.72);
    s.lineTo(-1.5, 3.05);
    wing.push(geo(new THREE.ExtrudeGeometry(s, { depth: 6.6, bevelEnabled: false }).translate(0, 0, -3.3), D));
    for (let i = 0; i < 26; i++)
      wing.push(
        geo(
          new THREE.BoxGeometry(1.75, 0.05, 0.045).rotateZ(-0.177).translate(-0.55, 2.755, -3.1 + i * 0.248),
          '#2f3236',
        ),
      );
  }
  const shell = M([
    ...wing,
    cyl(0.35, 0, -1.7, 0.095, 2.7, DARK),
    cyl(0.35, 0, 1.7, 0.095, 2.7, DARK),
    box(0.42, 1.05, 0.55, 0.42, 2.0, 1.7, '#8d8e8b'),
    box(0.2, 1.15, 0.13, 0.012, 1.45, 0.7, '#d9dcda'),
    box(0.2, 1.15, 0.97, 0.012, 1.45, 0.7, '#d9dcda'),
    box(0.645, 1.15, 0.13, 0.012, 1.45, 0.7, '#d9dcda'),
    box(0.645, 1.15, 0.97, 0.012, 1.45, 0.7, '#d9dcda'),
    ...[0.13, 0.97].flatMap((z) => [
      box(0.19, 0.62, z, 0.012, 0.3, 0.7, '#27375c'),
      box(0.19, 1.5, z + 0.1, 0.012, 0.3, 0.32, '#9fb3c8'),
      box(0.655, 0.62, z, 0.012, 0.3, 0.7, '#27375c'),
    ]),
    box(-0.1, 0.46, -1.5, 0.42, 0.05, 1.9, '#59463a'),
    box(-0.1, 0.23, -2.2, 0.3, 0.42, 0.06, STEEL),
    box(-0.1, 0.23, -0.8, 0.3, 0.42, 0.06, STEEL),
    ...[-2.5, -0.62].map((z) => box(0.42, 1.1, z, 0.05, 2.1, 0.05, STEEL)),
    box(0.42, 2.13, -1.56, 0.05, 0.05, 1.9, STEEL),
    box(0.42, 0.12, -1.56, 0.05, 0.05, 1.9, STEEL),
  ]);
  prop(scene, shell, met, hut, true, 220);
  prop(
    scene,
    new THREE.PlaneGeometry(1.85, 1.95).rotateY(Math.PI / 2).translate(0.42, 1.12, -1.56),
    std({
      color: '#b9d0cf',
      roughness: 0.12,
      metalness: 0.1,
      transparent: true,
      opacity: 0.33,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
    hut,
    false,
    90,
  );
  // name frames of the stop, both sides
  const face = canvasTex(1024, 700 * st.length, (g) =>
    w.tstops.forEach(([he, en, , , ar], i) => {
      g.save();
      g.translate(0, 700 * i);
      g.fillStyle = '#35383c';
      g.fillRect(0, 0, 1024, 330);
      g.fillStyle = '#d5342b';
      g.fillRect(0, 0, 1024, 26);
      g.fillStyle = '#f2f2ee';
      g.fillRect(0, 26, 1024, 8);
      g.textBaseline = 'middle';
      g.textAlign = 'right';
      g.font = '700 92px Rubik,Arial,sans-serif';
      g.fillText(he, 990, 105, 900);
      g.textAlign = 'left';
      g.font = '600 42px Rubik,Arial,sans-serif';
      g.fillText(en, 34, 186, 560);
      g.textAlign = 'right';
      g.font = '600 44px "Noto Kufi Arabic",Tahoma,sans-serif';
      g.fillText(ar || '', 990, 186, 380);
      g.fillStyle = '#e4e6e4';
      g.fillRect(0, 218, 1024, 5);
      g.fillStyle = '#58b7d8';
      g.beginPath();
      g.moveTo(512, 238);
      g.lineTo(560, 276);
      g.lineTo(512, 314);
      g.lineTo(464, 276);
      g.fill();
      g.fillStyle = '#9fb7b6';
      g.fillRect(0, 330, 1024, 370);
      g.fillStyle = '#c9d8d6';
      for (let y = 0; y < 14; y++)
        for (let x = 0; x < 48; x++) {
          g.beginPath();
          g.arc(12 + x * 21.3, 350 + y * 21, 7.5 * (1 - y / 15), 0, 7);
          g.fill();
        }
      g.restore();
    }),
  );
  prop(
    scene,
    M([
      cyl(0, 0, -1.02, 0.085, 2.62, DARK, 0.085, 16),
      cyl(0, 0, 1.02, 0.085, 2.62, DARK, 0.085, 16),
      box(0, 2.58, 0, 0.15, 0.07, 2.05, DARK),
      box(0, 1.35, 0, 0.05, 1.42, 1.9, '#55595c'),
    ]),
    met,
    tot,
    true,
    200,
  );
  {
    const fm = std(
      { map: face, roughness: 0.35 },
      { key: 'totem', emissive: 'totalEmissiveRadiance+=diffuseColor.rgb*.5*uNight;' },
    );
    for (const t of tot)
      for (const s of [-1, 1]) {
        const g = new THREE.PlaneGeometry(1.9, 1.42),
          u = g.attributes.uv;
        for (let i = 0; i < 4; i++) u.setY(i, 1 - (t.n + 1 - u.getY(i)) / st.length);
        const o = new THREE.Mesh(g, fm),
          h = new THREE.Group();
        o.rotation.y = (s * Math.PI) / 2;
        o.position.set(s * 0.03, 1.35, 0);
        h.add(o);
        h.position.set(t[0], t[1], t[2]);
        h.rotation.y = t[3];
        scene.add(h);
      }
  }
  // yellow stencil: "careful, pedestrians" in Hebrew, as on the photographs; the worn Arabic lines there cannot be read, so they are left out
  const yt = canvasTex(512, 384, (g) => {
    g.fillStyle = '#b3a636';
    g.fillRect(0, 0, 512, 384);
    g.strokeStyle = '#55522c';
    g.lineWidth = 5;
    g.strokeRect(12, 12, 488, 360);
    g.fillStyle = '#34352c';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '700 104px Rubik,Arial,sans-serif';
    g.fillText('זהירות', 256, 120);
    g.fillText('הולכי רגל', 256, 262, 470);
  });
  prop(
    scene,
    new THREE.PlaneGeometry(1.5, 1.15).rotateX(-Math.PI / 2).translate(0, 0.012, 0),
    std(
      { map: yt, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -10 },
      {
        key: 'stencil',
        color:
          '{ vec2 p=(cameraPosition+vFogW).xz; float n=fract(sin(dot(floor(p*22.),vec2(12.9,78.2)))*4375.5), k=fract(sin(dot(floor(p*3.),vec2(39.3,11.1)))*4375.5); diffuseColor.rgb=mix(diffuseColor.rgb*.62,vec3(.12,.11,.10),step(.72,n*.6+k*.45)*.75); }',
      },
    ),
    yel,
    false,
    90,
  );
  const sg = canvasTex(256, 320, (g) => {
    g.fillStyle = '#f1f1ec';
    g.fillRect(0, 0, 256, 320);
    g.strokeStyle = '#17181a';
    g.lineWidth = 7;
    g.strokeRect(9, 9, 238, 302);
    g.strokeRect(56, 24, 144, 160);
    g.fillStyle = '#17181a';
    g.beginPath();
    g.arc(128, 48, 13, 0, 7);
    g.fill();
    g.lineWidth = 17;
    g.lineCap = 'round';
    for (const l of [
      [
        [128, 72],
        [126, 112],
      ],
      [
        [126, 112],
        [104, 166],
      ],
      [
        [126, 112],
        [150, 166],
      ],
      [
        [124, 78],
        [100, 108],
      ],
      [
        [130, 78],
        [154, 104],
      ],
    ]) {
      g.beginPath();
      g.moveTo(...l[0]);
      g.lineTo(...l[1]);
      g.stroke();
    }
    g.beginPath();
    g.moveTo(40, 236);
    g.lineTo(150, 236);
    g.lineTo(150, 206);
    g.lineTo(218, 250);
    g.lineTo(150, 294);
    g.lineTo(150, 264);
    g.lineTo(40, 264);
    g.fill();
  });
  prop(
    scene,
    M([
      ...[-1.1, 1.1].map((x) => box(x, 0.5, 0, 0.06, 1, 0.06, '#8c979c')),
      box(0, 1.0, 0, 2.26, 0.05, 0.075, '#8c979c'),
      box(0, 0.56, 0, 2.2, 0.035, 0.04, '#8c979c'),
      box(-1.0, 1.0, 0, 0.16, 0.056, 0.08, '#e2a11c'),
      box(1.0, 1.0, 0, 0.16, 0.056, 0.08, '#e2a11c'),
    ]),
    m,
    sign,
    true,
    130,
  );
  for (const s of [0, Math.PI])
    prop(
      scene,
      new THREE.PlaneGeometry(0.5, 0.62).translate(0, 0.78, 0.045).rotateY(s),
      std({ map: sg, roughness: 0.5 }),
      sign,
      false,
      130,
    );
  for (const s of sign) G.block(s[0], s[2], s[3], 1.1, 0.06, 0, 1);
}
