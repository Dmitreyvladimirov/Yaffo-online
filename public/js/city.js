// Builds the district from open data: ground, buildings, trees, lamps, signs.
import { hh } from './hash.js';
import { skin } from './skin.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { std, patch, canvasTex, U } from './env.js';
import { Trees, load } from './trees.js';
import { signs } from './signs.js';

// the city from above, drawn by tools/roofs.py: roofs show it as it is, the ground takes it over where it is too far away for the drawn surface
// the people behind the windows: photographs of the cast, filled in by news.js once everybody is dressed
import { SHOPS, SHOP_GLSL, INSIDE } from './shopfront.js';
export { INSIDE };
export const AIR = { uAir: { value: null }, uAirB: { value: new THREE.Vector4() } };
const AIRF =
  'uniform sampler2D uAir; uniform vec4 uAirB; vec3 airAt(vec3 p){ return texture2D(uAir,vec2((p.x-uAirB.x)*uAirB.z,1.-(p.z-uAirB.y)*uAirB.w)).rgb; }';

export const rng = (s) => () => (
  (s = Math.imul(s ^ (s >>> 15), 1 | s)),
  (s ^= s + Math.imul(s ^ (s >>> 7), 61 | s)),
  ((s ^ (s >>> 14)) >>> 0) / 4294967296
);
const R = rng(20261227),
  pick = (a) => a[(R() * a.length) | 0];
export const KERB = 0.14;

/* ---------- lookup: masks, walls, circles ---------- */
export class Grid {
  constructor(w) {
    [this.x0, this.z0, this.x1, this.z1] = w.area.map((v) => v / 10);
    this.W = Math.ceil(this.x1 - this.x0);
    this.H = Math.ceil(this.z1 - this.z0);
    this.seg = new Map();
    this.cir = new Map();
    this.box = new Map();
    this.trunk = new Map();
  }
  paint(w, B) {
    const S = 2,
      c = document.createElement('canvas');
    c.width = this.W * S;
    c.height = this.H * S;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.scale(S, S);
    g.translate(-this.x0, -this.z0);
    const ring = (r) => {
      for (let i = 0; i < r.length; i += 2) g[i ? 'lineTo' : 'moveTo'](r[i] / 10, r[i + 1] / 10);
      g.closePath();
    };
    const fill = (ps, col) => {
      g.fillStyle = col;
      for (const p of ps) {
        g.beginPath();
        p.forEach(ring);
        g.fill('evenodd');
      }
    };
    g.fillStyle = '#f00';
    g.fillRect(this.x0, this.z0, this.W, this.H);
    fill(w.side, '#000');
    fill(
      B.map((b) => [b[6]]),
      '#0f0',
    );
    const d = g.getImageData(0, 0, c.width, c.height).data;
    this.S = S;
    this.CW = c.width;
    this.mask = new Uint8Array(c.width * c.height);
    for (let i = 0; i < this.mask.length; i++) this.mask[i] = d[i * 4 + 1] > 127 ? 2 : d[i * 4] > 127 ? 1 : 0;
    g.fillStyle = '#2c5a63';
    g.fillRect(this.x0, this.z0, this.W, this.H);
    fill(w.side, '#12404b');
    fill(w.parks, '#1f6650');
    fill(w.bed, '#c9a15a');
    fill(
      B.map((b) => [b[6]]),
      '#071f27',
    );
    this.map = c;
  }
  at(x, z) {
    // 0 pavement, 1 road, 2 building
    const i = ((x - this.x0) * this.S) | 0,
      j = ((z - this.z0) * this.S) | 0;
    return i < 0 || j < 0 || i >= this.CW || x > this.x1 || z > this.z1 ? 0 : this.mask[j * this.CW + i] || 0;
  }
  _put(m, x, z, v) {
    const k = x * 4096 + z;
    m.has(k) ? m.get(k).push(v) : m.set(k, [v]);
  }
  wall(ax, az, bx, bz, top) {
    const s = { ax, az, bx, bz, top },
      C = 8;
    for (let i = Math.floor(Math.min(ax, bx) / C); i <= Math.floor(Math.max(ax, bx) / C); i++)
      for (let j = Math.floor(Math.min(az, bz) / C); j <= Math.floor(Math.max(az, bz) / C); j++)
        this._put(this.seg, i, j, s);
  }
  circle(x, z, r) {
    this._put(this.cir, Math.floor(x / 8), Math.floor(z / 8), { x, z, r });
  }
  collide(p, r) {
    p.x = Math.max(this.x0 + 3, Math.min(this.x1 - 3, p.x));
    p.z = Math.max(this.z0 + 3, Math.min(this.z1 - 3, p.z));
    const ci = Math.floor(p.x / 8),
      cj = Math.floor(p.z / 8);
    for (let it = 0; it < 3; it++)
      for (let i = ci - 1; i <= ci + 1; i++)
        for (let j = cj - 1; j <= cj + 1; j++) {
          const k = i * 4096 + j;
          for (const s of this.seg.get(k) || []) {
            if (p.y > Math.min(1, s.top ?? 99) && p.y > (s.top ?? 99) - 1) continue; // the player flies above it or stands on the roof
            const dx = s.bx - s.ax,
              dz = s.bz - s.az;
            const t = Math.max(0, Math.min(1, ((p.x - s.ax) * dx + (p.z - s.az) * dz) / (dx * dx + dz * dz || 1)));
            push(p, s.ax + dx * t, s.az + dz * t, r);
          }
          if (p.y < 5) for (const c of this.cir.get(k) || []) push(p, c.x, c.z, r + c.r);
        }
  }
  // height of the ground under a point; a hill replaces it. y: where the feet are, for passages under houses
  ground(x, z, y) {
    return 0;
  }
  // roof under or over a point: { top: walking height, id }, or null outside of houses
  roofs(B) {
    this.rf = new Map();
    for (const b of B) {
      const r = b[6],
        xs = r.filter((_, i) => i % 2 === 0),
        zs = r.filter((_, i) => i % 2),
        o = { r, top: b[0] === 4869 ? 16 : b[4] / 10 - 0.9, id: b[0] };
      for (let i = Math.floor(Math.min(...xs) / 160); i <= Math.floor(Math.max(...xs) / 160); i++)
        for (let j = Math.floor(Math.min(...zs) / 160); j <= Math.floor(Math.max(...zs) / 160); j++)
          this._put(this.rf, i, j, o);
    }
  }
  roof(x, z) {
    let b = null;
    for (const o of this.rf.get(Math.floor(x / 16) * 4096 + Math.floor(z / 16)) || [])
      if ((!b || o.top > b.top) && inside(o.r, x * 10, z * 10)) b = o;
    for (const d of this.decks || [])
      if (Math.hypot(x - d.x, z - d.z) < d.r) b = { top: d.y, id: 'deck', deck: d, below: b };
    return b;
  }
  // solid volumes for the camera only: a box turned by ry around (x, z), or a round trunk when hz is 0
  block(x, z, ry, hx, hz, y0, y1) {
    const o = { x, z, s: Math.sin(ry), c: Math.cos(ry), hx, hz, y0, y1 },
      C = 8,
      r = hz ? Math.hypot(hx, hz) : hx,
      m = hz ? this.box : this.trunk;
    for (let i = Math.floor((x - r) / C); i <= Math.floor((x + r) / C); i++)
      for (let j = Math.floor((z - r) / C); j <= Math.floor((z + r) / C); j++) this._put(m, i, j, o);
  }
  // the bounding box of a part of a modelled house, placed by F; thin bars and flat ornaments on the wall do not count
  part(g, F) {
    g.computeBoundingBox();
    const b = g.boundingBox,
      X = b.max.x - b.min.x,
      Y = b.max.y - b.min.y,
      Z = b.max.z - b.min.z,
      d = [X, Y, Z].sort((p, q) => p - q);
    if (d[1] < 0.3 || (b.max.z < 0.3 && b.min.z > -0.7 && !(X > 6 && Y > 3)) || b.min.y > 14) return;
    const e = F.elements,
      x = (b.min.x + b.max.x) / 2,
      z = (b.min.z + b.max.z) / 2;
    this.block(
      e[0] * x + e[8] * z + e[12],
      e[2] * x + e[10] * z + e[14],
      Math.atan2(e[8], e[10]),
      X / 2,
      Z / 2,
      b.min.y + e[13],
      b.max.y + e[13],
    );
    // boxes that stand on the ground stop the player as well
    if (g.type === 'BoxGeometry' && b.min.y < 1.2 && b.max.y > 0.8) {
      const c = [
        [b.min.x, b.min.z],
        [b.max.x, b.min.z],
        [b.max.x, b.max.z],
        [b.min.x, b.max.z],
      ].map(([p, q]) => [e[0] * p + e[8] * q + e[12], e[2] * p + e[10] * q + e[14]]);
      c.forEach((p, i) => this.wall(...p, ...c[(i + 1) % 4], b.max.y + e[13]));
    }
  }
  _cells(a, b, m, f) {
    const seen = new Set(),
      n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z)) + 1;
    for (let q = 0; q <= n; q++) {
      const k = Math.floor((a.x + ((b.x - a.x) * q) / n) / 8) * 4096 + Math.floor((a.z + ((b.z - a.z) * q) / n) / 8);
      if (seen.has(k)) continue;
      seen.add(k);
      (m.get(k) || []).forEach(f);
    }
  }
  // share of the way from a to b that a camera with a body of radius M can travel before it meets a wall or a balcony
  clear(a, b) {
    let best = 1;
    const rx = b.x - a.x,
      rz = b.z - a.z,
      ry = b.y - a.y;
    this._cells(a, b, this.seg, (s) => {
      const sx = s.bx - s.ax,
        sz = s.bz - s.az,
        L = Math.hypot(sx, sz);
      if (L < 0.02) return;
      const da = ((a.x - s.ax) * sz - (a.z - s.az) * sx) / L,
        db = ((b.x - s.ax) * sz - (b.z - s.az) * sx) / L,
        g = da < 0 ? -1 : 1,
        m = Math.min(M, Math.abs(da) * 0.9);
      if (db * g >= m) return;
      const t = (da * g - m) / (da * g - db * g);
      if (!(t >= 0 && t < best)) return;
      const u = ((a.x + rx * t - s.ax) * sx + (a.z + rz * t - s.az) * sz) / L;
      if (u > -m && u < L + m && a.y + ry * t < s.top + M) best = t;
    });
    this._cells(a, b, this.box, (o) => {
      best = Math.min(best, hit(o, a, b));
    });
    return best;
  }
  // the same for trunks and for things that move: cars and trams, given as boxes
  soft(a, b, movers) {
    let best = 1;
    for (const o of movers)
      if (Math.abs(o.x - a.x) < 12 && Math.abs(o.z - a.z) < 12) best = Math.min(best, hit(o, a, b));
    this._cells(a, b, this.trunk, (o) => {
      const X = a.x - o.x,
        Z = a.z - o.z,
        rx = b.x - a.x,
        rz = b.z - a.z,
        d = Math.hypot(X, Z);
      if (d <= o.hx) return;
      const r = Math.min(o.hx + M, d - 0.01),
        A = rx * rx + rz * rz,
        B = X * rx + Z * rz,
        q = B * B - A * (X * X + Z * Z - r * r);
      if (B >= 0 || q <= 0 || A < 1e-6) return;
      const t = (-B - Math.sqrt(q)) / A;
      if (o.hx < 0.4 && t * Math.sqrt(A) < Math.sqrt(A) - o.hx * 2 - 0.9) return; // a thin trunk well in front of the camera is no obstacle
      if (t >= 0 && t < best && a.y + (b.y - a.y) * t < o.y1) best = t;
    });
    return best;
  }
}
const M = 0.26; // reach of the near plane's corners from the eye
function hit(o, a, b) {
  const l = (p) => {
      const x = p.x - o.x,
        z = p.z - o.z;
      return [x * o.c - z * o.s, p.y, x * o.s + z * o.c];
    },
    p = l(a),
    q = l(b),
    lo = [-o.hx, o.y0, -o.hz],
    hi = [o.hx, o.y1, o.hz];
  const run = (m) => {
    let t0 = -1e9,
      t1 = 1e9;
    for (let i = 0; i < 3; i++) {
      const d = q[i] - p[i],
        A = lo[i] - m - p[i],
        B = hi[i] + m - p[i];
      if (Math.abs(d) < 1e-9) {
        if (A > 0 || B < 0) return 2;
        continue;
      }
      t0 = Math.max(t0, Math.min(A / d, B / d));
      t1 = Math.min(t1, Math.max(A / d, B / d));
    }
    return t0 > t1 || t1 < 0 ? 2 : t0;
  };
  let t = run(M);
  if (t < 0) {
    t = run(0);
    if (t < 0) return 1;
  }
  return Math.min(1, t); // whoever already stands inside is not held
}
function push(p, x, z, r) {
  const dx = p.x - x,
    dz = p.z - z,
    d = Math.hypot(dx, dz);
  if (d < r && d > 1e-5) {
    p.x = x + (dx / d) * r;
    p.z = z + (dz / d) * r;
  }
}

