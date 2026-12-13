/* ---------- celebrations: field storm, trophy hoist, title confetti (backlog #13) ----------
   Three moments after a win in the user's game, all drawn in CSS so the flat field and the 3D view share them:
     storm  fans flood the turf. Only after a HOME win (never a neutral site) over a top-10 team that was
            ranked above the user at kickoff (an upset). celCalc is the one place that decides it.
     hoist  the rivalry trophy, with its original name and the series record, after any rivalry win.
     title  bowl, conference and national titles: a champions banner, confetti and the team celebrating.
            This builds on the .champ trophy card of the final screen (94-gameday-ui.js) and takes its place.
   Where they show: the final screen of a played game (a card above the score plus an overlay on the field),
   one card in the weekly show (so simmed games get them too), and a line on the hub's result card.
   Nothing here adds a tap: Continue works at once, and one tap on a celebration clears it (celskip).
   State: none in the save beyond S.lastRes.cel, an optional note on the last-result object that finishUser
   already replaces every game (read with ?., absent in old saves). No random numbers are used: the crowd is
   laid out from a small hash, so the game's own random stream and seeded tests are untouched. */
const CEL_CUP='<path d="M14 6h20v10a10 10 0 0 1-20 0Z" fill="currentColor"/><path d="M14 9H7c0 7 3 10 8 11M34 9h7c0 7-3 10-8 11" fill="none" stroke="currentColor" stroke-width="3"/><path d="M21 26h6v7h-6zM15 33h18l2 8H13Z" fill="currentColor"/>';
const celCup=sz=>`<svg class="cel-cup" viewBox="0 0 48 48" width="${sz}" height="${sz}" aria-hidden="true">${CEL_CUP}</svg>`;
// What a finished user game earns. gm = the schedule game, won = did the user win, lab = its label (gLabel).
// Call it before the round completes: rankings and the rivalry series are still the ones from kickoff.
function celCalc(gm,won,lab){if(!S||!gm||!won)return null;const u=S.u,op=oth(gm,u),o={};
  const ru=S.rk[u]||99,ro=S.rk[op]||99;
  if(gm.h===u&&!isNeu(gm)&&ro<=10&&ru>ro)o.storm={rk:ro};
  if(gm.rv||T(u).riv===op){const r=rivalryRec(u,op),add=gm.rvr?0:1,s=rvStreak(r);let me=add,them=0;
    if(r){me+=u===r.a?r.wa:r.wb;them=u===r.a?r.wb:r.wa}
    o.hoist={tr:T(u).tr||'rivalry trophy',me,them,stk:gm.rvr?(s.id===u?s.n:1):(s.id===u?s.n+1:1),kept:gm.rvr?1:(!r||!r.m.length||rvHolder(r)===u?1:0)}}
  const tro=gdTrophy({over:1,lab});if(tro)o.title={t:tro,nat:S.ph==='p4'||S.ph==='po3'?1:0};
  if(!o.storm&&!o.hoist&&!o.title)return null;o.op=op;return o}
on('userGameDone',(gm,g,won)=>{if(!S.lastRes)return;const c=celCalc(gm,won,S.lastRes.lab);if(c)S.lastRes.cel=c});
// The live final screen: worked out once per game and kept in UI (never saved).
function celLive(g){if(!g||!g.over||!S)return null;if(UI.cel&&UI.cel.g===g)return UI.cel;
  let c=null;try{const gm=uGame();if(gm&&hasU(gm))c=celCalc(gm,g.s[S.u]>g.s[oth(g,S.u)],g.lab||gLabel(gm))}catch(e){}
  UI.cel={g,c,t0:Date.now(),off:0};if(c)celRoar();return UI.cel}
