// Pigeon Mode: a feral pigeon as a way of getting about. docs/PIGEON.md says how it fits in.
// It is built on the fox (src/fox/fox.js): it takes over the bike's place in the world in the same way, so the map, traffic, people and sound follow it without knowing.
// New here: the air. src/pigeon/roofs.js says how high London is under a bird; below that height there is something solid.
import * as THREE from 'three';
import { clamp, damp, lerp, angleTo, hash, project } from '../data.js';
import { single, streetAt, compile } from '../kit.js';
import { shedAll } from '../lean.js';
import { KERB } from '../ground.js';
import { Fox } from '../fox/fox.js';
import { Roofs } from './roofs.js';
import { Drop } from './drop.js';

export const asked = () => /[?&]pigeon\b/.test(location.search);
export const STRUT = 3 / 3.6, CRUISE = 40 / 3.6, SPRINT = 60 / 3.6, CAP = 45, R = .125; // m/s; metres above the ground; half the body's width against walls
const HOME = [51.50783, -.12806, 60]; // Trafalgar Square, beside a flock
const SIZE = 1.08, STEP = .1, UP = .32, LEDGE = .42; // how big; metres a step; what it steps up onto; the drop at which it stops and thinks
const TAU = Math.PI * 2, ease = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const quiet = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
const LINES = ['Slightly trodden on.', 'Still warm. Unusual.', 'Vinegar, no salt.', 'Somebody will not miss it.', 'One of your five a day.'];

export class Pigeon extends Fox {
  /** o: what a fox gets, and { renderer, world, life, cities, ground } */
  constructor(o) {
    super(o); this.bird = true; this.saved = this.ui.saved.pigeon = { chips: 0, coos: 0, flights: 0, hits: 0, ...this.ui.saved.pigeon };
    this.hint = '<kbd>Space</kbd> to fly, <kbd>W</kbd> to strut or flap on, let go to land, <kbd>E</kbd> to peck, <kbd>B</kbd> to coo'; this.roofs = new Roofs({ renderer: this.renderer, scene: this.scene, world: this.world, cities: this.cities, ground: this.ground }); this.chips = new Chips(this.scene, this.streets, this.life); this.drop = new Drop(this);
    this.at = { x: NaN, z: NaN }; this.hold = false; addEventListener('keydown', e => { if (e.code === 'Space' && this.on) this.hold = true; }); addEventListener('keyup', e => { if (e.code === 'Space') this.hold = false; }); addEventListener('blur', () => { this.hold = false; });
    if (!self.FROM) { const [x, z] = project(HOME[0], HOME[1]); self.FROM = [x, z, HOME[2]]; this.home = [x, z]; } this.wet = document.createElement('canvas').getContext('2d'); this.sound.cooked.then(b => { b.flap ??= clap(); });
  }
  /** Not the street's own pigeon, which is made to be seen from across a square, but one that bears being followed at a metre (src/models/_pigeon_close.js). */
  load() { return this.loading ??= import('../models/_pigeon_close.js').then(async close => { this.level = close.level; const m = this.model = single(await compile(close, 0, () => new Promise(r => setTimeout(r)))); m.name = 'pigeon'; m.rotation.order = 'YXZ'; m.scale.setScalar(SIZE); if (this.lean) shedAll(m); await this.prepare?.(m); m.visible = this.on; this.scene.add(m); return m; }); }
  async become() { const h = this.home; this.home = null; if (h) this.bike.place(...h, HOME[2] * Math.PI / 180); await super.become(); }
  leave() { this.traffic.aloft = 0; this.traffic.people.over = false; this.drop.clear(true); super.leave(); }
  check() { } visit() { } overtake() { } bin() { return null; } rung() { return false; } offered() { return false; }
  reset() {
    this.up = false; this.since = 9; this.lift = this.turn = this.open = this.fl = this.am = this.gl = this.tk = this.pitch = this.side = this.ft = this.w = this.cry = this.eat = this.vy = 0; this.ph = Math.PI / 2; this.went ??= 0; this.back = null; this.flare = this.edge = this.held = false; this.meal = null; this.dash = false;
    const p = this.bike.pos; this.at = { x: p.x, z: p.z }; this.drop?.clear();
  }
  /** Off the ground, or on something the traffic cannot reach. */
  get high() { return this.up || this.bike.y > 1.8; }

