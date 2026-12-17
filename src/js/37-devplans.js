/* ---------- player development plans, projections and succession ----------
   A player has one overall rating (p.o) that grows three ways (35-roster.js): practice XP every week, game XP when he
   plays, and the offseason jump toward his potential (p.pt). A development focus tilts those three, never the rating
   itself, so the engine (31-ratings.js, which reads effOvr) needs no special case.
     p.fo   focus key (missing = Balanced, which changes nothing: an untouched roster grows exactly as before)
     p.fpt  ceiling points earned through the Speed focus (max 3 in a career)
   dvM(p,k) is the multiplier 35-roster.js asks for: k = 'pr' practice XP, 'gm' game XP as a starter, 'gb' game XP off
   the bench, 'off' offseason gain, 'tr' odds of a development-trait upgrade. Every focus is worth roughly a third of
   a point a year to the right player. dvProj(p) projects his overall at the start of each remaining season;
   dvSucc() lines up who replaces each starter who is about to leave. Views: 93c-depth-views.js. */
const DVF={
  bal:{n:'Balanced',h:'No tilt. He grows the way he always has.',m:{}},
  tech:{n:'Technique',h:'Extra work on the details. +40% growth from weekly practice.',m:{pr:1.4}},
  ball:{n:'Ball skills',h:'Learns from live snaps. +40% growth from games he starts, +20% off the bench.',m:{gm:1.4,gb:1.2}},
  str:{n:'Strength',h:'Lives in the weight room. +15% offseason jump, a little less growth in season.',m:{off:1.15,pr:.9,gm:.9,gb:.9}},
  spd:{n:'Speed',h:'Trains for speed. Each offseason he may raise his ceiling by a point (three at most). A little less growth in season.',m:{pr:.9,gm:.9,gb:.9},ceil:.35},
  iq:{n:'Football IQ',h:'Film and playbook. Backups grow faster and a trait upgrade is more likely.',m:{pr:1.2,gb:1.6,tr:1.4}}};
const DVP={QB:['tech','iq','str'],RB:['spd','ball','str'],WR:['spd','ball','tech'],TE:['ball','str','tech'],OL:['tech','str','iq'],DL:['spd','str','tech'],LB:['iq','spd','str'],CB:['spd','ball','tech'],S:['iq','ball','spd'],K:['tech','str'],P:['tech','str']};
const DV_BALL={QB:'Ball skills',RB:'Hands',WR:'Hands',TE:'Hands'};
const dvName=(k,pos)=>k==='ball'&&DV_BALL[pos]?DV_BALL[pos]:(DVF[k]||DVF.bal).n;
const dvOpts=p=>['bal'].concat(DVP[p.p]||['tech']);
const dvFo=p=>p&&p.fo&&DVF[p.fo]&&(DVP[p.p]||[]).includes(p.fo)?p.fo:'bal';
function dvM(p,k){const f=p&&p.fo;if(!f)return 1;const F=DVF[dvFo(p)];return (F.m&&F.m[k])||1}
function dvSet(id,k){const p=S.ros.find(x=>x.i===+id);if(!p||!dvOpts(p).includes(k))return false;if(k==='bal')delete p.fo;else p.fo=k;return true}
// The staff's pick for one player: starters learn from snaps, raw young players chase their ceiling, backups hit the film room.
function dvPick(p,st){const O=DVP[p.p]||[],has=k=>O.includes(k),room=(p.pt||p.o)-p.o;
  if(st)return has('ball')?'ball':has('tech')?'tech':O[0];
  if(room>=12&&p.y<=2&&(p.fpt||0)<3&&has('spd'))return 'spd';
  if(room>=7&&has('str'))return 'str';
  return has('iq')?'iq':has('tech')?'tech':O[0]}
