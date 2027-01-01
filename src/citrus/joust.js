// The e-bike joust: a ring of people in a field, a knight at each end, and an offer. Nothing in the menu mentions it.
// Joins joust-rules.js to the town from outside, like the rest of Citrus. The scene is built when you first come near, and hidden when you leave.
import * as THREE from 'three';
import { clamp, damp, hash, lerp, angleTo } from '../data.js';
import { KERB } from '../ground.js';
import * as K from '../kit.js';
import { forget, model } from '../world.js';
import { Crowd } from '../people/crowd.js';
import { HOLD, solve } from '../people/pose.js';
import { CAST, looks, palette } from '../people/cast.js';
import { lance } from '../models/joust_knight.js';
import * as R from './joust-rules.js';

/** The Artillery Ground, Finsbury: the nearest open grass on the map to London Fields, with a pub at its edge. The way in is from Finsbury Street, to the south. */
/** The south end of the lawn, square to Finsbury Street, so that you see it from the road. */
export const PLACE = { x: 2735, z: -1494, build: 270, show: 210 };
const { half: HALF, lane: LANE, reach: REACH } = R.TILT, LANCE = 2.58, GREEN = 0x1c5136, RED = 0xb01c22, CALM = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const PEOPLE = ['chore_man', 'biker_woman', 'hoodie_man', 'student_f', 'student_m', 'puffer_woman', 'teen', 'bomber_man', 'hijab_woman', 'tourist_woman', 'gilet_man', 'shopper_woman', 'old_man', 'dad', 'trench_woman', 'tourist_man', 'office_woman', 'boss_woman'];
const BPM = 126, RAVE = 24, ease = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

export class Joust {
  constructor(citrus) {
    this.c = citrus;
    this.on = null; // or the match: { phase, t, n, score, me, him, ... }
    this.dice = Math.random;
    this.visits = this.cheer = this.rave = this.time = 0;
    const s = citrus.score;
    this.record = s.joust = Object.assign({ won: 0, lost: 0, hits: 0, falls: 0 }, s.joust);
    this.ground();
    this.wrap();
  }

  /** The Citrus has come, or gone: on any other bike there is nothing here, and nothing to run into. */
  open(on) {
    const S = this.c.streets;
    if (on === !!this.posts) return;
    if (on) this.posts = this.solid.map(q => S.post(...q));
    else {
      if (this.on) this.leave();
      for (const i of this.posts) S.unpost(i);
      this.posts = null;
      this.rave = this.later = 0;
      if (this.root?.visible) { this.root.visible = false; this.quiet(); this.dance(false); this.home(); }
    }
    this.pin();
  }

  /** Once found, it is on the city map like any other place. */
  pin() {
    const { ui } = this.c, on = !!this.posts && this.record.found, i = ui.labels.indexOf(this.label);
    if (!this.label || on === i >= 0) return;
    if (on) ui.labels.push(this.label); else { ui.labels.splice(i, 1); this.label.e.style.display = 'none'; }
  }

  /** Who stands where, and what the bike cannot ride through. */
  ground() {
    const { x, z } = PLACE, L = this.folk = [], P = this.solid = [], put = (id, dx, dz, yaw, o) => { L.push({ id, x: x + dx, z: z + dz, yaw, n: L.length, ...o }); P.push([x + dx, z + dz, .26]); };
    for (const s of [-1, 1]) for (const [row, n, gap] of [[0, 20, 2.55], [1, 9, 5.3]]) for (let i = 0; i < n; i++) {
      const k = L.length, dz = (i - (n - 1) / 2) * gap + (hash(k, 1) - .5) * 1.1 + row, dx = s * (5.25 + row * .9 + hash(k, 2) * .35);
      put(PEOPLE[(k * 7 + row * 3 + (s > 0 ? 5 : 0)) % PEOPLE.length], dx, dz, -s * Math.PI / 2 + (hash(k, 3) - .5) * .3);
    }
    put('hoodie_man', 0, -34, Math.PI, { dj: 1 });
    put('chore_man', 2.6, 28.6, -.9, { who: 'squire' });
    put('hoodie_man', -2.9, 24.4, 1.1, { who: 'jester' });
    put('sweeper', 4.15, 17.2, -1.35, { who: 'officer', hold: 'folded' });
    put('sweeper', 4.1, 18.4, -1.75, { who: 'officer', hold: 'call' });
    for (let k = -22; k <= 22; k += .4) P.push([x, z + k, .3]); // the barrier
    for (const s of [-1, 1]) P.push([x + s * 3, z - 33, .6]);
    P.push([x + 3.1, z + 25.2, .7]);
  }

  /** Everything the ride does differently while you are a knight. */
  wrap() {
    const { bike, ui } = this.c, place = bike.place.bind(bike), update = bike.update.bind(bike), camera = bike.camera.bind(bike), view = bike.setView.bind(bike), trip = ui.trip;
    this.raw = { place, update, view };
    // a place on the map, for those who have found it: it puts you on the grass in front of it
    if (ui.mapEl) {
      const e = document.createElement('button');
      e.textContent = 'The joust';
      e.onclick = () => { ui.A.land(PLACE.x, PLACE.z + 60); bike.place(PLACE.x, PLACE.z + 38, 0); };
      e.style.display = 'none';
      ui.mapEl.append(e);
      this.label = { e, x: PLACE.x, z: PLACE.z, cls: '' };
    }
    bike.update = (dt, I, bus) => this.on ? this.play(dt, I, bus) : update(dt, I, bus);
    bike.camera = (cam, dt, I) => {
      const eyes = !this.on || !this.on.outside;
      if (eyes) camera(cam, dt, I);
      if (this.on) this.film(cam, dt);
      this.stage(cam, dt);
    };
    bike.place = (x, z, yaw) => { if (this.on) this.leave(); place(x, z, yaw); };
    bike.setView = v => { if (!this.on) view(v); };
    ui.trip = T => this.on ? this.board() : trip(T);
    // the menu, the map and the camera all end it: nobody is a knight in a menu
    for (const [k, when] of [['open', () => true], ['mapOn', on => on], ['finder', on => on]]) { const was = ui[k].bind(ui); ui[k] = a => { if (when(a)) { if (this.on) this.leave(); if (this.wash) this.wash.style.display = 'none'; } return was(a); }; } // the colours of the rave come back with the next picture of the ride
    addEventListener('mousemove', e => { if (this.on?.phase === 'charge') this.nudge = clamp((this.nudge || 0) + e.movementX * .0022, -.5, .5); });
  }

