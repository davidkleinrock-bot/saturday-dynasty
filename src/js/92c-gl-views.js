/* ---------- Program > Trophy room and Program > Boosters & facilities (gameday-legacy views) ----------
   trophySeg(): shelves from troShelves() (57-trophyroom.js); tap a trophy for its story in a sheet (UI.trs).
   boostSeg(): the booster fund and the five facility lines (37-facilities.js).
   glAct(a,v) handles: trs (open a trophy story), trx (close it), bstup (buy a facility level).
   The story sheet is drawn after render (awAfterRender wrapper) so it sits over the whole screen. */
function troIcon(kind,tier){const c=tier>=3?'#ffd65a':tier===2?'#f0c040':tier===1?'#d9dee2':'#c58b5a',d='#0b130f';
  if(kind==='plaque')return `<svg viewBox="0 0 48 56" width="40" height="46" aria-hidden="true"><rect x="8" y="6" width="32" height="40" rx="4" fill="${c}"/><rect x="13" y="12" width="22" height="20" rx="2" fill="${d}" opacity=".35"/><rect x="14" y="36" width="20" height="4" rx="2" fill="${d}" opacity=".4"/></svg>`;
  if(kind==='rec')return `<svg viewBox="0 0 48 56" width="40" height="46" aria-hidden="true"><circle cx="24" cy="22" r="15" fill="${c}"/><circle cx="24" cy="22" r="9" fill="${d}" opacity=".3"/><path d="M15 34l-5 16 8-4 4 6 3-14M33 34l5 16-8-4-4 6-3-14" fill="${c}" opacity=".85"/></svg>`;
  if(kind==='ind')return `<svg viewBox="0 0 48 56" width="40" height="46" aria-hidden="true"><circle cx="24" cy="12" r="7" fill="${c}"/><path d="M14 30c0-7 4-11 10-11s10 4 10 11v6H14z" fill="${c}"/><rect x="10" y="38" width="28" height="6" rx="2" fill="${c}" opacity=".8"/><rect x="7" y="45" width="34" height="7" rx="2" fill="${c}" opacity=".6"/></svg>`;
  if(kind==='riv')return `<svg viewBox="0 0 48 56" width="40" height="46" aria-hidden="true"><path d="M24 4l6 10h-12z" fill="${c}"/><rect x="21" y="13" width="6" height="22" fill="${c}"/><ellipse cx="24" cy="38" rx="13" ry="5" fill="${c}"/><rect x="9" y="44" width="30" height="8" rx="2" fill="${c}" opacity=".7"/></svg>`;
  const big=kind==='nat';return `<svg viewBox="0 0 48 56" width="${big?46:40}" height="${big?54:46}" aria-hidden="true"><path d="M13 5h22v13a11 11 0 0 1-22 0z" fill="${c}"/><path d="M13 9H6c0 8 3 11 8 12M35 9h7c0 8-3 11-8 12" fill="none" stroke="${c}" stroke-width="3"/><rect x="21" y="29" width="6" height="9" fill="${c}"/><path d="M14 38h20l2 10H12z" fill="${c}"/>${big?`<path d="M24 9l2 4 4 .5-3 3 .8 4.5-3.8-2-3.8 2 .8-4.5-3-3 4-.5z" fill="${d}" opacity=".35"/>`:''}</svg>`}
function trophySeg(){const SH=troShelves(),n=SH.reduce((a,s)=>a+s.items.length,0),c=S.coach;
  const head=`<div class="card tro-hd"><div class="tcase">${[[SH[0].items.length,'Natl titles',1],[SH[1].items.length,'Conf titles'],[SH[2].items.filter(x=>x.kind==='bowl').length,'Bowl wins'],[SH[3].items.filter(x=>x.y==='Held').length,'Trophies held'],[SH[4].items.filter(x=>x.kind==='ind').length,'Awards'],[c.yrs||0,'Seasons']].map(([v,l,y])=>`<div><b class="${y?'Gd':''}">${v}</b><span>${l}</span></div>`).join('')}</div><p class="mu sm" style="margin:8px 0 0">${n?'Tap any piece for its story.':'Win a bowl, a title, your rival or an award and it goes on these shelves.'}</p></div>`;
  return head+SH.map(s=>`<h2>${esc(s.n)}</h2><div class="tro-shelf">${s.items.length?s.items.map(x=>`<button class="tro-it t${x.tier}" data-a="trs" data-v="${esc(x.id)}" aria-label="${esc(String(x.t).replace(/<[^>]*>/g,''))} ${esc(String(x.y))}">${troIcon(x.kind,x.tier)}<b>${x.y||''}</b><span>${x.t}</span></button>`).join(''):`<div class="tro-empty">${esc(s.h)}. Empty for now.</div>`}</div>`).join('')}
function troSheet(){const x=UI.trs&&troItem(UI.trs);if(!x)return '';
  return `<div class="shade tro-shade" data-a="trx"></div><div class="psheet tro-sheet" role="dialog" aria-label="Trophy story"><div class="grab"></div><div class="tro-sh">${troIcon(x.kind,Math.max(2,x.tier))}<div class="grow"><div class="lab">${x.y||''}</div><h2 style="margin:4px 0 2px">${x.t}</h2><div class="mu sm">${x.sub||''}</div></div></div>
  <div class="list">${x.story.map(([l,t])=>`<div class="li"><div class="grow"><div class="s">${esc(l)}</div><div class="t">${t}</div></div></div>`).join('')}</div><button class="btn wide" style="margin-top:12px;min-height:48px" data-a="trx">Close</button></div>`}
