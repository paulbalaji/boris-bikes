# The Underground

This is the slow way down, on foot to live trains. For a quick ride between any two stations see [TUBE.md](TUBE.md).

At a real Tube entrance on the Victoria line you can get off the bike, walk down the steps and catch a train that is really running. You are a passenger: if you miss it, you wait for the next one. Then you come up somewhere else, where a fresh hire bike waits at the kerb.

**How to try it.** `npm run dev`, press `M`, click the ring at Oxford Circus, Green Park, Victoria, Pimlico or Vauxhall, slow down beside the steps, press `E` and choose *Walk down to the real trains*. Underground: `W A S D` and the mouse, `Shift` to hurry, `E` to sit, `M` to come straight up, `Esc` for the menu.

**Where.** Oxford Circus (4 entrances), Green Park (1), Victoria (1), Pimlico (3) and Vauxhall (3), southbound only. The train goes on to Stockwell and Brixton, but this London does not, so from there you come up at Vauxhall. Other lines and the way north cannot be walked down to. The steps of other stations are closed to walkers.

## Files

| File | What it does |
|---|---|
| `world/tube.mjs` | Asks TfL and answers `GET /tube`: which trains stop where, and when |
| `src/below.js` | The street side: which entrances are open, getting off, going in and coming up |
| `src/tube/index.js` | The Tube side: one frame of it, the boards, the voice, the words on the screen |
| `src/tube/way.js` | Stairs, ticket hall, gates and escalators, and the street seen from the stairs |
| `src/tube/station.js`, `train.js`, `tunnel.js` | The platform, the 2009 stock train and the tunnel |
| `src/tube/live.js`, `rail.js` | The feed, and driving each train to those times |
| `src/tube/folk.js` | The other passengers. They use the people of the street (`src/people/`) |
| `src/tube/light.js`, `post.js` | Light without light objects, and the last steps of the picture |
| `tools/tube/` | Tests of the train times, the recording, and the tool that lays the track |

Nothing of `src/tube/` is fetched until somebody comes within 70 m of an open entrance. The street and the Tube are two scenes that share one canvas and one renderer. While you are below, the street stands still and other riders do not see you.

The street you see from the stairs is the game's own: `Below.shoot()` takes a picture all round from the top of the steps and lays it on a dome. Its light also falls down the stairs. Nothing in it moves.

## What is real

| | Source | Trust |
|---|---|---|
| Which trains run, their number and destination, waits and delays | TfL, live | Real |
| When a train stopped and left | Between two TfL sightings, placed by its countdown | Known to within the gap between sightings |
| Speed between stops | 1.15 m/s² up, 1.1 down, 80 km/h at most | A guess |
| Board of all lines in the ticket hall | TfL's line status, live | Real |
| How busy it is | TfL's live crowding, else the hour | Real where TfL has it |
| Where the street entrances are, and their names | OpenStreetMap | Real. An exit without a name gets the street's |
| How long the escalators are | TfL's depths of ground and platform (FOI-0493-2223) | Real depth, but one straight flight stands for whatever the station has |
| 30° slope, stand on the right, 0.75 m/s | As on the Underground | Real |
| Track, station spacing | OpenStreetMap | Real |
| Announcements | [TfL's list of messages](https://foi.tfl.gov.uk/FOI-1521-2324/Victoria%2067TS%20DVA%20message.pdf) | Real wording, from 2009. The closing doors, the side the doors open and Oxford Circus and Green Park are as heard on a recording of a later train. It may have changed. The voice and the sounds: [TUBE.md](TUBE.md#what-you-hear) |
| The train's sizes, seats, doors and displays | [2009 stock data sheet](https://foi.tfl.gov.uk/FOI-0626-1819/Rolling%20Stock%20Data%20Sheet%20for%202009%20Victoria%20Line%20Stock.pdf) | Real |
| Tiles, colours, platform details | Photographs of each station | Drawn by eye. All share one layout |
| Ticket halls, gates, passages | | **Invented.** One plan for every station. The real ones all differ |
| Passengers, posters, seat pattern, car numbers | | **Invented** |

Left out on purpose, because they are protected: TfL's roundel, typeface, Tube map and seat cloth. The entrances and signs say "Underground" in our own lettering.

## Why it is two minutes late

News from TfL is 30 to 50 seconds old when it arrives. Shown at once, arrivals would have to be guessed and then corrected before your eyes. At 120 seconds nothing shown contradicts what TfL saw in our recording (ten minutes of a quiet holiday morning); at 90 seconds one train was off by 153. `node tools/tube/replay.mjs` prints the table. It has not been compared with real doors opening, nor at rush hour.

- The server asks TfL every ten seconds, and only while somebody is near or below. For the first two minutes the earlier stops are worked back from the timetable, and the screen says so.
- Once shown, a moment never changes. A train never goes backwards and always stops at its mark. The worst tenth stop 20 to 26 seconds late.
- Without a server, or when no train runs, three trains recorded on 29 December 2026 go round, and the screen says that too.

## Tests

```bash
node --test tools/tube/
node tools/test.mjs steps 1/2
node tools/test.mjs steps 2/2
```

The first checks the train times. The other two play the game: 1/2 is a whole journey from Oxford Circus to Green Park, 2/2 goes in and out of every entrance.

`node tools/tube/tape.mjs` makes the recording's loop again, and `node tools/tube/track.mjs` the track.