  // ---- joining in, and leaving

  /** What the E key would do here, or nothing. */
  offer() {
    const p = this.c.bike.pos, dx = p.x - PLACE.x, dz = p.z - PLACE.z;
    return this.root?.visible && !this.rave && Math.abs(this.c.bike.v) < 3 && Math.abs(dx) < 6 && dz > -HALF - 2 && dz < HALF + 13 ? R.OFFER : '';
  }

  /** Answers true if the key was ours. */
  use() {
    if (this.on) { if (this.on.phase === 'fall' || this.on.phase === 'rave') this.on.t = 99; else this.leave(R.LEFT); return true; }
    if (!this.offer()) return false;
    this.enter();
    return true;
  }

  enter() {
    const { bike, ride, sound, ui } = this.c, p = bike.pos;
    this.on = { phase: '', t: 0, n: 0, score: { you: 0, them: 0 }, back: [p.x, p.z, bike.yaw, bike.view, ride.battery], outside: false };
    this.visits++;
    this.dance(false);
    this.raw.view(0);
    this.plate(true);
    [392, 523, 659, 784].forEach((f, i) => sound.ping(f, i > 2 ? .7 : .2, .035, 'sawtooth', i * .16));
    this.ready();
  }

  /** Back on the bike where you left off, with what you had. say: a toast, if there is something to say. */
  leave(say) {
    const m = this.on, { bike, ui } = this.c;
    if (!m) return;
    const [x, z, yaw, view, battery] = m.back;
    this.on = null;
    this.c.ride.battery = battery;
    this.c.show(true);
    this.raw.place(x, z, yaw);
    this.raw.view(view);
    bike.rider(true);
    bike.crank = bike.crank % (Math.PI * 2);
    this.me.hidden = false;
    if (!this.rave) this.home();
    this.plate(false);
    this.c.shown = null; // the meter writes itself again
    ui.hint('');
    if (say) ui.toast(say.title, say.text, say.note, 5200);
    ui.save();
  }

  /** Both knights to their own ends, upright. */
  home() {
    for (const [k, s] of [[this.me, 1], [this.him, -1]]) Object.assign(k, { x: PLACE.x + s * LANE, z: PLACE.z + s * HALF, v: 0, yaw: s > 0 ? 0 : Math.PI, down: 0, up: 1.25, side: 0, empty: 0, wide: 0 });
  }

  /** The score has a dark plate behind it, because a lance goes past. */
  plate(on) { Object.assign(this.c.ui.tripEl.style, on ? { background: '#0009', borderRadius: '10px', padding: '6px 10px' } : { background: '', borderRadius: '', padding: '' }); }

  phase(name) { this.on.phase = name; this.on.t = 0; }

  ready() {
    const m = this.on, { ui } = this.c;
    m.outside = false;
    this.home();
    this.me.hidden = true; // that is you
    this.c.show(true);
    this.c.bike.rider(true);
    this.raw.place(this.me.x, this.me.z, 0);
    m.luck = this.dice();
    m.aim = R.start(m.luck);
    m.clock = m.held = m.said = m.wait = 0;
    ui.toast(R.HERALD[m.n], m.n || m.again ? '' : R.pickOne(R.ENTER, this.visits), '', 5000);
    ui.hint(R.CALL);
    this.phase('ready');
  }

  // ---- a pass down the lists

