// What every pigeon in London shares: its measurements, and a still one for models that have a bird sitting on them.
// the outline from the side: a point on the back (y, z), the point below it, half the width there, and how far down the widest part is
export const SKIN = [[.0975, .136, .0945, .134, .013, .5], [.1145, .108, .081, .102, .0205, .5], [.134, .082, .0695, .070, .030, .5], [.151, .056, .0665, .042, .040, .5], [.1635, .030, .067, .014, .0475, .5], [.1735, .007, .0705, -.014, .052, .5], [.181, -.011, .0765, -.038, .0535, .5], [.188, -.0245, .0885, -.0625, .051, .52], [.196, -.035, .106, -.0785, .046, .54], [.205, -.0435, .130, -.0865, .0395, .55], [.2145, -.050, .1555, -.0885, .0325, .54], [.2245, -.0545, .178, -.0885, .027, .52], [.2345, -.0578, .197, -.0895, .0225, .5], [.2445, -.062, .2115, -.092, .0192, .5], [.2525, -.069, .2195, -.0955, .0178, .48], [.257, -.078, .2225, -.099, .0172, .48], [.257, -.088, .2245, -.1025, .016, .48], [.252, -.097, .2265, -.106, .0135, .48], [.2455, -.1035, .2285, -.109, .01, .5], [.2405, -.108, .23, -.1115, .0065, .5], [.237, -.1105, .232, -.1125, .003, .5]];
// the closed wing: upper edge (y, z), lower edge (y, z), half width, and the arc it covers
export const WING = [[.176, -.050, .110, -.060, .038, .6, 2.3], [.184, -.036, .094, -.046, .0505, .32, 2.35], [.1825, -.015, .083, -.025, .0565, .12, 2.35], [.1755, .010, .0765, .003, .0585, .03, 2.3], [.167, .036, .0745, .030, .0555, .01, 2.2], [.1555, .063, .076, .057, .0485, 0, 2.1], [.1405, .090, .0785, .084, .039, 0, 2], [.1225, .116, .0795, .110, .029, .02, 1.9], [.105, .141, .0785, .136, .0205, .1, 1.8], [.0895, .165, .0755, .161, .013, .3, 1.7], [.078, .183, .072, .181, .006, .7, 1.6]];
/** A row of SKIN as a ring to loft: [y, z, pitch, half width, height above, depth below]. */
export const ring = ([a, b, c, d, w, f]) => { const L = Math.hypot(a - c, b - d); return [a + (c - a) * f, b + (d - b) * f, Math.atan2(b - d, a - c), w, f * L, (1 - f) * L]; };
/** Shank and toes: a dull raspberry, not pink. */
export const LEG = 0xa8605c;
export const meta = { id: '_pigeon', name: 'Feral pigeon, standing, pecking and sitting', kind: 'animal' };

