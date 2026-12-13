/* ---------- coordinators (career2) ----------
   An Offensive and a Defensive Coordinator. Each has an original generated name, a rating (55-95), a level (1-10,
   from XP earned with wins), an archetype and ONE visible perk that feeds coachBonus() (the wrapper below keeps the
   original function and adds staff effects). Salaries come out of the program budget at the start of each season;
   hiring is limited by the staff pool (a share of the yearly budget). After a 9+ win season bigger schools may poach
   a coordinator (heads-up in the late season, a raise halves the risk); a coordinator who becomes a head coach grows
   your coaching tree (+1% pitch each, up to 6). Hiring happens in the offseason ('staff' step, and Program > Staff).
   State: S.staff={oc,dc,cand:[],tree,watch:{oc,dc},left:[],y,log:[]}
   coordinator: {n,sd:'o'|'d',pk,r,lvl,xp,sal,yrs,rz (raise year)}
   Public: staffBonus(k), perkVal(c), perkText(c), staffCap(), staffSal(), hireCoord(i), giveRaise(sd), poachOdds(c)
   Events: emit('staffWatch',{sd,c}) when bigger schools start watching a coordinator (late season). */
const STAR={call:'Play-caller',dev:'Developer',rec:'Recruiter'};
const STPK={
  air:{sd:'o',ar:'call',n:'Air Raid',k:'gamePass',u:'pt',h:'rating on pass plays'},
  ground:{sd:'o',ar:'call',n:'Ground Control',k:'gameRun',u:'pt',h:'rating on run plays'},
  rzo:{sd:'o',ar:'call',n:'Red Zone Chef',k:'redZoneOff',u:'rz',h:'rating inside the opponent 20'},
  qb:{sd:'o',ar:'dev',n:'QB Whisperer',k:'growthQB',u:'qb',h:'offseason growth for quarterbacks'},
  devo:{sd:'o',ar:'dev',n:'Skill Builder',k:'growthOff',u:'pc',h:'offseason growth on offense'},
  reco:{sd:'o',ar:'rec',n:'Trail Boss',k:'recruitHours',u:'hr',h:'recruiting hours a week'},
  cov:{sd:'d',ar:'call',n:'Coverage Guru',k:'gameDefPass',u:'pt',h:'rating against the pass'},
  wall:{sd:'d',ar:'call',n:'Run Fits',k:'gameDefRun',u:'pt',h:'rating against the run'},
  rzd:{sd:'d',ar:'call',n:'Red Zone Lockdown',k:'redZoneDef',u:'rz',h:'rating defending your 20'},
  devd:{sd:'d',ar:'dev',n:'Defensive Developer',k:'growthDef',u:'pc',h:'offseason growth on defense'},
  recd:{sd:'d',ar:'rec',n:'Area Recruiter',k:'recruitHours',u:'hr',h:'recruiting hours a week'}};
const stQ=c=>cl((c.r-55)/35,0,1.2)+((c.lvl||1)-1)*.06; // 0 at a 55 rookie, ~1.5 at a 90 level 10
function perkVal(c){if(!c)return 0;const P=STPK[c.pk];if(!P)return 0;const q=stQ(c);
  switch(P.u){case'pt':return +(.3+.8*q).toFixed(1);case'rz':return +(1+2*q).toFixed(1);case'qb':return +(.1+.3*q).toFixed(2);case'pc':return +(.04+.12*q).toFixed(2);case'hr':return Math.round(2+5*q)}return 0}
function perkText(c){const P=STPK[c.pk],v=perkVal(c);if(!P)return '';return (P.u==='qb'||P.u==='pc'?'+'+Math.round(v*100)+'% ':P.u==='hr'?'+'+v+' ':'+'+v+' ')+P.h}
const stSalOf=(r,l)=>Math.round(8+(r-55)*.9+(l||1)*1.5);
const staffCap=()=>Math.round((S.bud&&S.bud.al||schoolBudget(S.u))*.36);
const staffSal=(skip)=>['oc','dc'].reduce((a,k)=>a+(k!==skip&&S.staff[k]?S.staff[k].sal:0),0);
function mkCoord(sd,r,lvl,pk){const L=Object.keys(STPK).filter(k=>STPK[k].sd===sd);r=cl(Math.round(r),55,95);lvl=lvl||1;
  return{n:pick(FN)+' '+pick(LN),sd,pk:pk&&STPK[pk]?pk:pick(L),r,lvl,xp:0,sal:stSalOf(r,lvl),yrs:0,rz:0}}
function staffBonus(k){if(!S||!S.staff)return 0;let v=0;for(const sd of ['oc','dc']){const c=S.staff[sd];if(c&&STPK[c.pk]&&STPK[c.pk].k===k)v+=perkVal(c)}
  if(k==='recruitPitch')v+=.01*Math.min(6,S.staff.tree||0);return v}
{const cb0=coachBonus;coachBonus=function(k){return cb0(k)+staffBonus(k)}}
// three candidates a side: a bargain, a solid pick and a star, priced against your staff pool
function genCands(){const P=typeof teamPrestige==='function'?teamPrestige(S.u):3,base=56+P*3.2,out=[];
  for(const sd of ['o','d'])for(const d of [-6,2,11]){const c=mkCoord(sd,base+d+ri(-3,3),d>8?ri(2,5):ri(1,3));c.y=S.yr;out.push(c)}
  S.staff.cand=out}
