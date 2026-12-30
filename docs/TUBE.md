# The Tube

Ride up to a station, press `E`, choose where to go, and come up there on a fresh hire bike. All 53 stations inside the game's London are open, East London's included, on 11 lines. A ride takes 15 to 30 seconds for each train.

**How to try it.** `npm run dev`, press `M` and click a ring with a white middle, or look for a blue sign with a train on it. Slow down beside it and press `E` (on a phone, tap the words). Click a station on the map or type its name, then `Enter`. On the train, `E` skips to the next stop you need, `M` brings you back up with the map open, `Esc` is the menu.

At Oxford Circus, Green Park, Victoria, Pimlico and Vauxhall the same window also offers **Walk down to the real trains**: that is the live Victoria line, where you go on foot and wait for a train that is really running. See [UNDERGROUND.md](UNDERGROUND.md).

## Files

| File | What it does |
|---|---|
| `src/tube/metro.js` | The street side: which station is near, the signs, the journey step by step, where you come up |
| `src/tube/net.js`, `net-data.js` | The network, and the best way between two stations |
| `src/tube/picker.js` | The window with the map, the search and the list |
| `src/tube/ride.js` | The train: two platforms, a tunnel as long as it has to be, and the ride between them |
| `tools/tube/net.mjs` | Makes `net-data.js`. With `fetch` it asks TfL again first |

`src/below.js` holds all this and is what `main.js` talks to. The carriage, platforms, passengers and sounds are those of the live Victoria line. They are fetched when the window opens, not before.

## What happens when

| | |
|---|---|
| You ride past fast | You are asked within 16 m of a way in, below 6 m/s |
| A dock is near as well | The dock comes first, unless you stand within 6 m of the way down and it is the nearer. `E` always does what the screen says |
| A job, race or tour is on | No Tube until it is over |
| You are a fox or a pigeon, or off the bike | Not offered |
| You close the window, or the train cannot be loaded | Same bike, same place. The hire clock stood still |
| You arrive | You left your bike behind, so a new hire begins |
| The menu, on the train | The train stops until you come back |
| The map, a job or Fox Mode from the menu, on the train | The ride ends, and you are back where you got on |
| East London is not loaded yet | It loads during the ride. The train waits at a red signal until it is there. If it does not come, you are told and are back where you got on |
| Shared London | The others do not see you until you come up. The connection stays open |

You come up in the left-hand lane, with the station on your left where the street allows it, clear of walls, posts and stairs and with room ahead. If the station's own entrances on the map are out of reach of the road, or there are none, one of our blue signs stands at the nearest kerb and is the way in.

## What is real

| | Source | Trust |
|---|---|---|
| Stations, where they are, lines, order of stops | TfL Open Data, 30 December 2026 | Real |
| Entrances | OpenStreetMap | Real where the map has them. The blue signs are ours |
| Which way to go | Worked out: a change counts as 3.5 stops | A guess at what you would do. It knows no closures |
| The trains | | **Not real.** One Victoria line train and its tunnel stand for every line, also for those that run just below the street |
| Platforms | | The five Victoria line ones by eye, all others **invented** |
| How long it takes | | **Invented**, so that nobody sits there for ever |

Lines end where this London ends. You may change at Kennington and King's Cross St. Pancras, which lie outside, but not get off. Bank and Monument are one station with a walk in between. Overground, DLR and the Elizabeth line are not there.

The roundel, the Tube map and TfL's typeface are protected and not used. The map here is our own drawing with every station where it lies in London, and the sign is ours.

## Tests

```bash
node tools/test.mjs tube 1/2
node tools/test.mjs tube 2/2
```

1/2 plays journeys and everything in the table above. 2/2 comes up at every station and rides off, and checks every way between two of them.
