// The line itself: turns "so many metres along" into a place and a direction, and times into motion.
import * as THREE from 'three'; import { json } from '../net.js'; import { clamp } from './data.js';
export class Rail {
  static async load() { return new Rail(await json('./data/tube/track.json')); }
  constructor(d) { this.d = d; this.stations = d.stations; this.n = d.pts.length / 3; this.step = d.step; this.length = (this.n - 1) * d.step; }
  at(s, o = new THREE.Vector3()) { const f = clamp(s / this.step, 0, this.n - 1.0001), i = Math.floor(f), t = f - i, p = this.d.pts, k = i * 3; return o.set(p[k] + (p[k + 3] - p[k]) * t, p[k + 1] + (p[k + 4] - p[k + 1]) * t, p[k + 2] + (p[k + 5] - p[k + 2]) * t); }
  /** A frame whose -z looks along the line from s1 back to s0 (s0 < s1), with its origin at the point given. */
  frame(s0, s1, at, M4) { const a = this.at(s0, A), b = this.at(s1, B), z = Z.subVectors(a, b).normalize(), x = X.set(0, 1, 0).cross(z).normalize(), y = Y.crossVectors(z, x); return M4.makeBasis(x, y, z).setPosition(at); }
  bend(s) { const a = this.at(s - 9, A), b = this.at(s, B), c = this.at(s + 9, X), h = (p, q) => Math.atan2(q.x - p.x, -(q.z - p.z)); let d = h(b, c) - h(a, b); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return d / 9; }
}
const A = new THREE.Vector3(), B = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3();
export const FAST = 22.2, UP = 1.15, DOWN = 1.1; // m/s, m/s2: 50 mph, and what the train can do
const K = (1 / UP + 1 / DOWN) / 2;
/** Metres covered t seconds into a run of d metres that takes T seconds: get up speed, hold it, brake. A run that takes far longer than it needs to is a train held at a signal: it goes on normally, waits, and goes on again. */
export function run(d, T, t) {
  if (t <= 0) return [0, 0]; if (t >= T) return [d, 0]; const least = d / 16 + 16 * K; if (T > least * 1.45) { const h = d * .62, t1 = h / 16 + 16 * K, r = d - h, t2 = r / 15 + 15 * K, wait = T - t1 - t2; if (wait > 5) return t < t1 ? go(h, t1, t) : t < t1 + wait ? [h, 0] : (([x, v]) => [h + x, v])(go(r, t2, t - t1 - wait)); } return go(d, T, t);
}
function go(d, T, t) { const q = T * T - 4 * d * K, v = q > 0 ? (T - Math.sqrt(q)) / (2 * K) : T / (2 * K), u = v / UP, b = v / DOWN; if (t < u) return [v * t * t / 2 / u, v * t / u]; if (t < T - b) return [v * u / 2 + v * (t - u), v]; const r = T - t; return [d - v * r * r / 2 / b, v * r / b]; }
/** One real train. Follows what the server says, but as a heavy thing does: it never jumps, never goes backwards, and always stops at the mark. */
export class Motion {
  constructor() { this.x = null; this.v = 0; this.a = 0; this.gone = -1; this.went = 0; }
  /** ev: [station, arrives, leaves, seen][]; at: station -> metres along; now: the moment being shown. */
  update(ev, at, now, dt) {
    let i = ev.findIndex(e => e[2] > now && !(this.x !== null && e[0] <= this.gone)); /* a train that has left does not come back, whatever we hear later */ if (i < 0) i = ev.length - 1; const e = ev[i], goal = at(e[0]), before = ev[i - 1], start = before ? at(before[0]) : at(e[0] - 1), left = before ? Math.min(before[2], this.gone === before[0] ? this.went : 1 / 0) : e[1] - (goal - start) / 13e-3; let want, wv = 0;
    if (now >= e[1]) want = goal; else { const [d, v] = run(goal - start, (e[1] - left) / 1e3, (now - left) / 1e3); want = start + d; wv = v; }
    if (this.x === null || Math.abs(want - this.x) > 700 || dt > 3) { this.x = want; this.v = Math.min(FAST, wv); this.a = 0; }
    this.next = e[0]; if (before && this.gone !== before[0] && this.x > start + .02) { this.gone = before[0]; this.went = Math.min(before[2], now); } const room = Math.max(0, goal - this.x), cap = Math.min(FAST, Math.sqrt(2 * DOWN * room) + (room > .02 ? .04 : 0)); const aim = goal - want < 15 ? cap * .97 : clamp(wv + (want - this.x) * .16, 0, cap) /* the last metres are always braked for real, never crept */, acc = clamp((aim - this.v) / .55, this.v > cap ? -1.9 : -1.25, UP + .1), j = 1.1 * dt; this.a = this.v > cap ? Math.min(this.a, acc) : clamp(acc, this.a - j * 1.6, this.a + j); this.v = Math.max(0, this.v + this.a * dt); if (this.v === 0 && this.a < 0) this.a = 0; this.x += this.v * dt; if (this.x >= goal - .015) { this.x = goal; this.v = 0; if (this.a < 0) this.a = 0; }
    this.there = this.x === goal && now >= e[1] - 1500; this.off = want - this.x; this.leaves = e[2]; this.arrives = e[1]; this.i = i; return this;
  }
}
