// Writes down a ride made with a trainer or a power meter, one point a second, and gives it as a FIT file.
import { place } from './data.js'; import { encodeFit } from './fit.js';
const NOW = 'london-bike-ride', LAST = 'london-bike-last-ride', TAB = 'london-bike-ride-tab', STALE = 6 * 3600; // s: after such a break it is another ride
const end = p => p.at(-1)?.[0] ?? 0, load = k => { try { const p = JSON.parse(localStorage.getItem(k)); return Array.isArray(p) ? p : []; } catch { return []; } }, round = (v, k) => Math.round(v * k) / k;

export class Record {
  /** points: [Unix time (s), x, z, metres, m/s, watts, rpm or null, heart rate or null] */
  constructor() { this.now = () => Math.floor(Date.now() / 1000); this.id = Math.random().toString(36).slice(2); this.last = load(LAST); this.kept = 0; this.take(load(NOW)); if (this.points.length && this.now() - end(this.points) > STALE) this.finish();
    addEventListener('pagehide', () => this.leave()); addEventListener('visibilitychange', () => { if (document.hidden) this.leave(); });
    addEventListener('storage', e => { if (e.key === LAST) this.last = load(LAST); if (e.key === NOW) { const p = load(NOW); if (!e.newValue && this.fresh) this.finish(); /* with the seconds not saved yet */ else if (!e.newValue || end(p) > end(this.points)) this.take(p); } }); // another tab has saved or finished the ride
  }
  get seconds() { return this.points.length; }
  /** Each step. Starts at the first turn of the pedals and waits while the bike stands still. */
  add(dt, p, v, watts, rpm, bpm) {
    if (!(watts > 0) && (!this.points.length || v < .3)) return; v = Math.max(0, v); this.metres += v * dt; this.work += watts * dt; this.time += dt; const t = this.now(); if (t <= end(this.points) || !this.turn(t)) return;
    this.points.push([t, round(p.x, 10), round(p.z, 10), round(this.metres, 10), round(v, 100), Math.round(this.work / this.time), rpm === undefined ? null : Math.round(rpm), bpm]); this.fresh = true; this.work = this.time = 0; if (t - this.kept >= 15) { this.kept = t; this.save(); }
    clearTimeout(this.rest); this.rest = setTimeout(() => this.save(), 2000);
  }
  /** One rider, one ride: only one tab writes at a time. Another one goes on with the same ride once the first has been still for 5 s, hidden or closed. */
  turn(t) {
    const [id, at] = load(TAB), mine = id === this.id; if (!mine) { const p = load(NOW); this.take(end(p) > end(this.points) ? p : this.points); if (Math.abs(t - at) < 5) return false; }
    try { localStorage.setItem(TAB, JSON.stringify([this.id, t])); } catch {} return mine; // the step after this one writes the first point
  }
  take(points) { this.points = points; this.metres = points.at(-1)?.[3] ?? 0; this.work = this.time = 0; this.fresh = false; }
  leave() { this.save(); if (load(TAB)[0] === this.id) localStorage.removeItem(TAB); }
  /** Only what this tab has added: another tab may have saved a longer ride since. */
  save() { if (!this.fresh) return; this.fresh = false; this.put(NOW, this.points); }
  put(k, p) { try { localStorage.setItem(k, JSON.stringify(p)); } catch (e) { console.warn('record: the ride is not saved,', e.message); } }
  /** The next pedal stroke starts another ride. This one is kept as the last. */
  finish() { try { localStorage.removeItem(NOW); } catch {} if (this.points.length > 1) { this.last = this.points; this.put(LAST, this.last); } this.take([]); }
  fit(points) { return encodeFit(points.map(([time, x, z, distance, speed, power, cadence, heart]) => { const [lat, lon] = place(x, z); return { time, lat, lon, distance, speed, power, cadence, heart }; })); }
  /** Hands the file to the browser, as a download. */
  download(points) { const d = new Date(points[0][0] * 1000), two = n => String(n).padStart(2, '0'), a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([this.fit(points)], { type: 'application/octet-stream' })); a.download = `boris-bikes-${[d.getFullYear(), d.getMonth() + 1, d.getDate(), d.getHours(), d.getMinutes()].map(two).join('-')}.fit`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10000); }
}
