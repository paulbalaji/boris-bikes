// The Royal School of Mines on Prince Consort Road (Aston Webb, 1909 to 1913): Portland stone, a giant order in the middle, a half-domed porch between two memorials.
import { campus } from './_campus.js';
export const meta = {
  id: 'imperial_mines', name: 'Royal School of Mines',
  about: 'Aston Webb designed this Portland stone front, finished in 1913. The school itself was founded in 1851.',
  kind: 'landmark', at: [51.49978, -.17566], replaces: [36078],
  clear: [[[12.9, -4.1], [-15.3, -0.5], [-16.3, -8.0], [11.9, -11.6]]],
};
const ST = 0xd2c9b4, ST2 = 0xc4bba6, SLATE = 0x59616a, FR = 0xe9e6dc;

export function build(k, detail) {
  const B = campus(k, detail, meta.at), { far, wall, walls, top, slope } = B;
  const R = [[22.3, -136.9], [160.7, -154.5], [167.1, -110.6], [140.2, -106.7], [137.2, -130.8], [97.5, -125.8], [96.9, -131], [42.4, -124], [41.9, -127.7], [23.6, -125.9]], W = walls(R), N = W[0], E = W[1];
  const Y1 = 5.1, Y2 = 10.4, Y3 = 14.6, EV = 16.2, c = N.L / 2, a = 23;
  /** A stretch of the wings: rusticated below, two tall storeys, cornice, parapet. */
  function wing(w, x0, x1) {
    const n = Math.max(1, Math.round((x1 - x0) / 4.6)), b = (x1 - x0) / n, W1 = 1.75, pw = b - W1, base = { x0, x1, n, pw, frame: FR, d: .4, gl: 0x222c30 };
    w.box('stone', ST2, x0, x1, 0, .9, -.1, .3, 'lrt'); w.floors([{ h: Y1, s: 1.5, t: 4.1, wall: ['stone', ST2], c: 2, r: 2 }], base); w.box('stone', ST, x0, x1, Y1 - .4, Y1, 0, .3, 'lrtb');
    w.floors([{ h: Y2 - Y1, s: .8, t: 4, wall: ['stone', ST], c: 2, r: 3 }, { h: Y3 - Y2, s: .9, t: 3.2, wall: ['stone', ST], c: 2, r: 2 }], { ...base, y: Y1 }); if (!far) for (let y = .95; y < Y1 - .5; y += .52) for (let i = 0; i <= n; i++) w.box('stone', 0xa79e8b, Math.max(x0, x0 + i * b - pw / 2), Math.min(x1, x0 + i * b + pw / 2), y, y + .045, 0, .01, '');
    for (let i = 0; i < n; i++) { const x = x0 + (i + .5) * b; w.surround(x, W1, Y1 + .8, Y1 + 4, { hex: ST, hood: i % 2 ? 'bow' : 'gable' }); w.surround(x, W1, Y2 + .9, Y2 + 3.2, { hex: ST }); }
    w.quad('stone', ST, x0, x1, Y3, EV - .8); w.cornice('stone', ST, EV - .9, .9, .8, x0, x1); w.box('stone', ST, x0, x1, EV, EV + 1.3, -.4, .1, 'lrtb'); if (!far) { for (let i = 0; i < (x1 - x0) / .7; i++) w.box('stone', ST2, x0 + i * .7, x0 + i * .7 + .3, EV - 1.15, EV - .85, 0, .38, 'lrb'); for (let i = 0; i < n; i++) { const x = x0 + (i + .5) * b; for (let j = 0; j < 7; j++) w.quad('stone', 0x8d8574, x - 1.2 + j * .38, x - 1.05 + j * .38, EV + .3, EV + 1, .11); } }
    for (let i = 0; i < n; i++) w.dormer(x0 + (i + .5) * b, EV + 1, 1.9, 2.3, -1.6, { hex: ST, roof: SLATE });
  }
  wing(N, 0, c - a); wing(N, c + a, N.L); wing(E, 0, E.L);
  slope('roof', SLATE, B.inset(R, .4), EV + .6, 3.4, EV + 5, 0x6d7275);
  // courtyard sides in white glazed brick
  for (const w of W.slice(2)) if (w.L > 5) { w.floors([{ h: Y1, s: 1.2, t: 4 }, { h: Y2 - Y1, s: 1, t: 4 }, { h: Y3 - Y2, s: .9, t: 3.3 }, { h: EV + .6 - Y3, s: 0, t: 0 }], { bw: 3.6, pw: 1.7, wall: ['brick', 0xb9b2a0], frame: FR }); w.box('stone', ST2, 0, w.L, EV + .5, EV + .8, -.3, .2); } else w.quad('brick', 0xb9b2a0, 0, w.L, 0, EV + .6);
  // ---------- the middle: porch, giant pilasters, lettered frieze, attic
  { const z = 1.6, x0 = c - a, x1 = c + a, por = 6.4, A = N.at(x0, 0, z), D = N.at(x1, 0, z), F = wall([A[0] + B.OX, A[2] + B.OZ], [D[0] + B.OX, D[2] + B.OZ]), m = a, H = 17.4, bays = [[0, m - por - .01], [m + por + .01, a * 2]];
    for (const [p, q] of bays) { const n = 3, b = (q - p) / n, W1 = 2.1, o = { x0: p, x1: q, n, pw: b - W1, frame: FR, d: .5, gl: 0x222c30, wall: ['stone', ST] }; F.box('stone', ST2, p, q, 0, .95, 0, .35, 'lrt'); F.floors([{ h: Y1, s: 1.4, t: 4.1, wall: ['stone', ST2], r: 2 }, { h: 5.9, s: .9, t: 4.5, r: 3 }, { h: H - Y1 - 5.9, s: 1, t: 4.3, r: 2 }], o); F.box('stone', ST, p, q, Y1 - .45, Y1, 0, .55, 'lrtb');
      for (let i = 0; i < n; i++) { const x = p + (i + .5) * b; F.surround(x, W1, Y1 + .9, Y1 + 4.5, { hex: ST, hood: i % 2 ? 'gable' : 'bow' }); F.surround(x, W1, Y1 + 6.9, Y1 + 10.2, { hex: ST }); if (!far) { F.box('stone', ST, x - 1.6, x + 1.6, Y1, Y1 + .2, 0, .9); for (let j = 0; j < 9; j++) F.box('stone', ST, x - 1.45 + j * .35, x - 1.33 + j * .35, Y1 + .2, Y1 + .9, .6, .78, 'lr'); F.box('stone', ST, x - 1.6, x + 1.6, Y1 + .9, Y1 + 1.02, .5, .9); } }
      for (let i = 0; i <= n; i++) { const x = Math.min(q - .75, Math.max(p + .75, p + i * b)); F.box('stone', 0xd8d0bc, x - .62, x + .62, Y1 + .5, H - 1.1, 0, .5, 'lr'); F.box('stone', ST, x - .78, x + .78, Y1, Y1 + .5, 0, .68, 'lrt'); F.box('stone', ST, x - .8, x + .8, H - 1.1, H - .75, 0, .62, 'lrb'); F.box('stone', 0xdcd4c0, x - .72, x + .72, H - .75, H - .2, 0, .72, 'lrb'); F.box('stone', ST, x - .9, x + .9, H - .2, H, 0, .85, 'lrb'); if (!far) for (const s of [-.55, .55]) F.put('stone', k.cyl(.2, .2, .55, ST, 9, 0, 0, 0, Math.PI / 2), x + s, H - .5, .75); if (!far) for (let j = 0; j < 5; j++) F.quad('stone', 0xaaa18d, x - .45 + j * .2, x - .37 + j * .2, Y1 + .9, H - 1.5, .505); }
      if (!far) for (let y = 1; y < Y1 - .5; y += .52) for (let i = 0; i <= n; i++) F.box('stone', 0xa79e8b, Math.max(p, p + i * b - (b - W1) / 2), Math.min(q, p + i * b + (b - W1) / 2), y, y + .05, 0, .012, ''); }
    // the porch: a tall apse under a half dome, three storeys of windows curving round it
    { const rad = 5.1, top0 = 10.7, seg = far ? 6 : 12, q = i => { const t = Math.PI * (1 - i / seg); return [Math.cos(t) * rad, -Math.sin(t) * rad]; }; F.arch('stone', ST, m - por, m + por, 0, H, { x: m, w: rad * 2, h: top0 + rad, d: 1, gs: null, trim: ['stone', 0xdcd4c0] });
      const P = Array.from({ length: seg + 1 }, (_, i) => { const [x, d] = q(i), v = F.at(m + x, 0, d - .9); return [v[0] + B.OX, v[2] + B.OZ]; });
      for (let i = 0; i < seg; i++) { const w = wall(P[i], P[i + 1]), hole = far || i % 2 ? w.L * .72 : w.L * .9, o = { n: 1, pw: w.L - hole, end: (w.L - hole) / 2, wall: ['stone', ST], frame: FR, d: .2, c: 1, gl: 0x20292d }; w.floors([{ h: 4.6, s: .5, t: 3.6, r: 2 }, { h: 3.4, s: .9, t: 2.9 }, { h: top0 - 8, s: .7, t: 2.2 }], o); w.box('stone', 0xdcd4c0, 0, w.L, 4.3, 4.7, -.1, .22, 'tb'); w.box('stone', 0xdcd4c0, 0, w.L, top0 - .3, top0, -.1, .3, 'tb'); if (!far) w.box('stone', 0xdcd4c0, -.12, .12, 4.7, top0 - .3, 0, .2, 'lr'); }
      const lat = far ? 3 : 7, V = (i, j) => { const e = j / lat * Math.PI / 2, [x, d] = q(i); return F.at(m + x * Math.cos(e), top0 + Math.sin(e) * rad, d * Math.cos(e) - .9); }, Q = []; for (let i = 0; i < seg; i++) for (let j = 0; j < lat; j++) Q.push([V(i, j), V(i + 1, j), V(i + 1, j + 1), V(i, j + 1)]); B.add('stone', k.quads(Q, 0xc9c0ab)); { const f = Array.from({ length: seg + 1 }, (_, i) => F.at(m + q(i)[0], .5, q(i)[1] - .9)); B.add('plain', k.quads(Array.from({ length: seg }, (_, i) => { const l = q(i)[0] / rad, r = q(i + 1)[0] / rad; return [F.at(m + l * rad, .5, 1.6), F.at(m + r * rad, .5, 1.6), f[i + 1], f[i]]; }), 0xa79f8d)); }
      for (let i = 0; i < 4; i++) F.box('stone', ST2, m - rad - .4 - i * .3, m + rad + .4 + i * .3, 0, .5 - i * .125, 1, 1.6 + i * .34, 'lrt'); F.box('timber', 0x4a3120, m - 1.2, m + 1.2, .5, 3.6, -rad - .85, -rad - .75, ''); if (!far) for (const x of [-.6, .6]) F.quad('window', 0x2a3336, m + x - .4, m + x + .4, 1.5, 3.3, -rad - .72); if (!far) F.box('glow', 0xffe6bf, m - .25, m + .25, 4.8, 5.3, -2.6, -2.1); }
    for (const s of [0, a * 2]) { const p = N.at(c - a + s, 0, 0), v = F.at(s, 0, 0); const w = s ? wall([v[0] + B.OX, v[2] + B.OZ], [p[0] + B.OX, p[2] + B.OZ]) : wall([p[0] + B.OX, p[2] + B.OZ], [v[0] + B.OX, v[2] + B.OZ]); w.quad('stone', ST, 0, w.L, 0, 24); }
    // entablature with its name, attic storey, cornice and parapet
    F.box('stone', ST, 0, a * 2, H, H + .6, -.2, .75, 'lrb'); F.box('stone', 0xd8d0bc, 0, a * 2, H + .6, H + 1.6, -.2, .6, 'lr'); F.sign('IMPERIAL COLLEGE OF SCIENCE AND TECHNOLOGY', m, H + 1.1, 30, .86, .62, { fg: '#5d5546', size: .72, weight: 500 }); F.cornice('stone', ST, H + 1.6, .8, 1.5); if (!far) for (let i = 0; i < a * 2 / .8; i++) F.box('stone', ST2, i * .8, i * .8 + .36, H + 1.4, H + 1.65, .6, 1, 'lrb');
    F.floors([{ h: 3.6, s: .9, t: 2.8 }], { y: H + 2.4, n: 11, pw: 2.5, wall: ['stone', ST], frame: FR, d: .35 }); F.cornice('stone', ST, H + 6, .6, .6); F.box('stone', ST, 0, a * 2, H + 6.6, H + 7.5, -.4, .1, 'lrtb');
    const r1 = N.at(c - a, 0, -11), r2 = N.at(c + a, 0, -11), f1 = F.at(0, 0, 0), f2 = F.at(a * 2, 0, 0), RR = [f1, f2, r2, r1].map(v => [v[0] + B.OX, v[2] + B.OZ]); walls(RR).forEach((w, i) => { if (i) w.quad('stone', ST2, 0, w.L, EV, H + 7.2); }); slope('roof', SLATE, B.inset(RR, .6), H + 7, 3.6, H + 10, 0x6d7275);
    for (const x of [5, 41]) { const v = F.at(x, 0, -8); B.block('stone', ST2, v[0] + B.OX, v[2] + B.OZ, 1.6, 3.4, H + 6, H + 12); }
    // two memorials: a bust on a tall pillar, a figure seated on each side of it
    for (const s of [-1, 1]) { const x = m + s * 10.9, z1 = 2.6; F.box('stone', ST2, x - 2.9, x + 2.9, 0, 1, .4, z1 + 1.3, 'lrt'); F.box('stone', ST, x - 2.5, x + 2.5, 1, 2.6, .5, z1 + .9, 'lrt'); F.box('stone', 0xdcd4c0, x - 2.65, x + 2.65, 2.6, 2.85, .5, z1 + 1.05, 'lrtb'); F.box('stone', ST, x - .85, x + .85, 2.85, 7.3, .5, z1 - .1, 'lrt'); F.box('stone', 0xdcd4c0, x - 1.1, x + 1.1, 7.3, 7.65, .4, z1 + .2, 'lrtb');
      const fig = (g, X, Y, Z, turn = 0, sc = 1) => F.put('stone', k.put(g, { at: [0, 0, 0], rot: [0, turn, 0], scale: sc }), X, Y, Z), n = far ? 6 : 12, C = 0xb9b09c;
      fig([k.cyl(.3, .62, .75, C, n, 0, .38, 0), k.ball(.33, C, 0, 1.05, .04)], x, 7.65, 1.6); for (const e of [-1, 1]) fig([k.put(k.ball(.52, C), { at: [0, .6, 0], scale: [1.2, .85, 1.15] }), k.cyl(.34, .5, 1.25, C, n, 0, 1.3, -.05, -.08), k.ball(.27, C, 0, 2.22, .05), k.cyl(.2, .27, 1.05, C, n, -.24, .72, .55, Math.PI / 2), k.cyl(.2, .27, 1.05, C, n, .24, .72, .55, Math.PI / 2), k.cyl(.17, .21, 1.2, C, n, -.24, .1, 1.05), k.cyl(.17, .21, 1.2, C, n, .24, .1, 1.05), k.cyl(.12, .16, .95, C, n, -.44, 1.35, .22, -.7), k.cyl(.12, .16, .95, C, n, .44, 1.35, .22, -.7)], x + e * 1.65, 3.35, 2.2, e * .5); } }
  return B.done();
}
