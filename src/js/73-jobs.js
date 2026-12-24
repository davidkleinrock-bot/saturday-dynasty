/* ---------- job offers for the user: the offer sheet, leverage, a clean move ----------
   The carousel (71-carousel.js) already decides which open jobs call after a strong season, and takeJob (70-offseason.js)
   moves the coach. This file adds:
     jbPerks(id)   what a school offers (prestige, facilities, budget, staff levels, AD, expected wins) for the sheet
     jbFilter      called by ccOffers: the Job offers setting (S.set.jobs, off = no calls unless you are let go),
                   offers you turned down stay gone, and the 'outgrown' call: a coach whose reputation has passed a
                   smaller school by JB_GAP can get one offer even after an ordinary year (rare, and never after a bad one).
     jbLev(id,k)   turn an offer down and use it as leverage: one raise from your AD (facilities, recruiting staff or
                   budget), at most once every JB_LEV_YRS seasons at a school.
     jobChange     everything keyed on the old school is reset when S.u changes (hooked on takeJob's event):
                   manual depth chart, camp battles, portal window, released list, practice overrides, and the
                   program upgrade levels (S.up), which belong to the school, not the coach.
   Coach record, level, abilities, coordinators and history all stay with the coach.
   State: S.jb {levY,levU,dec:[ids],decY,xo,xoY}. Views: 93c-depth-views.js. */
const JB_GAP=12,JB_LEV_YRS=3;
const jbOn=()=>setting('jobs')!==0;
const jbUp=id=>{const pr=T(id).pr;return{str:cl(Math.round((pr-60)/14),0,2),rec:cl(Math.round((pr-58)/14),0,2)}};
function jbPerks(id){const t=T(id),up=jbUp(id),A=ADT[adtOf(id)]||ADT[1];
  return{id,pr:t.pr,st:pstar(t.pr),fac:t.fac||1,bud:schoolBudget(id),ovr:ovr(id),ad:A.n,adh:A.h,exp:Math.round(cl(6+(t.pr-62)/6,2.5,11.5)),str:up.str,rec:up.rec,cf:t.cf,riv:t.riv,tr:t.tr}}
const jbLevOk=()=>{const J=S.jb;return !!J&&!(S.off&&S.off.fired)&&(J.levU!==S.u||J.levY==null||S.yr-J.levY>=JB_LEV_YRS)};
const JB_LEV={fac:{n:'Facilities upgrade',h:'One facility level, paid for by the school.',ok:()=>facRoom()},
  rec:{n:'Recruiting staff',h:'One more level of recruiting staff: +6 hours every week.',ok:()=>((S.up||{}).rec||0)<4},
  bud:{n:'Bigger budget',h:'A one-time payment worth 40% of your yearly budget.',ok:()=>true}};
function jbDecline(id){const J=S.jb,bd=S.cc2&&S.cc2.bd;if(J.decY!==S.yr){J.decY=S.yr;J.dec=[]}if(!J.dec.includes(id))J.dec.push(id);
  if(bd)bd.of=bd.of.filter(x=>x!==id);if(S.off)S.off.offers=(S.off.offers||[]).filter(x=>x!==id)}
function jbLev(id,k){id=+id;const o=S.off,L=JB_LEV[k];if(!o||S.ph!=='off'||!(o.offers||[]).includes(id))return 'That offer is gone.';if(o.fired)return 'You have no job to bargain with.';
  if(!jbLevOk())return `Your AD gave you a raise not long ago. Ask again in ${JB_LEV_YRS-(S.yr-S.jb.levY)} year${JB_LEV_YRS-(S.yr-S.jb.levY)===1?'':'s'}.`;if(!L||!L.ok())return 'That is already as good as it gets here.';
  if(k==='fac')facGift('job leverage');else if(k==='rec')S.up.rec=(S.up.rec||0)+1;else fundAdd(Math.round(schoolBudget(S.u)*.4),'Job leverage: the AD pays to keep you','lev');
  S.jb.levY=S.yr;S.jb.levU=S.u;jbDecline(id);S.coach.sec=cl(S.coach.sec+3,0,100);
  news(`${esc(S.coach.n)} turns down ${tn(id)} and stays at ${tn(S.u)}. The AD answers with ${k==='fac'?'a facilities upgrade':k==='rec'?'more recruiting staff':'a bigger budget'}.`);return ''}
// ccOffers hands over its list; returns the list the user really sees
function jbFilter(bd,o,of,open){const J=S.jb;if(!J||o.fired)return of;if(!jbOn())return [];
  const dec=J.decY===S.yr?J.dec:[];of=of.filter(id=>!dec.includes(id));
  if(J.xoY===S.yr&&J.xo!=null&&open.includes(J.xo)&&!dec.includes(J.xo)&&!of.includes(J.xo)&&of.length<3)of.push(J.xo);return of}
on('endSeason',o=>{const J=S.jb,c=S.coach,bd=S.cc2&&S.cc2.bd;if(!J||!bd||!o||o.fired||!jbOn()||(o.offers||[]).length)return;
  if(c.rep<o.prB+JB_GAP||(c.ten||0)<3||o.w-ccExp(o.prB)<-2||rtH(S.yr*7+S.u,991+c.w*13+c.l*5+(c.xp|0))>=.3)return; // a hash, not Math.random: seeded seasons keep their sequence
  const L=bd.j.filter(j=>!j.st&&j.id!==S.u&&T(j.id).pr>=jbLo(o.prB)&&T(j.id).pr<=c.rep+40).map(j=>j.id);if(!L.length)return;
  J.xo=L[Math.floor(rtH(S.yr*11+S.u,77+c.w)*L.length)];J.xoY=S.yr;bd.of=[J.xo];o.offers=[J.xo];news(`Rumor mill: ${tn(J.xo)} think ${esc(c.n)} has outgrown ${tn(S.u)}.`)});
on('jobChange',(old,id)=>{S.dc={};S.camp=null;S.cutL=[];if(S.prac){S.prac.g={};S.prac.rep=null;S.prac.done=-1}if(S.ptl){S.ptl.done=1;S.ptl.fin=1}
  S.up={...jbUp(id)};if(S.jb){S.jb.dec=[];S.jb.xo=null}if(typeof UI!=='undefined'){UI.open=null;UI.jb=null;UI.rpid=null;UI.dpos=null}
  for(const p of S.ros)if(typeof ensureP==='function')ensureP(p);calcUR()});
onUpgrade(S=>{const J=S.jb??={};J.levY??=null;J.levU??=S.u;J.dec??=[];J.decY??=null;J.xo??=null;J.xoY??=null;if(S.set)S.set.jobs??=1});
