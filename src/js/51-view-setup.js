function setupView(){const sel=UI.sel,d=sel!=null?TD0[sel]:null,cf=CONF[UI.scf]?UI.scf:0,nmc=n=>n.length>17?' xl':n.length>12?' lg':'';
  let ov='';if(d){const c=d[6],mates=TD0.filter(x=>x[6]===c),place=mates.filter(x=>x[5]>d[5]).length+1,k=mates.indexOf(d),xr=XRIV.find(x=>x[0]===d[0]||x[1]===d[0]),
    rv=xr?[xr[0]===d[0]?xr[1]:xr[0],xr[2]]:LEAGUE[c][2][k>>1]?[mates[k^1][0],LEAGUE[c][2][k>>1]]:null,nat=TD0.filter(x=>x[5]>d[5]).length+1,
    exp=nat<=8?'Title team':nat<=24?'Contender':nat<=48||place<=3?'Bowl team':place<=6?'Rebuild':'Long climb';
    ov=`<div class="ovw"><div class="ovb">${badgeRaw(d,88)}</div><div class="grow" style="min-width:0"><div class="lab">${esc(CONF[c])}</div><div class="ovn${nmc(d[0])}">${esc(d[0])}</div><div class="ovm">${esc(REG[d[7]])} region</div><span class="stars">${stars(pstar(d[5]))}</span></div></div>
    <div class="trio"><div><b>${d[5]}</b><span>Rating</span></div><div><b>${ordn(place)}</b><span>In conf.</span></div><div><b class="sm2" style="font-size:14px">${exp}</b><span>Outlook</span></div></div>
    ${rv?`<div class="rvl">${ico('legacy',16)}<span>Rival: <b>${esc(rv[0])}</b> · ${esc(rv[1])}</span></div>`:''}${slot('setup.school',sel)}`}
  return `<div class="setup" style="${d?`--tc:${d[3]};--tc2:${lum(d[4])>.12?d[4]:'#ffffff'};--tct:${txtOn(d[3])}`:''}"><div class="splash"><div class="logo">Saturday<span>Dynasty</span></div><p>Build a program. Win on Saturdays. Keep going as long as you want.</p></div>
  <div class="pad"><div class="stp"><span>1</span>Choose your program</div><div class="chips">${CONF.map((c,i)=>`<button class="chip ${cf===i?'on':''}" data-a="scf" data-v="${i}">${esc(c.split(' ')[0])}</button>`).join('')}</div>
  <div class="lab" style="margin:-2px 0 10px">${esc(CONF[cf])} · ${TD0.filter(x=>x[6]===cf).length} schools</div>
  <div class="grid2">${TD0.map((d,i)=>({d,i})).filter(x=>x.d[6]===cf).sort((a,b)=>b.d[5]-a.d[5]).map(({d,i})=>`<button class="sch ${sel===i?'on':''}" style="--c:${d[3]};--c2:${d[4]}" data-a="pick" data-v="${i}">${badgeRaw(d,50)}<div class="t${nmc(d[0])}">${esc(d[0])}</div><div class="sr"><span class="stars">${stars(pstar(d[5]))}</span><b>${d[5]}</b></div></button>`).join('')}</div>
  ${d?`<div class="custom" id="custom" style="--c:${d[3]}">${ov}<div class="stp" style="margin-top:18px"><span>2</span>Make it yours</div>
  <label class="field"><span>Coach name</span><input id="cname" maxlength="24" placeholder="Coach Kleinrock" autocomplete="off"></label>${slot('setup.coach')}
  <label class="field"><span>School</span><input id="sn" maxlength="22" value="${esc(d[0])}"></label>
  <div class="row3"><label class="field"><span>Short</span><input id="sab" maxlength="4" value="${esc(d[2])}"></label><label class="field"><span>Main</span><input id="sc1" type="color" value="${d[3]}"></label><label class="field"><span>Trim</span><input id="sc2" type="color" value="${d[4]}"></label></div></div>`:''}</div>
  <div class="sheet"><button class="btn pri go" data-a="start" ${d?'':'disabled'}>${d?ico('play',22)+' Start dynasty':'Pick a school'}</button></div></div>`}
