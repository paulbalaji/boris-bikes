// What the two marble memorials to Victoria and Albert share: surfaces with colour in the folds, mouldings, limbs, wings and robes.
export function carver(k, detail) {
  let LOD = detail > 0 ? .28 : 1;
  const { THREE, put, merge } = k, far = detail > 0, PI = Math.PI, { sin, cos, abs, max, min, hypot } = Math, tmp = new THREE.Color();
  /** How fine everything is made now: lod(q, f) runs f at q times that. */
  const fineness = () => LOD;
  const lod = (q, f) => { const was = LOD; LOD *= q; const g = f(); LOD = was; return g; };
  const n_ = (a, lo = 5) => max(lo, Math.round(a * LOD));
  const sub_ = n => LOD < .5 ? 1 : LOD < .8 ? max(1, Math.round(n * .5)) : n;
  const mix = (a, b, t) => a + (b - a) * t;
  // surfaces with colour in the folds: f(u, v) -> [x, y, z, brightness]
  function surf(nu, nv, f, hex, close = true) {
    const P = [], K = [], I = [], m = close ? nu : nu + 1; tmp.set(hex); const { r, g, b } = tmp;
    for (let i = 0; i <= nv; i++) for (let j = 0; j < m; j++) { const q = f(j / nu, i / nv), s = q[3] ?? 1; P.push(q[0], q[1], q[2]); K.push(r * s, g * s, b * s); }
    const same = (a, b) => abs(P[a * 3] - P[b * 3]) + abs(P[a * 3 + 1] - P[b * 3 + 1]) + abs(P[a * 3 + 2] - P[b * 3 + 2]) < 1e-5; // skip the slivers at the poles
    for (let i = 0; i < nv; i++) for (let j = 0; j < nu; j++) { const a = i * m + j, c = i * m + (j + 1) % m; if (!same(a, c)) I.push(a, c, a + m); if (!same(a + m, c + m)) I.push(c, c + m, a + m); }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); G.setIndex(I); G.computeVertexNormals(); return G.toNonIndexed();
  }
  // profile [[r, y], ...] swept round the axis between two angles; crisp profile, smooth round
  function sweep(prof, seg, hex, a0 = 0, a1 = PI * 2) {
    const P = [], N = [], push = (p, a, n) => { P.push(sin(a) * p[0], p[1], cos(a) * p[0]); N.push(sin(a) * n[0], n[1], cos(a) * n[0]); };
    for (let i = 0; i < prof.length - 1; i++) { const p = prof[i], q = prof[i + 1], l = hypot(q[0] - p[0], q[1] - p[1]) || 1, n = [(q[1] - p[1]) / l, -(q[0] - p[0]) / l]; for (let j = 0; j < seg; j++) { const a = mix(a0, a1, j / seg), b = mix(a0, a1, (j + 1) / seg); push(p, a, n); push(p, b, n); push(q, a, n); push(p, b, n); push(q, b, n); push(q, a, n); } }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); return k.paint(G, hex);
  }
  // profile [[out, y], ...] run round a plan ring (same turning sense as sweep), mitred at the corners
  function mould(ring, prof, hex) {
    const n = ring.length, E = ring.map((p, i) => { const q = ring[(i + 1) % n], l = hypot(q[0] - p[0], q[1] - p[1]); return [-(q[1] - p[1]) / l, (q[0] - p[0]) / l]; });
    const M = E.map((e, i) => { const d = E[(i + n - 1) % n], c = 1 + e[0] * d[0] + e[1] * d[1]; return [(e[0] + d[0]) / c, (e[1] + d[1]) / c]; }), at = (i, [o, y]) => { i %= n; return [ring[i][0] + M[i][0] * o, y, ring[i][1] + M[i][1] * o]; }, P = [];
    for (let s = 0; s < prof.length - 1; s++) for (let i = 0; i < n; i++) { const a = at(i, prof[s]), b = at(i + 1, prof[s]), c = at(i, prof[s + 1]), d = at(i + 1, prof[s + 1]); P.push(...a, ...b, ...c, ...b, ...d, ...c); }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.computeVertexNormals(); return k.paint(G, hex);
  }
  const square = a => [[-a, a], [a, a], [a, -a], [-a, -a]];
  const catmull = (L, t) => { const n = L.length - 1, x = min(n - 1e-6, max(0, t * n)), i = Math.floor(x), f = x - i, a = L[max(0, i - 1)], b = L[i], c = L[i + 1], d = L[min(n, i + 2)]; return b.map((_, q) => { const A = a[q] ?? 0, B = b[q] ?? 0, C2 = c[q] ?? 0, D = d[q] ?? 0; return .5 * (2 * B + (C2 - A) * f + (2 * A - 5 * B + 4 * C2 - D) * f * f + (3 * B - A - 3 * C2 + D) * f * f * f); }); };
  // round limb through points [x, y, z, r], frames carried along so that it never twists
  function limb(pts, hex, seg = 9, sub = 4, mod) {
    seg = n_(seg, 4); const nv = far ? max(2, Math.ceil((pts.length - 1) * .6)) : (pts.length - 1) * sub_(sub), R = [], V = (x, y, z) => new THREE.Vector3(x, y, z); for (let i = 0; i <= nv; i++) R.push(catmull(pts, i / nv)); let nx = null; const F = R.map((q, i) => { const a = R[max(0, i - 1)], b = R[min(nv, i + 1)], t = V(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); if (!nx) nx = abs(t.x) < .8 ? V(1, 0, 0) : V(0, 0, 1); nx.addScaledVector(t, -nx.dot(t)).normalize(); return [nx.clone(), t.clone().cross(nx)]; });
    return surf(seg, nv + 2, (u, v) => { const i = Math.round(v * (nv + 2)) - 1, c = min(nv, max(0, i)), q = R[c], e = i < 0 || i > nv ? 0 : 1, a = u * PI * 2, [x, y] = F[c], m = mod ? mod(a, c / nv) : 1, X = cos(a) * q[3] * e * m, Y = sin(a) * q[3] * e * m; return [q[0] + x.x * X + y.x * Y, q[1] + x.y * X + y.y * Y, q[2] + x.z * X + y.z * Y, mod ? min(1, .3 + m * .7) : 1]; }, hex);
  }
  // feathers and wings: leading edge given in a flat (out, up) frame, bent back by `sweepBack`
  function feather(b, d, len, w, nrm, hex, th = .012) { const D = new THREE.Vector3(...d).normalize(), N = new THREE.Vector3(...nrm).normalize(), S = N.clone().cross(D).normalize(), R = far ? [[0, .6], [1, .5]] : [[0, .5], [.6, 1], [1, .12]], m = R.length - 1; return surf(4, m, (u, v) => { const [t, q] = R[Math.round(v * m)], a = u * PI * 2, x = cos(a) * w * q, y = sin(a) * th * (1.2 - t), dip = -t * t * len * .06; return [b[0] + D.x * len * t + S.x * x + N.x * (y + dip), b[1] + D.y * len * t + S.y * x + N.y * (y + dip), b[2] + D.z * len * t + S.z * x + N.z * (y + dip), .86 + .14 * abs(cos(a))]; }, hex); }
  const seatRobe = (w = 1, hem = 0) => [[hem, 0, .4, .3 * w, .27, .3], [.12, 0, .38, .26 * w, .25, .26], [.36, 0, .3, .24 * w, .3, .2], [.5, 0, .22, .25 * w, .35, .12], [.57, 0, .12, .24 * w, .3, .1], [.62, 0, .0, .21, .17, .1], [.72, 0, -.02, .17, .125, .1]];
  const standRobe = (o = {}) => [[0, 0, o.back ?? -.02, .3, .27, .3], [.1, 0, o.back ?? -.02, .26, .23, .3], [.4, 0, 0, .215, .185, .26], [.7, 0, 0, .2, .165, .2], [.95, 0, 0, .185, .14, .14], [1.08, 0, 0, .135, .11, .1], [1.13, 0, 0, .12, .1, 0]];
  const all = L => merge(L.map(g => g.index ? g.toNonIndexed() : g));
  return { fineness, lod, n_, sub_, tmp, mix, surf, sweep, mould, square, catmull, limb, feather, seatRobe, standRobe, all };
}
