// A knight for the Citrus bike: mail, plate, a surcoat and a cape in his own colour (tint), a shield on the left arm and a striped balsa lance with a foam tip.
// In the bike's own frame, front to -z, so he sits on citrus_bike.js at the same spot. The legs are two-bone chains solved from s.crank.
// kind 'treasure' keeps him out of the photo album, which the original game shares.
export const meta = {
  id: 'joust_knight', name: 'Knight on an e-bike',
  about: 'Two men in armour jousted on hire bikes in London Fields in October 2026. The lances were balsa with foam tips.',
  kind: 'treasure', demo: { crank: .5, yaw: .3, lift: -.02 },
};
const STEEL = 0xb4b9bd, STEEL2 = 0x8b9195, MAIL = 0x5d6266, DARK = 0x0c0d0e, LEATHER = 0x4a2f1e, CREAM = 0xeee6d2, LEMON = 0xf2cf2a, FOAM = 0xf4d63a, RED = 0xc22a26;
const HIP = [1.075, .25], THIGH = .455, SHIN = .43, ARM = .17, BB = [.30, .04];

/** The lance, along -z from the hand: used here and in front of the rider's own eyes. */
export function lance(k, far = false, snapped = false) {
  const n = far ? 8 : 26, seg = far ? 5 : 10, rows = [], L = snapped ? 1.05 : 2.55, B = .75, tip = FOAM;
  for (let i = 0; i <= n; i++) { const u = i / n, z = B - u * (L + B), r = z > .1 ? .03 : .034 - .016 * Math.max(0, -z) / L; rows.push(Array.from({ length: seg }, (_, j) => { const a = -j / seg * Math.PI * 2; return [Math.cos(a) * r, Math.sin(a) * r, z]; })); }
  const pole = k.skin(rows, CREAM, { closeU: true }).toNonIndexed(), p = pole.attributes.position, c = pole.attributes.color, red = new k.THREE.Color(RED), step = (L + B) / n;
  for (let i = 0; i < p.count; i += 3) { const z = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3; if (Math.floor((B - z) / step) % 2 === 0) for (let j = 0; j < 3; j++) red.toArray(c.array, (i + j) * 3); } // painted in bands
  return {
    cloth: [pole, k.paint(new k.THREE.SphereGeometry(.031, seg, 4), CREAM, 0, 0, B), ...snapped ? [0, 1, 2, 3, 4].map(i => k.rod([.02 * Math.cos(i * 2.5), .02 * Math.sin(i * 2.5), -L + .03], [.045 * Math.cos(i * 2.5), .045 * Math.sin(i * 2.5), -L - .06 - .05 * (i % 3)], .009, i % 2 ? CREAM : 0xd9c08a, .002, 4)) : [k.paint(new k.THREE.SphereGeometry(1, far ? 6 : 14, far ? 4 : 10).scale(.062, .062, .085), tip, 0, 0, -L - .03), k.rod([0, 0, -L - .02], [0, 0, -L + .1], .034, tip, .05, far ? 5 : 12)]],
    metal: [k.lathe([[.036, 0], [.06, .015], [.115, .075], [.12, .085], [.112, .08], [.034, .02]], STEEL, far ? 7 : 18, 0, 0, -.13, Math.PI / 2)], // the guard before the hand
  };
}

