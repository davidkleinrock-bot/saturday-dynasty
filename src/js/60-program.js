/* ---------- program: 14 school grades, team prestige, athletic director, job security, budget ----------
   Public API (other modules may call these):
     schoolGrade(id,key[,p])  1..5 for a grade key (also accepts recruiting motivation keys: brand, coach, trad, life, gday)
     schoolGradeL(id,key[,p]) letter D- .. A+          schoolGrades(id) [{k,n,v(0..11),l,s(score),fx(fixed)}]
     teamPrestige(id)         0..5 stars               pgSecState(sec) security label
   State: t.ad (0 patient, 1 balanced, 2 impatient), t.cct (conference titles), t.hc (CPU head coach, 62-carousel),
   S.ad {y,id,g:[{k,n,f(firm),st}],sp,f0,res}, S.gtr {w,c,y} grade snapshots (strings of grade indexes), S.bud budget recap. */
const PGR=[['pt','Playing Time'],['sty','Playing Style'],['win','Championship Contender'],['trd','Program Tradition'],['cmp','Campus Lifestyle'],['stad','Stadium Atmosphere'],['pro','Pro Potential'],['brd','Brand Exposure'],['aca','Academic Prestige'],['conf','Conference Prestige'],['cpr','Coach Prestige'],['cst','Coach Stability'],['fac','Athletic Facilities'],['home','Proximity to Home']];
const PGK=PGR.map(g=>g[0]),PG_FIX=new Set(['cmp','aca']);
/* recruiting motivation keys -> grade keys */
const PG_AL={brand:'brd',coach:'cst',trad:'trd',life:'cmp',gday:'stad',tradition:'trd',campus:'cmp',stadium:'stad'};
const PG_L=['D-','D','D+','C-','C','C+','B-','B','B+','A-','A','A+'];
const pgIx=v=>cl(Math.floor(v/100*12),0,11);
/* talent near campus by home region: East, Midwest, South, West, Plains, Southwest */
const PG_RG=[56,48,94,72,40,86];
const PG_ADN=['Patient','Balanced','Impatient'],PG_ADH=['Gives a rebuild time','Wants steady progress','Wants to win now'];
const pgH=(id,k)=>hsh(id|0,k+400);
/* Deterministic per-school traits, so the school picker shows what a new dynasty will have. */
const pgFac=(id,pr)=>cl(Math.round((pr-50)/9)+[-1,0,0,1][Math.floor(pgH(id,31)*4)],1,5);
const pgAca=id=>1+Math.floor(pgH(id,32)*5);
const pgAdT=(id,pr)=>{const x=pgH(id,21)+(pr-72)/90;return x<.33?0:x>.82?2:1};
/* Per-round data shared by every team's grades. */
let PGD={s:null,k:''};
function pgData(){const k=S.yr+':'+S.wkey+':'+S.ph+':'+S.T.length;if(PGD.s===S&&PGD.k===k)return PGD;
  const rc=recs(),rw={},hw={},cp={},nt={};for(const t of S.T){rw[t.id]=0;hw[t.id]=[0,0];nt[t.id]=0}
  for(const g of allGames()){if(g.hs==null)continue;const w=winner(g),l=loser(g);if((S.rk[l]||99)<=25)rw[w]++;if(!neutral(g)){hw[g.h][1]++;if(w===g.h)hw[g.h][0]++}}
  for(const c of S.champs||[])if(nt[c.id]!=null)nt[c.id]++;
  S.cfn.forEach((_,c)=>{const a=S.T.filter(t=>t.cf===c);cp[c]=a.length?a.reduce((s,t)=>s+t.pr,0)/a.length:60});
  PGD={s:S,k,rc,rw,hw,cp,nt};return PGD}
