// One city, two looks. Everything that differs between them comes through this object; the city, its houses, collisions, camera,
// movement and behaviour are shared and must never import a file of either look directly.
//   Magic Wonder News Hero SPELLS HAT   gameplay and gear of the look (same methods in both, a quiet version may do nothing)
//   people   { ORDER, CAST, NAMES, LOWCAST, ALLCAST, RIDERS, IN_TRAM, dressed(scene, id, slow), quality(low) }
//   cars     { COACH, coachMat, pool, smoke, plain }
//   tram     { hull(cab), SKIN(cab) } or null for the coachwork in tram.js
//   Dress    ornaments on ordinary houses (bays, shutters, plants)
//   times    light presets that replace those of env.js: { night, dusk }
//   modes    names of the light presets in the order of the button, the first one is the start; default ['night', 'dusk']
//   sky, grade  fragment shaders instead of those in env.js and post.js (same uniforms)
//   materials   { key: { fHead, color, rough, normal, emissive, uniforms, inside } }, added to a shared material by its key (see patch in env.js);
//               ground: ground-asphalt, -tile, -walk, -bed, -cycle, -paint, kerb; houses: facade, realwall, realrock2, realglass
//   cars.COACH[k].mat(moving)  its own material; cars.pick(random, moving) returns [type, colour]
//   Life     class (scene, w, B, G, low) with update(time, dt, player): street furniture of this look only
//   dark     true: the lamps go out when the game starts
export const skin = {};
// a jump through the strange lantern (turn.js) wins over the address
export const WORLD = window.JUMP?.w || window.LOOK || (/real/.test(location.hash) ? 'real' : 'magic');
export const loadSkin = async () => Object.assign(skin, (await import(`./worlds/${WORLD}.js`)).default);