/* ---------- ground ---------- */
const v2 = (r) => {
  const a = [];
  for (let i = 0; i < r.length; i += 2) a.push(new THREE.Vector2(r[i] / 10, r[i + 1] / 10));
  return a;
};
export function flatGeo(ps, y) {
  const pos = [],
    idx = [],
    uv = [];
  for (const p of ps) {
    const o = v2(p[0]),
      h = p.slice(1).map(v2),
      base = pos.length / 3;
    for (const v of [o, ...h].flat()) {
      pos.push(v.x, y, v.y);
      uv.push(v.x, v.y);
    }
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(o, h)) {
      const A = base + a,
        B = base + b,
        C = base + c;
      const s =
        (pos[B * 3] - pos[A * 3]) * (pos[C * 3 + 2] - pos[A * 3 + 2]) -
        (pos[B * 3 + 2] - pos[A * 3 + 2]) * (pos[C * 3] - pos[A * 3]);
      s > 0 ? idx.push(A, C, B) : idx.push(A, B, C);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute(
    'normal',
    new THREE.Float32BufferAttribute(
      pos.map((_, i) => (i % 3 === 1 ? 1 : 0)),
      3,
    ),
  );
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}
const noise = (g, w, h, n, a, cols) => {
  for (let i = 0; i < n; i++) {
    g.globalAlpha = a * R();
    g.fillStyle = pick(cols);
    const s = 1 + R() * 2.5;
    g.fillRect(R() * w, R() * h, s, s);
  }
  g.globalAlpha = 1;
};
function ground(scene, w, G) {
  // worn paving modelled in Blender (build/blender/pave.py), 4 x 4 metres
  // scanned surfaces (Poly Haven, CC0); rep: how many times the tile fits into a metre
  const scan = (n, rep, o) => {
    const t = (k, col) => {
      const x = load(`img/pbr/${n}${k}.webp`);
      x.colorSpace = col ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      x.wrapS = x.wrapT = THREE.RepeatWrapping;
      x.repeat.set(rep, rep);
      x.anisotropy = 8;
      return x;
    };
    return { map: t('', true), normalMap: t('_n'), roughnessMap: t('_r'), roughness: 1, ...o };
  };
  const PAVE = scan('pave', 0.5, { normalScale: new THREE.Vector2(1, 1) }),
    ROAD = scan('road', 0.3, { normalScale: new THREE.Vector2(0.9, 0.9) });

  const sand = canvasTex(
    256,
    256,
    (g, W, H) => {
      g.fillStyle = '#dcbf9d';
      g.fillRect(0, 0, W, H);
      noise(g, W, H, 5000, 0.3, ['#fff1d8', '#a37f5f']);
    },
    true,
  );
  sand.repeat.set(0.3, 0.3);
  const grass = canvasTex(
    256,
    256,
    (g, W, H) => {
      g.fillStyle = '#7fae5e';
      g.fillRect(0, 0, W, H);
      noise(g, W, H, 9000, 0.5, ['#a6cf74', '#5d8f4e', '#c4dc86']);
    },
    true,
  );
  grass.repeat.set(0.35, 0.35);
  // worn patches and stains, in metres, so that no tile repeats visibly; night brings a damp sheen
  const WEAR = {
    key: 'ground',
    uniforms: AIR,
    fHead:
      AIRF +
      'float gh(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); } float gv(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(gh(i),gh(i+vec2(1,0)),f.x),mix(gh(i+vec2(0,1)),gh(i+vec2(1,1)),f.x),f.y); } float gW;',
    color:
      'vec2 gp=(cameraPosition+vFogW).xz; gW=gv(gp*.13)*.5+gv(gp*.47+9.)*.3+gv(gp*1.9)*.2; diffuseColor.rgb*=.86+.26*gW; diffuseColor.rgb*=1.-.12*smoothstep(.72,.8,gv(gp*.9+31.))*smoothstep(.5,.7,gv(gp*.21+4.)); { vec3 ap=cameraPosition+vFogW; vec2 au=(ap.xz-uAirB.xy)*uAirB.zw; float inA=step(0.,au.x)*step(0.,au.y)*step(au.x,1.)*step(au.y,1.), ad=length(vFogW); diffuseColor.rgb=mix(diffuseColor.rgb,airAt(ap)*1.05,inA*smoothstep(55.,130.,ad)*smoothstep(3.,14.,cameraPosition.y)); }',
    rough: 'roughnessFactor=clamp(roughnessFactor*mix(1.1,.62,smoothstep(.42,.68,gW))-.1*uNight,.16,1.);',
  };
  const lay = (ps, y, p, n, key = 'ground') => {
    const m = new THREE.Mesh(
      flatGeo(ps, y),
      std({ polygonOffset: true, polygonOffsetFactor: -n, polygonOffsetUnits: -n * 2, ...p }, { ...WEAR, key }),
    );
    m.receiveShadow = true;
    scene.add(m);
  };
  const pl = new THREE.Mesh(
    new THREE.PlaneGeometry(9000, 9000, 24, 24).rotateX(-Math.PI / 2),
    std({ color: '#8f8a86' }),
  );
  pl.position.y = -0.5;
  scene.add(pl);
  const a = w.area,
    cel = [];
  for (let i = 0; i < 12; i++)
    for (let j = 0; j < 12; j++) {
      const X = (k) => a[0] + ((a[2] - a[0]) * k) / 12,
        Z = (k) => a[1] + ((a[3] - a[1]) * k) / 12;
      cel.push([[X(i), Z(j), X(i + 1), Z(j), X(i + 1), Z(j + 1), X(i), Z(j + 1)]]);
    } // small cells: one huge quad loses depth precision
  lay(cel, 0, { ...ROAD, envMapIntensity: 0.6 }, 0, 'ground-asphalt');
  lay(w.side, KERB, { ...PAVE }, 1, 'ground-tile');
  lay(w.walk, KERB + 0.012, { ...PAVE, color: '#e8dcc8' }, 2, 'ground-walk');
  lay(w.parks, KERB + 0.02, { map: grass }, 3);
  lay(w.bed, 0.012, { ...PAVE, color: '#8d8b8a' }, 2);
  lay(w.plat, KERB + 0.05, { ...PAVE, color: '#ffe9cf' }, 4);
  // tracks, after the photographs of the boulevard: a pale concrete lane between dark paving, two grooves, polished steel in them.
  // The steel is ours at night: it keeps a little lamplight, and glints run along it
  const rp = [],
    ru = [],
    ri = [],
    TW = 1.42;
  for (const l of w.tram) {
    let s = 0;
    const N = l.length / 2,
      P = (k) => [l[k * 2] / 10, l[k * 2 + 1] / 10];
    if (N < 2) continue;
    for (let i = 0; i < N; i++) {
      const p = P(i),
        a = P(Math.max(0, i - 1)),
        c = P(Math.min(N - 1, i + 1)),
        u = (q, r) => {
          const L = Math.hypot(r[0] - q[0], r[1] - q[1]) || 1;
          return [(r[0] - q[0]) / L, (r[1] - q[1]) / L];
        },
        d0 = i ? u(a, p) : u(p, c),
        d1 = i < N - 1 ? u(p, c) : d0;
      let tx = d0[0] + d1[0],
        tz = d0[1] + d1[1];
      const L = Math.hypot(tx, tz) || 1;
      tx /= L;
      tz /= L;
      const k = TW / Math.max(0.6, tx * d0[0] + tz * d0[1]);
      if (i) s += Math.hypot(p[0] - a[0], p[1] - a[1]); // corners are mitred
      const n = rp.length / 3;
      rp.push(p[0] - tz * -k, 0.03, p[1] + tx * -k, p[0] - tz * k, 0.03, p[1] + tx * k);
      ru.push(-TW, s, TW, s);
      if (i) ri.push(n - 2, n, n - 1, n - 1, n, n + 1);
    }
  }
  const rg = new THREE.BufferGeometry();
  rg.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3));
  rg.setAttribute('uv', new THREE.Float32BufferAttribute(ru, 2));
  rg.setAttribute(
    'normal',
    new THREE.Float32BufferAttribute(
      rp.map((_, i) => (i % 3 === 1 ? 1 : 0)),
      3,
    ),
  );
  rg.setIndex(ri);
  const tm = new THREE.Mesh(
    rg,
    std(
      {
        color: '#ffffff',
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -5,
        polygonOffsetUnits: -10,
      },
      {
        key: 'track',
        vHead: 'varying vec2 vR;',
        vMain: 'vR=uv;',
        fHead:
          'varying vec2 vR; float gR; float th(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); } float tn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(th(i),th(i+vec2(1,0)),f.x),mix(th(i+vec2(0,1)),th(i+vec2(1,1)),f.x),f.y); } float band(float d,float w){ float a=max(fwidth(d),1e-4); return clamp((w-abs(d))/a+.5,0.,1.)*min(1.,2.*w/a+.35); }',
        color: `{ vec2 r=vR; float ax=abs(r.x), wear=tn(r*vec2(1.3,.35))*.5+tn(r*vec2(5.,4.))*.3+tn(r*vec2(24.,20.))*.2; vec3 c=vec3(.52,.485,.43)*(.72+.5*wear); c*=1.-.45*band(fract(r.y/4.+.5)*4.-2.,.016); // slab joints
      c=mix(c,vec3(.62,.57,.48)*(.8+.3*wear),band(ax-1.3,.1)); c*=1.-.3*smoothstep(.34,.0,abs(ax-.7175))*(.6+.6*wear); // pale kerb stones, brake dust beside the rails
      float gr=band(ax-.7,.105); gR=band(ax-.7275,.04); c=mix(c,vec3(.012,.012,.014),gr); c=mix(c,vec3(.62,.64,.67),gR); diffuseColor.rgb=c; }`,
        rough: 'roughnessFactor=mix(.88,.2,gR);',
        emissive:
          'float rn=max(0.,sin(vR.y*.11-uTime*1.5+sign(vR.x)*.4)); rn*=rn; rn*=rn; rn*=rn; rn*=rn; vec3 rr=reflect(normalize(vFogW),vec3(0.,1.,0.)); totalEmissiveRadiance+=gR*(skyAt(rr)*(.35+.5*uNight)+uNight*(vec3(.17,.15,.12)+vec3(1.6,.85,.3)*rn));',
      },
    ),
  );
  tm.receiveShadow = true;
  scene.add(tm);
  // the cycle path of the boulevard: dark asphalt, a pale stone edge towards the walk, short white dashes; planted earth beside it
  lay(w.cycle, KERB + 0.055, { ...ROAD, color: '#b9b2b0' }, 6, 'ground-cycle');
  if (w.curb) lay(w.curb, KERB + 0.06, { ...PAVE, color: '#fff0cf' }, 7);
  if (w.beds) lay(w.beds, KERB + 0.064, { ...ROAD, color: '#e2935a', envMapIntensity: 0.3 }, 8, 'ground-bed');
  if (w.dash)
    lay(
      w.dash.map(([x, z, r]) => {
        const dx = Math.sin(r) * 7,
          dz = Math.cos(r) * 7,
          nx = Math.cos(r) * 0.6,
          nz = -Math.sin(r) * 0.6;
        return [
          [x - dx - nx, z - dz - nz, x + dx - nx, z + dz - nz, x + dx + nx, z + dz + nz, x - dx + nx, z - dz + nz],
        ];
      }),
      KERB + 0.062,
      { color: '#f4ece6', roughness: 0.6 },
      9,
      'ground-paint',
    );
  // kerbs
  const pos = [],
    idx = [];
  for (const p of w.side)
    for (const r of p)
      for (let i = 0; i < r.length; i += 2) {
        const k = (i + 2) % r.length,
          n = pos.length / 3,
          x = r[i] / 10,
          z = r[i + 1] / 10,
          X = r[k] / 10,
          Z = r[k + 1] / 10;
        pos.push(x, 0, z, X, 0, Z, X, KERB, Z, x, KERB, z);
        idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
      }
  const k = new THREE.BufferGeometry();
  k.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  k.setIndex(idx);
  k.computeVertexNormals();
  scene.add(new THREE.Mesh(k, std({ color: '#d8cbc4', side: THREE.DoubleSide }, { key: 'kerb' })));
  // painted markings
  const q = [];
  const quad = (x, z, dx, dz, l, b) =>
    q.push(
      [
        x - dx * l - -dz * b,
        z - dz * l - dx * b,
        x + dx * l - -dz * b,
        z + dz * l - dx * b,
        x + dx * l + -dz * b,
        z + dz * l + dx * b,
        x - dx * l + -dz * b,
        z - dz * l + dx * b,
      ].map((v) => v * 10),
    );
  for (const [x, z, th, wd] of w.cross) {
    const dx = Math.cos(th),
      dz = Math.sin(th),
      n = Math.round(wd / 10);
    for (let i = 0; i < n; i++) {
      const o = (i - (n - 1) / 2) * (wd / 10 / n);
      quad(x / 10 - dz * o, z / 10 + dx * o, dx, dz, 1.5, 0.25);
    }
  }
  for (const e of w.edges) if (!e[2]) along(e[4], 6, (x, z, dx, dz) => quad(x, z, dx, dz, 1, 0.07));
  lay(
    q.map((p) => [p]).filter((p) => G.at((p[0][0] + p[0][4]) / 20, (p[0][1] + p[0][5]) / 20) === 1),
    0.012,
    { color: '#f4ece6', roughness: 0.6 },
    3,
    'ground-paint',
  );
}
export function along(line, step, f, off = step / 2) {
  let d = off;
  for (let i = 0; i + 3 < line.length; i += 2) {
    const x = line[i] / 10,
      z = line[i + 1] / 10,
      X = line[i + 2] / 10 - x,
      Z = line[i + 3] / 10 - z,
      L = Math.hypot(X, Z) || 1e-6;
    while (d < L) {
      f(x + (X / L) * d, z + (Z / L) * d, X / L, Z / L);
      d += step;
    }
    d -= L;
  }
}

