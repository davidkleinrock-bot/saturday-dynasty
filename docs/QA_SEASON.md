# In-season QA pass (setup, hub, weeks, polls, postseason, awards)

How it was tested: a fresh dynasty played through the UI from coach setup to Week 0 of the next year at
390x844 in Playwright (Chromium, `S.opt.gfx='2d'`), with live games in Weeks 1 and 7 and in the postseason,
every Season tab segment shot at Weeks 0/4/9/13, title week and each playoff round, every weekly recap step,
the bracket reveal, awards night and the offseason. The original v1 mid-season save was opened in the new build
(`tools/pw-v1-browser.cjs`). Three-season headless sims (smoke hook) were checked for records, poll movement,
playoff fields, upsets, stat lines and award winners.

Status key: **FIXED**, **NOT FIXED** (with the reason), **OWNER** (in a file another builder owns; passed on).

## Ranked critique

1. **Polls punished winners early (bug, high).** Teams that had played and teams that had not were scored on
   two different scales, and one-game strength of schedule (an 0-1 opponent = 0) sank winners. A Week 0 win
   dropped Alabama from #3 to #13; Texas fell four spots after beating New Mexico; idle teams drifted 6-8 spots
   on weekly noise. In a 3-season sim 14% of ranked winners fell in the poll and a quarter of idle ranked teams
   moved 3+ spots. **FIXED** (`20-season.js` `rankAll`): one scale for every school (rating + prestige prior that
   fades with the calendar, identical for all) + a per-game résumé average regressed toward what the school was
   expected to do. Each result counts more against a better opponent; margin adds a little. Poll noise is now fixed
   per season with a small weekly wobble; SOS is regressed toward .500. After: ranked winners that drop 5%
   (mostly narrow wins over weak teams), idle ranked teams moving 3+ spots 2-6%, and the playoff field is
   still the five best champions + seven at-large (smoke checks pass).
2. **"Your season is done" for bowl-eligible teams (wrong info, high).** At title week a 6-6 team not in its
   title game was told "Watch the rest — your season is done", then got a bowl bid. The same line followed a bowl
   win. **FIXED** (`90-views.js` `uIdle`): Bowl eligible / Season over (short of six wins) / First-round bye /
   Playoff run over (with the round) / "<Bowl> champions" / Season complete, in the hub card and the action bar.
3. **Bye week was a dead end (confusing).** A new dynasty often opens on a Week 0 bye with only "Rest up";
   there was no hint of who is next. **FIXED**: the bye card names the next game ("Next: Week 1, @ Arkansas").
4. **Too many taps once your season is over (flow).** Eliminated or bowl-finished teams had to sim the
   quarterfinals and semifinals one round at a time, each with its recap. **FIXED**: a "Title" button in the
   action bar sims straight to the national championship (`simend`, `95-actions.js`), so you still watch the final.
5. **Neutral sites shown as road games (wrong info).** Bowls, conference title games, semifinals and the final
   showed "@" on the hub matchup, the action bar, the hub watch list and the schedule. **FIXED** (`isNeu`, uses
   `gdNeutral`): "vs" at neutral sites.
6. **Playoff lists showed media ranks, not seeds (confusing).** "#5 Texas @ #7 Georgia" in the quarterfinals
   read as poll ranks. **FIXED**: during the postseason the hub lists show seeds, e.g. "(5) Texas vs (4) Georgia".
7. **Header phase chip truncated** ("Bowls & playoff first ro…", "Week 13 · Final regular w…"). **FIXED**:
   "Bowls · Playoff R1", "Week 13 · Rivalry week".
8. **Tap targets under 44px** on the Season segment control (40px) and every chip row (38px: conferences,
   polls, regions, roster groups). **FIXED** (styles.css, end of file): 44px.