function dvAuto(){const st=new Set(POS.flatMap(q=>starters(q).map(x=>x.i)));let n=0;for(const p of S.ros){const k=dvPick(p,st.has(p.i));if(k&&p.fo!==k){p.fo=k;n++}}return n}
// Speed focus: a chance to raise the ceiling each offseason. Runs after progression, so it shows in next year's growth.
on('endSeason',()=>{for(const p of S.ros||[]){if(dvFo(p)!=='spd'||(p.fpt||0)>=3||(p.pt||0)>=99)continue;if(R()<DVF.spd.ceil){p.pt++;p.fpt=(p.fpt||0)+1}}});
onUpgrade(S=>{for(const p of S.ros||[])if(p.fo&&!DVF[p.fo])delete p.fo});

/* ----- projection ----- */
// growth from a stretch of n weeks (practice every week, a game most weeks) at overall o
function dvSeason(p,o,pt,wks,role){const gm=growthMult()*(TRM[p.dt]||1),P=PLAN[(S.prac&&S.prac.g&&S.prac.g[grpOf(p.p)])||'lim']||PLAN.lim;
  let xp=wks*(P.xp*dvM(p,'pr')+(role===2?1.9*dvM(p,'gm'):role===1?1*dvM(p,'gb'):0)*.92)*gm;
  for(let i=0;i<12&&o<pt;i++){const need=18+Math.max(0,o-60)*.6;if(xp<need){o+=xp/need;break}xp-=need;o++}
  return Math.min(o,pt)}
// [{y,o,pt}] the overall he should carry into each season from now to his senior year (the first entry is today)
function dvProj(p){const out=[{y:cl(p.y|0,1,4),o:p.o,pt:p.pt}];if(p.y>=4)return out;
  let o=p.o,pt=Math.max(p.pt||p.o,p.o),fp=p.fpt||0;const f=dvFo(p),tg=typeof teamGP==='function'?teamGP():0,gmO=growthMult()*(typeof coachBonus==='function'?1:1+.1*((S.up||{}).str||0));
  let role=S.ph==='off'?(starters(p.p).includes(p)?2:1):actRole(p,tg);const left=S.ph==='reg'?Math.max(0,S.sch.length-S.wk):0;
  if(left)o=dvSeason(p,o,pt,left,role);
  for(let y=p.y+1;y<=4;y++){const young=y-1<=2&&typeof coachBonus==='function'?1+(+coachBonus('growthYoung')||0):1;
    o=Math.min(pt,o+(Math.max(0,pt-o)*.27*.85+.75)*(OFFM[p.dt]||1)*gmO*young*dvM(p,'off'));
    if(f==='spd'&&fp<3&&pt<99){const d=Math.min(DVF.spd.ceil,3-fp);pt+=d;fp+=d}
    out.push({y,o:Math.round(o),pt:Math.round(pt)});
    if(y<4){role=Math.max(role,y>=3?2:1);o=dvSeason(p,o,pt,14,role)}}
  return out}
const dvNext=p=>{const a=dvProj(p);return a[1]?a[1].o:p.o};

/* ----- succession: who is ready when a starter leaves ----- */
// [{pos,out:player,why,nx:player|null,po:projected overall next year,st:'ready'|'close'|'gap'}]
function dvSucc(){const out=[];for(const pos of POS){const st=starters(pos),ids=new Set(st.map(x=>x.i));
    const gone=st.filter(x=>x.y>=4||(x.y===3&&x.o>=82)).sort((a,b)=>b.o-a.o);if(!gone.length)continue;
    const bench=S.ros.filter(x=>x.p===pos&&!ids.has(x.i)&&x.y<4).map(x=>({x,po:dvNext(x)})).sort((a,b)=>b.po-a.po);
    for(const g of gone){const c=bench.shift();const po=c?c.po:0,d=po-g.o;
      out.push({pos,out:g,why:g.y>=4?'Senior':'May turn pro',nx:c?c.x:null,po,st:!c?'gap':d>=-2?'ready':d>=-6?'close':'gap'})}}
  return out}
