/* ---------- zoom layers: Dynasty menu (outermost) · The League (zoomed out) · your program (hub) ----------
   menuView   the title screen above any one dynasty: Continue, the other saved dynasties, New dynasty, Delete
              (with a confirm), Import, and the "open straight to my dynasty" option. Slots live in 83-slots.js.
              Reached from the Menu button at the left of every top bar (and under the live game), and on boot.
   leagueView the League tab: a neutral steel palette and its own header ("The League"), never school colours.
              News and storylines, scores around the country, Top 25, standings, the playoff picture,
              award watch and the league record book.
   lyHubStory / lyTeaser  what the hub keeps: your own storyline line and one teaser line into the League.
   No saved state beyond S.sid (83-slots.js). UI.menu, UI.dmDel, UI.lseg are screen state only. */
Object.assign(IC,{globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.8 3.8 5.8 3.8 9s-1.2 6.2-3.8 9c-2.6-2.8-3.8-5.8-3.8-9S9.4 5.8 12 3z"/>',
  layers:'<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>',trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>'});
const mnBtn=()=>`<button class="mnb" data-a="menu" aria-label="Dynasty menu: switch or start a dynasty">${ico('layers',20)}<span>Menu</span></button>`;
const slAgo=t=>{if(!t)return 'Not played yet';const m=Math.round((Date.now()-t)/60000);return m<1?'Played just now':m<60?'Played '+m+' min ago':m<1440?'Played '+Math.round(m/60)+' h ago':m<2880?'Played yesterday':'Played '+Math.round(m/1440)+' days ago'};
const slBadge=(e,sz)=>badgeRaw(['','',e.ab,esc(e.c1),esc(e.c2)],sz);
function slBytes(){let n=0;try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&k.startsWith('saturday-dynasty'))n+=(localStorage.getItem(k)||'').length}}catch(e){}return n}
/* ----- the Dynasty menu ----- */
function menuView(){if(UI.bk&&typeof bkView==='function')return bkView();const L=slList(),ix=slIx();if(!L.length)return progSetupView();
  const cur=S&&S.sid?L.find(e=>e.id===S.sid):null,top=cur||L[0],rest=L.filter(e=>e!==top),del=UI.dmDel;
  const line=e=>`${esc(e.co)} · ${esc(String(e.yr))} · ${e.w}-${e.l} · ${esc(e.ph)}`;
  const conf=e=>`<div class="dm-cf" role="alertdialog" aria-label="Delete dynasty"><p><b>Delete ${esc(e.n)} (${esc(String(e.yr))})?</b><span>Coach ${esc(e.co)}, every season and record. This can't be undone.</span></p><div class="dm-cfb"><button class="btn" data-a="dmno">Keep it</button><button class="btn dm-danger" data-a="dmyes" data-v="${esc(e.id)}">${ico('trash',18)}Delete</button></div></div>`;
  const tc=txtOn(top.c1);
  const hero=`<div class="dm-cont" style="--c1:${esc(top.c1)};--c2:${esc(lum(top.c2)>.12?top.c2:'#ffffff')};color:${tc}">
    <button class="dm-hit" data-a="dmgo" data-v="${esc(top.id)}"><span class="lab dm-k">${cur?'Continue':'Last played'}${top.live?' · <i>Game in progress</i>':''}</span>
    <span class="dm-ch">${slBadge(top,64)}<span class="grow"><span class="dm-nm">${esc(top.n)}</span><span class="dm-ln">${line(top)}</span><span class="dm-ago">${slAgo(top.at)} · Coach level ${top.lvl|0}</span></span></span>
    <span class="dm-go">${cur?'Continue':'Open'} ${esc(top.n)}${ico('play',20)}</span></button>
    <button class="dm-x dm-x2" data-a="dmdel" data-v="${esc(top.id)}" aria-label="Delete ${esc(top.n)}">${ico('trash',20)}</button></div>${del===top.id?conf(top):''}`;
  const rows=rest.map(e=>del===e.id?conf(e):`<div class="dm-row" style="--c1:${esc(e.c1)}"><button class="dm-rb" data-a="dmgo" data-v="${esc(e.id)}">${slBadge(e,40)}<span class="grow"><b>${esc(e.n)}</b><span>${line(e)}</span><small>${slAgo(e.at)}${e.live?' · Game in progress':''}</small></span>${ico('chev',18)}</button><button class="dm-x" data-a="dmdel" data-v="${esc(e.id)}" aria-label="Delete ${esc(e.n)}">${ico('trash',20)}</button></div>`).join('');
  if(typeof xfStyle==='function')xfStyle();
  return `<div class="dm"><div class="splash dm-sp"><div class="lab dm-tag">Dynasty menu</div><div class="logo">Saturday<span>Dynasty</span></div></div><div class="dm-pad">${hero}
  ${rest.length?`<h2>Your other dynasties</h2>${rows}`:''}
  <button class="btn wide dm-new" data-a="dmnew">${ico('plus',22)}New dynasty<small>Coach, school, league</small></button>
  ${typeof bkRow==='function'?bkRow():''}<button class="dm-opt ${ix.open?'on':''}" data-a="dmopen" role="switch" aria-checked="${ix.open?'true':'false'}"><span class="grow"><b>Open straight to my dynasty</b><small>Skip this menu when the game starts. The Menu button stays at the top left.</small></span><i class="dm-sw"></i></button>
  <div class="xf-start"><p class="mu sm">Moving from another phone? Bring a dynasty with you. It is added to this menu.</p><button class="btn" data-xf="open">Import a save</button></div>
  <p class="mu sm dm-foot">${L.length} ${L.length===1?'dynasty':'dynasties'} on this phone · ${Math.max(1,Math.round(slBytes()/1024))} KB of storage${typeof cloudLine==='function'?cloudLine():''}</p></div></div>`}
