// Rivalry week, clutch drives, weather + night games, boosters & facilities, the trophy room and legacy recruits
// (src/js/62-rivalry.js, 97e-clutch.js, 97c2-nightwx.js, 37-facilities.js, 57-trophyroom.js + 92c-gl-views.js, 51-legacy.js).
//  1. Rivalry: multi-season sims track every meeting (S.rvh), trophies change hands, the week gives the user's side a
//     focus edge, a louder crowd, and the trophy moves the crowd grade for recruits from the rival's region.
//  2. Clutch drive: offered in a one-score 4th quarter on the user's ball; "Take the call" gives three options with
//     matchup ratings, each tap plays a real engine snap (a pass goes to the chosen receiver); "Let it play" is a no-op.
//  3. Weather: rain/downpour cuts deep completions and raises fumbles, wind cuts deep balls, snow slows the game.
//     Night: big user home games go under the lights; home edge and visit bonus.
//  4. Facilities: booster income from results into the one program fund, purchases, and each line moves what it says (growth, injuries, wear,
//     practice XP, visits, home edge) within sane bounds.
//  5. Trophy room: shelves from old history (the user's save if present, and a multi-season sim), stories open.
//  6. Legacy: alumni list from history; a relative appears in a multi-season sim; a son appears 18 years on with the
//     same last name, a family-ties line and the loyalty pull.
//  7. The user's save (if present at the scratchpad path) upgrades idempotently and plays through a season rollover.
// Usage: node tools/test-gameday-legacy.mjs [usersave.json]
import {readFileSync,existsSync} from 'node:fs';import {boot,playSeasons,step} from './lib-seeded.mjs';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok   '+m)};
const B0=s=>{const b=boot(html,s,{requestAnimationFrame:()=>0});return{...b,G:b.ctx.__GL}};
const pc=(a,b)=>b?(100*a/b).toFixed(1)+'%':'-';