// ---------- measures: the frame of SKIN, metres, feet on y = 0, the bill towards -z
const sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, mix = (a, b, u) => a + (b - a) * u, TAU = Math.PI * 2, UNIT = v => { const l = Math.hypot(...v) || 1; return v.map(q => q / l); };
const along = (K, x) => { const n = K.length - 1, i = Math.min(n - 1, Math.max(0, Math.floor(x))), u = x - i, a = K[Math.max(0, i - 1)], b = K[i], c = K[i + 1], d = K[Math.min(n, i + 2)]; return b.map((_, e) => .5 * (2 * b[e] + (c[e] - a[e]) * u + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * u * u + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * u * u * u)); };
const NECK = [.15, -.045], HIP = [.07, .008], PITCH = .3, FOOT = [.021, .004], BELLY = Math.min(...SKIN.map(r => r[2])), TIP = [.2215, -.1256], STRETCH = .3, EYE = [.0166, .2431, -.0906];
// the bill: rows of [y above, z, y below, z, half width]; the leg: rows of the thigh, then the shank
const UP = [[.2405, -.1035, .2305, -.1065, .0052], [.2342, -.1165, .2273, -.117, .0033], [.2275, -.1243, .2215, -.1234, .0018], [.2225, -.126, .2205, -.1252, .0003]], LO = [[.2335, -.105, .2272, -.1055, .0047], [.2278, -.119, .2234, -.1185, .0024], [.224, -.1228, .2227, -.1225, .0004]];
const THIGH = [[.075, .03, .075, -.012, .017], [.054, .021, .052, -.006, .0125], [.0405, .0135, .038, -.0005, .0085], [.0335, .0108, .031, .003, .0045]], SHANK = [[.0335, .0083, .0027], [.0175, .0042, .0023], [.004, -.0005, .0024]];
/** Turns (y, z) by g about o; a positive g tips the front down. */
const turn = (y, z, g, o) => { const dy = y - o[0], dz = z - o[1], c = Math.cos(g), s = Math.sin(g); return [o[0] + dy * c + dz * s, o[1] + dz * c - dy * s]; };
/** Where a point of the standing bird goes in a pose. r: how far up the body, in rows of SKIN; the neck bends between 6.5 and 12.5. c: the middle of its ring, which the neck swings and stretches while the ring itself only turns. */
function pose(P, x, y, z, r, beta = 0, c = [y, z]) {
  const w = sm(6.5, 12.5, r);
  if (P === 'peck') { const g = beta * w, s = 1 + STRETCH * w, [py, pz] = turn(y, z, g, NECK), [qy, qz] = turn(c[0], c[1], g, NECK), cy = NECK[0] + (qy - NECK[0]) * s, cz = NECK[1] + (qz - NECK[1]) * s; [y, z] = turn(cy + py - qy, cz + pz - qz, PITCH, HIP); }
  if (P === 'sit') { y -= BELLY + .023 * w; z += .036 * w; x *= 1.08; }
  return [x, y, z];
}
const HEAD = (() => { const [a, b, c, d, , f] = along(SKIN, 18); return [mix(a, c, f), mix(b, d, f)]; })();
// how far the neck swings for the bill to end 5 mm off the ground
const SWING = (() => { let a = 0, b = 2.2; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; (pose('peck', 0, TIP[0], TIP[1], 20, m, HEAD)[1] > .005 ? a = m : b = m); } return (a + b) / 2; })();
const tip = P => { const [x, y, z] = pose(P, 0, TIP[0], TIP[1], 20, SWING, HEAD), r = v => Math.round(v * 1e4) / 1e4; return [r(x), r(y), r(z)]; };
/** The tip of the bill in each pose. */
export const BILL = { stand: tip('stand'), peck: tip('peck'), sit: tip('sit') };

