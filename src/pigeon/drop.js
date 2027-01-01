// What a pigeon leaves behind. A key that is written down nowhere in the game (docs/PIGEON.md has it): a blob falls from the tail, and whoever it lands on groans and runs.
// The falling is worked out here. How somebody runs away is fright() in src/people.js, so walls, side roads and other people count as they always do.
import * as THREE from 'three';
import { hash } from '../data.js';

const G = 9.8, PAUSE = .55, NEAR = .5, MOST = 40, FALLING = 8, DRY = 75, WORN = 30; // m/s2; seconds between two; metres from the middle of a head that still count; how many splats and blobs at once; seconds a splat lasts, on the ground and on somebody
const LINES = ['Good luck, supposedly.', 'Nobody has said thank you yet.', 'It brushes out once it is dry.', 'That was a clean coat.', 'Luck, by the bucketful.'];
const M = new THREE.Matrix4(), T = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), N = new THREE.Vector3(), S = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);

export class Drop {
  constructor(bird) {
    this.b = bird; this.wait = 0; this.k = 0; this.fall = []; this.marks = []; const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .45, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    const mesh = (name, g, n) => { const q = new THREE.InstancedMesh(g, m, n); q.name = name; q.frustumCulled = false; q.count = 0; q.userData.keep = true; q.receiveShadow = true; bird.scene.add(q); return q; }; this.blobs = mesh('drop', blob(), FALLING * 3); this.flat = mesh('splat', splat(), MOST); this.worn = mesh('splat-worn', cap(), MOST);
  }
  /** The key. Nothing happens on flat ground, or too soon after the last one. */
  go() {
    const F = this.b, B = F.bike, p = B.pos; if (this.wait > 0 || !(F.up || B.y > F.street(p.x, p.z).y + .3) || this.fall.length >= FALLING) return; this.wait = PAUSE;
    const [fx, fz] = B.fwd(), v = F.up ? B.v : -.6; /* sitting, it goes backwards, clear of the ledge if the tail is over it */ this.fall.push({ x: p.x - fx * .14, y: B.y + .07, z: p.z - fz * .14, vx: fx * v, vy: Math.min(0, F.up ? F.vy : 0) - .4, vz: fz * v, k: ++this.k, t: 0 }); F.sound.one('splat', .1, { rate: 1.9, send: .05 });
  }
  clear(all) { this.fall.length = 0; if (all) this.marks.length = 0; this.draw(); }
  update(dt) {
    this.wait = Math.max(0, this.wait - dt); for (const m of this.marks) m.t += dt; if (this.marks.length) this.marks = this.marks.filter(m => m.t < (m.p ? WORN : DRY) && !m.p?.gone);
    if (this.fall.length) this.fall = this.fall.filter(q => !this.move(q, dt));
  }
  /** Moves one blob on. True once it has landed. */
  move(q, dt) {
    const F = this.b, H = F.roofs, C = F.streets, who = this.under(q); q.t += dt; q.vy -= G * dt; const n = Math.max(1, Math.ceil(Math.hypot(q.vx, q.vy, q.vz) * dt / .1));
    for (let i = 0; i < n; i++) {
      const a = q.x + q.vx * dt / n, b = q.z + q.vz * dt / n; if (H.top(a, b) > q.y + .35 && !(q.y < 4.6 && C.clear(q.x, q.z, a, b))) q.vx = q.vz = 0; /* a wall: it runs down it */ else { q.x = a; q.z = b; }
      q.y += q.vy * dt / n; for (const p of who) if (this.meets(q, p)) return true;
      const f = F.floor(q.x, q.z, q.y); if (q.y <= f.y) { if (!f.wet) { this.mark({ x: q.x, y: f.y, z: q.z, n: this.slope(q.x, q.z, f.y), k: q.k, t: 0 }); this.cry('splat', q.x, q.z, .3); } return true; }
    } return q.t > 9;
  }
  /** Those it could land on within this step. Nobody who is lying down: they have enough to deal with. */
  under(q) { return (this.b.traffic.p || []).filter(p => !p.gone && !p.down && Math.abs(p.x - q.x) < 2 && Math.abs(p.z - q.z) < 2); }
  /** Does it come down on the head or shoulders of p? Then p has it, and this blob is done. */
  meets(q, p) {
    const h = this.head(p); if (Math.hypot(h.x - q.x, h.z - q.z) > NEAR) return false; const up = q.y - h.y; if (p.has.some(k => k.startsWith('umbrella')) && up > .1 && up < .5) { this.cry('splat', q.x, q.z, .35); return true; } /* well prepared */
    if (up > .06 || up < -.32) return false; this.marks = this.marks.filter(m => m.p !== p); this.mark({ p, k: q.k, t: 0 }); this.cry('splat', h.x, h.z, .35); if (!p.from && !p.due && !p.guest) this.hit(p, h); /* the others belong to another rider's game: it does not hear of this, so here they walk on */ return true;
  }
  hit(p, h) {
    const F = this.b, she = /woman|mum|_f$/.test(p.id); F.traffic.people.fright(p); this.cry('eurgh' + (she ? 0 : 1 + p.n % 2), h.x, h.z, .75, .94 + hash(p.n, 71) * .14);
    const n = F.saved.hits = (F.saved.hits || 0) + 1; F.ui.save(); if (n === 1 || n % 10 === 0) F.ui.toast(n === 1 ? 'A direct hit' : `${n} direct hits`, LINES[n === 1 ? 0 : n / 10 % LINES.length], '', 3000);
  }
  cry(name, x, z, gain, rate = 1) { this.b.sound.ears?.once(name, x, z, { gain, rate, ref: 7, far: 80 }); }
  mark(m) { this.marks.push(m); if (this.marks.length > MOST) this.marks.shift(); }
  /** The crown of somebody's head, from the bones they were last drawn with. Leaves the way the head is turned in T. */
  head(p) {
    const b = p.body; if (p.fresh) return P.set(p.x, p.y + b.H * p.scale * (p.sit ? .72 : 1), p.z); /* not drawn yet: about there */ const o = this.b.traffic.people.crowd.bonesOf(p.row), i = 60, s = p.scale, w = s * p.wide, c = Math.cos(p.yaw), k = Math.sin(p.yaw), J = b.J[5]; M.set(c * w, 0, -k * w, p.x, 0, s, 0, p.y, k * w, 0, c * w, p.z, 0, 0, 0, 1); T.set(o[i], o[i + 1], o[i + 2], o[i + 3], o[i + 4], o[i + 5], o[i + 6], o[i + 7], o[i + 8], o[i + 9], o[i + 10], o[i + 11], 0, 0, 0, 1).premultiply(M);
    return P.set(J[0], b.crown.y, b.crown.mid).applyMatrix4(T);
  }
  /** Which way is up on this bit of roof. */
  slope(x, z, y) { const H = this.b.roofs, d = (a, b) => { const t = H.top(x + a, z + b); return Math.abs(t - y) < .3 ? t - y : 0; }, e = .2; return [(d(-e, 0) - d(e, 0)) / (2 * e), 1, (d(0, -e) - d(0, e)) / (2 * e)]; }

