// What London's roads are like at this moment, from TfL's open data: which streets are closed, where there are road works, and how many bikes stand at each hire dock.
// Asked for only when a game wants it, and then at most every few minutes, however many are playing. Nothing about the players is sent. See docs/LIVE.md.
// Powered by TfL Open Data.
const BOX = { w: -.186, e: -.067, s: 51.478, n: 51.525 }; // the map, with a little to spare
const ROADS = 180e3, DOCKS = 60e3, WAIT = 12e3; // how long an answer is good for; how long TfL may take
const STALE = 30 * 60e3; // when TfL does not answer, its last word counts this long and is then forgotten
const DAY = 86400e3;

// How busy the roads of central London usually are, hour by hour: 1 is the busiest. Our own rough guess, not a measurement: TfL's open feeds say what is closed, not how many cars there are.
const WEEKDAY = [.34, .26, .22, .22, .27, .42, .64, .86, .98, .92, .86, .86, .87, .87, .88, .92, .97, 1, .97, .85, .72, .62, .56, .46], SATURDAY = [.46, .4, .34, .3, .29, .32, .4, .5, .62, .74, .84, .9, .93, .92, .9, .9, .9, .9, .88, .82, .74, .68, .66, .6], SUNDAY = [.5, .43, .37, .32, .29, .28, .32, .4, .5, .62, .74, .82, .85, .85, .84, .83, .82, .8, .74, .66, .58, .5, .43, .36];
const CLOCK = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', weekday: 'long', day: 'numeric', month: 'numeric', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' });

/** The usual traffic at a moment, by London's clock: { busy, buses, day, hour }. */
export function usual(when = new Date()) {
  const p = Object.fromEntries(CLOCK.formatToParts(when).map(q => [q.type, q.value])), h = +p.hour, k = +p.minute / 60, date = `${+p.day}/${+p.month}`, christmas = date === '25/12';
  const T = christmas || date === '26/12' || date === '1/1' || p.weekday === 'Sunday' ? SUNDAY : p.weekday === 'Saturday' ? SATURDAY : WEEKDAY, busy = T[h] + (T[(h + 1) % 24] - T[h]) * k;
  return { busy: +(busy * (christmas ? .6 : 1)).toFixed(2), buses: !christmas, day: christmas ? 'Christmas Day' : p.weekday, hour: h }; // no bus runs in London on Christmas Day
}

