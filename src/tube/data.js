export const hash = (a, b = 0) => { let h = (a * 374761393 + b * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const U = { uTime: { value: 0 }, uWet: { value: 0 } };
/** The measures everything is built to, in metres from the top of the rail. Real: TfL's data sheet for the 2009 stock. Platform and tunnel shapes: usual Tube sizes. */
export const M = { floor: .735, platform: .7, edge: 1.42, back: 4.35, half: 1.308, top: 2.883, car: 16.345, pitch: 16.585, first: 16.8825, cars: 8, train: 133.275, doors: [-6.89, -2.5075, 2.5075, 6.89], wide: [.4, .8, .8, .4], tube: 1.85, axis: 1.42 };
/** Middle of car k, measured back from the front of the train. */
export const carAt = k => M.first / 2 + .15 + (k ? M.pitch * k + .15 : 0);