  // ---- what is underneath
  /** The street's own height at x, z, and whether it is water. */
  street(x, z) { const s = this.streets.surface(x, z); return { y: s === 0 ? 0 : KERB, wet: s === -1 && !!this.ui.water && this.wet.isPointInPath(this.ui.water, x, z) }; }
  /** What a bird at height y would come down on. */
  floor(x, z, y) { const t = this.roofs.top(x, z), g = this.street(x, z); return t <= y + UP && t > g.y ? { y: t, wet: false } : g; }
  /** Too steep to stand on at x, z: the way down it, or null. */
  steep(x, z) { const T = this.roofs, c = T.top(x, z), q = .18; for (const [i, j] of [[q, 0], [0, q]]) { const a = T.top(x + i, z + j) - c, b = c - T.top(x - i, z - j); if (a > .2 && b > .2) return [-Math.sign(i), -Math.sign(j)]; if (a < -.2 && b < -.2) return [Math.sign(i), Math.sign(j)]; } return null; }
  /** How the roof under it slopes along fx, fz, in radians; 0 on a ledge, a point or the street. */
  slope(fx, fz) { const p = this.bike.pos, T = this.roofs, q = .12, c = T.top(p.x, p.z), a = T.top(p.x + fx * q, p.z + fz * q) - c, b = c - T.top(p.x - fx * q, p.z - fz * q); return Math.abs(a) < .16 && Math.abs(b) < .16 && Math.abs(a - b) < .08 ? clamp(Math.atan((a + b) / q / 2), -.6, .6) : 0; }
  /** How high it would have to be to go from x, z to a, b; 0 if nothing is in the way. */
  wall(x, z, a, b, fx, fz) {
    const y = this.bike.y, S = this.streets, T = this.roofs, t = Math.max(T.top(a, b) || -9, T.top(a + fx * R, b + fz * R) || -9);
    if (t > y + .02) return y < 4.6 && !S.resolve({ x: a, z: b }, R) && S.clear(x, z, a, b) ? 0 /* an archway, an awning, the arm of a lamp */ : t;
    if (y < 1.35 && !(t > .3) && (S.resolve({ x: a, z: b }, R) || !S.clear(x, z, a, b))) return 1.4; /* a railing too thin for the grid */ return 0;
  }