/* ---------- buildings ---------- */
const PAL = [
  ['#dcc7a4', '#e6d8bd', '#cdb692', '#d8bfa6', '#e4c4a6', '#ebe3d2', '#c9b79c', '#d9d2c4'],
  ['#ebe4d6', '#f0ebe0', '#ddd3c1', '#e3d8c6', '#dcd9d2', '#d6c8ae'],
  ['#dcd3c6', '#cfc6ba', '#ddd2bf', '#c8c3bc'],
  ['#d8cbb8', '#cdc1b1', '#e0d8cc', '#c4beb6'],
  ['#8fa6c4', '#9bb7c9', '#a49cc4'],
];
export const facade = () =>
  std(
    { vertexColors: true, roughness: 0.9 },
    {
      key: 'facade',
      uniforms: SHOPS,
      vHead:
        'attribute vec4 aW; attribute vec2 aS; flat varying vec4 vW; flat varying vec2 vS; varying vec2 vF; varying vec3 gN;',
      vMain: 'vW=aW; vS=aS; vF=uv; gN=normal;',
      fHead: `uniform sampler2D uCast; uniform vec2 uCastN; flat varying vec4 vW; flat varying vec2 vS; varying vec2 vF; varying vec3 gN; float gGlass, gLit, gSun; vec3 gWarm, gIn, gShop;
    ${SHOP_GLSL}
    float hh(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
    float bx(float a,float b,float x,float w){ return smoothstep(a-w,a+w,x)-smoothstep(b-w,b+w,x); }
    float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y); }
    float open4(vec2 p,float x0,float x1,float y0,float y1,vec2 fw,float st){ float w=bx(x0,x1,p.x,fw.x)*bx(y0,y1,p.y,fw.y); if(st<.5){ float R=(x1-x0)*.5, ar=y1-R; if(p.y>ar) w*=1.-smoothstep(R-fw.x,R+fw.x,length(vec2(p.x-(x0+x1)*.5,p.y-ar))); } return w; }
    // a box room behind the wall, found by ray against its six sides; kind 1 is a shop with shelves
    vec3 room(vec3 o,vec3 d,float w,float h,float D,float s,vec3 warm,float kind){ float tx=((d.x>0.?w:0.)-o.x)/(d.x>0.?max(d.x,1e-3):min(d.x,-1e-3)), ty=((d.y>0.?h:0.)-o.y)/(d.y>0.?max(d.y,1e-3):min(d.y,-1e-3)), tz=D/d.z, t=min(tx,min(ty,tz)); vec3 p=o+d*t; vec3 c; float fall=1.-.45*p.z/D;
      if(t==ty){ if(d.y>0.){ c=vec3(.75)+2.2*bx(w*.5-.35,w*.5+.35,p.x,.05)*bx(.5,D-.6,p.z,.1)*step(.4,fract(p.z*.6)); } else c=vec3(.3,.22,.18)*(.8+.3*step(.5,fract(p.x*1.6))); }
      else { vec2 e=t==tz?p.xy:vec2(p.z+7.,p.y); c=mix(vec3(.62,.55,.5),mix(vec3(.75,.5,.45),vec3(.45,.6,.62),fract(s*11.)),.55); if(kind>.5){ vec2 id,f; float hgt; float ty=floor(fract(s*7.3)*5.); vec2 cell=ty<1.?vec2(6.5,2.4):ty<2.?vec2(2.2,1.1):ty<3.?vec2(5.,.9):ty<4.?vec2(3.,1.9):vec2(.7,.6); id=floor(e*cell); f=fract(e*cell); hgt=ty>1.5&&ty<2.5?.82:.35+.55*hh(id+s*13.); vec3 gd=mix(vec3(.62,.5,.4),.5+.42*cos(6.283*(hh(id+s*3.)+vec3(0.,.25,.5))),.26)*(.6+.55*hh(id*3.1+s)); c=mix(c*.5,gd,step(f.y,hgt)*step(.08,f.x)*step(p.y,h*.72)); c*=1.-.6*bx(.93,1.,f.y,.03); } else { c*=1.-.5*bx(w*.3,w*.55,e.x,.02)*bx(h*.4,h*.68,e.y,.02); } }
      float lamp=1./(1.+.16*dot(p-vec3(w*.5,h-.3,D*.45),p-vec3(w*.5,h-.3,D*.45))); return c*warm*fall*(.3+1.15*lamp); }
    // who lives there: flat figures standing a step behind the pane, so they slide against the room when you walk past
    float cap(vec2 p,vec2 a,vec2 b,float r){ vec2 d=b-a; return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.))-r; }
    void lay(inout vec4 c,vec3 k,float d,float w){ float m=1.-smoothstep(-w,w,d); c=vec4(mix(c.rgb,k,m),max(c.a,m)); }
    // p: metres from the feet. The picture holds one person per row, 1.245 x 2.25 m, in small steps of a movement
    void folk(inout vec4 c,vec2 p,float s,float t,float w){ float sg=fract(s*3.1)>.5?1.:-1.; p.x*=sg; if(uCastN.x<1.||abs(p.x)>.6||p.y>2.22||p.y<.02) return; float k=floor(fract(s*7.77)*uCastN.y*.999), a=t*6.5+s*31., F=uCastN.x-1., f=abs(mod(a,2.*F)-F), f0=min(floor(f),F-1.); vec2 q=vec2(p.x/1.245+.5,1.-(k+1.-p.y/2.25)/uCastN.y); float lod=log2(max(w*85.,1.));
      vec4 m=mix(textureLod(uCast,vec2((f0+q.x)/uCastN.x,q.y),lod),textureLod(uCast,vec2((f0+1.+q.x)/uCastN.x,q.y),lod),f-f0); float al=smoothstep(.25,.7,m.a); c=vec4(mix(c.rgb,m.rgb/max(m.a,.05),al),max(c.a,al)); }
    vec3 life(vec3 bg,vec2 o,vec3 d,float w,float y0,float s,vec3 warm,float shop,float aa){ float t=uTime, h=fract(s*53.7), px=aa*1.3+.004; vec4 c=vec4(0.); vec2 p=o+d.xy*1.25; float x=w*.5+w*.22*(fract(s*40.)-.5)+.06*sin(t*.5+s*40.);
      if(shop>.5){ folk(c,p-vec2(w*.5+.5*(fract(s*9.)-.5)+.05*sin(t*.4+s*9.),0.),s,t,aa); }
      else if(h<.26) folk(c,p-vec2(x,0.),s,t,aa);
      else if(h<.38){ float a=t*1.5+s*9., q=.21*cos(a); folk(c,p-vec2(w*.5-.08-q,.035*abs(sin(a*2.))),s+.37,t,aa); folk(c,p-vec2(w*.5+.08+q,.035*abs(cos(a*2.))),s,t,aa); }
      else if(h<.5){ vec2 q=o+d.xy*.8-vec2(w*.5,y0+.62+.04*sin(t*1.4+s*9.)); float f=fract(t*.12+s), po=smoothstep(.2,.32,f)*(1.-smoothstep(.62,.74,f)), a=-.7*po, ca=cos(a), sa=sin(a); vec2 k=vec2(ca*q.x+sa*q.y,-sa*q.x+ca*q.y); vec3 m=.35+.3*cos(6.283*(fract(s*9.)+vec3(0.,.3,.6))); lay(c,m,min(min(length(k*vec2(.9,1.1))-.12,length(k-vec2(0.,.14))-.022),min(cap(k,vec2(.08,-.02),vec2(.2,.09),.018),abs(length(k-vec2(-.13,.01))-.06)-.012)),px); vec2 cu=q-vec2(.27,-.42); if(po>.6) lay(c,vec3(.8,.42,.15),max(abs(q.x-.2)-.008,abs(q.y+.18)-.2),px); lay(c,vec3(.95,.9,.8),min(max(abs(cu.x+.05)-.06,abs(cu.y)-.05),abs(length(cu-vec2(.02,0.))-.03)-.009),px); }
      else if(h<.66){ vec2 q=o+d.xy*.14-vec2(w*.5+.35*(fract(s*7.)-.5),y0); vec3 k=mix(vec3(.05,.045,.06),vec3(.62,.36,.16),step(.55,fract(s*19.))); float tl=sin(t*1.3+s*9.); lay(c,k,min(length((q-vec2(0.,.13))*vec2(1.25,.85))-.12,length(q-vec2(.05,.31))-.075),px); lay(c,k,min(max(abs(q.x-.01)*1.6+(q.y-.4),.33-q.y),max(abs(q.x-.095)*1.6+(q.y-.4),.33-q.y)),px); lay(c,k,min(cap(q,vec2(-.1,.04),vec2(-.24,.08+.03*tl),.02),cap(q,vec2(-.24,.08+.03*tl),vec2(-.27+.05*tl,.24),.018)),px); float bl=step(.06,fract(t*.23+s)); lay(c,vec3(1.6,1.9,.5)*2.,min(length((q-vec2(.025,.32))*vec2(1.,mix(6.,1.,bl)))-.011,length((q-vec2(.08,.32))*vec2(1.,mix(6.,1.,bl)))-.011),px); }
      else if(h<.76) for(float i=0.;i<3.;i++){ float a=t*.9+i*2.094+s*9.; vec2 q=p-vec2(w*.5+w*.28*cos(a),1.75+.22*sin(a*2.)+i*.05); float fl=.09*sin(t*7.+i*2.); vec3 k=.4+.35*cos(6.283*(i*.33+s+vec3(0.,.33,.67))); lay(c,k,cap(vec2(abs(q.x),q.y),vec2(0.),vec2(.13,.04+fl),.018),px); lay(c,vec3(.95,.88,.72),cap(vec2(abs(q.x),q.y-.022),vec2(0.),vec2(.115,.04+fl),.012),px); }
      else if(h<.9) folk(c,o+d.xy*.5-vec2(x,0.),s,t,aa);
      else { folk(c,p-vec2(w*.5-.35,0.),s,t,aa); vec2 q=o+d.xy*.9-vec2(w*.5+.2,y0+.12); vec3 k=fract(s*31.)>.5?vec3(.3,1.5,.5):vec3(1.1,.4,1.6); lay(c,vec3(.06,.05,.06),max(length(q*vec2(.85,1.))-.2,q.y-.12),px); lay(c,k,length((q-vec2(0.,.12))*vec2(1.,5.))-.17,px); for(float i=0.;i<4.;i++){ float u=fract(t*.4+i*.25+s); lay(c,k*1.3,length(q-vec2(.1*sin(i*2.4+u*3.),.14+u*.75))-.035*(1.-u),px); } bg+=k*.25*(.8+.2*sin(t*5.)); }
      return mix(bg,c.rgb*(.25+warm*.8),c.a); }`,
      // vW: wall length, height, floor height, seed; vS: style, shopfront
      color: `{ gShop=vec3(0.); gGlass=0.; gLit=0.; gWarm=vec3(1.); gIn=vec3(0.); gSun=1.;
    float L=vW.x,H=vW.y,fh=vW.z,sd=vW.w,st=vS.x,u=vF.x,y=vF.y;
    vec2 fw=max(fwidth(vF),vec2(.004)); vec3 wall=diffuseColor.rgb*(1.-.38*uNight*uNight);
    // the view ray in wall space: along the wall, up, into the wall
    vec3 N=normalize(gN), T=vec3(-N.z,0.,N.x); float vd=max(-dot(vFogW,N),.001), dist=length(vFogW); vec3 ray=vec3(dot(vFogW,T),vFogW.y,vd)/vd, sn=vec3(dot(uSunDir,T),uSunDir.y,max(dot(uSunDir,N),.001)); vec2 sv=sn.xy/sn.z;
    float near=1.-smoothstep(45.,90.,dist);
    // plaster: large soft patches, rain streaks from the top, dirt at the foot
    float pl=vn(vF*vec2(.35,.5)+sd*40.)*.6+vn(vF*vec2(1.7,2.1)+sd*9.)*.25+vn(vF*7.)*.15; wall*=.84+.26*pl;
    float drip=vn(vec2(u*2.6+sd*50.,y*.16)); wall*=1.-.24*smoothstep(.52,.85,drip)*smoothstep(H-6.,H-.6,y); wall*=mix(vec3(.62,.58,.6),vec3(1.),smoothstep(-.1,1.1+.5*pl,y)); wall*=1.-.3*bx(H-.16,H+.1,y,fw.y); wall*=1.+.1*bx(H-.95,H-.8,y,fw.y);
    float top=H-.9, fl=floor(y/fh), fy=y-fl*fh, inF=step(y,top);
    float bw=st<.5?2.6:st<1.5?3.7:st<2.5?3.1:st<3.5?3.4:1.6;
    float n=max(1.,floor(L/bw)); bw=L/n; float bi=floor(u/bw), b=(u/bw-bi)*bw;
    float r=hh(vec2(bi+sd*17.,fl+sd*3.)), rc=hh(vec2(bi+sd*7.,2.)), rf=hh(vec2(fl,sd*31.));
    float x0,x1,y0,y1; float band=0., ar0=st>.1&&st<.5?0.:1., as=st<.5&&ar0>.5?0.:1., base=st<.5&&vS.y>.1&&vS.y<.5?1.:0.;
    if(st<.5){ x0=bw*.5-.5;x1=bw*.5+.5;y0=.7;y1=fh-.5; band=bx(-.14,.1,fy,fw.y); if(ar0<.5){ x0+=.02; x1-=.02; y0=.55; } if(base>.5&&fl<.5){ as=0.; x0=bw*.5-.86; x1=bw*.5+.86; y0=-1.; y1=min(fh-.35,3.); } }
    else if(st<1.5){ if(rc>.45){x0=.25;x1=bw-.25;y0=1.05;y1=2.35;} else if(rc>.18){x0=bw*.5-.8;x1=bw*.5+.8;y0=.95;y1=2.4;} else {x0=bw*.5-.35;x1=bw*.5+.35;y0=.3;y1=fh-.2;} band=bx(2.42,2.52,fy,fw.y)*.8; }
    else if(st<2.5){ x0=.4;x1=bw-.4;y0=.9;y1=2.35; }
    else if(st<3.5){ x0=.45;x1=bw-.45;y0=.5;y1=2.5; band=bx(-.1,.12,fy,fw.y)*.6; }
    else { x0=.05;x1=bw-.05;y0=.25;y1=fh-.05; }
    float big=max(fw.x/bw,fw.y/fh), det=1.-smoothstep(.22,.5,big);
    if(st>4.5){ inF=0.; if(st>4.9&&st<5.5&&y>3.6){ float gv1=fract((y-3.6)/1.15)*1.15; wall*=1.-.22*bx(0.,.05,gv1,fw.y)*(1.-smoothstep(.2,.5,fw.y)); wall*=1.+.08*bx(.05,.1,gv1,fw.y); } if(st>5.5){ float cr=fract(y/.9), jo=bx(-.02,.02,cr*.9,fw.y)+bx(-.015,.015,fract(u/1.7+step(.5,fract(y/1.8))*.5)*1.7,fw.x); float f=1.-smoothstep(.2,.5,fw.y); wall*=mix(1.,.9+.16*hh(vec2(floor(u/1.7+step(.5,fract(y/1.8))*.5),floor(y/.9))),f); wall*=1.-.3*clamp(jo,0.,1.)*f; } }
    float on1=inF*step(2.2,L), D=st>3.5?.05:st<.5?.3:.2;
    float win=open4(vec2(b,fy),x0,x1,y0,y1,fw,as)*on1;
    // recess: the pane sits D metres behind the wall, so its edges slide with the view and the lintel throws a real shadow
    vec2 q=vec2(b,fy)+clamp(ray.xy,-6.,6.)*D*near; float pane=mix(1.,open4(q,x0,x1,y0,y1,fw,as),near), rev=win*(1.-pane)*det;
    vec2 sp=q+sv*D; float shad=near*step(.02,dot(uSunDir,N))*(1.-open4(sp,x0,x1,y0,y1,fw+.03,as));
    if(base>.5&&fl<.5){ float c8=y/.42, ci=floor(c8), j8=1.-smoothstep(.2,.5,fw.y/.42); vec3 st8=mix(vec3(.80,.74,.64),vec3(.66,.52,.42),step(.5,fract(ci*.5))); wall=mix(vec3(.72,.64,.54),st8*(.9+.18*hh(vec2(floor(u/.8+ci*.5),ci))),j8)*(.8+.3*pl)*(1.-.35*bx(-.03,.03,(fract(c8))*.42,fw.y)*j8)*(1.-.38*uNight*uNight); }
    if(as<.5){ float ar=y1-(x1-x0)*.5; vec2 aq=vec2(b-(x0+x1)*.5,fy-ar); float rim=smoothstep(.2,.14,abs(length(vec2(aq.x,max(aq.y,0.)))-(x1-x0)*.5-.1))*step(y0-.05,fy)*on1; wall*=1.+.13*rim*det; float key=bx(-.13,.13,aq.x,fw.x)*bx((x1-x0)*.5,(x1-x0)*.5+.32,aq.y,fw.y)*on1; wall*=1.+.12*key; }
    // sills catch light, and dirt runs down below them
    float sill=bx(y0-.1,y0,fy,fw.y)*bx(x0-.08,x1+.08,b,fw.x)*on1*step(st,3.5)*det; wall*=1.+.2*sill; float und=bx(x0-.1,x1+.1,b,.08)*smoothstep(y0-1.2,y0-.1,fy)*step(fy,y0-.1)*on1*det; wall*=1.-und*(.07+.2*smoothstep(.45,.8,vn(vec2(u*7.,y*.7+sd*20.)))); 
    float avg=(x1-x0)*(y1-y0)/(bw*fh)*on1; win=mix(avg,win,det);
    wall=mix(wall,wall*.72,band*det*inF);
    vec2 g2=mix(vec2(b,fy),q,near); float mx=(x0+x1)*.5, mul=bx(-.03,.03,g2.x-mx,fw.x)+bx(-.05,.05,g2.x-x0,fw.x)+bx(-.05,.05,g2.x-x1,fw.x)+bx(-.045,.045,g2.y-y0,fw.y)+bx(-.045,.045,g2.y-y1,fw.y);
    vec3 gl=mix(vec3(.05,.06,.1),vec3(.1,.11,.17),r);
    float shut=step(.62,r)*(1.-step(3.5,st)); float sl=.72+.28*smoothstep(.1,.6,fract(g2.y*9.)); sl=mix(.88,sl,1.-smoothstep(.25,.6,fw.y*9.));
    vec3 sc=st<.5?(rf>.5?vec3(.80,.78,.72):sd>.6?vec3(.36,.24,.17):sd>.25?vec3(.62,.58,.50):vec3(.42,.47,.45)):mix(vec3(.74,.7,.63),vec3(.5,.56,.55),rf);
    float cover=shut*step(y1-(y1-y0)*(.35+.65*fract(r*7.3)),g2.y); if(st<.5) cover=step(.4,r)*step(.0,fract(r*7.3)-.12); if(base>.5&&fl<.5){ cover=1.; float ro=step(.5,rc); sc=mix(vec3(.33,.22,.15),vec3(.52,.52,.5),ro); sl=ro>.5?mix(.9,.75+.25*fract(g2.y*8.),1.-smoothstep(.2,.5,fw.y*8.)):mix(.85,.72+.28*smoothstep(.0,.12,fract(g2.x*5.)),1.-smoothstep(.2,.5,fw.x*5.)); }
    vec3 wc=mix(gl,sc*sl,cover*det); wc=mix(wc,st>3.5?vec3(.35,.38,.5):st<.5?sc*.8:vec3(.82,.79,.75),clamp(mul,0.,1.)*det*(1.-cover));
    // rail in front of the loggias on post-war blocks
    if(st>1.5&&st<3.5&&rc>.6){ float rail=bx(0.,1.,fy,fw.y)*bx(.2,bw-.2,b,fw.x)*step(.5,fl)*inF*det; wall=mix(wall,wall*.6+vec3(.1,.08,.12),rail*.55); win*=1.-rail; rev*=1.-rail; }
    float g=win*(1.-cover)*(1.-clamp(mul,0.,1.)*det); wc=mix(wc,wall*(q.y>y1?.42:q.y<y0?1.05:.7),clamp(rev/max(win,.01),0.,1.)); g*=1.-rev;
    float on=step(1.-(.13+.4*uNight),fract(r*13.7+rf*.3+.618*floor(uTime/47.+r*9.))); vec3 warm=mix(vec3(1.,.62,.28),mix(vec3(1.,.85,.6),vec3(1.,.4,.75),step(.93,fract(r*31.))),fract(r*5.));
    vec3 rm=near>.01&&on>.5?room(vec3(b,fy,0.),ray,bw,fh,3.6,r+sd,warm,0.):vec3(0.); if(near>.01&&on>.5&&det>.05&&win>.01) rm=life(rm,vec2(b,fy),ray,bw,y0,fract(r*3.31+sd*7.7),warm,0.,fw.x); rm=mix(warm*.5,rm,near); float cur=smoothstep(.55,.75,vn(vec2(b*9.,r*30.)))*.4+.6; float cu=step(.72,fract(r*3.7)); rm=mix(rm,warm*cur*.55,cu*step(abs(g2.x-mx),9.)*step(.35*fract(r*9.)*(x1-x0),abs(g2.x-mx)));
    gIn=rm*g*on*(.35+.65*det)*(.16+.95*uNight); gGlass=g; gSun=1.-shad*win*det;
    if(vS.y>.5&&y<3.5){ // shopfront: a lit room behind glass
      float sD=.22; vec2 qs=vec2(b,y)+clamp(ray.xy,-6.,6.)*sD*near; float fb=bx(.12,bw-.12,b,fw.x)*bx(.42,2.85,y,fw.y), fq=mix(1.,bx(.12,bw-.12,qs.x,fw.x)*bx(.42,2.85,qs.y,fw.y),near), k=mix(.7,fb,det); vec3 tr=mix(vec3(.13,.13,.13),wall*.8,step(.45,rc)); tr=mix(tr,vec3(.42,.41,.39),step(.8,rc)); tr*=.85+.3*pl;
      float open=step(${skin.plain ? '.14' : '.45'},fract(rc*17.3+.2*uNight)); warm=mix(vec3(1.,.72,.42),vec3(1.,.5,.62),step(.8,fract(rc*9.))); warm=mix(warm,vec3(.75,.93,1.),step(.86,fract(rc*23.)));
      vec2 bc=(cameraPosition+vFogW).xz+T.xz*(bw*.5-b); vec4 sg=shopAt(bc+N.xz*.6); float kn=sg.x<0.?floor(fract(rc*61.7)*24.99):sg.x; if(sg.x<0.) sg.yzw=vec3(bc,rc); else open=step(sg.x,100.);
      vec3 sr=vec3(0.); if(open>.5&&k>.01) gShop=shopView(kn,sg,bc,-T.xz,vec2(bw*.5-b,y),vec2(-ray.x,ray.y),bw-.24,3.,max(fw.x,fw.y),dist); if(false) sr=near>.01?room(vec3(b,y,0.),ray,bw,3.25,4.6,rc+sd,warm,1.):vec3(0.); if(near>.01&&open>.5&&det>.05) sr=life(sr,vec2(b,y),ray,bw,.42,fract(rc*5.3+sd),warm,1.,fw.x); sr=mix(warm*.42,sr,near);
      float gr=.72+.28*step(.35,fract(y*8.)); wall=tr; wc=mix(vec3(.05,.05,.08),mix(vec3(.5,.5,.49),vec3(.36,.4,.43),step(.6,fract(rc*31.)))*mix(.86,gr,det),1.-open); win=k; rev=k*(1.-fq)*det; wc=mix(wc,tr*(qs.y>2.85?.35:.75),clamp(rev/max(k,.01),0.,1.)); gGlass=k*fq*open; gIn=vec3(0.); gShop*=k*fq*open; gSun=1.-near*k*step(.02,dot(uSunDir,N))*(1.-bx(.12,bw-.12,qs.x+sv.x*sD,.05)*bx(.42,2.85,qs.y+sv.y*sD,.05)); 
      // fascia with a lit strip above each shop
      float fa=bx(2.95,3.42,y,fw.y); wall=mix(wall,tr*1.5+.03,fa); gIn+=warm*bx(2.93,2.98,y,fw.y)*open*(.25+1.1*uNight)*det; }
    diffuseColor.rgb=mix(wall,wc,win); }`,
      rough: 'roughnessFactor=mix(roughnessFactor,.08,gGlass);',
      light: 'cityL.x*=gSun;',
      // panes mirror the sky, and flash where they catch the sun
      emissive: `{ gIn*=mix(.2,1.25,smoothstep(.02,.4,lampAt((cameraPosition+vFogW).xz+gN.xz*5.))); vec3 v=normalize(vFogW), nn=normalize(gN+vec3(.012,.02,.012)*(vn(vF*1.3)-.5)), rr=reflect(v,nn); float fr=.07+.75*pow(max(0.,1.-max(-dot(v,nn),0.)),4.); vec3 sk=skyAt(rr)*mix(.35,1.,smoothstep(-.02,.2,rr.y)); sk+=uSunC*(pow(max(dot(rr,uSunDir),0.),260.)*16.+pow(max(dot(rr,uSunDir),0.),24.)*.7)*(1.-uNight*.9); gIn+=gShop*${skin.plain ? 'mix(1.05,1.3,uNight)' : 'mix(.5,1.3,smoothstep(.02,.4,lampAt((cameraPosition+vFogW).xz+gN.xz*5.)))'}; totalEmissiveRadiance+=gIn*(1.-fr)+sk*fr*gGlass*.8; }`,
    },
  );
