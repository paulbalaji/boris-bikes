// Chelsea Old Town Hall on King's Road: Leonard Stokes' long front of 1907, red brick and stone, with a stone temple front at each end, a bellcote in the middle and a clock hung out over the pavement.
// Laid out in the building's own frame: x runs along the brick middle to the viewer's right, z out towards King's Road, 0,0 at the left end of the middle part.
import { classical, night, PANES, FLOOD } from './_walls.js';
export const meta = {
  id: 'chelsea_town_hall', name: 'Chelsea Old Town Hall',
  about: 'Leonard Stokes gave Chelsea this grand front of brick and stone in 1907. A clock hangs out over the pavement.',
  kind: 'landmark', at: [51.4876, -0.1687], replaces: [35590],
};
const BRICK = 0x8a5644, STONE = 0xcdc6b4, STONE2 = 0xc2baa6, GRANITE = 0x8b8a88, SASH = 0xe6e2d8, SLATE = 0x565d64, LEAD = 0x82888b, DOOR = 0x2b1d14, IRON = 0x1d2322, GILT = 0xc09a45, STOCK = 0x8b7c64;
const W = 31.6, YB = 5.75, YC = 11.3, YT = 12.75, YP = 13.55;  // brick middle: length; first-floor band; underside of the entablature; top of the cornice; top of the parapet

