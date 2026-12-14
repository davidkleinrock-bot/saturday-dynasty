/* ---------- schedule builder: validator and edit operations ----------
   The user sets his own non-conference games. Everything here works on a calendar W in the
   S.sch shape (W[week] = [{h,a,hs,as,c,rv?}]), so it covers this season's S.sch and next season's S.nsch alike.
   Rules
   - Conference games (c) and rivalry games (rv) are fixed by the league; played games never change.
   - The user picks any school outside his conference that is not already on his schedule, for any week where the
     move works out. The other school must be free that week; if it already has a non-conference game there, that game
     is broken up and its two schools are re-paired (with each other's old partners, or a 3-way swap), so every school
     keeps exactly the same number of games, nobody is double booked, nobody plays itself or a school twice, and CPU
     home games go to whichever side has fewer.
   - When: in the offseason (next season's calendar, built on demand into S.nsch and used by newSeason), and in the
     preseason, i.e. Week 0 before any game of the season has been played and no game is live. Once results exist,
     the polls, strength of schedule, storylines and committee are already built on that calendar, and swapping a
     hot opponent away after seeing his results would be an exploit, so the schedule is locked for the season.
   - schCheck(W,base,from) is the validator: run after every edit (an edit that fails it is thrown away) and in tests.
   S.nsch = {yr,n,W}: next season's calendar (yr = the season it is for, n = league size when built), or null. */
onUpgrade(S=>{if(S.nsch===undefined)S.nsch=null});
const sbKey=g=>Math.min(g.h,g.a)+'-'+Math.max(g.h,g.a);
const sbOf=(W,w,t)=>(W[w]||[]).find(g=>g.h===t||g.a===t)||null;
const sbIdle=(W,w,t)=>!sbOf(W,w,t);
const sbMeets=(W,a,b)=>W.some(wk=>wk.some(g=>(g.h===a&&g.a===b)||(g.h===b&&g.a===a)));
const sbLocked=g=>g.hs!=null||!!g.c||!!g.rv;
function schCounts(W){const n={};for(const t of S.T)n[t.id]=0;for(const wk of W)for(const g of wk){n[g.h]=(n[g.h]||0)+1;n[g.a]=(n[g.a]||0)+1}return n}
function schHomes(W){const n={};for(const t of S.T)n[t.id]=0;for(const wk of W)for(const g of wk)n[g.h]=(n[g.h]||0)+1;return n}
// Structural problems of a calendar (empty list = sound).
function schErrors(W){const E=[],N=S.T.length,pairs=new Map();if(!Array.isArray(W))return ['not a list of weeks'];
  W.forEach((wk,w)=>{if(!Array.isArray(wk)){E.push(`week ${w} is not a list`);return}const seen=new Set();
    for(const g of wk){if(!g||!Number.isInteger(g.h)||!Number.isInteger(g.a)||g.h<0||g.a<0||g.h>=N||g.a>=N){E.push(`week ${w}: a game names a school that does not exist`);continue}
      if(g.h===g.a)E.push(`week ${w}: ${g.h} plays itself`);
      for(const t of [g.h,g.a]){if(seen.has(t))E.push(`week ${w}: ${t} double booked`);seen.add(t)}
      if((g.hs==null)!==(g.as==null))E.push(`week ${w}: half a score`);
      if(!!g.c!==(T(g.h).cf===T(g.a).cf))E.push(`week ${w}: ${g.h}-${g.a} conference flag`);
      if(g.rv&&T(g.h).riv!==g.a)E.push(`week ${w}: ${g.h}-${g.a} rivalry flag`);
      const k=sbKey(g);pairs.set(k,(pairs.get(k)||0)+1)}});
  for(const [k,n] of pairs)if(n>1)E.push(`${k} meet ${n} times`);
  return E}
/* The validator: W must be as sound as base (no new structural problems), every school must have the same number
   of games, and played games, conference/rivalry games and weeks before `from` must be untouched. */
