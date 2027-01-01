// The lists of the e-bike joust: the barrier down the middle (tilt), bunting for the crowd to lean on, spare lances, hand-painted signs and somebody's speakers.
// Runs along z, 60 m. kind 'treasure' keeps it out of the photo album.
export const meta = {
  id: 'joust_lists', name: 'The lists',
  about: 'The barrier between two jousting knights is called the tilt. This one is rope, bunting and some borrowed bed sheets.',
  kind: 'treasure',
};
const POST = 0x8a6a44, ROPE = 0xc9b48a, RED = 0xb3262a, GREEN = 0x1f5a38, CREAM = 0xeee5cd, YEL = 0xe9bf32, BLUE = 0x2a4f8f, BLK = 0x17181a, CARD = 0xb68d5c;
export const SIDE = 4.7, TILT = 22; // metres to the ropes; half the length of the barrier
export const ENTRY = [-4.4, 49]; // the sign by the street, from the middle

export function build(k, detail) {
  const { THREE, box, rod, cyl, paint, hash, card } = k, far = detail > 0, P = { cloth: [], timber: [], matte: [], metal: [] }, D = [];
  const post = (x, z, h, r = .035) => P.timber.push(rod([x, -.05, z], [x + (hash(z * 7, 3) - .5) * .05, h, z], r, POST, r * .85, far ? 4 : 7));
  // the barrier: sheets hung over a rope, red one side of the middle and green the other, in stripes
  for (let i = 0; i <= 10; i++) post(0, -TILT + i * TILT / 5, 1.02);
  const n = far ? 44 : 88, sag = z => { const u = ((z + TILT) / (TILT / 5)) % 1; return .97 - .05 * 4 * u * (1 - u); };
  for (let i = 0; i < n; i++) { const z0 = -TILT + i / n * TILT * 2, z1 = z0 + TILT * 2 / n, stripe = Math.floor(i / (n / 44)) % 2, hex = stripe ? CREAM : z0 < 0 ? RED : GREEN, y0 = sag(z0), y1 = sag(Math.min(z1, TILT - .001)), w = z => far ? 0 : .025 * Math.sin(z * 5.1);
    for (const s of [-1, 1]) { const a = [[s * .02, y0, z0], [s * .02, y1, z1]], b = [[s * (.05 + w(z0)), .3, z0], [s * (.05 + w(z1)), .3, z1]]; P.cloth.push(k.skin(s > 0 ? [a, b] : [b, a], hex)); } }
  if (!far) for (let i = 0; i < 10; i++) P.cloth.push(k.tube([0, .25, .5, .75, 1].map(u => { const z = -TILT + (i + u) * TILT / 5; return [0, sag(Math.min(z, TILT - .001)) + (u === 1 ? .05 : .012), z]; }), .014, ROPE, 6, 4));
  // bunting along both sides
  const flags = [RED, CREAM, YEL, GREEN, BLUE];
  for (const s of [-1, 1]) for (let i = 0; i < 10; i++) { const z0 = -27 + i * 5.4, z1 = z0 + 5.4, at = u => [s * SIDE, 1.02 - .16 * 4 * u * (1 - u), z0 + (z1 - z0) * u]; post(s * SIDE, z0, 1.1, .028); if (i === 9) post(s * SIDE, z1, 1.1, .028);
    P.cloth.push(k.tube([0, .25, .5, .75, 1].map(at), .007, ROPE, far ? 3 : 8, 3)); for (let j = 0; j < 12; j++) { const a = at((j + .15) / 12), b = at((j + .85) / 12), c = [s * SIDE + .03 * Math.sin(j * 2 + i), (a[1] + b[1]) / 2 - .26, (a[2] + b[2]) / 2], g = new THREE.BufferGeometry(), v = [...a, ...b, ...c, ...b, ...a, ...c]; g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); P.cloth.push(paint(g, flags[(i * 12 + j) % 5])); } }
  // a tall pennant at each corner of the lists
  for (const [x, z, hex] of [[-SIDE, -27, RED], [SIDE, -27, RED], [-SIDE, 27, GREEN], [SIDE, 27, GREEN]]) { P.timber.push(rod([x, 0, z], [x, 3.7, z], .03, POST, .022, 6)); const f = (u, v) => [x + u * .95, 3.62 - v * .55 * (1 - u * .75) - u * .12, z + .07 * Math.sin(u * 6)]; const R = [0, 1].map(v => Array.from({ length: 7 }, (_, i) => f(i / 6, v))); P.cloth.push(k.skin(R, hex), k.skin([...R].reverse(), hex)); }
  // spare lances on a rack made of two bike stands' worth of timber
  { const x = 3.1, z = 25.2; for (const e of [-.8, .8]) { P.timber.push(rod([x - .28, 0, z + e], [x + .05, 1.25, z + e], .025, POST), rod([x + .34, 0, z + e], [x - .02, 1.25, z + e], .025, POST)); } P.timber.push(rod([x, 1.17, z - .95], [x, 1.17, z + .95], .024, POST), rod([x - .22, .24, z - .95], [x - .22, .24, z + .95], .024, POST));
    for (let i = 0; i < 5; i++) { const zz = z - .6 + i * .3, a = [x - .5, .03, zz], b = [x + .28, 2.9, zz + (i - 2) * .05], m = far ? 4 : 15; for (let j = 0; j < m; j++) { const at = u => a.map((v, q) => v + (b[q] - v) * u); P.cloth.push(rod(at(j / m), at((j + 1) / m), .03, j % 2 ? [RED, GREEN, BLUE, RED, GREEN][i] : CREAM, .03, far ? 4 : 7)); } P.cloth.push(paint(new THREE.SphereGeometry(.06, 8, 6), YEL, ...b)); } }
  // ---- speakers at the far end: two stacks, a trestle table and a decorator's generator
  for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const x = s * 3, y = .5 + i * 1.0, z = -33; P.matte.push(box(.9, .98, .7, BLK, x, y, z)); for (const [dy, r] of [[-.16, .33], [.3, .12]]) P.matte.push(cyl(r, r, .03, 0x2c2e31, far ? 8 : 20, x, y + dy, z + .355, Math.PI / 2), cyl(r * .35, r * .5, .03, 0x4a4d51, far ? 6 : 14, x, y + dy, z + .37, Math.PI / 2)); }
  P.timber.push(box(2.1, .04, .75, 0xa8814f, 0, .92, -33)); for (const s of [-1, 1]) for (const e of [-1, 1]) P.timber.push(rod([s * .8, 0, -33 + e * .32], [s * .8, .9, -33 + e * .05], .02, POST)); P.cloth.push(box(2.14, .62, .02, GREEN, 0, .62, -32.61));
  P.matte.push(box(.42, .09, .36, 0x222427, -.5, .985, -33), box(.42, .09, .36, 0x222427, .5, .985, -33), box(.3, .11, .34, 0x2d3033, 0, .99, -33)); P.metal.push(cyl(.15, .15, .012, 0x3a3d40, 18, -.5, 1.037, -33), cyl(.15, .15, .012, 0x3a3d40, 18, .5, 1.037, -33));
  for (const s of [-1, 1]) P.metal.push(rod([s * 3.7, 0, -33.4], [s * 3.7, 3.2, -33.4], .03, 0x9a9fa3)); P.metal.push(rod([-3.7, 3.16, -33.4], [3.7, 3.16, -33.4], .03, 0x9a9fa3), rod([-3.7, 2.9, -33.4], [3.7, 2.9, -33.4], .02, 0x9a9fa3));

  // ---- signs, painted by hand on one sheet of 1024 by 1024
  const face = (x, y, w, h, X, Y, Z, yaw, tilt = 0) => { const g = card(X, Y); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, (x + u.getX(i) * w) / 1024, 1 - (y + (1 - u.getY(i)) * h) / 1024); g.rotateZ(tilt); g.translate(0, 0, .014); g.rotateY(yaw); g.translate(...Z); D.push(g); };
  const board = (r, w, h, at, yaw, tilt, hex = CARD, legs = 1) => { face(...r, w, h, at, yaw, tilt); P.matte.push(k.put(box(w, h, .02, hex), { at, rot: [0, 0, 0] }).applyMatrix4(new THREE.Matrix4().makeTranslation(-at[0], -at[1], -at[2])).applyMatrix4(new THREE.Matrix4().makeRotationZ(tilt)).applyMatrix4(new THREE.Matrix4().makeRotationY(yaw)).applyMatrix4(new THREE.Matrix4().makeTranslation(...at))); const c = Math.cos(yaw), s = Math.sin(yaw); for (const e of legs > 1 ? [-.35, .35] : [0]) P.timber.push(rod([at[0] + c * w * e - s * .03, -.05, at[2] - s * w * e - c * .03], [at[0] + c * w * e - s * .03, at[1] + h * .3, at[2] - s * w * e - c * .03], .024, POST)); };
  board([0, 0, 512, 380], 1.15, .85, [ENTRY[0], 1.15, ENTRY[1]], .12, -.05); // by the street
  board([512, 0, 512, 512], 1.25, 1.25, [-3.1, 1.25, 30.5], .3, .03, CARD, 2);
  board([0, 512, 512, 512], .8, .8, [2.6, 1.75, 21.5], -.12, 0, 0xf2f0ea);
  board([512, 512, 512, 380], .95, .7, [-5.9, 1.2, 31], .42, .04);
  return { parts: P, extra: [k.decal(k.merge(D), 1024, 1024, signs, { key: 'joust-signs', rough: .8 })] };
}

