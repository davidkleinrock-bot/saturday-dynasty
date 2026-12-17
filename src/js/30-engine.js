/* ---------- game engine ---------- */
function newGame(h,a,quiet){const g={h,a,s:{[h]:0,[a]:0},q:1,t:900,ot:0,otn:0,pos:h,ytg:75,down:1,dist:10,log:[],over:false,quiet:!!quiet,nm:{},ps:{},bx:{[h]:{py:0,ry:0,to:0},[a]:{py:0,ry:0,to:0}}};gdFill(g);const rcv=R()<.5?h:a;g.k2=rcv===h?a:h;setPos(g,rcv,75);if(!quiet)lg(g,`${T(rcv).ab} will receive the opening kickoff.`);return g}
const oth=(g,id)=>id===g.h?g.a:g.h;
function setPos(g,id,y){g.pos=id;g.ytg=g.ot?25:y;g.down=1;g.dist=Math.min(10,g.ytg)}
function give(g,id,y){if(g.ot){g.otn++;if(g.otn%2===0){if(g.s[g.h]!==g.s[g.a]){g.over=true;return}g.ot++;if(g.otn>24){g.s[R()<.5?g.h:g.a]+=3;g.over=true;return}}}setPos(g,id,y)}
function lg(g,tx){if(!g.quiet){g.log.unshift({q:g.ot?'OT':'Q'+g.q,t:g.ot?'':clock(g.t),tx});if(g.log.length>60)g.log.length=60}}
const clock=t=>Math.floor(Math.max(0,t)/60)+':'+String(Math.max(0,t)%60).padStart(2,'0');
function tick(g,sec){if(g.ot||g.over)return;g.t-=Math.round(sec*clkMul(g));if(g.t>0)return;
  if(g.lk){if(g.lk.k==='pat'){g.t=0;return}const k=g.lk.o;g.lk=null;give(g,oth(g,k),75)} // a pending try holds the quarter open; no kickoff decision once time is up (97d-latekit.js)
  if(g.q===2){g.q=3;g.t=900;g.to={[g.h]:3,[g.a]:3};setPos(g,g.k2,75);lg(g,`Halftime. ${T(g.k2).ab} get the ball to start the second half.`)}
  else if(g.q===4){if(g.s[g.h]===g.s[g.a]){g.ot=1;g.otn=0;g.t=0;setPos(g,R()<.5?g.h:g.a,25);lg(g,`Tied at the end of regulation. Overtime! ${T(g.pos).ab} ball at the 25.`)}else{g.over=true;g.t=0}}
  else{g.q++;g.t=900}}
function roster(g,id){if(id!==S.u){if(!g.nm[id]){const n=()=>({n:pick(FN)+' '+pick(LN)});g.nm[id]={QB:n(),RB:[n(),n()],WR:[n(),n(),n()],TE:n(),D:[n(),n(),n(),n()]}}return rtFill(g,id,g.nm[id])} // ratings: 31-ratings.js
  const sh=rtShift(id),one=(p,d)=>{const s=starters(p)[0];return s?{n:s.f+' '+s.l,id:s.i,r:rtR(s,d)}:{n:'Walk-on',r:rtR(null,d)}};const many=(p,k,d)=>{const a=depth(p).slice(0,k).map(s=>({n:s.f+' '+s.l,id:s.i,r:rtR(s,d)}));while(a.length<k)a.push({n:'Walk-on',r:rtR(null,d)});return a};
  return rtUnits({QB:one('QB',sh.o),RB:many('RB',2,sh.o),WR:many('WR',3,sh.o),TE:one('TE',sh.o),D:[...many('CB',2,sh.d),...many('S',1,sh.d),...many('LB',1,sh.d)],PR:[...many('DL',2,sh.d),...many('LB',2,sh.d)]},sh)}
