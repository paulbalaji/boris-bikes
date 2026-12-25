# Riding with a smart bike and other devices

Menu, Ride, **Add a device**. Then pedal: your watts move the bike, and the rider's legs turn at your cadence. The browser adds one device at a time; what it is shows from its Bluetooth services.

| Device | Service | What the game takes |
|---|---|---|
| Smart trainer or bike | FTMS, `1826` | Watts, cadence. It is told once: flat road |
| Power meter | `1818` | Watts, cadence. Counts before the trainer while it speaks |
| Heart rate strap | `180d` | Heart rate |
| Zwift Play, Zwift Ride | `fc82`, or `00000001-19ca-...` | Buttons, paddles. Two controllers are two devices |
| Kickr Bike | Wahoo's own, `a026ee0d-...` | Buttons, gear |

## What it needs
- Chrome, Edge or another browser with Web Bluetooth. Safari and Firefox have none, so the menu does not show the row there.
- The page on `https` or `localhost`: browsers refuse Bluetooth elsewhere.
- Most trainers accept one app at a time, so close the others first. ANT+ alone does not work.

A device that is lost is tried again until it comes back or is removed. After a reload of the page, the devices must be added again.

## The code

| File | Role |
|---|---|
| `src/signals.js` | Reads the messages. No state |
| `src/devices.js` | The list, the connections, and the rider's figures: `watts`, `rpm`, `bpm`, `gear`, `steer`, `brake` |
| `src/buttons.js` | Actions, usual choices, press and long press |
| `src/sign.js` | The figures along the top |
| `src/record.js`, `src/fit.js` | The ride, one point a second, and its .fit file |
| `src/settings.js` | The Settings page |

The rest of the game knows three optional controls, set at each step. All are as before without a device:

| Control | Used in | Meaning |
|---|---|---|
| `I.push` | `Bike.update()` | the rider's push in m/s2, instead of the pedal key's |
| `I.cadence` | `Feel.update()` | how fast the legs turn, in rad/s |
| `I.grip` | `Bike.update()` | how hard the brake is pulled, 0 to 1 |

The game's own drag, grass, brakes, kerbs and collisions act as usual, so jobs, docks and traffic need nothing special.

- Push is watts / (85 kg x speed). After 25 seconds 200 W gives about 30 km/h, 80 W about 19.
- With no watts, the bike slows a little more than with the keys. Otherwise it would creep on for more than a minute.
- After 4 seconds without news from a trainer or power meter, its watts count as zero.
- The pedal key keeps its say while it is held.

## Settings
Menu, Ride, **Settings**.

- **Data overlay**: heart rate, cadence, watts, speed, distance, time and gear, each only if something measures it. On unless the rider turns it off, and shown only while a device is connected. It takes the place of the plain speed.
- **Your ride**: recorded with a trainer or power meter, from the first pedal stroke, and paused at a stop. Riding with the keys is not recorded. It stays in the browser (`localStorage`), saved every 15 seconds. With the game open in several tabs it is still one ride: one tab records at a time. **Export .fit** downloads it, for Strava and the like. **Finish** starts another one and keeps this one as the last ride; so does a break of 6 hours, at the next visit.
- **Buttons**: what a press and a long press (0.6 s) do. Without a long press, a button acts at once. With one, a single action such as Hop waits until the button is let go.

| Kickr Bike Shift | Press | Long press |
|---|---|---|
| Inner left, inner right | Steer | |
| Top right, front and rear | Look up, look down | |
| Top left, front | Hop | Dock or hire |
| Top left, rear | Bell | Change view |
| Brake levers (fixed) | Brake. Held for 1.5 s at a stop, they roll the bike back | |

| Zwift Play | Press | Long press |
|---|---|---|
| Paddles (fixed) | Outwards steers, inwards brakes, both by degrees | |
| Left, right | Steer | |
| Up, down | Look up, look down | |
| A | Hop | Dock or hire |
| B | City map | |
| Y | Change view | |
| Z, left side button | Bell | |
| Right side button | Hop | |

## Test it
`node tools/test.mjs devices` rides with pretend devices in place of the browser's Bluetooth. No hardware needed.
