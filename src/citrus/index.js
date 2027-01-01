// Citrus: a dockless e-bike you can leave anywhere, chosen in the menu under Ride. It costs money by the minute and says so.
// Off, it changes nothing. On, it steps in front of a few methods of the bike, the game and the display, and stop() gives everything back.
import { hash } from '../data.js';
import * as R from './rules.js';
import { JOUST } from './mode.js';
import { Joust, PLACE } from './joust.js';

const AROUND = 170; // metres: how far ahead abandoned bikes are put out
const KEYS = { 'Stand on the pedals': 'Motor boost, which eats the battery', 'Dock, hire again, get back on, or take the Tube': 'Swap, leave the bike or get back on' };

export class Citrus {
  /** game: { scene, ui, bike, streets, props, traffic, world, game, sound } */
  constructor(game) {
    Object.assign(this, game);
    this.on = this.want = false;
    this.parked = [];
    this.seen = new Set();
    this.scan = 0;
    this.left = null; // or where the bike was left, and the bill
    const saved = this.ui.saved;
    this.score = saved.citrus = Object.assign({ spent: 0, dumped: 0 }, saved.citrus);
    this.wrap();
    this.joust = new Joust(this); // somewhere in the east there is a field
  }

  /** Off whatever it was and onto a Citrus, on the spot. Answers false if it did not come to that. may: asked again once the bike has loaded, for by then she may have docked or fallen. */
  async start(may = () => true) {
    const still = () => this.want && may();
    this.want = true;
    const ready = await this.bike.ride('citrus_bike', o => this.world.prepare?.(o), still);
    if (!ready || !this.want || this.on) return false;
    this.fleet ??= await this.world.add('citrus_bike', this.parked, { near: 16, far: 170, maxNear: 14, maxFar: 160 });
    if (!still()) { this.bike.ride('boris_bike'); return false; }
    this.on = this.ui.isCitrus = true;
    this.ui.tripEl.style.cssText = 'white-space:pre-line;text-align:right';
    this.joust.open(true);
    this.newRide({ battery: 74, hacked: false });
    return true;
  }

  /** Back to the bikes with docks. What this ride cost is still owed. */
  stop() {
    this.want = false;
    if (!this.on) return;
    if (this.left) { this.left = null; this.ui.receipt(null); this.ui.riding(true); } else this.pay();
    this.joust.open(false);
    this.on = this.ui.isCitrus = false;
    this.show(true);
    this.bike.rider(true);
    this.bike.ride('boris_bike');
    this.parked.length = 0;
    this.seen.clear();
    this.tidy();
    this.ui.tripEl.style.cssText = '';
    this.ui.ts = this.shown = null;
    if (this.ui.h0?.includes('kbd')) this.ui.hint('');
    this.ui.save();
  }

  /** Everything that is different on a Citrus. */
  wrap() {
    const { bike, game, ui } = this, place = bike.place.bind(bike);
    const ride = bike.update.bind(bike), look = bike.camera.bind(bike), rules = game.update.bind(game), near = game.near.bind(game), trip = ui.trip.bind(ui), open = ui.open.bind(ui);

    bike.update = (dt, I, bus) => {
      if (!this.on) return ride(dt, I, bus);
      if (this.left) { I.go = I.hop = I.sprint = false; I.steer = 0; bike.v = 0; }
      ride(dt, I, bus);
      if (!this.left) this.motor(dt, I);
    };
    bike.camera = (cam, dt, I) => { if (this.left) this.orbit(cam, dt); else look(cam, dt, I); };
    bike.place = (x, z, yaw) => { place(x, z, yaw); if (this.left) this.newRide({ battery: 60, hacked: false }); }; // went somewhere by the map: a bike is waiting
    game.near = (x, z) => this.on ? null : near(x, z); // no docks
    game.update = (dt, t, riding, off) => {
      if (this.on) game.trip.told = true; // the half-hour warning belongs to the other bikes
      const news = rules(dt, t, riding, off);
      if (this.on) this.update(dt, riding, off);
      return news;
    };
    ui.trip = T => this.on ? this.meter() : trip(T);
    ui.open = tab => { open(tab); if (this.on) this.menu(); };
    for (const k of ['mapOn', 'finder']) { const was = ui[k].bind(ui); ui[k] = on => { if (on && this.left) ui.receipt(null); return was(on); }; } // the bill waits until she is back
  }

  /** What the menu says differently. */
  menu() {
    const { ui, score } = this, p = ui.panel;
    for (const b of p.querySelectorAll('nav button')) if (b.textContent === 'Bike') b.remove(); // the paint shop: Citrus comes in Citrus
    if (ui.tab === 'keys') for (const li of p.querySelectorAll('.keys li')) { const words = li.lastChild; if (KEYS[words.textContent]) words.textContent = KEYS[words.textContent]; }
    if (ui.tab === 'ride') for (const [n, t] of [[score.dumped, 'bikes abandoned'], [R.money(score.spent), 'spent on Citrus']]) { const li = document.createElement('li'), b = document.createElement('b'); b.textContent = n; li.append(b, t); p.querySelector('.stats').append(li); }
  }

