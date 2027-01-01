// The e-bike joust: numbers, judging and jokes. No three.js and no page, so tools/joust-test.mjs can check them.
// It honours two men in armour who jousted on hire bikes in London Fields in October 2026. The knights here are invented.
import { pick } from './rules.js';

/** The lists, in metres: how far each knight starts from the middle, how far from the barrier they ride, and how far a lance reaches. */
export const TILT = { half: 28, lane: .78, reach: 2.45 };
/** Half the width of the shield, and how far past its edge a lance still glances off something. */
export const SHIELD = .27, GLANCE = .44;
export const WINS = 2; // best of three
export const LIMIT = 8; // miles an hour, on the sign

/** Metres a second and metres a second squared, on grass, in chain mail. */
export const PACE = { ride: 6.4, boost: 9.6, pull: 2.5, boostPull: 3.6 };
export const pace = (v, { go, boost }, dt) => {
  const top = go ? boost ? PACE.boost : PACE.ride : 0;
  return v < top ? Math.min(top, v + (boost ? PACE.boostPull : PACE.pull) * dt) : Math.max(top, v - 3 * dt);
};

/** Each bout is a little harder: the lance wanders more, he comes faster, and he misses less when you do. */
export const BOUTS = [
  { wander: .2, rival: .36, miss: .5, speed: 5 },
  { wander: .27, rival: .46, miss: .35, speed: 5.4 },
  { wander: .34, rival: .56, miss: .2, speed: 5.8 },
];
export const bout = n => BOUTS[Math.min(Math.max(0, n), BOUTS.length - 1)];

/** Where the lance tip begins, metres to the side of the middle of his shield. Never on it. */
export const start = luck => (luck < .5 ? -1 : 1) * (.36 + .2 * ((luck * 2) % 1));
export const HAND = .72; // metres a second you can move the tip
/** How fast the tip wanders by itself. Speed makes it worse, and left alone it falls further away. */
export function drift(t, v, n, luck = 0) {
  const s = luck * 40, away = luck < .5 ? -.3 : .3, k = bout(n).wander * (.45 + .95 * (v / PACE.boost) ** 1.6);
  return k * (Math.sin(t * 1.9 + s) + .7 * Math.sin(t * 3.1 + s * 2.3) + away);
}
export const move = (aim, hand, t, v, n, luck, dt) => Math.max(-.95, Math.min(.95, aim + (hand * HAND + drift(t, v, n, luck)) * dt));

/** How good the aim was, 0 to 1. aim: metres from the middle of the shield. */
export function touch(aim) {
  const a = Math.abs(aim);
  if (a <= .07) return 1;
  if (a <= SHIELD) return 1 - (a - .07) / (SHIELD - .07) * .42;
  return a < GLANCE ? .4 * (1 - (a - SHIELD) / (GLANCE - SHIELD)) : 0;
}
export const part = aim => { const a = Math.abs(aim); return a <= .07 ? 'heart' : a <= SHIELD ? 'shield' : a < GLANCE ? 'glance' : 'miss'; };
export const force = (aim, v) => touch(aim) * (.4 + .6 * Math.min(1, v / PACE.boost));
/** What he does to you. luck: 0 to 1. */
export const blow = (n, luck) => { const b = bout(n); return luck < b.miss ? 0 : b.rival + .1 * ((luck - b.miss) / (1 - b.miss) - .5); };

/** Who is on the grass: 'win', 'lose', or 'again' when nobody is. One rule for the player: on the shield, where the tip is green, he goes down. Off it, nobody does, unless you miss altogether and he does not. */
export function judge({ aim, v, n = 0, luck = .5 }) {
  const you = force(aim, v), hit = part(aim), his = blow(n, luck), won = hit === 'heart' || hit === 'shield';
  const them = won ? Math.min(his, you * .8) : hit === 'glance' ? Math.min(his, .15) : his;
  const result = won ? 'win' : hit === 'miss' && them > 0 ? 'lose' : 'again';
  return { you, them, hit, result };
}
/** The state of the match after one more pass. */
export const after = (score, result) => {
  const s = { you: score.you + (result === 'win'), them: score.them + (result === 'lose') };
  return { ...s, over: s.you >= WINS ? 'won' : s.them >= WINS ? 'lost' : null };
};

export const pickOne = pick;
export const mph = v => Math.round(v * 2.23694);
const per = n => `${Math.round(n * 100)}%`;

// ---- words

