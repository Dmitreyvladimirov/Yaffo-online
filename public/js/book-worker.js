// Builds the recorded programs of book.js away from the main thread, a few at a time: the game itself also builds some at the start,
// and must not have to wait behind a long queue.
const wait = (ms) => new Promise((f) => setTimeout(f, ms));
onmessage = async ({ data: { url, salt } }) => {
  try {
    const gl = new OffscreenCanvas(1, 1).getContext('webgl2', {
        powerPreference: 'high-performance',
        antialias: false,
        depth: false,
      }),
      x = gl?.getExtension('KHR_parallel_shader_compile');
    if (!x) return close(); // without it building here would only get in the way
    const r = await fetch(url);
    if (!r.ok) return close();
    const { lines, text, programs } = await r.json(),
      src = text
        .map((t) => t.map((i) => lines[i]).join('\n'))
        .map((s) => (salt ? s.replace(/void main\s*\(\s*(void)?\s*\)\s*\{/, (m) => salt[0] + m + salt[1]) : s));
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
        gl.deleteShader(s);
      }
      if (bind) gl.bindAttribLocation(p, 0, bind);
      gl.linkProgram(p);
      return p;
    };
    const time = async (q) => {
      const t = performance.now(),
        p = make(q);
      while (!gl.getProgramParameter(p, x.COMPLETION_STATUS_KHR)) await wait(4);
      return performance.now() - t;
    };
    // some browsers do not keep programs between contexts: then every program here would be built twice, so look first
    const first = await time(programs[0]),
      again = await time(programs[0]);
    postMessage({ first, again });
    if (first > 40 && again > first * 0.6) return close();
    let i = 1;
    const one = async () => {
      while (i < programs.length) await time(programs[i++]);
    };
    await Promise.all([one(), one(), one()]);
    postMessage({ n: programs.length, ready: performance.now() });
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  } catch (e) {
    postMessage({ error: String(e) });
  }
  close();
};
