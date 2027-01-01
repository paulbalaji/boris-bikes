// Every sentence the Tube can say, one to a line, for tools/tube/voice.py. node tools/tube/lines.mjs
import { pathToFileURL } from 'node:url';
export async function lines() {
  const { OPEN } = await import('../../src/tube/net.js'), { LINES } = await import('../../src/tube/net-data.js'), { NAMES } = await import('../../src/tube/live.js'), P = await import('../../src/tube/place.js');
  const S = new Set(), add = t => P.sentences(t).forEach(s => S.add(s)); add('All change please.');
  for (const s of OPEN) for (const l of s.lines) for (const r of LINES[l].runs) for (const to of r.ends) Object.values(P.announce(l, s, to, LINES)).forEach(add);
  P.PLACES.forEach((_, i) => { const n = NAMES[i + 9]; for (const end of [false, true]) { add(P.nextIs(n, i, end)); add(P.thisIs(n, i, 'Brixton', end)); } add(P.thisIs(n, i, n, false)); });
  return [...S];
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) console.log((await lines()).join('\n'));
