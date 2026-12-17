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
  weather, entrance, bloom). Three.js (CDN) and the player model `assets/player.glb` (a file next to `index.html`,
  fetched by relative URL; source and licence in `docs/ASSETS.md`, rebuilt by `tools/make-player-asset.mjs`) are
  preloaded in the background once the page is idle. Players are skinned and animated from that model
  (`98-g3-3b-skin.js`); if the file does not load they fall back to the code-built players (`98-g3-3-players.js`), and
  without three.js / WebGL, or with `S.opt.gfx==='2d'`, the game keeps the flat SVG field. `S.opt.gfx` is
  `auto|high|low|2d` (auto steps quality down by itself, per device), `S.opt.gspd` is `n|f|i` (play animation speed).
  The engine emits `emit('play',g,{o,d,oc,dc,ytg,down,y,tx})` after every non-quiet snap; the 3D layer only draws that
  result. All of it is inert in Node (no `requestAnimationFrame`/WebGL), so the headless tests never touch it.
  Phone check: `window.__G3.stat` has draw calls, triangles, frame time and the auto level; `__G3.dbg` can stage plays.
  `file://` cannot fetch the model, so opening `index.html` straight from disk shows the fallback players.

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
   Conferences, bowls, trophies and awards use original names.
4. **Phone first.** One column, max-width 520px, thumb-sized tap targets (44px+), no hover-only UI,
   safe-area insets respected, nothing that needs a keyboard. Keep the existing visual language:
   Saira Condensed uppercase display type, Barlow body, dark stadium palette, school colours as accent.
5. **Performance.** Simulating a week for the whole league must stay well under ~150 ms on a phone.
6. **Escape all text** that goes into HTML with `esc()`; team/coach names are user-editable.
7. After a change: `node tools/build.mjs && node tools/smoke.mjs 3 && node tools/test-v1-save.mjs`.
   Also load `index.html` in Playwright at a phone size (390x844) and click through what you changed;
   check the console for errors.
