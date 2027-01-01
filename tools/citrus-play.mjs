// Plays Citrus in headless Chrome and checks each rule in the real town. Needs a graphics card.
//   node tools/citrus-play.mjs citrus|joust|switch [low|medium|high]     pictures go to work/citrus/
import fs from 'node:fs'; import path from 'node:path'; import { open } from './chrome.mjs'; import { serve, ROOT } from './serve.mjs';
const mode = process.argv[2] || 'citrus', dir = path.join(ROOT, 'work/citrus'); fs.mkdirSync(dir, { recursive: true });
const s = await serve(process.env.SITE ? path.resolve(process.env.SITE) : undefined), b = await open('about:blank', { w: 1100, h: 690 }), p = b.p, bad = [];
// Low graphics: the rules are the same, and it leaves the computer some room
await b.c.addInitScript(q => { if (!localStorage.getItem('london-bike')) localStorage.setItem('london-bike', JSON.stringify({ quality: q })); }, process.argv[3] || 'low');
const check = async (name, f, arg) => { let r; try { r = await p.evaluate(f, arg); } catch (e) { r = { error: e.message.split('\n')[0] }; } const ok = r === true || r?.ok === true; if (!ok) bad.push(name); console.log(ok ? 'ok ' : 'BAD', name, r === true ? '' : JSON.stringify(r)); };
const shot = async n => { await p.waitForTimeout(700); await p.screenshot({ path: path.join(dir, `${mode}-${n}.png`) }); };
try {
  await p.goto(`http://127.0.0.1:${s.port}/index.html${mode === 'switch' ? '?ride' : '?citrus'}`);
  await p.waitForFunction(() => window.LDN || document.querySelector('.err'), null, { timeout: 80000 });
  await p.evaluate(() => { LDN.fly = null; LDN.ui.riding(true); LDN.ui.loadEl.remove(); LDN.go(51.5118, -.1318, 200); LDN.fly = null; LDN.step(2); });
  if (mode === 'switch') { // one page, all three ways to get about
    const until = f => p.waitForFunction(f, null, { timeout: 20000 }).then(() => true, () => false), note = (name, ok) => { if (!ok) bad.push(name); console.log(ok ? 'ok ' : 'BAD', name); };
    const pick = async t => { await p.keyboard.press('Escape'); await until(() => LDN.mode === 'pause'); await p.locator('.row', { hasText: 'Transport' }).getByRole('button', { name: t, exact: true }).click(); await p.waitForTimeout(300); await p.evaluate(() => { LDN.fly = null; }); };
    await p.evaluate(() => { window.C = LDN.citrus; window.wall = () => { const q = { x: 2735.2, z: -1494 }; return !!LDN.streets.bumpPosts(q, .3); }; window.lamps = () => { let n = 0; LDN.scene.traverse(o => { if (o.isLight) n++; }); return n; }; window.n0 = lamps(); window.trip0 = LDN.ui.tripEl.textContent; });
    await check('it starts as it always did', () => ({ ok: !C.on && LDN.bike.kind === 'boris_bike' && !C.parked.length && !wall() && trip0.startsWith('Hired') && !LDN.ui.labels.some(l => l.e.textContent === 'The joust'), trip0 }));
    await p.keyboard.press('Escape'); await until(() => LDN.mode === 'pause'); await shot('menu'); await p.keyboard.press('Escape');
    await pick('Citrus e-bike'); note('the menu puts you on a Citrus', await until(() => C.on));
    await check('bike, fare, bikes about, no docks, the joust is there', () => { LDN.step(1); const d = LDN.props.docks[0].slots[0].b; return { ok: LDN.bike.kind === 'citrus_bike' && LDN.ui.tripEl.textContent.includes('£1.29') && C.parked.length > 0 && !LDN.game.near(d.x, d.z) && wall() && lamps() === n0 && LDN.bike.both.filter(m => m.visible).length === 1 && LDN.bike.kinds.boris_bike.every(m => !m.visible), text: LDN.ui.tripEl.textContent, n: C.parked.length, lamps: lamps() }; }); await shot('citrus');
    await check('coming off: the fare runs on, and E is not ours', () => { const t = C.ride.t, f = LDN.bike.fwd(); if (!LDN.spill.ready) return 'not ready'; LDN.bike.v = 10; LDN.spill.start({ n: [-f[0], -f[1]], was: 10 }); LDN.step(1); const on = LDN.spill.on, S = LDN.spill; for (let i = 0; i < 100 && S.on === 'fall'; i++) LDN.step(.1); S.p.x = S.lie.x + .8; S.p.z = S.lie.z; LDN.step(.3); LDN.act('use'); for (let i = 0; i < 100 && S.on; i++) LDN.step(.1); LDN.fly = null; LDN.step(.3); return { ok: on === 'fall' && !S.on && !C.left && C.ride.t > t + 1, on }; });
    await check('left somewhere, nothing can throw you off it', () => { LDN.bike.v = 0; C.finish(); LDN.bike.crash = { v: 12, was: 12, n: [1, 0] }; LDN.step(.2); return !!C.left && !LDN.spill.on; });
    await pick('Bicycle'); await check('back to a bicycle, even from a bill, and nothing is left behind', () => { LDN.step(1); return { ok: !C.on && !C.left && LDN.bike.kind === 'boris_bike' && LDN.bike.m.visible && LDN.bike.hands.visible && !C.parked.length && !wall() && lamps() === n0 && LDN.ui.rec.classList.contains('off') && LDN.ui.tripEl.textContent.startsWith('Hired') && !LDN.ui.tripEl.style.cssText, trip: LDN.ui.tripEl.textContent, kind: LDN.bike.kind }; }); await shot('bicycle');
    await check('it still docks', () => { const d = LDN.props.docks[0], q = d.slots[0].b, g = LDN.streets.nearest(q.x, q.z, 80, 6); LDN.bike.place(g.x, g.z, 0); LDN.step(1); LDN.act('use'); LDN.step(3); return LDN.mode === 'docked'; });
    await p.keyboard.press('Escape'); await until(() => LDN.mode === 'pause'); await p.locator('.row', { hasText: 'Transport' }).getByRole('button', { name: 'Citrus e-bike' }).click(); note('and from a dock onto a Citrus', await until(() => C.on && LDN.mode === 'ride' && !LDN.game.docked));
    await check('it can still be painted afterwards', () => { LDN.fly = null; LDN.A.livery('red'); LDN.A.transport('bike'); LDN.fly = null; LDN.step(.5); return LDN.bike.livery === 'red' && LDN.bike.kind === 'boris_bike'; });
    await check('changing your mind at once leaves you on the last choice', async () => { LDN.A.transport('citrus'); LDN.A.transport('bike'); await new Promise(r => setTimeout(r, 1500)); LDN.A.transport('citrus'); await new Promise(r => setTimeout(r, 1500)); LDN.A.transport('bike'); LDN.A.transport('citrus'); await new Promise(r => setTimeout(r, 1500)); LDN.fly = null; LDN.step(.5); return { ok: C.on && LDN.bike.kind === 'citrus_bike' && LDN.bike.m.visible && LDN.bike.kinds.boris_bike.every(m => !m.visible), on: C.on, kind: LDN.bike.kind }; });
    await check('Citrus to fox', async () => { LDN.fox.saved.unlocked ||= 1; LDN.A.transport('fox'); LDN.fly = null; LDN.step(1); return { ok: LDN.fox.on && !C.on && !wall(), fox: LDN.fox.on, on: C.on }; });
    await check('and fox to Citrus', async () => { LDN.A.transport('citrus'); await new Promise(r => setTimeout(r, 1500)); LDN.fly = null; LDN.step(1); return { ok: !LDN.fox.on && C.on && LDN.bike.kind === 'citrus_bike' && !LDN.bike.afoot && LDN.ui.tripEl.textContent.includes('£'), fox: LDN.fox.on, on: C.on }; }); await shot('after-fox');
    await check('the fox offer taken with E ends the Citrus', async () => { const was = LDN.fox.offered; LDN.fox.offered = () => true; LDN.act('use'); LDN.fox.offered = was; LDN.fly = null; await new Promise(r => setTimeout(r, 300)); LDN.step(1); const d = LDN.props.docks[0].slots[0].b; return { ok: LDN.fox.on && !C.on && !wall() && !!LDN.game.near(d.x, d.z), fox: LDN.fox.on, on: C.on }; });
    await check('docked or fallen while it loads: no Citrus', async () => {
      const out = {}, B = LDN.bike, ride = B.ride, wait = ms => new Promise(r => setTimeout(r, ms));
      for (const how of ['dock', 'fall']) {
        LDN.A.transport('bike'); LDN.fly = null; await wait(300); LDN.step(.5); let go; const gate = new Promise(r => { go = r; });
        B.ride = (id, ready, still) => id === 'citrus_bike' ? gate.then(() => ride.call(B, id, ready, still)) : ride.call(B, id, ready, still);
        LDN.A.transport('citrus');
        if (how === 'dock') { const q = LDN.props.docks[0].slots[0].b, g = LDN.streets.nearest(q.x, q.z, 80, 6); B.place(g.x, g.z, 0); LDN.step(1); LDN.act('use'); LDN.step(1); } else { const f = B.fwd(); B.v = 10; LDN.spill.start({ n: [-f[0], -f[1]], was: 10 }); }
        const there = how === 'dock' ? LDN.mode === 'docked' : LDN.mode === 'ride' && !!LDN.spill.on; go(); await wait(800); B.ride = ride;
        out[how] = there && !C.on && B.kind === 'boris_bike' && (how === 'dock' ? LDN.mode === 'docked' : true);
        if (how === 'dock') { for (let i = 0; i < 100 && !LDN.game.docked?.in; i++) LDN.step(.1); LDN.A.hire(); LDN.fly = null; LDN.step(.5); } else LDN.spill.stop();
      }
      return { ok: out.dock && out.fall, ...out }; });
  } else if (mode === 'joust') {
    { // the address that starts there: the joust is built while the town is still settling
      const pg = p.url(); await p.goto(pg.replace('?citrus', '?joust')); await p.waitForFunction(() => window.LDN, null, { timeout: 80000 });
      const up = await p.waitForFunction(() => LDN.citrus.joust.root?.visible && LDN.ui.hintEl.textContent.includes('Joust'), null, { timeout: 25000 }).then(() => true, () => false); if (!up) bad.push('?joust starts there'); console.log(up ? 'ok ' : 'BAD', '?joust starts there, ready to press E');
      await p.goto(pg); await p.waitForFunction(() => window.LDN, null, { timeout: 80000 }); await p.evaluate(() => { LDN.fly = null; LDN.ui.riding(true); LDN.ui.loadEl.remove(); LDN.go(51.5118, -.1318, 200); LDN.fly = null; LDN.step(2); });
    }
    const still = async n => { await p.evaluate(() => new Promise(r => { LDN.hold(false); let i = 0; const f = () => ++i > 3 ? (LDN.hold(true), r()) : requestAnimationFrame(f); f(); })); await shot(n); }; // stays frozen: only LDN.step moves the game on
    await check('nothing is built until you are near', () => !LDN.citrus.joust.root && !LDN.citrus.joust.busy);
    await p.waitForFunction(() => LDN.traffic.people.crowd.material.visible, null, { timeout: 40000 });
    await p.evaluate(() => { LDN.bike.place(2734.5, -1412, 0); LDN.fly = null; LDN.step(.5); }); await p.waitForFunction(() => LDN.citrus.joust.root, null, { timeout: 40000 }); await still('sign');
    await check('you find it by riding up', () => { LDN.K.go = true; let far = LDN.citrus.joust.offer(); for (let i = 0; i < 300 && LDN.bike.pos.z > -1453; i++) LDN.step(.1); LDN.K.go = false; LDN.K.brake = true; for (let i = 0; i < 60 && LDN.bike.v > .1; i++) LDN.step(.05); LDN.K.brake = false; LDN.step(.3); return { ok: !far && !!LDN.citrus.joust.offer() && LDN.ui.h0.includes('Joust'), z: LDN.bike.pos.z, hint: LDN.ui.h0 }; });
    await still('approach');
    await p.evaluate(() => {
      const J = window.J = LDN.citrus.joust; window.state = () => { const b = LDN.bike; return { x: b.pos.x, z: b.pos.z, yaw: b.yaw, view: b.view, battery: LDN.citrus.ride.battery, shown: b.group ? b.group.visible : true, lamps: (() => { let n = 0; LDN.scene.traverse(o => { if (o.isLight) n++; }); return n; })() }; };
      window.same = (a, b) => Math.hypot(a.x - b.x, a.z - b.z) < .6 && Math.abs(a.yaw - b.yaw) < .05 && a.view === b.view && Math.abs(a.battery - b.battery) < 1.5 && a.shown === b.shown && a.lamps === b.lamps;
      // holds the lance `aim` metres to the side of his shield until the lances meet
      window.pass = (aim, to = 0) => { for (let i = 0; i < 200 && !['set', 'charge'].includes(J.on.phase); i++) LDN.step(.1); LDN.K.go = true; LDN.step(1 / 60, 1 / 60); for (let i = 0; i < 900 && J.on.phase === 'charge' && J.me.z - J.him.z > to; i++) { J.on.aim = aim; LDN.step(1 / 60, 1 / 60); } if (!to) LDN.K.go = false; };
      window.settle = () => { for (let i = 0; i < 200 && J.on && !['set', 'rave'].includes(J.on.phase); i++) LDN.step(.1); };
      window.near = () => { if (J.on) J.leave(); J.rave = 0; LDN.bike.place(2734.5, -1457, 0); LDN.fly = null; LDN.step(.4); };
    });
    await check('E enters, as a knight', () => { window.before = state(); LDN.act('use'); LDN.step(1); return { ok: !!J.on && J.on.phase === 'set' && J.mine.visible && Math.abs(LDN.bike.pos.x - J.me.x) < .01, phase: J.on?.phase }; });
    await still('set');
    await check('the lance tip is drawn where it is judged', () => { J.on.aim = 0; window.pass(0, 7); J.on.aim = 0; J.film(LDN.camera, 0); LDN.camera.updateMatrixWorld(true); J.mine.updateMatrixWorld(true); const V = J.mine.position.constructor, tip = J.mine.good.getWorldPosition(new V()).project(LDN.camera), him = new V(J.him.x + .34, 1.42, J.him.z + .27).project(LDN.camera); return { ok: Math.abs(tip.x - him.x) < .03 && Math.abs(tip.y - him.y) < .08, tip: [tip.x, tip.y], him: [him.x, him.y] }; });
    await still('charge');
    await check('a good aim wins', () => { J.dice = () => .6; window.pass(0); return { ok: J.on.phase === 'hit' && J.on.j.result === 'win', ...J.on.j }; });
    await still('hit');
    await p.evaluate(() => { for (let i = 0; i < 100 && J.on.phase === 'hit'; i++) LDN.step(1 / 60, 1 / 60); LDN.step(1); }); await still('fall'); await p.evaluate(() => LDN.step(1.2)); await still('down');
    await check('a bad aim loses', () => { settle(); const s = J.on.score.you; window.pass(.8); const j = J.on.j; settle(); return { ok: s === 1 && j.result === 'lose' && J.on.score.them === 1 && J.on.n === 2, ...j }; });
    await check('nobody touched is not a bout', () => { J.dice = () => 0; window.pass(.8); const r = J.on.j.result; settle(); return { ok: r === 'again' && J.on.n === 2 && J.on.score.you === 1 && J.on.score.them === 1, r }; });
    await check('best of three ends, with a rave', () => { J.dice = () => .6; const lamps = before.lamps; window.pass(0); settle(); LDN.step(2); return { ok: J.on.phase === 'rave' && J.rave > 0 && J.record.won === 1 && LDN.ui.saved.citrus.joust.won === 1 && state().lamps === lamps, record: J.record }; });
    await still('rave');
    await check('its colours leave the menu and the map alone', () => { const w = J.wash.style, r = {}; for (let i = 0; i < 100 && J.on; i++) LDN.step(.1); LDN.fly = null; LDN.ui.riding(true); J.rave = 20; LDN.step(.2); r.riding = w.display === ''; LDN.A.pause(); LDN.step(.2); r.menu = w.display === 'none'; LDN.A.resume(); LDN.step(.2); r.back = w.display === ''; LDN.A.map(); LDN.step(.2); r.map = w.display === 'none'; LDN.A.map(); LDN.fly = null; LDN.ui.riding(true); LDN.step(.2); return { ok: Object.values(r).every(Boolean), ...r }; });
    await check('then you are back on your bike and the rave runs out', () => { for (let i = 0; i < 100 && J.on; i++) LDN.step(.1); const now = state(), on = J.rave > 0; for (let i = 0; i < 300 && J.rave; i++) LDN.step(.1); return { ok: on && !J.on && same(before, now) && !J.rave && !J.beams.visible, before, now }; });
    await check('two misses lose it, without a rave', () => { near(); LDN.act('use'); J.dice = () => .6; for (let i = 0; i < 2; i++) { window.pass(.8); settle(); } return { ok: !J.on && !J.rave && J.record.lost === 1, record: J.record }; });
    await p.evaluate(() => LDN.hold(false));
    const during = () => { near(); window.before = state(); LDN.act('use'); window.pass(.2, 25); return !!J.on; }; await p.evaluate(f => { window.during = eval(f); }, `(${during})`);
    const until = f => p.waitForFunction(f, null, { timeout: 15000 }).then(() => true, () => false), note = (name, ok) => { if (!ok) bad.push(name); console.log(ok ? 'ok ' : 'BAD', name); };
    await check('E yields half-way and gives the ride back', () => { const on = during(); LDN.act('use'); LDN.K.go = false; const now = state(); LDN.step(.3); return { ok: on && !J.on && same(before, now), before, now }; });
    await p.evaluate(() => { during(); LDN.K.go = false; }); await p.keyboard.press('Escape'); note('Esc ends it and opens the menu', await until(() => !J.on && LDN.mode === 'pause')); await p.keyboard.press('Escape'); await until(() => LDN.mode === 'ride'); await check('and the ride is as it was', () => { LDN.step(.2); return { ok: same(before, state()) && LDN.mode === 'ride', before, now: state(), mode: LDN.mode }; });
    await p.evaluate(() => { during(); LDN.K.go = false; }); await p.keyboard.press('KeyM'); note('M ends it and opens the map', await until(() => !J.on && LDN.mode === 'aloft'));
    await check('the map has it, and puts you in front of it', () => { LDN.go(51.5118, -.1318, 200); LDN.fly = null; LDN.step(1); const l = LDN.ui.labels.find(l => l.e.textContent === 'The joust'); LDN.A.map(); LDN.step(2); l.e.click(); LDN.fly = null; LDN.step(1); return { ok: LDN.mode === 'ride' && Math.hypot(LDN.bike.pos.x - 2735, LDN.bike.pos.z + 1456) < 3, at: [LDN.bike.pos.x, LDN.bike.pos.z] }; });
    await check('a jump by the map leaves it all behind', () => { LDN.step(2); LDN.go(51.5118, -.1318, 200); LDN.fly = null; LDN.step(1); return { ok: !J.on && !J.root.visible && Math.hypot(LDN.bike.pos.x - 2735, LDN.bike.pos.z + 1494) > 1000 && LDN.mode === 'ride', fov: LDN.camera.fov }; });
    await check('holding S rides off', () => { near(); LDN.act('use'); for (let i = 0; i < 20 && J.on.phase !== 'set'; i++) LDN.step(.1); LDN.K.brake = true; LDN.step(1); LDN.K.brake = false; return !J.on; });
    await check('the fare runs on meanwhile', () => { const c = LDN.citrus; near(); LDN.act('use'); const t = c.ride.t; LDN.step(4); const dt = c.ride.t - t; J.leave(); LDN.step(1); return { ok: dt > 3.5, dt }; });
    await check('it can be won with the keys alone', () => { let won = 0; const N = 6; J.dice = Math.random; for (let g = 0; g < N; g++) { near(); LDN.act('use'); for (let k = 0; k < 9000 && J.on && J.on.phase !== 'rave'; k++) { const m = J.on; LDN.K.go = m.phase === 'set' || m.phase === 'charge'; if (k % 10 === 0) { LDN.K.left = m.phase === 'charge' && m.aim > .12; LDN.K.right = m.phase === 'charge' && m.aim < -.12; } LDN.step(1 / 60, 1 / 60); } if (J.rave) won++; } LDN.K.go = LDN.K.left = LDN.K.right = false; return { ok: won > 0, won, of: N }; });
  } else {
    await check('abandoned bikes are about', () => ({ ok: LDN.citrus.parked.length > 3, n: LDN.citrus.parked.length }));
    await check('the menu says what is different', () => { const u = LDN.ui; u.open('about'); const paint = [...u.panel.querySelectorAll('nav button')].some(b => b.textContent === 'Bike'); u.open('keys'); const dock = u.panel.textContent.includes('Dock, hire again'); u.open('ride'); return { ok: !paint && !dock && u.panel.textContent.includes('bikes abandoned'), paint, dock }; });
    await shot('menu'); await p.evaluate(() => LDN.ui.close());
    await shot('street');
    await check('boost is faster and drains', () => { const c = LDN.citrus, b0 = c.ride.battery; LDN.A.traffic(0); LDN.K.go = LDN.K.sprint = true; let v = 0; for (let i = 0; i < 40; i++) { LDN.step(.1); v = Math.max(v, LDN.bike.v); } LDN.K.go = LDN.K.sprint = false; return { ok: v > 12 && c.ride.battery < b0 - 2, v, used: b0 - c.ride.battery }; });
    await check('a flat battery is slow', () => { const c = LDN.citrus; c.ride.battery = 0; LDN.go(51.5118, -.1318, 200); LDN.fly = null; LDN.K.go = LDN.K.sprint = true; LDN.step(6); const v = LDN.bike.v; LDN.K.go = LDN.K.sprint = false; LDN.A.traffic(1); return { ok: v <= 4.7 && v > 3, v }; });
    await check('E leaves the bike and brings the bill', () => { LDN.bike.v = 0; LDN.citrus.nearest = () => null; LDN.step(.6); LDN.act('use'); delete LDN.citrus.nearest; LDN.step(.5); return { ok: !!LDN.citrus.left && !LDN.ui.rec.classList.contains('off'), text: LDN.ui.rec.textContent }; });
    await shot('receipt');
    await check('the bill makes way for the map, the camera and the menu, and comes back', () => { const u = LDN.ui, up = () => !u.rec.classList.contains('off'), r = {}; LDN.fly = null; LDN.A.map(); LDN.step(.2); r.map = LDN.mode === 'aloft' && !up(); LDN.A.map(); LDN.step(3); r.afterMap = up(); dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyP' })); LDN.step(.2); r.camera = LDN.mode === 'photo' && !up(); dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyP' })); LDN.step(.2); r.afterCamera = up(); LDN.A.pause(); r.menu = !up(); LDN.A.resume(); LDN.step(.2); r.afterMenu = up(); return { ok: Object.values(r).every(Boolean) && !!LDN.citrus.left, ...r }; });
    await check('E unlocks the next one', () => { const c = LDN.citrus, want = c.nearest(400, c.left.b); LDN.act('use'); LDN.step(.5); return { ok: !!want && !c.left && !c.parked.includes(want) && LDN.ui.rec.classList.contains('off'), battery: LDN.citrus.ride.battery }; });
    await check('the map gets you away from a left bike', () => { const c = LDN.citrus; c.finish(); LDN.step(3); const held = !!c.left; LDN.go(51.5118, -.1318, 200); LDN.fly = null; LDN.step(.5); return { ok: held && !c.left, held }; });
    await check('E beside another bike swaps', () => { const c = LDN.citrus, q = LDN.bike.pos, n = c.parked.length; const b = c.drop(q.x + 1, q.z, 0, { battery: 99, hacked: true }); LDN.bike.v = 0; LDN.step(.1); LDN.act('use'); return { ok: c.ride.hacked && c.ride.battery === 99 && c.parked.length === n + 1, n: c.parked.length - n }; });
  }
} catch (e) { bad.push(e.message.split('\n')[0]); }
const errors = [...new Set(b.errors)]; if (errors.length) console.log('PAGE', errors.slice(0, 6)); console.log(bad.length ? 'BAD ' + bad.join('; ') : 'all good');
await Promise.race([b.close(), new Promise(r => setTimeout(r, 3000))]); s.close(); process.exit(bad.length ? 1 : 0);
