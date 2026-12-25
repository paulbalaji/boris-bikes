// The rider's Bluetooth devices: smart trainer or bike, power meter, heart rate strap, Zwift controllers. Their watts move the bike. See docs/DEVICES.md.
import { readBike, readPower, turning, readHeart, readGear, readPad } from './signals.js';
const FTMS = 0x1826, BIKE_DATA = 0x2ad2, CONTROL = 0x2ad9, POWER = 0x1818, POWER_DATA = 0x2a63, HEART = 0x180d, HEART_DATA = 0x2a37; // the standard ones
const wahoo = n => `a026${n}-0a7d-4ab3-97fa-f1500f9feb8b`, WAHOO = wahoo('ee0d'), BUTTONS = wahoo('e03c'), GEARS = wahoo('e03a'); // the Kickr Bike's own
const zwift = n => `0000000${n}-19ca-4651-86e5-fa29dcdd09d1`, ZWIFT = [0xfc82, zwift(1)]; // newer, then older controllers. 2: buttons, 3: to them, 4: answers
const MASS = 85; // kg, rider and bike. Bike.update() takes off air and tyres, about right for this weight
const SILENT = 4000, HEART_SILENT = 5000, STOPPED = 3000; // ms: without news, the watts count as zero; a crank that has not come round is at rest
const LEVELS = [0x11, 0, 0, 0, 0, 50, 24]; // no wind, no slope (this London is flat), then the drag of tyres and air
const GIVES = { bike: 'power and cadence', power: 'power and cadence', heart: 'heart rate', gear: 'gear', keys: 'buttons', pad: 'buttons and paddles' };
const pause = ms => new Promise(r => setTimeout(r, ms)), travel = v => Math.max(0, Math.min(1, (v / 100 - .1) / .9)); // a paddle's first tenth does nothing

export class Devices {
  /** buttons: a Buttons; changed(name) is called whenever the list changes, with a name if that device was lost. */
  constructor(buttons, changed) { this.buttons = buttons; this.changed = changed; this.list = []; this.adding = false; this.note = ''; }
  /** Only Chrome, Edge and their like can do this, and only on https or localhost. */
  get here() { return !!navigator.bluetooth; }
  get any() { return this.list.length > 0; }
  has(what) { return this.list.some(d => d.gives.has(what)); }
  /** Something here measures the rider's work. */
  get pedals() { return this.has('bike') || this.has('power'); }

  /** Must be called from a click: the browser then shows its list, and lets the rider pick one device. What it is shows once connected. */
  async add() {
    if (this.adding) return; this.adding = true; this.note = ''; this.changed(); let d;
    try {
      const device = await navigator.bluetooth.requestDevice({ filters: [{ services: [FTMS] }, { services: [POWER] }, { services: [HEART] }, ...['KICKR', 'Zwift Play', 'Zwift Ride'].map(namePrefix => ({ namePrefix }))], optionalServices: [FTMS, POWER, HEART, WAHOO, ...ZWIFT] });
      if (this.list.some(q => q.device === device)) this.note = `${device.name || 'This device'} is already in the list.`;
      else { d = { device, name: device.name || 'Unnamed device', gives: new Set(), down: new Set(), on: false }; this.quiet(d); await this.open(d); this.list.push(d); device.addEventListener('gattserverdisconnected', () => this.lost(d)); if (!device.gatt.connected) this.lost(d); }
    } catch (e) { if (d) { this.quiet(d); d.device.gatt.disconnect(); } if (e.name !== 'NotFoundError') { console.warn('devices:', e.message); this.note = e.useless ? `${d.name} sends nothing the game can use.` : 'Could not connect. Is another app using it?'; } }
    this.adding = false; this.changed();
  }
  remove(d) { this.list = this.list.filter(q => q !== d); d.on = false; this.quiet(d); d.device.gatt.disconnect(); this.changed(); }
  /** Forgets what a device last said, and lets go of its buttons. */
  quiet(d) { d.watts = 0; d.rpm = d.crank = d.gear = undefined; d.at = d.beat = -1e9; d.bpm = null; d.L = d.R = d.turned = 0; for (const b of d.down) this.buttons.drop(b); d.down.clear(); }
  /** Out of range, asleep or flat: tries again until it comes back or is taken off the list. */
  async lost(d) {
    if (!d.on) return; d.on = false; this.quiet(d); this.changed(d.name);
    for (let ms = 3000; ; ms = Math.min(15000, ms * 1.5)) { await pause(ms); if (!this.list.includes(d)) return; try { await this.open(d); break; } catch { this.quiet(d); d.device.gatt.disconnect(); } }
    if (this.list.includes(d)) this.changed(); else { d.on = false; this.quiet(d); d.device.gatt.disconnect(); }
  }

