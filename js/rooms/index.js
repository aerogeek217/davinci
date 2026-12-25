import * as page from './page.js';
import * as city from './city.js';
import * as nave from './nave.js';
import * as hall from './hall.js';
import * as sea from './sea.js';
import * as stair from './stair.js';
import * as orrery from './orrery.js';
import * as flock from './flock.js';
import * as word from './word.js';
import * as colour from './colour.js';
import * as deluge from './deluge.js';
import * as body from './body.js';
import * as forest from './forest.js';
import * as firstlight from './firstlight.js';
import * as orchard from './orchard.js';
import * as laststar from './laststar.js';
import * as missing from './missing.js';
import * as everyone from './everyone.js';
import * as asleep from './asleep.js';
import * as teacup from './teacup.js';
import * as slowtime from './slowtime.js';
import { SURF, SURF_DISCARD } from '../surfaces.js';
export const rooms = { page, city, nave, hall, sea, stair, orrery, flock, word, colour, deluge, body, forest, firstlight, orchard, laststar, missing, everyone, asleep, teacup, slowtime };
// a world can bring its own materials with it
for (const k in rooms) { Object.assign(SURF, rooms[k].surf); Object.assign(SURF_DISCARD, rooms[k].cut); }
