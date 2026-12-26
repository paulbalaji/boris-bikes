// Reads the game's packed map files from node.
import fs from 'node:fs'; import path from 'node:path'; import { ROOT } from './serve.mjs';
import { readPack } from '../src/data.js';
export { project, place as unproject } from '../src/data.js';
/** Which piece x, z lies in: '' for the centre. */
export const pieceAt = (x, z) => { for (const m of fs.readFileSync(path.join(ROOT, 'src/pieces.js'), 'utf8').matchAll(/id: '(\w+)'.*?boxes: (\[\[.*?\]\])/g)) if (JSON.parse(m[2]).some(b => x > b[0] && x < b[2] && z > b[1] && z < b[3])) return m[1] + '/'; return ''; };
export function pack(n) {
  const file = path.join(ROOT, `public/data/${n}.json`);
  const parts = JSON.parse(fs.readFileSync(file, 'utf8'));
  return readPack(Buffer.concat(parts.map(s => Buffer.from(s, 'base64'))), file);
}
export function site(x, z, R) { // footprints and roads within R metres, relative to x,z (x east, z south)
  const at = pieceAt(x, z), B = pack(at + 'buildings'), S = pack(at + 'streets'), ring = B.lines('ring'), rs = B.get('rings'), h = B.get('h'), mh = B.get('mh'), nm = B.get('name'), names = S.head.names, r1 = v => Math.round(v * 10) / 10, buildings = [], roads = [];
  for (let i = 0; i < h.length; i++) { const p = ring.of(rs[i]); let near = 1e9, a = 0; for (let j = 0; j < p.length; j += 2) { near = Math.min(near, Math.hypot(p[j] - x, p[j + 1] - z)); const q = (j + 2) % p.length; a += p[j] * p[q + 1] - p[q] * p[j + 1]; } if (near < R) buildings.push({ id: i, name: nm[i] ? names[nm[i] - 1] : undefined, from: r1(mh[i]), to: r1(h[i]), area: Math.round(Math.abs(a) / 2), ring: Array.from({ length: p.length / 2 }, (_, j) => [r1(p[j * 2] - x), r1(p[j * 2 + 1] - z)]) }); }
  const E = S.get('edges'), L = S.lines('edge'); for (let e = 0; e < L.n; e++) { const p = L.of(e); let near = 1e9; for (let j = 0; j < p.length; j += 2) near = Math.min(near, Math.hypot(p[j] - x, p[j + 1] - z)); if (near < R) roads.push({ name: E[e * 8 + 2] ? names[E[e * 8 + 2] - 1] : undefined, width: E[e * 8 + 5] / 10, line: Array.from({ length: p.length / 2 }, (_, j) => [r1(p[j * 2] - x), r1(p[j * 2 + 1] - z)]) }); }
  return { buildings, roads };
}
