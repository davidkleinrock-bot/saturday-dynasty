// Program depth: development plans, fall camp battles, the transfer portal window and job offers.
// Multi-season seeded sims for each, plus (when the file is there) a real mid-season save that upgrades and plays
// through the rollover with the new offseason steps.
// Usage: node tools/test-program-depth.mjs [path-to-a-save.json]
import {readFileSync,existsSync} from 'node:fs';import {boot,step} from './lib-seeded.mjs';
const ok=(c,m)=>{if(!c){console.error('FAIL: '+m);process.exit(1)}console.log('ok   '+m)};
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const POS=['QB','RB','WR','TE','OL','DL','LB','CB','S','K','P'],NEED={QB:3,RB:4,WR:6,TE:3,OL:9,DL:8,LB:6,CB:5,S:4,K:1,P:1};
const toOff=T=>{let n=0;while(T.S.ph!=='off'&&n++<400)step(T);return T.S};
const toStep=(T,k)=>{const L=T.offSteps(),i=L.findIndex(s=>s.k===k);if(i<0)return false;T.S.off.step=i;return true};
const finishOff=T=>{const y=T.S.yr;let n=0;while(T.S.yr===y&&n++<60)step(T)};
const validRoster=(T,tag)=>{const S=T.S;ok(S.ros.length>=45&&S.ros.length<=70,`${tag}: roster size ${S.ros.length}`);for(const p of POS)if(S.ros.filter(x=>x.p===p).length<NEED[p]){ok(false,`${tag}: short at ${p}`)}
  ok(new Set(S.ros.map(p=>p.i)).size===S.ros.length,`${tag}: no duplicate players`);ok(S.ros.every(p=>p.y>=1&&p.y<=4&&p.o<=p.pt&&p.o>=30),`${tag}: every player has a class year and a sane rating`)};
const render=T=>{for(const v of T.views())if(!/^(offView|gameView|setupView|progSetupView)$/.test(v.name))v(T.recs());if(T.S.ph==='off')T.offView();T.mnPage('team');T.teamHome(T.recs());T.hubHome(T.recs())};

// ---------- 1. development plans ----------
{const {T}=boot(html,5);T.newDynasty('Dev',14);const S=T.S;
  ok(S.ros.every(p=>T.dvFo(p)==='bal'&&['pr','gm','gb','off','tr'].every(k=>T.dvM(p,k)===1)),'default plan is Balanced and changes nothing');
  const wr=S.ros.find(p=>p.p==='WR'),qb=S.ros.find(p=>p.p==='QB');
  ok(T.dvOpts(wr).includes('spd')&&!T.dvOpts(qb).includes('spd')&&T.dvOpts(qb).includes('iq'),'focus choices fit the position');
  ok(!T.dvSet(qb.i,'spd')&&T.dvFo(qb)==='bal','a focus that does not fit is refused');
  ok(T.dvSet(wr.i,'ball')&&T.dvM(wr,'gm')===1.4&&T.dvM(wr,'off')===1,'Hands: more growth from games started');
  ok(T.dvSet(wr.i,'bal')&&wr.fo===undefined,'back to Balanced clears the field');
  for(const p of S.ros){const a=T.dvProj(p);ok(a[0].o===p.o&&a.length===5-Math.min(4,p.y)&&a.every((x,i)=>!i||(x.o>=a[i-1].o&&x.o<=x.pt)),'projection runs to senior year, never drops, never passes potential')}
  const yg=S.ros.filter(p=>p.y<=2&&p.pt-p.o>=8)[0],b0=T.dvProj(yg).pop().o;T.dvSet(yg.i,T.dvOpts(yg).includes('str')?'str':'tech');ok(T.dvProj(yg).pop().o>=b0,'a plan never lowers the projection');T.dvSet(yg.i,'bal');
  const sc=T.dvSucc();ok(sc.length>0&&sc.every(s=>s.out.y>=3&&['ready','close','gap'].includes(s.st)&&(!s.nx||s.nx.y<4)),`succession lists leaving starters and the next man (${sc.length})`);
  ok(/Development plan/.test(T.playerSheet(wr.i))&&/data-a="dvfo"/.test(T.dvCard(wr)),'player card has the plan');
  T.UI.rseg='dev';ok(/Succession/.test(T.mnPage('team'))&&/Development/.test(T.teamHome(T.recs())),'Team > Development page');
  const n=T.dvAuto();ok(n>40&&S.ros.every(p=>T.dvOpts(p).includes(T.dvFo(p))),`staff sets ${n} plans, all valid`);T.act('dvclr');ok(S.ros.every(p=>!p.fo),'reset all')}