  /** After the people have moved, so that what is on a head stays on it. */
  draw() {
    const { blobs: A, flat: B, worn: C } = this; let n = 0; for (const q of this.fall) { Q.setFromUnitVectors(UP, N.set(q.vx * .15, q.vy - 1, q.vz * .15).normalize()); /* as it looks to the bird that flies along with it */ for (let j = 0; j < 3; j++) { const b = j * (.05 - q.vy * .012), r = [1, .62, .4][j], w = (hash(q.k, j) - .5) * .03 * j; P.set(q.x - N.x * b + w, q.y - N.y * b, q.z - N.z * b - w); A.setMatrixAt(n++, M.compose(P, Q, S.set(r, r * (1.15 - q.vy * .06), r))); } } done(A, n);
    let f = 0, w = 0; for (const m of this.marks) { const last = m.p ? WORN : DRY, r = Math.min(1, .3 + m.t * 9) * Math.min(1, (last - m.t) / 3), a = hash(m.k, 3) * 6.28; if (m.p) { if (m.p.gone || m.p.down || m.p.fresh) continue; const h = this.head(m.p); const c = m.p.body.crown; M.copy(T).setPosition(h); C.setMatrixAt(w++, M.multiply(T.makeScale(r * c.x, r, r * c.z))); } else { Q.setFromUnitVectors(UP, N.set(...m.n).normalize()); P.set(m.x, m.y, m.z).addScaledVector(N, .004 + (m.k % 5) * .0008); M.compose(P, Q, S.setScalar(r * (.13 + hash(m.k, 9) * .06))); B.setMatrixAt(f++, M.multiply(T.makeRotationY(a))); } } done(B, f); done(C, w);
  }
}
const done = (m, n) => { if (!n && !m.count) return; m.count = n; m.instanceMatrix.needsUpdate = true; };
const paint = (g, f) => { const a = g.attributes.position, c = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) c.set(f(a.getX(i), a.getY(i), a.getZ(i), i), i * 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); return g; };
const WHITE = [.86, .86, .8], GREY = [.13, .14, .1], tone = k => WHITE.map((v, i) => v + (GREY[i] - v) * k);
/** In the air: a drop with the dark part at the front. */
const blob = () => paint(new THREE.SphereGeometry(.034, 10, 8), (x, y) => tone(y > .02 ? .75 : 0));
/** On the ground: a white blot with fingers, a dark middle a little to one side, and a few specks. One metre across from middle to tip; draw() makes it small. */
function splat() {
  const V = [], I = [], C = [], put = (x, y, z, k) => (V.push(x, y, z), C.push(...tone(k)), V.length / 3 - 1);
  /** n points round; arms: how many fingers it throws out. */ const blot = (cx, cz, r, n, arms, dark) => {
    const A = Array.from({ length: arms }, (_, i) => [(i + (hash(i, 31) - .5) * .8) / arms * 6.2832, .12 + .42 * hash(i, 37) ** 1.5, .09 + .1 * hash(i, 41)]), edge = a => { let d = .52 + .05 * Math.sin(a * 2 + 1); for (const [b, l, w] of A) { const q = Math.atan2(Math.sin(a - b), Math.cos(a - b)) / w; d += l / (1 + q * q * q * q); } return Math.min(1, d); };
    const mid = put(cx + r * .06, r * .035, cz, dark), rows = [[.22, .04, dark], [.4, .045, dark * .12], [.82, .03, 0], [1, 0, 0]].map(([u, y, k]) => Array.from({ length: n }, (_, i) => { const a = i / n * 6.2832, d = u < .5 ? u * (1 + .3 * Math.sin(a * 3 + 2) + .15 * Math.sin(a * 5)) : u * edge(a); return put(cx + Math.cos(a) * d * r + (u < .5 ? r * .06 : 0), y * r, cz + Math.sin(a) * d * r, k); }));
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; I.push(mid, rows[0][j], rows[0][i]); for (let q = 0; q < 3; q++) { const a = rows[q], b = rows[q + 1]; I.push(a[i], a[j], b[i], b[i], a[j], b[j]); } } };
  blot(0, 0, 1, 72, 9, 1); for (let i = 0; i < 7; i++) { const a = i * .9 + hash(i, 61), d = 1 + hash(i, 62) * .55; blot(Math.cos(a) * d, Math.sin(a) * d, .07 + hash(i, 63) * .09, 10, 0, 0); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
/** On a head: a blot that lies over the crown and has started to run. As wide as the head is where x and z are 1. */
function cap() {
  const n = 40, V = [], C = [], I = [], edge = a => .8 + .14 * Math.sin(a * 3 + 1) + .1 * Math.sin(a * 5 + 2), drip = a => Math.max(0, Math.sin(a * 4 + .6)) ** 6 * .07; V.push(0, .02, 0); C.push(...tone(.1));
  for (let q = 1; q <= 6; q++) for (let i = 0; i < n; i++) { const a = i / n * 6.2832, u = q / 6, r = u * edge(a) + (q === 6 ? drip(a) * 2 : 0); V.push(Math.cos(a) * r, .02 - .07 * r * r - (q === 6 ? .012 + drip(a) : 0), Math.sin(a) * r); C.push(...tone(Math.hypot(Math.cos(a) * r - .15, Math.sin(a) * r + .3) < .3 ? .85 : 0)); const j = (i + 1) % n, o = 1 + (q - 1) * n, p = o - n; if (q === 1) I.push(0, 1 + j, 1 + i); else I.push(p + i, p + j, o + i, o + i, p + j, o + j); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
