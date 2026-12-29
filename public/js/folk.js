// The people of the night: who lives in Jaffa, in festive magical dress. Bodies come from the Rocketbox library; robes, dresses, hats and
// companions are sewn here. Garments follow what each community really wears, only the threads glow and the tools float by themselves.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { std, canvasTex, U } from './env.js';
import { Person, lib } from './people.js';
import { HAT, hatMat, lanternGeo, brass, flame } from './hero.js';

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
const lathe = (p, n = 28) =>
    new THREE.LatheGeometry(
      p.map((q) => new THREE.Vector2(...q)),
      n,
    ),
  tube = (p, r, n = 16) =>
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map((q) => new THREE.Vector3(...q))), n, r, 7),
  smooth = (a, b, x) => {
    x = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return x * x * (3 - 2 * x);
  };
const ball = (r, x, y, z, sx = 1, sy = 1, sz = 1, n = 14) =>
    new THREE.SphereGeometry(r, n, n - 4).scale(sx, sy, sz).translate(x, y, z),
  cyl = (a, b, h, x, y, z, n = 20) => new THREE.CylinderGeometry(a, b, h, n).translate(x, y, z),
  ring = (R, r, y, z = 0) => new THREE.TorusGeometry(R, r, 8, 28).rotateX(Math.PI / 2).translate(0, y, z);

/* ---------- cloth ---------- */
// bones by name, and the body of a person in its rest pose
const bone = (n) => lib.bones.indexOf('Bip01' + (n ? '_' + n : '')),
  TORSO = ['', 'Pelvis', 'Spine', 'Spine1', 'Spine2', 'Neck', 'L_Clavicle', 'R_Clavicle'],
  ARMS = ['L_UpperArm', 'R_UpperArm', 'L_Forearm', 'R_Forearm'],
  LEGS = ['L_Thigh', 'R_Thigh', 'L_Calf', 'R_Calf'];
const owner = (g, i) => {
  const w = g.attributes.skinWeight,
    s = g.attributes.skinIndex;
  let b = 0,
    m = -1;
  for (let k = 0; k < 4; k++) {
    const v = w.array[i * 4 + k];
    if (v > m) {
      m = v;
      b = s.array[i * 4 + k];
    }
  }
  return b;
};
const share = (g) => {
  const o = new THREE.BufferGeometry();
  for (const k in g.attributes) o.setAttribute(k, g.attributes[k]);
  return o;
};
// the body without the parts that a garment covers
function strip(g, names) {
  const off = new Set(names.map(bone)),
    ix = g.index.array,
    own = Array.from({ length: g.attributes.position.count }, (_, i) => off.has(owner(g, i))),
    o = [];
  for (let i = 0; i < ix.length; i += 3)
    if (!(own[ix[i]] && own[ix[i + 1]] && own[ix[i + 2]])) o.push(ix[i], ix[i + 1], ix[i + 2]);
  const r = share(g);
  r.setIndex(o);
  return r;
}
// pattern sheet: front on the left half, back on the right. Coordinates in metres: the body takes x -0.3..0.3, sleeves the strips outside of it, height 0..1.7
const PU = (x, back) => (Math.max(-0.45, Math.min(0.45, x)) / 0.9 + 0.5) * 0.496 + 0.002 + (back ? 0.5 : 0),
  PV = (y) => Math.max(0.002, Math.min(0.998, y / 1.7));
// a coat or a bodice: the body's own surface, moved outwards along its normals
function shell(g, { arms = 1, off = 0.014, wide = 0, low = 0.8 }) {
  const P = g.attributes.position,
    N = g.attributes.normal,
    S = g.attributes.skinIndex,
    W = g.attributes.skinWeight,
    ix = g.index.array,
    on = new Set([...TORSO, ...(arms ? (arms === 1 ? ARMS : ARMS.slice(0, 2)) : [])].map(bone)),
    arm = new Set(ARMS.map(bone)),
    own = Array.from({ length: P.count }, (_, i) => owner(g, i)),
    p = [],
    n = [],
    u = [],
    s = [],
    w = [],
    neck = bone('Neck');
  for (let i = 0; i < ix.length; i += 3) {
    const t = [ix[i], ix[i + 1], ix[i + 2]];
    if (!t.every((k) => on.has(own[k]) && P.getY(k) > low) || t.every((k) => own[k] === neck)) continue;
    const back = N.getZ(t[0]) + N.getZ(t[1]) + N.getZ(t[2]) < 0;
    for (const k of t) {
      const x = P.getX(k),
        a = arm.has(own[k]),
        d = off + (a ? 0.006 + wide * smooth(0.3, 0.56, Math.abs(x)) * (N.getY(k) < 0 ? 1.8 : 0.5) : 0.004);
      p.push(x + N.getX(k) * d, P.getY(k) + N.getY(k) * d, P.getZ(k) + N.getZ(k) * d);
      n.push(N.getX(k), N.getY(k), N.getZ(k));
      u.push(
        PU(
          a ? Math.sign(x) * (0.31 + Math.max(0, Math.abs(x) - 0.2) * 0.33) : Math.max(-0.29, Math.min(0.29, x)),
          back,
        ),
        PV(P.getY(k)),
      );
      for (let j = 0; j < 4; j++) {
        s.push(S.array[k * 4 + j]);
        w.push(W.array[k * 4 + j]);
      }
    }
  }
  return pack(p, n, u, s, w);
}
function pack(p, n, u, s, w, ix) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(s, 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(w), 4, true));
  if (ix) g.setIndex(ix);
  if (n) g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
  else g.computeVertexNormals();
  return g;
}
const four = (L) => {
  L = L.filter((q) => q[1] > 0.004)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4);
  const t = L.reduce((a, q) => a + q[1], 0),
    s = [0, 0, 0, 0],
    w = [0, 0, 0, 0];
  let r = 255;
  L.forEach((q, i) => {
    s[i] = bone(q[0]);
    r -= w[i] = Math.round((q[1] / t) * 255);
  });
  w[0] += r;
  return [s, w];
};
const girth = (g, y) => {
  let x = 0.1,
    z0 = 0,
    z1 = 0;
  const P = g.attributes.position,
    T = new Set([...TORSO, ...LEGS].map(bone));
  for (let i = 0; i < P.count; i++)
    if (Math.abs(P.getY(i) - y) < 0.05 && T.has(owner(g, i))) {
      x = Math.max(x, Math.abs(P.getX(i)));
      z0 = Math.min(z0, P.getZ(i));
      z1 = Math.max(z1, P.getZ(i));
    }
  return { x, z: (z1 - z0) / 2, c: (z0 + z1) / 2 };
};
// skirts of a robe: a cone with soft folds that follows both legs. open: width of the slit in front, in radians
function skirt(g, { y0 = 1.04, y1 = 0.1, x = 0.3, z = 0.27, folds = 9, deep = 0.05, open = 0, off = 0.02, pants = 0 }) {
  const NX = 56,
    NY = 14,
    q = girth(g, y0),
    p = [],
    u = [],
    s = [],
    w = [],
    ix = [];
  for (let j = 0; j <= NY; j++)
    for (let i = 0; i <= NX; i++) {
      const v = j / NY,
        a = open / 2 + ((Math.PI * 2 - open) * i) / NX,
        y = y0 + (y1 - y0) * v,
        e = v ** 0.8,
        f = 1 + deep * Math.sin(a * folds + Math.sin(a * 2 + 1) * 1.3) * smooth(0, 0.8, v),
        X = Math.sin(a),
        Z = Math.cos(a),
        rx = (q.x + off + (x - q.x - off) * e) * f,
        rz = (q.z + off + (z - q.z - off) * e) * f;
      const pk = pants ? 1 - smooth(0.25, 0.6, v) * 0.86 * (1 - smooth(0.0, 0.55, Math.abs(X))) : 1;
      p.push(X * rx, y - (pants ? 0 : 0), q.c * (1 - e * 0.6) + Z * rz * pk);
      // both halves are drawn as if spread flat; the seam between front and back lies at the sides
      const back = Z < 0;
      u.push(PU((Math.abs(X) > 0.999 ? Math.sign(X) : X) * 0.29, back), PV(y));
      const side = smooth(-0.55, 0.55, X),
        h = smooth(0.98, 0.7, y),
        k = smooth(0.56, 0.36, y) * 0.72;
      const [S, W] = four([
        ['Pelvis', 1 - h * 0.86],
        ['L_Thigh', h * side * (1 - k)],
        ['R_Thigh', h * (1 - side) * (1 - k)],
        ['L_Calf', h * side * k],
        ['R_Calf', h * (1 - side) * k],
      ]);
      s.push(...S);
      w.push(...W);
      if (i < NX && j < NY) {
        const a0 = j * (NX + 1) + i,
          b = a0 + NX + 1;
        ix.push(a0, b, a0 + 1, a0 + 1, b, b + 1);
      }
    }
  return pack(p, null, u, s, w, ix);
}
// a mantle that hangs from the shoulders down the back. span: how far it reaches round to the front, in radians
function mantle(g, { y1 = 0.2, span = 4.2, x = 0.36, z = 0.3, top = 1.45, folds = 8 }) {
  const NX = 40,
    NY = 14,
    p = [],
    u = [],
    s = [],
    w = [],
    ix = [],
    q = girth(g, 1.3);
  for (let j = 0; j <= NY; j++)
    for (let i = 0; i <= NX; i++) {
      const v = j / NY,
        t = (i / NX - 0.5) * span,
        a = Math.PI + t,
        y = top - 0.09 * Math.abs(Math.sin(a)) ** 2 * (1 - v) + (y1 - top) * v,
        e = smooth(0, 0.16, v),
        f = 1 + 0.05 * Math.sin(a * folds) * smooth(0.1, 1, v),
        rx = (0.085 + (q.x + 0.075 - 0.085) * e + (x - q.x - 0.06) * v) * f,
        rz = (0.075 + (q.z + 0.035 - 0.075) * e + (z - q.z - 0.03) * v) * f;
      p.push(Math.sin(a) * rx, y, q.c - 0.015 + Math.cos(a) * rz);
      u.push(PU(Math.sin(a) * 0.29, Math.cos(a) < 0), PV(y));
      const h = smooth(1.15, 0.75, y),
        [S, W] = four([
          ['Spine2', 1 - smooth(1.4, 1.05, y)],
          ['Pelvis', smooth(1.4, 1.05, y) * (1 - h * 0.5)],
          ['L_Thigh', h * 0.5 * smooth(-0.5, 0.5, Math.sin(a))],
          ['R_Thigh', h * 0.5 * smooth(0.5, -0.5, Math.sin(a))],
        ]);
      s.push(...S);
      w.push(...W);
      if (i < NX && j < NY) {
        const a0 = j * (NX + 1) + i,
          b = a0 + NX + 1;
        ix.push(a0, b, a0 + 1, a0 + 1, b, b + 1);
      }
    }
  return pack(p, null, u, s, w, ix);
}

