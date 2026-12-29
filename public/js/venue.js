// The old Rashid cinema (1947). The outline is real, the hall and the roof terrace are invented.
import * as THREE from 'three';
import { std, patch, canvasTex } from './env.js';
import { Walls, flatGeo, inst, tableGeo } from './city.js';
import { plate, facing } from './landmarks.js';

// invented film posters
const poster = (s) =>
  canvasTex(290, 430, (g, W, H) => {
    const q = g.createLinearGradient(0, 0, 0, H);
    (s > 0 ? ['#0f5f6b', '#f0a35a', '#7a2140'] : ['#3b1d58', '#e8566a', '#ffc36b']).forEach((c, i) =>
      q.addColorStop(i / 2, c),
    );
    g.fillStyle = q;
    g.fillRect(0, 0, W, H);
    g.fillStyle = '#ffe3a8';
    g.beginPath();
    g.arc(W / 2, H * 0.47, 74, 0, 7);
    g.fill();
    g.fillStyle = '#1b1028';
    if (s > 0) {
      g.fillRect(122, 150, 46, 190);
      g.fillRect(114, 142, 62, 10);
      g.beginPath();
      g.moveTo(112, 142);
      g.lineTo(145, 96);
      g.lineTo(178, 142);
      g.fill();
      g.fillStyle = '#ffe3a8';
      g.beginPath();
      g.arc(145, 172, 14, 0, 7);
      g.fill();
    } else {
      g.beginPath();
      g.ellipse(145, 205, 26, 32, 0, 0, 7);
      g.fill();
      g.fillRect(104, 186, 82, 9);
      g.beginPath();
      g.moveTo(84, 340);
      g.quadraticCurveTo(96, 240, 145, 238);
      g.quadraticCurveTo(194, 240, 206, 340);
      g.fill();
    }
    g.fillStyle = '#1b1028';
    g.fillRect(0, 336, W, 94);
    g.textAlign = 'center';
    g.fillStyle = '#ffd27a';
    g.font = '400 38px "Secular One",Rubik,sans-serif';
    g.fillText(s > 0 ? 'ליל המגדל' : 'קולנוע אחרון', W / 2, 382, 260);
    g.font = '500 20px Rubik,sans-serif';
    g.fillText('1947', W / 2, 412);
    g.fillText('ראשיד', W / 2, 36);
  });