9. **Schedule postseason row said "BOWL / B".** **FIXED**: "Post / Bowl".
10. **Early-season weather too hot.** Indiana in Week 1-2 showed 99-100°F. **FIXED** (`94-gameday.js` `gdMeta`):
    base lowered and capped at 96°F; early September now reads 70s-80s in the north, upper 80s-90s in the south.
11. **CPU sack totals too high.** Award finalists routinely had 17-21 sacks. **FIXED** (`55-awards.js`):
    leaders now land around 9-16.
12. **Weekly recap: playoff picture lacks records**; "Scores around the country" is empty for a bye; the
    recap's first card after a bye is a large "Bye week" panel. **OWNER** (`94-gameday-ui.js`, game-day owner).
13. **Intro card overflows to the right** (`.icol`, `.in` measured at 400-460px right edge during the entrance)
    and a neutral-site bowl intro paints the stadium in the "home" team's colours. **OWNER** (`94-gameday-ui.js`).
14. **Hub forecast strip truncates** ("Afternoon kickoff 2:30 PM · Road", "Rain 10% · 12 mph wi…").
    **OWNER** (`gdHubStrip`, `94-gameday-ui.js`); a two-line layout or "12 mph" without "wind" would fit.
15. **Final screen after a bowl win has no "bowl champions" moment**; title-game win likewise relies on the
    recap. **OWNER** (`94-gameday-ui.js` final card). Hub now says "<Bowl> champions".
16. **Setup: school-picker grade row truncates** ("Win A- Facil C+ Acad A Trad A" clipped on most rows) and
    region/conference chips were 38px. Chips **FIXED** via the shared CSS; grade row **OWNER** (`92-program-views.js`).
17. **Recruit tab: needs row overflows at 390px** (`.ndc` button ends at 412px). **OWNER** (`91-recruit-views.js`).
18. **Awards: one player can sweep top award, QB award and freshman award** (seen once in three seasons).
    **NOT FIXED**: plausible and rare; left as is.
19. **Bracket view abbreviates long names** ("Louisian…", "Washin…") in the two-column bracket. **NOT FIXED**:
    the abbreviation shield already identifies the school; acceptable at 390px.
20. **Toast covers the bottom hint line on the Season tab for 2.6s after a sim.** **NOT FIXED** (cosmetic).

## Timings
- Headless (Node, smoke hook): whole-league week incl. the user's simmed game: median 26-33 ms, slowest 30-77 ms
  across 3 seasons (target well under 150 ms).
- Node profile per week: user's simmed game ~10 ms, finishing the round for the whole league (36 games, recruiting,
  hooks) ~26 ms, `rankAll` (new poll model) 0.6 ms.
- Browser (Chromium, desktop CPU), tap on Sim / Sim week to finished render + save: 9-43 ms.
- Same with 4x CPU throttling (phone-class): 67-153 ms per tap, which includes the user's game, the whole
  league, recruiting, saving and the full re-render. The league sim alone stays well under 150 ms; most of the rest
  is the engine (`30-engine.js`, owned by the game-day builder) and the render.

## Round 2 (after fixes)
Replayed the full season and the next Week 0 at 390x844 (no console errors), plus targeted phase loads (title
week, quarterfinals with the user finished, sim-to-title). Findings and follow-ups:
- Seed tags first rendered as big pills (a global `small` style inside list rows). **FIXED**: own `.qsd` class.
- The action bar truncated "Pacific Mist Bowl champions" next to the new Title button. **FIXED**: short labels
  in the bar ("Bowl won", "Season over"), full line stays in the hub card; Title button padding trimmed.
- Week 0 Top 25 now holds steady: idle teams keep their spots, Week 0 winners tick up, losers fall (e.g. a
  loss dropped Indiana 11 spots). Smoke now asserts ranked winners rarely fall 3+ spots (under 6%).
- Title game and bowls read "vs" on hub and schedule; quarterfinal list shows seeds.
- v1 mid-season save (Penn State, Week 6, 40-team league) opens on the hub and sims on into 2028 with no errors.
