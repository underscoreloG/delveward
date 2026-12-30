// Voxel model -> sprite data. 1 voxel = 1 art pixel; every voxel shows its top (1 px) and its front (1 px): row = y - z.
// Same shading as the approved still (daylight-test/yard2.png), but the light is left to the game: a sprite keeps
// material, base brightness, height, normal and flags for each pixel, plus the shadow it throws on the ground.
export const GX = 260, GY = 130, GZ = 190, CX = 130, CY = 70;
const N = GX * GY * GZ, M = new Uint8Array(N), S = new Int8Array(N);
export const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t;
export const h2 = (x, y, s = 0) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1540483477); h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
export const vn = (x, y, s = 0) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); return mix(mix(h2(i, j, s), h2(i + 1, j, s), f), mix(h2(i, j + 1, s), h2(i + 1, j + 1, s), f), g); };
export const fb = (x, y, s = 0) => .55 * vn(x, y, s) + .28 * vn(x * 2.1, y * 2.1, s + 1) + .17 * vn(x * 4.3, y * 4.3, s + 2);
export const rng = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
import { MATS } from './mats.mjs';
export const ID = {}, MAT = [null];
for (const [k, [a, b, c, o = {}]] of Object.entries(MATS)) { ID[k] = MAT.length; MAT.push({ k, a, b, c, ...o }); }
let x0, x1, y0, y1, z1;
export function clear() { if (x1 >= x0) for (let z = 0; z <= z1; z++) for (let y = y0; y <= y1; y++) M.fill(0, (z * GY + y) * GX + x0, (z * GY + y) * GX + x1 + 1); x0 = y0 = 1e9; x1 = y1 = z1 = -1; T.a = 0; T.k = 1; T.x = T.y = T.z = 0; T.f = 1; }
// the current transform: k scale, a tilt in the x-z plane around the origin, x y z shift, f = -1 looks left
export const T = { k: 1, a: 0, x: 0, y: 0, z: 0, f: 1 };
export const tp = p => { const c = Math.cos(T.a), s = Math.sin(T.a), x = p[0] * T.k, z = p[2] * T.k; return [(x * c - z * s + T.x) * T.f, p[1] * T.k + T.y, x * s + z * c + T.z]; };
/** one voxel, no transform. m: 'name', ['name', shade], null to carve, undefined to leave */
export function s(x, y, z, m) {
  if (m === undefined) return; x = Math.round(x) + CX; y = Math.round(y) + CY; z = Math.round(z); if (x < 1 || y < 1 || z < 0 || x >= GX - 1 || y >= GY - 1 || z >= GZ - 1) return;
  let sh = 0; if (Array.isArray(m)) { sh = m[1]; m = m[0]; } const i = (z * GY + y) * GX + x; if (m === null) { M[i] = 0; return; } if (!(m in ID)) throw Error('material ' + m);
  M[i] = ID[m]; S[i] = clamp(Math.round(sh), -8, 8); if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z > z1) z1 = z;
}
const f = (m, x, y, z, d) => typeof m === 'function' ? m(x, y, z, d) : m;
export const box = (a, b, c, d, e, g, m) => { for (let z = c; z <= g; z++) for (let y = b; y <= e; y++) for (let x = a; x <= d; x++) s(x, y, z, f(m, x, y, z)); };
export const cylZ = (cx, cy, a, b, r, m) => { for (let z = Math.round(a); z <= b; z++) { const R = f(r, z), q = Math.ceil(R); for (let y = -q; y <= q; y++) for (let x = -q; x <= q; x++) { const d = Math.hypot(x, y); if (d <= R) s(cx + x, cy + y, z, f(m, x, y, z, d)); } } };
export const cylX = (a, b, cy, cz, r, m) => { for (let x = a; x <= b; x++) { const R = f(r, x), q = Math.ceil(R); for (let y = -q; y <= q; y++) for (let z = -q; z <= q; z++) { const d = Math.hypot(y, z); if (d <= R) s(x, cy + y, cz + z, f(m, x, y, z, d)); } } };
export const cylY = (cx, cz, a, b, r, m) => { for (let y = a; y <= b; y++) { const q = Math.ceil(r); for (let x = -q; x <= q; x++) for (let z = -q; z <= q; z++) { const d = Math.hypot(x, z); if (d <= r) s(cx + x, y, cz + z, f(m, x, y, z, d)); } } };
/** ellipsoid through the transform. r: [x, y, z], ang tilts it in x-z. m gets local coordinates from -1 to 1 */
export function ell(c, r, m, ang = 0) {
  const p = tp(c), k = T.k, rx = Math.max(.55, r[0] * k), ry = Math.max(.55, r[1] * k), rz = Math.max(.55, r[2] * k), a = ang + T.a, co = Math.cos(a), si = Math.sin(a), R = Math.ceil(Math.max(rx, rz) + 1), Y = Math.ceil(ry + 1);
  const X0 = Math.round(p[0]), Y0 = Math.round(p[1]), Z0 = Math.round(p[2]);
  for (let z = Z0 - R; z <= Z0 + R; z++) for (let x = X0 - R; x <= X0 + R; x++) { const dx = (x - p[0]) * T.f, dz = z - p[2], u = (dx * co + dz * si) / rx, w = (-dx * si + dz * co) / rz, q = u * u + w * w; if (q > 1.12) continue; for (let y = Y0 - Y; y <= Y0 + Y; y++) { const v = (y - p[1]) / ry, d = q + v * v; if (d <= 1.06) s(x, y, z, f(m, u, v, w, d)); } }
}
export const ball = (x, y, z, a, b, c, m) => ell([x, y, z], [a, b, c], m);
/** a tapering tube through points, radii per point */
export function limb(pts, r, m, flat = 1) {
  for (let i = 1; i < pts.length; i++) { const p = pts[i - 1], q = pts[i], n = Math.max(2, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) * T.k * 1.3)); for (let k = 0; k <= n; k++) { const t = k / n, R = mix(r[i - 1], r[i], t); const mm = typeof m === 'function' ? m((i - 1 + t) / (pts.length - 1)) : m; ell([mix(p[0], q[0], t), mix(p[1], q[1], t), mix(p[2], q[2], t)], [R, R * flat, R], mm); } }
}
/** a boulder: a ball cut by random planes, each face with its own shade. flat: depth against width */
export function crag(c, r, m, seed = 1, o = {}) {
  const Q = rng(seed * 977 + 13), P = [], n = o.n || 9; for (let i = 0; i < n; i++) { const a = (i + Q() * .8) / n * 6.283 * 2.6, u = -.55 + 1.5 * (i + .5) / n, q = Math.sqrt(Math.max(0, 1 - u * u)); P.push([Math.cos(a) * q, Math.sin(a) * q, u, .66 + Q() * .2, Math.round((u * 1.7 + (Math.sin(a) > 0 ? .3 : -.3) - Math.cos(a) * 1.1) * 1.15 + (Q() - .5) * 1.6)]); }
  ell(c, r.map(v => v * 1.16), (u, v, w, d) => { u *= 1.16; v *= 1.16; w *= 1.16; let b = 0, bd = -9; for (const q of P) { const e = u * q[0] + v * q[1] + w * q[2] - q[3] - .04; if (e > 0) return undefined; if (e > bd) { bd = e; b = q[4]; } } const mm = typeof m === 'function' ? m(u, v, w) : m; return Array.isArray(mm) ? [mm[0], mm[1] + b + (o.d || 0)] : [mm, b + (o.d || 0)]; });
}
/** a line one voxel thick, through the transform */
export function line(p, q, m, w = 0) { const a = tp(p), b = tp(q), n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * 1.5) + 1; for (let i = 0; i <= n; i++) { const t = i / n, x = mix(a[0], b[0], t), y = mix(a[1], b[1], t), z = mix(a[2], b[2], t), c = f(m, t); s(x, y, z, c); if (w) { s(x + (Math.abs(b[2] - a[2]) > Math.abs(b[0] - a[0]) ? 1 : 0), y, z + (Math.abs(b[2] - a[2]) > Math.abs(b[0] - a[0]) ? 0 : 1), c); } } }
export const dot = (p, m) => s(...tp(p), m);
/** recolors the voxel nearest to the viewer at (x, z), through the transform */
export function paint(x, z, m) { const p = tp([x, 0, z]), X = Math.round(p[0]) + CX, Z = Math.round(p[2]); if (X < 0 || X >= GX || Z < 0 || Z >= GZ) return; for (let y = GY - 1; y >= 0; y--) if (M[(Z * GY + y) * GX + X]) { s(X - CX, y - CY, Z, m); return; } }
export const at = (x, y, z) => { x = Math.round(x) + CX; y = Math.round(y) + CY; return x < 0 || y < 0 || z < 0 || x >= GX || y >= GY || z >= GZ ? 0 : M[(z * GY + y) * GX + x]; };
const solid = (x, y, z) => x < 0 || y < 0 || z < 0 || x >= GX || y >= GY || z >= GZ ? 0 : M[(Math.floor(z) * GY + Math.floor(y)) * GX + Math.floor(x)] ? 1 : 0;
export const SUN = (() => { const L = [-.66, -.30, .66], l = Math.hypot(...L); return L.map(v => v / l); })();
const AO = []; for (let k = -1; k <= 1; k++) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (i || j || k) AO.push([i * 2.2, j * 2.2, k * 2.2]);
const oct = (x, y, z) => { const n = Math.abs(x) + Math.abs(y) + Math.abs(z); let u = x / n, v = z / n; if (y < 0) { const a = (1 - Math.abs(v)) * (u < 0 ? -1 : 1), b = (1 - Math.abs(u)) * (v < 0 ? -1 : 1); u = a; v = b; } return Math.round((u + 1) * 7.5) << 4 | Math.round((v + 1) * 7.5); };
/** o: line 1 = outline, shadow 1 = throws a shadow. Flags: 1 outline, 2 inner line, 4 in its own shadow */
export function bake(name, o = {}) {
  const line = o.line ?? 1, sx = x0 - 1, ex = x1 + 1, sr = y0 - z1 - 2, er = y1 + 1, w = ex - sx + 1, h = er - sr + 1; if (x1 < 0) throw Error('empty ' + name);
  const hit = new Int32Array(w * h).fill(-1), top = new Uint8Array(w * h), Y = new Int16Array(w * h), Zz = new Int16Array(w * h);
  for (let r = sr; r <= er; r++) for (let x = x0; x <= x1; x++) { const q = (r - sr) * w + x - sx; for (let z = z1; z >= 0; z--) { let y = z + r + 1; if (y >= y0 && y <= y1 && M[(z * GY + y) * GX + x]) { hit[q] = (z * GY + y) * GX + x; top[q] = 1; Y[q] = y; Zz[q] = z; break; } y--; if (y >= y0 && y <= y1 && M[(z * GY + y) * GX + x]) { hit[q] = (z * GY + y) * GX + x; Y[q] = y; Zz[q] = z; break; } } }
  const P = { mat: new Uint8Array(w * h), base: new Uint8Array(w * h), z: new Uint8Array(w * h), nrm: new Uint8Array(w * h), flag: new Uint8Array(w * h) };
  for (let q = 0; q < w * h; q++) {
    if (hit[q] < 0) continue; const r = q / w | 0, c = q % w, x = c + sx, y = Y[q], z = Zz[q], mt = MAT[M[hit[q]]], sd = S[hit[q]]; let nx = 0, ny = top[q] ? 0 : 1, nz = top[q] ? 1 : 0;
    { let a = 0, e = 0, g = 0; for (let k = -2; k <= 2; k++) for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (solid(x + i, y + j, z + k)) { a -= i; e -= j; g -= k; } const n = Math.hypot(a, e, g) || 1, k = mt.soft ? .85 : .5; nx = mix(nx, a / n, k); ny = mix(ny, e / n, k); nz = mix(nz, g / n, k); const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; }
    let sh = 1; if (!mt.glow) { let a = x + .5 + nx * 1.9, u = y + .5 + ny * 1.9, v = z + .5 + nz * 1.9; for (let k = 0; k < 200 && v <= z1 + 1; k++) { if (solid(a, u, v)) { sh = 0; break; } a += SUN[0] * .8; u += SUN[1] * .8; v += SUN[2] * .8; } }
    let ao = 0; for (const d of AO) if (d[0] * nx + d[1] * ny + d[2] * nz > -.5) ao += solid(x + .5 + nx * 1.5 + d[0], y + .5 + ny * 1.5 + d[1], z + .5 + nz * 1.5 + d[2]) || (z + nz * 1.5 + d[2] < 0 && !o.float ? 1 : 0); ao /= 26;
    let v = .19 - .34 * Math.min(.9, ao) + sd * .055 + (h2(x - CX, (y - CY) * 7 + z, 3) - .5) * (mt.grain ?? .06); if (top[q] && r < h - 1 && hit[q + w] >= 0 && !top[q + w] && !mt.soft && sh) v += .12; if (mt.glow) v = .55 + sd * .1 + (h2(x, y * 3 + z, 8) - .5) * .3;
    P.mat[q] = M[hit[q]]; P.base[q] = clamp(Math.round((v + .6) / 1.8 * 255), 0, 255); P.z[q] = Math.min(255, z + top[q]); P.nrm[q] = oct(nx, ny, nz); P.flag[q] = sh ? 0 : 4;
  }
  if (line) for (let q = 0; q < w * h; q++) { const r = q / w | 0, c = q % w; let best = -1, inn = 0; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = c + i, e = r + j; if (a < 0 || e < 0 || a >= w || e >= h) continue; const n = e * w + a; if (hit[n] < 0 || MAT[M[hit[n]]].glow) continue; if (hit[q] < 0) { best = n; inn = 0; break; } if (Y[n] > Y[q] + 6 || Zz[n] > Zz[q] + 9) { best = n; inn = 1; } } if (best < 0) continue; if (inn) P.flag[q] |= 2; else { P.mat[q] = P.mat[best]; P.z[q] = P.z[best]; P.base[q] = 128; P.nrm[q] = P.nrm[best]; P.flag[q] = 1; } }
  // the shadow on flat ground, and a soft contact shadow under what touches it
  let sp = null; if (o.shadow !== 0) {
    const kx = -SUN[0] / SUN[2], ky = -SUN[1] / SUN[2], pad = 4, a = x0 - pad, b = Math.ceil(x1 + z1 * kx) + pad, c = y0 - pad, d = Math.ceil(y1 + z1 * ky) + pad, W = b - a + 1, H = d - c + 1, m = new Uint8Array(W * H), foot = new Float32Array(W * H);
    for (let z = 0; z <= z1; z++) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { if (!M[(z * GY + y) * GX + x]) continue; for (const e of [0, .5]) m[Math.round(y + (z + e) * ky - c) * W + Math.round(x + (z + e) * kx - a)] = 1; if (z < 5) foot[(y - c) * W + x - a] = 1; }
    const out = new Uint8Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let v = 0; for (let j = -3; j <= 3; j++) for (let i = -4; i <= 4; i++) { const X = x + i, Q = y + j; if (X >= 0 && Q >= 0 && X < W && Q < H && foot[Q * W + X]) v = Math.max(v, 1 - Math.hypot(i / 4.5, j / 3.5)); } out[y * W + x] = m[y * W + x] << 7 | Math.round(clamp(v) * 127); }
    sp = { w: W, h: H, ox: CX - a, oy: CY - c, px: out };
  }
  return { name, w, h, ox: CX - sx, oy: CY - sr, P, sp, ...o.meta };
}
clear();
