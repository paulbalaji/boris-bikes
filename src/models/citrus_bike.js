// A dockless hire e-bike in a livery of our own, CITRUS. Stands in for boris_bike.js: same joints, grips, saddle and pedals, so the rider fits either. Front faces -z.
export const meta = {
  id: 'citrus_bike', name: 'Citrus bike',
  about: 'Goes like a train, weighs like one too, and is usually found lying across the pavement having a think.',
  kind: 'treasure', /* not in the photo album: it is only in town for those who pick it */ demo: { steer: .12, roll: .4, crank: .5 },
};
const GRN = 0x43e02c, GRN2 = 0x35bd20, WHT = 0xe9ebe6, BLK = 0x17191b, GRA = 0x34383b, MID = 0x53585b, SIL = 0xb4b9bc, STL = 0x8d9396, TYRE = 0x1a1b1c;
const FA = [.31, -.59], RA = [.31, .56], R = .31, BB = [.30, .04], TILT = .25, PIV = [0, .31, -.55]; // axles, crank and steering axis as [y, z]; the same as the Boris bike's
// places on the lettering sheet, 1024 square: [x, y, w, h]
const ART = { name: [0, 0, 1024, 250], price: [0, 256, 1024, 130], holder: [0, 420, 300, 480], tail: [320, 420, 360, 420], park: [700, 420, 324, 140], pod: [700, 630, 324, 130], pack: [700, 780, 220, 240], white: [0, 905, 690, 115] };

