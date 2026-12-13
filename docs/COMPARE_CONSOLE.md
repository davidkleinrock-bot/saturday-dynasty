# Saturday Dynasty vs. the console dynasty experience

How Saturday Dynasty compares, feature by feature and in how it feels, with the console college-football
dynasty modes (EA Sports College Football 25 and 26 Dynasty, NCAA Football 14 Dynasty, Road to Glory where it
matters) and with the lessons Madden has learned about game-day presentation.

**Rules for this doc.** Everything here comes from public coverage only: reviews, official feature blogs as
reported in news coverage, strategy guides and player forums. All mechanics are described in our own words.
Every recommendation is an *original* take that fits a phone web game. None of them copies names, menus,
text, art, audio or branding. Where a console detail comes only from player forums, it says "(reported)".
College Football 27 (July 2026) is mentioned only where it shows where the genre is going.

**Method note.** Full-page fetches were blocked in this environment (the fetch tool could not resolve
ea.com, operationsports.com and others), so the console research uses the summaries the web search returned
for the sources listed at the end. The details of Saturday Dynasty come from reading `src/js/` on `main`
(commit `93b9af5`) and from running the build: `tools/smoke.mjs` plus a Playwright pass at 390x844 with
`S.opt.gfx='2d'`.

---

## 0. Snapshot: what Saturday Dynasty is today (code-verified)

- **League**: 72 place-named schools in 6 original conferences of 12. Every school has a rival and an
  original trophy. Week 0 plus Weeks 1-13 with byes: 12 games, 8 conference and 4 non-conference, with
  rivalry week last. Then conference title games, a 12-team playoff (five best champions plus seven
  at-large, byes for the top four champions) and 26 original named bowls (`10-teams.js`, `20-season.js`,
  `40-weeks.js`).
- **Coach and program** (`15-program.js`): 6 archetypes (3 start unlocked, 3 unlock through milestones),
  16 abilities on 6 axes (radar chart), XP and levels, an AD with a temperament and three firm or stretch
  goals, a job-security meter, a midseason AD check-in, firing (can be turned off), a yearly budget for
  facilities, staff and NIL, 13 school grades with trend arrows, and league settings for difficulty, clock,
  firing, portal cap and progression speed.
- **Recruiting** (`50-recruiting.js`): a board of 35, weekly hours that scale with prestige and
  archetype, scouting in 4 levels, gem/bust, three motivations, a dealbreaker, stages
  Open → Top 5 → Top 3 → Verbal → Hard commit, lockouts, flips, decommits, up to 4 visits a week with
  positional synergy or clash and win/loss stakes, sway odds, recruit NIL up to 16x, early and national
  signing days with trait reveals, walk-ons, CPU recruiting with class ranks, assistants that can run it all
  for you, and 4 offseason weeks of incoming transfer portal under a cap.
- **Roster** (`35-roster.js`): 4 development traits, a weekly practice plan per group (Full, Limited,
  No practice, Week off) with a report, wear, named injuries with week counts, hot and cold form, three
  substitution styles, depth chart (auto or manual), redshirts under the 4-game rule, position changes,
  transfer risk, roster NIL, up to 3 playing-time promises a year, an outgoing portal and offseason
  Training Results.
- **Game day** (`30-engine.js`, `94-gameday*.js`, `97-feel.js`, `98-g3-*.js`): 5 offensive calls, 4
  defensive fronts, punt and field goal (with make %), a "Coach likes" suggestion, a coach's-pick
  button, 3 tempos, a matchup glance and a rotating info card. Kickoff slot, weather that changes by
  quarter, crowd noise that causes road false starts, a composure meter that swings, momentum, drive
  summaries, halftime and final stat sheets, player of the game, and game management in blowouts. On top
  sits a WebGL broadcast view (stadium, crowd, 22 procedural players, broadcast camera, an entrance scaled
  to the game, pyro and a hero camera after big plays at epic tier, weather, bloom) with a flat SVG
  fallback. "Sim drive" and "Sim to end" are on the play-call screen. "Sim" on the hub finishes the
  week's game in one tap.
- **Between weeks**: weekly decision events (`60-events.js`), one swipeable recap (result and XP, upsets,
  Top 25 countdown, grade moves, recruiting movement, playoff picture), Media, Coaches and Committee polls
  (the committee from week 9), award watch, bracket reveal and awards night (`55-awards.js`).
- **Offseason** (`70-offseason.js` plus `offStep` hooks): recap → All-League → departures → signing day →
  training results → position changes → carousel (AD review, up to 3 offers), then portal and recruiting
  weeks.
- **Pace (measured)**: simming a week and paging through the recap and decision cards took **about 5-6
  taps a week** (17 taps for 3 weeks in Playwright). A whole season headless takes well under a second
  (slowest week 30-72 ms). A full simmed season in the UI is roughly 120-150 taps, about 6-10 minutes.

---

## 1. Comparison table

Gap rating is Saturday Dynasty (SD) against the console baseline: **Missing**, **Weaker**, **On par** or
**Better** (better for a phone game, not "more content").

### 1a. Program, coach, staff

