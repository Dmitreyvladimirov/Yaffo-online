// The magical look.
import { Magic, SPELLS } from '../magic.js';
import { Wonder } from '../wonder.js';
import { News } from '../news.js';
import { Hero, HAT } from '../hero.js';
import { Dress } from '../dress.js';
import { dressed, quality, ORDER, CAST, NAMES, LOWCAST, ALLCAST } from '../folk.js';
import * as cars from '../coach.js';
export default {
  name: 'magic',
  dark: true,
  Magic,
  SPELLS,
  Wonder,
  News,
  Hero,
  HAT,
  Dress,
  cars,
  tram: null,
  times: null,
  people: {
    dressed,
    quality,
    ORDER,
    CAST,
    NAMES,
    LOWCAST,
    ALLCAST,
    RIDERS: ['student', 'thobe', 'settler', 'haredit', 'abaya', 'singer', 'dj', 'ethiopian'],
    IN_TRAM: ['litvak', 'thobe', 'dati', 'abaya', 'hasid', 'ethiopian', 'haredit', 'elder', 'sous'],
  },
};
