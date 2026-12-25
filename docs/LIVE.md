# London as it is now

If the game has a server (`world/`), its roads follow the real ones. Closed streets have no cars and a barrier at each way in, road works stand near where TfL reports them, cars queue where TfL reports queues, and the hire docks hold about as many bikes as they really do. Riders are never held up: a bike gets past every barrier.

**Files.** `world/live.mjs` asks TfL and answers `GET /live`. `src/live.js` finds the game's streets that TfL means and puts up the barriers. `Traffic.follow()` in `src/traffic.js` makes the cars obey.

| What | Where it comes from | Real or a guess |
|---|---|---|
| Closed streets | TfL `/Road/all/Street/Disruption` | Real |
| Road works and queues | TfL `/Road/all/Disruption` | The place is real. How much slower the cars go is our guess from TfL's word for it (minimal, moderate, serious, severe) |
| Bikes at the docks | TfL `/BikePoint` | Real, in proportion: our docks are often shorter. One space always stays free, so that every ride can end |
| How busy it is | Tables in `world/live.mjs`, by London's hour and weekday | **A guess.** TfL's open feeds do not count cars |
| No buses on Christmas Day | The calendar | Real |

**How it behaves**

- TfL is asked only when somebody plays: at most every three minutes for roads and every minute for docks, however many are riding. Games ask the server every five minutes or so.
- If TfL does not answer, its last word counts for half an hour. After that the game goes without that part. Without a server nothing changes at all.
- Everybody sees the same closures, but the single cars are still each player's own.
- Under Menu, Traffic, "As in London now" switches it on or off. Whoever had chosen less traffic before keeps that.

**Settings of the server.** `TFL_KEY`: a free app key from https://api-portal.tfl.gov.uk, for more questions a minute. It works without one. `LIVE=off` switches it all off. `LIVE_FROM` is another address than TfL's, for tests.

**Trying it.** `npm run dev` asks TfL by itself. `?live=off` in the address leaves it out. In the console, `LDN.real.data` is the last answer; change it and call `LDN.real.apply()`.
