// The map comes in pieces. The centre is there from the start; the others, listed here, are fetched and built while you ride towards them, a few milliseconds at a time.
// A piece shares no ground, house or street with the centre. Its files lie in public/data/<id>, made by the same tools (tools/pieces.py has the outlines). See docs/PIECES.md
import * as THREE from 'three';
import { loadPack, project } from './data.js';
import { json, rest } from './net.js';
import { eased } from './step.js';
import { groundSteps } from './ground.js';
import { buildBuildings } from './buildings.js';
import { Streets } from './streets.js';
import { settleMore } from './settle.js';
import { cover } from './outline.js';
import { lean, send } from './lean.js';
import { Props } from './props.js';
import { replaced } from './world.js';
import { openBays } from './parking.js';
import { loadOpen, landSteps, openThings } from './road/open.js';
import { Ears } from './sound/ears.js';

/** boxes: [x0, z0, x1, z1] in metres, the same as AREAS in tools/pieces.py. */
export const PIECES = [{ id: 'east', name: 'East London', boxes: [[4164.10, -1780.16, 8529.13, 1668.90], [2847.66, -3560.32, 6104.11, -1780.16]] }];
/** Where narrowboats lie: lat, lon, metres round it, at most so many. */
const MOORED = { east: [[51.5114, -.0362, 190, 14]] };
/** Metres before the border at which a piece is fetched: two minutes and more of hard pedalling. */
const AHEAD = 1500;
/** Which of a piece's files is being made: tools/piece-bake.mjs opens the game with ?make=layout, green or open. */
const MAKE = new URLSearchParams(location.search).get('make');
const gap = (b, x, z) => Math.hypot(Math.max(b[0] - x, 0, x - b[2]), Math.max(b[1] - z, 0, z - b[3]));