  // ---- moving
  update(dt, I) {
    const B = this.bike, p = B.pos; this.t += dt; if (!(Math.hypot(p.x - this.at.x, p.z - this.at.z) < 3)) { this.reset(); this.roofs.follow(p.x, p.z, dt, true); } this.cry = Math.max(0, this.cry - dt); this.lift = Math.max(0, this.lift - dt); this.since += dt; this.roofs.follow(p.x, p.z, dt); this.chips.update(p.x, p.z, dt); this.supper(dt);
    const x0 = p.x, z0 = p.z; this.up ? this.air(dt, I) : this.foot(dt, I); this.went += Math.hypot(p.x - x0, p.z - z0); B.dist += Math.hypot(p.x - x0, p.z - z0); this.at.x = p.x; this.at.z = p.z;
    this.traffic.aloft = B.y; if (this.traffic.people.over = this.high) this.traffic.people.touch = null; B.steer = this.turn * .1; B.mph = Math.round(Math.abs(B.v) * 2.23694); this.pose(dt); this.drop.update(dt);
  }
  foot(dt, I) {
    const B = this.bike, S = this.streets, p = B.pos, busy = this.eat > 0 || this.cry > .9, want = busy || (this.held &&= I.brake) /* S brought it down: that press is spent */ ? 0 : I.brake ? -.35 : I.go ? STRUT : 0; B.v += clamp(want - B.v, -5 * dt, 5 * dt); this.turn = damp(this.turn, I.steer * 3.4, 12, dt); B.yaw += this.turn * dt; this.edge = false;
    if (I.hop) return this.launch(); const n = Math.max(1, Math.ceil(Math.abs(B.v) * dt / .05)), aloft = B.y > this.street(p.x, p.z).y + .3;
    for (let i = 0; i < n; i++) {
      const [fx, fz] = B.fwd(), x = p.x, z = p.z, s = Math.sign(B.v), a = x + fx * B.v * dt / n, b = z + fz * B.v * dt / n;
      if (aloft) { const t = this.roofs.top(a + fx * s * R, b + fz * s * R); if (t > B.y + UP) { B.v = 0; break; } if (this.floor(a + fx * s * .06, b + fz * s * .06, B.y).y < B.y - LEDGE) { B.v = 0; this.edge = true; break; } p.x = a; p.z = b; }
      else { p.x = a; p.z = b; if ((S.resolve(p, R) || S.bumpPosts(p, R)) && !S.clear(x, z, p.x, p.z)) { p.x = x; p.z = z; B.v = 0; break; } }
    }
    B.y = damp(B.y, this.floor(p.x, p.z, B.y).y, 20, dt);
  }
  launch() { const B = this.bike; this.up = true; this.since = 0; this.lift = .6; this.vy = 1.6; this.eat = this.cry = 0; this.meal = null; B.v = Math.max(B.v, 1.4); this.ph = Math.PI * .5; this.saved.flights++; this.sound.one('flap', .5, { rate: .8 }); }
  land(y) { const B = this.bike; this.up = this.flare = false; this.held = true; B.y = y; this.vy = 0; B.v = Math.min(B.v, STRUT); this.sound.paw(0, 5); this.sound.paw(1, 4); this.ui.save(); }
  air(dt, I) {
    const B = this.bike, p = B.pos, under = this.floor(p.x, p.z, B.y), h = this.gap = B.y - under.y, fast = I.sprint || this.dash; if (I.hop) this.lift = .5; else if (this.hold && this.lift > 0) this.lift = Math.max(this.lift, .12);
    const rise = this.lift > 0, home = !rise && !I.go && this.since > .5; this.flare = home && !under.wet && h < .9 + B.v * .17;
    const perch = under.y > 1; /* over something worth standing on it stops in the air rather than sail past */ const v = this.flare ? perch ? .3 : 1.1 : I.brake ? 3 : I.go ? fast ? SPRINT : CRUISE : this.since < 1 ? 5 : 8, rate = v > B.v ? this.since < 1.2 ? 7 : 10 : this.flare ? 15 : I.brake ? 9 : 2.2; B.v += clamp(v - B.v, -rate * dt, rate * dt);
    let vy = rise ? 4.8 : this.flare ? -clamp(h * 2.2, .55, 2.8) : I.brake ? -3 : I.go ? 0 : -1.5; if (I.go && !rise && h < .9 || under.wet && h < 1.3 && !rise) vy = 1.4; vy = Math.min(vy, (CAP - B.y) * 2.5); this.vy = damp(this.vy, vy, rise ? 8 : this.flare ? 9 : 4, dt);
    // a bird turns by leaning, and needs more room the faster it goes
    this.turn = damp(this.turn, I.steer * lerp(2.7, 1.3, clamp(B.v / SPRINT, 0, 1)), 5, dt); B.yaw += this.turn * dt;
    const n = Math.max(1, Math.ceil(B.v * dt / .12)), [fx, fz] = B.fwd(), d = B.v * dt / n;
    for (let i = 0; i < n; i++) {
      const x = p.x, z = p.z, t = this.wall(x, z, x + fx * d, z + fz * d, fx, fz); if (!t) { p.x += fx * d; p.z += fz * d; continue; }
      if (t - B.y < 1.1 && !home) { this.vy = Math.max(this.vy, 3.4); B.v = Math.max(2, B.v * (1 - 5 * dt)); break; } /* nearly over it: scramble up */
      const sx = Math.sign(fx), sz = Math.sign(fz), ax = Math.abs(fx) > .12 && !this.wall(x, z, x + fx * d, z, sx, 0), az = Math.abs(fz) > .12 && !this.wall(x, z, x, z + fz * d, 0, sz); /* along the wall */
      if (ax && (!az || Math.abs(fx) > Math.abs(fz))) { p.x += fx * d; B.v *= 1 - (1 - Math.abs(fx)) * 3 * dt / n; } else if (az) { p.z += fz * d; B.v *= 1 - (1 - Math.abs(fz)) * 3 * dt / n; } else { if (B.v > 4) this.sound.thud(.18); B.v = Math.min(B.v, .6); break; }
    }
    const top = this.roofs.top(p.x, p.z), f = this.floor(p.x, p.z, B.y); let y = Math.min(CAP, B.y + this.vy * dt); if (this.vy > 0 && B.y > 4.6 && top > B.y + UP) { y = B.y; this.vy = 0; } /* something overhead */
    if (y <= f.y + .015) { const s = home && this.steep(p.x, p.z); if (s) { p.x += s[0] * dt * 1.6; p.z += s[1] * dt * 1.6; } /* slithers off a steep roof */ else if (home && !f.wet) return this.land(f.y); y = f.y + .015; this.vy = Math.max(this.vy, .6); } B.y = y;
  }