const SBC=new WeakMap(); // base calendar -> its errors and counts (a base is never mutated, edits copy it)
function schCheck(W,B,from){from=from|0;const E=[];if(!Array.isArray(W)||!Array.isArray(B)||W.length!==B.length)return ['calendar length changed'];
  let bc=SBC.get(B);if(!bc||bc.n!==B.reduce((s,wk)=>s+wk.length,0)){bc={e:schErrors(B),c:schCounts(B),n:B.reduce((s,wk)=>s+wk.length,0)};SBC.set(B,bc)}
  const old=new Map();for(const e of bc.e)old.set(e,(old.get(e)||0)+1);
  for(const e of schErrors(W)){const n=old.get(e)||0;if(n)old.set(e,n-1);else E.push(e)}
  const cB=bc.c,cW=schCounts(W);for(const id in cB)if(cB[id]!==cW[id])E.push(`school ${id}: ${cB[id]} games became ${cW[id]}`);
  const fp=g=>`${g.h}-${g.a}-${g.hs}-${g.as}-${g.c?1:0}-${g.rv?1:0}`;
  B.forEach((wk,w)=>{const have=new Set((W[w]||[]).map(fp));
    if(w<from){if(wk.length!==(W[w]||[]).length||wk.some(g=>!have.has(fp(g))))E.push(`week ${w} is closed but changed`);return}
    for(const g of wk)if(sbLocked(g)&&!have.has(fp(g)))E.push(`week ${w}: fixed game ${g.h}-${g.a} moved`)});
  return E}
const schValid=(W,B,from)=>!schCheck(W,B,from).length;

/* ----- when and what ----- */
const sbOffOk=()=>S.ph==='off'&&!!S.off&&S.T.length>=TD0.length; // a v1 league grows at the next kickoff: its calendar is not known yet
const sbPreOk=()=>S.ph==='reg'&&S.wk===0&&!S.live&&!(S.sch||[]).some(wk=>wk.some(g=>g.hs!=null));
const sbOpen=()=>!!S&&(sbOffOk()||sbPreOk());
const sbW=()=>S.ph==='off'?(S.nsch&&S.nsch.yr===S.yr+1&&S.nsch.n===S.T.length?S.nsch.W:null):S.sch;
const sbFrom=()=>S.ph==='off'?0:S.wk;
const sbYear=()=>S.ph==='off'?S.yr+1:S.yr;
function sbEnsure(){if(!sbOffOk())return sbW();if(!sbW())S.nsch={yr:S.yr+1,n:S.T.length,W:genSched()};return S.nsch.W}
function sbTakeNext(){const n=S.nsch;S.nsch=null;if(!n||n.yr!==S.yr||n.n!==S.T.length||!Array.isArray(n.W)||schErrors(n.W).length)return null;
  for(const wk of n.W)for(const g of wk){g.hs=null;g.as=null}return n.W}
const sbWeekOk=(W,w,from)=>w>=from&&w<W.length&&!(W[w]||[]).some(g=>g.hs!=null);
// weeks the user could move a game to or from (any non-closed week; week 13 is rivalry week and always full)
const sbEditable=g=>g&&!sbLocked(g);

/* ----- the edit: put the user's game from week wS in week wT against school x (uh: user at home) -----
   Returns {W, notes} with a new calendar that passed the validator, or {err}. W itself is never changed. */
function schPlace(W,o,from){const U=S.u,{wS,wT,x}=o;from=from??0;
  if(!sbWeekOk(W,wS,from)||!sbWeekOk(W,wT,from))return {err:'That week is already closed.'};
  const g0=sbOf(W,wS,U);if(!g0)return {err:'You have no game that week.'};if(!sbEditable(g0))return {err:g0.rv?'Rivalry games are locked.':'Conference games are set by the league.'};
  const O=oth(g0,U);if(x==null||!S.T[x]||x===U)return {err:'Pick another school.'};
  if(T(x).cf===T(U).cf)return {err:'Conference games are set by the league.'};
  if(x!==O&&sbMeets(W,U,x))return {err:`${T(x).n} are already on your schedule.`};
  const W1=W.map(wk=>wk.slice());W1[wS]=W1[wS].filter(g=>g!==g0);
  if(!sbIdle(W1,wT,U))return {err:'You already play that week.'};
  const gx=sbOf(W1,wT,x);if(gx){if(!sbEditable(gx))return {err:`${T(x).n} have a ${gx.rv?'rivalry':'conference'} game that week.`};W1[wT]=W1[wT].filter(g=>g!==gx)}
  W1[wT].push({h:o.uh?U:x,a:o.uh?x:U,hs:null,as:null,c:false});
  const cB=schCounts(W);
  // x gained a game (it was free in wT): it gives up one of its other open non-conference games
  const drops=[null];if(!gx&&x!==O){drops.length=0;W1.forEach((wk,w)=>{if(w===wT||!sbWeekOk(W1,w,from))return;const g=sbOf(W1,w,x);if(g&&sbEditable(g)&&!hasU(g))drops.push({w,g})})}
  for(const d of drops){const W2=d?W1.map((wk,w)=>w===d.w?wk.filter(g=>g!==d.g):wk):W1;
    const cN=schCounts(W2),need=Object.keys(cB).map(Number).filter(id=>cN[id]<cB[id]);
    if(need.some(id=>cB[id]-cN[id]>1)||Object.keys(cB).some(id=>cN[id]>cB[id]))continue;
    if(!need.length){if(schValid(W2,W,from))return {W:W2,notes:sbNotes(W,W2)};continue}
    if(need.length!==2)continue;
    const r=sbRepair(W2,need[0],need[1],[wS,wT,d&&d.w].filter(v=>v!=null),W,from);if(r)return {W:r,notes:sbNotes(W,r)}}
  return {err:x===O?`${T(O).n} can't play that week.`:`No way to fit ${T(x).n} in without breaking another school's schedule.`}}
