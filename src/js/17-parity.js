/* ---------- league shape: prestige ceiling and CPU team ratings ----------
   CPU schools have no rosters: each offseason their off/def drift toward a target set by prestige and the class they
   just signed (70-offseason.js calls cpuTgt). The user's off/def come from the real roster (calcUR), whose starters
   level out in the high 80s even after years of top classes, so the CPU scale has to sit below that:
   - prPull: prestige reverts toward 66 every year, and much harder above 85, so only schools that keep winning
     big stay near the 97 cap (it used to collect ten or more schools).
   - cpuTgt: prestige maps to a rating with a compressed top end (pr 97 -> about 86), the class adds a few points
     either way, and anything above 86 counts a little under half. A few CPU powers reach 90 in a good year, most of the
     top 25 sit in the 80s, and the noise in endSeason keeps the order moving.
   Existing saves need no upgrade: their inflated ratings move 38% of the way toward these targets at each season
   rollover, so a league that drifted up corrects over two or three offseasons without touching the season in play. */
const PAR={rv:.12,top:85,tv:.5,base:73,slope:.38,cap:83,cmp:.4,cls:.25,clsLo:-3,clsHi:3,lo:45,hi:95};
const prPull=pr=>(66-pr)*PAR.rv-Math.max(0,pr-PAR.top)*PAR.tv;
function cpuTgt(t,cs){let g=PAR.base+(t.pr-66)*PAR.slope+cl(((cs||0)-13)*PAR.cls,PAR.clsLo,PAR.clsHi);if(g>PAR.cap)g=PAR.cap+(g-PAR.cap)*PAR.cmp;return g}
// Juniors leaving early for the pros: only real NFL prospects, more likely the better they are (86: 12%, 90: 36%,
// 94+: 55%). It used to be a coin flip for every junior at 82+, which bled an elite roster faster than CPU schools,
// whose ratings never lose anyone.
const earlyGo=p=>p.y===3&&p.o>=86&&R()<cl(.12+(p.o-86)*.06,0,.55);