/* Inputs for one team: x = {id,pr,bp,off,def,fac,aca,rg,ovr,rk,w,l,ppg,rw,hwp,cpa,nt,cct,me,rep,sec,ten,int,ros,hc} */
function pgCtx(id){const t=T(id),d=pgData(),r=d.rc[id],gp=r.w+r.l,me=id===S.u,c=S.coach,hw=d.hw[id];
  let ros=null;if(me){const st=POS.flatMap(p=>starters(p));ros=st.length?st.filter(p=>p.y>=4).length/st.length:.25}
  return {id,pr:t.pr,bp:t.bp??t.pr,off:t.off,def:t.def,fac:t.fac||3,aca:t.aca||3,rg:teamRg(id),ovr:ovr(id),rk:S.rk[id]||99,w:r.w,l:r.l,ppg:gp?r.pf/gp:null,rw:d.rw[id],hwp:hw[1]?hw[0]/hw[1]:null,cpa:d.cp[t.cf],nt:d.nt[id],cct:t.cct||0,me,
    rep:c.rep,sec:c.sec,ten:c.ten,int:me&&S.car&&S.car.int?S.car.int.length:0,ros,hc:t.hc}}
/* Score 0..100 per grade. */
function pgScores(x){const h=k=>pgH(x.id,k),rk=x.rk<=25?26-x.rk:0;
  return {pt:108-x.pr*.95+h(1)*14+(x.ros!=null?(x.ros-.25)*60:0),
    sty:22+(x.off-55)*1.6+(x.ppg!=null?(x.ppg-27)*1.1:0)+h(2)*10,
    win:(x.ovr-58)*2.2+rk*1.4,
    trd:10+(x.bp-40)*1.5+x.nt*6+Math.min(x.cct,10)*2+(x.pr-x.bp)*.5,
    cmp:22+h(5)*74,
    stad:(x.pr-40)*1.3+(x.bp-60)*.4+(x.hwp!=null?(x.hwp-.5)*16:0)+h(6)*10-4,
    pro:(x.pr-40)*1.2+(x.ovr-65)+h(7)*8,
    brd:(x.pr-45)*1.25+(x.cpa-60)*.8+rk*.9+x.rw*3,
    aca:6+x.aca*16+h(9)*12,
    conf:(x.cpa-55)*3,
    cpr:x.me?8+x.rep*.9:x.hc?(x.hc[1]-25)*1.3:40,
    cst:x.me?30+Math.min(x.ten,8)*6+(x.sec-50)*.5-x.int*12:x.hc?36+Math.min(x.hc[2],8)*6:20,
    fac:x.fac*18-8+h(13)*10,
    home:PG_RG[x.rg]+h(14)*10-5}}
const PG_W={trd:3,win:2,brd:2,pro:2,stad:1.5,conf:1.5,fac:1.5,cpr:1,aca:.5,sty:.5};
const pgStars=sc=>{let s=0,w=0;for(const k in PG_W){s+=cl(sc[k],0,100)*PG_W[k];w+=PG_W[k]}return cl(Math.round((s/w-15)/13.5),0,5)};
function pgList(sc){return PGR.map(([k,n])=>{const v=pgIx(sc[k]);return {k,n,v,l:PG_L[v],s:Math.round(cl(sc[k],0,100)),fx:PG_FIX.has(k)}})}
function schoolGrades(id){return pgList(pgScores(pgCtx(id)))}
function teamPrestige(id){return pgStars(pgScores(pgCtx(id)))}
/* 1..5 for any grade key; pt and home can depend on a prospect p ({p: position, rg: home region}). */
function schoolGrade(id,key,p){key=PG_AL[key]||key;
  if(key==='home'&&p&&p.rg!=null){const r=teamRg(id);return p.rg===r?5:Math.abs(p.rg-r)===1?3:2}
  if(key==='pt'&&p&&p.p&&id===S.u){const n=S.ros.filter(x=>x.p===p.p&&x.y<4&&x.o>=(p.o||0)-3).length;return cl(5-Math.round(n*2/Math.max(1,START[p.p]||1)),1,5)}
  const sc=pgScores(pgCtx(id));if(sc[key]==null)return 3;return 1+Math.floor(pgIx(sc[key])*5/12)}
