// The cabmen's shelter in Russell Square: a scan of the real hut and its flowers, with joinery, windows, eaves, bench and boards made crisp on top.
// Built square to the axes in one turned joint: inside it +z is the door side (it looks at the garden), -z the plain side towards the road.
import { shelter, aboard } from './_shelter.js';
export const meta = {
  id: 'cab_shelter_russell', name: 'Cabmen’s Shelter, Russell Square',
  about: 'A charity fund began building these huts in 1875 to give cab drivers a hot meal, a warm seat and no strong drink.',
  kind: 'landmark', at: [51.521935, -0.127678], replaces: [16152],
};
const C = {
  scan: 'cab_shelter_russell', turn: .7106, at: [.475, -.125],
  out: { nz: 1.06, pz: 1.045, px: 2.79, nx: 2.79 }, rails: { nz: [2.27, 1.56, 1.2], pz: [2.21, 1.54, 1.17], px: [2.25, 1.55, 1.17], nx: [2.24, 1.55, 1.17] },
  door: 'pz', skirt: [2.84, 1.095, .21, 0x26282a], tether: null,
  eave: { x: 3.14, z: 1.32, lo: 2.53, hi: 2.67, moss: [0x4d473e, 0x574f44, 0x3f3b35, 0x625a4c, 0x48443d] }, transomTop: 2.58,
  windows: [['nz', -1.54, 0], ['nz', 0, 1], ['nz', 1.54, 0], ['px', 0, 2], ['nx', 0, 0], ['pz', -1.54, 0], ['pz', 1.54, 1], ['pz', 0, 3, 1], ['px', -.71, 3, 1], ['px', .71, 3, 1], ['nx', -.69, 0], ['nx', .69, 1]],
  lamp: null, newDoor: true,
  // [side, u, y, w, h, out from the wall, which card]
  boards: [['pz', 1.06, 1.71, .3, .46, .03, 0], ['pz', 2.04, 1.71, .3, .46, .03, 1], ['pz', 0, 1.78, .3, .26, -.03, 4], ['pz', 1.36, 1.3, .33, .29, .02, 2], ['pz', .62, 1.86, .24, .34, -.01, 5]],
  // boarding where bins and the old bench stood against the wall: [side, u0, u1, y0, y1]
  patches: [
    ...['nz', 'pz'].flatMap(s => [[-2.75, -1.93], [-1.93, -1.155], [-1.155, -.377], [-.377, .377], [.377, 1.155], [1.155, 1.93], [1.93, 2.75]].flatMap(([a, b], i) => s === 'pz' && i === 3 ? [[s, -.35, .35, .24, 2.18]] : [[s, a, b, .2, 1.18], [s, a, b, 1.18, 1.55], ...(i === 1 || i === 5 || (s === 'nz' && i === 3) ? [] : [[s, a, b, 1.55, 2.24], [s, a, b, 2.24, 2.6]])])),
    ...['nx', 'px'].flatMap(s => [[-1.03, -.36], [-.36, .36], [.36, 1.03]].flatMap(([a, b], i) => [[s, a, b, .2, 1.18], [s, a, b, 1.18, 1.55], ...(i === 1 || s === 'nx' ? [] : [[s, a, b, 1.55, 2.24]])]))],
  keep: (x, y, z, far) => (y > 2.68 && (y > 2.85 || (Math.abs(x) < 3.0 && Math.abs(z) < 1.27))) || !!far && ((Math.abs(x) < 2.86 && z > -1.09 && z < 1.09 && y < 2.62) || (z > 1 && y > (x < -.55 ? 1.2 : .02) && y < 2.6 && z < 1.62 && x < 2.95 && x > -3.2) || (Math.abs(x) > 2.7 && Math.abs(x) < 3.12 && y > 1.12 && y < 1.75 && z > -1.05)),
  // how much each side of the photo is brightened or calmed: [walls, roof], measured from the texture
  gain: { nz: [[.76, .57, .63], [1.73, 1.61, 2.04]], pz: [[2.38, 3.76, 2.52], [3.7, 3.22, 2.25]], px: [[2.38, 3.7, 2.57], [3.09, 2.46, 1.75]], nx: [[.7, .53, .54], [1.18, 1.06, 1]] },
};
/** Window boxes, tubs and hanging baskets: each a mound of small leaves with flowers among them. */
function garden(k, add) {
  const { hash, THREE } = k; let id = 0;
  const bush = (x, y, z, rx, ry, rz, n, bloom) => { // leaves are little folded quads lying on an uneven egg shape
    const P = [], N = [], K = [], c = new THREE.Color(), s = ++id * 31, A = new THREE.Vector3(), T = new THREE.Vector3(), B = new THREE.Vector3(), q = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      const v = 1 - 1.55 * (i + .5) / n, a = i * 2.39996 + hash(i, s) * .7, h = Math.sqrt(1 - v * v), o = .72 + hash(i, s + 1) * .36, fl = bloom && hash(i, s + 2) < .2; A.set(Math.cos(a) * h, v, Math.sin(a) * h);
      T.set(hash(i, s + 3) - .5, -.35 - hash(i, s + 4) * .5, hash(i, s + 5) - .5).addScaledVector(A, .35).normalize(); B.crossVectors(T, A).normalize(); const L = fl ? .024 : .05 + hash(i, s + 6) * .03, W = fl ? .024 : L * .42, k0 = o + (fl ? .12 : 0), C0 = [x + A.x * rx * k0, y + A.y * ry * k0, z + A.z * rz * k0];
      const pt = (u, w, l) => [0, 1, 2].map(j => C0[j] + T.getComponent(j) * u * L + B.getComponent(j) * w * W + A.getComponent(j) * l); const t = pt(-1, 0, 0), b = pt(1, 0, 0), l = pt(-.1, -1, .008), r = pt(-.1, 1, .008); P.push(...t, ...l, ...b, ...t, ...b, ...r);
      fl ? c.set(bloom[Math.floor(hash(i, s + 7) * bloom.length)]) : c.setHSL(.27 + hash(i, s + 8) * .08, .38, .2 + hash(i, s + 9) * .12 + v * .05, THREE.SRGBColorSpace); q.copy(A); q.y += .25; q.normalize(); for (let j = 0; j < 6; j++) { N.push(q.x, q.y, q.z); K.push(c.r, c.g, c.b); }
    }
    const g = k.paint(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(P, 3)).setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)), 0xffffff); g.attributes.color.array.set(K); return g;
  };
  const RED = [0xb3202c, 0xc93a44, 0xd7a0a8], MIX = [0xb04a8a, 0xe6dfe6, 0x6d56a8], put = (...a) => add('leaf', bush(...a)), Z = 1.045, X = 2.79;
  for (const [x, z, t, b] of [[-1.54, Z + .13, 0, RED], [X + .13, 0, 1, MIX], [-X - .13, 0, 1, RED]]) { // boxes on brackets below the windows
    const w = .72, y = 1.36; add('matte', k.box(t ? .2 : w, .17, t ? w : .2, 0x1b4636, x, y, z), k.box(t ? .17 : w - .04, .01, t ? w - .04 : .17, 0x2a2018, x, y + .086, z)); for (const e of [-1, 1]) add('metal', k.box(t ? .22 : .02, .02, t ? .02 : .22, 0x2c2e2e, x + (t ? 0 : e * .25), y - .095, z + (t ? e * .25 : 0)));
    for (let i = -1; i < 2; i++) { const o = i * .23; put(x + (t ? 0 : o), y + .13 + (i ? 0 : .03), z + (t ? o : 0), .16, .14, .15, 80, b); }
  }
  for (const [x, z, b] of [[-.62, 1.24, MIX], [.62, 1.24, RED]]) { add('matte', k.lathe([[.001, 0], [.13, 0], [.17, .3], [.18, .3], [.18, .34], [.155, .34], [.15, .31], [.001, .31]], 0x7d4a36, 16, x, .0, z)); put(x, .5, z, .2, .24, .2, 150, b); put(x, .72, z, .11, .2, .11, 60, null); }
  for (const x of [-2.55, 2.55]) { const y = 1.86, z = Z + .3; add('metal', k.rod([x, y + .5, Z - .02], [x, y + .5, z + .04], .01, 0x2c2e2e), k.rod([x, y + .28, Z - .02], [x, y + .49, z - .06], .008, 0x2c2e2e)); for (const a of [0, 2.1, 4.2]) add('metal', k.rod([x, y + .49, z], [x + Math.sin(a) * .15, y, z + Math.cos(a) * .15], .003, 0x2c2e2e, .003, 4)); add('matte', k.lathe([[.001, -.15], [.09, -.12], [.15, -.03], [.16, .01], [.001, .01]], 0x4a3a28, 14, x, y, z)); put(x, y + .02, z, .21, .19, .21, 170, x < 0 ? RED : MIX); }
}
function extras(k, S, add) { // a picnic table with a cloth, a chalk board
  const { box, cyl, hash } = k, X = -1.75, Z = 1.78, wood = i => [0x6d5236, 0x76593b, 0x634a31][i % 3];
  for (let i = 0; i < 5; i++) add('matte', box(1.7, .035, .125, wood(i), X, .73, Z + (i - 2) * .135)); for (const s of [-1, 1]) { for (let i = 0; i < 2; i++) add('matte', box(1.7, .035, .12, wood(i + 1), X, .44, Z + s * (.56 + i * .13))); for (const e of [-1, 1]) add('matte', box(.07, .86, .04, wood(e + 3), X + e * .62, .36, Z + s * .4, s * -.52, 0, 0)); }
  for (const e of [-1, 1]) add('matte', box(.045, .08, 1.42, wood(2), X + e * .665, .385, Z), box(.045, .08, .7, wood(1), X + e * .665, .68, Z));
  for (const [dx, dz, c] of [[-.35, .1, 0xe8e2d2], [.3, -.12, 0xe8e2d2], [.42, .16, 0x9c2f28]]) add('paint', cyl(.042, .036, .09, c, 14, X + dx, .81, Z + dz), cyl(.036, .036, .004, 0x5a3420, 14, X + dx, .8575, Z + dz)); add('paint', cyl(.026, .03, .15, 0xa8201c, 10, X + .02, .84, Z + .05), cyl(.008, .024, .05, 0xa8201c, 10, X + .02, .94, Z + .05), cyl(.026, .03, .14, 0x4a2a18, 10, X - .06, .835, Z - .01), cyl(.012, .024, .05, 0x222222, 10, X - .06, .93, Z - .01));
  const cloth = k.decal(k.put(k.card(1.05, .72), { at: [X, .752, Z], rot: [-Math.PI / 2, 0, 0] }), 256, 176, (c, w, h) => { c.fillStyle = '#e6e0d2'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(160,38,34,.55)'; for (let i = 0; i < 16; i += 2) { c.fillRect(i * 16, 0, 16, h); if (i < 11) c.fillRect(0, i * 16, w, 16); } }, { key: 'cab-cloth', rough: .9 });
  S.cloth = cloth; add('plain', k.rbox(1.0, .16, .34, .02, 0x8b877d, 0, .05, 1.24)); garden(k, add);
  { // a striped awning over the hatch, on two iron stays
    const u0 = 1.54 - .62, n = 10, w = 1.24 / n, Y = 2.235, Q = 1.05; for (let i = 0; i < n; i++) { const c = i % 2 ? 0x1f5a43 : 0xd9d2bd, x = u0 + (i + .5) * w; add('cloth', k.put(box(w, .012, .56, c), { at: [x, Y - .1, Q + .262], rot: [.36, 0, 0] }), box(w * .96, .1, .01, c, x, Y - .24, Q + .523), k.put(cyl(w * .48, w * .48, .01, c, 10), { at: [x, Y - .29, Q + .523], rot: [Math.PI / 2, 0, 0] })); }
    for (const e of [-1, 1]) add('metal', k.rod([1.54 + e * .6, Y - .36, Q - .02], [1.54 + e * .6, Y - .2, Q + .51], .008, 0x2c2e2e)); }
  return aboard(k, add, 2.35, -1.75, .3);
}
export const build = shelter(C, extras);