/* ---------- drawing the cloth, in metres ---------- */
const GOLD = '#ffc05a',
  both = (f) => (g, b) => f(g, b);
const pen = (g) => ({
  all: (c) => {
    g.fillStyle = c;
    g.fillRect(-0.45, 0, 0.9, 1.7);
  },
  rect: (x, y, w, h, c) => {
    g.fillStyle = c;
    g.fillRect(x, y, w, h);
  },
  hem: (y, h, c) => {
    g.fillStyle = c;
    g.fillRect(-0.3, y, 0.6, h);
  },
  cuff: (h, c) => {
    g.fillStyle = c;
    for (const s of [-1, 1]) g.fillRect(s > 0 ? 0.44 - h : -0.45, 0.8, h + 0.01, 0.5);
  },
  stripes: (x0, x1, y0, y1, n, w, c) => {
    g.fillStyle = c;
    for (let i = 0; i < n; i++) g.fillRect(x0 + ((x1 - x0) * (i + 0.5)) / n - w / 2, y0, w, y1 - y0);
  },
  dots: (x0, x1, y0, y1, d, r, c) => {
    g.fillStyle = c;
    let k = 0;
    for (let y = y0; y <= y1; y += d) {
      for (let x = x0 + ((k & 1) * d) / 2; x <= x1; x += d) {
        g.beginPath();
        g.arc(x, y, r, 0, 7);
        g.fill();
      }
      k++;
    }
  },
  // eight-pointed stars as in cross-stitch
  star: (x, y, r, c) => {
    g.fillStyle = c;
    for (const a of [0, Math.PI / 4]) {
      g.save();
      g.translate(x, y);
      g.rotate(a);
      g.fillRect(-r * 0.7, -r * 0.7, r * 1.4, r * 1.4);
      g.restore();
    }
    g.fillStyle = '#0006';
    g.beginPath();
    g.arc(x, y, r * 0.28, 0, 7);
    g.fill();
  },
  stitch: (x0, y0, w, h, cs, q = 0.009) => {
    const nx = Math.round(w / q),
      ny = Math.round(h / q);
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const a = Math.abs((i % 12) - 6),
          b = Math.abs((j % 12) - 6),
          k = a + b;
        const c = k === 6 ? cs[0] : k < 3 ? cs[1] : k === 4 ? cs[2] : i % 12 === 0 && j % 12 === 0 ? cs[1] : null;
        if (c) {
          g.fillStyle = c;
          g.fillRect(x0 + i * q, y0 + j * q, q * 0.86, q * 0.86);
        }
      }
  },
  sky: (n, y0, y1, c) => {
    let s = 7;
    const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    g.fillStyle = c;
    for (let i = 0; i < n; i++) {
      const x = r() * 0.86 - 0.43,
        y = y0 + r() * (y1 - y0),
        q = 0.002 + r() * r() * 0.008;
      g.beginPath();
      g.moveTo(x, y - q * 2);
      g.lineTo(x + q * 0.5, y - q * 0.5);
      g.lineTo(x + q * 2, y);
      g.lineTo(x + q * 0.5, y + q * 0.5);
      g.lineTo(x, y + q * 2);
      g.lineTo(x - q * 0.5, y + q * 0.5);
      g.lineTo(x - q * 2, y);
      g.lineTo(x - q * 0.5, y - q * 0.5);
      g.fill();
    }
  },
  scroll: (x, y, s, c) => {
    g.strokeStyle = c;
    g.lineWidth = 0.005;
    for (const k of [-1, 1]) {
      g.beginPath();
      for (let i = 0; i < 26; i++) {
        const a = i * 0.28,
          r = s * (1 - i / 30);
        g.lineTo(x + k * (s + Math.cos(a) * r * 0.9), y + Math.sin(a) * r);
      }
      g.stroke();
    }
  },
  folds: (n, y0, y1) => {
    for (let i = 0; i < n; i++) {
      const x = -0.3 + (0.6 * (i + 0.5)) / n,
        q = g.createLinearGradient(x - 0.02, 0, x + 0.02, 0);
      q.addColorStop(0, '#0000');
      q.addColorStop(0.5, '#00000030');
      q.addColorStop(1, '#0000');
      g.fillStyle = q;
      g.fillRect(x - 0.02, y0, 0.04, y1 - y0);
    }
  },
  neck: (c, w, d, y = 1.52) => {
    g.fillStyle = c;
    g.beginPath();
    g.moveTo(-w, y + 0.1);
    g.lineTo(0, y - d);
    g.lineTo(w, y + 0.1);
    g.fill();
  },
});
const sheet = (draw, S) =>
  canvasTex(S, S, (g, w, h) => {
    for (const back of [0, 1]) {
      g.save();
      g.beginPath();
      g.rect((back * w) / 2, 0, w / 2, h);
      g.clip();
      g.translate(w * (back ? 0.75 : 0.25), h);
      g.scale(w / 2 / 0.9, -h / 1.7);
      draw(pen(g), back, g);
      g.restore();
    }
  });
// woven cloth; golden threads carry light
const cloth = (map) =>
  std(
    { map, roughness: 0.86, side: THREE.DoubleSide },
    {
      key: 'garb',
      emissive:
        'float gt=smoothstep(.2,.45,diffuseColor.r-diffuseColor.b)*smoothstep(.45,.75,diffuseColor.r)*smoothstep(.12,.3,diffuseColor.g); totalEmissiveRadiance+=diffuseColor.rgb*(.05+.16*uNight+gt*(.5+.35*sin(uTime*1.7+vFogW.x*2.+vFogW.y*5.))*uNight);',
    },
  );

