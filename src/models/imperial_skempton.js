// The Skempton Building, 1960s: civil engineering, between Queen's Lawn and Unwin Road.
import { campus } from './_campus.js';
export const meta = {
  id: 'imperial_skempton', name: 'Skempton Building',
  about: 'Home of civil engineering at Imperial, named after Alec Skempton, a founder of modern soil mechanics.',
  kind: 'landmark', at: [51.49842, -.17595], replaces: [36091, 36092],
};
const CON = 0xb7aea1, DARK = 0x4a4844, BLUE = '#1d74c4';

export function build(k, detail) {
  const B = campus(k, detail, meta.at), { far, walls, top } = B, { hash } = k, G = 4.6, F = 3.32, N = 5, T = 21.7;
  const R = [[41.3, -16.5], [57.2, -18.4], [58.5, -3.8], [110.9, -9.9], [114, 18], [120.7, 17.3], [122.3, 31.1], [41.9, 40.8], [40.3, 27.8], [47.3, 26.9]], W = walls(R), S = W[6];
  W.forEach((w, i) => {
    if (w.L < 8) { w.quad('plain', CON, 0, w.L, 0, T); return; } const north = i < 6;
    // street level: dark stone, big sheets of glass with lit cases behind some, a brick foot
    w.box('brick', 0xa08a68, 0, w.L, 0, .75, -.3, .02); w.quad('window', 0x2a3a3d, 0, w.L, .75, 3.5, -.25); w.box('plain', DARK, 0, w.L, 3.4, G + .75, -.3, .06, 'tb');
    const n = Math.max(2, Math.round(w.L / 4.05)), b = w.L / n; for (let j = 0; j <= n; j++) { const x = Math.min(w.L - .22, Math.max(.22, j * b)); w.box('plain', 0xa79f92, x - .22, x + .22, 0, 3.4, -.3, .1, far ? '' : 'lr'); if (j < n && !far) { const h = hash(j + i * 9, 4); w.quad(h > .84 ? 'glow' : 'window', h > .84 ? 0x6b5a1c : h > .4 ? 0x7f9c96 : 0x33474a, x + .3, x + b - .3, .8, 3.35, -.24); w.box('paint', 0xcfd2cc, x + b / 2 - .03, x + b / 2 + .03, .75, 3.4, -.24, -.16, 'lr'); } }
    // five storeys: pale slabs, unbroken strips of glass in white and steel frames
    let y = G; for (let f = 0; f < N; f++, y += F) { const s = f ? .98 : .75, t = 2.8; if (f) w.box('plain', f % 2 ? CON : 0xb2a99c, 0, w.L, y - (F - t), y + s, -.3, .05, 'tb'); w.quad('window', 0x3b4d55, 0, w.L, y + s, y + t, -.26); const m = Math.round(w.L / (far ? 2.7 : 1.35)); for (let j = 0; j <= m; j++) { const x = w.L * j / m, heavy = far || j % 3 === 0; w.box(heavy ? 'plain' : 'paint', heavy ? 0xaaa296 : 0xd4d6d1, Math.max(0, x - (heavy ? .1 : .035)), Math.min(w.L, x + (heavy ? .1 : .035)), y + s, y + t, -.26, heavy ? .02 : -.16, far ? '' : 'lr'); if (!far && j < m) { if (hash(j + f * 31, i + 2) > .72) w.quad('glass', 0xb9c4c6, x + .12, x + w.L / m - .12, y + s + .05, y + t - .05, -.24); w.quad('paint', 0xd4d6d1, x, x + w.L / m, y + t - .62, y + t - .57, -.2); } } if (!far) for (let j = 1; j < n; j++) w.quad('plain', 0x9f978b, j * b - .015, j * b + .015, y - (f ? F - t : 0) + .02, y + s, .056); }
    w.box('plain', CON, 0, w.L, y - (F - 2.8), T, -.3, .08, 'lrtb'); w.box('metal', 0x8d9494, -.1, w.L + .1, T - .14, T, -.2, .22);
  });
  // the entrance on Imperial College Road under its blue canopy
  { const x = 27, a = 7.2; S.quad('window', 0x1b2426, x - a, x + a, .1, 3.3, -.05); S.box('plain', 0x77736a, x - a, x + a, 0, .12, -.3, 2.6, 'lrt'); S.box('paint', 0x1d74c4, x - a, x + a, 3.3, 4.25, 0, 2.9, 'lrtb'); S.quad('plain', 0xd8d8d2, x - a + .1, x + a - .1, 3.28, 3.29, 2.8); for (const e of [-a + .3, a - .3]) S.box('plain', 0x8b8579, x + e - .22, x + e + .22, 0, 3.3, 2.0, 2.45); if (!far) { for (let i = 0; i < 9; i++) S.box('metal', 0xaab0af, x - 4 + i - .04, x - 4 + i + .04, .1, 2.6, -.05, .05, 'lr'); S.box('metal', 0xaab0af, x - 4, x + 4, 2.55, 2.68, -.05, .06); for (const e of [-4, 0, 4]) S.box('glow', 0xfff0d6, x + e - .3, x + e + .3, 3.25, 3.3, 1, 1.5, 'b'); } S.sign('SKEMPTON BUILDING', x, 3.78, 8.4, .72, 2.93, { bg: BLUE, fg: '#0f1418', size: .7 }); }
  top(R, T - .05, 0x83868a); B.block('plain', 0xa8a299, 76, 14, 34, 8, T, T + 2.8); B.block('metal', 0x949b9c, 52, 6, 6, 18, T, T + 2.2); B.block('metal', 0xa3a9aa, 104, 8, 8, 8, T, T + 3.4);
  return B.done();
}