const schoolGradeL=(id,key,p)=>{key=PG_AL[key]||key;if(key==='home'||key==='pt'){if(p)return ['D','C-','C+','B','A'][schoolGrade(id,key,p)-1]}const sc=pgScores(pgCtx(id));return PG_L[pgIx(sc[key]??50)]};
/* Preview for the school picker (TD0 row k, before the dynasty exists). */
function pgPreview(k){const d=TD0[k],mates=TD0.filter(x=>x[6]===d[6]),cpa=mates.reduce((s,x)=>s+x[5],0)/mates.length;
  const sc=pgScores({id:k,pr:d[5],bp:d[5],off:d[5],def:d[5],fac:pgFac(k,d[5]),aca:pgAca(k),rg:d[7],ovr:d[5],rk:99,w:0,l:0,ppg:null,rw:0,hwp:null,cpa,nt:0,cct:0,me:true,rep:35,sec:60,ten:0,int:0,ros:null});
  return {g:pgList(sc),st:pgStars(sc),ad:pgAdT(k,d[5])}}
const pgGc=v=>v>=9?'Gd':v>=6?'W':v<=2?'L':'';
const pgStr=id=>schoolGrades(id).map(g=>String.fromCharCode(97+g.v)).join('');
/* ---------- athletic director goals ---------- */
const PG_EXP=pr=>cl(Math.round(5.5+(pr-62)/7),3,11);
function pgGoalTxt(g){const u=S.u;switch(g.k){case'w':return `Win ${g.n} games`;case'cw':return `Win ${g.n} conference games`;case'riv':return `Beat ${esc(T(T(u).riv).n)}`;case't25':return 'Finish in the Top 25';case't10':return 'Finish in the Top 10';
  case'cc':return 'Win the '+esc(cfN(T(u).cf));case'po':return 'Make the playoff';case'bw':return 'Win a postseason game';case'cls':return `Sign a top-${g.n} recruiting class`;case'fac':return 'Upgrade the facilities'}return ''}
function pgGen(){const u=S.u,t=T(u),P=t.pr,ad=t.ad??1,exp=PG_EXP(P)+(ad===2?1:ad===0?-1:0),riv=t.riv!=null&&T(t.riv),cn=S.T.length,clsN=n=>Math.max(3,Math.round(n*cn/72));
  const firm=[{k:'w',n:cl(exp,3,11)}],str=[{k:'w',n:cl(exp+2,4,12)}];
  if(riv)(riv.pr<=P+4?firm:str).push({k:'riv'});
  if(P>=74)firm.push({k:'t25'});else str.push({k:'t25'});
  if(P>=82)str.push({k:'t10'});
  if(P>=88)firm.push({k:'cc'});else if(P>=66)str.push({k:'cc'});
  if(P>=90)firm.push({k:'po'});else if(P>=72)str.push({k:'po'});
  if(P<74)firm.push({k:'bw'});
  firm.push({k:'cls',n:clsN(P>=85?15:P>=72?30:50)});str.push({k:'cls',n:clsN(P>=85?6:P>=72?15:30)});
  if(t.fac<5)str.push({k:'fac'});
  const nF=ad===0?1:2,out=[],used=new Set(),take=(L,f)=>{const c=shuf(L).find(x=>!used.has(x.k));if(c){used.add(c.k);out.push({...c,f,st:0})}};
  take(firm.slice(0,1),1);while(out.length<nF)take(firm,1);while(out.length<3&&str.some(x=>!used.has(x.k)))take(str,0);while(out.length<3)take(firm,1);
  return out}