/* 1. rivalry */
{const {T,G}=B0(11);T.newDynasty('Rival',14);playSeasons(T,4);const S=T.S,ks=Object.keys(S.rvh);
  {const nr=S.T.reduce((n,t)=>n+(t.rivs||[]).length,0)/2;ok(ks.length>=nr&&S.T.every(t=>(t.rivs||[]).every(o=>S.rvh[Math.min(t.id,o)+'_'+Math.max(t.id,o)])),nr+' rivalries tracked ('+ks.length+', every rival pair of 63-rivals.js)')}
  {const an=T.rxDbg().filter(x=>x.an&&!x.dyn).map(x=>x.k);ok(an.length>=57&&an.every(k=>S.rvh[k].filter(m=>m.y>=2027).length>=4),'every annual rivalry ('+an.length+') has a meeting each of 4 seasons')}
  let ch=0;for(const k of ks){const L=S.rvh[k];for(let i=1;i<L.length;i++)if(L[i].w!==L[i-1].w)ch++}ok(ch>=10,'trophies changed hands '+ch+' times in 4 seasons');
  const u=S.u,rv=S.T[u].riv,i=G.rwInfo(u,rv);ok(i&&i.n>=i.log.length&&i.log.length>=4&&i.tr===S.T[u].tr,'series: all-time '+i.me+'-'+i.them+', '+i.log.length+' real meetings, trophy '+i.tr);
  const g=T.newGame(u,rv,true);g.rv=1;const e1=G.gameEdge(g,u,rv,'ri'),g2=T.newGame(u,(rv+2)%72,true);g2.rv=0;const e0=G.gameEdge(g2,u,(rv+2)%72,'ri');
  const rb=T.coachBonus('rivalry')||0;ok(Math.abs((e1-e0)-(G.RW_EDGE+rb)/10)<.051,'rivalry focus edge for the user '+((e1-e0)*10).toFixed(2)+' rating'+(rb?` (${G.RW_EDGE} for the week + ${rb.toFixed(2)} from the coach and staff rivalry perks)`:''));
  const rg=G.treg(S.T[rv]),other=[0,1,2,3,4,5].find(r=>r!==rg&&r!==G.treg(S.T[u])),hold=i.hold===u;
  S.T[u].atm=60; // the crowd base moves with the school economy (76-school.js); give the rivalry bonus room under the 99 cap
  const d=G.gradeNum(u,'atm',{rg})-G.gradeNum(u,'atm',{rg:other});ok(hold?d>=G.RW_REC-1:d<=-G.RW_LOSS+1,`crowd grade in the rival's region ${d>0?'+':''}${d} (${hold?'holding':'lost'} the trophy)`);
  const gm={h:u,a:rv,rv:1,hs:null,as:null},hub=G.rwHub(gm);S.ph='reg';ok(/on the line/.test(hub)&&/series|Series/.test(hub)&&/Last meeting/.test(hub),'hype card: trophy, series, last meeting');
}
/* 2. clutch drive */
{const {T,G}=B0(21);T.newDynasty('Clutch',14);while(!T.uGame())T.completeRound();const S=T.S;S.opt.skipIntro=1;T.act('play');T.act('skip');const g=S.live,u=S.u,op=g.h===u?g.a:g.h;
  ok(!G.clEligible(g),'no offer in the first quarter');
  let n=0;while(g.q<4&&n++<900){if(g.lk){T.act('auto');continue}T.play(g,T.autoOff(g),T.autoDef(g))}
  g.q=4;g.t=170;g.s[u]=17;g.s[op]=21;g.pos=u;g.ytg=72;g.down=1;g.dist=10;g.lk=null;g.cl=null;
  ok(G.clEligible(g)&&G.clState(g).st==='offer','offered: down 4, 2:50 left, your ball');
  ok(/Take the call/.test(G.gdGameView()),'banner on the play-call screen');
  T.act('clt');ok(g.cl.st==='on','took the call');const O=G.clOpts(g);
  ok(O.length===3&&O.every(o=>/\(\d+\)/.test(o.t)),'three options with ratings: '+O.map(o=>o.t+' ['+o.s+']').join(' | '));
  ok(/data-a="clp"/.test(G.gdGameView()),'the cards are the clutch options');
  const d0=g.drN||0;let k=0,hit=0,thr=0;while(g.pos===u&&!g.over&&(g.drN||0)===d0&&k<30){const o=G.clOpts(g)[0],p0=g.bx[u].pl;const want=o.tg!=null?T.roster(g,u)[['WR','WR','WR','TE','RB'][o.tg]]:null,nm=want?(Array.isArray(want)?want[o.tg]:want).n:'';
    T.act('clp',0);k++;if(nm&&/pass|throw|deep|action/i.test(o.t)){thr++;if(g.lastTx&&g.lastTx.indexOf(nm)>=0)hit++}if(g.lk)T.act('auto')}
  ok(k>=1&&g.cl.n===k,'played '+k+' called snaps through the engine');ok(!thr||hit/thr>=.6,`passes went to the chosen receiver (${hit}/${thr}, sacks/scrambles aside)`);
  T.act('fin');ok(g.over,'game finishes normally');T.act('done');ok(!S.live,'game closed');
  // skip path
  {let w=0;while(!T.uGame()&&w++<20)T.completeRound()} // the realigned league has open weeks: go to the next game
  T.act('play');T.act('skip');const h=S.live;n=0;while(h.q<4&&n++<900){if(h.lk){T.act('auto');continue}T.play(h,T.autoOff(h),T.autoDef(h))}const op2=h.h===u?h.a:h.h;h.q=4;h.t=300;h.s[u]=20;h.s[op2]=20;h.pos=u;h.ytg=60;h.down=1;h.dist=10;h.lk=null;h.cl=null;
ok(G.clState(h).st==='offer','offered again on a new game');T.act('clx');ok(h.cl.st==='off'&&!/data-a="clp"/.test(G.gdGameView())&&!/Take the call/.test(G.gdGameView()),'Let it play: normal cards, no banner');
  const pl=h.bx[u].pl;T.act('oc','ri');ok(h.bx[u].pl===pl+1||h.pos!==u,'normal play call still works');T.act('fin');T.act('done')}
