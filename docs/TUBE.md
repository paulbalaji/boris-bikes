# The Tube

Ride up to a station, press `E`, choose where to go, and come up there on a fresh hire bike. All 53 stations inside the game's London are open, East London's included, on 11 lines. A ride takes about 30 seconds for each train, and there are three seconds of escalator at each end.

**How to try it.** `npm run dev`, press `M` and click a ring with a white middle, or look for a blue sign with a train on it. Slow down beside it and press `E` (on a phone, tap the words). Click a station on the map or type its name, then `Enter`. On the escalator, `E` skips the escalator; on the train, it skips to the next stop you need and the escalator there, `M` brings you back up with the map open, `Esc` is the menu.

At Oxford Circus, Green Park, Victoria, Pimlico and Vauxhall the same window also offers **Walk down to the real trains**: that is the live Victoria line, where you go on foot and wait for a train that is really running. See [UNDERGROUND.md](UNDERGROUND.md).

## Files

| File | What it does |
|---|---|
| `src/tube/metro.js` | The street side: which station is near, the signs, the journey step by step, where you come up |
| `src/tube/net.js`, `net-data.js` | The network, and the best way between two stations |
| `src/tube/picker.js` | The window with the map, the search and the list |
| `src/tube/ride.js` | The train: two platforms, a tunnel as long as it has to be, and the ride between them |
| `src/tube/looks.js` | What the train of each line looks like inside: poles, seats, floor, lamps, narrow or wide |
| `src/tube/lift.js` | The escalator at each end |
| `tools/tube/net.mjs` | Makes `net-data.js`. With `fetch` it asks TfL again first |

`src/below.js` holds all this and is what `main.js` talks to. The carriage, platforms, passengers and sounds are those of the live Victoria line (sounds: see below). They are fetched when the window opens, not before.

## What happens when

| | |
|---|---|
| You ride past fast | You are asked within 16 m of a way in, below 6 m/s |
| A dock is near as well | The dock comes first, unless you stand within 6 m of the way down and it is the nearer. `E` always does what the screen says |
| A job, race or tour is on | No Tube until it is over |
| You are a fox or a pigeon, on a Citrus, or off the bike | Not offered. On a Citrus `E` leaves the bike |
| You close the window, or the train cannot be loaded | Same bike, same place. The hire clock stood still |
| You arrive | You left your bike behind, so a new hire begins |
| The menu, on the train or the escalator | It stops until you come back |
| Your computer is set to less movement | No escalators: the picture goes dark for a moment instead |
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
| The trains | | **Not real.** Two trains stand for all: the Victoria line's for the deep lines, and a wide one you can walk through for the four just under the street. See below |
| The escalators | | **Invented**: one depth for the deep lines and one for the others. Many of the shallow stations have only stairs |
| Platforms | | The five Victoria line ones by eye, all others **invented** |
| How long it takes | | **Invented**, so that nobody sits there for ever |

Lines end where this London ends. You may change at Kennington and King's Cross St. Pancras, which lie outside, but not get off. Bank and Monument are one station with a walk in between. Overground, DLR and the Elizabeth line are not there.

The roundel, the Tube map and TfL's typeface are protected and not used. The map here is our own drawing with every station where it lies in London, and the sign is ours.

## What each line looks like

Everything is in `LOOKS` in `src/tube/looks.js`. `Ride.leg()` puts it on, `Ride.leave()` takes it off again, because the walk-down Victoria line uses the same train.

