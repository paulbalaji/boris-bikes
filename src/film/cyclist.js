// Anybody from the crowd as the lead: one of the bodies in src/people/cast.js on a hire bike. A shot asks for it with lead.who; see src/film/riders.js.
import * as THREE from 'three';
import { model } from '../world.js';
import { single } from '../kit.js';
import { BIKE } from '../hero/acts.js';
import { cycle, NB } from '../people/pose.js';
import { palette } from '../people/cast.js';
import { body, skin } from './moments.js';
import { seat } from './lead.js';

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
    this.bike = single(await model('boris_bike', 0, false)); scene.add(this.bike); this.M = new Float32Array(NB * 12); this.hide(); return this;
  }
  set(q, t) {
    this.root.visible = this.bike.visible = true; const act = q.act || {}; cycle(this.b, { crank: q.crank, scale: this.scale, steer: q.steer / 1.15, effort: q.pedal * .7, look: act.look || 0, nod: act.nod || 0, eye: act.eye || 0, t: t + 20, seed: this.o.seed ?? 3 }, BIKE, this.M); skin(this.b, this.M, this.g);
    seat(this.root, q); seat(this.bike, q); this.bike.tick(t, { roll: q.roll, crank: q.crank, steer: q.steer, speed: q.v, brake: 0 });
  }
  hide() { this.root.visible = this.bike.visible = false; }
  clear() { this.scene.remove(this.root, this.bike); this.g.dispose(); }
}