/* 3. weather and night games */
{const {T,G}=B0(31);T.newDynasty('Wx',14);const S=T.S,ids=S.T.map(t=>t.id).filter(id=>id!==S.u);
  const run=(wx,N)=>{const r={pd:0,pdc:0,ps:0,psc:0,fum:0,car:0,snaps:0,g:0,pts:0};for(let i=0;i<N;i++){const h=ids[i%ids.length],a=ids[(i*7+3)%ids.length];if(h===a)continue;const g=T.newGame(h,a,true);r.g++;
      let n=0;while(!g.over&&n++<500){g.wx={...wx};const oc=T.autoOff(g),dc=T.autoDef(g);T.play(g,oc,dc);const tx=g.lastTx||'';if(oc==='pd'){r.pd++;if(/caught by/.test(tx))r.pdc++}if(oc==='ps'){r.ps++;if(/ hits | finds /.test(tx))r.psc++}if(oc==='ri'||oc==='ro'){r.car++;if(/fumbles/.test(tx))r.fum++}if(T.S&&['ri','ro','ps','pd','pa'].includes(oc))r.snaps++}r.pts+=g.s[h]+g.s[a]}return r};
  const N=900,dry=run({t:65,p:0,w:4,now:0},N),rain=run({t:55,p:90,w:6,now:2},N),wind=run({t:55,p:0,w:26,now:0},N),snow=run({t:28,p:90,w:6,now:3},N);
  for(const [n,r] of [['dry',dry],['downpour',rain],['windy',wind],['snow',snow]])console.log(`     ${n.padEnd(9)} deep ${pc(r.pdc,r.pd)}  quick ${pc(r.psc,r.ps)}  fumbles/carry ${pc(r.fum,r.car)}  snaps/game ${(r.snaps/r.g).toFixed(1)}  pts/game ${(r.pts/r.g).toFixed(1)}`);
  ok(rain.pdc/rain.pd<dry.pdc/dry.pd-.04,'rain cuts deep completions');ok(wind.pdc/wind.pd<dry.pdc/dry.pd-.02,'wind cuts deep completions (by 2+ points over 900 games)');
  ok(rain.fum/rain.car>dry.fum/dry.car*1.4,'rain raises fumbles');ok(snow.snaps/snow.g<dry.snaps/dry.g-6,'snow slows the game (fewer snaps)');
  ok(snow.pts/snow.g<dry.pts/dry.g&&snow.pts/snow.g>dry.pts/dry.g*.6,'snow scores less, within reason');
  // the booth calls weather plays
  {const g=T.newGame(S.u,ids[0],false);g.wx={t:50,p:90,w:5,now:2};const c={wind:'5 mph'},xs=['xsc'];ok(G.wxBooth(c,xs,'fum',g,{oc:'ri'})&&xs[0]==='xwet'&&G.BTH.xwet.some(t=>t[2](c)),'booth has a line for a wet fumble');
   const c2={wind:'26 mph'},x2=[];g.wx={t:50,p:0,w:26,now:0};ok(G.wxBooth(c2,x2,'inc',g,{oc:'pd'})&&c2.wxe==='wind','and for a deep ball lost in the wind')}
  // night games
  const u=S.u,rv=S.T[u].riv;S.ph='reg';const home={h:u,a:rv,rv:1,hs:null,as:null},away={h:rv,a:u,rv:1,hs:null,as:null};ok(G.gdNightPick(home)&&!G.gdNightPick(away),'rival at home goes under the lights, not on the road');
  const g=T.newGame(u,rv,true);g.ko=2;g.tier=2;g.cn=.8;g.rv=0;const en=G.gameEdge(g,u,rv,'ri');g.ko=0;const e0=G.gameEdge(g,u,rv,'ri');ok(Math.abs((en-e0)*10-G.NIGHT_EDGE)<.01,'night home edge +'+((en-e0)*10).toFixed(1));
  const vb0=G.coachBonus('visit'),gm=G.roundGames().find(x=>x.h===u||x.a===u);if(gm){const was=[gm.h,gm.a,gm.ko];gm.h=u;gm.a=was[0]===u?was[1]:was[0];gm.ko=2;const vb=G.coachBonus('visit');ok(Math.abs(vb-vb0-G.NIGHT_VIS)<1e-9||was[2]===2,'night home game visit bonus +'+Math.round((vb-vb0)*100)+'%');gm.h=was[0];gm.a=was[1];gm.ko=was[2]}
  ok(/Under the lights/.test(G.glHub({...home,ko:undefined,wx:undefined})),'hub tag: under the lights')}
