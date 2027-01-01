// The way between the street and the Underground: which of the town's Tube entrances are open, walking down the steps of one, and coming up at another.
// The Tube itself (src/tube/) is only fetched once somebody comes near an open entrance. docs/UNDERGROUND.md tells the rest.
import * as THREE from 'three'; import { clamp } from './data.js'; import { address } from './live.js'; import { Metro } from './tube/metro.js';

/** The southbound Victoria line from Oxford Circus on: where the entrances stand (the map has them from OpenStreetMap), and the number of the exit where it has one. The last two stations lie beyond the game's London. */
export const LINE = [
  { name: 'Oxford Circus', exits: [[-955.4, -827.3], [-946.5, -799.7], [-974.5, -793.6], [-978.1, -823.1]] }, { name: 'Green Park', exits: [[-1004.3, 159.2]] }, { name: 'Victoria', exits: [[-930, 1242.9]] },
  { name: 'Pimlico', exits: [[-343.8, 2107.5], [-381.9, 2124.2], [-337.9, 2102.3]] }, { name: 'Vauxhall', exits: [[218.2, 2493.8], [248.4, 2419.9], [331.2, 2467]] }, { name: 'Stockwell' }, { name: 'Brixton' }];
const FETCH = 70, SOON = 26, ASK = 13, ACROSS = .75, WIDE = 1.28, FRONT = -1.95, BACK = 2.05, INSIDE = -1.55; // metres. The last five: a stairwell seen from above, its open end towards -z
const TAP = '<kbd class="tap">E</kbd> ';

