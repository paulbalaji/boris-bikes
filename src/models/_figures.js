// Figures and turned stonework for fountains and monuments: a figure is a list of round pieces (cap: a rod between two points, ell: an egg) melted together.
/** Moulding: a profile [[offset, y], ...] (bottom to top, offset outwards) swept round a closed plan. Corners flatter than crease are smooth. */
export function moulding(k, pts, prof, hex, crease = .8) {
  const n = pts.length; let area = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % n]; area += p[0] * q[1] - q[0] * p[1]; }); const sg = area > 0 ? 1 : -1;
  const en = pts.map((p, i) => { const q = pts[(i + 1) % n], dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz) || 1; return [dz / l * sg, -dx / l * sg]; });
  const mit = pts.map((_, i) => { const a = en[(i + n - 1) % n], b = en[i], d = 1 + a[0] * b[0] + a[1] * b[1]; return [(a[0] + b[0]) / d, (a[1] + b[1]) / d]; });
  const soft = pts.map((_, i) => { const a = en[(i + n - 1) % n], b = en[i]; if (a[0] * b[0] + a[1] * b[1] < crease) return null; const x = a[0] + b[0], z = a[1] + b[1], l = Math.hypot(x, z); return [x / l, z / l]; });
  const m = prof.length, pn = []; for (let j = 0; j < m - 1; j++) { const dx = prof[j + 1][0] - prof[j][0], dy = prof[j + 1][1] - prof[j][1], l = Math.hypot(dx, dy) || 1; pn.push([dy / l, -dx / l]); }
  const ps = j => { const a = pn[j - 1], b = pn[j]; if (!a || !b || a[0] * b[0] + a[1] * b[1] < crease) return null; const x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y); return [x / l, y / l]; }, sj = prof.map((_, j) => ps(j));
  const P = [], N = []; for (let i = 0; i < n; i++) { const i2 = (i + 1) % n, na = soft[i] || en[i], nb = soft[i2] || en[i]; for (let j = 0; j < m - 1; j++) {
    const v = (q, h, nn, pp) => [[pts[q][0] + mit[q][0] * prof[h][0], prof[h][1], pts[q][1] + mit[q][1] * prof[h][0]], [nn[0] * pp[0], pp[1], nn[1] * pp[0]]], lo = sj[j] || pn[j], hi = sj[j + 1] || pn[j];
    const A = v(i, j, na, lo), B = v(i2, j, nb, lo), C = v(i2, j + 1, nb, hi), D = v(i, j + 1, na, hi); for (const q of sg > 0 ? [A, C, B, A, D, C] : [A, B, C, A, C, D]) { P.push(...q[0]); N.push(...q[1]); } } }
  const g = new k.THREE.BufferGeometry(); g.setAttribute('position', new k.THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new k.THREE.Float32BufferAttribute(N, 3)); return k.paint(g, hex);
}
export const ringPts = n => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return [Math.cos(a), Math.sin(a)]; });
export const turned = (k, prof, hex, n) => moulding(k, ringPts(n), prof.map(([r, y]) => [(r - 1) * Math.cos(Math.PI / n), y]), hex);
export const cap = (a, b, ra, rb = ra, k = .06) => ({ a, b, ra, rb, k });
export const ell = (c, r, rot = [0, 0, 0], k = .06) => ({ c, r, rot, k });
export function chain(pts, rs, n = 14, k = .05, sq) { // round chain along a smooth curve
  const at = t => { const f = t * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(f)), u = f - i, P = j => pts[Math.max(0, Math.min(pts.length - 1, j))], R = j => rs[Math.max(0, Math.min(rs.length - 1, j))], cr = (a, b, c, d) => .5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u); return [[0, 1, 2].map(q => cr(P(i - 1)[q], P(i)[q], P(i + 1)[q], P(i + 2)[q])), R(i) + (R(i + 1) - R(i)) * u]; };
  const o = []; for (let i = 0; i < n; i++) { const [a, ra] = at(i / n), [b, rb] = at((i + 1) / n); o.push(cap(a, b, ra, rb, k)); } return o;
}
/** The same pieces on the other side. */
export const flipX = L => L.map(p => p.a ? { ...p, a: [-p.a[0], p.a[1], p.a[2]], b: [-p.b[0], p.b[1], p.b[2]] } : { ...p, c: [-p.c[0], p.c[1], p.c[2]], rot: [p.rot[0], -p.rot[1], -p.rot[2]] });
export const both = (...L) => [...L.flat(), ...flipX(L.flat())];
export const len = (x, y, z) => Math.sqrt(x * x + y * y + z * z);
export const cut = p => ({ ...p, sub: 1 });
export const fine = L => L.map(p => ({ ...p, f: p.f || 1 }));
export const head = L => L.map(p => ({ ...p, f: 2 }));
/** Body in broad cells, whatever is marked fine (hands, snouts) in small ones, heads in the smallest. */
export const figure = (k, L, h, hf, tone, floor, hh = hf) => k.merge([0, 1, 2].map(f => [L.filter(p => (p.f || 0) === f), [h, hf, hh][f], f ? undefined : floor]).filter(q => q[0].length).map(([l, c, fl]) => sculpt(k, l, c, tone, fl)));
/** Melts the pieces into one skin, with cells h wide. tone paints each place by how open it is to the sky. Nothing is made below floor. */
export function sculpt(k, prims, h, tone, floor = -9) {
  const T = k.THREE, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  const Q = prims.map(p => { if (p.a) { for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], p.a[i] - p.ra, p.b[i] - p.rb); hi[i] = Math.max(hi[i], p.a[i] + p.ra, p.b[i] + p.rb); } const d = [p.b[0] - p.a[0], p.b[1] - p.a[1], p.b[2] - p.a[2]]; return { ...p, d, l2: d[0] ** 2 + d[1] ** 2 + d[2] ** 2 || 1e-9 }; }
    const e = new T.Matrix4().makeRotationFromEuler(new T.Euler(...p.rot)).elements, R = Math.max(...p.r); for (let i = 0; i < 3; i++) { const x = Math.hypot(e[i] * p.r[0], e[4 + i] * p.r[1], e[8 + i] * p.r[2]); lo[i] = Math.min(lo[i], p.c[i] - x); hi[i] = Math.max(hi[i], p.c[i] + x); } return { ...p, e, m: Math.min(...p.r), R }; });
  const dist = (p, x, y, z, safe) => {
    if (p.a) { const X = x - p.a[0], Y = y - p.a[1], Z = z - p.a[2], t = Math.max(0, Math.min(1, (X * p.d[0] + Y * p.d[1] + Z * p.d[2]) / p.l2)); return len(X - p.d[0] * t, Y - p.d[1] * t, Z - p.d[2] * t) - p.ra - (p.rb - p.ra) * t; }
    const X = x - p.c[0], Y = y - p.c[1], Z = z - p.c[2], e = p.e, a = (X * e[0] + Y * e[1] + Z * e[2]) / p.r[0], b = (X * e[4] + Y * e[5] + Z * e[6]) / p.r[1], c = (X * e[8] + Y * e[9] + Z * e[10]) / p.r[2], k0 = len(a, b, c); if (safe) return Math.max((k0 - 1) * p.m, len(X, Y, Z) - p.R); return k0 < .05 ? -p.m : k0 * (k0 - 1) / len(a / p.r[0], b / p.r[1], c / p.r[2]);
  };
  const o = lo.map(v => v - h * 2.5), N = hi.map((v, i) => Math.ceil((v - o[i]) / h) + 3), [nx, ny, nz] = N, F = new Float32Array(nx * ny * nz).fill(1), B = 6, rad = h * B * .87, at = (x, y, z) => x + nx * (y + ny * z), near = [];
  for (let bz = 0; bz < nz; bz += B) for (let by = 0; by < ny; by += B) for (let bx = 0; bx < nx; bx += B) {
    const cx = o[0] + (bx + (B - 1) / 2) * h, cy = o[1] + (by + (B - 1) / 2) * h, cz = o[2] + (bz + (B - 1) / 2) * h; near.length = 0; let hit = false; for (const p of Q) { const d = dist(p, cx, cy, cz, true); if (d < rad + p.k + h * 2.4) { near.push(p); hit ||= d < rad + h * 2.4; } } if (!hit) continue;
    for (let z = bz; z < Math.min(nz, bz + B); z++) for (let y = by; y < Math.min(ny, by + B); y++) for (let x = bx; x < Math.min(nx, bx + B); x++) { let f = 1; const X = o[0] + x * h, Y = o[1] + y * h, Z = o[2] + z * h; for (const p of near) { const d = dist(p, X, Y, Z); if (p.sub) { f = Math.max(f, -d); continue; } const w = Math.max(p.k - Math.abs(f - d), 0) / p.k; f = Math.min(f, d) - w * w * p.k * .25; } F[at(x, y, z)] = f; }
  }
  const id = new Int32Array(F.length).fill(-1), P = [], G = [], C = [0, 1, nx, nx + 1, nx * ny, nx * ny + 1, nx * ny + nx, nx * ny + nx + 1], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let z = 0; z < nz - 1; z++) for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) { const c = at(x, y, z); let s = 0; for (let i = 0; i < 8; i++) if (F[c + C[i]] < 0) s++; if (!s || s === 8) continue; let X = 0, Y = 0, Z = 0, n = 0; for (const [a, b] of E) { const fa = F[c + C[a]], fb = F[c + C[b]]; if (fa < 0 === fb < 0) continue; const t = fa / (fa - fb); X += (a & 1) + ((b & 1) - (a & 1)) * t; Y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; Z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; n++; } { let a = 0, b = 0, d = 0; for (let i = 0; i < 8; i++) { const f = F[c + C[i]]; a += i & 1 ? f : -f; b += i & 2 ? f : -f; d += i & 4 ? f : -f; } const l = len(a, b, d) || 1; G.push(a / l, b / l, d / l); } id[c] = P.length / 3; P.push(o[0] + (x + X / n) * h, o[1] + (y + Y / n) * h, o[2] + (z + Z / n) * h); }
  const I = [], quad = (a, b, c, d, f) => P[a * 3 + 1] < floor && P[c * 3 + 1] < floor ? 0 : f ? I.push(a, b, c, a, c, d) : I.push(a, c, b, a, d, c), sx = 1, sy = nx, sz = nx * ny;
  for (let z = 1; z < nz - 1; z++) for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) { const c = at(x, y, z), s = F[c] < 0; if (s !== F[c + sx] < 0) quad(id[c - sy - sz], id[c - sz], id[c], id[c - sy], s); if (s !== F[c + sy] < 0) quad(id[c - sx - sz], id[c - sx], id[c], id[c - sz], s); if (s !== F[c + sz] < 0) quad(id[c - sx - sy], id[c - sy], id[c], id[c - sx], s); }
  let g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.setAttribute('normal', new T.Float32BufferAttribute(G, 3)); const nn = g.attributes.normal, col = new Float32Array(P.length), q = new T.Color(), r = Math.max(h * 2.2, .07);
  for (let i = 0; i < P.length / 3; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], a = nn.getX(i), b = nn.getY(i), c = nn.getZ(i), s = v => Math.max(0, v), f = F[at(Math.min(nx - 1, s(Math.round((x + a * r - o[0]) / h))), Math.min(ny - 1, s(Math.round((y + b * r - o[1]) / h))), Math.min(nz - 1, s(Math.round((z + c * r - o[2]) / h))))]; tone(q, Math.max(0, Math.min(1, f / r)), b, x, y, z); q.toArray(col, i * 3); }
  g.setAttribute('color', new T.BufferAttribute(col, 3)); g = g.toNonIndexed(); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g;
}
/** Brow, nose, lips and chin of a head at x, y, z. */
export function face(x, y, z, r = 1, yaw = 0) { const c = Math.cos(yaw), s = Math.sin(yaw), at = (a, b, d) => [x + (a * c + d * s) * r, y + b * r, z + (d * c - a * s) * r], S = v => v * r; return [ell(at(0, 0, 0), [S(.09), S(.125), S(.11)], [0, yaw, 0], S(.03)), ell(at(0, -.075, .045), [S(.055), S(.05), S(.055)], [0, yaw, 0], S(.03)), cap(at(0, .025, .1), at(0, -.022, .118), S(.013), S(.02), S(.018)), ...[-1, 1].map(q => cut(ell(at(q * .04, .004, .112), [S(.021), S(.014), S(.016)], [0, yaw, 0]))), cap(at(-.045, .032, .092), at(.045, .032, .092), S(.018), S(.018), S(.02)), cap(at(-.022, -.062, .1), at(.022, -.062, .1), S(.013), S(.013), S(.012)), cap(at(0, -.05, -.015), at(0, -.2, -.03), S(.052), S(.058), S(.03))]; }
// ---------- running water
/** Tube or bell of falling water through rings {at, r, t (seconds of flight), o (opacity), b (break-up), sway}. */
export function stream(k, L, seg, seed, across = 1) {
  const T = k.THREE, P = [], N = [], UV = [], FL = [], R = L.map((q, i) => { const a = new T.Vector3(...(L[i + 1] || q).at).sub(new T.Vector3(...(L[i - 1] || q).at)), bell = q.bell; if (bell || a.lengthSq() < 1e-8) a.set(0, 1, 0); a.normalize(); const x = new T.Vector3(1, 0, 0); if (Math.abs(a.x) > .8) x.set(0, 0, 1); const s = x.cross(a).normalize(), u = a.clone().cross(s); return Array.from({ length: seg + 1 }, (_, j) => { const w = j / seg * Math.PI * 2, d = s.clone().multiplyScalar(Math.cos(w)).addScaledVector(u, Math.sin(w)); return { p: [q.at[0] + d.x * q.r, q.at[1] + d.y * q.r, q.at[2] + d.z * q.r], n: d.toArray(), uv: [j / seg * across * 4, q.t], f: [q.o, q.b, q.sway || 0, seed] }; }); });
  for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < seg; j++) for (const q of [R[i][j], R[i][j + 1], R[i + 1][j + 1], R[i][j], R[i + 1][j + 1], R[i + 1][j]]) { P.push(...q.p); N.push(...q.n); UV.push(...q.uv); FL.push(...q.f); }
  const g = new T.BufferGeometry(); for (const [n, a, s] of [['position', P, 3], ['normal', N, 3], ['uv', UV, 2], ['flow', FL, 4]]) g.setAttribute(n, new T.Float32BufferAttribute(a, s)); return g;
}
/** A thrown jet: from a, landing at b, rising h above a. A tight core inside a loose veil. */
export function jet(k, a, b, h, r, seed, n = 14) {
  const s0 = n > 8 ? 6 : 3;
  const G = 9.81, up = Math.sqrt(2 * G * h), T = (up + Math.sqrt(up * up + 2 * G * (a[1] - b[1]))) / G, ring = (r0, r1, o, br) => Array.from({ length: n + 1 }, (_, i) => { const f = i / n, t = f * T; return { at: [a[0] + (b[0] - a[0]) * f, a[1] + up * t - G / 2 * t * t, a[2] + (b[2] - a[2]) * f], r: r0 + (r1 - r0) * f, t, o: o * (1 - f * f * .35), b: br[0] + (br[1] - br[0]) * f }; });
  return [stream(k, ring(r * .55, r * 1.25, 1, [0, .75]), s0, seed), stream(k, ring(r * .8, r * 4.2, .6, [.75, 1.0]), s0 + 1, seed + 4)];
}
