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

## Play offline on your phone
The repo root is the whole game, so GitHub Pages can host it and your phone can keep it.

1. **Publish:** on GitHub open the repository's **Settings → Pages**, set **Source: Deploy from a branch**,
   pick **main** and **/ (root)**, and save. After a minute the game is at
   `https://<your-user>.github.io/saturday-dynasty/` (`.nojekyll` makes Pages serve the files as they are).
2. **Open it once while online.** That first visit stores everything the game needs, the 3D game day
   and the fonts included, so later it opens with no signal at all.
3. **Add it to your home screen.**
   - iPhone (Safari): tap **Share**, then **Add to Home Screen**.
   - Android (Chrome): tap the menu, then **Install app** (or **Add to Home screen**).
4. When a new version is published, the game picks it up the next time it opens online and shows
   **Update ready — tap to reload**.

**Moving a dynasty between devices:** Program → Settings → *Move your dynasty* gives you a save code
(share it or copy it) or a `.sdsave` file. On the other phone tap **Import a save** (in the same card,
or on the first screen of a fresh install) and paste the code or choose the file. Saves on the home-screen
app and in the browser are kept apart by the phone, so use this to bring a dynasty across.

## Working on it
See `CLAUDE.md` for the rules and layout and `docs/BUILD_PLAN.md` for the plan.

```sh
node tools/build.mjs                # src/ -> index.html
node tools/smoke.mjs 4              # headless seasons
node tools/test-v1-save.mjs         # original saves still load
node tools/test-roster.mjs && node tools/test-program.mjs && node tools/test-recruiting.mjs
node tools/test-gameday.mjs && node tools/engine-check.mjs && node tools/test-awards.mjs
node tools/pw-v1-browser.cjs        # real browser: original save opens in this build
node tools/test-transfer.mjs        # save export -> import round trips
node tools/make-icons.cjs           # redraw icons/ (only when the icon design changes)
node tools/pw-offline.cjs <three.min.js> [font.woff2] [shotdir]  # real offline check (service worker)
```