/* ---------- hats and hair; the origin sits at the top of the forehead, y up, z to the face ---------- */
const FUR = (r, y, n, col) => {
  const P = [],
    R = (k) => {
      const s = Math.sin(k * 127.1) * 43758.5;
      return s - Math.floor(s);
    };
  for (let i = 0; i < n; i++) {
    const a = R(i) * 6.283,
      b = (R(i + 0.5) - 0.5) * 2.6,
      q = 0.04,
      x = Math.cos(b) * q,
      g = new THREE.ConeGeometry(0.012, 0.03, 4)
        .translate(0, 0.012, 0)
        .rotateZ(-Math.PI / 2 + b + (R(i + 0.2) - 0.5) * 0.5)
        .translate(r + x, y + Math.sin(b) * q * 1.25, 0)
        .rotateY(a);
    P.push(paint(g, col[i % col.length]));
  }
  return P;
};
const wrap = (c1, c2, high = 0) => {
  // a scarf wound round the hair: one swirl of folds in two colours, a knot at the back, loose ends
  const g = new THREE.SphereGeometry(1, 44, 30).toNonIndexed(),
    P = g.attributes.position,
    C = [],
    a = new THREE.Color(c1),
    b = new THREE.Color(c2),
    H = 0.142 + high * 0.035;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i),
      y = P.getY(i),
      z = P.getZ(i),
      k = Math.sin(y * 13 + Math.atan2(x, z) * 2),
      f = 1 + 0.05 * Math.abs(k) * (1 - Math.abs(y) ** 4);
    P.setXYZ(i, x * 0.119 * f, (y > 0 ? y * H : y * 0.075) * f, z * 0.13 * f);
    const q = k > 0.1 ? a : b;
    C.push(q.r, q.g, q.b);
  }
  g.deleteAttribute('uv');
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.computeVertexNormals();
  const L = [
    g.rotateX(-0.34).translate(0, 0.034, -0.034),
    paint(ball(0.04 + high * 0.012, 0, -0.005, -0.155, 1.2, 1, 0.8), c2),
  ];
  for (const s of [-1, 1])
    L.push(
      paint(
        tube(
          [
            [s * 0.02, -0.02, -0.16],
            [s * 0.05, -0.1, -0.185],
            [s * 0.04, -0.2, -0.18],
            [s * 0.06, -0.29, -0.17],
          ],
          0.02,
        ),
        c1,
      ),
    );
  return L;
};
const CURL = (c) =>
  [-1, 1].map((s) =>
    paint(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(
          Array.from(
            { length: 26 },
            (_, i) =>
              new THREE.Vector3(
                s * 0.084 + Math.cos(i * 1.15) * 0.009,
                -0.055 - i * 0.0058,
                0.032 + Math.sin(i * 1.15) * 0.009,
              ),
          ),
        ),
        60,
        0.0052,
        5,
      ),
      c,
    ),
  );
const BEARD = (len, c1, c2) => {
  const P = [];
  const R = (k) => {
    const s = Math.sin(k * 91.7) * 43758.5;
    return s - Math.floor(s);
  };
  for (let i = 0; i < 150; i++) {
    const a = (R(i) - 0.5) * 2.7,
      h = R(i + 0.3),
      x = Math.sin(a) * 0.066,
      z = Math.cos(a) * 0.066 + 0.028,
      y = -0.142 - h * 0.03,
      l = len * (0.55 + 0.45 * Math.cos(a)) * (0.7 + 0.3 * R(i + 0.7));
    P.push(
      paint(
        new THREE.TubeGeometry(
          new THREE.QuadraticBezierCurve3(
            new THREE.Vector3(x, y, z),
            new THREE.Vector3(x * 0.95, y - l * 0.5, z + 0.012),
            new THREE.Vector3(x * 0.45, y - l, z - 0.012),
          ),
          3,
          0.0085,
          4,
        ),
        i % 3 ? c1 : c2,
      ),
    );
  }
  return P;
};
const GEAR = {
  shtreimel: () =>
    [
      paint(ball(0.112, 0, 0.035, -0.02, 1, 0.85, 1.08, 20), '#17141a'),
      paint(
        new THREE.TorusGeometry(0.125, 0.044, 10, 36)
          .rotateX(Math.PI / 2)
          .scale(1, 1.25, 1.05)
          .translate(0, 0.03, -0.015),
        '#3a2415',
      ),
      ...FUR(0.122, 0.03, 520, ['#4a2f1b', '#3a2415', '#553822', '#2e1c10']),
    ].map((g) => g.translate(0, 0.022, 0)),
  fedora: () => [
    paint(
      lathe(
        [
          [0.0, 0.125],
          [0.06, 0.13],
          [0.088, 0.118],
          [0.102, 0.06],
          [0.112, 0.0],
          [0.115, -0.012],
          [0.165, -0.014],
          [0.182, 0.0],
          [0.18, 0.006],
          [0.165, -0.006],
          [0.115, -0.004],
        ],
        34,
      )
        .scale(1, 1, 1.12)
        .translate(0, 0.012, -0.018),
      '#17171c',
    ),
    paint(
      new THREE.CylinderGeometry(0.109, 0.1145, 0.032, 30, 1, true).scale(1, 1, 1.12).translate(0, 0.02, -0.018),
      '#2c2c36',
    ),
  ],
  kippa: () =>
    [
      paint(new THREE.SphereGeometry(0.098, 26, 8, 0, 6.3, 0, 0.92).translate(0, 0, 0), '#2d5f8a'),
      ...[0.35, 0.62, 0.88].map((a, i) =>
        paint(ring(0.099 * Math.sin(a), 0.0035, 0.099 * Math.cos(a)), ['#fff1cf', '#ffc05a', '#fff1cf'][i]),
      ),
    ].map((g) => g.rotateX(-0.55).translate(0, 0.012, -0.05)),
  yemen: () =>
    [
      paint(
        lathe(
          [
            [0, 0.1],
            [0.09, 0.092],
            [0.112, 0.075],
            [0.124, 0.0],
            [0.122, -0.02],
          ],
          30,
        ),
        '#6d1f2c',
      ),
      paint(ring(0.125, 0.007, 0.0), GOLD),
      paint(ring(0.114, 0.006, 0.072), GOLD),
    ].map((g) => g.scale(1, 1, 1.12).translate(0, 0.025, -0.022)),
  tarbush: () => [
    paint(
      lathe(
        [
          [0, 0.15],
          [0.074, 0.15],
          [0.08, 0.146],
          [0.098, 0.03],
          [0.106, -0.004],
          [0.1, -0.006],
        ],
        32,
      )
        .scale(1, 1, 1.12)
        .translate(0, 0.012, -0.024),
      '#a3202c',
    ),
    paint(
      tube(
        [
          [0, 0.165, -0.024],
          [0.03, 0.172, -0.05],
          [0.075, 0.15, -0.085],
          [0.09, 0.08, -0.1],
        ],
        0.004,
      ),
      '#19161c',
    ),
    paint(cyl(0.006, 0.016, 0.07, 0.09, 0.05, -0.1, 10), '#19161c'),
  ],
  kamilavka: () => [
    paint(
      lathe(
        [
          [0, 0.15],
          [0.118, 0.15],
          [0.122, 0.142],
          [0.107, 0.02],
          [0.106, -0.01],
        ],
        32,
      )
        .scale(1, 1, 1.1)
        .translate(0, 0.012, -0.024),
      '#141218',
    ),
    paint(
      new THREE.CylinderGeometry(0.128, 0.15, 0.44, 24, 6, true, Math.PI * 0.62, Math.PI * 0.76).translate(
        0,
        -0.06,
        -0.03,
      ),
      '#17151c',
    ),
  ],
  agal: () =>
    [ring(0.112, 0.011, 0.034).scale(1, 1, 1.12), ring(0.108, 0.011, 0.054).scale(1, 1, 1.12)].map((g) =>
      paint(g.translate(0, 0, -0.02), '#141216'),
    ),
  wrap: () => wrap('#7a3a63', '#d98aa8'),
  high: () => wrap('#1f7f86', '#ffb84f', 1),
  white: () => wrap('#efe9dc', '#ffc05a', 0.3),
  phones: () => [
    paint(
      new THREE.TorusGeometry(0.118, 0.011, 8, 26, Math.PI).scale(1, 1.25, 1).translate(0, -0.03, -0.015),
      '#c98b3a',
    ),
    ...[-1, 1].map((s) =>
      paint(
        cyl(0.04, 0.04, 0.035, 0, 0, 0, 20)
          .rotateZ(Math.PI / 2)
          .translate(s * 0.112, -0.045, -0.015),
        '#59e0cf',
      ),
    ),
  ],
  souwester: () => [
    paint(
      lathe(
        [
          [0, 0.11],
          [0.05, 0.105],
          [0.09, 0.075],
          [0.112, 0.012],
          [0.15, -0.025],
          [0.17, -0.05],
          [0.165, -0.054],
          [0.11, 0],
        ],
        30,
      )
        .scale(1, 1, 1.15)
        .rotateX(-0.15)
        .translate(0, 0.045, -0.03),
      '#e0a52a',
    ),
  ],
  tiara: () => [
    paint(new THREE.TorusGeometry(0.112, 0.006, 8, 30, Math.PI).rotateX(-1.1).translate(0, 0.015, -0.01), GOLD),
    ...[-2, -1, 0, 1, 2].map((i) =>
      paint(
        new THREE.OctahedronGeometry(0.013 - Math.abs(i) * 0.002).translate(
          i * 0.032,
          0.066 - Math.abs(i) * 0.009,
          0.052 - i * i * 0.006,
        ),
        '#59e0cf',
      ),
    ),
  ],
  wizard: () => [HAT('#41256b', '#ffc861').scale(1.2, 1.25, 1.2).rotateX(-0.12).translate(0, 0.026, 0)],
  pupil: () => [
    HAT('#17161f', '#e8722a').scale(1.1, 1.05, 1.1).rotateX(-0.12).translate(0, 0.026, 0),
    ...Array.from({ length: 16 }, (_, i) => {
      const a = (i / 16) * 6.283;
      return paint(
        ball(0.034, Math.sin(a) * 0.088, -0.185 + Math.cos(a) * -0.012, Math.cos(a) * 0.088 - 0.02, 1, 1.15, 1, 8),
        i % 2 ? '#1c5660' : '#e8722a',
      );
    }),
    ...Array.from({ length: 7 }, (_, i) =>
      paint(
        new THREE.BoxGeometry(0.075, 0.062, 0.022).translate(0.05, -0.24 - i * 0.06, 0.115 + i * 0.004),
        i % 2 ? '#1c5660' : '#e8722a',
      ),
    ),
  ],
  lamp: () => [HAT('#2b3f2f', '#e8a04a').scale(1.12, 1.12, 1.12).rotateX(-0.12).translate(0, 0.026, 0)],
  brim: () => [HAT('#1d2f52', '#59e0cf').scale(1.12, 1.12, 1.12).rotateX(-0.12).translate(0, 0.026, 0)],
};