const celG3=g=>{const L=celLive(g);return !!(L&&L.c)}; // the 3D final drops its confetti for these too (98-g3-4-plays.js)
// A late second roar for the party, if the crowd bed is playing (98-sfx.js). Inert without sound.
function celRoar(){try{if(typeof sfxRoar!=='function'||!SFX.ac||!SFX.bed||!sfxOn())return;sfxT(()=>{if(S&&S.live&&S.live.over)sfxRoar(.26,4)},1800)}catch(e){}}
const celHash=n=>{let a=(n*2654435761)>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}};
// n fans, each rushing from the nearer stand to his own spot. H = the layer's height in px (for the run-in).
function celCrowd(n,H,seed){const r=celHash(seed||7);let h='';
  for(let i=0;i<n;i++){const x=3+r()*94,y=6+r()*86,top=y<50,fy=Math.round((top?-(y/100*H+14):((100-y)/100*H+14)));
    h+=`<i class="${'abc'[i%3]}" style="--x:${x.toFixed(1)}%;--y:${y.toFixed(1)}%;--fy:${fy}px;--dl:${(r()*1.5).toFixed(2)}s"></i>`}
  return `<div class="cel-cr" aria-hidden="true">${h}</div>`}
const celConf=n=>`<div class="cft" aria-hidden="true">${'<i></i>'.repeat(n||18)}</div>`;
// A little player in school colours. pose: v = both arms up, lift = holding the trophy overhead, jump = fist pump.
function celFig(pose,c1,c2){const A={v:'M14 22 6 7M26 22 34 7',lift:'M14 22 12 5M26 22 28 5',jump:'M14 22 8 31M26 22 35 6'}[pose]||'M14 22 6 7M26 22 34 7',L=pose==='jump'?'M17 37 11 47M23 37 30 45':'M17 37 14 53M23 37 26 53';
  return `<svg class="cel-fig p-${pose}" viewBox="0 0 40 56" width="40" height="56" aria-hidden="true"><path d="${L}" stroke="#eef2ee" stroke-width="5.5" stroke-linecap="round" fill="none"/><path d="${A}" stroke="#fff" stroke-opacity=".7" stroke-width="6.6" stroke-linecap="round" fill="none"/><path d="${A}" stroke="${c1}" stroke-width="5" stroke-linecap="round" fill="none"/><rect x="12.5" y="18" width="15" height="20" rx="4.5" fill="${c1}" stroke="#fff" stroke-opacity=".7" stroke-width="1"/><path d="M15 26h10" stroke="${c2}" stroke-width="3" stroke-linecap="round"/><circle cx="20" cy="10.5" r="7.5" fill="${c1}" stroke="#fff" stroke-opacity=".7" stroke-width="1"/><path d="M20 3v15" stroke="${c2}" stroke-width="2.2"/></svg>`}
function celScene(c,t){const c1=esc(t.c1),c2=esc(lum(t.c2)>.12?t.c2:'#ffffff'),cup=c.title||c.hoist;
  return `<div class="cel-sc">${c.storm?celCrowd(60,124,t.id+3):''}<div class="cel-team">${celFig('v',c1,c2)}<span class="cel-mid">${cup?celCup(34):''}${celFig(cup?'lift':'v',c1,c2)}</span>${celFig('jump',c1,c2)}</div>${c.title?`<div class="cel-bnr"><b>${c.title.nat?'National champions':'Champions'}</b></div>`:''}${c.title||c.hoist?celConf(c.title?18:9):''}</div>`}
const celHoistLine=h=>`Series ${h.me}-${h.them} · ${h.stk>1?h.stk+' in a row':h.kept?'the streak starts':'the streak is over'}`;
// Headline, kicker and line for a celebration, strongest first.
function celText(c){const u=S.u,op=c.op,o=[];
  if(c.title)o.push({k:'title',lab:c.title.nat?'National title':'Trophy game',h:esc(c.title.t),s:`${tn(u)} lift the trophy`});
  if(c.storm)o.push({k:'storm',lab:'Upset at home',h:'Field storm',s:`Fans flood the turf as ${tn(u)} take down No. ${c.storm.rk} ${tn(op)}`});
  if(c.hoist)o.push({k:'hoist',lab:'Rivalry trophy',h:esc(c.hoist.tr),s:`${c.hoist.kept?'It stays with':'It comes back to'} ${tn(u)}<br>${celHoistLine(c.hoist)}`});
  return o}
