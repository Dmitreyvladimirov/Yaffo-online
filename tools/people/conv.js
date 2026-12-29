async () => {
  const L = new FBXLoader(),
    A = '/rb/Assets/Avatars/Adults/',
    N = '/rb/Assets/Animations/all_animations_max_motextr_';
  const CH =
    'Male_Adult_01 Female_Adult_01 Female_Adult_03 Female_Adult_05 Female_Adult_06 Female_Adult_08 Female_Adult_02 Male_Adult_04 Male_Adult_06 Male_Adult_08 Male_Adult_09 Male_Adult_12 Male_Adult_16'.split(
      ' ',
    );
  const CL = {
    mwalk: 'xy/m_walk_neutral',
    mstroll: 'xy/m_walk_stroll_01',
    mrun: 'xy/m_run_fast_01',
    mjog: 'xy/m_run_neutral',
    midle: 'static/m_idle_breathe_01',
    midle2: 'static/m_idle_neutral_01',
    fwalk: 'xy/f_walk_neutral',
    fstroll: 'xy/f_walk_stroll_01',
    fidle: 'static/f_idle_neutral_01',
    mtalk: 'static/m_gestic_talk_neutral_01',
    ftalk: 'static/f_gestic_talk_neutral_01',
  };
  const keep = (n) =>
    /^Bip01(_Pelvis|_Spine\d?|_Neck|_Head|_[LR]_(Clavicle|UpperArm|Forearm|Hand|Thigh|Calf|Foot|Toe0|Finger[0-4]1?))?$/.test(
      n,
    );
  const b64 = (a) => {
    const u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
    let s = '';
    for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192));
    return btoa(s);
  };
  const out = { bones: null, av: {}, clips: {} },
    rep = {};
  const v = new THREE.Vector3(),
    n = new THREE.Vector3();
  for (const c of CH) {
    const g = await L.loadAsync(A + c + '/Export/' + c + '.fbx');
    g.updateMatrixWorld(true);
    let m;
    g.traverse((x) => {
      if (x.isSkinnedMesh) m = x;
    });
    m.skeleton.update();
    const sk = m.skeleton.bones,
      all = [];
    g.traverse((x) => x.isBone && all.push(x));
    const kb = all.filter((b) => keep(b.name));
    const up = (b) => {
      while (b && !keep(b.name)) b = b.parent;
      return kb.indexOf(b);
    };
    const map = sk.map(up);
    const names = kb.map((b) => b.name);
    if (!out.bones) out.bones = names;
    const ord = names.map((x) => out.bones.indexOf(x));
    if (ord.includes(-1) || names.length !== out.bones.length) rep[c + '_bones'] = names.length;
    const rest = [];
    for (const nm of out.bones) {
      const b = kb.find((k) => k.name === nm);
      let p = b.parent;
      while (p && p.isBone && !keep(p.name)) p = p.parent;
      const M = b.matrixWorld.clone();
      if (p?.isBone) M.premultiply(p.matrixWorld.clone().invert());
      const P = new THREE.Vector3(),
        Q = new THREE.Quaternion(),
        S = new THREE.Vector3();
      M.decompose(P, Q, S);
      rest.push([
        p?.isBone ? out.bones.indexOf(p.name) : -1,
        ...[P.x / 100, P.y / 100, P.z / 100].map((x) => +x.toFixed(5)),
        ...Q.toArray().map((x) => +x.toFixed(5)),
      ]);
      if (Math.abs(S.x - 1) > 0.01) rep[c + nm] = S.x;
    }
    const G = m.geometry,
      cnt = G.attributes.position.count,
      mats = [].concat(m.material).map((k) => k.name),
      mi = new Uint8Array(cnt);
    for (const q of G.groups)
      for (let i = q.start; i < q.start + q.count; i++)
        mi[i] = /body/.test(mats[q.materialIndex]) ? 0 : /head/.test(mats[q.materialIndex]) ? 1 : 2;
    const key = new Map(),
      P = [],
      NN = [],
      UV = [],
      SI = [],
      SW = [],
      IX = [];
    let uvr = [9, -9];
    const nm = new THREE.Matrix3();
    // normals: linear part of the skin matrix
    const bm = sk.map((b, i) => new THREE.Matrix4().multiplyMatrices(b.matrixWorld, m.skeleton.boneInverses[i]));
    for (let i = 0; i < cnt; i++) {
      m.getVertexPosition(i, v);
      v.applyMatrix4(m.matrixWorld).multiplyScalar(0.01);
      n.fromBufferAttribute(G.attributes.normal, i);
      {
        const b = G.attributes.skinIndex.getX(i);
        n.applyMatrix3(new THREE.Matrix3().setFromMatrix4(m.bindMatrix))
          .applyMatrix3(new THREE.Matrix3().setFromMatrix4(bm[b]))
          .normalize();
      }
      let u = G.attributes.uv.getX(i),
        w = G.attributes.uv.getY(i);
      uvr = [Math.min(uvr[0], u, w), Math.max(uvr[1], u, w)];
      u = Math.min(1, Math.max(0, u));
      w = Math.min(1, Math.max(0, w));
      const k = mi[i];
      if (k === 0) u = (u * 2) / 3;
      else {
        u = 2 / 3 + u / 3;
        w = k === 1 ? 0.5 + w / 2 : w / 2;
      }
      const ws = {};
      for (let j = 0; j < 4; j++) {
        const x = G.attributes.skinWeight.getComponent(i, j);
        if (x > 0.001) {
          const b = out.bones.indexOf(
            sk[G.attributes.skinIndex.getComponent(i, j)] && kb[map[G.attributes.skinIndex.getComponent(i, j)]].name,
          );
          ws[b] = (ws[b] || 0) + x;
        }
      }
      const e = Object.entries(ws)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 4),
        t = e.reduce((a, b) => a + b[1], 0) || 1;
      const q = [
          Math.round(v.x * 8000),
          Math.round(v.y * 8000),
          Math.round(v.z * 8000),
          Math.round(n.x * 60),
          Math.round(n.y * 60),
          Math.round(n.z * 60),
          Math.round(u * 65535),
          Math.round(w * 65535),
        ],
        kk = q.join();
      let id = key.get(kk);
      if (id === undefined) {
        id = P.length / 3;
        key.set(kk, id);
        P.push(q[0], q[1], q[2]);
        NN.push(Math.round(n.x * 127), Math.round(n.y * 127), Math.round(n.z * 127));
        UV.push(q[6], q[7]);
        let r = 255;
        const s = [0, 0, 0, 0],
          w4 = [0, 0, 0, 0];
        e.forEach((a, j) => {
          s[j] = +a[0];
          w4[j] = Math.round((a[1] / t) * 255);
          r -= w4[j];
        });
        w4[0] += r;
        SI.push(...s);
        SW.push(...w4);
      }
      IX.push(id);
    }
    out.av[c] = {
      rest,
      pos: b64(new Int16Array(P)),
      nor: b64(new Int8Array(NN)),
      uv: b64(new Uint16Array(UV)),
      si: b64(new Uint8Array(SI)),
      sw: b64(new Uint8Array(SW)),
      ix: b64(new Uint16Array(IX)),
    };
    rep[c] = [P.length / 3, IX.length / 3, uvr, Math.max(...P.filter((_, i) => i % 3 == 1)) / 8000];
  }
  for (const [k, f] of Object.entries(CL)) {
    const g = await L.loadAsync(N + f + '.max.fbx'),
      c = g.animations[0],
      t = {};
    c.tracks.forEach((x) => (t[x.name] = x));
    const p = t['Bip01.position'],
      F = p.times.length,
      len = (p.values[F * 3 - 1] - p.values[2]) / 100,
      root = [],
      q = [];
    for (let i = 0; i < F; i++)
      root.push(
        ...[
          p.values[i * 3] / 100,
          p.values[i * 3 + 1] / 100,
          p.values[i * 3 + 2] / 100 - p.values[2] / 100 - (len * i) / (F - 1),
        ].map((x) => +x.toFixed(4)),
      );
    const miss = [];
    for (const b of out.bones) {
      const x = t[b + '.quaternion'];
      if (!x || x.times.length !== F) {
        miss.push(b);
        q.push(...Array(F * 4).fill(0));
        continue;
      }
      for (const y of x.values) q.push(Math.round(y * 32767));
    }
    const st = ['L', 'R'];
    out.clips[k] = { d: c.duration, f: F, len: +len.toFixed(3), root, q: b64(new Int16Array(q)) };
    rep[k] = [c.duration, F, len, miss.length ? miss : 0, out.clips[k].q.length];
  }
  const s = JSON.stringify(out);
  rep.size = s.length;
  return { files: { '/tmp/people.json': btoa(s) }, ...rep };
};