/* ----- The League layer ----- */
const LSEG=[['news','News'],['scores','Scores'],['t25','Top 25'],['conf','Standings'],['post','Playoff'],['awards','Awards'],['records','Records']];
function lgHead(rc){const u=S.u;return `<header class="top lgt">${mnBtn()}<div class="lg-em" aria-hidden="true">${ico('globe',26)}</div><div class="hdm"><div class="nm">The League</div><div class="hrow"><span class="hrec">${S.yr}</span><span class="phc">${esc(phShort())} · ${S.T.length} schools</span></div></div>
  <button class="lg-you" data-a="tab" data-v="home" aria-label="Back to ${tn(u)}">${badge(u,30)}<span>My team</span></button></header>`}
function prevRound(){try{switch(S.ph){case'reg':return S.wk>0?S.sch[S.wk-1]||[]:[];case'ccg':return S.sch[S.sch.length-1]||[];case'p1':return S.ccg||[];case'p2':return(S.po[0]||[]).concat(S.bowls||[]);case'p3':return S.po[1]||[];case'p4':return S.po[2]||[];case'off':return(S.po[S.po.length-1]||[]).concat(S.bowl?[S.bowl]:[])}}catch(e){}return []}
const prevName=()=>S.ph==='reg'?(S.wk>0?wkLab(S.wk-1):''):S.ph==='ccg'?'Rivalry week':S.ph==='p1'?'Conference title games':S.ph==='off'?'Title game':'Last round';
function lgGames(G,title,sub){if(!G||!G.length)return '';const best=g=>Math.min(S.rk[g.h]||99,S.rk[g.a]||99)-(hasU(g)?100:0),L=G.slice().sort((a,b)=>best(a)-best(b));
  const row=(g,id,sc,lo)=>`<div class="r ${lo?'lo':''}">${badge(id,22)}<span class="t">${tagOf(id)}${tn(id)}</span><b>${sc??''}</b></div>`;
  return `<h2>${esc(title)}</h2>${sub?`<p class="mu sm" style="margin:-4px 0 8px">${sub}</p>`:''}<div class="lg-sc">${L.map(g=>{const d=g.hs!=null,aw=d&&g.as>g.hs;
    return `<div class="lg-g ${hasU(g)?'me':''}">${g.n?`<div class="lab lg-gn">${esc(g.n)}</div>`:''}${row(g,g.a,d?g.as:null,d&&!aw)}${row(g,g.h,d?g.hs:null,d&&aw)}<div class="lg-gf">${d?'Final'+(g.ot?' · OT':''):isNeu(g)?'Neutral site':'At '+esc(T(g.h).ab)}</div></div>`}).join('')}</div>`}
