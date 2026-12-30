import { HEROES, heroFrames } from './units.mjs'; import { sheet } from './preview.mjs';
const w = process.argv[2]; if (w === 'heroes') { const l = []; for (const h in HEROES) { const f = heroFrames(h), g = n => f.find(q => q.name === n); for (const n of ['idle0', 'walk0', 'walk2', 'walk4', 'atk0', 'atk1', 'atk2', 'hurt0', 'down0']) l.push(g(n)); } sheet(l, 'out/heroes.png', { cols: 18, scale: 2 }); }
import { FOES, foeFrames } from './units.mjs';
if (w === 'foes') { const l = []; for (const id of Object.keys(FOES).slice(0, 24)) { const f = foeFrames(id), g = n => f.find(q => q.name === n); for (const n of ['idle0', 'walk1', 'atk2']) l.push(g(n)); } sheet(l, 'out/foes.png', { cols: 12, scale: 2 }); }
if (w === 'bosses') { const l = []; for (const id of Object.keys(FOES).slice(24)) { const f = foeFrames(id), g = n => f.find(q => q.name === n); for (const n of ['idle0', 'atk1', 'atk2', 'down0']) l.push(g(n)); } sheet(l, 'out/bosses.png', { cols: 4, scale: 2 }); }
import { PROPS } from './props.mjs'; import { clear, bake, rng } from './vox.mjs';
export const propFrames = id => { const [n, f, o = {}] = PROPS[id]; return Array.from({ length: n }, (_, i) => { clear(); let h = 7; for (const c of id) h = h * 31 + c.charCodeAt(0) | 0; f(rng(h + i * 101), i); return bake(id + i, o); }); };
if (w === 'props') { const re = new RegExp(process.argv[3]), l = Object.keys(PROPS).filter(k => re.test(k)).flatMap(propFrames); sheet(l, 'out/' + (process.argv[4] || 'props') + '.png', { cols: +process.argv[5] || 8, scale: 2 }); }

import { ICONS } from './icons.mjs'; if (w === 'icons') { const l = Object.keys(ICONS).map(id => { clear(); ICONS[id](); return bake(id, { shadow: 0, float: 1 }); }); sheet(l, 'out/icons.png', { cols: 12, scale: 4 }); }