  // ---- how it looks
  pose(dt) {
    const B = this.bike, p = B.pos, m = this.model; streetAt(dt, p.x, p.z, this.streets); if (!m) return; const v = Math.abs(B.v), up = this.up, fast = v > CRUISE * 1.15, rise = this.lift > 0 || up && this.since < .9, cruise = up && !this.flare && v > 6;
    const D = (k, to, r) => { this[k] = damp(this[k], to, r, dt); return this[k]; }, open = D('open', up ? 1 : 0, up ? 26 : 11), fl = D('fl', this.flare ? 1 : 0, this.flare ? 9 : 14), tk = D('tk', rise ? 1 : 0, rise ? 16 : 4);
    // a few beats, then a short glide; nothing but beats when it climbs, brakes or hurries
    const beat = !up ? 0 : rise ? 1.12 : this.flare ? .85 : this.sinking ? 0 : fast ? .92 : cruise && this.t % 2.5 > 1.75 ? 0 : .78, am = D('am', beat, 11), gl = D('gl', up && beat === 0 ? 1 : 0, 8); this.sinking = up && !rise && this.vy < -.6 && !this.flare && v > 3.6;
    const was = Math.floor(this.ph / TAU - .25); this.ph += dt * TAU * (rise ? 8.4 : this.flare ? 7.4 : fast ? 7.2 : 6.1); if (up && Math.floor(this.ph / TAU - .25) !== was && am > .3) this.sound.one('flap', (rise ? .42 : this.flare ? .24 : .11) * am, { rate: (rise ? .95 : 1.15) + .1 * hash(was, 3), send: .12 });
    const [fx, fz] = B.fwd(), set = !up && B.y > 1, side = D('side', set ? this.slope(-fz, fx) : 0, up ? 8 : 12), pitch = D('pitch', !up ? set ? this.slope(fx, fz) : 0 /* it leans with the roof, or its tail would be in it */ : this.flare ? lerp(.42, 1.02, ease(.03, .4, this.gap)) : rise ? .72 : gl > .5 ? -.06 + this.vy * .05 : .1 + this.vy * .05, up ? 8 : 17), ft = D('ft', this.flare || !up ? 1 : rise && this.since < .35 ? .4 : 0, 10), bank = this.turn * clamp(v * .055, 0, .5) * open;
    m.position.set(p.x, B.y, p.z); m.rotation.set(pitch, -B.yaw, side - bank); const w = D('w', !up && v > .08 ? 1 : 0, 10), cry = this.cry > 0 ? ease(0, .25, this.cry) * ease(0, .25, 1.6 - this.cry) : 0, eat = this.eat; let peck; if (eat > 0) { const u = 1 - eat / EAT; peck = 0; for (const c of [.16, .42, .68]) peck = Math.max(peck, ease(c - .1, c - .015, u) * (1 - ease(c + .015, c + .12, u))); } else if (up || cry || w > .3) peck = 0;
    m.tick(this.t, { fly: open, walk: w, peck, morph: 0 }); const J = m.J, st = this.went / STEP * Math.PI, step = this.went / STEP % 1, sin = Math.sin(this.ph), cos = Math.cos(this.ph), lag = Math.sin(this.ph - 1);
    // the strut: the head stays where it is over the ground while the body walks up to it, then darts on
    if (w > .01) { const bob = step < .68 ? lerp(-1, 1, step / .68) : lerp(1, -1, ease(.68, 1, step)), s = Math.sign(B.v) || 1; J.head.position.z = -.055 + bob * STEP * .34 * w * s; J.head.position.y += .006 * w; J.head.rotation.y *= 1 - w; J.body.rotation.z = Math.sin(st) * .07 * w; J.body.rotation.y = Math.sin(st) * .05 * w; for (const [k, q] of [['legR', 0], ['legL', Math.PI]]) { const a = st * s + q, l = J[k]; l.rotation.x = Math.sin(a) * .56 * w; l.position.y = .064 + Math.max(0, Math.cos(a)) * .016 * w; l.position.z = .008 - Math.sin(a) * .02 * w; } }
    if (cry) { J.head.rotation.x -= (.55 + .12 * Math.sin(this.t * 13)) * cry; J.head.scale.multiplyScalar(1 + .3 * cry); J.body.rotation.x += .16 * cry; J.body.rotation.y += Math.sin(this.t * 4.2) * .3 * cry; J.tail.scale.x += .5 * cry; J.tail.rotation.x += .18 * cry; }
    if (open < .02) return; const lead = .1 + gl * .2 + fl * .3 + tk * .12;
    J.body.rotation.set(0, 0, 0); J.body.position.y = .082 - sin * am * .014 * open; J.head.rotation.set(-(.66 - fl * .3 + pitch * .8) * open, this.turn * -.12, bank * .7);
    for (const [k, q] of [['R', 1], ['L', -1]]) {
      const a = J['wing' + k], e = J['tip' + k], l = J['leg' + k], in_ = this.turn * q * .06; a.rotation.set((-.08 + .24 * cos * am + fl * .25) * open, -q * ((1 - open) * 1.1 + (fast ? .22 : .05) + gl * .06 - fl * .16) + q * am * .14 * sin, q * (lead + .92 * sin * am + in_) * open);
      if (e) e.rotation.set(0, -q * (.05 + .3 * Math.max(0, cos) * am + gl * .12 + (1 - open) * .5), q * (.06 * gl + .6 * lag * am - .1) * open);
      const t = open * (1 - ft), o = open * ft; l.scale.set(1 - t * .2, 1 - t * .15 + o * .12, 1 - t * .6); l.position.set(q * .021 * (1 - t * .3), .064 + t * .017, .008 + t * .016 - o * .012); l.rotation.set(-1.35 * t + .42 * o, 0, 0);
    }
    J.tail.scale.set(1 + (.3 + fl * 1.5 + tk * 1.1) * open, 1, 1); J.tail.rotation.set((.06 + fl * .55 + tk * .2 + cos * am * .05) * open, 0, this.turn * .16 * open); this.level(J, open, J.head.rotation.x);
  }
  /** V: from behind, or through its own eyes. */
  camera(cam, dt, I) {
    this.drop.draw(); const B = this.bike, p = B.pos, v = Math.abs(B.v), m = quiet.matches ? .3 : 1, a0 = this.open; B.camYaw += angleTo(B.camYaw, B.yaw) * (1 - Math.exp(-dt * (this.up ? 3.6 : 5))); if (!I.looking) { B.look = damp(B.look, I.back ? 2.9 : 0, I.back ? 9 : 2.6, dt); B.camPitch = damp(B.camPitch, 0, 2.2, dt); }
    const far = lerp(.95, 1 + v * .012 * m, a0), tall = lerp(.36, .4, a0) + this.fl * .06, side = lerp(.12, .2, a0) + this.fl * .45; let c = this.back; if (!c || Math.hypot(c.x - p.x, c.z - p.z) > 6) c = this.back = { x: p.x, z: p.z, y: B.y, d: far, o: side }; const k = lerp(16, 60, a0); c.x = damp(c.x, p.x, k, dt); c.z = damp(c.z, p.z, k, dt); c.y = damp(c.y, B.y, lerp(11, 22, a0), dt); c.o = damp(c.o, side, 3, dt);
    const a = B.camYaw + B.look, sx = Math.sin(a), sz = -Math.cos(a), T = this.roofs; cam.rotation.order = 'YXZ'; if (this.model) this.model.visible = this.on && !this.view;
    if (this.view) { cam.position.set(p.x + sx * .1, c.y + .25, p.z + sz * .1); cam.rotation.set(-.05 + B.camPitch, -a, -this.turn * .1 * a0 * m); B.feel.zoom(cam, 78 + v * .5 * m, dt); cam.updateProjectionMatrix(); return; }
    // come closer when a wall, a chimney or the next roof is in the way
    const at = d => { const o = c.o * d / far; return [c.x - sx * d - sz * o, c.y + tall + (1 - d / far) * .5 - B.camPitch * d * .7, c.z - sz * d + sx * o]; }; let free = far; for (let d = .2; d <= far + .1; d += .12) { const [x, y, z] = at(d); if (T.top(x, z) > y - .1 && !(c.y < 4.6 && T.top(p.x, p.z) > c.y + 1)) { free = Math.max(.3, d - .22); break; } }
    if (B.y < 2) free = Math.min(free, Math.max(.3, B.feel.room(p.x, .3, p.z, -sx, -sz, far))); c.d = free < c.d ? Math.max(free, c.d - 9 * dt) : damp(c.d, free, 3, dt); let [x, y, z] = at(c.d);
    // a roof that rises behind it must not hide it: look over the ridge
    let over = 0; if (B.y > 1) for (let d = .15; d < c.d; d += .1) { const [u, , w] = at(d), t = T.top(u, w) - c.y; if (t < 1.2) over = Math.max(over, c.y + .12 + (t - .06) * c.d / d - y); } c.up = damp(c.up || 0, Math.min(over, 1), over > (c.up || 0) ? 14 : 4, dt); y += c.up;
    if (y < 1.4) { const w = { x, z }; this.streets.resolve(w, .1); x = w.x; z = w.z; }
    cam.position.set(x, Math.max(y, .16, B.y + .12), z); cam.rotation.set(-lerp(.2, .1, a0) - this.fl * .12 - (1 - c.d / far) * .85 - Math.atan(c.up / far) * .8 + B.camPitch * .8 + clamp(this.vy * .012, -.05, .05) * a0 * m, -a + Math.atan2(c.o * .55, far) * (c.d / far), -this.turn * .035 * a0 * m); B.feel.zoom(cam, (cam.aspect < .8 ? 72 : lerp(54, 55, a0)) + v * .4 * m * a0, dt); cam.updateProjectionMatrix();
  }