  /** Nothing the bike runs into matters: it is parked, or the joust decides who falls. */
  get busy() { return !!this.left || !!this.joust.on; }

  // ---- riding

  newRide({ battery, hacked }) {
    this.ride = { t: 0, battery, hacked, click: 0 };
    this.left = null;
    this.show(true);
    this.bike.rider(true);
    this.ui.receipt(null);
    this.ui.riding(true);
  }

  /** Hides the bike but not its lamp: one light fewer would rebuild every shader. */
  show(on) {
    const b = this.bike;
    for (const o of b.m ? [b.m] : [b.simple, b.rw, b.cr, b.simpleHead, b.fw]) o.visible = on;
  }

  motor(dt, I) {
    const { bike, ride } = this, boost = I.sprint && I.go, had = ride.battery > 0;
    ride.battery = R.drain(ride.battery, dt, { go: I.go, boost, hacked: ride.hacked });
    if (had && ride.battery <= 0) this.ui.toast('Battery flat', 'You are now pedalling 35 kilos of someone else’s business model.', 'Leave it, or swap for another');
    const top = R.topSpeed({ battery: ride.battery, boost, hacked: ride.hacked });
    if (I.go && !I.brake && bike.air <= 0 && bike.v < top && (ride.hacked || ride.battery > 0)) bike.v = Math.min(top, bike.v + (boost || ride.hacked ? 3.2 : 1.4) * dt);
    if (bike.v > top) bike.v = Math.max(top, bike.v - 9 * dt);
    if (ride.hacked && bike.v > 1 && (ride.click += dt * bike.v) > 2.2) { ride.click = 0; this.sound.event('gear', 2); }
  }

  /** off: the rider has come off and is on foot. The fare runs on. */
  update(dt, riding, off) {
    if (JOUST && !this.started) { this.started = true; this.bike.place(PLACE.x, PLACE.z + 38, 0); }
    const p = this.bike.pos;
    if (this.left) {
      p.x = this.left.x; p.z = this.left.z; // passing cars push whatever stands in the road
      if (riding && this.ui.rec.classList.contains('off')) this.receipt(); // came back from the menu, the map or the camera
      return;
    }
    if (riding) this.ride.t += dt;
    if (this.joust.on) return; // the police wait, the fare does not
    if ((this.scan -= dt) <= 0) { this.scan = .5; this.scatter(p.x, p.z); }
    if (!off) this.prompt();
  }

  meter() {
    const { ride, ui } = this, n = ui.online || 0;
    if (this.left) return;
    const text = (ride.hacked ? 'Hacked. Free. Loud.' : `${Math.ceil(ride.battery)}% · ${R.money(R.fare(ride.t))}`) + (n > 1 ? `\n${n} riding` : '');
    if (text !== this.shown) ui.tripEl.textContent = this.shown = text;
  }

  fare() { return R.money(R.fare(this.ride.t, this.ride.hacked)); }

  // ---- bikes left all over the pavement

  /** Puts bikes out along streets that have just come near. Always the same ones in the same places. */
  scatter(x, z) {
    const S = this.streets;
    let fresh = false;
    for (const i of S.grid.near(x, z, AROUND)) {
      const e = S.segs[i][0];
      if (this.seen.has(e)) continue;
      this.seen.add(e);
      if (S.rank[e] > 6 || S.len[e] < 25 || hash(e, 301) > .3) continue;
      const n = 1 + Math.floor(hash(e, 302) ** 2 * 5), side = hash(e, 303) < .5 ? 1 : -1, from = S.len[e] * (.2 + hash(e, 304) * .5);
      for (let k = 0; k < n; k++) {
        const o = S.at(e, from + k * .85), off = S.w[e] / 2 + 1 + hash(e, 310 + k) * .5, bx = o.x - o.dz * off * side, bz = o.z + o.dx * off * side;
        if (S.surface(bx, bz) !== 1 || S.resolve({ x: bx, z: bz }, .5)) continue;
        this.drop(bx, bz, Math.atan2(o.dx, -o.dz) + Math.PI / 2 + (hash(e, 320 + k) - .5) * 1.1, {
          battery: Math.round(12 + hash(e, 330 + k) * 85), hacked: hash(e, 340 + k) < .1, fallen: hash(e, 350 + k) < .28,
        });
        fresh = true;
      }
    }
    if (fresh) this.tidy();
  }

  drop(x, z, yaw, { battery, hacked, fallen }) {
    const y = this.streets.height(x, z);
    const b = { x, z, yaw, y: fallen ? y + .2 : y, roll: fallen ? 1.42 : 0, state: { steer: fallen ? .5 : .2 }, battery, hacked };
    this.parked.push(b);
    return b;
  }

