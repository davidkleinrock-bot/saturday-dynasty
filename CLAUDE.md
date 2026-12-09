# Saturday Dynasty: working rules

An original college football coaching game that ships as ONE self-contained `index.html` (it also runs as a claude.ai artifact). Phone first.

## Layout
- `src/shell.html`: page shell; `src/style.css`: all CSS; `src/js/NN-name.js`: script modules, concatenated in file-name order inside one block scope (`{ 'use strict'; ... }`). There are no imports: every top-level `const`/`function` is visible to later files.
- `node tools/build.js` writes `index.html`. **Always rebuild and commit `index.html` with your src changes.**
- `docs/dynasty-play-report.md`: the design reference (how console Dynasty plays). `docs/ROADMAP.md`: what is planned/done.
- `original/saturday-dynasty-v1.html`: the original game, never edit. `tests/fixtures/v1-*.json`: real saves from it.

## Tests (run all three before every commit)
- `node tools/build.js && node tools/test.js 3`: headless seasons, all views render with no `undefined`/`NaN`, every v1 fixture migrates and plays two more seasons.
- `node tools/browser-test.js --shots /tmp/shots`: iPhone 13 viewport, no JS errors, no horizontal overflow. Look at the screenshots for anything you changed.
- `tools/harness.js` loads the page in Node with seeded `Math.random`; the page exposes internals on `globalThis.__T` when there is no `document` (see `src/js/99-boot.js`). Export internals for tests with `Object.assign(TEST,{...})` in your own module (do not edit the `__T` line in 99-boot).

## Extension points (use these so parallel work does not collide)
- `MIG.push(s=>{...})`: fill defaults for your new state on ANY save (old v1 or new). Idempotent, never throws, never deletes old fields. New dynasties run MIG too.
- `on('event',fn)` / `emit('event',...)`: hooks. Existing: `newSeason`, `userGameEnd(gm,g)`, `roundPlayed(games)`, `ranked`, `endSeason(off)`, `beforeNewYear`. Add new emits where you need them.
- `ACT.name=v=>{...}`: new UI actions (buttons use `data-a="name" data-v="..."`), checked before built-in actions.
- `addSlot('home.top',()=>html)` + `slot('home.top')` inside a view: inject UI without rewriting views.
- Top-level names share one scope across all modules: prefix module-private helpers (e.g. `rcHash`, not `hsh`). The build fails on duplicates.
- Put each feature in its own new module file (e.g. `src/js/32-portal.js`), and keep edits to shared files small and surgical.

## Hard rules
- Existing saves must keep loading (localStorage key `saturday-dynasty-v1`, cloud doc, pasted save codes). `SAVE_V` is the current format; `migrate()` upgrades. Keep save size reasonable (well under 1 MB typical).
- Teams use state and place names only (e.g. "Georgia", "Tuscaloosa") with school colors. NO nicknames or mascots, NO real logos or marks, NO EA / "College Football 2x" / CFB branding, no real coach or player names, no licensed award or bowl names (invent originals).
- Keep the game's own look: dark field-green UI, Saira Condensed + Barlow, team-color gradients, shield badges with abbreviations.
- Phone first: 375px wide must work with no horizontal scroll, tap targets ≥ 40px, safe-area insets respected.
- Match the existing compact code style. Escape any user/team text with `esc()`.
- Commit small, working steps with clear messages.
