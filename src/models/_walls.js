// What the buildings made of flat walls share: quads drawn in the frame of the wall one is working on, and the openings, mouldings and ornament set in them.
const mats = {};
/** One of the kit's materials with light added after dark. code: GLSL that adds to totalEmissiveRadiance; vUv2 carries the uv of each corner, kP the place in the model. */
export function night(k, slot, name, code) {
  if (mats[name]) return mats[name]; const base = k.materials()[slot], m = mats[name] = new k.THREE.MeshStandardMaterial({ vertexColors: true, roughness: base.roughness, metalness: base.metalness });
  m.onBeforeCompile = s => { base.onBeforeCompile(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vUv2;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvUv2 = uv;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vUv2;').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${code}`); };
  m.customProgramCacheKey = () => 'nt' + name; m.name = name; return m;
}
export const PANES = 'totalEmissiveRadiance += vec3(1., .66, .33) * uNight * vUv2.x * (.3 + .55 * vUv2.y);';
export const FLOOD = w => `totalEmissiveRadiance += diffuseColor.rgb * vec3(1., .76, .47) * uNight * (${w});`;

/** Shapes gathered slot by slot: S raw quads, G finished geometry. salt: which row of steady random numbers rnd walks along. */
export function walls(k, salt) {
  const { THREE, hash } = k, S = {}, G = {}, C = new Map(), v = new THREE.Vector3(); let mx = new THREE.Matrix4(), seed = 1;
  const rnd = () => hash(seed++, salt), pick = a => a[Math.floor(rnd() * a.length)], lin = h => { let c = C.get(h); if (!c) C.set(h, c = new THREE.Color(h)); return c; };
  /** Raw quad, anticlockwise from outside. f: brightness, or one per corner. */
  function quad(slot, a, b, c, d, hex, f = 1, uv) {
    const o = S[slot] ||= { p: [], c: [], u: [] }, q = lin(hex), P = [a, b, c, d].map(p => v.set(p[0], p[1], p[2]).applyMatrix4(mx).toArray()), T = uv || [0, 0, 1, 1], t = [[T[0], T[1]], [T[2], T[1]], [T[2], T[3]], [T[0], T[3]]];
    for (const i of c === d ? [0, 1, 2] : [0, 1, 2, 0, 2, 3]) { const m = Array.isArray(f) ? f[i] : f; o.p.push(...P[i]); o.c.push(q.r * m, q.g * m, q.b * m); o.u.push(...t[i]); }
  }
  const add = (slot, g) => { for (const q of [g].flat(4)) { const n = q.index ? q.toNonIndexed() : q; n.applyMatrix4(mx); (G[slot] ||= []).push(n); } };
  const within = (m, f) => { const old = mx; mx = old.clone().multiply(m); f(); mx = old; };
  const at = (x, y, z, ry, f) => within(new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z), f);
  /** Work on the wall standing on the line a -> b (a on the viewer's left): x along it, y up, z out towards the viewer. */
  const wall = (a, b, f) => { const dx = b[0] - a[0], dz = b[1] - a[1]; at(a[0], 0, a[1], Math.atan2(-dz, dx), () => f(Math.hypot(dx, dz))); };
  const face = (slot, x0, x1, y0, y1, z, hex, f = 1, uv) => quad(slot, [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], hex, f, uv);
  /** Where one is working now, as a matrix. */
  const frame = () => mx;
  /** The quads of one slot as geometry. */
  const shape = o => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(o.c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(o.u, 2)); g.computeVertexNormals(); return g; };
  return { S, G, rnd, pick, lin, quad, add, within, at, wall, face, frame, shape };
}

