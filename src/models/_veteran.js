// What the Yeoman Warder and the Chelsea pensioner share. Their clothes are painted on one square sheet, `sheet` units wide.
export function tailor(k, sheet) {
  const { THREE, skin, lerp, clamp } = k, V = (...a) => new THREE.Vector3(...a);
  const mix = (T, y, n) => { let i = 0; while (i < T.length - 2 && y > T[i + 1][0]) i++; const a = T[i], b = T[i + 1], f = clamp((y - a[0]) / (b[0] - a[0]), 0, 1); return lerp(a[n], b[n], f); };
  const gauss = (x, y, x0, y0, sx, sy) => Math.exp(-(((x - x0) / sx) ** 2) - ((y - y0) / sy) ** 2);
  // grid of points with a place on the sheet for each: uv(i, j) in sheet units
  const grid = (rows, uv, hex = 0xffffff, o = {}) => { const g = skin(rows, hex, o), n = rows.length, m = rows[0].length, A = []; for (let i = 0; i < n - 1; i++) for (let j = 0; j < (o.closeU ? m : m - 1); j++) for (const [a, b] of [[i, j], [i, j + 1], [i + 1, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]]) { const [x, y] = uv ? uv(a, b) : [0, 0]; A.push(x / sheet, 1 - y / sheet); } g.setAttribute('uv', new THREE.Float32BufferAttribute(A, 2)); return g; };
  const smooth = g => { const p = g.attributes.position, n = g.attributes.normal, M = new Map(), key = i => `${Math.round(p.getX(i) * 5e3)},${Math.round(p.getY(i) * 5e3)},${Math.round(p.getZ(i) * 5e3)}`; for (let i = 0; i < p.count; i++) { const K = key(i), v = M.get(K) || V(0, 0, 0); v.x += n.getX(i); v.y += n.getY(i); v.z += n.getZ(i); M.set(K, v); } for (const v of M.values()) v.normalize(); for (let i = 0; i < p.count; i++) { const v = M.get(key(i)); n.setXYZ(i, v.x, v.y, v.z); } return g; };
  // tube of changing section through [x, y, z, r, r2]
  const loft = (c, seg, n, hex, { ref = [1, 0, 0], cap = false, uv } = {}) => {
    const cu = new THREE.CatmullRomCurve3(c.map(p => V(p[0], p[1], p[2])), false, 'centripetal'), F = V(...ref), m = c.length - 1, rows = [];
    for (let i = 0; i <= n; i++) { const u = i / n, p = cu.getPoint(u), t = cu.getTangent(u), sx = F.clone().addScaledVector(t, -F.dot(t)).normalize(), sy = t.clone().cross(sx), a = Math.min(m - 1, Math.floor(u * m)), f = u * m - a, ff = f * f * (3 - 2 * f), r = lerp(c[a][3], c[a + 1][3], ff), s = lerp(c[a][4] ?? c[a][3], c[a + 1][4] ?? c[a + 1][3], ff); rows.push(Array.from({ length: seg }, (_, j) => { const w = j / seg * Math.PI * 2; return p.clone().addScaledVector(sx, Math.cos(w) * r).addScaledVector(sy, Math.sin(w) * s).toArray(); })); }
    if (cap) { const mid = r => r.reduce((s, p) => s.map((v, x) => v + p[x] / seg), [0, 0, 0]), a = mid(rows[0]), b = mid(rows.at(-1)); rows.unshift(rows[0].map(() => a)); rows.push(rows[1].map(() => b)); }
    return grid(rows, uv && ((i, j) => uv(i / n, j / seg)), hex, { closeU: true });
  };
  return { mix, gauss, grid, smooth, loft };
}
/** Soft and hard spots for the painted sheet. */
export function brush(c) {
  const cs = h => '#' + h.toString(16).padStart(6, '0');
  const oval = (x, y, a, b, col, r = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, a, b, r, 0, 7); c.fill(); };
  const blob = (x, y, r, col, sy = 1) => { c.save(); c.translate(x, y); c.scale(1, sy); const g = c.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, col); g.addColorStop(1, col.replace(/[\d.]+\)$/, '0)')); c.fillStyle = g; c.fillRect(-r, -r, 2 * r, 2 * r); c.restore(); };
  return { cs, oval, blob };
}