| | From | Trust |
|---|---|---|
| Bakerloo poles: dark red, on cream walls | [TfL's design for the 1972 trains](https://foi.tfl.gov.uk/FOI-1236-2122/72TS%20Aesthetic%20Concept%20Issue%201.3_REV%20C_241018_Redacted.pdf): RAL 3009 and 9001 | Real |
| Poles of the other lines | By memory: red on the Central, blue on the Piccadilly, yellow on the Jubilee, Northern and the four shallow lines | **Not checked.** The Waterloo & City's is a guess |
| Seat cloth | Our own: dots, steps or waves in the colours of the line | **Invented.** TfL's patterns are protected: do not copy them |
| The wide train of the Circle, District, Hammersmith & City and Metropolitan: 2.92 m across, open from end to end | [TfL's information sheet](https://foi.tfl.gov.uk/FOI-0158-2021/S%20Stock%20information%20sheet%20July%202010.pdf) for the width | Width real. The rest is our Victoria line car drawn out, so doors, windows and the number and length of the cars are **not** those of the real train |
| Their tunnel: brick, two tracks, recesses in the wall, daylight every 64 m | | **Invented**, after the look of the oldest stretches. By night the shafts are dark |
| Their platforms | | **Not right yet**: round, as on a deep line |

## What you hear

| | Source | Trust |
|---|---|---|
| The train pulling away, running, braking; the door chime and the doors | [Freesound 223836](https://freesound.org/s/223836/) by 3bagbrew, CC0: a Victoria line journey on the 2009 stock, the train our carriage is modelled on | Real |
| The platform | [Freesound 808276](https://freesound.org/s/808276/) by JW Audio, CC0 | Real, some London station |
| The ticket gates | [Freesound 341269](https://freesound.org/s/341269/) by JoeDinesSound, CC0. The beep is ours | Real, Bank |
| The closing tone | Made here: 3000 Hz with a faint 1500 Hz for 1.9 s, as measured in 223836 | Measured |
| The announcer | Our own files, CC0, made with [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) (Apache 2.0), voice `bf_emma`, by `tools/tube/voice.py` | **Not TfL's voice**, and not meant to be taken for anybody's |
| Steps, escalators, wind, the low rumble | Made here | Invented |

`src/tube/sound.js` plays the recording at the place where its train went as fast as ours does, and fades over whenever the two drift apart. How fast it went was read off the pitch of its motors. The clips are in `public/data/tube/sound/`; none has a word of an announcement in it.

**Why not the real announcer.** Whoever records a train may give the recording away, but not the voice on it: the announcements are TfL's. Do not add clips that have them, whatever licence the recording carries.

### What the announcer says

No two lines speak quite alike, so each has its own pattern in `announce()` (`src/tube/place.js`).

| Line | Pattern | From |
|---|---|---|
| Victoria | On the way: 'The next station is', the side the doors open, 'Change **for**'. At the stop: 'This is', 'Change **here** for' | Heard on [Freesound 223836](https://freesound.org/s/223836/) at Euston and Oxford Circus. Pimlico from [TfL's list of 2009](https://foi.tfl.gov.uk/FOI-1521-2324/Victoria%2067TS%20DVA%20message.pdf). In the game the doors always open on the right |
| Central | 'Change here for' both times; 'mind the gap' at Bank only | [TfL's script of 2013](https://foi.tfl.gov.uk/FOI-0508-1718/Central%20DVA%20Script.pdf) |
| Piccadilly | 'service to', not 'train to'; 'Alight for'; 'stand clear of the doors', not 'closing doors' | [TfL's list](https://foi.tfl.gov.uk/FOI-3391-2324/Piccadilly%20Line%20DVA%20scripts.pdf). It does not say when each is used: 'for' on the way and 'here for' at the stop is our reading |
| District | 'Mind the gap' before 'This is Westminster', then the change and the sights. It does not name the Circle line, which runs on the same track | Heard on [Freesound 252289](https://freesound.org/s/252289/) at Westminster and before Victoria |
| Circle, Hammersmith & City, Metropolitan | As the District: they have the same trains | Inferred |
| Northern | 'This **station** is', 'This train terminates at' | Heard on [Freesound 213891](https://freesound.org/s/213891/) at Angel |
| Bakerloo, Jubilee, Waterloo & City | As the Central | A guess: no script or recording found |

The scripts are older than the Elizabeth line and than the names of the Overground lines. Those changes are true, but where they come in the sentence is ours: by the alphabet, as TfL does it. The pace is measured too: 'This is a Victoria line train to Brixton' takes 2.7 seconds on the recording.

**New words.** What can be said is put together in `src/tube/place.js`, one file for each sentence. Each is said in the middle of a longer speech and cut out, because on its own the voice puts a stray 'uh' before and after it. After a change: `node tools/tube/lines.mjs | python tools/tube/voice.py public/data/tube/voice` (it says only what is missing). `node --test tools/tube/` tells you if a sentence has no file.

## Tests

```bash
node tools/test.mjs tube 1/2
node tools/test.mjs tube 2/2
node --test tools/tube/
```

1/2 plays journeys and everything in the table above. 2/2 comes up at every station and rides off, and checks every way between two of them.
