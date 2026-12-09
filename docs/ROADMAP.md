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
- [ ] Players: development traits (Normal/Impact/Star/Elite), weekly practice plan, wear and injuries, redshirts, depth chart, players leaving (pro/transfer) and persuasion, transfer portal, training results, position changes

## Wave 3
- [ ] Presentation: weekly recap show, Top 25 reveal, selection show bracket reveal, game-day entrance sized to the game, crowd pulse + composure, weather, halftime "around the country", record celebrations, awards night (top award with 4 finalists)
- [ ] Trophy room, history room, records
- [ ] Mobile polish pass