/** Classical fronts. far: the version seen from a distance. */
export function classical(k, far, salt) {
  const W = walls(k, salt), { S, G, rnd, quad, add, face, shape } = W, { THREE, box, lathe, cyl } = k, near = !far;
  /** Block standing proud of a wall: no back. skip: sides never seen, any of 'l r t b'. */
  function blk(slot, x0, x1, y0, y1, z0, z1, hex, f = 1, skip = '') {
    face(slot, x0, x1, y0, y1, z1, hex, f); if (far && z1 - z0 < .3) return;
    if (!skip.includes('l')) quad(slot, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], hex, f); if (!skip.includes('r')) quad(slot, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], hex, f);
    if (!skip.includes('t')) quad(slot, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], hex, f); if (!skip.includes('b')) quad(slot, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], hex, f * .8);
  }
  /** Moulding: profile [[z,y],...] from below upwards, run along x0..x1, mitred by e0, e1 metres per metre of projection. */
  const course = (slot, x0, x1, prof, hex, e0 = 0, e1 = 0, f = 1) => { for (let i = 0; i < prof.length - 1; i++) { const [a, c] = prof[i], [b, d] = prof[i + 1]; quad(slot, [x0 - a * e0, c, a], [x1 + a * e1, c, a], [x1 + b * e1, d, b], [x0 - b * e0, d, b], hex, (d === c && b > a ? .8 : 1) * f); } };
  /** Drops triangles without area, joins everything in one slot. */
  const tidy = g => { const p = g.attributes.position.array, keep = []; for (let i = 0; i < p.length; i += 9) { const a = p[i + 3] - p[i], b = p[i + 4] - p[i + 1], c = p[i + 5] - p[i + 2], d = p[i + 6] - p[i], e = p[i + 7] - p[i + 1], f = p[i + 8] - p[i + 2]; if ((b * f - c * e) ** 2 + (c * d - a * f) ** 2 + (a * e - b * d) ** 2 > 1e-11) keep.push(i / 9); } if (keep.length * 9 === p.length) return g; for (const [n, q] of Object.entries(g.attributes)) { const w = q.itemSize * 3, o = new Float32Array(keep.length * w); keep.forEach((t, i) => o.set(q.array.subarray(t * w, t * w + w), i * w)); g.setAttribute(n, new THREE.BufferAttribute(o, q.itemSize)); } return g; };
  const geo = slot => { const L = [...(G[slot] || [])]; if (S[slot]) L.push(shape(S[slot])); return L.length ? tidy(k.merge(L)) : null; };
  const parts = (...names) => Object.fromEntries(names.map(n => [n, geo(n)]).filter(a => a[1]));
  const arc = (w, h, kind, n) => { const r = w / 2, rise = kind === 'round' ? r : kind === 'seg' ? w * .17 : 0; if (!rise) return [[-r, h], [r, h]]; return Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * (1 - i / n), x = kind === 'round' ? Math.cos(a) * r : -r + i / n * w; return [x, h - rise + (kind === 'round' ? Math.sin(a) * r : rise * (1 - (x / r) ** 2))]; }); };
  const curve = o => arc(o.w, o.h, o.kind, far ? 6 : o.w > 2.6 ? 14 : 10).map(([x, y]) => [x + o.x, y + o.y]);
  /** Piece of wall x0..x1, y0..y1 with openings {x (centre), y, w, h, kind, d (depth)} side by side. */
  function panel(slot, x0, x1, y0, y1, z, hex, ops = [], g = [.95, .95, 1, 1]) {
    let c = x0; for (const o of ops) {
      const a = o.x - o.w / 2, b = o.x + o.w / 2, d = o.d ?? .25, P = curve(o), ys = P[0][1], h2 = o.rev ?? hex, s2 = o.rslot ?? slot; if (a - c > .005) face(slot, c, a, y0, y1, z, hex, g); if (o.y > y0 + .005) face(slot, a, b, y0, o.y, z, hex, g);
      for (let i = 0; i < P.length - 1; i++) { const [p, q] = [P[i], P[i + 1]]; if (y1 - Math.min(p[1], q[1]) > .005) quad(slot, [...p, z], [...q, z], [q[0], y1, z], [p[0], y1, z], hex); quad(s2, [...p, z - d], [...q, z - d], [...q, z], [...p, z], h2, .72); }
      quad(s2, [a, o.y, z], [a, o.y, z - d], [a, ys, z - d], [a, ys, z], h2, .9); quad(s2, [b, o.y, z - d], [b, o.y, z], [b, ys, z], [b, ys, z - d], h2, .9); if (o.y > y0 + .005) quad(s2, [a, o.y, z], [b, o.y, z], [b, o.y, z - d], [a, o.y, z - d], h2); c = b;
    } if (x1 - c > .005) face(slot, c, x1, y0, y1, z, hex, g);
  }
  /** Window in an opening: glass that is lit in some rooms, frame, bars nx by ny. meet: the thick rail of a sash, as a share of the height. */
  function sash(o, z, { nx = 2, ny = 4, hex = 0xe3dfd3, meet = .5, on = -1, blind = true, glass = 0x3b464b, thin = .028 } = {}) {
    const a = o.x - o.w / 2, b = o.x + o.w / 2, g = z - (o.d ?? .25), t = .75 + rnd() * .5, P = curve(o), ys = P[0][1], r = rnd(), l = on >= 0 ? on : r < .5 ? .02 : .35 + rnd() * .5, H = o.h, uv = (p, q) => [l, (p - o.y) / H, l, (q - o.y) / H];
    face('panes', a, b, o.y, ys, g, glass, [t * .8, t * .8, t * 1.2, t * 1.2], uv(o.y, ys)); if (o.kind) for (let i = 0; i < P.length - 1; i++) quad('panes', [P[i][0], ys, g], [P[i + 1][0], ys, g], [...P[i + 1], g], [...P[i], g], glass, t * 1.2, uv(ys, ys + 1));
    if (far) { if (!o.plain) { face('white', o.x - .04, o.x + .04, o.y, ys, g + .03, hex); face('white', a, b, o.y + H * meet - .04, o.y + H * meet + .04, g + .03, hex); } return; }
    if (blind && !o.kind && rnd() > .62) { const h = (ys - o.y) * (.15 + rnd() * .4); face('white', a, b, ys - h, ys, g + .008, 0xbcb4a0, .8); }
    const F = (x0, x1, y0, y1, q = .05) => blk('white', x0, x1, y0, y1, g, g + q, hex, 1, x1 - x0 < y1 - y0 ? 'tb' : 'lr'), m = .06; F(a, a + m, o.y, ys, .07); F(b - m, b, o.y, ys, .07); F(a, b, o.y, o.y + .09, .07); if (!o.kind) F(a, b, ys - m, ys, .07);
    for (let i = 1; i < nx; i++) { const x = a + o.w * i / nx, top = o.kind ? curveY(P, x) : ys; F(x - thin / 2, x + thin / 2, o.y, top, .035); } for (let j = 1; j < ny; j++) { const y = o.y + H * j / ny; if (y < ys - .05) F(a, b, y - thin / 2, y + thin / 2, .035); } if (meet) F(a, b, o.y + H * meet - .035, o.y + H * meet + .035, .08);
    if (o.kind) { if (H * meet < ys - o.y - .3 || !meet) F(a, b, ys - .035, ys + .035, .06); for (let i = 0; i < P.length - 1; i++) { const [p, q] = [P[i], P[i + 1]], sh = ([x, y]) => [o.x + (x - o.x) * .93, ys + (y - ys) * .93 - .005]; quad('white', [...sh(p), g + .07], [...sh(q), g + .07], [...q, g + .07], [...p, g + .07], hex); } }
  }
  const curveY = (P, x) => { for (let i = 0; i < P.length - 1; i++) if (x <= P[i + 1][0]) return P[i][1] + (P[i + 1][1] - P[i][1]) * (x - P[i][0]) / (P[i + 1][0] - P[i][0]); return P[0][1]; };
  /** Raised band following the head of an arched opening, from r0 to r1 outside its edge, standing p proud. */
  function hood(slot, o, r0, r1, z, p, hex, n = 0, key = 0) {
    const r = o.w / 2, cy = o.y + o.h - r, m = n || (far ? 6 : 12), pt = (a, q) => [o.x + Math.cos(a) * (r + q), cy + Math.sin(a) * (r + q)];
    for (let i = 0; i < m; i++) { const A = Math.PI * (1 - i / m), B = Math.PI * (1 - (i + 1) / m), gap = n ? .012 : 0, q = [pt(A - gap, r0), pt(B + gap, r0), pt(B + gap, r1), pt(A - gap, r1)], f = n ? .92 + rnd() * .14 : 1; quad(slot, ...q.map(c => [...c, z + p]), hex, f); if (far) continue; quad(slot, [...q[0], z], [...q[1], z], [...q[1], z + p], [...q[0], z + p], hex, .75 * f); quad(slot, [...q[3], z + p], [...q[2], z + p], [...q[2], z], [...q[3], z], hex, f); }
    if (key && !far) keystone(slot, o.x, cy + r, key, z, p, hex);
  }
  function keystone(slot, x, y, s, z, p, hex) { const c = .13 * s, y0 = y - .05, y1 = y + .42 * s, f = z + p + .08; quad(slot, [x - c, y0, f], [x + c, y0, f], [x + c * 1.5, y1, f + .04], [x - c * 1.5, y1, f + .04], hex, 1.04); quad(slot, [x - c, y0, z], [x - c, y0, f], [x - c * 1.5, y1, f + .04], [x - c * 1.5, y1, z], hex, .85); quad(slot, [x + c, y0, f], [x + c, y0, z], [x + c * 1.5, y1, z], [x + c * 1.5, y1, f + .04], hex, .85); quad(slot, [x - c, y0, z], [x + c, y0, z], [x + c, y0, f], [x - c, y0, f], hex, .7); quad(slot, [x - c * 1.5, y1, f + .04], [x + c * 1.5, y1, f + .04], [x + c * 1.5, y1, z], [x - c * 1.5, y1, z], hex); }
  function swag(slot, x, y, w, z, r, hex) { if (far) return; const m = 9, b = Array.from({ length: m }, (_, i) => { const t = i / (m - 1) * 2 - 1; return { at: [x + t * w / 2, y - w * .24 * (1 - t * t), z + r * .3], r: r * (.5 + .8 * (1 - t * t)) * (i % 2 ? 1.2 : .85) }; }); add(slot, k.body(b, hex, 6)); for (const s of [-1, 1]) add(slot, k.body([{ at: [x + s * w / 2, y + .1, z + .04], r: r * .8 }, { at: [x + s * w / 2, y - .02, z + .05], r }, { at: [x + s * w / 2, y - w * .36, z + .03], r: r * .3 }], hex, 5)); }
  function shield(slot, x, y, z, s, hex) { if (far) return; const g = [k.put(lathe([[.42, 0], [.4, .08], [.34, .1], [.3, .07], [.2, .15], [0, .2]], hex, 14), { rot: [Math.PI / 2, 0, 0], scale: [1, 1.25, 1] })]; for (const q of [-1, 1]) g.push(k.body([{ at: [q * .12, .62, .06], r: .05 }, { at: [q * .38, .5, .1], r: .09 }, { at: [q * .52, .2, .09], r: .08 }, { at: [q * .44, -.15, .08], r: .06 }, { at: [q * .5, -.42, .08], r: .09 }, { at: [q * .2, -.6, .06], r: .05 }], hex, 5)); add(slot, k.put(g, { at: [x, y, z], scale: s })); }
  /** Three-quarter column with a leafy capital, axis on the wall face. */
  function corinthian(slot, x, y, h, r, z, hex) {
    const n = far ? 8 : 18, ch = r * 2.3, g = [box(r * 2.7, r * .4, r * 2.7, hex, 0, r * .2), lathe([[r * 1.32, r * .4], [r * 1.35, r * .55], [r * 1.12, r * .8], [r * 1.2, r * .95], [r, r * 1.1], [r * .99, h * .35], [r * .86, h - ch], [r * .95, h - ch + .03], [r * .8, h - ch + .08], [r * .85, h - ch * .5], [r * 1.2, h - r * .35]], hex, n), box(r * 2.5, r * .35, r * 2.5, hex, 0, h - r * .17)];
    if (near) { for (let q = 0; q < 2; q++) for (let i = 0; i < 8; i++) { const a = (i + q * .5) / 8 * 6.283, y0 = h - ch + .06 + q * ch * .3, R = r * (.86 + q * .06); if (Math.cos(a) < -.4) continue; g.push(k.put(k.body([{ at: [0, 0, 0], r: [r * .24, r * .06] }, { at: [0, ch * .28, r * .06], r: [r * .27, r * .06] }, { at: [0, ch * .42, r * .24], r: [r * .15, r * .07] }, { at: [0, ch * .36, r * .36], r: .008 }], hex, 4), { at: [Math.sin(a) * R, y0, Math.cos(a) * R], rot: [0, a, 0] })); } for (const s of [-1, 1]) g.push(k.put(cyl(r * .3, r * .3, r * .22, hex, 9), { at: [s * r * 1.05, h - r * .62, r * 1.05], rot: [Math.PI / 2, 0, -s * .78] })); }
    add(slot, k.put(g, { at: [x, y, z] }));
  }
  /** Row of turned balusters between rails, along x. */
  function rail(slot, x0, x1, y, h, z, hex, gap = .3) { blk(slot, x0, x1, y, y + h * .16, z - .28, z, hex, 1, 'b'); blk(slot, x0, x1, y + h * .84, y + h, z - .32, z + .03, hex); if (far) { face(slot, x0, x1, y + h * .16, y + h * .84, z - .15, hex, .62); return; } const n = Math.max(1, Math.floor((x1 - x0) / gap)); for (let i = 0; i < n; i++) add(slot, lathe([[.055, 0], [.1, h * .2], [.045, h * .48], [.065, h * .68]], hex, 6, x0 + (i + .5) * (x1 - x0) / n, y + h * .16, z - .14)); }
  /** Blocks under a cornice. */
  const dentils = (slot, x0, x1, y0, y1, z, p, w, pitch, hex) => { if (far) return; const n = Math.round((x1 - x0) / pitch); for (let i = 0; i < n; i++) { const x = x0 + (i + .5) * (x1 - x0) / n; blk(slot, x - w / 2, x + w / 2, y0, y1, z, z + p, hex, 1, 't'); } };
  return { ...W, blk, course, tidy, geo, parts, arc, curve, curveY, panel, sash, hood, keystone, swag, shield, corinthian, rail, dentils };
}