  play(dt, I, bus) {
    const m = this.on, { bike, ride, ui } = this.c, me = this.me, him = this.him;
    m.t += dt;
    const go = m.phase === 'charge', boost = go && I.sprint;
    if (m.phase === 'ready' && m.t > .7) this.phase('set');
    if (m.phase === 'set') {
      if (I.go) { this.phase('charge'); ui.toastEl.classList.add('off'); ui.hint(R.AIM); }
      else if ((m.held = I.brake ? m.held + dt : 0) > .6) return this.leave(R.LEFT);
      else if ((m.wait += dt) > 8) { m.wait = 0; ui.toast('Your steed is ready', R.WAITING[m.said++ % R.WAITING.length], '', 5000); }
    }
    let slow = 1;
    if (m.phase === 'charge') {
      me.v = R.pace(me.v, { go: true, boost }, dt); // once off, the steed knows the way
      him.v = Math.min(R.bout(m.n).speed, him.v + 2 * dt);
      m.clock += dt;
      const nudge = this.nudge || 0, by = clamp(nudge, -4 * dt, 4 * dt); // a mouse can be quick, a lance cannot
      this.nudge = nudge - by;
      m.hand = damp(m.hand || 0, I.steer, 14, dt);
      m.aim = clamp(R.move(m.aim, m.hand, m.clock, me.v, m.n, m.luck, dt) + by, -.95, .95);
      me.up = him.up = damp(him.up, .03, 3.2, dt);
    } else if (m.phase === 'hit') slow = lerp(.12, .5, ease((m.t - .5) / .5));
    if (m.phase === 'charge' || m.phase === 'hit' || m.phase === 'past') { me.z -= me.v * slow * dt; him.z += him.v * slow * dt; }
    if ((m.phase === 'hit' || m.phase === 'past') && !m.j.them) him.wide = damp(him.wide, 1, 9, dt); // his lance goes past your ear
    if (m.phase === 'charge' && me.z - him.z <= REACH) this.contact();
    else if (m.phase === 'hit' && m.t > .95) this.fall();
    else if (m.phase === 'past' && m.t > 1.9) { m.again = true; this.ready(); }
    else if (m.phase === 'fall') this.falling(dt);
    else if (m.phase === 'rave' && m.t > 7) return this.leave();
    if (!this.on) return;
    // the real bike, on rails. The lances are on the house, and so is the electricity
    const was = ride.battery;
    this.J = Object.assign(this.J || {}, I, { steer: 0, go, sprint: boost, brake: false, skid: false, hop: false, back: false });
    bike.pos.x = me.x; bike.v = m.outside ? 0 : me.v * slow; bike.yaw = 0; bike.look = bike.camPitch = 0;
    this.raw.update(dt, this.J, bus);
    ride.battery = was;
    bike.pos.x = PLACE.x + LANE; bike.pos.z = me.z; bike.yaw = 0; bike.v = m.outside ? 0 : me.v * slow;
  }

  contact() {
    this.c.ui.hint('');
    const m = this.on, { sound } = this.c, j = m.j = R.judge({ aim: m.aim, v: this.me.v, n: m.n, luck: this.dice() });
    this.nudge = 0;
    if (j.you > 0 || j.them > 0) {
      sound.event('bump', 5 + 7 * Math.max(j.you, j.them));
      sound.one('knock', .5, { rate: .7 });
      if (j.you > 0) this.shatter(this.him, j.you);
      if (j.them > 0) this.shatter({ x: this.me.x, z: this.me.z, yaw: 0 }, j.them);
      this.noise(j.result === 'win' ? 1 : .7);
    }
    if (j.result === 'again') { const r = this.report(); this.c.ui.toast(r.title, r.text, r.note, 3200); this.phase('past'); } else this.phase('hit');
  }

  report() { return R.report(this.on.j, this.me.v, this.visits + this.record.hits + this.record.falls + this.on.n); }

  /** Seen from the side of the lists: somebody lies down in the grass. */
  fall() {
    const m = this.on, won = m.j.result === 'win', r = this.report(), { bike, sound, ui } = this.c;
    m.loser = won ? this.him : this.me;
    m.winner = won ? this.me : this.him;
    m.loser.empty = 1;
    m.outside = true;
    m.from = { x: m.loser.x, z: m.loser.z };
    this.record[won ? 'hits' : 'falls']++;
    this.c.show(false);
    bike.rider(false);
    this.me.hidden = false;
    m.score = R.after(m.score, m.j.result);
    this.noise(1);
    sound.one('laugh', .2, { rate: 1.1 });
    ui.toast(r.title, r.text, r.note, 5200);
    ui.save();
    this.phase('fall');
  }

  falling(dt) {
    const m = this.on, L = m.loser, W = m.winner, f = L === this.me ? -1 : 1, t = m.t;
    L.v = damp(L.v, 0, 2.6, dt);
    if (t < .1) L.v = Math.min(L.v, 3.2);
    L.z += f * L.v * dt;
    L.down = t < .45 ? .1 * Math.sin(t * 14) : lerp(.05, 1, ease((t - .45) / .95) ** 1.4);
    L.side = ease((t - .7) / .9);
    if (L.down > .9 && !m.thud) { m.thud = true; this.c.sound.thud(.5); this.noise(.8); }
    W.v = damp(W.v, 2.4, 1.2, dt);
    W.z = clamp(W.z - f * W.v * dt, PLACE.z - HALF, PLACE.z + HALF);
    W.up = damp(W.up, 1.25, 2.5, dt);
    if (t < 4.2) return;
    m.thud = false;
    if (!m.score.over) { m.n++; return this.ready(); }
    const won = m.score.over === 'won', k = this.record, say = R.pickOne(won ? R.WON : R.LOST, won ? k.won : k.lost);
    k[m.score.over]++;
    const note = R.tally(k) || say.note;
    if (!won) { this.later ??= 8; return this.leave({ ...say, note }); }
    const { ui } = this.c;
    ui.toast(say.title, say.text, note, 6500);
    ui.save();
    this.rave = RAVE;
    this.later ??= 12;
    this.dance(true);
    // both of them, in front of the speakers
    [this.me, this.him].forEach((q, i) => Object.assign(q, { x: PLACE.x + (i ? -1.3 : 1.3), z: PLACE.z - 30.4, yaw: Math.PI + (i ? .35 : -.35), v: 0, down: 0, side: 0, empty: 0, up: 1.25 }));
    this.phase('rave');
  }

  board() {
    const m = this.on, text = R.board({ n: m.n, score: m.score, fare: this.c.fare() }), { ui } = this.c;
    if (text !== this.c.shown) ui.tripEl.textContent = this.c.shown = text;
  }

  // ---- the picture

