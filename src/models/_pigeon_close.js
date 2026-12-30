// The pigeon you are, seen from a metre away. Only Pigeon Mode loads it (src/pigeon/pigeon.js); London's flocks keep pigeon.js.
// It has the joints of pigeon.js and moves by the same animate(), so whatever poses the one poses the other.
// Breast, neck, head and open wings are one shape. The joints `head`, `face`, `wingR/L` and `tipR/L` hold nothing: the vertex shader bends that shape with them, so no part is ever pushed into another.
// What must be a part of its own (thighs, closed wings) borrows the body's normals and plumage where it meets it: see melt().
// Proportions were taken from photographs of feral pigeons: the back slopes by 30 degrees, the belly is 5 cm off the ground, the breast hangs in front of the shoulder.
import { animate as move } from './pigeon.js';
import { phone } from '../lean.js';
export const meta = { id: '_pigeon_close', name: 'Feral pigeon, close', kind: 'animal', demo: { fly: 0, morph: 0 } };

const SHEET = 2048, SLOPE = .42, TAU = Math.PI * 2, css = (h, a = 1) => `rgba(${h >> 16},${h >> 8 & 255},${h & 255},${a})`;
const mix = (a, b, u) => a + (b - a) * u, sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const C = { back: 0x818a96, pale: 0x8c95a1, bar: 0x25272d, prim: 0x565a61, tip: 0x2f3136, chest: 0x555968, neck: 0x4d5362, belly: 0x79818d, rump: 0xc2c7cc, head: 0x5a616e, under: 0xbfc4c9, pink: 0xa8605c };
// where things are on the sheet, in pixels: [x, y, width, height]. A long feather's underside lies right below its top.
const BODY = [0, 0, 1024, 1024], FOLD = [1024, 0, 1024, 512], ARM = [1024, 512, 1024, 384], LINING = [1024, 896, 1024, 256], CELL = 112, VANE = i => [0, 1024 + i * CELL, 1024, CELL], PRIM = VANE(0), SEC = VANE(2), TAIL = VANE(4), EDGE = VANE(6), EYE = [1040, 1168, 256, 256], SCUTE = [1312, 1168, 256, 256], HORN = [1584, 1168, 256, 128], CHALK = [1856, 1168, 64, 64];