export class Below {
  /** o: { renderer, canvas, scene, camera, finish, sky, bike, spill, fox, citrus (is she on one?), game, ui, props, streets, A, phone, set, mode, lift, quality, clear, peek, draw } */
  constructor(o) {
    Object.assign(this, o); this.state = ''; this.t = 0; this.dark = 0; this.vol = o.ui.saved.vol; const all = this.all = o.props.L.tube_entrance;
    this.stations = LINE.map((s, i) => ({ ...s, i, exits: (s.exits || []).map(([x, z]) => { const item = all.find(q => Math.hypot(q.x - x, q.z - z) < 4); if (!item) return null; const label = (o.props.K.tube || []).reduce((b, q) => { const d = Math.hypot(q.x - item.x, q.z - item.z); return d < b.d ? { d, t: q.name || '' } : b; }, { d: 12, t: '' }).t, [, n = '', rest = label] = /^Exit (\d+)(?:, )?(.*)$/.exec(label) || [], f = [Math.sin(item.yaw), -Math.cos(item.yaw)], street = this.streets.where(item.x, item.z, f[0], f[1]).street; return { st: i, item, x: item.x, z: item.z, yaw: item.yaw, f, n, name: rest.replace(/^Tube: */, '') || street || s.name }; }).filter(Boolean) }));
    this.open = this.stations.flatMap(s => s.exits); this.close = []; this.spill.ask = () => this.ask(); this.spill.solid = p => this.solid(p);
    const el = document.createElement('div'); el.className = 'tube off'; el.innerHTML = '<div class="stop"><b></b><span></span></div><p role="status"></p>'; this.ui.root.prepend(el); this.el = el; this.said = el.lastChild; this.metro = new Metro(this);
    let locked = false; document.addEventListener('pointerlockchange', () => { const on = document.pointerLockElement === this.canvas; if (locked && !on && this.mode() === 'under' && (this.state === 'on' || this.metro.state === 'ride')) this.A.pause(); locked = on; }); // Escape first lets go of the mouse, and the page is not told of the key
  }
  /** Where p is, seen from the top of these stairs: to the right, and back from the open end. */
  at(e, p) { const x = p.x - e.x, z = p.z - e.z, s = Math.sin(e.yaw), c = Math.cos(e.yaw); return [x * c + z * s, -(x * s - z * c)]; }
  /** Every half second or so: is an entrance near? */
  look() {
    this.metro.look(); const p = this.bike.pos; this.close = this.all.filter(q => Math.abs(q.x - p.x) < 30 && Math.abs(q.z - p.z) < 30); this.near = null; let d = 1e9; for (const e of this.open) { const r = Math.hypot(e.x - p.x, e.z - p.z); if (r < d) { d = r; this.near = e; } } this.d = d; if (this.fox.on) return;
    if (d < FETCH) this.fetch(); if (d > FETCH && this.tube && !this.state && !this.warming && this.tube.world.stations.size) this.tube.drop(); if (d < SOON && this.tube && !this.state && !this.fresh && !this.warming && (this.spill.on || this.bike.v < 3) && !this.tube.world.stations.has(this.near.st)) this.warm(this.near.st);
  }
  fetch() { return this.coming ??= import('./tube/index.js').then(({ Tube }) => Tube.load({ renderer: this.renderer, canvas: this.canvas, url: address('tube'), samples: this.phone ? 2 : 4, exits: this.stations.map(s => s.exits.length ? s.exits.map(e => ({ name: e.name, n: e.n })) : [{ name: s.name, n: '', shut: true }]) })).then(t => { t.snd.volume(this.vol); t.feed.pull().catch(() => 0); /* the sooner the server begins to watch the trains, the less it has to guess */ return this.tube = t; }).catch(e => { console.warn(e); this.coming = null; this.failed = (this.failed || 0) + 1; return null; }); }
  warm(i) { return this.warming = this.tube.warm(i).catch(e => console.warn(e)).then(() => { this.warming = null; }); }
  volume(v) { this.vol = v; this.tube?.snd.volume(v); this.metro.volume(v); }
  /** What a rider passing slowly is told: any station offers a ride (src/tube/metro.js). */
  offer(dock) { return this.metro.offer(dock); }
  /** Do the steps next to her lead down to the real trains of this station? */
  walkable(name) { return !!this.near && this.d < 40 && LINE[this.near.st].name === name; }
  /** Off the bike, to go down them on foot. */
  walk() { if (this.spill.park()) this.ui.hint(''); }
  /** The same for somebody on foot. */
  ask() { const p = this.spill.p, e = this.near; if (!e || this.citrus()) return ''; /* her Citrus waits, and the minutes cost money */ const d = Math.hypot(e.x - p.x, e.z - p.z); if (this.fresh) { if (d > 7) this.fresh = false; else return ''; } if (d < 22) return d < 4 ? `${TAP}Down the steps to the trains` : `Walk down the steps to ${LINE[e.st].name} station`; const q = this.close.find(q => Math.hypot(q.x - p.x, q.z - p.z) < 5); return q && !this.open.some(e => e.item === q) ? 'Fetch your bike and take the Tube from here' : ''; }
  /** E. True if it was meant for the Tube. */
  use() {
    if (this.metro.state) return this.metro.use(); if (this.state === 'on') { this.tube.me.use(); return true; } if (this.mode() !== 'ride' || this.fox.on || this.citrus()) return false; const s = this.spill; if (!s.on) return this.metro.use();
    if (s.on !== 'foot' || !this.near || s.near || this.fresh) return false; if (Math.hypot(this.near.x - s.p.x, this.near.z - s.p.z) > 4) return false; this.enter(this.near); return true;
  }
  /** Railings stop whoever is on foot, except at the open end of a stairwell that leads somewhere. */
  solid(p) {
    for (const q of this.close) { const e = this.citrus() ? null : this.open.find(e => e.item === q), [x, z] = this.at(q, p); if (Math.abs(x) > WIDE || z < FRONT || z > BACK) continue; if (e && Math.abs(x) < ACROSS && z < INSIDE + .6) { if (z > INSIDE) this.enter(e); continue; }
      const out = [[WIDE - x, 1, 0], [WIDE + x, -1, 0], [z - FRONT, 0, -1], [BACK - z, 0, 1]].sort((a, b) => a[0] - b[0])[0], c = Math.cos(q.yaw), s = Math.sin(q.yaw), a = out[0] * out[1], b = out[0] * out[2]; p.x += a * c - b * s; p.z += a * s + b * c; }
  }
  enter(e) { if (this.state || this.spill.on !== 'foot') return; this.state = 'in'; this.t = 0; this.e = e; this.from = e; this.spill.vel = [0, 0]; this.spill.mark.firstChild.style.display = 'none'; this.set('under'); this.ui.riding(false); this.ui.hint(''); this.fetch(); }

