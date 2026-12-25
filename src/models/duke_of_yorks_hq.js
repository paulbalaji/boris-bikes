// The Duke of York's Headquarters off King's Road, now the Saatchi Gallery: John Sanders' long yellow-brick front of 1801 with a great white Doric portico, looking over its green.
// Everything is laid out in the building's own frame: x runs along the main front to the viewer's right, z out towards the green, 0,0 at the left corner of the main block.
import { classical, night, PANES, FLOOD } from './_walls.js';
export const meta = {
  id: 'duke_of_yorks_hq', name: 'Duke of York\'s Headquarters',
  about: 'Built in 1801 as a school for soldiers\' children, many of them orphans. The Saatchi Gallery moved in in 2008.',
  kind: 'landmark', at: [51.4907, -0.1587], replaces: [35486, 37166, 37167, 37168, 37171, 37173, 46102],
  // the four columns and the steps of the portico
  solid: [[[-26.7, 8.1], [-20.3, 3.1], [-7.9, 19.1], [-14.3, 24.1]]],
};
const BRICK = 0x978870, ARCH = 0x9c7a5c, STONE = 0xc8c2b2, WHITE = 0xd9d5c9, SASH = 0xe6e2d8, SLATE = 0x5a6066, LEAD = 0x848a8d, DOOR = 0x23302c;
const Y1 = 5.1, Y2 = 9.9, YC = 13.35, YP = 14.85;               // first floor, second floor, cornice, top of the blocking course
const W = 65.6, D = 22.2, PX = 32.7, PW = 17.6, PD = 6.0;        // main block, middle and size of the portico