/** Somebody else's words, made safe and short enough to show. */
const words = (s, n = 160) => { const t = String(s ?? '').replace(/<[^>]*>|[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n).replace(/\s+\S*$/, '') + '…' : t; };
/** "[A3031] ALBERT BRIDGE ROAD (SW11 ,SW3 ) (Wandsworth)" is Albert Bridge Road. */
export const street = s => words(s, 80).replace(/\[[^\]]*\]|\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase().replace(/(^|[\s-])([a-z])/g, (_, a, b) => a + b.toUpperCase());
/** What is going on, without the part that says where: that is on the street sign already. */
const why = s => { const t = words(s, 400), i = t.lastIndexOf(' - '); return words(i > 0 ? t.slice(i + 3) : t, 110); };
const inside = ([x, y]) => Number.isFinite(x) && Number.isFinite(y) && x > BOX.w && x < BOX.e && y > BOX.s && y < BOX.n;
const line = s => { try { const L = typeof s === 'string' ? JSON.parse(s) : s; return Array.isArray(L) ? (Array.isArray(L[0]) ? L : [L]).filter(p => Array.isArray(p) && p.length >= 2).map(p => [+p[0], +p[1]]) : []; } catch { return []; } };
const list = v => Array.isArray(v) ? v : [];
const now_ = (q, now) => !(Date.parse(q.startDateTime) > now) && !(Date.parse(q.endDateTime) < now);
/** Some works only count at certain hours: outside them the street is open. */
const onNow = (q, now) => { const L = list(q.recurringSchedules); return !L.length || L.some(s => Date.parse(s.startTime) <= now && Date.parse(s.endTime) >= now); };

/** Closed stretches of street: [{ id, name, dir, why, lines: [[[lon, lat], ...], ...] }]. */
export function closures(raw, now = Date.now()) {
  const M = new Map(); for (const q of list(raw)) {
    if (!/^closed$/i.test(q?.closure || '') || !now_(q, now) || !onNow(q, now)) continue; const L = line(q.lineString); if (L.length < 2 || !L.some(inside)) continue;
    const name = street(q.streetName), dir = /^(north|south|east|west)bound$/i.test(q.directions || '') ? q.directions[0].toUpperCase() : '', k = `${q.disruptionId}|${name}|${dir}`; if (!M.has(k)) { if (M.size >= 60) continue; M.set(k, { id: words(q.disruptionId, 40), name, dir, why: why(q.comments), lines: [] }); } const c = M.get(k); if (c.lines.length < 80) c.lines.push(L.slice(0, 200));
  } return [...M.values()];
}
const HOLD = { minimal: .8, moderate: .6, serious: .4, severe: .3 };
/** Trouble that does not close the street: [{ id, name, why, at: [lon, lat], slow }]. slow: how fast cars still get through, 1 is as ever. */
export function troubles(raw, shut = [], now = Date.now()) {
  const closed = new Set(shut.map(c => c.id)), L = []; for (const q of list(raw)) { const at = line(q?.point)[0], slow = HOLD[String(q?.severity).toLowerCase()]; if (!at || !inside(at) || !slow || closed.has(q.id) || !now_(q, now) || !onNow(q, now)) continue; L.push({ id: words(q.id, 40), name: street(q.location), why: why(q.comments), works: /\bworks\b/i.test(q.category || ''), at, slow }); }
  return L.slice(0, 60);
}
/** The hire docks: { "Name, Area": [bikes, of them electric, free spaces] }. */
export function docks(raw) {
  const o = {}; for (const q of list(raw)) { if (!inside([+q?.lon, +q?.lat])) continue; const p = Object.fromEntries(list(q.additionalProperties).map(a => [a.key, a.value])), n = [p.NbBikes, p.NbEBikes, p.NbEmptyDocks].map(v => parseInt(v, 10)); if (n.some(v => !(v >= 0 && v < 500)) || p.Installed === 'false' || p.Locked === 'true') continue; o[dockName(q.commonName)] = n; } return o;
}
export const dockName = s => words(s, 80).replace(/\s+,/g, ',');

/** Keeps one answer of TfL's until it is too old. */
class Feed {
  constructor(url, good, read, get) { Object.assign(this, { url, good, read, get, at: 0, tried: 0, value: null }); }
  async fresh(now) {
    if (now - this.tried >= this.good) { this.tried = now; this.busy = this.ask(now).finally(() => { this.busy = null; }); } await this.busy; // one question at a time, however many are waiting for the answer
    return this.value && now - this.at < STALE ? this.value : null;
  }
  async ask(now) { try { const u = this.url(now), r = await this.get(u, { signal: AbortSignal.timeout(WAIT), headers: { accept: 'application/json' } }); if (!r.ok) throw new Error('answered ' + r.status); const j = await r.json(); if (!Array.isArray(j)) throw new Error('not a list'); this.value = this.read(j); this.at = now; this.said = ''; } catch (e) { const s = String(e.message || e); if (s !== this.said) console.warn(`live London: ${this.url(now).split('?')[0].replace(/^.*\/\/[^/]+/, '')}: ${s}`); this.said = s; } } // the address may hold a key, so only its path is written down
}

export class Live {
  /** from: where TfL is (or a stand-in for tests); key: a TfL app key, for more than 50 questions a minute. */
  constructor({ from = 'https://api.tfl.gov.uk', key = '', get = fetch } = {}) {
    const at = (p, q = {}) => { const u = new URL(from + p); for (const k in q) u.searchParams.set(k, q[k]); if (key) u.searchParams.set('app_key', key); return u.href; }, day = t => new Date(t).toISOString().slice(0, 10), same = j => j;
    this.shut = new Feed(t => at('/Road/all/Street/Disruption', { startDate: day(t), endDate: day(t + DAY) }), ROADS, same, get); this.road = new Feed(() => at('/Road/all/Disruption'), ROADS, same, get); this.dock = new Feed(() => at('/BikePoint'), DOCKS, docks, get);
  }
  /** Everything a game needs. A part that TfL would not tell is null, and the game then goes without it. */
  async now(t = Date.now()) {
    const [a, b, d] = await Promise.all([this.shut.fresh(t), this.road.fresh(t), this.dock.fresh(t)]), closed = a && closures(a, t); return { at: Math.max(this.shut.at, this.road.at, this.dock.at) || null, usual: usual(new Date(t)), closed, slow: b && a ? troubles(b, closed, t) : null, docks: d };
  }
  /** Answers GET /live. */
  async answer(q, r) {
    const b = JSON.stringify(await this.now()); r.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'public, max-age=60', 'access-control-allow-origin': '*', 'x-content-type-options': 'nosniff', 'content-length': Buffer.byteLength(b) }); r.end(q.method === 'HEAD' ? undefined : b); // public facts, the same for everybody: any page may read them
  }
}
