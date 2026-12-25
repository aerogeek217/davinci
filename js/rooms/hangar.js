import { ornithopter } from '../machine.js';
import { cage, bird } from '../kit.js';
import { screwBase, screwTop, tent } from '../fleet.js';
import * as old from '../contraptions.js';
// your three machines, and the ones their shadows belong to
export const SHADES = ['bleriot', 'wright', 'avion', 'phillips', 'zeppelin', 'gyroplane', 'henson', 'lilienthal', 'codykite', 'steamer', 'garnerin'];
export function hangar(art, Q) { return { bird: ornithopter(art), ...Object.fromEntries(SHADES.map(k => [k, old[k]()])), deck: screwBase(), screw: screwTop(), tent: tent(), cage: cage(), wren: bird(Q.low ? 1 : 2), size: { bleriot: 1.1, wright: 1.15, avion: 1.15, phillips: 1.05, zeppelin: 1.35, gyroplane: 1.1, henson: 1.15, lilienthal: 1.2, codykite: 1.15, steamer: 1.2, garnerin: 1.15 } }; }
