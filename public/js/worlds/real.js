// The ordinary look: Jaffa as in life, by day first.
import * as THREE from 'three';
import { CAST, FEW, RIDERS, IN_TRAM, Passer, loadPassers } from './real/passers.js';
import { Sparks } from '../fx.js';
import * as cars from './real/cars.js';
import { materials, times, sky, skyUniforms, grade } from './real/look.js';
import { hull, SKIN } from './real/tram.js';
import { Saloon } from './real/saloon.js';
import { Life } from './real/life.js';
import { beds } from './real/median.js';
import { goods, poster } from './real/goods.js';
// this look has no lamps to light, no spells, no broom and no waltz: their buttons stay away
{
  const s = document.createElement('style');
  s.textContent = '#q,#again,#spells,#broom,#dot,#tgt{display:none!important}';
  document.head.append(s);
}
const text = {
  ru: {
    goal: 'Гуляй, куда хочешь: подсказка слева вверху',
    title: 'Яффо, бульвар Иерусалима',
    lead: 'Улица, какая она в жизни. Собрана по открытым данным города и уличным фотографиям.',
    walk: 'Выйти на улицу',
    load: 'Строим улицу',
    chart: 'Карта Яффо',
    keys: 'WASD бежать · Shift идти · мышь смотреть · E войти, сесть в трамвай · T время суток · M карта',
    touch: 'Слева бежать, справа смотреть.',
  },
  en: {
    goal: 'Walk where you like: the top left tells what to see',
    title: 'Jaffa, Jerusalem Boulevard',
    lead: 'The street as it is in life. Built from open city data and street photographs.',
    walk: 'Step outside',
    load: 'Building the street',
    chart: 'Map of Jaffa',
    keys: 'WASD run · Shift walk · mouse look · E enter, board the tram · T time of day · M map',
    touch: 'Left side runs, right side looks.',
  },
};
const none = () => {};
await loadPassers();
class Magic {
  constructor(scene) {
    this.fx = new Sparks(scene, 1200);
    this.mk = { on: false, c: { x: 0, y: 0, z: 0 } };
    this.on = {};
    this.spell = 0;
    this.cool = 1;
    this.L = [];
  }
  choose(i) {
    this.spell = i;
  }
  fire() {}
  aim() {
    return null;
  }
  near() {
    return null;
  }
  stall() {
    return null;
  }
  update(dt) {
    this.fx.update?.(dt);
  }
}
class Hero {
  constructor(scene, me) {
    new THREE.TextureLoader().load('img/real/player.webp', (t) => {
      const o = me.m.material.map;
      t.colorSpace = o.colorSpace;
      t.flipY = o.flipY;
      t.anisotropy = 8;
      me.m.material.map = t;
    });
    me.m.rotation.order = 'YXZ';
    const o = () => ({ visible: false, geometry: { dispose: none } });
    this.B = { ha: me.b.find((b) => b.name === 'Bip01_R_Hand') };
    this.cloak = o();
    this.lan = o();
    this.wand = o();
    this.hat = o();
    this.trail = { set: none };
    this.col = { value: { set: none } };
  }
  update() {}
}
export default {
  name: 'real',
  dark: false,
  plain: true,
  beds,
  goods,
  poster,
  text,
  Magic,
  Hero,
  HAT: none,
  SPELLS: [
    { id: 'light', c: '#fff' },
    { id: 'lift', c: '#fff' },
    { id: 'show', c: '#fff' },
  ],
  cars,
  tram: { hull, SKIN },
  Saloon,
  times,
  modes: ['dusk', 'day', 'night'],
  sky,
  skyUniforms,
  grade,
  materials,
  Life,
  Wonder: class {
    update() {}
  },
  News: class {
    constructor() {
      this.at = [];
      this.cols = [];
    }
    update() {}
  },
  Dress: class {
    constructor() {
      this.L = {};
    }
    wall() {}
    build() {}
  },
  people: {
    ORDER: CAST,
    CAST: Object.fromEntries(CAST.map((b) => [b, { b }])),
    NAMES: Object.fromEntries(CAST.map((b) => [b, ['Passer-by', 'Прохожий']])),
    LOWCAST: new Set(FEW),
    ALLCAST: new Set(CAST),
    RIDERS,
    IN_TRAM,
    quality: none,
    dressed: (scene, id, slow) => new Passer(scene, id, slow),
  },
};