// ---------- painting
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c.getContext('2d'); };
/** A picture of one small feather pointing right, with the shade it throws on the next. band: [from, to] in dark, as shares of its length. */
function plume(len, wid, base, { band, slant = 0, dark = .3, light = .16, alpha = 1 } = {}) {
  const p = 10, c = canvas(len + p * 2, wid + p * 2), shape = () => { c.beginPath(); c.moveTo(0, -wid * .3); c.bezierCurveTo(len * .4, -wid * .62, len * .98, -wid * .56, len, 0); c.bezierCurveTo(len * .98, wid * .56, len * .4, wid * .62, 0, wid * .3); c.closePath(); };
  c.translate(p, p + wid / 2); c.shadowColor = `rgba(18,21,30,${dark})`; c.shadowBlur = 7; c.shadowOffsetX = 2.5; shape(); c.fillStyle = css(base); c.fill(); c.shadowColor = 'transparent'; c.save(); shape(); c.clip();
  if (band) { const q = 1 + slant * slant, g = c.createLinearGradient(0, 0, len / q, -slant * len / q), k = css(C.bar), n = css(C.bar, 0); g.addColorStop(band[0] - .04, n); g.addColorStop(band[0] + .04, k); g.addColorStop(Math.min(.995, band[1] - .03), k); if (band[1] < 1) g.addColorStop(Math.min(1, band[1] + .05), n); c.fillStyle = g; c.fillRect(0, -wid, len, wid * 2); }
  let g = c.createLinearGradient(0, 0, len, 0); g.addColorStop(0, 'rgba(22,26,36,.32)'); g.addColorStop(.55, 'rgba(22,26,36,0)'); g.addColorStop(.86, 'rgba(255,255,255,0)'); g.addColorStop(1, `rgba(255,255,255,${light})`); c.fillStyle = g; c.fillRect(0, -wid, len, wid * 2);
  c.strokeStyle = 'rgba(20,24,34,.13)'; c.lineWidth = 1; c.beginPath(); c.moveTo(0, 0); c.lineTo(len * .9, 0); c.stroke(); c.restore();
  // the root melts away, so that no row begins with a line
  c.globalCompositeOperation = 'destination-in'; g = c.createLinearGradient(0, 0, len, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.5, `rgba(0,0,0,${alpha})`); g.addColorStop(1, `rgba(0,0,0,${alpha})`); c.fillStyle = g; c.fillRect(-p, -wid, len + p * 2, wid * 2); return { im: c.canvas, p, wid, len };
}
/** The same feather in a few tones, as no two are alike. */
const tones = (len, wid, base, o) => [-9, -3, 3, 9].map(d => plume(len, wid, (Math.max(0, (base >> 16) + d) << 16) | (Math.max(0, (base >> 8 & 255) + d) << 8) | Math.max(0, (base & 255) + d * .9), o));
const lay = (c, f, x, y, a, s = 1) => { c.save(); c.translate(x, y); c.rotate(a); c.scale(s, s); c.drawImage(f.im, -f.len - f.p, -f.wid / 2 - f.p); c.restore(); }; // x, y: the tip
/** Rows of small feathers pointing along angle a over a box, the far rows first. */
function rows(c, k, [x0, y0, x1, y1], T, a, step, wide, seed, ok = () => true) {
  const dx = Math.cos(a), dy = Math.sin(a), L = Math.hypot(x1 - x0, y1 - y0) / 2 + step, mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
  for (let u = L, r = 0; u > -L; u -= step, r++) for (let v = -L + (r & 1) * wide / 2; v < L; v += wide) { const h = k.hash(r + seed, Math.round(v)), g = k.hash(Math.round(v) + 7, r + seed), U = u + (h - .5) * step * .75, V = v + (g - .5) * wide * .4, x = mx + dx * U - dy * V, y = my + dy * U + dx * V; if (x > x0 - step && x < x1 + step && y > y0 - step && y < y1 + step && ok(x, y)) lay(c, T[Math.floor(h * 3.99)], x, y, a + (g - .5) * .3, .86 + h * .3); }
}
/** A long feather filling its place on the sheet, root left. */
function vane(c, k, [, , w, h], root, tip, { band, pale, seed = 0, deep = .42 } = {}) {
  let g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, css(root)); g.addColorStop(.45, css(root)); g.addColorStop(.95, css(tip)); c.fillStyle = g; c.fillRect(0, 0, w, h);
  if (band) { g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(band[0] - .02, css(C.bar, 0)); g.addColorStop(band[0] + .02, css(C.bar, .95)); g.addColorStop(band[1] - .015, css(C.bar, .95)); g.addColorStop(band[1] + .015, css(C.bar, 0)); c.fillStyle = g; c.fillRect(0, 0, w, h); }
  if (pale) { c.fillStyle = css(0xd5d8da, .4); c.fillRect(0, 0, w * .84, h * .3); }
  for (let i = 0; i < 260; i++) { const x = k.hash(i, seed + 1) * w, up = i & 1, s = h * .36, o = k.hash(seed, i); c.strokeStyle = o > .5 ? `rgba(255,255,255,${.05 * o})` : `rgba(12,14,20,${.12 * (1 - o)})`; c.lineWidth = 1 + o * 2; c.beginPath(); c.moveTo(x, s); c.lineTo(x + h * (up ? .55 : .8), up ? 0 : h); c.stroke(); }
  // each lies in the shade of its neighbour, and has a thin worn edge
  g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,255,255,.2)'); g.addColorStop(.1, 'rgba(255,255,255,0)'); g.addColorStop(.5, 'rgba(14,16,24,0)'); g.addColorStop(1, `rgba(14,16,24,${deep})`); c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.fillStyle = 'rgba(10,12,16,.4)'; c.fillRect(0, h * .345, w, 3); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(0, h * .345 + 3, w, 2);
}
/** The skin: x from the spine to the belly, y from the tail to the bill. */
function skin(c, k, [, , w, h]) {
  const T = k.THREE, N = 64, s = canvas(N, N), I = s.createImageData(N, N), K = {}, q = new T.Color(); for (const n in C) K[n] = [C[n] >> 16, C[n] >> 8 & 255, C[n] & 255];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const u = i / (N - 1), r = (j + .5) / N * 20, o = K.belly.slice(), over = (n, a) => { for (let e = 0; e < 3; e++) o[e] = mix(o[e], K[n][e], a); };
    over('back', (1 - sm(.35, .62, u)) * (1 - sm(7.5, 9, r))); over('rump', (1 - sm(.2, .42, u)) * sm(1, 1.8, r) * (1 - sm(3, 4.4, r)) * .9); over('chest', sm(5.4 + (1 - u) * 1.4, 8.4 + (1 - u) * .6, r)); over('neck', sm(9, 11, r)); over('head', sm(12, 14, r)); const f = (1 + .1 * sm(15.5, 18, r)) * (1 - .2 * sm(.7, .95, u) * (1 - sm(6, 9, r))); I.data.set([o[0] * f, o[1] * f, o[2] * f, 255], (j * N + i) * 4); }
  s.putImageData(I, 0, 0); c.imageSmoothingQuality = 'high'; c.drawImage(s.canvas, 0, 0, w, h); const soft = { dark: .2, light: .1, alpha: .34 }, B = tones(48, 60, C.back, { ...soft, alpha: .7 }), up = -Math.PI / 2;
  rows(c, k, [0, 0, w * .5, h * .42], B, up, 26, 58, 3); rows(c, k, [w * .5, 0, w, h * .3], tones(48, 60, C.belly, soft), up, 26, 58, 11); rows(c, k, [w * .42, h * .28, w, h * .46], tones(40, 56, 0x676d79, soft), up, 22, 54, 17); rows(c, k, [0, h * .4, w, h * .66], tones(26, 62, C.neck, { dark: .42, light: .22, alpha: .4 }), up, 14, 58, 23);
  for (let i = 0; i < 1500; i++) { const y = h * (.62 + .38 * k.hash(i, 5)), x = k.hash(5, i) * w, o = k.hash(i, i + 9); c.fillStyle = o > .5 ? 'rgba(255,255,255,.022)' : 'rgba(10,12,20,.07)'; c.fillRect(x, y, 5 + o * 8, 3 + o * 5); } // the head: as short as fur
}
/** The closed wing: x from the shoulder to the tip, y from the back to the lower edge. */
function closed(c, k, [, , w, h]) {
  c.fillStyle = css(C.prim); c.fillRect(0, 0, w, h); const at = (p, y) => { y /= h; return w * mix(mix(p[0], p[1], y), mix(p[1], p[2], y), y); };
  for (let i = 0, F = tones(420, 46, C.prim, { dark: .5 }); i < 7; i++) lay(c, F[i % 4], w * (.99 - i * .02), h * (.97 - i * .08), -.09); // flight feathers
  // secondaries and tertials, then the long coverts: each row ends in a black bar, and as every feather is a little out, so is the bar
  const row = y => Math.max(0, Math.min(5, Math.round(y / h * 5))), lean = p => Array.from({ length: 6 }, (_, i) => 4 * mix(p[1] - p[0], p[2] - p[1], i / 5)), S = [.735, .68, .52], G = [.565, .53, .26];
  const sec = lean(S).map((slant, i) => plume(230, 50, i & 1 ? 0x858e9a : 0x7e8793, { band: [.66, .9], slant, dark: .3 })), cov = lean(G).map((slant, i) => plume(170, 46, i & 1 ? 0x9099a5 : 0x89929e, { band: [.66, 1], slant, dark: .22 }));
  for (let y = h * .8, i = 0; y > -20; y -= 19, i++) lay(c, sec[row(y)], at(S, y) + 26 + (k.hash(i, 31) - .5) * 14, y, .06 - .2 * y / h);
  for (let y = h * 1.02, i = 0; y > -20; y -= 18, i++) lay(c, cov[row(y)], at(G, y) + 24 + (k.hash(i, 32) - .5) * 13, y, .04 - .22 * y / h);
  const g = c.createLinearGradient(0, 0, w * .6, 0); g.addColorStop(0, css(C.pale)); g.addColorStop(1, css(C.pale, 0)); c.save(); c.beginPath(); c.moveTo(0, 0); for (let y = 0; y <= h; y += 16) c.lineTo(at(G, y) - 62, y); c.lineTo(0, h); c.clip(); c.fillStyle = css(C.pale); c.fillRect(0, 0, w, h); c.restore();
  rows(c, k, [0, 0, w * .56, h], tones(84, 60, C.pale, { dark: .15, light: .1 }), -.04, 42, 47, 41, (x, y) => x < at(G, y) - 40 && x > at(G, y) - 190); rows(c, k, [0, 0, w * .5, h], tones(58, 52, C.pale, { dark: .12, light: .07, alpha: .8 }), -.02, 30, 41, 43, (x, y) => x < at(G, y) - 130);
  // the breast closes over the shoulder; the lower edge turns away from the light
  let q = c.createLinearGradient(0, 0, w * .12, 0); q.addColorStop(0, css(C.chest, .7)); q.addColorStop(1, css(C.chest, 0)); c.fillStyle = q; c.fillRect(0, 0, w, h); q = c.createLinearGradient(0, h * .8, 0, h); q.addColorStop(0, 'rgba(20,22,30,0)'); q.addColorStop(1, 'rgba(20,22,30,.4)'); c.fillStyle = q; c.fillRect(0, 0, w, h);
}
/** Coverts of the open wing, from above and from below: x along the arm, y from the front edge back. */
function arm(c, k, [, , w, h], under) {
  const base = under ? C.under : C.pale; c.fillStyle = css(base); c.fillRect(0, 0, w, h); const q = under ? { dark: .16, light: .2 } : { dark: .28 }, down = Math.PI / 2;
  if (!under) for (let x = -10, i = 0, L = tones(150, 48, C.pale, { band: [.64, 1], dark: .34 }), O = tones(150, 48, C.prim, { dark: .4 }); x < w + 30; x += 30, i++) lay(c, x < w * .56 ? L[i % 4] : O[i % 4], x, h * .985 + (k.hash(i, 51) - .5) * 16, down);
  const a = under ? h : h * .74, n = under ? 0 : 1; c.save(); c.beginPath(); c.rect(0, 0, w, a); c.clip(); rows(c, k, [0, 0, w, a], tones(62, 50, base, q), down, 32, 42, 53); rows(c, k, [0, 0, w, a * .5], tones(42, 40, base, q), down, 22, 34, 57); c.restore();
  if (n) { const g = c.createLinearGradient(w * .5, 0, w, 0); g.addColorStop(0, css(C.prim, 0)); g.addColorStop(1, css(C.prim, .7)); c.fillStyle = g; c.fillRect(0, 0, w, h); }
}
function paint(k) {
  const z = phone ? .5 : 1, c = canvas(SHEET * z, SHEET * z), on = (r, f, ...a) => { c.save(); c.scale(z, z); c.translate(r[0], r[1]); c.beginPath(); c.rect(0, 0, r[2], r[3]); c.clip(); f(c, k, r, ...a); c.restore(); }, low = r => [r[0], r[1] + CELL, r[2], r[3]];
  on(BODY, skin); on(FOLD, closed); on(ARM, arm, false); on(LINING, arm, true);
  on(PRIM, vane, C.prim, C.tip, { seed: 1 }); on(low(PRIM), vane, 0xa9aeb4, 0x6d7177, { seed: 2, deep: .2 }); on(SEC, vane, C.back, C.pale, { band: [.7, .9], seed: 3 }); on(low(SEC), vane, 0xb4b9be, 0x9a9fa5, { seed: 4, deep: .2 });
  on(TAIL, vane, C.back, C.back, { band: [.74, .96], seed: 5 }); on(low(TAIL), vane, 0x8d939b, 0x8d939b, { band: [.74, .96], seed: 6 }); on(EDGE, vane, C.back, C.back, { band: [.74, .96], pale: true, seed: 7 }); on(low(EDGE), vane, 0x9aa0a7, 0x8d939b, { band: [.74, .96], seed: 8 });
  on(EYE, (c, k) => { c.fillStyle = '#101013'; c.fillRect(0, 0, 256, 256); const g = c.createRadialGradient(128, 128, 40, 128, 128, 104); g.addColorStop(0, '#c9682a'); g.addColorStop(.45, '#ad4a1c'); g.addColorStop(.85, '#7a2a14'); g.addColorStop(1, '#2a100a'); c.fillStyle = g; c.beginPath(); c.arc(128, 128, 104, 0, 7); c.fill(); for (let i = 0; i < 90; i++) { const a = k.hash(i, 71) * TAU, o = k.hash(71, i); c.strokeStyle = o > .5 ? 'rgba(255,190,90,.22)' : 'rgba(60,10,0,.25)'; c.lineWidth = 2; c.beginPath(); c.moveTo(128 + Math.cos(a) * 50, 128 + Math.sin(a) * 50); c.lineTo(128 + Math.cos(a) * (70 + o * 30), 128 + Math.sin(a) * (70 + o * 30)); c.stroke(); } c.fillStyle = '#060607'; c.beginPath(); c.arc(128, 128, 54, 0, 7); c.fill(); });
  on(SCUTE, (c, k) => { c.fillStyle = css(C.pink); c.fillRect(0, 0, 256, 256); for (let y = 0, r = 0; y < 256; y += 16, r++) for (let x = -20 + (r & 1) * 20; x < 256; x += 42) { const h = k.hash(x + 40, r); c.fillStyle = h > .5 ? 'rgba(255,205,190,.16)' : 'rgba(70,10,14,.16)'; c.beginPath(); c.roundRect(x + 1, y + 1, 39, 13, 5); c.fill(); c.strokeStyle = 'rgba(60,16,18,.5)'; c.lineWidth = 2; c.stroke(); } });
  on(HORN, (c, k) => { const g = c.createLinearGradient(0, 0, 256, 0); g.addColorStop(0, '#4a474a'); g.addColorStop(.6, '#2f2d31'); g.addColorStop(1, '#4d484a'); c.fillStyle = g; c.fillRect(0, 0, 256, 128); for (let i = 0; i < 50; i++) { c.fillStyle = `rgba(255,255,255,${.05 * k.hash(i, 81)})`; c.fillRect(k.hash(81, i) * 256, k.hash(i, 82) * 128, 60, 2); } });
  on(CHALK, c => { c.fillStyle = '#fff'; c.fillRect(0, 0, 64, 64); });
  const t = new k.THREE.CanvasTexture(c.canvas); t.colorSpace = k.THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

// ---------- the skin that bends
// aB: which joint bends this corner (1 head, 2 and 3 the outer wings, 4 the tail), how much, and how much of the face or of the shoulder; last, how far a coo swells it. uB: those joints' own matrices, kept up to date by three.js itself.
const NECK = [0, .15, -.045], HIP = [0, .1, .01], FACE = [0, .082, -.035], SHO = [.03, .163, -.03], IN = .125, ROOT = [0, .106, .098], v3 = a => `vec3(${a.map(v => v.toFixed(5)).join()})`;
const BEND = `attribute vec4 aB; uniform mat4 uB[7];
void turn(mat4 M, vec3 o, float w, inout vec3 p, inout vec3 n) { vec3 a = normalize(mix(vec3(1., 0., 0.), normalize(M[0].xyz), w)), b = mix(vec3(0., 1., 0.), normalize(M[1].xyz), w); b = normalize(b - a * dot(a, b)); mat3 R = mat3(a, b, cross(a, b)); n = R * n; p = R * (p - o) + mix(o, M[3].xyz, min(w, 1.)); }
// The root of the wing lies along the back and stays there; further out it goes with the joint. A closed wing is shrunk to nothing.
void shoulder(mat4 M, float w, inout vec3 p, inout vec3 n) { vec3 a = normalize(mix(vec3(1., 0., 0.), normalize(M[0].xyz), w)), b = mix(${v3([0, Math.cos(SLOPE), Math.sin(SLOPE)])}, normalize(M[1].xyz), w); b = normalize(b - a * dot(a, b)); mat3 R = mat3(a, b, cross(a, b)); n = R * n; p = R * p * step(.5, length(M[0].xyz)) + M[3].xyz; }
void bend(inout vec3 p, inout vec3 n) {
  if (aB.x < .5) return;
  if (aB.x < 1.5) { p += n * (length(uB[0][0].xyz) - 1.) * .035 * aB.w; p -= ${v3(NECK.map((v, i) => v - HIP[i]))}; /* a coo blows up the crop */ if (aB.z > 0.) turn(uB[1], ${v3(FACE)}, aB.z, p, n); turn(uB[0], vec3(0.), aB.y, p, n); p += ${v3(NECK.map((v, i) => v - HIP[i]))} * (1. - aB.y); }
  else if (aB.x < 2.5) { turn(uB[2], ${v3([IN, -.0012, 0])}, aB.y, p, n); shoulder(uB[5], aB.z, p, n); }
  else if (aB.x < 3.5) { turn(uB[3], ${v3([-IN, -.0012, 0])}, aB.y, p, n); shoulder(uB[6], aB.z, p, n); }
  else { float s = length(uB[4][0].xyz), a = aB.y * (s - 1.) * .52, c = cos(a), d = sin(a); p.xz = vec2(c * p.x + d * p.z, c * p.z - d * p.x); n.xz = vec2(c * n.x + d * n.z, c * n.z - d * n.x); p.x /= s; n.x *= s; } // the tail opens like a fan instead of growing wide
}`;
function materials(k) {
  const T = k.THREE, uB = { value: Array.from({ length: 7 }, () => new T.Matrix4()) }, m = new T.MeshStandardMaterial({ map: paint(k), vertexColors: true, roughness: .86, side: T.DoubleSide }), d = new T.MeshDepthMaterial({ side: T.DoubleSide }); m.name = 'pigeon-close';
  m.onBeforeCompile = s => { s.uniforms.uB = uB;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 aS; attribute vec3 aM; varying vec3 vM; varying vec4 vS; varying vec3 vQ;\n${BEND}`).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvec3 bp = position; bend(bp, objectNormal); vS = aS; vM = aM; vQ = position;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = bp;');
    // aM: a place on the sheet to wear instead, and how much. aS: neck sheen, softness of the outline, wetness, 1 for a feather with a painted underside
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vS; varying vec3 vQ, vM;').replace('#include <map_fragment>', `vec2 pu = vMapUv; if (!gl_FrontFacing && vS.w > .5) pu.y -= ${(CELL / SHEET).toFixed(6)}; vec3 px = texture2D(map, pu).rgb; if (vM.z > .001) px = mix(px, texture2D(map, vM.xy).rgb, min(vM.z, 1.)); diffuseColor.rgb *= px;`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
float f = clamp(abs(dot(normal, normalize(vViewPosition))), 0., 1.); diffuseColor.rgb *= 1. + vS.y * .35 * pow(1. - f, 3.); roughnessFactor = mix(roughnessFactor, .07, vS.z);
if (vS.x > .01) { // neck feathers: green face on and higher up, purple at a glance and lower down; each feather a little different
  float l = dot(px, vec3(.3, .5, .2)), t = f * .6 + (vQ.y - .078) * 9. + (l - .09) * 5.; vec3 gr = mix(vec3(.135, .075, .15), vec3(.045, .15, .11), smoothstep(.28, .95, t)); gr *= (.62 + f * .5) * (.45 + l * 6.); diffuseColor.rgb = mix(diffuseColor.rgb, gr, vS.x * .72); roughnessFactor = mix(roughnessFactor, .5, vS.x); metalnessFactor = vS.x * .22; }`).replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
if (vS.z > .9) { material.specularColor = material.specularColorBlended = vec3(.085); material.roughness = min(material.roughness, .12); } // a wet eye: it shows the sky even in the shade`); };
  m.customProgramCacheKey = () => 'pigeon-close'; d.onBeforeCompile = s => { s.uniforms.uB = uB; s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${BEND}`).replace('#include <begin_vertex>', '#include <begin_vertex>\nvec3 bn = vec3(0.); bend(transformed, bn);'); }; d.customProgramCacheKey = () => 'pigeon-close-depth'; return { m, d, uB };
}

// ---------- shapes
/** Collects smooth sheets into one shape. */
class Shape {
  constructor() { this.p = []; this.n = []; this.uv = []; this.c = []; this.s = []; this.b = []; this.m = []; this.ix = []; }
  /** n rows of m corners; f(i, j) gives { p: [x, y, z], uv: [px, py], c: tint, s: aS, b: aB }. round: the last corner joins the first. */
  net(n, m, f, round = false) {
    const o = this.p.length / 3, P = [], T0 = this.ix.length, N = new Float32Array(n * m * 3); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const v = f(i, j), t = v.c ?? 1; P.push(...v.p); this.uv.push(v.uv[0] / SHEET, 1 - v.uv[1] / SHEET); this.c.push(...(Array.isArray(t) ? t : [t, t, t])); this.s.push(...(v.s || [0, 1, 0, 0])); this.b.push(...(v.b || [0, 0, 0, 0])); this.m.push(0, 0, 0); }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < (round ? m : m - 1); j++) { const J = (j + 1) % m, a = i * m + j, b = i * m + J, c = a + m, d = b + m; for (const [q, r, s] of [[a, b, c], [b, d, c]]) { this.ix.push(o + q, o + r, o + s); const e = [0, 1, 2].map(z => P[r * 3 + z] - P[q * 3 + z]), g = [0, 1, 2].map(z => P[s * 3 + z] - P[q * 3 + z]), x = [e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]]; for (const v of [q, r, s]) for (let z = 0; z < 3; z++) N[v * 3 + z] += x[z]; } }
    if (round) { /* outside out, whichever way it was drawn */ const c = [0, 1, 2].map(z => P.reduce((t, v, i) => i % 3 === z ? t + v : t, 0) / (n * m)); let v = 0; for (let i = 0; i < N.length; i++) v += N[i] * (P[i] - c[i % 3]); if (v < 0) { for (let i = T0; i < this.ix.length; i += 3) [this.ix[i + 1], this.ix[i + 2]] = [this.ix[i + 2], this.ix[i + 1]]; for (let i = 0; i < N.length; i++) N[i] = -N[i]; } }
    for (let i = 0; i < N.length; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; this.n.push(N[i] / l, N[i + 1] / l, N[i + 2] / l); } for (const v of P) this.p.push(v); return this;
  }
  /** Where w(x, y, z) says so, this shape wears the plumage of another round about the nearest point, and takes its normals too unless `bends`: light and feathers run over the join as over one skin. to: where a point of this shape lies on the other. */
  melt(o, w, to = p => p, bends) { for (let i = 0; i < this.p.length; i += 3) { const [x, y, z] = to(this.p.slice(i, i + 3)), a = w(x, y, z); if (!(a > 0)) continue; let t = 0, U = 0, W = 0, q = 0; const V = i / 3, N = [0, 0, 0]; for (let j = 0, B = 0; j < o.p.length; j += 3, B++) { const e = Math.exp(-((o.p[j] - x) ** 2 + (o.p[j + 1] - y) ** 2 + (o.p[j + 2] - z) ** 2) / 2.2e-5) + 1e-30; t += e; U += e * o.uv[B * 2]; W += e * o.uv[B * 2 + 1]; q += e * o.s[B * 4]; for (let k = 0; k < 3; k++) N[k] += e * o.n[j + k]; }
      this.m.splice(V * 3, 3, U / t, W / t, a); this.s[V * 4] = mix(this.s[V * 4], q / t, a); if (bends) continue; const n = Math.hypot(...N) || 1, v = N.map((e, k) => mix(this.n[i + k], e / n, a)), l = Math.hypot(...v) || 1; for (let e = 0; e < 3; e++) this.n[i + e] = v[e] / l; } return this; }
  /** The same again on the other side of the bird. */
  both() { const n = this.p.length / 3, t = this.ix.length; for (let i = 0; i < n; i++) { this.p.push(-this.p[i * 3], this.p[i * 3 + 1], this.p[i * 3 + 2]); this.n.push(-this.n[i * 3], this.n[i * 3 + 1], this.n[i * 3 + 2]); this.uv.push(this.uv[i * 2], this.uv[i * 2 + 1]); this.c.push(...this.c.slice(i * 3, i * 3 + 3)); this.s.push(...this.s.slice(i * 4, i * 4 + 4)); this.b.push(...this.b.slice(i * 4, i * 4 + 4)); this.m.push(...this.m.slice(i * 3, i * 3 + 3)); } for (let i = 0; i < t; i += 3) this.ix.push(this.ix[i] + n, this.ix[i + 2] + n, this.ix[i + 1] + n); return this; }
  copy() { const o = new Shape(); for (const q in o) o[q] = this[q].slice(); return o; }
  move(a) { for (let i = 0; i < this.p.length; i++) this.p[i] -= a[i % 3]; return this; }
  mirror() { for (let i = 0; i < this.p.length; i += 3) { this.p[i] *= -1; this.n[i] *= -1; } for (let i = 0; i < this.ix.length; i += 3) [this.ix[i + 1], this.ix[i + 2]] = [this.ix[i + 2], this.ix[i + 1]]; for (let i = 0; i < this.b.length; i += 4) if (this.b[i] === 2) this.b[i] = 3; return this; }
  add(o) { const n = this.p.length / 3; for (const q of ['p', 'n', 'uv', 'c', 's', 'b', 'm']) for (const v of o[q]) this[q].push(v); for (const i of o.ix) this.ix.push(i + n); return this; }
  geo(k, at = [0, 0, 0]) {
    const g = new k.THREE.BufferGeometry(), F = k.THREE.Float32BufferAttribute, P = this.p.map((v, i) => v - at[i % 3]);
    for (const [n, a, z] of [['position', P, 3], ['normal', this.n, 3], ['uv', this.uv, 2], ['color', this.c, 3], ['aS', this.s, 4], ['aB', this.b, 4], ['aM', this.m, 3]]) g.setAttribute(n, new F(a, z)); g.setIndex(this.ix); return g;
  }
}
/** A smooth line through rows of numbers; x counts rows. */
const along = (K, x) => { const n = K.length - 1, i = Math.min(n - 1, Math.max(0, Math.floor(x))), u = x - i, a = K[Math.max(0, i - 1)], b = K[i], c = K[i + 1], d = K[Math.min(n, i + 2)]; return b.map((_, e) => .5 * (2 * b[e] + (c[e] - a[e]) * u + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * u * u + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * u * u * u)); };
// the outline from the side: a point on the back (y, z), the point below it, half the width there, and how far down the widest part is
const SKIN = [[.0975, .136, .0945, .134, .013, .5], [.1145, .108, .081, .102, .0205, .5], [.134, .082, .0695, .070, .030, .5], [.151, .056, .0665, .042, .040, .5], [.1635, .030, .067, .014, .0475, .5], [.1735, .007, .0705, -.014, .052, .5], [.181, -.011, .0765, -.038, .0535, .5], [.188, -.0245, .0885, -.0625, .051, .52], [.196, -.035, .106, -.0785, .046, .54], [.205, -.0435, .130, -.0865, .0395, .55], [.2145, -.050, .1555, -.0885, .0325, .54], [.2245, -.0545, .178, -.0885, .027, .52], [.2345, -.0578, .197, -.0895, .0225, .5], [.2445, -.062, .2115, -.092, .0192, .5], [.2525, -.069, .2195, -.0955, .0178, .48], [.257, -.078, .2225, -.099, .0172, .48], [.257, -.088, .2245, -.1025, .016, .48], [.252, -.097, .2265, -.106, .0135, .48], [.2455, -.1035, .2285, -.109, .01, .5], [.2405, -.108, .23, -.1115, .0065, .5], [.237, -.1105, .232, -.1125, .003, .5]];
// the closed wing: upper edge (y, z), lower edge (y, z), half width, and the arc it covers
const WING = [[.176, -.050, .110, -.060, .038, .6, 2.3], [.184, -.036, .094, -.046, .0505, .32, 2.35], [.1825, -.015, .083, -.025, .0565, .12, 2.35], [.1755, .010, .0765, .003, .0585, .03, 2.3], [.167, .036, .0745, .030, .0555, .01, 2.2], [.1555, .063, .076, .057, .0485, 0, 2.1], [.1405, .090, .0785, .084, .039, 0, 2], [.1225, .116, .0795, .110, .029, .02, 1.9], [.105, .141, .0785, .136, .0205, .1, 1.8], [.0895, .165, .0755, .161, .013, .3, 1.7], [.078, .183, .072, .181, .006, .7, 1.6]];
const inR = (r, u, v) => [r[0] + 2 + u * (r[2] - 4), r[1] + 2 + v * (r[3] - 4)];
/** Rings of a small closed shape: [y above, z, y below, z, half width]. */
const tube = (S, R, seg, sub, part, s, b, c) => { const n = (R.length - 1) * sub + 1; return S.net(n, seg, (i, j) => { const x = i / sub, [a, d, e, g, w] = along(R, x), t = j / seg * TAU, q = Math.cos(t) / 2 + .5; return { p: [Math.sin(t) * w, mix(e, a, q), mix(g, d, q)], uv: inR(part, x / (R.length - 1), 1 - Math.abs(1 - j / seg * 2)), s, b, c: typeof c === 'function' ? c(x) : c }; }, true); };
const oval = (S, [x, y, z], [a, b, c], tilt, n, m, uv, s, bb, tint) => S.net(n, m, (i, j) => { const e = i / (n - 1) * Math.PI, t = j / m * TAU, Y = Math.sin(e) * Math.cos(t) * b, Z = -Math.cos(e) * c; return { p: [x + Math.sin(e) * Math.sin(t) * a, y + Y * Math.cos(tilt) - Z * Math.sin(tilt), z + Y * Math.sin(tilt) + Z * Math.cos(tilt)], uv, s, b: bb, c: tint }; }, true);

function skinOf() {
  const S = new Shape(), seg = 36, sub = 3, n = (SKIN.length - 1) * sub + 1, FIX = [1, 1, 1, 0], point = (r, t) => { const [a, b, c, d, w, f] = along(SKIN, r), q = Math.cos(t), y = mix(a, c, f), z = mix(b, d, f); return [Math.sin(t) * w, q > 0 ? mix(y, a, q) : mix(y, c, -q), q > 0 ? mix(z, b, q) : mix(z, d, -q)]; };
  S.net(n, seg, (i, j) => { const r = i / sub, t = j / seg * TAU, side = Math.abs(1 - j / seg * 2); return { p: point(r, t), uv: inR(BODY, 1 - side, r / 20), s: [sm(6.6 + side * 1.6, 9.6, r) * (1 - sm(12, 14.2, r)) * (.42 + .58 * Math.sin(Math.min(side, .5) * Math.PI)), 1, 0, 0], b: r > 6.4 ? [1, sm(6.4, 12.6, r), sm(12.6, 15.4, r), sm(7, 9.5, r) * (1 - sm(12, 14.5, r))] : undefined }; }, true);
  return { S, point };
}
function face(S, point) {
  const FIX = [1, 1, 1, 0];
  // bill in two halves, a chalky cere on top
  tube(S, [[.2405, -.1035, .2305, -.1065, .0052], [.2378, -.111, .2295, -.1125, .0042], [.2342, -.1165, .2273, -.117, .0033], [.231, -.121, .2247, -.1208, .0027], [.2275, -.1243, .2215, -.1234, .0018], [.2225, -.126, .2205, -.1252, .0003]], 12, 2, HORN, [0, 0, .5, 0], FIX); tube(S, [[.2335, -.105, .2272, -.1055, .0047], [.2308, -.1135, .2252, -.113, .0035], [.2278, -.119, .2234, -.1185, .0024], [.224, -.1228, .2227, -.1225, .0004]], 10, 2, HORN, [0, 0, .5, 0], FIX, .8);
  const E = new Shape(); oval(E, [.0021, .2376, -.1108], [.0032, .0027, .0058], -.5, 9, 14, inR(CHALK, .5, .5), [0, .3, .1, 0], FIX, [.68, .66, .62]);
  // the eye: a wet ball set in bare grey skin
  let c, R0, T0, d = 9; for (let r = 14; r < 18; r += .1) for (let t = .9; t < 2; t += .05) { const p = point(r, t), e = Math.hypot(p[1] - .2432, p[2] + .0905); if (e < d) { d = e; c = p; R0 = r; T0 = t; } }
  const unit = v => { const l = Math.hypot(...v); return v.map(q => q / l); }, less = (a, b) => a.map((v, e) => v - b[e]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], fw = unit(less(point(R0 - .3, T0), point(R0 + .3, T0))), dn = unit(less(point(R0, T0 + .1), point(R0, T0 - .1))), N0 = unit(cross(fw, dn)), N1 = N0[0] < 0 ? N0.map(v => -v) : N0, upw = unit(cross(N1, fw)), out = (r, t, h) => c.map((v, e) => v + N1[e] * h + fw[e] * Math.cos(t) * r + (upw[1] < 0 ? -1 : 1) * upw[e] * Math.sin(t) * r);
  E.net(6, 16, (i, j) => { const e = (1 - i / 5) * 1.35, t = j / 16 * TAU, r = Math.sin(e) / Math.sin(1.35); return { p: out(.0043 * Math.sin(e), t, .0026 * Math.cos(e) - .0004), uv: [EYE[0] + 128 + Math.cos(t) * r * 122, EYE[1] + 128 - Math.sin(t) * r * 122], s: [0, 0, 1, 0], b: FIX }; }, true);
  E.net(4, 16, (i, j) => { const t = j / 16 * TAU, q = [[.0058, -.0008], [.0053, .0002], [.0047, .0005], [.0041, 0]][i]; return { p: out(q[0], t, q[1]), uv: inR(CHALK, .5, .5), s: [0, 0, .25, 0], b: FIX, c: [.12, .125, .14] }; }, true); return S.add(E.both());
}
/** A long feather. at(u): the point on its shaft and the way across it; w: its width; cut: from where it narrows. */
const quill = (S, n, at, w, part, tint, b, cut = 0) => { const A = at(.5), D = at(.6)[0].map((v, e) => v - A[0][e]), X = A[1], flip = (X[1] * D[2] - X[2] * D[1]) * A[2][0] + (X[2] * D[0] - X[0] * D[2]) * A[2][1] + (X[0] * D[1] - X[1] * D[0]) * A[2][2] < 0; /* its painted top must face up */ return S.net(n + 1, 3, (i, J) => { const j = flip ? 2 - J : J, u = i / n, [p, q, up] = at(u), end = Math.sqrt(Math.max(0, 1 - Math.pow(u, 7))), wd = w * (.72 + .28 * sm(0, .3, u)) * (1 - cut * sm(.4, .62, u)) * Math.max(.05, end), o = [-.36, 0, .64][j] * wd, h = j === 1 ? w * .04 : 0; return { p: p.map((v, e) => v + q[e] * o + up[e] * h), uv: inR(part, u, [.02, .36, .98][j]), s: [0, .5, 0, 1], c: tint, b: typeof b === 'function' ? b(p) : b }; }); };
function fold(skin) {
  const S = new Shape(), n = 31, m = 15, L = WING.length - 1, on = (x, q, off = 0) => { const [a, b, c, d, w, f0, f1] = along(WING, Math.min(L, x)), f = mix(f0, f1, q), h = (Math.cos(f0) - Math.cos(f)) / (Math.cos(f0) - Math.cos(f1)); return [Math.sin(f) * (w + off), mix(a, c, h) + off * Math.cos(f), mix(b, d, h)]; };
  // both edges dip under: the inner one below the feathers of the back, the lower one below the flank
  S.net(n, m, (i, J) => { const j = m - 1 - J, x = i / (n - 1) * L, q = Math.max(0, (j - 1) / (m - 3)), e = j === 0 || j === m - 1, p = on(x, Math.min(1, q), e ? -.004 : 0); return { p, uv: inR(FOLD, x / L, Math.min(1, q)), s: [0, 1, 0, 0] }; });
  S.melt(skin, (x, y, z) => Math.max(1 - sm(-.04, -.012, z), (1 - sm(.004, .02, x)) * (1 - sm(.02, .05, z))));
  // five flight feathers stand clear of it
  for (let i = 0; i < 5; i++) { const x1 = 10.1 - i * .62, x0 = 5.6, q0 = .97 - i * .05, q1 = .8 - i * .13; quill(S, 7, u => { const x = mix(x0, x1, u), q = mix(q0, q1, u * u), p = on(Math.min(L, x), q, .0006 + i * .0007 + .0012 * u - .0045 * (1 - sm(.05, .35, u))), r = on(Math.min(L, x), q + .06, .0006), y = r.map((v, e) => v - p[e]), l = Math.hypot(...y) || 1; if (x > L) { p[2] += (x - L) * .022; p[1] -= (x - L) * .008; } return [p, y.map(v => -v / l), [.8, .6, 0]]; }, .015, PRIM, 1.12 - i * .05); }
  return S.both();
}
/** The open wing, from the shoulder out. Everything past the wrist follows the joint `tip`, and the last few feathers a little more than that, so the wing bows. */
function wing(k) {
  const S = new Shape(), b = p => [2, sm(IN - .035, IN + .035, p[0]) + .35 * Math.pow(Math.max(0, p[0] - .17) / .13, 2), sm(-.018, .05, p[0]), 0];
  const lay = (x, z, a, len, w, y, part, tint, cut = 0, bow = .03) => { const dx = Math.cos(a), dz = Math.sin(a); quill(S, 8, u => [[x + dx * len * u + dz * len * .05 * u * u, y - bow * len * 4 * u * (1 - u) * -.6 - .012 * u * u, z + dz * len * u + dx * len * .07 * u * u], [dz, -.1, -dx], [0, 1, 0]], w, part, tint, b, cut); };
  // ten flight feathers from the hand, the outer ones slotted; eleven from the arm. Each lies on the one outside it
  for (let i = 9; i >= 0; i--) { const u = i / 9; lay(.106 + .062 * u, -.018 - .012 * u, 1.5 - 1.3 * Math.pow(u, .85), .112 + .056 * Math.sin(Math.min(1, u * 1.12) * 1.57), .034 - u * .008, .0005 - u * .002, PRIM, 1 - (i & 1) * .07, u > .55 ? .3 : 0); }
  for (let i = 0; i < 13; i++) lay(.112 - i * .0118, -.012 + i * .0006, 1.5 + i * .012, .107 - i * .0012 - (i > 9 ? (i - 9) * .006 : 0), .029, .0004 + i * .0001, SEC, 1 - (i % 3) * .05);
  // the arm: a rounded front edge, then coverts thinning out over the feathers, and a pale lining below
  const A = [[-.022, -.020, .074, .011], [0, -.032, .072, .0145], [.03, -.039, .064, .0135], [.06, -.043, .053, .0105], [.09, -.047, .049, .0095], [.115, -.0475, .045, .0085], [.14, -.043, .040, .007], [.165, -.036, .034, .0055], [.19, -.028, .026, .0035], [.212, -.0205, .016, .0015]], c = [1, .8, .58, .38, .2, .08, .01, 0, .03, .12, .35, .65, .95], up = [.0032, .0052, .0070, .0088, .0088, .0066, .003, 0, -.0025, -.0035, -.003, -.0015, .0006];
  S.net(19, c.length, (i, J) => { const j = c.length - 1 - J; const [x, z, w, h] = along(A, i / 2), f = h / .0105, low = j > 7, y = up[j] * f + .0008; return { p: [x, y, z + c[j] * w], uv: inR(low ? LINING : ARM, i / 18, c[j]), s: [0, .7, 0, 0], b: b([x, 0, 0]) }; }); return S;
}
function tail() { const S = new Shape(); for (let i = 0; i < 12; i++) { const o = [0, 11, 1, 10, 2, 9, 3, 8, 4, 7, 5, 6][i], u = (o - 5.5) / 5.5, a = u * .1, e = Math.abs(u); quill(S, 6, v => { const l = .108 * v * (1 - .05 * e * e); return [[u * .009 + Math.sin(a) * l, .002 - e * .0035 + i * .00025 - l * .44 - v * v * .002, Math.cos(a) * l - .006], [(u > 0 ? 1 : -1) * Math.cos(a), -.22 * e, 0], [0, 1, .3]]; }, .023, o === 0 || o === 11 ? EDGE : TAIL, 1 - (i & 1) * .05, [4, u, 0, 0]); } return S; }
function leg() {
  const S = new Shape(), fuzz = [0, 1, 0, 0], P = [[.066, .046, .066, -.026, .026], [.053, .036, .051, -.016, .0195], [.0425, .0225, .039, -.0045, .0108], [.0335, .0145, .03, .002, .006], [.0265, .0105, .0255, .0055, .0026]], n = 13;
  S.net(n, 14, (i, j) => { const [a, b, c, d, w] = along(P, i / 3), t = j / 14 * TAU, q = Math.cos(t) / 2 + .5; return { p: [-Math.sin(t) * w, mix(c, a, q), mix(d, b, q)], uv: inR(BODY, .72 + .1 * q, .12 + i * .008), s: fuzz, c: i < 4 ? 1 : mix(1, .6, (i - 3) / (n - 4)) }; }, true);
  /** A scaly limb through points [x, y, z, thickness], claw at the end if asked. */
  const limb = (Q, seg, sub, claw) => { const m = (Q.length - 1) * sub + 1; S.net(m, seg, (i, j) => { const x = i / sub, [a, b, c, r] = along(Q, x), e = along(Q, Math.min(Q.length - 1, x + .1)), s = along(Q, Math.max(0, x - .1)), d = [0, 1, 2].map(z => e[z] - s[z]), l = Math.hypot(...d) || 1, [X, Y, Z] = d.map(v => v / l), h = Math.hypot(X, Z), sx = h > .05 ? [Z / h, 0, -X / h] : [1, 0, 0], u = [Y * sx[2] - Z * sx[1], Z * sx[0] - X * sx[2], X * sx[1] - Y * sx[0]], t = -j / seg * TAU, ring = 1 + .07 * Math.cos(x * TAU * 1.5); return { p: [a, b, c].map((v, z) => v + (sx[z] * Math.cos(t) + u[z] * Math.sin(t)) * r * ring), uv: inR(claw && x > Q.length - 2.05 ? HORN : SCUTE, j <= seg / 2 ? j / seg * 2 : 2 - j / seg * 2, (x / 3) % 1), s: [0, 0, .28, 0] }; }, true); };
  limb([[0, .031, .0085, .0027], [0, .018, .004, .0023], [0, .0075, .0005, .0026], [0, .0035, -.0005, .0024]], 9, 2);
  const toe = (a, len) => { const s = Math.sin(a), c = -Math.cos(a), at = (d, y, r) => [s * d, y, c * d - .0005, r]; limb([at(0, .0042, .0025), at(len * .3, .0034, .0021), at(len * .58, .003, .0021), at(len * .82, .0027, .0017), at(len, .0007, .0003)], 7, 2, true); }; toe(.04, .031); toe(.62, .025); toe(-.6, .025); toe(Math.PI - .2, .015); return S;
}

export function build(k) {
  const { m, d, uB } = materials(k), E = (g, mat = m) => ({ extra: [{ geo: g, mat }] }), rel = (p, o) => p.map((v, i) => v - o[i]), { S: hide, point } = skinOf(), w = wing(k).melt(hide, x => 1 - sm(.015, .06, x), ([x, y, z]) => [x + SHO[0], SHO[1] + y * Math.cos(SLOPE) - z * Math.sin(SLOPE), SHO[2] + y * Math.sin(SLOPE) + z * Math.cos(SLOPE)], true), l = leg(k).melt(hide, (x, y) => sm(.05, .062, y), p => [p[0] + .021, p[1] + .018, p[2] + .004]), at = s => ({ at: [s * SHO[0], SHO[1] - HIP[1], SHO[2] - HIP[2]], parent: 'body' }), foot = [0, .064, .004]; let J0 = null;
  return {
    joints: {
      body: { at: HIP, ...E(face(hide.copy(), point).move(HIP).add(w).add(w.copy().mirror()).geo(k)) }, head: { at: rel(NECK, HIP), parent: 'body' }, face: { at: FACE, parent: 'head' }, fold: { parent: 'body', ...E(fold(hide).geo(k, HIP)) }, tail: { at: rel(ROOT, HIP), parent: 'body', ...E(tail().geo(k)) },
      wingR: at(1), wingL: at(-1), tipR: { at: [IN, -.0012, 0], parent: 'wingR' }, tipL: { at: [-IN, -.0012, 0], parent: 'wingL' }, legR: { at: [.021, .064, .008], ...E(l.geo(k, foot)) }, legL: { at: [-.021, .064, .008], ...E(l.copy().mirror().geo(k, foot)) },
    },
    animate(J, t, s) {
      if (J !== J0) { J0 = J; uB.value = [J.head, J.face, J.tipR, J.tipL, J.tail, J.wingR, J.wingL].map(o => o.matrix); J.root.traverse(o => { if (o.isMesh) o.customDepthMaterial = d; }); }
      move(J, t, s); J.face.rotation.set(0, 0, 0);
    },
  };
}
/** In the air the body levels out, as it stands on a slope and the wings and the neck do not, and the bird looks where it is going. open: 0 standing, 1 flying. nod: how far the neck is stretched down. */
export function level(J, open, nod) { const a = SLOPE * open; J.body.rotation.x -= a; J.head.rotation.x += a; J.wingR.rotation.x += a; J.wingL.rotation.x += a; J.face.rotation.x = Math.max(0, -nod - a) * .8 * open; }