/* ---------- companions: tools that work by themselves next to their owner ---------- */
const POT = (s = 1) =>
  [
    lathe(
      [
        [0, 0],
        [0.06, 0],
        [0.075, 0.03],
        [0.07, 0.08],
        [0.045, 0.13],
        [0.05, 0.16],
        [0.054, 0.165],
      ],
      18,
    ),
    tube(
      [
        [0.05, 0.1, 0],
        [0.11, 0.13, 0],
        [0.17, 0.2, 0],
      ],
      0.009,
      8,
    ),
    tube(
      [
        [0.06, 0.15, 0],
        [0.09, 0.18, 0],
      ],
      0.012,
      6,
    ),
    tube(
      [
        [-0.045, 0.15, 0],
        [-0.12, 0.15, 0],
        [-0.13, 0.08, 0],
        [-0.07, 0.04, 0],
      ],
      0.008,
      14,
    ),
  ].map((g) => paint(g.scale(s, s, s), '#c88a3a'));
const COMP = {
  cups: () =>
    [0, 1, 2, 3].map((i) =>
      paint(
        lathe(
          [
            [0, 0],
            [0.022, 0],
            [0.03, 0.05],
            [0.027, 0.05],
            [0.02, 0.006],
          ],
          14,
        ).translate(Math.cos(i * 1.57) * 0.16, (i % 2) * 0.05, Math.sin(i * 1.57) * 0.16),
        '#d49a45',
      ),
    ),
  pot: () => POT(),
  book: () =>
    [-1, 1]
      .map((s) =>
        paint(new THREE.BoxGeometry(0.13, 0.012, 0.18).rotateZ(s * 0.32).translate(s * 0.062, 0.02, 0), '#fff1cf'),
      )
      .concat(
        [-1, 1].map((s) =>
          paint(new THREE.BoxGeometry(0.14, 0.008, 0.19).rotateZ(s * 0.32).translate(s * 0.066, 0.008, 0), '#7a2f3a'),
        ),
      ),
  oud: () => [
    paint(new THREE.SphereGeometry(0.15, 24, 14, Math.PI, Math.PI).scale(1, 1.3, 0.6), '#6b3a1c'),
    paint(
      cyl(0.146, 0.146, 0.012, 0, 0, 0, 24)
        .rotateX(Math.PI / 2)
        .scale(1, 1.3, 1)
        .translate(0, 0, 0.012),
      '#d9a862',
    ),
    paint(
      cyl(0.045, 0.045, 0.016, 0, 0, 0, 20)
        .rotateX(Math.PI / 2)
        .translate(0, 0.03, 0.014),
      '#4a2712',
    ),
    paint(new THREE.BoxGeometry(0.035, 0.28, 0.025).translate(0, 0.31, 0.0), '#3a2012'),
    paint(new THREE.BoxGeometry(0.03, 0.13, 0.02).rotateX(-1).translate(0, 0.46, -0.05), '#3a2012'),
  ],
  violin: () => [
    paint(ball(0.075, 0, 0, 0, 1, 0.9, 0.28), '#9a4a1e'),
    paint(ball(0.062, 0, 0.12, 0, 1, 0.9, 0.28), '#9a4a1e'),
    paint(cyl(0.045, 0.045, 0.034, 0, 0, 0, 14).rotateX(1.57).translate(0, 0.06, 0), '#9a4a1e'),
    paint(new THREE.BoxGeometry(0.018, 0.24, 0.014).translate(0, 0.26, 0.014), '#2a1710'),
  ],
  bow: () => [
    paint(cyl(0.0035, 0.0035, 0.6, 0, 0, 0, 6).translate(0, 0.28, 0.012), '#5a2f16'),
    paint(cyl(0.002, 0.002, 0.56, 0, 0, 0, 5).translate(0, 0.28, 0), '#f6efdc'),
    paint(new THREE.BoxGeometry(0.01, 0.04, 0.018).translate(0, 0.01, 0.006), '#1a1210'),
  ],
  fish: () =>
    [0, 1, 2].flatMap((i) => {
      const x = Math.cos(i * 2.1) * 0.17,
        z = Math.sin(i * 2.1) * 0.17,
        y = i * 0.07;
      return [
        paint(
          ball(0.03, 0, 0, 0, 0.55, 0.8, 2, 10)
            .rotateY(-i * 2.1)
            .translate(x, y, z),
          '#8fe6da',
        ),
        paint(
          new THREE.ConeGeometry(0.028, 0.05, 4)
            .scale(0.3, 1, 1)
            .rotateX(Math.PI / 2)
            .translate(0, 0, -0.075)
            .rotateY(-i * 2.1)
            .translate(x, y, z),
          '#59c9bd',
        ),
      ];
    }),
  oranges: () =>
    [0, 1, 2].map((i) =>
      paint(
        ball(0.042, Math.cos(i * 2.1) * 0.13, Math.abs(Math.sin(i * 2)) * 0.08, Math.sin(i * 2.1) * 0.13),
        '#ff8416',
      ),
    ),
  lantern: () => [lanternGeo().scale(0.9, 0.9, 0.9)],
  threads: () =>
    [0, 1, 2].map((i) =>
      paint(
        new THREE.TorusGeometry(0.1 + i * 0.035, 0.004, 5, 30).rotateX(1.2 + i * 0.5).rotateY(i),
        ['#ff5a6a', GOLD, '#59e0cf'][i],
      ),
    ),
  birds: () =>
    [0, 1, 2].flatMap((i) =>
      [-1, 1].map((s) =>
        paint(
          new THREE.ConeGeometry(0.02, 0.09, 3)
            .rotateZ(s * 1.2)
            .translate(s * 0.035, 0, 0)
            .rotateY(i * 2)
            .translate(Math.cos(i * 2.1) * 0.2, i * 0.06, Math.sin(i * 2.1) * 0.2),
          '#fff1cf',
        ),
      ),
    ),
};
const URN = () =>
  [
    lathe(
      [
        [0, 0],
        [0.09, 0],
        [0.12, 0.05],
        [0.15, 0.16],
        [0.12, 0.28],
        [0.06, 0.33],
        [0.055, 0.37],
        [0.09, 0.42],
        [0.085, 0.47],
        [0.03, 0.53],
        [0.025, 0.6],
        [0.035, 0.62],
        [0.0, 0.66],
      ],
      26,
    ).translate(0, 0, 0),
    tube(
      [
        [0.1, 0.22, 0],
        [0.2, 0.28, 0.02],
        [0.21, 0.46, 0.08],
        [0.17, 0.6, 0.16],
      ],
      0.012,
      18,
    ),
    ring(0.152, 0.008, 0.16),
    ring(0.122, 0.007, 0.28),
    ring(0.092, 0.006, 0.42),
  ]
    .map((g) => paint(g, '#c9903c'))
    .concat([paint(ball(0.028, 0.16, 0.6, 0.17), '#a3202c')]);

