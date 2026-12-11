# Saturday Dynasty

An original college football coaching game in a single HTML page, built for phones. Pick a school,
recruit, practice, call plays under the lights, chase a 12-team playoff and keep the dynasty going for
as many seasons as you like.

Open `index.html` in a browser to play. Saves stay in the browser (and in your Claude account when the
page runs as a Claude artifact). Saves made by the original version load and carry on.

## What's in a season
- **League:** 72 schools named for states and places, in school colours on the game's own shield,
  six original conferences, rivalry trophies, Week 0 to Week 13 with byes, conference title games,
  a 12-team playoff and named bowls. Media, Coaches and Playoff Committee rankings.
- **Coach and program:** archetypes and unlockable ones, XP, levels and an ability tree, an athletic
  director with goals and a hot seat, a yearly budget, school grades, league settings, history and
  trophy rooms, rivalry series records.
- **Recruiting:** weekly hours, staged scouting (motivations, dealbreaker, gem or bust),
  Open → Top 5 → Top 3 → Verbal → Hard commit with lockouts and flips, campus visits on game days,
  early and national signing days with trait reveals, and the transfer portal.
- **Roster:** development traits, a weekly practice plan, wear and injuries, hot and cold form,
  depth chart, redshirts, position changes, transfer risk and training results.
- **Game day:** kickoff slot and weather, entrances scaled to the game, crowd noise, composure that
  swings, tempo, matchup glance, halftime and final stat sheets, game management in blowouts.
- **Between weeks:** one swipeable recap (result and XP, upsets, Top 25 countdown, grade changes,
  recruiting movement, playoff picture), the award race, bracket reveal and awards night.

## Working on it
See `CLAUDE.md` for the rules and layout and `docs/BUILD_PLAN.md` for the plan.

```sh
node tools/build.mjs                # src/ -> index.html
node tools/smoke.mjs 4              # headless seasons
node tools/test-v1-save.mjs         # original saves still load
node tools/test-roster.mjs && node tools/test-program.mjs && node tools/test-recruiting.mjs
node tools/test-gameday.mjs && node tools/engine-check.mjs && node tools/test-awards.mjs
node tools/pw-v1-browser.cjs        # real browser: original save opens in this build
```