function boostSeg(){const B=S.bst||{v:0,lv:{},log:[]},ys=B.ys&&B.ys.y===S.yr?B.ys.n:0,tot=Object.values(B.lv).reduce((a,b)=>a+b,0),fg=gradeNum(S.u,'fac'),a=bstAttend(S.u,null);
  return `<div class="card"><div class="stats3" style="margin:0 0 6px"><div><b class="Gd">${B.v}</b><span>Booster fund</span></div><div><b>${ys}</b><span>Raised in ${S.yr}</span></div><div><b>${gradeLetter(fg)}</b><span>Facilities grade</span></div></div>
  <p class="mu sm" style="margin:0">Boosters give after wins (+4, +3 more over a ranked team, +5 more over your rival), a ranked finish (+10, top 10 +20), a bowl win (+12), the playoff (+15), a conference title (+25) and a national title (+50). Each level also lifts your Facilities grade with recruits.</p></div>
  <div class="fac-l">${FAC.map(f=>{const l=B.lv[f.k]|0,mx=l>=FAC_MAX,cs=facCost(f.k),can=!mx&&B.v>=cs;return `<div class="card fac"><div class="fac-h"><div class="grow"><b>${f.n}</b><span class="mu sm">${f.h}</span></div><span class="tag ${mx?'y':''}">Level ${l}/${FAC_MAX}</span></div>
    <div class="pips">${Array.from({length:FAC_MAX},(_,i)=>`<i class="${i<l?'on':''}"></i>`).join('')}</div>
    <div class="fac-fx"><span><em>Now</em>${l?f.fx(l):'No effect yet'}${f.k==='st'?` · ${a.cap.toLocaleString()} seats`:''}</span>${mx?'':`<span><em>Next</em>${f.fx(l+1)}</span>`}</div>
    <button class="btn ${can?'pri':''} wide" data-a="bstup" data-v="${f.k}" ${can?'':'disabled'}>${mx?'Maxed out':can?'Build level '+(l+1)+' · '+cs:'Level '+(l+1)+' costs '+cs+' ('+(cs-B.v)+' short)'}</button></div>`}).join('')}</div>
  <h2>Booster log</h2>${B.log.length?`<div class="list">${B.log.slice(0,10).map(x=>`<div class="li"><div class="grow"><div class="t">${esc(x.tx)}</div><div class="s">${x.y}</div></div><span class="res ${x.n>=0?'W':'L'}">${x.n>=0?'+':''}${x.n}</span></div>`).join('')}</div>`:'<div class="card empty"><p class="mu" style="margin:0">Win games and the boosters start giving.</p></div>'}
  <p class="mu sm">${tot} of ${FAC.length*FAC_MAX} levels built.</p>`}
function glAct(a,v){if(!S||S.live)return false;
  if(a==='trs'){UI.trs=String(v);render();return true}
  if(a==='trx'){UI.trs=null;render();return true}
  if(a==='bstup'){const f=FAC.find(x=>x.k===v);if(facBuy(v)){save();render();if(typeof toast==='function')toast(`${f.n} upgraded to level ${facLv(v)}`)}return true}
  return false}
const awAfterRenderG=awAfterRender;
awAfterRender=function(app,tab,off){awAfterRenderG(app,tab,off);try{if(!S||S.live||!app||!app.insertAdjacentHTML)return;if(UI.trs&&tab==='legacy'&&UI.pg==='legacy'&&UI.pseg==='trophy')app.insertAdjacentHTML('beforeend',troSheet());else UI.trs=null}catch(e){}};
if(typeof document!=='undefined'&&document.head&&document.createElement){const st=document.createElement('style');st.textContent=`
.tro-shelf{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:8px;padding:10px;border-radius:14px;background:linear-gradient(180deg,rgba(255,255,255,.03),rgba(0,0,0,.25));border:1px solid var(--ln,#243);border-bottom:6px solid #5a4325;box-shadow:inset 0 -10px 18px rgba(0,0,0,.35)}
.tro-it{display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:3px;min-height:108px;padding:8px 4px;border-radius:12px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08);color:inherit;text-align:center}
.tro-it b{font:800 15px/1 var(--d)}.tro-it span{font-size:11px;line-height:1.15;color:var(--mu,#aab);max-height:2.4em;overflow:hidden}
.tro-it.t3{background:radial-gradient(circle at 50% 30%,rgba(255,214,90,.22),rgba(255,255,255,.03) 70%);border-color:rgba(255,214,90,.5)}
.tro-empty{grid-column:1/-1;padding:18px 6px;text-align:center;font-size:13px;color:var(--mu,#aab);border:1px dashed rgba(255,255,255,.15);border-radius:10px}
.tro-sh{display:flex;align-items:center;gap:12px;margin:6px 0 10px}
.fac-l{display:flex;flex-direction:column;gap:10px;margin-top:10px}.fac{display:flex;flex-direction:column;gap:8px}.fac-h{display:flex;align-items:center;gap:8px}.fac-h b{display:block;font:800 18px/1.1 var(--d);text-transform:uppercase}
.fac-fx{display:flex;flex-direction:column;gap:3px;font-size:13px}.fac-fx em{font-style:normal;font:700 11px/1 var(--d);text-transform:uppercase;letter-spacing:.08em;color:var(--mu,#aab);margin-right:6px}
.fac .btn{min-height:46px}`;document.head.appendChild(st)}
