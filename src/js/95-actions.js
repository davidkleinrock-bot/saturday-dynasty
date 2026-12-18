/* ---------- actions ---------- */
function act(a,v){
  if(bkAct(a,v))return; // backups before risky actions, and the Backups screen (84-backups.js)
  if(slAct(a,v))return; // Dynasty menu and League layer (90b-layers.js)
  if(mnAct(a,v))return; // sections, section homes and sub pages (90c-menus.js)
  if(progAct(a,v))return;
  if(a==='pick'){UI.sel=+v;const nm=document.getElementById('cname');const keep=nm?nm.value:'';render();const n2=document.getElementById('cname');if(n2)n2.value=keep;const cu=document.getElementById('custom');if(cu&&cu.scrollIntoView)cu.scrollIntoView({behavior:'smooth',block:'nearest'});return}
  if(a==='scf'){UI.scf=+v;render();return}
  if(a==='start'){const gv=id=>((document.getElementById(id)||{}).value||'').trim();const c1=gv('sc1'),c2=gv('sc2');newDynasty(gv('cname')||'Coach',UI.sel,{n:gv('sn'),m:gv('sm'),ab:gv('sab'),c1:/^#[0-9a-f]{6}$/i.test(c1)?c1:'',c2:/^#[0-9a-f]{6}$/i.test(c2)?c2:''});UI.tab='home';UI.anim=1;save();render();return}
  if(!S)return;
  if(sfxAct(a,v))return; // sound and haptics toggles; every other tap just lets the sound follow the game (98-sfx.js)
  if(g3Busy()){g3Skip();return} // a tap during a 3D play skips to its result (98-g3-1-core.js)
  if(g3Act(a,v))return;
  if(flAct(a,v))return; // recap swipe/back (97-feel.js)
  if(saAct(a,v))return; // hub "Sim to…" (96b-simahead.js)
  if(typeof clAct==='function'&&clAct(a,v))return; // clutch drives: take the call (97e-clutch.js)
  if(typeof glAct==='function'&&glAct(a,v))return; // trophy room, boosters (92c-gl-views.js)
  if(typeof gpAct==='function'&&gpAct(a,v))return; // weekly gameplan pick (97e-gameplan.js)
  if(typeof drAct==='function'&&drAct(a,v))return; // pro draft night (97g-draft.js)
  if(lkAct(a,v))return; // late-game kit, halftime adjustment (97d-latekit.js)
  if(mmAct(a,v))return; // Big Moments, sim to quarter / half (97b-moments.js)
  if(gdAct(a,v))return;
  if(typeof awAct==='function'&&awAct(a,v))return; // awards, bracket reveal (96-awards-views.js) // game day: tempo, weekly show, options (94-gameday-ui.js)
  if(stfAct(a,v))return; // coordinators: hire, chair toggle (16-staff.js)
  if(celAct(a,v))return; // celebrations: one tap clears the field (97d-celebrate.js)
  if(typeof pdAct==='function'&&pdAct(a,v))return; // development plans, camp battles, portal window, job offers (93c-depth-views.js)
  if(typeof ccAct==='function'&&ccAct(a,v))return; // coaching carousel: interest calls, board days (71-carousel.js)
  if(recruitAct(a,v))return; // recruiting actions live in 91-recruit-views.js
  if(typeof rmAct==='function'&&rmAct(a,v))return; // roster control and the schedule builder (93b-manage-views.js)
  if(typeof rosterAct==='function'&&rosterAct(a,v))return;
  if(a==='seg'){UI.seg=v;UI.anim=1;render();return}
  if(a==='go'){UI.tab='league';UI.lseg=v==='t25'?'t25':'conf';UI.rk=v;UI.anim=1;render();return}
  if(a==='rpos'){UI.rpos=v;UI.open=null;render();return}
  if(a==='tab'){UI.tab=v;UI.open=null;UI.sid=null;if(v==='league'&&UI.lseg==='sched')UI.lseg=UI.lsegB||'news';UI.reset=0;UI.edit=null;UI.anim=1;render();const m=document.getElementById('main');if(m)m.scrollTop=0;return}
  if(a==='play'){const gm=uGame();if(!gm)return;const g=newGame(gm.h,gm.a);g.lab=gLabel(gm);S.live=g;htStart(g);UI.prevX=null;UI.anim=1;UI.flash=null;UI.gain=null;UI.tickN=1;UI.intro=1;save();render();if(typeof setTimeout!=='undefined'&&typeof document!=='undefined'&&document.body)setTimeout(()=>{if(UI.intro){UI.intro=0;render()}},gdIntroMs(g));return}
  if(a==='sim'){const gm=uGame();if(!gm)return;const g=newGame(gm.h,gm.a,true);simGame(g);finishUser(g);const r=S.lastRes;save();render();if(r)toast(`${r.won?'Won':'Lost'} ${r.us}-${r.them}`);return}
  if(a==='adv'){completeRound();save();render();return}
  if(a==='simend'){let n=0;while(canSimEnd()&&n++<6)completeRound();UI.anim=1;save();render();return} // finished teams jump to the title game
  if(a==='skip'){UI.intro=0;render();return}
  if(S.live){const g=S.live;UI.intro=0;
    const pre={pos:g.pos,ytg:g.ytg,s:{...g.s},top:g.log[0]};
    if(a==='oc'){play(g,v,autoDef(g))}else if(a==='dc'){play(g,autoOff(g),v)}else if(a==='auto'){play(g,autoOff(g),autoDef(g))}else if(a==='drive'||a==='fin'){g.ns=1;try{a==='drive'?simDrive(g):simGame(g)}finally{delete g.ns}} // g.ns: no 3D emits for snaps nobody sees
    else if(a==='done'){finishUser(g);UI.tab='home';UI.prevX=null;UI.anim=1;save();render();const m=document.getElementById('main');if(m)m.scrollTop=0;return}
    if(['oc','dc','auto','drive'].includes(a))playFlash(g,pre);else{UI.flash=null;UI.gain=null;UI.tickN=1}
    emit('flash',g,a); // record and milestone banners take a free wipe (56-records.js)
    save();if(a!=='drive'&&a!=='fin'&&g3Snap(g,pre,a))return; // the 3D field plays the snap out, then renders
    render();return}
  if(a==='rk'){UI.rk=v;render();return}
  if(a==='poll'){UI.pl=v;render();return}
  if(a==='team'){if(v==='me'||+v===S.u){UI.sid=null;UI.tab='team';UI.rseg='sch'}else{if(UI.tab==='league'&&UI.lseg!=='sched')UI.lsegB=UI.lseg;UI.sid=+v;UI.tab='league';UI.lseg='sched'}UI.anim=1;render();const m=document.getElementById('main');if(m)m.scrollTop=0;return}
  if(a==='pl'){UI.open=UI.open===+v?null:+v;render();return}
  const P=()=>S.pool.find(p=>p.i==v);
  if(a==='rt'){UI.rt=v;render();return}if(a==='rp'){UI.rp=v;render();return}if(a==='rs'){UI.rs=+v;render();return}
  if(a==='ev'){const r=resolveEvent(+v);save();render();if(r)toast(r.replace(/&#39;/g,"'").replace(/&amp;/g,'&'));return}
  if(a==='up'){if(!UPG[v])return;const c=upCost(v),l=upLvl(v);if(l>=UPG[v].max||!spendBudget(v==='str'?'equip':'staff',c))return;if(v==='fac')T(S.u).fac++;else{S.up[v]++;if(v==='rec')S.hrs+=6}save();render();toast(`${UPG[v].n} upgraded`);return}
  if(a==='ro'){const p=P();if(p.of||offersOut()>=maxOffers())return;p.of=1;p.ui+=5*rMult(p);save();render();toast('Scholarship offered');return}
  if(a==='next'){S.off.step++;UI.anim=1;save();render();document.getElementById('main').scrollTop=0;return}
  if(a==='job'){takeJob(+v);nextYear();UI.tab='home';UI.anim=1;save();render();toast(`Welcome to ${T(S.u).n}`);return}
  if(a==='stay'){nextYear();UI.tab='home';UI.anim=1;save();render();return}
  if(a==='saveTeam'){const t=T(UI.edit??S.u),g=id=>document.getElementById(id).value.trim();t.n=g('en')||t.n;t.m='';t.ab=(g('eab')||t.ab).toUpperCase().slice(0,4);const c1=g('ec1'),c2=g('ec2');if(/^#[0-9a-f]{6}$/i.test(c1))t.c1=c1;if(/^#[0-9a-f]{6}$/i.test(c2))t.c2=c2;save();render();toast('School saved');return}
  if(a==='copy'){const code=btoa(unescape(encodeURIComponent(JSON.stringify(S))));const ta=document.getElementById('code');try{navigator.clipboard.writeText(code).then(()=>toast('Save code copied'),()=>{ta.value=code;ta.select();toast('Select all and copy the code below')})}catch(e){ta.value=code;toast('Copy the code below')}return}
  if(a==='load'){try{const s=JSON.parse(decodeURIComponent(escape(atob(document.getElementById('code').value.trim()))));if(okSave(s)&&s.T.length>=40){S=upgradeSave(s);UI.tab='home';save();render();toast('Save loaded')}else throw 0}catch(e){toast("That code didn't work")}return}
  if(a==='reset'){if(!UI.reset){UI.reset=1;render();return}slDelete(S.sid);UI.reset=0;UI.sel=null;UI.menu=slIx().L.length?1:0;render();return} // erase only this dynasty; the others stay in the menu (83-slots.js)
}

