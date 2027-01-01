// What the inside of a train looks like, line by line. Our own cloth on every line: TfL's is protected. Which colours are real and which are ours: docs/TUBE.md
import * as THREE from 'three'; import { canvas, picture } from './paint.js'; import { hash } from './data.js';
/** pole, rail and arm: what you hold. walls: a tint. floor, lamp. cloth: ground, colours, pattern. wide: the big trains of the lines just under the street. */
export const LOOKS = {
  bakerloo: { pole: 0x703731, rail: 0x7d3f37, arm: 0x5c2c26, walls: 0xfff0d2, floor: 0x5e4a40, lamp: [1, .9, .74], cloth: ['#4a2a1c', ['#b26300', '#d99a4e', '#7a4420', '#2f5f73', '#e6c79a'], 'dots'] },
  central: { pole: 0xc02a22, rail: 0xd2483e, arm: 0xb3241d, walls: 0xffffff, floor: 0x4f5766, cloth: ['#1f2f66', ['#dc241f', '#f0a29c', '#3f58a8', '#ffffff', '#8f1a18'], 'steps'] },
  jubilee: { pole: 0xe5b81c, rail: 0xefc93e, arm: 0x5f5aa2, walls: 0xf7f8ff, floor: 0x565c6b, cloth: ['#2c2f55', ['#a9b2b8', '#6d68b5', '#dfe4e8', '#474b86', '#8e98a0'], 'waves'] },
  northern: { pole: 0xf0c419, rail: 0xf5d548, arm: 0x2b2c30, walls: 0xffffff, floor: 0x474b52, cloth: ['#17181b', ['#3d4148', '#e9b91b', '#6a7079', '#2a6fb0', '#c9ced4'], 'steps'] },
  piccadilly: { pole: 0x1c2f8c, rail: 0x3148b0, arm: 0x1c2f8c, walls: 0xf6f5ef, floor: 0x3d4a66, cloth: ['#0f1c63', ['#2f49c0', '#8ea2f0', '#c8342f', '#1a2f9a', '#e8ecfb'], 'dots'] },
  'waterloo-city': { pole: 0x2f9d94, rail: 0x63c3b8, arm: 0x2f9d94, walls: 0xf4fffd, floor: 0x4c5a63, cloth: ['#17364a', ['#76d0bd', '#2f8f9c', '#d6f3ec', '#1f5a78', '#4fb3a6'], 'waves'] },
  circle: { wide: true, cloth: ['#23305e', ['#ffc80a', '#f3dc84', '#3e5193', '#e8892b', '#ffffff'], 'waves'] },
  district: { wide: true, cloth: ['#12382a', ['#007d32', '#5cb87c', '#e6c33c', '#1d5b43', '#cfe8d6'], 'waves'] },
  'hammersmith-city': { wide: true, cloth: ['#4a2340', ['#f589a6', '#fac3d2', '#8b4a78', '#e6c33c', '#ffffff'], 'waves'] },
  metropolitan: { wide: true, cloth: ['#3d0a2a', ['#9b0058', '#d568a2', '#e6c33c', '#6a1c4b', '#f3cfe0'], 'waves'] },
};
for (const l of ['circle', 'district', 'hammersmith-city', 'metropolitan']) Object.assign(LOOKS[l], { pole: 0xf2c31a, rail: 0xf6d23f, arm: 0xf2c31a, walls: 0xf8fbff, floor: 0x4b5563, lamp: [.95, .985, 1] });
const DRAW = {
  dots(g, s, x, y, c, d) { g.fillStyle = c; g.beginPath(); g.arc(x, y, s * .34, 0, 7); g.fill(); g.fillStyle = d; g.beginPath(); g.arc(x, y, s * .17, 0, 7); g.fill(); },
  steps(g, s, x, y, c, d) { g.fillStyle = c; g.beginPath(); g.moveTo(x - s * .46, y + s * .3); g.lineTo(x, y - s * .3); g.lineTo(x + s * .46, y + s * .3); g.lineTo(x + s * .2, y + s * .3); g.lineTo(x, y + s * .04); g.lineTo(x - s * .2, y + s * .3); g.fill(); g.fillStyle = d; g.fillRect(x - s * .07, y + s * .2, s * .14, s * .14); },
  waves(g, s, x, y, c, d) { g.lineCap = 'round'; for (const [q, w, k] of [[c, .2, 0], [d, .07, .2]]) { g.strokeStyle = q; g.lineWidth = s * w; g.beginPath(); g.moveTo(x - s * .34, y + s * k); g.bezierCurveTo(x - s * .1, y - s * (.5 - k), x + s * .1, y + s * (.5 + k), x + s * .34, y + s * k); g.stroke(); } },
};
const made = new Map();
/** The seat cloth of a line, drawn once. */
export function clothOf(line) {
  if (made.has(line)) return made.get(line); const [ground, K, kind] = LOOKS[line].cloth;
  const t = picture(canvas(512, 512, (g, w) => { g.fillStyle = ground; g.fillRect(0, 0, w, w); const n = 8, s = w / n; for (let j = -1; j <= n; j++) for (let i = -1; i <= n; i++) { const q = ((i + n) % n) * 7 + ((j + n) % n) * 13, a = Math.floor(hash(q, 3) * 5), b = (a + 1 + Math.floor(hash(q, 5) * 4)) % 5; DRAW[kind](g, s, (i + (j & 1) * .5 + .5) * s, (j + .5) * s, K[a], K[b]); } g.globalAlpha = .3; g.fillStyle = ground; g.fillRect(0, 0, w, w); g.globalAlpha = 1; /* wool, not print */
    const d = g.getImageData(0, 0, w, w), p = d.data; for (let i = 0; i < w * w; i++) { const k = .84 + .32 * hash(i, 1) * (((i % w) + (i / w | 0)) % 3 ? 1 : .7); p[i * 4] *= k; p[i * 4 + 1] *= k; p[i * 4 + 2] *= k; } g.putImageData(d, 0, 0); }), { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping }); made.set(line, t); return t;
}
/** The wide body is the narrow one, drawn out: [x, y] of any point of it. 2.92 m across, as in TfL's data sheet, its sides upright and its roof flatter and higher; the floor stays level with the platform. */
export const WIDE = 1.116, SHIFT = .155, wideAt = y => WIDE + .165 * Math.min(1, Math.max(0, (y - 1.75) / .8)) ** 1.5, wideY = y => y < 1.5 ? y : 1.5 + (y - 1.5) * 1.18;
export const widePoint = (x, y) => [x * wideAt(y), wideY(y)];
export function widen(g) {
  g = g.clone(); const P = g.attributes.position, N = g.attributes.normal, e = 1e-3; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), w = wideAt(y), s = x * (wideAt(y + e) - wideAt(y - e)) / (2 * e), k = y < 1.5 ? 1 : 1.18; P.setXY(i, x * w, wideY(y)); const nx = N.getX(i) / w, ny = (N.getY(i) - s * nx) / k, nz = N.getZ(i), l = Math.hypot(nx, ny, nz) || 1; N.setXYZ(i, nx / l, ny / l, nz / l); } g.boundingSphere = g.boundingBox = null; return g;
}