export function build(k, detail) {
  const { THREE, body, rod, box, lathe, paint, skin, shade, clamp, lerp, hash, mirror } = k, far = detail > 0, q = (a, b) => far ? b : a, V = (...a) => new THREE.Vector3(...a);
  const P = { metal: [], cloth: [], tint: [], leather: [], gold: [] };
  const orb = (r, hex, at, seg = q(12, 6), ring = q(8, 4)) => paint(new THREE.SphereGeometry(1, seg, ring).scale(...r), hex, ...at);
  const mail = g => far ? g : shade(g, (x, y, z, c) => c.multiplyScalar(.62 + .7 * hash(Math.round((x + z) * 95), Math.round(y * 95))));

  // ---- body: mail to the thighs, a breastplate, and the surcoat over both
  P.cloth.push(mail(body([{ at: [0, 1.0, .3], r: [.15, .12] }, { at: [0, 1.1, .285], r: [.165, .125] }, { at: [0, 1.22, .255], r: [.15, .11] }, { at: [0, 1.4, .2], r: [.165, .11] }, { at: [0, 1.53, .165], r: [.12, .09] }, { at: [0, 1.58, .155], r: [.075, .075] }], MAIL, q(18, 8))));
  { // surcoat: open rings a little outside the mail, falling over the saddle
    const R = [[.93, .335, .235, .2], [1.03, .3, .215, .182], [1.16, .272, .19, .155], [1.24, .25, .184, .148], [1.38, .205, .196, .148], [1.5, .17, .168, .115], [1.555, .158, .1, .085]], n = q(26, 10);
    const coat = skin(R.map(([y, z, rx, rz], i) => Array.from({ length: n }, (_, j) => { const a = -j / n * Math.PI * 2, f = far || i > 2 ? 0 : Math.sin(a * 7) * .012 * (3 - i) / 3; return [Math.cos(a) * (rx + f), y + (i === 0 ? .05 * Math.max(0, -Math.sin(a)) : 0), z + Math.sin(a) * (rz + f)]; })), 0xffffff, { closeU: true });
    P.tint.push(coat);
    if (!far) { P.leather.push(skin([[1.195, .263, .194, .158], [1.235, .252, .192, .156]].map(([y, z, rx, rz]) => Array.from({ length: n }, (_, j) => { const a = -j / n * Math.PI * 2; return [Math.cos(a) * rx, y, z + Math.sin(a) * rz]; })), LEATHER, { closeU: true })); P.gold.push(box(.05, .046, .012, 0xc79a3c, 0, 1.215, .096)); }
  }
  // shoulder plates
  for (const s of [-1, 1]) { P.metal.push(orb([.095, .075, .095], STEEL, [s * .2, 1.475, .175])); if (!far) P.metal.push(orb([.082, .05, .085], STEEL2, [s * .235, 1.415, .165])); }

  // ---- arms. Left: hand on the grip behind the shield. Right: elbow out, lance under the arm
  const arm = (s, H, out) => {
    const S = V(s * .205, 1.45, .17), W = V(...H), ch = W.clone().sub(S), l = Math.min(ch.length(), .56), n = V(...out), d = ch.clone().normalize(); n.addScaledVector(d, -n.dot(d)).normalize();
    const E = S.clone().addScaledVector(ch, .5).addScaledVector(n, Math.sqrt(Math.max(.0004, .29 ** 2 - (l / 2) ** 2)));
    P.cloth.push(mail(body([{ at: S.toArray(), r: .062 }, { at: S.clone().lerp(E, .5).toArray(), r: .057 }, { at: E.toArray(), r: .05 }], MAIL, q(10, 5))));
    P.metal.push(body([{ at: E.clone().lerp(W, .08).toArray(), r: .054 }, { at: E.clone().lerp(W, .5).toArray(), r: .05 }, { at: E.clone().lerp(W, .92).toArray(), r: .04 }], STEEL, q(12, 5)), orb([.06, .06, .06], STEEL2, E.toArray(), q(10, 5), q(6, 3)), orb([.047, .042, .058], STEEL, W.clone().addScaledVector(d, .03).toArray(), q(10, 5), q(6, 3)));
    if (!far) for (let i = 0; i < 4; i++) P.metal.push(rod([W.x - s * .032 + s * i * .021, W.y + .012, W.z - .06], [W.x - s * .032 + s * i * .021, W.y - .03, W.z - .085], .012, STEEL2, .011, 6));
  };
  arm(-1, [-.33, 1.125, -.09], [-.5, -.8, .2]); arm(1, [.3, 1.19, -.02], [.9, -.35, .5]);

  // ---- the shield: heater shape, facing forward and a little out, with a lemon for a bullseye
  { const o = []; for (let i = 0; i <= 10; i++) { const t = i / 10; o.push([-.27 + .27 * t ** 2.1, .16 - .5 * t]); } const out = [[-.27, .3], ...o, ...o.slice(0, -1).map(([x, y]) => [-x, y]).reverse(), [.27, .3]];
    const at = g => { g.rotateX(-.1); g.rotateY(.12); g.translate(-.34, 1.27, -.27); return g; }, bend = (g, f = .5) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + p.getX(i) ** 2 * f); g.computeVertexNormals(); return g; };
    const slab = (scale, d, hex, z) => bend(k.plate(out.map(([x, y]) => [x * scale, (y + .02) * scale - .02]), d, hex, [], 0).translate(0, 0, z));
    P.metal.push(at(slab(1, .02, STEEL2, 0))); P.tint.push(at(slab(.93, .012, 0xffffff, -.012)));
    const disc = (r, hex, z) => at(paint(new THREE.CylinderGeometry(r, r, .008, q(28, 10)), hex, 0, .03, z, Math.PI / 2));
    P.cloth.push(disc(.145, CREAM, -.022), disc(.128, LEMON, -.026)); // a slice of lemon
    if (!far) { P.cloth.push(disc(.106, 0xfdf3b4, -.029)); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; P.cloth.push(at(box(.008, .1, .006, LEMON, Math.sin(a) * .055, .03 + Math.cos(a) * .055, -.034, 0, 0, -a))); } }
  }
  // ---- helm: a flat-topped bucket with a slit, a brass cross and breathing holes, and a plume in his colour
  { const hy = 1.565, hz = .14, prof = [[.1, 0], [.118, .02], [.122, .12], [.124, .2], [.116, .265], [.085, .295], [0, .3]];
    const g = lathe(prof, STEEL, q(28, 10)); g.scale(1, 1, 1.12); g.translate(0, hy, hz); P.metal.push(g);
    const front = (a, y, r = .1255) => [Math.sin(a) * r, hy + y, hz - Math.cos(a) * r * 1.12];
    const strip = (a0, a1, y0, y1, hex, r) => { const n = q(12, 4); return skin([0, 1].map(v => Array.from({ length: n + 1 }, (_, i) => front(lerp(a0, a1, i / n), v ? y0 : y1, r))), hex); };
    P.cloth.push(strip(-.95, .95, .165, .187, DARK, .1262)); P.gold.push(strip(-.07, .07, .03, .16, 0xc79a3c, .1275), strip(-.07, .07, .19, .27, 0xc79a3c, .1262), strip(-1.05, 1.05, .19, .203, 0xc79a3c, .1275), strip(-1.05, 1.05, .15, .163, 0xc79a3c, .1275));
    if (!far) for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const [x, y, z] = front(s * (.28 + (i % 3) * .16), .05 + Math.floor(i / 3) * .03, .1245); P.cloth.push(orb([.006, .006, .006], DARK, [x, y, z], 6, 4)); }
    P.gold.push(k.cyl(.02, .026, .03, 0xc79a3c, q(12, 6), 0, hy + .305, hz));
    P.tint.push(body([{ at: [0, hy + .31, hz], r: .016 }, { at: [0, hy + .4, hz + .01], r: [.03, .042] }, { at: [0, hy + .46, hz + .07], r: [.036, .05] }, { at: [0, hy + .45, hz + .16], r: [.032, .045] }, { at: [0, hy + .37, hz + .22], r: [.012, .02] }], 0xffffff, q(10, 5)));
  }
  // ---- cape: hangs from the shoulders, a joint so that it can fly
  const C = []; { const nu = q(16, 6), nv = q(9, 3), row = (v, o) => Array.from({ length: nu + 1 }, (_, i) => { const u = i / nu * 2 - 1, w = lerp(.2, .4, v), f = far ? 0 : Math.cos(u * 11) * .022 * v; return [u * w, -v * .78, .03 + v * .34 + (1 - u * u) * lerp(.05, .06, v) + f + o]; });
    const R = Array.from({ length: nv + 1 }, (_, i) => row(i / nv, -.008)), I = Array.from({ length: nv + 1 }, (_, i) => row(i / nv, 0)).reverse(); C.push(skin(R, 0xb0b0b0), skin(I, 0xffffff)); }

  // ---- legs: joints, so that the feet stay on the pedals
  const limb = (len, r0, r1) => { const c = [body([{ at: [0, .02, 0], r: r0 * .8 }, { at: [0, -.05, 0], r: r0 }, { at: [0, -len * .5, 0], r: (r0 + r1) / 2 }, { at: [0, -len, 0], r: r1 }], MAIL, q(12, 5))]; return c.map(mail); };
  const legs = {}; for (const s of [-1, 1]) {
    legs['thigh' + s] = { at: [s * .1, ...HIP], parts: { cloth: limb(THIGH, .085, .062), metal: [orb([.066, .066, .07], STEEL, [0, -THIGH, -.012])] } };
    legs['shin' + s] = { at: [0, -THIGH, 0], parent: 'thigh' + s, parts: { metal: [body([{ at: [0, -.03, 0], r: .056 }, { at: [0, -.15, 0], r: .064 }, { at: [0, -SHIN * .72, 0], r: .05 }, { at: [0, -SHIN + .005, 0], r: .043 }], STEEL, q(12, 5)), orb([.047, .045, .05], STEEL2, [0, -SHIN, 0], q(10, 5), q(6, 3))] } };
    legs['foot' + s] = { at: [0, -SHIN, 0], parent: 'shin' + s, parts: { metal: [body([{ at: [0, -.03, .07], r: [.036, .03] }, { at: [0, -.02, 0], r: [.046, .05] }, { at: [0, -.045, -.1], r: [.046, .03] }, { at: [0, -.055, -.19], r: [.024, .014] }], STEEL2, q(10, 5))] } };
  }
  const X = V(1, 0, 0), leg = (J, s, a) => { // a: where this pedal is
    const hx = 0, y = BB[0] + .085 - Math.sin(a) * ARM - HIP[0], z = BB[1] + .035 - Math.cos(a) * ARM - HIP[1], d = Math.min(Math.hypot(y, z), THIGH + SHIN - .002), at = Math.atan2(-z, -y); // forward is positive
    const A = Math.acos(clamp((THIGH * THIGH + d * d - SHIN * SHIN) / (2 * THIGH * d), -1, 1)), K = Math.PI - Math.acos(clamp((THIGH * THIGH + SHIN * SHIN - d * d) / (2 * THIGH * SHIN), -1, 1));
    J['thigh' + s].rotation.set(at + A, hx, s * .07); J['shin' + s].rotation.set(-K, 0, 0); J['foot' + s].rotation.set(-(at + A - K), 0, -s * .07);
  };
  const lan = lance(k, far);
  return {
    parts: P,
    joints: { ...legs, cape: { at: [0, 1.5, .265], parts: { tint: C } }, lance: { at: [.3, 1.19, -.05], parts: lan } },
    animate(J, t, s) {
      for (const e of [-1, 1]) leg(J, e, (s.crank || 0) + (e > 0 ? 0 : Math.PI)); // the right-hand pedal is forward at zero
      J.cape.rotation.set((s.fly || 0) * (.75 + .1 * Math.sin(t * 7.3)) + .03 * Math.sin(t * 1.3), 0, .05 * Math.sin(t * 2.1) * (1 + 2 * (s.fly || 0)));
      J.lance.rotation.set(s.lift || 0, s.yaw || 0, 0, 'YXZ'); J.lance.scale.setScalar(s.empty ? 1e-4 : 1);
    },
  };
}