/** Fronts of tile and terracotta with wide arches. N: how many pieces an arch is made of. */
export function tiled(k, far, N) {
  const W = walls(k, 23), { quad, add, face } = W, { THREE } = k, PI = Math.PI, near = !far, GLASS = 0x37434a;
  /** Box without a back. F: which faces to draw (f l r t b). */
  function bx(slot, x0, x1, y0, y1, z0, z1, hex, F = 'flrt', f = 1) {
    for (const s of F) s === 'f' ? face(slot, x0, x1, y0, y1, z1, hex, f)
      : s === 'l' ? quad(slot, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], hex, f * .94) : s === 'r' ? quad(slot, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], hex, f * .94)
        : s === 't' ? quad(slot, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], hex, f) : quad(slot, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], hex, f * .7);
  }
  /** Moulding along the wall: pts [[z, y], ...] from the bottom up. m0, m1: how far each end grows per metre of z (mitres). */
  function prof(slot, x0, x1, pts, hex, { m0 = 0, m1 = 0, caps = false, z = 0 } = {}) {
    for (let i = 0; i < pts.length - 1; i++) { const [a, y] = pts[i], [b, t] = pts[i + 1]; if (y === t && a < b && far) continue; quad(slot, [x0 - m0 * a, y, z + a], [x1 + m1 * a, y, z + a], [x1 + m1 * b, t, z + b], [x0 - m0 * b, t, z + b], hex, y === t ? (b > a ? .66 : 1.05) : 1);
      if (caps && y !== t) { quad(slot, [x1, y, z + a], [x1, y, z], [x1, t, z], [x1, t, z + b], hex, .94); quad(slot, [x0, y, z], [x0, y, z + a], [x0, t, z + b], [x0, t, z], hex, .94); } }
  }
  const arc = (cx, w, ys, rise, n = N) => Array.from({ length: n + 1 }, (_, i) => { const a = PI - i / n * PI; return [cx + Math.cos(a) * w / 2, ys + Math.sin(a) * rise]; });
  /** Wall panel with one arch-topped opening from yb up to spring ys and rise above it. d: depth of the reveal. */
  function arched(slot, x0, x1, y0, y1, z, cx, w, yb, ys, rise, hex, d = .4) {
    const l = cx - w / 2, r = cx + w / 2, A = arc(cx, w, ys, rise); if (l > x0) face(slot, x0, l, y0, y1, z, hex); if (x1 > r) face(slot, r, x1, y0, y1, z, hex); if (yb > y0) face(slot, l, r, y0, yb, z, hex);
    for (let i = 0; i < A.length - 1; i++) { const [a, p] = A[i], [b, q] = A[i + 1]; quad(slot, [a, p, z], [b, q, z], [b, y1, z], [a, y1, z], hex); if (near) quad(slot, [a, p, z - d], [b, q, z - d], [b, q, z], [a, p, z], hex, .72); }
    if (far) return; quad(slot, [l, yb, z], [l, yb, z - d], [l, ys, z - d], [l, ys, z], hex, .86); quad(slot, [r, yb, z - d], [r, yb, z], [r, ys, z], [r, ys, z - d], hex, .86); if (yb > y0) quad(slot, [l, yb, z], [r, yb, z], [r, yb, z - d], [l, yb, z - d], hex, 1.05);
  }
  /** Flat ring of moulding round an arch. */
  function hood(slot, cx, w, ys, rise, t, z, d, hex) { const A = arc(cx, w, ys, rise), B = arc(cx, w + t * 2, ys, rise + t); for (let i = 0; i < A.length - 1; i++) { quad(slot, [A[i][0], A[i][1], z + d], [A[i + 1][0], A[i + 1][1], z + d], [B[i + 1][0], B[i + 1][1], z + d], [B[i][0], B[i][1], z + d], hex); if (near) quad(slot, [B[i][0], B[i][1], z + d], [B[i + 1][0], B[i + 1][1], z + d], [B[i + 1][0], B[i + 1][1], z], [B[i][0], B[i][1], z], hex, 1.05); } }
  /** Opening in a flat wall: reveal faces only; the caller draws the wall round it. */
  const reveal = (slot, x0, x1, y0, y1, z, d, hex) => { quad(slot, [x0, y0, z], [x0, y0, z - d], [x0, y1, z - d], [x0, y1, z], hex, .84); quad(slot, [x1, y0, z - d], [x1, y0, z], [x1, y1, z], [x1, y1, z - d], hex, .84); quad(slot, [x0, y1, z - d], [x1, y1, z - d], [x1, y1, z], [x0, y1, z], hex, .62); quad(slot, [x0, y0, z], [x1, y0, z], [x1, y0, z - d], [x0, y0, z - d], hex, 1.05); };
  /** Sash or casement: glass, frame and bars. */
  function win(x0, x1, y0, y1, z, nx, ny, hex = 0xd6cfbf, t = .07, slot = 'paint') {
    face('window', x0, x1, y0, y1, z, GLASS); if (far) { for (let i = 0; i <= nx; i++) { const x = x0 + (x1 - x0) * i / nx; face(slot, x - t * .6, x + t * .6, y0, y1, z + .05, hex); } for (let i = 1; i < ny; i++) { const y = y0 + (y1 - y0) * i / ny; face(slot, x0, x1, y - t * .5, y + t * .5, z + .05, hex); } return; } const e = z + .05; face(slot, x0, x0 + t, y0, y1, e, hex); face(slot, x1 - t, x1, y0, y1, e, hex); face(slot, x0 + t, x1 - t, y0, y0 + t * 1.3, e, hex); face(slot, x0 + t, x1 - t, y1 - t, y1, e, hex);
    for (let i = 1; i < nx; i++) { const x = x0 + (x1 - x0) * i / nx; face(slot, x - t * .4, x + t * .4, y0, y1, e - .01, hex); } for (let i = 1; i < ny; i++) { const y = y0 + (y1 - y0) * i / ny; bx(slot, x0 + t, x1 - t, y - t * .5, y + t * .5, z, e + .02, hex, 'ft'); }
  }
  const blob = (slot, x, y, z, a, b, c, hex, rz = 0) => { const m = Math.max(a, b) < .36, g = new THREE.SphereGeometry(1, m ? 6 : 8, m ? 4 : 6); g.scale(a, b, c); g.rotateZ(rz); add(slot, k.paint(g, hex, x, y, z)); };
  const oct = (r, a0 = PI / 8) => Array.from({ length: 9 }, (_, i) => { const a = a0 + i * PI / 4; return [Math.sin(a) * r, Math.cos(a) * r]; });
  /** Eight-sided shell: rows [[r, y], ...]; f draws extra things on each face in its own wall frame. */
  const shell = (slot, rows, hex, tone) => { for (let i = 0; i < rows.length - 1; i++) { const [r, y] = rows[i], [s, t] = rows[i + 1], A = oct(r), B = oct(s); for (let j = 0; j < 8; j++) quad(slot, [A[j][0], y, A[j][1]], [A[j + 1][0], y, A[j + 1][1]], [B[j + 1][0], t, B[j + 1][1]], [B[j][0], t, B[j][1]], hex, tone ? tone(i, j) : y === t && s > r ? .7 : 1); } };
  return { ...W, bx, prof, arc, arched, hood, reveal, win, blob, oct, shell };
}