function signs(c) {
  const HAND = "'Marker Felt', 'Comic Sans MS', 'Segoe Print', cursive", T = (t, x, y, s, col = '#1c1a18', turn = 0) => { c.save(); c.translate(x, y); c.rotate(turn); c.font = `700 ${s}px ${HAND}`; c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, 0, 0, 470); c.restore(); };
  const card = (x, y, w, h, bg = '#b98f5d') => { c.fillStyle = bg; c.fillRect(x, y, w, h); c.strokeStyle = '#00000012'; c.lineWidth = 2; for (let i = 6; i < w; i += 11) { c.beginPath(); c.moveTo(x + i, y); c.lineTo(x + i, y + h); c.stroke(); } };
  card(0, 0, 512, 380); T('JOUST', 256, 120, 170, '#a01e1e', -.03); c.strokeStyle = '#1c1a18'; c.lineWidth = 20; c.lineCap = 'round'; c.beginPath(); c.moveTo(256, 345); c.lineTo(256, 235); c.moveTo(205, 282); c.lineTo(256, 232); c.lineTo(307, 282); c.stroke(); T('this', 110, 290, 60, undefined, -.06); T('way', 410, 290, 60, undefined, .05);
  card(512, 0, 512, 512); T('LONDON FIELDS', 768, 70, 64); T('JOUST', 768, 175, 130, '#a01e1e', -.02); T('has moved HERE', 768, 280, 62); T('(we did say, about', 768, 370, 46, '#3a342c'); T('30 minutes ago)', 768, 430, 46, '#3a342c');
  c.fillStyle = '#f4f2ec'; c.fillRect(0, 512, 512, 512); c.fillStyle = '#c4161c'; c.beginPath(); c.arc(256, 700, 172, 0, 7); c.fill(); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(256, 700, 130, 0, 7); c.fill(); c.font = '800 210px Cabin, sans-serif'; c.fillStyle = '#17181a'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('8', 256, 710); c.font = '800 70px Cabin, sans-serif'; c.fillText('E-BIKE', 256, 915); c.fillText('SLOW ZONE', 256, 978, 470);
  card(512, 512, 512, 380); T('PRIZES', 768, 575, 78, '#a01e1e'); T('1st  a cape', 768, 670, 56); T('2nd  the grass', 768, 745, 56); T('no refunds, no horses', 768, 830, 44, '#3a342c');
}