// ---------- colour: sRGB, as in the close pigeon; turned into what kit.js stores when the shape is made
const H = h => [h >> 16, h >> 8 & 255, h & 255], coat = (o, sheen) => ({ ...Object.fromEntries(Object.entries(o).map(([n, h]) => [n, H(h)])), sheen });
const COATS = [
  coat({ back: 0x818a96, pale: 0x8c95a1, bar: 0x25272d, prim: 0x565a61, tip: 0x2f3136, chest: 0x555968, neck: 0x4d5362, belly: 0x79818d, rump: 0xc2c7cc, head: 0x5a616e, under: 0xbfc4c9, spot: 0x25272d, green: 0x2f8a6e, purple: 0x7a4a86 }, 1),
  coat({ back: 0x6f7683, pale: 0x7b8490, bar: 0x25272d, prim: 0x4a4d54, tip: 0x2a2c30, chest: 0x4a4e5c, neck: 0x454a58, belly: 0x6c737e, rump: 0xb0b5bc, head: 0x50565f, under: 0xa9aeb4, spot: 0x24262b, green: 0x2f8a6e, purple: 0x7a4a86 }, .9),
  coat({ back: 0x3e424a, pale: 0x464a53, bar: 0x2a2c31, prim: 0x2f3238, tip: 0x222428, chest: 0x35383f, neck: 0x34373e, belly: 0x42464e, rump: 0x4c5058, head: 0x31343b, under: 0x5a5e66, spot: 0x2a2c31, green: 0x2f8a6e, purple: 0x7a4a86 }, .6),
  coat({ back: 0xc4c8cd, pale: 0xd0d3d7, bar: 0x8e8479, prim: 0xa1a4a8, tip: 0x7c7f84, chest: 0xa8abb4, neck: 0x9a9eac, belly: 0xd2d4d8, rump: 0xeceef0, head: 0xb4b8be, under: 0xe0e2e4, spot: 0x8e8479, green: 0x5c8a78, purple: 0x8a6a92 }, .4),
];
const blend = (o, n, a) => [o[0] + (n[0] - o[0]) * a, o[1] + (n[1] - o[1]) * a, o[2] + (n[2] - o[2]) * a];
/** The hide: u from the spine (0) to the belly (1), r the row of SKIN. As skin() of the close pigeon, with green over purple on the neck. */
function hide(C, r, u) {
  let o = C.belly; const over = (n, a) => { o = blend(o, n, a); }, lat = Math.sin(u * Math.PI), nk = sm(8, 9.6, r) * (1 - sm(12.4, 13.8, r)) * C.sheen;
  over(C.back, (1 - sm(.35, .62, u)) * (1 - sm(7.5, 9, r))); over(C.rump, (1 - sm(.2, .42, u)) * sm(1, 1.8, r) * (1 - sm(3, 4.4, r)) * .9); over(C.chest, sm(5.4 + (1 - u) * 1.4, 8.4 + (1 - u) * .6, r)); over(C.neck, sm(9, 11, r));
  over(C.purple, nk * (.3 + .5 * lat) * (1 - sm(9.4, 11.4, r)) * .8); over(C.green, nk * (.2 + .8 * lat) * sm(9.2, 10.8, r) * .85); over(C.head, sm(12, 14, r));
  const f = (1 + .1 * sm(15.5, 18, r)) * (1 - .2 * sm(.7, .95, u) * (1 - sm(6, 9, r))); return [o[0] * f, o[1] * f, o[2] * f];
}