function cr(g,who,k,v){if(who&&who.id){const o=g.ps[who.id]||(g.ps[who.id]={});o[k]=(o[k]||0)+v}}
function spot(g){return g.ytg>50?T(g.pos).ab+' '+(100-g.ytg):g.ytg===50?'midfield':T(oth(g,g.pos)).ab+' '+g.ytg}
function play(g,oc,dc,opts){
  if(g.over)return;if(g.lk){lkResolve(g,null);return} /* an open try or kickoff decision is settled by the chart first (97d-latekit.js) */const o=g.pos,d=oth(g,o),ro=roster(g,o),rd=roster(g,d);let e=(T(o).off-T(d).def)/10+(o===g.h?.15:-.15);
  const G=gdPre(g,o,d,oc,opts);if(!G)return;e+=G.e+slEdge(o,d); // game day: weather, crowd noise, tempo, matchup lean (94-gameday.js)
  if(hasU(g)){const id=S.idn&&S.idn.until>S.wk&&S.ph==='reg'?S.idn.k:null;if(o===S.u){e+=S.mod.off/10;if(id==='run'&&(oc==='ri'||oc==='ro'))e+=.25;if(id==='pass'&&(oc==='ps'||oc==='pd'||oc==='pa'))e+=.25}if(d===S.u){e-=S.mod.def/10;if(id==='def')e-=.2}e+=gameEdge(g,o,d,oc)}
  let tx='',sec=ri(25,36),y=null;
  const late=(g.q===2||g.q===4)&&g.t<=150&&!g.ot;
  if(late&&g.s[o]<g.s[d])sec=ri(9,16);else if(g.q===4&&g.s[o]>g.s[d])sec=ri(34,42);
  if(oc==='punt'){const net=Math.round(rf(35,47)+G.pn+(id=>id===S.u?(S.ur.p-70)/6:0)(o)),sp=g.ytg-net;tx=`Punt of ${Math.min(net,g.ytg)+ri(0,6)} yards.`;sec=8;
    if(sp<=0){tx+=' Touchback.';give(g,d,80)}else{tx+=` ${T(d).ab} take over at the ${100-sp>50?T(d).ab+' '+sp:T(o).ab+' '+(100-sp)}.`;give(g,d,100-sp)}}
  else if(oc==='fg'){const dist=g.ytg+17,pk=cl(1.04-(dist-20)*.019+(tK(o)-72)/250+G.fg,.05,.985);sec=5;
    if(R()<pk){g.s[o]+=3;tx=`${dist}-yard field goal is GOOD.`+lkKick(g,o,d)}else{tx=`${dist}-yard field goal is no good.`;give(g,d,Math.min(80,93-g.ytg))}}
  else if(oc==='kn'){y=g.ytg>=98?0:-1;tx=`${ro.QB.n} takes a knee.`;sec=42;g.ytg-=y;g.dist-=y;g.down++;if(g.down>4){tx+=' Turnover on downs.';give(g,d,100-g.ytg)}} // kill the clock (97d-latekit.js)
  else{const P=PL[oc];let inc=false,to=false;const eT=(T(o).off-T(d).def)/10,gp=eT*10*RT.lam; // the players on the field: each matchup counts beyond what the team ratings already say (31-ratings.js)
    if(P.t==='r'){const rb=oc==='ri'?ro.RB[R()<.75?0:1]:(R()<.12?ro.QB:ro.RB[R()<.8?0:1]),er=e-eT*RT.tr,db=(rb.r??70)-rd.pr-gp,dl=(ro.ol??70)-rd.pr-gp;let brk=0;
      y=Math.round(P.m+RT.rm+MX[oc][dc]+er*.9+db*RT.rb+dl*RT.ol+gs()*P.s);if(y>=-1&&y<=4&&R()<RT.br0+db*RT.brk){brk=1;y+=ri(4,11)}if(R()<(oc==='ro'?.045:.02)+(dc==='bz'?.03:0)+er*.004+db*RT.bg)y+=ri(12,50);
      if(R()<.012*G.fum*Math.exp(-RT.fum*db)){const yy=cl(y,0,g.ytg-1);tx=`${rb.n} fumbles after ${yy}! ${T(d).ab} recover.`;cr(g,rb,'ra',1);cr(g,rb,'ry',yy);g.bx[o].ry+=yy;g.bx[o].to++;cr(g,rd.D[3],'ff',1);to=true;give(g,d,cl(100-(g.ytg-yy),1,99))}
      else{y=Math.min(y,g.ytg);cr(g,rb,'ra',1);cr(g,rb,'ry',y);g.bx[o].ry+=y;if(y>=g.ytg)cr(g,rb,'rt',1);
        tx=y>=15?`${rb.n} breaks free${brk?' through a tackle':''} on the ${oc==='ri'?'inside':'outside'} run for ${y}!`:brk&&y>0?`${rb.n} ${rb.r>=85?'spins out of a tackle':'breaks a tackle'} and picks up ${y}.`:y>0?`${rb.n} runs ${oc==='ri'?'up the middle':'to the outside'} for ${y}.`:y===0?`${rb.n} is stopped for no gain.`:`${rb.n} is dropped for a loss of ${-y}.`}}
    else{const qb=ro.QB,tg=(g.tgt!=null&&clTgt(g,ro,rd))||rtPick(ro,rd,oc,G),rc=tg.x,cv=tg.c,ep=e-eT*RT.tp,dq=(qb.r??70)-rd.cv-gp,dw=(rc.r??70)-(cv.r??70)-gp,dp=(ro.ol??70)-rd.pr-gp,deep=oc==='pd';
      let sk=(.045+(dc==='bz'?.07:0)+(oc==='pd'?.025:oc==='pa'?.015:0)-ep*.008)*RT.sk0*Math.exp(-RT.sk*dp-RT.skq*((qb.r??70)-rd.pr-gp));if(oc==='ps')sk*=.5;sk*=G.sk;
      if(R()<sk){y=-ri(3,9);tx=`${qb.n} is sacked for a loss of ${-y}.`;cr(g,pick(rd.PR||rd.D),'sk',1);if(g.ytg-y>=100)y=-(99-g.ytg)-1}
      else if(R()<(P.i+G.i+(dc==='cv'?.012:0)-ep*.004)*RT.i0*Math.exp(-RT.qi[oc]*dq-RT.wi*dw)){const air=oc==='pd'?ri(18,38):oc==='pa'?ri(10,22):ri(3,10),sp=g.ytg-air,db=cv;cr(g,qb,'pa',1);cr(g,qb,'pi',1);cr(g,db,'di',1);g.bx[o].to++;to=true;
        if(R()<.05&&sp>0){tx=`${qb.n} is picked off by ${db.n}, and he takes it back for a TOUCHDOWN!`;g.s[d]+=R()<.97?7:6;give(g,o,75)}
        else{tx=`INTERCEPTED! ${qb.n}'s pass is picked off by ${db.n}.`;give(g,d,sp<=0?80:cl(100-sp,1,99))}}
      else if(R()<cl(RT.a[oc]+(G.c+CX[oc][dc]+ep*.035)/RT.h[oc]+RT.qa[oc]*dq+RT.sep*dw+RT.pz*dp,.05,.95)){const hr=R(),hold=cl(RT.h[oc]+RT.hw*dw,.45,.96);
        if(hr<hold){y=Math.max(oc==='ps'?1:5,Math.round(P.m+MX[oc][dc]+ep*1.1+dw*RT.yac+gs()*P.s));if(R()<.045+(dc==='bz'?.03:0)+dw*RT.big)y+=ri(10,40);y=Math.min(y,g.ytg);
          cr(g,qb,'pa',1);cr(g,qb,'pc',1);cr(g,qb,'py',y);cr(g,rc,'rc',1);cr(g,rc,'cy',y);g.bx[o].py+=y;if(y>=g.ytg){cr(g,qb,'pt',1);cr(g,rc,'ct',1)}
          const grab=hr>RT.h[oc]+.04&&(rc.r??0)>=84; // a catch a lesser receiver does not make
          tx=deep?`${qb.n} goes deep... caught by ${rc.n}${grab?`, a brilliant grab over ${cv.n},`:''} for ${y}!`:grab?`${qb.n} hits ${rc.n}, who makes a brilliant grab over ${cv.n} for ${y}.`:y>=20?`${qb.n} finds ${rc.n} wide open for ${y}!`:`${qb.n} hits ${rc.n} for ${y}.`}
        else{y=0;inc=true;sec=6;cr(g,qb,'pa',1);tx=R()<cl(RT.dr0-((rc.r??70)-70)*RT.drs,.25,.85)?`${qb.n}'s pass for ${rc.n} is right on target, and he drops it. Pass incomplete.`:`${qb.n}'s pass for ${rc.n} is broken up by ${cv.n}, incomplete.`}}
      else{y=0;inc=true;sec=6;cr(g,qb,'pa',1);tx=deep&&(qb.r??70)<72?`${qb.n}'s pass deep for ${rc.n} sails out of reach, incomplete.`:`${qb.n}'s pass ${deep?'deep ':''}for ${rc.n} falls incomplete.`}}
    if(!to){if(y>=g.ytg){g.s[o]+=6;tx+=` TOUCHDOWN ${esc(T(o).n).toUpperCase()}!`+lkTD(g,o,d)} // kick or go for two, then the kickoff (97d-latekit.js)
      else if(g.ytg-y>=100){g.s[d]+=2;tx+=' Safety!';give(g,d,65)}
      else{g.ytg-=y;if(y>=g.dist&&!inc){g.down=1;g.dist=Math.min(10,g.ytg);if(y>0)tx+=' First down.'}else{g.down++;if(!inc)g.dist-=y;if(g.down>4){tx+=' Turnover on downs.';give(g,d,100-g.ytg)}}}}}
  lg(g,tx);g.lastTx=tx;sec=lkClock(g,gdClock(sec,G));tick(g,sec);lkAfter(g,G,o,oc,tx);gdPost(g,G,tx,sec,oc);
  if(!g.quiet&&!g.ns)emit('play',g,{o,d,oc,dc,ytg:G.ytg,down:G.down,y,tx}); // what just happened, for the 3D field (98-g3-*.js)
  if(g.over)finLog(g);
}
const finLog=g=>lg(g,`Final: ${T(g.a).ab} ${g.s[g.a]}, ${T(g.h).ab} ${g.s[g.h]}${g.ot?' (OT)':''}.`);
function autoOff(g){lkCpuTO(g,g.pos);const o=g.pos,d=oth(g,o),lead=g.s[o]-g.s[d],fgd=g.ytg+17,late=g.q===4&&g.t<360&&!g.ot,A=slAgg(g); // CPU aggression slider (16-sliders.js)
  if(g.down===4){if(g.ot){if(lead<0&&lead<-3)return goCall(g);return fgd<=52?'fg':goCall(g)}
    if(late&&lead<0&&(lead<-3||fgd>52))return goCall(g);if(late&&lead<=0&&lead>=-3&&fgd<=52)return 'fg';
    if(g.dist<=1+A.d&&g.ytg<=60+A.f&&g.ytg>3)return goCall(g);if(fgd<=52)return 'fg';if(g.dist<=2+A.d&&g.ytg<=45+A.f)return goCall(g);return 'punt'}
  return goCall(g)}
