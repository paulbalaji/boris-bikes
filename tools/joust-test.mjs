// Checks the joust without a browser: node --test tools/joust-test.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
import * as J from '../src/citrus/joust-rules.js';

/** One pass down the lists. hand(aim, t) answers -1..1, as the keys would. */
function pass({ n, luck, boost, hand, dt = 1 / 60 }) {
  let v = 0, him = 0, gap = J.TILT.half * 2, aim = J.start(luck), t = 0;
  while (gap > J.TILT.reach) { v = J.pace(v, { go: true, boost }, dt); him = Math.min(J.bout(n).speed, him + 2 * dt); gap -= (v + him) * dt; aim = J.move(aim, hand(aim, t), t, v, n, luck, dt); t += dt; }
  return { ...J.judge({ aim, v, n, luck: (luck * 7.77) % 1 }), aim, v, t };
}
/** Somebody who sees the lance a third of a second late and holds a key down until it looks right. */
function person(late = .33, dead = .14) { const seen = []; return (aim, t) => { seen.push([t, aim]); while (seen.length > 1 && seen[1][0] <= t - late) seen.shift(); const a = seen[0][1]; return a > dead ? -1 : a < -dead ? 1 : 0; }; }
const share = (n, boost, who, N = 400) => { let w = 0; for (let i = 0; i < N; i++) w += pass({ n, luck: (i + .5) / N, boost, hand: who() }).result === 'win'; return w / N; };

test('the aim is judged from the middle of the shield outwards', () => {
  assert.equal(J.touch(0), 1); assert.equal(J.touch(.9), 0); assert.ok(J.touch(.1) > J.touch(.2)); assert.ok(J.touch(.2) > J.touch(.35)); assert.equal(J.touch(-.2), J.touch(.2));
  assert.deepEqual([0, .2, .35, .6].map(J.part), ['heart', 'shield', 'glance', 'miss']);
});
test('green wins, whatever he does; an edge is nobody; a miss may cost you', () => {
  for (const n of [0, 1, 2]) for (const luck of [0, .3, .6, .999]) for (const v of [3, J.PACE.ride, J.PACE.boost]) { for (const aim of [0, .2, -J.SHIELD]) { const j = J.judge({ aim, v, n, luck }); assert.equal(j.result, 'win'); assert.ok(j.you > j.them); } assert.equal(J.judge({ aim: .35, v, n, luck }).result, 'again'); }
  assert.equal(J.judge({ aim: .8, v: 9, n: 0, luck: .9 }).result, 'lose'); assert.equal(J.judge({ aim: .8, v: 9, n: 0, luck: 0 }).result, 'again');
});
test('speed adds force, and also wander', () => {
  assert.ok(J.force(.1, 9) > J.force(.1, 5)); const far = v => { let m = 0; for (let t = 0; t < 9; t += .05) m = Math.max(m, Math.abs(J.drift(t, v, 0))); return m; }; assert.ok(far(9.6) > far(6.4) * 1.3);
});
test('each bout is harder', () => { for (const k of ['wander', 'rival', 'speed']) assert.ok(J.BOUTS[0][k] < J.BOUTS[1][k] && J.BOUTS[1][k] < J.BOUTS[2][k]); assert.ok(J.BOUTS[0].miss > J.BOUTS[2].miss); });
test('best of three ends at two', () => {
  let s = J.after({ you: 0, them: 0 }, 'win'); assert.equal(s.over, null); s = J.after(s, 'again'); assert.equal(s.over, null); s = J.after(s, 'lose'); assert.equal(s.over, null); assert.equal(J.after(s, 'win').over, 'won'); assert.equal(J.after(s, 'lose').over, 'lost');
});
test('almost anybody can win, but not by doing nothing', () => {
  const idle = [0, 1, 2].map(n => share(n, false, () => () => 0)), slow = [0, 1, 2].map(n => share(n, false, () => person(.5, .2))), easy = [0, 1, 2].map(n => share(n, false, person)), fast = [0, 1, 2].map(n => share(n, true, person));
  console.log('share of passes won: no hands', idle, 'slow to react', slow, 'W', easy, 'W and Shift', fast);
  for (const p of idle) assert.ok(p < .35); assert.ok(easy[0] > .9 && easy[2] > .75); assert.ok(slow[0] > .75 && slow[2] > .5); assert.ok(easy[2] <= easy[0]);
});
test('a pass is long enough to aim in and short enough to repeat', () => { for (const boost of [false, true]) { const { t } = pass({ n: 0, luck: .3, boost, hand: () => 0 }); assert.ok(t > 3.5 && t < 8, String(t)); } });
test('every line can be reached with any number', () => {
  for (const n of [0, 1, 2.5, 7, 991]) { for (const L of [J.ENTER, J.HERALD, J.WAITING, J.WON, J.LOST]) assert.ok(L[Math.floor(n) % L.length]); assert.ok(J.officers(n).text); for (const aim of [0, .2, .35, .9]) for (const luck of [0, .5, .99]) { const r = J.report(J.judge({ aim, v: 7, n: 1, luck }), 7, n); assert.ok(r.title && r.text && r.note); assert.ok(!/undefined|NaN/.test(Object.values(r).join())); } }
  assert.match(J.SPEED(8), /18 mph in an 8 mph zone/); assert.match(J.SPEED(3), /Within the limit/);
});