function lgStories(){try{stSync();const st=S.st;if(!st)return '';const cards='';
  const mine=a=>a.t===S.u||a.k==='rec'||a.k==='bub',A=(st.a||[]).filter(a=>a.ln&&!mine(a)).sort((x,y)=>y.lw-x.lw).slice(0,8); // the league's stories only: yours are on the hub and in your weekly recap
  const open=A.length?`<div class="lab shl" style="margin-top:14px">Stories to follow</div><div class="lg-arcs">${A.map(a=>`<div class="lg-arc ${a.t===S.u?'me':''}">${badge(a.t,26)}<span class="grow"><b>${esc(STK[a.k]||'')}</b> ${a.ln}</span></div>`).join('')}</div>`:'';
  return cards||open?`<div class="card">${cards}${open}</div>`:''}catch(e){return ''}}
function lgNews(rc){const one=S.T.map(t=>t.id).sort((a,b)=>S.rk[a]-S.rk[b])[0],unb=S.T.filter(t=>rc[t.id].l===0&&rc[t.id].w>0).length;
  const sum=`<div class="lg-sum"><button data-a="team" data-v="${one}">${badge(one,30)}<span><b>#1 ${tn(one)}</b><small>${recStr(one,rc)} · Media poll</small></span></button><div><b>${S.ph==='reg'||S.ph==='ccg'?unb:'—'}</b><small>Unbeaten</small></div><div><b>${S.T.length}</b><small>Schools</small></div></div>`;
  const aw=typeof awHubCard==='function'?awHubCard():'';
  return `${sum}${lgStories()}${aw}<div class="card feedc"><div class="lab" style="margin-bottom:8px">Around the league</div>${S.news.length?`<ul class="feed">${S.news.slice(0,24).map(n=>`<li>${n}</li>`).join('')}</ul>`:'<p class="mu sm" style="margin:0">Quiet so far. News lands here after the first games.</p>'}</div>`}
function lgAwards(){if(!S.aw)return '<div class="card empty"><p class="mu" style="margin:0">Awards start with the season.</p></div>';
  const card=typeof awHubCard==='function'?awHubCard():'',wl=typeof watchList==='function'?watchList():'';
  return `${card}${wl?`<h2>${esc(awardName('top'))} race</h2><div class="aw-fin">${wl}</div>`:'<div class="card empty"><p class="mu" style="margin:0">The race starts after Week 1.</p></div>'}`}
function lgRecords(){if(!S.rb||typeof rbView!=='function')return '<div class="card empty"><p class="mu" style="margin:0">The league record book opens after the first games.</p></div>';const h=UI.hseg;UI.hseg='rbl';try{return rbView()}finally{UI.hseg=h}}
function leagueView(rc){let seg=UI.lseg||'news';if(seg==='sched'&&UI.sid==null)seg='news';
  const bar=`<div class="lg-seg" role="tablist" aria-label="The League">${LSEG.map(([k,n])=>`<button class="${seg===k?'on':''}" data-a="lseg" data-v="${k}" role="tab" aria-selected="${seg===k}">${n}</button>`).join('')}</div>`;
  return bar+lgBody(seg,rc)}
