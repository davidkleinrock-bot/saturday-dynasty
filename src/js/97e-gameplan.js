/* ---------- weekly scouting report and gameplan ----------
   Coach Central > Game week shows the next opponent's report: their best players by unit (31-ratings.js ratings),
   their tendencies (the CPU play-calling below, per team and season) and three Keys to the game, each read off a
   real matchup gap. Each key comes with one gameplan focus; the user may pick one, or the best key is picked for
   him at kickoff (no extra taps). The focus is a small per-snap modifier for that one game, in the style of the
   halftime adjustments (97d-latekit.js), and the report says afterwards whether it worked.
   Engine hooks: gpCall(g,w) / gpDef(g,w) (30-engine.js goCall / autoDef: the CPU opponent's style in your games),
   gpFx(g,o,d,oc,G) (97-feel.js flPre, every snap of your games), G.tg (31-ratings.js rtPick: target lean).
   Opponents' names in your games are seeded per team and season (gpNames), so the report and the game agree.
   State (onUpgrade): S.gp {id: game key the pick is for, k plan key, i target slot, auto 1 = picked for you,
     res: last result {y,lab,op,k,n,ok,tx}, n plans run, w plans that worked}.  Live game: g.gp {k,i,pid,pn,op}. */
const GP_SL=['WR1','WR2','WR3','TE'],GP_CV=['CB1','CB2','safety','linebacker'];
// fx: G edits for one snap (side o: the user's snaps; d: the opponent's). p/m: the visible trade-off.
const GP={
  atk:{s:'o',n:x=>x.i==null||GP_CV[RT_COV[x.i]]==null?'Attack the matchup':RT_COV[x.i]<2?'Attack their weak corner':RT_COV[x.i]===2?'Go at their safety':'Isolate their linebacker',
    p:x=>`More balls to ${x.pn?esc(x.pn):GP_SL[x.i]||'him'}`,m:()=>'Runs lose some push',
    fx:(G,oc,P,x)=>{if(P.t==='p'){G.tg={i:x.i|0,p:.2};if(oc==='pd')G.e+=.15}else G.e-=.2}},
  run:{s:'o',n:()=>'Pound the run',p:()=>'Runs hit harder',m:()=>'Passing a step slower',fx:(G,oc,P)=>{if(P.t==='r')G.e+=.3;else G.c-=.018}},
  edge:{s:'o',n:()=>'Contain their edge rusher',p:()=>'Far fewer sacks',m:()=>'Deep shots and play action suffer',fx:(G,oc,P)=>{if(P.t==='p'){G.sk*=.65;if(oc==='pd')G.e-=.35;else if(oc==='pa')G.e-=.18}}},
  ball:{s:'o',n:()=>'Protect the football',p:()=>'Fewer fumbles and picks',m:()=>'Every play a bit tamer',fx:(G,oc,P)=>{G.fum*=.65;if(P.t==='p')G.i-=.004;G.e-=.15}},
  box:{s:'d',n:()=>'Stack the box',p:()=>'Their runs go nowhere',m:()=>'Their passes come easier',fx:(G,oc,P)=>{if(P.t==='r')G.e-=.32;else G.c+=.018}},
  brk:{s:'d',n:()=>'Take away their WR1',p:()=>'Their passing dries up',m:()=>'Their runs find room',fx:(G,oc,P)=>{if(P.t==='p'){G.c-=.02;G.tg={i:0,p:-.35};if(oc==='pd')G.e-=.2}else G.e+=.25}},
  heat:{s:'d',n:()=>'Bring the pressure',p:()=>'More sacks and hurried throws',m:()=>'Quick throws beat it',fx:(G,oc,P)=>{if(P.t==='p'){G.sk*=1.35;G.i+=.002;if(oc!=='pd')G.e+=.2}}}};

/* ----- CPU style: how each team calls plays, per season (only in games against the user) ----- */
const gpSC=new Map();
function gpStyle(id){const k=id+':'+(S.yr||0);let v=gpSC.get(k);if(v)return v;const h=j=>gdH(id*13+j,(S.yr||0)+101);
  v={run:1+cl(gdTend(id).ro,-3,3)*.04+(h(1)-.5)*.26,deep:1+(h(2)-.5)*.5,blz:1+(h(3)-.5)*.6}; // mean 1: the league's call mix is unchanged on average
  if(gpSC.size>300)gpSC.clear();gpSC.set(k,v);return v}
