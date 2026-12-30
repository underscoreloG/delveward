// ---------- SIM: the rules. No DOM, no Math.random, no clock: Node can play it ----------
const seeded = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, near = (v, t, d) => v < t ? Math.min(t, v + d) : Math.max(t, v - d), sum = a => a.reduce((x, y) => x + y, 0);
const regionOf = s => Math.floor((s - 1) / PER) % REGIONS.length, loopOf = s => Math.floor((s - 1) / PER / REGIONS.length), isKeeper = s => s % PER === 0;
let UID = 1;
/** What is saved. */
function newSave(seed = 1) { return { v: 1, seed, stage: 1, best: 1, gold: 0, shards: 0, renown: 0, party: [], camp: {}, legacy: {}, scrolls: { fire: 1 }, bag: [], stats: {}, all: {}, hold: false, auto: true, bestEver: 1, time: 0, tips: {} }; }
const newHero = (id, name) => ({ id, name: name || CLASS[id].names[0], lv: 1, gear: {}, temper: { arm: 0, mail: 0, charm: 0 }, tal: {} });
class Game {
  constructor(sv) { this.sv = sv; this.rand = seeded((sv.seed || 1) * 7919 + (sv.time | 0)); this.t = 0; this.events = []; this.foes = []; this.shots = []; this.pets = []; this.heroes = []; this.fervor = 0; this.frenzy = 0; this.calm = 0; this.lastTap = -9; this.buffs = {}; this.weak = null; this.weakIn = 5; this.squire = 0; this.goldLog = []; this.shield = 0; if (sv.party.length) this.enter(); }
  ev(type, o = {}) { if (this.events.length < 400) this.events.push({ type, ...o }); }
  // ---- numbers
  get deedN() { let n = 0; for (const d of DEEDS) n += this.deedTier(d); return n; }
  deedTier([k, , first, up, tiers]) { const v = k === 'stage' ? this.sv.bestEver : (this.sv.all[k] || 0); let n = 0; while (n < tiers && v >= this.deedGoal(first, up, n)) n++; return n; }
  deedGoal(first, up, n) { const v = first * up ** n, p = 10 ** Math.max(0, Math.floor(Math.log10(v)) - 1); return Math.round(v / p) * p; }
  camp(k) { return this.sv.camp[k] || 0; } leg(k) { return this.sv.legacy[k] || 0; }
  count(k, n = 1) { this.sv.stats[k] = (this.sv.stats[k] || 0) + n; this.sv.all[k] = (this.sv.all[k] || 0) + n; this.dirty = 1; }
  affix(h, k) { let v = 0; for (const s in h.gear) for (const [a, n] of h.gear[s].af || []) if (a === k) v += n; return v / 100; }
  slotK(h, s) { const g = h.gear[s]; return (1 + (g ? SLOTS[s].per * (g.lv + 1) * RAR[g.r].k : 0)) * (1 + TEMPER * (h.temper[s] || 0)); }
  /** all the numbers of one hero, cached until something changes */
  stat(h) {
    if (h._s && !this.dirty) return h._s; const c = CLASS[h.id], T = k => h.tal[k] || 0, all = (1 + .015 * this.deedN) * 1.25 ** this.leg('vet'), g = LV_UP ** (h.lv - 1);
    return h._s = { hp: c.hp * g * this.slotK(h, 'mail') * (1 + .08 * T('grit')) * (1 + .12 * this.camp('food')) * 1.25 ** this.leg('vet'), dmg: c.dmg * g * this.slotK(h, 'arm') * (1 + .07 * T('edge')) * (1 + .12 * this.camp('whet')) * all, def: c.def, rate: c.rate * (1 + .04 * T('haste') + this.affix(h, 'haste')), crit: .05 + (c.crit || 0) + .03 * T('keen') + this.affix(h, 'crit'), skill: this.slotK(h, 'charm') * (1 + .12 * T('focus')), charge: (1 + .03 * T('focus') + this.affix(h, 'charge')) * (1 + .06 * this.camp('glass')), leech: (c.leech || 0) + this.affix(h, 'leech'), boss: 1 + this.affix(h, 'boss'), spec: T('spec') * c.spec[2] / 100 };
  }
  fresh() { if (this.dirty) { for (const h of this.sv.party) h._s = null; this.dirty = 0; for (const h of this.sv.party) this.stat(h); for (const u of this.heroes) { const s = this.stat(u.h), k = u.hp / u.max; u.max = s.hp; u.hp = u.down ? 0 : k * u.max; } this._gold = null; } }
  get goldK() { return this._gold ??= (1 + .12 * this.camp('purse')) * 1.4 ** this.leg('gild') * (1 + .015 * this.deedN) * (1 + sum(this.sv.party.map(h => this.affix(h, 'gold') + (h.id === 'rogue' ? .1 + this.stat(h).spec : 0)))); }
  get dps() { return sum(this.sv.party.map(h => { const s = this.stat(h); return s.dmg * s.rate * (1 + Math.min(1, s.crit)); })); }
  get tapDmg() { return this.dps * TAP.share * (1 + .2 * this.camp('hand')) * (1 + sum(this.sv.party.map(h => this.affix(h, 'tap')))); }
  lvCost(h, n = 1) { let c = 0; for (let i = 0; i < n; i++) c += LV_COST * LV_COST_UP ** (h.lv - 1 + i); return Math.ceil(c); }
  lvMax(h) { let n = 0, c = 0; while (n < 500 && (c += LV_COST * LV_COST_UP ** (h.lv - 1 + n)) <= this.sv.gold) n++; return n; }
  campCost(k) { return Math.ceil(CAMP[k].cost * CAMP[k].up ** this.camp(k)); } legCost(k) { return Math.round(LEGACY[k].cost * LEGACY[k].up ** this.leg(k)); }
  temperCost(h, s) { return Math.ceil(TEMPER_COST * TEMPER_UP ** (h.temper[s] || 0)); }
  points(h) { return Math.floor(h.lv / TAL_EVERY) - sum(Object.values(h.tal)); }
  get seats() { return 4 + this.leg('seat'); }
  renownFor(stage = this.sv.best) { return stage < RETIRE_AT ? 0 : Math.floor(4 * 1.105 ** (stage - RETIRE_AT)); }
  foeBase(s = this.sv.stage) { const late = 1.03 ** Math.max(0, s - 30); return { hp: FOE_HP * FOE_HP_UP ** (s - 1) * late, dmg: FOE_DMG * FOE_DMG_UP ** (s - 1), gold: GOLD * GOLD_UP ** (s - 1) }; }
  // ---- what the player buys. Each returns true if it happened
  pay(k, c) { if (this.sv[k] < c) return false; this.sv[k] -= c; this.dirty = 1; return true; }
  level(i, n = 1) { const h = this.sv.party[i]; if (!h || n < 1 || !this.pay('gold', this.lvCost(h, n))) return false; h.lv += n; this.fresh(); this.ev('level', { i }); return true; }
  buyCamp(k) { const c = CAMP[k]; if (c.max && this.camp(k) >= c.max || this.sv.best < c.at || !this.pay('gold', this.campCost(k))) return false; this.sv.camp[k] = this.camp(k) + 1; this.fresh(); this.ev('buy'); return true; }
  buyLegacy(k) { const c = LEGACY[k]; if (c.max && this.leg(k) >= c.max || !this.pay('renown', this.legCost(k))) return false; this.sv.legacy[k] = this.leg(k) + 1; this.fresh(); this.ev('buy'); return true; }
  talent(i, k) { const h = this.sv.party[i], t = TALENTS.find(q => q[0] === k); if (!t || this.points(h) < 1 || t[3] && (h.tal[k] || 0) >= t[3]) return false; h.tal[k] = (h.tal[k] || 0) + 1; this.dirty = 1; this.fresh(); this.ev('buy'); return true; }
  has(id) { return !CLASS[id].renown || !!this.sv.legacy['c_' + id]; }
  unlock(id) { if (this.has(id) || !this.pay('renown', CLASS[id].renown)) return false; this.sv.legacy['c_' + id] = 1; this.ev('buy'); return true; }
  temper(i, s) { const h = this.sv.party[i]; if (!this.pay('shards', this.temperCost(h, s))) return false; h.temper[s] = (h.temper[s] || 0) + 1; this.fresh(); this.ev('temper', { i }); return true; }
  // ---- gear
  score(g) { return SLOTS[g.s].per * (g.lv + 1) * RAR[g.r].k * (1 + .06 * (g.af || []).length) + (g.af || []).length * .015; }
  gain(g) { const h = this.sv.party.find(q => q.id === g.c); return h ? this.score(g) - (h.gear[g.s] ? this.score(h.gear[g.s]) : 0) : -1; }
  makeItem(luck = 0) {
    const R = this.rand, p = this.sv.party, h = p[R() * p.length | 0], s = ['arm', 'mail', 'charm'][R() * 3 | 0], lv = this.sv.stage + (R() < .25 ? 1 : 0), L = 1 + luck + .09 * this.camp('lens') + .12 * this.leg('luck'), w = RAR.map((r, i) => r.w * L ** i); let q = R() * sum(w), r = 0; while (r < 4 && (q -= w[r]) > 0) r++;
    const af = [], keys = Object.keys(AFFIX); for (let i = 0; i < [0, 1, 1, 2, 3][r]; i++) { const k = keys.splice(R() * keys.length | 0, 1)[0], [, a, b] = AFFIX[k]; af.push([k, Math.round((a + (b - a) * R()) * (1 + r * .12))]); }
    const N = NOUN[s === 'arm' ? h.id : s]; return { id: UID++, c: h.id, s, lv, r, af, n: `${TITLE[r][R() * 4 | 0]} ${N[R() * N.length | 0]}`, at: this.sv.time };
  }
  find(g, x, y) { this.count('items'); this.ev('item', { g, x, y }); if (this.gain(g) > 0) { const old = this.sv.bag.findIndex(q => q.c === g.c && q.s === g.s); if (old >= 0) { if (this.gain(this.sv.bag[old]) >= this.gain(g)) return this.scrap(g); this.scrap(this.sv.bag.splice(old, 1)[0]); } this.sv.bag.push(g); } else this.scrap(g); }
  scrap(g) { const n = Math.ceil(RAR[g.r].sh * (1 + g.lv * .12)); this.sv.shards += n; return n; }
  equip(id) { const i = this.sv.bag.findIndex(g => g.id === id); if (i < 0) return false; const g = this.sv.bag.splice(i, 1)[0], h = this.sv.party.find(q => q.id === g.c); if (!h) return false; if (h.gear[g.s]) this.scrap(h.gear[g.s]); h.gear[g.s] = g; this.dirty = 1; this.fresh(); this.ev('equip', { i: this.sv.party.indexOf(h), g }); return true; }
  earn(n, x, y, big) { n *= this.goldK * (this.buffs.greed > 0 ? 3 : 1) * (this.buffs.luck > 0 ? 2 : 1); this.sv.gold += n; this.count('gold', n); this.goldLog.push([this.sv.time, n]); if (this.goldLog.length > 600) this.goldLog.splice(0, 200); this.ev('gold', { n, x, y, big }); }
  /** gold per second over the last ten minutes of play */
  get income() { const from = this.sv.time - 600, l = this.goldLog.filter(q => q[0] > from); if (l.length < 5) return this.sv.income || 0; const span = Math.max(60, this.sv.time - l[0][0]); return sum(l.map(q => q[1])) / span; }
  get awayCap() { return 8 + this.camp('watch') + 2 * this.leg('rest'); } get awayK() { return .5 + .05 * this.camp('watch') + .1 * this.leg('rest'); }
  // ---- places
  start(ids, names = []) { const sv = this.sv; sv.party = ids.slice(0, this.seats).map((id, i) => newHero(id, names[i])).sort((a, b) => CLASS[a.id].pos - CLASS[b.id].pos); sv.stage = Math.max(1, Math.min(this.leg('maps') * 3 + 1, Math.max(1, Math.floor(sv.bestEver * .75)))); sv.best = sv.stage; if (sv.stage > 1) { sv.gold = 260 * GOLD_UP ** (sv.stage - 1); } this.dirty = 1; this.fresh(); this.enter(); }
  retire() { const n = this.renownFor(); if (!n) return 0; const sv = this.sv; this.count('retire'); sv.renown += n; Object.assign(sv, { stage: 1, best: 1, gold: 0, shards: 0, party: [], camp: {}, scrolls: { fire: 1 }, bag: [], stats: {}, hold: false, income: 0 }); this.goldLog = []; this.heroes = []; this.foes = []; this.pets = []; this.shots = []; this.buffs = {}; this.dirty = 1; return n; }
  /** sets up the road (or the dungeon) of the current stage */
  enter(deep = false) {
    const sv = this.sv, s = sv.stage; this.fresh(); this.deep = deep; this.region = regionOf(s); const R = this.map = seeded(s * 131 + (deep ? 77 : 0) + (sv.stats.runs || 0) * 17); this.x = deep ? 40 : 60; this.nodes = []; this.foes = []; this.shots = []; this.weak = null; this.phase = 'march'; this.pt = 0; this.tries = 0;
    let x = deep ? 250 : 330; const packs = deep ? 3 : 4; this.gaps = !deep && ['frost', 'sky'].includes(REGIONS[this.region].id) ? [x + 300 * (1 + (s & 1)) + 118] : []; for (let i = 0; i < packs; i++) { this.nodes.push({ type: 'pack', x, elite: i === packs - 1 ? 1 : R() < .16 ? 1 : 0 }); if (!deep) { if (i > 0 || s > 1) { const q = R(), kind = i === 0 ? (q < .5 ? 'chest' : 'vein') : q < .26 ? 'chest' : q < .5 ? 'vein' : q < .68 ? 'shrine' : q < .8 ? 'cage' : ''; if (kind && x < 1300 && !this.gaps.some(q => Math.abs(q - x - 150) < 90)) this.nodes.push({ type: kind, x: x + 150, y: kind === 'chest' ? 268 : kind === 'vein' ? 270 : kind === 'cage' ? 172 : 168, hp: { chest: 3, vein: 10, cage: 5, shrine: 1 }[kind], id: UID++ }); } else this.nodes.push({ type: 'chest', x: x + 150, y: 268, hp: 3, id: UID++ }); } x += deep ? 340 : 300; }
    if (deep) { this.nodes.push({ type: 'boss', x: x + 50 }); this.gates = this.nodes.slice(0, 3).map(n => ({ x: n.x + 150, open: 0 })); this.end = x + 330; } else { this.gates = []; this.end = x + 40; } this.nodes.sort((a, b) => a.x - b.x);
    this.heroes = sv.party.map((h, i) => { const st = this.stat(h), old = this.heroes.find(u => u.h === h), y = LANE + [2, -24, 24, -12, 35][i], q = { uid: UID++, h, i, id: h.id, hero: 1, r: 8, x: this.x - 26 * i - (deep ? 60 : 70), y, hp: st.hp, max: st.hp, cd: .3 * i, at: 9, ch: old ? old.ch : 0, wait: 0, down: 0, st: 'walk', stt: 0, flash: 0, stun: 0, fy: y }; q.px = q.x; q.py = q.y; return q; });
    this.pets = []; for (const u of this.heroes) if (u.id === 'beast') this.pet(u, 'wolf', Infinity);
    this.ev('place', { deep });
  }
  pet(u, kind, life) { const st = this.stat(u.h), p = { uid: UID++, pet: kind, own: u, r: 9, x: u.x + 14, y: u.y + 12, hp: st.hp * .7, max: st.hp * .7, cd: 0, at: 9, st: 'walk', stt: 0, flash: 0, stun: 0, life, h: u.h, id: kind }; p.px = p.x; p.py = p.y; this.pets.push(p); return p; }
  spawn(n) {
    const g = REGIONS[this.region], R = this.map, b = this.foeBase(), out = [], add = (id, x, y, k = {}) => { const f = FOE[id], q = { uid: UID++, foe: 1, pack: n, id, x, y, r: f.r, f, hp: b.hp * f.hp * (k.hp || 1), dmg: b.dmg * f.dmg * (k.dmg || 1), gold: b.gold * (k.gold || 1), cd: R() * .8, at: 9, st: 'idle', stt: R() * 2, flash: 0, stun: 0, wind: 0, windIn: WIND.every * .7, elite: k.elite, boss: k.boss, big: k.big, name: k.name, spd: 1, rise: n.type === 'boss' ? 1 : 0 }; q.max = q.hp; q.px = q.x; q.py = q.y; out.push(q); return q; };
    if (n.type === 'boss') { const kp = isKeeper(this.sv.stage), K = kp ? KEEPER : BOSS; add(kp ? g.boss : g.big, n.x + 40, LANE + 4, { ...K, boss: 1, big: !kp, name: kp ? g.bossName : g.bigName }); if (!kp) for (let i = 0; i < 2; i++) add(g.foes[i], n.x + 10, LANE + (i ? 28 : -24)); }
    else { const c = 3 + (this.sv.stage > 3 ? 1 : 0) + (R() * 2 | 0) + this.camp('bait') - (n.elite ? 1 : 0), main = g.foes[R() * 3 | 0]; for (let i = 0; i < c; i++) { const id = R() < .55 ? main : g.foes[R() * 3 | 0], f = FOE[id]; add(id, n.x + (f.rng ? 46 : 0) + (R() - .5) * 60, YMIN + 4 + (i + .5) / c * (YMAX - YMIN - 8), n.elite && i === 0 ? { ...ELITE, elite: 1 } : {}); } }
    this.foes.push(...out);
  }
  thief() { const b = this.foeBase(), q = { uid: UID++, foe: 1, id: 'thief', thief: 1, x: this.x + 330, y: YMAX + 8, r: 9, f: FOE.thief, hp: 6, max: 6, dmg: 0, gold: b.gold * 9, cd: 9, at: 9, st: 'walk', stt: 0, flash: 0, stun: 0, spd: 1, t: 0 }; q.px = q.x; q.py = q.y; this.foes.push(q); this.ev('thief', { x: q.x, y: q.y }); }
  // ---- fighting
  alive() { return this.heroes.filter(u => !u.down); }
  /** the pack being fought; the next one waits further on and takes no part */
  enemies() { return this.foes.filter(f => f.hp > 0 && !f.thief && f.pack === this.node); }
  hurt(f, dmg, o = {}) {
    if (f.hp <= 0) return; if (f.thief) { if (!o.tap) return; dmg = 1; } else { if (f.stun > 0 && f.boss) dmg *= 1.5; } f.hp -= dmg; if (!(f.fcd > 0)) { f.flash = .07; f.fcd = .24; } if (o.push && !f.boss) f.x += o.push; this.ev('hit', { x: f.x, y: f.y, n: dmg, crit: o.crit, tap: o.tap, by: o.by, r: f.r, id: f.id, uid: f.uid, thief: f.thief });
    if (f.hp <= 0) this.kill(f, o);
  }
  kill(f, o) {
    f.hp = 0; f.st = 'down'; f.stt = 0; const R = this.rand; this.ev('kill', { x: f.x, y: f.y, id: f.id, boss: f.boss, elite: f.elite, big: f.big, r: f.r, thief: f.thief, uid: f.uid }); if (this.weak && this.weak.f === f) this.weak = null;
    if (f.thief) { this.count('imps'); this.earn(f.gold, f.x, f.y, 1); if (R() < .5) this.scroll(f.x, f.y); return; } this.count('kills'); this.earn(f.gold, f.x, f.y, f.boss); const dbl = this.buffs.gleam > 0 ? 2 : 1, find = (1 + .08 * this.camp('sack')) * dbl;
    if (f.boss) { this.count('bosses'); this.find(this.makeItem(.5), f.x, f.y); if (R() < .4 * dbl) this.scroll(f.x, f.y); } else if (R() < (f.elite ? .3 : .045) * find) this.find(this.makeItem(f.elite ? .25 : 0), f.x, f.y); if (R() < .018 * (1 + .15 * this.camp('scribe')) * dbl) this.scroll(f.x, f.y);
  }
  scroll(x, y) { const k = Object.keys(SCROLLS)[this.rand() * 5 | 0]; this.sv.scrolls[k] = Math.min(9, (this.sv.scrolls[k] || 0) + 1); this.ev('scroll', { k, x, y }); }
  strike(u, f, k = 1, o = {}) { const s = this.stat(u.h), R = this.rand, crit = R() < s.crit + (o.crit || 0); let d = s.dmg * k * (crit ? 2 : 1) * this.might * (f.boss ? s.boss : 1) * (.9 + R() * .2); if (u.pet) d *= u.pet === 'wolf' ? .75 * (1 + s.spec) : .7 * (1 + s.spec); this.hurt(f, d, { crit, by: u.id, push: o.push, skill: o.skill }); if (s.leech && !u.pet) this.heal(u, d * s.leech, 1); }
  get might() { return (1 + this.fervorK * (FERVOR.dmg + .05 * this.camp('drum'))) * (this.buffs.might > 0 ? 1.4 : 1); }
  get fervorK() { return this.frenzy > 0 ? 1.3 : this.fervor / 100; }
  get pace() { return (1 + this.fervorK * FERVOR.haste) * (this.buffs.wind > 0 ? 1.3 : 1); }
  heal(u, n, quiet) { if (u.down || u.hp >= u.max) return; u.hp = Math.min(u.max, u.hp + n); if (!quiet) this.ev('heal', { x: u.x, y: u.y, n }); }
  raise(u, k = .4) { if (!u.down) return; u.down = 0; u.hp = u.max * k; u.st = 'idle'; u.ups = 0; this.ev('raise', { x: u.x, y: u.y }); }
  wound(u, d, f) {
    if (u.hp <= 0) return; const def = u.pet ? 1 : CLASS[u.id].def; d *= (this.shield > 0 ? .5 : 1) * (this.buffs.ward > 0 ? .65 : 1) / def * (.9 + this.rand() * .2); u.hp -= d; if (!(u.fcd > 0)) { u.flash = .07; u.fcd = .24; } this.ev('wound', { x: u.x, y: u.y, n: d, i: u.i, pet: u.pet });
    if (u.id === 'warden' && f && this.stat(u.h).spec) this.hurt(f, d * this.stat(u.h).spec * 3, { by: 'thorns' });
    if (u.hp <= 0) { u.hp = 0; if (u.pet) { u.st = 'down'; u.stt = 0; if (u.pet === 'wolf') u.back = 14; else u.life = 0; return; } u.down = 1; u.st = 'down'; u.stt = 0; u.ups = 0; this.ev('fall', { x: u.x, y: u.y, i: u.i }); }
  }
  shoot(u, t, kind, o) { this.shots.push({ id: UID++, kind, x: u.x + (u.foe ? -1 : 1) * 10, y: u.y, z: u.foe ? 14 * (u.big ? 1.6 : 1) + (u.boss && !u.big ? 26 : 0) : 15, t: 0, to: t, v: { arrow: 460, fire: 300, frost: 260, toxic: 230, bolt: 900 }[kind] || 320, own: u, ...o }); this.ev('shoot', { kind, x: u.x, y: u.y }); }
  skill(i, byHand) {
    const u = this.heroes[i]; if (!u || u.down || u.ch < 1 || this.phase !== 'fight') return false; const F = this.enemies(); if (!F.length) return false; const c = CLASS[u.id], s = this.stat(u.h), k = s.skill * (byHand ? 1.35 : 1), D = (f, q, o) => this.strike(u, f, q * k, { skill: 1, ...o }); u.ch = 0; u.wait = 0; u.at = 0; u.hit = 1; if (byHand) { this.count('skills'); this.stoke(10); }
    this.ev('skill', { id: u.id, i, x: u.x, y: u.y, byHand, to: F.slice(0, 12).map(f => [f.x, f.y]) });
    if (u.id === 'warden') { this.shield = 6 * Math.min(2, k ** .4); for (const f of F) { f.taunt = 6; if (Math.abs(f.x - u.x) < 110) D(f, 2.2, { push: 8 }); if (!f.boss) f.stun = Math.max(f.stun, 1); } }
    else if (u.id === 'cleric') { for (const q of this.heroes) { if (q.down) this.raise(q, .4); this.heal(q, q.max * .5 * Math.min(1.6, k ** .3) * (1 + s.spec)); } for (const f of F) D(f, 1.4); }
    else if (u.id === 'ranger') for (const f of F) { for (let n = 0; n < 3; n++) this.later(.25 + n * .16 + this.rand() * .1, () => D(f, 1.5)); }
    else if (u.id === 'pyro') { const b = F.reduce((a, f) => { const n = F.filter(q => Math.abs(q.x - f.x) < 60).length + (f.boss ? 3 : 0); return n > a[1] ? [f, n] : a; }, [F[0], 0])[0], x = b.x, y = b.y; this.ev('meteor', { x, y }); this.later(.7, () => { this.ev('boom', { x, y }); for (const f of this.enemies()) if (Math.abs(f.x - x) < 85) D(f, 6.5, { push: 6 }); }); }
    else if (u.id === 'rogue') { const t = F.reduce((a, f) => f.hp > a.hp ? f : a); for (let n = 0; n < 10; n++) this.later(n * .08, () => { const f = t.hp > 0 ? t : this.enemies()[0]; if (f) { D(f, 1.05, { crit: .2 }); this.ev('slash', { x: f.x, y: f.y }); } }); }
    else if (u.id === 'beast') for (let n = 0; n < 5; n++) this.later(n * .14, () => { this.ev('stampede', { y: YMIN + n * 17 }); for (const f of this.enemies()) D(f, 1.15, { push: 5 }); });
    else if (u.id === 'storm') for (let n = 0; n < 8; n++) this.later(n * .13, () => { const e = this.enemies(); if (!e.length) return; const f = e[this.rand() * e.length | 0]; this.ev('bolt', { x: f.x, y: f.y, sky: 1 }); D(f, 2.6); });
    else if (u.id === 'grave') for (let n = 0; n < 3; n++) { const p = this.pet(u, 'bones', 14); p.x = p.px = u.x + 24 + n * 12; p.y = p.py = LANE + (n - 1) * 22; p.max = p.hp = u.max * .5; this.ev('dig', { x: p.x, y: p.y }); }
    return true;
  }
  later(t, f) { (this.queue ||= []).push([this.t + t, f]); }
  stoke(n) { if (this.frenzy > 0) return; this.calm = 0; this.fervor += n; if (this.fervor >= 100) { this.fervor = 0; this.frenzy = 8; this.ev('frenzy'); } }
  // ---- what the player's hand does. tap: {foe} uid, {hero} index, {node} id or nothing
  tap(o = {}) {
    if (this.sv.time - this.lastTap < TAP.gap) return false; this.lastTap = this.sv.time; const f = o.foe && this.foes.find(q => q.uid === o.foe && q.hp > 0 && (q.thief || q.pack === this.node));
    if (o.hero !== undefined) { const u = this.heroes[o.hero]; if (u && u.down && this.phase === 'fight') { u.ups = (u.ups || 0) + 1; this.ev('pump', { x: u.x, y: u.y, k: u.ups / 7 }); if (u.ups >= 7) this.raise(u, .4); this.stoke(FERVOR.miss); return true; } }
    if (o.node) { const n = this.nodes.find(q => q.id === o.node && q.hp > 0); if (n && Math.abs(n.x - this.x) < 420) { this.touch(n, 1); return true; } }
    this.count('taps'); if (!f) { if (this.phase === 'fight') this.stoke(FERVOR.miss); this.ev('miss', o.at || {}); return false; }
    let k = 1, weak = false; if (this.weak && this.weak.f === f && o.weak) { weak = true; k = WEAK.k; this.weak = null; this.count('weak'); this.stoke(12); if (!f.boss) f.stun = Math.max(f.stun, WEAK.stun); this.ev('weak', { x: f.x, y: f.y, r: f.r }); }
    if (f.wind > 0) { f.need -= weak ? 4 : 1; if (f.need <= 0) { f.wind = 0; f.stun = WIND.stun; f.windIn = WIND.every; this.count('breaks'); this.stoke(25); this.ev('break', { x: f.x, y: f.y }); } }
    this.stoke(FERVOR.tap); this.hurt(f, this.tapDmg * k * (this.frenzy > 0 ? 2 : 1) * (f.boss ? 1 : 1), { tap: 1, crit: weak, push: f.boss ? 0 : 1.5 }); return true;
  }
  touch(n, d) { // chests, veins, cages, shrines
    n.hp -= d; const b = this.foeBase(), x = n.x, y = n.y; this.ev('touch', { kind: n.type, x, y, left: n.hp });
    if (n.type === 'vein') { const g = Math.max(1, Math.round((1 + this.sv.stage * .1) * (n.hp <= 0 ? 4 : 1))); this.sv.shards += g; this.count('ore', g); this.ev('shard', { n: g, x, y }); }
    if (n.hp > 0) return; n.done = 1; if (n.type === 'chest') { this.count('chests'); this.earn(b.gold * 9, x, y, 1); if (this.rand() < .5 * (this.buffs.gleam > 0 ? 2 : 1)) this.find(this.makeItem(.3), x, y); this.ev('chest', { x, y }); }
    if (n.type === 'cage') { this.scroll(x, y); const h = this.sv.party.reduce((a, q) => q.lv < a.lv ? q : a); h.lv++; this.dirty = 1; this.fresh(); this.ev('freed', { x, y, i: this.sv.party.indexOf(h) }); }
    if (n.type === 'shrine') { const k = Object.keys(BLESS), a = []; while (a.length < 3) a.push(k.splice(this.map() * k.length | 0, 1)[0]); n.offer = a; this.offer = { list: a, until: this.t + 14 }; this.ev('shrine', { x, y }); }
  }
  bless(k) { if (!this.offer || !this.offer.list.includes(k)) return false; this.offer = null; this.buffs[k] = 90; this.ev('bless', { k }); return true; }
  read(k) {
    if (!(this.sv.scrolls[k] > 0)) return false; const F = this.enemies(); if ((k === 'fire' || k === 'frost') && (!F.length || this.phase !== 'fight')) return false; this.sv.scrolls[k]--; this.count('reads'); this.ev('read', { k, x: this.x });
    if (k === 'fire') for (const f of F) this.later(this.rand() * .7, () => { if (f.hp > 0) { this.ev('boom', { x: f.x, y: f.y, small: 1 }); this.hurt(f, this.dps * (f.boss ? 7 : 5), { by: 'fire' }); } }); if (k === 'frost') { for (const f of F) { f.stun = Math.max(f.stun, f.boss ? 3 : 5); f.ice = f.stun; if (f.wind > 0) { f.wind = 0; f.windIn = WIND.every; } } } if (k === 'mend') for (const u of this.heroes) { this.raise(u, 1); this.heal(u, u.max); } if (k === 'greed') this.buffs.greed = 25; if (k === 'fury') { this.fervor = 0; this.frenzy = 8; this.ev('frenzy'); } return true;
  }
  // ---- one step
  step() {
    const dt = STEP, sv = this.sv; if (!sv.party.length) return; this.t += dt; sv.time += dt; this.pt += dt; this.fresh(); if (this.queue) { const q = this.queue.filter(e => e[0] <= this.t); if (q.length) { this.queue = this.queue.filter(e => e[0] > this.t); for (const e of q) e[1](); } }
    for (const k in this.buffs) if ((this.buffs[k] -= dt) <= 0) delete this.buffs[k]; this.shield = Math.max(0, this.shield - dt); if (this.frenzy > 0) this.frenzy = Math.max(0, this.frenzy - dt); this.calm += dt; if (this.calm > FERVOR.wait + .15 * this.camp('drum')) this.fervor = Math.max(0, this.fervor - FERVOR.fade * dt); if (this.offer && this.offer.until < this.t) this.offer = null;
    if (sv.bag.length) for (const g of sv.bag) if (sv.time - g.at > 14) { this.equip(g.id); break; }
    if (this.leg('quarter') && (this.qt = (this.qt || 0) + dt) > .5) { this.qt = 0; let b = 0; sv.party.forEach((h, i) => { if (this.lvCost(h) < this.lvCost(sv.party[b])) b = i; }); this.level(b); }
    for (const l of [this.heroes, this.pets, this.foes]) for (const u of l) { u.px = u.x; u.py = u.y; u.stt += dt; u.at += dt; u.flash = Math.max(0, u.flash - dt); u.fcd = (u.fcd || 0) - dt; u.cd -= dt; if (u.stun > 0) u.stun -= dt; if (u.ice > 0) u.ice -= dt; if (u.taunt > 0) u.taunt -= dt; }
    const P = this.phase; if (P === 'march') this.march(dt); else if (P === 'fight') this.fight(dt); else if (P === 'gate' || P === 'leave') this.exit(dt); else if (P === 'loot') { this.form(dt, 0); if (this.pt > 2.6) { this.phase = 'leave'; this.pt = 0; } } else if (P === 'wipe') { if (this.pt > 3) { sv.stats.runs = (sv.stats.runs || 0) + 1; this.fervor = 0; if (!sv.hold) sv.stage = Math.max(1, sv.stage - 1); this.enter(); } }
    for (const s of this.shots) this.fly(s, dt); this.shots = this.shots.filter(s => !s.gone); this.foes = this.foes.filter(f => f.hp > 0 || f.stt < 30); this.pets = this.pets.filter(p => !(p.pet === 'bones' && (p.life -= dt) <= 0)); for (const p of this.pets) if (p.back > 0 && (p.back -= dt) <= 0) { p.hp = p.max; p.st = 'walk'; }
    for (const f of this.foes) if (f.thief && f.hp > 0) { f.t += dt; f.x += (f.t < 1.5 ? -130 : f.t < 5 ? Math.sin(f.t * 3) * 40 : 150) * dt + (this.moving || 0); f.y = YMAX + 8 + Math.sin(f.t * 5) * 5; f.st = 'walk'; if (f.t > 9) { f.hp = 0; f.stt = 99; this.ev('escaped', { x: f.x, y: f.y }); } }
  }
  speed() { return 62 * (1 + .07 * this.camp('boots')) * (this.buffs.wind > 0 ? 1.3 : 1); }
  /** heroes walk back to their place in the line */
  form(dt, v) { this.heroes.forEach((u, i) => { if (u.down) return; const tx = this.x - i * 25, d = tx - u.x, s = v + cl(d * 2.2, -70, 90), go = Math.abs(d) > 1.5 || v > 0; if (go) { u.x += s * dt; u.y = near(u.y, u.fy, 34 * dt); } if (u.at > .5) u.st = go && (v > 0 || Math.abs(d) > 4) ? 'walk' : 'idle'; }); this.pets.forEach((p, i) => { if (p.hp <= 0) return; const tx = this.x + 26 - (p.pet === 'wolf' ? 0 : 40 + i * 14), d = tx - p.x, s = v + cl(d * 2, -80, 100); p.x += s * dt; p.y = near(p.y, LANE + 20 - i * 12, 30 * dt); p.st = Math.abs(s) > 8 ? 'walk' : 'idle'; }); }
  march(dt) {
    for (const u of this.heroes) { if (u.down && this.pt > .5) this.raise(u, .4); this.heal(u, u.max * (.03 + .004 * this.camp('salve')) * dt, 1); if (!u.down) u.ch = Math.min(1, u.ch + dt / CLASS[u.id].skill[1] * this.stat(u.h).charge * .3); } for (const p of this.pets) if (p.hp > 0) p.hp = Math.min(p.max, p.hp + p.max * .1 * dt);
    const v = this.heroes.some(u => u.down) ? 0 : this.speed(); this.moving = v * dt; this.x += v * dt; this.form(dt, v);
    if (!this.deep && sv_rare(this, dt)) this.thief();
    for (const n of this.nodes) { if (n.used) continue; if (n.type === 'pack' || n.type === 'boss') { if (!n.up && n.x - this.x < 460) { n.up = 1; this.spawn(n); } if (n.x - this.x < 128) { n.used = 1; this.node = n; this.phase = 'fight'; this.pt = 0; this.moving = 0; this.weakIn = 3 + this.rand() * 3; for (const f of this.foes) f.rise = 0; this.ev(n.type === 'boss' ? 'boss' : 'fight', { x: n.x, name: this.foes.find(f => f.boss)?.name }); return; } } else if (this.x > n.x + 30) { n.used = 1; if (n.type === 'chest' && !n.done && this.heroes.some(u => u.id === 'rogue')) this.touch(n, 9); } }
    if (this.x >= this.end) { this.phase = this.deep ? 'leave' : 'gate'; this.pt = 0; this.moving = 0; this.ev(this.deep ? 'leave' : 'gate', { x: this.end }); }
  }
  exit(dt) { // into the gate on the road, or up the stairs at the end of the dungeon
    let left = 0; const deep = this.deep, gx = deep ? this.end + 70 : this.end + 70, gy = deep ? LANE - 44 : 170; this.heroes.concat(this.pets).forEach((u, i) => { if (u.gone || u.pet && u.hp <= 0) return; if (u.down) this.raise(u, .4); left++; u.st = 'walk'; const w = Math.max(0, this.pt - (u.pet ? .6 : u.i * .28)), k = 74 * dt; if (!w) { u.st = 'idle'; return; } const dx = gx - u.x; if (Math.abs(dx) > 3) { u.x += Math.sign(dx) * Math.min(k, Math.abs(dx)); if (dx < 46) u.y = near(u.y, gy + 14, k * .7); } else { u.y -= k * .75; if (u.y < gy) u.gone = 1; } });
    if (!left || this.pt > 7) { if (deep) this.clear(); else this.enter(true); }
  }
  clear() { const sv = this.sv; sv.stats.runs = (sv.stats.runs || 0) + 1; if (!sv.hold) { sv.stage++; } if (sv.stage > sv.best) sv.best = sv.stage; if (sv.stage > sv.bestEver) { sv.bestEver = sv.stage; this.dirty = 1; } this.ev('clear', { stage: sv.stage }); this.enter(); }
  target(u, list) { let b = null, m = 1e9; for (const f of list) { if (f.hp <= 0) continue; const d = Math.abs(f.x - u.x) + Math.abs(f.y - u.y) * .8 - (f.wind > 0 ? 20 : 0); if (d < m) { m = d; b = f; } } return b; }
  walk(u, tx, ty, v, dt) { const dx = tx - u.x, dy = ty - u.y, d = Math.hypot(dx, dy); if (d < 1) return true; const k = Math.min(1, v * dt / d); u.x += dx * k; u.y += dy * k; return d < 3; }
  fight(dt) {
    const F = this.enemies(), A = this.alive(), all = A.concat(this.pets.filter(p => p.hp > 0)), pace = this.pace, R = this.rand; this.moving = 0;
    if (!A.length) { this.phase = 'wipe'; this.pt = 0; this.ev('wipe'); return; }
    if (!F.length) { if (this.pt < .2) return; const heal = .22 + .06 * this.camp('salve'); for (const u of this.heroes) this.heal(u, u.max * heal, 1); this.shield = 0; this.weak = null; const g = this.gates.find(q => !q.open); if (g && this.node.type === 'pack') { g.open = 1; this.ev('open', { x: g.x }); } if (this.node.type === 'boss') { this.phase = 'loot'; this.pt = 0; this.count('chests'); this.earn(this.foeBase().gold * (isKeeper(this.sv.stage) ? 40 : 14), this.node.x + 96, LANE - 26, 1); this.find(this.makeItem(isKeeper(this.sv.stage) ? 1.2 : .4), this.node.x + 96, LANE - 26); this.ev('bigchest', { x: this.node.x + 96, y: LANE - 26 }); } else { this.phase = 'march'; this.pt = 0; this.ev('won'); } return; }
    // weak spots, and the squire
    if (this.weak) { if ((this.weak.t -= dt) <= 0 || this.weak.f.hp <= 0) this.weak = null; } else if ((this.weakIn -= dt) <= 0) { this.weakIn = WEAK.every * (.75 + R() * .5); const f = F.find(q => q.boss) || F.find(q => q.elite) || F[R() * F.length | 0]; this.weak = { f, t: WEAK.life, a: R() * 6.28 }; this.ev('mark', { x: f.x, y: f.y }); }
    if (this.leg('squire')) { this.squire += dt * this.leg('squire'); if (this.squire >= 1) { this.squire--; const f = F[0]; this.hurt(f, this.tapDmg, { tap: 1 }); this.stoke(1.4); } }
    // heroes and pets
    for (const u of all) {
      if (u.stun > 0) continue; const c = u.pet ? { rate: u.pet === 'wolf' ? 1.1 : .9 } : CLASS[u.id], s = this.stat(u.h); if (!u.pet) { u.ch = Math.min(1, u.ch + dt / c.skill[1] * s.charge * pace); if (u.ch >= 1 && this.sv.auto) { u.wait += dt; if (u.wait > (F.some(f => f.boss) || F.length > 1 ? 2.5 : 5)) this.skill(u.i, 0); } }
      if (u.id === 'cleric') { const w = A.reduce((a, q) => q.hp / q.max < a.hp / a.max ? q : a); if (u.cd <= 0 && w.hp / w.max < .72) { u.cd = 1 / (s.rate * pace) * 1.3; u.at = 0; u.hit = 1; this.heal(w, s.dmg * 3.1 * (1 + s.spec)); this.ev('pray', { x: w.x, y: w.y, fx: u.x, fy: u.y }); continue; } }
      if (u.at < .42 && u.hit === 0) { if (u.at > .2) { u.hit = 1; const f = u.tg; if (f && f.hp > 0) this.blow(u, f, c, s); } u.st = 'atk'; continue; } const f = this.target(u, F); if (!f) continue; const rng = c.rng; u.tg = f;
      const reach = f.r + (c.reach || 0) + 12; let ok; if (rng) { ok = Math.abs(f.x - u.x) < rng; if (!ok) this.walk(u, f.x - rng + 6, u.y, 70, dt); else if (f.x - u.x < 46 && !f.boss && u.x > this.x - 120) this.walk(u, u.x - 30, u.fy, 40, dt); } else { const lane = u.fy ?? (u.pet === 'wolf' ? LANE + 36 : LANE + (u.uid % 3 - 1) * 22), ty = cl(lane, f.y - 32, f.y + 34), tx = f.x - reach + Math.abs(ty - f.y) * .3; ok = Math.abs(tx - u.x) < 7 && Math.abs(u.y - ty) < 5; if (!ok) this.walk(u, tx, ty, u.pet ? 110 : 88, dt); }
      if (ok && u.cd <= 0) { u.cd = 1 / ((u.pet ? c.rate * s.rate / CLASS[u.own.id].rate : s.rate) * pace); u.at = 0; u.hit = 0; u.st = 'atk'; } else if (u.at > .42) u.st = ok ? 'idle' : 'walk';
    }
    this.push(all, dt);
    // foes
    for (const f of F) {
      if (f.stun > 0) { f.st = 'hurt'; continue; } const c = f.f;
      if (f.boss) { if (f.wind > 0) { f.st = 'wind'; if ((f.wind -= dt) <= 0) { f.windIn = WIND.every; f.at = 0; f.hit = 1; this.ev('slam', { x: f.x, y: f.y, id: f.id }); for (const u of all) this.wound(u, f.dmg * WIND.dmg, f); } continue; } if ((f.windIn -= dt) <= 0 && Math.abs(f.x - this.x) < 160) { f.wind = WIND.time; f.need = WIND.taps; this.ev('wind', { x: f.x, y: f.y, id: f.id }); continue; } }
      if (f.at < .5 && f.hit === 0) { if (f.at > .26) { f.hit = 1; const t = f.tg; if (t && t.hp > 0) { if (c.shot && Math.abs(t.x - f.x) > 40) this.shoot(f, t, c.shot, { dmg: f.dmg }); else this.wound(t, f.dmg, f); this.ev('bite', { x: f.x, y: f.y, id: f.id }); } } f.st = 'atk'; continue; }
      let t = f.tg, m = -1; if (!t || t.hp <= 0 || f.re < this.t) { f.re = this.t + 1.4; for (const u of all) { const th = (u.pet ? 1.6 : CLASS[u.id].threat) * (f.taunt > 0 && u.id === 'warden' ? 20 : 1), q = th / (30 + Math.abs(u.x - f.x) + Math.abs(u.y - f.y)); if (q > m) { m = q; t = u; } } f.tg = t; } if (!t) continue;
      const reach = f.r + 11 + (c.reach || 0), dx = f.x - t.x, row = f.boss ? 0 : (f.uid % 3 - 1) * 20, far = f.boss ? 0 : (f.uid % 2) * 12; let ok; if (c.rng) ok = dx < c.rng; else ok = dx < reach + 5 + far && dx > -reach && Math.abs(f.y - t.y - row) < (f.boss ? 13 : 5); if (!ok) { this.walk(f, c.rng ? t.x + c.rng - 8 : t.x + reach + far, c.rng ? f.y : cl(t.y + row, YMIN, YMAX), c.spd * f.spd, dt); }
      if (ok && f.cd <= 0) { f.cd = 1 / (c.rate * (f.elite ? 1.1 : 1)); f.at = 0; f.hit = 0; f.st = 'atk'; } else if (f.at > .5) f.st = ok ? 'idle' : 'walk';
    }
    this.push(F, dt);
  }
  push(l, dt) { for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const a = l[i], b = l[j], dx = b.x - a.x, dy = (b.y - a.y) * 1.5, m = (a.r + b.r) * .85, d = Math.hypot(dx, dy); if (d < m) { const k = (m - d) / m * 46 * dt, s = dy || (a.uid < b.uid ? 1 : -1), wa = a.boss ? 0 : 1, wb = b.boss ? 0 : 1; a.y = cl(a.y - Math.sign(s) * k * wa, YMIN, YMAX); b.y = cl(b.y + Math.sign(s) * k * wb, YMIN, YMAX); a.x -= Math.sign(dx) * k * .4 * wa; b.x += Math.sign(dx) * k * .4 * wb; } } }
  blow(u, f, c, s) {
    const kind = { ranger: 'arrow', pyro: 'fire', storm: 'bolt' }[u.id]; this.ev('swing', { id: u.id, x: u.x, y: u.y, pet: u.pet }); if (!kind) { this.strike(u, f, 1, { push: u.id === 'warden' ? 2 : 0 }); return; }
    if (kind === 'bolt') { let k = 1; const hit = [f]; let p = f; this.ev('bolt', { fx: u.x + 14, fy: u.y, x: f.x, y: f.y }); this.strike(u, f, 1); for (let n = 0; n < c.chain; n++) { const q = this.enemies().filter(e => !hit.includes(e) && Math.abs(e.x - p.x) + Math.abs(e.y - p.y) < 95)[0]; if (!q) break; k *= .62; hit.push(q); this.ev('bolt', { fx: p.x, fy: p.y, x: q.x, y: q.y }); this.strike(u, q, k * (1 + s.spec)); p = q; } return; }
    this.shoot(u, f, kind, { hero: 1 }); if (u.id === 'ranger' && this.rand() < s.spec) this.later(.1, () => { if (!u.down) this.shoot(u, f.hp > 0 ? f : this.enemies()[0] || f, kind, { hero: 1 }); });
  }
  fly(s, dt) {
    const t = s.to, dx = t.x - s.x, dy = t.y - s.y, d = Math.hypot(dx, dy), k = s.v * dt; s.t += dt; s.ox = s.x; s.oy = s.y; if (d > k && s.t < 3) { s.x += dx / d * k; s.y += dy / d * k; s.z += ((t.foe ? Math.min(30, t.r * .9 + 4) : 14) - s.z) * dt * 5; return; } s.gone = 1; s.x = t.x; s.y = t.y; this.ev('land', { kind: s.kind, x: t.x, y: t.y, z: s.z }); if (t.hp <= 0) { if (!s.hero || s.kind !== 'fire') return; }
    if (s.hero) { const c = CLASS[s.own.id], st = this.stat(s.own.h); if (t.hp > 0) this.strike(s.own, t, 1); if (c.splash) for (const f of this.enemies()) if (f !== t && Math.hypot(f.x - t.x, f.y - t.y) < c.splash + f.r) this.strike(s.own, f, .5 * (1 + st.spec)); } else this.wound(t, s.dmg, s.own);
  }
}
/** a thief shows up about once every two stages, never on the first */
function sv_rare(g, dt) { if (g.sv.stage < 2 || g.x < 300 || g.x > 1100 || g.hadThief === g.sv.stats.runs + ':' + g.sv.stage) return false; if (g.rand() < dt / 40) { g.hadThief = g.sv.stats.runs + ':' + g.sv.stage; return true; } return false; }
