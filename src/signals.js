// What the Bluetooth messages of a trainer, a power meter, a heart rate strap and the Zwift controllers say. See docs/DEVICES.md.

/** Trainer, 2ad2: two bytes of flags say which fields follow. -> { watts, rpm }, each missing if not sent */
export function readBike(d) {
  const flags = d.getUint16(0, true), out = {}; let i = 2;
  if (!(flags & 1)) i += 2; // speed
  if (flags & 2) i += 2; // average speed
  if (flags & 4) { out.rpm = d.getUint16(i, true) / 2; i += 2; }
  if (flags & 8) i += 2; // average cadence
  if (flags & 16) i += 3; // distance
  if (flags & 32) i += 2; // resistance
  if (flags & 64) out.watts = d.getInt16(i, true);
  return out;
}

/** Power meter, 2a63 -> { watts, crank: { turns, time in 1/1024 s } }, the crank only if it is sent */
export function readPower(d) {
  const flags = d.getUint16(0, true), out = { watts: d.getInt16(2, true) }; let i = 4;
  if (flags & 1) i += 1; // left/right balance
  if (flags & 4) i += 2; // torque
  if (flags & 16) i += 6; // wheel
  if (flags & 32) out.crank = { turns: d.getUint16(i, true), time: d.getUint16(i + 2, true) };
  return out;
}
/** Cadence between two of those. Both counters start again after 65535. */
export function turning(a, b) { const n = b.turns - a.turns & 0xffff, t = b.time - a.time & 0xffff; return n && t ? n * 1024 * 60 / t : 0; }

/** Heart rate strap, 2a37 -> beats a minute, or null if it has lost the skin */
export function readHeart(d) { const flags = d.getUint8(0), bpm = flags & 1 ? d.getUint16(1, true) : d.getUint8(1); return !bpm || (flags >> 1 & 3) === 2 ? null : bpm; }

/** Kickr Bike, a026e03a -> { front, fronts, rear, rears }, counted from 1 and from the easiest, or undefined if the message is about something else */
export function readGear(d) { if (d.byteLength < 6 || !(d.getUint8(0) & 1)) return; const [front, rear, fronts, rears] = [2, 3, 4, 5].map(i => d.getUint8(i)); if (front < fronts && rear < rears) return { front: front + 1, fronts, rear: rear + 1, rears }; }

const SIDES = { L: ['up', 'left', 'right', 'down'], R: ['Y', 'Z', 'A', 'B'] }, BITS = { 'L.left': 0, 'L.up': 1, 'L.right': 2, 'L.down': 3, 'R.A': 4, 'R.B': 5, 'R.Y': 6, 'R.Z': 7, 'L.side': 8, 'R.side': 12 };
/** Protobuf, as far as it is needed here: [field number, a number or a run of bytes] */
function* fields(b) {
  let i = 0; const number = () => { let v = 0, k = 1, q; do { q = b[i++]; v += (q & 127) * k; k *= 128; } while (q & 128 && i < b.length); return v; };
  while (i < b.length) { const key = number(), kind = key & 7; if (kind === 0) yield [key >> 3, number()]; else if (kind === 2) { const n = number(); yield [key >> 3, b.subarray(i, i += n)]; } else return; }
}
const signed = n => n % 2 ? -(n + 1) / 2 : n / 2;
/** Zwift controllers -> { down: Set of buttons, L, R: the paddles, -100 to 100 }, or null if the message is about something else. A 0 means pressed.
 *  Older controllers speak for one side at a time (7), newer ones for both (0x23). */
export function readPad(d) {
  const b = new Uint8Array(d.buffer, d.byteOffset, d.byteLength), out = { down: new Set(), L: 0, R: 0 };
  if (b[0] === 7) { const f = new Map(fields(b.subarray(1))), s = f.get(1) === 0 ? 'R' : 'L'; SIDES[s].forEach((n, i) => { if (f.get(i + 2) === 0) out.down.add(`${s}.${n}`); }); if (f.get(6) === 0) out.down.add(s + '.side'); out[s] = signed(f.get(8) ?? 0); return out; }
  if (b[0] !== 0x23) return null;
  for (const [n, v] of fields(b.subarray(1))) {
    if (n === 1) for (const [name, bit] of Object.entries(BITS)) if (!(Math.floor(v / 2 ** bit) % 2)) out.down.add(name);
    if (n === 3) { const f = new Map(fields(v)), s = 'LR'[f.get(1) ?? 0]; if (s) out[s] = signed(f.get(2) ?? 0); }
  }
  return out;
}
