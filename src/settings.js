// Menu, Ride, Settings: the rider's devices, the figures on screen, the ride as a file, and what each button does.
import { ACTIONS, SETS } from './buttons.js'; import { far, long } from './sign.js';
const el = (t, c, text, p) => { const e = document.createElement(t); if (c) e.className = c; if (text) e.textContent = text; p.append(e); return e; };
export function settings(q, ui) {
  const s = ui.saved, D = ui.A.devices, R = ui.A.record, back = el('button', 'back', 'Back', q); back.onclick = () => ui.open('ride');
  const button = (text, p, go) => { const b = el('button', '', text, p); b.onclick = go; return b; }, row = name => { const d = el('div', 'row', '', q); el('span', '', name, d); return d; };
  const choice = (name, key, L) => { const d = row(name); for (const [v, t] of L) button(t, d, () => { s[key] = v; ui.save(); ui.again(); }).setAttribute('aria-pressed', s[key] === v); return d; };

  el('h3', '', 'Devices', q); const u = el('ul', 'devs', '', q); for (const d of D.list) { const li = el('li', '', '', u), t = el('div', '', '', li); el('b', '', d.name, t); el('span', '', D.about(d), t); button('Remove', li, () => D.remove(d)).setAttribute('aria-label', 'Remove ' + d.name); }
  const a = el('div', 'row', '', q); button(D.adding ? 'Connecting' : 'Add a device', a, () => D.add()).disabled = D.adding; el('small', '', D.note || (D.any ? 'One at a time. Two Zwift Play controllers are two devices.' : 'Smart trainer or bike, power meter, heart rate strap or Zwift Play'), a);

  el('h3', '', 'On screen', q); el('small', '', 'Shown while a device is connected', choice('Data overlay', 'overlay', [[true, 'On'], [false, 'Off']]));

  el('h3', '', 'Your ride', q); const file = (name, P) => { const d = row(name); button('Export .fit', d, () => R.download(P)).disabled = P.length < 2; return d; }, sum = P => `${far(P.at(-1)[3])} miles, ${long(P.length)}`;
  { const d = file('This ride', R.points); if (R.points.length > 1) button('Finish', d, () => { R.finish(); ui.again(); }); el('small', '', R.points.length > 1 ? sum(R.points) : 'Recorded once you pedal on a trainer or with a power meter', d); } if (R.last.length > 1) el('small', '', `${new Date(R.last[0][0] * 1000).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}, ${sum(R.last)}`, file('Last ride', R.last));

  for (const S of SETS) if (D.has(S.gives)) {
    el('h3', '', S.title, q); el('p', '', `Press a button to find its line. Steering, looking and braking last as long as you hold it. ${S.about}`, q); const t = el('table', 'buttons', '', q), top = el('tr', '', '', t); for (const n of ['Button', 'Press', 'Long press']) el('th', '', n, top);
    for (const [b, name] of S.buttons) { const r = el('tr', '', '', t); el('th', '', name, r); r.dataset.button = b; const L = ['press', 'long press'].map((when, i) => { const c = el('select', '', '', el('td', '', '', r)); for (const [k, a] of Object.entries(ACTIONS)) el('option', '', a.name, c).value = k; c.setAttribute('aria-label', `${name}, ${when}`); c.value = D.buttons.does(b)[i]; c.onchange = () => { s.buttons[b] = L.map(q => q.value); ui.save(); c.blur(); }; return c; }); }
    button('Reset', el('div', 'row', '', q), () => { for (const [b] of S.buttons) delete s.buttons[b]; ui.save(); ui.again(); });
  }
}
