/* ---------- Senior Day and milestones in the game-day intro ----------
   The last regular-season home game opens with Senior Day: the seniors walk out one by one with their career lines,
   then a short card, then the usual entrance. Any game's intro also carries a milestone watch (a player within one
   good game of a round number) and this week's gameplan (97e-gameplan.js). Tap anywhere still skips the whole intro
   (94-gameday-ui.js), and "Always skip intros" skips this too. Nothing is saved: it all reads the roster and schedule.
   Hooks: gdIntro is wrapped (the overlay and the lines go into its html); gdIntroMs adds sdMs(g) for the walk-out. */
const SD_STEP=.42,SD_MAX=8;
// Is this the user's last home game of the regular season?
function sdIs(g){try{if(!g||g.quiet||!S||S.ph!=='reg'||g.h!==S.u)return false;const gm=uGame();if(!gm||gm.h!==S.u||gm.a!==g.a||gdNeutral(gm))return false;
  for(let i=S.wk+1;i<S.sch.length;i++)if(S.sch[i].some(x=>x.h===S.u&&!gdNeutral(x)))return false;return sdSeniors().length>0}catch(e){return false}}
const sdSeniors=()=>(S.ros||[]).filter(p=>p.y>=4).sort((a,b)=>b.o-a.o);
const sdCar=(p,k)=>((p.c||{})[k]||0)+((p.s||{})[k]||0);
const sdGp=p=>(p.hist||[]).reduce((s,h)=>s+(h.gp||0),0)+(p.gp||0);
function sdLine(p){const n=k=>sdCar(p,k).toLocaleString(),gp=sdGp(p),G=`${gp} game${gp===1?'':'s'}`;
  switch(p.p){case'QB':return `${n('py')} pass yds · ${n('pt')} TD`;case'RB':return `${n('ry')} rush yds · ${n('rt')} TD`;
    case'WR':case'TE':return `${n('rc')} catches · ${n('cy')} yds · ${n('ct')} TD`;case'DL':case'LB':{const k=sdCar(p,'sk');return k?`${n('sk')} sack${k===1?'':'s'} · ${G}`:G}
    case'CB':case'S':return sdCar(p,'di')?`${n('di')} INT · ${G}`:G;default:return G}}
// wins and losses in the seasons this class has been here (up to four, this one included)
function sdRec(){const rc=recs()[S.u]||{w:0,l:0};let w=rc.w,l=rc.l;for(const h of S.hist||[])if(h.id===S.u&&h.y>=S.yr-3&&h.y<S.yr){w+=h.w;l+=h.l}return{w,l}}
const sdMs=g=>{if(!sdIs(g))return 0;const n=Math.min(SD_MAX,sdSeniors().length);return Math.round((n*SD_STEP+2.6)*1000)};
function sdHtml(g){const L=sdSeniors(),sh=L.slice(0,SD_MAX),t=T(S.u),r=sdRec(),end=sh.length*SD_STEP+.4,out=end+2.2;
  return `<div class="sdy" style="--c1:${esc(t.c1)};--c2:${esc(lum(t.c2)>.12?t.c2:'#ffffff')};--out:${out.toFixed(2)}s"><div class="sd-h"><span class="lab">${esc(t.n)} · last home game</span><b>Senior Day</b></div>
  <div class="sd-l">${sh.map((p,i)=>`<div class="sd-p" style="animation-delay:${(.3+i*SD_STEP).toFixed(2)}s"><span class="sd-n">${p.p}</span><div class="grow"><b>${esc(p.f+' '+p.l)}</b><small>${esc(sdLine(p))}</small></div><i>${p.o}</i></div>`).join('')}</div>
  <div class="sd-c" style="animation-delay:${end.toFixed(2)}s"><b>${L.length} senior${L.length>1?'s':''}</b><span>${L.length>sh.length?`and ${L.length-sh.length} more · `:''}${r.w}-${r.l} in their time here</span><em>One more Saturday at home.</em></div></div>`}
// milestone watch: within about one good game of a round number
const SD_MS=[['py','passing yards',[2000,3000,4000],[5000,7500,10000],230],['ry','rushing yards',[1000,1500,2000],[2500,3000,4000,5000],110],['cy','receiving yards',[1000,1500],[2000,2500,3000,4000],95],
  ['pt','passing TDs',[20,30,40],[50,75,100],2.4],['sk','sacks',[10,15],[20,30],1.4]];