/* ---------- the cast ---------- */
// b: body, k: colour of the skin light, cloth: recolours the clothes of the scan, s: coat, r: skirts, m: mantle, d: pattern, h: head, c: companion
const tatreez = ['#b3202f', '#e0533f', GOLD],
  LEG = LEGS,
  HID = [...TORSO.filter((b) => b !== 'Neck'), ...ARMS];
export const CAST = {
  hasid: {
    leg: '#17161c',
    b: 'Male_Adult_05',
    s: { off: 0.02 },
    r: { x: 0.29, y1: 0.2, deep: 0.03, folds: 6 },
    h: ['shtreimel', () => BEARD(0.16, '#b9b2a8', '#8f877d'), () => CURL('#8f877d')],
    c: 'violin',
    d: (p, b, g) => {
      p.all('#15151d');
      for (let i = 0; i < 40; i++) p.rect(-0.45 + i * 0.0225, 0, 0.003, 1.7, '#22222e');
      p.hem(1.02, 0.035, '#2c2c3a');
      if (!b) {
        p.neck('#f2efe6', 0.035, 0.1);
        p.rect(-0.006, 0.2, 0.012, 1.2, '#2a2a38');
        p.dots(0.03, 0.035, 1.1, 1.42, 0.07, 0.006, GOLD);
        p.hem(1.015, 0.006, GOLD);
      }
      p.hem(0.2, 0.012, GOLD);
      p.cuff(0.014, '#2b2b3a');
    },
  },
  litvak: {
    leg: '#1b1c26',
    b: 'Male_Adult_09',
    s: { off: 0.016 },
    r: { y0: 0.98, y1: 0.62, x: 0.24, z: 0.2, deep: 0.01, open: 0.5 },
    legs: 1,
    h: ['fedora', () => CURL('#3a2417')],
    c: 'book',
    d: (p, b) => {
      p.all('#1b1c26');
      if (!b) {
        p.neck('#f4f1ea', 0.06, 0.22);
        p.rect(-0.006, 1.24, 0.012, 0.3, '#14141b');
        p.dots(0.02, 0.024, 1.0, 1.24, 0.09, 0.007, '#c9903c');
      }
      p.sky(26, 0.6, 1.2, '#4b5a86');
      p.cuff(0.01, '#f4f1ea');
    },
  },
  dati: {
    leg: '#5b4a35',
    b: 'Male_Adult_06',
    s: { off: 0.012 },
    r: { y0: 1.0, y1: 0.74, x: 0.235, z: 0.2, deep: 0.015 },
    legs: 1,
    h: ['kippa'],
    c: 'oranges',
    fringe: 1,
    d: (p, b) => {
      p.all('#2f7a78');
      p.stripes(-0.29, 0.29, 0.7, 1.6, 14, 0.004, '#49a09a');
      if (!b) {
        p.neck('#f4ead6', 0.05, 0.12);
        p.rect(-0.02, 0.72, 0.04, 0.72, '#256462');
        p.dots(0, 0.001, 0.8, 1.36, 0.1, 0.007, GOLD);
      }
      p.hem(0.74, 0.03, GOLD);
      p.cuff(0.02, GOLD);
    },
  },
  yemenite: {
    leg: '#e6d9bd',
    b: 'Male_Adult_04',
    s: { off: 0.016, wide: 0.05 },
    r: { x: 0.27, y1: 0.16, folds: 7 },
    h: ['yemen', () => BEARD(0.05, '#241712', '#33221a'), () => CURL('#241712')],
    c: 'threads',
    d: (p, b) => {
      p.all('#e6d9bd');
      p.stripes(-0.29, 0.29, 0, 1.6, 9, 0.022, '#7a2531');
      p.stripes(-0.29, 0.29, 0, 1.6, 18, 0.004, '#2b3b5e');
      p.hem(0.98, 0.09, '#8c2f39');
      p.hem(1.0, 0.012, GOLD);
      p.hem(1.04, 0.012, GOLD);
      if (!b) {
        p.neck('#8c2f39', 0.045, 0.2);
        p.rect(-0.05, 1.12, 0.012, 0.36, GOLD);
        p.rect(0.038, 1.12, 0.012, 0.36, GOLD);
      }
      p.hem(0.14, 0.05, GOLD);
      p.cuff(0.03, '#7a2531');
    },
  },
  haredit: {
    b: 'Female_Adult_02',
    s: { off: 0.012 },
    r: { x: 0.3, z: 0.27, y1: 0.13 },
    h: ['wrap'],
    hy: 0.0,
    c: 'lantern',
    d: (p, b) => {
      p.all('#4a2547');
      p.dots(-0.43, 0.43, 0.1, 1.5, 0.055, 0.004, '#a5638f');
      if (!b) {
        p.neck('#e9d7df', 0.055, 0.02);
        p.dots(0, 0.001, 1.05, 1.44, 0.06, 0.007, GOLD);
      }
      p.hem(1.0, 0.03, '#2f1730');
      p.folds(9, 0, 1);
      p.hem(0.13, 0.025, GOLD);
      p.cuff(0.02, '#d98aa8');
    },
  },
  settler: {
    b: 'Female_Adult_05',
    s: { off: 0.012 },
    r: { x: 0.33, z: 0.29, y1: 0.12, folds: 11, deep: 0.07 },
    h: ['high'],
    c: 'birds',
    d: (p, b) => {
      p.all('#d8693a');
      p.rect(-0.3, 0, 0.6, 1.02, '#1c5660');
      for (let i = 0; i < 4; i++) p.hem(0.14 + i * 0.17, 0.02, ['#ffb84f', '#d8693a', '#e9d9b0', '#ffb84f'][i]);
      p.hem(1.0, 0.05, '#6a2c4f');
      p.folds(11, 0, 1);
      if (!b) {
        p.neck('#f4ead6', 0.05, 0.04);
        p.scroll(0, 1.3, 0.045, GOLD);
      }
      p.cuff(0.03, '#ffb84f');
    },
  },
  ethiopian: {
    leg: '#ece4d3',
    b: 'Business_Female_01',
    k: [0.6, 0.5, 0.45],
    s: { off: 0.016, wide: 0.03 },
    r: { x: 0.31, z: 0.28, y1: 0.12 },
    m: { y1: 0.72, span: 4.6, x: 0.3, z: 0.22 },
    h: ['white'],
    c: 'pot',
    d: (p, b) => {
      p.all('#ece4d3');
      p.folds(9, 0, 1.4);
      const band = (y, h) => {
        p.hem(y, h, '#1f7a4a');
        p.hem(y + h * 0.33, h * 0.34, GOLD);
        p.hem(y + h * 0.7, h * 0.3, '#b5322f');
      };
      band(0.13, 0.08);
      if (!b) {
        p.stitch(-0.054, 0.24, 0.108, 1.2, ['#1f7a4a', '#b5322f', GOLD], 0.009);
        p.neck('#ece4d3', 0.05, 0.02);
      }
      p.cuff(0.05, '#1f7a4a');
      p.cuff(0.03, GOLD);
      p.cuff(0.012, '#b5322f');
    },
  },
  thobe: {
    b: 'Female_Adult_06',
    s: { off: 0.012, wide: 0.035 },
    r: { x: 0.31, z: 0.28, y1: 0.11 },
    c: 'threads',
    d: (p, b) => {
      p.all('#1a1822');
      p.folds(9, 0, 1);
      if (!b) {
        p.stitch(-0.108, 1.1, 0.216, 0.33, tatreez);
        p.rect(-0.11, 1.09, 0.22, 0.008, GOLD);
        p.stitch(-0.27, 0.12, 0.108, 0.86, tatreez);
        p.stitch(0.162, 0.12, 0.108, 0.86, tatreez);
        p.stitch(-0.054, 0.12, 0.108, 0.7, tatreez);
      } else {
        p.stitch(-0.27, 0.12, 0.54, 0.3, tatreez);
        p.stitch(-0.054, 0.42, 0.108, 0.5, tatreez);
      }
      p.hem(1.0, 0.035, '#b3202f');
      p.cuff(0.045, '#b3202f');
      p.cuff(0.014, GOLD);
    },
  },
  abaya: { b: 'Female_Adult_10', cloth: ['#22356b', 2.6, 1], c: 'lantern' },
  abaya2: { b: 'Female_Adult_10', cloth: ['#5c2347', 2.6, 1], c: 'birds' },
  singer: {
    b: 'Female_Adult_03',
    s: { off: 0.008, arms: 0 },
    r: { x: 0.3, z: 0.28, y1: 0.06, folds: 7, deep: 0.08 },
    h: ['tiara'],
    c: 'oud',
    d: (p, b) => {
      p.all('#0f6b6a');
      p.sky(320, 0, 1.5, GOLD);
      p.sky(120, 0.0, 0.5, '#aef5e6');
      p.folds(7, 0, 1);
      p.hem(1.0, 0.03, GOLD);
      if (!b) p.scroll(0, 1.22, 0.05, GOLD);
    },
  },
  elder: {
    b: 'Male_Adult_19',
    cloth: ['#e9e1cf', 1.05, 0],
    net: 1,
    m: { y1: 0.16, span: 4.9, x: 0.34, z: 0.26, top: 1.5 },
    h: ['agal'],
    c: 'pot',
    d: (p, b) => {
      p.all('#5a3c25');
      p.stripes(-0.29, 0.29, 0, 1.6, 12, 0.004, '#6e4c31');
      p.rect(-0.29, 0, 0.02, 1.6, GOLD);
      p.rect(0.27, 0, 0.02, 1.6, GOLD);
      p.hem(1.42, 0.02, GOLD);
      if (b) p.scroll(0, 1.3, 0.05, GOLD);
    },
  },
  sous: {
    leg: '#1c1b24',
    bare: 1,
    b: 'Male_Adult_15',
    cloth: ['#efe5cf', 1.1, 0],
    v: 1,
    s: { off: 0.02, arms: 0, low: 1.0 },
    r: { y0: 1.0, y1: 0.27, x: 0.25, z: 0.2, folds: 10, deep: 0.1, pants: 1 },
    h: ['tarbush'],
    urn: 1,
    c: 'cups',
    d: (p, b) => {
      p.all('#1c1b24');
      p.folds(8, 0, 1);
      p.hem(0.94, 0.13, '#8f2230');
      for (let i = 0; i < 4; i++) p.hem(0.955 + i * 0.03, 0.005, '#c95a4a');
      p.hem(0.26, 0.02, GOLD);
      if (!b) {
        p.neck('#efe5cf', 0.1, 0.3, 1.42);
        p.rect(-0.12, 1.09, 0.01, 0.34, GOLD);
        p.rect(0.11, 1.09, 0.01, 0.34, GOLD);
        p.scroll(-0.2, 1.22, 0.024, GOLD);
        p.scroll(0.2, 1.22, 0.024, GOLD);
        p.scroll(-0.17, 0.6, 0.035, GOLD);
        p.scroll(0.17, 0.6, 0.035, GOLD);
      } else {
        p.scroll(0, 1.28, 0.06, GOLD);
        p.scroll(0, 1.14, 0.035, GOLD);
      }
    },
  },
  priest: {
    leg: '#17131d',
    b: 'Male_Adult_05',
    s: { off: 0.02, wide: 0.07 },
    r: { x: 0.31, z: 0.28, y1: 0.09, folds: 8 },
    h: ['kamilavka', () => BEARD(0.12, '#c9c3ba', '#a39c92')],
    c: 'lantern',
    d: (p, b) => {
      p.all('#17131d');
      p.folds(8, 0, 1.4);
      p.hem(1.0, 0.05, '#2a2233');
      p.hem(0.09, 0.02, '#3a2f4a');
      if (!b) {
        p.rect(-0.005, 0.9, 0.01, 0.6, '#2a2233');
        p.dots(-0.03, -0.029, 1.16, 1.44, 0.03, 0.005, GOLD);
        p.dots(0.03, 0.031, 1.16, 1.44, 0.03, 0.005, GOLD);
      }
    },
  },
  fisher: {
    leg: '#23415e',
    b: 'Medical_Male_03',
    s: { off: 0.024 },
    r: { y0: 1.0, y1: 0.56, x: 0.27, z: 0.25, deep: 0.02, open: 0.3 },
    h: ['souwester'],
    c: 'fish',
    legs: 1,
    d: (p, b) => {
      p.all('#c98a1e');
      p.stripes(-0.29, 0.29, 0.5, 1.6, 3, 0.003, '#8a5c10');
      if (!b) {
        p.neck('#23415e', 0.05, 0.1);
        p.rect(-0.004, 0.5, 0.008, 1, '#7a4f0c');
        for (let y = 0.75; y < 1.45; y += 0.16) p.rect(-0.03, y, 0.06, 0.012, '#5b3720');
      }
      p.cuff(0.015, '#8a5c10');
    },
  },
  dj: {
    leg: '#1d1a33',
    b: 'Female_Adult_08',
    s: { off: 0.02 },
    r: { y0: 0.98, y1: 0.66, x: 0.28, z: 0.25, deep: 0.05 },
    h: ['phones'],
    c: 'threads',
    legs: 1,
    d: (p, b) => {
      p.all('#2b2350');
      p.sky(90, 0.6, 1.5, '#8fe6da');
      for (let i = 0; i < 5; i++) p.hem(0.68 + i * 0.035, 0.012, ['#ff7a9c', GOLD, '#59e0cf', '#c7a2ff', '#ff7a9c'][i]);
      if (!b) p.neck('#ff7a9c', 0.06, 0.1);
      p.cuff(0.03, '#59e0cf');
    },
  },
  player: {
    leg: '#241a26',
    b: 'Male_Adult_12',
    s: { off: 0.018 },
    r: { y0: 1.0, y1: 0.42, x: 0.28, z: 0.25, open: 0.6, deep: 0.03 },
    h: ['brim'],
    c: 'oud',
    legs: 1,
    d: (p, b) => {
      p.all('#6e2436');
      p.stripes(-0.29, 0.29, 0.3, 1.6, 8, 0.005, '#a04a4a');
      if (!b) {
        p.neck('#f4ead6', 0.06, 0.24);
        p.rect(-0.09, 0.4, 0.012, 1.05, GOLD);
        p.rect(0.078, 0.4, 0.012, 1.05, GOLD);
      } else p.scroll(0, 1.24, 0.06, GOLD);
      p.hem(0.42, 0.02, GOLD);
      p.cuff(0.02, GOLD);
    },
  },
  mage: {
    leg: '#241640',
    b: 'Male_Adult_05',
    s: { off: 0.02, wide: 0.08 },
    r: { x: 0.33, z: 0.3, y1: 0.06, folds: 9, deep: 0.06 },
    m: { y1: 0.1, span: 3.6 },
    h: ['wizard', () => BEARD(0.24, '#efece4', '#cfcac0')],
    c: 'book',
    d: (p, b) => {
      p.all('#41256b');
      p.sky(160, 0, 1.5, GOLD);
      p.folds(9, 0, 1);
      p.hem(0.08, 0.05, GOLD);
      p.hem(1.0, 0.035, '#c98b3a');
      if (b) {
        p.star(0, 1.1, 0.11, GOLD);
        p.star(0, 1.1, 0.075, '#41256b');
      }
    },
  },
  student: {
    leg: '#17161f',
    b: 'Female_Adult_08',
    s: { off: 0.02, wide: 0.05 },
    r: { x: 0.3, z: 0.27, y1: 0.22, open: 0.5, folds: 7, deep: 0.05 },
    h: ['pupil'],
    c: 'birds',
    d: (p, b) => {
      p.all('#1b1a26');
      p.folds(7, 0, 1);
      p.hem(0.24, 0.02, '#e8722a');
      if (!b) {
        p.neck('#f4ead6', 0.05, 0.12);
        p.scroll(-0.09, 1.24, 0.035, GOLD);
      }
    },
  },
  lamper: {
    leg: '#3a2c22',
    b: 'Male_Adult_16',
    s: { off: 0.016 },
    m: { y1: 0.45, span: 4.4 },
    r: { y0: 0.98, y1: 0.6, x: 0.26, z: 0.23, deep: 0.02 },
    h: ['lamp'],
    c: 'lantern',
    legs: 1,
    d: (p, b) => {
      p.all('#26463a');
      p.hem(0.45, 0.03, GOLD);
      p.hem(0.6, 0.02, GOLD);
      if (b) {
        p.star(0, 1.15, 0.07, GOLD);
        p.star(0, 1.15, 0.045, '#26463a');
      } else {
        p.neck('#f4ead6', 0.05, 0.1);
        p.dots(0, 0.001, 0.8, 1.38, 0.09, 0.008, GOLD);
      }
      p.cuff(0.02, GOLD);
    },
  },
};
// who may appear at all: phones carry fewer bodies
export const ORDER = [
  'thobe',
  'hasid',
  'abaya',
  'sous',
  'mage',
  'haredit',
  'elder',
  'ethiopian',
  'litvak',
  'dati',
  'student',
  'singer',
  'yemenite',
  'settler',
  'priest',
  'fisher',
  'dj',
  'player',
  'lamper',
  'abaya2',
];
export const LOWCAST = new Set(ORDER.slice(0, 9).map((k) => CAST[k].b)),
  ALLCAST = new Set(ORDER.map((k) => CAST[k].b));

