// The layer of the past. The Reveal spell draws the old name of a house as a sign of light on its front and tells what was there.
import * as THREE from 'three';
import { patch, canvasTex, U } from './env.js';
import { PLACES } from './landmarks.js';

const HIGH = { post: 8.6, rashid: 8.4, nabil: 8.2, tatosian: 7.4, alhambra: 7.6, khalaf: 6.8, clock: 6.4 };
export class Past {
  constructor(scene, quest) {
    this.L = quest.R.map((r) => {
      const p = PLACES.find((q) => q.id === r.p.id),
        lines = [...p.past.sign, p.past.y].filter(Boolean),
        W = Math.min(13, Math.max(6, r.e.L * 0.7)),
        H = W * 0.13 * (lines.length + 0.6),
        on = { value: 0 };
      const map = canvasTex(1024, Math.round((1024 * H) / W), (g, w, h) => {
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        lines.forEach((t, i) => {
          const y = (h * (i + 0.8)) / (lines.length + 0.6),
            ar = /[\u0600-\u06ff]/.test(t),
            last = i === lines.length - 1 && p.past.y;
          let s = last ? 74 : 104;
          const f = () =>
            (g.font = `${ar ? 700 : 400} ${s}px ${ar ? '"Noto Kufi Arabic","Geeza Pro",Tahoma' : '"Yeseva One",Georgia'},serif`);
          f();
          const m = g.measureText(t).width;
          if (m > w * 0.94) {
            s *= (w * 0.94) / m;
            f();
          }
          g.shadowColor = '#ffb45a';
          g.shadowBlur = 26;
          g.fillStyle = '#ffe6b0';
          g.fillText(t, w / 2, y);
          g.fillText(t, w / 2, y);
        });
      });
      const mat = patch(
        new THREE.MeshBasicMaterial({
          map,
          transparent: true,
          depthWrite: false,
          depthTest: false /* the spell shines through the tree crowns */,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
        }),
        {
          key: 'past',
          uniforms: { uOn: on },
          vHead: 'varying vec2 vPu;',
          vMain: 'vPu=uv;',
          fHead:
            'varying vec2 vPu; uniform float uOn; float ph(vec2 p){ return fract(sin(dot(floor(p),vec2(12.9,78.2)))*437.5); }',
          color:
            'float pr=smoothstep(0.,.25,uOn*1.3-ph(vPu*vec2(90.,34.))*.3-abs(vPu.x-.5)*.7); diffuseColor.a*=pr; diffuseColor.rgb*=1.5+.25*sin(uTime*3.+vPu.x*9.);',
        },
      );
      const m = new THREE.Mesh(new THREE.PlaneGeometry(W, H), mat),
        e = r.e,
        d = p.id === 'alhambra' ? 3.2 : 1.1;
      m.position.set(e.x + e.nx * d, HIGH[p.id], e.z + e.nz * d);
      m.rotation.y = Math.atan2(e.nx, e.nz);
      m.visible = false;
      m.renderOrder = 4;
      scene.add(m);
      return { r, p, m, on, t: 0 };
    });
  }
  // the nearest place within reach of the spell; returns it so that its card can open
  reveal(pos) {
    let b = null;
    for (const l of this.L) {
      const d = Math.hypot(l.r.x - pos.x, l.r.z - pos.z);
      if (d < 48 && (!b || d < b.d)) b = { l, d };
    }
    if (!b) return null;
    b.l.t = 16;
    return b.l;
  }
  update(dt) {
    for (const l of this.L) {
      l.t = Math.max(0, l.t - dt);
      const k = l.t > 0 ? Math.min(1, l.on.value + dt * 0.9) : Math.max(0, l.on.value - dt * 0.7);
      l.on.value = k;
      l.m.visible = k > 0;
    }
  }
}
