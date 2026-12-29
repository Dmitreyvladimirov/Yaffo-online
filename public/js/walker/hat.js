// Headgear of the lamplighter, cut to the measured head: an oval band, worn a little back, front is +z, up is +y, origin in the middle of the band.
// A soft felt hat whose point has fallen over backwards.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { std, U } from '../env.js';
const V3 = THREE.Vector3,
  FX = 0.088,
  FZ = 0.1125,
  cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
  sm = (a, b, x) => {
    x = cl((x - a) / (b - a));
    return x * x * (3 - 2 * x);
  },
  bell = (x, m, w) => Math.exp(-(((x - m) / w) ** 2)),
  turn = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const curve = (K) => (x) => {
  let i = 0;
  while (i < K.length - 2 && x > K[i + 1][0]) i++;
  const [a, p] = K[i],
    [b, q] = K[i + 1];
  return p + (q - p) * sm(a, b, x) * 0.5 + (q - p) * cl((x - a) / (b - a)) * 0.5;
};
// a sheet of points f(u, v, out) becomes a surface; shade(u, v) darkens folds, sway(u) says how much the point may swing
function sheet(nu, nv, f, col, shade = () => 1, sway = () => 0) {
  const P = [],
    C = [],
    S = [],
    I = [],
    c = new THREE.Color(col),
    o = new V3();
  for (let i = 0; i <= nu; i++)
    for (let j = 0; j <= nv; j++) {
      const u = i / nu,
        v = j / nv;
      f(u, v, o);
      P.push(o.x, o.y, o.z);
      const s = shade(u, v);
      C.push(c.r * s, c.g * s, c.b * s);
      S.push(sway(u));
      if (i < nu && j < nv) {
        const k = i * (nv + 1) + j;
        I.push(k, k + nv + 1, k + 1, k + 1, k + nv + 1, k + nv + 2);
      }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setAttribute('aSway', new THREE.Float32BufferAttribute(S, 1));
  g.setIndex(I);
  g.computeVertexNormals();
  const n = g.attributes.normal;
  for (let i = 0; i <= nu; i++) {
    const a = i * (nv + 1),
      b = a + nv;
    o.set(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b));
    if (Math.hypot(P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1], P[a * 3 + 2] - P[b * 3 + 2]) < 1e-5) {
      o.normalize();
      n.setXYZ(a, o.x, o.y, o.z);
      n.setXYZ(b, o.x, o.y, o.z);
    }
  }
  return g;
}
const solid = (g, col) => {
  g = g.clone();
  const n = g.attributes.position.count,
    c = new THREE.Color(col),
    a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  g.setAttribute('aSway', new THREE.BufferAttribute(new Float32Array(n), 1));
  g.deleteAttribute('uv');
  return g;
};
const dark = (c, k) => new THREE.Color(c).multiplyScalar(k),
  fit = (g) => {
    g.scale(1 / 1.12, 1 / 1.12, 1 / 1.12);
    return g;
  }; // the wearer scales by 1.12
