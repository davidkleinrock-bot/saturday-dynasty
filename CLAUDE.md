# Saturday Dynasty — working notes

An original college football coaching game in one HTML page, built for phones first.

## Layout
- `src/shell-head.html`, `src/styles.css`, `src/shell-body.html`, `src/shell-tail.html`: the page shell.
- `src/js/NN-name.js`: game code, concatenated in filename order inside ONE block scope
  (`{ 'use strict'; ... }`). Everything is a plain top-level `const`/`function`; no modules, no imports,
  no build-time dependencies. A later file can use anything an earlier file declared.
- `tools/build.mjs` writes `index.html` (the shipped, self-contained page). Always rebuild before testing.
  `index.html` is a build product but IS committed, so the repo root is playable.
- `tools/smoke.mjs [seasons]` sims whole seasons headlessly through the `globalThis.__T` test hook
  (exported in `src/js/99-boot.js`; add anything you need to test there).
- `tools/test-v1-save.mjs` loads saves made by the original build (`original/index.v1.html`, never edit it)
  and plays on. It must keep passing.

- `src/js/98-g3-*.js`: the 3D game-day view (WebGL stadium, crowd, 22 players, play choreography, broadcast camera,
  weather, entrance, bloom). Three.js (CDN) and the player model `assets/player.glb` (inlined into `index.html` as base64 by
  `tools/build.mjs`, so it works in the artifact viewer, offline and from `file://`; source and licence in `docs/ASSETS.md`, rebuilt by `tools/make-player-asset.mjs`) are
  preloaded in the background once the page is idle. Players are skinned and animated from that model
  (`98-g3-3b-skin.js`); if the file does not load they fall back to the code-built players (`98-g3-3-players.js`), and
  without three.js / WebGL, or with `S.opt.gfx==='2d'`, the game keeps the flat SVG field. `S.opt.gfx` is
  `auto|high|low|2d` (auto steps quality down by itself, per device), `S.opt.gspd` is `n|f|i` (play animation speed).
  The engine emits `emit('play',g,{o,d,oc,dc,ytg,down,y,tx})` after every non-quiet snap; the 3D layer only draws that
  result. All of it is inert in Node (no `requestAnimationFrame`/WebGL), so the headless tests never touch it.
  Phone check: `window.__G3.stat` has draw calls, triangles, frame time and the auto level; `__G3.dbg` can stage plays.


- League (`00-core.js` data, `10-teams.js`, `genSched` in `20-season.js`): the real FBS league from the 2026 realignment,
  137 schools in SEC, Big Ten, ACC, Big 12, Pac-12, Mountain West, American, Sun Belt, MAC, Conference USA + Independents.
  `TD0` rows are `[name,'',shield,main,trim,prestige,region,conference]` and are never renumbered or removed (saves keep
  `t.sk` and ids); new schools are appended. Rows 0-71 are the original league; `TD_OLD` (its FCS schools) is left out of
  new dynasties. Rivals come from `RIVALS` (real pairs, invented trophy names), conference sizes and game counts vary
  (`CFG`, `cfGames`), independents (`CF_IND`) have no title game, and `sameCf(a,b)` decides a conference game.
  Older saves (no `S.lgv`) keep their 6 invented conferences until their next rollover, where `realignLeague()` (from
  `newSeason`) adds the new schools and moves everyone. `tools/test-realign.mjs`, `tools/pw-realign.cjs`.
- `src/js/16-sliders.js`: the five league sliders (`S.set.ups/inj/riv/grow/agg`, 0-4, 2 = Standard). Every helper
  is neutral at Standard, and `tools/test-sliders.mjs` holds that with seeded runs; keep it that way.
- `src/js/98-sfx.js`: synthesized sound and haptics (WebAudio, no audio files). Built on the first tap that
  starts a game, driven by `on('play')` and `sfxAct` (called from `act`), no per-frame work. Inert in Node.
  Phone check: `window.__SFX.n` counts what played, `__SFX.dbg('td')` stages a result; `node tools/pw-sound.cjs`.

