// The west entrance of Canary Wharf station, Foster and Partners 1999: a bubble of curved glass rising out of the park, open at its flat side.
export const meta = {
  id: 'canary_wharf_station', name: 'Canary Wharf station',
  about: 'The station lies in an old dock and is longer than One Canada Square is tall. This glass bubble lets daylight down to it.',
  kind: 'landmark', piece: 'east', at: [51.503581, -0.019458], replaces: [1283],
};
export function build(k, detail) {
  const { bar, box, put, quads, prism, tris } = k, far = detail > 0, P = { metal: [], clear: [], plain: [], matte: [], glow: [] };
  // o: middle of the mouth; u runs along the mouth, v into the shell
  const o = [-15.3, -3.3], u = [-.172, .985], v = [.985, .172], W = 13, L = 28, H = 7.9, n = far ? 5 : 10, m = far ? 8 : 18;
  const at = (s, a) => { const r = Math.sqrt(Math.max(0, 1 - s * s)), x = Math.cos(a) * W * r, d = s * L; return [o[0] + u[0] * x + v[0] * d, Math.max(.35, Math.sin(a) * H * r + .35), o[1] + u[1] * x + v[1] * d]; }, S = i => Math.sin(i / n * Math.PI / 2 * .985), F = j => j / m * Math.PI;
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = at(S(i), F(j)), b = at(S(i), F(j + 1)), c = at(S(i + 1), F(j + 1)), d = at(S(i + 1), F(j)); P.clear.push(quads([[a, d, c, b]], 0xb9d2d4), quads([[a, b, c, d]], 0xb9d2d4)); }
  for (let i = 0; i <= n; i++) for (let j = 0; j < m; j++) P.metal.push(bar(at(S(i), F(j)), at(S(i), F(j + 1)), i ? .07 : .2, 0xaeb6ba, far ? 3 : 6)); for (let j = 1; j < m; j += far ? 2 : 1) for (let i = 0; i < n; i++) P.metal.push(bar(at(S(i), F(j)), at(S(i + 1), F(j)), .045, 0xaeb6ba, far ? 3 : 5));
  // the kerb it stands on, the dark way down, and three pairs of handrails
  const edge = (r, q = far ? 12 : 28) => Array.from({ length: q + 1 }, (_, i) => { const a = i / q * Math.PI, x = Math.cos(a) * W * r, d = Math.sin(a) * L * r; return [o[0] + u[0] * x + v[0] * d, o[1] + u[1] * x + v[1] * d]; });
  const out = edge(1.02), inn = edge(.965); P.plain.push(prism([...out, ...inn.reverse()], 0, .5, 0xa7a9a6)); P.matte.push(prism(edge(.965), .02, .1, 0x33373a));
  const on = (x, y, d) => [o[0] + u[0] * x + v[0] * d, y, o[1] + u[1] * x + v[1] * d], ry = Math.atan2(v[0], v[1]); for (const x of [-7.4, -4.4, -1.5, 1.5, 4.4, 7.4]) { P.metal.push(put(box(.3, 1, 15, 0x9da5a9), { at: on(x, .6, 9.5), rot: [0, ry, 0] })); P.matte.push(put(box(.12, .1, 15.4, 0x15171a), { at: on(x, 1.16, 9.5), rot: [0, ry, 0] })); } for (const x of [-5.9, 0, 5.9]) { P.matte.push(put(box(1.3, .06, 15, 0x0b0c0d), { at: on(x, .13, 9.5), rot: [0, ry, 0] })); if (!far) for (let i = 0; i < 18; i++) P.metal.push(put(box(1.2, .03, .07, 0x7f878b), { at: on(x, .18, 2.4 + i * .82), rot: [0, ry, 0] })); }
  P.glow.push(put(box(9, .16, .16, 0xdfe6e2), { at: on(0, .75, 18.6), rot: [0, ry, 0] })); const extra = far ? [] : [k.decal(put(k.card(9.6, .8), { at: on(0, 3.5, -.12), rot: [0, ry + Math.PI, 0] }), 1200, 100, (c, w, h) => { c.fillStyle = '#14358c'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = `700 66px ${k.FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('CANARY WHARF STATION', w / 2, h / 2 + 4, w - 60); }, { glow: 1, key: 'canary-station' })]; if (!far) { P.metal.push(put(box(9.8, 1, .12, 0x2a2f33), { at: on(0, 3.5, 0), rot: [0, ry, 0] })); for (const x of [-4.7, 4.7]) P.metal.push(bar(on(x, .1, 0), on(x, 4, 0), .09, 0x6d757a, 8)); }
  return { parts: P, extra };
}
