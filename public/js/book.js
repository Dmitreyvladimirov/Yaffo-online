// The shader book. Building the drawing programs takes most of the first start, and the browser can only begin once the game has made its
// materials, seconds after the page opens. data/shaders/ holds a recording of the programs that the opening view asks for. A worker builds
// them while files are still coming in; when the game asks for the same program, the browser has it ready.
// A missing or old book does no harm: what is not in it is built the usual way. Record it again with speed/book/book.mjs.
export function book(name) {
  if (/nobook/.test(location.hash) || !window.OffscreenCanvas) return;
  const st = (book.state = {});
  try {
    const w = new Worker(new URL('./book-worker.js', import.meta.url));
    w.onmessage = (e) => Object.assign(st, e.data);
    w.onerror = () => w.terminate();
    w.postMessage({ url: new URL(`../data/shaders/${name}.json`, import.meta.url).href, salt: window.SALT });
  } catch (e) {
    console.warn('shader book', e);
  }
}
