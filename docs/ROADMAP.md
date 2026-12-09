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
- [~] Recruiting: 35-player board, prestige-based weekly hours, scouting stages, gems/busts, three motivations + dealbreaker, funnel (Open/Top 5/Top 3/Verbal/Hard commit) with lockouts and flips, soft/hard sell, visits with position synergy, NIL, Early + National Signing Day

## Wave 2
- [ ] Program & career: 14 school grades + prestige, athletic director (temperament + 3 goals), job security/hot seat, coach XP/levels/archetypes/abilities, coaching carousel and coordinators
- [ ] Players: development traits (Normal/Impact/Star/Elite), weekly practice plan, wear and injuries, redshirts, depth chart, players leaving (pro/transfer) and persuasion, transfer portal, training results, position changes

## Wave 3
- [ ] Presentation: weekly recap show, Top 25 reveal, selection show bracket reveal, game-day entrance sized to the game, crowd pulse + composure, weather, halftime "around the country", record celebrations, awards night (top award with 4 finalists)
- [ ] Trophy room, history room, records
- [ ] Mobile polish pass
