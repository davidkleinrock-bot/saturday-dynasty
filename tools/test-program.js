// Program & coach career checks: school grades, athletic director goals, job security and firing, XP and levels, carousel, v1 migration.
// Run by tools/test.js: require('./test-program')(ok,load,FILE).
const fs=require('fs'),path=require('path');
module.exports=function(ok,load,FILE){
  const FX=path.join(__dirname,'..','tests','fixtures');
  const simWeek=T=>{if(T.S.live){T.simGame(T.S.live);T.finishUser(T.S.live);return}const gm=T.uGame();if(gm){const g=T.newGame(gm.h,gm.a,true);T.simGame(g);T.finishUser(g)}else T.completeRound()};
  const stub=T=>{const el={innerHTML:'',value:'',scrollTop:0,classList:{add(){},remove(){}},style:{setProperty(){}},focus(){},scrollIntoView(){}};T.__ctx.document={getElementById:()=>el,querySelector:()=>null,querySelectorAll:()=>[],documentElement:el};T.__ctx.window={};return T};
  const toOff=T=>{let n=0;while(T.S.ph!=='off'&&n++<80)simWeek(T)};
  const clean=(h,tag)=>{h=h.replace(/data-[a-z]+="[^"]*"/g,'');ok(!/undefined|NaN|\[object Object\]/.test(h),tag+' clean: '+((h.match(/.{0,60}(undefined|NaN|\[object Object\]).{0,40}/)||[])[0]))};
  function views(T,tag){const UI=T.UI,keep=UI.lseg;for(const s of ['coach','school','hist']){UI.lseg=s;try{clean(T.careerView(T.recs()),tag+' career '+s)}catch(e){ok(false,tag+' career '+s+' threw '+e.stack.split('\n').slice(0,3).join(' | '))}}UI.lseg=keep;
    try{clean(T.views().find(v=>v.name==='homeView')(T.recs()),tag+' home')}catch(e){ok(false,tag+' home threw '+e.message)}
    if(T.S.off)for(let i=0;i<5;i++){T.S.off.step=i;try{clean(T.views().find(v=>v.name==='offView')(),tag+' off'+i)}catch(e){ok(false,tag+' off'+i+' threw '+e.stack.split('\n').slice(0,3).join(' | '))}}if(T.S.off)T.S.off.step=0}
  function grades(T,tag){const S=T.S;let bad=0;for(const t of S.T){const G=T.schoolGrades(t.id);if(G.length!==14||G.some(g=>!(g.v>=0&&g.v<=11)||!T.PG_L.includes(g.l)))bad++;const p=T.teamPrestige(t.id);if(!(p>=0&&p<=5))bad++;
      for(const k of ['pt','sty','win','trd','cmp','stad','pro','brd','aca','conf','cpr','cst','fac','home','brand','coach','trad','life','gday']){const v=T.schoolGrade(t.id,k);if(!(v>=1&&v<=5&&Number.isInteger(v)))bad++}}
    ok(!bad,tag+' grades in range ('+bad+' bad)');const p=T.schoolGrade(S.u,'home',{rg:0}),q=T.schoolGrade(S.u,'pt',{p:'QB',o:70});ok(p>=1&&p<=5&&q>=1&&q<=5,tag+' prospect grades')}
  function adGoals(T,tag){T.pgEnsure();const S=T.S;ok(S.ad&&S.ad.g.length===3&&S.ad.id===S.u,tag+' three director goals');ok(S.ad.g.some(g=>g.f)&&new Set(S.ad.g.map(g=>g.k)).size===3,tag+' goals distinct with an expectation')}
  // 1) a new dynasty over three seasons
  {const T=stub(load(FILE,77));T.UI.arc='rec';T.newDynasty('Grade Coach',5,null);const S=()=>T.S;ok(S().coach.arc==='rec',' archetype from setup');ok(S().T.every(t=>t.ad>=0&&t.ad<=2),'every school has a director');
    ok(S().T.filter(t=>t.id!==S().u).every(t=>Array.isArray(t.hc)),'every CPU school has a head coach');
    const p0=T.pgPreview(5);ok(JSON.stringify(p0.g.map(g=>g.k==='cpr'||g.k==='cst'||g.k==='pt'||g.k==='win'||g.k==='sty'||g.k==='pro'||g.k==='brd'?'':g.l))===JSON.stringify(T.schoolGrades(5).map(g=>g.k==='cpr'||g.k==='cst'||g.k==='pt'||g.k==='win'||g.k==='sty'||g.k==='pro'||g.k==='brd'?'':g.l)),'picker preview matches fixed and prestige grades');
    ok(T.coachFx('phone')>0&&T.coachFx('visit')>0&&T.coachFx('offx')===0,'recruiter archetype abilities');
    const st=S().T.map(t=>T.teamPrestige(t.id));ok(st.filter(x=>x>=4).length>=6&&st.filter(x=>x<=2).length>=10,'prestige spread '+[0,1,2,3,4,5].map(n=>st.filter(x=>x===n).length).join('/'));
    adGoals(T,'new');grades(T,'new');views(T,'new');
    let xp=S().coach.xp,lv=T.coLevel();
    for(let y=0;y<3;y++){let k=0;while(S().coach.xp===xp&&k++<3)simWeek(T);ok(S().lastXP&&S().lastXP.t>0,'XP after a game');ok(S().coach.xp>xp,'XP increases');views(T,'new y'+y+' wk1');toOff(T);
      ok(S().off&&S().off.ad&&S().off.ad.res.length===3&&S().off.ad.res.every(g=>g.st===1||g.st===-1),'director goals resolve at season end');
      ok(S().bud&&S().bud.tot===S().pts,'budget refreshed');ok(S().car&&S().car.y===S().yr&&S().car.mv.length>0,'carousel made staff moves');
      ok(S().T.filter(t=>t.id!==S().u&&!(S().car.hold||[]).includes(t.id)).every(t=>Array.isArray(t.hc)),'openings filled by season end');
      grades(T,'new off'+y);views(T,'new off'+y);xp=S().coach.xp;T.nextYear();ok(S().T.filter(t=>t.id!==S().u).every(t=>Array.isArray(t.hc)),'all CPU jobs filled for the new season');ok(S().coach.oc&&S().coach.dc,'coordinators in place');adGoals(T,'new y'+(y+1))}
    ok(T.coLevel()>lv,'coach levels up over three seasons ('+lv+' -> '+T.coLevel()+')');
    // buy an ability
    const p=T.coPts();if(p>0){const b=T.coachFx('trust');T.act('cab','trust');ok(T.coachFx('trust')>b,'buying an ability raises its effect')}
    // carousel interest
    const T2=stub(load(FILE,78));T2.newDynasty('Carousel',40,null);let n=0;while(T2.S.ph!=='po0'&&T2.S.ph!=='po1'&&n++<40)simWeek(T2);const open=T2.S.car&&T2.S.car.open.slice();
    ok(T2.S.car&&T2.S.car.y===T2.S.yr,'contracts processed after title week');if(open&&open.length){const g0=T2.schoolGrade(T2.S.u,'cst'),s0=T2.schoolGrades(T2.S.u).find(g=>g.k==='cst').v;T2.act('cint',String(open[0]));ok(T2.S.car.int.includes(open[0]),'interest recorded');ok(T2.schoolGrades(T2.S.u).find(g=>g.k==='cst').v<s0,'interest lowers coach stability');views(T2,'carousel')}
    toOff(T2);ok(Array.isArray(T2.S.off.offers),'offers list');if(T2.S.off.offers.length){const id=T2.S.off.offers[0],old=T2.S.u;T2.act('job',String(id));ok(T2.S.u===id&&T2.S.ph==='reg','took a new job');ok(Array.isArray(T2.S.T[old].hc),'old school hired a coach');ok(T2.S.T[id].hc==null,'new school has no CPU coach')}}
  // 2) a terrible coach: never fired in year one, fired within three seasons
  {const T=stub(load(FILE,91));T.UI.arc=null;T.newDynasty('Hot Seat',3,null);const S=()=>T.S;let fired=0,yr1=null;
    for(let y=0;y<3&&!fired;y++){for(const p of S().ros){p.o=40;p.pt=41}T.calcUR();toOff(T);const o=S().off;if(y===0){yr1=o.fired;ok(S().coach.ten===1,'first season tenure')}if(o.fired)fired=y+1;else T.nextYear()}
    ok(yr1===false,'a first-year head coach is never fired');ok(fired>=2,'a terrible coach is fired by year three (fired in year '+fired+', security '+S().coach.sec+')');
    if(fired){ok(S().off.offers.length>0,'a fired coach still gets offers');views(T,'fired');T.act('job',String(S().off.offers[0]));ok(S().coach.ten===0&&S().ph==='reg','fired coach lands a new job')}}
  // 3) v1 fixtures: all new state derives cleanly, mid-season and offseason
  for(const f of fs.readdirSync(FX).filter(f=>f.endsWith('.json'))){const raw=JSON.parse(fs.readFileSync(path.join(FX,f),'utf8')),c0=raw.coach,len0=JSON.stringify(raw).length;const T=load(FILE,9);T.S=T.migrate(raw);const S=T.S;
    ok(S.coach.arc==='mot','v1 '+f+' defaults to Motivator');ok(S.coach.xp===T.coXP0(c0),f+' XP derived from career');ok(T.coLevel()>=1&&T.coPts()>=0,f+' level');
    ok(S.T.every(t=>t.ad>=0&&t.ad<=2&&t.cct>=0),f+' directors');ok(JSON.stringify(S).length-len0<30000,f+' save growth '+(JSON.stringify(S).length-len0));
    const s2=JSON.stringify(S);T.migrate(S);ok(JSON.stringify(S)===s2,f+' migration idempotent');
    grades(T,f);views(T,f);if(S.ph!=='off'){adGoals(T,f);toOff(T);ok(S.off.ad&&S.off.ad.res.length===3,f+' goals resolve');views(T,f+' off')}
    T.nextYear();adGoals(T,f+' next');simWeek(T);views(T,f+' next')}
};