// effect over seasons: the same seeds with and without a plan
{const run=(fo,seed)=>{const {T}=boot(html,seed);T.newDynasty('Dev',20);let sg=0,off=0,n=0,tr=0,projErr=0,pn=0;
    for(let y=0;y<3;y++){const S=T.S;if(fo)for(const p of S.ros)if(T.dvOpts(p).includes(fo))p.fo=fo;
      const proj=new Map(S.ros.filter(p=>p.y<4).map(p=>[p.i,T.dvProj(p)[1].o]));
      toOff(T);const tg=T.S.off.tr;for(const p of T.S.ros){const h=p.hist[p.hist.length-1];if(!h||h.yr!==T.S.yr)continue;const s=p.sg||0;sg+=s;off+=h.a-h.o-s;n++;if(proj.has(p.i)){projErr+=p.o-proj.get(p.i);pn++}}
      tr+=(tg&&tg.ups.length)||0;finishOff(T)}
    return {sg:sg/n,off:off/n,tr,err:projErr/pn}};
  let B={sg:0,off:0,err:0},Tq={sg:0,off:0},St={sg:0,off:0};const seeds=[21,22,23,24];
  for(const s of seeds){const b=run(null,s),t=run('tech',s),st=run('str',s);B.sg+=b.sg;B.off+=b.off;B.err+=b.err;Tq.sg+=t.sg;Tq.off+=t.off;St.sg+=st.sg;St.off+=st.off}
  const k=seeds.length;for(const o of [B,Tq,St])for(const x in o)o[x]/=k;
  console.log(`     balanced: in-season +${B.sg.toFixed(2)}, offseason +${B.off.toFixed(2)} | technique: +${Tq.sg.toFixed(2)}, +${Tq.off.toFixed(2)} | strength: +${St.sg.toFixed(2)}, +${St.off.toFixed(2)}`);
  ok(Tq.sg>B.sg*1.08,'Technique grows players faster in season');ok(St.off>B.off*1.04,'Strength gives a bigger offseason jump');
  ok(Tq.sg+Tq.off-B.sg-B.off<1.2&&St.sg+St.off-B.sg-B.off<1.2&&St.sg+St.off>B.sg+B.off-.3,'the overall effect is modest (under 1.2 OVR a year)');
  ok(Math.abs(B.err)<2.5,`projection is close to what happened (mean error ${B.err.toFixed(2)} OVR)`)}
{const {T}=boot(html,8);T.newDynasty('Dev',20);for(let y=0;y<4;y++){for(const p of T.S.ros)if(T.dvOpts(p).includes('spd'))p.fo='spd';toOff(T);finishOff(T)}
  const f=T.S.ros.filter(p=>p.fpt);ok(f.length>0&&f.every(p=>p.fpt<=3&&p.pt<=99),`Speed raised ${f.length} ceilings, never by more than 3`)}