// ---------- the shape being made: points, colours, triangles
function mesh() {
  const p = [], c = [], ix = [], cross = (a, b, d) => { const ux = p[b * 3] - p[a * 3], uy = p[b * 3 + 1] - p[a * 3 + 1], uz = p[b * 3 + 2] - p[a * 3 + 2], vx = p[d * 3] - p[a * 3], vy = p[d * 3 + 1] - p[a * 3 + 1], vz = p[d * 3 + 2] - p[a * 3 + 2]; return [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; };
  return {
    /** n rows of m corners; f(i, j) gives [[x, y, z], [r, g, b]]. round: the last corner joins the first. hint: the way the outside faces (a vector); a closed shape needs none. */
    net(n, m, f, round, hint) {
      const o = p.length / 3, N = n * m, T = []; let mx = 0, my = 0, mz = 0, s = 0;
      for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const [q, k] = f(i, j); p.push(q[0], q[1], q[2]); c.push(k[0], k[1], k[2]); mx += q[0]; my += q[1]; mz += q[2]; } mx /= N; my /= N; mz /= N;
      for (let i = 0; i < n - 1; i++) for (let j = 0; j < (round ? m : m - 1); j++) { const J = (j + 1) % m, a = o + i * m + j, b = o + i * m + J, d = o + (i + 1) * m + j, e = o + (i + 1) * m + J; T.push(a, b, d, b, e, d); }
      for (let t = 0; t < T.length; t += 3) { const a = T[t], b = T[t + 1], d = T[t + 2], n = cross(a, b, d); s += round ? n[0] * ((p[a * 3] + p[b * 3] + p[d * 3]) / 3 - mx) + n[1] * ((p[a * 3 + 1] + p[b * 3 + 1] + p[d * 3 + 1]) / 3 - my) + n[2] * ((p[a * 3 + 2] + p[b * 3 + 2] + p[d * 3 + 2]) / 3 - mz) : n[0] * hint[0] + n[1] * hint[1] + n[2] * hint[2]; }
      for (let t = 0; t < T.length; t += 3) ix.push(T[t], s < 0 ? T[t + 2] : T[t + 1], s < 0 ? T[t + 1] : T[t + 2]);
    },
    /** Non-indexed, smooth, with the colours as three.js keeps them. */
    geo(k) {
      const L = lin, N = new Float32Array(p.length), t = new Int32Array(ix.length); let h = 0;
      for (let i = 0; i < ix.length; i += 3) { const a = ix[i], b = ix[i + 1], d = ix[i + 2], n = cross(a, b, d), x = n[0], y = n[1], z = n[2]; if (x * x + y * y + z * z < 1e-18) continue; t[h++] = a; t[h++] = b; t[h++] = d; N[a * 3] += x; N[a * 3 + 1] += y; N[a * 3 + 2] += z; N[b * 3] += x; N[b * 3 + 1] += y; N[b * 3 + 2] += z; N[d * 3] += x; N[d * 3 + 1] += y; N[d * 3 + 2] += z; }
      const P = new Float32Array(h * 3), Q = new Float32Array(h * 3), R = new Float32Array(h * 3); for (let i = 0; i < h; i++) { const q = t[i] * 3, l = Math.sqrt(N[q] * N[q] + N[q + 1] * N[q + 1] + N[q + 2] * N[q + 2]) || 1; for (let z = 0; z < 3; z++) { P[i * 3 + z] = p[q + z]; Q[i * 3 + z] = N[q + z] / l; R[i * 3 + z] = L(c[q + z]); } }
      const g = new k.THREE.BufferGeometry(), A = k.THREE.BufferAttribute; g.setAttribute('position', new A(P, 3)); g.setAttribute('normal', new A(Q, 3)); g.setAttribute('color', new A(R, 3)); g.setAttribute('uv', new A(new Float32Array(h * 2), 2)); return g;
    },
  };
}
/** sRGB 0-255 to the linear value three.js keeps in a vertex colour (what Color.set(hex) stores). */
const LUT = Array.from({ length: 257 }, (_, i) => { const x = i / 255; return x < .04045 ? x * .0773993808 : Math.pow(x * .9478672986 + .0521327014, 2.4); }), lin = v => { const x = Math.min(255, Math.max(0, v)), i = Math.floor(x); return LUT[i] + (LUT[i + 1] - LUT[i]) * (x - i); };

