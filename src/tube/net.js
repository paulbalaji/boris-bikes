// The Tube as a network: the stations of the game's London, the lines that really join them, and the way from one to another. The data is TfL's (net-data.js, made by tools/tube/net.mjs).
import { project } from '../data.js'; import { STATIONS, LINES } from './net-data.js';
/** The colours the public knows the lines by. */
export const COLOUR = { bakerloo: '#b26300', central: '#dc241f', circle: '#ffc80a', district: '#007d32', 'hammersmith-city': '#f589a6', jubilee: '#838d93', metropolitan: '#9b0058', northern: '#111111', piccadilly: '#0019a8', victoria: '#0098d8', 'waterloo-city': '#76d0bd' };
export const nameOf = id => LINES[id].name + ' line';
/** Every stop of these lines, by id. open: false where the train only passes, because the stop lies outside the map. */
export const STOPS = new Map(Object.entries(STATIONS).map(([id, s]) => { const [x, z] = project(...s.at); return [id, { id, name: s.name, x, z, piece: s.piece, open: !!s.piece, lines: [] }]; }));
for (const [l, { runs }] of Object.entries(LINES)) for (const r of runs) for (const id of r.stops) { const s = STOPS.get(id); if (!s.lines.includes(l)) s.lines.push(l); }
export const OPEN = [...STOPS.values()].filter(s => s.open);
export const byName = n => OPEN.find(s => s.name === n);
/** Pairs of neighbours, each with the lines that run between them. */
export const LINKS = (() => { const M = new Map(); for (const [l, { runs }] of Object.entries(LINES)) for (const r of runs) for (let i = 1; i < r.stops.length; i++) { const k = [r.stops[i - 1], r.stops[i]].sort().join(); const q = M.get(k) || { a: STOPS.get(k.split(',')[0]), b: STOPS.get(k.split(',')[1]), lines: [] }; if (!q.lines.includes(l)) q.lines.push(l); M.set(k, q); } return [...M.values()]; })();
/** One station under two names: a passage joins them. */
const JOINED = [['Bank', 'Monument']].map(p => p.map(n => byName(n).id));
const STOP = 1, CHANGE = 3.5, PASSAGE = 5; // what a stop, a change and that passage cost, in stops
/** Which runs stop where, 'line/number' each. A run is a train's way from end to end: going on by another run of the same line is a change too, as at Kennington. */
const next = new Map(), calls = new Map(); for (const [l, { runs }] of Object.entries(LINES)) runs.forEach((r, n) => r.stops.forEach((id, i) => { const t = l + '/' + n; next.set(id + '|' + t, [r.stops[i - 1], r.stops[i + 1]].filter(Boolean)); if (!calls.has(id)) calls.set(id, []); calls.get(id).push(t); }));
/** The best way from one station to all the others: Map of id to { cost, stops, legs: [{ line, stops: [stop, ...], to }] }. */
export function ways(from) {
  const best = new Map(), todo = new Map(), was = new Map(), start = STOPS.get(from), put = (k, c, p) => { if (!best.has(k) && c < (todo.get(k) ?? 1e9)) { todo.set(k, c); was.set(k, p); } };
  for (const l of calls.get(from)) put(from + '|' + l, 0, null);
  while (todo.size) {
    let k = '', c = 1e9; for (const [q, v] of todo) if (v < c) { c = v; k = q; } todo.delete(k); best.set(k, c); const [id, l] = k.split('|');
    for (const q of next.get(k) || []) put(q + '|' + l, c + STOP, k); for (const m of calls.get(id)) if (m !== l) put(id + '|' + m, c + CHANGE, k);
    for (const [a, b] of JOINED) for (const [p, q] of [[a, b], [b, a]]) if (p === id) for (const m of calls.get(q)) put(q + '|' + m, c + PASSAGE, k);
  }
  const out = new Map(); for (const s of OPEN) { if (s.id === from) continue; let k = null, c = 1e9; for (const l of calls.get(s.id)) { const v = best.get(s.id + '|' + l); if (v < c) { c = v; k = s.id + '|' + l; } } if (!k) continue; const P = []; for (let q = k; q; q = was.get(q)) P.unshift(q.split('|')); const legs = []; for (const [id, run] of P) { const g = legs.at(-1); if (g?.run === run) g.stops.push(STOPS.get(id)); else legs.push({ line: run.split('/')[0], run, stops: [STOPS.get(id)] }); }
    const L = legs.filter(g => g.stops.length > 1); if (!L.length) continue; /* Bank and Monument: walk */ for (const g of L) g.to = towards(g); out.set(s.id, { from: start, cost: c, stops: L.reduce((n, g) => n + g.stops.length - 1, 0), legs: L }); }
  return out;
}
/** The run of a line that a leg is part of, in the order it is ridden: { ends, stops }. */
export function runOf(g) { const [l, n] = g.run.split('/'), r = LINES[l].runs[n], [a, b] = g.stops.map(s => r.stops.indexOf(s.id)); return b > a ? { ends: r.ends, stops: r.stops.map(q => STOPS.get(q)) } : { ends: [...r.ends].reverse(), stops: [...r.stops].reverse().map(q => STOPS.get(q)) }; }
const towards = g => runOf(g).ends[1];
export const count = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
/** "3 stops on the Central line", or with where to change. */
export const tell = w => (w.legs[0].stops[0] === w.from ? '' : `From ${w.legs[0].stops[0].name}: `) + (w.legs.length === 1 ? `${count(w.stops, 'stop')} on the ${nameOf(w.legs[0].line)}` : `${count(w.stops, 'stop')}, change at ${w.legs.slice(1).map((g, i) => { const a = w.legs[i].stops.at(-1).name, b = g.stops[0].name; return a === b ? a : `${a} for ${b}`; }).join(' and ')}`);