export function PEAK(felt = '#22423f', band = '#5a3418') {
  const sp = new THREE.CatmullRomCurve3(
      [
        [0, 0, 0],
        [0, 0.06, -0.002],
        [0.002, 0.125, -0.01],
        [0.008, 0.18, -0.03],
        [0.018, 0.214, -0.064],
        [0.03, 0.212, -0.104],
        [0.036, 0.184, -0.134],
      ].map((q) => new V3(...q)),
    ),
    R = curve([
      [0, 1],
      [0.12, 0.945],
      [0.3, 0.77],
      [0.5, 0.53],
      [0.68, 0.34],
      [0.86, 0.17],
      [1, 0.035],
    ]),
    c = new V3(),
    t = new V3(),
    x = new V3(),
    z = new V3();
  const crown = (u, v, o) => {
    sp.getPoint(u, c);
    sp.getTangent(u, t);
    x.set(1, 0, 0).addScaledVector(t, -t.x).normalize();
    z.crossVectors(x, t);
    const a = v * Math.PI * 2,
      r = R(u);
    // dents where hands take it, folds inside the bend, a fuller cloth outside
    let k =
      1 -
      0.13 * bell(u, 0.3, 0.1) * bell(turn(a - 1.0), 0, 0.5) -
      0.1 * bell(u, 0.36, 0.09) * bell(turn(a + 1.25), 0, 0.45) +
      0.035 * bell(u, 0.2, 0.1) * Math.sin(a * 2 + 0.5);
    const in_ = Math.max(0, -Math.cos(a));
    k *=
      1 -
      in_ * (0.24 * bell(u, 0.5, 0.035) + 0.2 * bell(u, 0.62, 0.03) + 0.16 * bell(u, 0.74, 0.03)) +
      in_ * 0.08 * (bell(u, 0.56, 0.03) + bell(u, 0.68, 0.03));
    k *= 1 + 0.02 * Math.sin(a * 3 + u * 14) * sm(0.05, 0.3, u);
    const e = 1 - sm(0, 0.45, u),
      rx = r * (FX * e + 0.092 * (1 - e)) * k,
      rz = r * (FZ * e + 0.094 * (1 - e)) * k;
    o.copy(c)
      .addScaledVector(x, Math.sin(a) * rx)
      .addScaledVector(z, Math.cos(a) * rz);
  };
  const brim = (u, v, o) => {
    // round the section: under side out, over the edge, top side back in
    const a = v * Math.PI * 2,
      s = Math.sin(a),
      q = Math.cos(a),
      w = 0.066 + 0.012 * Math.abs(s) + 0.012 * Math.max(0, -q) + 0.003 * Math.sin(a * 3 + 1.1),
      top = u > 0.5,
      k = u < 0.46 ? u / 0.46 : u > 0.54 ? (1 - u) / 0.46 : 1,
      h = u < 0.46 ? -0.0032 : u > 0.54 ? 0.0032 : -0.0032 + (0.0064 * (u - 0.46)) / 0.08,
      ed = u > 0.46 && u < 0.54 ? Math.sin(((u - 0.46) / 0.08) * Math.PI) * 0.003 : 0;
    const l = k * w + ed,
      y =
        k *
          k *
          (0.026 * s * s -
            0.014 * Math.max(0, q) ** 2 -
            0.004 * Math.max(0, -q) ** 2 +
            0.0045 * Math.sin(a * 3 + 0.4) +
            0.003 * Math.sin(a * 5 + 2)) +
        bell(k, 0.97, 0.05) * 0.0012 * (top ? 1 : -1);
    o.set(s * (FX + l), y + h, q * (FZ + l));
  };
  const strip =
    (y0, y1, off, sink = 0) =>
    (u, v, o) => {
      const uu = (y0 + (y1 - y0) * u) / 0.285;
      crown(uu, v, o);
      const a = v * Math.PI * 2;
      o.x += Math.sin(a) * (off - sink * (2 * u - 1) ** 6);
      o.z += Math.cos(a) * (off - sink * (2 * u - 1) ** 6);
    };
  const P = [
    sheet(
      60,
      64,
      crown,
      felt,
      (u, v) => {
        const in_ = Math.max(0, -Math.cos(v * Math.PI * 2));
        return (
          (0.72 + 0.28 * sm(0.09, 0.2, u)) *
          (1 - in_ * 0.45 * (bell(u, 0.5, 0.03) + bell(u, 0.62, 0.026) + bell(u, 0.74, 0.026))) *
          (1 + 0.14 * sm(0.75, 1, u))
        );
      },
      (u) => sm(0.42, 1, u),
    ),
    sheet(26, 72, brim, felt, (u) => {
      const k = u < 0.46 ? u / 0.46 : u > 0.54 ? (1 - u) / 0.46 : 1;
      return (u < 0.5 ? 0.62 : 1) * (0.7 + 0.3 * sm(0, 0.25, k)) * (k > 0.93 ? 0.62 : 1);
    }),
    sheet(8, 64, strip(0.004, 0.034, 0.0032, 0.002), band, (u) => 0.82 + 0.18 * bell(u, 0.5, 0.3)),
  ];
  for (const y of [0.0075, 0.0305]) P.push(sheet(3, 64, strip(y, y + 0.0013, 0.004), dark(band, 1.7)));
  // a small lantern pin instead of a buckle, left of the front
  const at = new V3(),
    a0 = 0.62;
  crown(0.019 / 0.285, a0 / (Math.PI * 2), at);
  const pin = [
    solid(new THREE.CylinderGeometry(0.0085, 0.0085, 0.003, 20).rotateX(Math.PI / 2), '#a87a34'),
    solid(new THREE.TorusGeometry(0.0085, 0.0014, 6, 24), '#c08a35'),
    solid(new THREE.SphereGeometry(0.0046, 12, 8).scale(1, 1.25, 0.5).translate(0, 0, 0.002), '#ff9a35'),
  ];
  for (const g of pin) {
    g.rotateY(a0).translate(at.x + Math.sin(a0) * 0.0055, at.y, at.z + Math.cos(a0) * 0.0055);
    P.push(g);
  }
  return fit(mergeGeometries(P.map((g) => (g.index ? g.toNonIndexed() : g))));
}
const T = { value: new THREE.Vector2() };
export const swing = T;
let mat;
// felt: short fibres, light caught on the edge, brass and ember parts told by their colour
export const feltMat = () =>
  (mat ||= std(
    { vertexColors: true, roughness: 0.96, side: THREE.DoubleSide },
    {
      key: 'felt3',
      uniforms: { uTip: T },
      vHead: 'attribute float aSway; uniform vec2 uTip; varying vec3 vL;',
      vPos: 'transformed.x+=uTip.x*aSway*aSway; transformed.z+=uTip.y*aSway*aSway;',
      vMain: 'vL=position;',
      fHead:
        'varying vec3 vL; float fz(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); float a=0.; for(int k=0;k<8;k++){ vec3 o=vec3(float(k&1),float((k>>1)&1),float((k>>2)&1)); vec3 w=mix(1.-f,f,o); a+=w.x*w.y*w.z*fract(sin(dot(i+o,vec3(12.9,78.2,37.7)))*4375.5); } return a; }',
      color: '{ float n=fz(vL*vec3(900.,520.,900.))*.5+fz(vL*240.)*.3+fz(vL*45.)*.35; diffuseColor.rgb*=.55+.8*n; }',
      emissive:
        '{ float nv=1.-abs(dot(normal,normalize(vViewPosition))); totalEmissiveRadiance+=diffuseColor.rgb*nv*nv*nv*.35; if(vColor.r>.9) totalEmissiveRadiance+=vColor.rgb*(.4+1.6*uNight); }',
    },
  ));
