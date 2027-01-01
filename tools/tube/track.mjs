// Lays the southbound Victoria line from just north of Oxford Circus to Brixton, and writes public/data/tube/track.json.
// Real: the line on the map (OpenStreetMap), where trains stop (OSM stop points and platforms), platform levels (TfL, FOI-0493-2223).
// Guessed: the slopes between stations. Platforms are laid dead straight, which these very nearly are.
import fs from 'node:fs';
const raw = f => JSON.parse(fs.readFileSync(new URL('./raw/' + f, import.meta.url)));
const LAT0 = 51.4965, LON0 = -.1430, KZ = 111260, KX = Math.cos(LAT0 * Math.PI / 180) * 111320, xz = ([a, o]) => [(o - LON0) * KX, -(a - LAT0) * KZ];
export const TRAIN = 133.275, STEP = 2;
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const cum = P => { const S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + dist(P[i], P[i - 1])); return S; };
const at = (P, S, s) => { let i = 0, j = S.length - 1; while (j - i > 1) { const m = (i + j) >> 1; S[m] <= s ? i = m : j = m; } const t = (s - S[i]) / (S[j] - S[i] || 1); return [P[i][0] + (P[j][0] - P[i][0]) * t, P[i][1] + (P[j][1] - P[i][1]) * t]; };
const resample = (P, d) => { const S = cum(P), n = Math.floor(S.at(-1) / d), o = []; for (let i = 0; i <= n; i++) o.push(at(P, S, i * d)); return o; };
const near = (P, S, q) => { let b = [1e9, 0]; for (let i = 0; i + 1 < P.length; i++) { const a = P[i], c = P[i + 1], dx = c[0] - a[0], dy = c[1] - a[1], l = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / l)), d = Math.hypot(q[0] - a[0] - t * dx, q[1] - a[1] - t * dy); if (d < b[0]) b = [d, S[i] + t * Math.sqrt(l)]; } return b; };

// the southbound tunnel, joined up from its pieces
const ways = raw('osm-victoria.json'), from = new Map(); for (const w of ways) { const k = w.g[0].join(); from.set(k, [...(from.get(k) || []), w]); }
const chain = w => { const p = [...w.g], seen = new Set([w.id]); for (;;) { const n = (from.get(p.at(-1).join()) || []).filter(x => !seen.has(x.id)).sort((a, b) => (b.tags.oneway === 'yes') - (a.tags.oneway === 'yes'))[0]; if (!n) return p; seen.add(n.id); p.push(...n.g.slice(1)); } };
let line = ways.map(chain).filter(c => c[0][0] > c.at(-1)[0]).map(c => c.map(xz)).sort((a, b) => cum(b).at(-1) - cum(a).at(-1))[0];
line = resample(line, STEP);
for (let k = 0; k < 90; k++) line = line.map((p, i) => i && i < line.length - 1 ? [(line[i - 1][0] + p[0] * 2 + line[i + 1][0]) / 4, (line[i - 1][1] + p[1] * 2 + line[i + 1][1]) / 4] : p); // corners of the drawn line become bends

