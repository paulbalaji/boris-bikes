// The Tube from the street: near a station you are asked whether you want it, choose where to go, ride there (ride.js) and come up at the kerb on a fresh bike. src/below.js holds this and passes on to it what the game asks. docs/TUBE.md
import * as THREE from 'three'; import { clamp, U } from '../data.js'; import { OPEN, STOPS, COLOUR, nameOf, count } from './net.js'; import { Picker } from './picker.js';
const TAP = '<kbd class="tap">E</kbd> ', ASK = 16, SLOW = 6, BESIDE = 6, SIGN = 240, LOST = 45; // m, m/s, m (so near does the Tube come before a dock), m, seconds
export class Metro {
  /** b: Below, which knows the game (see main.js). */
  constructor(b) {
    this.b = b; this.state = ''; this.t = 0; this.near = null; this.d = 1e9; this.left = null; this.signs = new Map(); this.doors = new Map(); this.seen = 0; const root = b.ui.root;
    this.picker = new Picker({ root, go: id => this.go(id), walk: () => { this.shut(); b.walk(); }, close: () => this.shut(), live: () => b.mode() === 'under' });
    const el = this.el = document.createElement('div'); el.className = 'tube tuberide off'; el.innerHTML = '<div class="stop"><b></b><span></span><ol></ol></div><p role="status"></p>'; root.prepend(el); [this.name, this.sub, this.dots] = el.firstChild.children; this.said = el.lastChild;
  }
  // ---- near a station
  /** The ways in of every stop: the map's entrances, each to the nearest stop, and our own sign where the map has none. */
  survey() { const E = this.b.props.L.tube_entrance; if (E.length === this.seen) return; this.seen = E.length; for (const s of OPEN) this.doors.set(s.id, []); for (const e of E) { let q = null, d = 230; for (const s of OPEN) { const r = Math.hypot(s.x - e.x, s.z - e.z); if (r < d) { d = r; q = s; } } if (q) this.doors.get(q.id).push({ x: e.x, z: e.z, item: e }); } }
  /** Can it be reached from the road? An entrance in the middle of a square or a park is no use to a cyclist. */
  kerbside(e) { return e.road ??= !!this.b.streets.nearest(e.x, e.z, ASK - 4, 6); }
  /** Where to ask at stop s. Empty as long as its piece of the map is not there. */
  ways(s) { this.survey(); const D = this.doors.get(s.id); if (!D.some(e => Math.hypot(e.x - s.x, e.z - s.z) < 130 && this.kerbside(e))) { const g = this.signs.get(s.id) || this.sign(s); if (g) return [...D, g]; } return D; }
  /** Beside the pavement of the nearest street: out of the road, and not in a wall. */
  sign(s) {
    const S = this.b.streets, o = this.b.pieces?.()?.at(s.x, s.z); if (o && o.state !== 'here') return null; const g = S.nearest(s.x, s.z, 130, 5) || S.nearest(s.x, s.z, 130, 6); if (!g) return null; const docks = this.b.props.docks.filter(d => Math.hypot(d.x - s.x, d.z - s.z) < 220).flatMap(d => d.slots); let best = null, bd = 1e9;
    for (const k of [0, 4, -4, 8, -8, 13, -13, 19, -19, 26, -26]) { const q = S.nearest(g.x + g.dx * k, g.z + g.dz * k, 4, 6), w = q && S.w[q.e]; if (q) for (const m of [1, -1]) for (const out of [.9, 1.5, .5]) {
      const x = q.x - q.dz * m * (w / 2 + out), z = q.z + q.dx * m * (w / 2 + out), r = S.nearest(x, z, 30, 6); if (S.resolve({ x, z }, .5) || S.bumpPosts({ x, z }, .5) || r && r.d < S.w[r.e] / 2 + .3) continue;
      const h = S.one[q.e] ? 1 : -m, lane = S.one[q.e] ? 0 : w / 4 + .6, open = this.free(q.x + q.dz * h * lane, q.z - q.dx * h * lane, Math.atan2(q.dx * h, -q.dz * h), 10), d = Math.hypot(x - s.x, z - s.z) + out + (open ? 0 : 60) + (docks.some(q => Math.hypot(q.p.x - x, q.p.z - z) < 19) ? 40 : 0); if (d < bd) { bd = d; best = { x, z, yaw: Math.atan2(q.dx, -q.dz), sign: true }; } // where a bike can stand and ride off, and not at a dock, which also wants the E key
    } }
    if (best) this.signs.set(s.id, best); return best;
  }
  /** Is there room for a bike from here on, and so many metres ahead? The stairs count too: some of their railings stand in the road. */
  free(x, z, yaw, far) { const { streets: S, all } = this.b; for (let d = 0; d <= far; d += .5) { const o = { x: x + Math.sin(yaw) * d, z: z - Math.cos(yaw) * d }; if (S.resolve({ ...o }, .45) || S.bumpPosts({ ...o }, .45) || all.some(e => { const [a, b] = this.b.at(e, o); return Math.abs(a) < 2.1 && Math.abs(b) < 2.9; })) return false; } return true; }
  /** A post with a lit box: our own drawing, no TfL sign. Only those near by are there at all. */
  post(s, g) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 512; const q = c.getContext('2d'); q.fillStyle = '#10307a'; q.fillRect(0, 0, 256, 512); q.fillStyle = '#fff'; q.beginPath(); q.roundRect(68, 46, 120, 150, 26); q.fill(); q.fillStyle = '#10307a'; q.beginPath(); q.roundRect(84, 66, 88, 58, 10); q.fill(); for (const x of [96, 160]) { q.beginPath(); q.arc(x, 160, 11, 0, 7); q.fill(); } q.strokeStyle = '#fff'; q.lineWidth = 10; q.beginPath(); q.moveTo(92, 206); q.lineTo(70, 236); q.moveTo(164, 206); q.lineTo(186, 236); q.stroke();
    q.fillStyle = '#fff'; q.textAlign = 'center'; q.textBaseline = 'middle'; const words = s.name.split(' '), rows = []; for (const w of words) { if (rows.length && (rows.at(-1) + ' ' + w).length <= 11) rows[rows.length - 1] += ' ' + w; else rows.push(w); } let px = 46; do q.font = `700 ${--px}px Cabin, Gill Sans, sans-serif`; while (rows.some(r => q.measureText(r).width > 226)); rows.forEach((r, i) => q.fillText(r, 128, 300 + (i - (rows.length - 1) / 2) * px * 1.1)); s.lines.forEach((l, i) => { const w = 216 / s.lines.length; q.fillStyle = '#fff'; q.fillRect(18 + i * w, 424, w - 4, 34); q.fillStyle = COLOUR[l]; q.fillRect(21 + i * w, 427, w - 10, 28); });
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const face = new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: 0, roughness: .4 }), dark = this.dark ??= new THREE.MeshStandardMaterial({ color: 0x1b1e24, roughness: .5, metalness: .4 }), G = new THREE.Group(), pole = new THREE.Mesh(this.gp ??= new THREE.CylinderGeometry(.055, .07, 2.5, 10), dark), box = new THREE.Mesh(this.gb ??= new THREE.BoxGeometry(.78, 1.56, .2), [dark, dark, dark, dark, face, face]); pole.position.y = 1.25; box.position.y = 3.2; pole.castShadow = box.castShadow = true; G.add(pole, box); G.position.set(g.x, this.b.streets.height(g.x, g.z), g.z); G.rotation.y = -g.yaw; g.face = face; this.b.scene.add(G); return G;
  }
  look() {
    const { x, z } = this.b.bike.pos; this.near = null; this.d = 1e9; for (const s of OPEN) { const far = Math.hypot(s.x - x, s.z - z); if (far > SIGN + 60) { const g = this.signs.get(s.id); if (g?.mesh) { this.b.scene.remove(g.mesh); g.face.map.dispose(); g.face.dispose(); g.mesh = null; } continue; } for (const e of this.ways(s)) { const r = Math.hypot(e.x - x, e.z - z); if (e.sign && !e.mesh && r < SIGN) e.mesh = this.post(s, e); if (e.face) e.face.emissiveIntensity = .12 + .8 * U.uNight.value; if (r < this.d) { this.d = r; this.near = s; } } } if (this.left && (this.near !== this.left || this.d > ASK + 12)) this.left = null; // she has just come up here
  }
  /** What a rider passing slowly is told. dock: the docking station that is near as well; it comes first, unless she stands right beside the way down and that is nearer. */
  offer(dock) { const { b, near } = this; if (!near || this.state || b.fox.on || b.spill.on || this.d > ASK || this.left || Math.abs(b.bike.v) > SLOW || dock && (this.d > BESIDE || dock.slots.some(q => Math.hypot(q.p.x - b.bike.pos.x, q.p.z - b.bike.pos.z) < this.d))) return ''; if (b.game.job) return Math.abs(b.bike.v) < 2.5 ? 'No Tube in the middle of a job' : ''; return `${TAP}Take the Tube from ${near.name.replace(/[<&]/g, q => q === '&' ? '&amp;' : '')}`; }
  /** E. True if it was meant for the Tube. */
  use() { if (this.state === 'pick') { this.picker.leave(); return true; } if (this.state === 'ride') { this.skip = true; return true; } if (this.state) return true; const b = this.b; if (b.mode() !== 'ride' || !b.ui.h0?.startsWith(TAP + 'Take the Tube') || !this.near) return false; /* E does what the screen says */ this.open(this.near); return true; }
  // ---- where to
  open(s) { const b = this.b; this.from = s; this.state = 'pick'; this.t = 0; this.since = 9; b.bike.v = 0; b.release(); b.set('under'); b.ui.hint(''); b.ui.toastEl.classList.add('off'); b.ui.riding(false); this.picker.open(s, b.walkable(s.name)); this.load(); }
  load() { return this.coming ??= import('./ride.js').then(({ Ride }) => Ride.load({ renderer: this.b.renderer, canvas: this.b.canvas, volume: this.b.vol })).then(r => this.ride = r).catch(e => { console.warn(e); this.coming = null; this.broke = true; return null; }); }
  volume(v) { this.ride?.snd.volume(v); }
  /** Back on the street as if nothing had happened: her own bike, in the same place. */
  shut() { if (!this.state) return; const b = this.b, was = this.state; this.state = ''; this.picker.hide(); this.el.classList.add('off'); b.ui.root.classList.remove('below'); b.ui.hint(''); if (was === 'ride') { this.ride.leave(); b.quality(); b.finish.fresh = true; } b.dim(0); b.set('ride'); b.ui.riding(true); b.canvas.focus(); }
  go(id) { const b = this.b, w = this.picker.ways.get(id); if (this.state !== 'pick' || !w) return; this.way = w; this.to = STOPS.get(id); this.legs = w.legs; this.legs.forEach((g, i) => { g.next = this.legs[i + 1]?.line; }); this.i = 0; this.state = 'down'; this.t = 0; this.skip = false; this.broke = false; this.picker.hide(); b.ui.root.classList.add('below'); b.canvas.focus(); const P = b.pieces?.(), p = P?.at(this.to.x, this.to.z); this.piece = p && p.state !== 'here' ? p : null; if (this.piece) P.load(p); this.set = this.load().then(r => r?.ready(this.legs[0])).catch(e => { console.warn(e); this.broke = true; }).then(() => { this.set = null; }); }
  /** Is the street at the other end there to come up to? */
  get there() { return !this.piece || this.piece.state === 'here'; }
  /** One frame while the street stands still. */
  frame(raw, paint) {
    const b = this.b; if (b.mode() === 'under') this.t += raw; if (this.state === 'pick') { if (paint && (this.since += raw) > .25) { this.since = 0; b.draw(1e-3); } else b.company(raw); return; }
    if (this.state === 'down') { b.dim(clamp(this.t / .35, 0, 1)); if (paint) b.draw(1e-3); else b.company(raw); if (this.t < .4) return; if (this.broke) return this.fail('The Tube could not be loaded'); if (this.set) { if (this.t > 1) b.ui.hint('Down the escalator…'); return; } b.ui.hint(''); if (b.phone && paint) b.finish.resize(64, 64, 0); this.state = 'ride'; this.t = 0; this.el.classList.remove('off'); b.ui.top.classList.remove('off'); this.ride.volume?.(b.vol); this.ride.start(); this.board(); return; }
    // on the train
    const R = this.ride, last = this.i === this.legs.length - 1; b.company(raw); if (this.piece?.state === 'lost') return this.fail(`No trains to ${this.to.name} just now`); if (last && this.piece && R.t > LOST) { this.piece.hurry = true; if (R.t > LOST * 3) return this.fail(`No trains to ${this.to.name} just now`); }
    if (this.skip && R.phase !== 'doors' && (last ? this.there : true)) this.out ??= 0; if (this.out === undefined && R.frame(raw, paint, !last || this.there)) this.out = 0; else if (this.out !== undefined) { this.out += raw; R.dark = clamp(this.out / .3, 0, 1); R.held = true; R.frame(raw, paint); R.held = false; if (this.out > .32) { this.out = undefined; R.dark = 0; this.skip = false; if (last) return this.up(); this.i++; R.leg(this.legs[this.i]); R.snd.warn(1); this.board(); } } this.words();
  }
  hold(yes) { this.held = yes; if (this.state === 'ride') { this.ride.hold(yes); this.el.classList.toggle('off', yes); this.b.ui.top.classList.toggle('off', yes); this.b.ui.hint(''); } else if (this.state === 'pick') this.picker.box.classList.toggle('off', yes); }
  fail(s) { this.shut(); this.b.ui.toast(s, `You are still at ${this.from.name}.`, '', 5000); }
  board() { const g = this.legs[this.i], many = g.stops.length > 9; this.dots.replaceChildren(...g.stops.map((s, i) => { const li = document.createElement('li'); if (many && i % 2 && i < g.stops.length - 1) li.className = 'few'; li.title = s.name; return li; })); this.dots.style.color = COLOUR[g.line]; }
  words() {
    const R = this.ride, g = this.legs[this.i], end = g.stops.at(-1).name, n = g.stops.length - 1, k = Math.min(n, Math.floor(R.part * n + .02)), put = (e, s) => { if (e.last !== s) { e.last = s; e.textContent = s; } }, held = R.phase === 'cruise' && R.over > 1.5; [...this.dots.children].forEach((li, i) => li.classList.toggle('on', i <= k));
    put(this.name, R.phase === 'open' ? end : `Next: ${end}`); put(this.sub, held ? 'Held at a red signal. We will be on the move shortly.' : `${nameOf(g.line)} to ${g.to}${k > 0 && k < n ? `. Passing ${g.stops[k].name}` : g.next ? `. Change at ${end}` : this.i === this.legs.length - 1 && end !== this.to.name ? `. Walk through to ${this.to.name}` : `, ${count(n, 'stop')}`}`); const l = R.line; if (l) put(this.said, l); this.said.classList.toggle('on', !!l); this.b.ui.hint(R.phase === 'doors' || this.out !== undefined || held && !this.there ? '' : `${TAP}${g.next ? 'Skip to the change' : `Skip to ${end}`}`);
  }
  // ---- coming up
  up() {
    const b = this.b, s = this.to; this.state = ''; this.el.classList.add('off'); b.ui.root.classList.remove('below'); b.ui.hint(''); this.ride.leave(); b.quality(); b.finish.fresh = true; if (!this.berth(s)) { b.set('ride'); b.ui.riding(true); b.dim(0); b.ui.toast('That way out is closed', `You are back at ${this.from.name}.`, ''); return; }
    b.set('ride'); b.ui.riding(true); b.dark = 1.25; b.dim(1); b.game.trip = { from: `${s.name} station`, t: 0, m: 0 }; this.look(); this.left = s; b.ui.toast(s.name, 'You left your bike behind. A fresh one was waiting at the kerb.', `${count(this.way.stops, 'stop')} by Tube`, 5000); b.canvas.focus();
  }
  /** Puts her on a fresh bike in the road by stop s: clear of walls and posts, with room to ride off, on the station's side of the street if that can be. */
  berth(s) {
    const b = this.b, S = b.streets, B = b.bike, D = this.ways(s).filter(e => e.sign || this.kerbside(e)).sort((p, q) => Math.hypot(p.x - s.x, p.z - s.z) - Math.hypot(q.x - s.x, q.z - s.z)), was = [B.pos.x, B.pos.z, B.yaw], tried = new Set();
    for (const [rank, far, off] of [[5, 14, 13], [6, 10, 13], [6, 6, 8], [5, 14, 30], [6, 4, 30]]) for (const e of [...D, s]) { const g = S.nearest(e.x, e.z, 140, rank); if (!g) continue; for (const k of [0, 4, -4, 8, -8, 13, -13, 20, -20, 30, -30]) { if (Math.abs(k) > off) continue; const q = S.nearest(g.x + g.dx * k, g.z + g.dz * k, 4, rank), id = q && `${q.e}:${Math.round(q.s)}:${far}`; if (!q || tried.has(id)) continue; tried.add(id); const side = (e.x - q.x) * -q.dz + (e.z - q.z) * q.dx < 0 ? 1 : -1; /* she rides on the left, so the station is on her left */ for (const m of S.one[q.e] ? [1] : [side, -side]) { b.put(q, Math.atan2(q.dx * m, -q.dz * m) * 180 / Math.PI); if (this.free(B.pos.x, B.pos.z, B.yaw, far) && !(b.others?.() || []).some(r => !r.gone && Math.hypot(r.x - B.pos.x, r.z - B.pos.z) < 3)) return true; /* not inside somebody who came up a moment ago */ } } }
    B.place(...was); return false;
  }
}