export function build(k, detail) {
  const far = !!detail, near = !far, { box, cyl, lathe, rod } = k;
  const { rnd, quad, add, at, wall, face, blk, course, geo, parts, curve, panel, sash, hood } = classical(k, far, 31);

  function shield(slot, x, y, z, s, hex) { if (far) return; const g = [k.put(lathe([[0, .17], [.2, .13], [.3, .05], [.34, .07], [.4, .06], [.42, 0]], hex, 12), { rot: [Math.PI / 2, 0, 0], scale: [1, 1.25, 1] })]; for (const q of [-1, 1]) g.push(k.body([{ at: [q * .12, .62, .06], r: .05 }, { at: [q * .38, .5, .1], r: .09 }, { at: [q * .52, .2, .09], r: .08 }, { at: [q * .44, -.15, .08], r: .06 }, { at: [q * .5, -.42, .08], r: .09 }, { at: [q * .2, -.6, .06], r: .05 }], hex, 5)); add(slot, k.put(g, { at: [x, y, z], scale: s })); }
  /** Leaf scrolls running out both ways from the middle, to fill a panel or a pediment. */
  function scrolls(slot, x, y, z, w, h, hex, n = 3) { if (far) return; for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const c = x + s * w / 2 * (i + .75) / (n + .3), r = h * .42 * (1 - i / n * .45), P = []; for (let j = 0; j <= 9; j++) { const a = j / 9 * 5.2 + (i % 2 ? Math.PI : 0), q = r * (1 - j / 9 * .78); P.push({ at: [c + s * Math.cos(a) * q * 1.15, y + Math.sin(a) * q * (i % 2 ? 1 : -1), z + .03], r: r * .17 * (1.15 - j / 12) }); } add(slot, k.body(P, hex, 4)); add(slot, k.put(lathe([[0, .06], [r * .24, .03], [r * .28, 0]], hex, 7), { at: [c, y, z + .02], rot: [Math.PI / 2, 0, 0] })); } }

  const A0 = [-34.8, -13.9], RY = Math.atan2(-52.1, 39.9), inFrame = f => at(A0[0], 0, A0[1], RY, f);

  /** One stretch of brick wall. n bays; lv: which floors have windows; simple: flat windows only, for walls nobody comes near. */
  function front(a, b, n, { h = 0, simple = false, skip = [], ends = [0, 0], low = false } = {}) {
    wall(a, b, L => {
      const s = L / n, xs = Array.from({ length: n }, (_, i) => (i + .5) * s), op = (y, w, hh, o = {}) => xs.filter((_, i) => !skip.includes(i)).map(x => ({ x, y, w, h: hh, d: .16, ...o })), yc = YC + h, yp = YP + h, y2 = Y2 + h * .8;
      // ground floor: windows inside round-headed recesses
      const rec = far ? op(1.5, 1.4, 2.55, { kind: 'round', d: .16 }) : op(.75, 2.35, 3.65, { kind: 'round', d: .3 }), g = [.86, .86, 1, 1]; panel('brick', 0, L, 0, Y1, 0, BRICK, simple ? [] : rec, g);
      if (simple) op(1.55, 1.35, 2.5).forEach(o => { face('panes', o.x - .68, o.x + .68, o.y, o.y + o.h, .02, 0x3b464b, .9, [rnd() > .5 ? .5 : 0, 0, .5, 1]); if (near) { face('white', o.x - .03, o.x + .03, o.y, o.y + o.h, .035, SASH); face('white', o.x - .68, o.x + .68, o.y + 1.2, o.y + 1.28, .035, SASH); } });
      else if (far) rec.forEach(o => sash(o, 0, { hex: SASH })); else rec.forEach(o => { const wo = { x: o.x, y: 1.5, w: 1.4, h: 2.55, kind: 'round', d: .16 }; at(0, 0, -.3, 0, () => { panel('brick', o.x - 1.18, o.x + 1.18, .75, 4.45, 0, BRICK, [wo], .97); sash(wo, 0, { nx: 3, ny: 5, hex: SASH }); if (near) blk('stone', o.x - .85, o.x + .85, 1.36, 1.5, 0, .12, STONE); }); if (near) { hood('brick', o, .0, .26, 0, .012, ARCH, 15); } });
      blk('stone', 0, L, 0, .42, 0, .1, 0x9d988b, 1, 'b');
      // stone band, tall first-floor windows, smaller ones above
      const f1 = op(Y1 + .75, 1.42, 2.95), f2 = op(y2 + .55, 1.42, 1.85); panel('brick', 0, L, Y1, y2, 0, BRICK, simple ? [] : f1); panel('brick', 0, L, y2, yp - .2, 0, BRICK, simple ? [] : f2);
      for (const [F, ny, meet] of [[f1, 6, .5], [f2, 4, .5]]) F.forEach(o => { if (simple) { face('panes', o.x - .7, o.x + .7, o.y, o.y + o.h, .02, 0x3b464b, .8 + rnd() * .5, [rnd() > .5 ? .5 : 0, 0, .5, 1]); if (near) { face('white', o.x - .03, o.x + .03, o.y, o.y + o.h, .035, SASH); face('white', o.x - .7, o.x + .7, o.y + o.h / 2 - .04, o.y + o.h / 2 + .04, .035, SASH); } return; }
        sash(o, 0, { nx: 3, ny, meet, hex: SASH }); if (near) { const c = 9, t = o.y + o.h; for (let i = 0; i < c; i++) { const p = -.5 + i / c, q = -.5 + (i + 1) / c, w0 = 1.42, w1 = 1.95; quad('brick', [o.x + p * w0, t, .012], [o.x + q * w0 - .012, t, .012], [o.x + q * w1 - .012, t + .36, .012], [o.x + p * w1, t + .36, .012], ARCH, .88 + rnd() * .2); } blk('stone', o.x - .84, o.x + .84, o.y - .13, o.y, 0, .12, STONE); } });
      course('stone', 0, L, [[0, Y1 + .02], [.1, Y1 + .05], [.1, Y1 + .4], [0, Y1 + .46]], STONE, ...ends);
      course('stone', 0, L, [[0, yc - .1], [.08, yc - .06], [.12, yc + .08], [.4, yc + .2], [.46, yc + .24], [.46, yc + .42], [.52, yc + .5], [0, yc + .58]], STONE, ...ends); blk('stone', 0, L, yc + .55, yp, -.35, .04, STONE, 1, 'b');
    });
  }
  const rect = (x0, z0, x1, z1) => [[x0, z1], [x1, z1], [x1, z0], [x0, z0]]; // front left, front right, back right, back left
  /** Roof behind the parapet, with chimney stacks. */
  function lid(x0, z0, x1, z1, y, stacks = []) { const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; add('roof', k.prism([[x0 + .1, z0 + .1], [x0 + .1, z1 - .1], [x1 - .1, z1 - .1], [x1 - .1, z0 + .1]], y - .3, y - .1, LEAD)); if (w > d) at(cx, 0, cz, 0, () => add('roof', k.roof(w - 2, d - 2, 3.1, SLATE, 'hip', y - .2))); else at(cx, 0, cz, Math.PI / 2, () => add('roof', k.roof(d - 2, w - 2, 2.9, SLATE, 'hip', y - .2)));
    for (const [x, z, r] of stacks) at(x, y - .3, z, r || 0, () => { add('brick', box(2.6, 4.6, .95, BRICK, 0, 2.3)); add('stone', box(2.8, .2, 1.15, STONE, 0, 4.55)); if (near) for (let i = 0; i < 5; i++) add('plain', cyl(.12, .16, .62, 0xa8693f, 8, -1.05 + i * .52, 4.95)); }); }

  inFrame(() => {
    // ---------- main block, thirteen windows wide
    const [a, b, c, d] = rect(0, -D, W, 0); const pl = PX - PW / 2, pr = PX + PW / 2; front(a, [pl, 0], 5, { ends: [1, 0] }); front([pr, 0], b, 5, { ends: [0, 1] });
    wall([pl, 0], [pr, 0], L => { face('brick', 0, L, 11.2, YP - .2, 0, BRICK); blk('stone', 0, L, YC + .55, YP, -.35, .04, STONE, 1, 'b'); }); front(d, a, 4, { ends: [1, 1], skip: [0, 1] }); front(b, c, 4, { ends: [1, 1], skip: [2, 3] }); front(c, d, 13, { simple: true, ends: [1, 1] });
    lid(0, -D, W, 0, YP - .35, [[8, -7], [22, -15], [43.5, -15], [57.6, -7]]);

    // ---------- behind the portico: white wall, three doors, windows over
    at(PX - PW / 2, 0, 0, 0, () => {
      const xs = [PW / 2 - 5.05, PW / 2, PW / 2 + 5.05], dr = xs.map((x, i) => ({ x, y: .75, w: i === 1 ? 2.5 : 1.9, h: i === 1 ? 4.5 : 3.7, kind: 'round', d: .45 })), up = xs.map(x => ({ x, y: 6.8, w: 1.5, h: 3, d: .25 }));
      panel('plain', 0, PW, 0, 5.9, .1, WHITE, dr, [.85, .85, .97, .97]); panel('plain', 0, PW, 5.9, 11.4, .1, WHITE, up); blk('plain', 0, PW, 5.75, 6.05, .1, .24, WHITE);
      up.forEach(o => { sash(o, .1, { nx: 3, ny: 6, hex: SASH, blind: false }); if (near) { for (const s of [-1, 1]) blk('plain', o.x + s * .85 - .1, o.x + s * .85 + .1, o.y, o.y + o.h + .2, .1, .2, WHITE); blk('plain', o.x - .95, o.x + .95, o.y + o.h, o.y + o.h + .2, .1, .2, WHITE); blk('plain', o.x - 1.05, o.x + 1.05, o.y - .15, o.y, .1, .28, WHITE); } });
      dr.forEach((o, i) => { const z = -.35, r = o.w / 2, t = o.y + o.h - r, x0 = o.x - r, x1 = o.x + r; hood('plain', o, .0, .22, .1, .1, WHITE, 0, near ? 1.3 : 0); if (near) for (const s of [-1, 1]) blk('plain', o.x + s * (r + .11) - .11, o.x + s * (r + .11) + .11, .75, t, .1, .2, WHITE);
        face('inside', x0 - .2, x1 + .2, .75, t + r, z - 1.6, 0xb9ad96, .8); quad('inside', [x0, .75, z], [x1, .75, z], [x1, .75, z - 1.6], [x0, .75, z - 1.6], 0x8a7a62); if (far) { face('paint', x0, x1, .75, t, z, DOOR); return; }
        const F = (p, q, y0, y1, hx = DOOR) => blk('paint', p, q, y0, y1, z - .03, z + .06, hx); F(x0, x0 + .1, .75, t); F(x1 - .1, x1, .75, t); F(x0, x1, t - .06, t + .12, 0xd9d5c9); F(o.x - .07, o.x + .07, .75, t); F(x0, x1, .75, 1.05); F(x0, x1, 1.75, 1.85); F(x0, x1, t - .2, t - .06); face('clear', x0, x1, .75, t, z, 0x9fb0b2);
        const n = 7; for (let j = 0; j <= n; j++) { const a = Math.PI * j / n; if (j && j < n) add('white', rod([o.x + Math.cos(a) * r * .28, t + .1 + Math.sin(a) * r * .28, z], [o.x + Math.cos(a) * r * .98, t + .1 + Math.sin(a) * r * .9, z], .022, SASH, .022, 4)); } const P = curve(o); for (let j = 0; j < P.length - 1; j++) quad('clear', [P[j][0], t, z], [P[j + 1][0], t, z], [...P[j + 1], z], [...P[j], z], 0x9fb0b2);
        for (const s of [-1, 1]) blk('gold', o.x + s * .16 - .02, o.x + s * .16 + .02, 1.95, 2.5, z + .06, z + .13, 0xb79a5c); });
      // ---------- the portico: steps, four great columns, entablature, pediment
      const cz = PD - 1.25, r = .8, y0 = .75, H = 10.35, yE = y0 + H, cx = [1.35, 6.3, 11.3, 16.25]; // yE = underside of the entablature
      quad('stone', [0, y0, .1], [PW, y0, .1], [PW, y0, PD], [0, y0, PD], 0x9b968a); // (seen from above only)
      add('stone', k.prism([[0, 0], [0, PD], [PW, PD], [PW, 0]], 0, y0, 0xb3ada0)); for (let i = 0; i < 4; i++) add('stone', k.prism([[-.38 * (4 - i) + .02, 0], [-.38 * (4 - i) + .02, PD + .38 * (4 - i)], [PW + .38 * (4 - i) - .02, PD + .38 * (4 - i)], [PW + .38 * (4 - i) - .02, 0]], 0, .15 * (i + 1), i % 2 ? 0xb1ab9e : 0xaba598));
      const col = (x, z) => add('plain', lathe(far ? [[r * 1.36, .3], [r * 1.3, .6], [r, .72], [r * .97, H * .55], [r * .85, H - .86], [r * .9, H - .55], [r * 1.2, H - .27]] : [[r * 1.28, .32], [r * 1.36, .4], [r * 1.36, .5], [r * 1.24, .58], [r * 1.05, .64], [r, .72], [r * .995, H * .32], [r * .96, H * .6], [r * .86, H - 1.0], [r * .85, H - .86], [r * .93, H - .84], [r * .93, H - .78], [r * .86, H - .76], [r * .86, H - .56], [r * .95, H - .53], [r * .97, H - .47], [r * 1.18, H - .32], [r * 1.2, H - .27]], WHITE, far ? 12 : 36, x, y0, z));
      for (const x of cx) { col(x, cz); blk('plain', x - r * 1.4, x + r * 1.4, y0, y0 + .33, cz - r * 1.4, cz + r * 1.4, WHITE, .95, 'b'); quad('plain', [x + r * 1.4, y0, cz - r * 1.4], [x - r * 1.4, y0, cz - r * 1.4], [x - r * 1.4, y0 + .33, cz - r * 1.4], [x + r * 1.4, y0 + .33, cz - r * 1.4], WHITE); add('plain', box(r * 2.62, .28, r * 2.62, WHITE, x, yE - .14, cz)); }
      for (const x of [cx[0], cx[3]]) { blk('plain', x - .72, x + .72, y0, yE, .1, .42, WHITE, 1, 'tb'); blk('plain', x - .84, x + .84, y0, y0 + .5, .1, .54, WHITE, 1, 'b'); blk('plain', x - .86, x + .86, yE - .36, yE, .1, .56, WHITE, 1, 't'); }
      const e = .82, zf = cz + e, zb = cz - e, xl = cx[0] - e, xr = cx[3] + e, yF = yE + .75, yG = yF + .95; // architrave, frieze, cornice
      const wallOf = (p, q, inn) => wall(p, q, L => { face('plain', 0, L, yE, yF, 0, WHITE); if (inn) return; blk('plain', 0, L, yF - .1, yF, 0, .08, WHITE, 1, 'lr'); face('plain', 0, L, yF, yG, 0, WHITE); course('plain', 0, L, [[0, yG - .08], [.12, yG], [.12, yG + .12], [.62, yG + .2], [.62, yG + .42], [.72, yG + .52], [0, yG + .6]], WHITE, 1, 1);
        if (near) { const n = Math.round(L / 1.25), s = (L - .62) / n; for (let i = 0; i <= n; i++) { const x = .31 + i * s; for (const t of [-.2, 0, .2]) blk('plain', x + t - .075, x + t + .075, yF, yG - .1, 0, .07, WHITE, .98, 'tb'); blk('plain', x - .3, x + .3, yG - .1, yG - .02, 0, .1, WHITE); blk('plain', x - .29, x + .29, yF - .17, yF - .1, 0, .06, WHITE); blk('plain', x - .28, x + .28, yG + .1, yG + .2, .12, .56, WHITE, .95, 't'); } } });
      wallOf([xl, zf], [xr, zf]); wallOf([xl, 0], [xl, zf]); wallOf([xr, zf], [xr, 0]); wallOf([xr - 2 * e, zb], [xl + 2 * e, zb], 1); wallOf([xl + 2 * e, zb], [xl + 2 * e, 0], 1); wallOf([xr - 2 * e, 0], [xr - 2 * e, zb], 1); // outer faces, then the inner side
      quad('plain', [xl, yE, zb], [xr, yE, zb], [xr, yE, zf], [xl, yE, zf], WHITE, .85); for (const x of [xl, xr - 2 * e]) quad('plain', [x, yE, 0], [x + 2 * e, yE, 0], [x + 2 * e, yE, zb], [x, yE, zb], WHITE, .85); quad('plain', [xl, yF, 0], [xr, yF, 0], [xr, yF, zb], [xl, yF, zb], WHITE, .8); // soffits and ceiling
      if (near) for (let i = 1; i < 7; i++) { const x = xl + 1.6 + i * (xr - xl - 3.2) / 7; blk('plain', x - .12, x + .12, yF - .28, yF, .1, zb, WHITE, .85, 'tr'); }
      const yT = yG + .58, hw = (xr - xl) / 2 + .72, rise = 3.35, m = PW / 2, tr = (s, z0, z1, y, t) => { const o = [m + s * hw, y], p = [m, y + rise]; const F = (...v) => quad('plain', ...(s < 0 ? v : [v[1], v[0], v[3], v[2]]), WHITE); F([...o, z1], [...p, z1], [p[0], p[1] + t, z1 + .12], [o[0], o[1] + t, z1 + .12]); F([...o, z0], [...p, z0], [...p, z1], [...o, z1]); };
      quad('plain', [m - hw, yT, zf + .02], [m + hw, yT, zf + .02], [m, yT + rise, zf + .02], [m, yT + rise, zf + .02], WHITE, .93); for (const s of [-1, 1]) { tr(s, zf, zf + .5, yT - .02, .42); if (near) { tr(s, zf, zf + .16, yT - .32, .2); for (let i = 1; i < 11; i++) { const t = i / 11.4, x = m + s * hw * (1 - t), y = yT + rise * t; blk('plain', x - .2, x + .2, y - .2, y - .02, zf, zf + .4, WHITE, .92, 't'); } } }
      for (const s of [-1, 1]) { const o = [m + s * (hw + .06), yT + .4], p = [m, yT + rise + .4], v = [[...o, zf + .62], [...p, zf + .62], [...p, -5], [...o, -5]]; quad('roof', ...(s < 0 ? v : [v[1], v[0], v[3], v[2]]), LEAD); }
      if (near) for (const x of [(cx[0] + cx[1]) / 2, PW / 2, (cx[2] + cx[3]) / 2]) { add('metal', rod([x, yF, 2.4], [x, 5.7, 2.4], .02, 0x222426, .02, 5)); for (const s of [0, 1, 2, 3]) add('metal', rod([x + [-.2, .2, .2, -.2][s], 5.65, 2.4 + [-.2, -.2, .2, .2][s]], [x + [-.14, .14, .14, -.14][s], 4.85, 2.4 + [-.14, -.14, .14, .14][s]], .018, 0x222426, .018, 4)); add('metal', [box(.5, .05, .5, 0x222426, x, 5.67, 2.4), k.spire(.24, 5.69, 6.0, 0x222426, 4, .04).translate(x, 0, 2.4), box(.32, .05, .32, 0x222426, x, 4.84, 2.4)]); add('glow', cyl(.1, .08, .4, 0xffe3b0, 8, x, 5.2, 2.4)); }
    });

    // ---------- low arcaded links and the two wings
    const link = (x0, x1) => { const z = -8.5; wall([x0, z], [x1, z], L => { const n = 3, s = L / n, ar = Array.from({ length: n }, (_, i) => ({ x: (i + .5) * s, y: .3, w: 2.45, h: 4.35, kind: 'round', d: .6 })), up = ar.map(o => ({ x: o.x, y: 5.75, w: 1.3, h: 1.35, d: .16 })); panel('brick', 0, L, 0, Y1, 0, BRICK, ar, [.86, .86, 1, 1]); panel('brick', 0, L, Y1, 8, 0, BRICK, up); up.forEach(o => { sash(o, 0, { nx: 3, ny: 2, hex: SASH }); blk('stone', o.x - .78, o.x + .78, o.y - .13, o.y, 0, .1, STONE); });
        ar.forEach(o => { if (near) hood('brick', o, 0, .26, 0, .012, ARCH, 15); face('plain', o.x - 1.4, o.x + 1.4, .3, 4.65, -2.6, WHITE, .75); blk('paint', o.x - .6, o.x + .6, .3, 2.7, -2.6, -2.5, DOOR); quad('stone', [o.x - 1.3, .3, -.0], [o.x + 1.3, .3, 0], [o.x + 1.3, .3, -2.6], [o.x - 1.3, .3, -2.6], 0x9b968a); quad('plain', [o.x - 1.4, 4.65, -2.6], [o.x + 1.4, 4.65, -2.6], [o.x + 1.4, 4.65, -.6], [o.x - 1.4, 4.65, -.6], WHITE, .7); }); for (let i = 0; i <= n; i++) if (near) { const p = Math.min(L - .02, Math.max(.02, i * s)); quad('brick', [p, .3, -2.6], [p, .3, -.55], [p, 4.65, -.55], [p, 4.65, -2.6], BRICK, .7); quad('brick', [p, .3, -.55], [p, .3, -2.6], [p, 4.65, -2.6], [p, 4.65, -.55], BRICK, .7); }
        blk('stone', 0, L, 0, .3, 0, .1, 0x9d988b); course('stone', 0, L, [[0, Y1 + .02], [.1, Y1 + .05], [.1, Y1 + .4], [0, Y1 + .46]], STONE); course('stone', 0, L, [[0, 7.55], [.3, 7.75], [.36, 7.95], [0, 8.05]], STONE); blk('stone', 0, L, 8, 8.45, -.3, .04, STONE); });
      wall([x1, -21], [x0, -21], L => { face('brick', 0, L, 0, 8.2, 0, BRICK); }); add('roof', k.prism([[x0, -21], [x0, -8.6], [x1, -8.6], [x1, -21]], 7.7, 7.9, LEAD)); };
    link(-11.9, 0); link(W, 78.9);
    const wing = (x0, x1, z1, street, sd) => { const z = -8.6, [a, b, c, d] = rect(x0, z1, x1, z), h = -.9, nb = Math.round((z - z1) / 4.3); front(a, b, 3, { h, ends: [1, 1] }); front(d, a, nb, { h, ends: [1, 1], simple: sd > 0 }); front(b, c, nb, { h, ends: [1, 1], simple: sd < 0 }); front(c, d, 3, { h, ends: [1, 1], simple: true }); lid(x0, z1, x1, z, YP + h - .35, [[(x0 + x1) / 2 + 4.5 * sd, z - 9, Math.PI / 2], [(x0 + x1) / 2 + 4.5 * sd, z1 + 10, Math.PI / 2]]); };
    wing(-29.8, -11.9, -53.3, true, -1); wing(78.9, 96.8, -54.5, true, 1);
    // ranges behind the main block
    const back = (x0, z0, x1, z1, h) => { const R = rect(x0, z0, x1, z1); for (let i = 0; i < 4; i++) wall(R[i], R[(i + 1) % 4], L => { face('brick', 0, L, 0, h, 0, BRICK, .95); blk('stone', 0, L, h, h + .15, -.3, .06, STONE); if (near && i !== 2) { const n = Math.round(L / 4.2); for (let j = 0; j < n; j++) for (const y of [1.4, 5.4]) face('panes', (j + .5) * L / n - .65, (j + .5) * L / n + .65, y, y + 2.2, .02, 0x3b464b, .9, [rnd() > .6 ? .5 : 0, 0, .5, 1]); } }); add('roof', k.prism(R.map(([x, z]) => [x, z]).reverse(), h - .2, h, LEAD)); };
    back(3.4, -44.5, 12.9, -22.2, 9.6); back(53, -46, 62, -22.2, 9.6); back(23, -46.5, 43, -22.2, 9.6);
  });

  // ---------- gather
  const extra = [
    { geo: geo('panes'), mat: night(k, 'glass', 'dypanes', PANES) }, { geo: geo('inside'), mat: night(k, 'matte', 'dyinside', 'totalEmissiveRadiance += diffuseColor.rgb * uNight * vec3(1.1, .82, .52);') },
    { geo: geo('plain'), mat: night(k, 'plain', 'dyplain', FLOOD('(.05 + .5 * exp(-max(kP.y - .8, 0.) / 8.)) * (.3 + .8 * max(0., dot(normalize(kN), vec3(-.48, -.3, .82))))')) }, { geo: geo('brick'), mat: night(k, 'brick', 'dybrick', FLOOD('.03 + .2 * exp(-kP.y / 4.)')) }, { geo: geo('stone'), mat: night(k, 'stone', 'dystone', FLOOD('.03 + .16 * exp(-kP.y / 4.)')) }];
  const paint = [geo('paint'), geo('white')].filter(Boolean); return { parts: { ...parts('roof', 'metal', 'glow', 'gold', 'clear', 'matte'), paint: k.merge(paint) }, extra };
}
