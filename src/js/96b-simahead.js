/* ---------- sim ahead with smart stops (backlog #2) ----------
   A "Sim to…" sheet on the hub (button in ctaBar, 90-views.js): next ranked or rivalry game, the first
   committee ranking, the end of the regular season, or early signing day. It plays weeks in a loop the way the
   Sim button does (quick-sim your game + finishUser, or completeRound on a bye) and stops early on anything
   that needs you:
     ev    a weekly decision with a real cost is waiting (a banged-up starter, rivalry week)
     flip  one of your commits flipped or decommitted
     inj   a starter is out 3+ weeks
     ad    hot-seat news from the athletic director (hot seat warning, or a "losing patience" check-in)
     visit a recruit you brought in on a visit made his call
   The weekly shows are folded into one "While you were away" card listing every result.
   No saved state: UI.sa (sheet open), UI.saRec (the recap), UI.saMute (test hook: stop kinds to ignore). */
const SA_COST=['injury','rival'];
const saWk=()=>S.ph==='reg'?wkLab(S.wk):roundName();
const saBig=gm=>!!gm&&(!!gm.rv||(S.rk[oth(gm,S.u)]||99)<=25);
function saNextBig(){if(S.ph!=='reg')return null;for(let w=S.wk+1;w<S.sch.length;w++){const gm=(S.sch[w]||[]).find(hasU);if(saBig(gm))return{w,gm}}return null}
// What the sheet offers right now. done() is checked before each week after the first.
function saTargets(){if(!S||S.live||S.ph==='off')return [];const out=[],u=S.u;
  if(S.ph==='reg'){const nb=saNextBig();if(nb){const op=oth(nb.gm,u);out.push({k:'big',ic:'rank',t:'Next big game',s:`${wkLab(nb.w)}: ${nb.gm.h===u?'vs':'at'} ${rkTag(op)}${tn(op)}${nb.gm.rv?' · Rivalry':''}`,done:n=>n>0&&saBig(uGame())||S.ph!=='reg'})}
    if(!crPub()){const w=S.sch.findIndex((_,i)=>wkNo(i)===9);if(w>=S.wk)out.push({k:'cr',ic:'list',t:'First committee ranking',s:`Released after ${wkLab(w)}`,done:()=>crPub()||S.ph!=='reg'})}
    const left=S.sch.length-S.wk;out.push({k:'reg',ic:'season',t:'End of the regular season',s:`${left} week${left===1?'':'s'} left, then title week`,done:()=>S.ph!=='reg'})}
  if(S.rw&&!S.rw.esd&&(S.ph==='reg'||S.ph==='ccg'))out.push({k:'sign',ic:'recruit',t:'Early signing day',s:S.ph==='reg'?'Through title week, your commits sign':'After title week, your commits sign',done:()=>!!S.rw.esd||S.ph==='off'});
  return out}
// What the week might change that needs the user, captured before it is played.
function saSnap(){const u=S.u,st=new Map();for(const p of POS)for(const x of starters(p))st.set(x.i,x.inj||0);
  return{cm:new Set(S.pool.filter(p=>p.cm===u&&!p.en).map(p=>p.i)),st,warn:S.ad?S.ad.warn||0:0,mid:S.ad?S.ad.mid||0:0,vis:typeof visitors==='function'?visitors().map(p=>({p,cm:p.cm,lo:p.lo})):[]}}
