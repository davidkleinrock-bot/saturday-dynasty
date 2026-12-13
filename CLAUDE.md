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

- Game day levers, sim options and the booth (`94b-levers.js` engine side, `94c-moments.js` UI, `97c-booth.js`):
  timeouts `g.tos` (3 per half, 1 in OT; `g.lr` = clock a timeout would save now), the try after a touchdown `g.pat`
  and the user's kickoff choice `g.kick` (the next `play(g,oc)` resolves them: `oc` `'xp'|'two'` / `'kd'|'onside'`, anything
  else lets the coach's chart decide), `kneel`/`spike` snaps, halftime adjustment `g.adj` (`LVADJ`), Big Moments mode `g.bm`,
  last sim choice `g.simc`, ticker games `g.lg` (pre-simmed once; `quickGame` reuses them so the weekly results match).
  `g.sim` is set while any sim loop runs: no `play` events and no booth lines for snaps nobody sees.
  Hook events for presentation/sound (all skip quiet games):
  `emit('play',g,{o,d,oc,dc,ytg,down,dist,y,tx})` also fires for `oc` `'xp'|'two'|'kd'|'onside'|'kneel'|'spike'`
  (no `PL` entry; `g3Describe` in `98-g3-4-plays.js` stages each as a short 3D beat and `98-sfx.js` cues them);
  `emit('timeout',g,{id,by:'user'|'cpu',left,saved,q,t,user})`;
  `emit('halftime',g,{s,k2,lead,opts})` (user's lead, adjustment keys offered);
  `emit('bigMoment',g,{k,q,t,ot,margin,pos,ytg,down,simmed})` when Big Moments hands the game back (`k` is the label);
  `emit('gameEnd',g,{w,l,s,ot,user:'W'|'L'|null,margin})` once, at the final whistle.

## Game-day show (sound, replay, celebrations)
- `src/js/98-sfx.js`: all sound is synthesized with Web Audio (no audio files) plus `navigator.vibrate`. Options `S.opt.snd|vol|hap`
  (row added to `g3OptRow()`, so it shows in game-day options and Program > Settings). The context is created only after a tap inside a
  game, suspended when the tab is hidden or no game is open, closed when sound is Off. 3D plays are cued from the choreography timeline
  (`sfx3D`), 2D / instant from `on('play')`. It also listens for `timeout|halftime|bigMoment|gameEnd` if they are emitted.
  `__SFX.test(name,arg,sec)` renders a cue offline; `__SFX.dbg=[]` logs cue names.
- `src/js/98-g3-7-show.js`: big-play replay (`S.opt.rpl` `b` button | `a` auto in Epic games | `o` off; never locks the game, a tap or the
  next call ends it), finale scenes (`g3Finale`: trophy hoist, paper confetti, fans storming the field), replay/finale cameras.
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
   Conferences, bowls, trophies and awards use original names.
4. **Phone first.** One column, max-width 520px, thumb-sized tap targets (44px+), no hover-only UI,
   safe-area insets respected, nothing that needs a keyboard. Keep the existing visual language:
   Saira Condensed uppercase display type, Barlow body, dark stadium palette, school colours as accent.
5. **Performance.** Simulating a week for the whole league must stay well under ~150 ms on a phone.
6. **Escape all text** that goes into HTML with `esc()`; team/coach names are user-editable.
7. After a change: `node tools/build.mjs && node tools/smoke.mjs 3 && node tools/test-v1-save.mjs`.
   Also load `index.html` in Playwright at a phone size (390x844) and click through what you changed;
   check the console for errors.

## Career systems (coordinators, carousel, sliders)
- `src/js/16-staff.js`: OC/DC in `S.staff` (`oc`, `dc`, `cand`, `tree`, `watch`, `left`, `log`). Each has one perk that feeds
  `coachBonus()` (wrapped once here; new keys `redZoneOff`, `redZoneDef` read by `gameEdge`, and `growthQB`/`growthOff`/`growthDef`
  read by `progressRoster`). Salaries are paid from the budget on `newSeason`; hiring only in the offseason within `staffCap()`.
  Poaching only after 9+ wins. Event: `emit('staffWatch',{sd,c})` (late season, bigger schools asking about a coordinator).
- `src/js/71-carousel.js`: every CPU school has a head coach in `S.cc2.hc[id]`; use `ccName(id)` for any school's head coach
  (the user included; awards could switch `coachName` to it). Firings/retirements at `endSeason`, vacancies in `S.cc2.vac`,
  filled over three days on the carousel step (`ccDay()`), the rest on `newSeason`. User job offers (`S.off.offers`) are always
  open vacancies; a fired user always has at least one.
  Events for sim-ahead / stories: `emit('jobOffer',{id,kind:'interest',wk})` when a bigger school calls in weeks 9-12
  (hub card: Listen / Not interested, `ccInterest(id,yes)`), `emit('jobOffer',{ids,fired,kind:'end'})` at season end,
  `emit('hotSeat',{id,cpu:1,n,rec})` for CPU coaches at week 8 and `emit('hotSeat',{id,user:1,sec,n})` when the user
  lands on the hot seat (15-program.js), `emit('coachMove',{k,id,n})` for every fire/retire/leave/hire.
- Sim sliders: `S.set.ups|inj|rrv|grw|cpa` (0-4, 2 = Normal = unchanged), `sld(k)` multiplier (15-program.js `SLD`),
  wired in `37-sliders.js` (quickGame/injure/autoOff wrappers), `50-recruiting.js` and `35-roster.js`.
- Views: `92b-career-views.js` (Program > Staff, offseason steps `staff` at 90 and `carousel` at 100, hub `careerHub()`,
  `sliderCard()`). Tests: `tools/test-career.mjs`; the Upsets slider check is in `tools/engine-check2.mjs`.