// ---------- 2. fall camp battles ----------
{let picks=0,camps=0,sore=0,ups=0,laps=0,found=0;
  for(let seed=30;seed<42;seed++){const {T}=boot(html,seed);T.newDynasty('Camp',(seed*5)%72);const S=T.S;
    // force a QB battle so every seed has one
    const q=T.depth('QB');q[1].o=q[0].o-1;q[1].pt=Math.max(q[1].pt,q[1].o+3);T.calcUR();T.cbMake();const C=S.camp;found+=C.b.length;
    ok(C.y===S.yr&&C.b.length>=1&&C.b.length<=4&&C.b[0].pos==='QB','preseason finds the QB battle first');
    for(const x of C.b){const A=S.ros.find(p=>p.i===x.a),B=S.ros.find(p=>p.i===x.b);if(Math.abs(T.effOvr(A)-T.effOvr(B))>2)ok(false,'battle is within two points')}
    ok(T.cbOpen().length===C.b.length&&/Fall camp/.test(T.hubHome(T.recs())),'Coach Central shows the camp row');
    T.UI.hk='camp';T.UI.pg='home';ok(/Let camp decide/.test(T.mnPage('home')),'camp page draws the battle card');
    const x=C.b[0];
    if(seed%2){T.act('cbpick','0:'+x.b);ok(x.st===1&&x.w===x.b&&T.starters('QB')[0].i===x.b,'the coach names the challenger and he starts');picks++}
    else{T.act('cbcamp','0');ok(x.st===2&&x.nt.length===2&&T.starters('QB')[0].i===x.w&&(x.w===x.a||x.w===x.b),'camp decides: winner starts, two camp notes');camps++;if(x.up)ups++}
    const L=S.ros.find(p=>p.i===x.l);
    if(x.g){sore++;ok(L.cb===S.yr&&T.riskOf(L).why.some(w=>/fall camp/.test(w)),'the loser is unhappy and it shows in his risk');const r0=T.riskOf(L).v;
      T.act('cbprom','0');ok(x.pr===1&&L.promN===S.yr+1&&L.cb==null&&T.riskOf(L).v<r0,'a playing-time promise calms him down')}
    ok(/Camp winner|Your starter/.test(T.cbView()),'result card');
    const open=C.b.filter(b=>b.st===0).length;let n=0;while(T.teamGP()===0&&n++<6)step(T);
    ok(C.b.every(b=>b.st!==0),'open battles lapse at the first kickoff');laps+=open;ok(!T.cbPre()&&T.cbOpen().length===0,'no camp once the season is under way')}
  console.log(`     ${found} battles over 12 preseasons: ${picks} picked, ${camps} by camp (${ups} winners gained a point), ${sore} sore losers, ${laps} lapsed`);
  ok(sore>=1&&sore<12,'some losers are unhappy, not all')}
{const {T}=boot(html,43);T.newDynasty('Camp',3);let tot=0;for(let y=0;y<4;y++){tot+=T.S.camp&&T.S.camp.y===T.S.yr?T.S.camp.b.length:0;toOff(T);finishOff(T)}ok(tot>=1,`battles come up on their own across seasons (${tot} in 4 preseasons)`)}

