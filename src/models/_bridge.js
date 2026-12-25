// What the iron and granite bridges west of Westminster share. S gathers the shapes, slot by slot.
export function bridge(k) {
  const { THREE, plate, paint, shade, quads } = k, S = {};
  const put = (g, o) => k.put(Array.isArray(g) ? g.flat(5).filter(Boolean) : g, o);
  const add = (s, ...g) => { (S[s] ??= []).push(...g.flat(5).filter(Boolean)); };
  const at = (g, x, y, z, ry = 0) => put(g, { at: [x, y, z], rot: [0, ry, 0] });
  /** Section [outward, up] run along x. */
  const ext = (prof, L, hex) => put(plate(prof.map(([w, y]) => [-w, y]), L, hex), { rot: [0, Math.PI / 2, 0] });
  const face = (pts, hex, x = 0, y = 0, z = 0) => { const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(...p)))); return paint(g, hex, x, y, z); };
  const strip = (w, h, d, hex, x, y, z, s = 1) => { const a = w / 2, b = h / 2, g = quads([[[-a, -b, d], [a, -b, d], [a, b, d], [-a, b, d]], [[a, -b, d], [a, -b, 0], [a, b, 0], [a, b, d]], [[-a, -b, 0], [-a, -b, d], [-a, b, d], [-a, b, 0]]], hex); if (s < 0) g.rotateY(Math.PI); return g.translate(x, y, z); };
  /** Weed and wet below the tide line. */
  const tide = g => shade(g, (x, y, z, c) => { if (y < -4.3) c.multiply(new THREE.Color(.5, .55, .42)); else if (y < -3.6) c.multiplyScalar(.82); });
  return { S, put, add, at, ext, face, strip, tide };
}
