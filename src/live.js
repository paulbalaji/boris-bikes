// London's real roads, right now: closed streets are closed to cars here too, queues are queues, road works stand where they are being dug, and the hire docks hold as many bikes as they do. The shared London's server asks TfL (world/live.mjs); without it none of this runs. See docs/LIVE.md.
import { project, clamp, lerp, hash } from './data.js';

const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname), ASK = new URLSearchParams(location.search);
/** Beside the shared London, wherever that is; while developing also from the page's own server. */
function address() {
  const w = self.WORLD || (LOCAL && ASK.get('world')) || (import.meta.env?.DEV ? '/world' : ''); if (!w || ASK.has('film') || ASK.get('live') === 'off') return ''; const u = new URL(w, document.baseURI); u.protocol = u.protocol.replace('ws', 'http'); u.pathname = u.pathname.replace(/[^/]*$/, 'live'); u.search = ''; return u.href;
}
const EVERY = 300e3, AGAIN = 60e3, KEEP = 30 * 60e3; // how often to ask; how soon again if something was missing; how long the last answer counts when none comes
const NEAR = 16, STEP = 3, WAY = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] };
const same = s => s.toLowerCase().replace(/’/g, "'").replace(/[^a-z' ]/g, ' ').replace(/\bsaint\b/g, 'st').replace(/\s+/g, ' ').trim();
const HOURS = h => h === 0 ? 'midnight' : h === 12 ? 'noon' : `${h % 12 || 12} ${h < 12 ? 'in the morning' : h < 18 ? 'in the afternoon' : 'in the evening'}`;

/** Which of the game's streets TfL means: { closed: directed streets (street * 2 + direction), ends: where somebody would ride in, slow: street -> how fast cars get through, spots }. */
export function match(S, data) {
  const closed = new Set(), slow = new Map(), spots = [], plain = S.plain ??= S.names.map(same), said = e => S.name[e] ? plain[S.name[e] - 1] : '';
  for (const c of data.closed || []) {
    const want = same(c.name), seen = new Map(), way = []; for (const L of c.lines) { const P = L.map(p => project(p[1], p[0])); for (let i = 1; i < P.length; i++) { const [x1, z1] = P[i - 1], dx = P[i][0] - x1, dz = P[i][1] - z1, l = Math.hypot(dx, dz); if (l < .5 || l > 5000) continue; for (let s = Math.min(STEP, l) / 2; s < l; s += STEP) { const x = x1 + dx * s / l, z = z1 + dz * s / l; way.push([x, z]); let b = null, bd = NEAR; for (const k of S.grid.near(x, z, NEAR)) { const g = S.segs[k]; if (S.rank[g[0]] > 6) continue; const gx = (g[3] - g[1]) / g[5], gz = (g[4] - g[2]) / g[5]; if (Math.abs(gx * dx + gz * dz) < .8 * l) continue; const t = clamp((x - g[1]) * gx + (z - g[2]) * gz, 0, g[5]), n = said(g[0]), d = Math.hypot(g[1] + gx * t - x, g[2] + gz * t - z) + (n && (n === want || want.startsWith(n) || n.startsWith(want)) ? 0 : 8); if (d < bd) { bd = d; b = [g[0], Math.floor((g[6] + t) / STEP)]; } } if (b) { if (!seen.has(b[0])) seen.set(b[0], new Set()); seen.get(b[0]).add(b[1]); } } } }
    const mine = new Set(), names = new Set(), todo = []; let label = '', most = 0;
    const shut = e => { const o = S.at(e, S.len[e] / 2), w = WAY[c.dir], k = w ? o.dx * w[0] + o.dz * w[1] : 0; let any = false; for (const d of [1, -1]) { const n = e * 2 + (d > 0 ? 1 : 0); if (S.one[e] && d < 0 || w && Math.abs(k) > .15 && k * d < 0 || mine.has(n)) continue; mine.add(n); any = true; } if (any) todo.push(e); return any; };
    for (const [e, T] of seen) { const m = T.size * STEP; if (m < Math.min(12, S.len[e] * .5) || !shut(e)) continue; if (S.name[e]) names.add(S.name[e]); if (m > most && S.name[e]) { most = m; label = S.names[S.name[e] - 1]; } }
    while (todo.length) { const e = todo.pop(); for (const v of [S.a[e], S.b[e]]) for (const q of S.adj[v]) { if (!names.has(S.name[q]) || S.len[q] > 60 || S.rank[q] > 6) continue; const o = S.at(q, S.len[q] / 2); if (way.some(([x, z]) => Math.hypot(x - o.x, z - o.z) < 12)) shut(q); } } // where the road splits for a few metres, as round the toll booths of Albert Bridge, TfL draws one line
    if (!mine.size) continue; const at = []; for (const n of mine) { closed.add(n); for (const k of [0, .5, 1]) { const o = S.at(n >> 1, S.len[n >> 1] * k); at.push([o.x, o.z]); } } spots.push({ id: c.id, name: label || c.name, why: c.why, dir: c.dir, shut: mine, at });
  }
  for (const t of data.slow || []) {
    const [x, z] = project(t.at[1], t.at[0]), want = same(t.name), far = t.works ? 90 : 320, L = new Set(); for (const k of S.grid.near(x, z, far)) { const g = S.segs[k], n = said(g[0]); if (S.rank[g[0]] <= 6 && n && n === want && Math.hypot((g[1] + g[3]) / 2 - x, (g[2] + g[4]) / 2 - z) < far) L.add(g[0]); } const q = S.nearest(x, z, 60, 6); if (!L.size && q) L.add(q.e); if (!L.size) continue; // off the edge of our map
    for (const e of L) slow.set(e, Math.min(slow.get(e) ?? 1, t.slow)); spots.push({ id: t.id, name: t.name, why: t.why, works: t.works, at: [[x, z]] });
  }
  return { closed, slow, spots };
}
/** Is there room for a barrier? Not on a crossing, nor in the mouth of a street that is still open or where cars come the other way, and a bike must get past on one side. */
function fits(S, q, closed, cross) {
  const c = Math.cos(q.yaw), s = Math.sin(q.yaw), at = (a, b) => ({ x: q.x + c * a - s * b, z: q.z + s * a + c * b }), P = [-2.5, -1.25, 0, 1.25, 2.5].flatMap(a => [at(a, -1.3), at(a, 0), at(a, 1.3)]), w = S.w[q.e];
  if (q.half && (S.parking?.drive(q.e, q.s, -q.d, .95) ?? 9) < 3.3 - w / 4) return false; // cars parked over there leave them only this side
  for (const k of cross?.near(q.x, q.z, 14) || []) if (P.some(p => Math.abs((p.x - k.x) * k.c + (p.z - k.z) * k.s) < 1.7 && Math.abs((p.z - k.z) * k.c - (p.x - k.x) * k.s) < k.w / 2)) return false;
  for (const i of S.grid.near(q.x, q.z, 14)) { const g = S.segs[i], e = g[0], dx = (g[3] - g[1]) / g[5], dz = (g[4] - g[2]) / g[5]; if (S.rank[e] <= 6 && !closed.has(e * 2) && !closed.has(e * 2 + 1) && P.some(p => { const x = p.x - g[1], z = p.z - g[2], t = x * dx + z * dz; return t > 0 && t < g[5] && Math.abs(z * dx - x * dz) < S.w[e] / 2 - .5; })) return false; }
  return [-3, 3].some(a => [-1.6, 0, 1.6].every(b => { const p = at(a, b); return !S.resolve(p, .42) && !S.bumpPosts(p, .3); }));
}
/** Where barriers go: a little way in, at every place where cars could turn into the closed part. */
export function barriers(S, shut, closed, cross) {
  const L = []; for (const n0 of shut) {
    const from = n0 & 1 ? S.a[n0 >> 1] : S.b[n0 >> 1], fed = S.adj[from].some(e => e !== n0 >> 1 && S.rank[e] <= 6 && (S.b[e] === from && !closed.has(e * 2 + 1) || S.a[e] === from && !S.one[e] && !closed.has(e * 2))); if (!fed) continue;
    let n = n0, m = 0; for (let far = 9; far < 40; far += 3) { // the first place with room; none at all is better than one in the way
      while (far - m > S.len[n >> 1] - 2) { const to = n & 1 ? S.b[n >> 1] : S.a[n >> 1], e = S.adj[to].find(e => e !== n >> 1 && (S.a[e] === to && shut.has(e * 2 + 1) || S.b[e] === to && shut.has(e * 2))); if (e === undefined) break; m += S.len[n >> 1]; n = e * 2 + (S.a[e] === to ? 1 : 0); }
      const e = n >> 1, d = n & 1 ? 1 : -1, l = S.len[e], end = far - m > l - 2, s = end ? l / 2 : Math.max(0, far - m), o = S.at(e, d > 0 ? s : l - s), half = !S.one[e] && !shut.has(n ^ 1), k = half ? S.w[e] / 4 : 0, dx = o.dx * d, dz = o.dz * d, q = { x: o.x + dz * k, z: o.z - dx * k, yaw: Math.atan2(-dx, dz), e, s: d > 0 ? s : l - s, d, half };
      if (L.some(p => Math.hypot(p.x - q.x, p.z - q.z) < 16)) break; if (fits(S, q, closed, cross)) { L.push(q); break; } if (end) break;
    }
  } return L;
}

export class LiveRoads {
  constructor() { this.from = address(); this.there = !!this.from; this.on = false; this.data = null; this.told = new Set(); this.works = []; this.posts = []; this.todo = new Set(); this.x = this.z = 1e9; if (this.there) this.ask(); }
  async ask() {
    this.due = Infinity; let j = null; try { const r = await fetch(this.from, { signal: AbortSignal.timeout(15000) }); if (r.ok) j = await r.json(); } catch {}
    if (j?.usual) { this.data = j; this.heard = Date.now(); this.fresh = true; } else if (this.data && Date.now() - this.heard > KEEP) { this.data = null; this.fresh = true; } // no answer for long: London as it was
    this.due = Date.now() + (j?.usual && !Object.values(j).includes(null) ? EVERY : AGAIN) * (.9 + Math.random() * .2);
  }
  /** once the map is there */
  begin(L, on) { this.L = L; this.on = on; this.apply(); for (const d of this.todo) this.fill(d); this.todo.clear(); if (this.there) setInterval(() => { if (!document.hidden && Date.now() > this.due) this.ask(); }, 15e3); } // a tab that was hidden for hours asks soon after somebody looks at it again
  /** Every frame, with the rider's place: a new answer, and what waits until nobody is looking. */
  tick(x, z) {
    if (this.fresh) this.apply(); const { traffic, game, props } = this.L, here = { x, z }, jump = Math.hypot(x - this.x, z - this.z) > 60; this.x = x; this.z = z;
    for (const d of this.todo) if (game.docked?.d !== d && (jump || traffic.unseen(d, here))) { this.todo.delete(d); this.fill(d); if (props.dockBikes) props.dockBikes.dirty = true; }
  }
  follow(on) { this.on = on; this.apply(); }
  apply() {
    if (!this.L) return; this.fresh = false; const { traffic, streets: S, props } = this.L, D = this.on ? this.data : null, M = this.M = D ? match(S, D) : { closed: new Set(), slow: new Map(), spots: [] }, u = D?.usual;
    traffic.follow({ closed: M.closed, slow: M.slow, pace: u ? lerp(1, .62, u.busy) : 1, flow: u ? .45 + .75 * u.busy : 1, buses: u?.buses ?? true }); this.dig(M); for (const d of props.docks) { d.real = D?.docks?.[d.name.replace(/\s+,/g, ',')]; this.todo.add(d); }
  }
  /** Puts up barriers and road works, and takes away those that are done. */
  dig(M) {
    const { streets: S, world, traffic } = this.L, fleet = world.fleets.find(f => f.id === 'road_works'), want = JSON.stringify(M.spots, (k, v) => v instanceof Set ? [...v] : v); if (!fleet || want === this.laid) return; this.laid = want; this.base ??= fleet.list; for (const i of this.posts) S.unpost(i); this.posts = []; const first = S.postData.length;
    const L = [], put = (q, y) => { L.push({ ...q, y, id: 900 + L.length, state: {} }); const c = Math.cos(q.yaw), s = Math.sin(q.yaw); for (const a of [-1.3, 1.3]) this.posts.push(S.post(q.x + c * a, q.z + s * a, 1.15)); };
    for (const q of M.spots) { if (q.shut) for (const b of barriers(S, q.shut, M.closed)) put(b, S.height(b.x, b.z)); else if (q.works) { const b = this.kerb(...q.at[0]); if (b) put(b, S.height(b.x, b.z)); } }
    traffic.people.falls?.relay(first); this.works = L; fleet.list = L.length ? [...this.base, ...L] : this.base; fleet.regrid(); fleet.dirty = true;
  }
  /** Another piece of the map is there: closures and queues that were off its edge now count, and its docks fill up. works: the road works that always stand there. */
  widen(works) { const f = this.L?.world.fleets.find(f => f.id === 'road_works'); if (this.base && this.base !== f?.list) this.base = [...this.base, ...works]; this.apply(); }
  /** Room on the pavement for road works near a place. */
  kerb(x, z) {
    const S = this.L.streets, g = S.nearest(x, z, 60, 6); if (!g) return null; for (let i = 0; i < 24; i++) { const a = g.s + (i & 1 ? -1 : 1) * Math.ceil(i / 2) * 3; if (a < 4 || a > S.len[g.e] - 4) continue; const o = S.at(g.e, a), d = S.w[g.e] / 2 + 2; for (const k of [1, -1]) { const px = o.x - o.dz * d * k, pz = o.z + o.dx * d * k; if ([[0, 0], [2, 0], [-2, 0], [0, 1.2], [0, -1.2]].every(([u, v]) => { const p = { x: px + o.dx * u - o.dz * v, z: pz + o.dz * u + o.dx * v }; return S.surface(p.x, p.z) >= 1 && !S.resolve(p, .5); }) && !S.posts.near(px, pz, 3).some(i => Math.hypot(S.postData[i] - px, S.postData[i + 1] - pz) < 2.6 + S.postData[i + 2])) return { x: px, z: pz, yaw: Math.atan2(o.dz, o.dx), e: g.e }; } } return null;
  }
  /** As many bikes at a dock as there are, in proportion: ours are often shorter. One space always stays free, so that every ride can end. */
  fill(d) {
    const q = d.real, L = d.slots; for (const s of L) s.b.was ??= !!s.b.gone; if (!q || !(q[0] + q[2])) { for (const s of L) s.b.gone = s.b.was; return; }
    const want = Math.min(L.length - 1, Math.round(L.length * q[0] / (q[0] + q[2]))); L.map((s, i) => [hash(d.id, i + 50), s]).sort((a, b) => a[0] - b[0]).forEach(([, s], i) => { s.b.gone = i >= want; });
  }
  /** Something real close by that the rider has not been told about yet: [title, text, small print]. */
  near(x, z) {
    for (const q of this.M?.spots || []) if (!this.told.has(q.id + q.name) && q.at.some(p => Math.hypot(p[0] - x, p[1] - z) < 75)) { const both = q.dir && this.M.spots.some(o => o.id === q.id && o.name === q.name && o.dir !== q.dir); this.told.add(q.id + q.name); return [q.shut ? `${q.name} is closed ${q.dir && !both ? { N: 'northbound', S: 'southbound', E: 'eastbound', W: 'westbound' }[q.dir] : 'to traffic'}` : q.works ? `Road works on ${q.name}` : `Queues on ${q.name}`, q.why, 'It is like this in London right now']; } return null;
  }
  /** London in a few words. */
  get news() {
    const u = this.on && this.data?.usual; if (!u) return null; const shut = [...new Set(this.M.spots.filter(q => q.shut).map(q => q.name))], busy = u.busy > .85 ? 'busy' : u.busy > .55 ? 'steady' : 'quiet';
    return [`London’s roads should be ${busy} now`, `${u.day}, ${u.hour === 0 || u.hour === 12 ? 'about ' + HOURS(u.hour) : 'after ' + HOURS(u.hour)}.${u.buses ? '' : ' No buses run today.'}`, shut.length ? `Closed today: ${shut.slice(0, 3).join(', ')}${shut.length > 3 ? ` and ${shut.length - 3} more` : ''}` : ''];
  }
}
