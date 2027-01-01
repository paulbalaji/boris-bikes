// The Tube network inside the game's London: which stations it has and which lines join them. Writes src/tube/net-data.js.
//   node tools/tube/net.mjs          from the copy in raw/routes.json
//   node tools/tube/net.mjs fetch    asks TfL again first
// Real: stations, their places, lines and the order of stops (TfL Open Data). A stop outside the map between two inside it is kept, because the train passes it.
import fs from 'node:fs';
const LINES = { bakerloo: 'Bakerloo', central: 'Central', circle: 'Circle', district: 'District', 'hammersmith-city': 'Hammersmith & City', jubilee: 'Jubilee', metropolitan: 'Metropolitan', northern: 'Northern', piccadilly: 'Piccadilly', victoria: 'Victoria', 'waterloo-city': 'Waterloo & City' };
const RAW = new URL('./raw/routes.json', import.meta.url), short = n => n.replace(/ \(Circle Line\)| \(Bakerloo\)/, '').replace(/[ -]+Underground( Station)?$/, '').replace(/ \(H&C Line\)/, '').trim();
if (process.argv[2] === 'fetch') {
  const stops = {}, lines = {}; for (const id in LINES) { const r = await fetch(`https://api.tfl.gov.uk/Line/${id}/Route/Sequence/all`); if (!r.ok) throw new Error(`${id}: ${r.status}`); const j = await r.json(); for (const q of j.stopPointSequences) for (const p of q.stopPoint) stops[p.id] = [short(p.name), +p.lat.toFixed(6), +p.lon.toFixed(6)]; lines[id] = j.orderedLineRoutes.map(q => q.naptanIds); }
  fs.writeFileSync(RAW, JSON.stringify({ from: 'https://api.tfl.gov.uk, Powered by TfL Open Data', when: new Date().toISOString().slice(0, 10), stops, lines }));
}
/** South, west, north, east: AREAS in tools/pieces.py. */
const AREAS = { centre: [[51.4930, -.1560, 51.5240, -.0680], [51.4795, -.1850, 51.5035, -.1555], [51.4795, -.1850, 51.4935, -.1225]], east: [[51.4930, -.0680, 51.5240, -.0050], [51.5240, -.0870, 51.5400, -.0400]] };
const { stops, lines } = JSON.parse(fs.readFileSync(RAW)), at = ([, a, o]) => Object.keys(AREAS).find(k => AREAS[k].some(([s, w, n, e]) => a > s && a < n && o > w && o < e)), used = new Set(), all = [], out = {};
for (const id in LINES) {
  const kept = []; for (const r of lines[id]) { const L = r.filter(s => stops[s]), a = L.findIndex(s => at(stops[s])), b = L.findLastIndex(s => at(stops[s])); if (a < 0 || a === b) continue; const q = L.slice(a, b + 1), key = q.join(); if (kept.some(k => k.key.includes(key) || k.key.includes([...q].reverse().join()))) continue; for (let i = kept.length; i--;) if (key.includes(kept[i].key) || [...q].reverse().join().includes(kept[i].key)) kept.splice(i, 1); kept.push({ key, q, L, a, b, ends: [stops[L[0]][0], stops[L.at(-1)][0]] }); }
  if (kept.length) { all.push([id, kept]); for (const k of kept) k.q.forEach(s => used.add(s)); }
}
// A run also goes on to a stop outside the map if another run passes there: you may change trains at Kennington or King's Cross without ever coming up.
for (const [id, kept] of all) out[id] = { name: LINES[id], runs: kept.map(({ L, a, b, ends }) => { while (used.has(L[b + 1])) b++; while (used.has(L[a - 1])) a--; return { ends, stops: L.slice(a, b + 1) }; }) };
const S = Object.fromEntries([...used].map(s => [s, { name: stops[s][0], at: [stops[s][1], stops[s][2]], ...(at(stops[s]) ? { piece: at(stops[s]) } : {}) }]).sort((a, b) => a[1].name.localeCompare(b[1].name)));
fs.writeFileSync(new URL('../../src/tube/net-data.js', import.meta.url), `// Made by tools/tube/net.mjs from TfL Open Data. Do not edit by hand.\n/** Stations by their TfL id. Those without a piece lie outside the map: trains pass, nobody gets off. */\nexport const STATIONS = {\n${Object.entries(S).map(([k, v]) => `  '${k}': ${JSON.stringify(v)}`).join(',\n')}\n};\n/** Every line, as the runs of stops its trains make. */\nexport const LINES = {\n${Object.entries(out).map(([k, v]) => `  '${k}': ${JSON.stringify(v)}`).join(',\n')}\n};\n`);
const open = Object.values(S).filter(s => s.piece); console.log(open.length, 'stations,', Object.keys(S).length - open.length, 'passed,', Object.values(out).map(l => `${l.name} ${l.runs.length}`).join(', ')); console.log(open.map(s => s.name + (s.piece === 'east' ? '*' : '')).join(', ')); console.log('passed:', Object.values(S).filter(s => !s.piece).map(s => s.name).join(', '));
