// The rules and the jokes. Plain numbers and strings: no three.js, no page, so tools/citrus-test.mjs can check them.

export const UNLOCK = 1;
export const PER_MINUTE = 0.29;
/** Seconds in a Citrus minute. See the terms and conditions. */
export const MINUTE = 20;

export const BOOST_DRAIN = 1.1; // per cent a second, with Shift held
export const IDLE_DRAIN = 0.12; // per cent a second, pedalling normally
export const TOP = { flat: 4.6, assist: 11, boost: 16.5, hacked: 19 }; // metres a second

/** What a ride costs. A minute started is a minute charged. */
export const fare = (seconds, hacked = false) => hacked ? 0 : round(UNLOCK + Math.max(1, Math.ceil(seconds / MINUTE)) * PER_MINUTE);

export const round = n => Math.round(n * 100) / 100;
export const money = n => `${n < 0 ? '−' : ''}£${Math.abs(n).toFixed(2)}`;
export const pick = (list, n) => list[Math.abs(Math.floor(n)) % list.length];
export const time = s => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')}`;

export function drain(battery, dt, { go, boost, hacked }) {
  if (hacked || !go) return battery;
  return Math.max(0, battery - (boost ? BOOST_DRAIN : IDLE_DRAIN) * dt);
}

export const topSpeed = ({ battery, boost, hacked }) => hacked ? TOP.hacked : battery <= 0 ? TOP.flat : boost ? TOP.boost : TOP.assist;

/** surface: 0 road, 1 pavement, 2 grass, 3 gravel. */
export function parking(surface, nearDock) {
  if (surface === 0) return { where: 'In the road', fine: 20, verdict: 'A bus has asked to speak to you.' };
  if (surface === 2 || surface === 3) return { where: 'In a park', fine: 10, verdict: 'A duck is now on hold to customer services.' };
  if (nearDock) return { where: 'Beside the Boris bikes', fine: 2, verdict: 'They have a dock. They have standards. They saw you.' };
  return { where: 'Across the pavement', fine: 0, verdict: 'Perfect. This is what the app calls a bay.' };
}