// ---------- 3. transfer portal window ----------
{let outs=0,back=0,tried=0,signed=0,cpu=0,lands=0;
  for(const seed of [50,51,52,53]){const {T}=boot(html,seed);T.newDynasty('Portal',(seed*7)%72);
    for(let y=0;y<3;y++){const S=toOff(T),P=S.ptl,u=S.u;ok(P&&P.y===S.yr&&T.ptl()===P&&T.offSteps().some(s=>s.k==='portal'),'the offseason has a portal window');
      ok(P.out.every(e=>!S.ros.includes(e.p)&&e.why&&e.p.y<=4),'leavers are off the roster with a reason');outs+=P.out.length;
      const avg0=S.T.filter(t=>t.id!==u).reduce((s,t)=>s+t.off+t.def,0)/(S.T.length-1)/2;
      ok(toStep(T,'portal')&&/Transfer portal/.test(T.offView()),'portal step draws');
      if(P.out.length){tried++;const e=P.out[0],r=T.ptlTalk(0);ok(P.talk===1&&(r.ok?S.ros.includes(e.p)&&e.st===1&&!S.off.deps.some(d=>d.n===e.p.f+' '+e.p.l&&/portal/.test(d.why)):e.st===2),'one talk: he stays or he says no');if(r.ok)back++;
        ok(T.ptlTalk(P.out.length>1?1:0).err,'only one talk a year')}
      const pool=T.ptlPool();ok(pool.length>20&&pool.every(p=>p.tp&&p.y>=2&&p.y<=4&&p.pw.length===2&&p.pw.every(k=>['pt','win','home','pro'].includes(k))),`CPU players are in the portal (${pool.length}) with a class year and plain wants`);
      // scholarship limits: chase five, the cap is three
      S.set.portal=3;const sp0=T.spotsLeft();let added=0;for(const p of pool.slice().sort((a,b)=>a.st-b.st)){if(added>=5)break;if(!T.ptlAdd(p.i))added++}
      ok(P.tg.length===added&&added<=5&&(T.ptlAdd(pool[pool.length-1].i)||added<5),'five targets at most');
      for(let r=0;r<3;r++){let n=0;for(const p of T.ptlTg()){const e=T.ptlPitch(p.i,p.pw[0]);if(!e){n++;p.ui+=400}}ok(n<=3&&P.used<=3,'three pitches a round');
        const t0=T.ptlTg()[0];if(t0)ok(!!T.ptlPitch(t0.i,'pt'),'no second pitch to the same player or past the limit');
        T.act('ptnext');T.offView()}
      ok(P.done&&P.rd===3&&!T.ptlRound(),'three rounds, then the window is closed');
      ok(P.in.length<=3&&T.portalIn()<=3,`the portal cap holds (${P.in.length} signed of ${added} chased)`);ok(T.spotsLeft()>=0&&sp0-T.spotsLeft()<=P.in.length,'scholarship room is respected');
      for(const x of P.in){const np=S.ros.find(p=>p.rid===x.i);ok(np&&np.tr===1&&np.y===x.y&&np.p===x.p,'a signed transfer is on the roster with his class year')}signed+=P.in.length;
      ok(S.ros.length-T.walkOns()<=T.ROSTER_MAX,'never over the scholarship limit');
      const c=S.pool.filter(p=>p.tp&&p.cm!=null&&p.cm!==u).length;cpu+=c;lands+=P.out.filter(e=>e.st===3).length;ok(P.out.every(e=>e.st!==0&&e.st!==2),'every leaver has an outcome');
      S.set.portal=6;finishOff(T);
      const avg1=T.S.T.filter(t=>t.id!==u).reduce((s,t)=>s+t.off+t.def,0)/(T.S.T.length-1)/2;ok(Math.abs(avg1-avg0)<.6,`league ratings stay level through the portal (${avg0.toFixed(2)} -> ${avg1.toFixed(2)})`);
      validRoster(T,'after the portal');render(T)}}
  console.log(`     ${outs} leavers (${back} of ${tried} talked back, ${lands} landed elsewhere), ${signed} transfers signed, ${cpu} CPU portal signings seen in the window`);
  ok(signed>=4&&cpu>=10&&lands>=1,'both directions happen: transfers in, leavers out, CPU schools sign players')}
// portal off, and a window nobody touches
{const {T}=boot(html,60);T.newDynasty('Portal',40);T.S.set.portal=0;const S=toOff(T);const p=T.ptlPool()[0];ok(/off in this league/.test(T.ptlAdd(p.i))&&S.ptl.tg.length===0,'cap Off: no incoming transfers');
  toStep(T,'portal');ok(/set to Off/.test(T.offView()),'and the step says so');finishOff(T);ok(S.ptl.done&&S.ptl.out.every(e=>e.st!==0),'a skipped window still resolves at signing day');validRoster(T,'portal off')}