| Area | Console dynasty (CFB 25/26, NCAA 14) | Saturday Dynasty now | Gap | Original recommendation |
|---|---|---|---|---|
| Dynasty setup & school choice | Pick any school or a custom one. School screens show prestige, grades and expectations. CFB 26 adds coach looks, demeanor and stance. CFB 25 caps a dynasty at 30 seasons; NCAA 14 had no cap. | Coach name, home region and archetype, then a school picker with letter grades, prestige stars, AD temperament and budget, then league settings. Custom school editing, no season cap (`92-program-views.js` `progSetupView`). | **On par** (fewer cosmetics, better speed) | Add a one-line "job pitch" per school ("Patient rebuild: 3 years to a bowl", "Win now: playoff or bust") made from the AD temperament and prestige, so choosing a job feels like an interview. |
| Coach career, archetypes, skill trees | 3 starting archetypes (recruiting, development, game-day), each with its own ability trees. More unlock later. CFB 26 rebalanced costs, scaled archetype costs and raised the level cap 50 → 100. Coordinators use the same system. | 6 archetypes (3 unlock: two top-5 classes, four bowl wins, two titles), 16 abilities with up to 4 tiers each, radar chart, XP from wins, ranked wins, rivals, titles, goals and classes (`15-program.js` `ARCH`, `ABIL`). | **On par** | Keep it small. Add 2-3 "signature" capstone abilities per axis that change rules instead of adding +%: e.g. a once-a-season "Rally" timeout that resets your composure, or a visit that can never go below neutral. That gives the late game something to chase. |
| Coordinators & staff | You hire and fire an OC and DC. They have archetypes and abilities that stack (head coach counts most). They level on their own, have expectations, and can leave or be poached. CFB 26 adds abilities that keep them, sweeten offers and raise the hiring pool, plus alerts when they accept, decline or plan to leave. Players note you hire "blind" (you see archetypes, not full trees) (reported). CFB 27 adds support staff hired in preseason. | **None.** Budget "staff" upgrades (strength staff, recruiting staff) are faceless levels (`60-events.js` `UPG`, `15-program.js` `BUD`). | **Built** (backlog #15) | **Coordinators lite** (backlog #15): two named hires (OC and DC), each with one archetype and two visible perks (no blind trees). They grow with wins and can be poached after a strong year, which raises your reputation as a "coaching tree". The hire step goes in the carousel. |
| Job offers & hot seat | Contract goals feed coach prestige and job security. Falling short leads to the hot seat, then firing. Abilities give a one-year reprieve or a security floor. The carousel offers jobs in rounds at season end. Fans say NCAA 14's carousel felt "alive" (jobs taken in real time, many offers) and that CFB 25 caps offers (reported). | AD temperament (Patient, Balanced, Impatient) and 3 goals (firm and stretch), a security meter on the hub, a midseason check-in, a hot-seat news item, firing at season end (not in year one, can be disabled), and up to 3 offers at season end, or 3 "interested" schools if fired (`15-program.js` `adReview`, `70-offseason.js`). CPU coaches never move. | **Weaker** (static carousel) | **Living carousel** (backlog #14): CPU coaches with names and reputations, CPU firings and hires in the news, a "bigger school is calling" moment late in the season, and a live carousel board where jobs fill while you decide. |
| School grades & pitches | About a dozen pitch grades (contender, tradition, pro potential, brand, atmosphere, academics, campus, conference, coach prestige and stability, proximity, playing time) that move with results. NCAA 14 turned pitches into bonus points. | 13 grades with trend arrows on My School. The weekly recap shows only notable grade moves (`12-grades.js`, `97-feel.js` `flGradeWeek`). | **On par** | Originality note: our list follows the console list closely. The labels are generic sports words, but consider grouping them into 4 original "pillars" (Win, Grow, Shine, Belong) shown as one compact card, with the 13 underneath. That reads better on a phone and is more our own. |
| Budget / NIL program funds | CFB 25: NIL is only a "brand exposure" grade. CFB 27: AD expectations earn points to spend on NIL, staff, facilities and recruiting, and every prospect has an expected NIL amount. | Yearly budget (prestige-based plus Fundraiser), spent on facilities, staff, roster NIL (retention) and recruit NIL (`15-program.js` `budget`, `35-roster.js` `nil`, `50-recruiting.js` `doNil`). | **Better** (already does what CFB 27 is adding) | Show "NIL spent vs. class rank" in the history room, so money choices feel like they paid off or didn't. |

### 1b. Recruiting, portal, NIL

| Area | Console | SD now | Gap | Recommendation |
|---|---|---|---|---|
| Scouting | Spend hours to reveal attributes in steps. Full scouting reveals gem or bust (green or red marker). A bust 5-star is often still useful. | 4 scouting levels, rating range narrows, gem or bust shown when fully scouted, motivations checked or crossed for your school (`doScout`, `rRange`). | **On par** | Add a short "scout's note" sentence per level ("Plays faster than his 40 time") built from his true ratings. It adds flavour without adding taps. |
| Hours / budget | Weekly hour pool (CFB 26 reviewers: actions of about 5-50 units against a cap of about 700). Hours aren't refunded. Recruiter archetype gets more. Complaints: grind and long weeks before you ever play a game. | Weekly hours scale with prestige, archetype and abilities. Each prospect has a weekly hour cap and a plan that carries over week to week. Assistants can auto-assign or run every week (`hrsWk`, `autoRecruit`, `S.rw.auto`). | **Better** (set-and-forget plus assistants) | **Three moves card** (backlog #4): the hub shows the 3 highest-value actions this week, one tap each, so recruiting becomes a 10-second decision. |
| Visits | Official visits on home games or byes, limited per week. NCAA 14: positional combos give a bonus or penalty (two QBs on the same weekend hurts), and later visits count for more. Game result swings interest. | Up to 4 a week, at home games or byes, needs Top 5 plus an offer. Positional synergy and clash. Win/loss stakes shown on the hub and at kickoff (`VISMAX`, `visitSyn`, `visitStakes`). | **On par** | Visit day in the entrance: show visiting recruits in the stands card, and after the game a one-line verdict per visitor ("Loved the atmosphere, +Top 3"). |
| Pitches / sell | Soft sell, hard sell (risky), sway once he is in the Top 5. NCAA 14 used phone-call pitch topics. | Contact tiers, soft or hard sell on a motivation, sway with odds shown first (`setSell`, `setSway`, `swayOdds`). | **On par** | Fine as is. Consider one "home visit" action per season that reveals his dealbreaker immediately at a high cost. |
| Gems / busts | See scouting. | Yes, `gb` -1/0/1. | **On par** | Pay off the reveal: show a "Gem hunter" stat in the coach legacy (gems signed, busts avoided). |
| Dealbreakers | CFB 25: one dealbreaker with a fixed B- bar. CFB 26: "dynamic" bar that rises with his stars or overall; playing time counts snaps; conference prestige added. Forums: some feel arbitrary. | Every prospect has a dealbreaker grade, and the bar rises with quality. Decommit if your grade drops under it. Rostered players have a dealbreaker that drives transfer risk (`pickDb`, `dbOK`, `riskOf`). | **On par** | Show *why* in one line when a dealbreaker fails ("Needs B in Playing time: you have 3 QBs ahead of him"), which fixes the console's "arbitrary" complaint. |
| Commitments & flips | Open → Top 5 → Top 3 → commit. Verbals can flip, hard commits are locked (players asked for more flips). | Open → Top 5 → Top 3 → Verbal → Hard commit, with lockouts, flips both ways and decommits, all in news and the weekly movement card. | **On par** | Add "flip alert" pushes on the hub when a rival enters a commit's Top 3. |
| Signing | Early and national signing; traits hidden until signing. | Early signing day at bowl season, national signing day in the offseason, a big trait-reveal moment, unsigned spots become walk-ons. | **On par / better** (reveal moment) | — |
| Transfer portal | Players leave over playing time, dealbreakers or coaching changes. Incoming recruited in offseason weeks. CFB 26: about 2,000 entrants a year, conference prestige dealbreaker, redshirts can trigger transfers. Retention persuasion that is not guaranteed frustrates players (reported). | Outgoing portal from risk (playing time and dealbreaker). Retention tools: NIL and promises (3 a year, broken promises tracked). Incoming portal players on the same board for 4 offseason weeks, with a cap setting (`riskOf`, `promLeft`, `genPortal`, `portalCap`). | **On par** | Make retention readable: a single "Stay odds" % before and after an NIL or promise, so the choice is never a coin flip in the dark. |
| NIL | See above. | Roster NIL and recruit NIL from the budget. | **Better than 25/26**, on par with 27's direction | — |

### 1c. Roster, development, health

| Area | Console | SD now | Gap | Recommendation |
|---|---|---|---|---|
| Progression & dev traits | 4 traits (Normal, Impact, Star, Elite). Growth during the season from performance, plus an offseason Training day shaped by class year, trait and coach abilities. Some feel progression is opaque. | 4 traits (v1 values mapped), in-season XP and arrows, offseason Training Results with gains and trait upgrades after strong seasons (`progressRoster`, `growthMult`). | **On par** | Add a "why he grew" tag per line on Training Results (practice reps, snaps, trait, mentor) so it isn't a black box. |
| Redshirts | Assign manually. The 4-game rule (reported in guides). CFB 26: redshirting can raise transfer risk. | Redshirt protection under the 4-game rule (`rsProt`); playing-time risk exists separately. | **On par** | Warn on the depth chart when a protected redshirt is one game from burning. |
| Position changes | Allowed. Players must grow into the new spot. Forums say CFB 26 wipes dev caps on a change (reported). | Offseason step with suggested moves, once per year per player (`posMoves`, `PMV`). | **On par** | Show a projected overall at the new position before confirming. |
| Depth chart & injuries | Full depth chart. Wear & tear builds from hits during games and recovers at timeouts, quarters and halftime. Injuries can happen anytime. | Depth chart (auto or manual), wear by game with partial weekly recovery and a season floor, named injuries with week counts, 3 substitution styles, injured players default to Week off. | **On par** (simpler in-game wear) | Fine for phone. Optional: a "fresh legs" bar on the info card for your RB1 and QB in the 4th quarter. |
| Practice / training results | CFB 25/26 have no real weekly practice plan (player-facing progression is mostly automatic). CFB 27 adds a "tedious activity system" that players call padding (reported). | Weekly practice plan per group with injury-risk and recovery preview, hot or cold form, and a practice report (`PLAN`, `prepWeek`, `pracView`). | **Better** (meaningful and quick) | Keep it to one screen. Never add minigames that pad time. |

### 1d. League, calendar, postseason, history

| Area | Console | SD now | Gap | Recommendation |
|---|---|---|---|---|
| Schedule | Real schedules. You can edit the schedule and protected opponents, choose the number of conference games and where the title game is played. | Generated each season: 8 conference plus 4 non-conference, rivalry week last, one bye, no user editing (`genSched`). | **Weaker** | Honorable mention (not top 15): a preseason "pick 2 non-conference games" step with 3 tiers (home tune-up, home-and-home, neutral-site marquee), each changing revenue, grades and risk. |
| Rivalries & trophies | Rivalry rituals, trophy games, "trophy room". | Every school has a rival and an original trophy, all-time series, streak and last meetings on pre-game and in the trophy room (`55-awards.js` `rvRecord`, `rivalryLine`). Rivalry decision event. | **On par** | A trophy-hoist moment after a rivalry win (backlog #13). |
| Conferences & realignment | Real conferences. Custom conferences and realignment are possible (playoff bracket bugs reported after realigning). | 6 fixed conferences of 12. No realignment except the one-time v1 → 72 expansion (`expandLeague`). | **Missing** (low priority) | Later: an optional "realignment year" event every 4-6 seasons that moves 2 schools by prestige, announced as news. No editor needed. |
| Polls, committee, 12-team playoff, bowls | Polls, committee ranking from midseason, 12-team playoff (5 champions plus 7 at-large, top 4 byes in 25/26), named bowls. Complaints about the sim (top teams losing to small schools, weak teams making deep runs). | Media and Coaches polls, Committee ranking from week 9, 12-team playoff with correct seeding, bowls for 6+ win teams, bracket reveal event, projections (`40-weeks.js`, `96-awards-views.js`). | **On par / better** (reveal) | Keep sim realism tuned: check upset rate by rank gap in `engine-check` so we never get the console's "random sim" reputation (backlog #6). |
| Awards / top-player race | Heisman-style race and award winners at season end. Watch lists are thin (reported). | 8 original awards, a top-5 weekly watch with movement arrows, awards night with finalists, All-League and All-Conference teams, honours on players, awards in history (`55-awards.js`). | **Better** (a weekly race plus a night) | Add a mid-game "race moment": when your player has a huge game, the info card says "This is a Crown-race statement game". |
| Records & history | Program history, records, and a coach career page. NCAA 14 had a record book. | Season history, champions list, coach legacy, rivalry series, awards history, **but** records are only *your school's single-season* marks for 6 stats (`70-offseason.js` `S.rec`). | **Weaker** | **Record book** (backlog #9): single-game, single-season and career records for the school and league, with in-game "record broken" banners and coach milestones. |

### 1e. Game day and presentation

| Area | Console / Madden | SD now | Gap | Recommendation |
|---|---|---|---|---|
| Entrances | Team run-outs, rivalry rituals, mascots, fight songs. Madden adds seasonal broadcast intros (CFB 27 and Madden 27). | Entrance tier (Quick, Standard, Epic) from kickoff slot, rivalry, ranks and postseason. 3D tunnel run-out, crowd, lights, smoke, both shields. Always skippable, with a skip-intros setting (`gdIntro`, `g3IntroStart`). | **On par** visually, **weaker** in sound | Original "traditions" per school picked at dynasty start (e.g. lantern lighting, drum line, a flag run) as small 3D or CSS effects. No real-world rituals. |
| Crowd & home field / composure | Home field advantage ranked by stadium. Road composure: screen shake, hidden pre-play icons, moving play art when rattled. Loudness meter. | Crowd noise from prestige, tier, rivalry and night games causes road false starts. A composure meter swings on big plays and turnovers. "Shake" on big plays (`gdNoise`, `97-feel.js`). | **On par** in effect, **weaker** in what you see | **Road rattle on the play-call screen** (backlog #3): when you are rattled on the road, the "Coach likes" hint flickers or hides and the matchup glance blurs. It is the same idea expressed in our own UI. |
| Broadcast camera | TV angles, cutaways, sideline shots. | 3D broadcast camera that follows plays, plus a hero camera after TDs and picks (`g3Cam`). | **On par** (for a phone) | — |
| Scorebug | Madden 26 has network-style bugs per broadcast window (prime-time variants). | Custom scorebug with clock, down and distance, weather, composure meter and big-play wipes in school colours. | **On par** | Original window variants: a "night game" bug and a "postseason" bug skin, chosen by kickoff slot and round. |
| Commentary | Multi-crew commentary. **Repetition is the #1 presentation complaint** in CFB 25 and 26 reviews. Madden's lesson: commentary that knows the story (drive starters, possession summaries). | Text play-by-play ticker and log only. No booth voice or story lines. | **Missing** (as "booth") | **Booth lines** (backlog #5): a two-voice text booth with context (rivalry series, records, award race, streaks, composure) and a no-repeat memory. |
| Replays | Madden: replays on big plays, drive-starter replays (Madden 27). Players ask for more replays, even of ordinary plays. | None. | **Missing** | **Big-play replay** (backlog #12): re-stage the last big play in 3D from a second camera, one tap or automatic at epic tier. |
| Celebration | Madden 25: players race to the end zone together after turnovers. Madden 15 cut scripted celebrations for natural ones. | Hero camera plus pyro (epic tier only) after a TD or pick. Big-play wipe. No field storm, trophy or confetti. | **Weaker** | **Celebrations** (backlog #13): field storm after a home upset of a top-10 team, trophy hoist after rivalry wins, confetti after titles. |
| Sound | Full audio: crowd, band, fight songs, chants, commentary. | **No audio at all** (no WebAudio, no haptics). | **Missing** | **Synthesized sound and haptics** (backlog #7): procedural crowd swell, whistle and drum hits, plus phone vibration on TDs and turnovers. No recorded assets. |
| Halftime | Madden reviews ask for a real halftime show. CFB 27 adds "enhanced halftime updates". | Halftime report with line score, stat sheet, leaders, weather and who receives. | **On par** | **Halftime adjustments** (backlog #10): choose 1 of 3 adjustments, plus an around-the-league scores strip. |

### 1f. Play calling, sim, flow, settings

| Area | Console | SD now | Gap | Recommendation |
|---|---|---|---|---|
| Play calling | Full playbooks and formations, audibles, hot routes, ask-the-coach suggestions, timeouts, 2-point tries, onside kicks, clock management. | 5 offensive and 4 defensive calls, punt and FG with make %, a "Coach likes" hint, coach's pick, 3 tempos, matchup glance. **No timeouts, 2-point tries, onside kicks or kneel-downs.** | **Weaker by design** (phone), but **missing late-game levers** | **Late-game kit** (backlog #11): timeouts, a 2-point try, onside kick and "kill the clock", offered only when they matter. |
| Sim options in game | Sim the game or parts of it (Super Sim). Its logic draws criticism (sim results that feel random). | "Sim drive" and "Sim to end". | **Weaker** | **Sim granularity plus Big Moments mode** (backlog #1). |
| Sim across weeks | Sim week by week, or advance to a chosen point (players sim to the first committee ranking, for example). | One-tap "Sim" per week, then the recap. There is no "sim to week X" or "sim to end of the regular season". | **Weaker** | **Sim ahead with smart stops** (backlog #2). |
| Weekly news & storylines | Ticker and news items. Players ask for a weekly "morning show" built on their dynasty's data (reported). | About 30 news templates (results, upsets, commits, flips, injuries, AD, awards, playoff), weekly decision events with 7 kinds, and a swipeable recap. | **On par / better** for a phone, **weaker** in narrative | **Storylines** (backlog #8): story arcs that build over weeks and pay off. |
| Offseason flow | Many staged weeks: players leaving, portal, recruiting, training, position changes, carousel. Players find it long. | 7 swipe steps plus 4 portal and recruiting weeks, all in one walk-through (`OFFSTEPS`). | **Better** (faster) | Add a "skip to new season" button that runs assistants for the portal weeks. |
| Difficulty / sliders | 4 difficulty levels plus dozens of gameplay sliders (community sets for realism). Player and XP sliders. No recruiting slider (reported). | 4 levels (Rookie → Legend) as a rating edge, a clock setting, firing on or off, portal cap, progression speed (`DIFF`, `SET0`). | **Weaker** (fine-tuning) | **Phone sliders** (backlog #6): five plain sliders such as Upsets, Injuries, Recruiting rivals, Growth and CPU aggression. |
| UI pace | Menus called slow and laggy. Lists you scroll over and over (players asked to hide commits). Hours of play before the first kickoff. A season with recruiting and played games takes many hours. | About 5-6 taps a week when simming. A season in about 6-10 min if you sim everything. Recruiting filters and assistants. Instant views. | **Better** | Protect it: every new feature must add 0 taps to the default weekly loop (an acceptance rule in every backlog item). |
| Road to Glory (where relevant) | A single-player career inside the dynasty world with a spotlight on one athlete. | None. Spotlights exist only through player of the game, awards and honours. | n/a | Later: "Follow a player" pin. One player's season story appears in the recap (stat line, award race, draft buzz). It borrows RTG's emotional hook without a second mode. |

---

## 2. Feel findings

### What players and critics praise
- **Pageantry and atmosphere.** Reviewers single out the run-outs, crowd, rivalries and home-field
  effects ("the pageantry and speed of gameplay"). CFB 26 reviews say "the greatest show on turf"
  because of rivalries and Dynasty.
- **The career arc pulls you back.** Coach progression and building a program "keep pulling the reviewer
  back". "Cancel any summer commitments" (CFB 25 review).
- **Recruiting depth.** When it works it feels like real program-building: discovering gems, losing a
  battle, the signing-day reveal.
- **Faster tempo than Madden.** Several reviews note that college games feel quicker and livelier.

### What they complain about
- **Recruiting grind.** "The real grind… you might be doing this for a while until you even get to an
  actual game." "Lost in the micromanagement weeds." Players describe a choice between "mind-numbing manual
  grind or watching your program fail". They ask for less friction so they can play more games per session.
- **Slow, laggy menus** and repeated list scrolling (hide committed players, please).
- **Repetition.** Commentary lines wear out quickly and even contradict each other. Crowd animations
  and music loops repeat.
- **Sim logic that feels random.** Top teams losing to small schools, weak teams making deep playoff
  runs, so players stop trusting the season.
- **Opaque systems.** Dealbreakers that feel arbitrary, retention persuasion that doesn't hold, hiring
  coordinators blind, position changes that silently wipe development (reported).
- **A static carousel.** Fans remember NCAA 14's carousel as alive. CFB 25's offers feel capped and
  patternless (reported).
- **Padding.** CFB 27 forum posts call a new weekly activity system "padding" (reported).

### What this implies for Saturday Dynasty
1. **Our pace is the advantage.** The console's top complaint (grind, slow menus) is the place we already
  win. Every addition must keep the default weekly loop at about 5-6 taps. Depth should be *opt-in*
  (tap into it) and never a toll you have to pay.
2. **Atmosphere is where we are thinnest.** We have the 3D stadium but no sound, no booth, no replay and
  few celebrations. Cheap, original presentation (synthesized audio, text booth, celebrations) gives the
  biggest jump in *feel* for each line of code.
3. **Make every system readable.** Show odds and reasons in one line (dealbreaker why, stay odds, why he
  grew). This turns the console's "opaque" complaints into our strength.
4. **Variety beats volume.** A no-repeat memory for booth lines, headlines and events matters more than a
  bigger bank of lines.
5. **Trust the sim.** Calibrate upset rates against rank gaps and expose a slider. The season has to feel
  earned.
6. **Let the world move without you.** A living carousel, CPU coach news and storylines make the league
  feel alive between your games, which is the NCAA 14 nostalgia.

---

## 3. Prioritised backlog (top 15, ranked by player impact ÷ effort)

Scale is 1-5 for impact (I) and effort (E); score = I/E. Every item also has to pass these shared
acceptance rules:
(a) `node tools/build.mjs && node tools/smoke.mjs 3 && node tools/test-v1-save.mjs` pass.
(b) New state goes in through `onUpgrade` only.
(c) The default sim loop still takes ≤ 6 taps a week.
(d) No console errors in a 390x844 Playwright pass.
(e) Original names only.

**1. Sim to quarter or half, plus a "Big Moments" mode** (I5 / E2, score 2.5)
- *Build*: add "Sim to half" and "Sim to end of quarter" next to Sim drive. Add a game-day option
  "Big Moments only": the game auto-sims drives (with `simDrive`) until a trigger fires. Triggers: 4th
  quarter within 8 points, opponent in your red zone, your red-zone trip, 2-minute warning of either
  half, overtime. Then it hands you the play call with a banner ("Big moment: 4th quarter, down 3").
- *Where*: new `src/js/97b-moments.js`. Add buttons through the `.tools` row in `gdGameView`
  (`94-gameday-ui.js`, small local edit). Add actions in `act` (`95-actions.js`) or in a `gdAct`
  extension. The option lives in `S.opt.moments` (added by `onUpgrade`) and is listed in `gdOpts`.
- *Accept*: from kickoff, Big Moments plays the user's first snap only at a trigger. Over 50 headless games,
  results match the full-sim score distribution within noise (`engine-check`). The 3D layer still gets a
  `play` emit only for snaps that are shown.
- *Status*: done on branch `claude/big-moments-sim-ahead` (`src/js/97b-moments.js`, `tools/test-moments.mjs`,
  `tools/pw-moments.cjs`). Sim to end of Qn / Sim to half sit in the tools row (Q1 shows both, Q2 only Sim to half,
  Q3-Q4 only Sim to end of quarter, none in OT). Between moments the play cards give way to one "Next big moment"
  button; the auto-sim calls snaps one at a time (the same auto callers `simDrive` uses) so a moment that starts
  mid-drive is caught. Simmed snaps set `g.ns` and `play()` skips the emit.

**2. Sim ahead with smart stops** (I5 / E2, score 2.5)
- *Build*: a hub sheet with "Sim to…": next ranked or rivalry game, the first committee ranking, the end
  of the regular season, or signing day. It sims weeks in a loop and stops early on anything that needs
  you: a weekly event with a real cost, a commit flipping away, a starter injured 3+ weeks, AD hot-seat
  news, a decision on a visit you booked. Recaps fold into one combined "while you were away" card.
- *Where*: new `src/js/96b-simahead.js` using `uGame`, `act('sim')` logic and `completeRound`. Stops
  hook into `emit` events (`roundDone`, `userGameDone`). Add one hub button next to SIM in
  `ctaBar` (`90-views.js`, one-line edit).
- *Accept*: "Sim to end of regular season" from Week 1 takes ≤ 3 taps when nothing important happens and
  stops on a forced injury in tests. The combined recap lists every result.
- *Status*: done on branch `claude/big-moments-sim-ahead` (`src/js/96b-simahead.js`, `tools/test-simahead.mjs`).
  Targets: next ranked or rivalry game, first committee ranking, end of regular season, early signing day. Costly
  events = the banged-up starter and rivalry week (the booster dinner is skipped harmlessly, so it does not stop the
  run). Recap state is UI only, so it is not kept across a reload.

**3. Road rattle on the play-call screen** (I3 / E1.2, score 2.5)
- *Build*: when your composure is below the "rattled" level on the road, the "Coach likes" badge hides on
  random snaps, the matchup glance blurs (CSS filter), and the play cards jitter slightly for 600 ms. A
  "Settle down" cue appears after a good play. Respect reduced motion.
- *Where*: `97-feel.js` (owner file). Read `g.cmp` and `g.cn` in a render helper called from
  `gdGameView` (the `momb` line already calls `flMeter`). CSS goes in the feel CSS block.
- *Accept*: forcing `g.cmp[u]=-80` at an away game shows the effect. A home game or neutral site shows
  none. `prefers-reduced-motion` turns the jitter off.
- *Status: done on branch `claude/rattle-moves-booth`.* `flRattle`/`flRtVis` and a `play` hook in `97-feel.js` (section 2b), three small
  edits in `gdGameView`, CSS in the feel block. "Coach likes" hides on a seeded 35-75% of snaps (more when shaken),
  so it does not flicker on re-renders; the jitter plays once per snap; the "Settle down" cue follows a first down,
  8+ yard gain, score, takeaway, sack or stop. All state is UI-only. Tests: `tools/test-rattle.mjs`, phone pass
  `tools/pw-feel2.cjs` (it also checks the jitter is gone under emulated reduced motion).

**4. "Three moves" recruiting card on the hub** (I4 / E2, score 2.0)
- *Build*: the hub card ranks this week's 3 highest-value recruiting actions (visit a Top-3 target at your
  home game, sway a wavering verbal, drop a locked-out prospect, scout a possible gem at a need position).
  Each comes with a reason and a single-tap "Do it" button. Hides when assistants are on.
- *Where*: extend `flHubRecruit` (`97-feel.js`) or `recruitHubCard` (`91-recruit-views.js`). Score
  actions with `needMap`, `swayOdds`, `visitCtx` and `stakeMult`, and run them through the existing
  `recruitAct` paths.
- *Accept*: each move takes 1 tap and shows a toast with its result. Over 3 headless seasons, a coach who
  takes only the "three moves" signs a class within about 10 ranks of the assistants' class.
- *Status: done on branch `claude/rattle-moves-booth`.* `flMoves`/`flMvCard`/`flMvAct` in `97-feel.js` (section 3b), appended by
  `flHubRecruit` and also on the offseason recruiting step (one-line edit in `91-recruit-views.js`). Move types:
  visit, hold a verbal, flip, drop (locked out, locked elsewhere or a hopeless long shot), scout a possible gem at
  a need, go after a winnable need fit, offer several need fits, ease off a safe verbal. Only prospects who raise
  the class score above a depth signing are chased. Three a week; done moves stay on the card. State `S.fl.mv`.
  `tools/test-moves.mjs` runs a seeded league twice (assistants vs three moves only). Iowa State (prestige 70),
  seed 7: assistants #12/#10/#12, three moves #19/#13/#15. Across 27 runs (8 seeds × 3 to 5 schools) the
  three-moves class averages about 4-5 ranks behind. Low-prestige schools (Kansas, 63) sometimes trail by about 11.

**5. The booth: context-aware text commentary** (I4 / E2, score 2.0)
- *Build*: a two-voice text strip ("play-by-play" and "analyst") under the ticker, with lines from
  original templates fed by context: rivalry series (`rivalryLine`), streaks, award race (`awWatch`),
  records near, composure swings, weather changes, a recruit visit in the stands. A ring buffer of the last
  40 template ids blocks repeats in a game, and per-season counters cut how often a line can come back.
- *Where*: new `src/js/97c-booth.js`. Listen on `on('play', …)` and write to `g.booth`. Render with one
  call inside the `tick` block of `gdGameView`.
- *Accept*: in 20 simulated user games, no template repeats inside a game. At least 25% of lines mention
  context such as names, the series or the race. All text goes through `esc()`.
- *Status: done on branch `claude/rattle-moves-booth`.* `src/js/97c-booth.js` (185 original templates, 107 of them context-fed), one call in `gdGameView`'s
  tick block. No repeats inside a game (per-game list plus the 40-id ring). Per-season caps are 8 for plain lines
  and 4 for context lines. They are hard for analyst lines and soft for calls of real plays, so the booth never goes
  silent late in a season. State `S.bth`, `g.booth`. `tools/test-booth.mjs`: 20 games, about 33 exchanges a game,
  no repeats, 42-45% of lines from context templates (12-14% name the series, a streak, a race, a record, the
  weather, composure, recruits or the score), names escaped.

**6. Phone sliders and sim-realism calibration** (I3 / E1.5, score 2.0)
- *Build*: five plain sliders in league settings: *Upsets* (spread of game variance), *Injuries*
  (multiplier), *Recruiting rivals* (CPU interest strength), *Player growth*, *CPU aggression* (4th-down
  and deep-shot rates). Add a tools check that prints upset rates by rank gap and keeps "Standard"
  in a realistic band.
- *Where*: `15-program.js` `SET0` (add keys through `onUpgrade`) and `setting(k)`. Apply them in `injure`
  (`35-roster.js`), `rMult` (`50-recruiting.js`), `gameEdge` or the `quickGame` variance (`30-engine.js`,
  small local edit). Put the calibration in `tools/engine-check2.mjs`.
- *Accept*: at default values, results are identical to today on seeded runs. "Upsets: Low" cuts unranked
  over top-10 wins by at least 40% over 5 seasons.
- *Status*: done on branch `claude/sliders-sound`. `src/js/16-sliders.js` (five 0-4 sliders, 2 = Standard, keys
  in `SET0`), applied in `play`/`autoOff`/`goCall`, the two injury rolls, `growthMult` and the CPU interest
  line of `recruitWeek`. `tools/test-sliders.mjs` proves seeded identity at Standard against the pre-slider
  build and the 40% cut (measured: 3.0% to 0.7% over 3 seeds x 5 seasons); `tools/engine-check.mjs` prints
  the upset table by rank gap. CPU aggression covers other teams only, not the user's auto play-caller.

**7. Synthesized sound and haptics** (I5 / E3, score 1.67)
- *Build*: a WebAudio layer with no audio files. Crowd bed (filtered noise) whose loudness follows
  `g.cn` and momentum. A swell and roar on big plays. A whistle chirp at the snap end. A drum-line stinger
  on TDs (synthesized percussion, an original rhythm, no fight-song melodies). Entrance swells. Add
  `navigator.vibrate` pulses on TDs, turnovers and the final whistle. Settings: Sound on/off (default
  on after the first tap), Haptics on/off.
- *Where*: new `src/js/98-sfx.js`. Hook `on('play')`, the intro start and end, and the `done` action.
  Inert in Node (guard `typeof AudioContext`).
- *Accept*: no sound before a user gesture (autoplay policy). CPU cost is under 1 ms per frame on a mid
  phone. Muting stops everything instantly. Tests stay green.
- *Status*: done on branch `claude/sliders-sound`. `src/js/98-sfx.js` (WebAudio only; crowd bed, roar,
  whistle, percussion stinger and entrance cadence, haptics; `S.opt.snd` / `S.opt.hap`). It runs no code per
  frame: levels are AudioParam ramps and state is synced once per tap. Checks: `tools/test-sfx.mjs`
  (headless, with and without a stand-in AudioContext) and `tools/pw-sound.cjs` (390x844, measures the
  output with an analyser). Not yet checked by ear on a real phone, so the mix may want tuning.

**8. Weekly storylines and headlines** (I4 / E2.5, score 1.6)
- *Status*: **done on branch `claude/storylines`**: `src/js/61-stories.js` (eight arc kinds: unbeaten watch, hot seat,
  crown race, rivalry week, recruit battle, Cinderella, bubble watch, award race), cards on the first recap page, a hub
  line, `S.st` via `onUpgrade`. Proven by `tools/test-stories.mjs`; phone shots from `tools/pw-stories.cjs`.
- *Build*: story objects with a state that build across weeks: "Unbeaten watch", "Hot seat rumblings",
  "Crown race duel", "Rivalry trash talk", "Recruit battle with X", "Cinderella". Each opens, escalates
  and pays off with 1-2 headline cards per week in the recap and a hub line. The arc ends with a payoff
  card ("The streak ends at 9").
- *Where*: new `src/js/61-stories.js` with `on('roundDone')` and `on('endSeason')`. Store in `S.st`
  (`onUpgrade`). Show it through `flShowSteps` and `flShowBody` (`97-feel.js`).
- *Accept*: over a simmed season, at least 3 arcs open and close. No headline template repeats inside a
  season. It adds no taps (it rides the existing recap).

**9. Record book and milestone banners** (I3 / E2, score 1.5)
- *Build*: single-game, single-season and career records for your school and the league (pass, rush,
  receiving yards and TDs, sacks, picks, team points). Coach milestones (wins 50/100/200, first ranked win,
  first title). Mid-game banner: "Record! 312 rushing yards breaks the school mark". A Record Book tab in
  the history room.
- *Where*: new `src/js/56-records.js` using `on('userGameDone')` (game box from `mergeStats`) and
  `on('endSeason')`. Keep the old `S.rec` for reading. Store in `S.rb`. Show the banner through the
  `UI.flash` wipe. Add a tab in `histSeg` (`92-program-views.js`).
- *Accept*: a v1 save gains an empty record book filled from the existing `S.rec`. A forced 300-yard game
  sets a record and shows a banner once.
- *Status*: done on branch `claude/record-book` (`src/js/56-records.js`, `tools/test-records.mjs`,
  `tools/pw-records.cjs`). Books open with program history from before the dynasty so a record means
  something on day one; CPU lines come from the awards module's stars (`starGame` hook). Also shows each
  past season's stat line on the player card. Not done: no XP or recruiting effect for records.

**10. Halftime adjustments and around-the-league scores** (I3 / E2, score 1.5)
- *Build*: at halftime, pick 1 of 3 adjustments made from first-half stats (e.g. "Commit to the run",
  "Protect the QB", "Bracket their WR1"). Each gives a second-half modifier and a visible trade-off. A
  scores strip shows other ranked games by quarter (from the same round's quick results) and a live
  "playoff picture if it ended now" line.
- *Where*: the half block in `gdGameView` plus `gdAct` (`94-gameday-ui.js`). Apply the modifiers in
  `flPre` (`97-feel.js`). Pre-sim other games when the user's game starts (`roundGames`, `quickGame`) and
  reveal them by quarter.
- *Accept*: an adjustment changes second-half rates in 200 headless games in the stated direction. The
  strip never shows a final before your game is final.
- *Status*: done on branch `claude/halftime-latekit` (`src/js/97d-latekit.js`, `tools/test-latekit.mjs`, `tools/pw-latekit.cjs`).
  Seven adjustments (Commit to the run, Spread them out, Protect the QB, Ball security, Load the box, Bracket
  (their top receiver, by name), Bring the heat); the halftime card offers the best offensive fix, the best defensive fix and the
  best of the rest from first-half numbers, each with its "why", gain and trade-off. Applied through one call in
  `flPre`, second half and OT only (`g.adj`). The rest of the round is simmed at kickoff (`htStart`, stored compactly in
  `g.ard`, applied on `userGameDone` with the same `quickGame` emit), revealed through the last finished quarter of your
  game: on the halftime report, folded under "Around the league" during play, finals only once you are final. The
  "If it ended now" line names the bye teams, your seed and ranked teams trailing right now. Over 200 headless games
  every adjustment and its trade-off move the stated way.

**11. Late-game decision kit** (I4 / E3, score 1.33)
- *Build*: 3 timeouts per half (stop the clock, reset composure a little), a 2-point try after TDs, an
  onside kick (low odds, higher when trailing late), and "Kill the clock" (kneel or run) when leading
  late. The options show only when relevant, so normal snaps stay clean.
- *Where*: `30-engine.js` (small, local: the PAT path and kickoff in `play` and `tick`), plus a UI row in
  `gdGameView`. CPU logic for timeouts and 2-point tries goes in `autoOff` and `autoDef`. New game fields
  (`g.to`) are defaulted in `gdFill`, so live games in old saves keep working.
- *Accept*: no change in headless season results beyond noise (CPU uses them rarely). A live save from
  before the change resumes. A 2-point try succeeds about 45% of the time, an onside kick about 10-15%.
- *Status*: done on branch `claude/halftime-latekit` (same files). `g.to` (3 a half, reset in `tick`), `g.tc`/`g.ck`
  (timeout stops the clock: the next snap only costs the play), `g.lk` (a pending try or kickoff), all defaulted in
  `gdFill`. After your touchdown in the 4th (within 16) or the first OT the cards give way to Extra point / Two-point
  try; trailing after a 4th-quarter score, to Kick it deep / Onside kick; "Coach likes" follows a plain chart. Leading
  late: Take a knee (says when it runs the clock out) and Bleed the clock; Timeout when the clock is running late in a
  half, or when you are rattled (it also steadies composure). Big Moments treats a pending decision as a moment. The CPU
  uses the same chart, timeouts in `autoOff`/`autoDef`, in the games you watch; quiet sims keep the old game, so seeded
  seasons match the previous build game for game (a try reuses the extra point's single roll). Two-point tries 45%,
  onside kicks 12% over 6,000 seeded tries.

**12. Big-play replay in 3D** (I4 / E3, score 1.33)
- *Build*: keep the last big play's descriptor (the `emit('play')` payload). A "Replay" chip on the
  big-play wipe re-stages it with a different camera (end-zone or sky view) at 0.6x speed. Auto-replay
  once on epic-tier TDs (skippable). The 2D fallback shows an animated path replay.
- *Where*: `98-g3-4-plays.js` (`g3PlayStart` already builds choreography from the descriptor) and
  `98-g3-5-fx.js` (a new camera mode). Store `G3.last`. Add the chip in the wipe markup.
- *Accept*: a replay doesn't change game state or the clock. Draw calls stay within the current budget
  (`__G3.stat`). A tap skips it immediately.

**13. Celebrations: field storm, trophy hoist, confetti** (I4 / E3, score 1.33)
- *Status*: **done on branch `claude/celebrations-coords`** (`src/js/97d-celebrate.js`, `tools/test-celebrate.mjs`,
  `tools/pw-celebrate.cjs`). All three moments are drawn in CSS, so the flat field and the 3D view share them:
  a card above the final score (three players in celebration poses, the crowd, the trophy, a champions banner)
  plus an overlay on the field (fans on the turf, confetti). The title moment takes the place of the old `.champ`
  trophy card. Simmed games get one card in the weekly show and a tag on the hub result. The storm plays only
  after a home win, never at a neutral site, over a top-10 team ranked above you at kickoff (`celCalc`). One tap
  clears a celebration and Continue never waits for one. Not built: the 3D crowd lerp and 3D player poses
  (Three.js could not be loaded to test them); the 3D final only gains its existing confetti for storms and
  rivalry wins.
- *Build*: a home upset of a top-10 team ends with fans flooding the field (crowd instances lerped
  onto the turf in 3D, or a CSS crowd surge in 2D). A rivalry win shows a trophy-hoist card with the
  original trophy name and series record. Titles get a confetti burst and a "champions" banner. Players
  get 2-3 original celebration poses.
- *Where*: `98-g3-3-players.js` (poses), `98-g3-5-fx.js` (storm and confetti), and the final block in
  `gdGameView` (trophy card using `rivalryRec`).
- *Accept*: the storm only plays under its exact condition. Every sequence can be skipped. Frame time on
  the phone check stays inside the current budget.

**14. Living coaching carousel and in-season interest** (I4 / E3, score 1.33)
- *Status*: **done on branch `claude/living-carousel`** (`src/js/71-carousel.js`, `tools/test-carousel.mjs`,
  `tools/pw-carousel.cjs`). The step is registered from the file's `onUpgrade`, because `offStep` loads later.
- *Build*: CPU head coaches with names and a reputation (reuse `coachName` from `55-awards.js`). CPU ADs
  fire coaches after bad years, and hires show in the news. From week 10, if you're overachieving, 1-2
  bigger schools "reach out" (hub card: Listen / Not interested; listening slightly lowers security at
  your school). At season end the carousel step becomes a live board: jobs fill each time you tap
  "Next day" (3 days), so hesitation costs you.
- *Where*: new `src/js/71-carousel.js` with `on('roundDone')` (interest) and `on('endSeason')` (CPU
  moves). Store in `S.cc2`. Replace the carousel `offStep` content at `at:100` through `offStep` (same key).
- *Accept*: over 5 simmed seasons, at least 6 CPU coaching changes a year show in the news. Offers never
  include a job that already filled. A fired user still always gets at least one offer.

**15. Coordinators lite** (I4 / E4, score 1.0)
- *Status*: **done on branch `claude/celebrations-coords`** (`src/js/16-staff.js`, `tools/test-coords.mjs`,
  `tools/pw-celebrate.cjs`, `test-program.mjs` extended). Differences from the plan below: the hire step is
  `offStep({k:'staff',at:95})`, just before the carousel, because the carousel's Stay / Take job buttons start
  the next season; a chair left open is filled from within when the season starts. A coordinator who is hired
  away takes a real job on the carousel board. Payroll is capped at 30% of the yearly budget. Engine effect:
  the perks reach the user's games only, through `gameEdge`; default staff add 0.4 rating points a side, and
  24 seeded three-season dynasties won 53.6% with staff against 51.8% without.
- *Build*: an OC and a DC, each with a name, one archetype (e.g. Play-caller, Developer, Recruiter) and two
  visible perks that feed `coachBonus` keys (`gameOff`, `growth`, `recruitHours`…). Salary comes from the
  budget. They level with wins. After a strong season, other schools may poach them (you get a recruiting
  bump for your "coaching tree"). Hire from 3 candidates in a new offseason step. Nothing hidden: you see
  every perk before hiring.
- *Where*: new `src/js/16-staff.js`. Wrap `coachBonus` once (keep the original reference and add staff
  effects). Store in `S.staff` (`onUpgrade`: v1 saves get two default coordinators). Add
  `offStep({k:'staff',at:105})` and a staff segment in `programView`.
- *Accept*: `coachBonus('gameOff')` includes the OC perk. Poaching happens only after a 9+ win season.
  `test-program.mjs` is extended. Old saves load with default staff.

**Honorable mentions (next tier):** preseason non-conference scheduling picks; "Follow a player" (a light
Road to Glory touch); original per-school traditions in entrances; a realignment-year event; a
"stay odds" readout for retention; "why he grew" tags on Training Results; a dealbreaker "why" line.

---

## 4. Where Saturday Dynasty is already better (keep it that way)

- **Pace.** About 5-6 taps per simmed week and a season in minutes, against hours of menus and recruiting
  before the first console kickoff. Assistants and plans that carry over remove the recruiting grind.
- **A meaningful, quick practice plan** with risk and recovery preview and hot or cold form. The console
  games have nothing like it (and CFB 27's new activity system is called padding).
- **NIL and budget** that already work the way CFB 27 is only now introducing (program funds for NIL,
  facilities and staff, recruit NIL, retention NIL, promises).
- **One swipeable weekly recap** with a dramatic Top 25 countdown, grade moves, recruiting movement and the
  playoff picture, instead of several separate screens.
- **A weekly award race plus an awards night with finalists**, a bracket reveal event, All-League teams
  and rivalry series records on the pre-game. All of these are moments the console games mostly show as
  menus.
- **Readable entrance tiers** that scale with the game's stakes and are always skippable.
- **Old saves keep working forever**, against console dynasties that end with each yearly release and a
  30-season cap in CFB 25.

---

## Sources

Official and press coverage (read through search results; full pages could not be fetched here):
- https://www.ea.com/games/ea-sports-college-football/college-football-26/news/cfb26-campus-huddle-dynasty-deep-dive
- https://forums.ea.com/blog/college-football-game-info-hub-en/college-football-26---dynasty--team-builder-deep-dive/12281660
- https://www.ea.com/news/college-football-25-dynasty-deep-dive
- https://www.ea.com/games/ea-sports-college-football/college-football-27/news/college-football-27-dynasty
- https://clutchpoints.com/gaming/college-football-27-dynasty-details
- https://www.cbssports.com/college-football/news/ea-sports-college-football-26-dynasty-mode-deep-dive-exploring-the-biggest-changes-and-updates
- https://www.cbssports.com/college-football/news/ea-sports-college-football-25-dynasty-mode-in-depth-look-at-coaching-carousel-transfer-portal-and-more
- https://www.operationsports.com/college-football-26-dynasty-mode-analysis-and-breakdown
- https://www.destructoid.com/college-football-26-dynasty-features-dynamic-dealbreakers-better-coach-control-and-more/
- https://butwhytho.net/2025/06/college-football-26-dynasty-dealbreakers/
- https://sports.yahoo.com/article/college-football-26-dynasty-mode-210836424.html
- https://x.com/MisterCiv/status/1937536247234482396
- https://www.allgamingfree.com/News/cfb-26-dynasty-guide-5-coaching-staff-tips-every-player-must-know.html
- https://www.dexerto.com/gaming/college-football-25-coach-archetypes-explained-how-it-works-best-options-more-2829797/
- https://uproxx.com/sports/dynasty-mode-ea-sports-college-football-25-review/
- https://www.gamesradar.com/games/sports/college-football-25-recruiting-guide
- https://www.ea.com/games/ea-sports-college-football/college-football-25/tips-and-tricks/college-football-25-dynasty-mode-recruiting-tips
- https://dexerto.com/gaming/college-football-25-red-and-green-diamonds-explained-in-dynasty-2833540
- https://www.videogamer.com/guides/ea-sports-college-football-25-development-traits
- https://ea.com/games/ea-sports-college-football/college-football-25/tips-and-tricks/college-football-25-wear-and-tear-tips
- https://sportskeeda.com/college-football/how-redshirt-college-football-25-the-ultimate-guide-player-growth
- https://www.ea.com/games/ea-sports-college-football/college-football-25/gameplay
- https://www.ea.com/news/welcome-to-college-football-25
- https://www.si.com/college-football/ea-sports-college-football-toughest-stadiums
- https://www.gamesradar.com/games/sports/college-football-25-sliders
- https://www.destructoid.com/all-college-football-25-difficulty-modes-explained/
- https://www.sportskeeda.com/college-football/news-5-underwhelming-features-ea-sports-college-football-25-ft-dynasty-super-sim-logic
- https://dexerto.com/gaming/college-football-25-devs-respond-to-dynasty-sim-logic-and-recruiting-issues-2833755
- https://sportskeeda.com/college-football/college-football-25-vs-ncaa-14-biggest-differences-key-features-updates
- https://gameinformer.com/b/features/archive/2013/07/09/the-ncaa-football-14-dynasty-recruiting-guide
- https://s204.q4cdn.com/701424631/files/doc_news/2013/07/1/775810.pdf
- http://www.megabearsfan.net/post/2022/08/01/The-Humanity-of-EA-NCAA-Football-Recruiting.aspx

Reviews (feel and pace):
- https://www.gamesradar.com/games/sports/college-football-26-review
- https://gamesradar.com/games/sports/college-football-25-review
- https://www.gameinformer.com/review/ea-sports-college-football-26/a-sophomore-sensation
- https://gamingbolt.com/ea-sports-college-football-26-review-homefield-advantage
- https://waytoomany.games/2025/08/02/review-ea-sports-college-football-26/
- https://www.tomsguide.com/gaming/ea-sports-college-football-26-review
- https://comicbook.com/gaming/news/college-football-26-review-ea-sports
- https://www.avclub.com/whoa-nellie-ea-sports-college-football-26-avoids-a-sophomore-slump
- https://www.galaxus.nl/en/page/38781
- https://cogconnected.com/review/ea-sports-college-football-26-review/
- https://charlieintel.com/games/college-football-25-review-333271
- https://shacknews.com/article/140606/ea-sports-college-football-25-review
- https://operationsports.com/ea-sports-college-football-25-review-maddens-shadow-cant-dim-this-promising-recruit

Madden presentation:
- https://www.ea.com/games/madden-nfl/madden-nfl-27/news/madden-27-sights-and-sounds
- https://www.operationsports.com/new-scorebugs-in-madden-26-add-to-presentation
- https://insider-gaming.com/new-madden-25-presentation-features-detailed/
- https://ea.com/news/new-feature-presentation
- https://forums.ea.com/discussions/madden-nfl-26-general-discussion-en/broadcast-presentation-please/12475106
- https://bleacherreport.com/articles/1853785-madden-25-ps4-review-gameplay-impressions-analysis-of-features-and-option

Player forums (complaints and wishes; treated as anecdotal):
- https://forums.ea.com/discussions/college-football-26-dynasty-en/dynasty-feedback--observations-long/12365197
- https://forums.ea.com/discussions/college-football-26-dynasty-en/recruiting-ui-and-ai-logic-are-unacceptable/13071098
- https://forums.ea.com/discussions/college-football-25-dynasty-en/recruitingtransfer-portal-issues-that-need-fixing/7090618
- https://forums.ea.com/discussions/college-football-25-dynasty-en/notes-to-improve-dynasty-mode-in-ncaa-26/11851622
- https://forums.ea.com/discussions/college-football-25-dynasty-en/re-dynasty-sim-engine-is-unplayable/7117532
- https://forums.ea.com/discussions/college-football-25-dynasty-en/please-update-coach-hiringcarousel/7094140
- https://forums.ea.com/discussions/college-football-25-discussion-en/the-coaching-market-%E2%80%94-a-full-rebuild-of-the-coaching-carousel/13704657
- https://forums.ea.com/discussions/college-football-25-discussion-en/presentationcommentaryupdates/7038933
- https://forums.ea.com/discussions/college-football-26-dynasty-en/the-future-of-immersion-college-gameday-ai-podcast-for-my-dynasty/13191443
- https://forums.ea.com/discussions/college-football-27-dynasty-en/dynasty-frustrations/13607973
- https://forums.ea.com/discussions/college-football-25-dynasty-en/cfp-bracket-isnt-accurate-on-dynasty-mode-when-you-realign-conferences/7111794
- https://forums.ea.com/discussions/college-football-26-discussion-en/college-football-27-suggestions-for-improved-gameplay/13240037