export function build(k, detail) {
  const { THREE, skin, rod, cyl, lathe, box, paint, clamp, lerp, mirror } = k, far = detail > 0, fine = detail < 0 /* the one she rides, seen from half a metre */, X = Math.PI / 2;
  // light versions of the kit's bevelled plate and rounded box
  const slab = (pts, d, hex, holes = [], b = 0) => { const V2 = a => a.map(q => new THREE.Vector2(...q)), s = new THREE.Shape(V2(pts)); for (const h of holes) s.holes.push(new THREE.Path(V2(h))); const g = new THREE.ExtrudeGeometry(s, { depth: d - b * 2, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 1 }); g.translate(0, 0, -d / 2 + b); return paint(g, hex); };
  const rbox = (w, h, d, q, hex, ...p) => { // corners and bevels only as fine as the size deserves
    const a = w / 2, b = h / 2, c = q * .4, m = Math.max(w, h, d), S = [w, h, d].sort((x, y) => y - x)[1], L = m > .1 && S > .045 ? [[a, -b + q], [a, b - q], [a - c, b - c], [a - q, b], [-a + q, b], [-a + c, b - c], [-a, b - q], [-a, -b + q], [-a + c, -b + c], [-a + q, -b], [a - q, -b], [a - c, -b + c]] : [[a, -b + q * .7], [a, b - q * .7], [a - q * .7, b], [-a + q * .7, b], [-a, b - q * .7], [-a, -b + q * .7], [-a + q * .7, -b], [a - q * .7, -b]];
    const g = slab(L, d, hex, [], S < .032 ? 0 : Math.min(q * .5, d * .2)); return p.length ? paint(g, hex, ...p) : g;
  };
  // a tube of changing section through control points [x, y, z, rx, ry]; e squares it off; ref is the direction rx is measured in
  const sweep = (c, hex, { seg = 10, n = 16, e = 2, ref = [1, 0, 0], cap = true } = {}) => {
    const cu = new THREE.CatmullRomCurve3(c.map(q => new THREE.Vector3(q[0], q[1], q[2])), false, 'centripetal'), rows = [], F = new THREE.Vector3(...ref), m = c.length - 1;
    for (let i = 0; i <= n; i++) {
      const u = i / n, p = cu.getPoint(u), t = cu.getTangent(u), sx = F.clone().addScaledVector(t, -F.dot(t)).normalize(), sy = t.clone().cross(sx), a = Math.min(m - 1, Math.floor(u * m)), f = u * m - a, g = f * f * (3 - 2 * f), rx = lerp(c[a][3], c[a + 1][3], g), ry = lerp(c[a][4] ?? c[a][3], c[a + 1][4] ?? c[a + 1][3], g), r = [];
      for (let j = 0; j < seg; j++) { const w = (j + .5) / seg * Math.PI * 2, C = Math.cos(w), S = Math.sin(w), q = p.clone().addScaledVector(sx, Math.sign(C) * Math.abs(C) ** (2 / e) * rx).addScaledVector(sy, Math.sign(S) * Math.abs(S) ** (2 / e) * ry); r.push(q.toArray()); }
      rows.push(r);
      if (cap && (i === 0 || i === n)) { const z = Array.from({ length: seg }, () => p.toArray()); i ? rows.push(z) : rows.unshift(z); }
    }
    return skin(rows, hex, { closeU: true });
  };
  // a surface f(u, v): u along the reading direction, v up; it faces u x v. reg = [x, y, w, h] on the lettering sheet
  const sheet = (f, nu, nv, hex = 0xffffff, reg) => {
    const rows = []; for (let i = 0; i <= nv; i++) rows.push(Array.from({ length: nu + 1 }, (_, j) => f(j / nu, i / nv))); const g = skin(rows, hex); if (!reg) return g;
    const uv = new Float32Array(nu * nv * 12); let o = 0; for (let i = 0; i < nv; i++) for (let j = 0; j < nu; j++) for (const [a, b] of [[j, i], [j + 1, i], [j, i + 1], [j + 1, i], [j + 1, i + 1], [j, i + 1]]) { uv[o++] = (reg[0] + a / nu * reg[2]) / 1024; uv[o++] = 1 - (reg[1] + (1 - b / nv) * reg[3]) / 1024; }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
  };
  const toFork = g => { for (const q of [g].flat(4)) if (q) { q.translate(-PIV[0], -PIV[1], -PIV[2]); q.rotateX(-TILT); } return g; };
  const fp = ([x, y, z]) => { const v = new THREE.Vector3(x, y, z).sub(new THREE.Vector3(...PIV)).applyAxisAngle(new THREE.Vector3(1, 0, 0), -TILT); return v.toArray(); };
  const pol = (A, r, a) => [A[0] + Math.sin(a) * r, A[1] - Math.cos(a) * r]; // angle from straight ahead, up and over

  // mudguard: rows round the wheel, columns from the right edge over the top to the left edge. rin(a) = how deep the sides hang
  const guard = (A, a0, a1, rin, hw, ro, hex, n, thick = .005) => {
    const prof = (a, d, lo) => { const ri = rin(a), r2 = ro - d, w = hw - d, s = .034, L = []; for (const q of (far || lo ? [0, 1] : [0, .5, 1])) L.push([w - (1 - q) * .002, lerp(ri, r2 - s, q)]); const m = far ? 1 : lo ? 1 : 3; for (let i = 1; i <= m; i++) { const t = i / m * X; L.push([w - s * 1.15 + Math.cos(t) * s * 1.15, r2 - s + Math.sin(t) * s]); } return [...L, ...L.map(([x, r]) => [-x, r]).reverse()]; };
    const surf = (d, back) => { const rows = []; for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n), e = i === 0 || i === n ? 0 : d, p = prof(a, e, back).map(([x, r]) => { const [y, z] = pol(A, r, a); return [x, y, z]; }); rows.push(back ? p.reverse() : p); } return skin(rows, back ? new THREE.Color(hex).multiplyScalar(.45).getHex() : hex); };
    return far ? [surf(0)] : [surf(0), surf(thick, true)];
  };
  const rinR = a => clamp(.105 / Math.max(.05, Math.sin(a)), .12, .31); // the shell's lower edge runs level, a hand above the axle

  const rod3 = (a, b, r, hex) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), g = new THREE.CylinderGeometry(r, r, d.length(), 3, 1, true); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); return paint(g, hex, ...A.add(B).multiplyScalar(.5).toArray()); };
  // a fat tyre on a dark rim. The back wheel turns round the motor, the front one round a drum with a brake disc
  const wheel = motor => {
    if (far) return { matte: [cyl(R, R, .055, TYRE, 14, 0, 0, 0, 0, 0, X), cyl(.256, .256, .058, 0x7d7f7d, 12, 0, 0, 0, 0, 0, X), cyl(motor ? .1 : .065, motor ? .1 : .065, .09, GRA, 8, 0, 0, 0, 0, 0, X)] };
    const M = [], S = [], n = 30, prof = [[.014, .256], [.026, .266], [.0305, .282], [.024, .3005], [0, .31]], sec = [...prof, ...prof.slice(0, -1).map(([x, r]) => [-x, r]).reverse()], rows = [];
    for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2; rows.push(sec.map(([x, r]) => [x, Math.sin(a) * r, -Math.cos(a) * r])); }
    const col = new THREE.Color(0xc9c8c0); M.push(k.shade(skin(rows, TYRE), (x, y, z, c) => { const r = Math.hypot(y, z); if (r > .264 && r < .268) c.lerp(col, .55); if (r > .3) c.multiplyScalar((Math.round((Math.atan2(y, z) / 6.2832 + 1) * 30) & 1) !== (x > 0 ? 1 : 0) ? 1.7 : .7); }));
    const rs = [[.014, .257], [.0125, .232], [-.0125, .232], [-.014, .257]], rr = []; for (let i = 0; i <= 24; i++) { const a = i / 24 * Math.PI * 2; rr.push(rs.map(([x, r]) => [x, Math.sin(a) * r, -Math.cos(a) * r]).reverse()); } M.push(skin(rr, 0x3a3e41));
    const h0 = motor ? .092 : .05, N = motor ? 24 : 20; for (let i = 0; i < N; i++) { const s = i & 1 ? 1 : -1, a = i / N * Math.PI * 2, b = a + ((i >> 1) & 1 ? .3 : -.3); S.push(rod3([s * .03, Math.sin(b) * h0, Math.cos(b) * h0], [s * .005, Math.sin(a) * .234, Math.cos(a) * .234], .0018, 0x2b2e30)); }
    if (motor) { // a cast drum the size of a side plate, with cooling ribs and a ring of screws
      M.push(lathe([[.012, -.062], [.03, -.056], [.034, -.05], [.078, -.046], [.092, -.038], [.099, -.03], [.099, .03], [.092, .038], [.078, .046], [.034, .05], [.03, .056], [.012, .062]], 0x43484b, fine ? 28 : 18, 0, 0, 0, 0, 0, -X));
      for (const s of [-1, 1]) for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; M.push(box(.006, .036, .007, 0x5c6265, s * .0475, Math.cos(a) * .056, Math.sin(a) * .056, a)); if (fine || !(i & 1)) S.push(cyl(.0042, .0042, .005, SIL, 5, s * .0425, Math.cos(a + .39) * .083, Math.sin(a + .39) * .083, 0, 0, X)); }
    } else { M.push(lathe([[.012, -.06], [.026, -.05], [.05, -.042], [.058, -.034], [.058, .03], [.05, .038], [.026, .046], [.012, .06]], 0x43484b, 18, 0, 0, 0, 0, 0, -X)); { const V = [[.062, -.0015], [.084, -.0015], [.084, .0015], [.062, .0015], [.062, -.0015]]; S.push(lathe(V, 0x9da3a6, 16, -.05, 0, 0, 0, 0, -X)); for (let i = 0; i < 6; i++) { const a = i * 1.0472; S.push(box(.003, .03, .008, 0x7f8588, -.05, Math.cos(a) * .052, Math.sin(a) * .052, a)); } } }
    for (const a of [.6, .6 + Math.PI]) { const b = rbox(.062, .024, .022, .008, 0xe58a12); b.rotateY(X); b.translate(0, .175, 0); b.rotateX(a); M.push(b); } // reflectors
    return { matte: M, metal: S };
  };

  const P = { paint: [], matte: [], metal: [], signal: [], glass: [] }, F = { paint: [], matte: [], metal: [], glow: [] }, DR = [], DF = [];

  // ---- frame: one fat tube that swoops from the head to the crank, with the battery let into its back
  const beam = [[0, .84, -.413, .041, .05], [0, .735, -.36, .052, .064], [0, .565, -.243, .057, .072], [0, .408, -.108, .06, .078], [0, .307, .015, .059, .068], [0, .297, .095, .046, .046]], E = 2.8;
  const spine = new THREE.CatmullRomCurve3(beam.map(q => new THREE.Vector3(q[0], q[1], q[2])), false, 'centripetal');
  /** a point beside the spine: u along it, x to the side, o out of its back towards the rider */
  const at = (u, x, o) => { const p = spine.getPoint(u), t = spine.getTangent(u); return [x, p.y + t.z * o, p.z - t.y * o]; };
  const fat = u => { const f = u * 5, a = Math.min(4, Math.floor(f)), g = f - a, h = g * g * (3 - 2 * g); return [lerp(beam[a][3], beam[a + 1][3], h), lerp(beam[a][4], beam[a + 1][4], h)]; };
  P.paint.push(sweep(beam, WHT, far ? { seg: 6, n: 6 } : { seg: fine ? 18 : 14, n: fine ? 28 : 14, e: E }));
  P.paint.push(sweep([[0, .3, .06, .044, .046], [0, .48, .117, .037, .04], [0, .672, .186, .032, .034]], WHT, far ? { seg: 5, n: 1 } : { seg: 14, n: 4, e: 2.4 }));
  const hA = a => [0, PIV[1] + Math.cos(TILT) * a, PIV[2] + Math.sin(TILT) * a];
  P.paint.push(rod(hA(.4), hA(.6), .043, WHT, .043, far ? 6 : 18));
  const pack = (u0, u1, w, h, sink, m = 7) => Array.from({ length: m }, (_, i) => { const u = lerp(u0, u1, i / (m - 1)); return [...at(u, 0, fat(u)[1] - sink), w, h]; });
  P.paint.push(sweep(pack(.2, .58, .043, .05, -.022), 0xc3c7ca, far ? { seg: 6, n: 3, e: 3 } : { seg: fine ? 18 : 12, n: fine ? 22 : 8, e: 5 }));
  if (!far) {
    DR.push(sheet((u, v) => { const t = lerp(.43, .29, v); return at(t, (u - .5) * .058, fat(t)[1] + .0732); }, 1, 8, 0xffffff, ART.pack));
    P.matte.push(sweep(pack(.186, .606, .0475, .02, -.004), BLK, { seg: 8, n: 8, e: 5 })); // the gap round the pack
    P.metal.push(rod(hA(.392), hA(.406), .0465, STL, .0465, 16), rod(hA(.594), hA(.608), .0465, STL, .0465, 16));
    // a carrying handle folded flat on the pack, and its keyhole
    { const o = u => fat(u)[1] + .072, H = [at(.25, -.021, o(.25) - .004), at(.25, -.021, o(.25) + .009), at(.25, .021, o(.25) + .009), at(.25, .021, o(.25) - .004)]; P.matte.push(k.tube(H, .0048, GRA, fine ? 22 : 12, fine ? 8 : 5)); const a = at(.565, 0, o(.565) - .003), b = at(.565, 0, o(.565) + .003); P.metal.push(rod(a, b, .0095, STL, .0095, 12)); P.matte.push(rod(b, at(.565, 0, o(.565) + .0036), .0035, BLK, .0035, 6)); }
    // stays: chunky ones, and the seat clamp
    P.paint.push(...mirror(sweep([[.026, .3, .085, .014, .024], [.056, .3, .2, .013, .022], [.069, .306, .4, .012, .019], [.069, .31, .575, .012, .021]], WHT, { seg: 8, n: 6, e: 3 })), ...mirror(rbox(.014, .07, .09, .012, WHT, .07, .312, .565)));
    P.matte.push(rod([0, .656, .18], [0, .7, .1955], .039, GRA, .037, 16)); P.metal.push(sweep([[-.046, .69, .214, .007, .005], [-.058, .7, .19, .008, .005], [-.056, .712, .15, .009, .004], [-.05, .716, .115, .009, .004]], SIL, { seg: 8, n: 8 }), rod([-.047, .69, .216], [.04, .69, .216], .006, SIL, .006, 8));
    for (const s of [-1, 1]) P.metal.push(cyl(.014, .014, .012, STL, 6, s * .084, RA[0], RA[1], 0, 0, X));
  }
  // the name, along both sides of the tube
  for (const s of far ? [] : [1, -1]) DR.push(sheet((u, v) => { const t = s > 0 ? lerp(.61, .215, u) : lerp(.215, .61, u), [rx, ry] = fat(t), y = -.013 + (v - .5) * .084; return at(t, s * (rx * (1 - Math.abs(y / ry) ** E) ** (1 / E) + .0016), y); }, 14, 5, 0xffffff, ART.name));

  if (far) for (const s of [1, -1]) P.paint.push(sheet((u, v) => { const t = s > 0 ? lerp(.56, .27, u) : lerp(.27, .56, u); return at(t, s * (fat(t)[0] + .002), -.012 + (v - .5) * .045); }, 3, 1, GRN));
  // ---- seat post and saddle, at the Boris bike's height
  const sp = t => [0, .69 + t * .3, .192 + t * .107], top = 1.045;
  P.metal.push(rod(sp(0), sp(1.0), .0165, SIL, .0165, far ? 5 : 14));
  { // saddle: ribs from nose to tail; each rib is a closed loop
    const st = far ? [[.165, .02, 0], [.3, .06, -.004], [.435, .09, .004]] : [[.158, .012, -.012], [.166, .021, -.004], [.2, .028, 0], [.25, .036, -.004], [.3, .058, -.007], [.345, .086, -.004], [.385, .1, .003], [.42, .096, .008], [.44, .076, .004], [.447, .05, -.006]], nn = far ? 6 : 12;
    const rows = st.map(([z, w, dy], i) => Array.from({ length: nn }, (_, j) => { const a = (j + .5) / nn * Math.PI * 2, C = Math.cos(a), S = Math.sin(a), dip = far ? 0 : .007 * Math.exp(-((C * w / .02) ** 2)) * (S > 0 ? 1 : 0); return [C * w, top + dy + (S > 0 ? S ** .75 * .02 - dip : -((-S) ** .6) * (.03 + w * .16)), z]; }));
    rows.unshift(rows[0].map(() => [0, top - .018, .157])); rows.push(rows.at(-1).map(() => [0, top - .02, .448])); P.matte.push(skin(rows, 0x1b1c1e, { closeU: true }));
    if (!far) {
      for (const s of [-1, 1]) { P.metal.push(sweep([[s * .014, .998, .19, .0035], [s * .02, .985, .26, .0035], [s * .024, .984, .33, .0035], [s * .055, .975, .4, .0035]], STL, { seg: 4, n: 6 })); const sp2 = []; for (let i = 0; i <= 16; i++) sp2.push([s * .058 + Math.cos(i * 1.5) * .0125, .966 + i / 16 * .05, .4 + Math.sin(i * 1.5) * .0125]); P.metal.push(k.tube(sp2, .0028, 0x9aa0a3, 18, 3)); }
      P.metal.push(cyl(.02, .02, .05, STL, 12, 0, .984, .298, 0, 0, X)); P.matte.push(rbox(.1, .016, .034, .006, BLK, 0, .96, .402));
      P.glass.push(rbox(.056, .03, .012, .008, 0xb80f16, 0, .948, .424)); P.matte.push(rbox(.064, .038, .012, .01, BLK, 0, .948, .418));
    }
  }
  // ---- a black shell over the top half of the back wheel, with the price on its sides
  const RO = .362, HW = .05; P.matte.push(guard(RA, .36, 2.86, rinR, HW, RO, 0x202326, far ? 7 : 22));
  const on = (a, g, out = 0) => { const [y, z] = pol(RA, RO + out, a); g.rotateX(a - Math.PI); g.translate(0, y, z); return g; };
  if (!far) {
    for (const s of [1, -1]) DR.push(sheet((u, v) => { const a = s > 0 ? lerp(2.62, 1.42, u) : lerp(1.42, 2.62, u), [y, z] = pol(RA, .232 + v * .062, a); return [s * (HW + .0014), y, z]; }, 12, 1, 0xffffff, ART.price));
    P.matte.push(on(2.2, rbox(.076, .05, .034, .014, BLK), .012), on(2.67, rbox(.118, .136, .008, .012, GRA), .022), on(2.67, rbox(.04, .06, .026, .006, BLK), .008)); P.signal.push(on(2.2, rbox(.06, .034, .012, .01, 0xe0121a), .027)); P.glass.push(on(2.84, rbox(.05, .03, .008, .01, 0xc4141b), .005));
    DR.push(on(2.67, sheet((u, v) => [(u - .5) * .108, (v - .5) * .126, .0048], 1, 1, 0xffffff, ART.tail), .022));
  } else { const [y, z] = pol(RA, RO + .005, 2.2); P.signal.push(box(.055, .04, .02, 0xe0121a, 0, y, z)); P.matte.push(on(2.67, box(.11, .13, .01, GRA), .015)); for (const s of [1, -1]) P.paint.push(sweep([[s * .05, .3, .085, .014, .022], [s * .069, .31, .56, .012, .02]], WHT, { seg: 4, n: 1 })); }
  // ---- chain case (right), hub cover and folded stand (left)
  { const cc = (ra, rb, x, d, hex, bev) => { const d0 = RA[1] - BB[1], al = Math.asin((ra - rb) / d0), L = [], m = far ? 3 : 5; for (let i = 0; i <= m; i++) { const t = lerp(X - al, Math.PI * 1.5 + al, i / m); L.push([Math.cos(t) * ra, Math.sin(t) * ra]); } for (let i = 0; i <= m; i++) { const t = lerp(-X - 0 + al, X - al, i / m); L.push([d0 + Math.cos(t) * rb, RA[0] - BB[0] + Math.sin(t) * rb]); } const g = slab(L.map(([a, b]) => [a, b]), d, hex, [], bev); g.rotateY(-X); g.translate(x, BB[0], BB[1]); return g; };
    P.paint.push(cc(.074, .056, .079, .026, WHT, far ? 0 : .007));
    if (!far) { P.matte.push(cyl(.082, .082, .012, 0x1b1d1f, 28, .078, BB[0], BB[1], 0, 0, X)); P.metal.push(cyl(.05, .05, .02, STL, 14, -.066, BB[0], BB[1], 0, 0, X)); for (const [z, y] of [[.16, .3], [.41, .306]]) P.metal.push(cyl(.0045, .0045, .006, SIL, 6, .095, y, z, 0, 0, X));
      // folded stand along the left side, and the gear cable at the hub
      P.metal.push(sweep([[-.055, .245, .115, .009], [-.082, .232, .15, .0085], [-.09, .2, .3, .008], [-.092, .186, .39, .008], [-.108, .172, .425, .009, .005]], STL, { seg: 5, n: 6 })); P.matte.push(rbox(.045, .04, .05, .01, BLK, -.05, .25, .11));
      P.matte.push(k.tube([[.03, .38, -.09], [.05, .33, .02], [.05, .265, .12], [.06, .255, .3], [.076, .29, .5]], .003, BLK, 10, 4)); }
  }
  // ---- everything that steers
  for (const s of [-1, 1]) F.paint.push(sweep([[s * .03, .708, -.449, .024, .022], [s * .06, .69, -.456, .021, .026], [s * .068, .56, -.497, .016, .027], [s * .069, .4, -.556, .0135, .023], [s * .068, .3, -.594, .013, .022]], GRN, far ? { seg: 4, n: 2, cap: false } : { seg: 10, n: 7, e: 2.6 }));
  F.paint.push(sweep([[0, .9, -.428, .043, .02], [0, .8, -.452, .046, .02], [0, .7, -.476, .055, .02]], GRN, far ? { seg: 4, n: 1 } : { seg: 12, n: 4, e: 3.2 })); // one green piece from the bars to the fork
  if (!far) {
    F.paint.push(rbox(.14, .046, .06, .016, GRN, 0, .704, -.45, TILT)); for (const s of [-1, 1]) F.metal.push(cyl(.013, .013, .012, STL, 6, s * .083, FA[0], FA[1], 0, 0, X));
    F.matte.push(rbox(.022, .05, .06, .008, BLK, -.056, .345, -.53, -.3)); // brake caliper
  }
  // stem, and the bars: the Boris bike's curve, so that hands find the grips, but black
  F.paint.push(sweep([[0, .885, -.404, .043, .041], [0, .95, -.39, .04, .038], [0, 1.01, -.386, .044, .038], [0, 1.045, -.386, .054, .034]], GRN, far ? { seg: 4, n: 1 } : { seg: 14, n: 5, e: 2.8 }));
  const bar = [[.334, 1.0935, -.068], [.333, 1.1, -.19], [.329, 1.104, -.262], [.3, 1.108, -.322], [.235, 1.1, -.362], [.15, 1.078, -.38], [.075, 1.06, -.386], [0, 1.056, -.387]], full = [...bar, ...bar.slice(0, -1).reverse().map(([x, y, z]) => [-x, y, z])];
  F.matte.push(sweep(full.map(q => [...q, .0135]), 0x202325, far ? { seg: 4, n: 12, ref: [0, 1, 0], cap: false } : { seg: fine ? 20 : 9, n: fine ? 84 : 30, ref: [0, 1, 0] }));
  if (far) for (const s of [-1, 1]) F.matte.push(box(.036, .034, .16, MID, s * .334, 1.097, -.14));
  else {
    // white pod over the clamp, with the display
    const pod = (u, v, o = 0) => { const a = (u - .5) * 2, b = v * 2 - 1, q = (1 - Math.abs(a) ** 5) ** .3, r = (1 - Math.abs(b) ** 5) ** .3; return [a * .098 * (.88 + .12 * r), 1.064 + (o + .024) * Math.min(q, 1) * Math.min(r, 1) - .012 * a * a + b * .004, -.372 - b * .05 * (.85 + .15 * q)]; };
    F.paint.push(sheet((u, v) => pod(u, v), fine ? 30 : 12, fine ? 20 : 8, 0x1d2022)); F.matte.push(rbox(.166, .036, .074, .012, GRA, 0, 1.031, -.373));
    DF.push(sheet((u, v) => pod(lerp(.12, .88, u), lerp(.1, .62, v), .0014), fine ? 22 : 6, fine ? 12 : 4, 0xffffff, ART.pod));
    // phone holder: a tilted plate on a ball joint, four sprung claws, and where the phone should be, the code
    { const T = .6435, hold = q => { q.rotateX(-T); q.translate(0, 1.122, -.419); return q; }; F.matte.push(hold(rbox(.086, .138, .011, .012, BLK)), rod([0, 1.07, -.405], [0, 1.105, -.424], .014, GRA, .012, 10)); for (const s of [-1, 1]) for (const y of [-.03, .036]) F.matte.push(hold(rbox(.011, .026, .03, .004, GRA, s * .0465, y, .008))); F.matte.push(hold(rbox(.06, .01, .028, .004, GRA, 0, -.0715, .008))); for (const s of [-1, 1]) for (const y of fine ? [-.03, .036] : []) F.paint.push(hold(rbox(.007, .02, .005, .002, GRN, s * .0445, y, .0245)));
      DF.push(hold(sheet((u, v) => [(u - .5) * .078, (v - .5) * .1248, .0064], 1, 1, 0xffffff, ART.holder))); }
    // grips
    for (const s of [-1, 1]) {
      const g = [[0, 0], [.018, .001], [.0205, .0045], [.02, .0095], [.0168, .012]]; for (let i = 0; i < 4; i++) { const y = .018 + i * .0235; g.push([.0165, y], [.0192, y + .012]); } g.push([.0165, .111], [.0225, .1155], [.0215, .121], [.0125, .122]);
      const q = lathe(g, 0x2c2f31, fine ? 32 : 11), a = new THREE.Vector3(s * .334, 1.0935, -.062), b = new THREE.Vector3(s * .333, 1.1, -.19); q.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize())); q.translate(...a.toArray()); F.matte.push(q);
    }
    // plain collars where the gears would be: the motor sees to that. A green assist button on the right
    const onBar = (q, s, z) => { const m = q.clone(); m.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-.002 * s, .004, -.072).normalize())); const u = (z + .19) / -.072; m.translate(s * lerp(.333, .329, u), lerp(1.1, 1.104, u), z); return m; };
    for (const s of [-1, 1]) F.matte.push(onBar(lathe([[.013, 0], [.021, .001], [.0225, .004], [.0225, .02], [.021, .023], [.013, .024]], 0x25282a, fine ? 26 : 12), s, -.188)); F.matte.push(onBar(lathe([[.013, 0], [.021, .001], [.0225, .004], [.0225, .018], [.013, .02]], 0x25282a, fine ? 26 : 10), 1, -.213));
    F.paint.push(onBar(lathe([[.0232, 0], [.0236, .001], [.0236, .006], [.0232, .007]], GRN, fine ? 26 : 12), 1, -.198), onBar(lathe([[.0232, 0], [.0236, .001], [.0236, .006], [.0232, .007]], GRN, fine ? 26 : 12), -1, -.198));
    // brake levers, as on the Boris bike, in black
    for (const s of [-1, 1]) {
      F.matte.push(sweep([[s * .331, 1.1, -.246, .0185, .018], [s * .325, 1.105, -.275, .0195, .019], [s * .316, 1.107, -.297, .017, .017]], 0x222527, { seg: fine ? 20 : 9, n: fine ? 8 : 2, ref: [0, 1, 0] }));
      F.metal.push(sweep([[s * .331, 1.096, -.272, .011, .012], [s * .352, 1.087, -.282, .011, .012], [s * .366, 1.082, -.282, .009, .01]], 0x8f9598, { seg: 6, n: 2, ref: [0, 1, 0] }), cyl(.0062, .0062, .026, SIL, 7, s * .362, 1.083, -.281));
      F.matte.push(sweep([[s * .358, 1.082, -.288, .008, .005], [s * .374, 1.078, -.262, .0085, .0045], [s * .385, 1.071, -.215, .0085, .004], [s * .386, 1.064, -.16, .0085, .004], [s * .385, 1.061, -.115, .008, .004], [s * .389, 1.06, -.094, .0085, .0085], [s * .391, 1.06, -.084, .005, .005]], 0x3a3e41, { seg: fine ? 12 : 6, n: fine ? 28 : 8, ref: [0, 1, 0] }));
      F.metal.push(rod([s * .352, 1.09, -.29], [s * .34, 1.093, -.318], .0052, SIL, .0045, 6));
      // brake and gear cables, sweeping forward and back into the console
      F.matte.push(k.tube([[s * .341, 1.093, -.316], [s * .3, 1.1, -.372], [s * .2, 1.09, -.418], [s * .11, 1.066, -.425], [s * .055, 1.05, -.408]], .0031, 0x0f1011, fine ? 40 : 11, fine ? 9 : 3));
    }
    // bell on the left: a squat green dome
    const bx = -.158, by = 1.081, bz = -.379; F.matte.push(cyl(.0175, .0185, .024, 0x1b1d1f, 14, bx, by - .001, bz, 0, 0, X + .22)); const tilt = [.2, 0, -.2];
    const bl = q => { q.rotateX(tilt[0]); q.rotateZ(-.18); q.translate(bx, by + .014, bz); return q; };
    F.matte.push(bl(lathe([[.0, 0], [.026, 0], [.0275, .003], [.0275, .008], [.02, .01], [0, .01]], 0x1b1d1f, 11)));
    F.paint.push(bl(lathe([[.0275, .0102], [.0305, .0105], [.0303, .013], [.0285, .0205], [.0235, .028], [.0155, .0335], [.007, .0357], [0, .036]], GRN, fine ? 48 : 22)), bl(lathe([[.0055, .0355], [.0055, .0385], [.0035, .0405], [0, .041]], WHT, fine ? 20 : 8)));
    F.metal.push(bl(sweep([[.0, .005, .026, .003, .002], [.004, .007, .038, .0045, .002], [.014, .012, .046, .0065, .0022], [.022, .0155, .046, .006, .002]], SIL, { seg: 6, n: 6 })));
  }

  // ---- a solid plastic bucket, wide at the rim, over the front wheel. a runs round it, v from floor to rim; nz is -1 at the front, 1 at the back
  const Q = .6, e5 = q => Math.sign(q) * Math.abs(q) ** Q, yB = (v, nz) => lerp(.945, 1.163 + .012 * nz, v), wB = v => lerp(.128, .205, v ** .85), dB = v => lerp(.095, .142, v ** .85), cB = v => lerp(-.59, -.615, v);
  const bask = (a, v, o = 0) => { const nx = e5(Math.cos(a)), nz = e5(Math.sin(a)); return [nx * (wB(v) + o), yB(v, nz), cB(v) + nz * (dB(v) + o)]; };
  const face = (x, v, o = 0) => [x, yB(v, -1), cB(v) - (dB(v) * (1 - Math.abs(x / wB(v)) ** (2 / Q)) ** (Q / 2) + o)]; // its front, by x
  { const N = far ? 12 : fine ? 72 : 32, V = far ? [0, 1] : [0, .04, .3, .6, .9, 1], ring = (v, o, y) => Array.from({ length: N + 1 }, (_, i) => { const p = bask(-i / N * 6.2832 + .785, v, o); if (y) p[1] = y; return p; }), dot = y => Array.from({ length: N + 1 }, () => [0, y, cB(0)]);
    F.paint.push(skin([dot(.94), ring(0, -.018, .94), ...V.map(v => ring(v, 0))], GRN)); // outside, and underneath
    F.paint.push(skin([dot(.966), ring(.1, -.012, .966), ...V.filter(v => v > .1).map(v => ring(v, -.006))].reverse(), GRN2)); // inside
    const lip = (v, r, o, seg) => sweep(Array.from({ length: N + 1 }, (_, i) => [...bask(i / N * 6.2832, v, o), r]), GRN, { seg, n: N, ref: [0, 1, .01], cap: false }); F.paint.push(lip(1, far ? .009 : .0085, 0, far ? 3 : fine ? 12 : 6)); if (!far) F.paint.push(lip(.9, .0035, .0005, fine ? 8 : 4)); }
  if (far) { F.paint.push(sheet((u, v) => face(lerp(.08, -.08, u), lerp(.5, .72, v), .004), 2, 1, WHT), box(.09, .06, .09, GRN, 0, .91, -.66), box(.06, .05, .24, GRN, 0, .925, -.53)); F.glow.push(box(.05, .035, .02, 0xfff1cf, 0, .895, -.715)); }
  else {
    DF.push(sheet((u, v) => face(lerp(.112, -.112, u), lerp(.5, .7, v), .0015), 14, 2, 0xffffff, ART.white)); // the name outside, a word for the rider inside
    DF.push(sheet((u, v) => { const p = face(lerp(-.1, .1, u), lerp(.42, .86, v), 0); p[2] += .009; return p; }, 12, 2, 0xffffff, ART.park));
    // carrier from the steering head, and the lamp under the bucket
    F.paint.push(...mirror(sweep([[.03, .86, -.43, .017, .014], [.052, .905, -.47, .017, .014], [.06, .93, -.53, .016, .012], [.055, .935, -.66, .015, .011]], GRN, { seg: 8, n: 6 })), rbox(.1, .066, .08, .02, GRN, 0, .908, -.672));
    F.matte.push(rbox(.084, .052, .02, .02, BLK, 0, .902, -.708)); F.glow.push(rbox(.066, .036, .01, .014, 0xfff1cf, 0, .902, -.7195));
  }
  toFork(Object.values(F)); toFork(DF);

  // ---- crank: the Boris bike's, in black
  const C = { metal: [], matte: [] };
  for (const s of [-1, 1]) { // the right-hand pedal is forward at zero
    const d = -s; if (far) { C.metal.push(box(.012, .02, .17, STL, s * .108, 0, d * .085)); C.matte.push(box(.09, .022, .08, BLK, s * .16, 0, d * .17)); continue; }
    C.metal.push(sweep([[s * .1, 0, d * -.012, .008, .017], [s * .107, 0, d * .04, .008, .014], [s * .11, 0, d * .12, .007, .012], [s * .111, 0, d * .17, .008, .015], [s * .111, 0, d * .183, .006, .01]], 0x3c4043, { seg: 8, n: 5, e: 2.6 }), cyl(.016, .016, .034, STL, 12, s * .1, 0, 0, 0, 0, X), cyl(.0055, .0055, .1, SIL, 8, s * .165, 0, d * .17, 0, 0, X));
    C.matte.push(rbox(.092, .026, .024, .008, BLK, s * .168, 0, d * .17 - .032), rbox(.092, .026, .024, .008, BLK, s * .168, 0, d * .17 + .032), rbox(.092, .018, .03, .006, 0x232629, s * .168, 0, d * .17), rbox(.012, .026, .08, .005, BLK, s * .126, 0, d * .17), rbox(.012, .026, .08, .005, BLK, s * .21, 0, d * .17));
    for (const e of [-1, 1]) { C.matte.push(box(.05, .013, .004, 0xe58a12, s * .168, 0, d * .17 + e * .0452)); for (let i = 0; i < 2; i++) C.matte.push(box(.006, .004, .02, 0x34383a, s * .168 + (i - .5) * .034, .0145, d * .17 + e * .032)); }
  }

  const art = D => D.length ? [k.decal(k.merge(D), 1024, 1024, lettering(k), { key: 'citrus-bike', clear: 1, rough: .4 })] : [];
  return {
    parts: P, extra: art(DR),
    joints: {
      fork: { at: PIV, rot: [TILT, 0, 0], parts: F, extra: art(DF) },
      front: { at: fp([0, FA[0], FA[1]]), parent: 'fork', parts: wheel(false) },
      rear: { at: [0, RA[0], RA[1]], parts: wheel(true) },
      crank: { at: [0, BB[0], BB[1]], parts: C },
    },
    animate(J, t, s) { J.fork.rotation.y = -(s.steer || 0); J.front.rotation.x = J.rear.rotation.x = -(s.roll || 0); J.crank.rotation.x = -(s.crank || 0); },
  };
}

