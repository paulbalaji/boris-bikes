// The Royal Court Theatre, east side of Sloane Square: red brick and stone in a free Italian manner, with a lit sign band over the doors.
// Walls are drawn in "wall frames": x to the viewer's right along the wall, y up, z out towards the viewer.
import { classical, night, PANES, FLOOD } from './_walls.js';
export const meta = {
  id: 'royal_court_theatre', name: 'Royal Court Theatre',
  about: 'Opened in 1888. John Osborne\'s Look Back in Anger was first performed here in 1956.',
  kind: 'landmark', at: [51.4925, -0.1565], replaces: [6498],
};
const BRICK = 0x7c4536, BRICK2 = 0x70463a, STONE = 0xc9c1ae, TRIM = 0xd2cab8, PAINT = 0xb9b7ae, DARK = 0x1c1f22, SLATE = 0x555b61, STOCK = 0x8d7558;
const Y1 = 4.75, Y2 = 9.15, Y3 = 12.55, YC = 16, YP = 17.7; // first, second and third floors, cornice, parapet

export function build(k, detail) {
  const far = !!detail, near = !far, { THREE, box, cyl, lathe, rod } = k;
  const { rnd, quad, add, at, wall, face, blk, course, geo, parts, curve, panel, curveY, hood, keystone, swag, shield, corinthian, rail, dentils } = classical(k, far, 31);

  /** Window in an opening: glass that is lit in some rooms, frame, bars nx by ny. meet: the thick rail of a sash, as a share of the height. */
  function sash(o, z, { nx = 2, ny = 4, hex = 0xe3dfd3, meet = .5, on = -1, blind = true, glass = 0x3b464b, thin = .028 } = {}) {
    const a = o.x - o.w / 2, b = o.x + o.w / 2, g = z - (o.d ?? .25), t = .75 + rnd() * .5, P = curve(o), ys = P[0][1], r = rnd(), l = on >= 0 ? on : r < .5 ? .02 : .35 + rnd() * .5, H = o.h, uv = (p, q) => [l, (p - o.y) / H, l, (q - o.y) / H];
    face('panes', a, b, o.y, ys, g, glass, [t * .8, t * .8, t * 1.2, t * 1.2], uv(o.y, ys)); if (o.kind) for (let i = 0; i < P.length - 1; i++) quad('panes', [P[i][0], ys, g], [P[i + 1][0], ys, g], [...P[i + 1], g], [...P[i], g], glass, t * 1.2, uv(ys, ys + 1));
    if (far) { if (!o.plain) { face('tint', o.x - .04, o.x + .04, o.y, ys, g + .03, hex); face('tint', a, b, o.y + H * meet - .04, o.y + H * meet + .04, g + .03, hex); } return; }
    if (blind && !o.kind && rnd() > .62) { const h = (ys - o.y) * (.15 + rnd() * .4); face('tint', a, b, ys - h, ys, g + .008, 0xbcb4a0, .8); }
    const F = (x0, x1, y0, y1, q = .05) => blk('tint', x0, x1, y0, y1, g, g + q, hex, 1, x1 - x0 < y1 - y0 ? 'tb' : 'lr'), m = .06; F(a, a + m, o.y, ys, .07); F(b - m, b, o.y, ys, .07); F(a, b, o.y, o.y + .09, .07); if (!o.kind) F(a, b, ys - m, ys, .07);
    for (let i = 1; i < nx; i++) { const x = a + o.w * i / nx, top = o.kind ? curveY(P, x) : ys; F(x - thin / 2, x + thin / 2, o.y, top, .035); } for (let j = 1; j < ny; j++) { const y = o.y + H * j / ny; if (y < ys - .05) F(a, b, y - thin / 2, y + thin / 2, .035); } if (meet) F(a, b, o.y + H * meet - .035, o.y + H * meet + .035, .08);
    if (o.kind) { if (H * meet < ys - o.y - .3 || !meet) F(a, b, ys - .035, ys + .035, .06); for (let i = 0; i < P.length - 1; i++) { const [p, q] = [P[i], P[i + 1]], sh = ([x, y]) => [o.x + (x - o.x) * .93, ys + (y - ys) * .93 - .005]; quad('tint', [...sh(p), g + .07], [...sh(q), g + .07], [...q, g + .07], [...p, g + .07], hex); } }
  }

  /** Leaf scrolls running out both ways from the middle, to fill a panel or a pediment. */
  function scrolls(slot, x, y, z, w, h, hex, n = 3) { if (far) return; for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const c = x + s * w / 2 * (i + .75) / (n + .3), r = h * .42 * (1 - i / n * .45), P = []; for (let j = 0; j <= 9; j++) { const a = j / 9 * 5.2 + (i % 2 ? Math.PI : 0), q = r * (1 - j / 9 * .78); P.push({ at: [c + s * Math.cos(a) * q * 1.15, y + Math.sin(a) * q * (i % 2 ? 1 : -1), z + .03], r: r * .17 * (1.15 - j / 12) }); } add(slot, k.body(P, hex, 4)); add(slot, k.put(lathe([[r * .3, 0], [r * .25, .05], [0, .09]], hex, 8), { at: [c, y, z + .02], rot: [Math.PI / 2, 0, 0] })); } }

  const A = [-9.3, -14.1], B = [-6.5, 1.9], L = Math.hypot(2.8, 16), OUT = [3.1, 13.14], MID = 8.12, X = [0, .75, 4.55, 5.2, 11.04, 11.69, 15.49, L]; // piers between the three bays
  const ped = (slot, x, y, w, h, z, d, hex) => { // raking pediment with a sunk field
    quad(slot, [x - w / 2, y, z + .05], [x + w / 2, y, z + .05], [x, y + h, z + .05], [x, y + h, z + .05], hex, .92); const t = .24; for (const s of [-1, 1]) { const o = [x + s * (w / 2 + .25), y], p = [x, y + h + .1], q = (a, z) => [...a, z], up = a => [a[0], a[1] + t], F = (...v) => quad(slot, ...(s < 0 ? v : [v[1], v[0], v[3], v[2]]), hex); F(q(o, z + d), q(p, z + d), q(up(p), z + d + .08), q(up(o), z + d + .08)); F(q(o, z), q(p, z), q(p, z + d), q(o, z + d)); F(q(up(o), z + d + .08), q(up(p), z + d + .08), q(up(p), z - .3), q(up(o), z - .3)); }
    blk(slot, x - w / 2 - .25, x + w / 2 + .25, y - .16, y, z, z + d, hex); };
  const camber = (slot, x, y, w, h, z, d, hex) => { // curved pediment
    const n = far ? 4 : 10, P = Array.from({ length: n + 1 }, (_, i) => { const t = i / n * 2 - 1; return [x + t * w / 2, y + h * (1 - t * t)]; }), t = .17; for (let i = 0; i < n; i++) { const [p, q] = [P[i], P[i + 1]]; quad(slot, [p[0], y, z + .06], [q[0], y, z + .06], [...q, z + .06], [...p, z + .06], hex, .93); quad(slot, [...p, z + d], [...q, z + d], [q[0], q[1] + t, z + d + .05], [p[0], p[1] + t, z + d + .05], hex); if (near) quad(slot, [...p, z], [...q, z], [...q, z + d], [...p, z + d], hex, .72); quad(slot, [p[0], p[1] + t, z + d + .05], [q[0], q[1] + t, z + d + .05], [q[0], q[1] + t, z], [p[0], p[1] + t, z], hex); }
    blk(slot, x - w / 2 - .08, x + w / 2 + .08, y - .15, y, z, z + d, hex); };

  wall(A, B, () => {
    // ---------- upper floors, brick
    const first = [{ x: OUT[0], y: 5.55, w: 1.85, h: 2.85, kind: 'round', d: .34, rslot: 'plain', rev: TRIM }, ...[-1.95, 0, 1.95].map(d => ({ x: MID + d, y: 5.55, w: 1.45, h: 2.85, kind: 'round', d: .34, rslot: 'plain', rev: TRIM })), { x: OUT[1], y: 5.55, w: 1.85, h: 2.85, kind: 'round', d: .34, rslot: 'plain', rev: TRIM }];
    panel('brick', 0, L, Y1, Y2, 0, BRICK, first); first.forEach((o, i) => { sash(o, 0, { nx: 2, ny: 3, meet: 0, on: .75, blind: false, hex: 0x4a4038 }); hood('stone', o, .0, .3, 0, .09, STONE, far ? 0 : 9, 1.1); if (near) hood('plain', o, .3, .4, 0, .16, TRIM); const a = o.w / 2; for (const s of [-1, 1]) { blk('stone', o.x + s * (a + .15) - .15, o.x + s * (a + .15) + .15, o.y, o.y + o.h - a, 0, .09, STONE, 1, 'b'); blk('plain', o.x + s * (a + .15) - .21, o.x + s * (a + .15) + .21, o.y + o.h - a - .08, o.y + o.h - a + .1, 0, .17, TRIM); } });
    blk('plain', .75, L - .75, 5.33, 5.55, 0, .26, TRIM); course('plain', 0, L, [[0, Y1 - .02], [.16, Y1], [.16, Y1 + .16], [0, Y1 + .2]], TRIM);
    if (near) for (const c of [OUT[0], MID, OUT[1]]) { const w = c === MID ? 5.3 : 2.6; blk('plain', c - w / 2, c + w / 2, 4.98, 5.28, 0, .06, TRIM, .92); }
    const second = [{ x: OUT[0], y: 9.95, w: 1.5, h: 2.05, d: .28 }, ...[-1.95, 0, 1.95].map(d => ({ x: MID + d, y: 9.95, w: 1.15, h: 2.05, d: .28 })), { x: OUT[1], y: 9.95, w: 1.5, h: 2.05, d: .28 }]; panel('brick', 0, L, Y2, Y3, 0, BRICK, second);
    const third = [{ x: OUT[0], y: 13.35, w: 1.5, h: 1.95, kind: 'round', d: .28 }, ...[-1.95, 0, 1.95].map(d => ({ x: MID + d, y: 13.25, w: 1.15, h: 1.95, kind: 'round', d: .28 })), { x: OUT[1], y: 13.35, w: 1.5, h: 1.95, kind: 'round', d: .28 }]; panel('brick', 0, L, Y3, YC, 0, BRICK, third);
    course('plain', 0, L, [[0, Y2 - .3], [.1, Y2 - .26], [.12, Y2 - .06], [.3, Y2 + .04], [.3, Y2 + .16], [0, Y2 + .24]], TRIM); if (near) dentils('plain', 0, L, Y2 - .13, Y2 + .02, .06, .14, .12, .26, TRIM);
    second.forEach((o, i) => { sash(o, 0, { nx: 2, ny: 4 }); const a = o.w / 2, e = .17; for (const s of [-1, 1]) blk('plain', o.x + s * (a + e / 2) - e / 2, o.x + s * (a + e / 2) + e / 2, o.y - .1, o.y + o.h + e, 0, .1, TRIM); blk('plain', o.x - a, o.x + a, o.y + o.h, o.y + o.h + e, 0, .1, TRIM, 1, 'lr'); blk('plain', o.x - a - .25, o.x + a + .25, o.y - .26, o.y - .1, 0, .22, TRIM); if (i % 4) { if (near) keystone('plain', o.x, o.y + o.h, .8, 0, .1, TRIM); } });
    third.forEach((o, i) => { sash(o, 0, { nx: 2, ny: 3, meet: .5 }); hood('stone', o, 0, .22, 0, .08, STONE, far ? 0 : 7, .8); const a = o.w / 2; for (const s of [-1, 1]) blk('stone', o.x + s * (a + .11) - .11, o.x + s * (a + .11) + .11, o.y, o.y + o.h - a, 0, .08, STONE); blk('plain', o.x - a - .3, o.x + a + .3, o.y - .16, o.y, 0, .2, TRIM); });
    // outer bays: carved curved pediments over the second-floor windows
    for (const x of OUT) { camber('plain', x, 12.42, 2.55, .72, 0, .34, TRIM); shield('plain', x, 12.72, .08, .42, TRIM); scrolls('plain', x, 12.58, .08, 2.0, .34, TRIM, 2); for (const s of [-1, 1]) if (near) add('plain', k.body([{ at: [x + s * 1.06, 12.28, .1], r: [.09, .16] }, { at: [x + s * 1.06, 12.0, .1], r: [.08, .1] }, { at: [x + s * 1.06, 11.8, .05], r: [.06, .05] }], TRIM, 6)); swag('plain', x, 9.72, 1.2, .02, .07, TRIM); }
    // piers of brick and stone at the sides of the bays
    for (const [a, b] of [[0, .75], [4.55, 5.2], [11.04, 11.69], [15.49, L]]) for (const [y0, y1, st] of [[Y1 + .2, Y2 - .3, 1], [Y2 + .24, YC - .35, 0]]) { blk('brick', a, b, y0, y1, 0, .16, BRICK2, 1.05, 'tb'); const n = Math.round((y1 - y0) / .74); for (let i = 0; i < n; i += 2) blk('stone', a - .02, b + .02, y0 + i * (y1 - y0) / n, y0 + (i + 1) * (y1 - y0) / n, 0, .2, STONE, .95 + rnd() * .08); }
    // middle bay: four leafy columns through two floors
    for (const d of [-2.92, -.975, .975, 2.92]) { const x = MID + d; blk('plain', x - .34, x + .34, Y2 + .2, Y2 + .78, 0, .5, TRIM); corinthian('plain', x, Y2 + .78, YC - .42 - Y2 - .78, .23, .22, TRIM); }
    // entablature, cornice
    blk('plain', 0, L, YC - .4, YC - .1, 0, .2, TRIM, 1, 'lrt'); blk('plain', X[2] - .1, X[5] + .1, YC - .42, YC + .02, 0, .56, TRIM); if (near) scrolls('plain', MID, YC - .2, .57, 5.6, .32, TRIM, 6);
    course('plain', 0, L, [[.2, YC - .1], [.26, YC], [.5, YC + .1], [.62, YC + .14], [.62, YC + .32], [.72, YC + .42], [0, YC + .5]], TRIM, 0, 1); dentils('plain', 0, L, YC - .04, YC + .12, .2, .3, .2, .5, TRIM);
    // parapet: balustrade each side, pediment in the middle with the arms
    const yb = YC + .48; for (const [a, b] of [[.75, 4.1], [12.14, 15.49]]) rail('plain', a, b, yb, 1.1, .12, TRIM); for (const x of [.4, 4.4, 11.84, 15.84]) { blk('plain', x - .4, x + .4, yb, yb + 1.16, -.35, .2, TRIM); blk('plain', x - .47, x + .47, yb + 1.1, yb + 1.26, -.42, .27, TRIM); if (near) add('plain', lathe([[.12, 0], [.1, .1], [.3, .34], [.32, .5], [.2, .66], [.08, .72], [.1, .8], [0, 1]], TRIM, 12, x, yb + 1.24, -.08)); }
    // backs of the parapet, seen from behind over the roofs
    { const back = (x0, x1, y0, y1, z, f = .85) => quad('plain', [x1, y0, z], [x0, y0, z], [x0, y1, z], [x1, y1, z], TRIM, f); back(0, L, YC - .4, yb + .02, -.02); back(4.8, 11.44, yb, yb + .64, -.25); for (const [a, b] of [[.75, 4.1], [12.14, 15.49]]) { back(a, b, yb, yb + .18, -.17); back(a, b, yb + .92, yb + 1.1, -.21); } for (const x of [.4, 4.4, 11.84, 15.84]) { back(x - .4, x + .4, yb, yb + 1.1, -.35); back(x - .47, x + .47, yb + 1.1, yb + 1.26, -.42); } }
    blk('brick', 4.8, 11.44, yb, yb + .5, -.3, .3, BRICK2, 1, 'b'); ped('plain', MID, yb + .62, 6.7, 1.75, .06, .5, TRIM); shield('plain', MID, yb + 1.42, .13, .82, TRIM); scrolls('plain', MID, yb + .98, .13, 5.2, .5, TRIM, 4); quad('plain', [MID + 3.6, yb + .62, -.25], [MID - 3.6, yb + .62, -.25], [MID, yb + 2.5, -.25], [MID, yb + 2.5, -.25], TRIM, .8);
    if (near) add('plain', k.put([lathe([[.12, 0], [.1, .1], [.26, .3], [.28, .45], [.16, .62], [.06, .7], [0, .95]], TRIM, 12)], { at: [MID, yb + 2.62, -.05] }));

    // ---------- the street: painted stone, glass doors, posters
    const gr = [{ x: 1.95, y: .16, w: 1.7, h: 3.05, d: .5 }, { x: 4.2, y: .16, w: 1.7, h: 3.05, d: .5 }, ...[-2.05, 0, 2.05].map(d => ({ x: MID + d, y: .16, w: 1.75, h: 3.05, d: .5 })), { x: 12.04, y: .16, w: 1.7, h: 3.05, d: .5 }, { x: 14.29, y: .16, w: 1.7, h: 3.05, d: .5 }];
    panel('plain', 0, L, 0, 3.6, .12, PAINT, gr); face('plain', 0, L, 3.6, Y1, .12, PAINT, .9); blk('stone', 0, L, 0, .16, .12, .3, 0x8d8a82, 1, 'lrb'); for (let i = 0; near && i <= 7; i++) { const e = [.55, 3.075, 5.13, 7.1, 9.14, 11.1, 13.165, 15.69][i]; blk('plain', e - .17, e + .17, .16, .62, .12, .2, PAINT, .82, 'b'); blk('plain', e - .2, e + .2, 3.02, 3.2, .12, .22, PAINT); }
    gr.forEach((o, i) => {
      const a = o.x - o.w / 2, b = o.x + o.w / 2, z = -.38, poster = i === 0 || i === 6; if (far) { face(poster ? 'inside' : 'inside', a, b, .16, 3.21, z, poster ? (i ? 0x2c4054 : 0xb0a896) : [0x7a2f28, 0x5e4836, 0x7a2f28][i % 3], .6); return; }
      if (poster) { face('paint', a, b, .16, 3.21, z, DARK); face('bill' + (i ? 1 : 0), a + .18, b - .18, .75, 2.85, z + .06, 0xffffff); for (const q of [[a + .1, a + .18, .67, 2.93], [b - .18, b - .1, .67, 2.93], [a + .1, b - .1, .67, .75], [a + .1, b - .1, 2.85, 2.93]]) blk('metal', ...q, z, z + .09, 0x8d8a82); return; }
      // foyer behind glass
      const D = z - 2.2; face('inside', a - .3, b + .3, .16, 3.4, D, [0x9c3a2c, 0xb07c4c, 0x9c3a2c][i % 3], .9); quad('inside', [a, .17, z], [b, .17, z], [b, .17, D], [a, .17, D], 0x7a5c40); quad('inside', [a, 3.2, D], [b, 3.2, D], [b, 3.2, z], [a, 3.2, z], 0xcbbd9f); quad('inside', [a, .16, z], [a, .16, D], [a, 3.21, D], [a, 3.21, z], 0xa8794e, .8); quad('inside', [b, .16, D], [b, .16, z], [b, 3.21, z], [b, 3.21, D], 0xa8794e, .8);
      if (i === 3) { face('inside', o.x - .55, o.x + .55, 1.1, 2.3, D + .02, 0xe6d9b8); } add('glow', [cyl(.05, .13, .2, 0xffe0a8, 8, o.x, 2.75, z - 1.1)]); add('matte', cyl(.008, .008, .35, DARK, 4, o.x, 3.03, z - 1.1));
      face('clear', a, b, .16, 3.21, z, 0x9fb0b2); for (const [p, q, r, s] of [[a, a + .08, .16, 3.21], [b - .08, b, .16, 3.21], [o.x - .06, o.x + .06, .16, 2.5], [a, b, 2.45, 2.56], [a, b, .16, .36], [a, b, 3.13, 3.21]]) blk('paint', p, q, r, s, z - .04, z + .05, DARK); for (const s of [-1, 1]) blk('gold', o.x + s * .13 - .018, o.x + s * .13 + .018, .95, 1.55, z + .05, z + .12, 0xb79a5c);
    });
    // canopy and sign band
    blk('paint', .6, L - .6, 3.2, 3.6, .1, .2, DARK, 1, 'lr');
    const c0 = 1.0, c1 = L - 1.0, yc = 3.42, zc = 1.75, hs = .98; quad('matte', [c0, yc, .12], [c1, yc, .12], [c1, yc, zc], [c0, yc, zc], 0x4a4c4c); quad('metal', [c0, yc + hs, zc], [c1, yc + hs, zc], [c1, yc + hs + .1, .12], [c0, yc + hs + .1, .12], 0x6b7074); face('sign', c0, c1, yc, yc + hs, zc, 0xffffff, 1, [0, 0, 1, 1]); quad('paint', [c0, yc, .12], [c0, yc, zc], [c0, yc + hs, zc], [c0, yc + hs, .12], DARK); quad('paint', [c1, yc, zc], [c1, yc, .12], [c1, yc + hs, .12], [c1, yc + hs, zc], DARK);
    if (near) { for (const y of [yc - .03, yc + hs - .03]) blk('metal', c0 - .04, c1 + .04, y, y + .07, zc - .05, zc + .05, 0x8d9294); for (let i = 0; i < 7; i++) for (const z of [.65, 1.25]) add('glow', k.paint(new THREE.CircleGeometry(.075, 8), 0xffe2b0, c0 + (i + .5) * (c1 - c0) / 7, yc - .012, z, Math.PI / 2)); for (const x of [c0 + 1.6, MID - 2, MID + 2, c1 - 1.6]) add('metal', rod([x, yc + hs, zc - .1], [x, 5.15, .14], .022, 0x4a4d50, .022, 5)); }
  });

  // ---------- south side along the lane, back and roofs
  const ring = [[-9.3, -14.1], [16.7, -18.8], [18.9, -7], [21.2, -7.3], [21.5, -4.3], [26.9, -5.8], [30.1, -.2], [23.8, .9], [19.9, 2], [16.9, 2.2], [11.3, 1.9], [7.7, 1.2], [7.4, 0], [-6.5, 1.9]];
  wall([-6.5, 1.9], [7.4, 0], w => { const o = []; for (let i = 0; i < 4; i++) o.push(2 + i * 3.1);
    for (const [y, h] of [[1.3, 1.7], [5.6, 2], [9.8, 1.9]]) { const ops = o.map(x => ({ x, y, w: 1.05, h, kind: 'seg', d: .2 })), a = y < 2 ? 0 : y < 6 ? 4.6 : 9.1, b = y < 2 ? 4.6 : y < 6 ? 9.1 : 14.2; panel('brick', 0, w, a, b, 0, a ? BRICK2 : BRICK, ops); ops.forEach(q => { sash(q, 0, { nx: 2, ny: 4 }); if (near) blk('stone', q.x - .62, q.x + .62, q.y - .14, q.y, 0, .1, STONE); }); }
    blk('stone', 0, .5, 0, YC, 0, .06, STONE, 1, 'b'); course('plain', 0, 2.4, [[.2, YC - .1], [.62, YC + .14], [.62, YC + .32], [.72, YC + .42], [0, YC + .5]], TRIM, 1, 0); face('brick', 0, 2.4, 14.2, YP, 0, BRICK2); blk('stone', 0, w, 14.2, 14.36, -.3, .08, STONE); });
  const plain = (a, b, h, hex = STOCK, y = 0) => wall(a, b, w => { face('brick', 0, w, y, h, 0, hex); blk('stone', 0, w, h - .02, h + .12, -.3, .05, 0xa9a395); });
  for (const [i, h] of [[11, 14.2], [10, 14.2], [9, 14.2], [8, 14.2], [7, 7], [6, 7], [5, 7], [4, 7], [3, 7], [2, 14.2], [1, 14.2], [0, 14.2]]) plain(ring[i + 1], ring[i], h);
  const inset = q => q.map(([x, z]) => [x + (9 - x) * .012, z + (-7 - z) * .02]); add('roof', [k.prism(inset([...ring.slice(0, 3), ...ring.slice(8)]), 13.9, 14.05, SLATE), k.prism(ring.slice(2, 9), 6.7, 6.9, SLATE)]); plain(ring[8], ring[2], 14.2, STOCK, 6.8);
  // front range: its roof, gable walls above the neighbours
  { const q = [[-9.3, -14.1], [-3.6, -15.13], [-.8, 1.12], [-6.5, 1.9]]; add('roof', k.prism([[-9, -13.9], [-3.6, -14.9], [-.9, 1], [-6.2, 1.6]], 16.2, 16.4, SLATE)); plain(q[3], q[2], YP - .4, BRICK2, 14); plain(q[2], q[1], YP - .4, STOCK, 13.9); plain(q[1], q[0], YP - .4, STOCK, 14); }
  // auditorium roof and the stage tower
  at(5.2, 0, -7.6, .173, () => add('roof', k.roof(9.5, 13.5, 3, SLATE, 'hip', 14.05))); at(14.2, 0, -8.2, .173, () => { add('brick', box(8.4, 7.2, 13.6, STOCK, 0, 17.4)); add('stone', box(8.7, .25, 13.9, 0xa9a395, 0, 21.1)); if (near) { add('metal', [box(2.2, .9, 1.6, 0x7e8486, -1.8, 21.6, 2), box(1.6, 1.2, 1.6, 0x7e8486, 1.4, 21.7, -3)]); for (const z of [-4.5, 0, 4.5]) add('brick', box(.35, 7, .8, BRICK2, -4.25, 17.3, z)); } });

  // ---------- gather
  const extra = [
    { geo: geo('panes'), mat: night(k, 'glass', 'rcpanes', PANES) }, { geo: geo('inside'), mat: night(k, 'matte', 'rcinside', 'totalEmissiveRadiance += diffuseColor.rgb * uNight * vec3(.95, .72, .45);') },
    { geo: geo('brick'), mat: night(k, 'brick', 'rcbrick', FLOOD('kP.x < -3. ? .06 + .42 * exp(-max(kP.y - 4.6, 0.) / 5.) : 0.')) }, { geo: geo('plain'), mat: night(k, 'plain', 'rcplain', FLOOD('kP.x < -3. ? .05 + .3 * exp(-max(kP.y - 4.6, 0.) / 6.) : 0.')) }, { geo: geo('stone'), mat: night(k, 'stone', 'rcstone', FLOOD('kP.x < -3. ? .05 + .3 * exp(-max(kP.y - 4.6, 0.) / 6.) : 0.')) },
    k.decal(geo('sign'), 2048, 142, (c, w, h) => { c.fillStyle = '#17191c'; c.fillRect(0, 0, w, h); c.fillStyle = '#f3efe4'; c.font = `600 ${h * .66}px ${k.FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; if ('letterSpacing' in c) c.letterSpacing = '14px'; c.fillText('ROYAL COURT THEATRE', w / 2, h * .54); c.fillStyle = '#c2362b'; c.fillRect(0, h - 9, w, 9); }, { glow: 1.3, key: 'rc-sign' })];
  const bill = (bg, fg, l) => (c, w, h) => { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.fillStyle = fg; c.textAlign = 'left'; l.forEach(([t, y, s]) => { c.font = `700 ${s}px ${k.FONT}`; c.fillText(t, w * .07, y * h, w * .86); }); };
  if (near) extra.push(k.decal(geo('bill0'), 512, 800, (c, w, h) => { bill('#d8d2c2', '#1b1b1d', [['NEW', .2, 150], ['PLAYS', .35, 150], ['ROYAL COURT', .93, 52]])(c, w, h); c.fillStyle = '#b8352c'; c.beginPath(); c.arc(w * .6, h * .62, w * .27, 0, 7); c.fill(); c.fillStyle = '#1b1b1d'; c.fillRect(w * .07, h * .6, w * .5, h * .04); }, { glow: .9, key: 'rc-bill0' }), k.decal(geo('bill1'), 512, 800, (c, w, h) => { bill('#22384c', '#efe7d2', [['THE', .16, 110], ['NEXT', .3, 150], ['SEASON', .43, 118], ['SLOANE SQUARE', .93, 50]])(c, w, h); c.strokeStyle = '#d9a63c'; c.lineWidth = 16; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(w * .1, h * (.5 + i * .055)); c.lineTo(w * .9, h * (.56 + i * .045)); c.stroke(); } }, { glow: .9, key: 'rc-bill1' }));
  return { parts: { ...parts('roof', 'paint', 'metal', 'glow', 'gold', 'clear', 'matte'), paint: k.merge([geo('paint'), geo('tint')]) }, extra };
}
