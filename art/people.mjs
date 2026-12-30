// People: limbs that taper and bend, a chest wider than the waist, round heads with a face. x forward, y to the viewer, z up.
import { T, ell, limb, line, dot, paint, box, s, tp, clamp, mix, h2, ball } from './vox.mjs';
const joint = (a, b, l1, l2, dir) => { const dx = b[0] - a[0], dz = b[1] - a[1], d = Math.min(Math.hypot(dx, dz), l1 + l2 - .01) || .01, k = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - k * k)), u = dx / (Math.hypot(dx, dz) || 1), v = dz / (Math.hypot(dx, dz) || 1); return [a[0] + u * k - v * h * dir, a[1] + v * k + u * h * dir]; };
const P0 = { feet: [[2.4, 0], [-2.4, 0]], bob: 0, lean: 0, hand: [5, 13], off: [4, 13], wa: .9, sway: 0, blink: 0, draw: 0, spark: 0 };
export function person(o, pose = {}) {
  const p = { ...P0, ...pose }, big = o.head ?? 1, thin = o.thin ?? 1, fat = o.fat ?? 1, L = p.lean, hz = 9.5 + p.bob, hip = [L * .15, hz], ch = [L * .55 + .2, hz + 6.4], hd = [L * .95 + .9, hz + 12.6 + (big - 1) * 2.5];
  T.k = o.k || 1; T.f = o.f || 1; if (p.down) { T.a = -1.5; T.x = 9 * T.k * T.f * T.f; T.z = 2.6 * T.k; T.x = -11 * T.k; }
  const top = o.top || 'cblue', leg = o.leg || 'cbrown', boot = o.boot || 'black', skin = o.skin || 'skin', sl = o.sleeve || top;
  // cape and long hair hang behind, so they come first
  if (o.cape) { const a = [ch[0] - 2.2, ch[1] + 2], b = [ch[0] - 5 - p.sway, hz + 1], c = [ch[0] - 6.5 - p.sway * 1.9, 2.5 + Math.abs(p.sway) * .6]; limb([[a[0], -.6, a[1]], [b[0], -.6, b[1]], [c[0], -.6, c[1]]], [1.9, 2.5, 3], t => [o.cape, t > .85 ? 1 : t < .2 ? 1 : -1 + Math.round(Math.sin(t * 9) * .8)], .5); }
  // legs
  const legs = (i, y, d) => { const f = p.feet[i], a = [hip[0] + (i ? -.8 : .8), hz], b = [f[0], f[1] + 1.8], kn = joint(a, b, 4.7, 4.4, -1); limb([[a[0], y, a[1]], [kn[0], y, kn[1]], [b[0], y, b[1]]], [2 * thin * fat ** .5, 1.55 * thin, 1.15 * thin], [leg, d], .8); limb([[mix(kn[0], b[0], .55), y, mix(kn[1], b[1], .55)], [b[0], y, b[1]]], [1.55 * thin, 1.4 * thin], [boot, d + 1], .85); ell([f[0] + 1, y, f[1] + .9], [2.3, 1.3, 1.1], [boot, d]); };
  legs(1, -1.1, -2);
  // far arm
  const arm = (h, y, d, back) => { const a = [ch[0] + (back ? .8 : -.4), ch[1] + .4], e = joint(a, h, 4, 4, 1); limb([[a[0], y, a[1]], [e[0], y, e[1]], [h[0], y, h[1]]], [1.65 * thin, 1.35 * thin, 1.1 * thin], [sl, d], .85); if (o.glove) limb([[mix(e[0], h[0], .4), y, mix(e[1], h[1], .4)], [h[0], y, h[1]]], [1.5, 1.35], [o.glove, d], .85); ell([h[0], y, h[1]], [1.3, 1.1, 1.3], [o.glove || skin, d]); };
  const off = [p.off[0] + L * .5, p.off[1] + p.bob], hand = [p.hand[0] + L * .5, p.hand[1] + p.bob];
  arm(off, -1.8, -2, 1);
  if (o.shield) shield(o, off, p);
  if (o.bow) bow(o, off, p, hand);
  if (o.off) weapon(o.off, off, -1.8, p.wo ?? p.wa, o, p);
  if (!o.robe) legs(0, 1, 0);
  // body
  const waist = 2.7 * fat, chest = (o.chest ?? 3.9) * fat ** .7;
  for (let i = 0; i <= 14; i++) { const t = i / 14, r = t < .7 ? mix(waist, chest, t / .7) : mix(chest, 2.2, (t - .7) / .3); ell([mix(hip[0], ch[0], t) + (t > .5 ? .3 : 0), 0, hz - .8 + t * 9], [r, 1.75 * fat ** .6, .8], (u, v, w) => [top, (u > .35 ? 1 : u < -.5 ? -2 : 0) + (o.fold && Math.abs(u - .1) < .18 ? 2 : 0)]); }
  if (o.robe) { const h = Math.max(1.5, hz - 1); for (let i = 0; i <= 16; i++) { const t = i / 16, z = hz - t * (hz - 1), r = mix(2.8, 4.4 + Math.abs(p.feet[0][0] - p.feet[1][0]) * .16, t), x = hip[0] + (p.feet[0][0] + p.feet[1][0]) * .5 * t - p.sway * t * 1; ell([x, 0, z], [r, mix(1.7, 2.1, t), .8], (u, v, w) => [o.robe, t > .9 ? 2 : (u > .3 ? 1 : u < -.55 ? -2 : 0) + (Math.abs(((u + 1) * 2.4) % 1 - .5) < .14 ? -2 : 0)]); } const f = p.feet[0]; if (f[1] < 1.5) ell([f[0] + 1, 1.6, .8], [2, 1, .9], boot); }
  if (o.skirt) for (let i = 0; i <= 5; i++) ell([hip[0] - p.sway * i * .08, .2, hz - i * .7], [2.9 + i * .28, 1.9, .7], (u) => [o.skirt, u > .3 ? 1 : u < -.5 ? -2 : Math.abs((u * 3) % 1) < .2 ? -2 : 0]);
  if (o.plate) for (let i = 0; i <= 8; i++) { const t = i / 8; ell([ch[0] + .4, .5, ch[1] - 3.6 + t * 5.2], [3.6 * fat ** .7 * (t < .3 ? .82 + t * .6 : 1), 1.8, .8], (u, v) => [o.plate, u > .2 && u < .6 ? 2 : u < -.4 ? -2 : 0]); }
  if (o.belt) { ell([hip[0], .3, hz + .2], [3.1 * fat, 2, .8], [o.belt, 0]); const q = tp([hip[0] + 1.4, 0, hz + .2]); paint(hip[0] + 1.6, hz + .3, ['brass', 3]); }
  if (o.sash) limb([[ch[0] - 2.6, 1.7, ch[1] + 1.6], [hip[0] + 2.4, 1.8, hz + 1.4]], [.8, .8], o.sash, .6);
  if (o.fur) for (let i = -3; i <= 3; i++) ell([ch[0] + i * 1.1, .4, ch[1] + 2.4 - Math.abs(i) * .35], [1.3, 1.8, 1.2], [o.fur, i > 1 ? 1 : i < -1 ? -2 : 0]);
  head(o, p, hd, big, skin);
  if (o.quiver) { limb([[ch[0] - 3.4, .8, ch[1] - 4], [ch[0] - 5.4, .8, ch[1] + 2.6]], [1.4, 1.5], 'cbrown', .8); for (const i of [0, 1, 2]) line([ch[0] - 6.4 + i, 1, ch[1] + 3.6], [ch[0] - 7.6 + i * 1.1, 1, ch[1] + 6.4], i === 1 ? 'red' : 'cream'); }
  // near arm with what it holds
  if (o.weapon && !o.bow) weapon(o.weapon, hand, 2, p.wa, o, p);
  arm(hand, 2, 1);
  if (o.pauldron) { ell([ch[0] - .6, 2, ch[1] + 1.1], [2.4, 1.6, 2], (u, v, w) => [o.pauldron, w > .2 ? 2 : w < -.4 ? -2 : 0]); }
  T.k = 1; T.a = 0; T.x = T.z = 0; T.f = 1;
}
function head(o, p, [x, z], big, skin) {
  const R = 3.7 * big, st = o.hair || 'none', hc = o.hc || 'hbrown', H = (a, b, m) => paint(x + a * big, z + b * big, m), sw = p.sway;
  if (o.neck !== 0) limb([[x - .8, 0, z - 4.6 * big], [x - .4, 0, z - 2]], [1.4, 1.4], [skin, -2], .8);
  // hair that falls behind the head
  if (st === 'long' || st === 'braid') limb([[x - 2 * big, -.2, z + 1], [x - 3.6 * big - sw * .5, 0, z - 3], [x - 4.2 * big - sw * 1.3, .2, z - (st === 'braid' ? 10 : 8)]], [2.4 * big, 2, st === 'braid' ? .9 : 1.2], t => [hc, st === 'braid' && (t * 9 | 0) % 2 ? -2 : t > .6 ? -1 : 0], .7);
  if (st === 'pony') limb([[x - 2.6 * big, 0, z + 1], [x - 5.4 * big - sw * .4, 0, z + .4], [x - 6.6 * big - sw, .2, z - 5]], [1.4, 1.6, .7], t => [hc, t > .6 ? -1 : 1], .8);
  if (o.beard && o.beard !== 'long') ell([x + 1.4, .4, z - 3 * big], [2.4, 1.5, 2], [o.beard, 0]);
  // the skull: face in front, hair behind and on top
  const bone = o.skull, face = bone ? 'bone' : skin;
  ell([x, 0, z], [R, 1.7 * big, 3.6 * big], (u, v, w) => { const hair = st !== 'none' && (w > .42 - (u > .2 ? .06 : 0) || u < -.18 - (w < -.4 ? .25 : 0)); return hair ? [hc, w > .55 ? 2 : u < -.6 ? -1 : 0] : [face, w < -.62 ? -1 : u > .55 ? 1 : 0]; });
  if (bone) { ell([x + 1.2, .2, z - 3.1 * big], [2.2, 1.3, 1], ['bone', -1]); for (const i of [0, 1, 2]) H(i, -2.4, 'black'); }
  else ell([x + 3.5 * big, .3, z - .9 * big], [.9, .8, .8], [skin, 1]); // nose
  if (st !== 'none' && !o.hat) { // locks that break the round shape
    const tuft = st === 'wild' ? [[-3, 3, -5.2, 5.4], [-1, 3.6, -1.8, 7], [1, 3.4, 2, 6.4], [2.6, 2.6, 4.8, 4.8], [-3.6, 1, -6.4, 2], [-3.4, -1, -5.8, -1.4]] : [[-3, 2.6, -4.6, 2.8], [0, 3.4, 1.2, 4.6], [2.4, 2.8, 4, 2.2], [-3.4, .4, -4.4, -1]];
    for (const [a, b, c, d] of tuft) limb([[x + a * big, .2, z + b * big], [x + c * big, .2, z + d * big]], [1.3 * big, .55], [hc, b > 2 ? 2 : 0], .8); limb([[x + 1.4 * big, 1.5, z + 3 * big], [x + 3.3 * big, 1.6, z + 1.2 * big]], [1, .6], [hc, 1], .6); }
  // eyes: two, seen three-quarter
  if (!o.noeyes) { const e = bone ? (o.eyec || 'redeye') : o.eyec || 'eye'; for (const a of [.9, 2.9]) { if (bone) { H(a, .4, 'black'); H(a, -.4, 'black'); } H(a, 0, p.blink ? [skin, -3] : e); if (!p.blink && !bone && big >= 1 && !o.eyec) H(a, -.9 / big, e); } if (!bone && !o.eyec) { H(1.9, -2.2, [skin, -4]); } }
  if (o.beard === 'long') limb([[x + 1.6, 1, z - 2.4 * big], [x + 2.2, 1.4, z - 5.6 * big], [x + 1.6 - sw * .2, 1.4, z - 9]], [2.2, 2, .7], t => [hc, t > .5 ? 1 : 0], .7);
  if (o.ears === 'long') limb([[x - .6 * big, 1.4, z], [x - 4.6 * big, 1.6, z + 2 * big]], [1, .5], [skin, 0], .7);
  if (o.ears === 'elf') limb([[x - .8, 1.6, z], [x - 3, 1.7, z + 1.6]], [.9, .5], [skin, 1], .7);
  if (o.tusk) for (const a of [1, 2.8]) { H(a, -2, 'bone'); H(a, -1.4, 'bone'); }
  const hm = o.hat, m = o.hm || 'armor';
  if (hm === 'hood') { ell([x - .6, -.1, z + .4], [4.4 * big, 1.9 * big, 4.2 * big], (u, v, w) => u > .12 && w < .52 && w > -.8 && v > -.3 ? undefined : [m, w > .5 ? 2 : u < -.5 ? -1 : 0]); limb([[x - 3 * big, 0, z + 2 * big], [x - 5.6 * big - sw * .5, 0, z + 1 * big]], [1.8, .6], [m, 0], .8); if (o.shade) for (let a = 0; a < 4; a++) for (let b = -2; b < 2; b++) if (!((a === 1 || a === 3) && b === 0)) H(a, b, 'black'); }
  if (hm === 'helm' || hm === 'greathelm') { ell([x, 0, z + 1 * big], [4.2 * big, 1.9 * big, 3.7 * big], (u, v, w) => w < -.08 && u > -.3 && hm === 'helm' ? undefined : w < -.95 ? undefined : [m, w > .4 ? 2 : u < -.5 ? -2 : 0]); for (let a = -4; a <= 4; a++) H(a, .7, [m, 3]); if (hm === 'greathelm') { for (let a = 0; a <= 4; a++) H(a, 0, 'black'); if (o.visor) { H(1, 0, o.visor); H(3, 0, o.visor); } for (const a of [1, 3]) H(a, -2, 'black'); } else for (let b = 0; b > -4; b--) H(-1.4, b, [m, 0]); if (o.plume) limb([[x - .5, 0, z + 4.4 * big], [x - 3.6, 0, z + 6.6 * big], [x - 7 - sw, 0, z + 3 * big]], [1, 1.6, .7], t => [o.plume, t > .6 ? -1 : 1], .7); }
  if (hm === 'wizard') { ell([x, .2, z + 2.2 * big], [6.2 * big, 2.2 * big, 1], (u, v, w) => [m, w > 0 ? 1 : -1]); limb([[x - .3, 0, z + 2.6 * big], [x - 1.4, 0, z + 7 * big], [x - 4.6 - sw * .6, 0, z + 9.4 * big]], [3.5 * big, 2, .7], t => [m, t > .5 ? 0 : 1], .6); for (let a = -3; a <= 3; a++) H(a, 3.6, o.band || 'brass'); }
  if (hm === 'mitre') { limb([[x, 0, z + 3 * big], [x - .2, 0, z + 5.6 * big], [x - .6, 0, z + 8.4 * big]], [3.4 * big, 2.9 * big, .8], [m, 1], .6); for (let b = 4; b < 8; b++) H(.4, b, 'brass'); for (let a = -3; a <= 3; a++) H(a, 3, 'brass'); }
  if (hm === 'ranger') { ell([x - .2, .1, z + 2.6 * big], [5.4 * big, 2 * big, .9], [m, 0]); limb([[x - 1.4, 0, z + 3.2 * big], [x + 1.6, 0, z + 4.4 * big], [x + 4, 0, z + 3 * big]], [2.6, 2, .8], [m, 1], .7); limb([[x - 2, 1, z + 4 * big], [x - 7 - sw * .5, 1, z + 6.6 * big]], [.9, .5], ['red', 2], .6); }
  if (hm === 'cap') { const c = o.capm || 'capr'; ell([x - .4, 0, z + 2.4 * big], [7.4 * big, 2.8 * big, 5 * big], (u, v, w) => w < -.12 ? undefined : (Math.hypot(u - .35, w - .5) < .2 || Math.hypot(u + .3, w - .62) < .17 || Math.hypot(u + .72, w - .16) < .13) && v > 0 ? ['cream', 2] : [c, w > .5 ? 1 : 0]); }
  if (hm === 'horns' || o.horns) for (const y of [-1.4, 1.4]) limb([[x + (y > 0 ? .4 : 1.6), y, z + 2.6 * big], [x - .6, y * 1.4, z + 5.4 * big], [x + 1.8, y * 1.4, z + 8 * big]], [1.1, .9, .5], [o.hornm || 'bone', y > 0 ? 1 : -2], .8);
  if (hm === 'antlers') for (const y of [-1.4, 1.4]) { const q = y > 0 ? 0 : -2; limb([[x, y, z + 3], [x - 2, y, z + 7], [x - .4, y, z + 11]], [.9, .8, .5], ['bone', q]); limb([[x - 1.8, y, z + 6.4], [x + 2, y, z + 8.6]], [.7, .5], ['bone', q]); limb([[x - 1.4, y, z + 8.4], [x - 4.6, y, z + 11]], [.7, .5], ['bone', q]); }
  if (hm === 'crown') { for (let i = 0; i < 5; i++) limb([[x - 3 + i * 1.6, .6, z + 3.2 * big], [x - 3.2 + i * 1.7, .6, z + (i % 2 ? 5 : 6.4) * big]], [.9, .5], ['brass', 2], .8); }
  if (hm === 'band') { for (let a = -4; a <= 4; a++) H(a, 1.6, m); limb([[x - 3.6, .6, z + 1.6], [x - 7.4 - sw, .8, z - .6 + Math.abs(sw) * .5]], [.8, .5], [m, 0], .7); }
  if (o.mask) for (let a = 0; a <= 4; a++) for (let b = -4; b < -.8; b++) H(a, b, [o.mask, a > 2 ? 1 : 0]);
  if (hm === 'lamp') { ell([x - .4, 0, z + 2.6 * big], [4, 1.9, 2.6], (u, v, w) => w < -.1 ? undefined : ['brass', 0]); ell([x + 3.6, .4, z + 3], [1.1, 1, 1.1], 'glow'); }
}
function shield(o, h, p) { const x = h[0] + 1.4, z = h[1] - .6, y = -.4, m = o.shield; ell([x, y, z], [3.4, 1.2, 5.6], (u, v, w, d) => { const e = u * u + w * w; return e > .72 ? ['armorg', w > 0 ? 1 : -1] : Math.abs(u) < .2 || Math.abs(w - .1) < .13 ? ['armorg', 1] : [m, u > 0 ? 1 : -1]; }, -.12); }
function bow(o, h, p, hand) { const x = h[0] + .6, z = h[1], q = p.draw, y = -1, c = o.bow; limb([[x - 2.8 - q * 1.2, y, z + 9.5 - q], [x + .8, y, z + 6], [x + 1.4, y, z], [x + .8, y, z - 6], [x - 2.8 - q * 1.2, y, z - 9.5 + q]], [.6, .95, 1, .95, .6], t => [c, Math.abs(t - .5) < .1 ? 3 : 0], .7); const st = q > .1 ? [hand[0], y, hand[1]] : [x - 2.8, y, z]; line([x - 2.8 - q * 1.2, y, z + 9.5 - q], st, 'cream'); line([x - 2.8 - q * 1.2, y, z - 9.5 + q], st, 'cream'); if (q > .1) { line(st, [x + 5, y, z], ['woodl', 2]); dot([x + 6, y, z], ['steel', 3]); if (o.tip) ell([x + 6, y, z], [1.2, 1, 1.2], o.tip); } }
export function weapon(w, h, y, a, o = {}, p = {}) {
  const c = Math.cos(a), n = Math.sin(a), at = (d, e = 0) => [h[0] + c * d - n * e, y, h[1] + n * d + c * e], seg = (d0, d1, r0, r1, m) => limb([at(d0), at(d1)], [r0, r1], m, .6);
  if (w === 'sword' || w === 'greatsword' || w === 'flame') { const L = w === 'greatsword' ? 19 : 13.5, W = w === 'greatsword' ? 1.7 : 1.15; seg(-2.4, 0, .7, .7, 'cbrown'); limb([at(1, -2.6), at(1, 2.6)], [.7, .7], ['armorg', 1], .7); seg(1.6, L, W, W * .8, t => [w === 'flame' ? 'fire' : 'steel', 2]); seg(2, L + 2, .5, .5, w === 'flame' ? 'glow' : ['steel', 4]); }
  if (w === 'dagger') { seg(-1, .4, .7, .7, 'cbrown'); limb([at(.8, -1.4), at(.8, 1.4)], [.6, .6], 'armorg', .7); seg(1.4, 8, .95, .55, ['steel', 3]); }
  if (w === 'mace') { seg(-3, 9, .75, .75, 'woodl'); ell(at(10.5), [2.7, 1.6, 2.7], (u, v, q) => [Math.abs(u * u - q * q) < .22 ? 'armorg' : 'steel', q > 0 ? 2 : 0]); }
  if (w === 'staff' || w === 'holystaff' || w === 'storm' || w === 'grave' || w === 'icestaff' || w === 'totem') { const gem = { staff: 'fire', holystaff: 'holy', storm: 'ice', grave: 'toxic', icestaff: 'ice', totem: 'toxic' }[w], wd = w === 'holystaff' ? 'armorg' : w === 'storm' ? 'cteal' : 'wood'; seg(-9, 11, .75, .8, [wd, 1]); if (w === 'holystaff') { limb([at(12, -3.6), at(12, 3.6)], [.8, .8], ['armorg', 2], .7); seg(11, 17, .9, .8, ['armorg', 2]); ell(at(12), [1.6, 1.3, 1.6], 'holy'); } else if (w === 'grave') { ell(at(13), [2.7, 1.5, 2.7], ['bone', 1]); dot(at(13.4, .8).map((v, i) => i === 1 ? v + 1 : v), 'toxic'); ell(at(13, -1), [.9, 1.7, .9], 'toxic'); } else { limb([at(10), at(13, -2.8), at(16.5, -1.8)], [.9, .9, .5], [wd, 1], .7); limb([at(10), at(13, 2.8), at(16.5, 1.8)], [.9, .9, .5], [wd, 0], .7); const g = 1.7 + (p.spark || 0) * 1.4; ell(at(13.6), [g, g * .8, g], gem); } }
  if (w === 'spear') { seg(-9, 14, .7, .7, ['woodl', 0]); seg(14, 19, 1.5, .5, ['steel', 3]); seg(12, 13, 1.1, 1.1, 'red'); }
  if (w === 'scythe') { seg(-8, 13, .7, .8, 'wood'); limb([at(12.5, 0), at(13.5, -4.5), at(10, -9.5)], [1.3, 1.3, .5], ['steel', 2], .6); }
  if (w === 'axe') { seg(-4, 11, .8, .8, 'wood'); limb([at(9.5, .5), at(9.5, -3.6)], [1.6, 3], ['steel', 2], .5); }
  if (w === 'club') { seg(-2, 10, .9, 2.4, t => ['wood', t > .6 ? 1 : 0]); for (const i of [6, 9]) { dot(at(i, 2.6), 'bone'); dot(at(i + 1, -2.6), 'bone'); } }
  if (w === 'hook') { seg(-6, 12, .7, .7, 'woodg'); limb([at(12), at(15, -1.6), at(13, -4)], [.8, .7, .5], ['iron', 3], .7); }
  if (w === 'lantern') { line(at(0), [h[0] + 1, y, h[1] - 3], 'iron'); ell([h[0] + 1, y, h[1] - 5], [1.8, 1.4, 2.2], 'glow'); }
}
// ---- poses
const wave = (n, i) => i / n * Math.PI * 2;
export function poses(kind = 'swing', o = {}) {
  const W = {}, rest = { swing: { hand: [5.4, 12], off: [5, 13], wa: 1.05 }, two: { hand: [5.4, 10.5], off: [7, 13], wa: 1.05 }, bow: { hand: [2.6, 13.4], off: [6, 13.8] }, cast: { hand: [7.8, 12.4], off: [3.6, 11.5], wa: 1.42 }, thrust: { hand: [3, 12.4], off: [5.4, 12.6], wa: .12 }, dual: { hand: [5.4, 11.5], off: [6.2, 14], wa: .5, wo: .9 }, claw: { hand: [5.6, 13], off: [6.4, 14], wa: 0 } }[kind];
  const n = o.walk ?? 8, st = o.stride ?? 5.4;
  W.idle = [0, 1].map(i => ({ ...rest, bob: i ? -.55 : 0, sway: i ? .4 : 0, hand: [rest.hand[0], rest.hand[1] - (i ? .3 : 0)] }));
  W.walk = Array.from({ length: n }, (_, i) => { const a = wave(n, i), foot = q => [Math.cos(q) * st, Math.max(0, -Math.sin(q)) * 3.4], sw = Math.cos(a); return { ...rest, feet: [foot(a), foot(a + Math.PI)], bob: -Math.abs(Math.cos(a)) * 1 + .3, lean: 1.8, sway: 1.8 + Math.sin(a * 2) * .7, hand: [rest.hand[0] - sw * (kind === 'bow' || kind === 'cast' ? .8 : 1.5), rest.hand[1] + Math.abs(sw) * .5], off: [rest.off[0] + sw * 1.1, rest.off[1]] }; });
  const lunge = { feet: [[5.6, 0], [-4, 0]] };
  W.atk = { swing: [{ hand: [-1.5, 19], off: [5, 14], wa: 2.3, lean: -1.5, sway: -.5 }, { ...lunge, hand: [6, 19], off: [4, 14], wa: 1.05, lean: 2, sway: 1.6 }, { ...lunge, hand: [8.6, 12], off: [2, 14], wa: -.35, lean: 4, bob: -1.4, sway: 3 }, { ...lunge, hand: [7, 9.5], off: [3, 13], wa: -.8, lean: 2.6, bob: -1, sway: 1.4 }],
    two: [{ hand: [-2.5, 19], off: [0, 20], wa: 2.5, lean: -2.2 }, { ...lunge, hand: [5, 20], off: [6, 19], wa: 1.2, lean: 2, sway: 1.6 }, { ...lunge, hand: [8, 10.5], off: [9, 11], wa: -.5, lean: 4.6, bob: -2, sway: 3 }, { ...lunge, hand: [6.6, 8.5], off: [7.6, 9], wa: -.9, lean: 3, bob: -1.6, sway: 1 }],
    bow: [{ hand: [3, 15.6], off: [7.6, 15.8], draw: .3, lean: -.4 }, { hand: [-1.4, 16.4], off: [8.4, 16.2], draw: 1, lean: -1, feet: [[3.4, 0], [-3.6, 0]] }, { hand: [-2.6, 17], off: [8.6, 16.2], draw: 0, lean: -1.4, sway: 1.4, feet: [[3.4, 0], [-3.6, 0]] }, { hand: [1, 15], off: [7.4, 15], draw: 0, lean: 0, sway: .6 }],
    cast: [{ hand: [2, 15.5], off: [2.6, 16], wa: 1.9, lean: -1.4, spark: .5 }, { hand: [3.4, 18.5], off: [6, 18], wa: 1.6, lean: -.6, spark: 1.2, bob: .4, sway: 1.2 }, { ...lunge, hand: [8.4, 15], off: [8, 16], wa: .75, lean: 3.4, spark: 1.6, bob: -1, sway: 2.8 }, { hand: [7, 13.5], off: [5, 13], wa: 1.1, lean: 1.4, spark: .4, sway: 1 }],
    thrust: [{ hand: [-2, 13.6], off: [2, 14], wa: .12, lean: -1.4 }, { ...lunge, hand: [4, 13.6], off: [6, 13], wa: .04, lean: 2 }, { ...lunge, hand: [10, 12.6], off: [6.4, 12], wa: -.04, lean: 4.4, bob: -1.4, sway: 2.8 }, { hand: [5, 12.6], off: [5, 12], wa: .06, lean: 1.6 }],
    dual: [{ hand: [-1, 17], off: [7, 14], wa: 2, wo: .3, lean: -1 }, { ...lunge, hand: [9, 13], off: [1, 13], wa: -.1, wo: 2, lean: 4, bob: -1.4, sway: 2.6 }, { ...lunge, hand: [2, 11], off: [10, 14.6], wa: -1, wo: .1, lean: 4.4, bob: -1.6, sway: 3 }, { hand: [4, 12], off: [5, 13], wa: .3, wo: 1, lean: 1.6, sway: 1 }],
    claw: [{ hand: [-1, 19], off: [4, 18], lean: -1.6 }, { ...lunge, hand: [7, 18], off: [5, 16], lean: 2.4 }, { ...lunge, hand: [9.4, 11], off: [9, 14], lean: 4.4, bob: -1.4 }, { hand: [6, 11], off: [6, 13], lean: 2 }] }[kind];
  W.hurt = [{ ...rest, lean: -3, hand: [1, 15], off: [2, 16], sway: -2, blink: 1, bob: -.6 }];
  W.down = [{ ...rest, down: 1, blink: 1, hand: [-2, 9], off: [2, 10], wa: -1.2, sway: .5, feet: [[1.6, .4], [-1.4, 0]] }];
  return W;
}