function lgBody(seg,rc){  let body='';
  if(seg==='sched'&&UI.sid!=null)body=schedView(rc);else if(seg==='sched')body=lgNews(rc);
  else if(seg==='news')body=lgNews(rc);
  else if(seg==='scores'){const now=roundGames();body=lgGames(now,roundName(),now.some(g=>g.hs==null)?'This week, around the country.':'')+lgGames(prevRound(),prevName())||'<div class="card empty"><p class="mu" style="margin:0">No games yet.</p></div>'}
  else if(seg==='post')body=bowlsView(rc);
  else if(seg==='awards')body=lgAwards();
  else if(seg==='records')body=lgRecords();
  else{if(seg==='t25')UI.rk='t25';else if(UI.rk==='t25')UI.rk='c'+T(S.u).cf;body=pollView(rc)}
  return body}
// keep the chosen League segment in view in the scrolling chip bar
function lgAfter(app){const bar=app.querySelector&&app.querySelector('.lg-seg'),o=bar&&bar.querySelector('.on');if(o&&o.offsetLeft!=null)bar.scrollLeft=Math.max(0,o.offsetLeft-(bar.clientWidth-o.offsetWidth)/2)}
/* ----- what the hub keeps ----- */
function lyHubStory(){try{stSync();const st=S.st;if(!st||S.ph==='off')return '';const u=S.u,A=(st.a||[]).filter(a=>a.ln&&(a.t===u||a.k==='rec'||a.k==='bub')).sort((x,y)=>y.lw-x.lw);if(!A.length)return '';
  return `<div class="card st-hub" role="note"><span class="lab">${ico('megaphone',15)} Story</span><span class="grow"><b>${esc(STK[A[0].k])}</b> ${A[0].ln}</span>${A.length>1?`<span class="tag">+${A.length-1}</span>`:''}</div>`}catch(e){return ''}}
function lyTeaser(){const n=S.news[0]?String(S.news[0]).replace(/<[^>]*>/g,''):'Scores, polls, standings and the playoff picture.';
  return `<button class="lg-tz" data-a="tab" data-v="league"><span class="lg-tzi">${ico('globe',18)}</span><span class="grow"><span class="lab">The League</span><span class="lg-tzt">${n}</span></span>${ico('chev',18)}</button>`}
/* ----- actions (checked first in act) ----- */
function slAct(a,v){
  if(a==='menu'){UI.menu=1;UI.dmDel=null;UI.anim=1;render();return true}
  if(a==='dmback'){UI.menu=1;UI.dmDel=null;UI.anim=1;render();return true}
  if(a==='dmgo'){UI.dmDel=null;if(S&&S.sid===v){UI.menu=0;UI.anim=1;render();return true}slOpen(v);return true}
  if(a==='dmnew'){UI.dmDel=null;slNew();return true}
  if(a==='dmdel'){UI.dmDel=v;render();return true}
  if(a==='dmno'){UI.dmDel=null;render();return true}
  if(a==='dmyes'){const e=slList().find(x=>x.id===v);slDelete(v);UI.dmDel=null;if(!slIx().L.length){UI.menu=0;UI.draft=null;UI.su=null;UI.sel=null}render();if(e&&typeof document!=='undefined')toast(e.n+' deleted');return true}
  if(a==='dmopen'){const ix=slIx();ix.open=ix.open?0:1;slWrite();render();if(typeof document!=='undefined')toast(ix.open?'The game will open straight to your dynasty':'The game will open on this menu');return true}
  if(!S||UI.menu)return false;
  if(a==='lseg'){if(v!=='sched')UI.sid=null;UI.lseg=v;UI.anim=1;render();const m=typeof document!=='undefined'&&document.getElementById('main');if(m)m.scrollTop=0;return true}
  return false}