let S = 768;
export const quality = (low) => {
  S = low ? 384 : 768;
};
const made = {},
  GM = {};
function sew(id) {
  if (made[id]) return made[id];
  const c = CAST[id],
    A = lib.av[c.b],
    g = A.g,
    o = (made[id] = { G: [] });
  const off = [
    ...(c.s
      ? c.v || !(c.s.arms ?? 1)
        ? TORSO.filter((b) => (b !== 'Neck' && b !== 'Pelvis') || (c.r && b === 'Pelvis'))
        : HID
      : []),
    ...(c.r && !c.legs ? LEG : []),
  ];
  o.body = c.urn ? strip(g, ['Pelvis', 'L_Thigh', 'R_Thigh']) : off.length && !c.cloth ? strip(g, off) : g;
  if (c.d) {
    const mat = (o.mat = cloth(sheet(c.d, S)));
    if (c.s) o.G.push(shell(g, c.s));
    if (c.r) o.G.push(skirt(g, c.r));
    if (c.m) o.G.push(mantle(g, c.m));
  }
  // the scan's own clothes, dyed; the skin keeps its colour or takes a deeper one
  const cl = c.cloth,
    u = {
      uSkin: { value: new THREE.Vector3(...(c.k || [1, 1, 1])) },
      uDye: { value: new THREE.Color(cl ? cl[0] : '#fff') },
      uDy: { value: new THREE.Vector3(cl ? 1 : 0, cl ? cl[1] : 1, cl ? cl[2] : 0) },
      uNet: { value: c.net || 0 },
      uBare: { value: c.bare || 0 },
      uLeg: { value: c.leg ? new THREE.Vector3(...new THREE.Color(c.leg).toArray()) : new THREE.Vector3(-1, 0, 0) },
    };
  o.skin = std(
    { map: A.mat.map, alphaTest: 0.45, roughness: 0.76, side: THREE.DoubleSide },
    {
      key: 'folk4',
      uniforms: u,
      vHead: 'varying vec3 vB;',
      vMain: 'vB=position;',
      fHead:
        'varying vec3 vB; uniform vec3 uSkin,uDye,uDy; uniform float uNet,uBare; uniform vec3 uLeg; float fh(vec2 p){ return fract(sin(dot(p,vec2(12.9,78.2)))*437.5); }',
      color: `float gl=0.; if(uLeg.x>=0.&&vMapUv.x<.664){ vec3 k=diffuseColor.rgb; float l=dot(k,vec3(.3,.59,.11)); float sk=smoothstep(.03,.09,k.r-k.b)*step(k.b,k.g)*step(vB.y,.8)*uBare; vec3 t=vB.y<.105?vec3(.09,.045,.025)*(.5+l*1.2):uLeg*(.45+l*2.2); diffuseColor.rgb=mix(t,k,max(max(sk,step(.96,vB.y)),step(.225,abs(vB.x))*step(.6,vB.y))); } { vec3 k=diffuseColor.rgb; float l=dot(k,vec3(.3,.59,.11)), sat=max(k.r,max(k.g,k.b))-min(k.r,min(k.g,k.b)), clo=step(vMapUv.x,.664)*(1.-smoothstep(.1,.2,sat/(l+.08)))*uDy.x; diffuseColor.rgb*=uSkin; vec3 d=uDye*mix(clamp(l*uDy.y,0.,1.3),.45+l*uDy.y*5.,uDy.z); if(uDy.z>.5){ float an=atan(vB.x,vB.z)*7.; vec2 q=vec2(an,vB.y*16.), f=fract(q)-.5, c0=floor(q); float r=fh(c0); vec2 o=(vec2(fh(c0+3.),fh(c0+7.))-.5)*.6; vec2 e=abs(f-o); float st=smoothstep(.12,.0,e.x*3.+e.y*.6+e.x*e.y*8.)+smoothstep(.12,.0,e.y*3.+e.x*.6); gl=clamp(st,0.,1.)*step(.5,r); float hem=smoothstep(.10,.105,vB.y)*smoothstep(.15,.145,vB.y); gl=max(gl,hem*.6); d=mix(d,vec3(1.,.72,.3),gl); }
      if(uNet>.5&&vMapUv.x>.664&&vMapUv.y<.5) clo=1.; if(uNet>.5&&(vMapUv.x>.664||vB.y>1.44)){ vec2 q=vec2(atan(vB.x,vB.z)*9.,vB.y*34.); vec2 f=abs(fract(q)-.5); float n=max(step(.43,max(f.x,f.y)),step(.4,.5-max(f.x,f.y)+0.)*step(.5,fract(floor(q.x)*.5+floor(q.y)*.5))); d=mix(vec3(.88,.86,.8),vec3(.05,.05,.06),n); } diffuseColor.rgb=mix(diffuseColor.rgb,d,clo); gl*=clo; }`,
      emissive: 'totalEmissiveRadiance+=diffuseColor.rgb*(.05+.2*uNight+gl*(.5+.3*sin(uTime*1.6+vB.y*9.))*uNight);',
    },
  );
  return o;
}
const hm = () => hatMat(),
  once = (k, f) => (GM[k] ||= f()),
  bm = () =>
    once('brass', () =>
      std(
        { vertexColors: true, roughness: 0.4, metalness: 0.45 },
        { key: 'comp', emissive: 'totalEmissiveRadiance+=diffuseColor.rgb*(.1+.4*uNight);' },
      ),
    );