export class Venue {
  constructor(scene, w, B, G, fm) {
    const b = B.find((b) => b[0] === w.enter),
      r = b[6],
      h = (this.h = b[4] / 10),
      f = (this.f = facing(r, 1, 0)),
      D = 1.5,
      y1 = 3.4;
    const cx = f.x,
      cz = f.z,
      tx = (f.bx - f.ax) / f.L,
      tz = (f.bz - f.az) / f.L;
    this.c = new THREE.Vector3(cx, 0, cz);
    this.ry = Math.atan2(f.nx, f.nz);
    const g = (this.g = new THREE.Group());
    g.position.copy(this.c);
    g.rotation.y = this.ry;
    scene.add(g);
    g.updateMatrixWorld();
    const W = new Walls(),
      c = W.chunk(cx, cz),
      col = new THREE.Color('#ffd9c0');
    this.roofSeg = [];
    for (let i = 0; i < r.length; i += 2) {
      const k = (i + 2) % r.length,
        A = [r[i] / 10, r[i + 1] / 10, r[k] / 10, r[k + 1] / 10];
      this.roofSeg.push(A);
      if (A[0] !== f.ax || A[1] !== f.az) {
        G.wall(...A, h);
        W.quad(c, ...A, 0, h, h, 4, 0.3, 5, 0, col);
      } else {
        const l = [cx - tx * D, cz - tz * D],
          q = [cx + tx * D, cz + tz * D];
        W.quad(c, ...A, y1, h, h, 4, 0.3, 5, 0, col);
        W.quad(c, f.ax, f.az, ...l, 0, y1, h, 4, 0.3, 5, 0, col);
        W.quad(c, ...q, f.bx, f.bz, 0, y1, h, 4, 0.3, 5, 0, col);
        G.wall(f.ax, f.az, ...l, h);
        G.wall(...q, f.bx, f.bz, h);
      }
    }
    W.build(scene, fm);
    const roof = new THREE.Mesh(flatGeo([[r]], h - 0.9), std({ color: '#d99a7c' }));
    roof.receiveShadow = true;
    scene.add(roof);
    const box = (x, y, z, sx, sy, sz, m, solid) => {
      const o = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), m.isMaterial ? m : std({ color: m, roughness: 0.6 }));
      o.position.set(x, y, z);
      o.castShadow = o.receiveShadow = true;
      g.add(o);
      if (solid) this.solid(G, x, z, sx, sz);
      return o;
    };
    const glow = (c, k = 1.6) => patch(new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) })),
      put = (o, x, y, z, ry = 0) => {
        o.position.set(x, y, z);
        o.rotation.y = ry;
        g.add(o);
        return o;
      };
    const dark = std({ color: '#2b2036', roughness: 0.4 }),
      gold = std({ color: '#e0b060', roughness: 0.3, metalness: 0.7 }),
      red = std({ color: '#b3263f', roughness: 0.8 }),
      loc = (l) => {
        const v = new THREE.Vector3(l[0], l[1], l[2]).applyMatrix4(g.matrixWorld);
        return [v.x, v.y, v.z, (l[3] || 0) + this.ry, ...l.slice(4)];
      },
      bulb = glow('#ffd08a', 1.5);
    const HW = (this.HW = 9.3),
      V = (this.V = 2.4),
      DZ = (this.DZ = 25),
      H = (this.H = 7);
    // front: marquee with bulbs, posters, blade sign
    box(0, 3.75, 1.5, 9, 0.75, 3, dark);
    {
      const m = this.toWorld(0, 1.5);
      G.block(m.x, m.z, this.ry, 4.5, 1.5, 3.37, 4.13);
    }
    const bl = [];
    for (let i = 0; i <= 30; i++) for (const y of [3.45, 4.05]) bl.push([(i / 30 - 0.5) * 8.8, y, 3.03, 0, 1, 1, 1]);
    for (let i = 0; i <= 9; i++) for (const s of [-1, 1]) bl.push([s * 4.52, 3.45, (i / 9) * 2.9, 0, 1, 1, 1]);
    for (let i = -3; i <= 3; i++) for (let j = 0; j < 4; j++) bl.push([i * 1.2, 3.35, 0.4 + j * 0.75, 0, 1, 1, 1]);
    inst(scene, new THREE.SphereGeometry(0.065, 8, 6), bulb, bl.map(loc), false);
    put(plate('מועדון התיאטרון', '#3a2f33', null, 7, 1.1, 130), 0, 6.5, 0.35);
    for (const s of [-1, 1]) {
      box(s * 3, 1.7, 0.06, 1.7, 2.4, 0.1, gold);
      box(
        s * 3,
        1.7,
        0.1,
        1.45,
        2.15,
        0.1,
        std({ map: poster(s), roughness: 0.5, emissive: '#fff', emissiveMap: poster(s), emissiveIntensity: 0.22 }),
      );
    }
    // vestibule and hall
    const wal = std({ color: '#7d2440', roughness: 0.9 }),
      ceil = '#2c1638',
      fl = canvasTex(
        256,
        256,
        (q) => {
          q.fillStyle = '#5a1836';
          q.fillRect(0, 0, 256, 256);
          q.fillStyle = '#d69a4e';
          for (let i = 0; i < 4; i++)
            for (let j = 0; j < 4; j++) {
              q.save();
              q.translate(i * 64 + 32, j * 64 + 32);
              q.rotate(Math.PI / 4);
              q.fillRect(-9, -9, 18, 18);
              q.restore();
            }
        },
        true,
      );
    fl.repeat.set(6, 9);
    box(0, 0.1, -DZ / 2 - V / 2, HW * 2, 0.16, DZ - V, std({ map: fl }));
    box(0, 0.1, -V / 2, D * 2, 0.165, V, std({ map: fl }));
    for (const s of [-1, 1]) {
      box(s * D, 1.7, -V / 2, 0.12, 3.4, V, wal);
      this.wall(G, s * D, 0, s * D, -V);
      this.wall(G, s * D, -V, s * HW, -V);
      box((s * (HW + D)) / 2, H / 2, -V, HW - D, H, 0.14, wal);
    }
    box(0, 3.4, -V / 2, D * 2, 0.1, V, ceil);
    box(0, (H + 3.4) / 2, -V, D * 2, H - 3.4, 0.14, wal);
    box(0, H, -(DZ + V) / 2, HW * 2, 0.12, DZ - V, ceil);
    for (const s of [-1, 1]) {
      box(s * HW, H / 2, -(DZ + V) / 2, 0.12, H, DZ - V, wal);
      this.wall(G, s * (HW - 0.1), -V, s * (HW - 0.1), -DZ);
      for (let i = 0; i < 6; i++) {
        const z = -V - 2.5 - i * 3.5;
        box(s * (HW - 0.12), H / 2, z, 0.2, H - 0.6, 0.5, gold);
        box(s * (HW - 0.25), 3.2, z, 0.16, 1.1, 0.22, glow('#ffab66', 1.6));
      }
    }
    box(0, H / 2, -DZ, HW * 2, H, 0.14, dark);
    this.wall(G, -HW, -DZ + 1.3, HW, -DZ + 1.3);
    box(0, 0.45, -DZ + 0.6, HW * 2, 0.7, 1.2, '#3d1a33');
    for (const s of [-1, 1])
      for (let i = 0; i < 5; i++) {
        const o = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 6.2, 8), red);
        put(o, s * (7.1 + i * 0.44), 3.7, -DZ + 0.45 + (i % 2) * 0.12);
      }
    box(0, 6.65, -DZ + 0.5, HW * 2, 0.7, 0.3, red);
    this.screen = put(
      new THREE.Mesh(
        new THREE.PlaneGeometry(12.8, 5.4),
        new THREE.MeshBasicMaterial({ color: '#fff', toneMapped: false }),
      ),
      0,
      3.55,
      -DZ + 0.12,
    );
    // seats: two blocks with a centre aisle, facing the screen
    const seat = [],
      S = [];
    for (let i = 0; i < 8; i++)
      for (const s of [-1, 1])
        for (let k = 0; k < 7; k++) seat.push([s * (1.75 + k * 0.78), 0.18, -8.6 - i * 1.6, 0, 1, 1, 1]);
    this.rows = Array.from({ length: 16 }, (_, i) => [(i % 2 ? 1 : -1) * 4.09, -8.55 - (i >> 1) * 1.6, 5.42, 0.68]); // every row is an obstacle of its own, with a gap to walk through
    inst(scene, new THREE.BoxGeometry(0.66, 0.14, 0.55).translate(0, 0.45, 0), red, seat.map(loc));
    inst(scene, new THREE.BoxGeometry(0.66, 0.75, 0.13).translate(0, 0.8, 0.3), red, seat.map(loc));
    inst(scene, new THREE.BoxGeometry(0.07, 0.6, 0.55).translate(0.39, 0.32, 0), dark, seat.map(loc));
    // projector light
    const cone = new THREE.CylinderGeometry(0.1, 3.1, DZ - V - 0.6, 24, 1, true)
      .rotateX(Math.PI / 2)
      .scale(1.9, 0.86, 1);
    this.beam = put(
      new THREE.Mesh(
        cone,
        new THREE.MeshBasicMaterial({
          color: '#ffe6b8',
          transparent: true,
          opacity: 0.012,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide,
        }),
      ),
      0,
      4.5,
      -(DZ + V) / 2,
    );
    this.beam.visible = false;
    box(0, 5.4, -V - 0.3, 1, 0.6, 0.6, dark);
    for (const [x, z, c, i] of [
      [0, -6, '#ff9a5c', 38],
      [0, -18, '#ff6a8a', 26],
    ]) {
      const l = new THREE.PointLight(c, i, 17, 1.6);
      l.position.set(x, 4.6, z);
      g.add(l);
    }
    // lift on the left wall
    const lz = -V - 2;
    box(-HW + 0.12, 1.4, lz - 1.1, 0.12, 2.5, 2.1, dark);
    for (const s of [-1, 1])
      box(
        -HW + 0.2,
        1.33,
        lz - 1.1 + s * 0.46,
        0.08,
        2.25,
        0.88,
        std({ color: '#d8b98a', roughness: 0.25, metalness: 0.8 }),
      );
    box(-HW + 0.22, 2.8, lz - 1.1, 0.05, 0.16, 0.7, glow('#ffd27a', 1.8));
    // roof terrace
    const Y = (this.Y = h - 0.9),
      wood = std({ color: '#b5754a' });
    box(-0.5, Y + 0.05, -7, 17, 0.1, 11, wood);
    const lx = -4,
      lZ = -16;
    box(lx, Y + 1.3, lZ, 2.6, 2.6, 2.2, '#fff3e6');
    box(lx, Y + 1.12, lZ + 1.13, 1.7, 2.2, 0.08, gold);
    this.roofBox = [lx, lZ, 2.6, 2.2];
    box(6.2, Y + 0.6, -7, 0.7, 1.1, 4, '#1d6f73');
    box(6.15, Y + 1.17, -7, 0.95, 0.07, 4.3, '#ffe3c4');
    box(5.82, Y + 0.3, -7, 0.03, 0.05, 4, glow('#6affe0', 1.8));
    this.roofBar = [6.2, -7, 0.9, 4.2];
    inst(
      scene,
      tableGeo(),
      std({ color: '#fff0de' }),
      [
        [-5, Y + 0.1, -4, 0, 1, 1, 1],
        [-5.4, Y + 0.1, -8, 1, 1, 1, 1],
        [-1.5, Y + 0.1, -5.5, 2, 1, 1, 1],
        [2, Y + 0.1, -4, 1, 1, 1, 1],
      ].map(loc),
    );
    const bu = [];
    for (let s = 0; s < 5; s++) {
      const z = -2.5 - s * 2.2;
      for (let i = 0; i <= 18; i++) {
        const t = i / 18;
        bu.push([(t - 0.5) * 16 - 0.5, Y + 3.1 - Math.sin(t * Math.PI) * 0.6, z, 0, 1, 1, 1]);
      }
      for (const q of [-8.5, 7.5]) box(q, Y + 1.6, z, 0.05, 3.2, 0.05, dark);
    }
    inst(scene, new THREE.SphereGeometry(0.036, 8, 6), glow('#ffc27a', 1.9), bu.map(loc), false);
    const rl = new THREE.PointLight('#ff9a5c', 24, 18, 1.6);
    rl.position.set(-0.5, Y + 3, -7);
    g.add(rl);
    this.liftIn = this.toWorld(-HW + 1.3, lz - 1.1);
    this.liftTop = this.toWorld(lx, lZ + 2);
  }
  toWorld(x, z) {
    return new THREE.Vector3(x, 0, z).applyMatrix4(this.g.matrixWorld);
  }
  local(p) {
    return this.g.worldToLocal(p.clone());
  }
  wall(G, a, b, c, d) {
    const p = this.toWorld(a, b),
      q = this.toWorld(c, d);
    G.wall(p.x, p.z, q.x, q.z, 7);
  }
  solid(G, x, z, sx, sz) {
    const X = sx / 2,
      Z = sz / 2;
    [
      [-X, -Z, X, -Z],
      [X, -Z, X, Z],
      [X, Z, -X, Z],
      [-X, Z, -X, -Z],
    ].forEach((s) => {
      const p = this.toWorld(x + s[0], z + s[1]),
        q = this.toWorld(x + s[2], z + s[3]);
      G.wall(p.x, p.z, q.x, q.z, 1.1);
    });
  }
  inRoom(p) {
    const l = this.local(p);
    return (
      (Math.abs(l.x) < this.HW && l.z < -this.V && l.z > -this.DZ) ||
      (Math.abs(l.x) < 1.5 && l.z <= 0.1 && l.z >= -this.V)
    );
  }
  vestibule(p) {
    return this.local(p).z > -this.V - 0.4;
  }
  // share of the camera ray that stays outside the lift cabin on the roof
  roofClear(a, b) {
    const p = this.local(a),
      q = this.local(b),
      [x, z, sx, sz] = this.roofBox;
    for (let i = 1; i <= 24; i++) {
      const t = i / 24,
        X = p.x + (q.x - p.x) * t,
        Z = p.z + (q.z - p.z) * t,
        y = a.y + (b.y - a.y) * t;
      if (Math.abs(X - x) < sx / 2 + 0.25 && Math.abs(Z - z) < sz / 2 + 0.25 && y < this.Y + 2.9)
        return Math.max(0.12, t - 1 / 24);
    }
    return 1;
  }
  // the hall: rows push the player out by the shortest way, whatever the height, so a jump cannot end inside them
  hallCollide(p, r) {
    const l = this.local(p);
    if (l.z > -this.V - 0.1 || l.z < -this.DZ - 1 || Math.abs(l.x) > this.HW + 0.5) return;
    const x0 = l.x,
      z0 = l.z;
    for (const [x, z, sx, sz] of this.rows) {
      const X = sx / 2 + r,
        Z = sz / 2 + r,
        a = l.x - x,
        b = l.z - z;
      if (Math.abs(a) < X && Math.abs(b) < Z)
        X - Math.abs(a) < Z - Math.abs(b) ? (l.x = x + Math.sign(a || 1) * X) : (l.z = z + Math.sign(b || 1) * Z);
    }
    l.x = Math.max(-this.HW + 0.1 + r, Math.min(this.HW - 0.1 - r, l.x));
    l.z = Math.max(-this.DZ + 1.3 + r, l.z);
    if (l.x !== x0 || l.z !== z0) {
      const y = p.y;
      this.g.localToWorld(l);
      p.set(l.x, y, l.z);
    }
  }
  // keeps the player on the terrace
  roofCollide(p, r) {
    for (let k = 0; k < 2; k++)
      for (const [ax, az, bx, bz] of this.roofSeg) {
        const dx = bx - ax,
          dz = bz - az,
          L = Math.hypot(dx, dz),
          d = ((p.x - ax) * dz - (p.z - az) * dx) / L,
          t = ((p.x - ax) * dx + (p.z - az) * dz) / L;
        if (d > -r && t > -r && t < L + r && d < 3) {
          p.x -= (dz / L) * (d + r);
          p.z += (dx / L) * (d + r);
        }
      }
    const l = this.local(p);
    let m = false;
    for (const [x, z, sx, sz] of [this.roofBox, this.roofBar]) {
      const X = sx / 2 + r,
        Z = sz / 2 + r,
        a = l.x - x,
        b = l.z - z;
      if (Math.abs(a) < X && Math.abs(b) < Z) {
        m = true;
        X - Math.abs(a) < Z - Math.abs(b) ? (l.x = x + Math.sign(a) * X) : (l.z = z + Math.sign(b) * Z);
      }
    }
    if (m) {
      const y = p.y;
      this.g.localToWorld(l);
      p.set(l.x, y, l.z);
    }
  }
}
