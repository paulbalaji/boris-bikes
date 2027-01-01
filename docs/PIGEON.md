# Pigeon Mode

A feral pigeon (*Columba livia domestica*) as an alternative to the hire bike. No fares, no docking, no hurry. Open the game with `?pigeon` in the address. There is no way in from the bike yet.

| Key | On foot | In the air |
|---|---|---|
| `W`, `A` `D` | Strut, turn | Flap on, turn |
| `Space` | Take off | Climb, for as long as it is held |
| `S` | Step back | Slow down and come down |
| `Shift` | | Hurry |
| Nothing | Look about | Glide down and land |
| `E`, `B`, `V` | Peck, coo, look through its eyes | Coo, look through its eyes |

`X`, in the air or up on something, does what pigeons are known for. It is a secret: keep it out of the hint, the menu and the map.

## How a pigeon does it
Watched frame by frame before anything was built: a high street flock landing, a take-off from a fence, and a bird circling a window ledge.
- Take-off: the wings go up until they almost touch, the body tips back, and the first beats are the biggest, fastest and loudest.
- Cruise: a run of quick beats, then a short glide with the wings held in a shallow V.
- It comes in steeply, and the last metre is nearly straight down.
- To land it sits back almost upright, fans the whole tail below it, and beats forwards against its own speed.
- The feet stay tucked up until the end, then swing out in front.
- Down, it folds up at once, takes a step or two and starts looking for food.

## How it fits in
- `src/pigeon/pigeon.js` is built on the fox (`src/fox/fox.js`) and takes over the bike's place in the same way. With `?pigeon`, `fox` in `main.js` is a pigeon; `fox.bird` tells them apart. `docs/FOX.md` covers the lamp and the rider.
- Three birds share one set of measurements, `src/models/_pigeon.js`: the one you are (`_pigeon_close.js`), London's flocks (`pigeon.js`, light enough for sixty at once) and the still ones on bus stops, statues and cafe tables (`perched()`, which stands, pecks or sits).
- `src/pigeon/roofs.js` knows how high London is. The map only has footprints, so the graphics card draws everything solid within 64 m from straight above, with height as the colour, and the picture is read back as a grid of 25 cm squares. It has its own scene, because drawing in the city's scene without its lights would rebuild every shader.
- Below 4.6 m, the street's own walls decide, so archways stay open. Above, the grid does. A thing thinner than a square can be missed.
- On a sloping roof it leans with the slope, and the camera rises to look over a ridge behind it. High up, the game stops drawing what is within a metre of the camera; for a pigeon that stays at 20 cm, or its back would be cut off.
- `src/pigeon/drop.js` is the secret: the blob keeps the bird's speed, falls, and leaves a splat on the ground, a roof or somebody's head (within 50 cm, at the height of the head; an umbrella keeps it off). At most 40 splats, gone after 75 s, or 30 s on a person. Over water there is none, and it falls past cars. Whoever is hit groans (`eurgh0` to `eurgh2`), waits a moment, and runs for five seconds: `fright()` in `src/people.js`. They follow the pavement as always, so away means along the street. People who sit, or have no street within 30 m, groan and stay. People moved by another rider's game get the splat and nothing else, and do not count. Hits are saved as `pigeon.hits`; the first and every tenth get a line.
- `traffic.aloft` is the bird's height. Cars and people take no notice of it overhead.
- Chips lie wherever London's flocks wait. What is eaten stays eaten until the next visit. The count is saved under `pigeon`; the rider's and the fox's progress are not touched: a pigeon collects no bells, bones, sights, startups or plaques. Photographs do go in the album.
- In the shared London the other games cannot draw a pigeon. In the air or up on something it is hidden from them, which also means no voices. Walking on the ground, it still looks like a cyclist. It cannot be rammed or tagged, nor ram anybody.
- East London is a piece of its own (`docs/PIECES.md`). `ground.groups` has the ground of every piece that has arrived, and `roofs.js` draws them all.

| | |
|---|---|
| Strut, fly, hurry | 3, 40 and 60 km/h |
| Highest | 45 m above the street |
| Width against walls | 25 cm |

Known gaps: a splat below or behind is out of the picture unless `Q` is held; it flies through trees, cannot sit on anything that moves, and has not been tried on a touchscreen.

Test it with `node tools/test.mjs pigeon`. See it with `node tools/pigeon.mjs work/pigeon`.
