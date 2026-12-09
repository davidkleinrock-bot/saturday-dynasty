# Dynasty build plan (v2)

Source: the owner's write-up on how console college football Dynasty plays (setup, hub, week flow,
recruiting, practice/progression/roster, game day, play calling; later sections still being written).
We take the *feel and structure*, never the branding, and fit it to a phone game you can play in a few
minutes between classes. Where the console game is slow or tedious (players complain about slow menus,
"useless" recap screens), we make it quick and punchy.

The v1 game already has: 40 fictional schools in 4 conferences, 12-game season, conference title games,
an 8-team playoff + one bowl, a live play-calling game with scorebug, recruiting with weekly hours,
pitches and visits, weekly events, an offseason walk-through (recap, departures, signing day,
progression, coaching carousel), coach legacy and upgrades, cloud + local saves.

## Workstreams (each owned by one builder; file ownership in brackets)

### A. League, calendar and postseason  [10-teams.js, 20-season.js, 40-weeks.js, schedule/poll/standings views]
- Replace the 40 fictional schools with **72 schools named for states and places** (e.g. Georgia, Alabama,
  Texas, Ohio State, Michigan, Oregon, Penn State, Florida State...), each in real school colours (two hex
  colours), a 2-4 letter shield abbreviation that is plain lettering (not a school's logo lettering), a
  region, and a starting prestige that roughly reflects the program. **No nicknames or mascots**: the `m`
  field becomes '' and nothing in the UI should print a mascot or leave a stray space where one was.
  Skip schools whose names are not place names (people's names, acronyms, religious names, academies).
- **6 conferences of 12** with original names (not real conference names). Rivalries with original
  trophy names (existing TROPHY idea), one per pair where it makes geographic sense.
- **Calendar**: Week 0 + Weeks 1-13 with one bye week per team, 12 games (8 conference + 4 non-conference),
  rivalry games late in the year; conference championship week; bowl season; then offseason.
  Generalise every place that assumes 40 teams / 4 conferences / 12 weeks / `Math.floor(i/10)`.
- **12-team playoff**: five highest-ranked conference champions + seven at-large; top four champions get
  byes; first round at the higher seed; then quarterfinals, semifinals, title game. Named bowls (original
  names) for every other bowl-eligible (6+ wins) team, CPU games included; the user plays theirs.
- **Polls**: a Media poll and a Coaches poll (same model, different noise/voters), and a separate
  **Playoff Committee ranking** published from midseason (after week 9). Top 25 view gets a switch between them.
- **Bowl projections** and every school's schedule viewable.
- **Old saves**: on upgrade, rename the 40 v1 schools to place-name schools (keep ids, prestige, ratings,
  records, history, rivalries), drop mascots, keep a user-customised school name if it differs from the
  v1 default table. Keep the 4x10 structure until that save's next season starts, then expand the
  league to 72/6 cleanly (new schools get generated ratings).

### B. Coach, program and job security  [new 15-program.js, 92-program-views.js, setup view, legacy view, settings]
- **New dynasty flow** (phone-quick): coach name, home region, **archetype** (Recruiter: more recruiting
  hours and better visits; Motivator: player growth and composure; Tactician: small game-day rating
  boosts), then a **school picker** that shows each school's letter grades (`12-grades.js`), prestige
  stars, AD temperament and budget, so you see whether it is a patient rebuild or a win-now job.
  Then **league settings**: difficulty (Freshman/Varsity/All-American/Heisman-style tiers with original
  names), quarter length/accelerated clock (maps onto game clock), firing on/off, transfer portal cap,
  coach progression speed (Normal/1.25x/1.5x). Editable later from Settings between games.
- **Coach XP and levels**: XP for wins, ranked wins, rivals, titles, goals and recruiting classes; levels
  give coach points to spend in an **ability tree** (about 15 abilities, up to 4 tiers each, permanent)
  shown as a spider/radar graph. Unlockable archetypes after milestones (e.g. after two top-5 classes,
  four bowl wins, two titles). Fold the v1 upgrades and points into this (map existing levels across).
- **Athletic director**: each school has a temperament (patient/balanced/impatient) and three goals at a
  time, split into firm expectations and stretch goals (beat a rival, win N, top-25 finish, conference
  title, recruiting class rank, stat target, facilities upgrade). Job security meter on the hub, hot seat,
  firing at season end (respect the firing setting; first-year coaches cannot be fired).
- **Dynasty budget** (yearly points) spent on facilities, staff and equipment; facilities speed
  development; budget size depends on prestige. Expose `budget` API for roster NIL and recruit NIL.
- **My School** screen: all grades with trend arrows. **History & Trophy room**: season-by-season, titles,
  bowl wins, records, awards.
- Coaching carousel at season end keeps working (offers, take job / stay).

### C. Recruiting  [50-recruiting.js, recruit view, signing day]
- Weekly **hours** scale with prestige (more in preseason/offseason, fewer in season); cap per prospect
  per week; actions persist week to week ("set it and forget it") until changed.
- Prospects: name, stars, position, archetype, height/weight, hometown/region. Hidden until scouted:
  ratings (reveal in steps: unscouted/partly/mostly/fully), **gem/bust**, **three motivations** drawn
  from the school grades (5-stars lean contender/brand/pro; 2-stars lean academics/stability/home), and a
  **dealbreaker** grade he needs (the bar rises with quality). Scouting marks each motivation with a
  check or cross for your school.
- **Actions** with hour costs: scout, offer, social media, direct message, contact family, "send the
  house", soft sell / hard sell / sway (sway shows odds first), official visit (needs top 5 + offer; at a
  home game or bye week; up to four a week; positional synergy/clash between visitors).
- **Stages**: Open -> Top 5 -> Top 3 -> Verbal -> Hard commit, with lockouts when you fall below the cut,
  flips of verbals by a top-3 rival who passes you, decommits if your grade drops below his dealbreaker.
- **Gameday stakes** on visits: a win counts for more, a loss hurts more. Show it on the hub and the
  pre-game screen.
- **Recruit NIL**: optional offer up to 2x his expected NIL from the dynasty budget (if B's budget API
  exists; otherwise skip quietly).
- **Board** of up to 35 with team needs pinned on top, rising/falling arrows, star favourites, filters
  (position, stars, region, stage). After each week a short **recruiting movement** summary
  (who moved, committed, locked you out).
- **Early signing day** when bowl season starts and **National signing day** in the offseason; hidden
  development traits revealed on signing day (big reveal moment); unsigned become walk-ons.
- **Transfer portal (incoming)** during the offseason recruiting weeks, using the same board.
- CPU schools recruit too and class rankings are shown.

### D. Roster, practice and development  [new 35-roster.js, 93-roster-views.js, roster view; engine hook]
- **Development traits** Normal/Impact/Star/Elite (map v1 dv 0/1/2 sensibly), revealed for recruits on
  signing day; strong seasons can upgrade a trait.
- **Weekly practice plan** per player or position group: Full / Limited / No practice / Week off, with a
  preview of injury risk and recovery; Full gives most XP and a chance to start "hot"; No practice
  recovers and risks "cold"; injured players default to Week off.
- **Wear and injuries**: wear builds by game and recovers partly between weeks (capped), worn players
  play worse; injuries with week counts; auto-sub style (Keep fresh / Normal / Grind it out).
  Expose `effOvr(player)` and use it where the engine rates starters.
- **In-season growth** arrows on the roster; **offseason Training Results** screen (gains by player,
  trait upgrades) as a big reveal in the offseason walk-through.
- **Depth chart** (pick starters per position, with sensible auto default), **redshirts** (4-game rule),
  **position changes** after signing day.
- **Happiness and transfer risk**: playing time and his dealbreaker; a "Risk of leaving" column; roster
  NIL at season end lowers risk (via B's budget if present); **outgoing transfer portal** at season end.

### E. Game day and presentation  [game view, intro view, new 94-gameday.js, hub card, weekly recap]
- Hub **Play Game card** with opponent, ranks, stakes, kickoff slot (noon / afternoon / night) and a
  **weather report** (temperature, rain/snow chance); weather can change during the game and affects
  passing/fumbles/kicking.
- **Pre-game entrance** scaled to the game: Epic (night, rivalry, ranked-vs-ranked, playoff),
  Standard, Quick (routine). Original, CSS/SVG-drawn: crowd, lights, smoke, banner, both shields.
  Always skippable with one tap; optional "skip intros" setting.
- **Home field**: crowd noise makes road games harder (e.g. false starts / slower reads for visitors).
- **Play-call screen**: down/distance/field position, a rotating info card (stat comparisons, rankings,
  wear on key players, kicker range), coach suggestion highlighted, **tempo** (huddle / no-huddle /
  hurry-up which runs clock differently and can catch the defence), a matchup ("coach vision") glance.
- **Momentum** and big-play moments on the scorebug; drive summary; halftime and final stat sheets.
- **Weekly results show**: a short, TV-style recap after each week (your result, top upsets, a
  **dramatic Top 25 reveal** counting down to #1, playoff picture after midseason), skippable and fast.
- XP popups during and after games (hook into B's XP if present).

### F. Integration and phone QA (orchestrator + QA builder)
- Merge, resolve conflicts, keep all tests green, full playthrough of several seasons on a 390x844
  viewport, fix layout overflow, tap sizes, performance.

## Interfaces between workstreams
- Grades: `src/js/12-grades.js` (shared; extend through `gradeMods`).
- Budget (B): `budget()` -> {total, spent, left}; `spendBudget(kind, amount)` -> boolean.
- XP (B): `addXP(amount, reason)`.
- Effective rating (D): `effOvr(p)`; injured or "Week off" players are excluded from `starters()`.
- Phase checks: use `S.ph==='reg'|'ccg'|'off'` and `isPost()` (A adds it) rather than po1/po2 names.
- When a feature from another stream is missing, guard with `typeof fn==='function'` and degrade quietly.

## Round 2 (from the finished write-up's "What this means for Saturday Dynasty")
- **Awards**: a weekly award-watch race (original award names, no real trophies) and an **awards night**
  in bowl season with finalists and winners; all-conference/all-league teams; awards in the history room.
- **Bracket reveal**: the playoff field announced as an event (seeds revealed one by one, byes, your seed).
- **Composure** that swings during games (big plays, turnovers, crowd) on top of hot/cold starts; the crowd
  meter rattles road teams.
- **One swipeable weekly recap** that combines your result, XP, polls (Top 25 reveal), school grade changes
  and recruiting movement, instead of several screens.
- **Rivalry series history** (all-time record, streak, last meetings) on the trophy room and pre-game.
- Avoid: random-feeling sims and rankings, paid or timer-gated progression, silent ratings-ceiling changes.