  tidy() { if (this.fleet) { this.fleet.regrid(); this.fleet.dirty = true; } }

  nearest(max, not) {
    const p = this.bike.pos;
    let best = null, bd = max;
    for (const b of this.parked) { if (b === not) continue; const d = Math.hypot(b.x - p.x, b.z - p.z); if (d < bd) { bd = d; best = b; } }
    return best;
  }

  // ---- the E key

  prompt() {
    const { ui, bike } = this, key = '<kbd class="tap">E</kbd> ';
    const slow = Math.abs(bike.v) < 1.2, other = slow && this.nearest(3);
    const text = this.joust.offer() || (other ? `Swap for this one (${other.hacked ? 'it is clicking' : other.battery + '%'})` : slow && this.ride.t > 6 ? 'Leave it here' : '');
    if (text) ui.hint(key + text); else if (ui.h0?.startsWith(key)) ui.hint('');
  }

  /** Answers true if the key was ours. */
  use() {
    if (!this.left && this.joust.use()) return true;
    if (this.left) { this.next(); return true; }
    if (Math.abs(this.bike.v) >= 1.2) return true;
    const other = this.nearest(3);
    if (other) { this.pay(); this.leave(); this.take(other); } else this.finish();
    return true;
  }

  pay() {
    const cost = R.fare(this.ride.t, this.ride.hacked);
    this.score.spent = R.round(this.score.spent + cost);
    return cost;
  }

  leave() {
    const { bike, ride } = this, p = bike.pos;
    this.score.dumped++;
    const b = this.drop(p.x, p.z, bike.yaw, { battery: Math.round(ride.battery), hacked: ride.hacked, fallen: false });
    this.tidy();
    return b;
  }

  take(b) {
    this.parked.splice(this.parked.indexOf(b), 1);
    this.tidy();
    this.bike.place(b.x, b.z, b.yaw);
    this.newRide(b);
    this.sound.ping(880, .15, .06);
    this.ui.toast(b.hacked ? 'It was already unlocked' : 'Unlocked', b.hacked ? 'Click click click click click.' : `${R.money(R.UNLOCK)} to unlock, ${Math.round(R.PER_MINUTE * 100)}p a minute. A Citrus minute is ${R.MINUTE} seconds.`, b.hacked ? 'No fare. No limits. No bearings.' : `${b.battery}% battery`, 4200);
    this.ui.save();
  }

  finish() {
    const p = this.bike.pos, S = this.streets;
    const dock = this.props.docks.some(d => Math.hypot(d.x - p.x, d.z - p.z) < 14);
    const spot = R.parking(S.surface(p.x, p.z), dock), t = this.ride.t, cost = this.pay();
    this.score.spent = R.round(this.score.spent + spot.fine);
    const b = this.leave();
    this.left = { x: p.x, z: p.z, b, turn: 0, bill: { spot, t, cost } };
    this.show(false);
    this.bike.rider(false);
    this.ui.riding(false);
    this.ui.hint('');
    this.sound.thud(.5);
    this.ui.save();
    this.receipt();
  }

  next() {
    const b = this.nearest(400, this.left.b) || this.left.b;
    this.left = null;
    this.take(b);
  }

  receipt() {
    const { spot, t, cost } = this.left.bill, box = this.ui.rec;
    this.ui.riding(false);
    const make = (tag, text, to = box) => { const e = document.createElement(tag); e.textContent = text; to.append(e); return e; };
    box.replaceChildren();
    make('h2', 'Thanks for riding Citrus');
    const list = make('ul', '');
    const row = (a, b) => { const li = make('li', '', list); make('span', a, li); li.append(b); };
    row('Ride', R.time(t));
    row('Citrus minutes', String(Math.max(1, Math.ceil(t / R.MINUTE))));
    row('Fare', R.money(cost));
    row('Parked', spot.where);
    row('Parking fine', R.money(spot.fine));
    row('Bikes abandoned', String(this.score.dumped));
    make('p', spot.verdict);
    const go = make('div', '');
    go.className = 'go';
    const again = make('button', 'Unlock another', go);
    again.className = 'main';
    again.onclick = () => this.next();
    box.classList.remove('off');
    again.focus({ preventScroll: true });
  }

  orbit(cam, dt) {
    const L = this.left, a = L.b.yaw + 2.4 + Math.sin((L.turn += dt) * .16) * .5, p = { x: L.x + Math.sin(a) * 3.6, z: L.z - Math.cos(a) * 3.6 };
    this.streets.resolve(p, .35);
    cam.position.set(p.x, 1.75, p.z);
    cam.lookAt(L.x, .7, L.z);
    cam.fov = 50;
    cam.updateProjectionMatrix();
  }
}
