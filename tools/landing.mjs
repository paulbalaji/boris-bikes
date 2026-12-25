// Puts the landing page (landing/) into the built page. The dev server leaves it out and starts the game at once.
// Links with ?ride, ?with (a friend) and the test switches go straight to the game too.
import { readFileSync, writeFileSync } from 'node:fs'; import { HOST } from '../src/host.js';
const read = f => readFileSync(new URL('../landing/' + f, import.meta.url), 'utf8');
export const SKIP = /[?&](ride|with|film|world|bake|noopen|keep|phone)\b/;
/** The search engines' summary of the game: https://schema.org/VideoGame */
const about = site => ({ '@context': 'https://schema.org', '@type': 'VideoGame', name: 'Boris Bikes', alternateName: 'Boris Bikes: a ride through London', description: 'A free 3D cycling game set in central London. Take a hire bike from one of 303 real docking stations and ride from Chelsea to Tower Bridge in your browser.', ...(site && { url: site + '/', image: site + '/share.jpg' }), genre: ['Cycling', 'Open world', 'Simulation'], gamePlatform: 'Web browser', applicationCategory: 'Game', operatingSystem: 'Any', playMode: 'SinglePlayer', inLanguage: 'en-GB', isAccessibleForFree: true, offers: { '@type': 'Offer', price: '0', priceCurrency: 'GBP' }, author: { '@type': 'Organization', name: 'Terminum Labs', url: 'https://github.com/terminum-labs' }, license: 'https://opensource.org/license/mit', sameAs: 'https://github.com/terminum-labs/boris-bikes' });
const MARKS = [['Harrods', 51.4994, -.1632, 1], ['Buckingham Palace', 51.5014, -.1419, 0, 1], ['Big Ben', 51.5007, -.1246, 0], ['British Museum', 51.5194, -.1270, 1], ['St Paul’s', 51.5138, -.0984, 0], ['Tower Bridge', 51.5055, -.0754, 0, 1], ['Battersea Power Station', 51.4819, -.1445, 1], ['Royal Albert Hall', 51.5009, -.1774, 1]];
function map({ river, docks }) {
  const kx = Math.cos(51.508 * Math.PI / 180) * 11132, n = v => Math.round(v * 10) / 10;
  return `<svg viewBox="-405 -190 832 522" aria-hidden="true"><clipPath id="edge"><path d="M-405-190H427V332H-405Z"/></clipPath><path class="river" clip-path="url(#edge)" d="${river}"/><path class="dots" d="${docks.map(d => `M${n(d[1] / 10)} ${n(d[2] / 10)}h0`).join('')}"/>${MARKS.map(([t, la, lo, few, left]) => { const x = n((lo + .1281) * kx), y = n(-(la - 51.508) * 11126); return `<g${few ? ' class="few"' : ''}><path class="mark" d="M${x} ${y - 5}l5 5-5 5-5-5Z"/><text x="${n(x + (left ? -9 : 9))}" y="${n(y + 4.5)}"${left ? ' text-anchor="end"' : ''}>${t}</text></g>`; }).join('')}<circle class="pick" r="9" visibility="hidden"/></svg>`;
}
export function landing(page, out, site) {
  const M = JSON.parse(read('map.json')), css = read('page.css').replace(/\/\*[^]*?\*\//g, '').replace(/\n\s*/g, '\n');
  const html = read('page.html').replace('<!--MAP-->', () => map(M)).replace('<!--HOST-->', HOST.url.replaceAll('&', '&amp;')), js = read('page.js').replace('/*DOCKS*/[]', () => JSON.stringify(M.docks).replaceAll('<', '\\u003c'));
  const robots = `User-agent: *\nAllow: /\n`; writeFileSync(`${out}/robots.txt`, robots + (site ? `\nSitemap: ${site}/sitemap.xml\n` : ''));
  if (site) writeFileSync(`${out}/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${site}/</loc></url></urlset>\n`);
  return page.replace('<html lang="en">', '<html lang="en-GB" class="land">').replace('</head>', () => `${site ? `<link rel="canonical" href="${site}/">\n` : ''}<script>${SKIP}.test(location.search) && document.documentElement.classList.remove('land')</script>\n<style>${css}</style>\n<script type="application/ld+json">${JSON.stringify(about(site)).replaceAll('<', '\\u003c')}</script>\n</head>`).replace('<body>', () => `<body>\n${html}<script>${js}</script>`);
}