const saMuted=k=>!!(UI.saMute&&UI.saMute.includes(k));
function saPre(){const ev=S.ev;if(ev&&uGame()&&SA_COST.includes(ev.k)&&!saMuted('ev'))return{k:'ev',t:ev.k==='rival'?'Rivalry week decision':'A decision with a cost',s:ev.tx,go:'home',gl:'Decide on the hub'};return null}
function saPost(sn){const u=S.u,nm=p=>`${p.p} ${esc(p.f+' '+p.l)}`;
  const fl=S.pool.filter(p=>sn.cm.has(p.i)&&p.cm!==u);
  if(fl.length&&!saMuted('flip'))return{k:'flip',t:fl.length>1?fl.length+' commits flipped':'A commit flipped',s:fl.map(p=>`${pnm(p)} ${p.cm!=null?'flipped to '+tn(p.cm):'reopened his recruitment'}.`).join(' '),go:'recruit',gl:'Go win him back'};
  const inj=S.ros.filter(x=>sn.st.has(x.i)&&(x.inj||0)>=3&&sn.st.get(x.i)<3);
  if(inj.length&&!saMuted('inj'))return{k:'inj',t:inj.length>1?inj.length+' starters hurt':'Starter hurt',s:inj.map(x=>`${nm(x)} is out ${x.inj} weeks${x.ijn?' ('+esc(String(x.ijn).toLowerCase())+')':''}.`).join(' '),go:'team',gl:'Check the depth chart'};
  if(S.ad&&!saMuted('ad')){if(S.ad.warn&&!sn.warn)return{k:'ad',t:'Hot seat',s:`Athletic director ${esc(adName(u))} is unhappy with the direction at ${tn(u)}.`,go:'legacy',gl:'See your AD goals'};
    if(S.ad.mid&&!sn.mid&&S.coach.sec<35)return{k:'ad',t:'The AD is losing patience',s:`Midseason check-in: ${esc(adName(u))} wants results.`,go:'legacy',gl:'See your AD goals'}}
  const vd=sn.vis.filter(v=>v.p.cm!==v.cm||(v.p.lo&&!v.lo));
  if(vd.length&&!saMuted('visit'))return{k:'visit',t:'Visit decision',s:vd.map(v=>`${pnm(v.p)} ${v.p.cm===u?'committed to you':v.p.cm!=null?'committed to '+tn(v.p.cm):'cut you from his list'} after his visit.`).join(' '),go:'recruit',gl:'Open recruiting'};
  return null}
// One week, exactly as the hub's Sim / Sim week buttons play it.
function saWeek(){const lab=saWk(),gm=uGame();
  if(gm){const home=gm.h===S.u,g=newGame(gm.h,gm.a,true);simGame(g);finishUser(g);const r=S.lastRes||{};return{lab,op:r.op,home,us:r.us,them:r.them,won:r.won,ot:r.ot?1:0,rk:r.rk||99}}
  completeRound();return{lab,bye:1}}
function saRun(k){const tg=saTargets().find(x=>x.k===k);UI.sa=0;if(!tg)return null;const u=S.u,rc0=recs()[u],rec={k,t:tg.t,res:[],stop:null,r0:rc0.w+'-'+rc0.l,rk0:S.rk[u]||99,top:S.news[0]};let n=0;
  while(n<40){if(S.ph==='off'){rec.end=1;break}
    if(tg.done(n)&&n>0)break;
    if(n>0){const s=saPre();if(s){rec.stop=s;break}}
    const sn=saSnap();rec.res.push(saWeek());n++;
    const s=saPost(sn);if(s){rec.stop=s;break}}
  const rc1=recs()[u]||rc0;rec.r1=rc1.w+'-'+rc1.l;rec.rk1=S.rk[u]||99;rec.news=[];for(const x of S.news){if(x===rec.top)break;rec.news.push(x)}delete rec.top;
  rec.reached=!rec.stop;UI.show=null;UI.saRec=rec;UI.tab='home';UI.anim=1;save();render();return rec}