/* Live state of a goal: [progress text, status 1 met / -1 failed / 0 open]; fin = season is over. */
function pgGoalSt(g,fin){const u=S.u,rc=pgData().rc[u],rk=S.rk[u]||99,po=S.ph!=='reg'&&S.ph!=='ccg';
  const post=[...S.ccg,...(S.fr||[]),...S.po.flat(),...(S.bowl?[S.bowl]:[])].filter(x=>x.hs!=null&&hasU(x)&&winner(x)===u&&x.cf==null).length;
  switch(g.k){case'w':return[`${rc.w} of ${g.n}`,rc.w>=g.n?1:fin?-1:0];case'cw':return[`${rc.cw} of ${g.n}`,rc.cw>=g.n?1:fin?-1:0];
    case'riv':{const x=S.sch.flat().find(x=>x.rv&&hasU(x));if(!x)return['No game',fin?1:0];return x.hs==null?['Final week',0]:winner(x)===u?['Won',1]:['Lost',-1]}
    case't25':case't10':{const n=g.k==='t25'?25:10;return[rk<=25?'#'+rk:'NR',fin?(rk<=n?1:-1):0]}
    case'cc':{const ch=S.cch||[];if(S.ph==='reg')return[ordn(standings(T(u).cf).indexOf(u)+1)+' in conf',0];return ch.includes(u)?['Champions',1]:S.ph==='ccg'&&S.ccg.some(x=>hasU(x)&&x.hs==null)?['Title game',0]:['Missed',-1]}
    case'po':{if(!po)return[S.cfp&&S.cfp[u]?'CFP #'+S.cfp[u]:rk<=25?'#'+rk:'NR',0];return (S.seed||[]).includes(u)?['In the field',1]:['Missed',-1]}
    case'bw':return post?['Won',1]:[fin?'No win':po?'Bowl season':'Postseason',fin?-1:0];
    case'cls':{const r=pgClsRank();return[r?'#'+r:'None yet',fin?(r&&r<=g.n?1:-1):0]}
    case'fac':return[(S.ad&&T(u).fac>S.ad.f0)?'Upgraded':'Tier '+T(u).fac,(S.ad&&T(u).fac>S.ad.f0)?1:fin?-1:0]}return['',0]}
function pgClsRank(){if(S.off&&S.off.clsRank&&S.ph==='off')return S.off.clsRank;try{if(typeof classRank==='function')return classRank()}catch(e){}
  const cs={};for(const p of S.pool||[])if(p.cm!=null)cs[p.cm]=(cs[p.cm]||0)+(p.st||1)**1.4;if(!cs[S.u])return 0;return S.T.map(t=>t.id).sort((a,b)=>(cs[b]||0)-(cs[a]||0)).indexOf(S.u)+1}
/* Make sure this season's director goals exist (new season, new job, or a migrated save). */
function pgEnsure(){if(!S)return;if(!S.ad||S.ad.y!==S.yr||S.ad.id!==S.u){if(S.ph==='off'&&S.ad&&S.ad.id===S.u)return;const f0=T(S.u).fac;S.ad={y:S.yr,id:S.u,g:pgGen(),sp:S.coach.sec,f0,res:null}}
  if(!S.gtr){const c=pgStr(S.u);S.gtr={w:c,c,y:c}}}
const pgSecState=s=>s>=70?'Secure':s>=45?'Stable':s>=30?'Warm seat':'Hot seat';
const pgTm=()=>[.7,1,1.35][T(S.u).ad??1];
const pgFireAt=()=>[12,18,25][T(S.u).ad??1];
/* Change job security; losses are scaled by the director's temperament and softened by Booster Trust. */
function pgSec(d){const c=S.coach;if(d<0)d*=pgTm()*(1-coachFx('trust'));c.sec=cl(Math.round((c.sec+d)*10)/10,0,100);return d}
on('newSeason',()=>{S.ad=null;S.gtr=null;pgEnsure();S.coach.sec=Math.round(S.coach.sec);S.ad.sp=S.coach.sec});
on('userGameEnd',gm=>{pgEnsure();const u=S.u,won=winner(gm)===u,op=oth(gm,u),ork=S.rk[op]||99,t=T(u);let d=0;
  if(won){d=1.5+(ork<=25?2:0)+(gm.rv?2:0)+(S.ph!=='reg'?2:0)}else{d=-1.5;if(T(op).pr<t.pr-12&&ork>25)d-=3;if(gm.rv)d-=2;if(ork<=10)d+=1}
  const v=pgSec(d);S.lastSec=Math.round(v*10)/10});
