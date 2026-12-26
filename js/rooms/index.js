// Every world there is, and where to find it. Each one is only fetched when it's wanted.
import { SURF, SURF_DISCARD } from '../surfaces.js';
const from = {
  page: () => import('./page.js'),
  city: () => import('./city.js'),
  nave: () => import('./nave.js'),
  hall: () => import('./hall.js'),
  sea: () => import('./sea.js'),
  stair: () => import('./stair.js'),
  orrery: () => import('./orrery.js'),
  flock: () => import('./flock.js'),
  word: () => import('./word.js'),
  colour: () => import('./colour.js'),
  deluge: () => import('./deluge.js'),
  body: () => import('./body.js'),
  forest: () => import('./forest.js'),
  firstlight: () => import('./firstlight.js'),
  orchard: () => import('./orchard.js'),
  laststar: () => import('./laststar.js'),
  missing: () => import('./missing.js'),
  everyone: () => import('./everyone.js'),
  asleep: () => import('./asleep.js'),
  teacup: () => import('./teacup.js'),
  slowtime: () => import('./slowtime.js'),
  breakfast: () => import('./breakfast.js'),
  utopia: () => import('./utopia.js'),
  cat: () => import('./cat.js'),
  fast: () => import('./fast.js'),
  ball: () => import('./ball.js'),
  wedding: () => import('./wedding.js'),
  harbour: () => import('./harbour.js'),
  socks: () => import('./socks.js'),
  edge: () => import('./edge.js'),
  dimmer: () => import('./dimmer.js'),
  clerks: () => import('./clerks.js'),
  moth: () => import('./moth.js'),
  orbit: () => import('./orbit.js'),
  further: () => import('./further.js'),
  teaspoon: () => import('./teaspoon.js'),
  percent: () => import('./percent.js'),
  scope: () => import('./scope.js'),
  garden: () => import('./garden.js'),
  dabs: () => import('./dabs.js'),
};
export const names = Object.keys(from);
// the ones that have been fetched so far
export const rooms = {};
// a world can bring its own materials with it
export const load = async k => { if (rooms[k]) return rooms[k]; const m = await from[k](); Object.assign(SURF, m.surf); Object.assign(SURF_DISCARD, m.cut); return rooms[k] = m; };