  /** One frame while the street is out of sight. */
  frame(raw, paint = true) {
    if (this.metro.state) return this.metro.frame(raw, paint); this.t += raw; const dt = Math.min(raw, .1), T = this.tube;
    if (this.state === 'in') { this.dim(clamp(this.t / .35, 0, 1)); if (paint) this.draw(1e-3); if (this.t < .4) return; if (!T || this.warming) { if (this.t > 1.2) this.ui.hint(this.failed ? 'The Tube could not be loaded' : 'Walking down…'); if (this.failed > 0 && !this.coming) { this.failed = 0; this.back(this.e, true); } return; } this.arrive(paint); return; }
    if (this.state === 'on' || this.state === 'out') {
      const news = T.frame(raw, paint); if (this.game.trip) this.game.trip.t += dt;
      if (this.state === 'on') { if (news === 'in') this.ui.toast('Touched in', 'The gate opens. The escalator on the left goes down.', '', 2600); else if (news === 'out') this.ui.toast('Touched out', this.trip(), '', 3200); else if (news === 'up') this.climb(); this.outside(paint); if ((this.tw = (this.tw || 0) - dt) < 0) { this.tw = .15; this.words(); } }
      if (this.state === 'out') { T.dark = clamp((this.t - this.t0) / .35, 0, 1); if (T.dark >= 1) this.back(this.up); }
    }
  }
  trip() { const T = this.tube, p = T.paid; return !p ? 'Mind how you go.' : p.i === T.me.st ? 'You are still at ' + LINE[p.i].name + '.' : `${LINE[p.i].name} to ${LINE[T.me.st].name} in ${Math.max(1, Math.round((T.t - p.t) / 60))} min.`; }
  /** Black already: the picture of the street is taken, and you stand on the stairs. */
  arrive(paint) {
    const T = this.tube, e = this.e, k = this.stations[e.st].exits.indexOf(e); this.ui.hint(''); if (paint) { this.gain(); this.view(e); for (let f = 0; f < 6; f++) this.shoot(f); this.daylight(e); } T.enter(e.st, k); this.shown = e; this.state = 'on'; this.dim(0); this.ui.root.classList.add('below'); this.ui.top.classList.remove('off'); this.el.classList.remove('off'); this.words();
    if (this.phone) this.finish.resize(64, 64, 0); if (!this.told) { this.told = true; T.feed.first.then(() => this.state === 'on' && this.ui.toast(LINE[e.st].name, this.ui.root.classList.contains('touch') ? 'Left thumb walks, right thumb looks around.' : 'W A S D to walk, the mouse to look, Shift to hurry.', T.feed.recorded ? `No live trains now: these ran on ${T.feed.recorded}.` : 'The trains are real. If you miss one, wait for the next.', 7000)); }
  }
  // ---- the street, as seen from the stairs
  /** How bright the street is shown: the sky's exposure and what the eye has got used to. */
  gain() { const F = this.finish; let g = 1.25; if (F.ao && !F.fresh) { const b = new Uint16Array(4); this.renderer.readRenderTargetPixels(F.eye[0], 0, 0, 1, 1, b); g = THREE.DataUtils.fromHalfFloat(b[0]) || 1.25; } this.eye = g; }
  view(e) { const y = this.streets.height(e.x, e.z), hero = this.bike.hero?.root, was = hero?.visible; e.item.gone = true; if (hero) hero.visible = false; this.peek(e.x, y + 1.6, e.z); this.eyeAt = [e.x, y + 1.6, e.z]; e.item.gone = false; this.props.last = null; this.hid = () => { if (hero) hero.visible = was; }; this.hid(); this.taking = { e, hero }; }
  shoot(f) {
    const r = this.renderer, { hero } = this.taking, was = hero?.visible, auto = r.shadowMap.autoUpdate, clear = r.autoClear, C = this.cube ??= new THREE.CubeCamera(.1, 5000, this.tube.street.cube); if (hero) hero.visible = false; if (C.coordinateSystem !== r.coordinateSystem) { C.coordinateSystem = r.coordinateSystem; C.updateCoordinateSystem(); }
    C.position.fromArray(this.eyeAt); C.updateMatrixWorld(true); r.shadowMap.autoUpdate = f === 0; r.autoClear = true; const t = r.getRenderTarget(); r.setRenderTarget(this.tube.street.cube, f); r.render(this.scene, C.children[f]); r.setRenderTarget(t); r.shadowMap.autoUpdate = auto; r.autoClear = clear; if (hero) hero.visible = was;
  }
  /** What falls down the stairs: the colour of the sky overhead in that picture. */
  daylight(e, later) {
    const c = this.tube.street.cube, n = c.width, T = this.tube, k = this.sky.exposure * this.lift() * this.eye, r = this.renderer, at = [[.5, .5], [.25, .3], [.7, .35], [.3, .7], [.75, .75]].map(q => q.map(v => Math.floor(v * n) - 2)), mix = L => { const day = [0, 0, 0]; for (const b of L) for (let i = 0; i < 64; i += 4) for (let j = 0; j < 3; j++) day[j] += Math.min(8, THREE.DataUtils.fromHalfFloat(b[i + j])) / 80; T.world.day = day.map(v => clamp(v * k * 1.5, .015, 2.2)); }; T.street.set(e.yaw, k);
    if (later) return Promise.all(at.map(([x, y]) => r.readRenderTargetPixelsAsync(c, x, y, 4, 4, new Uint16Array(64), 2))).then(mix).catch(() => 0); // without holding up a frame
    mix(at.map(([x, y]) => { const b = new Uint16Array(64); r.readRenderTargetPixels(c, x, y, 4, 4, b, 2); return b; }));
  }
  /** Near the top of the escalator the street over the nearest stairs is looked at afresh, one side of it every few frames. */
  outside(paint) {
    const T = this.tube, way = T.way; if (!way || !paint) return; const L = this.stations[T.me.st].exits, e = L[T.k]; if (!e) return; if (T.me.x < way.Q.XB - 9) { if (T.me.x < 12) this.shown = null; return; } if (this.shown === e) return;
    if (this.taking?.e !== e || this.side === undefined) { T.street.mesh.visible = false; for (const m of way.lids) m.visible = true; if (this.eye === undefined) this.eye = 1.25; this.view(e); this.side = 0; this.wait = 24; return; }
    if (this.wait-- > 0) { if (this.wait % 8 === 0) this.view(e); return; } if (this.wait % 3) return; this.shoot(this.side++); if (this.side === 6) { this.side = undefined; this.daylight(e, true); T.street.place(way, T.k); this.shown = e; }
  }
  // ---- coming up
  climb() { const T = this.tube, L = this.stations[T.me.st].exits; this.up = L[T.k] || this.stations[4].exits[0]; this.t0 = this.t; this.state = 'out'; if (!L.length) this.lost = LINE[T.me.st].name; }
  /** Out on the pavement at e. Your own bike is where you left it; at another station a fresh one waits at the kerb. */
  back(e, same = false) {
    const i = e.st, went = !same && i !== this.from.st; this.shut(); const d = 2.9, x = e.x + e.f[0] * d, z = e.z + e.f[1] * d, bike = went ? this.kerb(e, x, z) : null; this.quality(); this.finish.fresh = true; this.clear(); this.set('ride'); this.spill.move(x, z, e.yaw, bike); this.fresh = true; this.dark = 1; this.dim(1); this.ui.riding(true); this.look(); if (went) { this.game.trip = { from: LINE[i].name + ' station', t: 0, m: 0 }; this.ui.toast(this.lost ? 'The map ends here' : LINE[i].name, this.lost ? `${this.lost} is beyond this London, so you come up at ${LINE[i].name}.` : 'You left your bike behind. A fresh one is waiting at the kerb.', '', 6000); } this.lost = ''; this.canvas.focus();
  }
  /** A place at the kerb for a fresh bike: near the steps but not in their way, and with room ahead to ride off. */
  kerb(e, x, z) {
    const S = this.streets, g = S.nearest(x, z, 90, 6), clear = (q, yaw, far) => { for (let d = 0; d <= far; d += .6) { const o = { x: q.x + Math.sin(yaw) * d, z: q.z - Math.cos(yaw) * d }; if (S.resolve(o, .4) || S.bumpPosts(o, .4)) return false; } return true; }; if (!g) return { x: x + e.f[0] * 3, z: z + e.f[1] * 3, yaw: e.yaw };
    const w = S.w[g.e] / 2 + .45, l = Math.hypot(x - g.x, z - g.z) || 1, nx = (x - g.x) / l * w, nz = (z - g.z) / l * w, yaw = Math.atan2(g.dx, -g.dz); let any = null; for (const far of [9, 4]) for (const s of [0, 2.5, -2.5, 5, -5, 8, -8, 12, -12, 17, -17]) { const q = { x: g.x + nx + g.dx * s, z: g.z + nz + g.dz * s }; if (Math.hypot(q.x - x, q.z - z) < 3 || Math.hypot(q.x - e.x, q.z - e.z) < 4) continue; any ??= { ...q, yaw }; for (const y of S.one[g.e] ? [yaw] : [yaw, yaw + Math.PI]) if (clear(q, y, far)) return { ...q, yaw: y }; } return any || { x: g.x, z: g.z, yaw };
  }
  /** Leaves the Tube at once. alone: somebody else already sees to where the rider goes next. */
  quit(alone = false) { if (this.metro.state) return this.metro.shut(); if (!this.state) return; const e = this.state === 'in' ? this.e : this.stations[this.tube.me.mode === 'st' ? this.tube.me.st : clamp(this.tube.world.near, 0, 4)]?.exits[0] || this.stations[4].exits[0]; if (alone) { this.shut(); this.quality(); this.dim(0); this.set('ride'); } else { this.back(e); this.dark = 0; this.dim(0); } }
  shut() { if (this.state === 'on' || this.state === 'out') this.tube.leave(); this.state = ''; this.side = undefined; this.taking = this.shown = null; this.ui.root.classList.remove('below'); this.el.classList.add('off'); this.ui.hint(''); }
  hold(yes) { if (this.metro.state) return this.metro.hold(yes); this.tube?.hold(yes); this.el.classList.toggle('off', yes); this.ui.top.classList.toggle('off', yes); }
  dim(v) { this.finish.mOut.uniforms.fade.value = v; }
  /** The street comes back out of the dark. */
  fadeIn(dt) { if (this.dark > 0) { this.dark = Math.max(0, this.dark - dt / .6); this.dim(this.dark); } }
  words() { const q = this.tube.text, [a, b] = this.el.firstChild.children, put = (n, s) => { if (n.last !== s) { n.last = s; n.textContent = s; } }; put(a, q.a); put(b, q.b); put(this.said, q.say); this.said.classList.toggle('on', !!q.say); this.ui.hint(q.act ? TAP + q.act : ''); }
}
