import { ornithopter, jet, shuttle, chopper, probe, dart, station, drone } from '../machine.js';
import { cage, bird } from '../kit.js';
import { screwBase, screwTop, tent, capsule, submarine } from '../fleet.js';
export function hangar(art, Q) { return { bird: ornithopter(art), jet: jet(), shuttle: shuttle(), chopper: chopper(), probe: probe(), dart: dart(), station: station(), drone: drone(), swift: bird(2), deck: screwBase(), screw: screwTop(), tent: tent(), capsule: capsule(), submarine: submarine(), cage: cage(), wren: bird(Q.low ? 1 : 2), size: { jet: .95, shuttle: 1.35, chopper: 1.25, probe: 1.05, dart: 1.7, station: .95, drone: 1.25, swift: 7.5, capsule: 1.05, submarine: 1.0 } }; }