export class Walls {
  constructor() {
    this.c = new Map();
  }
  chunk(x, z) {
    const k = Math.floor(x / 130) + ',' + Math.floor(z / 130);
    if (!this.c.has(k)) this.c.set(k, { p: [], n: [], uv: [], w: [], s: [], col: [], i: [] });
    return this.c.get(k);
  }
  quad(c, ax, az, bx, bz, y0, y1, H, fh, seed, st, shop, col, L0 = 0, L = 0) {
    const dx = bx - ax,
      dz = bz - az,
      l = Math.hypot(dx, dz);
    if (l < 0.05) return;
    L = L || l;
    const n = c.p.length / 3;
    c.p.push(ax, y0, az, bx, y0, bz, bx, y1, bz, ax, y1, az);
    for (let i = 0; i < 4; i++) {
      c.n.push(dz / l, 0, -dx / l);
      c.w.push(L, H, fh, seed);
      c.s.push(st, shop);
      c.col.push(col.r, col.g, col.b);
    }
    c.uv.push(L0, y0, L0 + l, y0, L0 + l, y1, L0, y1);
    c.i.push(n, n + 2, n + 1, n, n + 3, n + 2);
  }
  build(scene, mat) {
    for (const c of this.c.values()) {
      const g = new THREE.BufferGeometry(),
        f = (k, a, n) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, n));
      f('position', c.p, 3);
      f('normal', c.n, 3);
      f('uv', c.uv, 2);
      f('aW', c.w, 4);
      f('aS', c.s, 2);
      f('color', c.col, 3);
      g.setIndex(c.i);
      const m = new THREE.Mesh(g, mat);
      m.castShadow = m.receiveShadow = true;
      scene.add(m);
    }
  }
}
// Static copies of one shape, split into map cells so that far ones are skipped. list: [x,y,z,ry,sx,sy,sz,color?]
// They never move, so they live in a group whose places are not worked out again every frame; once everything has been
// prepared (pack), the group lists only what is near: the magical look has 13 000 of these, a few hundred of them in reach.
const cells = [],
  still = new THREE.Group(),
  kept = [];
