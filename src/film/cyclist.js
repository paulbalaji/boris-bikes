// Anybody from the crowd as the lead: one of the bodies in src/people/cast.js on a hire bike. A shot asks for it with lead.who; see src/film/riders.js.
import * as THREE from 'three';
import { model } from '../world.js';
import { single } from '../kit.js';
import { BIKE } from '../hero/acts.js';
import { cycle, NB } from '../people/pose.js';
import { palette } from '../people/cast.js';
import { body, skin } from './moments.js';
import { seat } from './lead.js';
import { track, drift } from './track.js';

const JACKET = 4, BOTTOM = 5, US = 14, AS = 20; // their places in SLOTS, tools/people/bake.mjs; and how finely a thigh is measured, along and round
/** The dark patch under something that stands on the road: the sun's shadow alone leaves tyres hovering. */
const patch = (() => { let t; return (w, l, k) => { if (!t) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); for (const [a, b] of [[0, 1], [.35, .72], [.7, .2], [1, 0]]) r.addColorStop(a, `rgba(0,0,0,${b})`); g.fillStyle = r; g.fillRect(0, 0, 64, 64); t = new THREE.CanvasTexture(c); } const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: t, color: 0, transparent: true, opacity: k, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.renderOrder = 3; return m; }; })();

export class Cyclist {
  constructor(o) { this.o = o; }
  async load(scene) {
    const { who, pal = 0, tone, tall } = this.o, b = this.b = await body(who), n = b.n, F = new Float32Array(n * 2), C = new Float32Array(n * 3), P = palette(who, pal, 0); this.scene = scene;
    for (const [s, hex] of Object.entries(tone || {})) { const c = new THREE.Color(hex); P[s * 4] = c.r; P[s * 4 + 1] = c.g; P[s * 4 + 2] = c.b; }
    for (let i = 0; i < n; i++) { F[i * 2] = b.G.uv[i * 2] / 65535; F[i * 2 + 1] = b.G.uv[i * 2 + 1] / 65535; const s = b.G.n[i * 4 + 3]; for (let r = 0; r < 3; r++) C[i * 3 + r] = P[s * 4 + r]; }
    const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('uv', new THREE.BufferAttribute(F, 2)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setIndex(new THREE.BufferAttribute(b.i.slice(0, b.idx[0]), 1));
    const m = this.mesh = new THREE.Mesh(g, b.mat); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; this.root = new THREE.Group(); this.root.add(m); scene.add(this.root);
    // the saddle is as high as it is, so whoever has short legs is made a little taller, and the other way round
    const J = b.J, d = (a, c) => Math.hypot(J[a][0] - J[c][0], J[a][1] - J[c][1], J[a][2] - J[c][2]), leg = d(14, 15) + d(15, 16); this.scale = tall ?? THREE.MathUtils.clamp(.9 / leg, .97, 1.12); m.scale.setScalar(this.scale);
    this.bike = single(await model('boris_bike', 0, false)); scene.add(this.bike); this.M = new Float32Array(NB * 12);
    this.foot = new THREE.Group(); for (const [w, l, z, k] of [[.13, .34, .55, .8], [.13, .34, -.56, .8], [.75, 2, 0, .34]]) { const p = patch(w, l, k); p.position.set(0, .008, z); this.foot.add(p); } scene.add(this.foot);
    // the loose part of a coat: each point below the hips, and how freely it hangs
    this.loose = []; for (let i = 0; i < n; i++) if (b.G.n[i * 4 + 3] === JACKET) { const w = THREE.MathUtils.clamp((J[0][1] + .02 - b.G.p[i * 3 + 1]) / .3, 0, 1); if (w > 0) this.loose.push([i, w * w * (3 - 2 * w), b.G.p[i * 3], b.G.p[i * 3 + 1], b.G.p[i * 3 + 2]]); }
    // seams have two points in one place: they are moved as one
    const at = new Map(), near = []; this.weld = this.loose.map(([i, , x, y, z], k) => { const key = [x, y, z].map(v => v.toFixed(5)).join(); if (!at.has(key)) { at.set(key, at.size); near.push(new Set()); } return at.get(key); });
    const of = new Map(this.loose.map(([i], k) => [i, this.weld[k]])), ix = g.index.array; for (let f = 0; f < ix.length; f += 3) for (let e = 0; e < 3; e++) { const p = of.get(ix[f + e]), r = of.get(ix[f + (e + 1) % 3]); if (p !== undefined && r !== undefined && p !== r) { near[p].add(r); near[r].add(p); } } this.near = near.map(s => [...s]);
    this.trews = [[], []]; for (let i = 0; i < n; i++) if (b.G.n[i * 4 + 3] === BOTTOM) this.trews[b.G.p[i * 3] < 0 ? 0 : 1].push(i); this.hide(); return this;
  }
  set(q, t) {
    this.root.visible = this.bike.visible = this.foot.visible = true; const act = q.act || {}, sd = this.o.seed ?? 3, val = (v, t) => Array.isArray(v) ? track(v)(t) : v || 0, go = Math.min(1, q.v / 5);
    // nobody rides dead straight: the bike tips a little away from each push, and the bars are forever being put right
    q = { ...q, lean: (q.lean || 0) + (Math.sin(q.crank) * .011 * q.pedal + drift(t * .8, sd + 70) * .012) * go, steer: (q.steer || 0) + (drift(t * 1.1, sd + 80) * .03 + Math.sin(q.crank + .4) * .008) * go };
    const look = val(act.look, t), eye = val(act.eye, t) + (val(act.look, t + .16) - look) * .9 + drift(t * 1.6, sd + 90) * .05; // the eyes go first, the head follows
    cycle(this.b, { crank: q.crank, scale: this.scale, steer: q.steer / 1.15, effort: q.pedal * .7, swing: act.swing ?? 1.5, look, nod: val(act.nod, t), eye, t: t + 20, seed: sd }, BIKE, this.M); skin(this.b, this.M, this.g); this.wind(t, go); this.drape();
    seat(this.root, q); seat(this.bike, q); seat(this.foot, { ...q, lean: 0, pitch: 0, bump: 0 }); this.bike.tick(t, { roll: q.roll, crank: q.crank, steer: q.steer, speed: q.v, brake: 0 });
  }
  /** The air lifts the tails of a coat back, and ripples run along them. */
  wind(t, go) { const P = this.g.attributes.position.array; for (const [i, w, x, y, z] of this.loose) { const a = t * 11 - y * 9 + x * 5, r = Math.sin(a) * .6 + Math.sin(a * 1.7 + z * 8 + 1) * .4; P[i * 3] += (r * .013 + Math.sign(x) * .008) * w * go; P[i * 3 + 1] += (.012 + r * .005) * w * go; P[i * 3 + 2] += (.035 + Math.sin(a * .8 + x * 7) * .016) * w * go; } }
  /** A coat lies on the legs, never in them: each thigh is measured as it is now, and whatever part of the coat is inside is laid on top, its neighbours following. */
  drape() {
    const P = this.g.attributes.position.array, J = this.b.J, M = this.M, N = this.near.length, push = new Float32Array(N * 3), sm = THREE.MathUtils.smoothstep;
    for (const side of [0, 1]) {
      const h = side ? 18 : 14, m = h * 12, put = p => [0, 4, 8].map(r => M[m + r] * p[0] + M[m + r + 1] * p[1] + M[m + r + 2] * p[2] + M[m + r + 3]), A = put(J[h]), B = put(J[h + 1]), L = Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]), ax = [0, 1, 2].map(k => (B[k] - A[k]) / L);
      const fw = [0, 4, 8].map(r => -M[m + r + 2]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], f0 = dot(fw, ax), F = fw.map((v, k) => v - ax[k] * f0), fl = Math.hypot(...F); for (let k = 0; k < 3; k++) F[k] /= fl; const S = [ax[1] * F[2] - ax[2] * F[1], ax[2] * F[0] - ax[0] * F[2], ax[0] * F[1] - ax[1] * F[0]]; // the front of the thigh, and its side
      const R = new Float32Array(US * AS); for (const i of this.trews[side]) { const d = [P[i * 3] - A[0], P[i * 3 + 1] - A[1], P[i * 3 + 2] - A[2]], u = dot(d, ax) / L; if (u < -.1 || u > 1) continue; const f = dot(d, F), s = dot(d, S), j = Math.min(US - 1, Math.floor((u + .1) / 1.1 * US)), a = Math.floor((Math.atan2(s, f) / (2 * Math.PI) + 1) * AS) % AS; R[j * AS + a] = Math.max(R[j * AS + a], Math.min(.15, Math.hypot(f, s))); }
      const T = R.map((v, i) => { const j = i / AS | 0, a = i % AS; let r = v; for (const [dj, da] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) if (j + dj >= 0 && j + dj < US) r = Math.max(r, R[(j + dj) * AS + (a + da + AS) % AS]); return r; }), thick = (u, a) => { const x = Math.min(US - 1.001, Math.max(0, (u + .1) / 1.1 * US - .5)), y = (a / (2 * Math.PI) + 1) * AS - .5, j = x | 0, k = Math.floor(y), g = (j, k) => T[j * AS + (k + AS) % AS], fx = x - j, fy = y - k; return (g(j, k) * (1 - fy) + g(j, k + 1) * fy) * (1 - fx) + (g(j + 1, k) * (1 - fy) + g(j + 1, k + 1) * fy) * fx; };
      this.loose.forEach(([i, , x, y, z], k) => {
        if ((x < 0) !== !side) return; const d = [P[i * 3] - A[0], P[i * 3 + 1] - A[1], P[i * 3 + 2] - A[2]], u = dot(d, ax) / L, w = sm(u, -.08, .06) * (1 - sm(u, .95, 1.1)); if (!w) return;
        const o = [x - J[h][0], 0, z - J[h][2]], rot = [0, 4, 8].map(r => M[m + r] * o[0] + M[m + r + 2] * o[2]); let nf = dot(rot, F), ns = dot(rot, S); const nl = Math.hypot(nf, ns) || 1; nf /= nl; ns /= nl; if (nf < -.35) return; // the back of a coat hangs free
        const f = dot(d, F), s = dot(d, S), out = f * nf + s * ns, off = f * ns - s * nf, r = thick(u, Math.atan2(ns, nf)) + .014; if (Math.abs(off) >= r) return; const need = Math.sqrt(r * r - off * off) - out; if (need <= 0) return; const c = this.weld[k] * 3, q = need * w * sm(nf, -.35, -.05); for (let e = 0; e < 3; e++) push[c + e] = (F[e] * nf + S[e] * ns) * q;
      });
    }
    let D = push.slice(); for (let n = 0; n < 4; n++) { const E = D.slice(); this.near.forEach((L, c) => { if (!L.length) return; const a = [0, 0, 0]; for (const o of L) for (let e = 0; e < 3; e++) a[e] += D[o * 3 + e] / L.length; const own = Math.hypot(push[c * 3], push[c * 3 + 1], push[c * 3 + 2]), av = Math.hypot(...a); if (av * .85 > own) for (let e = 0; e < 3; e++) E[c * 3 + e] = a[e] * .85; }); D = E; }
    this.loose.forEach(([i], k) => { const c = this.weld[k] * 3; P[i * 3] += D[c]; P[i * 3 + 1] += D[c + 1]; P[i * 3 + 2] += D[c + 2]; });
  }
  hide() { this.root.visible = this.bike.visible = this.foot.visible = false; }
  clear() { this.scene.remove(this.root, this.bike, this.foot); this.g.dispose(); }
}
