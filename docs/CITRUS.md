# Citrus

A dockless e-bike. Choose it in the menu: Ride, Transport, Citrus e-bike. Until then nothing in the game is different. `?citrus` in the address starts on one, and `?joust` starts beside the joust.

## Rules

- £1 to unlock, 29p a minute. A Citrus minute is 20 seconds.
- `Shift` is the motor. It drains the battery. A flat bike does about 10 mph.
- `E` swaps for the bike beside you, or leaves yours where it stands and brings the bill.
- About one abandoned bike in ten is hacked: free, fast, never flat, and it clicks.
- No docks, so no races to a dock. Jobs, sights and bells work as usual.

## The joust

A hidden extra. At the south end of the big lawn in Finsbury, straight up Finsbury Street, two knights joust on hire bikes. It is only there for somebody on a Citrus, and is on the city map once found. It honours a real joust in London Fields, Hackney, in October 2026. The knights are invented.

Ride up slowly and press `E`. It is the best of three. Press `W` once to charge, then keep the tip on his shield with `A` and `D` or the mouse. Green when the lances meet means he goes down. The edge of the shield is nobody's point, and a miss may cost you yours. `Shift` is faster and wobblier, for those who want it. `E`, `Esc`, the map, the camera or holding `S` before the charge ends it and puts you back where you were.

## Where things are

| File | What |
|---|---|
| `src/citrus/rules.js` | Every price, speed, limit and joke. Change the game here |
| `src/citrus/index.js` | `start()` and `stop()`, and everything in between |
| `src/citrus/joust-rules.js` | The joust: numbers, judging and jokes |
| `src/citrus/joust.js` | The joust: the scene, the game and the rave |
| `src/models/citrus_bike.js` | The bike |
| `src/models/joust_knight.js`, `joust_lists.js` | A knight, and the barrier, signs and speakers |

`bike.ride(id)` in `src/bike.js` changes which bike is drawn. The rest steps in front of a few methods of the bike, the game and the display while a Citrus is ridden.

## Test it

```bash
node --test tools/citrus-test.mjs tools/joust-test.mjs   # the rules, in a second
node tools/citrus-play.mjs switch                        # bicycle, Citrus, fox and back
node tools/citrus-play.mjs citrus
node tools/citrus-play.mjs joust
```

## Not done

- Other riders in the shared London see an ordinary hire bike under you.
