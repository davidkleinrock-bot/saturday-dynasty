/* ---------- record book: per-game snapshot (runs before 55-awards credits CPU stars) ----------
   CPU "stars" only carry season totals. To read one game's line we copy both schools' totals here, before the
   awards hook adds the game, and 56-records.js takes the difference after it. Nothing here is saved. */
const RBSNAP={};
function rbSnap(gm){for(const id of [gm.h,gm.a]){const L=S.aw&&S.aw.st&&S.aw.st[id];RBSNAP[id]=L?L.map(x=>({...x.s})):null}}
on('quickGame',gm=>{try{rbSnap(gm)}catch(e){}});
on('userGameDone',gm=>{try{rbSnap(gm)}catch(e){}});