function gpCall(g,w){if(!S||!hasU(g)||g.pos===S.u)return w;const s=gpStyle(g.pos);w[0]*=s.run;w[1]*=s.run;w[3]*=s.deep;return w}
function gpDef(g,w){if(!S||!hasU(g))return w;const d=oth(g,g.pos);if(d===S.u)return w;w[2]*=gpStyle(d).blz;return w}
// Expected rates from the same weights goCall / autoDef use (short, long and other downs mixed 11/74/15, as they come up in games)
function gpTend(id){const s=gpStyle(id),O=[[.11,[36,22,24,4,14]],[.74,[10,15,40,22,13]],[.15,[24,22,30,10,14]]],D=[[.11,[45,30,18,7]],[.74,[8,32,28,32]],[.15,[22,42,20,16]]];let run=0,deep=0,bz=0;
  for(const[f,w0]of O){const w=w0.slice();w[0]*=s.run;w[1]*=s.run;w[3]*=s.deep;const t=w[0]+w[1]+w[2]+w[3]+w[4];run+=f*(w[0]+w[1])/t;deep+=f*w[3]/(w[2]+w[3]+w[4])}
  for(const[f,w0]of D){const w=w0.slice();w[2]*=s.blz;bz+=f*w[2]/(w[0]+w[1]+w[2]+w[3])}
  return{run,deep,bz}}

/* ----- the opponent's names and ratings: seeded per team and season ----- */
function gpNames(id){const r=gdRng((S.yr||0)*7919+id*104729+31),n=()=>({n:FN[Math.floor(r()*FN.length)]+' '+LN[Math.floor(r()*LN.length)]});
  return{QB:n(),RB:[n(),n()],WR:[n(),n(),n()],TE:n(),D:[n(),n(),n(),n()],PR:[n(),n(),n(),n()]}}
const gpRC=new Map();
function gpThem(id){const k=id+':'+(S.yr||0);let v=gpRC.get(k);if(!v){v=rtFill(null,id,gpNames(id));if(gpRC.size>80)gpRC.clear();gpRC.set(k,v)}return v}
const gpUs=()=>roster({nm:{}},S.u);
const gpKey=op=>`${S.yr}|${S.ph}|${S.wk}|${op}`;