/* 4. facilities */
{const {T,G,reseed}=B0(41);T.newDynasty('Fac',14);const S=T.S;const y0=S.yr;playSeasons(T,1);const bz=S.fund.log.filter(x=>x.y===y0&&/^Boosters/.test(x.tx)).reduce((a,x)=>a+x.n,0);ok(bz>30&&S.bst.v===0,'boosters gave '+bz+' after a season, into the one program fund');
  S.pts=0;ok(!G.facBuy('wr'),'cannot build without funds');S.pts=5000;ok(G.facBuy('wr')&&G.facLv('wr')===1&&S.pts===5000-40&&S.bud.by.fac===40,'level 1 weight room costs 40 from the program fund');
  for(let i=0;i<6;i++)G.facBuy('wr');ok(G.facLv('wr')===4,'four levels max');
  const sum=[40,75,120,175].reduce((a,b)=>a+b);ok(sum*5>=1500&&sum*5<=2500,`all five lines cost ${sum*5}: several seasons of a good program`);
  const lv=k=>{for(const f of G.FAC)S.bst.lv[f.k]=0;if(k)S.bst.lv[k]=4};
  lv(null);const g0=G.coachBonus('growth'),vi0=G.coachBonus('visit');lv('wr');const g4=G.coachBonus('growth');ok(Math.abs(g4-g0-.16)<1e-9,'weight room 4: +16% growth');
  lv('rl');ok(Math.abs(G.coachBonus('visit')-vi0-.24)<1e-9,'recruiting lounge 4: +24% visits');
  if(S.staff&&S.staff.tr&&S.staff.tr.sc)S.staff.tr.sc.g=70; // an average strength coach (74-stafftree.js) leaves the training line alone
  lv('tr');ok(Math.abs(G.facInj()-.68)<1e-9&&Math.abs(G.facRec()-.16)<1e-9,'training 4: injuries x0.68, wear recovery +16 points');
  // practice XP and injuries over many seeded weeks, with and without
  const WK=480,weeks=(k,seed)=>{lv(k);reseed(seed);let xp=0,inj=0,wr=0;for(let w=0;w<WK;w++){for(const p of S.ros){p.inj=0;p.wr=40;p.wf=10;p.pp=null}S.prac.g={};S.prac.done=-1;S.wkey=1000+w;G.prepWeek();for(const p of S.ros){xp+=p.sxp||0;p.sxp=0;inj+=p.inj>0?1:0;wr+=p.wr}}return{xp,inj,wr}};
  const a=weeks(null,5),b=weeks('ip',5),c=weeks('tr',5);
  ok(b.xp/a.xp>1.25&&b.xp/a.xp<1.4,'indoor practice 4: practice XP x'+(b.xp/a.xp).toFixed(2));
  ok(c.inj<a.inj&&c.inj/a.inj>.45,'training 4: practice injuries '+a.inj+' -> '+c.inj);ok(c.wr<a.wr,'training 4: wear recovers faster ('+Math.round(a.wr/WK)+' -> '+Math.round(c.wr/WK)+' team wear a week)');
  lv('st');const rv=S.T[S.u].riv,g=T.newGame(S.u,rv,true);g.cn=.6;g.ko=0;g.rv=0;g.tier=1;const es=G.gameEdge(g,S.u,rv,'ri');lv(null);const e0=G.gameEdge(g,S.u,rv,'ri');ok(Math.abs((es-e0)*10-1.2)<.01,'stadium 4: +1.2 home rating');
  lv(null);const f0=G.gradeNum(S.u,'fac');for(const f of G.FAC)S.bst.lv[f.k]=4;ok(G.gradeNum(S.u,'fac')>f0&&G.gradeNum(S.u,'fac')<=f0+12,'all lines maxed lifts the Facilities grade ('+f0+' -> '+G.gradeNum(S.u,'fac')+')');
  ok(/Weight room/.test(G.boostSeg())&&/Program fund/.test(G.boostSeg())&&/Ledger/.test(G.boostSeg()),'budget & facilities page renders')}
