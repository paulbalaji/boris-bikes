// Flat faces laid fast, on walls that run any way: what the Royal Hospital and Chelsea Old Church share.
// A frame F is a wall: its corner x, z and the way dx, dz it runs; s goes along it and o out of it. bufOf(slot) gives the lists {p, n, c} to write in.
export function faces(k, bufOf) {
  const { THREE, put } = k;
  const cols = new Map();
  const rgb = h => { let c = cols.get(h); if (!c) { const t = new THREE.Color(h); cols.set(h, c = [t.r, t.g, t.b]); } return c; };
  const tri = (s, a, b, c, h, m = [1, 1, 1]) => { const B = bufOf(s), u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1, t = rgb(h); [a, b, c].forEach((p, i) => { B.p.push(p[0], p[1], p[2]); B.n.push(n[0] / l, n[1] / l, n[2] / l); B.c.push(t[0] * m[i], t[1] * m[i], t[2] * m[i]); }); };
  const quad = (s, a, b, c, d, h, lo = 1, hi = lo) => { tri(s, a, b, c, h, [lo, lo, hi]); tri(s, a, c, d, h, [lo, hi, hi]); };
  const P = (F, s, y, o) => [F.x + F.dx * s - F.dz * o, y, F.z + F.dz * s + F.dx * o];
  const N = (z, x1) => ({ x: x1, z, dx: -1, dz: 0 });
  const E = (x, z1) => ({ x, z: z1, dx: 0, dz: -1 });
  const ang = F => Math.atan2(-F.dz, F.dx);
  const at = (F, s, o, g, y = 0) => put(g, { at: P(F, s, y, o), rot: [0, ang(F), 0] });
  const face = (sl, F, s0, s1, y0, y1, o, h, lo, hi) => quad(sl, P(F, s0, y0, o), P(F, s1, y0, o), P(F, s1, y1, o), P(F, s0, y1, o), h, lo, hi);
  /** A box standing out of the wall from o0 to o1, no back. Letters in `no` leave faces out: l r t b f. */
  const bx = (sl, F, s0, s1, y0, y1, o0, o1, h, no = '') => {
    const p = (s, y, o) => P(F, s, y, o); if (!no.includes('f')) quad(sl, p(s0, y0, o1), p(s1, y0, o1), p(s1, y1, o1), p(s0, y1, o1), h); if (!no.includes('l')) quad(sl, p(s0, y0, o0), p(s0, y0, o1), p(s0, y1, o1), p(s0, y1, o0), h);
    if (!no.includes('r')) quad(sl, p(s1, y0, o1), p(s1, y0, o0), p(s1, y1, o0), p(s1, y1, o1), h); if (!no.includes('t')) quad(sl, p(s0, y1, o1), p(s1, y1, o1), p(s1, y1, o0), p(s0, y1, o0), h); if (!no.includes('b')) quad(sl, p(s0, y0, o0), p(s1, y0, o0), p(s1, y0, o1), p(s0, y0, o1), h);
  };
  /** A moulding: profile [[out, y], ...] going up the wall, mitred: e = 1 round an outer corner, -1 into an inner one, 0 square. */
  const sweep = (sl, F, len, prof, h, e0 = 0, e1 = 0) => { for (let i = 0; i < prof.length - 1; i++) { const [a, y] = prof[i], [b, z] = prof[i + 1]; quad(sl, P(F, -a * e0, y, a), P(F, len + a * e1, y, a), P(F, len + b * e1, z, b), P(F, -b * e0, z, b), Array.isArray(h) ? h[i % h.length] : h); } };
  /** The lists of one slot as one geometry. */
  const bake = b => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(b.p.length / 3 * 2), 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3)); return g; };
  return { tri, quad, P, N, E, ang, at, face, bx, sweep, bake };
}
