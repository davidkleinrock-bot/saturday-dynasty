# QA: program building and the offseason

Scope: recruiting (`50-recruiting.js`, `91-recruit-views.js`), roster and development (`35-roster.js`,
`93-roster-views.js`), coach, AD, budget, grades and settings (`15-program.js`, `92-program-views.js`,
`12-grades.js`) and every offseason step (`70-offseason.js`, the `offStep` registry).

Method: two full play-throughs in Chromium at 390x844 (new dynasty through the setup flow, a full season,
the whole offseason, into year 2), one play-through of a v1 save made by `original/index.v1.html` that was
saved in the offseason, and 5-season headless runs through the test hook (`startDynasty`, assistants on,
signing day played through) for three prestige levels and three difficulties. Screenshots:
round 1 `scratchpad/qa1/`, round 2 `scratchpad/qa2r/`, final `scratchpad/qa2/`.

## Ranked critique (status after round 2)

| # | Issue | Severity | Status |
|---|-------|----------|--------|
| 1 | **Every dynasty started from the setup screen lost its roster at signing day.** `startDynasty` regenerates the roster after `newDynasty`, so all players had ids above the pool's `pid0`; the season-end hook flagged the whole roster as walk-ons. Then late signees deleted a real player at their position, and national signing day renamed the "walk-ons" to unsigned prospects capped at 62 OVR (the round-1 run showed "45 walk-ons" and a 65 senior QB starting). Needs and open spots were also wrong (59 spots, DL 8 needed). The headless tests use `newDynasty` directly, so they never saw it. | Critical | **Fixed.** Walk-ons and enrolled commits are flagged where `endSeason` creates them (`wo`, `rid`); no id guessing. An upgrade repairs offseason saves that were already flagged. |
| 2 | AD class goal, class XP and the top-5 class count were judged when the season ended, before the four offseason recruiting weeks and national signing day. Offseason recruiting could not help the goal. | High | **Fixed.** `classFinal` event at signing day re-judges the goal (security, XP, firing and offers follow). |
| 3 | Class rankings padded CPU classes to 18 with prestige-level depth but padded yours at the lowest value: five 4-star commits in October ranked #52 behind schools with no commits; a 12-man class with five 5-stars ranked #13. The hub AD card read "#72" all preseason. | High | **Fixed.** Every class is rounded out the same way; real commit counts shown, with a one-line note on how the score works. |
| 4 | No scholarship sense by position: after a few seasons rosters had 5-6 kickers and 13 defensive linemen (assistants and national signing day kept signing them). | High | **Fixed.** A prospect will not commit or late-sign once you hold two over the target at his position (none over at K/P). Assistants skip those spots and the prospect card says why. |
| 5 | A line comment I added swallowed the records list and crashed `endSeason` in the browser. | Critical (mine, round 2) | **Fixed** before merge; found by the round-2 browser run. |
| 6 | School picker grade row cut off at 390px; recruit needs row ran off the screen (to 412-600px). | Medium | **Fixed.** Rows wrap. |
| 7 | The 13 grade names followed the console game's pitch list closely. | Medium (originality) | **Fixed.** Four original pillars on screen (Win, Grow, Shine, Belong) with the grades underneath; several labels reworded. Keys and `gradeNum` unchanged. |
| 8 | First season flagged every stat as a "school record" (record book was empty). | Medium | **Fixed.** Year one seeds the book. |
| 9 | Week 0 hub of year 2 headlined last season's bowl loss. | Medium | **Fixed.** `S.lastRes` cleared on `newSeason`. |
| 10 | Training results: "Before 71 / Now 69" read as the team getting worse in camp (it counts departures). | Medium | **Fixed.** Labelled "Last season / Now", explained, with the average gain of returning players; list capped at 12 with Show all. |
| 11 | Players cut by the 64-man limit vanished silently, and freshmen could be cut before walk-ons. | Medium | **Fixed.** Walk-ons go first; anyone else released is listed under Departures. |
| 12 | Carousel said "The administration likes the direction" after a security drop, and repeated job security twice. | Low | **Fixed.** |
| 13 | Redshirt chip "RS 0/4" on every player (seniors included) in week 0; noisy roster list. | Low | **Fixed.** Shown for young or protected players. |
| 14 | Program tab dot was on all season (any affordable upgrade). | Low | **Fixed.** Dot for coach points, or for upgrades until you open the budget that year. |
| 15 | Transfer portal was hard to find in the offseason (Find > Stage > Transfers). | Low | **Fixed.** Portal button on the signing-day step. |
| 16 | Weekly-plan and spent legend were the same colour for gold-trim schools. | Low | **Fixed.** Spent is striped. |
| 17 | Chips (filters, needs, setup) were 38-40px tall, under the 44px rule. | Low | **Fixed.** |
| 18 | Settings > Edit a school still had a Mascot field. | Low (rule 3) | **Fixed.** Removed. |
| 19 | Verbal flips almost never happen (`test-recruiting` reports 0 flips). A committed school keeps full-rate growth while rivals grow at half rate, and hard commits lock in after 3 weeks. | Low (feel) | Not fixed: tuning trade-off; flips exist but are rare. Worth a small boost if the stage system should feel more alive. |
| 20 | Legend difficulty can spiral: a 2-10 start lowers prestige and hours, classes shrink to 3-7 signees and the roster sits at 51 with walk-ons. | Low (balance) | Not fixed: intended to be hard; consider a floor on hours or a "rebuild" AD grace year. |
| 21 | Roster can end at 65 after signing day when no walk-on is left to replace. | Low | Not fixed: rare, harmless; `addSignee` could refuse when no slot. |
| 22 | Recruiting hours freed by hard commits sit unused unless you re-run Auto-assign or turn Assistants on; the nav dot is the only nudge. | Low (grind) | Not fixed: by design ("set and forget" plans); the Assistants toggle covers it. |
| 23 | Coach points pile up (20+ by year 5 at a big school) if you never open the tree. | Low | Not fixed: player choice; the dot and hub chip already show it. |

