// A short ride on any line: in through the doors, one stretch of tunnel, and the stop you asked for. The carriage, the platforms, the people and the light are those of the real Victoria line down here (index.js); the train is not a real one, and the tunnel between two stops is as long as the ride needs it to be.
import * as THREE from 'three'; import { Rail } from './rail.js'; import { World, FIRST } from './world.js'; import { Station } from './station.js'; import { Train, dress, MIRROR } from './train.js'; import { Tunnel } from './tunnel.js'; import { T as LIGHT } from './light.js'; import { LOOKS, WIDE, SHIFT, widePoint } from './looks.js'; import { Lift, CALM } from './lift.js'; import { U } from '../data.js'; import { Post } from './post.js'; import { Folk } from './folk.js'; import { Player } from './player.js'; import { Sound } from './sound.js'; import { PLACES, announce } from './place.js'; import { NAMES } from './live.js'; import { M, carAt, clamp, damp, hash } from './data.js'; import { COLOUR, nameOf, runOf } from './net.js'; import { LINES } from './net-data.js';
const A = 448, B = 960, LONG = 1424, FAST = 16, PULL = 2.1, RUNUP = FAST * FAST / 2 / PULL, SAME = 64; // metres and m/s; the real train pulls 1.3 m/s², which would take twice as long. The two stops, and how far apart two pieces of tunnel are that look alike
const NOTE = 1.5, SHUT = NOTE + 1.95, DOORS = SHUT + 1.9, HALT = .8, OUT = 4, SOON = 2.2, CAR = 3, // seconds: from 'stand clear' to the note, the doors and the start; from the stop to the doors, what is left to get off, and the speed in m/s at which the name of the stop is called
  SHORT = { 'hammersmith-city': 'hammersmith', 'waterloo-city': 'waterloo' }, INSIDE = /lining|rubber|cream|floor|seat|plain|gloss|blue|metal|glow|map|ad$|note$|num|lamp|led|mask|dark/, small = matchMedia('(pointer: coarse)').matches;