  film(cam, dt) {
    const m = this.on, me = this.me, him = this.him;
    if (m.phase === 'rave') {
      cam.position.set(PLACE.x + Math.sin(m.t * .25) * 2.2, 2.5 + m.t * .1, PLACE.z - 13.5 - m.t * .6);
      cam.lookAt(PLACE.x, 1.35, PLACE.z - 31);
      cam.fov = 56;
    } else if (m.outside) {
      const L = m.loser, s = Math.sign(L.x - PLACE.x), f = L === me ? -1 : 1, z = lerp(m.from.z, L.z, .8);
      cam.position.set(L.x + s * 3, 1.45 + m.t * .05, z + f * 4.1);
      cam.lookAt(L.x + s * .45, .85 - .25 * L.side, z + f * .1);
      cam.fov = 50;
    } else {
      const along = Math.max(.6, me.z - him.z), left = Math.atan2(LANE * 2, along + .4), near = clamp(1 - (along - REACH) / 24, 0, 1), past = him.z > me.z - 1 ? 0 : 1;
      m.turn = damp(m.turn ?? 0, left * .5 * past, 9, dt);
      cam.rotation.y += m.turn;
      cam.rotation.x += .1;
      cam.fov = lerp(42, 66, near ** 1.6);
      if (m.phase === 'hit' && !CALM) { const k = Math.exp(-m.t * 6) * (m.j.them > 0 ? .035 : .015); cam.rotation.z += Math.sin(m.t * 60) * k; cam.rotation.x += Math.sin(m.t * 47) * k * .6; }
      if (m.phase === 'hit' && m.j.result === 'lose') cam.rotation.z -= ease(m.t) * .22; // over you go
    }
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    this.hold(cam);
  }

  /** The lance in your own hand. Its tip is drawn exactly where it is judged: as far beside his shield as `aim` says, seen from your eyes. */
  hold(cam) {
    const m = this.on, L = this.mine, me = this.me, him = this.him;
    L.visible = !m.outside && m.phase !== 'rave';
    if (!L.visible) return;
    L.stump.visible = m.phase === 'hit' && m.j.you > 0;
    L.whole.visible = !L.stump.visible;
    const V = this.v ??= [0, 1, 2].map(() => new THREE.Vector3()), [eye, dir, hand] = V;
    eye.copy(cam.position);
    hand.set(me.x + .31, KERB + 1.13, me.z - .02);
    dir.set(him.x + .34, KERB + 1.3, Math.min(him.z + .27, me.z - 2)).sub(eye).normalize();
    const a = -m.aim / 2.87, c = Math.cos(a), s = Math.sin(a), bob = Math.sin(m.clock * 5.3) * .006 * me.v / 6;
    // held high it leans out of the way; far off it dips a little, so that you can see who is coming
    const up = Math.max(0, me.up - .03), dip = .05 * clamp((me.z - him.z - 6) / 16, 0, 1);
    dir.set(dir.x * c + dir.z * s + up * .22, dir.y + bob - dip + up * .8, -dir.x * s + dir.z * c).normalize();
    // how far along that line is one lance from the hand
    const o = eye.sub(hand), b = o.dot(dir), t = -b + Math.sqrt(Math.max(0, b * b - o.lengthSq() + LANCE * LANCE));
    dir.multiplyScalar(t).add(cam.position);
    L.position.copy(hand);
    L.lookAt(dir.multiplyScalar(-1).add(hand).add(hand)); // the lance points down its own -z
    L.good.visible = m.phase === 'charge' && Math.abs(m.aim) <= R.SHIELD;
  }

  /** The scene, once a frame. Costs one distance when you are elsewhere. */
  stage(cam, dt) {
    if (!this.posts) return;
    const d = Math.hypot(cam.position.x - PLACE.x, cam.position.z - PLACE.z);
    if (!this.root) { if (d < PLACE.build && !this.busy) { this.busy = true; this.build().catch(e => { console.error('joust: ' + e.message); setTimeout(() => { this.busy = false; }, 3000); }); } return; }
    const show = d < PLACE.show;
    if (show !== this.root.visible) { this.root.visible = show; if (!show) { this.quiet(); this.dance(false); this.home(); } }
    if (!show) return;
    this.time += dt;
    this.cheer = damp(this.cheer, this.rave ? 1 : 0, this.rave ? 3 : .75, dt);
    if (this.rave) this.party(dt, d);
    if (this.dancing && !this.on) this.mind(this.c.bike.pos);
    this.pose(dt);
    this.draw(cam, dt);
    this.splinter(dt);
    this.listen(d);
    if (this.later > 0 && !this.on && (this.later -= dt) <= 0) this.c.ui.toast(R.APP.title, R.APP.text, R.APP.note, 6000);
    if (!this.met && d < 40 && !this.on && this.c.ui.on) { this.met = this.record.found = true; this.pin(); const o = R.officers(Math.floor(this.dice() * 9)); this.c.ui.toast(o.title, o.text, o.note, 5500); }
  }