/* ----- keys to the game: matchup gaps, best offensive key, best defensive key, then the best of the rest ----- */
function gpKeys(op){const us=gpUs(),th=gpThem(op),ab=esc(T(op).ab),te=gpTend(op),K=[];
  {let bi=0,bg=-99;for(let i=0;i<4;i++){const x=i<3?us.WR[i]:us.TE,c=th.D[RT_COV[i]],gp=x.r-c.r+(i===0?1:0);if(gp>bg){bg=gp;bi=i}}
    const x=bi<3?us.WR[bi]:us.TE,c=th.D[RT_COV[bi]],cv=GP_CV[RT_COV[bi]];
    K.push({k:'atk',i:bi,pid:x.id,pn:x.n,sc:bg+2,why:bg>0?`Their ${cv} ${esc(c.n)} (${c.r}) can't run with your ${GP_SL[bi]} ${esc(x.n)} (${x.r}): attack ${RT_COV[bi]<2?'deep':'him'}`:`Your best matchup is ${GP_SL[bi]} ${esc(x.n)} (${x.r}) on their ${cv} (${c.r}). Make it count`})}
  {const rb=us.RB[0],g=((rb.r-th.pr)+(us.ol-th.pr))/2+(te.run<.29?2:0);K.push({k:'run',sc:g,why:`Your line (${us.ol}) and ${esc(rb.n)} (${rb.r}) against a ${ab} front of ${th.pr}: pound the run`})}
  {const pb=(th.PR||[]).slice().sort((a,b)=>b.r-a.r)[0]||{n:'their rush',r:th.pr},g=th.pr-us.ol+(te.bz-.26)*40+2;
    K.push({k:'edge',sc:g,why:`${esc(pb.n)} (${pb.r}) leads a ${ab} rush of ${th.pr} against your line (${us.ol})${te.bz>=.28?`, and they blitz ${Math.round(te.bz*100)}% of downs`:''}: contain the edge`})}
  {const g=th.cv-us.QB.r+1;K.push({k:'ball',sc:g,why:`A ${ab} secondary of ${th.cv} against ${esc(us.QB.n)} (${us.QB.r}): no gifts, protect the football`})}
  {const rb=th.RB[0],g=((rb.r-us.pr)+(th.ol-us.pr))/2+(te.run-.32)*40;K.push({k:'box',sc:g,why:`${esc(rb.n)} (${rb.r}) behind a ${th.ol} line, and they run ${Math.round(te.run*100)}% of the time: stack the box`})}
  {const w=th.WR[0],c=us.D[0],g=w.r-c.r+(te.deep-.25)*40;K.push({k:'brk',sc:g,why:`Their WR1 ${esc(w.n)} (${w.r}) against your CB1 ${esc(c.n)} (${c.r})${te.deep>=.27?', and they take deep shots':''}: take him away`})}
  {const g=us.pr-th.ol;K.push({k:'heat',sc:g,why:`Your pass rush (${us.pr}) against a ${ab} line of ${th.ol}: get after ${esc(th.QB.n)} (${th.QB.r})`})}
  const by=a=>a.slice().sort((x,y)=>y.sc-x.sc),o=by(K.filter(x=>GP[x.k].s==='o'))[0],d=by(K.filter(x=>GP[x.k].s==='d'))[0],rest=by(K.filter(x=>x!==o&&x!==d))[0];
  return by([o,d,rest])}
function gpScout(op){const th=gpThem(op),te=gpTend(op);
  const best=(a,lab)=>{const x=a.slice().sort((p,q)=>q.r-p.r)[0];return{lab,n:x.n,r:x.r}};
  const units=[{lab:'QB',n:th.QB.n,r:th.QB.r},best(th.RB.slice(0,1),'RB'),best(th.WR,'WR'),{lab:'TE',n:th.TE.n,r:th.TE.r},best(th.PR||th.D,'Edge'),best(th.D.slice(0,2),'CB'),{lab:'S',n:th.D[2].n,r:th.D[2].r},{lab:'LB',n:th.D[3].n,r:th.D[3].r}];
  return{th,te,units,keys:gpKeys(op)}}

/* ----- picking: the user's choice for this game, else the best key at kickoff ----- */
function gpCur(op){const id=gpKey(op),P=S.gp;return P&&P.id===id&&P.k?P:null}
function gpAuto(op){const K=gpKeys(op),k=K[0];S.gp={...S.gp,id:gpKey(op),k:k.k,i:k.i??0,auto:1};return S.gp}
// Seed the opponent's names on every game with the user; lock the plan on the game being played this week.
const gpNewGame0=newGame;
newGame=function(h,a,quiet){const g=gpNewGame0(h,a,quiet);try{if(S&&S.u!=null&&(h===S.u||a===S.u)){const op=h===S.u?a:h;g.nm[op]=gpNames(op);
  const gm=S.ph!=='off'&&uGame();if(gm&&gm.h===h&&gm.a===a){const P=gpCur(op)||gpAuto(op),K=gpKeys(op).find(x=>x.k===P.k);g.gp={k:P.k,i:P.i|0,op,pid:K&&K.pid||null,pn:K&&K.pn||null,auto:P.auto?1:0}}}}catch(e){}return g};
function gpFx(g,o,d,oc,G){const x=g.gp,A=x&&GP[x.k],P=PL[oc];if(!A||!P||!S)return;if(A.s==='o'?o===S.u:d===S.u)A.fx(G,oc,P,x)}