Outside my scope (for other owners): `tools/engine-check.mjs` fails intermittently ("teams get rattled
sometimes" at 0.0% of snaps, then passes on rerun; timing/randomness in `30-engine.js` checks).

## Balance (5 seasons, assistants recruiting, signing day played, Starter unless noted)

| School (start rating) | Class ranks | Team OVR | Prestige | Job security | Coach level |
|---|---|---|---|---|---|
| Ohio State (86) | 1, 2, 3, 1, 1 | 86 → 83 | 97 | 94-100 | 1 → 19 |
| Iowa State (72) | 10, 13, 11, 13, 12 | 72 → 78 | 72 → 73 | 77-100 | 1 → 12 |
| Idaho (57) | 40, 46, 46, 47, 48 | 57 → 71 | 51 → 50 | 56-77 | 1 → 8 |
| Iowa State, Rookie | 5, 12, 3, 14, 15 | 71 → 79 | 72 → 76 | 78-100 | 1 → 12 |
| Iowa State, Legend | 11, 17, 36, 42, 48 | 68 → 74 | 66 → 56 | 42 → 0 (would be fired) | 1 → 7 |

- Rosters stay 51-64 with every position at or a little over target (QB 3-6, K 1, P 1).
- Returning players gain about +3 to +4 OVR a year (plus in-season growth); classes are 5-star heavy
  at blue bloods and 2-3-star at small schools.
- Budget: 125-210 a year by prestige, carry-over capped at half, so unspent money levels off.
- Before the fixes the same runs had K5/K6 and DL13 rosters and Ohio State sliding 85 → 80 with
  #13 and #22 classes despite five 5-star signees.

## Tests

`node tools/smoke.mjs 3`, `test-v1-save`, `test-roster`, `test-program`, `test-recruiting`,
`test-gameday`, `test-awards`, `engine-check` and `node tools/pw-v1-browser.cjs` pass (engine-check is
flaky as noted). Browser play-throughs log no console errors.