  /** Connects, then listens to everything of use that the device has. */
  async open(d) {
    const server = await d.device.gatt.connect(); d.gives.clear();
    const part = async (what, service, start) => { try { await start(await server.getPrimaryService(service)); d.gives.add(what); return true; } catch (e) { if (!d.device.gatt.connected) throw e; if (e.name !== 'NotFoundError') console.warn(`devices: ${d.name}, no ${what},`, e.message); return false; } };
    // a trainer often repeats its watts as a power meter: once is enough
    if (await part('bike', FTMS, async s => { await this.listen(s, BIKE_DATA, v => { Object.assign(d, readBike(v)); d.at = performance.now(); }); await this.level(s).catch(e => console.warn('devices: no resistance,', e.message)); })) {
      await part('keys', WAHOO, s => this.listen(s, BUTTONS, v => this.press(d, v))); await part('gear', WAHOO, s => this.listen(s, GEARS, v => { d.gear = readGear(v) ?? d.gear; }));
    } else await part('power', POWER, s => this.listen(s, POWER_DATA, v => this.stroke(d, readPower(v))));
    await part('heart', HEART, s => this.listen(s, HEART_DATA, v => { d.bpm = readHeart(v); d.beat = performance.now(); }));
    if (!d.gives.size) for (const id of ZWIFT) if (await part('pad', id, s => this.greet(d, s))) break;
    if (!d.gives.size) throw Object.assign(new Error('nothing of use'), { useless: true });
    if (!d.device.gatt.connected) throw new Error('gone again'); d.on = true;
  }
  async listen(service, id, read) { const c = await service.getCharacteristic(id); c.addEventListener('characteristicvaluechanged', e => read(e.target.value)); await c.startNotifications(); return c; }
  /** Takes control of a trainer and sets a flat road, in case another app left a hill or a fixed power behind. */
  async level(service) {
    let answer; const c = await this.listen(service, CONTROL, d => { if (d.getUint8(0) === 0x80) answer?.(d); });
    for (const cmd of [[0x00], [0x07], LEVELS]) {
      const said = new Promise((ok, no) => { setTimeout(no, 3000, new Error('no answer')); answer = d => { if (d.getUint8(1) === cmd[0]) d.getUint8(2) === 1 ? ok() : no(new Error('refused')); }; });
      await Promise.all([c.writeValueWithResponse(new Uint8Array(cmd)), said]); // the answer may come before the writing is over, and only one can be under way
    }
  }
  /** Zwift controllers only speak once greeted. */
  async greet(d, service) {
    const read = v => { const p = readPad(v); if (!p) return; d.L = p.L; d.R = p.R; for (const b of [...d.down]) if (!p.down.has(b)) this.set(d, b, false); for (const b of p.down) this.set(d, b, true); };
    for (const n of [2, 4]) await this.listen(service, zwift(n), read); await (await service.getCharacteristic(zwift(3))).writeValueWithoutResponse(new TextEncoder().encode('RideOn'));
  }
  set(d, b, on) { if (on === d.down.has(b)) return; if (on) d.down.add(b); else d.down.delete(b); this.buttons.set(b, on); }
  /** Kickr Bike: two bytes say which buttons follow, then one byte for each: the top bit is set while it is pressed. */
  press(d, v) { const mask = v.getUint16(0, true); for (let b = 0, i = 2; b < 16 && i < v.byteLength; b++) if (mask & 1 << b) this.set(d, b, !!(v.getUint8(i++) & 0x80)); }
  /** A power meter counts the turns of the crank; the cadence is worked out from two messages. */
  stroke(d, { watts, crank }) {
    const now = performance.now(); d.watts = watts; d.at = now; if (!crank) return; d.rpm ??= 0;
    if (d.crank && crank.turns !== d.crank.turns) { const rpm = turning(d.crank, crank); d.rpm = now - d.turned < STOPPED && rpm < 250 ? rpm : 0; d.turned = now; } else if (now - d.turned > STOPPED) d.rpm = 0; // the first turn after a stop has the stop in it
    d.crank = crank;
  }

  /** The device whose watts count: a power meter before the trainer, as long as it speaks. */
  get source() { const now = performance.now(), L = this.list.filter(d => now - d.at < SILENT); return L.find(d => d.gives.has('power')) ?? L.find(d => d.gives.has('bike')); }
  get watts() { return Math.max(0, this.source?.watts ?? 0); }
  /** undefined if nothing measures it */
  get rpm() { const s = this.source; return s ? s.rpm ?? this.list.find(d => performance.now() - d.at < SILENT && d.rpm !== undefined)?.rpm : this.pedals ? 0 : undefined; }
  get bpm() { return this.list.find(d => d.bpm && performance.now() - d.beat < HEART_SILENT)?.bpm ?? null; }
  get gear() { return this.list.find(d => d.gear)?.gear; }
  pull(f) { return Math.max(0, ...this.list.map(d => travel(f(d)))); }
  /** Zwift paddles, outwards: -1 left to 1 right */
  get steer() { return this.pull(d => d.R) - this.pull(d => -d.L); }
  /** and inwards: 0 to 1 */
  get brake() { return Math.max(this.pull(d => d.L), this.pull(d => -d.R)); }
  about(d) { return d.on ? [...new Set([...d.gives].map(g => GIVES[g]))].join(', ').replace(/^./, c => c.toUpperCase()) : 'Lost. Trying again'; }

  /** Each step of the ride: puts the rider's push (m/s2) and pedalling (rad/s) into the controls. The pedal key keeps its say. */
  drive(I, v, still) {
    I.push = I.cadence = undefined; if (!this.pedals || I.go) return; const watts = still ? 0 : this.watts, rpm = this.rpm;
    I.go = watts > 0; if (rpm !== undefined) I.cadence = rpm * Math.PI / 30;
    // legs at rest slow a heavy hire bike more than air and tyres alone, or it would creep on for a minute
    I.push = watts ? watts / (MASS * Math.max(v, 1.5)) : -(.3 + Math.max(0, 1 - v / 2)) * Math.min(1, Math.max(0, v / .2));
  }
}
