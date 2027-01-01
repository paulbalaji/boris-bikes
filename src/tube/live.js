// Keeps the picture of the line fresh, and the clock in step with the server's. The server (world/tube.mjs) asks TfL; when there is none, or it knows of no trains, a recorded morning goes round instead and is said to be one.
import { json } from '../net.js';
export class Feed {
  /** url: where GET /tube is answered, or nothing. */
  constructor(names, url) { this.names = names; this.url = url; this.trains = []; this.busy = {}; this.lines = []; this.off = 0; this.delay = 120e3; this.recorded = null; this.good = -1e9; this.on = false; }
  async pull() {
    if (this.url) try { const t0 = performance.now(), r = await fetch(this.url, { signal: AbortSignal.timeout(9e3) }); if (!r.ok) throw new Error('tube: ' + r.status); const j = await r.json(), t = performance.now(), off = j.now + (t - t0) / 2 - Date.now(); if (j.lines?.length) this.lines = j.lines; if (j.trains.length && !(this.recorded && this.aboard)) { this.off = this.good < 0 || this.recorded ? off : this.off + (off - this.off) * .2; this.delay = j.delay; this.trains = j.trains; if (Object.keys(j.busy || {}).length) this.busy = j.busy; this.since = j.since; this.recorded = null; this.good = t; return; } } catch { /* the tape */ }
    if (performance.now() - this.good > 60e3) await this.play();
  }
  /** The recording: the same trains again every lap. */
  async play() { const T = this.tape ??= await json('./data/tube/tape.json'), lap = T.span * 1e3; if (!this.recorded) { this.off = 0; this.busy = {}; } this.recorded = T.when; const now = this.now(), k = Math.floor(now / lap), L = []; for (let n = k - 3; n <= k + 1; n++) for (const t of T.trains) { const ev = t.ev.map(([i, a, d]) => [i, a * 1e3 + n * lap, d * 1e3 + n * lap, 3]); if (ev.at(-1)[2] > now - 60e3 && ev[0][1] < now + 900e3) L.push({ id: t.id, key: `${t.id}@${n}`, to: t.to, ev }); } this.trains = L; }
  start() { if (this.on) return this.first; this.on = true; const go = async () => { if (!this.on) return; try { await this.pull(); } catch (e) { console.warn(e); } if (this.on) this.timer = setTimeout(go, document.hidden ? 15e3 : 4e3); }; return this.first = go(); }
  stop() { this.on = false; clearTimeout(this.timer); }
  /** The moment being shown: the real time, less the delay. */
  now() { return Date.now() + this.off - this.delay; }
  /** Next trains calling at stop i (0 is Walthamstow Central), soonest first. */
  next(i, now, n = 3) { return this.trains.map(t => ({ t, e: t.ev.find(e => e[0] === i) })).filter(q => q.e && q.e[2] > now).sort((a, b) => a.e[1] - b.e[1]).slice(0, n); }
}
export const NAMES = ['Walthamstow Central', 'Blackhorse Road', 'Tottenham Hale', 'Seven Sisters', 'Finsbury Park', 'Highbury & Islington', "King's Cross St. Pancras", 'Euston', 'Warren Street', 'Oxford Circus', 'Green Park', 'Victoria', 'Pimlico', 'Vauxhall', 'Stockwell', 'Brixton'];
