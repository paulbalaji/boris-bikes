// A ride as a FIT file, Garmin's format, which Strava and the like accept. See docs/DEVICES.md.
const EPOCH = 631065600, UNKNOWN_MAKER = 255, CYCLING = 2, VIRTUAL = 58; // FIT counts seconds from 31 December 1989; 255 is for makers without a number
const T = { enum: [0x00, 1, 'setUint8', 0xff], u8: [0x02, 1, 'setUint8', 0xff], u16: [0x84, 2, 'setUint16', 0xffff], s32: [0x85, 4, 'setInt32', 0x7fffffff], u32: [0x86, 4, 'setUint32', 0xffffffff] }; // code, bytes, writer, what stands for "missing"
/** Each message: its FIT number, then its fields as [number, type, name] */
const SUMS = ['elapsed', 'timer', 'distance'], M = {
  file: [0, [0, 'enum', 'type'], [1, 'u16', 'maker'], [2, 'u16', 'product'], [4, 'u32', 'created']],
  event: [21, [253, 'u32', 'time'], [0, 'enum', 'event'], [1, 'enum', 'type']],
  record: [20, [253, 'u32', 'time'], [0, 's32', 'lat'], [1, 's32', 'lon'], [5, 'u32', 'distance'], [6, 'u16', 'speed'], [7, 'u16', 'power'], [4, 'u8', 'cadence'], [3, 'u8', 'heart']],
  lap: [19, [253, 'u32', 'time'], [0, 'enum', 'event'], [1, 'enum', 'type'], [2, 'u32', 'start'], [3, 's32', 'lat'], [4, 's32', 'lon'], ...SUMS.map((n, i) => [7 + i, 'u32', n]), [13, 'u16', 'avgSpeed'], [14, 'u16', 'maxSpeed'], [15, 'u8', 'avgHeart'], [16, 'u8', 'maxHeart'], [17, 'u8', 'avgCadence'], [19, 'u16', 'avgPower'], [20, 'u16', 'maxPower'], [24, 'enum', 'trigger'], [25, 'enum', 'sport'], [39, 'enum', 'subSport']],
  session: [18, [253, 'u32', 'time'], [0, 'enum', 'event'], [1, 'enum', 'type'], [2, 'u32', 'start'], [3, 's32', 'lat'], [4, 's32', 'lon'], [5, 'enum', 'sport'], [6, 'enum', 'subSport'], ...SUMS.map((n, i) => [7 + i, 'u32', n]), [14, 'u16', 'avgSpeed'], [15, 'u16', 'maxSpeed'], [16, 'u8', 'avgHeart'], [17, 'u8', 'maxHeart'], [18, 'u8', 'avgCadence'], [20, 'u16', 'avgPower'], [21, 'u16', 'maxPower'], [25, 'u16', 'firstLap'], [26, 'u16', 'laps'], [28, 'enum', 'trigger']],
  activity: [34, [253, 'u32', 'time'], [0, 'u32', 'timer'], [1, 'u16', 'sessions'], [2, 'enum', 'kind'], [3, 'enum', 'event'], [4, 'enum', 'type'], [5, 'u32', 'local']],
}, NAMES = Object.keys(M);
export function crc(bytes) { let c = 0; for (const b of bytes) { c ^= b; for (let i = 0; i < 8; i++) c = c & 1 ? c >> 1 ^ 0xa001 : c >> 1; } return c; }

/** points: { time (Unix, s), lat, lon (degrees), distance (m), speed (m/s), power (W), cadence (rpm or null), heart (bpm or null) }. More than 2 s between two of them is a pause. */
export function encodeFit(points) {
  const out = [], known = new Set();
  const put = (type, v) => { const [, size, write, missing] = T[type], d = new DataView(new ArrayBuffer(size)); d[write](0, v == null ? missing : Math.round(v), true); for (let i = 0; i < size; i++) out.push(d.getUint8(i)); };
  const message = (name, v) => { const id = NAMES.indexOf(name), [number, ...F] = M[name]; if (!known.has(name)) { known.add(name); out.push(0x40 | id, 0, 0, number, 0, F.length); for (const [n, t] of F) out.push(n, T[t][1], T[t][0]); } out.push(id); for (const [, t, k] of F) put(t, v[k]); };
  const degrees = d => d * 2 ** 31 / 180, time = t => t - EPOCH, byte = v => v == null ? null : Math.min(254, v), timer = (t, type) => message('event', { time: time(t), event: 0, type }); // 0 start, 1 pause, 4 end
  const first = points[0], last = points.at(-1); let paused = 0;
  message('file', { type: 4, maker: UNKNOWN_MAKER, product: 1, created: time(first.time) }); timer(first.time, 0);
  points.forEach((p, i) => {
    const was = points[i - 1]; if (was && p.time - was.time > 2) { paused += p.time - was.time; timer(was.time, 1); timer(p.time, 0); }
    message('record', { time: time(p.time), lat: degrees(p.lat), lon: degrees(p.lon), distance: p.distance * 100, speed: p.speed * 1000, power: p.power, cadence: byte(p.cadence), heart: byte(p.heart) });
  }); timer(last.time, 4);
  const all = k => points.map(p => p[k]).filter(v => v != null), mean = L => L.length ? L.reduce((a, b) => a + b, 0) / L.length : null, most = L => L.length ? L.reduce((a, b) => Math.max(a, b)) : null;
  const elapsed = last.time - first.time, moving = elapsed - paused, heart = all('heart'), S = {
    time: time(last.time), type: 1, start: time(first.time), lat: degrees(first.lat), lon: degrees(first.lon), sport: CYCLING, subSport: VIRTUAL, elapsed: elapsed * 1000, timer: moving * 1000, distance: last.distance * 100,
    avgSpeed: moving ? last.distance / moving * 1000 : 0, maxSpeed: most(all('speed')) * 1000, avgPower: mean(all('power')), maxPower: most(all('power')), avgHeart: byte(mean(heart)), maxHeart: byte(most(heart)), avgCadence: byte(mean(all('cadence').filter(c => c > 0))),
  };
  message('lap', { ...S, event: 9, trigger: 7 }); message('session', { ...S, event: 8, trigger: 0, firstLap: 0, laps: 1 }); message('activity', { time: S.time, timer: S.timer, sessions: 1, kind: 0, event: 26, type: 1, local: S.time - new Date(last.time * 1000).getTimezoneOffset() * 60 });
  const file = new Uint8Array(14 + out.length + 2), d = new DataView(file.buffer); d.setUint8(0, 14); d.setUint8(1, 0x10); d.setUint16(2, 2195, true); d.setUint32(4, out.length, true); [...'.FIT'].forEach((c, i) => d.setUint8(8 + i, c.charCodeAt(0))); d.setUint16(12, crc(file.subarray(0, 12)), true);
  file.set(out, 14); d.setUint16(14 + out.length, crc(file.subarray(0, -2)), true); return file;
}
