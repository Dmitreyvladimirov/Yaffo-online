// The shader book. Building the drawing programs takes most of the first start, and the browser can only begin once the game has made its
// materials, seconds after the page opens. data/shaders/ holds a recording of the programs that the opening view asks for. They are built
// here, in a spare context, while files are still coming in; when the game asks for the same program, the browser has it ready.
// A missing or old book does no harm: what is not in it is built the usual way. Record it again with build/test/book.mjs.
export async function book(name) {
  if (/nobook/.test(location.hash)) return;
  const st = (book.state = { n: 0, ready: 0 });
  try {
    const gl = document
        .createElement('canvas')
        .getContext('webgl2', { powerPreference: 'high-performance', antialias: false, depth: false }),
      x = gl?.getExtension('KHR_parallel_shader_compile');
    if (!x) return; // without it building here would only get in the way
    const r = await fetch(`data/shaders/${name}.json`);
    if (!r.ok) return;
    const { lines, text, programs } = await r.json(),
      src = text.map((t) => t.map((i) => lines[i]).join('\n')),
      wait = (ms) => new Promise((f) => setTimeout(f, ms));
    const make = ([v, f, bind]) => {
        const p = gl.createProgram();
        for (const [k, i] of [
          [gl.VERTEX_SHADER, v],
          [gl.FRAGMENT_SHADER, f],
        ]) {
          const s = gl.createShader(k);
          gl.shaderSource(s, src[i]);
          gl.compileShader(s);
          gl.attachShader(p, s);
        }
        if (bind) gl.bindAttribLocation(p, 0, bind);
        gl.linkProgram(p);
        return p;
      },
      done = (p) => gl.getProgramParameter(p, x.COMPLETION_STATUS_KHR);
    const time = async (q) => {
      const t = performance.now(),
        p = make(q);
      while (!done(p)) await wait(4);
      return performance.now() - t;
    };
    // some browsers do not keep programs between contexts: then every program here would be built twice, so look first
    const first = await time(programs[0]),
      again = await time(programs[0]);
    st.first = first;
    st.again = again;
    if (first > 40 && again > first * 0.6) return;
    const P = programs.slice(1).map(make);
    st.n = P.length + 1;
    while (!P.every(done)) await wait(50);
    st.ready = performance.now();
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  } catch (e) {
    console.warn('shader book', e);
  }
}