/* ----- after the game: did it work? ----- */
function gpJudge(g,x){const u=S.u,op=oth(g,u),bu=g.bx[u],bo=g.bx[op],ps=x.pid!=null&&g.ps[x.pid]||{},pl=(n,w)=>`${n} ${w}${n===1?'':'s'}`;
  switch(x.k){
    case'atk':{const y=ps.cy||0,c=ps.rc||0,ok=y>=120||(bu.py>0&&y/bu.py>=.4&&y>=90);return{ok,tx:`${y} yards to ${GP_SL[x.i]||'your target'} ${esc(x.pn||'')} on ${c} catch${c===1?'':'es'}`}}
    case'run':return{ok:bu.ry>=185,tx:`${bu.ry} rushing yards`};
    case'edge':{const s=bu.sk||0;return{ok:s<=1,tx:`${pl(s,'sack')} allowed`}}
    case'ball':return{ok:bu.to<=1,tx:`${pl(bu.to,'turnover')}`};
    case'box':return{ok:bo.ry<=110,tx:`${esc(T(op).ab)} ran for ${bo.ry} yards`};
    case'brk':return{ok:bo.py<=190,tx:`${esc(T(op).ab)} threw for ${bo.py} yards`};
    case'heat':{const s=bo.sk||0;return{ok:s>=4,tx:`${pl(s,'sack')} on ${esc(T(op).ab)}`}}}
  return{ok:false,tx:''}}
on('userGameDone',(gm,g)=>{try{const x=g&&g.gp;if(!x||!GP[x.k]||!S.gp)return;const r=gpJudge(g,x);
  S.gp.res={y:S.yr,lab:gLabel(gm),op:x.op,k:x.k,n:GP[x.k].n(x),ok:r.ok?1:0,tx:r.tx,auto:x.auto?1:0};S.gp.n=(S.gp.n||0)+1;if(r.ok)S.gp.w=(S.gp.w||0)+1}catch(e){}});
onUpgrade(S=>{S.gp??={id:null,k:null,i:0,auto:0,res:null,n:0,w:0}});

/* ----- views ----- */
function gpResLine(){const r=S.gp&&S.gp.res;if(!r||r.y!==S.yr)return '';
  return `<div class="gp-res ${r.ok?'ok':'no'}"><span class="lab">Last game · ${esc(r.n)}${r.auto?' (auto)':''}</span><b>${r.ok?'Plan worked':'Plan fell short'}: ${r.tx}</b><small>vs ${tn(r.op)} · ${S.gp.w||0} of ${S.gp.n||0} plans have worked</small></div>`}
function gpView(){const gm=uGame();if(!gm||S.ph==='off')return gpResLine()?`<div class="card gp">${gpResLine()}</div>`:'';const op=oth(gm,S.u);let X;try{X=gpScout(op)}catch(e){return ''}
  const live=S.live&&!S.live.over&&hasU(S.live),cur=gpCur(op),
    te=X.te,pc=v=>Math.round(v*100);
  const tile=x=>`<div class="gp-u"><span class="lab">${x.lab}</span><b>${x.r}</b><small>${esc(x.n)}</small></div>`;
  const tr=(lab,v,lo,hi,word)=>`<div class="gp-t"><span>${lab}</span><div class="gp-tb"><i style="width:${cl((v-lo)/(hi-lo)*100,6,100).toFixed(0)}%"></i></div><b>${pc(v)}%</b><em>${word}</em></div>`;
  const tend=tr('Run calls',te.run,.24,.39,te.run>=.34?'Run-first':te.run<=.28?'Pass-first':'Balanced')+tr('Deep shots',te.deep,.19,.32,te.deep>=.28?'Takes shots':te.deep<=.23?'Dink and dunk':'Picks spots')+tr('Blitz',te.bz,.18,.33,te.bz>=.29?'Blitz-heavy':te.bz<=.22?'Sits back':'Mixes it up');
  const pickK=cur?cur.k:X.keys[0].k;
  const opt=(x,j)=>{const A=GP[x.k],on=x.k===pickK,auto=on&&!cur;return `<button class="ht-opt gp-o ${on?'on':''}" data-a="gpick" data-v="${x.k}" aria-pressed="${on}" ${live?'disabled':''}><span class="ty">Key ${j+1} · ${A.s==='o'?'Offense':'Defense'}</span>${on?`<span class="cl">${auto?'Auto pick':live?'Locked in':'Your plan'}</span>`:''}<span class="why">${x.why}.</span><b>${esc(A.n(x))}</b><span class="pm"><i class="p">+ ${A.p(x)}</i><i class="m">− ${A.m(x)}</i></span></button>`};
  return `<div class="card gp" style="--oc:${esc(T(op).c1)}"><div class="gp-hd">${badge(op,40)}<div class="grow"><span class="lab">Scouting report</span><h3>${tn(op)}</h3></div><span class="tag">${ovr(op)} ovr</span></div>
  <div class="lab gp-l">Their best players</div><div class="gp-us">${X.units.map(tile).join('')}</div>
  <div class="lab gp-l">Tendencies</div><div class="gp-ts">${tend}</div>
  <div class="lab gp-l">Keys to the game · pick your focus</div><div class="ht-opts">${X.keys.map(opt).join('')}</div>
  <p class="mu sm gp-n">${live?'The plan is locked in for this game.':cur?'Tap your plan again to let the staff choose.':'No pick needed: the staff goes with Key 1 if you do not choose.'}</p>${gpResLine()}</div>`}
