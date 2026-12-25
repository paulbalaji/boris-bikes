// The films on the landing page: one rider after another, each in their own part of London, all framed alike, so that a passing bus can hide the change from one to the next. Made by tools/riders.mjs.
// who: { who: an id from src/people/cast.js, pal: colours }; without it Rosie rides. The camera runs ahead on the kerb side and looks back, so the rider is on the right and looks towards the words on the left.
/** A road through two or more points; o metres to the rider's right of its middle. */
const road = (P, o) => P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [p[0] - (b[1] - a[1]) / l * o, p[1] + (b[0] - a[0]) / l * o]; });
export const FRAME = { p: [-2.0, 1.02, 3.9], look: [1.3, 1.62, .55], mm: 23 };
const key = (k, c) => ({ p: [-2.6, 2.1, 3.2], k, c, at: 1.35, angle: .5 });
const shot = (id, o) => ({ id, file: '../riders', beats: 14, at: 0, take: 1, f: 4, gap: 30, cam: { f: 4, hand: .35, ends: [1, 1], keys: [{ t: 0, on: 'lead', ...FRAME, focus: 4.1 }, { t: 8.4, on: 'lead', ...FRAME, p: [-1.9, 1.1, 3.75], focus: 4 }] }, ...o });
export const RIDERS = [ // one day in London, from morning to a wet night
  // the first one people see, so the finest: 60 pictures a second, and a camera that rides along rather than being bolted on
  shot('r-westminster', { fps: 60, fine: true, shadow: 60, snug: .1, halo: 0, time: [[0, 'morning']], key: key(2, 0xfff0dd), cam: { hand: .8, ends: [1, 1], keys: [{ t: 0, on: 'lead', ...FRAME, focus: 4.1 }, { t: 2.6, on: 'lead', ...FRAME, p: [-2.25, .92, 3.62], look: [1.2, 1.6, .5], focus: 4 }, { t: 5.6, on: 'lead', ...FRAME, p: [-1.75, 1.14, 3.95], look: [1.36, 1.6, .6], focus: 4.1 }, { t: 8.4, on: 'lead', ...FRAME, p: [-2.05, 1.04, 3.75], focus: 4 }] },
    lead: { who: { who: 'mum', pal: 1 }, gear: 1.2, ride: { pts: road([[290, 787.4], [400, 794.2], [520, 801.7]], -2.4), speed: 6, start: 62 }, acts: [[0, 'ride', { nod: [[0, .08], [2.2, .06], [3, .02], [4.4, .1], [6, .06], [8.4, .08]], look: [[0, 0], [1.5, .02], [2.1, -.42], [3.5, -.38], [4.2, .04], [5.6, .02], [6.3, .34], [7.3, .3], [8, 0]] }]] } }),
  shot('r-mall', { ban: ['routemaster', 'modern_bus', 'british_van'], time: [[0, 'two']], key: key(26, 0xfff6ea), lead: { who: { who: 'old_woman', pal: 0 }, ride: { pts: road([[-782, 630], [-667, 554], [-548, 476], [-296, 310]], -2.6), speed: 5, start: 8 }, acts: [[0, 'ride', { nod: .1 }]] } }),
  shot('r-stpauls', { time: [[0, 'gold']], sun: { si: 5.6, exp: 1.2 }, key: key(34, 0xffe8cc), lead: { who: { who: 'suit_man', pal: 0 }, ride: { pts: road([[1890, -642], [1877, -645], [1817, -656], [1738, -676], [1716, -682]], -1.7), speed: 5.6, start: 22 }, acts: [[0, 'ride', { nod: .1 }]] } }),
  shot('r-tower', { time: [[0, 'sunset']], ev: .4, key: key(16, 0xffdcb8), empty: [[3668, 243, 60, 'people', 1], [3700, 170, 60, 'people', 1]], lead: { who: { who: 'hijab_woman', pal: 2 }, ride: { pts: road([[3640, 314], [3668, 243], [3718, 126], [3744, 60]], -2.2), speed: 5.6, start: 92 }, acts: [[0, 'ride', { nod: .1 }]] } }),
  shot('r-albert', { time: [[0, 'dusk']], ev: .6, key: key(4, 0xffd9ac), lead: { ride: { pts: road([[-2705, 2763], [-2679, 2850], [-2640, 2971], [-2620, 3030]], -1.6), speed: 5.8, start: 150 }, acts: [[0, 'ride']] } }),
  shot('r-soho', { time: [[0, 'blue']], wet: .85, ev: .9, key: key(12, 0xffe2c0), build: [['shine', -390, -320, 130, .022, .8]], lead: { who: { who: 'student_m', pal: 1 }, ride: { pts: road([[-443, -240], [-427, -256], [-413, -287], [-394, -321], [-343, -389], [-300, -424], [-235, -468]], -1.8), speed: 5.4, start: 34 }, acts: [[0, 'ride', { nod: .1 }]] } }),
];
/** Pictures of the places the ride across the map passes, in the light of that part of the day. */
const place = (id, time, p, look, mm, o) => ({ id: 's-' + id, file: '../riders', beats: 5, at: 0, take: 1, time: [[0, time]], ...o, cam: { hand: 0, keys: [{ t: 0, p, look, mm }] } });
export const PLACES = [
  place('albert', 'morning', [-2560, 26, 2790], [-2672, 9, 2872], 26),
  place('mall', 'two', [-815, 27, 605], [-960, 12, 730], 26),
  place('westminster', 'late', [430, 26, 905], [215, 36, 800], 26, { sun: { si: 6, exp: 1.2 } }),
  place('soho', 'dusk', [-466.5, 2.6, -188], [-449, 6.2, -232], 21, { wet: .7, ev: .5 }),
  place('stpauls', 'sunset', [1880, 34, -560], [2050, 42, -645], 24, { ev: .3 }),
  place('tower', 'blue', [3860, 24, 400], [3645, 26, 270], 26, { ev: .5 }),
];