function sdMiles(){const out=[];for(const p of S.ros||[])for(const[k,n,ss,cs,per]of SD_MS){const s=(p.s||{})[k]||0,c=s+((p.c||{})[k]||0);
    for(const[v,mk,car]of[[s,ss,0],[c,cs,1]]){const m=mk.find(x=>x>v);if(m==null||v<m*.5)continue;const gap=m-v;if(gap<=per)out.push({p,gap,f:gap/per,tx:`${esc(p.l)} needs ${gap.toLocaleString()} for ${m.toLocaleString()} ${car?'career ':''}${n}`})}}
  return out.sort((a,b)=>a.f-b.f).slice(0,2)}
const sdIntro0=gdIntro;
gdIntro=function(g,rc){let h=sdIntro0(g,rc);try{if(!S||!hasU(g))return h;const ex=[];
    if(g.gp&&typeof GP!=='undefined'&&GP[g.gp.k])ex.push(`<span class="sd-gp">${gdIco('stat',14)} Gameplan: ${esc(GP[g.gp.k].n(g.gp))}</span>`);
    for(const m of sdMiles())ex.push(`<span class="sd-ms">${gdIco('flame',14)} ${m.tx}</span>`);
    if(ex.length)h=h.replace('<div class="ichips">',`<div class="sd-x">${ex.join('')}</div><div class="ichips">`);
    if(sdIs(g))h=h.replace(/^(<div class="intro[^>]*>)/,`$1${sdHtml(g)}`)}catch(e){}return h};
const SDCSS=`.sdy{position:absolute;inset:0;z-index:40;display:flex;flex-direction:column;justify-content:center;gap:10px;padding:calc(env(safe-area-inset-top,0px) + 18px) 14px calc(env(safe-area-inset-bottom,0px) + 18px);
background:radial-gradient(90% 60% at 50% 20%,color-mix(in srgb,var(--c1) 55%,#000),#040706 85%);animation:sdOut .5s var(--out) both;pointer-events:none}
.sd-h{text-align:center}.sd-h .lab{color:var(--c2)}.sd-h b{display:block;font:800 46px/1 var(--d);text-transform:uppercase;letter-spacing:.02em;color:#fff;text-shadow:0 4px 18px rgba(0,0,0,.5);animation:sdIn .5s both}
.sd-l{display:flex;flex-direction:column;gap:6px}.sd-p{display:flex;align-items:center;gap:10px;padding:8px 12px;border-radius:12px;background:rgba(0,0,0,.42);border-left:4px solid var(--c2);animation:sdWalk .5s var(--ease) both}
.sd-n{flex:none;width:34px;font:800 15px/1 var(--d);color:var(--gold)}.sd-p b{display:block;font:800 19px/1.05 var(--d);text-transform:uppercase;color:#fff}.sd-p small{display:block;color:#c9d6cf;font-size:12.5px}
.sd-p .grow{flex:1;min-width:0}.sd-p i{font:800 22px/1 var(--d);font-style:normal;color:#fff}
.sd-c{margin-top:6px;padding:12px 14px;border-radius:16px;text-align:center;background:linear-gradient(135deg,var(--c1),color-mix(in srgb,var(--c1) 40%,#000));border:1px solid var(--c2);animation:sdIn .5s both}
.sd-c b{display:block;font:800 26px/1 var(--d);text-transform:uppercase;color:#fff}.sd-c span{display:block;margin-top:4px;font-weight:600;color:#eef3f0}.sd-c em{display:block;margin-top:4px;font:700 14px/1 var(--d);text-transform:uppercase;letter-spacing:.08em;color:var(--gold);font-style:normal}
.sd-x{display:flex;flex-direction:column;align-items:center;gap:4px}.sd-x span{display:inline-flex;align-items:center;gap:6px;font:700 13px/1.2 var(--d);text-transform:uppercase;letter-spacing:.04em;color:#e6ece8;text-align:center}.sd-x svg{color:var(--gold);flex:none}
@keyframes sdWalk{from{opacity:0;transform:translateX(-40px)}to{opacity:1;transform:none}}@keyframes sdIn{from{opacity:0;transform:scale(.94)}to{opacity:1;transform:none}}@keyframes sdOut{to{opacity:0;visibility:hidden}}
@media (prefers-reduced-motion:reduce){.sd-p,.sd-c,.sd-h b{animation-duration:.01s}}`;
if(typeof document!=='undefined'&&document.head&&document.createElement){const st=document.createElement('style');st.textContent=SDCSS;document.head.appendChild(st)}