// one sheet for every sticker on the bike
const lettering = k => c => {
  const F = (w, s) => `${w} ${s}px ${k.FONT}`, G = '#2aa30f', D = '#1b1e20', T = (t, x, y, f, col, al = 'center', max) => { c.font = f; c.fillStyle = col; c.textAlign = al; c.textBaseline = 'middle'; c.fillText(t, x, y, max); };
  const card = ([x, y, w, h], bg, r = 22) => { c.save(); c.translate(x, y); c.fillStyle = bg; c.beginPath(); c.roundRect(3, 3, w - 6, h - 6, r); c.fill(); };
  // looks like a code and says nothing: its corner marks are lemon slices and the rest is noise
  const code = (x, y, s) => { const n = 21, m = s / n; c.fillStyle = D; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { if ((i < 8 && j < 8) || (i > 12 && j < 8) || (i < 8 && j > 12)) continue; if (k.hash(i * 7 + 3, j * 5 + 11) > .5) c.fillRect(x + i * m, y + j * m, m + .6, m + .6); }
    for (const [a, b] of [[3.5, 3.5], [17.5, 3.5], [3.5, 17.5]]) { const X = x + a * m, Y = y + b * m; c.strokeStyle = D; c.lineWidth = m; c.beginPath(); c.arc(X, Y, 3 * m, 0, 7); c.stroke(); for (let q = 0; q < 6; q++) { c.beginPath(); c.moveTo(X, Y); c.arc(X, Y, 2 * m, q * 1.0472 + .13, q * 1.0472 + .9); c.fill(); } } };
  c.clearRect(0, 0, 1024, 1024);
  T('CITRUS', 512, 134, F(800, 250), '#2fc41a', 'center', 990);
  T('CITRUS', 345, 966, F(800, 118), '#ffffff', 'center', 670);
  T('£1 TO UNLOCK', 512, 324, F(800, 122), '#ffffff', 'center', 1000);
  card(ART.holder, '#f3f4ef'); T('SCAN TO', 150, 62, F(800, 58), D, 'center', 260); T('REGRET', 150, 134, F(800, 72), G, 'center', 262); code(26, 196, 248); c.restore();
  card(ART.tail, '#f3f4ef'); code(70, 24, 220); T('SCAN TO REGRET', 180, 292, F(800, 46), D, 'center', 326); c.fillStyle = G; c.fillRect(20, 328, 320, 68); T('No. 00428', 180, 364, F(700, 52), '#ffffff', 'center', 290); c.restore();
  card(ART.park, '#f3f4ef'); T('PLEASE PARK', 162, 43, F(800, 44), D, 'center', 292); T('NICELY', 162, 97, F(800, 54), G, 'center', 292); c.restore();
  card(ART.pod, '#14181a', 18); T('£1 TO UNLOCK', 162, 44, F(700, 42), '#b9ff8a', 'center', 290); T('THEN IT ADDS UP', 162, 92, F(600, 30), '#dfe5dc', 'center', 290); c.restore();
  c.save(); c.translate(ART.pack[0], ART.pack[1]); T('HEAVY.', 110, 60, F(800, 58), D, 'center', 210); T('TRUST US.', 110, 116, F(700, 40), D, 'center', 210); c.fillStyle = G; c.beginPath(); for (const [x, y] of [[122, 146], [80, 200], [106, 200], [96, 236], [140, 184], [113, 184]]) c.lineTo(x, y); c.fill(); c.restore();
};