const LYCSS=`.mnb{flex:none;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;width:46px;height:48px;border-radius:12px;background:rgba(0,0,0,.3);border:1px solid rgba(255,255,255,.26);color:inherit;font:800 10px/1 var(--d);letter-spacing:.1em;text-transform:uppercase}
.mnb:active{transform:scale(.95)}.mnb svg{width:20px;height:20px}
#app.lgl{--tc:#4f6884;--tc2:#cfdbe7;--tct:#fff;--bg:#080c11;--pn:#10161e;--pn2:#161e28;--pn3:#1d2733;--ln:#243041;--ln2:#33435a;--mu:#9aabbd;--mu2:#6b7d90;background:#080c11}
.top.lgt{background:linear-gradient(115deg,#2c3b4e 0%,#1a2533 58%,#0e141c 100%);color:#eef3f8}
.top.lgt::before{background:repeating-linear-gradient(0deg,transparent 0 13px,rgba(255,255,255,.05) 13px 14px),repeating-linear-gradient(90deg,transparent 0 13px,rgba(255,255,255,.05) 13px 14px);-webkit-mask:linear-gradient(90deg,transparent,#000 40%);mask:linear-gradient(90deg,transparent,#000 40%)}
.top.lgt::after{background:linear-gradient(90deg,#cfdbe7,#61788f)}
.top.lgt .nm{letter-spacing:.06em}.top.lgt .hrec{background:#cfdbe7;color:#101821}
.lg-em{flex:none;width:44px;height:44px;border-radius:50%;display:grid;place-items:center;color:#cfdbe7;background:radial-gradient(circle at 35% 30%,#40546d,#141d28);box-shadow:0 0 0 2px #cfdbe7,0 4px 10px rgba(0,0,0,.5)}
.lg-you{flex:none;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;min-width:52px;min-height:52px;border-radius:12px;color:#cfdbe7;font:800 10px/1 var(--d);letter-spacing:.08em;text-transform:uppercase;background:rgba(0,0,0,.25);border:1px solid rgba(255,255,255,.14);padding:4px}
nav .lgn{box-shadow:inset 1px 0 0 var(--ln)}#app.lgl nav{background:rgba(10,14,20,.97)}#app.lgl nav button.on svg{color:#cfdbe7}
.lg-seg{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;margin:0 calc(-1*max(14px,env(safe-area-inset-right,0px))) 12px calc(-1*max(14px,env(safe-area-inset-left,0px)));padding:2px 14px 4px}
.lg-seg::-webkit-scrollbar{display:none}
.lg-seg button{flex:none;min-height:44px;padding:0 15px;border-radius:22px;background:var(--pn2);border:1px solid var(--ln2);font:800 15px/1 var(--d);text-transform:uppercase;letter-spacing:.05em;color:var(--mu)}
.lg-seg button.on{background:#cfdbe7;border-color:#cfdbe7;color:#0d141c}
.lg-bk{margin-bottom:10px}.lg-bk svg{transform:scaleX(-1)}
.lg-sum{display:grid;grid-template-columns:1fr auto auto;gap:8px}.lg-sum>*{display:flex;flex-direction:column;justify-content:center;align-items:center;min-height:58px;padding:8px 12px;border-radius:14px;background:var(--pn2);border:1px solid var(--ln)}
.lg-sum button{flex-direction:row;justify-content:flex-start;gap:10px;text-align:left}.lg-sum b{font:800 18px/1 var(--d);text-transform:uppercase}.lg-sum small{display:block;margin-top:3px;font-size:12px;color:var(--mu)}
.lg-sum button span{min-width:0}.lg-sum button b{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.lg-sc{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.lg-g{padding:8px 10px 7px;border-radius:12px;background:var(--pn2);border:1px solid var(--ln)}.lg-g.me{border-color:#cfdbe7;box-shadow:0 0 0 1px #cfdbe7 inset}
.lg-g .r{display:flex;align-items:center;gap:7px;min-height:28px}.lg-g .r .t{flex:1;font:700 15px/1 var(--d);text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.lg-g .r b{font:800 19px/1 var(--d);min-width:22px;text-align:right}.lg-g .r.lo{opacity:.5}
.lg-gf,.lg-gn{margin-top:3px;font:700 11px/1.1 var(--d);text-transform:uppercase;letter-spacing:.1em;color:var(--mu2)}.lg-gn{margin:0 0 4px;color:var(--mu);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.lg-arcs{display:grid;gap:6px;margin-top:8px}.lg-arc{display:flex;align-items:center;gap:10px;font-size:14px;line-height:1.25;color:var(--mu)}.lg-arc b{color:var(--ink);font:700 14px/1 var(--d);text-transform:uppercase;letter-spacing:.04em}.lg-arc.me b{color:var(--gold)}
.lg-tz{display:flex;align-items:center;gap:12px;width:100%;min-height:56px;margin-top:10px;padding:10px 12px;text-align:left;border-radius:14px;color:#dfe8f1;background:linear-gradient(100deg,#1c2733,#111820);border:1px solid #33435a}
.lg-tzi{flex:none;width:34px;height:34px;border-radius:50%;display:grid;place-items:center;color:#cfdbe7;box-shadow:0 0 0 2px #cfdbe7 inset}
.lg-tz .lab{display:block;color:#cfdbe7;margin-bottom:4px}.lg-tzt{display:block;font-size:13.5px;line-height:1.25;color:#a9b8c8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dm{height:100%;overflow-y:auto;padding-bottom:calc(28px + env(safe-area-inset-bottom,0px));background:var(--bg)}
.dm-sp{padding-bottom:44px}.dm-sp .logo{font-size:46px}.dm-sp .logo span{font-size:54px}
.dm-tag{display:inline-block;margin-bottom:14px;padding:6px 10px;border-radius:6px;background:rgba(0,0,0,.35);border:1px solid rgba(255,255,255,.2);letter-spacing:.18em;color:#d8e6dd}
.dm-pad{position:relative;padding:0 max(14px,env(safe-area-inset-right,0px)) 0 max(14px,env(safe-area-inset-left,0px));margin-top:-26px}
.dm-cont{position:relative;border-radius:20px;overflow:hidden;background:linear-gradient(120deg,var(--c1),color-mix(in srgb,var(--c1) 45%,#000) 78%);border:1px solid rgba(255,255,255,.2);box-shadow:0 16px 34px rgba(0,0,0,.55)}
.dm-cont::before{content:"";position:absolute;inset:0;background:repeating-linear-gradient(115deg,transparent 0 22px,rgba(255,255,255,.05) 22px 24px);pointer-events:none}
.dm-cont::after{content:"";position:absolute;left:0;right:0;bottom:0;height:4px;background:var(--c2)}
.dm-hit{position:relative;display:block;width:100%;text-align:left;padding:16px 16px 18px;color:inherit}
.dm-k{display:block;margin-bottom:10px;opacity:.9;letter-spacing:.16em}.dm-cont .dm-k{color:inherit;opacity:.8}.dm-k i{font-style:normal;color:var(--gold)}
.dm-ch{display:flex;align-items:center;gap:14px;padding-right:40px}.dm-ch .badge{flex:none;filter:drop-shadow(0 4px 8px rgba(0,0,0,.5))}
.dm-nm{display:block;font:800 30px/1 var(--d);text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dm-ln{display:block;margin-top:6px;font:700 14px/1.15 var(--d);text-transform:uppercase;letter-spacing:.05em;opacity:.92}
.dm-ago{display:block;margin-top:4px;font-size:12.5px;opacity:.8}
.dm-go{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:16px;min-height:56px;padding:0 16px;border-radius:14px;background:rgba(0,0,0,.38);border:1px solid rgba(255,255,255,.18);font:800 22px/1 var(--d);text-transform:uppercase;letter-spacing:.03em;color:#fff}
.dm-go svg{flex:none}
.dm-x{flex:none;display:grid;place-items:center;width:46px;height:46px;border-radius:12px;color:var(--mu);border:1px solid transparent}.dm-x:active{background:rgba(255,255,255,.08)}
.dm-x2{position:absolute;top:10px;right:10px;color:inherit;opacity:.75;background:rgba(0,0,0,.22)}
.dm-row{display:flex;align-items:center;gap:6px;margin-top:8px;padding:6px 6px 6px 0;border-radius:14px;background:linear-gradient(100deg,color-mix(in srgb,var(--c1) 22%,var(--pn2)),var(--pn) 60%);border:1px solid var(--ln);border-left:4px solid var(--c1)}
.dm-rb{flex:1;display:flex;align-items:center;gap:12px;min-height:56px;padding:4px 4px 4px 12px;text-align:left}.dm-rb .badge{flex:none}.dm-rb svg.ic{flex:none;color:var(--mu)}
.dm-rb b{display:block;font:800 19px/1 var(--d);text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.dm-rb span span,.dm-rb .grow>span{display:block;margin-top:4px;font:700 13px/1.1 var(--d);text-transform:uppercase;letter-spacing:.04em;color:#c7d3cc}.dm-rb small{display:block;margin-top:3px;font-size:12px;color:var(--mu)}
.dm-cf{margin-top:8px;padding:14px;border-radius:14px;background:color-mix(in srgb,var(--loss) 14%,var(--pn2));border:1px solid color-mix(in srgb,var(--loss) 45%,transparent);animation:up .25s var(--ease) both}
.dm-cf p{margin:0 0 12px}.dm-cf b{display:block;font:800 19px/1.05 var(--d);text-transform:uppercase}.dm-cf span{display:block;margin-top:4px;font-size:13px;color:#ffd1cb}
.dm-cfb{display:grid;grid-template-columns:1fr 1fr;gap:8px}.dm-cfb .btn{justify-content:center;min-height:48px}.dm-danger{background:#a4161a!important;border-color:#a4161a!important;color:#fff!important}
.dm-new{margin-top:18px;min-height:60px;justify-content:center;border:1px dashed color-mix(in srgb,var(--gold) 60%,transparent);background:color-mix(in srgb,var(--gold) 8%,var(--pn2));font:800 21px/1 var(--d);text-transform:uppercase;letter-spacing:.04em;color:#ffe8a8}
.dm-new small{font:600 12px/1 Barlow,system-ui,sans-serif;text-transform:none;letter-spacing:0;color:var(--mu);margin-left:4px}
.dm-opt{display:flex;align-items:center;gap:12px;width:100%;min-height:60px;margin-top:10px;padding:10px 14px;text-align:left;border-radius:14px;background:var(--pn);border:1px solid var(--ln)}
.dm-opt b{display:block;font:800 16px/1 var(--d);text-transform:uppercase;letter-spacing:.04em}.dm-opt small{display:block;margin-top:4px;font-size:12.5px;line-height:1.25;color:var(--mu)}
.dm-sw{flex:none;position:relative;width:48px;height:28px;border-radius:14px;background:var(--pn3);border:1px solid var(--ln2);transition:background .2s}.dm-sw::after{content:"";position:absolute;top:3px;left:3px;width:20px;height:20px;border-radius:50%;background:#97aba1;transition:left .2s,background .2s}
.dm-opt.on .dm-sw{background:var(--turf)}.dm-opt.on .dm-sw::after{left:23px;background:#fff}
.dm-foot{margin:14px 0 0;text-align:center}
.dm-back+.setup .splash{padding-top:calc(env(safe-area-inset-top,0px) + 76px)}
.dm-back{position:absolute;z-index:6;top:calc(env(safe-area-inset-top,0px) + 10px);left:max(12px,env(safe-area-inset-left,0px));display:flex;align-items:center;gap:4px;min-height:44px;padding:0 14px 0 8px;border-radius:22px;background:rgba(0,0,0,.5);border:1px solid rgba(255,255,255,.22);font:800 14px/1 var(--d);text-transform:uppercase;letter-spacing:.08em;color:#fff}.dm-back svg{transform:scaleX(-1)}
.lv-exit{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:48px;margin-top:14px;border-radius:12px;border:1px dashed var(--ln2);color:var(--mu);font:800 14px/1 var(--d);text-transform:uppercase;letter-spacing:.06em}
@media (prefers-reduced-motion:reduce){.dm-cf{animation:none}}`;
if(typeof document!=='undefined'&&document.head&&document.createElement){const st=document.createElement('style');st.textContent=LYCSS;document.head.appendChild(st)}
