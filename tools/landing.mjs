// Puts the landing page (landing/) into the built page. The dev server leaves it out and starts the game at once.
// Links with ?ride, ?with (a friend) and the test switches go straight to the game too.
import { readFileSync, writeFileSync } from 'node:fs'; import { HOST } from '../src/host.js'; import { DAY, STOPS, SHOTS, FAQ } from '../landing/words.mjs';
const read = f => readFileSync(new URL('../landing/' + f, import.meta.url), 'utf8'), esc = t => t.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;'), json = o => JSON.stringify(o).replaceAll('<', '\\u003c');
export const SKIP = /[?&](ride|pigeon|citrus|joust|with|film|world|bake|noopen|keep|phone)\b/;
const ABOUT = 'A free 3D cycling game set in central London. Take a hire bike from one of 407 real docking stations and ride real streets from Chelsea to Canary Wharf in your browser.', CODE = 'https://github.com/terminum-labs/boris-bikes';
/** What search engines read: the game (https://schema.org/VideoGame) and the questions, word for word as on the page. */
const graph = site => ({ '@context': 'https://schema.org', '@graph': [
  { '@type': 'VideoGame', '@id': `${site}/#game`, name: 'Boris Bikes', alternateName: 'Boris Bikes: a ride through London', description: ABOUT, ...(site && { url: site + '/', image: site + '/share.jpg' }), genre: ['Cycling', 'Open world', 'Simulation'], gamePlatform: 'Web browser', applicationCategory: 'Game', operatingSystem: 'Any', inLanguage: 'en-GB', isAccessibleForFree: true, offers: { '@type': 'Offer', price: '0', priceCurrency: 'GBP' }, author: { '@type': 'Organization', name: 'Terminum Labs', url: 'https://github.com/terminum-labs' }, provider: { '@type': 'Organization', name: 'Terminum AI', url: 'https://www.terminum.ai/' }, license: 'https://opensource.org/license/mit', sameAs: CODE },
  { '@type': 'FAQPage', '@id': `${site}/#questions`, mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
] });
/** The same in plain text, for AI assistants: https://llmstxt.org */
const llms = site => `# Boris Bikes\n\n> ${ABOUT}\n\n${site ? `Play it: ${site}/\n` : ''}Source code: ${CODE}\nPrice: free, no account, nothing to install\nHosted by: Terminum AI (https://www.terminum.ai/)\n\n## What there is to do\n\n${SHOTS.map(s => `- ${s.title}: ${s.says}`).join('\n')}\n\n## Places on the way\n\n${STOPS.map(s => `- ${s.name}: ${s.says}`).join('\n')}\n\n## Questions and answers\n\n${FAQ.map(([q, a]) => `### ${q}\n\n${a}`).join('\n\n')}\n`;
const keys = t => esc(t).replace(/\b(W|A|D|S|M|Shift)\b(?= (pedals|and|steer|brakes|sprints|opens))/g, '<kbd>$1</kbd>');
export function landing(page, out, site) {
  const M = JSON.parse(read('map.json')), R = JSON.parse(read('route.json')), P = JSON.parse(read('parks.json')), css = read('page.css').replace(/\/\*[^]*?\*\//g, '').replace(/\n\s*/g, '\n'), url = esc(HOST.url), logo = HOST.html.slice(0, HOST.html.indexOf('</svg>') + 6);
  const html = read('page.html').replaceAll('<!--HOST-->', () => url).replace('<!--LOGO-->', () => logo)
    .replace('<!--DAY-->', () => DAY.map((d, i) => `<button type="button" aria-pressed="${!i}" style="--i:${i}"><span class="face"><img src="./landing/face-${d.id}.webp" alt="" width="120" height="120"></span><span><time datetime="${d.hour.padStart(5, '0')}">${d.hour}</time><span class="spot">${esc(d.place)}</span></span></button>`).join(''))
    .replace('<!--STOPS-->', () => STOPS.map(s => `<li><img src="./landing/stop-${s.id}.webp" alt="${esc(s.name)}, seen in the game" width="1120" height="700" loading="lazy"><h3 class="name">${esc(s.name)}</h3><p>${esc(s.says)}</p></li>`).join(''))
    .replace('<!--SHOTS-->', () => SHOTS.map(s => `<figure><div class="reel"><img src="./landing/reel-${s.id}.webp" alt="${esc(s.alt)}" width="1280" height="720" loading="lazy"><video muted loop playsinline preload="none" data-src="./landing/reel-${s.id}.mp4" aria-hidden="true" tabindex="-1"></video></div><figcaption><h3>${esc(s.title)}</h3><p>${esc(s.says)}</p></figcaption></figure>`).join('\n    '))
    .replace('<!--FAQ-->', () => FAQ.map(([q, a]) => `<article><h3>${esc(q)}</h3><p>${keys(a)}</p></article>`).join('\n      '));
  const js = read('page.js').replace('/*DATA*/null', () => json({ day: DAY, docks: M.docks, river: M.river, route: R, parks: P }));
  writeFileSync(`${out}/llms.txt`, llms(site)); writeFileSync(`${out}/robots.txt`, `User-agent: *\nAllow: /\n` + (site ? `\nSitemap: ${site}/sitemap.xml\n` : ''));
  if (site) writeFileSync(`${out}/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${site}/</loc></url></urlset>\n`);
  return page.replace('<html lang="en">', '<html lang="en-GB" class="land">').replace('</head>', () => `${site ? `<link rel="canonical" href="${site}/">\n` : ''}<script>${SKIP}.test(location.search) && document.documentElement.classList.remove('land')</script>\n<style>${css}</style>\n<script type="application/ld+json">${json(graph(site))}</script>\n</head>`).replace('<body>', () => `<body>\n${html}<script>${js}</script>`);
}