function gpAct(a,v){if(a!=='gpick')return false;const gm=uGame();if(!gm||!GP[v])return true;if(S.live&&hasU(S.live)&&!S.live.over)return true;const op=oth(gm,S.u),K=gpKeys(op).find(x=>x.k===v);if(!K)return true;
  const cur=gpCur(op);if(cur&&cur.k===v&&!cur.auto)S.gp={...S.gp,id:null,k:null,auto:0};else S.gp={...S.gp,id:gpKey(op),k:v,i:K.i??0,auto:0};
  save();render();return true}
// The Weekly report opens with how the plan went
const gpHubReport0=hubReport;
hubReport=function(rc){const r=gpResLine();return (r?`<div class="card gp">${r}</div>`:'')+gpHubReport0(rc)};
const GPCSS=`.gp{margin-top:12px;padding:14px}.gp-hd{display:flex;align-items:center;gap:10px;margin-bottom:6px}.gp-hd h3{margin:2px 0 0}
.gp-l{margin:12px 0 6px;color:var(--gold)}.gp-us{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
.gp-u{display:flex;flex-direction:column;align-items:flex-start;padding:7px 8px;border-radius:10px;background:var(--pn2);border:1px solid var(--ln);box-shadow:inset 0 3px 0 var(--oc)}
.gp-u b{font:800 22px/1 var(--d)}.gp-u small{font-size:11px;color:var(--mu);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.gp-ts{display:grid;gap:6px}.gp-t{display:grid;grid-template-columns:84px 1fr 40px 92px;align-items:center;gap:8px;font:700 13px/1 var(--d);text-transform:uppercase;letter-spacing:.04em}
.gp-t>span{color:var(--mu)}.gp-tb{height:8px;border-radius:4px;background:var(--pn3);overflow:hidden}.gp-tb i{display:block;height:100%;background:linear-gradient(90deg,var(--oc),color-mix(in srgb,var(--oc) 50%,#fff))}
.gp-t b{text-align:right;font-size:16px}.gp-t em{font-style:normal;color:var(--gold);text-align:right}
.gp-o .why{color:var(--ink);font-size:14px;margin:0 0 6px}.gp-o:disabled{opacity:.85}.gp-n{margin:8px 0 0;text-align:center}
.gp-res{display:flex;flex-direction:column;gap:3px;margin-top:10px;padding:10px 12px;border-radius:12px;background:var(--pn2);border-left:4px solid var(--mu)}
.gp-res.ok{border-left-color:var(--win)}.gp-res.no{border-left-color:var(--loss)}.gp-res b{font:800 18px/1.1 var(--d);text-transform:uppercase}.gp-res small{color:var(--mu)}
.card.gp>.gp-res:first-child{margin-top:0}`;
if(typeof document!=='undefined'&&document.head&&document.createElement){const st=document.createElement('style');st.textContent=GPCSS;document.head.appendChild(st)}
