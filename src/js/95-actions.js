/* ---------- actions ---------- */
function act(a,v){
  if(progAct(a,v))return;
  if(a==='pick'){UI.sel=+v;const nm=document.getElementById('cname');const keep=nm?nm.value:'';render();const n2=document.getElementById('cname');if(n2)n2.value=keep;const cu=document.getElementById('custom');if(cu&&cu.scrollIntoView)cu.scrollIntoView({behavior:'smooth',block:'nearest'});return}
  if(a==='scf'){UI.scf=+v;render();return}
  if(a==='start'){const gv=id=>((document.getElementById(id)||{}).value||'').trim();const c1=gv('sc1'),c2=gv('sc2');newDynasty(gv('cname')||'Coach',UI.sel,{n:gv('sn'),m:gv('sm'),ab:gv('sab'),c1:/^#[0-9a-f]{6}$/i.test(c1)?c1:'',c2:/^#[0-9a-f]{6}$/i.test(c2)?c2:''});UI.tab='home';UI.anim=1;save();render();return}
  if(!S)return;
  if(gdAct(a,v))return; // game day: tempo, weekly show, options (94-gameday-ui.js)
  if(typeof rosterAct==='function'&&rosterAct(a,v))return;
  if(a==='seg'){UI.seg=v;UI.anim=1;render();return}
  if(a==='go'){UI.tab='season';UI.seg=v==='t25'?'t25':'conf';UI.rk=v;UI.anim=1;render();return}
  if(a==='rpos'){UI.rpos=v;UI.open=null;render();return}
  if(a==='tab'){UI.tab=v;UI.open=null;UI.sid=null;UI.reset=0;UI.edit=null;UI.anim=1;render();const m=document.getElementById('main');if(m)m.scrollTop=0;return}
  if(a==='play'){const gm=uGame();if(!gm)return;const g=newGame(gm.h,gm.a);g.lab=gLabel(gm);S.live=g;UI.prevX=null;UI.anim=1;UI.flash=null;UI.gain=null;UI.tickN=1;UI.intro=1;save();render();if(typeof setTimeout!=='undefined'&&typeof document!=='undefined'&&document.body)setTimeout(()=>{if(UI.intro){UI.intro=0;render()}},gdIntroMs(g));return}
  if(a==='sim'){const gm=uGame();if(!gm)return;const g=newGame(gm.h,gm.a,true);simGame(g);finishUser(g);const r=S.lastRes;save();render();if(r)toast(`${r.won?'Won':'Lost'} ${r.us}-${r.them}`);return}
  if(a==='adv'){completeRound();save();render();return}
  if(a==='skip'){UI.intro=0;render();return}
  if(S.live){const g=S.live;UI.intro=0;
    const pre={pos:g.pos,ytg:g.ytg,s:{...g.s},top:g.log[0]};
    if(a==='oc'){play(g,v,autoDef(g))}else if(a==='dc'){play(g,autoOff(g),v)}else if(a==='auto'){play(g,autoOff(g),autoDef(g))}else if(a==='drive'){simDrive(g)}else if(a==='fin'){simGame(g)}
    else if(a==='done'){finishUser(g);UI.tab='home';UI.prevX=null;UI.anim=1;save();render();const m=document.getElementById('main');if(m)m.scrollTop=0;return}
    if(['oc','dc','auto','drive'].includes(a))playFlash(g,pre);else{UI.flash=null;UI.gain=null;UI.tickN=1}
    save();render();return}
  if(a==='rk'){UI.rk=v;render();return}
  if(a==='poll'){UI.pl=v;render();return}
  if(a==='team'){UI.sid=v==='me'?null:+v;UI.tab='season';UI.seg='sched';UI.anim=1;render();const m=document.getElementById('main');if(m)m.scrollTop=0;return}
  if(a==='pl'){UI.open=UI.open===+v?null:+v;render();return}
  const P=()=>S.pool.find(p=>p.i==v);
  if(a==='rt'){UI.rt=v;render();return}if(a==='rp'){UI.rp=v;render();return}if(a==='rs'){UI.rs=+v;render();return}
  if(a==='rb'){if(S.pool.filter(p=>p.b).length>=20){toast('Your board is full (20). Remove someone first.');return}P().b=1;save();render();toast('Added to your board');return}
  if(a==='rx'){const p=P();p.b=0;save();render();return}
  if(a==='rc'){const p=P();if(S.hrs<5||p.cm!=null)return;S.hrs-=5;const g=rf(5,9)*rMult(p);p.ui+=g;save();render();toast(`Good call. Interest up ${Math.round(g/th(p)*100)}%`);return}
  if(a==='rcall'){let n=0,gain=0;const L=S.pool.filter(p=>p.b&&p.of&&p.cm==null).sort((x,y)=>y.ui/th(y)-x.ui/th(x));for(const p of L){if(S.hrs<5)break;S.hrs-=5;const g=rf(5,9)*rMult(p);p.ui+=g;n++}save();render();toast(n?'Made '+n+' call'+(n===1?'':'s')+'. Interest is up across your board.':'No hours left for calls');return}
  if(a==='rv'){const p=P(),gm=uGame();if(S.hrs<15||p.v||!p.of||p.cm!=null||!gm||gm.h!==S.u||S.pool.filter(x=>x.vs).length>=2)return;S.hrs-=15;p.v=1;p.vs=1;save();render();toast(`Visit booked for the ${tn(oth(gm,S.u))} game. Win it to wow him.`);return}
  if(a==='rsc'){const p=P();if(S.hrs<10||p.sc)return;S.hrs-=10;p.sc=1;save();render();toast(p.dv===2?'Scouting report: he is a gem!':p.dv===0?'Scouting report: bust risk.':'Scouting report is in.');return}
  if(a==='rpi'){const [id,k]=v.split(':');const p=S.pool.find(x=>x.i==id);if(!p||S.hrs<10||p.pw===S.wkey||p.cm!=null)return;S.hrs-=10;p.pw=S.wkey;const m=p.mo[0]===k?30:p.mo[1]===k?18:5,f=.5+sg(k,p)*.2,g=m*f*rMult(p)*rf(.85,1.15);p.ui+=g;save();render();toast(m>=18?`That pitch hit home. Interest up ${Math.round(g/th(p)*100)}%`:`He shrugged. Interest up ${Math.round(g/th(p)*100)}%`);return}
  if(a==='ev'){const r=resolveEvent(+v);save();render();if(r)toast(r.replace(/&#39;/g,"'").replace(/&amp;/g,'&'));return}
  if(a==='up'){const c=upCost(v),l=upLvl(v);if(S.pts<c||l>=UPG[v].max)return;S.pts-=c;if(v==='fac')T(S.u).fac++;else{S.up[v]++;if(v==='rec')S.hrs+=6}save();render();toast(`${UPG[v].n} upgraded`);return}
  if(a==='ro'){const p=P();if(p.of||offersOut()>=maxOffers())return;p.of=1;p.ui+=5*rMult(p);save();render();toast('Scholarship offered');return}
  if(a==='next'){S.off.step++;UI.anim=1;save();render();document.getElementById('main').scrollTop=0;return}
  if(a==='job'){takeJob(+v);nextYear();UI.tab='home';UI.anim=1;save();render();toast(`Welcome to ${T(S.u).n}`);return}
  if(a==='stay'){nextYear();UI.tab='home';UI.anim=1;save();render();return}
  if(a==='saveTeam'){const t=T(UI.edit??S.u),g=id=>document.getElementById(id).value.trim();t.n=g('en')||t.n;t.m='';t.ab=(g('eab')||t.ab).toUpperCase().slice(0,4);const c1=g('ec1'),c2=g('ec2');if(/^#[0-9a-f]{6}$/i.test(c1))t.c1=c1;if(/^#[0-9a-f]{6}$/i.test(c2))t.c2=c2;save();render();toast('School saved');return}
  if(a==='copy'){const code=btoa(unescape(encodeURIComponent(JSON.stringify(S))));const ta=document.getElementById('code');try{navigator.clipboard.writeText(code).then(()=>toast('Save code copied'),()=>{ta.value=code;ta.select();toast('Select all and copy the code below')})}catch(e){ta.value=code;toast('Copy the code below')}return}
  if(a==='load'){try{const s=JSON.parse(decodeURIComponent(escape(atob(document.getElementById('code').value.trim()))));if(okSave(s)&&s.T.length>=40){S=upgradeSave(s);UI.tab='home';save();render();toast('Save loaded')}else throw 0}catch(e){toast("That code didn't work")}return}
  if(a==='reset'){if(!UI.reset){UI.reset=1;render();return}S=null;UI.reset=0;UI.sel=null;try{localStorage.removeItem(KEY)}catch(e){}if(DB)DB.collection('data/users/'+UID).doc('dynasty').delete().catch(()=>{});render();return}
}