  // ---- what pigeons do
  /** A key or a button. True if there is nothing more to do about it. */
  act(k) { if (k === 'bell') this.coo(); else if (k === 'use') this.peck(); else if (k === 'view') this.look(); else if (k === 'plop') this.drop.go(); else if (k === 'dash') this.ui.dash(this.dash = !this.dash); else return k === 'sorry'; return true; }
  coo() { if (this.cry > .5) return; /* in the air only the head swells: the wings are busy */ this.cry = 1.6; this.saved.coos++; this.sound.one('coo' + this.saved.coos % 3, .5, { rate: .97 + Math.random() * .06, send: .3 }); }
  /** A look at the ground with the beak. If there is a chip within reach, it is gone. */
  peck() { if (this.up || this.eat > 0) return; const p = this.bike.pos; this.eat = EAT; this.cry = 0; this.meal = this.bike.y < .5 ? this.chips.near(p.x, p.z, .6) : null; }
  supper(dt) {
    if (this.eat <= 0) return; const q = this.meal, B = this.bike; this.eat = Math.max(0, this.eat - dt); if (!q) return; const dx = q.x - B.pos.x, dz = q.z - B.pos.z, d = Math.hypot(dx, dz); if (d > .05) B.yaw += angleTo(B.yaw, Math.atan2(dx, -dz)) * (1 - Math.exp(-dt * 12)); if (d > .2) { const g = Math.min(d - .2, STRUT * dt); B.pos.x += dx / d * g; B.pos.z += dz / d * g; this.went += g; }
    if (this.eat < EAT * .3) { this.meal = null; this.chips.take(q); const n = ++this.saved.chips; this.sound.one('munch', .16, { rate: 1.7, send: .05 }); this.ui.save(); if (n === 1 || n % 10 === 0) this.ui.toast(n === 1 ? 'A chip' : `${n} chips`, LINES[n === 1 ? 0 : n / 10 % LINES.length], '', 2600); }
  }
  /** Twice a second: what the bottom of the screen should say. */
  see() { const p = this.bike.pos, U = this.ui, h = !this.up && this.bike.y < .5 && this.chips.near(p.x, p.z, .6) ? '<kbd class="tap">E</kbd> Peck' : this.edge ? '<kbd class="tap">Space</kbd> Off the ledge' : ''; if (h || /Peck$|ledge$/.test(U.h0 || '')) U.hint(h); }
}
const EAT = .95;

