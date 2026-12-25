// The map gives small streets a usual width, so here and there the corner of a building stands in the left lane. This moves such corners out of the way, by half a metre as a rule.
// Run it once after tools/build_map.py; the lanes suite of tools/test.mjs looks for the same thing:
//   node tools/lane-ease.mjs [--dry]      changes public/data/buildings.json in place. Running it again finds next to nothing left to do
import fs from 'node:fs'; import path from 'node:path'; import * as THREE from 'three'; import { ROOT } from './serve.mjs'; import { pack } from './pack.mjs'; import { readPack } from '../src/data.js';
globalThis.self = globalThis; const { buildBuildings } = await import('../src/buildings.js'), { replaced } = await import('../src/world.js'), { Streets } = await import('../src/streets.js');
const file = path.join(ROOT, 'public/data/buildings.json'), parts = JSON.parse(fs.readFileSync(file)).map(s => Buffer.from(s, 'base64')), sizes = parts.map(p => p.length), B = new Uint8Array(Buffer.concat(parts)), bp = readPack(B, file), sp = pack('streets'), gp = pack('ground');
const ring = bp.lines('ring'), rings = bp.get('rings'), low = bp.get('mh'), X = ring.xy, R = .42, STEPS = [0, .35, -.35, .7, -.7, 1.1, -1.1], cm = v => Math.round(v * 100) / 100;

/** Places where the left lane has no way through, as in the lanes suite (a dead end may stop at a wall): [street, metres along it, side, how far out the lane is]. */
function blocked() {
  const c = buildBuildings(bp, sp, { wall: {} }, { pubs: [] }, new THREE.Scene(), null, replaced()); while (!c.step(Infinity)); const S = new Streets(sp, null, c.walls, gp), out = [];
  for (let e = 0; e < S.n; e++) if (S.rank[e] <= 5) for (const dir of S.one[e] ? [1] : [1, -1]) for (let s = 1; s < S.len[e] - (S.adj[S.b[e]].length < 2 ? 2 : 0); s += 1.5) { const o = S.at(e, s), k = S.one[e] ? 0 : S.w[e] / 4 + .6; if (!STEPS.some(d => !S.resolve({ x: o.x - o.dz * (k - d) * dir, z: o.z + o.dx * (k - d) * dir }, R))) out.push([e, s, dir, k]); }
  return { S, out };
}
const crosses = r => { const p = ring.of(r), n = p.length / 2, at = k => [p[k % n * 2], p[k % n * 2 + 1]], side = (a, b, c) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])); for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) { if (i === 0 && j === n - 1) continue; const a = at(i), b = at(i + 1), c = at(j), d = at(j + 1); if (side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0) return true; } return false; };
let moved = 0, most = 0, { S, out } = blocked(); const first = new Set(out.map(b => b[0])).size;
for (let turn = 0; turn < 6 && out.length; turn++) { const to = new Map(), key = i => X[i * 2] + ',' + X[i * 2 + 1];
  for (let b = 0; b < low.length; b++) if (low[b] < 2.4) for (let i = ring.at[rings[b]]; i < ring.at[rings[b + 1]]; i++) for (const [e, s, dir, k] of out) { const o = S.at(e, s), x = X[i * 2] - o.x, z = X[i * 2 + 1] - o.z, along = x * o.dx + z * o.dz, off = (z * o.dx - x * o.dz) * dir, clear = k - 1.1 + R + .1 + turn * .05; if (Math.abs(along) < 3 && off > -.6 && off < clear) to.set(key(i), [cm(X[i * 2] - o.dz * (clear - off) * dir), cm(X[i * 2 + 1] + o.dx * (clear - off) * dir)]); }
  if (!to.size) break; for (let r = 0; r < ring.n; r++) { const old = [], was = ring.of(r).slice(); for (let i = ring.at[r]; i < ring.at[r + 1]; i++) { const q = to.get(key(i)); if (q) { old.push(Math.hypot(q[0] - X[i * 2], q[1] - X[i * 2 + 1])); X[i * 2] = q[0]; X[i * 2 + 1] = q[1]; } } if (old.length && crosses(r)) ring.of(r).set(was); else if (old.length) { moved += old.length; most = Math.max(most, ...old); } }
  ({ S, out } = blocked()); }
console.log(`${first} streets with a corner in the left lane, ${new Set(out.map(b => b[0])).size} left; ${moved} corners moved, by ${most.toFixed(2)} m at most`); for (const e of new Set(out.map(b => b[0]))) console.log('  left alone:', S.names[S.name[e] - 1], out.filter(b => b[0] === e).map(b => b[1] + '/' + S.len[e].toFixed(0)).join(' '));
if (!process.argv.includes('--dry')) { let o = 0; fs.writeFileSync(file, JSON.stringify(sizes.map(n => Buffer.from(B.buffer, B.byteOffset + (o += n) - n, n).toString('base64')), null, 0).replaceAll('","', '",\n"').replace('[', '[\n').replace(']', '\n]') + '\n'); }