/* 5 + 6. trophy room and legacy from a long sim */
{const {T,G}=B0(51);T.newDynasty('Legacy',12);playSeasons(T,4);const S=T.S;
  const sh=G.troShelves(),n=G.troCount();ok(n>=3,'trophy room after 4 seasons: '+sh.map(s=>s.n+' '+s.items.length).join(', '));
  const it=sh.flatMap(s=>s.items)[0];T.act('mnrow','legacy:trophy');T.act('trs',it.id);ok(/Trophy story/.test(G.troSheet())&&/Close/.test(G.troSheet()),'a trophy opens its story: '+it.t);T.act('trx');ok(!G.troSheet(),'story closes');
  ok(S.lgc.al.length>=5,'alumni list: '+S.lgc.al.length);const legs=S.news.filter(x=>/Family ties/.test(x));ok(legs.length>=1,'a legacy recruit appeared: '+legs[0]);
  // a son 18 years on
  const a=G.lgcAdd({n:'Marcus Okonkwo',p:'QB',t:S.u,y:S.yr-18,why:'award',ln:'Saturday Crown '+(S.yr-19)});S.ph='reg';let son=null;for(let i=0;i<40&&!son;i++)son=G.lgcSpawn(true).find(p=>p.lgc.n==='Marcus Okonkwo');ok(son&&/^Okonkwo/.test(son.l)&&son.lgc.rel==='son','son of a star 18 years later: '+(son&&son.f+' '+son.l));
  ok(/Family ties/.test(G.lgcLine(son))&&/Saturday Crown/.test(G.lgcLine(son)),'prospect page tells his father\'s story');
  const m1=G.rMult(son),q={...son,lgc:null};ok(Math.abs(m1/G.rMult(q)-G.LGC_PULL)<1e-9,'loyalty pull x'+G.LGC_PULL+' on every pitch');
  ok(/Family ties/.test(G.prospectSheet(son)),'prospect sheet shows the family-ties line')}
/* 7. the user's save */
{const P=process.argv[2]||'/tmp/claude-0/s/314250394769/scratchpad/usersave/dynasty.json';
  if(!existsSync(P))console.log('skip user save (not found)');else{const {T,G,store}=B0(61);store['saturday-dynasty-v1']=readFileSync(P,'utf8');T.S=T.loadLocal();const S=T.S;
    const j=JSON.stringify(S);T.upgradeSave(S);ok(JSON.stringify(S)===j,'user save: upgrade is idempotent');
    const sh=G.troShelves();ok(sh[0].items.length>=1&&sh[1].items.length>=1,'user save: past titles on the shelves at once ('+sh.map(s=>s.items.length).join('/')+')');
    ok(S.bst&&S.bst.v===0&&S.fund.log.length>0&&S.lgc.al.some(a=>a.u),'user save: one program fund ('+S.pts+'), '+S.lgc.al.filter(a=>a.u).length+' program alumni');
    const y=S.yr;let n=0;while((T.S.yr===y||T.S.wk<2)&&n++<4000)step(T);ok(T.S.yr===y+1&&T.S.wk>=2,'user save: played through the rollover into '+T.S.yr);
    const k=Object.keys(T.S.rvh).find(k=>k.split('_').includes(String(T.S.u)));ok(T.S.rvh[k].some(m=>m.y===y),'user save: this season\'s rival game is in the series log')}}
console.log('GAMEDAY-LEGACY OK');