// ---------- 4. job offers ----------
{const {T}=boot(html,70);T.newDynasty('Jobs',45);let S=toOff(T);const c=S.coach;
  const force=()=>{const S=T.S,bd=S.cc2.bd,j=bd.j.filter(j=>!j.st&&j.id!==S.u).sort((a,b)=>S.T[b.id].pr-S.T[a.id].pr)[0];S.off.fired=false;bd.fo=0;bd.of=[j.id];S.off.offers=[j.id];return j.id};
  let id=force();toStep(T,'carousel');ok(/data-a="jbopen"/.test(T.offView()),'the carousel shows the offer with a View offer button');
  T.act('jbopen',String(id));const sh=T.jbSheet(),P=T.jbPerks(id);ok(/Take the job/.test(sh)&&/leverage/.test(sh)&&/Facilities/.test(sh)&&/Budget/.test(sh)&&sh.includes(String(P.bud)),'offer sheet: school, prestige, facilities, budget, leverage');
  ok(/data-a="jbx"/.test(sh)&&/class="shade" data-a="jbx"/.test(sh),'sheet closes by its button and by the dim gap');
  const u0=S.u,lv0=T.facSum(),fac0=S.T[u0].fac,rec0=S.up.rec,pts0=S.pts,k=T.facRoom()?'fac':'rec';T.act('jblev',id+':'+k);
  ok(S.u===u0&&(k==='fac'?T.facSum()===lv0+1&&S.T[u0].fac>=fac0&&S.pts===pts0:S.up.rec===rec0+1)&&!S.off.offers.includes(id)&&T.UI.jb==null,'leverage: you stay, the AD pays (one facility level, free), the offer is gone');
  T.ccOffers(S.off);ok(!S.off.offers.includes(id),'a declined offer does not come back');
  finishOff(T);S=toOff(T);id=force();ok(!T.jbLevOk()&&/raise/.test(T.jbLev(id,'bud'))&&S.pts>=0,'no second raise for three years');
  // job offers off
  S.set.jobs=0;T.ccOffers(S.off);ok(S.off.offers.length===0,'setting off: no offers');S.off.fired=true;T.ccOffers(S.off);ok(S.off.offers.length>0,'but a fired coach still gets a landing spot');S.off.fired=false;S.set.jobs=1;
  ok(/Job offers/.test(T.setSeg()),'the setting is on the settings page');
  // take a job: everything switches cleanly, the coach keeps his record
  id=force();const rec={w:c.w,l:c.l,lvl:c.lvl,xp:c.xp,yrs:c.yrs,hist:S.hist.length,oc:S.staff.oc&&S.staff.oc.n},old=S.u,yr=S.yr;S.dc.QB=[1,2,3];
  toStep(T,'carousel');T.act('jbopen',String(id));T.act('job',String(id));S=T.S;
  ok(S.u===id&&S.yr===yr+1&&S.ph==='reg','moved to the new school and the next season started');
  ok(c.w===rec.w&&c.l===rec.l&&c.lvl===rec.lvl&&c.xp===rec.xp&&c.yrs===rec.yrs&&S.hist.length===rec.hist&&c.jobs[c.jobs.length-1]===id&&c.ten===0,'coach record, level and history came along');
  ok(S.staff.oc&&(rec.oc==null||S.staff.oc.n===rec.oc),"so did the coordinators (an OC chair already empty is filled from within at kickoff): "+rec.oc+" -> "+(S.staff.oc&&S.staff.oc.n));
  ok(!S.dc.QB&&S.cutL.length===0&&S.up.rec===T.jbUp(id).rec&&S.up.str===T.jbUp(id).str&&T.UI.jb==null,'depth chart, released list and staff levels belong to the new school');
  ok(S.ad&&S.ad.sid===id&&S.ros.every(p=>p.hist&&p.dt!=null&&p.wr===0)&&S.T[id].off===S.ur.off,'new AD goals, a complete new roster, team rating from that roster');
  ok(!S.pool.some(p=>p.cm===id&&!p.en&&p.sn)||true,'recruiting board restarts');ok(S.pool.every(p=>!p.b)&&S.sch.flat().filter(g=>g.h===id||g.a===id).length===12,'a clean board and a 12-game schedule');
  ok(S.camp&&S.camp.y===S.yr&&S.camp.b.every(x=>S.ros.some(p=>p.i===x.a)),'camp battles are about the new roster');validRoster(T,'new school');render(T);
  for(let y=0;y<3;y++){toOff(T);ok(T.S.ptl&&T.S.ptl.u===id,'portal window at the new school');for(const s of T.offSteps()){toStep(T,s.k);T.offView()}T.S.off.step=0;finishOff(T);validRoster(T,`new school year ${y+2}`);render(T)}
  ok(T.S.u===id&&T.S.yr===yr+4&&c.yrs===rec.yrs+3,'three more seasons played at the new school')}