- `src/js/31-ratings.js`: player ratings in the play engine. `roster(g,id)` gives every name on the field a rating `r`
  (the user's: `effOvr`; CPU teams: hashed per season around their off/def) plus the line `ol`, pass rush `pr` and
  coverage `cv`; `play()` settles each snap by those matchups, measured beyond the team gap so league scoring holds.
  Tuning lives in `RT`. `node tools/engine-corr.mjs 1500 --assert` measures rating against result (catches, drops,
  deep balls, picks, carries, sacks) and must pass; `tools/test-ratings.mjs` covers old live games and the play text.
- `src/js/16-staff.js`: the two coordinators (`S.staff.oc/dc`: archetype, two perks, level 1-5, salary). It wraps
  `coachBonus` once (`coachBonus0` is the head coach alone), so staff effects reach the user's team only.
  `tools/test-coords.mjs` holds the rules (poaching only after 9+ wins, default staff on old saves).
- `src/js/37b-fund.js`: ONE program fund. `S.pts` is the only wallet: the yearly allocation, game money and booster gifts
  (`bstEarn` now pays into it) come in through `fundAdd(n,tx,k)`, every payment goes through `spendBudget` (wrapped so it
  is on the ledger `S.fund.log`); `S.bud.inc` is this season's income by kind. Rollover keeps half the allocation plus all
  earned money. The five facility lines (`S.bst.lv`) are the facilities: the user's `t.fac` = min(5, base `S.fund.f0` +
  one step per five levels), the base never drops, so old saves keep their rating. `S.bst.v` stays 0 (moved on load).
  Program > Budget & facilities (`boostSeg` in 92c-gl-views.js) is the one page. `tools/test-fund.mjs`.
- `src/js/74-stafftree.js`: the staff below the coordinators (`S.staff.tr`): position coaches qb, sk (RB/WR/TE), ol, dl, lb,
  db, st and the front office rc (recruiting), sc (strength), gm (personnel), nil, each `{n,g,sp,sal,yrs,loy,amb,age,rg,src}`.
  Grade 70 (`ST_G0`) is neutral: every effect is `tbUof(p)` = (g-70)/25, so the default tree (all 70, no region) changes
  nothing; an empty chair counts as 55. Effects: `dvM` growth by position group, a `GLE` game edge, `coachBonus`
  recruitHours/recruitPitch/growth, `facInj`, home ties (`gradeMods.home`), portal `rMult`/`ptlGain`, `riskOf`, `bstMul`, NIL rebate.
  Pay comes from the program fund at `newSeason` (`FUND_OUT.pay`); the school adds `tbAllow()` a year (`fundYear`). Payroll
  (coordinators + tree) is capped by `tbCap()`. Moves: `tbHire` (pool `S.staff.pool`), `tbFire`/`tbCoFire` (buyouts),
  `tbExt`/`tbCoExt`, `tbProm` (position coach -> open coordinator chair). Careers at `endSeason` (`tbCareer`), empty chairs
  filled at kickoff (`tbFill`). Uses its own seeded RNG (`tR`), never `Math.random`. `tools/test-power.mjs`, `tools/pw-power.cjs`.
- `src/js/75-power.js`: power & politics (`S.pol`): capital `pc`, favor of the AD, president, board, boosters, faculty (`f`),
  two named big boosters, requests (`POL_REQ`, one each a season, `polAsk`), demands with a default that lapses (`POL_DEM`,
  `polDem`/`polPick`), the president and board nudging the season review (`adReview` wrap), pushing the AD out (`polOust`) or
  taking the AD's duties (`polTakeAD`, `adNow` names the AD). Views for both files: `93d-power-views.js` (Program > Staff,
  Program > Power & politics, a card on School & AD).
- `src/js/77-spend.js` + `93f-spend-views.js`: Program > Upgrades & projects, the place to spend the fund. Endless tracks
  (`SP_TR`, tier cost x1.35, effect x0.8 a tier, total capped at 5x the first tier), including tiers past every max
  (facility lines past 4, Recruiting staff / Strength past 4, school investments past 3), projects with build seasons and
  upkeep (unpaid upkeep idles a track for the season, never removes it), season spending (`SP_RC`, resets each season),
  best buys (`spBest`), the AD-spends-surplus switch and a reserve sweep into the endowment (both off by default). All
  effects reach the user's school only. `spCap()` (extra seats) and `spAtm()` (stadium atmosphere) are hooks for crowd
  features. State `S.spd`. `tools/test-spend.mjs` (incl. a rich-vs-poor 5-season run), `tools/pw-spend.cjs`.
- `src/js/97d-celebrate.js`: field storm, rivalry trophy hoist and title confetti, all CSS. `celCalc` is the only
  place that decides what a win earns; it uses no random numbers. `tools/test-celebrate.mjs`, `tools/pw-celebrate.cjs`.

- `src/js/36-manage.js` + `93b-manage-views.js`: roster control. Release (`cutPlayers`, blocked by `cutBlock`: roster
  minimum `ROS_MIN`, `posMin(pos)` at the positions touched, enough healthy starters in season, no live game), suspend
  (`p.sus` = the round he sits; `planOf` treats it as a week off), depth moves and position change from the player page,
  Team > Manage roster (multi-select cut-down). Released players go to `S.cutL`. `tools/test-roster-manage.mjs`.
