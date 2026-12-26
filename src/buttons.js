// The buttons on a smart bike and on Zwift controllers: what a press and a long press do. The rider can change it in the menu, under Settings.
export const ACTIONS = { // held: acts for as long as the button is held; the others act once
  none: { name: 'Nothing' }, left: { name: 'Steer left', held: true }, right: { name: 'Steer right', held: true }, brake: { name: 'Brake', held: true },
  up: { name: 'Look up', held: true }, down: { name: 'Look down', held: true }, back: { name: 'Look behind', held: true }, skid: { name: 'Skid', held: true },
  hop: { name: 'Hop' }, bell: { name: 'Bell' }, sorry: { name: 'Say sorry' }, view: { name: 'Change view' }, use: { name: 'Dock or hire' }, map: { name: 'City map' }, recover: { name: 'Back to the street' }, time: { name: 'Next time of day' },
};
/** Every button that can be changed: [its id in Devices, name, press, long press]. The Kickr's gear levers are left out: they change the bike's own gears. */
export const SETS = [
  { gives: 'keys', title: 'Buttons of the bike', about: 'The levers always brake.', buttons: [[1, 'Top left, front', 'hop', 'use'], [2, 'Top left, rear', 'bell', 'view'], [8, 'Top right, front', 'up', 'none'], [7, 'Top right, rear', 'down', 'none'], [5, 'Inner left', 'left', 'none'], [11, 'Inner right', 'right', 'none']] },
  { gives: 'pad', title: 'Zwift controllers', about: 'The paddles steer when pushed outwards and brake when pulled inwards.', buttons: [['L.up', 'Left, up', 'up', 'none'], ['L.down', 'Left, down', 'down', 'none'], ['L.left', 'Left, left', 'left', 'none'], ['L.right', 'Left, right', 'right', 'none'], ['L.side', 'Left, side', 'bell', 'none'], ['R.Y', 'Right, Y', 'view', 'none'], ['R.Z', 'Right, Z', 'bell', 'none'], ['R.A', 'Right, A', 'hop', 'use'], ['R.B', 'Right, B', 'map', 'none'], ['R.side', 'Right, side', 'hop', 'none']] },
];
const USUAL = Object.fromEntries(SETS.flatMap(s => s.buttons.map(([b, , ...does]) => [b, does]))), LEVERS = { 0: ['brake', 'none'], 6: ['brake', 'none'] }, LONG = 600; // the levers always brake; ms

export class Buttons {
  /** hold(action, on) and tap(action) play the game; chosen() gives the rider's own choices, { id: [press, long press] }; shown(id, on) lights a button up. */
  constructor({ hold, tap, chosen, shown }) { Object.assign(this, { hold, tap, chosen, shown }); this.down = new Map(); }
  does(b) { if (LEVERS[b]) return LEVERS[b]; const own = this.chosen()[b]; return [0, 1].map(i => Object.hasOwn(ACTIONS, own?.[i]) ? own[i] : USUAL[b]?.[i] ?? 'none'); }
  doing(action) { return [...this.down.values()].some(q => q.act === action); }
  /** One button goes down or up. Without a long press it acts at once; otherwise a single action waits for the release, to tell the two apart. */
  set(b, on) {
    const was = this.down.get(b); if (on === !!was) return; this.shown(b, on);
    if (!on) { clearTimeout(was.wait); this.down.delete(b); this.stop(was); if (was.late) this.tap(was.late); return; }
    const [short, long] = this.does(b), q = { act: null, late: null }; this.down.set(b, q);
    if (ACTIONS[short].held) this.start(q, short); else if (long === 'none') { if (short !== 'none') this.tap(short); } else if (short !== 'none') q.late = short;
    if (long !== 'none') q.wait = setTimeout(() => { q.late = null; this.stop(q); if (ACTIONS[long].held) this.start(q, long); else this.tap(long); }, LONG);
  }
  start(q, action) { q.act = action; this.hold(action, true); }
  stop(q) { const a = q.act; q.act = null; if (a && !this.doing(a)) this.hold(a, false); }
  /** Its device is gone: lets go, without acting. */
  drop(b) { const q = this.down.get(b); if (q) { q.late = null; this.set(b, false); } }
}