const track = () => { const pts = []; for (let s = 0; s <= LONG; s += 2) pts.push(0, 0, -s); return new Rail({ stations: [{ id: 'a', name: '', s: A, depth: 20 }, { id: 'b', name: '', s: B, depth: 20 }], step: 2, pts }); };
/** Seconds of full speed between two stops n stations apart: longer for a longer way, but nobody wants to sit there for ever. The tunnel fits after .4 s, and again every 4 s (SAME). */
export const cruise = n => n > 3 ? 4.2 : .3;
class Line extends World {
  wayOf(i) { return this.station(i); }
  /** Station i with the dress of the line that is being ridden. */
  station(i) { let q = this.stations.get(i); if (!q) { q = new Station(this.sts[i], i, this.look.names, 0, this.look.at[i]); q.group.matrix.copy(this.frames[i]); this.stations.set(i, q); this.root.add(q.group); } return q; }
  /** The right train, tunnel and platforms for a line: small and deep, or wide and just under the street. No line: as it was. */
  fit(line) {
    const big = !!LOOKS[line]?.wide; if (big !== !!this.big) { this.big = big; for (const m of this.pool) { this.root.remove(m.group); m.owner = null; } this.root.remove(this.tunnel.group); const old = [this.pool, this.tunnel]; if (!this.other) { const t = new Tunnel(this.rail, true); t.gaps(this.ends); this.other = [[new Train(this.names, true)], t]; } [this.pool, this.tunnel] = this.other; this.other = old; this.root.add(this.tunnel.group); }
    this.frames = this.sts.map(s => { const m = this.rail.frame(s.s - 120, s.s - 10, this.rail.at(s.s).clone(), new THREE.Matrix4()); return big ? m.multiply(new THREE.Matrix4().makeTranslation(SHIFT, 0, 0)) : m; }); /* the platform keeps clear of the wider side */ LIGHT.tFat.value = big ? WIDE : 1; LIGHT.tCove.value.set(...(big ? widePoint(.75, 2.55) : [.75, 2.55])); this.sky(0);
  }
  /** Daylight down the shafts of the shallow tunnel. k: how light it is up there. */
  sky(k) { LIGHT.tSky.value.set(.86, .95, 1.08).multiplyScalar(this.big ? k * 13 : 0); }
  clear() { for (const [i, q] of this.stations) { this.root.remove(q.group); q.dispose(); this.stations.delete(i); } }
}
/** What the walls of a stop look like: its own on the Victoria line, else drawn by lot, the same every time. */
function place(s) { const k = NAMES.indexOf(s.name) - FIRST; if (k >= 0) return { place: { ...PLACES[k], platform: '' }, art: k }; const h = n => hash(+s.id.replace(/\D/g, '') + s.name.length * 31 + s.name.charCodeAt(0) + s.name.charCodeAt(2) * 7, n), pick = (n, L) => L[Math.floor(h(n) * L.length)]; return { place: { platform: '', frieze: pick(1, ['light', 'dark']), tile: pick(2, [0xdedfd9, 0xe2e3de, 0xc4c8c7, 0xe0d9c4, 0xcfd8d6]), farTile: h(3) < .5, far: pick(4, [0x8b8f86, 0xcfd3d2, 0xb7bcbe, 0x5a6063]), trough: pick(5, [0x202227, 0x1c4176, 0x1f4a3a, 0x4a1f24]), tactile: pick(6, ['grey', 'buff']) }, art: s.lines.length > 2 ? 0 : 3 }; }
let folk = null;
export class Ride {
  static async load({ renderer, canvas, volume = 1 }) { folk ??= await Folk.load(); return new Ride(renderer, canvas, volume); }
  constructor(r, canvas, volume) { this.r = r; this.samples = small ? 2 : 4; this.world = new Line(track(), { names: NAMES, trains: [] }, []); this.world.folk = folk; this.world.scene.add(folk.crowd); folk.ids = ['a', 'b']; this.me = new Player(canvas); this.cam = new THREE.PerspectiveCamera(66, 1, .05, 420); this.snd = new Sound(); this.snd.volume(volume); this.shake = new THREE.Matrix4(); this.on = false; this.scale = 1; this.slow = 1 / 60; this.ledT = 0; }
  /** Sets the scene for one leg, { line, stops, to }: two platforms and a train between them. */
  leg(g, first = true) {
    const w = this.world, run = runOf(g), names = run.stops.map(s => s.name), changes = run.stops.map(s => s.lines.filter(l => l !== g.line).map(l => SHORT[l] || l)), ends = [g.stops[0], g.stops.at(-1)], L = { line: g.line, name: LINES[g.line].name, colour: COLOUR[g.line], towards: g.to, changes }; w.clear(); w.fit(g.line);
    w.look = { names, at: ends.map(s => ({ ...L, ...place(s), here: s.lines.filter(l => l !== g.line).map(l => SHORT[l] || l) })) }; ends.forEach((s, i) => { w.sts[i].name = s.name; }); dress(names, L); this.g = g; this.t = 0; this.far = cruise(g.next ? 1 : g.stops.length - 1); this.out = g.next ? 3 : OUT; this.phase = 'doors'; this.rolled = 0; this.said = ''; this.end = ends[1]; this.snd.ahead(...Object.values(this.lines = announce(g.line, ends[1], g.to, LINES))); this.wait = first ? clamp(this.lines.hello.length * .07 + .25, 2.6, 4.4) : 0;
    const n = 200 + Math.floor(Math.random() * 90), tr = this.tr = { key: 'mine' + n + Math.random(), t: { id: String(n), to: g.to, ev: [] }, m: { next: FIRST }, x: A, v: 0, v0: 0, acc: 0, at: 0, door: 1, want: 1, opened: first ? 1 : 0, shut: 1e3, ends: -1 }; w.trains.clear(); w.trains.set(tr.key, tr); folk.st = -1; folk.live = null;
    const me = this.me; me.put(0); me.mode = 'tr'; me.tr = me.train = tr; me.car = CAR; me.x = -.42; me.z = 1.02; me.yaw = w.big ? .66 : 1.12; /* on the wide trains the way through to the other cars is in sight */ me.pitch = innerWidth < innerHeight ? -.42 : -.17; me.slot = -1; this.fade = 0; this.was = null;
  }
  /** Builds and compiles all that the first look needs, before it is wanted. */
  async ready(g) { this.leg(g); this.lift?.dispose(); this.lift = CALM.matches ? null : this.way(-1, g); const w = this.world, post = this.post ??= new Post(this.r); w.station(0); w.station(1); w.draw(this.me, A - 66, null); for (let i = 0; i < 14; i++) w.tunnel.update(A - 66, 0); if (!post.main) post.size(64, 64, 1, this.samples); const was = this.r.getRenderTarget(); this.r.setRenderTarget(post.main); const p = [this.r.compileAsync(w.scene, this.cam), this.lift && this.r.compileAsync(this.lift.scene, this.cam)]; this.r.setRenderTarget(was); await Promise.all(p); }
  /** The escalator down to a leg, or up from it. */
  way(dir, g) { const s = dir < 0 ? g.stops[0] : g.stops.at(-1); return new Lift(dir, s, { name: LINES[g.line].name, colour: COLOUR[g.line], towards: g.to, place: place(s).place }, !!LOOKS[g.line]?.wide, 1 - U.uNight.value); }
  /** On the escalator, one frame. up: the way out. Returns true when she is at the end of it. */
  steps(raw, paint, up, skip) {
    if (up && this.lift?.dir !== 1) this.lift = CALM.matches ? null : this.way(1, this.g); const l = this.lift, { me, cam, snd } = this; if (!l) return true; const had = this.had ??= up ? null : { mode: me.mode, tr: me.tr, train: me.tr, x: me.x, z: me.z, yaw: me.yaw, pitch: me.pitch, slot: -1 }; if (!l.on) l.begin(me, folk); if (skip) l.skip();
    const end = l.step(this.held ? 0 : clamp(raw, 0, .1), me, folk); if (!this.held) { snd.tick({ v: 0, a: 0, near: 0, inside: false, people: .5, coming: 0, climb: 1 }); if (me.foot) snd.foot(true); } me.foot = 0; if (paint && !end) { this.fit(); l.light(); const T = performance.now() / 1e3; me.eye(cam, T, null); cam.updateMatrixWorld(); folk.draw(l.world, me, cam.position, raw); this.r.info.reset(); this.post.render(l.scene, cam, T, l.fade); }
    if (end) { this.world.scene.add(folk.crowd); folk.st = -1; folk.flow = []; folk.wait = []; if (had) Object.assign(me, had); this.had = null; me.way = null; me.bob = 0; me.keys = {}; l.dispose(); this.lift = null; } return end;
  }
  /** The picture as large as the window. */
  fit() { const w = innerWidth, h = innerHeight, pr = this.r.getPixelRatio() * this.scale, cam = this.cam; if (this.w !== w || this.h !== h || this.pr !== pr) { this.post.size(w, h, pr, this.samples); this.w = w; this.h = h; this.pr = pr; cam.aspect = w / h; cam.fov = w < h ? 72 : 66; cam.updateProjectionMatrix(); } }
  start() { this.on = this.me.on = true; this.me.keys = {}; this.snd.start(); }
  hold(yes) { this.held = yes; this.me.on = !yes; this.me.keys = {}; this.me.stick = [0, 0]; if (yes) { this.quiet(); if (document.pointerLockElement) document.exitPointerLock(); } }
  quiet() { this.snd.hush(); if (this.snd.c) this.snd.tick({ v: 0, a: 0, near: 0, inside: false, people: 0, coming: 0, off: true }); }
  /** Everything heavy is given back. */
  leave() { this.on = this.me.on = false; this.held = false; if (document.pointerLockElement) document.exitPointerLock(); this.quiet(); setTimeout(() => { if (!this.on) this.snd.c?.suspend(); }, 700); if (this.lift) { this.world.scene.add(folk.crowd); this.lift.dispose(); this.lift = null; } this.had = null; folk.st = -1; folk.flow = []; this.me.way = null; this.world.clear(); this.world.trains.clear(); this.world.fit(); dress(); this.post?.drop(); this.post = null; this.w = 0; }
  /** How much of this leg is done, 0 to 1. */
  get part() { const W = this.wait + DOORS, T = W + 2 * FAST / PULL + this.far; return clamp((this.phase === 'open' ? T : this.phase === 'brake' ? Math.max(W + FAST / PULL + this.far, this.t - this.over) : Math.min(this.t, W + FAST / PULL + this.far)) / T, 0, 1); }
  /** Drives the train. ready: may it come out of the tunnel? Returns true once the doors stand open long enough to have got off. */
  drive(dt, ready) {
    const q = this.tr, { snd } = this; this.t += dt;
    if (this.phase === 'doors') { const t = this.t - this.wait; if (t > NOTE && !this.warned) { this.warned = true; snd.warn(1); } if (t > SHUT) { if (q.door === 1) { snd.shut(1); q.want = 0; } q.door = Math.max(0, q.door - dt / 1.6); q.door ||= 0; } q.shut = (SHUT - t) * 1e3; if (t > DOORS) { this.warned = false; q.door = 0; q.at = -1; q.m.next = FIRST + 1; this.phase = 'go'; } }
    else if (this.phase === 'go') { q.v = Math.min(FAST, q.v + PULL * dt); q.x += q.v * dt; if (q.v === FAST) { this.phase = 'cruise'; this.t0 = this.t; } }
    else if (this.phase === 'cruise') { q.x += q.v * dt; const left = B - RUNUP - q.x, over = ((left % SAME) + SAME) % SAME; this.over = this.t - this.t0 - this.far; if (this.over > 0 && ready && over < FAST * dt * 1.01 + .05) { q.x = B - RUNUP - over; this.phase = 'brake'; } else if (q.x > A + RUNUP + 2.5 * SAME) q.x -= SAME; /* the same tunnel once more: every ring of it is like the last */ }
    else if (this.phase === 'brake') { const room = B - q.x; q.v = Math.min(q.v, Math.sqrt(2 * PULL * Math.max(0, room)) + .03); q.x = Math.min(B, q.x + q.v * dt); if (B - q.x < .02) { q.x = B; q.v = 0; q.at = 1; this.phase = 'open'; this.t1 = this.t; } }
    else if (this.t - this.t1 > HALT) { if (!q.want) { q.want = 1; q.shut = 6e4; q.opened = 2; snd.open(1); } q.door = Math.min(1, q.door + dt / 1.5); if (this.t - this.t1 > HALT + this.out || this.me.mode !== 'tr') return true; }
    q.acc = damp(q.acc, dt ? (q.v - q.v0) / dt : 0, 5, dt); q.v0 = q.v; return false;
  }
  /** What is said and shown. */
  words() {
    const { g, tr, phase } = this, end = this.end.name, L = this.lines, note = phase === 'doors' ? this.t < this.wait ? L.hello : L.shut : phase === 'go' && tr.v > FAST * .15 || phase === 'cruise' ? L.next : phase === 'open' || phase === 'brake' && tr.v < SOON && !this.snd.busy() ? L.here : ''; if (note && note !== this.said) { this.said = note; this.snd.say(note); }
    tr.model?.led.show([{ l: phase === 'open' ? `This is ${end}` : phase === 'doors' ? `${nameOf(g.line)} to ${g.to}` : `The next station is ${end}` }], performance.now() / 1e3); for (const [i, q] of this.world.stations) if (i === this.world.near) q.led.show([{ l: `1 ${g.to.toUpperCase()}`, r: 'due' }, { l: '' }, { mid: new Date().toLocaleTimeString('en-GB', { timeZone: 'Europe/London' }) }], performance.now() / 1e3);
  }
  get line() { return this.snd.now; }
  /** One frame. Returns true when it is time to get off. */
  frame(raw, paint = true, ready = true) {
    const { world, me, cam, snd, r, tr } = this, dt = this.held ? 0 : clamp(raw, 0, .1), T = performance.now() / 1e3;
    if (paint) this.fit();
    const off = !this.held && this.drive(dt, ready); if (me.mode !== 'tr') return true; me.update(dt, world); if (me.mode !== 'tr') return true;
    const v = tr.v, q = .005 * v / 22; tr.bend = Math.sin(this.t * .7) * .0012 * v / FAST; world.acc = tr.acc; this.shake.makeRotationZ(Math.sin(T * 2.3) * q * .8 + Math.sin(T * 5.1) * q * .35).setPosition(Math.sin(T * 3.1) * q * 1.4, Math.sin(T * 9.7) * q * .5 + Math.sin(T * 14) * q * .25, 0);
    world.sky(1 - U.uNight.value); LIGHT.tAt.value = tr.x - carAt(me.car); const s = tr.x - 66; world.draw(me, s, this.shake); folk.step(dt, world, { mode: 'tr', x: me.x, z: me.z, train: tr, car: me.car, slot: me.slot, s, now: 0 }); if (tr.folk && !tr.cleared) { tr.cleared = 1; tr.folk = tr.folk.filter(o => o.car !== CAR || Math.hypot(o.x - me.x, o.z - me.z) > .75 && !(o.x > .2 && o.z > -.2 && o.z < 3 && !o.sit)); } // nobody stands on your toes or right in front of the window
    me.eye(cam, T, tr); cam.updateMatrixWorld(); folk.draw(world, me, cam.position, dt); if ((this.ledT -= raw) < 0 && !this.held) { this.ledT = .1; this.words(); } if (!this.held) snd.tick({ v, a: tr.acc, near: 1, inside: true, people: Math.min(1.2, (folk.count || 0) / 70), coming: 0, door: tr.door, top: FAST }); if (me.foot) { snd.foot(true); me.foot = 0; }
    this.fade = damp(this.fade, 1, 5, raw); if (!paint) return off;
    r.info.reset(); this.post.reflect(world.scene, cam, Math.sin(me.yaw) >= 0 ? 1 : -1, { uniforms: MIRROR }); if (tr !== this.was && tr.model) { for (const m of world.pool) for (const c of m.cars) for (const g of [c.n, c.a, c.b]) g.traverse(o => { if (INSIDE.test(o.name) && !/red|glass|out$/.test(o.name)) o.layers[c.g === tr.model.cars[CAR].g ? 'enable' : 'disable'](1); }); this.was = tr; }
    this.post.render(world.scene, cam, T, this.fade * (1 - (this.dark || 0))); if (!document.hidden && raw < .2) { this.slow = damp(this.slow, raw, .7, raw); if (this.t > 5 && this.slow > 1 / 40 && this.scale > .6) { this.scale = Math.max(.6, this.scale * .85); this.slow = 1 / 60; } }
    return off;
  }
}