/** One beat of a pigeon's wings: a soft slap and the air after it. Made in code, like every sound here. */
function clap() { const sr = 24000, n = sr * .11 | 0, d = new Float32Array(n); let s = 0, l = 0; for (let i = 0; i < n; i++) { const t = i / sr, r = hash(i, 911) * 2 - 1; s += (r - s) * .42; l += (r - l) * .09; d[i] = (s * Math.exp(-t * 190) * .9 + l * 1.7 * Math.sin(Math.PI * Math.min(1, t / .1)) ** 2) * Math.min(1, i / 20) * .6; } return { sr, ch: [d], loop: false }; }

/** Chips on the pavement, wherever London's own flocks wait for them. What is eaten stays eaten until the next visit. */
export class Chips {
  constructor(scene, streets, life) {
    this.s = streets; this.piles = [...new Set((life?.birds || []).map(b => b.hop))].map((h, i) => ({ x: h.x, z: h.z, i, list: null })); this.wait = 0; this.live = [];
    const g = new THREE.BoxGeometry(.013, .012, .07, 1, 1, 4), a = g.attributes.position, c = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) { const u = a.getZ(i) / .035; a.setY(i, a.getY(i) + .006 + (1 - u * u) * .005); const k = 1 - .35 * Math.abs(u) ** 3; c.set([.82 * k, .5 * k * k, .11 * k * k], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals();
    this.mesh = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6 }), 400); this.mesh.name = 'chips'; this.mesh.frustumCulled = false; this.mesh.count = 0; this.mesh.receiveShadow = true; this.mesh.userData.keep = true; scene.add(this.mesh);
  }
  lay(q) { const S = this.s, n = 5 + Math.floor(hash(q.i, 21) * 7), L = q.list = []; for (let j = 0; j < n * 2 && L.length < n; j++) { const a = hash(q.i, j + 31) * TAU, r = .15 + hash(j, q.i + 41) * 1.1, x = q.x + Math.cos(a) * r, z = q.z + Math.sin(a) * r; if (S.surface(x, z) >= 1 && !S.resolve({ x, z }, .15)) L.push({ x, z, a: a * 7, s: .8 + hash(j, 5) * .5 }); } }
  update(x, z, dt) {
    if ((this.wait -= dt) > 0) return; this.wait = .5; this.live = []; for (const q of this.piles) if (Math.abs(q.x - x) < 45 && Math.abs(q.z - z) < 45) { if (!q.list) this.lay(q); for (const c of q.list) if (!c.gone && this.live.length < 400) this.live.push(c); } this.draw();
  }
  draw() { const m = this.mesh, M = new THREE.Matrix4(), S = new THREE.Vector3(); this.live.forEach((c, i) => { M.makeRotationY(c.a); M.scale(S.setScalar(c.s)); M.setPosition(c.x, KERB + .003, c.z); m.setMatrixAt(i, M); }); m.count = this.live.length; m.instanceMatrix.needsUpdate = true; }
  near(x, z, r) { let b = null; for (const c of this.live) { const d = Math.hypot(c.x - x, c.z - z); if (!c.gone && d < r) { r = d; b = c; } } return b; }
  take(c) { c.gone = true; this.live = this.live.filter(q => q !== c); this.draw(); }
}
