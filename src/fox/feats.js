// What a fox can be proud of. `got` reads the fox's own saved progress (src/fox/fox.js) and never the rider's.
export const FEATS = [
  { id: 'modernity', name: 'Reject Modernity', why: 'Unlock Fox Mode', got: s => s.unlocked },
  { id: 'emissions', name: 'Zero Emissions', why: 'Travel 1 km on foot', of: 1000, n: s => s.metres, unit: 'm' },
  { id: 'binfluencer', name: 'Certified Binfluencer', why: 'Scavenge 10 bins', of: 10, n: s => s.bins },
  { id: 'fantastic', name: 'Fantastic Mr. Fox', why: 'Collect 50 chicken bones', of: 50, n: s => s.bones.length + s.scraps },
  { id: 'lastmile', name: 'Last Mile Disruption', why: 'Intercept 10 deliveries', of: 10, n: s => s.intercepted },
  { id: 'moon', name: 'Screaming at the Moon', why: 'Scream 100 times', of: 100, n: s => s.screams },
  { id: 'apex', name: 'Apex Commuter', why: 'Overtake a cyclist', got: s => s.overtaken > 0 },
  { id: 'tfl', name: 'Unbothered by TfL', why: 'Visit every docking station', of: (s, all) => all.docks, n: s => s.docks.length },
];
const target = (f, s, all) => typeof f.of === 'function' ? f.of(s, all) : f.of;
/** all: { docks }, how many there are to visit. */
export const done = (f, s, all) => f.got ? !!f.got(s) : f.n(s) >= target(f, s, all);
/** How far along, for the menu: '340 of 1000 m'. */
export const progress = (f, s, all) => f.got ? '' : `${Math.min(Math.floor(f.n(s)), target(f, s, all))} of ${target(f, s, all)}${f.unit ? ' ' + f.unit : ''}`;
/** What is in a bin, for a throw of the dice 0..1. */
export const rummage = r => r < .3 ? 'bone' : r < .65 ? 'food' : 'nothing';
export const FOUND = {
  bone: [['A chicken bone', 'Lightly used.'], ['A chicken bone', 'Somebody left the best part.']],
  food: [['Half a kebab', 'Within its use-by date, by your standards.'], ['Cold chips', 'Salt, vinegar and patience.'], ['Most of a sandwich', 'Meal deal, unclaimed.'], ['A pizza crust', 'They never finish the crust.']],
  nothing: [['Nothing', 'Coffee cups and disappointment.'], ['Nothing', 'Somebody has been here before you. Possibly you.'], ['Nothing', 'It was recycling.']],
};