export const OFFER = 'Joust the Red Knight';
export const SPEED = v => mph(v) > LIMIT ? `${mph(v)} mph in an ${LIMIT} mph zone` : `${mph(v)} mph. Within the limit, for once`;

const TITLES = { heart: 'Dead centre', shield: 'A hit', glance: 'A glancing blow', miss: 'You missed' };
const HIT = [
  'Balsa everywhere. The Red Knight lies down on the grass and says it is fine.',
  'He left the bike slowly, like a man getting out of a bath.',
  'A clean strike with a stick of foam. Somewhere, a museum is proud of you.',
  'He is down. He has asked if anyone filmed it. Everyone filmed it.',
];
const FALL = [
  'You are on the grass. The grass is nice. Your bike is still charging you.',
  'You topple gently into Finsbury. A child claps.',
  'Unhorsed, or whatever the word is for 35 kilos of battery.',
  'Down you go. The squire says you had good form until the joust.',
];
const MISSED = [
  'You ran a lance through a perfectly good piece of air.',
  'You were aiming at Hackney.',
  'Your lance went one way and history went the other.',
];
const AGAIN = [
  'Two knights, two lances, no contact. It is mostly commuting.',
  'You passed each other at speed and both said sorry.',
  'Nobody hit anybody. The crowd is calling it a very British joust.',
];
/** What the toast says after a pass. */
export function report(j, v, n) {
  const note = j.result === 'again' ? 'Same again' : `Your blow ${per(j.you)}, his ${per(j.them)}. ${SPEED(v)}.`;
  if (j.result === 'win') return { title: `${TITLES[j.hit]}. He is down`, text: pick(HIT, n), note };
  if (j.result === 'lose') return { title: 'You missed. He did not', text: pick(n % 2 ? MISSED : FALL, n), note };
  return j.hit === 'glance' ? { title: 'So close', text: 'It slid off the edge of his shield. He has thanked you for your interest.', note } : { title: 'Nothing', text: pick(AGAIN, n), note };
}

export const ENTER = [
  'The Green Knight has a dentist’s appointment. His lance is now your lance.',
  'The Green Knight has been told by his physio to stop. You look about his size.',
  'The Green Knight has gone to the pub. He says you will do.',
];
export const HERALD = ['First bout. Good people of wherever this is now.', 'Second bout. He has asked to be called Sir.', 'Third bout. This is officially an event and needs a licence.'];
export const CALL = '<kbd>W</kbd> to charge, then <kbd>A</kbd> <kbd>D</kbd> or the mouse to aim';
export const AIM = '<kbd>A</kbd> <kbd>D</kbd> Keep the tip green';

/** Said while you wait at the end of the lists and do not go. */
export const WAITING = [
  'The meter is still running. Chivalry is 29p a minute.',
  'A community support officer asks what this is. The jester says “culture”.',
  'The officer radios it in. The radio laughs.',
  'It says 8 mph on the sign. Everyone has seen the sign.',
];
const OFFICERS = [
  'Both officers looked concerned, then got their phones out.',
  '“Is it organised?” “No.” “Is anyone in charge?” “The jester.” They wrote down “jester”.',
  'They have radioed it in as two males, one lance each, going well.',
];
export const officers = n => ({ title: 'Community support', text: pick(OFFICERS, n), note: '' });
export const APP = { title: 'A message from Citrus', text: 'We love your passion! Our bikes are not for jousting. A lance is a second passenger.', note: 'See section 14, Lances' };

export const WON = [
  { title: 'You have won the joust', text: 'The prize is a cape, a lemon and the respect of a jester. Now there is a rave.', note: 'Nobody knows who brought the speakers' },
  { title: 'Victory', text: 'You are champion of a field that is not London Fields. The music was already set up.', note: 'It finishes when the battery does' },
];
export const LOST = [
  { title: 'You have lost the joust', text: 'The Red Knight has given you a hug. It was like being hugged by a cutlery drawer.', note: 'He says best of five' },
  { title: 'Defeat', text: 'Bards will sing of this, but quietly, and not in Zone 1.', note: 'The lists are open if you want another go' },
];
export const tally = r => r.won + r.lost > 1 ? `Jousts so far: ${r.won} won, ${r.lost} lost` : '';
export const LEFT = { title: 'You yield', text: 'The herald writes “had somewhere to be”.', note: 'The fare carries on regardless' };

/** The board, top right, while you joust. */
export const board = ({ n, score, fare }) => `Bout ${n + 1}\nYou ${score.you}, Red Knight ${score.them}\n${fare} and counting`;
