// Awards, bracket reveal and rivalry series tests. Usage: node tools/test-awards.mjs
import {readFileSync} from 'node:fs';import vm from 'node:vm';
function boot(file){const html=readFileSync(new URL(file,import.meta.url),'utf8');const code=html.slice(html.lastIndexOf('<script>')+8,html.lastIndexOf('</script>'));const store={};
 const ctx={console,Math,JSON,Date,Promise,setTimeout,clearTimeout,localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=String(v)},removeItem:k=>{delete store[k]}}};ctx.globalThis=ctx;ctx.window=ctx;vm.createContext(ctx);vm.runInContext(code,ctx);
 const el=()=>({innerHTML:'',textContent:'',style:{setProperty(){}},classList:{add(){},remove(){},toggle(){}},querySelector:()=>null,querySelectorAll:()=>[],insertAdjacentHTML(){}});ctx.document={querySelector:()=>null,querySelectorAll:()=>[],getElementById:()=>el(),documentElement:el(),body:el()};return {T:ctx.__T,ctx,store}}
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m)};
const views=T=>{for(const v of T.awViews()){try{v()}catch(e){if(!/seed|reading/.test(e.message))throw e}}T.UI.pseg='hist';T.views()[0]()};
const rvTotal=T=>Object.values(T.S.rv).reduce((s,r)=>s+r.wa+r.wb,0);
function checkSeason(T,tally){const S=T.S,yr=S.yr,u=S.u;let n=0,sawBr=0,sawAw=0;const rv0=JSON.parse(JSON.stringify(S.rv)),tot0=rvTotal(T);
 while(S.yr===yr&&n++<3000){
  if(S.ph==='off'){ok(!T.bracketDue()&&!T.awardsDue(),'no overlays in the offseason');if(S.off.step<T.offSteps().length-1)T.act('next');else if(S.off.fired)T.act('job',String(S.off.offers[0]));else T.act('stay');continue}
  if(S.ph==='p1'&&!sawBr){ok(T.bracketDue(),'bracket reveal due at p1');sawBr=1;T.UI.brS=0;for(let i=0;i<13;i++){T.awAct('awbr');T.awViews()[0]()}
   ok(T.awardsDue(),'awards night due at p1');const res=S.aw.res;ok(res&&res.y===yr&&res.l.length===T.AWD.length,'awards given');
   for(const x of res.l){ok(x.f.length===3,'3 finalists for '+x.k);ok(x.f.every(f=>f.n&&S.T[f.t]),'finalists valid')}
   for(const x of res.l)(x.f[0].u?tally.user:tally.cpu).push(x.k);
   T.UI.anS=0;for(let i=0;i<2*res.l.length+1;i++){T.awAct('awan');T.awViews()[1]()}
   T.awAct('awbrx');ok(!T.bracketDue()&&S.aw.br===yr,'bracket reveal shown once');T.awAct('awanx');ok(!T.awardsDue()&&res.seen,'awards night shown once');sawAw=1;views(T)}
  if(sawBr)ok(!T.bracketDue(),'bracket reveal does not fire again');
  if(S.ph==='reg'&&S.wk>=2)ok(S.aw.wl.length===5&&S.aw.wl.every((x,i)=>x.r===i+1),'award watch top 5');
  if(T.uGame())T.act('sim');else T.completeRound()}
 ok(sawBr&&sawAw,'saw bracket + awards night');
 const h=S.aw.h.find(x=>x.y===yr);ok(h&&h.aw.length===T.AWD.length&&h.aw.every(a=>a.w),'awards in history');
 for(const L of [h.al,h.ac.l]){ok(L.length===24,'24-man team');const c={};for(const x of L)c[x.p]=(c[x.p]||0)+1;for(const p in T.ALS)ok(c[p]===T.ALS[p],'slot '+p+' '+c[p]);ok(new Set(L.map(x=>x.k)).size===24,'no duplicates')}
 ok(h.ac.l.every(x=>S.T[x.t].cf===h.ac.cf),'all-conference from the conference');
 if(h.al.some(x=>x.u))tally.alu++;
 // rivalry series consistent with this season's results
 let added=0,newK=0,newT=0;for(const k in S.rv){const r=S.rv[k],o=rv0[k];if(!o&&S.lgv>=2&&!r.m.some(m=>m.y===yr)){newK++;newT+=r.wa+r.wb;continue} /* a rivalry born at the realignment rollover */ if(!o&&r.m.some(m=>m.y<yr)){const pre=r.m.filter(m=>m.y<yr).length;newK++;newT+=pre;const d=r.wa+r.wb-pre;added+=d;ok(r.m.filter(m=>m.y===yr).length===d,'emerged rival '+k);continue} /* a rival that emerged this season (63-rivals.js): its series starts from past meetings */ const d=(r.wa+r.wb)-(o?o.wa+o.wb:0);added+=d;const yrM=r.m.filter(m=>m.y===yr);ok(yrM.length===d,'meetings this year match '+k+' '+JSON.stringify({o,r:{wa:r.wa,wb:r.wb,m:r.m.slice(0,3)},yr,lgv:S.lgv,n:S.T.length,ph:S.ph}));
  for(const m of yrM){ok(m.ws>m.ls&&(m.w===r.a||m.w===r.b),'meeting sane')}
  const s=r.m[0];if(d)ok(T.rivalryLine(r.a,r.b).startsWith('Series '+r.wa+'-'+r.wb),'rivalry line '+T.rivalryLine(r.a,r.b))}
 ok(newK||added>=T.S.T.filter(t=>t.riv!=null).length/2,'every rivalry played at least once ('+added+')');ok(rvTotal(T)===tot0+added+newT,'totals add up');
 return h}
{ // new dynasty: several seasons, a stacked user team so user winners happen
 const {T}=boot('../index.html');T.newDynasty('Award Coach',0);const S=T.S;
 ok(Object.keys(S.aw.st).length===S.T.length-1&&!S.aw.st[S.u],'stars for every CPU school');ok(Object.values(S.aw.st).every(L=>L.length===12),'12 stars per school');
 ok(Object.keys(S.rv).length===S.T.reduce((n,t)=>n+(t.rivs||[]).length,0)/2&&Object.values(S.rv).every(r=>r.wa+r.wb===20),'20 seeded meetings per rivalry');
 const c=T.awCands();ok(c.some(x=>x.u)&&c.some(x=>!x.u),'candidates include user and CPU players');
 const tally={user:[],cpu:[],alu:0};
 for(let y=0;y<4;y++){if(y===2){for(const p of S.ros)p.o=Math.max(p.o,90);T.calcUR()}const h=checkSeason(T,tally);
  console.log(`awards ${h.y}: ${T.S.T[h.aw[0].w.t].ab} ${h.aw[0].w.n} (${h.aw[0].w.p}) · user All-League ${h.al.filter(x=>x.u).length}`)}
 ok(tally.cpu.length>0,'CPU winners');ok(tally.user.length>0||tally.alu>0,'user winners or All-League picks');
 const won=S.ros.filter(p=>(p.hon||[]).length);console.log('user awards:',tally.user.join(',')||'none','· honoured players on roster:',won.length);
 if(won.length){T.UI.open=won[0].i;}
 const j=JSON.stringify(S);T.upgradeSave(S);ok(JSON.stringify(S)===j,'upgrade idempotent');
}
{ // v1 saves at every phase upgrade cleanly and play into awards
 const old=boot('../original/index.v1.html');old.T.newDynasty('Old Coach',7);const snaps=[];
 for(let i=0;i<60;i++){const ph=old.T.S.ph;if(i===3||(ph!=='reg'&&!snaps.some(s=>s.ph===ph)))snaps.push({ph,j:JSON.stringify(old.T.S)});if(ph==='off')break;if(old.T.uGame())old.T.act('sim');else old.T.completeRound()}
 for(const sn of snaps){const nu=boot('../index.html');nu.store['saturday-dynasty-v1']=sn.j;const T=nu.T;T.S=T.loadLocal();const S=T.S;
  ok(S.aw&&S.rv&&Object.keys(S.rv).length>=20,'v1 '+sn.ph+': awards + rivalry state');ok(Object.keys(S.aw.st).length===S.T.length-1,'v1 stars');
  if(/^po/.test(sn.ph))ok(S.aw.res&&S.aw.res.y===S.yr,'v1 playoff save gets awards');
  const j=JSON.stringify(S);T.upgradeSave(S);ok(JSON.stringify(S)===j,'v1 upgrade idempotent '+sn.ph);views(T);
  const tally={user:[],cpu:[],alu:0};let n=0;const y0=S.yr;while(S.yr===y0&&n++<400){if(S.ph==='off'){if(S.off.step<T.offSteps().length-1)T.act('next');else T.act('stay');continue}if(T.uGame())T.act('sim');else T.completeRound()}
  checkSeason(T,tally);console.log('v1 save from',sn.ph,'ok')}
}
console.log('awards tests OK');
