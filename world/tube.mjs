// Turns TfL's countdowns into the times at which real trains stopped and left. Read docs/UNDERGROUND.md first.
// TfL does not say where a train is. It says when it expects it, and in words roughly where it is ("At Platform", "Between Oxford Circus and Green Park").
// The words trap each arrival and departure between two moments; the countdown says where in that gap it most likely fell.
// Asked for only while somebody is underground, and once for everybody. Nothing about the players is sent. Powered by TfL Open Data.
/** The Victoria line, southbound: TfL's number, name, latitude, longitude. */
export const STOPS = [
  { id: '940GZZLUWWL', name: "Walthamstow Central", lat: 51.582965, lon: -0.019885 },
  { id: '940GZZLUBLR', name: "Blackhorse Road", lat: 51.586919, lon: -0.04115 },
  { id: '940GZZLUTMH', name: "Tottenham Hale", lat: 51.588108, lon: -0.060241 },
  { id: '940GZZLUSVS', name: "Seven Sisters", lat: 51.58333, lon: -0.072584 },
  { id: '940GZZLUFPK', name: "Finsbury Park", lat: 51.564158, lon: -0.106825 },
  { id: '940GZZLUHAI', name: "Highbury & Islington", lat: 51.54635, lon: -0.103324 },
  { id: '940GZZLUKSX', name: "King's Cross St. Pancras", lat: 51.530663, lon: -0.123194 },
  { id: '940GZZLUEUS', name: "Euston", lat: 51.528089, lon: -0.132066 },
  { id: '940GZZLUWRR', name: "Warren Street", lat: 51.524951, lon: -0.138321 },
  { id: '940GZZLUOXC', name: "Oxford Circus", lat: 51.515224, lon: -0.141903 },
  { id: '940GZZLUGPK', name: "Green Park", lat: 51.506947, lon: -0.142787 },
  { id: '940GZZLUVIC', name: "Victoria", lat: 51.496359, lon: -0.143102 },
  { id: '940GZZLUPCO', name: "Pimlico", lat: 51.489097, lon: -0.133761 },
  { id: '940GZZLUVXL', name: "Vauxhall", lat: 51.485743, lon: -0.124204 },
  { id: '940GZZLUSKW', name: "Stockwell", lat: 51.472184, lon: -0.122644 },
  { id: '940GZZLUBXN', name: "Brixton", lat: 51.462618, lon: -0.114888 }];
/** Seconds from one stop to the next in the working timetable (off-peak, southbound, No. 41, 2017), standing time included. */
const TIMETABLE = [0, 125, 115, 110, 200, 140, 175, 90, 90, 95, 115, 115, 110, 90, 135, 105];
const N = STOPS.length, IX = new Map(STOPS.map((s, i) => [s.id, i])), plain = s => String(s || '').toLowerCase().replace(/underground station|platform \d+/g, '').replace(/&/g, 'and').replace(/[^a-z ]/g, '').replace(/\s+/g, ' ').trim(), NAMES = STOPS.map(s => plain(s.name));
const where = s => { const q = plain(s); return q.length < 4 ? -1 : NAMES.findIndex(n => n.startsWith(q) || q.startsWith(n)); }; // TfL cuts long names short
export const DELAY = 120e3; // how far behind the clock everybody rides: see tools/tube/sync.test.mjs for why this long
const DWELL = 32e3, FLOOR = 14e3, AHEAD = 11e3; // a page asks every 4 s and shuts the doors 5 s before a train leaves, so whatever it may act on before it asks again is settled too
const metres = (a, b) => Math.hypot((a.lat - b.lat) * 111260, (a.lon - b.lon) * 69290) * 1.03;
/** The least time between two stops, for a train that gets up to 20 m/s. */
export const RUN = STOPS.map((s, i) => i ? (metres(STOPS[i - 1], s) / 20 + 19) * 900 : 0).map(Math.round);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

/** What the words say: { at } standing there, { off } has left that stop, { to } has not reached that one yet. */
export function read(text, next) {
  const t = String(text || '').trim(); let m;
  if (/^at platform/i.test(t)) return { at: next };
  if ((m = /^between (.+?) and (.+)$/i.exec(t))) { const a = where(m[1]), b = where(m[2]); return b >= 0 ? { off: b - 1, to: b } : a >= 0 ? { off: a, to: a + 1 } : {}; }
  if ((m = /^(?:approaching|arriving at) (.+)$/i.exec(t))) { const b = where(m[1]); return b >= 0 ? { off: b - 1, to: b } : {}; }
  if ((m = /^(?:departed|left|departing|leaving) (.+)$/i.exec(t))) { const a = where(m[1]); return a >= 0 ? { off: a, to: a + 1 } : {}; }
  if ((m = /^at (.+)$/i.exec(t))) { const a = where(m[1]); return a >= 0 ? { at: a } : {}; }
  return {};
}

