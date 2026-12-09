/* ---------- recruiting ---------- */
const th=p=>50+p.st*22;
const hrsWk=()=>50+6*((S.up||{}).rec||0)+Math.round(coachBonus('recruitHours'));
function rMult(p){const t=T(S.u);return(.55+t.pr/100+(p.rg===(t.rg??t.cf)?.3:0)+S.coach.rep/300+(t.fac-3)*.05)*p.fit*(1+coachBonus('recruitPitch'))}
function sg(k,p){const t=T(S.u);if(k==='fac')return t.fac;if(k==='aca')return t.aca;if(k==='home')return p&&p.rg===(t.rg??t.cf)?5:2;
  if(k==='win'){const r=S.rk[S.u];return r<=5?5:r<=12?4:r<=25?3:t.pr>=70?2:1}if(k==='pro')return cl(Math.round(((t.pr+S.coach.rep)/2-30)/12),1,5);
  if(k==='pt'){if(!p)return 3;const n=S.ros.filter(x=>x.p===p.p&&x.y<4&&x.o>=p.o-3).length;return cl(5-n,1,5)}return 3}
const LG=v=>'FDCBA'[cl(v,1,5)-1];
function pitches(p){const ks=Object.keys(MOT),out=[];let seed=(p.i*7919+S.wkey*104729)%2147483646+1;const rnd=()=>{seed=seed*16807%2147483647;return seed/2147483647};
  const pool=ks.slice();if(rnd()<.75){out.push(p.mo[rnd()<.6?0:1]);pool.splice(pool.indexOf(out[0]),1)}while(out.length<3)out.push(pool.splice(Math.floor(rnd()*pool.length),1)[0]);return out.sort()}
function genPool(){S.pool=[];const ps=[];for(const p of POS)for(let i=0;i<PW[p];i++)ps.push(p);
  for(let i=0;i<150;i++){const x=R(),st=x<.05?5:x<.2?4:x<.58?3:x<.88?2:1,base=[0,46,53,59,66,73][st];const o=Math.round(base+rf(0,7)),rg=ri(0,REG.length-1),want=30+st*13;
    const cands=S.T.filter(t=>t.id!==S.u).map(t=>({id:t.id,w:Math.exp(-Math.abs(t.pr-want)/11)*((t.rg??t.cf)===rg?1.8:1)*R()})).sort((a,b)=>b.w-a.w).slice(0,3);const ci={};for(const c of cands)ci[c.id]=rf(0,18);
    const dx=R(),mo=shuf(Object.keys(MOT)).slice(0,2);S.pool.push({i:++S.pid,f:pick(FN),l:pick(LN),p:pick(ps),st,o,est:o+ri(-7,7),pt:cl(o+ri(8,24),o,99),dv:dx<.15?0:dx<.83?1:2,mo,rg,fit:+rf(.75,1.25).toFixed(2),ui:0,ci,b:0,of:0,v:0,vs:0,sc:0,pw:-1,cm:null})}
  S.pool.sort((a,b)=>b.st-a.st||b.o-a.o)}
const leaving=()=>S.ros.filter(p=>p.y>=4).length;
const commits=()=>S.pool.filter(p=>p.cm===S.u);
const openSpots=()=>Math.max(0,56-(S.ros.length-leaving()));
const offersOut=()=>S.pool.filter(p=>p.of&&p.cm==null).length;
const maxOffers=()=>Math.max(4,openSpots()-commits().length+5);
function rival(p){let best=null,v=-1;for(const id in p.ci)if(p.ci[id]>v){v=p.ci[id];best=+id}return{id:best,v}}
function recruitWeek(){for(const p of S.pool){if(p.cm!=null)continue;for(const id in p.ci)p.ci[id]+=rf(3,9)*(.6+T(+id).pr/100);
  const rv=rival(p),t=th(p);if(p.of&&p.ui>=t&&p.ui>=rv.v){p.cm=S.u;news(`${'★'.repeat(p.st)} ${p.p} ${esc(p.f+' '+p.l)} commits to ${tn(S.u)}!`)}
  else if(rv.v>=t&&rv.v>p.ui){p.cm=rv.id;if(p.b)news(`${p.p} ${esc(p.f+' '+p.l)} picks ${tn(rv.id)} over ${tn(S.u)}.`)}}S.hrs=hrsWk()}
function signingDay(){for(const p of S.pool){if(p.cm!=null)continue;const rv=rival(p);if(p.of&&p.ui>=rv.v&&p.ui>=th(p)*.6)p.cm=S.u;else p.cm=rv.id}}

