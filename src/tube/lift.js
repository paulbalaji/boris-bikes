// The escalator at each end of a short ride: a few seconds of the way down that is walked at the Victoria line's own stations (way.js), dressed for this stop. How deep it is, is made up: one depth for the deep lines, one for those just under the street.
import * as THREE from 'three'; import { Way, LANES, SPEED } from './way.js'; import { Led } from './paint.js'; import { T } from './light.js'; import { clamp } from './data.js';
const WALK = 1.15, LAST = 3.4, FADE = .32, I = new THREE.Matrix4(); // m/s on top of what the steps do; seconds
/** For those who asked their computer for less movement there is none of this. */
export const CALM = matchMedia('(prefers-reduced-motion: reduce)');
export class Lift {
  /** dir: -1 down, 1 up. L: the line's { name, colour, towards }, and place, what the walls of the stop look like. wide: a line just under the street. day: how light it is outside, 0 to 1. */
  constructor(dir, stop, L, wide, day) {
    this.dir = dir; this.t = 0; this.k = 0; this.day = [day, day, day]; this.led = new Led(168, 27); this.led.show([{ mid: dir < 0 ? L.name : 'Way out' }, { mid: dir < 0 ? L.towards.slice(0, 27) : stop.name.slice(0, 27) }]);
    this.way = new Way({ depth: wide ? 11 : 24 }, stop.name.length, [{ name: stop.name, n: '', shut: true }], this.led, { ...L.place, line: L }); const Q = this.way.Q, go = (WALK + SPEED) * LAST, l = LANES[dir < 0 ? 0 : 1]; this.z = l.z - l.dir * .23; this.x0 = dir < 0 ? Q.XB + .4 : Q.XB + .7 - go;
    this.scene = new THREE.Scene(); this.scene.background = new THREE.Color(0); this.scene.add(this.way.group); this.world = { inv: I, frames: [I], stations: new Map([[0, { way: this.way }]]), drawn: [], acc: 0 };
  }
  /** The measures of the light, for this place instead of the train's. */
  light() { this.way.light(this.day); T.tS.value.identity(); T.tC.value.makeTranslation(1e3, 0, 0); T.tCars.value.set(1e5, 1e5 + 1); T.tSky.value.set(0, 0, 0); }
  begin(me, folk) { this.scene.add(folk.crowd); folk.st = 0; folk.wait = []; folk.flow = []; folk.seen = null; me.mode = 'st'; me.tr = me.train = null; me.slot = -1; me.z = this.z; me.x = this.x0; me.yaw = this.dir * Math.PI / 2; me.pitch = this.dir < 0 ? -.3 : .12; me.h = 1.63; me.way = this.way; me.keys = {}; this.on = true; }
  /** One frame. Returns true when it is over. */
  step(dt, me, folk) {
    const v = (WALK + SPEED) * this.dir, was = this.seen; this.t += dt; me.x += v * dt; const n = Math.floor(me.step); me.step += WALK * dt / .62; me.bob = 1; if (Math.floor(me.step) !== n) me.foot = 1; folk.stream(dt, this.way, 0, me);
    if (!was) { this.seen = true; folk.flow = folk.flow.filter(o => !(Math.abs(o.z - this.z) < .3 && (o.x - this.x0) * this.dir > -1.5 && (o.x - this.x0) * this.dir < 9)); } this.way.step(dt, folk.flow, null); this.fade = clamp(Math.min(this.t / FADE, (LAST - this.t) / FADE), 0, 1); return this.t >= LAST;
  }
  skip() { this.t = Math.max(this.t, LAST - FADE); }
  dispose() { this.way.dispose(); this.led.tex.dispose(); this.led.mat.dispose(); }
}
