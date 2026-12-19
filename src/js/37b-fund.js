/* ---------- one program fund: one wallet, one facilities model ----------
   There used to be two currencies: the program budget (S.pts, 15-program.js) and a booster fund (S.bst.v,
   37-facilities.js), and two notions of facilities (the single level t.fac bought from the budget, and the five
   booster-built lines S.bst.lv). Now:
   - One wallet, S.pts (every old caller still works). Money comes in from the yearly allocation, game results,
     booster gifts (bstEarn now pays into S.pts) and a few events; every spender goes through spendBudget.
     fundAdd(n,tx,k) is the only way income enters; spendBudget is wrapped so every payment is also on the ledger.
   - Rollover: up to half the allocation carries into next season (as before), plus everything earned that season
     (game money, booster gifts, events) in full: booster money never expired before, so earned money does not now.
   - One facilities model: the five lines are the facilities. For the user's school t.fac (the 1-5 rating CPU
     schools also use for recruiting and grades) follows from them: t.fac = min(5, f0 + floor(levels/5)), where f0 is
     the campus base the school had when this fund opened (the old Facilities upgrade included). f0 never goes down,
     so a school with t.fac 5 keeps 5 and every effect it had; the old single purchase is gone.
   State: S.fund {f0, log:[{y,tx,n}] newest first (40 kept), sch:{schoolId:{lv,f0}} lines kept per school,
          mv: 1 once a booster balance was moved}. S.bud.inc {kind:n} this season's income by kind.
   Public API: fundAdd(n,tx,k), fundIn(), fundOut(), facRate(), facSync(), facRoom(), facGift(), fundCarry(). */
const FUND_IN={al:'Yearly allocation',carry:'Carried over',games:'Game results',boost:'Boosters',staff:'Staff allowance',ev:'Weekly decisions',lev:'Job leverage',pol:'Requests',nilr:'NIL director savings',other:'Other'};
const FUND_OUT={coord:'Coordinator salaries',pay:'Staff payroll',buy:'Staff buyouts',nil:'Retention NIL',recruitNil:'Recruit NIL',fac:'Facilities',staff:'Recruiting staff',equip:'Strength & equipment',ev:'Weekly decisions',pol:'Political favors'};
const FUND_LOG=40;
function fundLog(tx,n,set){if(!S||!S.fund||!n)return;const L=S.fund.log,y=S.yr;
  const e=L.find(x=>x.y===y&&x.tx===tx&&(set||(x.n>0)===(n>0)));if(e){e.n=set?n:e.n+n}else{L.unshift({y,tx:String(tx),n});if(L.length>FUND_LOG)L.length=FUND_LOG}}
// Income: the only way money enters the wallet. k is a FUND_IN key; tx the ledger line.
function fundAdd(n,tx,k){n=Math.round(n);if(!S||!(n>0))return 0;S.pts=(S.pts||0)+n;k=FUND_IN[k]?k:'other';
  if(S.bud){const I=S.bud.inc||(S.bud.inc={});I[k]=(I[k]||0)+n}fundLog(tx||FUND_IN[k],n);return n}
const spendBudget0=spendBudget;
spendBudget=function(kind,amt){const ok=spendBudget0(kind,amt);if(ok)fundLog(FUND_OUT[kind]||String(kind),-Math.round(amt));return ok};
const fundIn=()=>{const I=(S.bud&&S.bud.inc)||{};return Object.keys(FUND_IN).filter(k=>I[k]>0).map(k=>({k,n:FUND_IN[k],v:I[k]}))};
const fundOut=()=>{const B=(S.bud&&S.bud.by)||{};return Object.keys(B).filter(k=>B[k]>0).map(k=>({k,n:FUND_OUT[k]||k,v:B[k]}))};
// What carries into next season if nothing more is spent: half the allocation (the old rule), plus everything the
// program earned this season (game money, booster gifts, events) in full.
const fundEarned=()=>{const I=(S.bud&&S.bud.inc)||{};let n=0;for(const k in I)if(k!=='al'&&k!=='carry'&&k!=='staff'&&k!=='conf')n+=I[k]||0;return n};
function fundCarry(pts){const b=S.bud||{},al=b.al||0,left=Math.max(0,pts??(S.pts||0)),base=Math.min(left,Math.round(al*.5));return base+Math.min(left-base,fundEarned())}
const budgetYear0=budgetYear;
budgetYear=function(){const keep=S.bud?fundCarry():null;budgetYear0();const b=S.bud;
  if(keep!=null&&keep>b.carry){S.pts+=keep-b.carry;b.carry=keep}
  b.inc={al:b.al};if(b.carry)b.inc.carry=b.carry;fundLog(FUND_IN.al,b.al,1);if(b.carry)fundLog(`Carried over from ${S.yr-1}`,b.carry,1);
  emit('fundYear',b)};