still.updateMatrixWorld = () => {};
let packed = false;
export const pack = () => {
  packed = true;
  still.children = kept.filter((m) => m.visible);
};
export function inst(scene, geo, mat, list, cast = true, range = 0, track = false, size = 120) {
  if (!list.length) return null;
  const by = new Map();
  for (const l of list) {
    const k = range ? Math.floor(l[0] / size) + ',' + Math.floor(l[2] / size) : '';
    by.has(k) ? by.get(k).push(l) : by.set(k, [l]);
  }
  const o = new THREE.Object3D(),
    c = new THREE.Color(),
    out = [];
  for (const part of by.values()) {
    const m = new THREE.InstancedMesh(geo, mat, part.length);
    let x = 0,
      z = 0;
    part.forEach((l, i) => {
      o.position.set(l[0], l[1], l[2]);
      o.rotation.y = l[3];
      o.scale.set(l[4], l[5], l[6]);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      if (track) l.at = { m, i };
      if (l[7]) m.setColorAt(i, c.set(l[7]));
      x += l[0];
      z += l[2];
    });
    m.castShadow = cast;
    m.receiveShadow = cast;
    m.frustumCulled = !!range;
    if (range) cells.push({ m, x: x / part.length, z: z / part.length, range: range + size / 2 });
    if (range && !track) {
      if (!still.parent) scene.add(still);
      still.add(m);
      kept.push(m);
    } else scene.add(m);
    out.push(m);
  }
  return range ? out : out[0];
}
export const upper = (ms) => {
  for (const c of cells) if (ms?.includes(c.m)) c.up = true;
}; // things on the roofs: seen from the street only close by
// street furniture spread over the whole city: only the pieces within R metres stay in the instance buffer
// and, beyond a short circle round the player, only those in front of the camera. Colours, where there are any, move along.
const thins = [],
  look = { x: 0, z: 0, a: 9 };
