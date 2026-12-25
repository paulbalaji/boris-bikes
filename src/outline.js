// The outline of the ride area: a rectangle less two corners. Used by the ground, the horizon and its worker. The same numbers as BOXES in tools/build_map.py.
export const RIDE = [-3942.38, -1780.16, 4164.10, 3170.91], CUTS = [[-3942.38, -1780.16, -1933.08, 500.67], [388.03, 1668.90, 4164.10, 3170.91]];
/** Pieces of the map that have been built beside it, as boxes: six at most, empty ones where there are none. The horizon draws nothing there. */
export const MORE = Array.from({ length: 6 }, () => [1, 1, 0, 0]);
export function cover(boxes) { for (const b of boxes) { const i = MORE.findIndex(q => q[2] < q[0]); if (i < 0) throw new Error('outline.js: too many pieces'); MORE[i].splice(0, 4, ...b); } }
/** Metres to the nearest edge of all that can be ridden, below 0 outside. Where two parts meet there is no edge: a little way past a border counts from the other side. */
export const rimAt = (x, z) => { let d = rim0(x, z); for (const b of MORE) if (b[2] > b[0]) d = Math.max(d, Math.min(x - b[0], b[2] - x, z - b[1], b[3] - z)); return d; };
const rim0 = (x, z) => { let d = Math.min(x - RIDE[0], RIDE[2] - x, z - RIDE[1], RIDE[3] - z); const [a, b] = CUTS; return Math.min(d, Math.max(x - a[2], z - a[3]), Math.max(b[0] - x, b[1] - z)); };
