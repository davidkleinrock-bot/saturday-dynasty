# Roadmap: console-style Dynasty features for Saturday Dynasty

Built from `docs/dynasty-play-report.md`. Status: [ ] planned, [~] in progress, [x] done.

## Foundation
- [x] Split single file into `src/` modules with byte-identical build
- [x] Save migration framework (v1 -> v2), hooks, action registry, view slots
- [x] Headless + phone browser tests, v1 save fixtures from the original game

## Wave 1
- [x] League & teams (`00-core` data, `15-league`, `16-polls`, `17-league-migrate`, `26-postseason`, `53-view-season`, `tools/test-league.js`)
  - [x] 72 schools named by state/place with school colors in 8 original conferences of 9 (5 power, 3 group by prestige); no nicknames anywhere; home recruiting region `t.rg` (6 regions) and `teamRg(id)`
  - [x] 36 geographic rivalries with original trophies, all played in the final week
  - [x] Schedule for any league shape: 12 games, 8-9 conference games, one bye per team when conferences are odd-sized (13 weeks), balanced home/away
  - [x] Media poll (`S.rk`), Coaches poll (`S.ck`), playoff committee ranking for the last five weeks (`S.cfp`), power ranking under the hood (`S.pw`); a team that loses always drops
  - [x] 12-team playoff: five best champions + seven at-large, byes for the top four, first round at the higher seed, named quarterfinal/semifinal bowls, bracket in the Season tab ("Playoff"), projected field during the season
  - [x] Bowl slate for every other 6-win team, simulated for CPU teams, listed in the Season tab; the user plays theirs
  - [x] v1 saves: default schools renamed to place names with new colors (customized schools kept), league shape/ids/schedules/results untouched, old 8-team brackets in progress finish as they were; optional one-way "Expand the league" to 72 teams in the offseason (Legacy tab)
  - [ ] Later: conference tie-ins for bowls, head-to-head tiebreakers, selection-show presentation, realignment

- [x] Recruiting (`30-recruiting.js`, `31-recruit-actions.js`, `32-portal.js`, `55-view-recruit.js`)
  - [x] 35-player board; weekly hours from program prestige (1-star 350 to 5-star 1000 in preseason, 45% in-season, 80% in the postseason window) + recruiting staff (+8%/level); 50h per player per week
  - [x] Prospects: archetype, height/weight, made-up hometown + state by region, pool scaled to league size (~4.5 per team)
  - [x] Scouting in steps (unscouted/partly/mostly/fully): rating range narrows, motivations revealed, gem/bust, dealbreaker; development trait revealed on signing day
  - [x] Three motivations from 12 school grades read through `sgT(id,k,p)` / `RG[k]` (a later school-grades module can replace `RG[k]`); green check / red X per motivation; dealbreaker stricter for higher stars
  - [x] "Set it and forget it" weekly plans: DM / Family / Send the house + Soft / Hard sell with a pitch topic; one-time scout, offer, visit
  - [x] Funnel Open, Top 5, Top 3, Verbal, Hard commit, Signed; cuts on a per-prospect schedule lock you out for good; Top 3 rivals flip verbals; dealbreaker failure decommits; CPU schools use the same rules
  - [x] Official visits at home games or open weeks (4 a week), big-game stakes both ways, position synergy
  - [x] NIL: expected figure per recruit, offers 0-200% from a yearly NIL budget by prestige
  - [x] Early Signing Day when the regular season ends, National Signing Day at endSeason; class rankings for every team
  - [x] Weekly recap (`recruitSummary()`), shown on the recruit tab
  - [x] Transfer portal from Early Signing Day to National Signing Day: CPU transfers with short lists, a few of your own unhappy backups
  - [x] v1 saves: prospects upgraded in place (board, interest, offers, commits kept)
  - [ ] Home screen card for the weekly recap (needs a `home` slot from the home view owner)
  - [ ] Recruiting coach abilities (70h cap), sway pitches, visit activities