// give schools A and B (one game short each) a game: with each other, or with the two sides of an open CPU game (3-way)
function sbRepair(W,A,B,pref,base,from){const U=S.u,wks=[...new Set([...pref,...W.map((_,w)=>w)])].filter(w=>sbWeekOk(W,w,from));
  const can=(Wx,w,a,b)=>a!==b&&a!==U&&b!==U&&T(a).cf!==T(b).cf&&sbIdle(Wx,w,a)&&sbIdle(Wx,w,b)&&!sbMeets(Wx,a,b);
  const hm=(Wx,a,b)=>{const H=schHomes(Wx);return H[a]<H[b]||(H[a]===H[b]&&a<b)};
  const add=(Wx,w,a,b)=>{const ah=hm(Wx,a,b);Wx[w]=Wx[w].concat([{h:ah?a:b,a:ah?b:a,hs:null,as:null,c:false}])};
  for(const w of wks)if(can(W,w,A,B)){const Wx=W.map(wk=>wk.slice());add(Wx,w,A,B);if(schValid(Wx,base,from))return Wx}
  for(const w of wks){if(!sbIdle(W,w,A)||!sbIdle(W,w,B))continue;
    for(const gz of W[w]){if(!sbEditable(gz)||hasU(gz))continue;
      for(const [P,Q] of [[gz.h,gz.a],[gz.a,gz.h]]){const Wx=W.map(wk=>wk.slice());Wx[w]=Wx[w].filter(g=>g!==gz);
        if(!can(Wx,w,A,P))continue;add(Wx,w,A,P);if(!can(Wx,w,B,Q))continue;add(Wx,w,B,Q);if(schValid(Wx,base,from))return Wx}}}
  return null}
// plain list of what changed for other schools, for the toast and the confirmation line
function sbNotes(A,B){const fp=(g,w)=>w+':'+sbKey(g),a=new Set(),b=new Set(),out=[];A.forEach((wk,w)=>wk.forEach(g=>a.add(fp(g,w))));B.forEach((wk,w)=>wk.forEach(g=>b.add(fp(g,w))));
  B.forEach((wk,w)=>wk.forEach(g=>{if(!a.has(fp(g,w))&&!hasU(g))out.push({w,h:g.h,a:g.a})}));return out}
function schFlip(W,w,from){const g=sbOf(W,w,S.u);if(!g||!sbEditable(g)||!sbWeekOk(W,w,from??0))return {err:'That game is locked.'};
  const W1=W.map(wk=>wk.slice());W1[w]=W1[w].map(x=>x===g?{...g,h:g.a,a:g.h}:x);return schValid(W1,W,from)?{W:W1,notes:[]}:{err:'That change does not fit.'}}
// commit an edit to the calendar being built (S.sch in the preseason, S.nsch in the offseason)
function sbApply(r){if(!r||r.err||!r.W)return false;const W=sbW(),from=sbFrom();if(!W||!schValid(r.W,W,from))return false;
  if(S.ph==='off')S.nsch.W=r.W;else S.sch=r.W;return true}
/* stakes: how the opponent compares, and what a win or loss is worth */
function sbStake(x){const me=T(S.u),o=T(x),d=Math.round((o.off+o.def)/2-(me.off+me.def)/2),rk=S.rk&&S.rk[x]<=25;
  const k=d>=6?['Giant','y']:d>=2?['Tough','o']:rk?['Ranked','y']:d>-2?['Even','']:d>-6?['Favored','g']:['Tune-up','m'];
  return {d,k:k[0],c:k[1],rk,s:rk?'Ranked: a win moves you up the polls':d>=6?'Upset chance, a loss costs little':d<=-6?'A win does little for the polls':'Even fight'}}