const poachOdds=c=>c?cl(.08+(c.r-65)*.01+((c.lvl||1)-1)*.015,0,.45)*(c.rz===S.yr?.5:1):0;
function hireCoord(i){const st=S.staff,c=st.cand[i];if(!c||S.ph!=='off')return 'Hiring opens in the offseason.';const k=c.sd==='o'?'oc':'dc';
  if(staffSal(k)+c.sal>staffCap())return 'Over your staff pool. Pick a cheaper coach.';const old=st[k];
  st[k]={...c,yrs:0};delete st[k].y;st.cand.splice(i,1);if(old)st.log.unshift({y:S.yr,tx:`${old.n} (${k.toUpperCase()}) let go`});
  st.log.unshift({y:S.yr,tx:`Hired ${c.n} as ${k==='oc'?'offensive':'defensive'} coordinator`});st.log.length=Math.min(st.log.length,12);
  news(`${tn(S.u)} hire ${esc(c.n)} as ${k==='oc'?'offensive':'defensive'} coordinator.`);return ''}
function giveRaise(sd){const c=S.staff[sd];if(!c||c.rz===S.yr)return 'Already done this year.';const amt=Math.max(5,Math.round(c.sal*.5));
  if(!spendBudget('staff',amt))return `A raise costs ${amt} from this year's funds.`;c.sal=Math.round(c.sal*1.15);c.rz=S.yr;return ''}
function stXP(c,n){if(!c||c.lvl>=10)return;c.xp+=n;while(c.xp>=100&&c.lvl<10){c.xp-=100;c.lvl++;c.r=Math.min(95,c.r+1)}}
function defStaff(s){const P=s.T&&s.T[s.u]?s.T[s.u].pr:65,r=56+(P-50)*.45;const st={oc:mkCoord('o',r+ri(-3,3),ri(1,3)),dc:mkCoord('d',r+ri(-3,3),ri(1,3)),cand:[],tree:0,watch:{},left:[],y:s.yr,log:[]};
  return st}
onUpgrade(s=>{if(!s.T||s.u==null)return;const prev=S;S=s;try{s.staff??=defStaff(s);const st=s.staff;st.cand??=[];st.tree??=0;st.watch??={};st.left??=[];st.log??=[];
  if(!st.oc&&s.ph!=='off')st.oc=mkCoord('o',62,1);if(!st.dc&&s.ph!=='off')st.dc=mkCoord('d',62,1);
  if(s.ph==='off'&&!st.cand.length)genCands()}finally{S=prev}});
/* ----- season flow ----- */
on('userGameDone',(gm,g,won)=>{const st=S.staff;if(!st)return;for(const k of ['oc','dc'])stXP(st[k],won?12:4)});
on('roundDone',(ph)=>{const st=S.staff;if(!st||ph!=='reg')return;const w=wkNo(S.wk);if(w<9||w>12)return;const r=recs()[S.u],gp=r.w+r.l;
  if(r.w<7||r.w/Math.max(1,gp)<.7)return; // on pace for 9+ wins
  for(const k of ['oc','dc']){const c=st[k];if(!c||st.watch[k]===S.yr||poachOdds(c)<.15)continue;st.watch[k]=S.yr;
    news(`Bigger schools are asking about your ${k==='oc'?'offensive':'defensive'} coordinator ${esc(c.n)}.`);emit('staffWatch',{sd:k,c})}});
// Season end: XP, poaching (only after 9+ wins). The carousel (71-carousel.js) finds the poached coaches a destination.
function staffEnd(o){const st=S.staff;if(!st)return;const w=o.w||0;st.left=[];
  for(const k of ['oc','dc']){const c=st[k];if(!c)continue;c.yrs++;stXP(c,w*3+(o.cc?20:0)+(/champions|Won the/.test(o.post||'')?15:0));
    if(w>=9&&R()<poachOdds(c)){st.left.push({k,c,to:null,hc:0});st[k]=null}}
  st.watch={};genCands()}
on('endSeason',staffEnd);
// a vacancy you never filled gets an interim hire from the list at the start of the season
on('newSeason',()=>{const st=S.staff;if(!st)return;for(const k of ['oc','dc'])if(!st[k]){const sd=k[0],L=st.cand.filter(c=>c.sd===sd).sort((a,b)=>a.sal-b.sal),c=L.find(c=>staffSal(k)+c.sal<=staffCap())||L[0]||mkCoord(sd,60,1);
    st[k]={...c,yrs:0};delete st[k].y;news(`${tn(S.u)} name ${esc(c.n)} ${k==='oc'?'offensive':'defensive'} coordinator.`)}
  st.cand=[];st.left=[];const sal=staffSal();if(sal>0&&S.bud){const pay=Math.min(Math.max(0,S.pts||0),sal);if(pay>0)spendBudget('staff',pay)}});
if(typeof document==='undefined')globalThis.__ST={staffEnd,staffBonus,perkVal,perkText,staffCap,staffSal,hireCoord,giveRaise,poachOdds,genCands,mkCoord,STPK};
