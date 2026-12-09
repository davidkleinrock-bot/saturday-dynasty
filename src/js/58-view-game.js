function fieldX(g){const u=S.u,yfl=g.pos===u?100-g.ytg:g.ytg;return 80+8.4*yfl}
function fieldSVG(g){const u=S.u,op=oth(g,u),x=fieldX(g),dir=g.pos===u?1:-1,fd=cl(x+dir*8.4*g.dist,80,920),H=210;let L='';
  for(let i=1;i<20;i++){const xx=80+i*42;L+=`<line x1="${xx}" y1="0" x2="${xx}" y2="${H}" stroke="#fff" stroke-opacity="${i%2?.22:.75}" stroke-width="${i%2?1.5:3}"/>`;if(i%2===0){const n=i<=10?i*5:100-i*5;L+=`<text x="${xx}" y="42" fill="#fff" fill-opacity=".8" font-size="28" font-weight="800" text-anchor="middle" font-family="Saira Condensed,sans-serif">${n}</text><text x="${xx}" y="${H-22}" fill="#fff" fill-opacity=".8" font-size="28" font-weight="800" text-anchor="middle" font-family="Saira Condensed,sans-serif" transform="rotate(180 ${xx} ${H-31})">${n}</text>`}}
  for(let i=1;i<100;i++){if(i%5===0)continue;const xx=80+i*8.4;L+=`<line x1="${xx}" y1="84" x2="${xx}" y2="92" stroke="#fff" stroke-opacity=".45"/><line x1="${xx}" y1="118" x2="${xx}" y2="126" stroke="#fff" stroke-opacity=".45"/>`}
  const ez=(id,x0)=>{const t=T(id);return `<rect x="${x0}" y="0" width="80" height="${H}" fill="${esc(t.c1)}"/><rect x="${x0}" y="0" width="80" height="${H}" fill="url(#ezs)"/><text x="${x0+40}" y="${H/2}" transform="rotate(${x0?90:-90} ${x0+40} ${H/2})" text-anchor="middle" dominant-baseline="central" font-size="40" font-weight="800" letter-spacing="4" font-family="Saira Condensed,sans-serif" fill="${txtOn(t.c1)}">${esc(t.ab)}</text>`};
  const ox=UI.prevX==null?x:UI.prevX,mt=T(u);
  return `<svg class="fld" viewBox="0 0 1000 ${H}" preserveAspectRatio="xMidYMid meet" aria-label="Field, ball at ${esc(spot(g))}"><defs><pattern id="mow" width="84" height="${H}" patternUnits="userSpaceOnUse"><rect width="42" height="${H}" fill="#2f8a4a"/><rect x="42" width="42" height="${H}" fill="#287c41"/></pattern><pattern id="ezs" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="7" height="14" fill="#000" fill-opacity=".12"/></pattern><linearGradient id="lit" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".12"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></linearGradient></defs>
  <rect x="80" y="0" width="840" height="${H}" fill="url(#mow)"/>${ez(u,0)}${ez(op,920)}
  <g opacity=".22"><circle cx="500" cy="${H/2}" r="44" fill="${esc(mt.c1)}" stroke="#fff" stroke-width="3"/><text x="500" y="${H/2}" text-anchor="middle" dominant-baseline="central" font-size="34" font-weight="800" font-family="Saira Condensed,sans-serif" fill="#fff">${esc(mt.ab)}</text></g>${L}
  ${g.over?'':`<rect x="${Math.min(x,fd)}" y="0" width="${Math.abs(fd-x)}" height="${H}" fill="#ffe14a" fill-opacity=".1"/><line x1="${fd}" y1="0" x2="${fd}" y2="${H}" stroke="#ffe14a" stroke-width="5"/>`}
  <g class="ball" id="ball" style="transform:translate(${ox}px,0)"><line x1="0" y1="0" x2="0" y2="${H}" stroke="#4ea3ff" stroke-width="5"/><ellipse cx="${-dir*3}" cy="${H/2+2}" rx="18" ry="10" fill="#000" fill-opacity=".3"/><ellipse cx="${-dir*3}" cy="${H/2-2}" rx="17" ry="10" fill="#8a5527" stroke="#3b220f" stroke-width="2"/><path d="M${-dir*3-7} ${H/2-2}h14M${-dir*3-3} ${H/2-5}v6M${-dir*3+1} ${H/2-5}v6M${-dir*3+5} ${H/2-5}v6" stroke="#fff" stroke-width="1.6"/></g>
  <rect width="1000" height="${H}" fill="url(#lit)" pointer-events="none"/></svg>`}