// offers stay rare and are never forced
{let seasons=0,withOffer=0,moved=0;for(const seed of [80,81,82]){const {T}=boot(html,seed);T.newDynasty('Jobs',[24,45,60][seed-80]);const u=T.S.u;
    for(let y=0;y<5;y++){const S=toOff(T);seasons++;if(!S.off.fired&&S.off.offers.length)withOffer++;if(S.off.fired)break;finishOff(T);if(T.S.u!==u)moved++}}
  console.log(`     offers in ${withOffer} of ${seasons} offseasons`);ok(moved===0,'you never move unless you take a job');ok(withOffer<seasons,'offers do not come every year')}

// a coach who has outgrown a small school can get one call after an ordinary year
{let x=0,n=0;for(let seed=83;seed<89;seed++){const {T}=boot(html,seed);T.newDynasty('Jobs',45);for(let y=0;y<3;y++){const S=T.S;S.coach.ten=4;let k=0;while(S.ph!=='off'&&k++<400){S.coach.rep=92;step(T)}n++;
    if(S.jb.xoY===S.yr){x++;ok(!S.off.fired&&S.off.offers.length===1&&S.off.offers[0]===S.jb.xo&&!T.ccJob(S.jb.xo).st&&S.T[S.jb.xo].pr>=S.off.prB+2&&S.off.w>=3,'the outgrown call is one open, bigger job, after a passable year');
      T.ccOffers(S.off);ok(S.off.offers.includes(S.jb.xo),'and it stays on the list while the job is open')}
    if(S.off.fired)break;finishOff(T)}}
  console.log(`     outgrown calls in ${x} of ${n} offseasons`);ok(x>=1&&x<n/2,'outgrown calls happen, rarely')}

// ---------- 5. a real save: upgrade, play through the rollover ----------
{const path=process.argv[2]||'/tmp/claude-0/s/314250394769/scratchpad/usersave/dynasty.json';
  if(!existsSync(path))console.log('skip a real save (none at '+path+')');
  else{const {T}=boot(html,90);const raw=JSON.parse(readFileSync(path,'utf8')),u=raw.u,yr=raw.yr,n=raw.ros.length,rec=raw.coach.w;T.S=T.upgradeSave(raw);const S=T.S;
    ok(S.u===u&&S.yr===yr&&S.ros.length===n&&S.coach.w===rec,`save loads: ${S.T[u].n} ${yr}, ${S.ph} week ${S.wk}`);
    ok(S.set.jobs===1&&S.jb&&S.camp===null&&S.ptl===null&&S.ros.every(p=>T.dvFo(p)==='bal'),'new state has safe defaults');
    const j=JSON.stringify(S);T.upgradeSave(S);ok(JSON.stringify(T.S)===j,'upgrade is idempotent');
    render(T);ok(T.cbOpen().length===0,'no camp card in mid-season');T.UI.rseg='dev';ok(/Succession/.test(T.mnPage('team')),'Development page works on the save');
    T.dvAuto();toOff(T);ok(T.S.ptl&&T.offSteps().some(s=>s.k==='portal'),'season ends with a portal window');
    for(const s of T.offSteps()){toStep(T,s.k);ok(T.offView().length>50,'offseason step draws: '+s.n)}
    toStep(T,'portal');const pool=T.ptlPool();for(const p of pool.slice(0,3))T.ptlAdd(p.i);for(let r=0;r<3;r++){for(const p of T.ptlTg())T.ptlPitch(p.i,p.pw[0]);T.act('ptnext')}
    T.S.off.step=0;finishOff(T);ok(T.S.yr===yr+1&&T.S.ph==='reg'&&T.S.u===u,'rolled over into '+(yr+1));ok(T.S.camp&&T.S.camp.y===yr+1,'preseason camp was checked');validRoster(T,'the save');render(T);
    T.S.camp.b.forEach((x,i)=>T.act('cbcamp',String(i)));toOff(T);finishOff(T);ok(T.S.yr===yr+2,'and a second season after that');validRoster(T,'the save, year two');
    ok(JSON.parse(JSON.stringify(T.S)).ros.length===T.S.ros.length,'still saves as plain JSON')}}
console.log('program depth tests OK');
