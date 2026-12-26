// The Sherfield Building, 1969: a long steel and glass slab north of Queen's Lawn, with the raised walkway on its other side.
// Behind it the dark ACE Extension and the low brick William Penney Laboratory.
import { campus } from './_campus.js';
export const meta = {
  id: 'imperial_sherfield', name: 'Sherfield Building',
  about: 'Imperial\'s Great Hall, common rooms and canteens, in one long glass slab above Queen\'s Lawn.',
  kind: 'landmark', at: [51.49876, -.17762], replaces: [36086, 36087, 36088, 36089, 37814, 37815, 37816, 39338, 45118, 45119],
  clear: [[[-51.6, 2.9], [-48.6, 2.9], [-48.6, 5.9], [-51.6, 5.9]], [[-13.6, -0.8], [-11.2, -0.8], [-11.2, 1.6], [-13.6, 1.6]]],
};
const WHITE = 0xcfccc2, STEEL = 0x596267, GL = 0x33454d, BLUE = 0x2446a8, PINK = 0x9c2457, BUFF = 0xb09468;

export function build(k, detail) {
  const B = campus(k, detail, meta.at), { far, wall, walls, top } = B;
  const NW = [-116.9, -21.6], NE = [34.9, -40.3], E1 = [36.9, -23.4], SE = [31.7, -22.7], S1 = [32.6, -15.5], SW = [-113.7, 3.9], T = 18;
  /** Three storeys of steel and glass hung in front, 1.25 m between the bars, every second one heavy. */
  const slab = (w, x0, x1, y0, y1, z) => { w.curtain(x0, x1, y0, y1, { z, gl: GL, sx: 1.25, sy: (y1 - y0) / 6, mx: .06, my: .07, dz: .08, bar: ['paint', STEEL] }); for (let j = 0; j < 3; j++) { const h = (y1 - y0) / 3; w.quad('glass', 0x46565d, x0, x1, y0 + j * h, y0 + j * h + .85, z + .03); } const n = Math.round((x1 - x0) / 5); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n; w.box('paint', 0x2f3639, x - .09, x + .09, y0, y1, z, z + .24, far ? '' : 'lr'); } };
  // ---------- the lawn side
  { const w = wall(SW, S1), a = 49; w.quad('window', 0x20292c, a, w.L, .5, 3.2, -2.6); w.box('plain', 0x6b6961, a, w.L, 0, .5, -2.7, -2.4, 't'); w.box('plain', 0xb5b2a7, a, w.L, 3.1, 3.2, -2.6, 0, 'b'); w.box('plain', WHITE, a, w.L, 3.2, 4.3, -1.4, .45, 'lrtb'); w.quad('window', 0x2a363b, a, w.L, 4.3, 6.5, -1.1);
    for (let i = 0; i <= 14; i++) { const x = a + .5 + (w.L - a - 1) * i / 14; w.box('plain', 0xbbb7ab, x - .25, x + .25, 0, 3.2, -.9, -.4, far ? '' : 'lr'); } if (!far) for (let i = 0; i < (w.L - a) / 1.6; i++) { w.box('paint', STEEL, a + i * 1.6 - .04, a + i * 1.6 + .04, .5, 3.1, -2.6, -2.5, 'lr'); w.box('paint', 0xb9bdbb, a + i * 1.6 - .04, a + i * 1.6 + .04, 4.3, 6.5, -1.1, -1.0, 'lr'); }
    w.box('plain', WHITE, a, w.L, 6.5, 7.3, -1.2, .1, 'lrtb'); slab(w, 0, w.L, 7.3, 17.1, .0); w.box('plain', WHITE, 0, w.L, 17.1, T, -.5, .5, 'lrtb');
    w.box('plain', 0xaeaaa0, 93, 101, 14.2, 16.2, -.1, 1.9); w.quad('window', 0x20292c, 93.3, 100.7, 14.9, 15.8, 1.91);       // the box that pokes out near the top
    w.box('paint', 0x1c3f94, a + 1, a + 9.5, 3.35, 4.15, .4, .5); w.sign('Sherfield Building', a + 5.2, 3.75, 7.6, .7, .52, { bg: '#1c3f94' }); }
  // ---------- the Ayrton Road side: buff brick at the street, the walkway with blue rails above it
  { const w = wall(NE, NW), L = w.L; w.quad('brick', BUFF, 0, L, 0, 4.2, -.6); for (let i = 0; i < L / 9; i++) { const x = 3 + i * 9; w.quad('paint', i % 3 ? 0x3a4042 : 0xc8bfa8, x, x + 3.6, .15, 2.9, -.57); if (!far) for (let j = 0; j < 5; j++) w.box('paint', i % 3 ? 0x25292b : 0x8f8876, x, x + 3.6, .5 + j * .5, .55 + j * .5, -.57, -.52, 't'); }
    w.box('plain', 0xb7b4aa, 0, L, 4.2, 5.2, -.8, 2.2); w.quad('window', 0x29343a, 0, L, 5.2, 7.7, -.7); w.box('plain', 0xaaa79c, 0, L, 7.7, 8.4, -.8, .2, 'tb'); slab(w, 0, L, 8.4, 17.1, 0); w.box('plain', WHITE, 0, L, 17.1, T, -.5, .5);
    for (let i = 0; i <= 18; i++) { const x = .6 + (L - 1.2) * i / 18; w.box('paint', i % 3 === 1 ? PINK : BLUE, x - .17, x + .17, 5.2, 7.7, 1.55, 1.9, far ? '' : 'lr'); w.box('plain', 0xa9a69b, x - .3, x + .3, 0, 4.2, 1.2, 1.8, far ? '' : 'lr'); } w.rail('paint', BLUE, 0, L, 5.2, 2.15); if (!far) for (let i = 0; i < 18; i++) w.box('glow', 0xffedd0, 4 + i * 8.3, 4.3 + i * 8.3, 7.55, 7.68, .7, 1, 'b'); }
  for (const [a, b] of [[NW, SW], [E1, NE], [SE, E1], [S1, SE]]) { const w = wall(a, b); w.quad('plain', 0xb9b5aa, 0, w.L, 0, 7.3); slab(w, 0, w.L, 7.3, 17.1, 0); w.box('plain', WHITE, 0, w.L, 17.1, T, -.5, .1); }
  top([NW, NE, E1, SE, S1, SW], T - .05, 0x85888a); for (const [x, z, a, d, h] of [[-88, -14, 20, 9, 2.6], [-40, -21, 30, 8, 3.2], [6, -27, 14, 8, 2.4]]) B.block('metal', 0x8f979a, x, z, a, d, T, T + h);

  // ---------- the ACE Extension: strips of windows in dark zinc, a tall blind crown
  { const R = [[-96.9, -76.5], [-88.4, -77.5], [-88.6, -79.8], [-81.9, -80.5], [-80.7, -71.4], [-55.8, -74.1], [-56.2, -77.1], [-36.7, -79.2], [-14.3, -79.7], [7, -81.6], [8.9, -62.8], [-31.8, -59.4], [-28.6, -32.5], [-34.7, -31.7], [-54.9, -29.3], [-55.3, -55.3], [-66.1, -53.9], [-65.2, -49.1], [-70.7, -48.3], [-69.6, -37.3], [-89.9, -34.5]], H = 21, Z = 0x4a4f53;
    for (const w of walls(R)) { if (w.L < 3) { w.quad('metal', Z, 0, w.L, 0, H); continue; } w.floors([{ h: 4.6, s: 1.2, t: 3.8, bw: 4.2, wall: ['plain', 0xc3c2bb], c: 3 }, { h: 3.6, s: 1.35, t: 2.95, rep: 3, bw: 3, pw: .14, pier: ['paint', 0x33383b], wall: ['matte', 0x565b5f], d: .16, c: 2, gl: 0x3b5560 }]); w.quad('matte', 0x4e5357, 0, w.L, 15.4, H); if (!far) { for (let y = 15.9; y < H; y += .62) w.box('matte', 0x3f4447, 0, w.L, y, y + .025, 0, .012, ''); if (w.L > 12) for (let i = 1; i < 5; i++) w.quad('window', 0x43606c, w.L * i / 5, w.L * i / 5 + .8, 16.4, 18.8, .02); } w.box('metal', 0x7b8285, 0, w.L, H - .12, H, -.1, .08); }
    top(R, H - .1, 0x6a6e70); B.block('metal', 0x8a9092, -78, -58, 14, 10, H - .1, H + 2.6); }
  // ---------- the William Penney Laboratory, buff brick, with a white tank and a gate; the works cabin beside it
  { const R = [[-23.2, -54.5], [-21.4, -54.7], [-22, -60.5], [6.2, -64.4], [6.9, -58.7], [9.5, -59], [11.7, -40.1], [-21, -36.2]], H = 7.4; for (const w of walls(R)) { if (w.L < 6) w.quad('brick', 0xb99b66, 0, w.L, 0, H); else w.floors([{ h: 3.6, s: 1.1, t: 2.9, bw: 5.4, pw: 3.1, wall: ['brick', 0xb99b66], frame: 0xd8d8d2 }, { h: H - 3.6, s: 1, t: 2.8, bw: 5.4, pw: 3.1, wall: ['brick', 0xb99b66], frame: 0xd8d8d2 }]); w.box('plain', 0xbfbbb0, 0, w.L, H - .25, H, -.1, .1); } top(R, H - .05, 0x808386); B.add('paint', k.cyl(.9, .9, 4.2, 0xe4e5e1, far ? 7 : 16, 4 - B.OX, H + 2, -57 - B.OZ));
    B.solid('paint', 0xc9ccc8, [[13.3, -58], [25.8, -59.4], [27, -48.7], [14.5, -47.3]], 0, 5.6); if (!far) { const w = wall([14.5, -47.3], [27, -48.7]); for (const y of [.9, 3.7]) for (let i = 0; i < 4; i++) w.quad('window', 0x2a363b, 1 + i * 3, 2.6 + i * 3, y, y + 1.2, .02); } }
  return B.done();
}
