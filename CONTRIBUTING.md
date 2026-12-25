# Taking part

Pull requests are welcome.

1. `npm install`, then `npm run dev`. See the [README](README.md) for how to find your way around, and `docs/` for how each part works.
2. Before you open a pull request, run the game checks in the [README](README.md) (they need Chrome, but no graphics card) and `npm test` in `world/`.
3. If you changed how the game plays, run the suites of `tools/test.mjs` that cover it and say which. They need a real graphics card, so the automatic checks do not run them.
4. If it can be seen, add a picture.

The automatic checks build the game, check its map, see that it starts, test the shared London and the visitor counter, and build both Docker images. The built site is attached to each run, to download and try.

## Licence

What you contribute is published under the [MIT licence](LICENSE), like the rest of the code.

## Things made by others

Only add models, pictures, sounds or data that are CC0 or CC BY 4.0, and add their credit in the same pull request (`src/credits/`, `src/credits.js`). No logos or brand names on models.

## Keep private things out

No passwords, keys, `.env` files, or paths and addresses from your own computer. Settings come from environment variables: `SITE_URL`, `COUNT_URL` and `WORLD_URL` when building; `DATABASE_URL`, `STATS_PASSWORD` and `ORIGINS` for the counter.
