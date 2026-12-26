// What the buildings of Imperial College share: walls laid out in true map positions, storey by storey.
// Every plan point is in metres east (x) and south (z) of 51.4985, -0.1770, as `node tools/find.mjs --site 51.4985,-0.1770 230` prints them.
const KX = 69286.16, KZ = 111260;

/** One building or a group of them. at = the model's origin on the map. */
export function campus(k, detail, at) {
  const { THREE } = k, far = detail > 0, OX = (at[1] + .1770) * KX, OZ = -(at[0] - 51.4985) * KZ, S = {}, G = {}, extra = [], C = new THREE.Color(), seen = new Map();
  const rgb = hex => { let c = seen.get(hex); if (!c) { C.set(hex); seen.set(hex, c = [C.r, C.g, C.b]); } return c; };
  const slot = s => S[s] ??= { p: [], n: [], c: [], u: [] };
  function face(s, hex, a, b, c, d, n) { const q = slot(s), [r, g, l] = rgb(hex); q.p.push(...a, ...b, ...c, ...a, ...c, ...d); for (let i = 0; i < 6; i++) { q.n.push(n[0], n[1], n[2]); q.c.push(r, g, l); q.u.push(0, 0); } }
  /** Loose geometry, already in the model's own place. */
  const add = (s, ...g) => (G[s] ??= []).push(...g.flat(9).filter(Boolean));

  /** A wall from p to q, left to right for somebody who stands outside. x along it, y up, z out of it. */
  function wall(p, q) {
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]), dx = (q[0] - p[0]) / L, dz = (q[1] - p[1]) / L, nx = -dz, nz = dx, px = p[0] - OX, pz = p[1] - OZ, ry = Math.atan2(-dz, dx);
    const at = (x, y, z) => [px + x * dx + z * nx, y, pz + x * dz + z * nz], N = [nx, 0, nz], R = [dx, 0, dz], M = [-dx, 0, -dz], UP = [0, 1, 0], DN = [0, -1, 0];
    const w = {
      L, at, ry,
      quad(s, hex, x0, x1, y0, y1, z = 0) { face(s, hex, at(x0, y0, z), at(x1, y0, z), at(x1, y1, z), at(x0, y1, z), N); },
      /** Box without its back. sides: l r t b, whichever can be seen. */
      box(s, hex, x0, x1, y0, y1, z0, z1, sides = 'lrtb') {
        if (x1 - x0 < .004 || y1 - y0 < .004) return; w.quad(s, hex, x0, x1, y0, y1, z1);
        for (const c of sides) if (c === 'l') face(s, hex, at(x0, y0, z0), at(x0, y0, z1), at(x0, y1, z1), at(x0, y1, z0), M); else if (c === 'r') face(s, hex, at(x1, y0, z1), at(x1, y0, z0), at(x1, y1, z0), at(x1, y1, z1), R);
          else if (c === 't') face(s, hex, at(x0, y1, z1), at(x1, y1, z1), at(x1, y1, z0), at(x0, y1, z0), UP); else face(s, hex, at(x0, y0, z0), at(x1, y0, z0), at(x1, y0, z1), at(x0, y0, z1), DN);
      },
      /** Any geometry built facing +z at the origin. */
      put(s, g, x = 0, y = 0, z = 0) { const a = at(x, y, z); add(s, k.put([g].flat(9), { at: a, rot: [0, ry, 0] })); },
      /** Lettering. bg null = cut-out letters. */
      sign(text, x, y, W, H, z, { bg = null, fg = '#fff', key = text, weight = 600, glow = 0, align = 'center', size = .62 } = {}) {
        if (far) return; const a = at(x, y, z), lines = text.split('\n'), pw = Math.min(2048, Math.round(W / H * 128 * lines.length)), ph = 128 * lines.length;
        extra.push(k.decal(k.put(k.card(W, H), { at: a, rot: [0, ry, 0] }), pw, ph, (c, cw, ch) => {
          if (bg) { c.fillStyle = bg; c.fillRect(0, 0, cw, ch); } else c.clearRect(0, 0, cw, ch);
          c.fillStyle = fg; c.font = `${weight} ${Math.round(ch / lines.length * size)}px ${k.FONT}`; c.textAlign = align; c.textBaseline = 'middle'; lines.forEach((t, i) => c.fillText(t, align === 'left' ? cw * .03 : cw / 2, ch * (i + .53) / lines.length, cw * .95));
        }, { key: 'campus-' + key, clear: !bg, rough: .5, ...(glow ? { glow } : {}) }));
      },
    };
    /** Storeys from y upwards. Each row: h height; s, t foot and top of the glass above its floor; n bays or bw bay width; pw pier between them; d how deep the glass sits;
     *  wall, pier [slot, colour]; c, r panes across and up; rep = that many the same. s = t = 0 gives a blank storey. Returns the height reached. */
    w.floors = (rows, o = {}) => {
      const { x0 = 0, x1 = L, y: Y = 0, ...base } = o; let y = Y;
      for (const row of rows) { const r = { s: .9, d: .22, pw: .5, c: 2, r: 1, fw: .06, bw: 3, wall: ['plain', 0xc4c0b5], gl: 0x1c272c, gs: 'window', fs: 'paint', frame: 0x2a2e30, ...base, ...row }; r.t ??= r.h - .5; const pier = r.pier ?? r.wall, n = r.n ?? Math.max(1, Math.round((x1 - x0) / r.bw)), b = (x1 - x0) / n, sides = far ? '' : 'tb';
        for (let i = 0; i < (r.rep ?? 1); i++, y += r.h) {
          if (r.t <= r.s) { w.quad(...r.wall, x0, x1, y, y + r.h); continue; }
          if (r.s > 0) w.box(...(r.under ?? r.wall), x0, x1, y, y + r.s, -r.d, r.uz ?? 0, sides); if (r.t < r.h) w.box(...r.wall, x0, x1, y + r.t, y + r.h, -r.d, 0, sides);
          w.quad(r.gs, r.gl, x0, x1, y + r.s, y + r.t, -r.d);
          if (r.pw) for (let j = 0; j <= n; j++) { const e = r.end ?? r.pw / 2, m = x0 + j * b; w.box(...pier, j ? m - (j < n ? r.pw / 2 : e) : x0, j < n ? m + (j ? r.pw / 2 : e) : x1, y + r.s, y + r.t, -r.d, 0, far ? '' : 'lr'); }
          if (far || r.fw === 0) continue; const z0 = -r.d, z1 = -r.d + .05, f = r.fw, A = y + r.s, B = y + r.t;
          for (let j = 0; j < n; j++) { const l = x0 + j * b + r.pw / 2, e = l + b - r.pw; w.quad(r.fs, r.frame, l, l + f, A, B, z1); w.quad(r.fs, r.frame, e - f, e, A, B, z1); for (let q = 1; q < r.c; q++) { const m = l + (e - l) * q / r.c; w.quad(r.fs, r.frame, m - f / 2, m + f / 2, A, B, z1); } }
          w.quad(r.fs, r.frame, x0, x1, A, A + f, z1); w.quad(r.fs, r.frame, x0, x1, B - f, B, z1); for (let q = 1; q < r.r; q++) { const m = A + (B - A) * (r.at?.[q - 1] ?? q / r.r); w.quad(r.fs, r.frame, x0, x1, m - f / 2, m + f / 2, z1); }
        } }
      return y;
    };
    /** Sheet of glass with its bars standing out in front: sx, sy the spacing, mx, my their widths, dz how far out. */
    w.curtain = (x0, x1, y0, y1, { z = 0, gl = 0x24343a, gs = 'window', sx = 1.5, sy = 3.6, mx = .07, my = .07, dz = .1, bar = ['metal', 0x8a9294], panel, ph = 1, pz = .02 } = {}) => {
      w.quad(gs, gl, x0, x1, y0, y1, z); const nx = Math.max(1, Math.round((x1 - x0) / (far ? sx * 2 : sx))), ny = Math.max(1, Math.round((y1 - y0) / sy)), H = (y1 - y0) / ny;
      if (panel) for (let j = 0; j < ny; j++) w.quad(...panel, x0, x1, y0 + j * H, y0 + j * H + ph, z + pz);
      if (mx) for (let i = 0; i <= nx; i++) { const x = x0 + (x1 - x0) * i / nx; w.box(...bar, x - mx / 2, x + mx / 2, y0, y1, z, z + dz, far ? '' : 'lr'); }
      if (my) for (let j = 0; j <= ny; j++) { const y = y0 + j * H; w.box(...bar, x0, x1, y - my / 2, y + my / 2, z, z + dz * .8, far ? '' : 'tb'); }
    };
    /** A bay of wall from y0 to y1 with an arched opening cut through it, glass behind. */
    w.arch = (s, hex, x0, x1, y0, y1, o) => {
      const { x = (x0 + x1) / 2, y = y0, w: W, h, rise = 'round', d = .3, gl = 0x1c272c, gs = 'window', trim, frame = 0xe4e0d6, c = 2 } = o, m = (x0 + x1) / 2, hole = k.archPts(W, h, rise, far ? 4 : 9).map(([a, b]) => [a + x - m, b + Math.max(y - y0, .001)]);
      w.put(s, k.plate([[x0 - m, 0], [x1 - m, 0], [x1 - m, y1 - y0], [x0 - m, y1 - y0]], d, hex, [hole]), m, y0, -d / 2); if (gs) w.quad(gs, gl, x - W / 2 - .05, x + W / 2 + .05, y, y + h, -d + .02); if (far) return;
      if (trim) { const t = .22, A = k.archPts(W + t * 2, h + t, rise, 9), B = k.archPts(W, h, rise, 9); w.put(trim[0], k.plate([[-W / 2, 0], [-W / 2 - t, 0], ...A.slice(2).reverse(), [W / 2 + t, 0], [W / 2, 0], ...B.slice(2)].reverse(), .1, trim[1]), x, y, .05); w.box(...trim, x - .16, x + .16, y + h - .02, y + h + .42, 0, .16); }
      if (gs && c) { for (let i = 1; i < c; i++) { const a = x - W / 2 + W * i / c, r = W / 2, top = rise === 'round' ? h - r + Math.sqrt(Math.max(0, r * r - (a - x) ** 2)) : h; w.box('paint', frame, a - .035, a + .035, y, y + top, -d, -d + .09, ''); } for (let j = 1; j < 4; j++) w.box('paint', frame, x - W / 2, x + W / 2, y + (h - (rise === 'round' ? W / 2 : 0)) * j / 3 - .03, y + (h - (rise === 'round' ? W / 2 : 0)) * j / 3 + .03, -d, -d + .08, ''); }
    };
    /** Stepped cornice, its foot at y. */
    w.cornice = (s, hex, y, h = .7, out = .55, x0 = 0, x1 = L) => { const n = far ? 1 : 3; for (let i = 0; i < n; i++) { const o = out * (i + 1) / n; w.box(s, hex, x0 - o, x1 + o, y + h * i / n, y + h * (i + 1) / n, -.1, o); } };
    /** Railing: posts, a rail and thin uprights. */
    w.rail = (s, hex, x0, x1, y, z, { h = 1.05, gap = .16 } = {}) => { w.box(s, hex, x0, x1, y + h - .06, y + h, z - .05, z, 'tb'); w.box(s, hex, x0, x1, y + .08, y + .12, z - .04, z, 'tb'); const n = Math.round((x1 - x0) / (far ? 2 : gap)); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, t = i % 10 ? .012 : .03; w.box(s, hex, x - t, x + t, y, y + h, z - .04, z, far || i % 10 ? '' : 'lr'); } };
    /** Bands of another stone across the piers between n bays. */
    w.stripes = (n, pw, y0, y1, step, h, hex, { x0 = 0, x1 = L, slot: sl = 'plain', z = .025 } = {}) => { if (far) return; const b = (x1 - x0) / n; for (let j = 0; j <= n; j++) { const m = x0 + j * b, a = Math.max(x0, m - pw / 2), c = Math.min(x1, m + pw / 2); for (let y = y0; y + h <= y1 + .01; y += step) w.box(sl, hex, a, c, y, y + h, 0, z, ''); } };
    /** Stone round a window or door: jambs, sill, lintel, and a pointed ('gable') or curved ('bow') hood. */
    w.surround = (x, W, y0, y1, { hex = 0xd8cfba, slot: sl = 'stone', t = .24, z = .12, hood, sill = 1 } = {}) => { if (far) return; const a = x - W / 2, b = x + W / 2; w.box(sl, hex, a - t, a, y0, y1, 0, z, 'l'); w.box(sl, hex, b, b + t, y0, y1, 0, z, 'r'); w.box(sl, hex, a - t, b + t, y1, y1 + t, 0, z + .03, 'lrb'); if (sill) w.box(sl, hex, a - t - .08, b + t + .08, y0 - .2, y0, 0, z + .14, 'lrt');
      if (hood) { const H = W * .24, w2 = W + t * 2 + .5; w.box(sl, hex, x - w2 / 2, x + w2 / 2, y1 + t, y1 + t + .16, 0, .38, 'lrtb'); w.put(sl, k.plate(hood === 'gable' ? [[-w2 / 2, 0], [w2 / 2, 0], [0, H]] : [[-w2 / 2, 0], ...Array.from({ length: 9 }, (_, i) => { const q = (i / 8 - .5) * 2; return [w2 / 2 * q, .02 + H * (1 - q * q)]; }).filter((_, i) => i && i < 8), [w2 / 2, 0]].reverse(), .3, hex), x, y1 + t + .16, .15); } };
    /** Large gable over a front: a triangle ('gable') or a flat curve ('bow') with a moulded edge and a sunk middle. */
    w.pediment = (s, hex, x0, x1, y, h, z, { kind = 'gable', inner = hex, d = .7 } = {}) => { const W = x1 - x0, P = f => kind === 'gable' ? [[-W / 2 * f, 0], [W / 2 * f, 0], [0, h * f]] : [[-W / 2 * f, 0], [W / 2 * f, 0], ...Array.from({ length: 9 }, (_, i) => { const q = 1 - (i + 1) / 5; return [W / 2 * f * q, h * f * (1 - q * q)]; })]; w.put(s, k.plate(P(1), d, hex, far ? [] : [P(.8).map(([a, b]) => [a, b + h * .07])]), (x0 + x1) / 2, y, z - d / 2); w.put(s, k.plate(P(.85).map(([a, b]) => [a, b + h * .05]), .1, inner), (x0 + x1) / 2, y, z - d * .6); };
    /** Window standing up out of a sloping roof. */
    w.dormer = (x, y, W, H, z, { hex = 0xd8cfba, roof = 0x5b6168, back = 2.4, kind = 'gable' } = {}) => { w.box('plain', hex, x - W / 2, x + W / 2, y, y + H, z - back, z, 'lr'); w.quad('window', 0x20292d, x - W / 2 + .22, x + W / 2 - .22, y + .25, y + H - .2, z + .02); if (!far) { w.box('paint', 0xe6e3da, x - .04, x + .04, y + .25, y + H - .2, z, z + .05, ''); w.box('paint', 0xe6e3da, x - W / 2 + .2, x + W / 2 - .2, y + H * .5, y + H * .5 + .07, z, z + .05, ''); } if (kind === 'gable') { w.put('plain', k.plate([[-W / 2 - .15, 0], [W / 2 + .15, 0], [0, W * .42]], .25, hex), x, y + H, z - .1); const A = (q, h, d) => w.at(x + q, y + H + h, z + d); for (const s of [-1, 1]) { const q = [A(s * (W / 2 + .2), 0, 0), A(0, W * .42, 0), A(0, W * .42, -back - 1), A(s * (W / 2 + .2), 0, -back)]; add('roof', k.quads([s > 0 ? [q[0], q[3], q[2], q[1]] : q], roof)); } } else w.box('metal', roof, x - W / 2 - .15, x + W / 2 + .15, y + H, y + H + .18, z - back, z + .2, 'lrtb'); };
    return w;
  }
  /** Sloping roof: from the outline at y0 in and up to an outline d further in at y1. */
  function slope(s, hex, R, y0, d, y1, cap = hex) { const I = inset(R, d), cw = area(R) > 0, V = (p, y) => [p[0] - OX, y, p[1] - OZ]; R.forEach((p, i) => { const j = (i + 1) % R.length, [a, b, c, e] = cw ? [V(R[j], y0), V(p, y0), V(I[i], y1), V(I[j], y1)] : [V(p, y0), V(R[j], y0), V(I[j], y1), V(I[i], y1)], u = b.map((v, m) => v - a[m]), v = e.map((q, m) => q - a[m]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1; face(s, hex, a, b, c, e, n.map(q => q / l)); }); top(I, y1, cap); return I; }
  const local = R => R.map(([x, z]) => [x - OX, z - OZ]), area = R => R.reduce((a, p, i) => { const q = R[(i + 1) % R.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0);
  /** Every wall of an outline (either way round), numbered as its points: wall i runs between points i and i + 1. */
  const walls = R => { const cw = area(R) > 0; return R.map((p, i) => { const q = R[(i + 1) % R.length]; return cw ? wall(q, p) : wall(p, q); }); };
  /** Flat top of an outline. */
  function top(R, y, hex = 0x74767a, s = 'matte') { const L = local(R), sh = new THREE.Shape(L.map(([x, z]) => new THREE.Vector2(x, -z))), g = new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI / 2); g.translate(0, y, 0); add(s, k.paint(g, hex)); }
  const solid = (s, hex, R, y0, y1) => { walls(R).forEach(w => w.quad(s, hex, 0, w.L, y0, y1)); top(R, y1, hex, s); };
  /** Outline moved inwards by d (outwards when negative). */
  const inset = (R, d) => { const s = area(R) > 0 ? 1 : -1, n = R.length; return R.map((p, i) => { const a = R[(i + n - 1) % n], b = R[(i + 1) % n], u = [p[0] - a[0], p[1] - a[1]], v = [b[0] - p[0], b[1] - p[1]], lu = Math.hypot(...u), lv = Math.hypot(...v), m = [-u[1] / lu * s, u[0] / lu * s], o = [-v[1] / lv * s, v[0] / lv * s], c = Math.max(.3, 1 + m[0] * o[0] + m[1] * o[1]); return [p[0] + (m[0] + o[0]) / c * d, p[1] + (m[1] + o[1]) / c * d]; }); };
  /** Point part of the way from a to b. */
  const mid = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  /** Box on a roof or the ground, turned with the campus: middle x, z; w along, d across. */
  const block = (s, hex, x, z, w, d, y0, y1, yaw = .1225) => add(s, k.box(w, y1 - y0, d, hex, x - OX, (y0 + y1) / 2, z - OZ, 0, yaw, 0));
  const done = () => { const parts = {}; for (const s of new Set([...Object.keys(S), ...Object.keys(G)])) parts[s] = [...(S[s] ? [k.surface(S[s])] : []), ...(G[s] ?? [])]; return { parts, extra }; };
  return { far, wall, walls, top, slope, solid, inset, mid, face, block, add, done, local, extra, OX, OZ };
}
