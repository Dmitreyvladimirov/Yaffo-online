// The picture that covers the page while the other look of the city loads. It runs in a worker on its own canvas, so it keeps moving
// while the page is busy; where that is not possible, the light and the sparks below are plain CSS that the browser moves by itself.
// A classic script: it has to work before any module has loaded. window.veil(state) puts it up, veil.open(done) lets the city through.
(() => {
  const css =
    '#jump{position:fixed;inset:0;z-index:50;pointer-events:none;overflow:hidden}#jump>*{position:absolute;inset:0;width:100%;height:100%}#jump{background:#0b2a33}#jump canvas{opacity:0}#jump canvas.on{opacity:1}' +
    '#jump b{animation:veilp 1.5s ease-in-out infinite alternate;mix-blend-mode:screen}#jump u{inset:-10% 0 -60%;height:auto;opacity:0;animation:veilu 7s linear infinite,veilo 1.2s .1s forwards;will-change:transform}#jump u+u{animation-duration:11s,1.6s}#jump.open{background:none}#jump.open b,#jump.open u{animation:none;opacity:0;transition:opacity .5s}' +
    '@keyframes veilp{from{opacity:.25}to{opacity:.8}}@keyframes veilu{to{transform:translate3d(0,-33.333%,0)}}@keyframes veilo{to{opacity:.8}}@media(prefers-reduced-motion:reduce){#jump u{display:none}#jump b{animation:none;opacity:.5}}';
  const st = document.createElement('style');
  st.textContent = css;
  document.head.append(st);
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let W = null,
    end = null;
  const dots = (n, c, s) => {
    let g = [];
    let r = s;
    const R = () => (r = (r * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < n; i++)
      g.push(
        `radial-gradient(circle at ${(R() * 100).toFixed(1)}% ${(R() * 100).toFixed(1)}%,${c} 0,${c.slice(0, 7)}00 ${(2 + R() * 4).toFixed(1)}px)`,
      );
    return g.join(',');
  };
  window.veil = (o) => {
    document.getElementById('jump')?.remove();
    const magic = o.w === 'magic',
      d = document.createElement('div'),
      mk = (t) => {
        const e = document.createElement(t);
        d.append(e);
        return e;
      },
      p = mk(o.img ? 'img' : 'div'),
      cv = mk('canvas'),
      b = mk('b'),
      u1 = mk('u'),
      u2 = mk('u'),
      i = mk('i');
    d.id = 'jump';
    if (o.img) {
      p.decoding = 'sync';
      p.alt = '';
      p.src = o.img;
    } else p.style.background = '#06222b';
    b.style.background = `radial-gradient(circle at ${o.at[0] * 100}% ${o.at[1] * 100}%,${magic ? '#ffcf87' : '#e4f4ff'} 0,${magic ? '#ff9a3c66' : '#cfe6f566'} 8%,transparent 34%)`;
    [u1, u2].forEach((u, k) => {
      u.style.background = dots(26, magic ? '#ffc766' : '#e8f6ff', 77 + k * 31);
      u.style.backgroundSize = '100% 33.333%';
    });
    document.body.append(d);
    document.body.classList.add('jump');
    W = null;
    if (o.img && !still && cv.transferControlToOffscreen && window.Worker)
      try {
        const w = new Worker('js/veil-worker.js'),
          k = Math.min(1, 1280 / Math.max(innerWidth, innerHeight)) * Math.min(1.5, devicePixelRatio || 1),
          im = new Image();
        cv.width = Math.max(2, (innerWidth * k) | 0);
        cv.height = Math.max(2, (innerHeight * k) | 0);
        w.onmessage = (e) => {
          if (e.data === 'ready') {
            W = w;
            cv.className = 'on';
            p.style.visibility = 'hidden';
          } else if (e.data === 'open') p.remove();
          else if (e.data === 'done') {
            end?.();
          }
        };
        w.onerror = () => {
          W = null;
        };
        im.onload = () =>
          createImageBitmap(im)
            .then((m) => {
              const c = cv.transferControlToOffscreen();
              w.postMessage({ c, m, at: o.at, magic, t0: o.t0 }, [c, m]);
            })
            .catch(() => {});
        im.src = o.img;
      } catch {}
  };
  // true: the worker opens the picture and done() follows; false: turn.js has to do it with a mask
  window.veil.open = (done) => {
    const el = document.getElementById('jump');
    if (!W || !el) return false;
    let once = 0;
    end = () => {
      if (once++) return;
      W?.terminate();
      W = null;
      done();
    };
    el.classList.add('open');
    W.postMessage({ open: 1 });
    setTimeout(() => end(), 7000);
    return true;
  };
})();