export class Tracker {
  constructor() { this.trips = new Map(); this.latest = 0; this.since = 0; this.count = 0; }
  /** One answer from /Line/victoria/Arrivals. */
  take(list) {
    const by = new Map(); for (const p of Array.isArray(list) ? list : []) { if (!p?.vehicleId || p.vehicleId === '000' || !IX.has(p.naptanId)) continue; if (!by.has(p.vehicleId)) by.set(p.vehicleId, []); by.get(p.vehicleId).push(p); }
    for (const [id, all] of by) {
      const south = all.filter(p => /^south/i.test(p.platformName || '') || p.naptanId === STOPS[N - 1].id && p.destinationNaptanId === STOPS[N - 1].id); if (!south.length || !all.some(p => /^south/i.test(p.platformName || '')) && !this.trips.has(id)) continue;
      const t = Math.max(...south.map(p => Date.parse(p.timestamp))); if (!Number.isFinite(t)) continue; south.sort((a, b) => Date.parse(a.expectedArrival) - Date.parse(b.expectedArrival));
      const next = Math.min(...south.map(p => IX.get(p.naptanId))), now = read(south.find(p => IX.get(p.naptanId) === next).currentLocation, next); let q = this.trips.get(id);
      if (q && t <= q.t) continue; // TfL's machines take turns and some are behind: an older word never counts after a newer one
      const place = now.at ?? now.to ?? next; if (q && (place < q.place - 2 || t - q.t > 15 * 60e3)) q = null; // it has turned round and come back
      if (!q) { this.trips.set(id, q = { id, born: t, key: `${id}.${++this.count}`, A: STOPS.map(() => [-Infinity, Infinity]), D: STOPS.map(() => [-Infinity, Infinity]), want: [], ev: STOPS.map(() => ({})), first: place, place, last: N - 1 }); }
      q.t = t; q.place = Math.max(q.place, place); this.latest = Math.max(this.latest, t); this.since ||= t; const end = IX.get(south[0].destinationNaptanId); if (end >= 0) q.last = end; q.to = STOPS[q.last].name;
      const { A, D } = q; if (now.at !== undefined && now.at >= q.place - 1) { const i = now.at; A[i][1] = Math.min(A[i][1], t); D[i][0] = Math.max(D[i][0], t); }
      if (now.off >= 0) { D[now.off][1] = Math.min(D[now.off][1], t); A[now.off][1] = Math.min(A[now.off][1], t); } if (now.to < N) A[now.to][0] = Math.max(A[now.to][0], t);
      for (let i = 0; i < place - (now.at === undefined ? 1 : 0); i++) { A[i][1] = Math.min(A[i][1], t); if (i < place) D[i][1] = Math.min(D[i][1], t); }
      for (const p of south) { const i = IX.get(p.naptanId); if (now.at === i) continue; q.want[i] = Date.parse(p.expectedArrival); }
    }
    for (const [id, q] of this.trips) if (this.latest - q.t > 6 * 60e3) this.trips.delete(id);
  }
  /** Best times for one train. What has already been shown (before `shown`) never changes any more. */
  times(q, shown) {
    const E = q.ev, { A, D } = q; let prev = null;
    for (let i = q.first; i <= q.last; i++) { const e = E[i], ah = A[i][1], al = Math.min(A[i][0], ah), dh = D[i][1], dl = Math.min(D[i][0], dh); // where two words disagree, the one that says it has happened wins
      if (!e.la) { let a; if (ah < Infinity) a = clamp(q.want[i] ?? (al > -Infinity ? Math.round((al + ah) / 2) : ah - 8e3), Math.max(al, ah - 120e3), ah); else { if (q.want[i] === undefined && prev === null) continue; a = Math.max(q.want[i] ?? 0, al, q.t + 4e3); }
        if (prev !== null && a < prev + RUN[i]) { const p = E[i - 1]; if (!p.ld) p.dep = Math.max(Math.min(p.dep, Math.max(a - RUN[i], shown + 1)), Math.min(Math.max(p.arr + FLOOR, D[i - 1][0]), p.dep)); a = Math.max(a, Math.min(ah, p.dep + RUN[i])); } // a run takes time, unless TfL has already seen the train there
        if (e.plan !== undefined) a = ah < Infinity ? clamp(e.plan, al, ah) : Math.max(e.plan, al, q.t + 4e3); else if (i > q.first && E[i - 1].ld) e.plan = a; // under way: keep to the plan until something TfL says rules it out
        if (prev !== null) a = Math.max(a, prev + 15e3); e.arr = a; if (a <= shown) e.la = 1; else if (a < shown) e.arr = shown; }
      if (!e.ld) { let d = clamp(e.arr + DWELL, dl, dh); if (dh === Infinity && ah < Infinity) d = Math.max(d, q.t + 3e3); if (dh === Infinity) d = Math.max(d, e.arr + FLOOR); d = Math.max(d, e.arr + 6e3); if (d <= shown) { if (e.la) e.ld = 1; } e.dep = d; }
      prev = e.dep; }
    return E;
  }
  /** Where a train had probably been before we first heard of it: worked back once from the usual times, and flagged 4. Without it nothing would move for the first two minutes after the server wakes. */
  before(q, [i, a], delay) { if (!q.pre) { q.pre = []; for (let t = a; i > 0 && t > q.born - delay - 60e3; i--) { const dep = Math.round(Math.min(t - Math.max(RUN[i], TIMETABLE[i] * 1000 - DWELL), q.born)), arr = dep - DWELL; q.pre.unshift([i - 1, arr, dep, 4]); t = arr; } } return q.pre; }
  /** The worked-back stops and the real ones in one row. Where both know a stop, the real times win, unless the other has been shown already. */
  whole(q, ev, shown, delay) { const P = this.before(q, ev[0], delay), p = P.at(-1), e = ev[0]; if (!p || p[0] < e[0]) return [...P, ...ev]; if (p[1] > shown) { P.pop(); return this.whole(q, ev, shown, delay); } if (p[2] > shown) p[2] = Math.max(e[2], shown + 1); return [...P, ...ev.slice(1)]; }
  /** Everything a game needs to draw the line as it was DELAY ago. */
  state(now, delay = DELAY) {
    const shown = now - delay + AHEAD, trains = []; for (const q of this.trips.values()) { const E = this.times(q, shown), ev = []; for (let i = q.first; i <= q.last; i++) if (E[i].arr !== undefined) ev.push([i, Math.round(E[i].arr), Math.round(E[i].dep), (q.A[i][1] < Infinity ? 1 : 0) + (q.D[i][1] < Infinity ? 2 : 0)]); if (ev.length) trains.push({ id: q.id, key: q.key, to: q.to, seen: q.t, ev: this.whole(q, ev, shown, delay) }); }
    return { now, delay, since: this.since, feed: this.latest, trains: trains.sort((a, b) => a.key < b.key ? -1 : 1) };
  }
}