function goCall(g){const w=g.dist<=3?[36,22,24,4,14]:g.dist>=8?[10,15,40,22,13]:[24,22,30,10,14];const late=(g.q===2||g.q===4)&&g.t<=150&&g.s[g.pos]<g.s[oth(g,g.pos)];if(late){w[0]=4;w[1]=6}w[3]*=slAgg(g).deep;flCall(g,w);gpCall(g,w); /* the opponent's style in your games (97e-gameplan.js) */let x=R()*w.reduce((a,b)=>a+b);const k=['ri','ro','ps','pd','pa'];for(let i=0;i<5;i++){x-=w[i];if(x<=0)return k[i]}return 'ps'}
function autoDef(g){lkCpuTO(g,oth(g,g.pos));const w=gpDef(g,g.dist<=3?[45,30,18,7]:g.dist>=8?[8,32,28,32]:[22,42,20,16]);let x=R()*(w[0]+w[1]+w[2]+w[3]);const k=['rs','bl','bz','cv'];for(let i=0;i<4;i++){x-=w[i];if(x<=0)return k[i]}return 'bl'}
function simGame(g){let n=0;while(!g.over&&n++<500)play(g,autoOff(g),autoDef(g));if(!g.over){g.over=true;if(g.s[g.h]===g.s[g.a])g.s[R()<.5?g.h:g.a]+=3}return g}
function simDrive(g){const p=g.pos,q=g.q;let n=0;while(!g.over&&g.pos===p&&n++<40){play(g,autoOff(g),autoDef(g));if(q===2&&g.q===3)break}}
function quickGame(gm){const g=simGame(newGame(gm.h,gm.a,true));gm.hs=g.s[gm.h];gm.as=g.s[gm.a];gm.ot=g.ot?1:0;emit('quickGame',gm,g)}