function animBall(){const g=S.live;const x=fieldX(g);const b=document.getElementById('ball');if(b&&UI.prevX!=null&&UI.prevX!==x){requestAnimationFrame(()=>requestAnimationFrame(()=>{b.style.transform=`translate(${x}px,0)`}))}UI.prevX=x}
function playFlash(g,pre){const u=S.u,nw=[];for(const l of g.log){if(l===pre.top)break;nw.push(l)}const tx=nw.map(l=>l.tx).join(' '),mine=pre.pos===u,o=oth(g,u),du=g.s[u]-pre.s[u],dop=g.s[o]-pre.s[o],sc=du>dop?u:o,dfn=mine?o:u;let f=null;
  const W=(t,id,c,sub)=>({t,big:1,id,c,sub});
  if(/TOUCHDOWN/.test(tx))f=W('Touchdown',sc,sc===u?'good':'bad',T(sc).n);
  else if(/INTERCEPTED|picked off/.test(tx))f=W('Intercepted',dfn,mine?'bad':'good',T(dfn).ab+' ball');
  else if(/fumbles/.test(tx)&&g.pos!==pre.pos)f=W('Fumble',dfn,mine?'bad':'good',T(dfn).ab+' recover');
  else if(/field goal is GOOD/.test(tx))f=W("It's good",sc,sc===u?'good':'bad','Field goal · 3 points');
  else if(/Safety/.test(tx))f=W('Safety',sc,sc===u?'good':'bad','2 points');
  else if(/Turnover on downs/.test(tx))f=W('Stopped',dfn,mine?'bad':'good','Turnover on downs');
  else if(/field goal is no good/.test(tx))f={t:'No good',c:mine?'bad':'good'};
  else if(/sacked/.test(tx))f={t:'Sack',c:mine?'bad':'good'};
  else if(/breaks free|wide open|goes deep\.\.\. caught/.test(tx))f={t:'Big play',c:mine?'good':'bad',shake:1};
  else if(/punt/i.test(tx)&&g.pos!==pre.pos)f={t:'Punt',c:''};
  else if(/incomplete/i.test(tx))f={t:'Incomplete',c:mine?'bad':'good'};
  else if(g.pos===pre.pos&&g.down===1&&!du&&!dop&&!g.over&&nw.length===1)f={t:'First down',c:mine?'good':'bad'};
  UI.flash=f;UI.pop=du>0?u:dop>0?o:null;UI.gain=g.pos===pre.pos&&!du&&!dop&&!g.over?(pre.ytg-g.ytg)*(mine?1:-1):null;UI.tickN=Math.max(1,Math.min(nw.length,3))}