/* ----- views ----- */
function saBtn(){return saTargets().length?`<button class="btn gh sa-b" data-a="sa" aria-label="Sim ahead">${ico('ff',18)}<span>Sim to</span></button>`:''}
function saSheet(){const ts=saTargets();
  return `<div class="shade" data-a="sax"></div><div class="psheet sa-sh" role="dialog" aria-label="Sim ahead"><div class="grab"></div><div class="lab">Sim ahead</div><div class="sa-h">Sim to…</div>
  <div class="sa-opts">${ts.map(t=>`<button class="sa-o" data-a="sago" data-v="${t.k}"><span class="sa-i">${ico(t.ic,22)}</span><span class="sa-t"><b>${esc(t.t)}</b><small>${t.s}</small></span>${ico('chev',18)}</button>`).join('')}</div>
  <p class="sa-note">${ico('eye',16)}<span>Stops early when something needs you: a decision with a cost, a commit flipping, a starter out 3+ weeks, hot-seat news or a visit decision.</span></p>
  <button class="btn sa-x" data-a="sax">Cancel</button></div>`}
function saRecView(){const r=UI.saRec,u=S.u,st=r.stop,rk=x=>x<=25?'#'+x:'NR',d=r.rk0-r.rk1;
  const row=x=>x.bye?`<div class="sa-r bye"><span class="sa-w">${esc(x.lab)}</span><span class="sa-g">Bye week</span></div>`:`<div class="sa-r ${x.won?'W':'L'}"><span class="sa-w">${esc(x.lab)}</span>${badge(x.op,22)}<span class="sa-g">${x.home?'vs':'at'} ${x.rk<=25?'#'+x.rk+' ':''}${tn(x.op)}</span><span class="res ${x.won?'W':'L'}">${x.won?'W':'L'} ${x.us}-${x.them}${x.ot?' OT':''}</span></div>`;
  return `<div class="shade" data-a="sadone"></div><div class="psheet sa-rec" role="dialog" aria-label="While you were away"><div class="grab"></div><div class="lab">While you were away</div><div class="sa-h">${st?'Stopped early':'Made it'}: ${esc(st?st.t:r.t)}</div>
  <div class="sa-sum">${badge(u,40)}<div class="sa-sv"><b>${r.r0} → ${r.r1}</b><span>Record</span></div><div class="sa-sv"><b>${rk(r.rk0)} → ${rk(r.rk1)}${d>0?` <i class="dl up">▲${d}</i>`:d<0&&r.rk1<=25?` <i class="dl dn">▼${-d}</i>`:''}</b><span>Ranking</span></div><div class="sa-sv"><b>${r.res.length}</b><span>Week${r.res.length===1?'':'s'}</span></div></div>
  ${st?`<div class="sa-stop"><div class="lab">${ico('bolt',16)} Needs you</div><b>${esc(st.t)}</b><p>${st.s}</p>${st.go?`<button class="btn" data-a="sajump" data-v="${st.go}">${esc(st.gl||'Take a look')} ${ico('chev',18)}</button>`:''}</div>`:''}
  <div class="lab sa-l">Results</div><div class="sa-res">${r.res.map(row).join('')||'<div class="mu sm">No games played.</div>'}</div>
  ${r.news.length?`<div class="lab sa-l">Around the program</div><ul class="sa-news">${r.news.slice(0,10).map(x=>`<li>${x}</li>`).join('')}</ul>`:''}
  <button class="btn pri go sa-done" data-a="sadone">${st?'Got it':'Back to the hub'} ${ico('chev',20)}</button></div>`}
function saAfterRender(app,tab,off){if(!S||S.live||!app||!app.insertAdjacentHTML||tab!=='home'||off){if(S&&S.live)UI.sa=0;return}
  try{if(UI.saRec)app.insertAdjacentHTML('beforeend',saRecView());else if(UI.sa)app.insertAdjacentHTML('beforeend',saSheet())}catch(e){UI.saRec=null;UI.sa=0;if(typeof console!=='undefined')console.error(e)}}
function saAct(a,v){if(!S)return false;
  if(a==='sa'){UI.sa=UI.sa?0:1;UI.saRec=null;render();return true}
  if(a==='sax'){UI.sa=0;render();return true}
  if(a==='sago'){saRun(v);return true}
  if(a==='sadone'){UI.saRec=null;UI.anim=1;render();return true}
  if(a==='sajump'){UI.saRec=null;UI.sa=0;act('tab',['home','recruit','team','legacy','season'].includes(v)?v:'home');return true}
  return false}