  async build() {
    forget(); // models of our own: the town drops the numbers behind its copies once they are drawn, and the red bike is repainted from them
    const [knight, bike, lists, whole, snapped] = await Promise.all([model('joust_knight'), model('citrus_bike'), model('joust_lists', 0, false), ...[false, true].map(snapped => K.compile({ meta: { id: 'joust_lance' }, build: k => ({ parts: lance(k, false, snapped) }) }))]);
    const root = new THREE.Group(), M = K.materials(), src = this.c.traffic.people.crowd;
    root.name = 'joust';
    const scene = K.single(lists);
    scene.position.set(PLACE.x, KERB, PLACE.z);
    root.add(scene);
    this.me = { color: GREEN }; this.him = { color: RED };
    this.home();
    this.riders = new K.Crowd(root, knight, 2);
    this.greens = new K.Crowd(root, bike, 1);
    this.reds = new K.Crowd(root, { ...bike, list: bike.list.map(p => ({ ...p, geo: repaint(p) })) }, 1);
    const mine = this.mine = new THREE.Group(), good = mine.good = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10).scale(.066, .066, .09).toNonIndexed(), M.signal);
    K.paint(good.geometry, 0x35e02a);
    good.position.z = -LANCE;
    mine.whole = K.single(whole); mine.stump = K.single(snapped);
    mine.add(good, mine.whole, mine.stump);
    root.add(mine);
    this.gather(root, src, M);
    this.lights(root);
    // splinters of balsa
    const n = 36, bits = this.bits = new THREE.InstancedMesh(K.box(.02, .012, .13, 0xffffff), M.cloth, n);
    bits.list = [];
    for (let i = 0; i < n; i++) bits.setColorAt(i, new THREE.Color(i % 2 ? 0xc22a26 : 0xeee6d2));
    bits.frustumCulled = false;
    root.add(bits);
    mine.visible = bits.visible = false;
    this.pose(0);
    await this.c.world.prepare?.(root); // the graphics card gets ready in the background, so that nothing stutters
    root.visible = false;
    this.c.scene.add(root);
    this.root = root;
  }

  /** The onlookers: the town's own bodies and pictures, drawn a second time with places and poses of their own. */
  gather(root, src, M) {
    const S = this.crowd = new Crowd([], [], this.folk.length), top = src.tex[0].image.depth - 1;
    Object.assign(HOLD, { // three things only this crowd does with its arms
      cheer: { p: [.12, .4, .1], n: [-.4, .1, .9], e: [1, -.3, -.2], f: [0, 1, .1] },
      clap: { p: [-.17, -.1, .3], n: [-1, 0, .1], e: [.8, -.9, -.2], f: [-.1, .75, .6] },
      point: { p: [.02, .02, .52], n: [0, -1, 0], e: [.5, -1, -.2], f: [0, .1, 1] },
    });
    S.geometry.dispose();
    for (const t of [...S.tex, S.weave]) t.dispose();
    Object.assign(S, { geometry: src.geometry, tex: src.tex, weave: src.weave, items: src.items, name: 'joust-crowd' });
    for (const m of [S.material, S.customDepthMaterial]) { const was = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { was(s, r); s.uniforms.pTop.value = top; }; }
    const dress = { squire: { top: 0xd8c9a0, jacket: 0x6a4a2c, bottom: 0x3b3f2a, shoes: 0x3a2417 }, jester: { top: 0xc4202c, bottom: 0xe3b21f, shoes: 0x2a7a3c, acc: 0xe3b21f }, officer: { top: 0x14161c, bottom: 0x14161c, shoes: 0x0c0c0d } }, slots = ['fix', 'skin', 'hair', 'top', 'jacket', 'bottom', 'shoes', 'acc', 'acc2'], col = new THREE.Color();
    for (const p of this.folk) {
      const b = p.body = src.bodies.find(q => q.id === p.id) || src.bodies[0], r = i => hash(p.n, i), pal = palette(b.id, Math.floor(r(11) * looks(b.id)), Math.floor(r(12) * 997));
      for (const [k, hex] of Object.entries(dress[p.who] || {})) { col.set(hex); pal.splice(slots.indexOf(k) * 4, 3, col.r, col.g, col.b); }
      S.colours(p.n, pal);
      p.scale = .95 + r(13) * .1;
      p.calm = p.who === 'jester' ? null : p.hold || [null, 'phone', 'folded', 'coffee', 'phone', 'pocket', 'hip', null][Math.floor(r(14) * 8)];
      p.keen = p.who === 'officer' ? 0 : r(15);
      p.s = { ph: 0, v: 0, go: 0, seed: r(16) * 10, scale: p.scale, gait: 1, stoop: CAST[b.id].stoop || 0, sway: 1, look: 0, nod: 0, gest: 0, up: 1 };
      p.hop = 0;
      if (p.who) { p.hat = new THREE.Mesh(hat(p.who, p.n), M.cloth); p.hat.matrixAutoUpdate = false; p.hat.castShadow = true; root.add(p.hat); }
    }
    root.add(S);
  }

  /** People: where they look, whether they cheer, and which of three levels of detail they get. */
  draw(cam, dt) {
    const C = this.crowd, e = cam.matrixWorld.elements, ex = e[12], ez = e[14], fx = -e[8], fz = -e[10], fl = Math.hypot(fx, fz) || 1, m = this.on, t = this.time, beat = t * BPM / 60;
    const fz0 = this.rave ? PLACE.z - 30 : m ? (this.me.z + this.him.z) / 2 : PLACE.z + Math.sin(t * .13) * 18, fx0 = PLACE.x, charge = m?.phase === 'charge';
    this.ring = ((this.ring || 0) + 1) % 4;
    C.begin();
    let near = 0;
    for (const p of this.folk) {
      const d = p.d = Math.hypot(p.x - ex, p.z - ez), ahead = ((p.x - ex) * fx + (p.z - ez) * fz) / fl, seen = ahead > -1.5, S = p.s, jester = p.who === 'jester', wild = jester ? Math.max(.6, this.cheer) : this.cheer * (.35 + p.keen);
      const hop = p.keen && wild > .5 && !p.body.id.startsWith('old') ? this.rave ? Math.abs(Math.sin((beat + (p.keen < .3 ? .5 : 0)) * Math.PI)) * .13 : Math.abs(Math.sin(t * 7 + p.n)) * .1 * (wild - .4) : 0;
      p.hop = damp(p.hop, hop, 24, dt);
      p.excited = damp(p.excited || 0, wild > .5 ? 1 : 0, 6, dt);
      if (!seen && d > 12) { if (p.hat) p.hat.visible = false; continue; }
      const lod = d < 8 && near < 5 ? 0 : d < 26 ? 1 : 2;
      if (!lod) near++;
      if (!p.drawn || (p.n + this.ring) % (d < 14 ? 1 : d < 30 ? 2 : 4) === 0) {
        const at = Math.atan2(fx0 - p.x, -(fz0 - p.z)), clap = p.keen > .55 && p.keen < .8, arms = p.excited > .5 ? clap ? 'clap' : 'cheer' : p.calm;
        S.t = t + p.n * 3;
        S.L = p.excited > .5 ? arms : arms === 'phone' || arms === 'coffee' || arms === 'call' ? null : arms;
        S.R = p.dj && !this.rave ? 'table' : p.excited > .5 && p.calm === 'phone' ? 'phone' : arms;
        if (p.dj) S.L = 'table';
        S.look = damp(S.look, clamp(-angleTo(p.yaw, at), -1.1, 1.1), 5, dt * 2);
        S.twist = S.look * .25;
        S.nod = this.rave && p.excited > .5 ? .12 * Math.sin(beat * Math.PI * 2) : charge ? -.02 : 0;
        S.tilt = jester ? .2 * Math.sin(t * 3) : 0;
        S.lean = charge && p.keen > .4 ? .1 : 0;
        solve(p.body, S, C.bonesOf(p.n));
        p.drawn = true;
      }
      const y = KERB + p.hop, yaw = p.yaw + (jester ? .5 * Math.sin(t * 1.7) : 0);
      C.place(p.n, p.x, y, p.z, yaw, p.scale, 1, p.body.layer);
      if (seen) { C.add(C.main, p.body.lods[lod], p.n); if (d < 40) { const held = S.R === 'phone' || S.R === 'call' ? 'phone' : S.R === 'coffee' ? 'coffee' : null; if (held) C.add(C.main, C.items[held], p.n); } }
      if (d < 26) C.stand(p.n, p.body, Math.min(1, (26 - d) / 10) * (1 - p.hop * 4));
      if (d < 42) C.add(C.dark, p.body.lods[2], p.n);
      if (p.hat) this.wear(p, y, yaw);
    }
    C.end();
  }

  /** The far half of the crowd goes to the speakers, or back to the ropes. Only ever done between two camera shots, or out of sight. */
  dance(on) {
    if (on === !!this.dancing) return;
    this.dancing = on;
    const spots = [];
    for (let i = 0; on && i < 400 && spots.length < 34; i++) { const s = [(hash(i, 21) - .5) * 9, -28.4 + hash(i, 22) * 6.6]; if (spots.every(q => Math.hypot(q[0] - s[0], q[1] - s[1]) > .95)) spots.push(s); }
    for (const p of this.folk) {
      p.home ??= [p.x, p.z, p.yaw];
      const s = on && !p.who && !p.dj && p.home[1] < PLACE.z - 3 && spots.pop();
      [p.x, p.z, p.yaw] = s ? [PLACE.x + s[0], PLACE.z + s[1], (hash(p.n, 23) - .5) * 1.6] : p.home;
      p.out = !!s;
      p.drawn = false;
    }
  }

  /** You cannot ride through a dancer: they are somewhere the map does not know about. */
  mind(pos) {
    for (const p of this.folk) { if (!p.out) continue; const x = pos.x - p.x, z = pos.z - p.z, d = Math.hypot(x, z); if (d < .6 && d > .01) { pos.x = p.x + x / d * .6; pos.z = p.z + z / d * .6; this.c.bike.v *= .8; } }
  }

  /** Puts a hat on the bone of the head. */
  wear(p, y, yaw) {
    const B = this.crowd.bonesOf(p.n), o = 5 * 12, h = p.body.J[5], A = this.A ??= new THREE.Matrix4();
    p.hat.visible = true;
    p.hat.matrix.makeRotationY(-yaw).setPosition(p.x, y, p.z);
    p.hat.matrix.multiply(A.makeScale(p.scale, p.scale, p.scale)).multiply(A.set(B[o], B[o + 1], B[o + 2], B[o + 3], B[o + 4], B[o + 5], B[o + 6], B[o + 7], B[o + 8], B[o + 9], B[o + 10], B[o + 11], 0, 0, 0, 1)).multiply(A.makeTranslation(h[0], p.body.H, h[2]));
    p.hat.matrixWorldNeedsUpdate = true;
  }

  /** Both knights and their bikes. */
  pose(dt) {
    const t = this.time, items = [], bikes = [[], []];
    [this.me, this.him].forEach((k, i) => {
      k.roll = ((k.roll || 0) + (k.v || 0) * dt / .31) % 628;
      k.crank = ((k.crank || .6) + (k.v > .3 && !k.down ? clamp(k.v * .95, 2, 7) : 0) * dt) % (Math.PI * 200);
      if (k.hidden) return;
      const f = i ? 1 : -1, right = i ? -1 : 1, gap = Math.max(1, Math.abs(this.me.z - this.him.z) - .32), sway = this.rave && !this.on?.loser?.down ? .09 * Math.sin(t * BPM / 60 * Math.PI) : 0, y = KERB + .2 * k.down, idle = k.v < .3 && !k.down ? .012 * Math.sin(t * 1.4 + i) : 0;
      bikes[i].push({ x: k.x, y, z: k.z, yaw: k.yaw, roll: -1.36 * k.down + sway + idle, state: { steer: k.down * .5, roll: k.roll, crank: k.crank } });
      // he parts from the bike a little on the way down, and ends up beside it
      items.push({ x: k.x + right * .62 * k.side, y: y + .05 * k.side, z: k.z + f * .35 * k.side, yaw: k.yaw, roll: -1.36 * k.down - .12 * k.side + sway * 1.6 + idle, color: k.color, state: { crank: k.crank, fly: clamp(k.v / 9, 0, 1) * (1 - k.down), lift: k.up + .32 * (k.wide || 0), yaw: Math.atan2(LANE * 2 - .04, gap) * (k.up < .6 ? 1 : .2) * (1 - .8 * (k.wide || 0)), empty: k.empty } });
    });
    this.riders.items = items; this.riders.pose(t, true);
    this.greens.items = bikes[0]; this.greens.pose(t, true);
    this.reds.items = bikes[1]; this.reds.pose(t, true);
  }

  shatter(k, force) {
    const B = this.bits, f = k.yaw ? 1 : -1, right = k.yaw ? -1 : 1, x = k.x - right * .34, z = k.z + f * .3;
    B.visible = true;
    for (let i = 0; i < 18; i++) { if (B.list.length >= B.count) B.list.shift(); const r = q => this.dice() * 2 * q - q; B.list.push({ x: x + r(.1), y: KERB + 1.3 + r(.12), z: z + r(.1), vx: r(2.6), vy: 1.2 + r(1.8), vz: f * 1.4 + r(2.4), a: r(3), b: r(3), w: r(9) * force, t: 0 }); }
  }

  splinter(dt) {
    const B = this.bits, slow = this.on?.phase === 'hit' ? .22 : 1, o = this.o ??= new THREE.Object3D();
    if (!B.visible) return;
    dt *= slow;
    for (let i = 0; i < B.count; i++) {
      const p = B.list[i];
      if (p) { p.t += dt; if (p.y > KERB + .02) { p.vy -= 7 * dt; p.x += p.vx * dt; p.y = Math.max(KERB + .02, p.y + p.vy * dt); p.z += p.vz * dt; p.a += p.w * dt; } o.position.set(p.x, p.y, p.z); o.rotation.set(p.y > KERB + .03 ? p.a : 0, p.b, 0); o.scale.setScalar(clamp(9 - p.t, 0, 1)); } else o.scale.setScalar(0);
      o.updateMatrix();
      B.setMatrixAt(i, o.matrix);
    }
    B.instanceMatrix.needsUpdate = true;
    B.list = B.list.filter(p => p.t < 9);
    if (!B.list.length) B.visible = false;
  }

  // ---- the rave. No lamps: another lamp would rebuild every shader. These are bright shapes that add to what is behind them

  lights(root) {
    const glow = (o = {}) => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, ...o }), make = (g, m, n) => { const q = new THREE.InstancedMesh(g, m, n); q.frustumCulled = false; for (let i = 0; i < n; i++) q.setColorAt(i, new THREE.Color(0x111214)); root.add(q); return q; };
    const N = 8, fade = (g, f) => { const p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) c.fill(f(p.getX(i), p.getY(i), p.getZ(i)), i * 3, i * 3 + 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; };
    this.cans = make(new THREE.CylinderGeometry(.13, .1, .26, 12), new THREE.MeshBasicMaterial(), N);
    this.beams = make(fade(new THREE.CylinderGeometry(.08, 1.5, 15, 14, 6, true).translate(0, -7.5, 0), (x, y) => (1 + y / 15) ** 2), glow({ side: THREE.DoubleSide, vertexColors: true }), N);
    this.pools = make(fade(new THREE.RingGeometry(0, 1, 24, 5).rotateX(-Math.PI / 2), (x, y, z) => (1 - Math.min(1, Math.hypot(x, z))) ** 1.5), glow({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), 14);
    const o = new THREE.Object3D();
    for (let i = 0; i < N; i++) { o.position.set(PLACE.x + (i - 3.5) * .95, KERB + 2.86, PLACE.z - 33.3); o.rotation.set(-.6, 0, 0); o.updateMatrix(); this.cans.setMatrixAt(i, o.matrix); }
    const w = this.wash = document.createElement('div');
    w.style.cssText = 'position:absolute;inset:0;pointer-events:none;display:none';
    this.c.ui.root.prepend(w);
  }

  party(dt, d) {
    const t = this.time, left = this.rave = Math.max(0, this.rave - dt), beat = t * BPM / 60, k = ease(left / 2) * (CALM ? .6 : 1), col = this.col ??= new THREE.Color(), o = this.o ??= new THREE.Object3D(), pulse = CALM ? .7 : .55 + .45 * (1 - beat % 1);
    for (let i = 0; i < 8; i++) {
      col.setHSL((i * .37 + Math.floor(beat / 2) * .13) % 1, 1, .5);
      this.cans.setColorAt(i, col.clone().multiplyScalar(.1 + 2.4 * k * pulse));
      this.beams.setColorAt(i, col.multiplyScalar(.42 * k * pulse));
      o.position.set(PLACE.x + (i - 3.5) * .95, KERB + 2.8, PLACE.z - 33.2); o.scale.setScalar(1); o.rotation.set(-1.18 + .2 * Math.sin(t * 1.1 + i), 0, .75 * Math.sin(t * .8 + i * .9), 'ZXY'); o.updateMatrix();
      this.beams.setMatrixAt(i, o.matrix);
    }
    for (let i = 0; i < 14; i++) {
      col.setHSL((i * .29 + t * .06) % 1, 1, .5).multiplyScalar(.75 * k * pulse);
      this.pools.setColorAt(i, col);
      o.rotation.set(0, 0, 0); o.position.set(PLACE.x + Math.sin(t * .7 + i * 2.1) * 4.6, KERB + .05, PLACE.z - 26 + i * 3.6 + Math.cos(t * .9 + i) * 2); o.scale.setScalar(2.1 + .5 * Math.sin(i)); o.updateMatrix();
      this.pools.setMatrixAt(i, o.matrix);
    }
    for (const q of [this.cans, this.beams, this.pools]) { q.instanceColor.needsUpdate = q.instanceMatrix.needsUpdate = true; }
    this.beams.visible = this.pools.visible = left > 0;
    const w = this.wash.style, by = k * clamp(1 - (d - 25) / 45, 0, 1) * (this.c.ui.on ? 1 : 0);
    w.display = by > .01 ? '' : 'none';
    w.background = `radial-gradient(ellipse at 50% 45%, transparent 30%, hsl(${Math.round(t * 40) % 360} 95% 45% / ${(.26 * by).toFixed(2)}))`;
    // a kick, a hat and four notes, made with the sounds the game has
    const step = Math.floor(beat * 2);
    if (step !== this.step && left > 1) {
      this.step = step;
      const { sound } = this.c, g = clamp(18 / Math.max(18, d), 0, 1) ** 1.4;
      if (step % 2 === 0) { sound.ping(52, .2, .3 * g, 'sine'); sound.ping(96, .06, .12 * g, 'sine'); } else sound.one('gear', .1 * g, { rate: 2.1, send: 0 });
      sound.ping([110, 110, 131, 110, 98, 98, 147, 131][step % 8], .16, .035 * g, 'sawtooth');
      if (step % 16 > 11) sound.ping([440, 523, 587, 659][step % 4], .22, .018 * g, 'square');
    }
    if (!left) this.quiet();
  }

  // ---- what it sounds like

  noise(k) {
    this.cheer = Math.max(this.cheer, k);
    for (let i = 0; i < 3; i++) this.c.sound.ears?.once('laugh', PLACE.x + (i - 1) * 6, this.on ? this.me.z - 3 : PLACE.z, { gain: .3 * k, ref: 9, far: 160, rate: .85 + .22 * i, at: i * .13 });
  }

  /** The murmur you can follow from the street. */
  listen(d) {
    const { m, ears } = this.c.sound;
    if (!m || ears?.x === undefined) return; // no ears yet on the first frame with sound
    const h = ears.hear(PLACE.x, PLACE.z + clamp(this.c.bike.pos.z - PLACE.z, -22, 22), 13, 190);
    m.set('pub', h.gain * (.3 + .5 * this.cheer), 1 + .06 * this.cheer, Math.max(1500, h.low), m.dry, d < 12 ? 0 : h.pan * .7, .2);
  }

  quiet() {
    this.rave = 0;
    if (this.wash) { this.wash.style.display = 'none'; this.beams.visible = this.pools.visible = false; for (let i = 0; i < 8; i++) this.cans.setColorAt(i, new THREE.Color(0x111214)); this.cans.instanceColor.needsUpdate = true; }
    this.c.sound.m?.set('pub', 0);
  }
}