function gameView(){const g=S.live,u=S.u,uo=g.pos===u,pt=T(g.pos);
  const tb=(id,hm)=>{const t=T(id);return `<div class="sbt ${hm?'hm':''} ${g.pos===id&&!g.over?'has':''}" style="background:${esc(t.c1)};color:${txtOn(t.c1)}">${badge(id,30)}<div><div class="ab">${esc(t.ab)}</div><div class="rk2">${S.rk[id]<=25?'#'+S.rk[id]:''}${g.pos===id&&!g.over?' <span class="fb" title="Has the ball"></span>':''}</div></div></div>`};
  const scr=id=>`<div class="scr ${UI.pop===id?'pop':''}">${g.s[id]}</div>`;
  const dn=['1st','2nd','3rd','4th'][g.down-1]||'4th',ds=g.ytg<=g.dist?'Goal':g.dist,F=UI.flash;
  const strip=g.over?`<div class="dd"><div class="dn"><span>Final</span></div><div class="sp">${esc(g.lab||'')}</div></div>`:`<div class="dd" style="--pc:${esc(vis(pt))}"><div class="dn"><span>${dn} &amp; ${ds}</span></div><div class="sp">${uo?'Your ball':esc(pt.ab)+' ball'} · ${esc(spot(g))}</div></div>`;
  const xs=F&&!F.big?`<div class="xs ${F.c}"><b>${F.t}</b>${UI.gain!=null&&UI.gain!==0&&F.t!=='Incomplete'&&F.t!=='Punt'?`<span>${UI.gain>0?'+':''}${UI.gain} yds</span>`:''}</div>`:'';
  const wipe=F&&F.big?`<div class="wipe ${F.c}" style="--w:${esc(T(F.id).c1)};--wt:${txtOn(T(F.id).c1)};--w2:${esc(T(F.id).c2)}"><div class="wi"><b>${F.t}</b><span>${esc(F.sub||'')}</span></div></div>`:'';
  let body='';
  if(g.over){const w=g.s[u]>g.s[oth(g,u)],A=T(g.a),H=T(g.h),bx=g.bx;const st=Object.entries(g.ps).map(([id,s])=>({p:S.ros.find(x=>x.i==id),s})).filter(x=>x.p);
    const imp=s=>(s.py||0)/22+(s.pt||0)*5-(s.pi||0)*4+(s.ry||0)/9+(s.rt||0)*6+(s.cy||0)/9+(s.ct||0)*6+(s.sk||0)*5+(s.di||0)*7+(s.ff||0)*5;
    const pog=st.sort((a,b)=>imp(b.s)-imp(a.s))[0];
    const top=k=>st.filter(x=>x.s[k]).sort((a,b)=>b.s[k]-a.s[k])[0];const qb=top('py'),rb=top('ry'),wr=top('cy'),dfn=top('sk')||top('di');
    const line=x=>x.s.pa?`${x.s.pc||0}/${x.s.pa}, ${x.s.py||0} yds, ${x.s.pt||0} TD${x.s.pi?', '+x.s.pi+' INT':''}`:x.s.ra&&(x.s.ry||0)>=(x.s.cy||0)?`${x.s.ra} car, ${x.s.ry||0} yds, ${x.s.rt||0} TD`:x.s.rc?`${x.s.rc} rec, ${x.s.cy||0} yds, ${x.s.ct||0} TD`:`${x.s.sk||0} sacks, ${x.s.di||0} INT`;
    const row=(l,a,h,low)=>{const m=Math.max(a,h,1),la=low?a<h:a>h,lh=low?h<a:h>a;return `<div class="tsr"><b class="${la?'lead':''}">${a}</b><div class="bar rev"><i style="width:${(a/m*100).toFixed(0)}%;background:${vis(A)}"></i></div><span class="l">${l}</span><div class="bar"><i style="width:${(h/m*100).toFixed(0)}%;background:${vis(H)}"></i></div><b class="${lh?'lead':''}">${h}</b></div>`};
    const pg=(x,l)=>x?`<div class="pog"><span class="ob" style="--o:${tier(x.p.o)}">${x.p.o}</span><div class="grow"><div class="t">${esc(x.p.f+' '+x.p.l)} <span class="mu" style="font-size:13px">${x.p.p}</span></div><div class="mu sm">${l}</div></div></div>`:'';
    const fs=id=>`<div class="fs ${g.s[id]>g.s[oth(g,id)]?'win':''}">${badge(id,54)}<b>${g.s[id]}</b><span>${esc(T(id).ab)}</span></div>`;
    body=`<div class="fin ${w?'W':'L'}"><div class="lab">${esc(g.lab||'')}</div><div class="fsc">${fs(g.a)}<div class="fmid"><div class="big">${w?'Win':'Loss'}</div><div class="lab">Final${g.ot?' · OT':''}</div></div>${fs(g.h)}</div></div>
    ${pog?`<div class="card pogc"><div class="lab Gd">Player of the game</div><div class="pgh"><span class="ob big" style="--o:${tier(pog.p.o)}">${pog.p.o}</span><div class="grow"><div class="pnm">${esc(pog.p.f+' '+pog.p.l)}</div><div class="mu sm">${pog.p.p} · ${YR[Math.min(4,pog.p.y)]}</div></div></div><div class="pgl">${line(pog)}</div></div>`:''}
    <div class="card"><div class="tsh lab"><span>${esc(A.ab)}</span><span>Team stats</span><span>${esc(H.ab)}</span></div>${row('Total yds',bx[g.a].py+bx[g.a].ry,bx[g.h].py+bx[g.h].ry)}${row('Pass yds',bx[g.a].py,bx[g.h].py)}${row('Rush yds',bx[g.a].ry,bx[g.h].ry)}${row('Turnovers',bx[g.a].to,bx[g.h].to,1)}</div>
    ${qb||rb||wr||dfn?`<details class="pbp" data-k="lead" ${(UI.dk||{}).lead?'open':''}><summary>Your leaders</summary><div style="padding:0 14px 6px">${pg(qb,qb?line(qb):'')}${rb&&rb!==qb?pg(rb,`${rb.s.ra} car, ${rb.s.ry} yds, ${rb.s.rt||0} TD`):''}${wr?pg(wr,`${wr.s.rc} rec, ${wr.s.cy} yds, ${wr.s.ct||0} TD`):''}${dfn?pg(dfn,`${dfn.s.sk||0} sacks, ${dfn.s.di||0} INT`):''}</div></details>`:''}
    <button class="btn pri go" style="margin-top:12px" data-a="done">Continue ${ico('chev',20)}</button>`}
  else{const n=UI.tickN||1,lines=g.log.slice(0,n).reverse().map(l=>l.tx).join(' '),gn=UI.gain;
    const tick=`<div class="tick">${gn!=null?`<div class="gain ${gn>0?'up':gn<0?'dn':''}">${gn>0?'+':''}${gn}</div>`:`<div class="gain">${ico('bolt',18)}</div>`}<p>${lines}</p></div>`;
    const c4=g.down===4&&uo,fgd=g.ytg+17,sg2=uo?sugOff(g):sugDef(g),OK={ri:'#5be38f',ro:'#5be38f',ps:'#6cc6ff',pd:'#6cc6ff',pa:'#c58bff'},DK={rs:'#ff9f5a',bl:'#c3d0c9',bz:'#ff6b6b',cv:'#6cc6ff'},TY={ri:'Run',ro:'Run',ps:'Pass',pd:'Pass',pa:'Play action',punt:'Kick',fg:'Kick',rs:'Vs run',bl:'Balanced',bz:'Pressure',cv:'Coverage'};
    const card=(a,k,nm,h,col,st)=>`<button class="call ${st?'st':''} ${k===sg2?'sg':''}" style="--k:${col}" data-a="${a}" data-v="${k}"><span class="ty">${TY[k]}</span>${k===sg2?'<span class="cl">Coach likes</span>':''}${pdiag(k)}<b>${nm}</b><span class="h">${h}</span></button>`;
    const sp=c4?card('oc','punt','Punt','Flip the field','#ffc940',1)+(fgd<=60?card('oc','fg','Field goal',fgd+' yards','#ffc940',1):''):'';
    const calls=uo?sp+Object.entries(PL).map(([k,p])=>card('oc',k,p.n,p.h,OK[k])).join(''):Object.entries(DC).map(([k,p])=>card('dc',k,p.n,p.h,DK[k])).join('');
    body=`${tick}${slot('game.mid',g)}<div class="pbh"><span class="lab">${uo?'Offense · call a play':'Defense · call a front'}</span><span class="lab" style="color:var(--mu)">${g.ot?'OT':'Q'+g.q} · ${dn} &amp; ${ds}</span></div><div class="calls">${calls}</div>
    <div class="tools"><button class="btn" data-a="auto">${ico('head',18)}Coach's pick</button><button class="btn" data-a="drive">${ico('ff',18)}Sim drive</button><button class="btn" data-a="fin">${ico('end',18)}Sim to end</button></div>
    <details class="pbp" data-k="pbp" ${(UI.dk||{}).pbp?'open':''}><summary>Play by play</summary><div class="log">${g.log.slice(0,24).map(l=>`<div><em>${l.q} ${l.t}</em><span>${l.tx}</span></div>`).join('')}</div></details>`}
  const intro=UI.intro&&!g.over?introView(g,recs()):'';
  return `<div class="gm"><div class="bug"><div class="sb">${tb(g.a,false)}${scr(g.a)}<div class="clk">${g.over?'FINAL':g.ot?'OT':clock(g.t)}<small>${g.over?(g.ot?'OT':''):g.ot?'Overtime':'Q'+g.q}</small></div>${scr(g.h)}${tb(g.h,true)}</div>${strip}${xs}</div><div class="fldw ${F&&F.shake?'shake':''}">${fieldSVG(g)}${wipe}</div><div class="gbody">${body}</div>${intro}</div>`}