- `src/js/21-schedule.js`: the non-conference schedule builder. `schCheck(W,base,from)` is the validator (same game count
  for every school, no double booking/self/repeat games, conference, rivalry and played games untouched); every edit
  (`schPlace`, `schFlip`) must pass it. Edits are open in the offseason (next season's calendar `S.nsch`, built on
  demand, taken by `newSeason`) and in the preseason (Week 0 before any result). `tools/test-schedule.mjs`,
  `tools/pw-roster-schedule.cjs`.
- `src/js/17-parity.js`: league shape. `prPull` (prestige reverts toward 66, hard above 85, so few schools hold 97),
  `cpuTgt` (prestige + class -> the off/def CPU schools drift toward, compressed above 83, tuning in `PAR`) and `earlyGo`
  (juniors leave early only at 86+). CPU ratings are calibrated to what a real roster reaches: an elite recruiter's
  roster levels out around 85-86 overall, so CPU powers sit at 84-88. Old saves need no upgrade; inflated CPU ratings
  correct 38% a season at rollover.
- `src/js/51-assist.js`: assistant recruiting strategy `S.rw.as={k,fl,pos,home}` (presets in `ASTR`: bal, win, up,
  elite, need; star floor, up to 3 position priorities, home-region focus) read by `autoRecruit` (50-recruiting.js).
  Plain Balanced adds nothing on top of the base planner (`asAlloc`, 52-recruit-ease.js); pinned prospects (`p.fav`) are never dropped or
  re-planned; each pass writes `S.rw.alog` and a Last week line (kind `a`). Recruiting > Strategy page (`UI.rt='asst'`).
  `tools/test-assist.mjs` (presets shift classes over seeded runs, ~2 min), `tools/pw-assist.cjs`.

- `src/js/52-recruit-ease.js`: easier recruiting. Specialists (K/P): `specFill` tops every class up to ~1 per 5 schools,
  `th` x0.6, CPU push x0.5, pitch x1.5, free offers, `posCap` 2, up to two over the class size (`classRoom`), a 2h camp
  (`doCamp`). Dealbreakers: `dbGap` (his bar minus your grade minus a promise `p.dbo`, his visit, a coach/family tie),
  `dbMul` slows the pitch 5% a point, `dbPass` (gap <= `DB_TOL` 5) gates a commitment, decommit past 8. Late push
  (`latePush`, `pushOdds`): once per stage (`p.lp`) a locked-out prospect can get back on his list on shown odds; hard
  commits stay closed, CPU schools never push. Assistants: `asAlloc` plans hours by interest per hour where it still
  matters, `asRead` (recruiting coordinator grade) reads motivations early; position coaches lift pitches at their spots.
  `tools/test-recruit-ease.mjs` (rates over seeded runs, ~3 min), `tools/pw-recruit-ease.cjs`.
- `src/js/90d-sheets.js`: every bottom sheet (`.shade` + `.psheet`, and `#xf-sheet`) gets, after each `render()`, a sticky
  bar with the grab handle and a 44px close button that runs the shade's own `data-a/data-v`; swipe down on the bar
  (or on the sheet at scroll 0) and Escape close it. Sheets top out at 82% so a dimmed gap stays above them, over
  the header. A new sheet only needs `<div class="shade" data-a=X></div><div class="psheet" aria-label=...>`.
  `tools/pw-close.cjs` checks every overlay (close button, 90px+ gap, backdrop tap, swipe, Escape, back pills).
- `src/js/84-backups.js`: cloud backups. Ring `backup-0..4` (weekly: a new week AND an hour; before release, schedule
  edit, delete, import, new dynasty, restore; before an update), season starts `backup-5..7`, index doc `backups`.
  `upgradeSave` keeps the raw save: a save stamped with another build (`S.bv` = `SD_BUILD`) is backed up first, and
  an upgrade that throws opens the raw save and sets `BK.broken`, which stops every cloud write for the session.
  `doPush` never replaces an account copy this page has not read (`CLA`) without backing it up first; a failed boot
  read is retried and nothing is pushed until it succeeds. Dynasty menu > Backups restores (it backs up first).
  `tools/test-backup.mjs`, `tools/pw-cloud.cjs`.

- `src/js/97e-gameplan.js`: weekly scouting report and gameplan on Coach Central > Game week. CPU opponents call plays
  with a per-team, per-season style in the user's games only (`gpCall`/`gpDef` from `goCall`/`autoDef`; league sims are
  untouched); `gpTend` reports the same rates. `gpKeys` reads three matchup gaps; one plan per game, auto-picked at kickoff
  (`newGame` is wrapped: it also seeds the opponent's names so report and game agree), applied per snap by `gpFx` (from
  `flPre`) and judged on `userGameDone`. `G.tg` leans `rtPick` toward/away from a target. `tools/test-gameplan.mjs`.