/** The Red Knight's own Citrus: green becomes red, white becomes blue. It is still, legally, a Citrus. */
function repaint(p) {
  if (p.slot !== 'uber') return p.geo;
  const g = p.geo.clone(), c = g.attributes.color, red = new THREE.Color(0xb3141c), blue = new THREE.Color(0x1f4fae);
  for (let i = 0; i < c.count; i++) {
    const r = c.getX(i), v = c.getY(i), b = c.getZ(i), to = v > .06 && v > 2 * r && v > 2 * b ? red : Math.min(r, v, b) > .5 ? blue : null, k = to === red ? Math.min(1.2, v / .7) : 1;
    if (to) c.setXYZ(i, to.r * k, to.g * k, to.b * k);
  }
  return g;
}

/** Hats, standing on the top of the head at the origin. */
function hat(who, n) {
  const P = [], { cyl, ball, lathe, body } = K;
  if (who === 'officer') P.push(cyl(.118, .112, .055, 0x14161b, 18, 0, -.045, 0), cyl(.1135, .1135, .024, 0x2b62b5, 18, 0, -.06, 0), lathe([[0, .012], [.13, 0], [.135, -.012], [.115, -.022]], 0x14161b, 18, 0, -.004, 0), K.put(cyl(.1, .1, .008, 0x0c0d10, 18), { at: [0, -.072, -.055], rot: [-.25, 0, 0], scale: [.95, 1, 1] }));
  else if (who === 'squire') P.push(lathe([[.118, -.09], [.12, -.05], [.1, .01], [.05, .045], [0, .05]], 0x3f5a34, 16), K.put(lathe([[.112, 0], [.155, .02], [.15, .03], [.11, .012]], 0x35502c, 16), { at: [0, -.09, 0], scale: [.9, 1, 1.25] }), K.put(body([{ at: [0, 0, 0], r: .004 }, { at: [0, .1, .05], r: [.016, .004] }, { at: [0, .16, .13], r: .003 }], 0xc23a2a, 6), { at: [.1, -.06, .02] }));
  else for (const [s, hex] of [[-1, 0xc4202c], [1, 0xe3b21f]]) { // the jester: two horns and a bell on each
    P.push(lathe([[.119, -.1], [.12, -.04], [.095, .02], [0, .045]], hex, 9).applyMatrix4(new THREE.Matrix4().makeRotationY(s > 0 ? 0 : Math.PI)), body([{ at: [s * .03, -.02, 0], r: [.075, .085] }, { at: [s * .13, .06, 0], r: .055 }, { at: [s * .23, .05, 0], r: .035 }, { at: [s * .29, -.03, 0], r: .012 }], hex, 10), ball(.024, 0xe9c447, s * .295, -.055, 0));
  }
  const g = K.merge(P.map(q => q.index ? q.toNonIndexed() : q));
  g.computeBoundingSphere();
  return g;
}