export class Pieces {
  /** g: what main.js has built: { renderer, scene, camera, ground, cities, streets, sky, horizon, T, signs, ... } */
  constructor(g) { this.g = g; this.next = 0; this.list = PIECES.map(p => ({ ...p, state: 'far' })); }
  /** Metres to a piece, 0 inside it. */
  far(p, x, z) { return Math.min(...p.boxes.map(b => gap(b, x, z))); }
  /** The piece that has x, z in it, if any. */
  at(x, z) { return this.list.find(p => !this.far(p, x, z)); }
  /** The corners of all of it, whether loaded or not: [x0, z0, x1, z1]. */
  around(b) { return this.list.flatMap(p => p.boxes).reduce((a, q) => [Math.min(a[0], q[0]), Math.min(a[1], q[1]), Math.max(a[2], q[2]), Math.max(a[3], q[3])], b); }
  get busy() { return this.list.some(p => p.state === 'coming'); }
  /** Called all the time with where the rider is, or what the map shows (ahead: 0). */
  update(x, z, ahead = AHEAD) { const t = performance.now(); if (t < this.next) return; this.next = t + 500; for (const p of this.list) if (p.state === 'far' && this.far(p, x, z) <= ahead) this.load(p); }
  /** Fetches and builds a piece. hurry: behind a curtain, so without pauses for smooth riding. */
  load(p, hurry) {
    if (typeof p === 'string') p = this.list.find(q => q.id === p); if (hurry) p.hurry = true; if (p.done) return p.done;
    p.state = 'coming'; return p.done = this.build(p).then(() => { p.state = 'here'; return p; }).catch(e => { console.warn(`${p.name}: ${e.stack || e}`); p.state = 'lost'; p.done = null; /* the edge stays where it was; another try in a minute */ setTimeout(() => { if (p.state === 'lost') p.state = 'far'; }, 60000); return null; });
  }
  /** Narrowboats along the edge of a dock. */
  async moor(p, gp) {
    const L = gp.lines('pondedge'), list = []; for (const [lat, lon, r, most] of MOORED[p.id] || []) { const [cx, cz] = project(lat, lon), n0 = list.length; for (let i = 0; i < L.n; i++) { const q = L.of(i); for (let k = 2; k < q.length; k += 2) { const [ax, az, bx, bz] = q.slice(k - 2, k + 2), l = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / l, uz = (bz - az) / l, mx = (ax + bx) / 2, mz = (az + bz) / 2; if (l < 24 || Math.hypot(mx - cx, mz - cz) > r) continue; const s = Math.sign((cx - mx) * -uz + (cz - mz) * ux) || 1; for (let j = 0, m = Math.floor(l / 23); j < m && list.length - n0 < most; j++) { const u = (j + .5) * l / m; list.push({ x: ax + ux * u - uz * s * 1.9, y: -.45, z: az + uz * u + ux * s * 1.9, yaw: Math.atan2(ux, -uz) + (j % 3 ? 0 : Math.PI), state: {}, phase: list.length }); } } } }
    p.boats = list; if (list.length) await this.g.world.add('narrowboat', list, { near: 90, far: 700, maxNear: 3, maxFar: 14 });
  }
  async build(p) {
    const { g } = this, t0 = performance.now(), log = p.log = [], mark = n => log.push([n, Math.round(performance.now() - t0)]); let t = t0;
    // hands the computer back to the ride whenever a few milliseconds are used up
    const breath = async force => { if (!force && performance.now() - t < (p.hurry ? 60 : 5)) return; await (p.hurry ? rest() : new Promise(r => document.hidden ? setTimeout(r) : requestAnimationFrame(() => r()))); t = performance.now(); };
    const file = (n, want = true) => want ? json(`./data/${p.id}/${n}.json`).catch(() => null) : null, [gp0, bp, sp, extras, layout, open] = await Promise.all([...['ground', 'buildings', 'streets'].map(n => loadPack(`./data/${p.id}/${n}.json`)), file('extras'), file('layout', MAKE !== 'layout'), MAKE ? null : loadOpen(p.id)]); mark('fetched');
    const gp = await eased(landSteps(openBays(gp0, sp, layout?.rows), open), breath); mark('lawns'); await breath(true);
    const land = p.ground = await eased(groundSteps(gp, g.T, g.scene, true), breath); mark('ground'); await breath(true);
    const city = p.city = buildBuildings(bp, sp, g.T, g.signs, g.scene, null, replaced(p.id), true); city.group.visible = false; while (!city.step(p.hurry ? 60 : 5)) await breath(true); mark('buildings');
    const S = p.streets = new Streets(sp, land, city.walls, gp); city.walls.length = 0; mark('streets'); await breath(true);
    await g.world.build(breath, p.id, S); mark('landmarks'); await breath(true);
    const P = p.props = new Props(sp, g.scene, g.T, S, g.world, extras, g.props, p.id); P.ponds = []; { const L = gp.lines('pondedge'); for (let i = 0; i < L.n; i++) { const q = L.of(i); for (let k = 0; k < q.length; k += 2) P.ponds.push([q[k], q[k + 1]]); } }
    openThings(P, open); await P.build(breath, layout); mark('things'); await breath(true);
    await g.ground.road.more({ ground: land, streets: S, props: P, gp, sp }, breath); mark('paint'); await breath(true);
    if (lean) { send(g.renderer, g.scene, g.camera, [land.group]); await breath(true); send(g.renderer, g.scene, g.camera, [city.group]); city.uploadTextures(g.renderer); } mark('sent'); await breath(true);
    // from here on it can be ridden
    const { e } = await eased(g.streets.extending(S, sp.head.join), breath); await eased(g.streets.tightening(), breath); mark('joined'); await breath(true);
    await eased(g.props.widen(P, e), breath); mark('props'); await breath(true); g.ground.road.widen({ gp, props: P }, e); mark('roads'); await breath(true); g.traffic.people.town(P.whole, gp.get('cross'), P.bare); await breath(); g.ui.widen(P.docks); await breath(); g.map(S, gp); mark('map'); await breath(true);
    g.ground.widen(land); g.cities.push(city); land.group.visible = city.group.visible = true; settleMore(land.group, [city.group]); g.real.widen(P.L.road_works || []); g.plaques()?.widen(P.L.plaque || [], extras?.plaque || [], p.id); await this.moor(p, gp);
    for (const r of g.scene.userData.roofs || []) g.horizon.queue.push({ kind: 'bits', ...r }); if (lean) g.scene.userData.roofs = null; cover(p.boxes); g.horizon.widen(); mark('open'); await breath(true);
    g.sky.widen([bp, g.bp], land.bounds, p.boxes, P.K.lamp, P.K.tree, S); mark('light');
    Ears.survey({ props: P, gp, bp, bounds: land.bounds, boxes: p.boxes }, () => breath(true), g.sound.world.map).catch(() => {});
  }
}