// platform level in metres above the sea; TfL's file adds 100
const LEVEL = { 940: 0 }, rows = fs.readFileSync(new URL('./raw/tfl-FOI-0493-2223-depths.csv', import.meta.url), 'latin1').split(/\r?\n/).map(r => r.split(','));
const level = name => { const r = rows.find(r => r[0].trim() === name); if (!r) throw new Error('no level for ' + name); return { ground: +r[1], rail: +r[19] - 100 - .7 }; }; // column 19: Victoria line southbound
const WANT = ['Oxford Circus', 'Green Park', 'Victoria', 'Pimlico', 'Vauxhall', 'Stockwell', 'Brixton'], stops = raw('stops.json'), plats = raw('osm-platforms.json');
let S = cum(line); const found = WANT.map(name => {
  const st = stops.find(s => s.name === name), here = near(line, S, xz([st.lat, st.lon]))[1]; let front = 0;
  for (const e of plats) { if (!e.g.length || e.tags.railway === 'platform' && !/^(way|relation)$/.test(e.type)) continue; const q = e.g.map(p => near(line, S, xz(p))), off = q.reduce((t, x) => t + x[0], 0) / q.length, mid = q.reduce((t, x) => t + x[1], 0) / q.length; if (Math.abs(mid - here) < 250 && (e.tags.railway === 'stop' ? off < .5 && new RegExp(name).test(e.tags.name || '') : off < 4.5 && +(e.tags.layer || -3) < 0)) front = Math.max(front, ...q.map(x => x[1])); }
  return { id: st.id, name, front, ...level(name) };
});
found.at(-1).front = Math.min(found.at(-1).front, S.at(-1) - 12);
// lay each platform straight, and ease the bends into it
const D = 4, EASE = 70, dir = (i, j) => { const l = dist(line[i], line[j]) || 1; return [(line[j][0] - line[i][0]) / l, (line[j][1] - line[i][1]) / l]; };
for (const f of found) { const a = Math.max(1, Math.round((f.front - TRAIN - D) / STEP)), b = Math.min(line.length - 1, Math.round((f.front + D) / STEP)), A = [...line[a]], B = [...line[b]], n = b - a, u = dir(a, b); for (let i = a; i <= b; i++) line[i] = [A[0] + (B[0] - A[0]) * (i - a) / n, A[1] + (B[1] - A[1]) * (i - a) / n];
  const bend = (i, j, t0, t1) => { const p = line[i], q = line[j], L = dist(p, q); for (let k = i + 1; k < j; k++) { const t = (k - i) / (j - i), t2 = t * t, t3 = t2 * t, h = [2 * t3 - 3 * t2 + 1, t3 - 2 * t2 + t, -2 * t3 + 3 * t2, t3 - t2]; line[k] = [0, 1].map(m => h[0] * p[m] + h[1] * L * t0[m] + h[2] * q[m] + h[3] * L * t1[m]); } }, e = Math.round(EASE / STEP);
  if (a - e > 1) bend(a - e, a, dir(a - e - 1, a - e), u); if (b + e < line.length - 1) bend(b, b + e, u, dir(b + e, b + e + 1)); f.i = b; f.back = D; }
S = cum(line); for (const f of found) f.s = S[f.i] - (f.name === 'Brixton' ? Math.min(D, S.at(-1) - 1) : D);
// carry on past Brixton for a stub of siding
{ const u = dir(line.length - 8, line.length - 1), p = line.at(-1); for (let i = 1; i <= 100; i++) line.push([p[0] + u[0] * i * STEP, p[1] + u[1] * i * STEP]); S = cum(line); }
const s0 = found[0].s - TRAIN - 900, out = [], ease = t => t * t * (3 - 2 * t);
const rail = s => { const k = found.findIndex(f => f.s + 8 > s); if (k < 0) return found.at(-1).rail; const b = found[k]; if (s > b.s - TRAIN - 8) return b.rail; if (!k) return b.rail - 3 * ease(Math.min(1, (b.s - TRAIN - 8 - s) / 260)); const a = found[k - 1], x0 = a.s + 8, x1 = b.s - TRAIN - 8, t = (s - x0) / (x1 - x0), sag = Math.min(4, (x1 - x0) / 260); return a.rail + (b.rail - a.rail) * ease(t) - sag * Math.sin(Math.PI * t) ** 2; }; // stations sit on humps, so that trains slow going up and gather speed going down
for (let s = s0; s <= S.at(-1); s += STEP) { const p = at(line, S, s); out.push(+p[0].toFixed(3), +rail(s).toFixed(3), +p[1].toFixed(3)); }
const stations = found.map(f => ({ id: f.id, name: f.name, s: +(f.s - s0).toFixed(2), depth: +(f.ground - f.rail - .7).toFixed(1) }));
fs.writeFileSync(new URL('../../public/data/tube/track.json', import.meta.url), JSON.stringify({ step: STEP, train: TRAIN, stations, pts: out }));
let worst = 0; for (let i = 6; i + 6 < out.length / 3; i++) { const q = k => [out[k * 3], out[k * 3 + 2]], a = q(i - 5), b = q(i), c = q(i + 5); const t = Math.abs(Math.atan2((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]), (b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1]))) / 10; worst = Math.max(worst, t); }
console.log(stations.map((s, i) => `${s.name} s=${s.s} depth=${s.depth}m${i ? ` run=${(s.s - stations[i - 1].s).toFixed()}m` : ''}`).join('\n'), '\npoints', out.length / 3, 'sharpest bend radius', (1 / worst).toFixed() + 'm');
