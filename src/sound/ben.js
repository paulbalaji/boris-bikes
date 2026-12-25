// What the bells of Westminster play, and when. Only numbers: src/sound/ears.js plays them.
// The four quarter bells ring the Westminster quarters of 1793 (G sharp, F sharp, E, B), then Big Ben, a low E, strikes the hour.
const NOTE = { g: 1.26, f: 1.1225, e: 1, b: .7492 }, PHRASE = ['gfeb', 'egfb', 'efge', 'gefb', 'bfge'], QUARTER = [[1, 2, 3, 4], [0], [1, 2], [3, 4, 0]];
const STEP = .92, REST = .85, WAIT = 1.6, GAP = 4; // seconds: between notes, after a phrase, before the hour, between strokes of the hour
export const QUARTERS = 900e3;
/** The bells of one quarter. i: 0 the full hour, 1 to 3 the quarters; hour: strokes of Big Ben. Each is { at (seconds from the first note), rate, gain, big }. */
export function peal(i, hour = 0) {
  const L = []; let t = 0; for (const p of QUARTER[i]) { for (const c of PHRASE[p]) { L.push({ at: t, rate: NOTE[c], gain: .5, big: false }); t += STEP; } t += REST; }
  t += WAIT; for (let j = 0; j < hour; j++) L.push({ at: t + j * GAP, rate: .5, gain: .95, big: true }); return L;
}
/** The same for a real moment. mark: a full quarter of an hour, in ms; hour: what the clock says then, 0 to 23. The first stroke of Big Ben is the hour itself, as in life, so the quarters begin some 20 seconds before it. at: ms. */
export function strokes(mark, hour) { const i = Math.round(mark / QUARTERS) % 4, L = peal(i, i ? 0 : (hour + 11) % 12 + 1), from = i ? 0 : L.find(s => s.big).at; return L.map(s => ({ ...s, at: mark + Math.round((s.at - from) * 1e3) })); }
const WORD = ['Twelve', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven'];
/** "Nine o’clock" */
export const called = hour => hour === 0 ? 'Midnight' : hour === 12 ? 'Midday' : `${WORD[hour % 12]} o’clock`;