// The card on the final screen. `fallback` is the plain trophy card (used for losses and once a celebration is cleared).
function celCards(g,fallback){const L=celLive(g);if(!L||!L.c)return fallback||'';const c=L.c,t=T(S.u),X=celText(c),a=X[0],off=L.off,old=!off&&Date.now()-L.t0>3200;
  const more=X.slice(1).map(x=>`<div class="cel-more"><span class="lab">${x.lab}</span><b>${x.h}</b><span>${x.s}</span></div>`).join('');
  return `<div role="button" tabindex="0" class="celc k-${a.k} ${c.title?'champ W':''} ${off?'still':''} ${old?'old':''}" data-a="celskip" style="--c1:${esc(t.c1)};--c2:${esc(lum(t.c2)>.12?t.c2:'#ffffff')}" aria-label="${a.h}. Tap to skip the celebration">
    ${off?(c.title?celCup(54):''):celScene(c,t)}<span class="lab cel-k">${a.lab}</span><b class="cel-h">${a.h}</b><span class="cel-s">${a.s}</span>${more}${off?'':'<em class="cel-skip">Tap to skip</em>'}</div>`}
// The overlay on the field itself: the crowd on the turf, confetti in the air. '' once cleared.
function celField(g){const L=celLive(g);if(!L||!L.c||L.off)return '';const c=L.c,t=T(S.u);if(!c.storm&&!c.title&&!c.hoist)return '';
  return `<div role="button" class="cel-f ${Date.now()-L.t0>3200?'old':''}" data-a="celskip" style="--c1:${esc(t.c1)};--c2:${esc(lum(t.c2)>.12?t.c2:'#ffffff')}" aria-label="Skip the celebration">${c.storm?celCrowd(54,92,t.id+11):''}${c.title||c.hoist?celConf(18):''}</div>`}
// Does the last result belong to the round this show is about?
function celOfShow(sh){const L=S&&S.lastRes,c=L&&L.cel;if(!c||!sh||!sh.gs)return null;const u=S.u,ug=sh.gs.find(g=>g.h===u||g.a===u);
  return ug&&oth(ug,u)===L.op&&(ug.h===u?ug.hs:ug.as)===L.us&&(ug.h===u?ug.as:ug.hs)===L.them?c:null}
function celShowStrip(sh){try{const c=celOfShow(sh);if(!c)return '';const t=T(S.u);
  return `<div class="cel-sh" style="--c1:${esc(t.c1)};--c2:${esc(lum(t.c2)>.12?t.c2:'#ffffff')}">${celText(c).map((x,i)=>`<div class="cel-shr k-${x.k}" style="--dl:${(.25+i*.18).toFixed(2)}s">${x.k==='storm'?`<span class="cel-ic">${celCrowd(14,40,t.id+i)}</span>`:`<span class="cel-ic">${celCup(26)}</span>`}<div class="grow"><span class="lab">${x.lab}</span><b>${x.h}</b><span>${x.s}</span></div></div>`).join('')}${c.title?celConf(12):''}</div>`}catch(e){return ''}}
function celRecap(L){const c=L&&L.cel;if(!c)return '';try{return `<div class="cel-rc">${celText(c).map(x=>`<span class="tag y">${x.k==='storm'?'Field storm':x.k==='hoist'?x.h:'Champions'}</span>`).join('')}</div>`}catch(e){return ''}}
function celAct(a,v){if(a!=='celskip')return false;if(UI.cel)UI.cel.off=1;if(typeof render==='function')render();return true}
