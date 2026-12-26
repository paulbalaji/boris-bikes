// The Abdus Salam Library on Queen's Lawn (Norman and Dawbarn, 1969; two glass storeys added in the 1990s; the green glass porch later).
import { campus } from './_campus.js';
export const meta = {
  id: 'imperial_library', name: 'Abdus Salam Library',
  about: 'Imperial\'s main library, renamed in 2023 after the physicist who shared the 1979 Nobel Prize.',
  kind: 'landmark', at: [51.49832, -.17818], replaces: [36098],
  clear: [[[16.4, 37.7], [19.4, 37.7], [19.4, 40.7], [16.4, 40.7]]],
};
const CON = 0xb0aba0, CON2 = 0xa09b90, WHITE = 0xdcdedd, DARK = 0x24282a, SKY = 0x6a8290, GREEN = 0x96c6b8;

export function build(k, detail) {
  const B = campus(k, detail, meta.at), { far, wall } = B, NW = [-108.7, 1.9], NE = [-64.8, -3.5], E2 = [-61.2, 23.2], SE = [-57.2, 57.1], SW = [-104.8, 63.1], W1 = [-109.4, 28.6];
  const G = 3.9, C1 = 11.2, T = 17.6;
  /** Concrete band with its slits, over a dark glazed ground floor set back behind columns; high = the glass storeys on top. */
  function side(w, high, x0 = 0, x1 = w.L) {
    w.box('plain', CON2, x0, x1, G - .1, G, -2, .04, 'b'); w.quad('window', 0x1d2527, x0, x1, .3, G, -1.9); w.box('plain', 0x55534d, x0, x1, 0, .35, -2, -1.75, 't');
    const n = Math.round((x1 - x0) / 5.6); for (let i = 0; i <= n; i++) { const x = x0 + .4 + (x1 - x0 - .8) * i / n; w.box('plain', 0x9fb3aa, x - .3, x + .3, 0, G, -1.2, -.6, far ? '' : 'lr'); }
    if (!far) for (let i = 0; i <= (x1 - x0) / 1.4; i++) w.box('paint', DARK, x0 + i * 1.4 - .04, x0 + i * 1.4 + .04, .3, G, -1.9, -1.82, 'lr');
    // the slits, tapered ribs between them
    const m = Math.max(2, Math.round((x1 - x0) / 2.15)), b = (x1 - x0) / m; w.quad('window', 0x161c1f, x0, x1, G + .9, C1 - .95, -.42); w.box('plain', CON, x0, x1, G, G + 1.05, -.45, .02, 'tb'); w.box('plain', CON, x0, x1, C1 - 1.1, C1, -.45, .02, 'tb');
    for (let i = 0; i < m; i++) { const a = x0 + i * b, l = i ? a + .27 : a, r = i < m - 1 ? a + b - .27 : a + b, c = i % 3 ? CON : 0xa59e90; w.box('plain', c, l, r, G + 1.05, C1 - 1.1, -.45, .0, far ? '' : 'lr'); if (!far) w.box('plain', CON2, a - .05, a + .05, G + .1, G + 1.0, 0, .035, ''); }
    w.box('plain', 0x8d877b, x0, x1, C1, C1 + .12, -.4, .1);
    if (high) { w.curtain(x0, x1, C1 + .12, T - .35, { z: -.12, gl: SKY, gs: 'window', sx: 1.95, sy: 3, mx: .06, my: .16, dz: .06, bar: ['paint', 0xc7ced0], panel: ['glass', 0x8ba3b0], ph: .7 }); w.box('paint', WHITE, x0 - .15, x1 + .15, T - .35, T, -.4, .25); }
  }
  side(wall(SW, SE), 1); side(wall(NW, SW), 1); side(wall(NE, NW), 0); const east = wall(SE, NE), cut = 33.4, porch = 43.2; side(east, 1, 0, cut); side(east, 0, porch, east.L);
  // north of the porch the top storey stands back, dark, under a rail
  { const z = -3.2, a = cut, b = east.L; east.quad('roof', 0x6c6f70, a, b, C1 + .1, C1 + .11, z); east.box('plain', 0x4a4844, a, b, C1 - 2.6, C1 + .1, -.4, .03); east.curtain(a, b, C1 + .1, C1 + 3.2, { z, gl: 0x3c5661, sx: 1.6, sy: 3.1, bar: ['paint', 0x4c5a5e] }); east.box('paint', 0x5d6a6d, a, b, C1 + 3.2, C1 + 3.45, z - .3, z + .35); if (!far) east.rail('metal', 0xa2a8a9, a, b, C1 + 3.45, z, { gap: 1.2 }); const s = wall(E2, [-66, 23.8]); s.curtain(0, s.L, C1, T - .35, { gl: SKY, sx: 1.6, sy: 3, bar: ['paint', 0xc7ced0] }); }
  B.top([NW, [-68, -3.1], [-66, 23.8], E2, SE, SW, W1], T - .3, 0x8b8e8f); B.top([[-68.2, -3.1], NE, E2, [-66, 23.8]], C1 + .1, 0x7a7c7d);
  // the porch: a glass box with round corners inside a cage of green glass fins
  { const x0 = cut + .1, x1 = porch, Y0 = 3.7, Y1 = 14.4, out = 4.3, r = 1.7, pts = [[x0, -.2], [x0, out - r]], arc = (cx, a0) => { for (let i = 1; i <= (far ? 2 : 6); i++) { const a = a0 - i / (far ? 2 : 6) * Math.PI / 2; pts.push([cx + Math.cos(a) * r, out - r + Math.sin(a) * r]); } }; arc(x0 + r, Math.PI); pts.push([x1 - r, out]); arc(x1 - r, Math.PI / 2); pts.push([x1, -.2]);
    const M = pts.map(([x, z]) => { const q = east.at(x, 0, z); return [q[0] + B.OX, q[2] + B.OZ]; });
    for (let i = 0; i < M.length - 1; i++) { const w = wall(M[i], M[i + 1]); w.quad('window', 0x3f625f, 0, w.L, Y0, Y1, -.35); w.quad('window', 0x27373a, 0, w.L, .15, Y0 - .75, -.5); w.box('paint', DARK, 0, w.L, 0, .15, -.6, -.3); w.box('paint', DARK, 0, w.L, Y0 - .75, Y0, -.5, .06, 'tb'); w.box('paint', DARK, 0, w.L, Y1, Y1 + .1, -.4, .12);
      for (const y of far ? [] : [Y0 + 3.6, Y0 + 7.1]) w.box('paint', 0x35504e, 0, w.L, y, y + .16, -.35, .1, 'tb'); const n = Math.max(1, Math.round(w.L / (far ? 1.2 : .36))); for (let j = 0; j < n; j++) { const x = (j + .5) / n * w.L; w.box('glass', j % 2 ? GREEN : 0xaad6c8, x - (far ? .3 : .07), x + (far ? .3 : .07), Y0 + .05, Y1, -.16, .14, far ? '' : 'lr'); } if (!far && w.L > 1) for (let j = 0; j <= Math.round(w.L / 1.25); j++) { const x = j / Math.round(w.L / 1.25) * w.L; w.box('metal', 0x6b7274, x - .03, x + .03, .15, Y0 - .75, -.5, -.42, 'lr'); } }
    B.top(M, Y1 + .1, 0x59706c); east.sign('Abdus Salam Library', (x0 + x1) / 2, Y0 - .36, x1 - x0 - 2 * r - .3, .68, out + .1, { bg: '#1c3f94', size: .8 }); east.box('glow', 0xffe9c8, x0 + 1.6, x1 - 1.6, Y0 - .86, Y0 - .8, out - 2.4, out - 1.2, 'b'); }
  // benches along the front, plant on the roof
  if (!far) for (const x of [8, 12.5, 17, 21.5, 26]) { for (const [y, z] of [[.45, 2.3], [.45, 2.12], [.45, 1.94]]) east.box('timber', 0x6d5239, x - .8, x + .8, y, y + .05, z - .13, z); for (const y of [.62, .78, .92]) east.box('timber', 0x6d5239, x - .8, x + .8, y, y + .08, 1.74, 1.78); for (const s of [-.72, .72]) east.box('matte', 0x54402d, x + s - .04, x + s + .04, 0, .95, 1.74, 1.8), east.box('matte', 0x54402d, x + s - .04, x + s + .04, 0, .45, 2.2, 2.28); }
  B.block('plain', 0x9ea3a4, -86, 34, 16, 9, T - .3, T + 2.4); B.block('metal', 0xa7adae, -90, 14, 8, 6, T - .3, T + 1.7);
  return B.done();
}
