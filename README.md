# Saturday Dynasty

An original college football coaching game for your phone: pick a school, call plays on a live field, recruit every week, chase a conference title and the playoff, then run the offseason and do it again, for as many seasons as you like.

The whole game ships as one self-contained file, `index.html`. Open it in any modern browser (or host it anywhere static, such as GitHub Pages). Your dynasty saves automatically in the browser. Use **Legacy → Save code** to copy it to another device.

## Development

The source lives in `src/` and is built into `index.html`:

```sh
node tools/build.js          # build index.html from src/
node tools/test.js 3         # headless: 3 seasons per dynasty, all screens, old-save migration
node tools/browser-test.js   # phone-viewport smoke test (needs Playwright + Chromium)
```

See `CLAUDE.md` for the code layout, extension points and rules, and `docs/ROADMAP.md` for feature status. `docs/dynasty-play-report.md` is the design reference.

## Saves

Saves from the original single-file game (format v1) load automatically and are upgraded in place; a copy of the old save is kept in the browser under `saturday-dynasty-v1-backup-v1`.

## Content

All schools are named after US states and places and use school colors. There are no nicknames, mascots, logos or licensed marks, and no affiliation with any league, school or game publisher.
