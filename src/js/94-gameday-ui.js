/* ---------- game day presentation (workstream E) ----------
   Hub strip (kickoff, weather, stakes), pre-game entrance, play-call screen, stat sheets and the
   weekly results show. Shared files call in through: gdHubStrip, gdIntro, gdGameView, gdFlash,
   gdAfterRender, gdAct, gdIntroMs. Options live in S.opt.skipIntro / S.opt.skipShow. */
const WXI={sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',moon:'<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z"/>',cloud:'<path d="M7 18h10a4 4 0 0 0 .6-7.95A6 6 0 0 0 6 11.5 3.3 3.3 0 0 0 7 18Z"/>',rain:'<path d="M7 14h10a4 4 0 0 0 .6-7.95A6 6 0 0 0 6 7.5 3.3 3.3 0 0 0 7 14Z"/><path d="M8 17l-1 3M12 17l-1 3M16 17l-1 3"/>',snow:'<path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9M12 3l-2 2M12 3l2 2M12 21l-2-2M12 21l2-2"/>',wind:'<path d="M3 9h11a3 3 0 1 0-3-3M3 14h15a3 3 0 1 1-3 3M3 19h7"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',eye:'<path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="2.6"/>',foot:'<path d="M5 19h14M8 19l1-9 6-5 1 3-4 4 1 7"/>',crowd:'<circle cx="7" cy="9" r="2.4"/><circle cx="17" cy="9" r="2.4"/><circle cx="12" cy="7" r="2.6"/><path d="M3 19c0-3 2-5 4-5M21 19c0-3-2-5-4-5M7.5 20c0-3.5 2-6 4.5-6s4.5 2.5 4.5 6"/>',stat:'<path d="M5 20V11M12 20V5M19 20v-6"/>',flame:'<path d="M12 3c1 4 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 .2 1.6 1 2.4 2 2.6C10.5 8.500 11 5.500 12 3Z"/>',heart:'<path d="M3 12h4l2-5 4 10 2-5h6"/>'};
const gdIco=(k,s)=>`<svg viewBox="0 0 24 24" class="ic" width="${s||18}" height="${s||18}" aria-hidden="true">${WXI[k]||''}</svg>`;
const gdWxKey=(wx,ko)=>wx.now===3?'snow':wx.now?'rain':wx.w>=18?'wind':wx.p>=45?'cloud':ko===2?'moon':'sun';
const gdPrecip=wx=>(wx.t<=34?'Snow ':'Rain ')+wx.p+'%';
const gdNoiseName=cn=>cn>=.8?'Deafening':cn>=.6?'Roaring':cn>=.4?'Loud':'Lively';
const gdOrd=n=>n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th');
const gdRkT=id=>(S.rk[id]||99)<=25?'#'+S.rk[id]+' ':'';
// recruits on campus for this game: workstream C's visitStakes() when present ({vs:[...],gm,m}), else the v1 p.vs flag
const gdVisit=()=>{try{if(typeof visitStakes==='function'){const v=S.rw&&visitStakes();return v&&v.gm?{n:v.vs.length,hi:v.m>1}:{n:0}}}catch(e){}return{n:(S.pool||[]).filter(p=>p.vs).length}};
const gdVisitors=()=>gdVisit().n;

/* ----- hub: kickoff slot, weather report, stakes ----- */
function gdStakes(gm){const u=S.u,op=gm.h===u?gm.a:gm.h,out=[],v=gdVisitors(),ru=S.rk[u]||99,ro=S.rk[op]||99;
  if(S.ph==='ccg')out.push(['y','Title on the line']);else if(gdPostseason())out.push(['y',gm.n||gm.b?'Bowl game':'Win or go home']);
  if(gm.rv)out.push(['y','Rivalry'+(T(gm.h).tr?' · '+esc(T(gm.h).tr):'')]);
  if(ru<=10&&ro<=10)out.push(['y','Top-10 showdown']);else if(ru<=25&&ro<=25)out.push(['y','Ranked matchup']);else if(ro<=25)out.push(['','Upset chance vs #'+ro]);else if(ru<=25&&ro>40)out.push(['','Trap game']);
  if(v)out.push(['g',v+' recruit'+(v>1?'s':'')+' visiting'+(gdVisit().hi?' · high stakes':'')]);
  return out}
function gdHubStrip(gm){try{const m=gdMeta(gm,true),u=S.u,tier=gdTier(gm,m.ko),cn=gdNoise(gm,gm.h,tier,m.ko),wx={...m.wx,now:0},st=gdStakes(gm);
  if(cn>=.6&&gm.h!==u)st.push(['',gdNoiseName(cn)+' road crowd']);
  return `<div class="gdx"><div class="gdk"><div class="gk">${gdIco(m.ko===2?'moon':'sun',20)}<div><b>${KO[m.ko][0]} kickoff</b><span>${KO[m.ko][1]} · ${gm.h===u?'Home':cn>0?'Road':'Neutral'}</span></div></div><div class="gk">${gdIco(gdWxKey(wx,m.ko),20)}<div><b>${wx.t}°F${wx.w>=18?' · Windy':''}</b><span>${gdPrecip(wx)} · ${wx.w} mph wind</span></div></div></div>${st.length||tier===2?`<div class="gds">${tier===2?'<span class="tag epic">Big stage</span>':''}${st.map(([c,t])=>`<span class="tag ${c}">${t}</span>`).join('')}</div>`:''}</div>`}catch(e){return ''}}

/* ----- pre-game entrance ----- */
const gdIntroMs=g=>S.opt&&S.opt.skipIntro?1:[3200,5600,8600][g&&g.tier!=null?g.tier:1];
function gdStadium(H,ko){let lamps='',crowd='';const c1=esc(H.c1),c2=esc(lum(H.c2)>.12?H.c2:'#ffffff');
  for(const[x,y]of[[38,58],[122,34],[268,34],[352,58]]){lamps+=`<g class="twr"><path d="M${x} ${y+16}V190" stroke="#1b2421" stroke-width="5"/><rect x="${x-22}" y="${y-8}" width="44" height="26" rx="4" fill="#161d1b" stroke="#2a3632"/>`;for(let r=0;r<2;r++)for(let c=0;c<4;c++)lamps+=`<circle class="lamp" cx="${x-15+c*10}" cy="${y-1+r*11}" r="3.4" fill="#fffbe0"/>`;lamps+=`<circle class="halo" cx="${x}" cy="${y+5}" r="46" fill="url(#gdHalo)"/></g>`}
  const rr=gdRng(H.id*31+7);for(let row=0;row<7;row++){const y=132+row*9,n=44-row;for(let i=0;i<n;i++){const x=6+i*(378/n)+(row%2)*4,v=rr();crowd+=`<circle cx="${x.toFixed(1)}" cy="${(y+Math.sin(i*.5)*2+row*.6).toFixed(1)}" r="${(2.6+row*.12).toFixed(1)}" fill="${v<.42?c1:v<.6?c2:v<.8?'#c9d2cd':'#56635d'}" ${v>.93?'class="twk"':''}/>`}}
  return `<svg class="stad" viewBox="0 0 390 260" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><radialGradient id="gdHalo"><stop offset="0" stop-color="#fff8d0" stop-opacity=".85"/><stop offset=".35" stop-color="#fff3b0" stop-opacity=".25"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient><linearGradient id="gdTurf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d5a32"/><stop offset="1" stop-color="#2f8a4a"/></linearGradient></defs>
  <path d="M0 118Q195 84 390 118V200H0Z" fill="#0d1412"/><path d="M0 118Q195 84 390 118" fill="none" stroke="${c1}" stroke-width="5"/><path d="M0 124Q195 90 390 124" fill="none" stroke="${c2}" stroke-width="1.5" opacity=".7"/>
  <g class="crowdg">${crowd}</g><path d="M0 196H390V206H0Z" fill="${c1}"/><path d="M0 204H390V260H0Z" fill="url(#gdTurf)"/>
  <path d="M40 204L10 260M120 204L104 260M195 204V260M270 204L286 260M350 204L380 260" stroke="#fff" stroke-opacity=".5" stroke-width="2"/>
  <path d="M160 206V178a35 30 0 0 1 70 0V206Z" fill="#050807" stroke="${c2}" stroke-width="2"/>${lamps}</svg>`}
// intro card name size: the longest word must fit the card; long names wrap to a second line instead of cutting off
const gdNameFit=n=>{const s=String(n||''),w=Math.max(...s.split(/\s+/).map(x=>x.length),1);return Math.max(14,Math.min(22,Math.floor(150/(w*.56)),s.length>18?18:22))};
function gdIntro(g,rc){gdFill(g);const A=T(g.a),H=T(g.h),u=S.u,tier=g.tier??1,ko=g.ko??1,gp=id=>rc[id]?rc[id].w+rc[id].l:0;
  const row=(l,a,h,o)=>{o=o||{};const lo=o.lo,sc=o.sc||(v=>cl((v-40)/58*100,4,100)),la=lo?a<=h:a>=h,lh=lo?h<=a:h>=a,f=o.f||(v=>v);return `<div class="ibr"><b class="${la?'lead':''}">${f(a)}</b><div class="bar rev"><i style="width:${sc(a).toFixed(0)}%;background:${vis(A)}"></i></div><span class="l">${l}</span><div class="bar"><i style="width:${sc(h).toFixed(0)}%;background:${vis(H)}"></i></div><b class="${lh?'lead':''}">${f(h)}</b></div>`};
  const col=(id,c)=>`<div class="icol ${c}" style="background:linear-gradient(${c==='a'?'115deg':'245deg'},${esc(T(id).c1)},color-mix(in srgb,${esc(T(id).c1)} 45%,#000))">${badge(id,tier?84:92)}<div class="in" style="font-size:${gdNameFit(T(id).n)}px">${tn(id)}</div><div class="ir">${(S.rk[id]||99)<=25?'#'+S.rk[id]+' · ':''}${recStr(id,rc)}</div><div class="im">${g.cn>0?(c==='a'?'Visitors':'Home'):'Neutral site'}</div></div>`;
  let tape=row('Overall',ovr(g.a),ovr(g.h))+row('Offense',A.off,H.off)+row('Defense',A.def,H.def);
  if(gp(g.a)&&gp(g.h)){const pp=id=>rc[id].pf/gp(id),pa=id=>rc[id].pa/gp(id),s1=v=>cl(v/50*100,4,100);tape+=row('Points',pp(g.a),pp(g.h),{sc:s1,f:v=>v.toFixed(1)})+row('Allowed',pa(g.a),pa(g.h),{sc:s1,lo:1,f:v=>v.toFixed(1)})}
  const wxk=gdWxKey(g.wx,ko),chips=[`${gdIco(ko===2?'moon':'sun',14)} ${KO[ko][0]} · ${KO[ko][1]}`,`${gdIco(wxk,14)} ${g.wx.t}°F${g.wx.now?' · '+WXN[g.wx.now]:g.wx.w>=18?' · Windy':''}`];
  if(g.cn>0)chips.push(`${gdIco('crowd',14)} ${gdNoiseName(g.cn)} crowd`);const v=gdVisitors();if(v)chips.push(`${v} recruit${v>1?'s':''} watching${gdVisit().hi?' · high stakes':''}`);
  const HS=g.cn>0?H:{id:H.id,c1:'#18283c',c2:'#d9b24a',ab:H.ab},hc=esc(HS.c1),h2=esc(lum(HS.c2)>.12?HS.c2:'#ffffff'),ht=txtOn(HS.c1); // neutral sites wear neither team's colours
  const g3=g3IntroHost(g),scene=g3?g3+(tier===2?`<div class="isc g3-isc"><div class="islate"><span>${ko===2?'Under the lights':ko===1?'Afternoon showdown':'High noon'}</span><b>${tn(g.a)}</b><i>at</i><b>${tn(g.h)}</b><em>${esc((g.lab||'').split(' · ').pop())}</em></div></div>`:''):tier?`<div class="isc"><div class="sky"></div><div class="beams"><i></i><i></i><i></i><i></i></div>${gdStadium(HS,ko)}${g.wx.now?`<div class="wxo ${g.wx.now===3?'snow':'rain'}"></div>`:''}
    ${tier===2?`<div class="smoke"><i></i><i></i><i></i><i></i><i></i><i></i></div><div class="pyro"><i></i><i></i><i></i><i></i><i></i><i></i></div><div class="bnr"><div class="bl"><span>${esc(g.cn>0?H.ab:A.ab)}</span></div><div class="br"><span>${esc(H.ab)}</span></div></div><div class="run">${badge(g.h,150)}</div><div class="islate"><span>${ko===2?'Under the lights':ko===1?'Afternoon showdown':'High noon'}</span><b>${tn(g.a)}</b><i>at</i><b>${tn(g.h)}</b><em>${esc((g.lab||'').split(' · ').pop())}</em></div>`:''}</div>`:'';
  return `<div class="intro t${tier} k${ko} ${g3?'g3-in':''}" data-a="skip" style="--h1:${hc};--h2:${h2};--ht:${ht};--a1:${esc(A.c1)}">${scene}
  <div class="icard"><div class="ilab lab">${tier===2?'<span class="tag epic">Big stage</span> ':''}${esc(g.lab||'')}</div><div class="icols">${col(g.a,'a')}<div class="ivs">VS</div>${col(g.h,'h')}</div>
  ${g.rv??T(g.h).riv===g.a?`<div class="aw-rvl">${esc(rivalryLine(u,oth(g,u)))}</div>`:''}<div class="ichips">${chips.map(c=>`<span>${c}</span>`).join('')}</div><div class="ibars"><div class="lab itt">Tale of the tape</div>${tape}</div></div>
  <div class="ifoot"><div class="iskip lab">Tap anywhere to kick off</div><button class="iopt" data-a="gdopt" data-v="skipIntro">Always skip intros</button></div></div>`}

/* ----- big moments, drive cards, XP ----- */
// In-game XP is shown as it is earned and banked on the game; it is paid out once (one addXP call) when the game is closed.
function gdXP(n,why){if(typeof addXP!=='function'||!S.live)return;const g=S.live;g.xp=(g.xp||0)+n;UI.xpPop=(UI.xpPop?UI.xpPop+' · ':'')+'+'+n+' XP '+why}
function gdFlash(g,pre){const u=S.u,nw=[];for(const l of g.log){if(l===pre.top)break;nw.push(l)}const tx=nw.map(l=>l.tx).join(' '),mine=pre.pos===u,o=oth(g,u),du=g.s[u]-pre.s[u],dop=g.s[o]-pre.s[o],sc=du>dop?u:o,dfn=mine?o:u;let f=null;
  const W=(t,id,c,sub)=>({t,big:1,id,c,sub});
  if(/TOUCHDOWN/.test(tx))f=W('Touchdown',sc,sc===u?'good':'bad',T(sc).n);
  else if(/INTERCEPTED|picked off/.test(tx))f=W('Intercepted',dfn,mine?'bad':'good',T(dfn).ab+' ball');
  else if(/fumbles/.test(tx)&&g.pos!==pre.pos)f=W('Fumble',dfn,mine?'bad':'good',T(dfn).ab+' recover');
  else if(/field goal is GOOD/.test(tx))f=W("It's good",sc,sc===u?'good':'bad','Field goal · 3 points');
  else if(/Safety/.test(tx))f=W('Safety',sc,sc===u?'good':'bad','2 points');
  else if(/Turnover on downs/.test(tx))f=W('Stopped',dfn,mine?'bad':'good','Turnover on downs');
  else if(/field goal is no good/.test(tx))f={t:'No good',c:mine?'bad':'good'};
  else if(/sacked/.test(tx))f={t:'Sack',c:mine?'bad':'good'};
  else if(/False start/.test(tx)&&nw.length===1)f={t:'False start',c:mine?'bad':'good'};
  else if(/breaks free|wide open|goes deep\.\.\. caught/.test(tx))f={t:/before it is set/.test(tx)?'Caught unset':'Big play',c:mine?'good':'bad',shake:1};
  else if(/and convert!/.test(tx))f=W('Two points',sc,sc===u?'good':'bad',T(sc).n+' convert');
  else if(/ONSIDE KICK/.test(tx))f=W('Onside!',g.pos,g.pos===u?'good':'bad',T(g.pos).ab+' recover');
  else if(/stopped short|extra point is no good/.test(tx)&&nw.length===1)f={t:'No good',c:mine?'bad':'good'};
  else if(/Onside kick, recovered/.test(tx))f={t:'Recovered',c:g.pos===u?'good':'bad'};
  else if(/takes a knee/.test(tx))f={t:'Kneel',c:''};
  else if(/spikes it/.test(tx))f={t:'Clock stopped',c:''};
  else if(/punt/i.test(tx)&&g.pos!==pre.pos)f={t:'Punt',c:''};
  else if(/incomplete/i.test(tx))f={t:'Incomplete',c:mine?'bad':'good'};
  else if(g.pos===pre.pos&&g.down===1&&!du&&!dop&&!g.over&&nw.length===1)f={t:'First down',c:mine?'good':'bad'};
  UI.flash=f;UI.pop=du>0?u:dop>0?o:null;UI.gain=g.pos===pre.pos&&!du&&!dop&&!g.over?(pre.ytg-g.ytg)*(mine?1:-1):null;UI.tickN=Math.max(1,Math.min(nw.length,3));
  if(/Halftime\./.test(tx)&&!g.over)UI.half=1;
  UI.drv=(g.drN||0)!==(UI.drN||0)&&g.drv&&g.drv.length?g.drv[g.drv.length-1]:null;UI.drN=g.drN||0;
  if(nw.length<=3){if(/TOUCHDOWN/.test(tx)&&sc===u)gdXP(3,'Touchdown');else if(/INTERCEPTED|picked off|fumbles/.test(tx)&&!mine&&dop===0)gdXP(3,'Takeaway');else if(/Turnover on downs/.test(tx)&&!mine)gdXP(2,'Fourth-down stop');else if(/field goal is GOOD/.test(tx)&&sc===u)gdXP(1,'Field goal');else if(/sacked/.test(tx)&&!mine)gdXP(1,'Sack')}}
const gdMMSS=s=>Math.floor(s/60)+':'+String(Math.round(s)%60).padStart(2,'0');
function gdDriveRow(d){const t=T(d.o),good=d.pts>0;return `<div class="drv ${good?'sc':''}" style="--dc:${esc(vis(t))}"><span class="dab">${esc(t.ab)}</span><div class="dmid"><b>${esc(d.r||'Drive')}</b><span>${d.n} play${d.n===1?'':'s'} · ${d.yd} yd${d.yd===1?'':'s'} · ${gdMMSS(d.t)}</span></div><span class="dq">${d.q>4?'OT':'Q'+d.q}</span></div>`}

/* ----- stat sheets (halftime and final) ----- */
function gdLine(g){if(g.qsx||!g.qs)return '';const ot=g.ot||g.qs[g.h][4]||g.qs[g.a][4],nq=g.over?4:g.q>1&&g.t===900?g.q-1:Math.min(4,g.q);const r=id=>`<tr class="${g.over&&g.s[id]>g.s[oth(g,id)]?'w':''}"><td>${badge(id,22)}<span>${esc(T(id).ab)}</span></td>${[0,1,2,3].map(i=>`<td>${i<nq?g.qs[id][i]:''}</td>`).join('')}${ot?`<td>${g.qs[id][4]}</td>`:''}<td class="tot">${g.s[id]}</td></tr>`;
  return `<table class="lsc"><tr><th></th><th>1</th><th>2</th><th>3</th><th>4</th>${ot?'<th>OT</th>':''}<th>T</th></tr>${r(g.a)}${r(g.h)}</table>`}
function gdSheet(g){const A=T(g.a),H=T(g.h),a=g.bx[g.a],h=g.bx[g.h];
  const row=(l,x,y,o)=>{o=o||{};const m=Math.max(x,y,1),la=o.lo?x<y:x>y,lh=o.lo?y<x:y>x,f=o.f||((v)=>v);return `<div class="tsr"><b class="${la?'lead':''}">${f(x,a)}</b><div class="bar rev"><i style="width:${(x/m*100).toFixed(0)}%;background:${vis(A)}"></i></div><span class="l">${l}</span><div class="bar"><i style="width:${(y/m*100).toFixed(0)}%;background:${vis(H)}"></i></div><b class="${lh?'lead':''}">${f(y,h)}</b></div>`};
  const ext=a.pl||h.pl;
  return `<div class="card"><div class="tsh lab"><span>${esc(A.ab)}</span><span>Team stats</span><span>${esc(H.ab)}</span></div>${row('Total yds',a.py+a.ry,h.py+h.ry)}${row('Pass yds',a.py,h.py)}${row('Rush yds',a.ry,h.ry)}${ext?row('1st downs',a.fd||0,h.fd||0)+row('3rd down',a.d3a?a.d3c/a.d3a:0,h.d3a?h.d3c/h.d3a:0,{f:(v,b)=>(b.d3c||0)+'/'+(b.d3a||0)}):''}${row('Turnovers',a.to,h.to,{lo:1})}${ext?row('Penalties',a.pen||0,h.pen||0,{lo:1})+row('Possession',a.top||0,h.top||0,{f:v=>gdMMSS(v)}):''}</div>`}
function gdLeaders(g){const st=Object.entries(g.ps).map(([id,s])=>({p:S.ros.find(x=>x.i==id),s})).filter(x=>x.p);
  const imp=s=>(s.py||0)/22+(s.pt||0)*5-(s.pi||0)*4+(s.ry||0)/9+(s.rt||0)*6+(s.cy||0)/9+(s.ct||0)*6+(s.sk||0)*5+(s.di||0)*7+(s.ff||0)*5;
  const top=k=>st.filter(x=>x.s[k]).sort((a,b)=>b.s[k]-a.s[k])[0];const qb=top('py'),rb=top('ry'),wr=top('cy'),dfn=top('sk')||top('di');
  const line=x=>x.s.pa?`${x.s.pc||0}/${x.s.pa}, ${x.s.py||0} yds, ${x.s.pt||0} TD${x.s.pi?', '+x.s.pi+' INT':''}`:x.s.ra&&(x.s.ry||0)>=(x.s.cy||0)?`${x.s.ra} car, ${x.s.ry||0} yds, ${x.s.rt||0} TD`:x.s.rc?`${x.s.rc} rec, ${x.s.cy||0} yds, ${x.s.ct||0} TD`:`${x.s.sk||0} sacks, ${x.s.di||0} INT`;
  const pg=(x,l)=>x?`<div class="pog"><span class="ob" style="--o:${tier(x.p.o)}">${x.p.o}</span><div class="grow"><div class="t">${esc(x.p.f+' '+x.p.l)} <span class="mu" style="font-size:13px">${x.p.p}</span></div><div class="mu sm">${l}</div></div></div>`:'';
  const rows=(qb?pg(qb,line(qb)):'')+(rb&&rb!==qb?pg(rb,`${rb.s.ra} car, ${rb.s.ry} yds, ${rb.s.rt||0} TD`):'')+(wr?pg(wr,`${wr.s.rc} rec, ${wr.s.cy} yds, ${wr.s.ct||0} TD`):'')+(dfn?pg(dfn,`${dfn.s.sk||0} sacks, ${dfn.s.di||0} INT`):'');
  return{pog:st.slice().sort((a,b)=>imp(b.s)-imp(a.s))[0],line,rows}}
const gdDet=(k,title,inner,open)=>`<details class="pbp" data-k="${k}" ${(UI.dk||{})[k]??open?'open':''}><summary>${title}</summary>${inner}</details>`;
const gdDrives=g=>g.drv&&g.drv.length?gdDet('drv','Drive chart',`<div class="drvs">${g.drv.slice().reverse().map(gdDriveRow).join('')}</div>`):'';
const gdOpts=()=>{const o=S.opt||{},tg=(k,l,s)=>`<button class="tgl ${o[k]?'on':''}" data-a="gdopt" data-v="${k}" role="switch" aria-checked="${o[k]?'true':'false'}"><span><b>${l}</b><small>${s}</small></span><i></i></button>`;return gdDet('gopt','Game day options',`<div class="tgls">${tg('skipIntro','Skip pre-game intros','Go straight to kickoff')}${tg('skipShow','Skip the weekly show','No results recap after each week')}</div>${g3OptRow()}`)};
const gdWxNote=g=>{const w=g.wx,n=w.now;return n===3?'Snow: slick ball, short kicks, deep shots suffer':n===2?'Downpour: fumbles up, passing and kicking down':n===1?'Rain: wet ball, kicks a touch shorter':w.w>=18?'Gusty: long kicks and deep balls are risky':w.t<=25?'Bitter cold: kicks carry a little less':'Good football weather'};

// A trophy game (bowl, conference title, national title) that has ended: what its winner is called. '' for any other game.
function gdTrophy(g){const l=String(g.lab||'');if(!g.over||!l||/ · /.test(l)||/^Playoff|^Postseason$/.test(l))return '';return /championship$/i.test(l)?l.replace(/championship$/i,'champions'):l+' champions'}
// Final whistle: school records set today, from the record book (56-records.js). Season marks count today's game on top
// of the season so far (the book itself is updated when the game is closed).
function gdRecBanner(g){try{if(typeof rbBook!=='function'||!S.rb||typeof RBK==='undefined')return '';const B=rbBook(S.u),u=S.u,out=[];
  for(const id in g.ps){const s=g.ps[id],p=S.ros.find(q=>q.i==id);if(!p)continue;const nm=p.f+' '+p.l;
    for(const k in RBK){const v=s[k]||0;if(!v)continue;const x=B.g[k];if(x&&v>x.v)out.push([v/x.v,`${nm}: ${rbF(v)} ${RBK[k].u}`,'Single game',x]);
      const y=B.s[k],tot=((p.s||{})[k]||0)+v;if(y&&tot>y.v&&((p.s||{})[k]||0)<=y.v&&y.n!==nm)out.push([tot/y.v,`${nm}: ${rbF(tot)} ${RBK[k].u} this season`,'Single season',y])}}
  const x=B.g.pts;if(x&&g.s[u]>x.v)out.push([g.s[u]/x.v,`${T(u).n}: ${g.s[u]} points`,'Single game',x]);
  if(!out.length)return '';out.sort((a,b)=>b[0]-a[0]);
  return `<div class="card gdrec"><div class="lab">${gdIco('flame',15)} School record${out.length>1?'s':''}</div>${out.slice(0,3).map(([,t,sc,x])=>`<div class="gdrr"><b>${esc(t)}</b><span>${sc} · old mark ${rbF(x.v)}${x.n?' by '+esc(x.n):''}${x.y?' ('+x.y+')':''}</span></div>`).join('')}</div>`}catch(e){return ''}}
/* ----- play-call screen ----- */
function gdVision(g){const u=S.u,op=oth(g,u),uo=g.pos===u;
  const chip=(l,mine,th,sub)=>{const d=mine-th,c=d>=2?'adv':d<=-2?'dis':'ev',ar=d>=6?'▲▲':d>=2?'▲':d<=-6?'▼▼':d<=-2?'▼':'●';return `<div class="vc ${c}"><span class="vl">${l}<small>${sub}</small></span><div class="vn"><b>${mine}</b><i>${ar}</i><b class="th">${th}</b></div></div>`};
  return `<div class="cvis" aria-label="Coach vision">${uo?chip('Run game',gdUnit(u,'ro'),gdUnit(op,'rd'),'vs their front')+chip('Passing',gdUnit(u,'po'),gdUnit(op,'pd'),'vs coverage'):chip('Run defense',gdUnit(u,'rd'),gdUnit(op,'ro'),'vs their run')+chip('Pass defense',gdUnit(u,'pd'),gdUnit(op,'po'),'vs their pass')}</div>`}
function gdInfoItems(g){const u=S.u,op=oth(g,u),uo=g.pos===u,it=[],bu=g.bx[u],bo=g.bx[op],ab=id=>esc(T(id).ab);
  if(g.fat>=.3)it.push(['heart','Heavy legs',`Tempo fatigue ${Math.round(g.fat*100)}%. Huddle up for a few snaps to get it back.`,g.fat>=.5]);
  if(uo&&g.dr&&g.dr.o===u&&g.dr.n>=2)it.push(['stat','This drive',`${g.dr.n} plays, ${g.dr.yd} yards, ${gdMMSS(g.dr.t)} off the clock.`]);
  {let rel=0,half=0;for(let d=18;d<=66;d++){const p=gdFgPct(g,u,d);if(p>=.8)rel=d;if(p>=.5)half=d}it.push(['foot','Kicker range',`Reliable from ${rel||'nowhere'}${rel?' yards':''}, a coin flip at ${half}. ${g.ytg+17<=rel?'You are in range now.':g.ytg+17<=half?'A long try from here.':uo?(g.ytg+17-half)+' more yards to get a shot.':''}`])}
  it.push([gdWxKey(g.wx,g.ko),`${g.wx.t}°F · ${g.wx.now?WXN[g.wx.now]:'Dry'} · Wind ${g.wx.w} mph`,gdWxNote(g)+'.']);
  if(bu.pl+bo.pl>=8)it.push(['stat','Yards so far',`${ab(u)} ${bu.py+bu.ry} (${bu.py} pass, ${bu.ry} rush) · ${ab(op)} ${bo.py+bo.ry}. Third downs ${bu.d3c||0}/${bu.d3a||0}.`]);
  {const n=S.T.length,rank=(id,k)=>1+S.T.filter(t=>t[k]>T(id)[k]).length;it.push(['stat','By the numbers',uo?`Your offense ranks ${gdOrd(rank(u,'off'))} of ${n}. Their defense ranks ${gdOrd(rank(op,'def'))}.`:`Their offense ranks ${gdOrd(rank(op,'off'))} of ${n}. Your defense ranks ${gdOrd(rank(u,'def'))}.`])}
  if(g.cn>0)it.push(['crowd',gdNoiseName(g.cn)+' crowd',g.h===u?'Your crowd is in their ears: more false starts and hurried throws for the visitors.':'Hostile house. False starts are likelier, most of all on third down.']);
  if(typeof effOvr==='function'){try{const w=[];for(const p of['QB','RB','WR','OL','DL','LB','CB'])for(const x of starters(p)){const e=Math.round(effOvr(x));if(x.wear&&x.o-e>=1)w.push([x.o-e,x,e])}w.sort((a,b)=>b[0]-a[0]);
    it.push(['heart','Wear check',w.length?w.slice(0,2).map(([d,x,e])=>`${x.p} ${esc(x.l)} is playing at ${e} (${x.o} fresh)`).join(' · ')+'.':'Your starters are fresh.'])}catch(e){}}
  it.push(...flInfo(g)); // composure, starters resting (97-feel.js)
  return it}
function gdInfoCard(g){const it=gdInfoItems(g),hot=it.find(x=>x[3]),n=g.bx[g.h].pl+g.bx[g.a].pl,i=((UI.info||0)+Math.floor(n/2))%it.length,x=hot&&!UI.infoT?hot:it[i];
  return `<button class="inf ${x[3]?'warn':''}" data-a="gdinfo" aria-label="Next coaching note"><span class="ii">${gdIco(x[0],20)}</span><span class="it"><b>${x[1]}</b><span>${x[2]}</span></span><span class="idots">${it.map((y,j)=>`<i class="${y===x?'on':''}"></i>`).join('')}</span></button>`}
function gdTempoBar(g){const f=g.fat||0;return `<div class="tmp"><div class="tseg" role="group" aria-label="Tempo">${TEMPO.map(([n,h],i)=>`<button class="${(g.tempo||0)===i?'on':''}" data-a="tempo" data-v="${i}"><b>${n}</b><span>${h}</span></button>`).join('')}</div><div class="fat ${f>=.5?'hi':''}"><span>Legs</span><div><i style="width:${Math.round((1-f)*100)}%"></i></div></div></div>`}
function gdGameView(){const g=gdFill(S.live),u=S.u,uo=g.pos===u,pt=T(g.pos);
  if(UI.gdG!==g){UI.gdG=g;UI.drN=g.drN||0;UI.drv=null;UI.half=0;UI.info=0;UI.infoT=0;UI.xpPop=null}
  if(S.opt&&S.opt.skipIntro)UI.intro=0;
  const tb=(id,hm)=>{const t=T(id);return `<div class="sbt ${hm?'hm':''} ${g.pos===id&&!g.over?'has':''}" style="background:${esc(t.c1)};color:${txtOn(t.c1)}">${badge(id,30)}<div><div class="ab${t.ab.length>3?' l4':''}">${esc(t.ab)}</div><div class="rk2">${(S.rk[id]||99)<=25?'#'+S.rk[id]:''}${g.pos===id&&!g.over?' <span class="fb" title="Has the ball"></span>':''}</div>${g.tos&&!g.over?`<div class="tod" aria-label="${(g.tos[id]||0)} timeouts left">${[0,1,2].map(i=>`<i class="${i<(g.tos[id]||0)?'on':''}"></i>`).join('')}</div>`:''}</div></div>`};
  const scr=id=>`<div class="scr ${UI.pop===id?'pop':''}">${g.s[id]}</div>`;
  const dn=['1st','2nd','3rd','4th'][g.down-1]||'4th',ds=g.ytg<=g.dist?'Goal':g.dist,F=UI.flash,half=UI.half&&!g.over;
  const wxc=`<div class="wxc">${gdIco(gdWxKey(g.wx,g.ko),15)}<span>${g.wx.t}°</span></div>`;
  const strip=g.over?`<div class="dd"><div class="dn"><span>Final</span></div><div class="sp">${esc(g.lab||'')}</div>${wxc}</div>`:half?`<div class="dd"><div class="dn"><span>Halftime</span></div><div class="sp">${esc(g.lab||'')}</div>${wxc}</div>`:`<div class="dd" style="--pc:${esc(vis(pt))}"><div class="dn"><span>${g.pat?'The try':g.kick?'Kickoff':dn+' &amp; '+ds}</span></div><div class="sp">${g.pat||g.kick?(uo?'Your call':esc(pt.ab)+' deciding')+' · '+esc(T(g.pos).ab)+' '+(g.pat?'just scored':'kicking'):(uo?'Your ball':esc(pt.ab)+' ball')+' · '+esc(spot(g))}</div>${wxc}</div>`;
  const momb=flMeter(g); // composure meter (97-feel.js)
  const xs=F&&!F.big?`<div class="xs ${F.c}"><b>${F.t}</b>${UI.gain!=null&&UI.gain!==0&&F.t!=='Incomplete'&&F.t!=='Punt'?`<span>${UI.gain>0?'+':''}${UI.gain} yds</span>`:''}</div>`:'';
  const wipe=F&&F.big?`<div class="wipe ${F.c}" style="--w:${esc(T(F.id).c1)};--wt:${txtOn(T(F.id).c1)};--w2:${esc(T(F.id).c2)}"><div class="wi"><b>${F.t}</b><span>${esc(F.sub||'')}</span></div></div>`:'';
  const xpp=UI.xpPop?`<div class="xpp">${esc(UI.xpPop)}</div>`:'';UI.xpPop=null;
  let body='';
  if(g.over){const w=g.s[u]>g.s[oth(g,u)],L=gdLeaders(g),pog=L.pog,tro=gdTrophy(g),wt=T(w?u:oth(g,u));
    const champ=tro?`<div class="champ ${w?'W':'L'}" style="--c1:${esc(wt.c1)};--c2:${esc(lum(wt.c2)>.12?wt.c2:'#ffffff')}">${w?`<div class="cft" aria-hidden="true">${'<i></i>'.repeat(18)}</div>`:''}<svg viewBox="0 0 48 48" width="54" height="54" aria-hidden="true"><path d="M14 6h20v10a10 10 0 0 1-20 0Z" fill="currentColor"/><path d="M14 9H7c0 7 3 10 8 11M34 9h7c0 7-3 10-8 11" fill="none" stroke="currentColor" stroke-width="3"/><path d="M21 26h6v7h-6zM15 33h18l2 8H13Z" fill="currentColor"/></svg><b>${esc(tro)}</b><span>${w?tn(u)+' lift the trophy':tn(oth(g,u))+' take it this time'}</span></div>`:'';
    const fs=id=>`<div class="fs ${g.s[id]>g.s[oth(g,id)]?'win':''}">${badge(id,54)}<b>${g.s[id]}</b><span>${esc(T(id).ab)}</span></div>`;
    body=`${champ}<div class="fin ${w?'W':'L'}"><div class="lab">${esc(g.lab||'')}</div><div class="fsc">${fs(g.a)}<div class="fmid"><div class="big">${w?'Win':'Loss'}</div><div class="lab">Final${g.ot?' · OT':''}</div></div>${fs(g.h)}</div>${gdLine(g)}</div>
    ${gdRecBanner(g)}${bthView(g)}${g.xp?`<div class="xpe">${gdIco('flame',18)}<b>+${g.xp} coach XP</b><span>earned on big moments</span></div>`:''}
    ${pog?`<div class="card pogc"><div class="lab Gd">Player of the game</div><div class="pgh"><span class="ob big" style="--o:${tier(pog.p.o)}">${pog.p.o}</span><div class="grow"><div class="pnm">${esc(pog.p.f+' '+pog.p.l)}</div><div class="mu sm">${pog.p.p} · ${YR[Math.min(4,pog.p.y)]||''}</div></div></div><div class="pgl">${L.line(pog)}</div></div>`:''}
    ${gdSheet(g)}${L.rows?gdDet('lead','Your leaders',`<div style="padding:0 2px 6px">${L.rows}</div>`):''}${gdDrives(g)}
    <button class="btn pri go" style="margin-top:12px" data-a="done">Continue ${ico('chev',20)}</button>`}
  else if(half){const L=gdLeaders(g),lead=g.s[u]-g.s[oth(g,u)];
    body=`<div class="fin half"><div class="lab">Halftime report</div><div class="hfh">${lead>0?'Up '+lead+' at the break':lead<0?'Down '+(-lead)+' at the break':'All square at the break'}</div>${gdLine(g)}<div class="hfw">${gdIco(gdWxKey(g.wx,g.ko),15)} ${g.wx.t}°F · ${g.wx.now?WXN[g.wx.now]:'Dry'} · ${esc(T(g.k2).ab)} get the ball</div></div>
    ${lvHalf(g)}${lvTicker(g,'grid')}${gdSheet(g)}${L.rows?gdDet('lead','Your leaders',`<div style="padding:0 2px 6px">${L.rows}</div>`,1):''}${gdDrives(g)}
    <button class="btn pri go" style="margin-top:12px" data-a="gdhalf">Second half${g.adj?' · '+esc((lvAdjOpts(g).find(x=>x.k===g.adj)||{n:LVADJ[g.adj].n}).n):''} ${ico('chev',20)}</button>`}
  else{const n=UI.tickN||1,lines=g.log.slice(0,n).reverse().map(l=>l.tx).join(' '),gn=UI.gain,SM=UI.lvSum,rat=lvRattled(g);
    const tick=`<div class="tick ${SM?'lvsm':''}">${SM?`<div class="gain">${ico('ff',18)}</div><p><b>Simmed ${SM.n} play${SM.n===1?'':'s'} to ${esc(SM.to)}.</b> ${SM.quiet?'No scoring.':SM.pts} <span class="mu">${lines}</span></p>`:`${gn!=null?`<div class="gain ${gn>0?'up':gn<0?'dn':''}">${gn>0?'+':''}${gn}</div>`:`<div class="gain">${ico('bolt',18)}</div>`}<p>${lines}</p>`}</div>${bthView(g)}`;
    const c4=g.down===4&&uo,fgd=g.ytg+17,sg2=rat?null:uo?sugOff(g):sugDef(g),OK={ri:'#5be38f',ro:'#5be38f',ps:'#6cc6ff',pd:'#6cc6ff',pa:'#c58bff'},DK={rs:'#ff9f5a',bl:'#c3d0c9',bz:'#ff6b6b',cv:'#6cc6ff'},TY={ri:'Run',ro:'Run',ps:'Pass',pd:'Pass',pa:'Play action',punt:'Kick',fg:'Kick',rs:'Vs run',bl:'Balanced',bz:'Pressure',cv:'Coverage'};
    const card=(a,k,nm,h,col,st)=>`<button class="call ${st?'st':''} ${k===sg2?'sg':''}" style="--k:${col}" data-a="${a}" data-v="${k}"><span class="ty">${k===sg2?'<span class="cl">Coach likes</span>':''}${TY[k]}</span>${pdiag(k)}<b>${nm}</b><span class="h">${h}</span></button>`;
    const sp=c4?card('oc','punt','Punt','Flip the field','#ffc940',1)+(fgd<=60?card('oc','fg','Field goal',fgd+' yards · '+Math.round(gdFgPct(g,u,fgd)*100)+'%','#ffc940',1):''):'';
    const calls=uo?sp+Object.entries(PL).map(([k,p])=>card('oc',k,p.n,p.h,OK[k])).join(''):Object.entries(DC).map(([k,p])=>card('dc',k,p.n,p.h,DK[k])).join('');
    const CH=lvChoice(g,rat);
    body=`${tick}${UI.drv?gdDriveRow(UI.drv):''}<div class="lvvis ${rat?'rtl':''}">${gdVision(g)}${lvRattleChip(g)}</div>${gdInfoCard(g)}
    <div class="pbh"><span class="lab">${CH?CH.lab:uo?'Offense · call a play':'Defense · call a front'}</span><span class="lab" style="color:var(--mu)">${g.ot?'OT':'Q'+g.q} · ${CH?clock(g.t):dn+' &amp; '+ds}</span></div><div class="lvpl ${g.bmw?'bmw':''}">${CH?CH.body:`${uo?gdTempoBar(g):''}${lvLevers(g)}<div class="calls ${uo?'o3':''}">${calls}</div>`}${lvWait(g)}</div>
    ${lvTools(g)}
    ${gdDrives(g)}${gdDet('pbp','Play by play',`<div class="log">${g.log.slice(0,24).map(l=>`<div><em>${l.q} ${l.t}</em><span>${l.tx}</span></div>`).join('')}</div>`)}${gdOpts()}`}
  const intro=UI.intro&&!g.over?gdIntro(g,recs()):'',g3=g3Field(g); // 3D field host, or '' for the flat one (98-g3-1-core.js)
  const fx=(g.wx.now?`<div class="wxo ${g.wx.now===3?'snow':'rain'} ${g.wx.now===2?'hard':''}"></div>`:'')+(g.ko===2?'<div class="ngt"></div>':'');
  return `<div class="gm"><div class="bug"><div class="sb">${tb(g.a,false)}${scr(g.a)}<div class="clk">${g.over?'FINAL':g.ot?'OT':clock(g.t)}<small>${g.over?(g.ot?'OT':''):g.ot?'Overtime':'Q'+g.q}</small></div>${scr(g.h)}${tb(g.h,true)}</div>${momb}${strip}${xs}</div><div class="fldw ${g3?'g3-on':''} ${F&&F.shake?'shake':''}">${g3||fieldSVG(g)+fx}${wipe}${xpp}${!g.over&&!half?lvBanner(g)+(g.tkq===g.q?lvTicker(g,'strip'):''):''}</div><div class="gbody">${body}</div>${intro}</div>`}

/* ----- weekly results show ----- */
on('roundDone',()=>{try{if(!S||(S.opt&&S.opt.skipShow)){UI.show=null;return}
  const gs=roundGames().filter(g=>g.hs!=null).map(g=>({h:g.h,a:g.a,hs:g.hs,as:g.as,ot:g.ot?1:0,rv:g.rv?1:0,n:g.n||'',rh:S.rk[g.h]||99,ra:S.rk[g.a]||99}));
  UI.show=gs.length?{ph:S.ph,wk:S.wk,yr:S.yr,lab:typeof roundName==='function'?roundName():'Results',gs,step:0,t0:0,fast:0}:null}catch(e){UI.show=null}});
// Which ranking to reveal: the Playoff Committee's once it is published (workstream A: S.cr / S.pcr), else the Media poll (S.rk / S.prk).
function gdPoll(){const has=o=>o&&typeof o[S.u]==='number',cm=(typeof crPub==='function'?crPub():has(S.cr))&&has(S.cr)&&!isPost()&&S.ph!=='off'?S.cr:null;
  return cm?{rk:cm,prk:has(S.pcr)?S.pcr:S.prk||{},n:'Committee Top 25',cm}:{rk:S.rk,prk:S.prk||{},n:has(S.cp)?'Media Top 25':'Top 25',cm:null}}
function gdPicture(sh){try{if(S.ph==='off')return null;const rk=typeof selRank==='function'?selRank():S.rk,by=(a,b)=>(rk[a]||999)-(rk[b]||999);
  if(isPost())return sh.ph==='ccg'&&Array.isArray(S.seed)&&S.seed.length?{set:1,field:S.seed.slice(),champs:S.cch||[],out:[],byes:S.seed.length>8?4:0}:null;
  if(S.ph==='reg'&&S.wk<Math.floor(S.sch.length/2))return null;
  let field,champs;
  if(typeof postProj==='function'){const p=postProj();field=p.field.slice();champs=p.cch||[]}
  else{const cs=[...new Set(S.T.map(t=>t.cf))];champs=cs.map(c=>standings(c)[0]).filter(x=>x!=null).sort(by).slice(0,5);const size=cs.length>4?12:8,rest=S.T.map(t=>t.id).filter(id=>!champs.includes(id)).sort(by).slice(0,size-champs.length);field=size>8?[...champs.slice(0,4),...[...champs.slice(4),...rest].sort(by)]:[...champs,...rest].sort(by)}
  const out=S.T.map(t=>t.id).filter(id=>!field.includes(id)).sort(by).slice(0,4);
  return{field,champs,out,byes:field.length>8?4:0,cm:typeof crPub==='function'&&crPub()}}catch(e){return null}}
function gdShowSteps(sh){const st=['res'];const ups=sh.gs.filter(g=>{const w=g.hs>g.as,rw=w?g.rh:g.ra,rl=w?g.ra:g.rh;return rl<=25&&rw>rl+5}).sort((x,y)=>Math.min(x.rh,x.ra)-Math.min(y.rh,y.ra)).slice(0,4);
  sh.ups=ups;if(ups.length)st.push('ups');st.push('t25');sh.pic=gdPicture(sh);if(sh.pic)st.push('pic');return flShowSteps(sh,st)}
const gdT25Delay=r=>r>10?(25-r)*.07:r>3?1.15+(10-r)*.26:r===3?3.15:r===2?3.7:4.5; // seconds before rank r appears
function gdShowView(){const sh=UI.show,u=S.u;sh.steps??=gdShowSteps(sh);const k=sh.steps[sh.step]||'res',rk0=(id,g)=>id===g.h?g.rh:g.ra,rt=(id,g)=>rk0(id,g)<=25?`<i>${rk0(id,g)}</i>`:'';let body='',title='';const fb=flShowBody(k,sh);
  if(fb){title=fb.title;body=fb.body}
  else if(k==='res'){const ug=sh.gs.find(g=>g.h===u||g.a===u);title=sh.lab;
    const side=(id,g)=>{const sc=id===g.h?g.hs:g.as,w=sc>(id===g.h?g.as:g.hs);return `<div class="shs ${w?'w':''}" style="background:linear-gradient(180deg,${esc(T(id).c1)},color-mix(in srgb,${esc(T(id).c1)} 40%,#000))">${badge(id,64)}<div class="shn">${rt(id,g)}${tn(id)}</div><b>${sc}</b></div>`};
    const top=ug?(()=>{const won=(ug.h===u?ug.hs>ug.as:ug.as>ug.hs);return `<div class="shr ${won?'W':'L'}"><div class="shf"><span class="res ${won?'W':'L'}">${won?'Win':'Loss'}</span><span class="lab grow">Final${ug.ot?' · OT':''}${ug.n?' · '+esc(ug.n):ug.rv?' · Rivalry':''}</span></div><div class="shg">${side(ug.a,ug)}${side(ug.h,ug)}</div></div>`})():(()=>{const ft=sh.gs.slice().sort((x,y)=>(x.rh+x.ra)-(y.rh+y.ra)||Math.abs(x.hs-x.as)-Math.abs(y.hs-y.as))[0];sh.ft=ft;
      return `<div class="shr bye"><div class="shbye sm">${badge(u,40)}<div><b>${sh.ph==='reg'?'Bye week':'Watching from home'}</b><span>${sh.ph==='reg'?'Rested and ready. Here is what you missed.':'The games went on without you.'}</span></div></div></div>${ft?`<div class="shr"><div class="shf"><span class="tag y">Game of the week</span><span class="lab grow">Final${ft.ot?' · OT':''}${ft.n?' · '+esc(ft.n):ft.rv?' · Rivalry':''}</span></div><div class="shg">${side(ft.a,ft)}${side(ft.h,ft)}</div></div>`:''}`})();
    const oth2=sh.gs.filter(g=>g!==ug&&g!==sh.ft).sort((x,y)=>Math.min(x.rh,x.ra)-Math.min(y.rh,y.ra)).slice(0,ug?6:10);
    const sc=g=>{const hw=g.hs>g.as,r=(id,s,w)=>`<div class="${w?'w':''}">${badge(id,20)}<span>${rt(id,g)}${esc(T(id).ab)}</span><b>${s}</b></div>`;return `<div class="shc">${r(g.a,g.as,!hw)}${r(g.h,g.hs,hw)}${g.ot?'<em>OT</em>':''}</div>`};
    body=`${top}${flXpStrip(sh)}${oth2.length?`<div class="lab shl">Scores around the country</div><div class="shcs">${oth2.map(sc).join('')}</div>`:!ug&&!sh.ft?`<div class="lab shl">No games were played this round</div>`:''}`}
  else if(k==='ups'){title='Upset alert';body=`<div class="shu">${sh.ups.map((g,i)=>{const hw=g.hs>g.as,w=hw?g.h:g.a,l=hw?g.a:g.h,ws=Math.max(g.hs,g.as),ls=Math.min(g.hs,g.as),rw=rk0(w,g),rl=rk0(l,g);
    return `<div class="upc" style="--dl:${(i*.22).toFixed(2)}s;--uc:${esc(T(w).c1)}">${badge(w,52)}<div class="grow"><div class="uh">${rw<=25?'#'+rw+' ':''}${tn(w)} <b>${ws}</b></div><div class="ul">#${rl} ${tn(l)} <b>${ls}</b>${g.ot?' · OT':''}</div><div class="ut">${rw>25?'Unranked '+esc(T(w).ab)+' stun':esc(T(w).ab)+' knock off'} the No. ${rl} team${w===g.a&&!g.n?' on the road':''}</div></div><span class="tag b">Upset</span></div>`}).join('')}</div>`}
  else if(k==='t25'){const P=gdPoll(),ids=S.T.map(t=>t.id).sort((a,b)=>(P.rk[a]||999)-(P.rk[b]||999)).slice(0,25),rc=recs();title=P.n;
    if(!sh.t0)sh.t0=Date.now();const el=(Date.now()-sh.t0)/1000,an=r=>{const d=gdT25Delay(r)-el;return sh.fast||d<-.05?'':`style="--dl:${Math.max(0,d).toFixed(2)}s" data-an="1"`};
    const mv=id=>{const p=P.prk[id],r=P.rk[id];if(!p||p===r)return '<i class="mvr">–</i>';if(p>25)return '<i class="mvr new">New</i>';return p>r?`<i class="mvr u">▲${p-r}</i>`:`<i class="mvr d">▼${r-p}</i>`};
    const big=ids.slice(0,10).map((id,i)=>`<div class="t5r ${id===u?'me':''} ${i===0?'one':''}" ${an(i+1)}><span class="rn">${i+1}</span>${badge(id,i===0?34:26)}<span class="tnm">${tn(id)}</span><span class="trc">${recStr(id,rc)}</span>${mv(id)}</div>`).join('');
    const small=ids.slice(10).map((id,i)=>`<div class="t5c ${id===u?'me':''}" ${an(i+11)}><span class="rn">${i+11}</span>${badge(id,18)}<span class="tnm">${esc(T(id).ab)}</span>${mv(id)}</div>`).join('');
    const ur=P.rk[u]||99,drop=sh.gs.length?S.T.map(t=>t.id).filter(id=>(P.prk[id]||99)<=25&&(P.rk[id]||99)>25):[];
    body=`<div class="t25r">${big}</div><div class="t25c">${small}</div><div class="t25f" ${an(1)}>${ur>25?`${badge(u,20)}<span>${tn(u)} sit ${gdOrd(ur)}${P.prk[u]&&P.prk[u]!==ur?(P.prk[u]>ur?', up '+(P.prk[u]-ur):', down '+(ur-P.prk[u])):''}</span>`:''}${drop.length?`<span class="mu">Dropped out: ${drop.slice(0,4).map(id=>esc(T(id).ab)).join(', ')}</span>`:''}</div>`}
  else{const p=sh.pic,P=gdPoll(),rk=P.cm||S.rk,inF=p.field.includes(u),rc=recs();title=p.set?'The playoff field':'Playoff picture';
    const seed=(id,i)=>`<div class="sd ${id===u?'me':''} ${p.byes&&i<p.byes?'bye':''}" style="--dl:${(i*.05).toFixed(2)}s"><span class="rn">${i+1}</span>${badge(id,22)}<span class="tnm">${tn(id)}</span><span class="trc">${recStr(id,rc)}</span>${p.champs.includes(id)?'<span class="tag y">'+(p.set?'Champ':'Leads conf')+'</span>':'<span class="tag">At-large</span>'}${p.byes&&i<p.byes?'<span class="tag g">Bye</span>':''}</div>`;
    body=`<div class="lab shl">${p.set?'Seeded and ready':'If the season ended today'}${p.cm?' · Committee ranking':''}</div><div class="sds ${p.field.length>8?'two':''}">${p.field.map(seed).join('')}</div>${p.out.length?`<div class="lab shl">First teams out</div><div class="sdo">${p.out.map(id=>`<span class="${id===u?'me':''}">${badge(id,18)}${esc(T(id).ab)} <small>${recStr(id,rc)}</small></span>`).join('')}</div>`:''}
    <div class="sdu ${inF?'in':''}">${badge(u,26)}<span>${inF?`${tn(u)} ${p.set?'are in':'would be in'} as the ${p.field.indexOf(u)+1} seed`:p.out.includes(u)?`${tn(u)} are on the bubble`:p.set?`${tn(u)} missed the field`:`${tn(u)} have work to do: ranked ${gdOrd(rk[u]||99)}`}</span></div>`}
  const last=sh.step>=sh.steps.length-1,run=k==='t25'&&!sh.fast&&(Date.now()-sh.t0)/1000<gdT25Delay(1)+.6;
  return `<div class="show s-${k} ${sh.fast?'fast':''} ${flShowDir(sh)}" data-a="shnext" role="dialog" aria-label="Weekly results show"><div class="shbg"></div><div class="shtop"><div class="shdots">${sh.steps.map((s,i)=>`<i class="${i<sh.step?'done':i===sh.step?'on':''}"></i>`).join('')}</div><div class="shhd"><span class="shlive">Saturday Scoreboard</span><button class="shx" data-a="shskip">Skip</button></div><h2 class="sht">${esc(title)}</h2></div>
  <div class="shb">${body}</div>${flShowFoot(sh,run?'Skip to #1':last?'Done':'Next')}</div>`}
function gdAfterRender(app){if(!S){UI.show=null;return}if(S.live||!UI.show||!app||!app.insertAdjacentHTML)return;try{app.insertAdjacentHTML('beforeend',gdShowView());
  const sh=UI.show;if(sh.steps[sh.step]==='t25'&&!sh.fast&&typeof setTimeout!=='undefined'){clearTimeout(UI.shT);const left=(gdT25Delay(1)+.7)*1000-(Date.now()-sh.t0);if(left>0)UI.shT=setTimeout(()=>{const b=document.querySelector('.show .shft .btn.pri');if(b&&UI.show===sh&&sh.steps[sh.step]==='t25')b.firstChild.textContent=(sh.step>=sh.steps.length-1?'Done':'Next')+' '},left)}}catch(e){UI.show=null}}

/* ----- actions ----- */
function gdAct(a,v){
  if(a==='gdopt'){if(!S.opt)S.opt={};S.opt[v]=S.opt[v]?0:1;if(v==='skipIntro'&&S.opt[v])UI.intro=0;if(v==='skipShow'&&S.opt[v])UI.show=null;save();render();toast(v==='skipIntro'?(S.opt[v]?'Intros off. Turn them back on under Game day options.':'Intros on'):(S.opt[v]?'Weekly show off':'Weekly show on'));return true}
  if(a==='shskip'){UI.show=null;render();return true}
  if(a==='shnext'){const sh=UI.show;if(!sh)return true;if(sh.steps&&sh.steps[sh.step]==='t25'&&!sh.fast&&(Date.now()-sh.t0)/1000<gdT25Delay(1)+.6){sh.fast=1;render();return true}sh.step++;sh.fast=0;sh.t0=0;if(!sh.steps||sh.step>=sh.steps.length)UI.show=null;render();return true}
  if(!S.live)return false;const g=S.live;
  if(a==='tempo'){g.tempo=cl(+v||0,0,2);save();render();return true}
  if(a==='gdinfo'){UI.info=(UI.info||0)+1;UI.infoT=1;render();return true}
  if(a==='gdhalf'){UI.half=0;UI.drv=null;UI.lvSum=null;lvBmAfter(g,0);save();render();return true}
  if(a==='done'&&g.xp&&!g.xpd&&typeof addXP==='function'){g.xpd=1;try{addXP(g.xp,'Big moments on game day')}catch(e){}return false}
  if(a==='oc'||a==='dc'||a==='auto'){UI.infoT=0;if(UI.half)return true;g.bmw=0;UI.lvSum=null}
  if(lvAct(a,v))return true; // sim options, Big Moments, timeouts, halftime adjustment (94c-moments.js)
  return false}
