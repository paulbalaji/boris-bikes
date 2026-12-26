// Traffic Light Tree by Pierre Vivant, 1998: a plane tree whose branches carry signals. The two halves of the tree change in their own time.
export const meta = {
  id: 'traffic_light_tree', name: 'Traffic Light Tree',
  about: 'Pierre Vivant’s sculpture of 1998 stands on a roundabout. Its 75 sets of lights obey a computer, not the traffic.',
  kind: 'landmark', piece: 'east', at: [51.506819, -0.010523], demo: {},
  solid: [[[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]]],
};
const LIT = [0xff3324, 0xffa01c, 0x25d873], DIM = [0x3a100c, 0x3a260a, 0x0c3018], SETS = 6;
export function build(k, detail) {
  const { box, cyl, lathe, bar, put, hash, ball, prism, ring } = k, far = detail > 0, paint = [], matte = [], plain = [], BARK = 0x2c3a30;
  plain.push(prism(ring(far ? 10 : 24, 2.6), 0, .34, 0xa39d92), prism(ring(far ? 10 : 24, 2.35), .34, .42, 0x6f7a4a)); paint.push(lathe([[.34, .3], [.25, .7], [.21, 1.6], [.19, 3], [.15, 4.4], [.09, 6.2]], BARK, far ? 7 : 14));
  const lamps = Array.from({ length: SETS }, () => [[], [], []]); let n = 0;
  const head = (x, y, z, yaw) => { const id = n++, g = [], at = { at: [x, y, z], rot: [0, yaw, 0] }; matte.push(put(box(.27, .8, .2, 0x14171a), at)); if (!far) matte.push(...put([-1, 0, 1].map(i => put(new_cowl(k), { at: [0, i * .25, .1] })), at));
    for (let c = 0; c < 3; c++) { const disc = () => put(cyl(.098, .098, .03, 0xffffff, far ? 6 : 12, 0, 0, 0, Math.PI / 2), { at: [0, .25 - c * .25, .105] }); const q = put(disc(), at); q.userData.out = [Math.sin(yaw) * .02, 0, Math.cos(yaw) * .02]; lamps[id % SETS][c].push(q); } return g; };
  for (let i = 0; i < 25; i++) { const t = i / 25, y0 = 1.9 + t * 4, a = i * 2.39996, L = (1.05 + hash(i, 3) * .75) * (1.25 - t * .55), rise = .7 + hash(i, 5) * .6, tip = [Math.sin(a) * L, y0 + rise, Math.cos(a) * L]; paint.push(bar([0, y0, 0], tip, .075 * (1.2 - t * .5), BARK, far ? 4 : 7, .04)); for (let j = 0; j < 3; j++) { const b = a + (j - 1) * .75 + (hash(i, j) - .5) * .4, r = .42 + hash(j, i) * .25, p = [tip[0] + Math.sin(b) * r, tip[1] + (j - 1) * .5 + .15, tip[2] + Math.cos(b) * r]; paint.push(bar(tip, p, .035, BARK, far ? 3 : 5, .025)); head(...p, b); } }
  // the dark lenses are always there; the lit ones sit just in front, in two halves of the tree with three patterns each, so six joints do for all of them
  const joints = {}, col = (g, hex) => g.map(m => k.shade(m.clone(), (x, y, z, o) => o.set(hex))); lamps.forEach((S, s) => S.forEach((L, c) => { matte.push(...col(L, DIM[c])); for (let f = 0; f < 3; f++) if ((f + (s >> 1)) % 3 === c) { const j = joints[`h${s % 2}f${f}`] ??= { at: [0, 0, 0], parts: { signal: [] } }; j.parts.signal.push(...col(L, LIT[c]).map((g, i) => g.translate(...L[i].userData.out))); } }));
  return { parts: { paint, matte, plain }, joints, animate(J, t) { for (let h = 0; h < 2; h++) { const u = (t / (2.3 + h * .9) + h) % 3 | 0; for (let f = 0; f < 3; f++) J[`h${h}f${f}`].scale.setScalar(u === f ? 1 : .001); } } };
}
const new_cowl = k => k.paint(new k.THREE.CylinderGeometry(.115, .115, .13, 9, 1, true, -1.9, 3.8), 0x1d2124).rotateX(-Math.PI / 2).rotateZ(Math.PI).translate(0, 0, .06);