export const thin = (m, R) =>
  (m.userData.thin = 1) &&
  thins.push({
    m,
    R,
    A: m.instanceMatrix.array.slice(),
    C: m.instanceColor?.array.slice(),
    n: m.count,
    x: 1e9,
    z: 1e9,
    a: 9,
  });
// is a place behind the back of the camera and out of reach of its shadows
export const behind = (x, z, p, near = 36) => {
  const dx = x - p.x,
    dz = z - p.z,
    d = Math.hypot(dx, dz);
  return look.a < 9 && d > near && dx * look.x + dz * look.z < d * 0.1;
};
const turned = (a) => Math.abs(Math.atan2(Math.sin(look.a - a), Math.cos(look.a - a))) > 0.3;
export const facing = (yaw) => {
  look.a = yaw;
  look.x = -Math.sin(yaw);
  look.z = -Math.cos(yaw);
};
// moving things: hidden when all of them are far away, no shadow beyond its reach
const movers = [];
export const mover = (m, R = 260) => movers.push({ m, R });
export const cull = (p, yaw = 0) => {
  facing(yaw);
  let fresh = false;
  for (const c of cells) {
    const v = Math.hypot(c.x - p.x, c.z - p.z) < c.range * (c.up && p.y < 4 ? 0.55 : 1);
    if (v !== c.m.visible) {
      c.m.visible = v;
      cull.dirty = fresh = true;
    }
  }
  if (fresh && packed) pack();
  for (const t of thins) {
    if (Math.hypot(t.x - p.x, t.z - p.z) < 6 && t.a < 9 && !turned(t.a)) continue;
    cull.dirty = true;
    t.x = p.x;
    t.z = p.z;
    t.a = look.a;
    const B = t.m.instanceMatrix.array;
    let n = 0;
    for (let i = 0; i < t.n; i++) {
      const k = i * 16;
      if (Math.hypot(t.A[k + 12] - p.x, t.A[k + 14] - p.z) < t.R && !behind(t.A[k + 12], t.A[k + 14], p)) {
        if (t.C) t.m.instanceColor.array.set(t.C.subarray(i * 3, i * 3 + 3), n * 3);
        B.set(t.A.subarray(k, k + 16), n++ * 16);
      }
    }
    const I = t.m.instanceMatrix;
    I.clearUpdateRanges();
    I.addUpdateRange(0, n * 16);
    if (t.C) t.m.instanceColor.needsUpdate = true;
    t.m.count = n;
    t.m.visible = n > 0;
    t.m.instanceMatrix.needsUpdate = true;
  }
  for (const { m, R } of movers) {
    const A = m.instanceMatrix.array;
    let d = 1e9;
    for (let i = 0; i < m.count; i++)
      if (A[i * 16 + 13] > -20 && !behind(A[i * 16 + 12], A[i * 16 + 14], p, 45))
        d = Math.min(d, Math.hypot(A[i * 16 + 12] - p.x, A[i * 16 + 14] - p.z));
    m.visible = d < R;
    m.castShadow = d < 64 && !m.userData.dyn;
  }
};
// Sets of copies that are spread over the city or move about are one object for the renderer, which sent all of them to the graphics card
// even when none was in the picture: trams at the other end of the line, railings of the harbour, owls behind the player.
// Each camera, also the one of the small shadow map, now looks first whether at least one copy is in its view.
const FR = new THREE.Frustum(),
  PV = new THREE.Matrix4(),
  BS = new THREE.Sphere();
let lastCam = null,
  lastPV = new Float64Array(16);