// puts a member of the cast into the city
export function dressed(scene, id, slow) {
  if (!lib.av[CAST[id].b]) {
    const ok = ORDER.filter((k) => lib.av[CAST[k].b]);
    id = ok[id.length % ok.length];
  } // phones carry fewer bodies
  const c = CAST[id],
    p = new Person(scene, c.b, slow),
    o = sew(id);
  p.cast = id;
  p.m.geometry = o.body;
  p.m.material = o.skin;
  for (const g of o.G) {
    const m = new THREE.SkinnedMesh(g, o.mat);
    m.bind(p.m.skeleton, p.m.bindMatrix);
    m.castShadow = m.receiveShadow = true;
    m.frustumCulled = false;
    p.m.add(m);
  }
  const B = (n) => p.b[bone(n)],
    head = B('Head');
  if (c.h) {
    const g = once('h' + id, () =>
        mergeGeometries(
          c.h
            .flatMap((k) => (typeof k === 'string' ? GEAR[k]() : k()))
            .map((q) => {
              q = q.index ? q.toNonIndexed() : q;
              q.deleteAttribute('uv');
              return q;
            }),
        ).rotateY(-Math.PI / 2),
      ),
      m = new THREE.Mesh(g, hm());
    m.rotation.set(0, 0, -Math.PI / 2);
    m.rotation.order = 'ZYX';
    m.position.set(0.14 + (c.hy || 0), 0.012, 0);
    m.castShadow = true;
    head.add(m);
    p.hat = m;
  }
  if (c.urn) {
    const g = once('urn', () =>
        mergeGeometries(
          URN()
            .map((q) => (q.index ? q.toNonIndexed() : q))
            .map((q) => {
              q.deleteAttribute('uv');
              return q;
            }),
        ),
      ),
      m = new THREE.Mesh(g, bm());
    m.castShadow = true;
    m.position.set(0.02, 0.92, -0.3);
    m.rotation.x = -0.08;
    p.m.add(m);
  }
  if (c.fringe) {
    const g = once('fringe', () =>
        mergeGeometries(
          [-1, 1].flatMap((s) =>
            [0.1, -0.1].flatMap((z) =>
              [0, 1, 2].map((i) =>
                paint(
                  tube(
                    [
                      [s * 0.19, 0.78, z],
                      [s * (0.215 + i * 0.006), 0.68, z + i * 0.008],
                      [s * (0.21 + i * 0.008), 0.55, z + i * 0.014],
                    ],
                    0.0035,
                    6,
                  ),
                  '#f4f0e6',
                ),
              ),
            ),
          ),
        ),
      ),
      m = new THREE.Mesh(g, hm());
    p.m.add(m);
  }
  if (c.c) {
    const g = once('c' + c.c, () =>
        mergeGeometries(
          COMP[c.c]().map((q) => {
            q = q.index ? q.toNonIndexed() : q;
            q.deleteAttribute('uv');
            return q;
          }),
        ),
      ),
      m = (p.comp = new THREE.Mesh(g, bm()));
    m.castShadow = false;
    p.m.add(m);
    if (c.c === 'lantern')
      m.add(
        new THREE.Mesh(
          once('fl', () => new THREE.SphereGeometry(0.05, 10, 8).scale(1, 1.4, 1)),
          once('flm', () => flame('#ffb14d', 2)),
        ),
      );
    p.ck = Math.random() * 9;
    if (c.c === 'violin') {
      p.bow = new THREE.Mesh(
        once('bow', () =>
          mergeGeometries(
            COMP.bow().map((q) => {
              q = q.index ? q.toNonIndexed() : q;
              q.deleteAttribute('uv');
              return q;
            }),
          ),
        ),
        bm(),
      );
      p.m.add(p.bow);
    }
    p.after = (far) => hold(p, far < 60);
    hold(p);
  }
  return p;
}
// what they own is in their hands: instruments are played, lanterns carried, and small spells turn above an open palm
const v3 = (x, y, z) => new THREE.Vector3(x, y, z),
  BX = v3(0, 0, 0),
  BY = v3(0, 0, 0),
  BZ = v3(0, 0, 0),
  BM = new THREE.Matrix4(),
  HP = v3(0, 0, 0);