export function build(k, detail) {
  const far = !!detail, near = !far, { box, cyl, lathe, rod } = k;
  const { rnd, quad, add, at, wall, face, blk, course, geo, parts, curve, panel, sash, hood, keystone, swag, shield, rail, dentils } = classical(k, far, 31);

  /** Leaf scrolls running out both ways from the middle, to fill a panel or a pediment. */
  function scrolls(slot, x, y, z, w, h, hex, n = 3) { if (far) return; for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const c = x + s * w / 2 * (i + .75) / (n + .3), r = h * .42 * (1 - i / n * .45), P = []; for (let j = 0; j <= 9; j++) { const a = j / 9 * 5.2 + (i % 2 ? Math.PI : 0), q = r * (1 - j / 9 * .78); P.push({ at: [c + s * Math.cos(a) * q * 1.15, y + Math.sin(a) * q * (i % 2 ? 1 : -1), z + .03], r: r * .25 * (1.15 - j / 12) }); } add(slot, k.body(P, hex, 4)); add(slot, k.put(lathe([[r * .3, 0], [r * .25, .05], [0, .09]], hex, 8), { at: [c, y, z + .02], rot: [Math.PI / 2, 0, 0] })); } }

  const A0 = [40.9, 1.9], RY = Math.atan2(-17.3, -26.5), inFrame = f => at(A0[0], 0, A0[1], RY, f), MID = W / 2;
  /** Main entablature, all round the front. */
  const crown = (L, e0, e1) => {
    face('stone', 0, L, YC, YC + .75, .04, STONE); if (near) blk('stone', 0, L, YC + .3, YC + .37, .04, .1, STONE, 1, 'lr');
    course('stone', 0, L, [[.04, YC + .72], [.14, YC + .78], [.14, YC + .92], [.2, YC + .96], [.62, YC + 1.02], [.62, YC + 1.2], [.76, YC + 1.38], [.76, YC + 1.45], [0, YC + 1.5]], STONE, e0, e1); dentils('stone', 0, L, YC + .82, YC + .99, .14, .16, .15, .3, STONE);
  };
  /** Ionic column; y is its foot. */
  function ionic(x, y, h, r, z) {
    const n = far ? 10 : 30, g = [box(r * 2.8, r * .4, r * 2.8, STONE, 0, r * .2), lathe(far ? [[r * 1.35, r * .4], [r, r * 1.0], [r * .98, h * .4], [r * .85, h - r * .9], [r * 1.1, h - r * .4]] : [[r * 1.34, r * .4], [r * 1.38, r * .52], [r * 1.34, r * .64], [r * 1.14, r * .7], [r * 1.12, r * .8], [r * 1.22, r * .88], [r * 1.2, r * .98], [r * 1.02, r * 1.04], [r, r * 1.2], [r * .985, h * .35], [r * .93, h * .68], [r * .85, h - r * 1.25], [r * .92, h - r * 1.22], [r * .92, h - r * 1.12], [r * .87, h - r * 1.08], [r * .92, h - r * .9], [r * 1.12, h - r * .68], [r * 1.05, h - r * .5]], STONE, n), box(r * 2.5, r * .2, r * 2.5, STONE, 0, h - r * .1)];
    if (near) { g.push(box(r * 2.1, r * .34, r * 1.9, STONE, 0, h - r * .36)); for (const s of [-1, 1]) { g.push(k.put(cyl(r * .42, r * .42, r * 1.8, STONE, 16), { at: [s * r * 1.04, h - r * .66, 0], rot: [Math.PI / 2, 0, 0] })); g.push(k.put(lathe([[r * .45, 0], [r * .45, r * .1], [r * .4, r * .12], [r * .37, r * .04], [r * .31, r * .04], [r * .28, r * .12], [r * .23, r * .12], [r * .2, r * .05], [r * .12, r * .05], [r * .09, r * .15], [0, r * .16]], STONE, 18), { at: [s * r * 1.04, h - r * .66, r * .88], rot: [Math.PI / 2, 0, 0] })); } }
    else g.push(box(r * 2.9, r * .75, r * 1.9, STONE, 0, h - r * .6));
    add('stone', k.put(g, { at: [x, y, z] }));
  }
  /** Stone frame round a square-headed opening, ears at the top, sill, and a small cornice on request. */
  function architrave(o, z, e, p, cap = 0) {
    const a = o.w / 2, t = o.y + o.h; for (const s of [-1, 1]) blk('stone', o.x + s * (a + e / 2) - e / 2, o.x + s * (a + e / 2) + e / 2, o.y, t + e, z, z + p, STONE, 1, 'b'); blk('stone', o.x - a, o.x + a, t, t + e, z, z + p, STONE, 1, 'lr'); blk('stone', o.x - a - e - .12, o.x + a + e + .12, o.y - .18, o.y, z, z + p + .13, STONE);
    if (cap) { face('stone', o.x - a - e, o.x + a + e, t + e, t + e + .3, z + p * .6, STONE, .95); at(0, 0, z, 0, () => course('stone', o.x - a - e, o.x + a + e, [[p * .6, t + e + .26], [p + .08, t + e + .32], [p + .26, t + e + .38], [p + .3, t + e + .54], [0, t + e + .62]], STONE, 1, 1)); if (near) for (const s of [-1, 1]) quad('stone', ...(s < 0 ? [[o.x - a - e, t + e, z], [o.x - a - e, t + e, z + p], [o.x - a - e, t + e + .3, z + p], [o.x - a - e, t + e + .3, z]] : [[o.x + a + e, t + e, z + p], [o.x + a + e, t + e, z], [o.x + a + e, t + e + .3, z], [o.x + a + e, t + e + .3, z + p]]), STONE, .9); }
  }

  /** Brick middle: nine windows wide. */
  function middle() {
    const s = W / 9, xs = Array.from({ length: 9 }, (_, i) => (i + .5) * s);
    const g = xs.map(x => ({ x, y: 1.75, w: 1.6, h: 3.1, kind: 'seg', d: .28, rslot: 'stone', rev: STONE })), f = xs.map(x => ({ x, y: 7.0, w: 1.6, h: 3.1, d: .28, rslot: 'stone', rev: STONE }));
    panel('brick', 0, W, 0, YB, 0, BRICK, g, [.86, .86, 1, 1]); panel('brick', 0, W, YB, YC, 0, BRICK, f);
    blk('stone', 0, W, 0, .95, 0, .2, GRANITE, 1, 'lrb'); course('stone', 0, W, [[.2, .95], [.26, 1.0], [.26, 1.1], [0, 1.2]], STONE);
    g.forEach(o => { sash(o, 0, { nx: 3, ny: 5, hex: SASH }); const a = o.w / 2, sp = o.y + o.h - o.w * .17, P = curve(o); for (const q of [-1, 1]) blk('stone', o.x + q * (a + .13) - .13, o.x + q * (a + .13) + .13, o.y, sp, 0, .09, STONE, 1, 'b');
      for (let i = 0; i < P.length - 1; i++) { const [p, q] = [P[i], P[i + 1]], up = ([x, y]) => [o.x + (x - o.x) * 1.325, y + .27]; quad('stone', [...p, .09], [...q, .09], [...up(q), .09], [...up(p), .09], STONE); if (near) { quad('stone', [...up(p), .09], [...up(q), .09], [...up(q), 0], [...up(p), 0], STONE); quad('stone', [...p, 0], [...q, 0], [...q, .09], [...p, .09], STONE, .75); } }
      if (near) keystone('stone', o.x, o.y + o.h, 1.0, 0, .1, STONE); blk('stone', o.x - a - .38, o.x + a + .38, o.y - .18, o.y, 0, .24, STONE); blk('stone', o.x - a - .2, o.x + a + .2, 1.2, o.y - .18, 0, .07, STONE2, 1, 'tb'); });
    // first-floor band, stone panels under the tall windows
    course('stone', 0, W, [[0, YB - .1], [.1, YB - .06], [.1, YB + .16], [.24, YB + .24], [.24, YB + .36], [0, YB + .44]], STONE);
    f.forEach((o, i) => { sash(o, 0, { nx: 3, ny: 6, hex: SASH }); architrave(o, 0, .24, .1, i !== 4); const a = o.w / 2 + .24; blk('stone', o.x - a, o.x + a, YB + .44, o.y - .18, 0, .08, STONE2, 1, 'tb'); if (near) { blk('stone', o.x - a + .14, o.x + a - .14, YB + .52, o.y - .26, .08, .12, STONE); if (i % 2 === 0) swag('stone', o.x, YB + .74, 1.0, .12, .07, STONE); } });
    crown(W, 0, 0);
    // parapet: brick with stone dies and coping, open balusters over the windows
    face('brick', 0, W, YT, YT + .1, 0, BRICK); for (let i = 0; i < 9; i++) if (i !== 4) rail('stone', i * s + .34, (i + 1) * s - .34, YT + .02, YP - YT, .06, STONE, .27); for (let i = 0; i <= 9; i++) { const x = Math.min(W - .34, Math.max(.34, i * s)); blk('stone', x - .34, x + .34, YT, YP + .04, -.34, .12, STONE, 1, 'b'); quad('stone', [x + .34, YT, -.34], [x - .34, YT, -.34], [x - .34, YP + .04, -.34], [x + .34, YP + .04, -.34], STONE, .85); }
    if (near) for (const x of [.45, W - .45, s * 3, s * 6]) add('metal', [rod([x, 1.2, .09], [x, YC, .09], .055, 0x2a2d2e, .055, 6), box(.3, .3, .2, 0x2a2d2e, x, YC - .2, .1)]);
  }

  /** A stone end: temple front with two tall Ionic columns standing between the corner piers, door in the middle. zr: how far its sides run back. */
  function temple(x0, x1, zf, zl, zr) {
    const L = x1 - x0, m = L / 2, P = 1.75, y0 = .9, R = .52, rec = -1.55, b = (L - 2 * P) / 3, cx = [m - b / 2, m + b / 2], bx = [m - b, m, m + b];
    at(x0, 0, zf, 0, () => {
      // corner piers with their own bases and caps
      for (const [a, c] of [[0, P], [L - P, L]]) {
        face('stone', a, c, 1.1, YC, 0, STONE); quad('stone', ...(a ? [[a, y0, rec], [a, y0, 0], [a, YC, 0], [a, YC, rec]] : [[c, y0, 0], [c, y0, rec], [c, YC, rec], [c, YC, 0]]), STONE, .9);
        blk('stone', a - .06, c + .06, 0, 1.1, rec, .22, GRANITE, 1, 'b'); blk('stone', a - .03, c + .03, 1.1, 1.42, rec, .12, STONE); blk('stone', a - .05, c + .05, YC - .42, YC, rec, .1, STONE); blk('stone', a - .02, c + .02, YC - .62, YC - .54, rec, .05, STONE);
        if (near) { for (let y = 2.1; y < YC - .9; y += .62) blk('stone', a + .02, c - .02, y, y + .03, -.02, .004, 0x9c9585); } }
      // wall behind the columns
      const gw = [{ x: bx[0], y: 2.0, w: 1.45, h: 2.7, d: .25 }, { x: m, y: y0, w: 2.0, h: 4.2, kind: 'round', d: .4 }, { x: bx[2], y: 2.0, w: 1.45, h: 2.7, d: .25 }], fw = bx.map(x => ({ x, y: 6.75, w: 1.5, h: 3.1, d: .25 }));
      panel('stone', P, L - P, y0, YB, rec, STONE2, gw, [.8, .8, .95, .95]); panel('stone', P, L - P, YB, YC, rec, STONE2, fw); blk('stone', P, L - P, YB - .05, YB + .3, rec, rec + .16, STONE, 1, 'lr'); blk('stone', P, L - P, y0, 1.35, rec, rec + .1, STONE, 1, 'lrb');
      for (const o of [gw[0], gw[2]]) { sash(o, rec, { nx: 3, ny: 4, hex: SASH }); architrave(o, rec, .2, .1); } fw.forEach(o => { sash(o, rec, { nx: 3, ny: 6, hex: SASH }); architrave(o, rec, .2, .1, 1); });
      // door with its fanlight
      { const o = gw[1], z = rec - .32, r = 1, t = o.y + o.h - r; hood('stone', o, 0, .26, rec, .12, STONE, 0, near ? 1.5 : 0); for (const s of [-1, 1]) blk('stone', m + s * 1.13 - .13, m + s * 1.13 + .13, y0, t, rec, rec + .12, STONE);
        if (far) { face('paint', m - 1, m + 1, y0, t, z, DOOR); face('panes', m - .8, m + .8, t, t + .75, z, 0x3b464b, 1, [.8, .4, .8, 1]); } else {
          const H = curve(o); for (let i = 0; i < H.length - 1; i++) quad('panes', [H[i][0], t, z], [H[i + 1][0], t, z], [...H[i + 1], z], [...H[i], z], 0x3b464b, 1, [.85, .5, .85, 1]); const n = 8; for (let j = 1; j < n; j++) { const q = Math.PI * j / n; add('white', rod([m + Math.cos(q) * .3, t + .06 + Math.sin(q) * .3, z + .03], [m + Math.cos(q) * .97, t + Math.sin(q) * .97, z + .03], .02, SASH, .02, 4)); } for (let j = 0; j < 8; j++) { const p = Math.PI * j / 8, q = Math.PI * (j + 1) / 8; add('white', rod([m + Math.cos(p) * .3, t + .06 + Math.sin(p) * .3, z + .03], [m + Math.cos(q) * .3, t + .06 + Math.sin(q) * .3, z + .03], .022, SASH, .022, 4)); }
          blk('white', m - 1, m + 1, t - .08, t + .08, z - .02, z + .12, SASH, 1, 'lr'); for (const s of [-1, 1]) { const a = s < 0 ? m - 1 : m + .01, c = s < 0 ? m - .01 : m + 1; face('paint', a, c, y0, t - .08, z, DOOR); for (const [q0, q1] of [[.18, .75], [.9, 1.75], [1.9, 2.95]]) { blk('paint', a + .16, c - .16, y0 + q0, y0 + q1, z, z + .035, 0x3a281b); blk('paint', a + .26, c - .26, y0 + q0 + .1, y0 + q1 - .1, z + .035, z + .06, DOOR, 1.15); } add('gold', k.put(cyl(.045, .045, .06, GILT, 8), { at: [m + s * .12, y0 + 1.05, z + .07], rot: [Math.PI / 2, 0, 0] })); } } }
      // floor, granite step front, stairs in the middle bay, ceiling
      quad('stone', [P, y0, rec], [P, y0, .2], [L - P, y0, .2], [L - P, y0, rec], 0xa9a498); for (const [a, c] of [[P, m - 1.7], [m + 1.7, L - P]]) face('stone', a, c, 0, y0, .2, GRANITE); for (let i = 0; i < 6; i++) blk('stone', m - 1.7, m + 1.7, 0, y0 - i * .15, .2, .2 + .32 * i + .02, 0xb3aea2, 1 - i * .012, 'b');
      for (const s of [-1, 1]) { const x = m + s * 1.87; blk('stone', x - .17, x + .17, 0, y0 + .12, .2, 1.95, GRANITE, 1, 'b'); if (near) { add('metal', [cyl(.05, .09, 2.1, IRON, 8, x, y0 + 1.17, 1.65), k.put(lathe([[.13, 0], [.15, .1], [.07, .22], [.05, .4]], IRON, 8), { at: [x, y0 + .12, 1.65] }), lathe([[.05, 0], [.17, .06], [.17, .1]], IRON, 8, x, y0 + 2.2, 1.65), k.spire(.2, y0 + 2.72, y0 + 3.02, IRON, 8, .03).translate(x, 0, 1.65)]); add('glow', lathe([[.13, 0], [.2, .22], [.17, .44]], 0xffe6b8, 10, x, y0 + 2.29, 1.65)); } }
      quad('stone', [P, YC, rec], [L - P, YC, rec], [L - P, YC, 0], [P, YC, 0], STONE, .75);
      for (const x of cx) { blk('stone', x - .78, x + .78, 0, y0 + .02, .19, .3, GRANITE, 1, 'b'); ionic(x, y0, YC - y0, R, -.52); }
      crown(L, 1, 1); blk('stone', 0, L, YT - .02, YT + .0, -.5, .02, STONE, 1, 'b');
      // pediment
      const y = YT + .02, hw = L / 2 + .72, rise = 2.75, t = .42; quad('stone', [m - hw, y, .04], [m + hw, y, .04], [m, y + rise, .04], [m, y + rise, .04], STONE2, .97);
      for (const s of [-1, 1]) { const F = (hx, ...v) => quad(hx === SLATE ? 'roof' : 'stone', ...(s < 0 ? v : [v[1], v[0], v[3], v[2]]), hx), q = (u, d, z) => [m + s * hw * (1 - u), y + rise * u + d, z]; F(STONE, q(0, 0, .66), q(1, 0, .66), q(1, t, .8), q(0, t, .8)); F(STONE2, q(0, 0, .04), q(1, 0, .04), q(1, 0, .66), q(0, 0, .66)); if (near) { F(STONE, q(0, -.24, .2), q(1, -.24, .2), q(1, 0, .2), q(0, 0, .2)); for (let i = 1; i < 21; i++) { const u = i / 21.5, x = m + s * hw * (1 - u), yy = y + rise * u; blk('stone', x - .09, x + .09, yy - .2, yy - .02, .2, .38, STONE, .95, 't'); } }
        F(SLATE, q(0, t, .8), q(1, t, .8), q(1, t, -14.4), q(0, t, -14.4)); }
      shield('stone', m, y + 1.02, .1, 1.0, STONE); scrolls('stone', m, y + .52, .06, 8.6, .78, STONE, 4); if (near) for (const s of [-1, 1]) swag('stone', m + s * 1.55, y + 1.2, 1.3, .06, .13, STONE);
      for (const [x, yy] of [[m, y + rise + t], [.25, YT + .35], [L - .25, YT + .35]]) { blk('stone', x - .34, x + .34, yy - .4, yy + .28, -.45, .45, STONE, 1, 'b'); quad('stone', [x + .34, yy - .4, -.45], [x - .34, yy - .4, -.45], [x - .34, yy + .28, -.45], [x + .34, yy + .28, -.45], STONE); if (near) add('stone', lathe([[.16, 0], [.12, .1], [.31, .4], [.34, .58], [.2, .72], [.1, .8], [.13, .9], [0, 1.12]], STONE, 14, x, yy + .28, 0)); }
      // back gable
      quad('brick', [m + hw, y + t, -14.4], [m - hw, y + t, -14.4], [m, y + rise + t, -14.4], [m, y + rise + t, -14.4], STOCK);
    });
    // sides: stone return, then brick
    for (const [a, c, z1, far2] of [[[x0, zl], [x0, zf], 0], [[x1, zf], [x1, zr], 1]]) wall(a, c, w => { const q = Math.min(w, 2.6), [p, r] = z1 ? [0, q] : [w - q, w]; face('stone', p, r, 0, YC, 0, STONE); blk('stone', p, r, 0, 1.1, 0, .2, GRANITE, 1, 'b'); if (w > q + .1) { const [e, f] = z1 ? [q, w] : [0, w - q], n = Math.max(1, Math.round((f - e) / 3.9)), up = [], lo = []; for (let i = 0; i < n; i++) { const x = e + (i + .5) * (f - e) / n; lo.push({ x, y: 1.75, w: 1.35, h: 2.9, kind: 'seg', d: .2 }); up.push({ x, y: 7, w: 1.35, h: 3, d: .2 }); } panel('brick', e, f, 0, YB, 0, BRICK, lo); panel('brick', e, f, YB, YC, 0, BRICK, up); [...lo, ...up].forEach(o => { sash(o, 0, { nx: 3, ny: 5, hex: SASH }); blk('stone', o.x - .85, o.x + .85, o.y - .16, o.y, 0, .12, STONE); }); blk('stone', e, f, YB, YB + .3, 0, .1, STONE); } crown(w, z1 ? 1 : 0, z1 ? 0 : 1); });
  }

  /** Bellcote over the middle window: a carved stone block pushed out on brackets, an arch with the bell in it, a split pediment. */
  function bellcote() {
    at(MID, 0, 0, 0, () => {
      const y1 = YC - .1, y2 = 14.35, a = 2.0, z = .8; // the carved block
      blk('stone', -a, a, y1, y2 - .35, -.9, z, STONE); course('stone', -a, a, [[z, y2 - .5], [z + .1, y2 - .42], [z + .1, y2 - .32], [z + .3, y2 - .22], [z + .34, y2 - .02], [z - .1, y2 + .05]].map(([q, y]) => [q, y]), STONE); for (const s of [-1, 1]) blk('stone', s > 0 ? a : -a - .3, s > 0 ? a + .3 : -a, y2 - .3, y2, -.9, z + .3, STONE);
      quad('stone', [-a - .3, y2, z + .1], [a + .3, y2, z + .1], [a + .3, y2, -.9], [-a - .3, y2, -.9], STONE); quad('stone', [a, YT, -.9], [-a, YT, -.9], [-a, y2, -.9], [a, y2, -.9], STONE, .85);
      if (near) { blk('stone', -a + .2, a - .2, y1 + .32, y2 - .72, z, z + .05, STONE2); shield('stone', 0, y1 + 1.55, z + .06, 1.2, STONE); scrolls('stone', 0, y1 + 1.35, z + .06, 3.6, 1.0, STONE, 2); for (const s of [-1, 1]) swag('stone', s * 1.25, y2 - .8, .95, z + .06, .11, STONE);
        for (const x of [-1.65, 1.65]) add('stone', k.body([{ at: [x, y1 - .02, z - .12], r: [.17, .2] }, { at: [x, y1 - .22, z - .2], r: [.17, .25] }, { at: [x, y1 - .5, z - .5], r: [.15, .22] }, { at: [x, y1 - .85, .22], r: [.14, .14] }, { at: [x, y1 - 1.05, .1], r: [.1, .08] }], STONE, 8)); }
      // arch and bell
      const b = 1.55, h = 3.0, D = .72, o = { x: 0, y: y2 + .35, w: 1.5, h: 2.35, kind: 'round', d: D * 2 };
      panel('stone', -b, b, y2, y2 + h, D, STONE, [o]); at(0, 0, 0, Math.PI, () => panel('stone', -b, b, y2, y2 + h, D, STONE, [{ ...o, d: 0 }])); for (const s of [-1, 1]) quad('stone', ...(s < 0 ? [[-b, y2, -D], [-b, y2, D], [-b, y2 + h, D], [-b, y2 + h, -D]] : [[b, y2, D], [b, y2, -D], [b, y2 + h, -D], [b, y2 + h, D]]), STONE, .95);
      for (const ry of far ? [0] : [0, Math.PI]) at(0, 0, 0, ry, () => { hood('stone', o, 0, .16, D, .07, STONE, 0, near ? .9 : 0); for (const s of [-1, 1]) { const x = s * 1.22; blk('stone', x - .22, x + .22, y2 + .02, y2 + h - .28, D, D + .16, STONE, 1, 'b'); blk('stone', x - .28, x + .28, y2 + h - .28, y2 + h, D, D + .23, STONE); blk('stone', x - .27, x + .27, y2 + .02, y2 + .3, D, D + .22, STONE, 1, 'b'); } });
      if (near) { add('gold', k.put(lathe([[0, .05], [.34, .05], [.36, .1], [.29, .22], [.24, .45], [.2, .6], [.1, .7], [0, .72]], 0x6e6a45, 18), { at: [0, y2 + 1.15, 0] })); add('metal', [rod([-.75, y2 + 1.98, 0], [.75, y2 + 1.98, 0], .05, IRON, .05, 6), box(.16, .16, .16, IRON, 0, y2 + 1.92, 0), k.ball(.07, IRON, 0, y2 + 1.14, 0)]); } else add('metal', lathe([[.34, .05], [.24, .45], [0, .72]], 0x4d4a34, 8, 0, y2 + 1.15, 0));
      // scrolled shoulders
      for (const s of [-1, 1]) if (near) add('stone', k.body([{ at: [s * 2.0, y2 + .2, 0], r: [.2, .5] }, { at: [s * 1.88, y2 + .5, 0], r: [.16, .48] }, { at: [s * 1.8, y2 + .8, 0], r: [.14, .46] }, { at: [s * 1.68, y2 + 1.4, 0], r: [.12, .44] }, { at: [s * 1.6, y2 + 1.9, 0], r: [.07, .42] }], STONE, 8));
      // cornice and split pediment
      const y3 = y2 + h; for (const [w, d, p, q] of [[b + .06, D + .2, 0, .32], [b + .2, D + .36, .32, .42], [b + .36, D + .5, .42, .6]]) add('stone', box(w * 2, q - p, d * 2, STONE, 0, y3 + (p + q) / 2));
      const y4 = y3 + .6; for (const s of [-1, 1]) { const o1 = [s * (b + .36), y4], p1 = [s * .42, y4 + 1.02], t = .26, d = D + .45, F = (...v) => quad('stone', ...(s < 0 ? v : [v[1], v[0], v[3], v[2]]), STONE), q = (c, e, z) => [c[0], c[1] + e, z]; F(q(o1, 0, d), q(p1, 0, d), q(p1, t, d + .06), q(o1, t, d + .06)); F(q(o1, t, d + .06), q(p1, t, d + .06), q(p1, t, -d), q(o1, t, -d)); F(q(p1, 0, -d), q(o1, 0, -d), q(o1, t, -d), q(p1, t, -d)); quad('stone', ...(s < 0 ? [[o1[0], y4, d - .16], [p1[0], y4, d - .16], q(p1, .02, d - .16), q(o1, .02, d - .16)] : [[p1[0], y4, d - .16], [o1[0], y4, d - .16], q(o1, .02, d - .16), q(p1, .02, d - .16)]), STONE2); quad('stone', ...(s < 0 ? [[p1[0], y4, -d + .1], [o1[0], y4, -d + .1], q(o1, .02, -d + .1), q(p1, .02, -d + .1)] : [[o1[0], y4, -d + .1], [p1[0], y4, -d + .1], q(p1, .02, -d + .1), q(o1, .02, -d + .1)]), STONE2); const e = p1[0]; quad('stone', ...(s < 0 ? [[e, y4, d], [e, y4, -d], [e, y4 + 1.02 + t, -d], [e, y4 + 1.02 + t, d + .06]] : [[e, y4, -d], [e, y4, d], [e, y4 + 1.02 + t, d + .06], [e, y4 + 1.02 + t, -d]]), STONE, .85); F(q(o1, 0, d - .16), q(p1, 0, d - .16), q(p1, 0, d), q(o1, 0, d)); }
      if (near) for (const s of [-1, 1]) for (const z of [-D - .2, D + .22]) add('stone', k.put(lathe([[.25, 0], [.25, .28], [.2, .3], [.17, .22], [.1, .22], [.07, .3], [0, .3]], STONE, 16), { at: [s * .5, y4 + 1.12, z], rot: [z > 0 ? Math.PI / 2 : -Math.PI / 2, 0, 0] }));
      add('stone', [box(.62, .7, .9, STONE, 0, y4 + .35), lathe(near ? [[.2, 0], [.15, .14], [.4, .5], [.42, .72], [.25, .9], [.12, 1.0], [.16, 1.12], [0, 1.4]] : [[.2, 0], [.42, .6], [0, 1.4]], STONE, near ? 16 : 7, 0, y4 + .7, 0)]); if (near) add('gold', [rod([0, y4 + 2.05, 0], [0, y4 + 3.2, 0], .028, GILT, .015, 6), k.ball(.1, GILT, 0, y4 + 2.2, 0)]);
    });
  }

  /** The clock hung out over the pavement; its two faces look up and down King's Road. */
  function clock() {
    const y = 7.55, z = 2.75, R = .82; at(MID, 0, 0, 0, () => {
      for (const s of [-1, 1]) at(0, y, z, s * Math.PI / 2, () => { // face looking along +z here
        const d = .24, n = far ? 14 : 36; for (let i = 0; i < n; i++) { const p = i / n * Math.PI * 2, q = (i + 1) / n * Math.PI * 2, c = (a, r, zz) => [Math.cos(a) * r, Math.sin(a) * r, zz]; quad('dial', [0, 0, d], c(p, R * .86, d), c(q, R * .86, d), c(q, R * .86, d), 0xf1ead6); quad('metal', c(p, R * .86, d), c(p, R * .86, d + .07), c(q, R * .86, d + .07), c(q, R * .86, d), IRON, .8); quad('metal', c(p, R * .86, d + .07), c(p, R, d + .05), c(q, R, d + .05), c(q, R * .86, d + .07), IRON); quad('metal', c(p, R, d + .05), c(p, R, 0), c(q, R, 0), c(q, R, d + .05), IRON); if (near) quad('gold', c(p, R * .9, d + .072), c(p, R * .95, d + .066), c(q, R * .95, d + .066), c(q, R * .9, d + .072), GILT); }
        const mark = (a, r0, r1, w, zz) => { const c = Math.sin(a), e = Math.cos(a), p = (r, t) => [c * r + e * t, e * r - c * t, zz]; quad('metal', p(r0, -w), p(r0, w), p(r1, w), p(r1, -w), 0x14130f); }; if (near) for (let i = 0; i < 60; i++) if (i % 5 === 0) mark(i / 30 * Math.PI, R * .6, R * .78, i % 15 ? .025 : .042, d + .008); else mark(i / 30 * Math.PI, R * .74, R * .78, .007, d + .008); mark(4 / 30 * Math.PI, -.12, R * .7, .022, d + .03); mark((10 + 4 / 60) / 6 * Math.PI, -.1, R * .47, .036, d + .02); // eight minutes past ten
      });
      add('metal', [box(.42, .26, 1.0, IRON, 0, y - R - .1, z), box(.12, .16, z, IRON, 0, y - R - .12, z / 2), box(.5, .9, .1, IRON, 0, y - R - .15, .29)]); add('stone', box(.9, 1.15, .24, STONE, 0, y - R - .15, .13));
      if (near) { // scrolled iron below, crown on top, stays back to the wall
        const sc = (y0, z0, r, sg, turns = 5) => { const P = []; for (let j = 0; j <= 14; j++) { const a = j / 14 * turns, q = r * (1 - j / 14 * .8); P.push({ at: [0, y0 + sg * Math.cos(a) * q, z0 + Math.sin(a) * q], r: .03 }); } add('metal', k.body(P, IRON, 5)); };
        sc(y - R - .62, .78, .42, 1); sc(y - R - .5, 1.55, .3, 1); sc(y - R - .42, 2.1, .2, 1); add('metal', [rod([0, y - R - .6, .34], [0, y - R - .2, 2.3], .028, IRON, .028, 5), lathe([[.0, -.5], [.05, -.4], [.12, -.28], [.05, -.16], [.16, 0]], IRON, 10, 0, y - R - .22, z)]);
        add('metal', [k.put(lathe([[.3, 0], [.32, .06], [.2, .16], [.09, .3], [.12, .42], [0, .6]], IRON, 14), { at: [0, y + R - .04, z] })]); add('gold', k.ball(.1, GILT, 0, y + R + .62, z)); for (const s of [-1, 1]) add('metal', [rod([s * .05, y + R + .12, z], [s * 1.72, 10.75, .06], .022, IRON, .022, 5), k.put(lathe([[.1, 0], [.05, .05], [0, .07]], IRON, 8), { at: [s * 1.72, 10.75, .02], rot: [Math.PI / 2, 0, 0] })]);
      }
    });
  }

  inFrame(() => {
    middle(); temple(-13.8, 0, 1.25, -13.9, 0); temple(W, 45.9, 1.05, 0, -15.6); bellcote(); clock();
    // side and back walls, and the narrow links to the neighbours
    const plain = (a, b, h, hex = STOCK, n = 0) => wall(a, b, w => { face('brick', 0, w, 0, h, 0, hex); blk('stone', 0, w, h - .02, h + .14, -.3, .06, STONE2); for (let i = 0; i < n; i++) for (const [y, q] of [[1.8, 2.4], [7, 2.6]]) { const x = (i + .5) * w / n; face('panes', x - .65, x + .65, y, y + q, .02, 0x3b464b, .9, [rnd() > .55 ? .5 : 0, 0, .5, 1]); if (near) { face('white', x - .03, x + .03, y, y + q, .035, SASH); face('white', x - .65, x + .65, y + q / 2 - .04, y + q / 2 + .04, .035, SASH); blk('stone', x - .75, x + .75, y - .13, y, 0, .1, STONE); } } });
    plain([-.8, -15.3], [-13.8, -15.6], YT, STOCK, 3); plain([13.4, -12], [-.8, -12], YT, STOCK, 4); plain([45.9, -16], [28.7, -16], YT, STOCK, 4); plain([28.8, -12.6], [17.7, -12.7], YT, STOCK, 3); plain([17.7, -18.8], [13.5, -18.7], YT); plain([17.7, -12.7], [17.7, -18.8], YT); plain([13.5, -18.7], [13.4, -12], YT); plain([-.8, -12], [-.8, -15.3], YT); plain([28.7, -16], [28.8, -12.6], YT);
    plain([-14.9, -.9], [-13.8, -.9], 9, BRICK); plain([-14.8, -14.1], [-14.9, -.9], 9, BRICK); plain([45.9, 0], [47.2, 0], 9, BRICK); plain([47.2, 0], [47.2, -16], 9, BRICK); plain([47.2, -16], [45.9, -16], 9);
    add('roof', k.prism([[-14.8, -14.1], [-14.8, -1], [-13.8, -1], [-13.8, -14.1]], 8.8, 8.95, LEAD)); add('roof', k.prism([[45.9, -15.9], [45.9, -.1], [47.1, -.1], [47.1, -15.9]], 8.8, 8.95, LEAD));
    // flat behind the parapets, slate roof over the middle, chimney stacks
    add('roof', k.prism([[-13.7, -15.2], [-13.7, 1], [-.1, 1], [-.1, -15.2]], YT - .3, YT - .15, LEAD)); add('roof', k.prism([[0, -11.9], [0, -.1], [W, -.1], [W, -12.4]], YT - .3, YT - .14, LEAD)); add('roof', k.prism([[28.8, -15.9], [28.8, -12], [45.8, -12], [45.8, -15.9]], YT - .3, YT - .15, LEAD)); add('roof', k.prism([[13.6, -18.6], [13.6, -11.9], [17.6, -11.9], [17.6, -18.6]], YT - .3, YT - .15, LEAD)); add('roof', k.prism([[W, -13], [W, .9], [45.8, .9], [45.8, -13]], YT - .3, YT - .16, LEAD));
    at(MID, 0, -6.4, 0, () => add('roof', k.roof(W - .6, 10.2, 3.7, SLATE, 'gable', YT - .15)));
    for (const x of [4.2, 11.4, 20.2, 27.4]) at(x, YT, -8.2, 0, () => { add('brick', box(1.9, 5, .95, BRICK, 0, 2.5)); add('stone', [box(2.1, .18, 1.15, STONE, 0, 4.2), box(2.14, .24, 1.2, STONE, 0, 5.0)]); if (near) for (let i = 0; i < 4; i++) add('stone', cyl(.12, .16, .6, 0xa8693f, 8, -.68 + i * .45, 5.4)); });
  });

  // ---------- gather
  const G1 = 'exp(-max(kP.y - 1., 0.) / 7.)', extra = [
    { geo: geo('panes'), mat: night(k, 'glass', 'thpanes', PANES) }, { geo: geo('dial'), mat: night(k, 'matte', 'thdial', 'totalEmissiveRadiance += diffuseColor.rgb * uNight * vec3(1., .86, .6) * .95;') },
    { geo: geo('stone'), mat: night(k, 'stone', 'thstone', FLOOD(`.04 + .26 * ${G1}`)) }, { geo: geo('brick'), mat: night(k, 'brick', 'thbrick', FLOOD(`.03 + .17 * ${G1}`)) }];
  const paint = [geo('paint'), geo('white')].filter(Boolean); return { parts: { ...parts('roof', 'metal', 'glow', 'gold'), paint: k.merge(paint) }, extra };
}
