// Shared shapes and the shine of painted metal.
import * as THREE from 'three';
// painted metal and glass mirror the sky more at a glancing angle
export const SHINE = {
  key: 'shine',
  emissive:
    'vec3 cv=normalize(vFogW), cn=(vec4(normal,0.)*viewMatrix).xyz, cr=reflect(cv,cn); float cf=.05+.6*pow(max(0.,1.-abs(dot(cv,cn))),4.); totalEmissiveRadiance+=(skyAt(cr)*cf*.75+uSunC*pow(max(dot(cr,uSunDir),0.),180.)*5.*(1.-uNight))*smoothstep(-.12,.15,cr.y)*cityLight(cn).y;',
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
// One skin stretched over cross-sections, so that light runs along it smoothly.
export function loft(rows, sec, col, close = true) {
  // rows: [z, ...parameters], sec(row) returns the outline [x,y] of one half, bottom to top
  const S = rows.map((r) => {
      const h = sec(r),
        o = [
          ...h,
          ...h
            .slice()
            .reverse()
            .filter((p) => p[0] > 1e-4)
            .map((p) => [-p[0], p[1]]),
        ];
      return o.map((p) => [p[0], p[1], r[0]]);
    }),
    n = S[0].length,
    p = [],
    ix = [];
  S.forEach((o) => o.forEach((q) => p.push(...q)));
  for (let i = 0; i + 1 < S.length; i++)
    for (let k = 0; k < n; k++) {
      const a = i * n + k,
        b = i * n + ((k + 1) % n),
        c = a + n,
        d = b + n;
      ix.push(a, b, c, b, d, c);
    }
  if (close)
    for (const i of [0, S.length - 1]) {
      const b = p.length / 3;
      let y = 0;
      S[i].forEach((q) => (y += q[1] / n));
      p.push(0, y, S[i][0][2]);
      for (let k = 0; k < n; k++) {
        const a = i * n + k,
          c = i * n + ((k + 1) % n);
        i ? ix.push(a, c, b) : ix.push(c, a, b);
      }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  return paint(g, col);
}
export const slab = (pts, col) => {
  const g = new THREE.BufferGeometry(),
    p = [];
  for (const [a, b, c, d] of pts) p.push(...a, ...b, ...c, ...a, ...c, ...d);
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.computeVertexNormals();
  return paint(g, col);
};