const SACSS=`.cta .btn.sa-b{flex-direction:column;gap:2px;padding:0 9px;font-size:11px;letter-spacing:.08em;min-width:50px}
.sa-h{margin:6px 0 12px;font:800 28px/1 var(--d);text-transform:uppercase}
.sa-opts{display:grid;gap:8px}
.sa-o{display:flex;align-items:center;gap:12px;width:100%;min-height:62px;padding:10px 12px;border-radius:14px;text-align:left;background:linear-gradient(180deg,var(--pn2),var(--pn));border:1px solid var(--ln2);color:var(--ink)}
.sa-o:active{transform:scale(.98)}.sa-o>svg{flex:none;color:var(--mu)}
.sa-i{flex:none;display:grid;place-items:center;width:40px;height:40px;border-radius:11px;background:color-mix(in srgb,var(--tc) 30%,var(--pn3));color:var(--tc2)}
.sa-t{flex:1;min-width:0}.sa-t b{display:block;font:800 19px/1.05 var(--d);text-transform:uppercase;letter-spacing:.02em}.sa-t small{display:block;margin-top:3px;font-size:13.5px;color:var(--mu)}
.sa-note{display:flex;gap:8px;align-items:flex-start;margin:12px 2px;font-size:13px;line-height:1.35;color:var(--mu)}.sa-note svg{flex:none;margin-top:1px}
.sa-x{width:100%}
.sa-sum{display:flex;align-items:center;gap:14px;padding:12px;border-radius:14px;background:linear-gradient(130deg,color-mix(in srgb,var(--tc) 40%,var(--pn3)),var(--pn) 75%);border:1px solid var(--ln2)}
.sa-sv{flex:1;min-width:0}.sa-sv b{display:block;font:800 19px/1 var(--d);white-space:nowrap}.sa-sv span{display:block;margin-top:4px;font:700 11px/1 var(--d);text-transform:uppercase;letter-spacing:.1em;color:var(--mu)}
.sa-sv .dl{font-style:normal;font-size:13px}.sa-sv .dl.up{color:var(--win)}.sa-sv .dl.dn{color:var(--loss)}
.sa-stop{margin-top:10px;padding:12px 14px;border-radius:14px;background:linear-gradient(135deg,color-mix(in srgb,var(--gold) 18%,var(--pn2)),var(--pn));border:1px solid color-mix(in srgb,var(--gold) 50%,var(--ln))}
.sa-stop .lab{display:flex;align-items:center;gap:6px;color:var(--gold)}.sa-stop>b{display:block;margin-top:6px;font:800 21px/1.05 var(--d);text-transform:uppercase}
.sa-stop p{margin:6px 0 10px;font-size:14.5px;line-height:1.35}.sa-stop .btn{width:100%}
.sa-l{margin:14px 2px 6px}
.sa-res{display:grid;gap:4px}
.sa-r{display:flex;align-items:center;gap:8px;min-height:44px;padding:6px 10px;border-radius:11px;background:var(--pn);border:1px solid var(--ln)}
.sa-r.bye{color:var(--mu)}.sa-w{flex:none;width:62px;font:700 12px/1 var(--d);text-transform:uppercase;letter-spacing:.06em;color:var(--mu)}
.sa-g{flex:1;min-width:0;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sa-r .res{flex:none}
.sa-news{margin:0;padding:0 2px 0 18px;display:grid;gap:6px;font-size:14px;line-height:1.35;color:var(--ink)}.sa-news li::marker{color:var(--mu2)}
.sa-done{width:100%;margin-top:14px}`;
if(typeof document!=='undefined'&&document.head&&document.createElement){const st=document.createElement('style');st.textContent=SACSS;document.head.appendChild(st)}