function glance(r, s, cam) {
  PV.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
  if (cam !== lastCam || PV.elements.some((v, i) => v !== lastPV[i])) {
    lastCam = cam;
    lastPV.set(PV.elements);
    FR.setFromProjectionMatrix(PV);
  }
  const A = this.instanceMatrix.array,
    g = this.userData.reach;
  for (let i = 0; i < this.count; i++) {
    const k = i * 16;
    BS.center.set(A[k + 12], A[k + 13], A[k + 14]);
    BS.radius =
      g *
        Math.max(
          Math.hypot(A[k], A[k + 1], A[k + 2]),
          Math.hypot(A[k + 4], A[k + 5], A[k + 6]),
          Math.hypot(A[k + 8], A[k + 9], A[k + 10]),
        ) +
      1.5;
    if (FR.intersectsSphere(BS)) return;
  }
  this.userData.all = this.count;
  this.count = 0;
}
function back() {
  if (this.userData.all) {
    this.count = this.userData.all;
    this.userData.all = 0;
  }
}
export const watch = (scene) => {
  for (const o of scene.children) {
    if (
      !o.isInstancedMesh ||
      o.frustumCulled ||
      o.userData.reach ||
      o.matrixWorld.elements[12] ||
      o.matrixWorld.elements[0] !== 1
    )
      continue;
    const g = o.geometry,
      n = (g.index ? g.index.count : g.attributes.position.count) / 3;
    if (n * o.instanceMatrix.count < 3000) continue;
    if (!g.boundingSphere) g.computeBoundingSphere();
    o.userData.reach = g.boundingSphere.center.length() + g.boundingSphere.radius;
    o.onBeforeRender = glance;
    o.onAfterRender = back;
  }
};
const inside = (r, x, z) => {
  let c = false;
  for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2)
    if (r[i + 1] > z !== r[j + 1] > z && x < ((r[j] - r[i]) * (z - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) c = !c;
  return c;
};
// houses whose front is a rectified free photograph: data/facades.json lists building, wall, picture and the height it covers
function photoWall(scene, f, ax, az, bx, bz, h) {
  const L = Math.hypot(bx - ax, bz - az),
    nx = (bz - az) / L,
    nz = -(bx - ax) / L,
    d = 0.02,
    y1 = f.h || h,
    g = new THREE.BufferGeometry();
  const P = [
    [ax, 0, az],
    [bx, 0, bz],
    [bx, y1, bz],
    [ax, y1, az],
  ].flatMap((p) => [p[0] + nx * d, p[1], p[2] + nz * d]);
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute(
    'normal',
    new THREE.Float32BufferAttribute(
      [0, 1, 2, 3].flatMap(() => [nx, 0, nz]),
      3,
    ),
  );
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
  g.setIndex([0, 2, 1, 0, 3, 2]);
  const m = new THREE.Mesh(
    g,
    std(
      { map: load(f.img), roughness: 0.92 },
      { key: 'photo', emissive: 'totalEmissiveRadiance+=diffuseColor.rgb*(.05-.03*uNight);' },
    ),
  );
  m.receiveShadow = true;
  scene.add(m);
}
function buildings(scene, w, B, G, near, LM, low) {
  const D = new skin.Dress(low);
  const by = new Map();
  for (const q of w.signs) by.has(q[6]) ? by.get(q[6]).push(q) : by.set(q[6], [q]);
  const W = new Walls(),
    roofs = [],
    bal = [],
    par = [],
    col = [],
    under = [],
    shops = [],
    awn = [],
    iron = [],
    ac = [];
  for (let [id, st, , fl, h10, flg, r] of B) {
    const lm = LM[id];
    if (id === w.enter || lm?.skip) continue;
    if (lm) {
      st = lm.style;
      flg = 0;
    }
    const h = h10 / 10;
    if (h / fl > 5.5) fl = Math.round(h / 3.8);
    const fh = Math.max(2.7, (h - 0.9) / fl),
      shop = flg & 1,
      pil = flg & 2,
      cx = r[0] / 10,
      cz = r[1] / 10;
    const c = W.chunk(cx, cz),
      color = new THREE.Color(lm ? lm.color : pick(PAL[st])),
      seed = (id % 977) / 977 + 0.01,
      y0 = pil ? 2.7 : 0,
      nr = true;
    roofs.push([[r], h - 0.9]);
    if (pil) under.push([[r], 2.7]);
    for (let i = 0; i < r.length; i += 2) {
      const k = (i + 2) % r.length,
        ax = r[i] / 10,
        az = r[i + 1] / 10,
        bx = r[k] / 10,
        bz = r[k + 1] / 10,
        dx = bx - ax,
        dz = bz - az,
        L = Math.hypot(dx, dz);
      const biz =
        shop && L > 1
          ? (by.get(id) || []).filter((q) => {
              const u = q[0] / 10 - ax,
                v = q[1] / 10 - az,
                t = (u * dx + v * dz) / L;
              return t > -0.1 && t < L + 0.1 && Math.abs(u * dz - v * dx) / L < 0.3;
            })
          : [];
      const ph = (w.facades || []).find((f) => f.b === id && f.e === i / 2);
      G.wall(ax, az, bx, bz, h);
      if (lm?.bare) continue;
      const sd = Math.fround(seed + i * 0.013),
        arch = st < 0.5 && hh(sd * 91, 3) < 0.62,
        base = st < 0.5 && !biz.length && hh(sd * 57, 8) > 0.55 && L > 5 && h > 6.5;
      W.quad(
        c,
        ax,
        az,
        bx,
        bz,
        y0,
        h,
        h,
        fh,
        sd,
        ph ? 5 : arch ? 0.25 : st,
        ph ? 0 : biz.length ? 1 : base ? 0.25 : 0,
        color,
      );
      if (ph) {
        photoWall(scene, ph, ax, az, bx, bz, h);
        continue;
      }
      if (L < 0.3) continue;
      const nx = dz / L,
        nz = -dx / L,
        tx = dx / L,
        tz = dz / L,
        ry = Math.atan2(nx, nz);
      if (pil) {
        for (let d = 0.5; d < L; d += 4.5)
          col.push([ax + tx * d - nx * 0.5, 0, az + tz * d - nz * 0.5, 0, 0.32, 2.7, 0.32, '#e8ddd3']);
        if (L > 5)
          W.quad(
            c,
            ax - nx * 2 + tx * 2,
            az - nz * 2 + tz * 2,
            bx - nx * 2 - tx * 2,
            bz - nz * 2 - tz * 2,
            0,
            2.7,
            9,
            9,
            seed,
            st,
            0,
            color,
          );
      }
      if (!nr || L < 6 || lm) continue;
      const mx = ax + dx / 2,
        mz = az + dz / 2,
        open = (d) => G.at(mx + nx * d, mz + nz * d);
      if (open(2) === 2 || open(4) === 2) continue;
      const street = [4, 7, 10].some((d) => open(d) === 1);
      if (biz.length) {
        shops.push({ x: mx, z: mz, nx, nz, tx, tz, L, ry, food: biz.some((q) => q[4] === 0) });
        if (biz.some((q) => q[4] === 0 || q[4] === 4) && L < 14 && R() < 0.5) {
          const a = Math.min(L - 1, 3 + R() * 4);
          awn.push([
            mx + nx * 0.75,
            3.05,
            mz + nz * 0.75,
            ry,
            a,
            1,
            1,
            pick(['#7d2a26', '#2d5a48', '#d8d2c4', '#3f5876', '#a9a294']),
          ]);
        }
      }
      const b0 = iron.length,
        b1 = bal.length;
      const old = !st,
        nb = Math.max(1, Math.floor(L / (st < 1 ? 2.6 : st < 2 ? 3.7 : st < 3 ? 3.1 : 3.4))),
        bw = L / nb;
      if (old && fl > 1 && fl < 7 && R() < (street ? 0.8 : 0.35)) {
        const step = nb > 5 ? 3 : 2,
          o0 = nb > 2 ? 1 : 0;
        for (let b = o0; b < nb; b += step)
          for (let f = 1; f < fl; f++)
            if (R() < 0.92) {
              const d = (b + 0.5) * bw;
              iron.push([ax + tx * d, f * fh + 0.02, az + tz * d, ry, 1, 1, 1, color]);
            }
      }
      if (fl < 12)
        for (let f = 0; f < fl; f++)
          for (let b = 0; b < nb; b++)
            if (R() < (f ? 0.2 : 0.05)) {
              const d = (b + 0.97) * bw,
                Y = f * fh + (f ? 0.35 + R() * 0.3 : 2.3);
              if (d < L - 0.5 && Y < h - 1.4)
                ac.push([
                  ax + tx * d + nx * 0.2,
                  Y,
                  az + tz * d + nz * 0.2,
                  ry,
                  1,
                  1,
                  1,
                  pick(['#e4e2dc', '#d6d3cb', '#c9c4b8']),
                ]);
            }
      if (st >= 1 && st <= 3 && R() < 0.75 && fl > 1 && fl < 11 && R() < (street ? 0.85 : 0.4)) {
        // rounded-off white-city balconies
        const bl = Math.min(L * 0.55, 3 + R() * 4),
          off = (R() - 0.5) * (L - bl - 1),
          dp = 1.25;
        for (let f = 1; f < fl; f++) {
          const X = mx + tx * off + (nx * dp) / 2,
            Z = mz + tz * off + (nz * dp) / 2,
            Y = f * fh;
          bal.push([X, Y - 0.08, Z, ry, bl, 0.16, dp, color]);
          par.push([X + (nx * dp) / 2, Y + 0.42, Z + (nz * dp) / 2, ry, bl, 0.84, 0.1, color]);
          for (const s of [-1, 1])
            par.push([X + (tx * s * bl) / 2, Y + 0.42, Z + (tz * s * bl) / 2, ry, 0.1, 0.84, dp, color]);
        }
      }
      {
        const T = [
          ...iron.slice(b0).map((q) => [q[0], q[1], q[2], 1.2]),
          ...bal.slice(b1).map((q) => [q[0], q[1] + 0.08, q[2], q[4] / 2]),
        ].map((q) => [(q[0] - ax) * tx + (q[2] - az) * tz, q[1], q[3]]);
        D.wall({
          ax,
          az,
          tx,
          tz,
          nx,
          nz,
          ry,
          L,
          H: h,
          fh,
          fl,
          st,
          sd,
          shop: biz.length > 0,
          color,
          arch,
          base: base || !!pil,
          street,
          balcony: (f, d) => T.some((q) => Math.abs(q[1] - f * fh) < 0.3 && Math.abs(q[0] - d) < q[2] + 0.7),
        });
      }
    }
  }
  const fm = facade();
  W.build(scene, fm);
  D.build(scene);
  G.dress = D;
  D.iron = iron;
  D.bal = bal;
  const mk = (a) => mergeGeometries(a.map(([p, y]) => flatGeo([p], y)));
  const rm = new THREE.Mesh(
    mk(roofs),
    std(
      { color: '#ffffff', roughness: 0.9 },
      {
        key: 'roof',
        uniforms: AIR,
        fHead: AIRF,
        color:
          'vec3 rf=airAt(cameraPosition+vFogW); float rl=dot(rf,vec3(.3,.6,.1)); diffuseColor.rgb=mix(vec3(.30,.34,.36),rf,.55)*mix(1.,.62,smoothstep(.25,.8,rl))*.85;',
      },
    ),
  );
  rm.receiveShadow = true;
  scene.add(rm);
  scene.add(new THREE.Mesh(mk(under), std({ color: '#b9aaa8', side: THREE.DoubleSide })));
  const box = new THREE.BoxGeometry(),
    m = std({ color: '#fff' }),
    AW = std(
      { color: '#fff', roughness: 0.8 },
      {
        key: 'awn',
        vHead: 'varying float vS1;',
        vMain: '\n#ifdef USE_INSTANCING\n vS1=position.x*length(instanceMatrix[0].xyz);\n#endif',
        fHead: 'varying float vS1;',
        color: 'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.89,.83),step(.5,fract(vS1*2.2)));',
      },
    );
  {
    // curved slab on two brackets with a railing of thin bars, as on the old houses around Elazar ben Azarya street
    const sh = new THREE.Shape();
    sh.moveTo(-1.15, 0);
    sh.lineTo(-1.15, 0.45);
    sh.quadraticCurveTo(-1.15, 0.85, -0.7, 0.9);
    sh.lineTo(0.7, 0.9);
    sh.quadraticCurveTo(1.15, 0.85, 1.15, 0.45);
    sh.lineTo(1.15, 0);
    const slab = new THREE.ExtrudeGeometry(sh, { depth: 0.14, bevelEnabled: false, curveSegments: 4 }).rotateX(
        Math.PI / 2,
      ),
      br = [-1, 1].map((k) => {
        const b = new THREE.Shape();
        b.moveTo(0, 0);
        b.lineTo(0.6, 0);
        b.quadraticCurveTo(0.12, -0.1, 0, -0.55);
        return new THREE.ExtrudeGeometry(b, { depth: 0.14, bevelEnabled: false, curveSegments: 3 })
          .rotateY(-Math.PI / 2)
          .translate(k * 0.75 + 0.07, -0.14, 0);
      });
    inst(scene, mergeGeometries([slab, ...br]), m, iron, true, 160, false, 60);
    const pts = sh
        .getPoints(5)
        .slice(0, -1)
        .map((q) => [q.x * 0.96, q.y * 0.96]),
      rail = [];
    for (let i = 0; i + 1 < pts.length; i++) {
      const [a, b] = pts[i],
        [c, d] = pts[i + 1],
        l = Math.hypot(c - a, d - b);
      if (l < 0.02) continue;
      const an = Math.atan2(-(d - b), c - a);
      for (const y of [0.1, 0.95])
        rail.push(new THREE.BoxGeometry(l + 0.03, 0.035, 0.035).rotateY(an).translate((a + c) / 2, y, (b + d) / 2));
      const n = Math.max(1, Math.round(l / 0.13));
      for (let k = 0; k < n; k++) {
        const u = (k + 0.5) / n;
        rail.push(new THREE.BoxGeometry(0.018, 0.85, 0.018).translate(a + (c - a) * u, 0.52, b + (d - b) * u));
      }
    }
    inst(
      scene,
      mergeGeometries(rail),
      std({ color: '#3a3733', roughness: 0.6 }),
      iron.map((q) => q.slice(0, 7)),
      true,
      90,
      false,
      60,
    );
    const unit = mergeGeometries(
      [
        new THREE.BoxGeometry(0.8, 0.56, 0.3),
        new THREE.CylinderGeometry(0.21, 0.21, 0.02, 12).rotateX(Math.PI / 2).translate(-0.14, 0, 0.155),
        new THREE.BoxGeometry(0.05, 0.3, 0.32).translate(-0.3, -0.4, 0),
        new THREE.BoxGeometry(0.05, 0.3, 0.32).translate(0.3, -0.4, 0),
      ].map((g, i) => {
        const n = g.attributes.position.count,
          c = i === 1 ? 0.22 : i > 1 ? 0.45 : 1;
        g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3).fill(c), 3));
        return g;
      }),
    );
    inst(scene, unit, std({ vertexColors: true, roughness: 0.6 }), ac, true, 80, false, 60);
  }
  for (const q of [...bal, ...par])
    if (q[1] < 14) G.block(q[0], q[2], q[3], q[4] / 2, q[6] / 2, q[1] - q[5] / 2, q[1] + q[5] / 2);
  for (const q of iron)
    if (q[1] < 14)
      G.block(q[0] + Math.sin(q[3]) * 0.45, q[2] + Math.cos(q[3]) * 0.45, q[3], 1.15, 0.45, q[1] - 0.3, q[1] + 0.3);
  for (const q of awn) G.block(q[0], q[2], q[3], q[4] / 2, 0.75, q[1] - 0.5, q[1] + 0.27);
  for (const q of col) G.block(q[0], q[2], 0, 0.16, 0.16, 0, 2.7);
  inst(scene, box, m, bal, true, 420, false, 90);
  inst(scene, box, m, par, true, 420, false, 90);
  inst(scene, new THREE.CylinderGeometry(0.5, 0.5, 1, 8).translate(0, 0.5, 0), m, col, true, 260);
  inst(
    scene,
    mergeGeometries([
      new THREE.BoxGeometry(1, 0.05, 1.5).rotateX(0.34),
      new THREE.BoxGeometry(1, 0.26, 0.04).translate(0, -0.36, 0.72),
    ]),
    AW,
    awn,
    true,
    260,
  );
  // skyline outside the district
  const F = new Walls(),
    fr = [];
  for (const [h10, r] of w.far) {
    const c = F.chunk(0, 0),
      h = h10 / 10,
      s = new THREE.Color(pick(PAL[4])),
      q = R();
    for (let i = 0; i < r.length; i += 2) {
      const k = (i + 2) % r.length;
      F.quad(c, r[i] / 10, r[i + 1] / 10, r[k] / 10, r[k + 1] / 10, 0, h, h, 3.5, q + i * 0.01, 4, 0, s);
    }
    fr.push([[r], h - 0.9]);
  }
  F.build(scene, fm);
  scene.add(new THREE.Mesh(mk(fr), std({ color: '#8f8aa8' })));
  return { shops, fm };
}