- `src/js/97g-draft.js`: pro draft night (offseason step `draft`, at 18). `drLeaves` replaces the early-entry coin flip in
  `endSeason`: declarers stay until draft night (one pitch each), then leave. 7 rounds x 32 invented clubs (`DR_CLUBS`,
  never real pro names). `S.dr.h` (last four drafts) is the Pro pipeline: `gradeMods.pro` for every school and a capped
  `recruitPitch` bonus through a second `coachBonus` wrap. `tools/test-draft.mjs`.
- `src/js/97f-senior.js`: Senior Day overlay in the last home game's intro (wraps `gdIntro`; `gdIntroMs` adds `sdMs`),
  milestone watch and the gameplan line in every user intro. Phone walkthrough of all three: `tools/pw-ideas.cjs`.
- Program depth (`tools/test-program-depth.mjs`, `tools/pw-program-depth.cjs`; views and taps in `93c-depth-views.js`, `pdAct`):
  - `37-devplans.js`: a development focus per player (`p.fo`, missing = Balanced = no change). `dvM(p,k)` is the only
    thing 35-roster.js asks for (practice XP, game XP, offseason gain, trait odds). `dvProj` projects overall by year,
    `dvSucc` lines up who replaces a leaving starter. Team > Development, and a block on the player card.
  - `38-camp.js`: fall camp battles (`S.camp`), found at `newSeason` where the last starter and the next man are
    within 2. Pick the starter or let camp decide; an open battle lapses at the first kickoff with no effect.
    The loser may carry `p.cb` (read by `riskOf`). Coach Central > Fall camp, preseason only.
  - `72-portal.js`: the offseason portal window (`S.ptl`, step `portal` at 25). Leavers chosen by 35-roster.js are
    kept in `S._trp` and shown with a reason and one talk; incoming transfers are the pool's `p.tp` prospects, pitched
    over three rounds on the recruiting numbers (`p.ui`, `stageStep`), signed through `addSignee`. `ptlBal` keeps CPU
    ratings level (the school he joins may gain a point, the one he left may lose one).
  - `73-jobs.js`: the job offer sheet (`jbPerks`), leverage (`jbLev`, once every three years), the Job offers setting
    (`S.set.jobs`), and the `jobChange` hook that resets everything keyed on the old school when `takeJob` runs.

- Game-day show (from main): sound is `98-sfx.js` (see above). The show layer calls `sfx3D`/`sfxCue`/`sfxFinale`, thin hooks at the end of that file.
- `src/js/98-g3-7-show.js`: big-play replay (`S.opt.rpl` `b` button | `a` auto in Epic games | `o` off; never locks the game, a tap or the
  next call ends it), finale scenes (`g3Finale`: trophy hoist, paper confetti, fans storming the field; what a win earns comes from `celCalc`
  via `celLive`, and the CSS overlay `celField` is skipped while 3D draws its own), replay/finale cameras.
- The crowd is 3D only in the lower rows and benches; upper rows are impostor cards (`g3Crowd` in `98-g3-2-stadium.js`).

## Rules that every change follows
1. **Old saves must keep loading.** Saves live in localStorage key `saturday-dynasty-v1` (never change the key)
   and in the artifact's cloud store. Any new state goes in through `onUpgrade(S=>{...})` in your own file:
   idempotent, fills only what is missing (`S.x ??= ...`, `p.y ??= ...` per player), works on a v1 save
   at ANY phase (mid-season, playoff, offseason, live game). `newDynasty` runs the same upgrades, so new
   games get their defaults the same way. Never assume a field exists without an upgrade creating it.
2. **Hooks over edits.** Prefer new files plus `on('newSeason'|'roundDone'|'userGameDone'|'endSeason',fn)`
   to editing shared core files. When you must edit a shared file, keep the change small and local.
3. **Original look and names.** No real logos, marks, mascots or nicknames, and no EA / "College Football" /
   console branding anywhere in the UI or code. Schools are named for states and places
   (e.g. "Georgia", "Ohio State") and wear school colours on the game's own shield badge.
   Conferences use their real names as plain text only (SEC, Big Ten, ACC, Big 12, Pac-12, Mountain West,
   American, Sun Belt, MAC, Conference USA, Independent), never logos or marks; the user asked for the real
   league. Bowls, trophies and awards keep original, invented names.
4. **Phone first.** One column, max-width 520px, thumb-sized tap targets (44px+), no hover-only UI,
   safe-area insets respected, nothing that needs a keyboard. Keep the existing visual language:
   Saira Condensed uppercase display type, Barlow body, dark stadium palette, school colours as accent.
5. **Performance.** Simulating a week for the whole league must stay well under ~150 ms on a phone.
6. **Escape all text** that goes into HTML with `esc()`; team/coach names are user-editable.
7. After a change: `node tools/build.mjs && node tools/smoke.mjs 3 && node tools/test-v1-save.mjs`.
   Also load `index.html` in Playwright at a phone size (390x844) and click through what you changed;
   check the console for errors.

