// One Canada Square, Cesar Pelli 1991: a square steel tower with stepped corners under a pyramid. Straight on its map footprint, which is turned nine and a half degrees.
export const meta = {
  id: 'one_canada_square', name: 'One Canada Square',
  about: 'Britain’s tallest building from 1990 until the Shard passed it. The light on the pyramid warns aircraft.',
  kind: 'landmark', piece: 'east', at: [51.504936, -0.019519], replaces: [20932, 20933, 20934, 20935, 20983, 20984],
};
export function build(k, detail) {
  const { box, prism, put, card, shade, spire, hash, keepFaces } = k, far = detail > 0, P = { metal: [], window: [], plain: [], glass: [], glow: [], roof: [] };
  const FL = 10 / 3, A = Math.atan2(6.3, 37.7), CX = 2.95, CZ = .5, STEEL = 0xb9c0c4, STEEL2 = 0x9aa3a8, GL = 0x26333b, LOBBY = 13.33;
  const tint = (g, hex) => shade(g, (x, y, z, c) => c.set(hex));
  // half sizes across (x) and along (z), bottom and top: a cross with a taller square in its corners
  const X = 25.2, Z = 21, X2 = 32.4, Z2 = 28.6, IN = 21.6, IZ = 17.4, T1 = FL * 57, T2 = FL * 59, face = [];
  const ring = [[-IN, -Z2], [IN, -Z2], [IN, -Z], [X, -Z], [X, -IZ], [X2, -IZ], [X2, IZ], [X, IZ], [X, Z], [IN, Z], [IN, Z2], [-IN, Z2], [-IN, Z], [-X, Z], [-X, IZ], [-X2, IZ], [-X2, -IZ], [-X, -IZ], [-X, -Z], [-IN, -Z]];
  P.metal.push(prism(ring, LOBBY, T1, STEEL), prism([[-X, -Z], [X, -Z], [X, Z], [-X, Z]], T1, T2, STEEL), prism(ring, 0, .3, 0x7d7a74)); P.roof.push(prism(ring, T1, T1 + .2, 0x767c80), prism([[-X, -Z], [X, -Z], [X, Z], [-X, Z]], T2, T2 + .2, 0x767c80));
  // ---- every storey a row of square windows, set in steel
  ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); face.push([p, q, L]); });
  for (const [p, q, L] of face) {
    const dx = (q[0] - p[0]) / L, dz = (q[1] - p[1]) / L, nx = dz, nz = -dx, ry = Math.atan2(nx, nz), n = Math.max(1, Math.round(L / 3)), b = L / n, on = (u, y, d) => ({ at: [p[0] + dx * u + nx * d, y, p[1] + dz * u + nz * d], rot: [0, ry, 0] });
    if (far) { for (let r = Math.ceil(LOBBY / FL); r * FL < T1 - 1; r += 3) P.window.push(put(tint(card(L - 1.2, FL * 3 - 1.6), GL), on(L / 2, r * FL + FL * 1.5, .06))); for (let c = 1; c < n; c++) P.metal.push(put(tint(card(1, T1 - LOBBY), STEEL), on(c * b, (T1 + LOBBY) / 2, .16))); }
    else for (let r = Math.ceil(LOBBY / FL); r * FL < T1 - 1; r++) for (let c = 0; c < n; c++) P.window.push(put(tint(card(b - 1.05, FL - 1.15), hash(c + i0(p), r) > .9 ? 0x33444e : GL), on((c + .5) * b, r * FL + FL * .52, .05)));
    if (!far) { const g = box(L, .16, .24, STEEL2), top = (x, y, z) => z > .5 || y > .5; for (let r = Math.ceil(LOBBY / FL); r * FL <= T1; r += 1) P.metal.push(put(keepFaces(g.clone(), top), on(L / 2, r * FL + .04, .1))); for (let c = 0; c <= n; c++) P.metal.push(put(keepFaces(box(.14, T1 - LOBBY, .2, 0xcdd3d6), (x, y, z) => z > .5 || Math.abs(x) > .5), on(Math.min(L - .07, Math.max(.07, c * b)), (T1 + LOBBY) / 2, .1))); }
    // ---- the foot: a tall glazed lobby behind stone piers
    P.window.push(put(tint(card(L, LOBBY - .8), 0x2c3a40), on(L / 2, LOBBY / 2, -.9))); const m = Math.max(1, Math.round(L / 6)); for (let c = 0; c <= m; c++) P.plain.push(put(box(1.3, LOBBY, 1.1, 0xa9a096), on(Math.min(L - .65, Math.max(.65, c * L / m)), LOBBY / 2, -.5))); P.metal.push(put(box(L, 1.5, 1.3, STEEL2), on(L / 2, LOBBY - .5, -.35))); if (!far) { P.glow.push(put(tint(card(L, .22), 0x9c7f55), on(L / 2, LOBBY - 1.4, -.6))); P.metal.push(put(box(L, .25, .4, STEEL2), on(L / 2, 5.2, -.7))); }
  }
  for (const [y, x, z] of [[T1 + (T2 - T1) / 2, X, Z]]) for (const [sx, sz, L] of [[0, 1, X * 2], [0, -1, X * 2], [1, 0, Z * 2], [-1, 0, Z * 2]]) P.window.push(put(tint(card(L - 3, 3.6), GL), { at: [sx * (x + .06), y, sz * (z + .06)], rot: [0, Math.atan2(sx, sz), 0] }));
  // ---- the pyramid: louvres of steel, a step in at the foot, the light on top
  const B = 19.2, Y = T2 + .2, H = 235 - Y; P.metal.push(box(B * 2 + 1.6, 1.4, B * 2 + 1.6, STEEL2, 0, Y + .7, 0), spire(B, Y + 1.4, Y + H - 1.2, 0xc3cacd)); const rows = far ? 9 : 26; for (let i = 1; i < rows; i++) { const t = i / rows, h = Y + 1.4 + (H - 2.6) * t, w = B * (1 - t) * 2 + .3; for (let s = 0; s < 4; s++) P.metal.push(put(keepFaces(box(w, .22, .3, i % 4 ? 0xaab3b8 : 0x848d92, 0, 0, 0), (x, y, z) => z > .4 || y > .5), { at: [Math.sin(s * Math.PI / 2) * (w / 2), h, Math.cos(s * Math.PI / 2) * (w / 2)], rot: [0, s * Math.PI / 2, 0] })); }
  for (let s = 0; s < 4; s++) P.glow.push(put(tint(card(B * 2, .5), 0xb9c4cc), { at: [Math.sin(s * Math.PI / 2) * (B + .85), Y + .8, Math.cos(s * Math.PI / 2) * (B + .85)], rot: [0, s * Math.PI / 2, 0] }));
  const signal = [k.ball(.55, 0xfff4e0, 0, Y + H - .5, 0)]; P.metal.push(k.cyl(.12, .2, 1.4, 0x9aa3a8, 6, 0, Y + H - 1, 0));
  const all = { ...P, signal }; for (const s in all) put(all[s], { at: [CX, 0, CZ], rot: [0, -A, 0] }); return { parts: all };
}
const i0 = p => Math.round(p[0] * 7 + p[1] * 13);