/* ----- facilities: the five lines set the campus rating ----- */
const facSum=()=>S&&S.bst&&S.bst.lv?FAC.reduce((a,f)=>a+(S.bst.lv[f.k]|0),0):0;
function facRate(){const F=S.fund;return Math.min(5,Math.max(1,(F&&F.f0)||T(S.u).fac||1)+Math.floor(facSum()/5))}
// Keep the user's t.fac on the lines. Anything that raised t.fac directly (an old save, an old screen) is absorbed into
// the base, so the rating never drops.
function facSync(){const F=S&&S.fund;if(!F||!S.T||!T(S.u))return;if(F.f0==null){if(!S.sch||!S.sch.length)return;F.f0=T(S.u).fac||1}const t=T(S.u),r=facRate();
  if((t.fac||1)>r)F.f0=Math.min(5,F.f0+((t.fac||1)-r));t.fac=facRate()}
const facRoom=()=>FAC.some(f=>facLv(f.k)<FAC_MAX);
// One free level, paid by the school (job leverage, a facilities request): the cheapest line still open.
function facGift(why){const L=FAC.filter(f=>facLv(f.k)<FAC_MAX).sort((a,b)=>facLv(a.k)-facLv(b.k));const f=L[0];if(!f)return null;
  S.bst.lv[f.k]=facLv(f.k)+1;facSync();news(`${tn(S.u)} get a ${f.n.toLowerCase()} upgrade (level ${facLv(f.k)})${why?', '+esc(why):''}.`);return f}
facBuy=function(k){const f=FAC.find(x=>x.k===k);if(!f||!S.bst)return false;const l=facLv(k),c=facCost(k);if(l>=FAC_MAX||!spendBudget('fac',c))return false;
  S.bst.lv[k]=l+1;facSync();news(`${tn(S.u)} build a ${f.n.toLowerCase()} upgrade (level ${l+1}).`);return true};
// Booster gifts go into the one wallet. bstMul (NIL director, booster council) is 1 unless the staff/power layer says so.
let bstMul=()=>1;
bstEarn=function(n,tx){if(!S||!S.bst||!(n>0))return 0;n=Math.round(n*bstMul());if(!(n>0))return 0;const B=S.bst;if(!B.ys||B.ys.y!==S.yr)B.ys={y:S.yr,n:0};B.ys.n+=n;
  return fundAdd(n,'Boosters: '+String(tx).toLowerCase(),'boost')};
delete BUD.fac; // the five lines are the only place to build
on('userGameDone',()=>{const L=S.lastRes;if(L&&L.pts>0&&!L.fl){L.fl=1;if(S.bud){const I=S.bud.inc||(S.bud.inc={});I.games=(I.games||0)+L.pts}fundLog(FUND_IN.games,L.pts)}}); // 40-weeks pays S.pts directly
on('newSeason',()=>facSync());
on('jobChange',(old,id)=>{const F=S.fund;if(!F)return;F.sch[old]={lv:{...S.bst.lv},f0:F.f0};const o=F.sch[id];
  S.bst.lv=o?{...o.lv}:Object.fromEntries(FAC.map(f=>[f.k,0]));F.f0=o?o.f0:(T(id).fac||1);facSync()});
onUpgrade(s=>{const F=s.fund??={};F.log??=[];F.sch??={};F.f0??=null;
  if(s.sch&&s.sch.length&&F.f0==null&&s.T[s.u])F.f0=s.T[s.u].fac||1;
  if(s.bud&&!s.bud.inc){const b=s.bud;b.by??={};b.inc={al:b.al||0};if(b.carry)b.inc.carry=b.carry; // a season already under way: rebuild its ledger
    const g=Math.round((s.pts||0)-(b.carry||0)-(b.al||0)+(b.sp||0));if(g>0)b.inc.games=g;
    const L=[];if(b.al)L.push({y:b.y??s.yr,tx:FUND_IN.al,n:b.al});if(b.carry)L.push({y:b.y??s.yr,tx:`Carried over from ${(b.y??s.yr)-1}`,n:b.carry});if(g>0)L.push({y:b.y??s.yr,tx:FUND_IN.games,n:g});
    for(const k in b.by)if(b.by[k]>0)L.push({y:b.y??s.yr,tx:FUND_OUT[k]||k,n:-b.by[k]});F.log.push(...L.reverse())}
  if(s.bst&&s.bst.v>0){const v=Math.round(s.bst.v);s.bst.v=0;s.pts=(s.pts||0)+v;if(s.bud)s.bud.inc.boost=(s.bud.inc.boost||0)+v;
    F.log.unshift({y:s.yr,tx:'Booster fund moved into the program fund',n:v});if(F.log.length>FUND_LOG)F.log.length=FUND_LOG;F.mv=1}
  if(F.f0!=null)facSync()});
