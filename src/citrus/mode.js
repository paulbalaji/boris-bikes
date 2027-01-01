// Links that start on a Citrus: ?citrus, and ?joust, which starts beside the joust. Otherwise it is chosen in the menu, under Ride.
const q = globalThis.location?.search || '';
export const JOUST = /[?&]joust\b/.test(q);
export const CITRUS = JOUST || /[?&]citrus\b/.test(q);