on('ranked',()=>{if(!S||!S.ad)return;S.ad.sp=S.coach.sec;const c=pgStr(S.u);if(!S.gtr)S.gtr={w:c,c,y:c};else{S.gtr.w=S.gtr.c;S.gtr.c=c}});
/* Season end: grade the director's goals, settle job security (no firing in year one), refresh the budget. */
on('endSeason',off=>{if(!S.ad)pgEnsure();const c=S.coach,u=S.u,t=T(u),ad=S.ad,rc=recs()[u];
  for(const x of S.T)if((S.cch||[]).includes(x.id))x.cct=(x.cct||0)+1;
  for(const x of S.T){if(x.id===u)continue;const tg=cl(Math.round((x.pr-50)/9),1,5);if(x.fac<tg&&R()<.25)x.fac++;else if(x.fac>tg+1&&R()<.15)x.fac--}
  const res=ad.g.map(g=>{const [txt,st]=pgGoalSt(g,true);return{...g,st:st>0?1:-1,txt}});ad.res=res;
  const met=res.filter(g=>g.st>0).length;let s=ad.sp??c.sec;c.sec=s;
  for(const g of res)pgSec(g.f?(g.st>0?6:-12):(g.st>0?9:-1));
  const champ=off.champ===u,inPO=(S.seed||[]).includes(u),cc=(S.cch||[]).includes(u);
  pgSec((champ?15:0)+(cc?6:0)+(inPO?6:0));const dw=rc.w-PG_EXP(t.pr);pgSec(dw*3);
  c.sec=Math.round(cl(c.sec+(55-c.sec)*.1,0,100));
  off.ad={res,met,secB:Math.round(s),secA:c.sec,state:pgSecState(c.sec),tm:t.ad??1};
  const fired=c.ten>=2&&c.sec<pgFireAt();off.fired=fired;off.ten1=c.ten<2&&c.sec<pgFireAt();
  if(fired)news(`${esc(c.n)} is fired by ${tn(u)} after ${c.ten} seasons.`);else if(off.ten1)news(`${tn(u)} keep ${esc(c.n)} through a rough first year.`);
  /* budget: half of what is left carries over, plus a base from prestige and performance bonuses */
  const st=teamPrestige(u),base=40+st*12,it=[['Base budget ('+st+'★ program)',base],[rc.w+' wins',rc.w*3]];
  if(cc)it.push(['Conference title',25]);if(inPO)it.push(['Playoff berth',30]);if(champ)it.push(['National title',60]);if(S.bowl&&S.bowl.hs!=null&&winner(S.bowl)===u)it.push(['Bowl win',15]);if(met)it.push([met+' director goal'+(met>1?'s':'')+' met',met*10]);
  const cr=pgClsRank();if(cr&&cr<=25)it.push(['Top-25 class',15]);
  let sum=it.reduce((a,x)=>a+x[1],0);const dn=coachFx('donor');if(dn){const v=Math.round(sum*dn);it.push(['Donor Circle',v]);sum+=v}
  const carry=Math.floor(Math.max(0,S.pts)/2);S.bud={y:S.yr,carry,lost:Math.max(0,S.pts)-carry,it,tot:carry+sum};S.pts=carry+sum});
MIG.push(s=>{if(!s||!Array.isArray(s.T))return;const nw=!(s.sch&&s.sch.length)&&!(s.hist&&s.hist.length);
  for(const t of s.T){if(nw&&t.id<TD0.length&&TD0[t.id][0]===t.n){t.fac=pgFac(t.id,t.pr);t.aca=pgAca(t.id)}
    if(t.ad==null)t.ad=pgAdT(t.id,t.bp??t.pr);if(t.cct==null)t.cct=0}
  if(s.ad===undefined)s.ad=null;if(s.gtr===undefined)s.gtr=null;if(s.bud===undefined)s.bud=null;if(s.coach&&typeof s.coach.sec!=='number')s.coach.sec=60});
Object.assign(TEST,{schoolGrade,schoolGradeL,schoolGrades,teamPrestige,pgPreview,pgGoalSt,pgEnsure,pgSecState,PGR,PG_L,pgFireAt});
