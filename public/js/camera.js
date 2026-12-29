// Camera for wide streets and narrow lanes. Needs from the world only clear(a, b): the share of the way that is free.
// Modes: now  - the camera of the game as it is
//        near - the same in the open; between walls it comes closer, slides behind the walker and, where nothing fits, looks out of their eyes
//        eyes - first person
//        cut  - from above, the houses on the near side are cut away (the cutting is done in the materials, see cutaway())
const S = (a, b, x) => {
    x = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return x * x * (3 - 2 * x);
  },
  mix = (a, b, k) => a + (b - a) * k,
  wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)),
  ease = (r, dt) => 1 - Math.exp(-dt * r);
const P = (x = 0, y = 0, z = 0) => ({ x, y, z });
export class Rig {
  constructor(world) {
    this.w = world;
    this.mode = 'near';
    this.reset();
  }
  reset(p) {
    Object.assign(this, {
      dist: 1,
      tight: 0,
      width: 10,
      side: 1,
      sideV: 1,
      lift: 0,
      swing: 0,
      tilt: 0,
      fov: 0,
      look: p && P(p.x, p.y, p.z),
      arc: Array(8).fill(10),
      i: 0,
      fade: 1,
      free: 1,
      eye: P(),
      target: P(),
    });
  }
  // width of the passage: the shortest line through the player from wall to wall, up to 10 m
  measure(p) {
    const h = P(p.x, p.y + 1.35, p.z),
      ray = (a) => 5 * this.w.clear(h, P(h.x + Math.sin(a) * 5, h.y, h.z + Math.cos(a) * 5)) + 0.26;
    for (let n = 0; n < 2; n++) {
      this.i = (this.i + 1) % 8;
      const a = (this.i * Math.PI) / 8;
      this.arc[this.i] = Math.min(10, ray(a) + ray(a + Math.PI));
    }
    return (this.width = Math.min(...this.arc));
  }
  // o: { p feet, yaw, pitch, sp speed, dir heading of the walk or null, rest seconds since the last look by hand, follow 0..1 turn after the walker in the open too, slope, fly, base field of view, tall portrait screen }
  // returns yaw: 'near' turns it gently after the walker
  update(dt, o) {
    const { p } = o,
      w = this.w,
      m = this.mode,
      L = (this.look ||= P(p.x, p.y, p.z)),
      T = this.target,
      E = this.eye;
    let { yaw, pitch } = o;
    this.measure(p);
    const t0 = o.fly ? 0 : 1 - S(3.2, 6.5, this.width);
    this.tight += (t0 - this.tight) * ease(t0 > this.tight ? 3 : 1.6, dt);
    const k = ease(9, dt);
    if (Math.hypot(L.x - p.x, L.y - p.y, L.z - p.z) > 6) Object.assign(L, P(p.x, p.y, p.z));
    L.x += (p.x - L.x) * k;
    L.y += (p.y - L.y) * k;
    L.z += (p.z - L.z) * k;
    // one thumb is enough: between walls the view turns after the walk, but never against the hand and never when stepping back
    const fo = Math.max(m === 'near' && !o.fly ? this.tight : 0, o.follow || 0);
    if (fo > 0.05 && o.dir !== null && o.rest > 0.7) {
      const d = wrap(o.dir + Math.PI - yaw);
      if (Math.abs(d) < 2.4) yaw += Math.max(-1, Math.min(1, d * 1.6)) * 2.1 * fo * dt;
    }
    const run = Math.max(0, Math.min(o.sp, 16) - 2.4);
    let fov = o.base + run * 1.5;
    if (m === 'eyes') {
      const c = Math.cos(pitch);
      Object.assign(E, P(p.x, L.y + 1.66, p.z));
      Object.assign(T, P(E.x - Math.sin(yaw) * c, E.y - Math.sin(pitch), E.z - Math.cos(yaw) * c));
      this.fade = 0;
      this.dist = 0;
      return this.lens(dt, o.base + 14, yaw);
    }
    if (m === 'cut') {
      const want = o.tall ? 11 : 9;
      Object.assign(T, P(L.x, L.y + 1.1, L.z));
      let a = Math.max(0.72, Math.min(1.3, pitch + 0.85));
      const put = () =>
        Object.assign(
          E,
          P(
            T.x + Math.sin(yaw) * Math.cos(a) * want,
            T.y + Math.sin(a) * want,
            T.z + Math.cos(yaw) * Math.cos(a) * want,
          ),
        );
      put();
      this.lift += (0 - this.lift) * ease(3, dt);
      if (w.land)
        for (let g = 0; g < 6; g++) {
          let ok = true;
          for (let q = 0.2; q <= 1; q += 0.1)
            if (T.y + (E.y - T.y) * q < w.land(T.x + (E.x - T.x) * q, T.z + (E.z - T.z) * q) + 0.5) ok = false;
          if (ok) break;
          a = Math.min(1.4, a + 0.1);
          put();
        }
      this.fade = 1;
      this.dist = want;
      return this.lens(dt, o.base, yaw);
    }
    const t = m === 'near' ? this.tight : 0;
    this.tilt += ((t ? Math.atan(o.slope || 0) * 0.55 * t : 0) - this.tilt) * ease(3, dt);
    pitch += 0.13 * t - this.tilt; // from above the shoulder the way ahead is seen past the figure
    const want = o.fly ? 5.6 : mix(4.3, o.tall ? 2.6 : 2.3, t),
      sh = o.fly ? 0.5 : mix(0.8, 0.4, t),
      hy = o.fly ? 1.75 : mix(1.52 - run * 0.05, 1.8, t);
    fov += 11 * t;
    // over which shoulder: the one with more room, changed rarely
    const head = P(p.x, L.y + hy, p.z),
      room = (s) => w.clear(head, P(head.x + Math.cos(yaw) * 0.9 * s, head.y, head.z - Math.sin(yaw) * 0.9 * s)) * 0.9;
    if (t > 0.3) {
      const a = room(this.side),
        b = room(-this.side);
      if (a < 0.3 && b > a + 0.25) this.side *= -1;
    } else this.side = 1;
    this.sideV += (this.side - this.sideV) * ease(4, dt);
    let s = sh * this.sideV;
    if (m === 'near') {
      // the shoulder point keeps to the room that the camera has behind it as well: otherwise the view is caught on every corner that is passed
      const g = Math.sign(this.sideV) || 1,
        sy = Math.sin(yaw),
        cy = Math.cos(yaw),
        far = want + 0.4,
        h = P(L.x, head.y, L.z),
        F = far * w.clear(h, P(h.x + sy * far, h.y, h.z + cy * far));
      let r = 1;
      for (let k = 0; k <= F; k += 0.45) {
        const b = P(h.x + sy * k, h.y, h.z + cy * k);
        r = Math.min(r, w.clear(b, P(b.x + cy * sh * g, b.y, b.z - sy * sh * g)));
      }
      this.free += (r - this.free) * ease(r < this.free ? 30 : 2.5, dt);
      s *= this.free;
    }
    const aim = (s) => {
      Object.assign(T, P(L.x + Math.cos(yaw) * s, head.y, L.z - Math.sin(yaw) * s));
      const c = w.clear(head, T);
      T.x = mix(head.x, T.x, c);
      T.z = mix(head.z, T.z, c);
    };
    aim(s);
    const place = (a, b) => {
        const q = Math.cos(a);
        Object.assign(E, P(T.x + Math.sin(b) * q * want, T.y + Math.sin(a) * want, T.z + Math.cos(b) * q * want));
      },
      free = (a, b) => {
        place(a, b);
        return want * Math.min(w.clear(T, E), w.soft ? w.soft(T, E) : 1);
      };
    // caught on a corner by the shoulder alone: step in behind the head instead of jumping forward
    if (m === 'near' && this.dist > 1 && free(pitch + this.lift, yaw + this.swing) < this.dist * 0.6)
      for (const q of [0.5, 0]) {
        aim(s * q);
        if (free(pitch + this.lift, yaw + this.swing) > this.dist * 0.8) {
          this.free *= q;
          break;
        }
        if (!q) aim(s);
      }
    let up = 0,
      sw = 0;
    if (t < 0.3 && free(pitch, yaw) < 1.9) {
      const g = this.swing < 0 ? -1 : 1;
      for (const [u, v] of [
        [0, 0.16 * g],
        [0, -0.16 * g],
        [0, 0.34 * g],
        [0, -0.34 * g],
        [0.3, 0],
        [0.3, 0.16 * g],
        [0.3, -0.16 * g],
        [0.3, 0.34 * g],
        [0.3, -0.34 * g],
        [0.55, 0],
        [0.55, 0.2 * g],
        [0.55, -0.2 * g],
        [0.8, 0],
      ])
        if ((!u || pitch + u < 1.25) && free(pitch + u, yaw + v) > 2.4) {
          up = u;
          sw = v;
          break;
        }
    }
    this.lift += (up - this.lift) * ease(up > this.lift ? 9 : 3, dt);
    this.swing += (sw - this.swing) * ease(sw ? 9 : 3, dt);
    // feelers to the left and right: the camera starts to come in before the wall is reached
    let soft = want;
    if (t > 0.3)
      for (const a of [-0.45, -0.22, 0.22, 0.45])
        soft = Math.min(soft, free(pitch + this.lift, yaw + this.swing + a) + want * (0.3 + Math.abs(a)));
    const d = free(pitch + this.lift, yaw + this.swing),
      e = Math.min(d, soft);
    if (d < this.dist) this.dist = d;
    this.dist += (e - this.dist) * ease(e < this.dist ? 9 : mix(4, 2.2, t), dt);
    const q = this.dist / want;
    E.x = mix(T.x, E.x, q);
    E.y = mix(T.y, E.y, q);
    E.z = mix(T.z, E.z, q);
    if (m === 'near') {
      // no room at all: slip into the eyes and let the figure dissolve
      const n = 1 - S(0.35, 0.95, this.dist);
      if (n > 0) {
        const f = 1 - n;
        T.x = mix(head.x, T.x, f);
        T.z = mix(head.z, T.z, f);
        E.x = mix(head.x, E.x, f);
        E.z = mix(head.z, E.z, f);
        E.y = mix(head.y, E.y, f);
        if (Math.hypot(E.x - T.x, E.y - T.y, E.z - T.z) < 0.5) {
          const a = pitch + this.lift,
            b = yaw + this.swing,
            r = Math.cos(a);
          T.x = E.x - Math.sin(b) * r;
          T.y = E.y - Math.sin(a);
          T.z = E.z - Math.cos(b) * r;
        }
      }
      this.fade = S(0.55, 1.05, this.dist);
    } else this.fade = this.dist > 0.75 ? 1 : 0;
    return this.lens(dt, fov, yaw);
  }
  lens(dt, f, yaw) {
    this.fov = this.fov ? this.fov + (f - this.fov) * ease(4, dt) : f;
    return yaw;
  }
}
// adds to a material the cut of mode 'cut'. u: { cut, p: player, c: camera } as uniforms
export function cutaway(mat, u) {
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uCut: u.cut, uP: u.p, uC: u.c });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace(
      '#include <project_vertex>',
      `#include <project_vertex>
      { vec4 q=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        q=instanceMatrix*q;
      #endif
      vWP=(modelMatrix*q).xyz; }`,
    );
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWP; uniform float uCut; uniform vec3 uP,uC;')
      .replace(
        '#include <clipping_planes_fragment>',
        `#include <clipping_planes_fragment>
      if(uCut>.5){ vec2 d=vWP.xz-uP.xz, c=normalize(uC.xz-uP.xz); float s=dot(d,c), r=length(d);
        float lim=uP.y+mix(60.,1.,smoothstep(-.35,.1,s)*(1.-smoothstep(16.,19.,r))); if(r<3.) lim=min(lim,uP.y+2.4);
        if(vWP.y>lim) discard; }`,
      )
      .replace(
        '#include <dithering_fragment>',
        `#include <dithering_fragment>
      if(uCut>.5&&!gl_FrontFacing) gl_FragColor=vec4(.17,.09,.10,1.);`,
      );
  };
  mat.customProgramCacheKey = () => 'cut';
  return mat;
}