// ---------- the parts
/** The body from the rump to the tip of the head, as a loft through the rows of SKIN. */
function body(M, P, C) {
  const seg = 10, rows = []; for (let r = 0; r <= 20; r++) { rows.push(r); if (P === 'peck' && r >= 8 && r < 12) rows.push(r + .5); }
  const K = rows.map(r => { const [a, b, c, d, w, f] = along(SKIN, r); return [a, b, c, d, w, mix(a, c, f), mix(b, d, f)]; }), hues = rows.map((r, i) => Array.from({ length: seg / 2 + 1 }, (_, j) => hide(C, r, 1 - Math.abs(1 - j * 2 / seg))));
  M.net(rows.length, seg, (i, j) => { const r = rows[i], [a, b, c, d, w, y, z] = K[i], t = j / seg * TAU, q = Math.cos(t), puff = P === 'sit' ? 1 + .1 * sm(8, 11, r) * (1 - sm(14, 18, r)) : 1;
    return [pose(P, Math.sin(t) * w * puff, q > 0 ? mix(y, a, q) : mix(y, c, -q), q > 0 ? mix(z, b, q) : mix(z, d, -q), r, SWING, [y, z]), hues[i][Math.min(j, seg - j)]]; }, true);
}
/** A closed wing: bars across it at the rows where they start and stop. s: -1 or 1. */
function wing(M, P, C, s, chequer) {
  const L = WING.length - 1, xs = chequer ? [0, 1, 2, 3, 4, 5, 6, 7, 7.8, 8.8, 10] : [0, 1.5, 3.45, 3.55, 4.35, 4.45, 5.35, 5.45, 6.25, 6.35, 7.4, 8.5, 10], qs = chequer ? [0, .25, .5, .75, 1] : [0, .3, .65, 1], bar = x => sm(3.45, 3.55, x) * (1 - sm(4.35, 4.45, x)) + sm(5.35, 5.45, x) * (1 - sm(6.25, 6.35, x));
  const A = xs.map(x => along(WING, Math.min(L, x)));
  M.net(xs.length, qs.length, (i, j) => { const x = xs[i], q = qs[j], [a, b, c, d, w, f0, f1] = A[i], f = mix(f0, f1, q), h = (Math.cos(f0) - Math.cos(f)) / (Math.cos(f0) - Math.cos(f1)), off = q === 0 || q === 1 ? -.004 : 0;
    let o = blend(C.pale, C.back, .35 * q); if (chequer) o = blend(blend(o, [176, 184, 194], .35 * (1 - q)), C.spot, ((i + j) % 2 ? .9 : .1) * sm(.6, 1.6, x) * (1 - sm(6.8, 8, x)) * sm(0, .12, q)); else o = blend(o, C.bar, bar(x) * sm(0, .25, q));
    o = blend(blend(o, C.prim, sm(6.5, 7.7, x)), C.tip, sm(8.8, 10, x)); const dk = 1 - .18 * sm(.75, 1, q); o = [o[0] * dk, o[1] * dk, o[2] * dk];
    return [pose(P, s * Math.sin(f) * (w + off), mix(a, c, h) + off * Math.cos(f), mix(b, d, h), 5), o]; }, false, [s, 1, 0]);
}
/** The tail slopes down 24 degrees (6 when sitting), with a dark band across the end. */
function tail(M, P, C) {
  const A = P === 'sit' ? .1 : .42, U = [0, .6, .64, .97, 1], seg = 6;
  M.net(U.length, seg, (i, j) => { const u = U[i], t = j / seg * TAU, cap = 1 - .85 * sm(.97, 1, u), hw = mix(.011, .027, Math.pow(Math.min(u, .97), .8)) * cap, th = mix(.004, .0016, Math.min(u, .97)) * cap, n = [Math.cos(t) * hw, Math.sin(t) * th], band = sm(.6, .64, u), under = sm(-.2, .1, -Math.sin(t));
    return [pose(P, n[0], .093 - Math.sin(A) * .11 * u + Math.cos(A) * n[1], .118 + Math.cos(A) * .11 * Math.min(u, 1.005) + Math.sin(A) * n[1], 0), blend(blend(C.back, C.under, under * (1 - band) * .8), blend(C.tip, C.under, under * .25), band)]; }, true);
}
/** The bill in two halves, the cere pale. */
function bill(M, P, C) {
  const seg = 4, tube = (R, col) => M.net(R.length, seg, (i, j) => { const [a, b, c, d, w] = R[i], t = j / seg * TAU, q = Math.cos(t) / 2 + .5; return [pose(P, Math.sin(t) * w, mix(c, a, q), mix(d, b, q), 20, SWING, HEAD), col(i)]; }, true);
  tube(UP, i => i < 2 ? [214, 208, 200] : [58, 54, 56]); tube(LO, i => i < 1 ? [150, 146, 142] : [58, 54, 56]);
}
/** The eyes: orange iris, black pupil, set in the head where the close pigeon has them (found once on the head: its widest part at the height of the eye). */
function eyes(M, P) {
  const [x, y, z] = EYE, nrm = UNIT([1, .12, -.18]), fw = UNIT([0, .35, -1]), up = UNIT([nrm[1] * fw[2] - nrm[2] * fw[1], nrm[2] * fw[0] - nrm[0] * fw[2], nrm[0] * fw[1] - nrm[1] * fw[0]]);
  for (const s of [-1, 1]) for (const [rad, h, col] of [[.0046, .0004, [214, 112, 36]], [.0025, .0009, [12, 12, 14]]]) M.net(2, 8, (i, j) => { const t = j / 8 * TAU, R = i ? rad : 0, v = [0, 1, 2].map(e => (e ? (e === 1 ? y : z) : x) + nrm[e] * h * (e ? 1 : 1) + fw[e] * Math.cos(t) * R + up[e] * Math.sin(t) * R); return [pose(P, s * v[0], v[1], v[2], 20, SWING, HEAD), col]; }, true);
}
/** A leg: feathered thigh into the belly, a dark raspberry shank, three toes forward and one back. s: -1 or 1. */
function leg(M, C, s) {
  const belly = hide(C, 3.5, 1), shank = H(LEG), toe = shank.map(v => v * .82), claw = [44, 40, 42], at = (x, y, z) => [s * (x + FOOT[0]), y, z + FOOT[1]];
  M.net(THIGH.length, 6, (i, j) => { const [a, b, c, d, w] = THIGH[i], t = j / 6 * TAU, q = Math.cos(t) / 2 + .5; return [at(Math.sin(t) * w, mix(c, a, q), mix(d, b, q)), blend(belly, shank, sm(2.4, 3, i) * .5)]; }, true);
  M.net(SHANK.length, 5, (i, j) => { const [y, z, r] = SHANK[i], t = j / 5 * TAU; return [at(Math.cos(t) * r, y + Math.sin(t) * r * .5, z + Math.sin(t) * r), shank]; }, true);
  for (const [a, len] of [[.04, .031], [.62, .025], [-.6, .025], [Math.PI - .2, .015]]) { const D = [0, .6, 1], R = [.0025, .0021, .0004], S = Math.sin(a), K = -Math.cos(a);
    M.net(D.length, 4, (i, j) => { const d = D[i] * len, r = R[i], t = j / 4 * TAU + .8, y = r * .9 + (i === 2 ? .002 : 0); return [at(S * d + Math.cos(t) * r * (S > .5 || S < -.5 ? .7 : 1.4) * .8, y + Math.sin(t) * r * .9, K * d - .0005 + Math.cos(t) * r * .3), i === 2 ? claw : i === 1 ? blend(toe, claw, .35) : toe]; }, true); }
}

const MEMO = new Map();
/** A still pigeon, life size, front to -z, feet on y = 0 (the belly when sitting). pose: 'stand' | 'peck' | 'sit'. coat: 0 blue-bar, 1 chequer, 2 dark, 3 pale. */
export function perched(k, { pose: P = 'stand', coat: n = 0 } = {}) {
  const key = P + '|' + n; let g = MEMO.get(key); if (!g) {
    const C = COATS[n] || COATS[0], M = mesh(); body(M, P, C); wing(M, P, C, -1, n === 1); wing(M, P, C, 1, n === 1); tail(M, P, C); bill(M, P, C); eyes(M, P); if (P !== 'sit') { leg(M, C, -1); leg(M, C, 1); } g = M.geo(k); MEMO.set(key, g);
  } return g.clone();
}

/** Twelve birds for the workshop: the coats along x, standing at the back, pecking in the middle, sitting in front. */
export function build(k) { return { parts: { matte: ['stand', 'peck', 'sit'].flatMap((P, i) => [0, 1, 2, 3].map(n => k.put(perched(k, { pose: P, coat: n }), { at: [(n - 1.5) * .3, 0, (i - 1) * .4] }))) } }; }