/** How the Tube is running, line by line, in TfL's own words: [line, words, 0 good to 3 bad]. */
export const lines = L => (Array.isArray(L) ? L : []).filter(l => l?.id && l.lineStatuses?.length).map(l => { const w = l.lineStatuses.slice().sort((a, b) => a.statusSeverity - b.statusSeverity)[0], n = w.statusSeverity; return [String(l.id).slice(0, 24), String(w.statusSeverityDescription || '').slice(0, 40), n >= 10 && n !== 11 && n !== 16 && n !== 20 ? 0 : n === 9 ? 1 : n >= 6 && n < 9 ? 2 : 3]; });
const FROM = 'https://api.tfl.gov.uk', EVERY = 10e3, IDLE = 5 * 60e3;

/** Asks TfL, but only while somebody is underground, and once for everybody. */
export class Tube {
  constructor({ from = FROM, key = '', get = fetch } = {}) { this.from = from; this.key = key; this.get = get; this.T = new Tracker(); this.busy = {}; this.lines = []; this.asked = 0; this.err = null; this.turn = 0; }
  async ask(path) { const u = new URL(this.from + path); if (this.key) u.searchParams.set('app_key', this.key); const r = await this.get(u, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(12e3) }); if (!r.ok) throw new Error('answered ' + r.status); return r.json(); }
  async round() {
    try { this.T.take(await this.ask('/Line/victoria/Arrivals')); this.err = null; } catch (e) { const s = String(e.message || e); if (s !== this.err) console.warn('live Tube: ' + s); this.err = s; } // never the address: it may hold a key
    const n = this.turn++; if (n % 3 === 0) { const s = STOPS[9 + (n / 3) % 7]; try { const c = await this.ask(`/crowding/${s.id}/Live`); if (c?.dataAvailable && Number.isFinite(c.percentageOfBaseline)) this.busy[s.id] = +c.percentageOfBaseline.toFixed(3); } catch { /* a guess by the hour is used instead */ } }
    if (n % 9 === 0) try { this.lines = lines(await this.ask('/Line/Mode/tube/Status')); } catch { /* the board keeps what it had */ }
  }
  /** Keeps asking until nobody has wanted to know for a while. */
  start() { if (this.on) return; this.on = true; if (Date.now() - this.T.latest > 6 * 60e3) this.T = new Tracker(); /* what it knew is too old to go on from */ const go = async () => { if (Date.now() - this.asked > IDLE) { this.on = false; return; } await this.round(); this.timer = setTimeout(go, EVERY); this.timer.unref?.(); }; this.ready = go(); }
  async now() { this.asked = Date.now(); this.start(); if (!this.T.latest) await this.ready; return { ...this.T.state(Date.now()), busy: this.busy, lines: this.lines, err: !!this.err }; }
  async answer(q, r) { const b = JSON.stringify(await this.now()); r.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store', 'access-control-allow-origin': '*', 'x-content-type-options': 'nosniff', 'content-length': Buffer.byteLength(b) }); r.end(q.method === 'HEAD' ? undefined : b); } // public facts, the same for everybody
}
