// ---------- GROUND: relief, paint and scenery of a stage, baked in strips while the party walks ----------
const GW = 2048, GH = 440, Z0 = 32, KX = 1, KY = .4545; // ring of ground columns, rows, zero height, slope of the sun
const h2 = (x, y, s = 0) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1534550002); h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
const mix = (a, b, t) => a + (b - a) * t, ss = (a, b, v) => { v = cl((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const vn = (x, y, s = 0) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); const a = h2(i, j, s), b = h2(i + 1, j, s), c = h2(i, j + 1, s), d = h2(i + 1, j + 1, s); return a + (b - a) * f + (c - a + (a - b - c + d) * f) * g; };
const fb = (x, y, s = 0) => .55 * vn(x, y, s) + .28 * vn(x * 2.1, y * 2.1, s + 1) + .17 * vn(x * 4.3, y * 4.3, s + 2);
const bay = (x, y) => ([0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5][(y & 3) * 4 + (x & 3)] + .5) / 16;
const crack = (x, y) => { const c = 11, i = Math.floor(x / c), j = Math.floor(y / c * 1.4); let a = 9e9, b = 9e9; for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const p = x - (i + u + h2(i + u, j + v, 150)) * c, q = y * 1.4 - (j + v + h2(i + u, j + v, 151)) * c, d = p * p + q * q; if (d < a) { b = a; a = d; } else if (d < b) b = d; } return Math.sqrt(b) - Math.sqrt(a); };
const colOf = x => { let a = Math.floor(x / 8); const e = a * 8 + h2(a, 1, 72) * 5; if (x < e) a--; const e0 = a * 8 + h2(a, 1, 72) * 5, e1 = (a + 1) * 8 + h2(a + 1, 1, 72) * 5; return [a, (x - e0) / (e1 - e0)]; };
// what the ground of a region is made of. back/front: what closes the road behind and before it
const LAND = {
  amber: { a: 'dirt', b: 'leafg', c: 'grass', d: 'dust', path: 'path', cliff: 'cliff', back: 38, front: 'open', haze: ['#e8b878', .5], abyss: ['#4a3a48', '#c89a78'], cloud: .5, air: 'leaves', shaft: .5 },
  frost: { a: 'snow', b: 'frostp', c: 'icef', d: 'snow', path: 'frostp', cliff: 'cliffi', back: 46, front: 'drop', haze: ['#bfe0f4', .65], abyss: ['#3c68a0', '#c8e8f6'], cloud: .4, air: 'snow', shaft: .25 },
  mire: { a: 'mudg', b: 'moor', c: 'bog', d: 'moor', path: 'bog', cliff: 'cliffm', back: 22, front: 'pools', water: 'mirew', haze: ['#8fae86', .6], abyss: ['#24383a', '#6c8a70'], cloud: .55, air: 'flies', shaft: .45 },
  mesa: { a: 'sand', b: 'sand2', c: 'sand', d: 'pave', path: 'pave', cliff: 'cliffs', back: 44, tier: 1, front: 'ledge', haze: ['#f4c890', .55], abyss: ['#7a4438', '#f0b880'], cloud: .3, air: 'dust', shaft: .15 },
  cinder: { a: 'cind', b: 'cind2', c: 'ash', d: 'cind2', path: 'cind2', cliff: 'clifff', back: 48, front: 'lava', water: 'lava', haze: ['#a8584a', .5], abyss: ['#2c1c24', '#a84a34'], cloud: .5, air: 'embers', shaft: .1 },
  sky: { a: 'turf', b: 'grass', c: 'chalk', d: 'turf', path: 'slab', cliff: 'cliffw', back: -99, front: 'drop', haze: ['#d4e8f8', .5], abyss: ['#5a94cc', '#f0f8fc'], cloud: .45, air: 'petals', shaft: .3 },
};
const HALL = { amber: { t: 'tileg', w: 'wallg', st: 'stone', pool: '', a: [.30, .30, .46], torch: [1, .62, .28] }, frost: { t: 'tilei', w: 'walli', st: 'stonei', pool: 'icef', a: [.36, .44, .60], torch: [.74, .88, 1] }, mire: { t: 'tilem', w: 'wallm', st: 'stonem', pool: 'mirew', a: [.32, .42, .42], torch: [.86, 1, .56] }, mesa: { t: 'tiles', w: 'walls', st: 'stones', pool: '', a: [.44, .32, .40], torch: [1, .72, .34] }, cinder: { t: 'tilef', w: 'wallf', st: 'stonef', pool: 'lava', a: [.40, .24, .30], torch: [1, .50, .22] }, sky: { t: 'tilew', w: 'wallw', st: 'stonew', pool: '', a: [.36, .40, .62], torch: [.80, .74, 1] } };
class Ground {
  /** o: region id, deep, seed, end (x of the last step), gates [x], gaps [x], nodes */
  constructor(o) {
    Object.assign(this, o); this.L = LAND[o.region]; this.H = HALL[o.region]; this.sx = o.seed * 977 % 60000; this.from = -176; this.to = this.from; this.max = o.end + 760; this.cols = new Int16Array(GW * GH); this.R = seeded(o.seed * 31 + (o.deep ? 9 : 4)); this.props = []; this.lights = []; this.buf = { a: new Uint8Array(16 * GH * 4), f: new Uint8Array(16 * GH) };
    for (const k of ['a', 'b', 'c', 'd', 'path', 'cliff', 'water']) this['m' + k] = ATLAS.id[this.L[k]] || 0; for (const k of ['t', 'w', 'st', 'pool']) this['h' + k] = ATLAS.id[this.H[k]] || 0; this.void = ATLAS.id.void; this.rubble = ATLAS.id[STYLE_ROCK[o.region]]; if (o.deep) this.hall(); else this.road();
  }
  back(x) { return 128 + 9 * Math.sin((x + this.sx) / 60) + (vn((x + this.sx) / 11, 0, 170) - .5) * 14 + (h2(colOf(x + this.sx)[0], 0, 171) - .5) * 9; }
  gap(x) { for (const g of this.gaps) if (Math.abs(x - g) < 60) return g; return 0; }
  /** the torn edge of a chasm; under the bridge it stays narrower than the bridge */
  torn(x, y, g) { const w = 33 + (vn(y * .07, x < g ? 3 : 7, 9) - .5) * 40 + (vn(y * .3, x < g ? 5 : 2, 4) - .5) * 12; return Math.abs(x - g) < (Math.abs(y - LANE) < 40 ? Math.min(41, w) : w); }
  // ---- height of the ground at a point
  height(x, y) {
    if (this.deep) { const al = this.alcove(x); if (y < (al ? 140 : 152)) return al ? 60 : 72; if (y >= 304) return this.hpool && y > 308 && y < 340 ? -8 : y < 308 ? 6 : -30; return 0; }
    const L = this.L, X = x + this.sx; if (this.gapd && this.torn(x, y, this.gapd)) return -Z0; const near = Math.abs(x - this.end - 70) < 130;
    if (L.back < 0) { const yb = 146 + (fb(X / 40, 0, 31) - .5) * 34; if (near && y < 138) return 44 + (h2(colOf(X)[0], 2, 73) * 7 | 0); if (y < yb) return -Z0; } else { const yc = this.yc; if (y < yc) { const s = h2(colOf(X)[0], 2, 73) * 7 | 0; if (L.tier && y < yc - 34 + (fb(X / 30, 0, 33) - .5) * 26) return L.back * 1.9 + s | 0; if (this.region === 'mire' && !near) return L.back - 6 + (s >> 1); return L.back + s; } if (y < yc + 6 && h2(X / 5 | 0, y / 3 | 0, 74) > .5) return 2 + (h2(X / 5 | 0, 1, 75) * 9 | 0); }
    if (y > 296) { const f = L.front, n = (fb(X / 44, 0, 35) - .5) * 40; if (f === 'drop' && y > 322 + n) return -Z0; if (f === 'ledge' && y > 318 + n * .8) return -16; if (f === 'lava' && y > 312 + n * .5 && y < 372 + n * .5) return -7; if (f === 'pools' && fb(X / 52, y / 30, 36) > .5 && y > 306) return -4; }
    if (this.region === 'mire' && y < 168 && y > this.yc + 8 && fb(X / 46, y / 20, 37) > .52) return -4; return 0;
  }
  alcove(x) { for (const a of this.alcoves) if (Math.abs(x - a) < 19) return true; return false; }
  // ---- paint of flat ground: [material, shade]
  paint(x, y, h) {
    const X = x + this.sx, b = bay(x, y), n = fb(X / 38, y / 26, 40), q = fb(X / 23, y / 17, 43), L = this.L, D = (b - .5) * .1; let m, v = (fb(X / 9, y / 7, 46) - .5) * .5 + (h2(X, y, 47) - .5) * .1;
    if (this.deep) return this.floor(x, y, h);
    if (h === -4 || h === -7) return [this.mwater, 0]; if (this.region === 'sky' && h > 0) return [this.mb, v]; m = n + D > .60 ? this.mb : n + D < .39 ? this.mc : q + D > .62 ? this.md : this.ma;
    if (h > 0 && this.region !== 'mesa') m = n > .5 ? this.mb : this.mc; const wob = (fb(X / 30, 3, 48) - .5) * 26, e = Math.abs(y - LANE - 2 - wob * .5) - (20 + (fb(X / 17, y / 9, 49) - .5) * 16);
    if (h === 0 && e + (b - .5) * 5 < 0) { m = this.mpath; v *= .7; v += .04; if (this.region === 'sky' || this.region === 'mesa') { const r = Math.floor(y / 11), o = (X + (r & 1) * 13) % 26, w = y % 11; if (h2((X + (r & 1) * 13) / 26 | 0, r, 50) < .28) { m = this.ma; } else v += (h2((X + (r & 1) * 13) / 26 | 0, r, 51) - .5) * .3 - (o < 1 || w === 0 ? .3 : 0) + (o < 2 && o >= 1 || w === 1 ? .1 : 0); } else for (const u of [-7, 8]) { const d = Math.abs(y - LANE - 2 - wob * .5 - u + Math.sin(X / 23) * 1.5); if (d < 1.6 && vn(X / 13, u, 52) > .32) v -= .15; else if (d < 2.8) v += .04; } }
    else if (h === 0 && e < 3) v -= .1; if (this.region !== 'sky' && this.region !== 'frost' && m !== this.mb && n > .47 && crack(X, y) < 1) v -= .16; if (m === this.mc && this.region === 'frost') { v += .1; if (crack(X * .6, y * .6) < .5) v += .22; if ((X * .5 + y) % 46 < 5) v += .2; }
    if (this.region === 'mesa' && m !== this.mpath) v += Math.sin(y * .9 + Math.sin(X / 16) * 2.2 + n * 9) * .09; if (this.region === 'cinder' && h === 0 && m === this.ma && crack(X * .55, y * .55) < .5 && fb(X / 50, y / 40, 53) > .55) return [ATLAS.id.lava, -.1]; return [m, v];
  }
  floor(x, y, h) {
    const X = x + this.sx, b = bay(x, y); if (h >= 60) return [this.void, 0]; if (h === 6) return [this.hst, (x % 30 < 1 ? -.3 : .1) + (h2(x / 30 | 0, 3, 60) - .5) * .2 + (y === 304 ? .15 : 0)]; if (h < -9) return [this.void, 0]; if (h < 0) return [this.hpool, 0];
    const r = Math.floor((y - 152) / 17), o = (r & 1) * 15, c = Math.floor((X + o) / 30), u = (X + o) - c * 30, w = (y - 152) - r * 17, big = h2(c, r, 61); let v = (big - .5) * .24 + (fb(X / 12, y / 8, 62) - .5) * .42 + (b - .5) * .05 - (u < 1 || w < 1 ? .34 : 0) + (u < 2 && u >= 1 || w === 1 ? .1 : 0), m = this.ht;
    if (big > .8 && crack(X * 1.2, y * 1.2) < .9) v -= .3; const d = Math.abs(y - LANE - 4); if (d < 24 && this.region !== 'mire') { const run = fb(X / 34, 5, 63) > .4; if (run && d < 20 && fb(X / 7, y / 5, 64) > .28) { m = ATLAS.id[RUG[this.region]]; v = (fb(X / 5, y / 3, 65) - .5) * .4 + (d > 16 ? .22 : 0) + (d > 13 && d < 16 ? -.18 : 0) - .04 + (d > 16 && d < 18 && X % 6 < 3 ? .25 : 0) + (d < 10 && Math.abs((X % 34) - 17) + d < 9 ? .16 : 0); } }
    if (this.region === 'mire' && fb(X / 40, y / 24, 66) > .57) return [ATLAS.id.mirew, 0]; if (this.region === 'mire' && fb(X / 40, y / 24, 66) > .53) v -= .16; if (this.region === 'frost' && fb(X / 40, y / 24, 67) > .58) { m = ATLAS.id.snow; v = .05 + (fb(X / 8, y / 6, 68) - .5) * .4; } if (this.region === 'cinder' && big > .55 && crack(X * .6, y * .6) < .4) return [ATLAS.id.lava, -.05]; if (y < 160) v -= (160 - y) * .02; return [m, v];
  }
  /** front of a wall or cliff. t: px under the edge, u: px above the foot */
  face(x, y, z, t, u) {
    const X = x + this.sx; if (this.deep) { if (y > 290) return [this.hst, -.12 - (t > 5 ? .1 : 0)]; const al = this.alcove(x); if (t < 5) return [this.hst, .22 - (t === 4 ? .3 : 0) + (h2(x / 13 | 0, 1, 80) - .5) * .12]; if (u < 6) return [this.hst, (u === 5 ? .2 : -.02) + (h2(x / 17 | 0, 2, 80) - .5) * .12]; const r = Math.floor(u / 7), c = Math.floor((X + (r & 1) * 7) / 14), a = X + (r & 1) * 7 - c * 14, w = u - r * 7; if (fb(X / 30, u / 16, 81) > .66 && this.region !== 'mesa') { return [ATLAS.id[{ amber: 'moss', frost: 'snowc', mire: 'moss', cinder: 'ash', sky: 'moss' }[this.region]], -.12 + (h2(X, u, 82) - .5) * .3]; } return [this.hw, (h2(c, r, 83) - .5) * .3 - (a < 1 || w < 1 ? .28 : 0) + (w === 6 ? .1 : 0) + (al ? -.14 : 0) + (fb(X / 20, u / 20, 84) - .5) * .2]; }
    const [a, q] = colOf(X), k = this.region === 'mesa' || this.region === 'sky' ? (vn(X / 40, (z + 40) / 5, 85) - .5) * .5 + (Math.floor((z + 40 + vn(X / 30, 0, 86) * 6) / 6) & 1 ? .06 : -.06) + (q < .1 ? -.18 : 0) : (q < .12 ? -.3 : .24 - q * .42); return [this.mcliff, k + (h2(a, 3, 76) - .5) * .12 + (vn(X / 2, z / 9, 77) - .5) * .3 - (vn(X / 14, z / 3, 78) > .66 ? .16 : 0) + (t < 2 ? .22 : 0) - (u < 5 ? .2 - u * .04 : 0)];
  }
  /** bakes 16 columns at this.to and hands them to put(x, w, a, f) */
  strip(put) {
    const { a, f } = this.buf, w = 16; a.fill(0); f.fill(32); for (let i = 0; i < a.length; i += 4) a[i] = this.void; for (let i = 0; i < w; i++) {
      const x = this.to + i, c = (x & GW - 1) * GH, C = this.cols; this.gapd = !this.deep && this.gap(x); if (!this.deep) this.yc = this.back(x); for (let y = 0; y < GH; y++) C[c + y] = this.height(x, y); let low = -1;
      for (let y = 0; y < GH; y++) {
        const h = C[c + y], r = y - h; let sh = 0, ao = 0; const pit = h <= -Z0 + 2 || this.deep && h < -9; if (!pit) for (let k = 2; k < 74; k += 1) { const xx = x - k, yy = y - k * KY | 0; if (yy < 0 || xx < this.from) break; if (C[(xx & GW - 1) * GH + yy] > h + k) { sh = 1; break; } }
        if (!pit) for (let k = 1; k < 7; k++) { if (y - k >= 0 && C[c + y - k] > h + 3) ao = Math.max(ao, 1 - k / 7); if (x - k >= this.from && C[(x - k & GW - 1) * GH + y] > h + 3) ao = Math.max(ao, .8 - k / 8); }
        const set = (row, m, v, z, n, fl) => { if (row < 0 || row >= GH) return; const p = (row * w + i) * 4; a[p] = m; a[p + 1] = cl(Math.round((v + .6) / 1.8 * 255), 0, 255); a[p + 2] = z + Z0; a[p + 3] = n; f[row * w + i] = fl; };
        if (pit) set(r, this.void, 0, h, 0, 32); else { const [m, v] = this.paint(x, y, h); set(r, m, v - .34 * ao, h, N_UP, 8 | (sh ? 4 : 0)); }
        const g = y + 1 < GH ? C[c + y + 1] : h, d = h - g; if (d > 0) for (let k = 0; k < d; k++) { const z = h - 1 - k, row = y - z; if (h <= -Z0 + 2) continue; const [m, v] = this.face(x, y, z, k, d - 1 - k); set(row, m, v, z, N_FRONT, 16 | (this.deep ? 0 : 0)); }
      }
    }
    put(this.to & GW - 1, w, a, f); this.to += w;
  }
  flat(x, y, r = 8) { const g = (a, b) => { this.gapd = !this.deep && this.gap(a); if (!this.deep) this.yc = this.back(a); return this.height(a, b); }, h = g(x, y); return h > -4 && Math.abs(g(x - r, y) - h) < 9 && Math.abs(g(x + r, y) - h) < 9 && Math.abs(g(x, y - r * .7) - h) < 9 && Math.abs(g(x, Math.min(GH - 1, y + r * .7)) - h) < 9 ? h : null; }
  add(k, x, y, o = {}) { const n = ATLAS.sprites[k].f.length, z = o.z ?? this.flat(x, y, o.r || 5); if (z === null) return null; const p = { k, f: o.f ?? (this.R() * n | 0), x: Math.round(x), y: Math.round(y), z, ...o }; p.z = z; this.props.push(p); return p; }
  light(x, y, z, r, c, k = 1, fl = 1) { const l = { x, y, z, r, c, k, fl, s: this.R() * 99 }; this.lights.push(l); return l; }
  road() {
    const g = this.region, R = this.R, end = this.end, lane = x => this.nodes.some(n => n.y && Math.abs(n.x - x) < 26), gate = x => Math.abs(x - end - 70) < 104, L = this.L;
    this.add(g + '_gate', end + 70, 172, { z: 0, tint: FLAME[g] }); this.light(end + 45, 178, 34, 90, HALL[g].torch); this.light(end + 96, 178, 34, 90, HALL[g].torch); for (const q of this.gaps) this.add('bridge', q, LANE + 1, { z: 0 });
    for (let x = -160; x < this.max; x += 9 + R() * 12) { const t = R(); if (L.back > 0) { const y = 26 + R() * 82, near = gate(x) && y > 60; if (!near) this.add(g + (t < .42 ? '_big' : t < .86 ? '_tree' : '_bush'), x, y, { r: 3 }); } else if (gate(x)) this.add(g + '_tree', x, 100 + R() * 26, { r: 3 }); }
    for (let x = -160; x < this.max; x += 14 + R() * 26) { if (gate(x)) continue; const t = R(), y = 150 + R() * 18; this.add(g + (t < .34 ? '_rock' : t < .62 ? '_bush' : t < .74 ? '_mush' : t < .84 ? '_log' : t < .95 ? '_tree' : '_big'), x, y, { r: 9 }); }
    for (let x = -160; x < this.max; x += 6 + R() * 13) { const y = R() < .5 ? 160 + R() * 28 : 254 + R() * 46; if (!lane(x) && !(gate(x) && y < 200)) this.add(g + (R() < .74 ? '_low' : '_stone'), x, y, { r: 4 }); if (R() < .3) this.add(g + '_low', x + 5, 196 + R() * 50, { r: 4 }); }
    for (let x = -160; x < this.max; x += 24 + R() * 40) { if (lane(x)) continue; const t = R(), y = 284 + R() * 22; this.add(g + (t < .36 ? '_bush' : t < .56 ? '_rock' : t < .7 ? '_log' : '_mush'), x, y, { r: 9 }); }
    if (L.front === 'open' || L.front === 'ledge' || L.front === 'pools') for (let x = -160; x < this.max; x += 26 + R() * 44) { const t = R(); this.add(g + (t < .5 ? '_tree' : t < .72 ? '_big' : t < .86 ? '_rock' : '_bush'), x, 352 + R() * 80, { r: 6 }); }
    if (L.front === 'lava') for (let x = -160; x < this.max; x += 30 + R() * 50) this.add(g + (R() < .5 ? '_rock' : '_big'), x, 392 + R() * 40, { r: 6 }); if (L.front === 'lava') for (let x = -100; x < this.max; x += 90) this.light(x, 345, 0, 90, [1, .42, .14], .7, .4);
    for (let i = 0; i < 4; i++) { const x = 120 + i * 300 + R() * 60, k = ['lamp', 'sign', 'fence', 'cart', 'lamp', 'fence'][R() * 6 | 0]; if (lane(x) || gate(x) || this.gaps.some(q => Math.abs(q - x) < 70)) continue; const p = this.add(k, x, k === 'cart' ? 276 : 182 - R() * 8, { r: 10 }); if (p && k === 'lamp') this.light(x + 4, p.y + 2, 28, 74, [1, .7, .34], .8); }
    this.camp = { x: -6, y: 170 }; if (this.add('tent', -52, 176, { r: 6 })) { this.add('camp', 14, 184, { r: 6 }); this.light(14, 188, 8, 84, [1, .6, .26], 1); }
  }
  hall() {
    const g = this.region, R = this.R, end = this.end, T = this.H.torch; this.alcoves = []; for (let x = -60, i = 0; x < this.max; x += 116, i++) { const near = this.gates.some(q => Math.abs(q.x - x - 58) < 30); if (!near && R() < .7) this.alcoves.push(x + 58); }
    for (const q of this.gates) { this.add(g + '_wallb', q.x, 191, { z: 0 }); this.add(g + '_wallf', q.x, 291, { z: 0 }); this.add(g + '_grate', q.x, 252, { z: 0, gate: q }); }
    const clear = (x, d = 16) => !this.gates.some(q => Math.abs(q.x - x) < d); for (let x = -60, i = 0; x < this.max; x += 116, i++) {
      if (clear(x)) this.add(g + '_pillar', x, 162, { z: 0 }); if (clear(x + 29, 12)) { this.add('torch', x + 29, 153, { z: 34, tint: FLAME[g] }); this.light(x + 29, 160, 46, 128, T); } if (clear(x + 87, 12)) { this.add('torch', x + 87, 153, { z: 34, tint: FLAME[g] }); this.light(x + 87, 160, 46, 128, T); }
      if (this.alcove(x + 58)) this.add(R() < .6 ? g + '_statue' : ['coffin', 'throne', 'chains'][R() * 2 | 0] === 'coffin' ? 'coffin' : g + '_statue', x + 58, 150, { z: 0 }); else if (clear(x + 58, 20)) this.add(g + '_banner', x + 58, 153, { z: 22 });
    }
    const J = ['barrel', 'crate', 'urn', 'bones', 'urn', 'bones', g + '_stone', g + '_rock']; for (let x = -120; x < this.max; x += 20 + R() * 40) if (clear(x, 24)) this.add(J[R() * J.length | 0], x, 166 + R() * 12, { r: 4 }); for (let x = -120; x < this.max; x += 24 + R() * 46) if (clear(x, 24)) this.add(J[R() * J.length | 0], x, 276 + R() * 22, { r: 4 }); for (let x = -100; x < this.max; x += 60 + R() * 70) if (clear(x)) this.add('bones', x, 200 + R() * 50, { r: 4 });
    for (let x = 60; x < this.max; x += 232) if (clear(x, 24)) { this.add('brazier', x, 296, { z: 0, tint: FLAME[g] }); this.light(x, 300, 30, 140, T, .95); } if (this.region === 'cinder') for (let x = -60; x < this.max; x += 80) this.light(x, 324, 0, 80, [1, .42, .14], .7, .3);
    this.add('exit', end + 70, 172, { z: 0 }); this.light(end + 70, 186, 30, 170, [1, .92, .68], 1.3, .1);
  }
}
const FLAME = { frost: 5, mire: 6, sky: 7 };
const STYLE_ROCK = { amber: 'rock', frost: 'rocki', mire: 'rockm', mesa: 'rocks', cinder: 'rockf', sky: 'cliffw' }, RUG = { amber: 'red', frost: 'blue', mire: 'green', mesa: 'teal', cinder: 'red', sky: 'violet' };
const octN = (x, y, z) => { const n = Math.abs(x) + Math.abs(y) + Math.abs(z), u = x / n, v = z / n; return Math.round((u + 1) * 7.5) << 4 | Math.round((v + 1) * 7.5); }, N_UP = octN(0, .02, 1), N_FRONT = octN(0, 1, 0);
