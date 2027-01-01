// How high is London here? The map only knows footprints, and the finished shapes live on the graphics card alone (docs/MEMORY.md).
// So the card is asked: everything solid within 64 m is drawn once from straight above, with its height as the colour, and read back as a grid.
// What is drawn is what you see, so a bird stands on the real slope of a roof, on a chimney, on a statue. Trees are left out: birds fly through them.
import * as THREE from 'three';

const SIDE = 128, N = 512, CELL = SIDE / N, LOW = -10, TALL = 340, STALE = 26; // metres, dots, metres a dot; lowest and highest that fit in the colour; how far to go before the grid is drawn again
/** Street things that hold still and can hold a pigeon. */
const PERCH = new Set(['k2', 'k6', 'pillar_box', 'edward_post_box', 'bus_stop', 'park_bench', 'camel_bench', 'allies_bench', 'street_lamp', 'trafalgar_lamp', 'dolphin_lamp', 'tube_entrance', 'news_stand', 'flower_stall', 'fruit_stall', 'litter_bin', 'dock_terminal', 'dock_point', 'sentry_box', 'cabinet', 'feeder_pillar', 'traffic_light', 'belisha_beacon', 'cafe_set']);

export class Roofs {
  /** o: { renderer, scene, world, cities, ground } */
  constructor(o) {
    Object.assign(this, o); this.dots = new Uint8Array(N * N * 4); this.x = this.z = NaN; this.key = ''; this.wait = 0; this.busy = null; this.drawn = 0; this.again = false;
    // a scene of its own: the city's lights must not be counted again, or every shader would be rebuilt
    this.own = new THREE.Scene(); this.own.matrixWorldAutoUpdate = false; this.own.overrideMaterial = new THREE.ShaderMaterial({
      side: THREE.DoubleSide, vertexShader: `varying float vY;
#include <common>
#include <batching_pars_vertex>
void main() {
  #include <batching_vertex>
  vec4 p = vec4(position, 1.);
  #ifdef USE_BATCHING
  p = batchingMatrix * p;
  #endif
  #ifdef USE_INSTANCING
  p = instanceMatrix * p;
  #endif
  p = modelMatrix * p; vY = p.y; gl_Position = projectionMatrix * viewMatrix * p;
}`, fragmentShader: `varying float vY;
void main() { float h = clamp((vY - ${LOW.toFixed(1)}) / ${TALL.toFixed(1)}, 0., 1.) * 255.; gl_FragColor = vec4(floor(h) / 255., fract(h), 0., 1.); }` });
    this.eye = new THREE.OrthographicCamera(-SIDE / 2, SIDE / 2, SIDE / 2, -SIDE / 2, 1, 400); this.eye.rotation.set(-Math.PI / 2, 0, 0);
    this.card = new THREE.WebGLRenderTarget(N, N, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false });
  }
  /** Which pieces of the map are there, and which landmarks and street things nearby are out in full detail: if that changes, so may the heights. */
  look(x, z) { let k = this.ground.groups.length + ' ' /* another piece of the map may have arrived */; for (const q of this.world.marks) if (q.near?.visible && Math.hypot(q.cx - x, q.cz - z) - q.r < 90) k += q.id; return k; }
  /** Keeps the grid under the bird. now: wait for it, as after a jump across town. */
  follow(x, z, dt, now = false) {
    this.wait -= dt; const far = !(Math.hypot(x - this.x, z - this.z) < STALE); if (!far && this.wait > 0) return; this.wait = .5;
    const lost = !(Math.hypot(x - this.x, z - this.z) < SIDE / 2 - 4), key = this.look(x, z); if (!far && key === this.key && !this.again || this.busy && !lost && !now) return; this.key = key; this.again = lost; /* after a jump the street things are only set out in the next frame: look once more */ this.draw(x, z, now || lost);
  }
  draw(x, z, now) {
    const { renderer: R, own, eye, card } = this, S = this.scene, list = own.children, undo = [], half = SIDE * .72, see = m => { if (!m.visible) undo.push([m, false]); m.visible = true; list.push(m); }, within = m => { const s = m.geometry.boundingSphere; return s && Math.hypot(s.center.x - x, s.center.z - z) - s.radius < half; };
    for (const c of this.cities) for (const m of c.group.children) if (m.isMesh && m.geometry && within(m)) see(m);
    for (const g of this.ground.groups) g.traverse(m => { if (m.isMesh && !m.isBatchedMesh && m.geometry.boundingBox?.max.y > .5) see(m); }); /* parapets, river walls and railway viaducts */
    const put = []; for (const q of this.world.marks) { const near = !!q.near?.visible, d = Math.hypot(q.cx - x, q.cz - z) - q.r; if (near && d < half) { for (const m of q.near.meshes) if (!m.material.transparent) see(m); } else if (q.ids.length) { put.push([q, q.drawn]); this.world.put(q, d < half); } }
    for (const m of S.children) if (m.isBatchedMesh && /^far:(?!clear|water)/.test(m.name)) see(m);
    for (const f of this.world.fleets) if (PERCH.has(f.id)) for (const c of [f.a, f.b]) for (const m of c?.meshes || []) if (m.count) { const cull = m.frustumCulled; m.frustumCulled = false; undo.push([m, m.visible, cull]); m.visible = true; list.push(m); }
    eye.position.set(x, 370, z); eye.updateMatrixWorld(); const t = R.getRenderTarget(), a = R.getClearColor(new THREE.Color()), b = R.getClearAlpha(), s = R.shadowMap.autoUpdate, clear = R.autoClear;
    try { R.shadowMap.autoUpdate = false; R.autoClear = false; R.setRenderTarget(card); R.setClearColor(0, 0); R.clear(); R.render(own, eye); } finally { list.length = 0; R.setRenderTarget(t); R.setClearColor(a, b); R.shadowMap.autoUpdate = s; R.autoClear = clear; for (const [m, v, cull] of undo) { m.visible = v; if (cull !== undefined) m.frustumCulled = cull; } for (const [q, v] of put) this.world.put(q, !!v); }
    this.drawn++; const mine = this.busy = {}, done = d => { this.dots = d; this.x = x; this.z = z; this.busy = null; };
    if (now) { R.readRenderTargetPixels(card, 0, 0, N, N, this.dots); done(this.dots); } else { const d = new Uint8Array(N * N * 4); R.readRenderTargetPixelsAsync(card, 0, 0, N, N, d).then(() => { if (this.busy === mine) done(d); }, () => { if (this.busy === mine) this.busy = null; }); }
  }
  dot(i, j) { if (i < 0 || j < 0 || i >= N || j >= N) return NaN; const k = (j * N + i) * 4, d = this.dots; return d[k + 3] ? (d[k] + d[k + 1] / 255) / 255 * TALL + LOW : NaN; }
  /** The top of whatever stands at x, z, or NaN where nothing does or nobody knows. */
  top(x, z) {
    const u = (x - this.x) / CELL + N / 2 - .5, v = (this.z - z) / CELL + N / 2 - .5, i = Math.floor(u), j = Math.floor(v), a = this.dot(i, j), b = this.dot(i + 1, j), c = this.dot(i, j + 1), d = this.dot(i + 1, j + 1), hi = Math.max(a, b, c, d), lo = Math.min(a, b, c, d);
    if (hi - lo < .45) { const p = u - i, q = v - j; return (a * (1 - p) + b * p) * (1 - q) + (c * (1 - p) + d * p) * q; } /* one slope: read between the dots */ return this.dot(Math.round(u), Math.round(v));
  }
}
