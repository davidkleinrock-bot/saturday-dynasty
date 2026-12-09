// Player checks: traits, depth chart, wear, injuries, practice, composure, redshirts, offseason steps, roster limit, v1 saves.
// Run by tools/test.js: require('./test-players')(ok,load,FILE).
const fs=require('fs'),path=require('path');
module.exports=function(ok,load,FILE){
  const FX=path.join(__dirname,'..','tests','fixtures');
  const POS=['QB','RB','WR','TE','OL','DL','LB','CB','S','K','P'],NEED={QB:3,RB:4,WR:6,TE:3,OL:9,DL:8,LB:6,CB:5,S:4,K:1,P:1};
  const clean=(h,tag)=>{ok(typeof h==='string'&&!/undefined|NaN|\[object Object\]/.test(h.replace(/data-[a-z]+="[^"]*"/g,'')),tag+' clean: '+((String(h).match(/.{0,60}(undefined|NaN|\[object Object\]).{0,40}/)||[])[0]))};
  function fields(T,tag){const S=T.S;ok(S.pl&&Array.isArray(S.pl.pr)&&S.pl.pr.length===7&&S.pl.pr.every(v=>v>=0&&v<=2)&&typeof S.pl.dc==='object',tag+' practice and depth state');
    for(const p of S.ros){ok(p.dt>=0&&p.dt<=3,tag+' trait '+p.dt);const w=p.wr|0;ok(w>=0&&w<=100,tag+' wear in range '+p.wr);ok((p.inj|0)>=0,tag+' injury weeks '+p.inj);ok(p.y>=1&&p.y<=4,tag+' class year '+p.y);ok(p.o<=p.pt&&p.o>=38,tag+' overall within ceiling')}
    for(const p of POS)ok(S.ros.filter(x=>x.p===p).length>=NEED[p],tag+' enough '+p)}
  function playerViews(T,tag){const UI=T.UI,keep=[UI.tv,UI.dpos,UI.rpos];const rv=T.views().find(v=>v.name==='rosterView');
    for(const tv of ['ros','dep','prac']){UI.tv=tv;for(const p of tv==='prac'?['QB']:['QB','OL','K']){UI.dpos=p;UI.rpos=p;try{clean(rv(),tag+' team '+tv+' '+p)}catch(e){ok(false,tag+' team view '+tv+' threw '+e.stack.split('\n').slice(0,3).join(' | '))}}}
    for(const p of T.S.ros.slice(0,6).concat(T.S.ros.filter(x=>x.inj>0||x.rd).slice(0,3)))clean(T.playerSheet(p.i),tag+' player sheet');[UI.tv,UI.dpos,UI.rpos]=keep}
  // one user game with checks around it; returns the game object (null on a bye)
  function week(T,tag,live){const S=T.S,gm=T.uGame();if(!gm){T.completeRound();return null}
    const out=new Set(S.ros.filter(x=>x.inj>0||x.wo).map(x=>x.i)),gp={};for(const p of S.ros)gp[p.i]=p.gp||0;
    const st={};for(const p of POS)st[p]=T.starters(p).map(x=>x.i);
    for(const p of POS)ok(st[p].every(i=>!out.has(i)),tag+' no injured starter at '+p);
    const qb=st.QB[0],g=T.newGame(gm.h,gm.a,!live);if(live){S.live=g;let k=0;while(!g.over&&k++<400)T.play(g,T.autoOff(g),T.autoDef(g))}else T.simGame(g);
    ok(Object.keys(g.ps).every(i=>!out.has(+i)),tag+' injured players have no stats');
    if(qb&&g.ps[qb])ok(g.ps[qb].pa>0,tag+' depth-chart QB took the snaps');ok(Object.keys(g.ps).filter(i=>g.ps[i].pa>3).every(i=>+i===qb),tag+' only the starting QB passes');
    ok(g.cp&&Object.values(g.cp).every(v=>v>=-50&&v<=50),tag+' composure tracked and in range');
    T.finishUser(g);for(const p of S.ros){if(out.has(p.i))ok((p.gp||0)===gp[p.i],tag+' injured player got no game');ok((p.gp||0)-(gp[p.i]||0)<=1,tag+' at most one game a week');const w=p.wr|0;ok(w>=0&&w<=100&&Number.isInteger(w),tag+' wear 0-100 ('+p.wr+')')}
    return g}
  // 1) three seasons with a mix of plans
  for(const [seed,team,plan] of [[611,5,0],[612,40,1],[613,62,2]]){const T=load(FILE,seed);T.newDynasty('Players',team,null);const tag='pl'+seed;fields(T,tag+' new');playerViews(T,tag+' new');
    const d=[0,0,0,0];for(const p of T.S.ros)d[p.dt]++;ok(d[0]>d[2]&&d[0]>d[3]&&d[0]+d[1]>=T.S.ros.length*.6,tag+' trait spread '+d.join('/'));
    for(let s=0;s<3;s++){const S=T.S,y=S.yr;T.plSetPlan(-1,plan);ok(S.pl.pr.every(v=>v===plan),tag+' plan set');let n=0,inj=0,maxW=0,ups=0;
      // depth chart: start the backup QB, he must take the snaps; then reset
      const qbs=T.plOrder('QB');S.pl.dc.QB=[qbs[1].i,qbs[0].i];T.calcUR();ok(T.starters('QB')[0].i===qbs[1].i,tag+' depth chart sets the starter');
      // redshirt plan: a healthy backup flagged to redshirt is not a starter
      const fr=S.ros.filter(x=>x.y===1&&!x.rd),rsP=T.plOrder('WR')[1];rsP.rs=1;T.calcUR();ok(!T.starters('WR').includes(rsP),tag+' planned redshirt sits');
      const pv=[0,1,2].map(v=>T.plPreview(3,v));ok(pv[0].risk>pv[1].risk&&pv[1].risk>pv[2].risk&&pv[0].rec<pv[1].rec&&pv[1].rec<pv[2].rec&&pv[0].xp>pv[2].xp,tag+' practice preview: full is riskier, rest recovers more');
      const gpF={};
      while(S.ph!=='off'&&n++<80){if(n===3){const g=week(T,tag+' y'+y+' live',true);if(g)ok(g.over,tag+' live game ends')}else week(T,tag+' y'+y+' n'+n);
        if(n===2){const b=S.ros.find(x=>!(x.inj>0)&&T.plIsSt(x)&&x.p==='RB');if(b){b.wo=1;T.calcUR();ok(!T.starters('RB').includes(b),tag+' week off sits out')}}
        if(n===5){delete S.pl.dc.QB;T.calcUR();ok(T.starters('QB')[0].o>=Math.max(...T.plActive('QB').map(x=>x.o)),tag+' auto depth picks the best QB')}
        if(S.ph!=='off'){inj=Math.max(inj,S.ros.filter(x=>x.inj>0).length);maxW=Math.max(maxW,...S.ros.map(x=>x.wr|0));ups=S.ros.reduce((a,x)=>a+(x.ug|0),0);for(const p of S.ros)gpF[p.i]=[p.y,p.rd,p.gp||0,p.rs]}
        if(n%4===0&&S.ph!=='off'){fields(T,tag+' y'+y+' n'+n);playerViews(T,tag+' y'+y+' n'+n)}}
      const o=S.off;ok(o&&o.sq===1&&Array.isArray(o.lv)&&Array.isArray(o.tr)&&o.pa>=2,tag+' offseason player state');
      // redshirts: freshmen with 4 or fewer games keep their year, everyone else moves up
      let rs=0;for(const p of S.ros){const b=gpF[p.i];if(!b)continue;if(!b[1]&&b[2]<=4&&(b[0]===1||b[3])){rs++;ok(p.rd===1&&p.y===b[0],tag+' redshirt kept the year ('+b+')')}else ok(p.y===b[0]+1&&(p.rd|0)===(b[1]|0),tag+' class moved up ('+b+' -> '+p.y+')')}
      ok(s>0||rs>0,tag+' some freshmen redshirted ('+rs+')');ok(S.ros.every(x=>x.y<=4),tag+' no fifth-year seniors without a redshirt');
      if(s===2)ok(S.ros.some(x=>x.rd&&T.plYr(x).startsWith('RS-')),tag+' RS- class labels');
      // every offseason step renders; act on each of the player steps
      const off=T.views().find(v=>v.name==='offView');for(let i=0;i<T.offSteps();i++){o.step=i;clean(off(),tag+' offstep '+i)}
      const lv=o.lv.length,pa=o.pa;for(const e of o.lv)T.plPersuade(e.i);ok(o.pa===Math.max(0,pa-lv)&&o.lv.filter(e=>e.s).length===Math.min(lv,pa),tag+' persuasion uses attempts ('+lv+' deciding, '+pa+' attempts)');
      const stay=o.lv.filter(e=>e.s===1).map(e=>e.i),go=o.lv.filter(e=>e.s!==1).map(e=>e.i);T.plOffLeave();T.plOffLeave();
      ok(stay.every(i=>S.ros.some(p=>p.i===i))&&go.every(i=>!S.ros.some(p=>p.i===i)),tag+' persuaded players stay, the rest leave');
      const mv=T.plMoves();if(mv.length){const m=mv[0],id=m.p.i,r=T.plMove(id);ok(r&&S.ros.find(p=>p.i===id).p===m.to&&o.pm===1,tag+' position change applied')}
      for(let i=0;i<T.offSteps();i++){o.step=i;clean(off(),tag+' offstep after '+i)}
      while(S.ros.length<T.PL_MAX+5){const c=S.ros[S.ros.length%20];S.ros.push({...c,i:++S.pid,o:40+S.ros.length%9,s:{},c:{}})}ok(T.plOver()===5&&T.plCuttable().length>=5,tag+' over the limit');clean(off(),tag+' cut screen');
      const big=S.ros.length;T.plTrim();ok(S.ros.length<=T.PL_MAX,tag+' cut to the limit ('+big+' -> '+S.ros.length+')');fields(T,tag+' offseason');
      console.log(tag,'year',y,'plan',plan,'max injured',inj,'max wear',maxW,'in-season ups',ups,'redshirts',rs,'deciding',lv,'trait ups',o.tr.filter(t=>t[3]&1).length,'roster',big,'->',S.ros.length);
      T.nextYear();ok(T.S.ros.length<=T.PL_MAX&&T.S.ros.length>=50,tag+' roster within limits next year ('+T.S.ros.length+')');ok(T.S.ros.every(x=>!(x.inj>0)&&!(x.wr>0)&&!x.rs),tag+' fresh start: no wear, injuries or redshirt plans');fields(T,tag+' y'+(y+1))}
    ok(JSON.stringify(T.S).length<600000,tag+' save size')}
  // 2) skipping every offseason screen still keeps the roster legal
  {const T=load(FILE,621);T.newDynasty('Skip',12,null);for(let s=0;s<3;s++){let n=0;while(T.S.ph!=='off'&&n++<80)week(T,'skip');T.nextYear();ok(T.S.ros.length<=T.PL_MAX,'skip: roster limit holds ('+T.S.ros.length+')');fields(T,'skip y'+T.S.yr)}}
  // 3) forced injuries: the next man up plays, an empty position falls back to a walk-on name
  {const T=load(FILE,631);T.newDynasty('Hurt',20,null);const S=T.S;const q=T.plOrder('QB');q[0].inj=3;T.calcUR();ok(T.starters('QB')[0].i===q[1].i,'injury: backup QB starts');
    for(const x of T.plOrder('RB'))x.inj=2;T.calcUR();ok(T.starters('RB').length===0,'injury: no healthy RB');if(!T.uGame())T.completeRound();for(const x of T.plOrder('RB'))x.inj=2;q[0].inj=3;T.calcUR();const g=week(T,'hurt');ok(g&&g.over,'injury: game still plays');
    ok(q[0].inj===2,'injury: one week served ('+q[0].inj+')');for(let i=0;i<3;i++)week(T,'hurt'+i);ok(!(q[0].inj>0),'injury: healed');
    S.ros[0].inj=30;for(let i=0;i<3;i++)week(T,'hurt season');ok(S.ros[0].inj>=20,'season-ending injury lasts')}
  // 4) v1 fixtures: players upgraded in every phase, idempotent, live game finishes, old offseason keeps going
  for(const f of fs.readdirSync(FX).filter(f=>f.endsWith('.json'))){const raw=JSON.parse(fs.readFileSync(path.join(FX,f),'utf8')),T=load(FILE,7),old=raw.ros.map(p=>({i:p.i,o:p.o,y:p.y,gp:p.gp,dv:p.dv})),oldStep=raw.off?raw.off.step:null;
    const S=T.migrate(raw);T.S=S;if(!S){ok(false,f+' players: migrate');continue}fields(T,f);
    ok(old.every(k=>{const p=S.ros.find(x=>x.i===k.i);return p&&p.o===k.o&&p.y===k.y&&p.gp===k.gp&&p.dv===k.dv}),f+' old player fields kept');
    ok(S.ros.every(p=>(p.dv===0?p.dt===0:p.dv===2?p.dt>=2:p.dt<=1)),f+' traits follow the old gem/bust flag');
    const snap=JSON.stringify(S.ros.map(p=>[p.i,p.dt])),step=S.off&&S.off.step;T.migrate(S);ok(JSON.stringify(S.ros.map(p=>[p.i,p.dt]))===snap&&(!S.off||S.off.step===step),f+' migration idempotent');playerViews(T,f);
    if(S.live){const g=S.live;ok(!g.over,f+' live game in progress');clean(T.views().find(v=>v.name==='gameView')(),f+' live game view');let k=0;while(!g.over&&k++<400)T.play(g,T.autoOff(g),T.autoDef(g));ok(g.over&&g.cp,f+' v1 live game finishes with composure');T.finishUser(g);fields(T,f+' after live')}
    if(S.ph==='off'){ok(S.off.sq===1&&S.off.lvd===1,f+' old offseason marked');ok(T.OFFSEQ[S.off.step].k===oldStep,f+' old offseason step kept its screen ('+oldStep+' -> '+S.off.step+')');
      const off=T.views().find(v=>v.name==='offView');for(let i=S.off.step;i<T.offSteps();i++){S.off.step=i;clean(off(),f+' offstep '+i)}T.nextYear();ok(T.S.ph==='reg'&&T.S.ros.length<=T.PL_MAX,f+' old offseason moves on');fields(T,f+' next year')}
    else{let n=0;while(T.S.ph!=='off'&&n++<80)week(T,f);ok(T.S.off&&T.S.off.sq===1,f+' season ends with player offseason');T.nextYear();fields(T,f+' next year')}}
};