/* ---------- street furniture and neon ---------- */
function furniture(scene, w, shops, G) {
  const deco = mergeGeometries([
    new THREE.CylinderGeometry(0.045, 0.07, 4.2, 8).translate(0, 2.1, 0),
    new THREE.CylinderGeometry(0.11, 0.13, 0.5, 8).translate(0, 0.25, 0),
    new THREE.CylinderGeometry(0.24, 0.1, 0.1, 10).translate(0, 4.2, 0),
    new THREE.CylinderGeometry(0.08, 0.3, 0.14, 10).translate(0, 4.74, 0),
  ]);
  const post = mergeGeometries([
    new THREE.BoxGeometry(0.13, 7.6, 0.13).translate(0, 3.8, 0),
    new THREE.BoxGeometry(0.07, 0.07, 1.5).translate(0, 7.55, 0.72),
    new THREE.BoxGeometry(0.24, 0.08, 0.6).translate(0, 7.52, 1.45),
  ]);
  const toRoad = (x, z) => {
    for (const d of [1.5, 3, 5, 8])
      for (let k = 0; k < 12; k++) {
        const a = (k * Math.PI) / 6;
        if (G.at(x + Math.sin(a) * d, z + Math.cos(a) * d) === 1) return a;
      }
    return 0;
  };
  const at = [],
    aD = [],
    aP = [];
  G.lamps = [];
  for (const [x, z, k] of w.lamps) {
    const X = x / 10,
      Z = z / 10;
    if (G.at(X, Z) === 2) continue;
    const a = k ? 0 : toRoad(X, Z),
      l = [X, KERB, Z, a, 1, 1, 1];
    (k ? aD : aP).push(l);
    G.lamps.push({
      x: X + (k ? 0 : Math.sin(a) * 1.45),
      z: Z + (k ? 0 : Math.cos(a) * 1.45),
      y: KERB + (k ? 4.46 : 7.45),
      old: !!k,
      a,
    });
    at.push(k ? l : [X + Math.sin(a) * 1.45, KERB, Z + Math.cos(a) * 1.45, 0, 1.5, 1, 1.5]);
    G.circle(X, Z, 0.1);
  }
  const pm0 = std({ color: '#5d5f63', roughness: 0.5, metalness: 0.4 });
  inst(scene, deco, std({ color: '#2f3336', roughness: 0.5 }), aD, true, 260);
  inst(scene, post, pm0, aP, true, 300);
  // shop light falls through the windows on to the pavement
  const spill = canvasTex(64, 128, (g) => {
    const q = g.createLinearGradient(0, 0, 0, 128);
    q.addColorStop(0, 'rgba(255,190,120,.85)');
    q.addColorStop(0.35, 'rgba(255,170,110,.34)');
    q.addColorStop(1, 'rgba(255,150,110,0)');
    g.fillStyle = q;
    g.fillRect(0, 0, 64, 128);
    g.globalCompositeOperation = 'destination-out';
    for (const s of [0, 1]) {
      const e = g.createLinearGradient(s ? 64 : 0, 0, s ? 48 : 16, 0);
      e.addColorStop(0, '#000');
      e.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = e;
      g.fillRect(0, 0, 64, 128);
    }
  });
  for (const o of inst(
    scene,
    new THREE.PlaneGeometry(1, 5.2).rotateX(-Math.PI / 2).translate(0, 0.1, 2.6),
    patch(
      new THREE.MeshBasicMaterial({
        map: spill,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        polygonOffset: true,
        polygonOffsetFactor: -7,
        polygonOffsetUnits: -14,
      }),
      { key: 'spill', color: 'diffuseColor.a*=smoothstep(.02,.4,lampAt((cameraPosition+vFogW).xz))*.8;' },
    ),
    shops.map((s) => [s.x, KERB, s.z, s.ry, s.L, 1, 1, pick(['#ffd9a8', '#ffc48e', '#ffb0b8'])]),
    false,
    260,
  ))
    o.renderOrder = 2;
  const bench = mergeGeometries([
    new THREE.BoxGeometry(1.7, 0.07, 0.45).translate(0, 0.45, 0),
    new THREE.BoxGeometry(1.7, 0.4, 0.06).translate(0, 0.75, -0.22),
    new THREE.BoxGeometry(0.08, 0.45, 0.4).translate(-0.65, 0.22, 0),
    new THREE.BoxGeometry(0.08, 0.45, 0.4).translate(0.65, 0.22, 0),
  ]);
  const bl = w.bench.map(([x, z]) => [x / 10, KERB, z / 10, R() * 6, 1, 1, 1]);
  for (const m of w.prom)
    along(m[0], 17, (x, z, dx, dz) =>
      bl.push([x + dz * -0.2, KERB + 0.04, z - dx * -0.2, Math.atan2(dz, -dx) + Math.PI, 1, 1, 1]),
    );
  bl.forEach((b) => G.circle(b[0], b[2], 0.55));
  inst(scene, bench, std({ color: '#a86a4a', roughness: 0.6 }), bl, true, 200);
  // café tables on the pavement
  const tb = [],
    um = [];
  for (const s of shops)
    if (s.food && R() < 0.6)
      for (let i = -1; i <= 1; i++) {
        const x = s.x + s.tx * i * 2.1 + s.nx * 1.6,
          z = s.z + s.tz * i * 2.1 + s.nz * 1.6;
        if (Math.abs(i * 2.1) < s.L / 2 - 0.5 && !G.at(x, z)) {
          tb.push([x, KERB, z, R() * 3, 1, 1, 1]);
          G.circle(x, z, 0.45);
          if (R() < 0.5) um.push([x, KERB, z, 0, 1, 1, 1, pick(['#e9e4d8', '#d9cdb4', '#8a2f2a', '#f3efe6'])]);
        }
      }
  for (const [x, z] of w.tables2 || [])
    if (!G.at(x, z)) {
      tb.push([x, KERB, z, R() * 3, 1, 1, 1]);
      G.circle(x, z, 0.45);
      um.push([x, KERB, z, 0, 1, 1, 1, pick(['#8a2f2a', '#f3efe6'])]);
    }
  G.tables = tb;
  inst(scene, tableGeo(), std({ color: '#f2e6dc' }), tb, true, 90, false, 60);
  inst(
    scene,
    mergeGeometries([
      new THREE.ConeGeometry(1.15, 0.45, 8, 1, true).translate(0, 2.4, 0),
      new THREE.CylinderGeometry(0.03, 0.03, 2.4, 5, 1, true).translate(0, 1.2, 0),
    ]),
    std({ side: THREE.DoubleSide }),
    um,
    true,
    260,
  );
}
export const tableGeo = () =>
  mergeGeometries([
    new THREE.CylinderGeometry(0.36, 0.36, 0.04, 14).translate(0, 0.74, 0),
    new THREE.CylinderGeometry(0.03, 0.03, 0.74, 6).translate(0, 0.37, 0),
    new THREE.CylinderGeometry(0.2, 0.22, 0.03, 12).translate(0, 0.02, 0),
    ...[-1, 1].flatMap((s) => [
      new THREE.CylinderGeometry(0.19, 0.19, 0.05, 10).translate(s * 0.68, 0.46, 0),
      new THREE.CylinderGeometry(0.025, 0.025, 0.46, 5).translate(s * 0.68, 0.23, 0),
      new THREE.BoxGeometry(0.04, 0.38, 0.34).translate(s * 0.87, 0.68, 0),
    ]),
  ]);

export function buildCity(scene, w, B, low, step, LM) {
  AIR.uAir.value = load(low ? 'img/map/air-s.webp' : 'img/map/air.webp');
  AIR.uAir.value.anisotropy = 8;
  const ar = w.area;
  AIR.uAirB.value.set(ar[0] / 10, ar[1] / 10, 10 / (ar[2] - ar[0]), 10 / (ar[3] - ar[1]));
  const G = new Grid(w);
  G.paint(w, B);
  G.roofs(B);
  step(0.35);
  const med = [];
  for (const l of w.spine) along(l, 12, (x, z) => med.push([x, z]), 0);
  const near = (x, z) => {
    let d = 1e9;
    for (const m of med) d = Math.min(d, Math.hypot(m[0] - x, m[1] - z));
    return d;
  };
  ground(scene, w, G);
  step(0.5);
  const { shops, fm } = buildings(scene, w, B, G, near, LM, low);
  step(0.75);
  const trees = new Trees(scene, w.trees, G, low);
  furniture(scene, w, shops, G);
  signs(scene, w, low);
  step(0.9);
  // the sea lies west of the district
  const sea = new THREE.Mesh(
    new THREE.PlaneGeometry(6000, 12000).rotateX(-Math.PI / 2),
    std({ color: '#1f4a5c', roughness: 0.18, metalness: 0.1 }),
  );
  sea.position.set(-3800, 0.02, 0);
  scene.add(sea);
  return { G, trees, fm, near };
}