const aim = (o, y, z) => {
  BY.set(...y).normalize();
  BZ.set(...z);
  BZ.addScaledVector(BY, -BZ.dot(BY)).normalize();
  BX.crossVectors(BY, BZ);
  BM.makeBasis(BX, BY, BZ);
  o.quaternion.setFromRotationMatrix(BM);
};
const LH = 0.3;
export function hold(p, on = true) {
  const m = p.comp;
  if (!m) return;
  m.visible = on;
  if (p.bow) p.bow.visible = on;
  if (!on) return;
  const t = U.uTime.value + p.ck,
    k = CAST[p.cast].c,
    s = Math.sin;
  // the chest leads: whatever is played moves with it
  p.m.updateWorldMatrix(true, false);
  const ch = p.b[bone('Neck')];
  ch.updateWorldMatrix(true, false);
  HP.setFromMatrixPosition(ch.matrixWorld);
  p.m.worldToLocal(HP);
  const [cx, cy, cz] = [HP.x, HP.y - 1.52, HP.z + 0.01];
  if (k === 'violin') {
    const b = [cx + 0.085, cy + 1.475, cz + 0.1],
      d = [0.74, -0.06, 0.67],
      h = [-0.66, -0.06, 0.75],
      u = [-0.12, 0.97, 0.2],
      at = (q) => b.map((v, i) => v + d[i] * q),
      S = at(0.17),
      st = 0.2 + 0.12 * s(t * 3.1) + 0.02 * s(t * 7.3),
      H = S.map((v, i) => v + u[i] * 0.035 + h[i] * st);
    m.position.set(...at(0.07));
    aim(m, d, u);
    p.bow.position.set(...H);
    aim(
      p.bow,
      h.map((v) => -v),
      u,
    );
    const N = at(0.37),
      q = s(t * 5.2) * 0.008;
    p.reach(
      'L',
      [N[0] + 0.045 + q, N[1] - 0.075, N[2] - 0.045],
      [0.5, -1, 0.1],
      [-0.35, 0.9, 0.25],
      [-0.75, -0.1, 0.6],
      0.75,
    );
    p.reach(
      'R',
      [H[0] - 0.05, H[1] + 0.055, H[2] - 0.035],
      [-0.9, -0.45, 0.1],
      [0.62, -0.45, 0.55],
      [0.2, -0.9, -0.1],
      0.45,
    );
  } else if (k === 'oud') {
    m.scale.setScalar(0.85);
    const c = [cx - 0.07, cy + 1.13, cz + 0.235],
      d = [0.92, 0.36, 0.06];
    m.position.set(...c);
    aim(m, d, [0.04, 0.22, 1]);
    const N = c.map((v, i) => v + d[i] * 0.3);
    p.reach(
      'L',
      [N[0] + 0.02, N[1] - 0.075, N[2] - 0.03 + s(t * 2.1) * 0.006],
      [0.5, -1, -0.1],
      [-0.15, 0.75, 0.5],
      [-0.35, 0.3, 0.3],
      0.7,
    );
    const w = s(t * 6.4) * 0.035;
    p.reach(
      'R',
      [c[0] - 0.1, c[1] + 0.055 + w, c[2] + 0.105],
      [-1, -0.25, -0.1],
      [0.85, -0.35 + w * 5, 0.1],
      [0.1, -0.1, -1],
      0.35,
    );
  } else if (k === 'lantern') {
    const H = [cx - 0.31, cy + 1.06 + s(t * 1.7) * 0.012, cz + 0.27];
    p.reach('R', H, [-0.5, -0.8, -0.5], [0.05, -0.35, 1], [1, 0, 0], 1.1);
    m.position.set(H[0] + 0.035, H[1] - 0.045 - LH, H[2] + 0.085);
    m.rotation.set(s(t * 1.9) * 0.07, 0.3, s(t * 1.4) * 0.06);
  } else if (k === 'pot') {
    const H = [cx - 0.25, cy + 1.12, cz + 0.3];
    p.reach('R', H, [-0.6, -0.8, -0.4], [0.35, -0.1, 1], [1, 0.1, -0.2], 1);
    m.position.set(H[0] + 0.17, H[1] - 0.11, H[2] + 0.09);
    m.rotation.set(0, 0, -0.06 + s(t * 1.3) * 0.03);
  } else if (k === 'book') {
    p.b[bone('Head')].rotateZ(0.24);
    const c = [cx + 0.03, cy + 1.2 + s(t * 1.1) * 0.006, cz + 0.34];
    m.position.set(...c);
    m.rotation.set(-0.62, 0, 0);
    p.reach(
      'L',
      [c[0] + 0.13, c[1] - 0.055, c[2] - 0.07],
      [0.6, -1, -0.2],
      [-0.75, 0.15, 0.55],
      [-0.1, 0.85, -0.45],
      0.25,
    );
    p.reach(
      'R',
      [c[0] - 0.13, c[1] - 0.055, c[2] - 0.07],
      [-0.6, -1, -0.2],
      [0.75, 0.15, 0.55],
      [0.1, 0.85, -0.45],
      0.25,
    );
  } else {
    const H = [cx + 0.27, cy + 1.13 + s(t * 1.3) * 0.012, cz + 0.3];
    p.reach('L', H, [0.5, -1, -0.3], [0.1, 0.12, 1], [-0.05, 1, -0.1], 0.12);
    m.scale.setScalar(0.72);
    m.position.set(H[0] + 0.005, H[1] + (k === 'threads' ? 0.19 : 0.12) + s(t * 1.9) * 0.018, H[2] + 0.1);
    m.rotation.set(s(t) * 0.08, t * 0.9, 0);
  }
}

// what the map calls them
export const NAMES = {
  hasid: ['The Fiddler', 'Скрипач'],
  litvak: ['The Scholar', 'Учёный'],
  dati: ['The Orange Grower', 'Садовод'],
  yemenite: ['The Goldsmith', 'Златокузнец'],
  haredit: ['The Lantern Keeper', 'Хранительница фонаря'],
  settler: ['The Paper Birder', 'Повелительница птиц'],
  ethiopian: ['The Coffee Hostess', 'Хозяйка кофе'],
  thobe: ['The Embroiderer', 'Вышивальщица'],
  abaya: ['The Star Reader', 'Звездочёт'],
  abaya2: ['The Letter Writer', 'Писарь'],
  singer: ['The Singer', 'Певица'],
  elder: ['The Storyteller', 'Сказитель'],
  sous: ['The Sous Seller', 'Продавец суса'],
  priest: ['The Priest', 'Священник'],
  fisher: ['The Fisherman', 'Рыбак'],
  dj: ['The Record Witch', 'Диджей'],
  player: ['The Oud Player', 'Музыкант'],
  lamper: ['The Lamplighter', 'Фонарщик'],
  mage: ['The Old Wizard', 'Старый волшебник'],
  student: ['The Apprentice', 'Ученица'],
};