## Wave 2
- [x] Program & career (`60-program`, `61-coach`, `62-carousel`, `63-view-program`, `tools/test-program.js`)
  - [x] 14 school grades (D- to A+) for every school, Campus Lifestyle and Academic Prestige fixed, the rest moving with wins, ranked wins, titles, playoff, facilities, coach reputation/tenure; Team Prestige 0-5 stars; weekly and season arrows; `schoolGrade(id,key[,p])` (1..5) for recruiting
  - [x] Athletic director per school (patient / balanced / impatient) with three goals a season (expectations + stretch: wins, rival, Top 25/10, conference title, playoff, postseason win, class rank, facilities); progress on the hub; review in the season recap
  - [x] Job security moves weekly and at season end, hot seat states, firing scaled by temperament at season end with news; first-year head coaches cannot be fired
  - [x] Coach archetypes (Recruiter, Motivator, Tactician + 4 unlockable), XP from games, goals and classes, levels and coach points, 15 abilities in 5 branches with 3 tiers, radar chart, XP summary on the hub
  - [x] School picker shows grades, prestige and the director before you sign; archetype chosen at setup
  - [x] Dynasty budget: season-end refresh (half carries over + prestige base + performance bonuses), five named facility tiers, staff upgrades on the School screen
  - [x] Coaching carousel: contracts processed after title week, openings cascade through the postseason, interest in up to 3 jobs (lowers Coach Stability), offers by reputation, Staff Moves list; coordinators (OC/DC) with ratings, game-day boosts, poached for head jobs, replaced
  - [ ] Later: contract length/salary, coordinator offers per week, CPU coach personalities, retirement
- [x] Players (`33-players.js`, `34-practice.js`, `36-players-off.js`, `54-view-roster.js`, `60-view-players.js`, `tools/test-players.js`)
  - [x] Development traits Normal / Impact / Star / Elite (`p.dt`, mapped from the old gem/bust flag; recruits keep the trait shown on signing day); traits set growth speed and can upgrade after a strong season
  - [x] Depth chart per position (Team tab, tap two players to swap; default best overall), used by the game engine and team ratings through `starters()` / `plActive()`
  - [x] Wear 0-100 from snaps, carries and catches in played or simmed games, white-to-red marker on roster rows, depth chart and player card; weekly recovery; wear raises injury risk
  - [x] Injuries with weeks out, injury news, next man up automatically; CPU opponents are sometimes missing a starter (small edge, noted in the play-by-play)
  - [x] Weekly practice plan per position group (Full / Limited / No practice) with risk, recovery, growth and hot/cold start preview; Week off for one player from his card; hub reminder card
  - [x] Composure in user games: hot/cold state for the QB, backs, receivers and the defense, moved by big plays, sacks and turnovers (freshmen swing more), small effect on results, flame / snowflake chips above the play calls
  - [x] In-season growth from practice and performance, green arrows on the roster, growth bar on the player card
  - [x] Redshirts: freshmen with 4 or fewer games keep the year, planned redshirt toggle (only plays if needed), RS- class labels
  - [x] Offseason steps (`OFFSEQ` in `57-view-offseason.js`): Players leaving (pro decisions with projected round, transfer risks, limited persuasion attempts), Training results (every player, trait upgrades), Position changes (3 moves), Roster cuts to the 64-man limit
  - [x] v1 saves: players upgraded in place mid-season, mid-game and mid-offseason (old five-step offseason keeps its screen)
  - [ ] Later: wear by body part, auto-sub styles, abilities and skill groups, roster NIL / broken dealbreakers as a transfer reason, in-game injuries, coach talk to calm a cold player, formation packages

## Wave 3
- [ ] Presentation: weekly recap show, Top 25 reveal, selection show bracket reveal, game-day entrance sized to the game, crowd pulse + composure, weather, halftime "around the country", record celebrations, awards night (top award with 4 finalists)
- [ ] Trophy room, history room, records
- [ ] Mobile polish pass
