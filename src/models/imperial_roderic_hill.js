// Roderic Hill (1957) and Bone, chemical engineering, on Prince Consort Road.
import { campus } from './_campus.js';
export const meta = {
  id: 'imperial_roderic_hill', name: 'Roderic Hill Building',
  about: 'Chemical engineering at Imperial, named after Air Chief Marshal Sir Roderic Hill, who ran the college from 1948.',
  kind: 'landmark', at: [51.49945, -.17808], replaces: [35803, 38154],
};
const RIB = 0xc6c0b1, SAGE = 0x87968c, ST = 0xc9c1ad;

export function build(k, detail) {
  const B = campus(k, detail, meta.at), { far, walls, top } = B, { hash } = k;
  const block = (R, T, rows, front) => { const F = (T - 4.4 - .5) / rows; walls(R).forEach((w, i) => { if (w.L < 5) { w.quad('stone', ST, 0, w.L, 0, T); return; } const f0 = i === front, n = Math.max(2, Math.round(w.L / 3.3)), b = w.L / n; w.box('plain', 0x55534e, 0, w.L, 0, .7, -.2, .15, 'lrt'); w.floors([{ h: 4.4, s: 1.1, t: 3.6, wall: ['stone', ST], n, pw: b * .42, r: 2 }], { d: .3, gl: 0x243035, frame: 0xd9d8cf }); w.box('stone', ST, 0, w.L, 4.1, 4.5, 0, .3, 'lrtb');
    for (let f = 0; f < rows; f++) { const y = 4.4 + f * F; w.box('plain', f % 2 ? SAGE : 0x7f8f85, 0, w.L, y, y + 1.1, -.25, 0, 'tb'); w.quad('window', 0x2c3a40, 0, w.L, y + 1.1, y + F, -.25); if (!far) for (let j = 0; j < n; j++) { for (const q of [1, 2, 3]) w.box('paint', 0xdedcd2, j * b + q * b / 4 - .03, j * b + q * b / 4 + .03, y + 1.1, y + F, -.25, -.17, 'lr'); w.box('paint', 0xdedcd2, j * b, (j + 1) * b, y + F - .7, y + F - .64, -.25, -.18, ''); if (hash(j + i * 13, f + 5) > .7) w.quad('paint', 0xd6d4c8, j * b + .22, j * b + b / 2, y + 1.6, y + F - .06, -.22); } }
    for (let j = 0; j <= n; j++) { const x = Math.min(w.L - .18, Math.max(.18, j * b)); w.box('stone', RIB, x - .18, x + .18, 4.5, T, -.25, .42, far ? '' : 'lr'); } w.box('stone', ST, 0, w.L, T - .5, T + .5, -.3, .5);
    if (f0) { const x = w.L * .5, a = 3.6; w.box('stone', 0xd6cebb, x - a - .7, x + a + .7, 0, 5.2, 0, .5, 'lrt'); w.quad('window', 0x1b2326, x - a, x + a, .3, 4.1, .52); if (!far) for (let j = 0; j <= 6; j++) w.box('metal', 0x7b6a4a, x - a + j * a / 3 - .05, x - a + j * a / 3 + .05, .3, 4.1, .52, .62, 'lr'); for (let q = 0; q < 2; q++) w.box('stone', 0xb8b09c, x - a, x + a, 0, .3 - q * .15, .5, 1.1 + q * .4, 'lrt'); w.sign('RODERIC HILL BUILDING', x, 4.66, 6.4, .56, .53, { fg: '#4b453a', size: .74 }); } }); top(R, T + .2, 0x7a7d7e); };
  block([[-103.9, -128.4], [-52.2, -133.9], [-50.8, -119], [-69.2, -117.3], [-66.2, -89], [-73.8, -88.2], [-73.1, -81.4], [-91.4, -79.6], [-94.3, -116.3], [-102.5, -115.4]], 21, 5, 0);
  block([[-62.4, -107.5], [-58.5, -107.9], [-59.5, -118.2], [-41.3, -120.1], [-36.7, -79.2], [-56.2, -77.1], [-57.3, -90], [-60.7, -89.6]], 14.4, 3, -1);
  B.block('metal', 0x959c9d, -80, -124, 22, 6, 21, 24); B.block('plain', 0xaaa596, -82, -100, 9, 12, 21, 24.6); B.block('metal', 0x9aa1a2, -48, -98, 9, 16, 14.4, 16.8);
  return B.done();
}
