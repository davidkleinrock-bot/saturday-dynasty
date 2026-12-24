/* ---------- 3D game day: formations and play choreography ----------
   The engine has already decided the snap. g3Describe() turns its result into a small play description, and
   g3PlayStart() scripts every rig with waypoints ([t,x,z]) and state changes ([t,state]) so that the ball ends up on
   the yard line the engine says. Play space: a = yards downfield from the line of scrimmage, l = yards to the
   offense's right. The user's offense always drives toward +x.
   Rig slots (same 11 bodies play both ways): offense 0 QB 1 RB 2 WR 3 WR 4 slot 5 TE 6-10 line · defense 0 FS 1 LB 2 CB 3 CB 4 NB 5 LB 6 DE 7 DT 8 DT 9 DE 10 SS */
const g3UC=(ytg,down,dist)=>ytg<=8||(dist!=null&&dist<=3)||(down===1&&ytg%3===0);
const g3BallX=g=>g.pos===S.u?50-g.ytg:g.ytg-50;
const g3Team=id=>G3.P.rigs.slice(id===G3.home?0:11,id===G3.home?11:22);
const G3BULK={o:[1,1.08,.95,.95,.95,1.1,1.24,1.24,1.24,1.24,1.24],d:[.97,1.1,.95,.95,.95,1.1,1.2,1.26,1.26,1.2,.99]};
// [a,l,stance] for all 22 by call
function g3Formation(F){const oc=F.oc,dc=F.dc||'bl',run=oc==='ri'||oc==='ro'||oc==='pa'||!oc,off=[],def=[],lim=Math.max(2,F.ytg+7);
  if(F.kind==='punt'){off.push([-14,0,'set2'],[-6,1.6,'set2'],[-.8,-20,'set2'],[-.8,20,'set2'],[-1.2,-7.6,'set2'],[-1.2,7.6,'set2'],[-1,-4.6,'set2'],[-1,-2.3,'set2'],[-.5,0,'set3'],[-1,2.3,'set2'],[-1,4.6,'set2']);
    def.push([Math.max(8,F.ret||40),0,'set2'],[8,-9,'set2'],[1.6,-19,'set2'],[1.6,19,'set2'],[9,9,'set2'],[1.2,-6,'set3'],[1,-3.2,'set3'],[1,-1,'set3'],[1,1.2,'set3'],[1,3.4,'set3'],[1.2,6.2,'set3'])}
  else if(F.kind==='fg'){off.push([-7.2,.5,'hold'],[-9.6,-2.2,'stand'],[-1,-7.4,'set3'],[-1,7.4,'set3'],[-1.3,-9,'set2'],[-1.3,9,'set2'],[-.9,-3.6,'set3'],[-.9,-1.8,'set3'],[-.5,0,'set3'],[-.9,1.8,'set3'],[-.9,3.6,'set3']);
    def.push([Math.min(lim-1,9),0,'set2'],[2.6,-1.2,'set2'],[1.2,-9.5,'set3'],[1.2,9.5,'set3'],[2.6,1.4,'set2'],[1,-7,'set3'],[1,-4.4,'set3'],[1,-2,'set3'],[1,.6,'set3'],[1,3.2,'set3'],[1,6,'set3'])}
  else{off.push(F.uc?[-1.3,0,'qbu']:[-4.6,0,'qb'],F.uc?[-6.6,0,'set2']:run?[-7.8,0,'set2']:[-4.9,2.3,'set2'],[-.6,-19,'set2'],[-1.4,19.5,'set2'],[-1.4,-10.5,'set2'],[-.95,5.1,'set3'],[-.95,-3.3,'set3'],[-.95,-1.65,'set3'],[-.5,0,'set3'],[-.95,1.65,'set3'],[-.95,3.3,'set3']);
    const cb=dc==='bz'?2.8:dc==='cv'?8.5:dc==='rs'?5.5:6.5,lb=dc==='bz'?2.4:dc==='rs'?3.3:dc==='cv'?5.6:4.6,m=a=>Math.min(a,lim);
    def.push(dc==='cv'?[m(17),-8,'set2']:[m(13.5),-6,'set2'],[m(lb),-2.7,'set2'],[m(cb),-18.2,'set2'],[m(cb),18.7,'set2'],[m(cb-1),-9.7,'set2'],[m(lb),2.9,'set2'],[1.05,-4.7,'set3'],[1.05,-1.5,'set3'],[1.05,1.5,'set3'],[1.05,4.7,'set3'],dc==='rs'?[m(6.5),5.5,'set2']:dc==='bz'?[m(7),6.5,'set2']:dc==='cv'?[m(16),8,'set2']:[m(11),8,'set2'])}
  return{off,def}}
// Put both teams on the ball for the current game state (hard cut, no animation).
function g3Place(g){const u=S.u,P=G3.P,H=G3.home;G3.anim=null;
  if(g.over){g3Finale(g);return}g3FinaleOff();
  const o=g.pos,dir=o===u?1:-1,x0=g3BallX(g);if(G3.lastPos!==o||G3.lastKey!==G3.key){G3.bz=0;G3.lastPos=o;G3.lastKey=G3.key}const bz=G3.bz||0;
  const uc=g3UC(g.ytg,g.down,g.dist),F=g3Formation({ytg:g.ytg,uc}),O=g3Team(o),D=g3Team(oth(g,o));
  const put=(rs,list,sgn,bk)=>rs.forEach((p,i)=>{const[a,l,s]=list[i];p.tx=cl(x0+dir*a,-59.4,59.4);p.tz=cl(bz+dir*l,-25.4,25.4);p.face=sgn*dir*Math.PI/2;p.look=null;p.wp=p.sv=null;p.wrap=null;p.snap=1;p.bulk=bk[i];p.sp=0;g3SetState(p,s);p.st0=-9});
  put(O,F.off,1,G3BULK.o);put(D,F.def,-1,G3BULK.d);
  G3.bs={k:'rest',x:x0+dir*.15,y:.2,z:bz,spin:0,yaw:0};
  G3.los.visible=true;G3.los.position.x=x0;const fd=g.dist<g.ytg;G3.ltg.visible=fd;G3.ltg.position.x=x0+dir*g.dist;
  G3.F={x0,bz,dir,uc};const cut=G3.placed!==1||Math.abs((G3.camF?G3.camF.x:0)-x0)>26;G3.placed=1;g3Cam('bc',{cut})}
function g3Sync(g,intro){g3BoardPaint(g);g3Weather(g.wx?g.wx.now||0:0);
  if(intro){if(!G3.intro&&G3.introFor!==G3.key){G3.introFor=G3.key;g3IntroStart(g)}return}
  if(G3.intro){G3.intro=null;g3IntroEnd()}G3.introFor=G3.key;
  if(G3.anim&&!(g.over&&!G3.anim.lock))return;g3Place(g);
  if(!G3.kicked&&!g.over&&!g3Reduced()&&g.q===1&&g.t===900&&!(g.bx[g.h].pl+g.bx[g.a].pl)&&!g.ot){G3.kicked=1;try{g3PlayStart(g,{k:'ko',o:oth(g,g.pos),d:g.pos,dir:g.pos===S.u?-1:1,x0:g.pos===S.u?15:-15,x1:g3BallX(g),ytg:65,y:0,free:1})}catch(e){G3.anim=null;g3Place(g)}}
  G3.kicked=1}
// What happened on the snap, from the engine's 'play' event and the state before/after.
function g3Describe(g,pre,d){const u=S.u,o=d.o,df=d.d,dir=o===u?1:-1,x0=dir*(50-d.ytg),tx=d.tx||'',P=PL[d.oc],xn=g3BallX(g),td=/TOUCHDOWN/.test(tx),so=g.s[o]-pre.s[o],sd=g.s[df]-pre.s[df];
  const pd={o,d:df,dir,x0,ytg:d.ytg,down:d.down,oc:d.oc,dc:d.dc,y:d.y||0,xn,tx,td:td&&so>=6,home:o===G3.home,lab:o===u||!P?(P?P.n:d.oc==='punt'?'Punt':'Field goal'):(DC[d.dc]?DC[d.dc].n:'')};
  // tries, kickoffs after a score, kneel-downs and spikes (no playbook entry): each gets a short beat of its own
  if(d.oc==='xp'||d.oc==='two'||d.oc==='kd'||d.oc==='onside'||d.oc==='kneel'||d.oc==='spike'){const c=d.oc;pd.big=0;pd.dc=null;
    if(c==='xp'){pd.k='fg';pd.ytg=3;pd.x0=dir*47;pd.good=/is good/.test(tx)&&!/no good/.test(tx);pd.dist=20;pd.pat=pd.good?1:-1;pd.lab='Extra point'}
    else if(c==='two'){const ok=/convert/.test(tx);pd.k='run';pd.oc=Math.random()<.5?'ri':'ro';pd.ytg=3;pd.down=1;pd.x0=dir*47;pd.td=ok;pd.y=ok?3:Math.floor(Math.random()*3);pd.two=1;pd.pat=ok?1:-1;pd.uc=true;pd.lab='Two-point try'}
    else if(c==='kd'){pd.k='ko';pd.x0=dir*-15;pd.ytg=65;pd.x1=dir*56;pd.tb=1;pd.lab='Kickoff'}
    else if(c==='onside'){pd.k='ko';pd.x0=dir*-15;pd.ytg=65;pd.on=/RECOVER!/.test(tx)?1:-1;pd.x1=dir*-4;pd.lab='Onside kick'}
    else{pd.k=c;pd.oc='ri';pd.y=d.y||0;pd.uc=true;pd.lab=c==='kneel'?'Kneel down':'Spike'}
    return pd}
  if(d.oc==='punt'){pd.k='punt';pd.tb=/Touchback/.test(tx);pd.x1=pd.tb?dir*56:xn}
  else if(d.oc==='fg'){pd.k='fg';pd.good=/GOOD/.test(tx);pd.dist=d.ytg+17}
  else if(!P)return null;
  else if(P.t==='r'){pd.k='run';const m=/fumbles after (\d+)/.exec(tx);if(m){pd.fum=1;pd.y=+m[1]}}
  else if(/sacked/.test(tx))pd.k='sack';
  else if(/INTERCEPT|picked off/.test(tx)){pd.k='int';pd.p6=sd>=6;const air=(xn-x0)*dir;pd.air=pd.p6?ri(8,22):air<2?d.ytg+4:air;pd.air=Math.min(pd.air,d.ytg+7)}
  else{pd.k='pass';pd.inc=/incomplete/.test(tx)}
  pd.safety=/Safety/.test(tx);pd.big=pd.td||pd.fum||pd.k==='int'||pd.y>=15;return pd}
function g3PlayStart(g,pd){const P=G3.P,dir=pd.dir,x0=pd.x0,spec=pd.k==='punt'||pd.k==='fg'||pd.k==='ko'||!!pd.two||!!G3.anim||!!pd.rep;
  // every random choice below comes from pd.seed, so a replay stages the very same play
  if(G3.anim&&G3.anim.rep)G3.bz=G3.anim.bzKeep;const bzKeep=G3.bz||0;if(pd.seed==null){pd.seed=(Math.random()*2147483647)|0;if(pd.uc==null)pd.uc=G3.F&&G3.F.x0===x0&&G3.F.uc!=null?!!G3.F.uc:g3UC(pd.ytg,pd.down);pd.bz0=pd.k==='punt'||pd.k==='fg'||pd.k==='ko'?0:bzKeep}
  if(pd.rep)G3.bz=pd.bz0;else if(spec)G3.bz=0;const bz=G3.bz||0;if(!pd.rep)g3RpOff();
  const A={t:0,T:3,lock:!pd.free,pd,ball:[],cam:[],hy:[],fx:[],bi:0,ci:0,hi:0,fi:0,zEnd:null,rep:pd.rep?1:0,bzKeep,tm:{snap:.32,hit:[]},keys:[]},rnd=g3Rnd(pd.seed),ri=(a,b)=>Math.floor(a+rnd()*(b-a+1)),X=a=>cl(x0+dir*a,-59.3,59.3),Z=l=>cl(bz+dir*l,-25.7,25.7),tS=.32;
  const O=g3Team(pd.o),D=g3Team(pd.d),all=P.rigs,mv=(p,t,a,l)=>p.wp.push([t,X(a),Z(l)]),st=(p,t,s,o)=>p.sv.push([t,s,o]),last=p=>p.wp[p.wp.length-1];
  const hold=(p,t)=>{const w=last(p);if(w[0]<t)p.wp.push([t,w[1],w[2]])},cut=(p,t)=>{const w=p.wp;w.sort((m,n)=>m[0]-n[0]);let i=0;while(i<w.length-1&&w[i+1][0]<=t)i++;const a=w[i],b=w[i+1];if(!b){hold(p,t);return}
    const k=cl((t-a[0])/Math.max(1e-4,b[0]-a[0]),0,1);w.length=i+1;w.push([t,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k])},AL=p=>{const w=last(p);return[(w[1]-x0)*dir,(w[2]-bz)*dir]},fwd={x:x0+dir*200,z:bz},bwd={x:x0-dir*200,z:bz};
  const F=g3Formation({ytg:pd.ytg,oc:pd.oc,dc:pd.dc,uc:pd.uc,kind:pd.k==='punt'||pd.k==='ko'?'punt':pd.k==='fg'?'fg':'',ret:pd.k==='punt'||pd.k==='ko'?Math.abs(pd.x1-x0)+(pd.tb?0:3):0});
  // everyone to their spot for this call (special teams and a new formation cut straight there)
  const set=(rs,list,sgn,bk)=>rs.forEach((p,i)=>{const[a,l,s]=list[i],tx=X(a),tz=Z(l);if(p.snap){p.x=p.tx;p.z=p.tz}p.wp=[[0,spec?tx:p.x,spec?tz:p.z]];p.sv=[];p.wi=0;p.si=0;p.look=sgn>0?fwd:bwd;p.face=sgn*dir*Math.PI/2;p.bulk=bk[i];p.fdir=1;p.bv=null;p.wrap=null;
    if(spec){p.tx=tx;p.tz=tz;p.snap=1;g3SetState(p,s)}else if(Math.hypot(tx-p.x,tz-p.z)>.3){p.wp.push([tS-.08,tx,tz]);if(p.state!==s)st(p,tS-.2,s)}else if(p.state!==s)g3SetState(p,s)});
  set(O,F.off,1,G3BULK.o);set(D,F.def,-1,G3BULK.d);
  const QB=O[0],RB=O[1],C=O[8],OL=O.slice(6),DL=D.slice(6,10),k=pd.k,uc=!!pd.uc&&k!=='punt'&&k!=='fg'&&k!=='ko',qa0=uc?-1.3:-4.6,TM=A.tm;let tT=2.4,carrier=null,fin=null;
  const snapTo=(p,T)=>{A.ball.push({t:0,k:'rest',x:X(.15),y:.2,z:Z(0)},{t:tS,k:'fly',to:{p},T,h:T>.3?.9:.25},{t:tS+T,k:'held',p})};
  // pursuit: defenders converge on [a,l] at tT; the closest one who can get there makes the tackle (unless it is a score)
  const pursue=(list,t0,a,l,tT2,score)=>{const tx=X(a),tz=Z(l),c=list.map(p=>{cut(p,t0);const w=last(p);return{p,d:Math.hypot(w[1]-tx,w[2]-tz)}}).sort((m,n)=>m.d-n.d);let tk=null,gang=0;
    c.forEach((m,r)=>{const p=m.p,dtm=Math.max(.12,tT2-t0),ok=m.d/dtm<=10.5,w=last(p);st(p,t0,'run');
      if(!score&&!tk&&(ok||r===c.length-1||r>=2)){tk=p;const ang=Math.atan2(w[2]-tz,w[1]-tx);p.wp.push([tT2-.18,tx+Math.cos(ang)*1.6,tz+Math.sin(ang)*1.6],[tT2,tx+Math.cos(ang)*.55,tz+Math.sin(ang)*.55]);st(p,tT2-.24,'tackle');return}
      // the next man in finishes it: a second body on the pile
      if(!score&&tk&&!gang&&m.d/(dtm+.15)<=10.5){gang=1;const ang=Math.atan2(w[2]-tz,w[1]-tx)+(rnd()-.5)*.6;p.wp.push([tT2+.1,tx+Math.cos(ang)*.9,tz+Math.sin(ang)*.9]);st(p,tT2-.08,'tackle');return}
      const off=score?2.4+r*1.5:1.2+r*.9,ang=p.seed*6.28,gx=tx-(score?dir*off:Math.cos(ang)*off),gz=tz+(score?(p.seed-.5)*r*2:Math.sin(ang)*off),dd=Math.hypot(gx-w[1],gz-w[2]),ta=tT2+(score?.2:.12+r*.16),f=Math.min(1,8.6*(ta-t0)/Math.max(.1,dd));
      p.wp.push([ta,w[1]+(gx-w[1])*f,w[2]+(gz-w[2])*f]);st(p,ta+.25,score?'dej':'stand')});return tk};
  const route=(p,pts,v,tStart,cap)=>{let t=tStart,w=last(p),L=0;const xs=pts.map(([a,l])=>[X(a),Z(l)]);let px=w[1],pz=w[2];for(const q of xs){L+=Math.hypot(q[0]-px,q[1]-pz);px=q[0];pz=q[1]}
    if(cap&&L/v>cap)v=L/cap;px=w[1];pz=w[2];for(const q of xs){t+=Math.hypot(q[0]-px,q[1]-pz)/v;p.wp.push([t,q[0],q[1]]);px=q[0];pz=q[1]}return t};
  // a score: the scorer picks one of a handful of celebrations, the nearest team-mates arrive with their own
  const score=(p,t)=>{const w=last(p),lk={x:w[1]+dir*40,z:w[2]+26},sty=['cele','flex','point','bump','glide','kneelp'][Math.floor(rnd()*6)],mates=O.filter(m=>m!==p).map(m=>({m,d:Math.hypot(last(m)[1]-w[1],last(m)[2]-w[2])})).sort((a,b)=>a.d-b.d).slice(0,4);
    let px=w[1],pz=w[2];TM.score=t;A.keys.push(t-.15);
    if(sty==='glide'){const sg=w[2]>0?-1:1;px=cl(w[1]+dir*3.2,-58.6,58.6);pz=cl(w[2]+sg*5.5,-24,24);st(p,t,'glide');p.wp.push([t+1.05,px,pz]);st(p,t+1.05,'cele',{look:lk})}
    else if(sty==='bump'){st(p,t,'cele',{look:lk})}else st(p,t+.02,sty,{look:lk});
    mates.forEach(({m},i)=>{hold(m,t);st(m,t,'run');const ta=t+.9+i*.15;
      if(sty==='bump'&&!i){const sg=last(m)[2]>pz?1:-1;m.wp.push([ta,px,pz+sg*1.15]);st(p,ta-.1,'bump',{look:{x:px,z:pz+sg*30}});st(m,ta-.1,'bump',{look:{x:px,z:pz-sg*30}});st(p,ta+.85,'cele',{look:lk});st(m,ta+.85,'flex',{look:lk});return}
      m.wp.push([ta,px-dir*(1.7+i*.55),pz+(i-1.5)*1.8]);st(m,ta,['cele','flex','cele','point'][(i+Math.floor(rnd()*4))%4],{look:lk})});
    for(const q of D)if(q.state!=='down')st(q,t+.3,'dej');A.cam.push([Math.max(0,t-.45),'hero',{p}]);A.hy.push([t-.2,pd.home?1:.05,pd.home?.05:1]);if(G3.tier===2&&pd.home)A.fx.push([t,'pyro']);A.T=t+2.5};
  // open-field moves on a long gain: a jump cut (the ball carrier jinks sideways and back, the lean comes from the
  // movement) or a stiff-arm that puts a pursuer on the ground. Only the path changes; start, end and tackler stay.
  const posAt=(p,t)=>{const w=p.wp;let i=0;while(i<w.length-1&&w[i+1][0]<=t)i++;const a=w[i],b=w[i+1]||a,k=b===a?0:cl((t-a[0])/(b[0]-a[0]),0,1);return[a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k]};
  const move=(c,t0,t1,pool)=>{if(t1-t0<.9)return;c.wp.sort((m,n)=>m[0]-n[0]);const tm=t0+(t1-t0)*(.35+rnd()*.25),[mx,mz]=posAt(c,tm),[nx,nz]=posAt(c,tm+.1),hx=nx-mx,hz=nz-mz,hl=Math.hypot(hx,hz)||1,ux=hx/hl,uz=hz/hl,sg=rnd()<.5?-1:1;
    const fr=pool.filter(p=>!p.sv.some(e=>e[1]==='tackle'||e[1]==='down'));if(rnd()<.5||!fr.length){/* jump cut */const[ax,az]=posAt(c,tm-.22),[bx,bz]=posAt(c,tm+.28);c.wp=c.wp.filter(w=>w[0]<tm-.22||w[0]>tm+.28);
      c.wp.push([tm-.22,ax,az],[tm,mx-uz*sg*1.5,mz+ux*sg*1.5],[tm+.28,bx,bz]);c.wp.sort((m,n)=>m[0]-n[0]);return}
    // stiff-arm: the nearest free pursuer meets him on the off-hand side and is shoved down
    const d=fr.map(p=>{const q=posAt(p,tm-.5);return{p,d:Math.hypot(q[0]-mx,q[1]-mz)}}).sort((m,n)=>m.d-n.d)[0].p,ox=mx+ux*.35-uz*.85,oz=mz+uz*.35+ux*.85;
    cut(d,tm-.55);st(d,tm-.55,'run');d.wp.push([tm-.02,ox,oz],[tm+.3,ox+ux*.6-uz*.7,oz+uz*.6+ux*.7]);st(d,tm,'down',{fdir:-1});d.wp.push([t1+2,ox+ux*.6-uz*.7,oz+uz*.6+ux*.7]);
    st(c,tm-.3,'stiff');st(c,tm+.28,'carry');A.keys.push(tm)};
  // the line: each blocker has his own technique (punch, anchor, reach ...) so five men never share one pose; rushers bull, rip or swim
  const lineUp=(run,sd)=>{const bvO=run?['push','reach','push','punch','push']:['reach','punch','anchor','push','reach'],o0=Math.floor(rnd()*5);
    OL.forEach((p,i)=>{const[a,l]=AL(p);let bv=i===0||i===4?(run?(rnd()<.5?'reach':'push'):rnd()<.6?'reach':'punch'):bvO[(i+o0)%5];if(i===2&&!run)bv=rnd()<.6?'anchor':'punch';if(bv==='reach')bv=(run&&sd?sd>0:l>0)?'reachR':'reachL';
      st(p,tS,'block',{bv});if(run){mv(p,tS+.5,.25,l+sd*.8);hold(p,tS+.6)}else{mv(p,tS+.55,-2.1-(i===0||i===4?.55:i===2?-.25:0),l*1.05)}});
    DL.forEach((p,i)=>{const[a,l]=AL(p),bv=['push','rip','punch','rip','push'][(i+o0)%5];st(p,tS,'rush');if(run){mv(p,tS+.42,1.25,l+sd*.5);st(p,tS+.42,'block',{bv})}else{mv(p,tS+.5,-.95-(i===0||i===3?.5:0),l);st(p,tS+.5,'block',{bv})}})};
  A.cam.push([0,'bc',{cut:spec}]);
  if(k==='kneel'||k==='spike'){const kn=k==='kneel';snapTo(QB,uc?.09:.2);for(const p of OL)st(p,tS,'block',{bv:'anchor'});for(const p of DL){const[a,l]=AL(p);st(p,tS,'rush');mv(p,tS+.4,kn?.9:.7,l);st(p,tS+.45,'stand')}
    if(kn){/* victory formation: the quarterback drops to a knee behind a tight wall, nobody bothers to rush */mv(QB,tS,qa0,0);mv(QB,tS+.4,qa0-.9,0);st(QB,tS+.3,'kneel');{const[a,l]=AL(RB);hold(RB,tS);st(RB,tS,'stand')}
      for(const p of O)if(p!==QB&&p!==RB&&!OL.includes(p))st(p,tS+.15+p.seed*.2,'stand');for(const p of D)if(!DL.includes(p))st(p,tS+.1+p.seed*.3,'stand');for(const p of OL)st(p,tS+.9,'stand');st(QB,tS+1.25,'stand');A.T=tS+1.6;TM.end=tS+.75}
    else{/* clock play: straight into the turf at his feet */mv(QB,tS,qa0,0);st(QB,tS+.12,'throw',{look:{x:X(8),z:Z(.5)}});A.ball.push({t:tS+.34,k:'fly',to:{x:X(qa0+1.5),y:.15,z:Z(.7)},T:.13,h:0},{t:tS+.47,k:'fly',to:{x:X(qa0+3.4),y:.15,z:Z(1.6)},T:.5,h:1.1,tumble:1});
      for(const p of all)if(p!==QB&&!OL.includes(p)&&!DL.includes(p))st(p,tS+.25+p.seed*.3,'stand');for(const p of OL)st(p,tS+.8,'stand');st(QB,tS+.9,'stand');A.T=tS+1.35;TM.end=tS+.6}
    A.cam.length=0;A.cam.push([0,'bc',{cut:spec}])}
  else if(k==='ko'&&pd.on){/* onside kick: a hard hop off the tee toward one sideline, both front lines dive at it, one man comes up with the ball */
    const K=O[0],tK=TM.kick=.9,sg=rnd()<.5?-1:1,bx=X(11.2),bzz=sg*(12+rnd()*4),tR=tK+1.3,mine=pd.on>0,cand=[];
    for(const p of O){const z0=cl((p.j-5)*4.6,-24,24);p.wp=[[0,X(-1-(p.j===0?5:0)),z0]];p.tx=p.wp[0][1];p.tz=z0;p.snap=1;g3SetState(p,'stand');st(p,p.j?.5:.1,'run');if(p.j){const d2=Math.abs(z0-bzz);cand.push({p,d:d2+2.5,o:1});p.wp.push([tK-.05,X(-.6),z0],[tR-.1+Math.min(.5,d2*.03),bx-dir*(1+p.seed*2.2)-dir*Math.min(5,d2*.12),bzz+(z0-bzz)*.22+(p.seed-.5)*1.6])}}
    D.forEach((p,i)=>{const fr=i>0&&i<7,a=!i?46:fr?11.5:24,z=!i?0:fr?cl((i-3.5)*7.6,-23,23):cl((i-8.5)*11,-22,22);p.wp=[[0,X(a),z]];p.tx=X(a);p.tz=z;p.snap=1;g3SetState(p,'stand');if(!i)return;st(p,tK+.1,'run');const d2=Math.abs(z-bzz);if(fr)cand.push({p,d:d2,o:0});p.wp.push([tK+.1,X(a),z],[tR-.1+Math.min(.5,d2*.03)+(fr?0:.35),bx+dir*(1+p.seed*2)+dir*(fr?0:3.5),bzz+(z-bzz)*.22+(p.seed-.5)*1.6])});
    K.wp.push([tK,X(-.4),0],[tR+.4,X(5),bzz*.3]);st(K,tK-.3,'kick');st(K,tK+.3,'run');
    A.ball.push({t:0,k:'rest',x:X(0),y:.25,z:0},{t:tK-.02,k:'fly',from:{x:X(0),y:.3,z:0},to:{x:X(6),y:.2,z:bzz*.52},T:.45,h:.5,tumble:1},{t:tK+.43,k:'fly',to:{x:bx,y:.9,z:bzz},T:tR-tK-.45,h:2.8,tumble:1});
    cand.sort((m,n)=>m.d-n.d);const W=(cand.find(c=>!!c.o===mine)||cand[0]).p,near=cand.filter(c=>c.p!==W).slice(0,4);
    W.wp=W.wp.filter(w=>w[0]<tR-.3);W.wp.push([tR,bx,bzz]);st(W,tR-.22,'tackle');st(W,tR,'down',{fdir:1});A.ball.push({t:tR,k:'held',p:W});TM.hit.push(tR);TM.res=tR+.15;A.keys.push(tR-.2);
    near.forEach((c,i)=>{const p=c.p,an=i*1.7+.6;p.wp=p.wp.filter(w=>w[0]<tR-.3);p.wp.push([tR+.08+i*.07,bx+Math.cos(an)*1.25,bzz+Math.sin(an)*1.25]);st(p,tR-.15+i*.07,'tackle');st(p,tR+.1+i*.07,'down',{fdir:1})});
    for(const p of all){if(p===W||near.some(c=>c.p===p)||p===D[0])continue;const us=O.includes(p)===mine;st(p,tR+.55+p.seed*.3,us?(p.seed<.5?'cele':'point'):'dej')}
    A.hy.push([tR,(mine?pd.home:!pd.home)?1:.1,(mine?!pd.home:pd.home)?.8:.1]);A.cam.length=0;A.cam.push([0,'wide',{cut:1}]);A.T=tR+1.7;TM.end=tR+.5}
  else if(k==='fs'){const p=OL[1+Math.floor(rnd()*3)],[a,l]=AL(p);st(p,.3,'block');mv(p,.3,a,l);mv(p,.5,a+1.3,l);TM.end=1;for(const q of all)if(q!==p)st(q,.75+q.seed*.3,'stand');st(p,.9,'dej');A.ball.push({t:0,k:'rest',x:X(.15),y:.2,z:Z(0)});A.T=1.15}
  else if(k==='run'){const out=pd.oc==='ro',sd=out?(Math.abs(bz)>2.5?(bz*dir>0?-1:1):(rnd()<.5?-1:1)):(rnd()<.5?-1:1),hole=out?sd*11.5:(rnd()-.5)*3.4,yE=pd.td?pd.ytg+5:pd.y,tH=tS+.52,v=out?8:7.5;
    snapTo(QB,uc?.09:.2);st(QB,tS+.2,'run');mv(QB,tS,qa0,0);mv(QB,tH,uc?-4.6:-5.5,out?sd*1.2:hole*.2);mv(QB,tH+1,-7.5,-sd*3.2);st(QB,tH+1.05,'stand');
    hold(RB,tS);st(RB,tS,'run');mv(RB,tH,uc?-5:-5.9,out?sd*1.8:hole*.3);st(RB,tH,'carry');A.ball.push({t:tH,k:'held',p:RB});
    const lf=out?sd*(11.5+rnd()*4):hole+(rnd()-.5)*Math.min(12,Math.max(0,yE)*.6),pts=yE<=0?[[yE,out?sd*7:hole]]:out?[[-3.4,sd*7],[Math.min(.6,yE),sd*11.5],[yE,lf]]:[[Math.min(-.8,yE),hole],[Math.min(yE,3.2),hole*1.15],[yE,lf]];
    tT=route(RB,pts,v,tH,3.5);carrier=RB;fin=[yE,pts[pts.length-1][1]];
    lineUp(1,out?sd:0);for(const p of OL){const[a,l]=AL(p);mv(p,Math.max(tT,tS+1),out?.8:1.9,l+(out?sd*2.8:0))}
    if(out){/* the back-side guard pulls: down the line behind the centre, then up into the alley */const pg=sd>0?OL[1]:OL[3],w0=pg.wp[0],l0=(w0[2]-bz)*dir;pg.wp.length=1;pg.sv=pg.sv.filter(e=>e[0]<tS);st(pg,tS,'run');pg.wp.push([tS,w0[1],w0[2]],[tS+.5,X(-1.9),Z(l0+sd*3.4)],[tS+1.05,X(Math.min(1.2,Math.max(-.5,yE))),Z(sd*9.5)]);st(pg,tS+1.05,'block',{bv:'punch'});pg.wp.push([Math.max(tT,tS+1.3),X(Math.min(2.6,Math.max(0,yE))),Z(sd*11)])}for(const p of DL){const[a,l]=AL(p);mv(p,Math.max(tT,tS+1),out?1.9:3,l+(out?sd*2.6:0))}
    {const p=O[5],[a,l]=AL(p);st(p,tS,'block');mv(p,tS+.6,1.2,l+(out?sd*1.5:0));mv(p,Math.max(tT,tS+1),3,l+(out?sd*3:0))}
    for(const i of[2,3,4]){const p=O[i],[a,l]=AL(p),c=D[i];st(p,tS,'run');mv(p,tS+1,4.2,l);st(p,tS+1,'block');hold(c,tS+.3);st(c,tS+.3,'bp');c.wp.push([tS+1,X(5.4),last(c)[2]])}
    const pool=[D[0],D[1],D[5],D[10],D[2],D[3],D[4]].concat(yE<5?DL:[]),tk=pursue(pool,tS+.4,fin[0],fin[1],tT,pd.td);if(yE>=10||pd.td)move(RB,tH+.6,tT,pool);
    TM.hit.push(tT);if(pd.td)score(RB,tT);else{A.keys.push(tT);st(RB,tT,'down',{fdir:1});A.T=tT+(pd.y<=2?.5:.65);
      if(pd.fum){const bx=X(yE+1.6),bzz=Z(fin[1]+(rnd()<.5?-2:2)),rec=pool.find(p=>p!==tk)||tk;A.ball.push({t:tT,k:'fly',to:{x:bx,y:.2,z:bzz},T:.5,h:1.6,tumble:1});rec.wp.push([tT+.75,bx-dir*.4,bzz]);st(rec,tT+.5,'tackle');A.ball.push({t:tT+.8,k:'held',p:rec});
        for(const q of D)if(q!==rec&&q!==tk)st(q,tT+1.1,q.seed>.6?'flex':q.seed<.25?'point':'cele');A.hy.push([tT+.4,pd.home?.1:1,pd.home?1:.1]);TM.to=tT+.8;A.keys.push(tT+.3);A.T=tT+1.9}}
    }
  else if(k==='pass'||k==='int'||k==='sack'){const oc=pd.oc,qa=oc==='ps'?(uc?-4.4:-6.4):(uc?-6.6:-8.2),tR=tS+(oc==='ps'?.7:oc==='pd'?1.15:1.2),wts=oc==='pd'?[40,30,18,8,4]:oc==='pa'?[34,28,18,20,0]:[28,22,15,18,17],recs=[O[2],O[3],O[4],O[5],RB];
    let x=rnd()*100,ti=0;for(let i=0;i<5;i++){x-=wts[i];if(x<=0){ti=i;break}}const tg=recs[ti];
    snapTo(QB,uc?.09:.26);st(QB,tS+.2,'drop');mv(QB,tS,qa0,0);QB.look=fwd;lineUp(0,0);
    if(oc==='pa'){hold(RB,tS);st(RB,tS,'run');mv(RB,tS+.5,uc?-4.2:-5.6,.9);mv(RB,tS+1.15,-3.2,3.6);st(RB,tS+1.15,'block',{bv:'punch'});mv(QB,tS+.5,uc?-3.6:-5.6,-.4)}
    else if(tg!==RB){hold(RB,tS);st(RB,tS+.1,'block',{bv:'anchor'});mv(RB,tS+.6,uc?-4.8:-5.6,2.6)}
    OL.forEach((p,i)=>{const[a,l]=AL(p);mv(p,tR+.2,-3.1-(i===0||i===4?.7:i===2?-.3:0)+(p.seed-.5)*.5,l*.92)});DL.forEach((p,i)=>{const[a,l]=AL(p);mv(p,tR+.2,-1.95-(i===0||i===3?.7:0)+(p.seed-.5)*.4,l*.9)});
    if(pd.dc==='bz'){const b=D[1];hold(b,tS);st(b,tS,'rush');mv(b,tS+.7,-1,-1.2);mv(b,tR+.1,qa+2.6,-1.6);st(b,tS+.9,'block',{bv:'rip'})}
    if(k==='sack'){const ys=Math.min(-2,pd.y);tT=tS+1.2+rnd()*.35;mv(QB,tS+.75,Math.min(qa,ys-.8),0);const ql=(rnd()-.5)*3.4;mv(QB,tT,ys,ql);st(QB,tT,'down',{fdir:-1});
      const sk=pd.dc==='bz'&&rnd()<.6?D[1]:rnd()<.5?D[6]:D[9],[a,l]=AL(sk);sk.wp.length=Math.min(sk.wp.length,2);sk.sv=sk.sv.filter(e=>e[0]<=tS);hold(sk,tS);st(sk,tS,'rush');mv(sk,tS+.7,-1.4,l*1.5);mv(sk,tT,ys+.4,ql);st(sk,tT-.2,'tackle');TM.hit.push(tT);TM.big=tT;A.keys.push(tT);A.T=tT+.75;A.hy.push([tT,pd.home?.1:.8,pd.home?.8:.1])}
    else mv(QB,tS+(tR-tS)*.72,qa,0);
    // routes
    const air=k==='int'?pd.air:pd.inc?(oc==='pd'?ri(22,36):oc==='pa'?ri(10,18):ri(3,8)):pd.td?(pd.y>34?pd.y-ri(3,10):pd.y+3.5):oc==='ps'?Math.min(pd.y,Math.max(1,pd.y-ri(0,4))):Math.min(pd.y,Math.max(oc==='pd'?12:7,pd.y-ri(0,6)));
    const ac=Math.min(pd.td&&air>=pd.y-1.5?pd.y+3.5:air,pd.ytg+7.5),l0s=recs.map(p=>AL(p)[1]),tgl=l0s[ti],inw=tg===RB?(rnd()<.5?-1:1):-Math.sign(tgl||1);
    const lc=cl(tg===RB?inw*(6+rnd()*4):oc==='ps'?tgl+inw*ri(3,6)*(rnd()<.75?1:-.5):oc==='pd'?tgl+inw*rnd()*7:tgl+inw*(5+rnd()*7),-24-bz*dir,24-bz*dir);
    TM.thr=k==='sack'?null:tR;const qx=X(k==='sack'?-7:qa),flight=cl(Math.hypot(X(ac)-qx,Z(lc)-Z(0))/26,.4,1.45),tC=tR+flight;
    recs.forEach((p,i)=>{if(p===RB&&(oc==='pa'||tg!==RB))return;const[a,l]=AL(p),sg=-Math.sign(l||1);hold(p,tS);st(p,tS,'run');
      if(p===tg&&k!=='sack'){const av=tC-tS;if(ac>2.5)p.wp.push([tS+av*.52,X(ac*.58),Z(l+(lc-l)*.12)]);else p.wp.push([tS+av*.5,X(Math.max(.4,ac*.5)),Z(l+(lc-l)*.5)]);p.wp.push([tC,X(ac),Z(lc)])}
      else{const dp=oc==='pd'?16+i*3:oc==='pa'?11+i*2:5+i*1.5,br=i%2?sg*7:-sg*4;route(p,[[dp*.6,l],[dp,l+br*.3],[dp+3,l+br]],7.6,tS)}});
    // coverage: corners shadow their man, safeties and linebackers sink then break on the ball
    [2,3,4].forEach(i=>{const w=O[i],c=D[i];hold(c,tS);st(c,tS,'bp');st(c,tS+.95,'run');const sgl=Math.sign(AL(w)[1]||1);w.wp.forEach((q,n)=>{if(q[0]<=tS)return;const cu=n>=w.wp.length-1?(w===tg&&k==='int'?0:1.5):2.4;c.wp.push([q[0]+.1,cl(q[1]+dir*cu,-59,59),q[2]-dir*sgl*.9])})});
    for(const i of[0,10,1,5]){const p=D[i];if(p.sv.some(e=>e[1]==='rush'))continue;const[a,l]=AL(p);hold(p,tS);st(p,tS,'bp');mv(p,tS+1,Math.min(a+(i===1||i===5?3:4.5),pd.ytg+7),l*.9)}
    if(k!=='sack'){TM.cat=tC;A.keys.push(tC);st(QB,tR-.27,'throw');st(QB,tR+.35,'stand');QB.look={x:X(ac),z:Z(lc)};A.cam.push([tR-.1,'bc',{wide:1,to:{x:X(ac),z:Z(lc)}}]);
      const cov=[D[0],D[10],D[1],D[5],D[2],D[3],D[4]].filter(p=>!p.sv.some(e=>e[1]==='rush'));
      if(k==='int'){const cands=cov.map(p=>({p,d:Math.hypot(last(p)[1]-X(ac),last(p)[2]-Z(lc))})).sort((m,n)=>m.d-n.d),db=(ti<3?D[2+ti]:cands[0].p);
        db.wp=db.wp.filter(q=>q[0]<tR-.2);hold(db,Math.max(tS,tR-.25));db.wp.push([tC,X(ac)-dir*.7,Z(lc)]);st(db,tC-.3,'catch');db.look={x:qx,z:Z(0)};st(tg,tC-.28,'catch');
        A.ball.push({t:tR,k:'fly',to:{p:db},T:flight,h:cl(flight*flight*2.7,.4,7)},{t:tC,k:'held',p:db});A.hy.push([tC,pd.home?.1:1,pd.home?1:.1]);
        if(pd.p6){st(db,tC+.1,'carry');const gx=-dir*55.5,dd=Math.abs(gx-X(ac)),T2=cl(dd/10,1.4,3.6);db.wp.push([tC+T2,gx,Z(lc*.6)]);st(db,tC+T2,db.seed>.5?'flex':'point');TM.score=tC+T2;A.keys.push(tC+T2-.1);for(const q of D)if(q!==db){hold(q,tC+.2);st(q,tC+.2,'run');q.wp.push([tC+T2+.4,cl(last(q)[1]+(gx-last(q)[1])*.75,-59,59),last(q)[2]*.8]);st(q,tC+T2+.4,'cele')}
          for(const q of O){hold(q,tC+.3);st(q,tC+.3,'run');q.wp.push([tC+T2,cl(last(q)[1]+(gx-last(q)[1])*.5,-59,59),last(q)[2]]);st(q,tC+T2+.2,'dej')}A.cam.push([tC+.5,'ez',{p:db,rev:1}],[tC+T2-.4,'hero',{p:db,rev:1}]);if(G3.tier===2&&!pd.home)A.fx.push([tC+T2,'pyro']);A.T=tC+T2+1.8}
        else{st(db,tC+.12,'carry');const ex=cl(pd.xn,-58.5,58.5);db.wp.push([tC+.55,pd.air>pd.ytg?X(ac)-dir*.5:ex,Z(lc)+1]);st(db,tC+.55,pd.air>pd.ytg?'kneel':'down',{fdir:1});hold(tg,tC);tg.wp.push([tC+.5,last(db)[1]+dir*.8,last(db)[2]]);st(tg,tC+.3,'tackle');
          for(const q of D)if(q!==db)st(q,tC+.9,q.seed>.6?'flex':'cele');TM.hit.push(tC+.55);A.T=tC+1.6}}
      else if(pd.inc){const def=rnd()<.45,bx=X(ac+(def?-.6:2.6)),bzz=Z(lc+(def?0:(rnd()-.5)*4)),lay=!def&&rnd()<.5;st(tg,tC-.3,'catch');tg.look={x:qx,z:Z(0)};
        /* an overthrow: half the time he lays out for it and comes up empty on the turf */if(lay){const w=last(tg);tg.wp.push([tC+.25,w[1]+(bx-w[1])*.6,w[2]+(bzz-w[2])*.6]);st(tg,tC-.12,'tackle')}else st(tg,tC+.45,'dej');
        if(def){const db=ti<3?D[2+ti]:cov[0];st(db,tC-.28,'catch');db.wp.push([tC,X(ac)+dir*.2,Z(lc)])}
        A.ball.push({t:tR,k:'fly',to:{x:bx,y:def?2:(1.1+rnd()*1.6),z:bzz},T:flight,h:cl(flight*flight*2.7,.4,7)},{t:tC,k:'fly',to:{x:bx+dir*(def?-1.5:3.4),y:.2,z:bzz+(rnd()-.5)*3},T:.5,h:def?1.1:.3,tumble:1});A.T=tC+.7}
      else{const yE=pd.td?Math.max(ac+1.5,pd.ytg+4.5):pd.y;st(tg,tC-.3,'catch');tg.look={x:qx,z:Z(0)};st(tg,tC+.12,'carry');A.ball.push({t:tR,k:'fly',to:{p:tg},T:flight,h:cl(flight*flight*2.7,.3,7)},{t:tC,k:'held',p:tg});
        const lf=cl(lc+(rnd()-.5)*Math.min(9,Math.max(0,yE-ac)*.7),-24-bz*dir,24-bz*dir);tT=yE-ac>.4?route(tg,[[yE,lf]],8.3,tC,2.7):tC+.22;carrier=tg;fin=[yE,yE-ac>.4?lf:lc];
        const pool=cov.concat(pd.y<4?[D[6],D[9]]:[]);pursue(pool,Math.min(tC-.05,tR+.25),fin[0],fin[1],tT,pd.td);if(yE-ac>=8)move(tg,tC+.3,tT,pool);/* the secondary breaks on the throw, so someone is there to make the tackle */
        if(pd.td)score(tg,Math.max(tT,tC+.25));else{TM.hit.push(tT);if(tT-tC>.8)A.keys.push(tT);st(tg,tT,'down',{fdir:1});A.T=tT+.65}
        }}}
  else if(k==='punt'||(k==='ko'&&!pd.on)){const P2=O[0],R=D[0],ko=k==='ko',tK=TM.kick=ko?.9:tS+.5+.62,x1=pd.x1,ret=pd.tb?0:Math.min(ko?10:3.5,Math.abs(60*dir-x1)-.5),xc=cl(x1+dir*ret,-59.3,59.3),dist=Math.abs(xc-x0),T=cl(dist/(ko?27:21),1.5,2.5),tC=tK+T;
    if(ko){for(const p of O){p.wp=[[0,X(-1-(p.j===0?5:0)),cl((p.j-5)*4.6,-24,24)]];p.tx=p.wp[0][1];p.tz=p.wp[0][2];p.snap=1;g3SetState(p,'stand');st(p,p.j?.5:.1,'run');if(p.j)p.wp.push([tC+ret/8+.2,cl(x1-dir*(2+p.seed*9),-59,59),cl(p.wp[0][2]*.55+(p.seed-.5)*8,-24,24)])}
      D.forEach((p,i)=>{if(!i)return;const a=i<6?12:26,z=cl(((i<6?i-3:i-8)*8.5),-23,23);p.wp=[[0,X(a),z]];p.tx=X(a);p.tz=z;p.snap=1;g3SetState(p,'stand');st(p,tK+.2,'run');p.wp.push([tK+.2,X(a),z],[tC,cl(xc-dir*(8+(i%4)*3),-59,59),z*.5]);st(p,tC,'block')});
      P2.wp.push([tK,X(-.4),0]);st(P2,tK-.3,'kick');A.ball.push({t:0,k:'rest',x:X(0),y:.25,z:0})}
    else{snapTo(P2,.5);st(P2,tS+.5,'stand');st(P2,tK-.3,'kick');mv(P2,tK,-12.6,0);
      for(const i of[4,5,6,7,8,9,10]){const p=O[i],[a,l]=AL(p);st(p,tS,'block');mv(p,tS+.7,-1.6,l);st(p,tK+.25,'run');p.wp.push([tC+.5,cl(x1-dir*(4+p.seed*10),-59,59),cl(Z(l)*1.8+(p.seed-.5)*6,-24,24)])}
      {const p=O[1];st(p,tS,'block');st(p,tK+.3,'run');p.wp.push([tK+.3,p.wp[0][1],p.wp[0][2]],[tC+.6,cl(x1-dir*9,-59,59),0])}
      for(const i of[5,6,7,8,9,10]){const p=D[i],[a,l]=AL(p),go=tK+.25+p.seed*.3;st(p,tS,'rush');mv(p,tS+.6,-.4,l);st(p,tS+.6,'block');mv(p,tK,-2.8+(p.seed-.5)*1.2,l*.8);hold(p,go);st(p,go,'run');/* they peel back one by one and spread into a return wall */p.wp.push([tC,cl(last(p)[1]+(xc-last(p)[1])*(.38+p.seed*.18),-59,59),cl(last(p)[2]*1.7+(p.seed-.5)*5,-24,24)])}
      for(const i of[1,4]){const p=D[i];st(p,tK,'run');hold(p,tK);p.wp.push([tC,cl(xc-dir*9,-59,59),last(p)[2]]);st(p,tC,'block')}
      for(const i of[2,3]){const c=D[i];st(c,tS,'bp');st(c,tS+.8,'run');hold(c,tS);c.wp.push([tC,cl(xc-dir*4,-59,59),last(c)[2]*.6])}}
    for(const i of[2,3]){const p=O[i];st(p,ko?.5:tS,'run');hold(p,ko?.5:tS);p.wp.push([tC+(ret?ret/8+.05:.3),x1-dir*.6,last(p)[2]*.12+(i===2?-.8:.8)]);if(ret)st(p,tC+ret/8-.12,'tackle')}
    A.ball.push({t:tK-.02,k:'fly',from:{x:X(ko?0:-12),y:.7,z:0},to:pd.tb?{x:xc,y:.2,z:0}:{p:R},T,h:cl(dist*.24+4,9,22),tumble:ko});
    hold(R,tK+.3);st(R,tK+.3,'run');R.wp.push([tC-.25,xc,0]);R.look={x:x0,z:0};
    if(pd.tb){st(R,tC-.4,'stand');A.ball.push({t:tC,k:'fly',to:{x:cl(xc+dir*5,-66,66),y:.2,z:1.5},T:.6,h:1.2,tumble:1});A.T=tC+.75}
    else{st(R,tC-.4,'catch');A.ball.push({t:tC,k:'held',p:R});st(R,tC+.1,'carry');R.wp.push([tC+ret/8+.05,x1,ret>2?(rnd()-.5)*5:0]);st(R,tC+ret/8+.05,'down',{fdir:1});TM.hit.push(tC+ret/8+.05);A.T=tC+ret/8+.7}
    A.cam.push([tK-.2,'wide',{}])}
  else if(k==='fg'){const Hd=O[0],K=O[1],tHd=tS+.36,tK=TM.kick=tHd+.42,dist=pd.dist,good=pd.good,short=!good&&rnd()<.3&&dist>38,gx=dir*60,T=cl(dist/27,1.05,1.75),bx=X(-7),sz=good?(rnd()-.5)*3.6:(rnd()<.5?-1:1)*(4.2+rnd()*2.5);
    A.ball.push({t:0,k:'rest',x:X(.15),y:.2,z:Z(0)},{t:tS,k:'fly',to:{x:bx,y:.25,z:Z(0)},T:.34,h:.5},{t:tK,k:'fly',to:{x:short?gx-dir*5:gx+dir*8,y:short?.2:.3,z:short?sz*.4:sz*1.25},T:short?T:T*(1+8/Math.max(20,dist)),h:short?dist*.16:dist*.29+3,tumble:1});
    st(K,tS+.3,'run');mv(K,tK-.05,-7.5,-.5);st(K,tK-.24,'kick');st(K,tK+.5,'stand');K.look={x:gx,z:0};
    for(const i of[2,3,4,5,6,7,8,9,10]){const p=O[i],[a,l]=AL(p);st(p,tS,'block');mv(p,tS+.5,-.9,l)}
    for(const i of[2,3,5,6,7,8,9,10]){const p=D[i],[a,l]=AL(p);st(p,tS,'rush');mv(p,tS+.5,.2,l);st(p,tS+.5,'block');mv(p,tK,-.6,l*.9)}
    for(const i of[1,4]){const p=D[i];st(p,tK-.2,'catch')}
    const tE=tK+T;TM.res=tE;A.keys.push(tE-.25);if(good){st(K,tE,'cele');st(Hd,tE,'cele');for(const i of[6,7,8,9,10])st(O[i],tE+.2,'cele')}else{st(K,tE,'dej');for(const i of[6,7,8,9])st(D[i],tE+.1,'cele')}
    A.hy.push([tE-.1,(good?pd.home:!pd.home)?1:.05,(good?!pd.home:pd.home)?1:.05]);A.cam.length=0;A.cam.push([0,'fg',{cut:1}]);A.T=tE+.85}
  if(carrier&&fin){A.zEnd=Z(fin[1]);if(!pd.td&&!pd.fum&&pd.y>=12)A.hy.push([tT-.5,pd.home?.75:.1,pd.home?.1:.6])}
  if(k==='pass'&&!pd.inc&&!pd.td&&pd.y>=15)A.hy.push([A.T-1.4,pd.home?.75:.1,pd.home?.1:.6]);
  for(const p of all){p.wp.sort((m,n)=>m[0]-n[0]);p.sv.sort((m,n)=>m[0]-n[0])}A.ball.sort((m,n)=>m.t-n.t);A.cam.sort((m,n)=>m[0]-n[0]);A.hy.sort((m,n)=>m[0]-n[0]);
  A.T=Math.min(A.T,pd.td||pd.p6?9.6:7.5);TM.end=TM.end||A.T;{const f=g3Spd()==='f',big=pd.td||pd.p6||pd.fum||k==='int',sc=pd.td||pd.p6;A.rate=Math.max(f?2.6:1.6,A.T/(f?(sc?2.1:big?1.8:1.15):(sc?3.7:big?2.9:1.9)))}/* game speed: plays are capped at about 1.9 s (normal) / 1.15 s (fast) of real time, scores and turnovers a little more */G3.los.visible=!spec||k==='fg';G3.ltg.visible=G3.ltg.visible&&!spec;G3.anim=A;G3.F={x0,bz,dir};g3ShowStart(g,A);g3PlayStep(0)}
function g3PlayStep(dt){const A=G3.anim;if(!A)return;A.t+=dt;const t=A.t;g3ShowStep(A,t);
  for(const p of G3.P.rigs){const w=p.wp;if(!w)continue;while(p.wi<w.length-2&&w[p.wi+1][0]<=t)p.wi++;const a=w[p.wi],b=w[Math.min(p.wi+1,w.length-1)];
    if(t>=b[0]||a===b){p.tx=b[1];p.tz=b[2]}else if(t<=a[0]){p.tx=a[1];p.tz=a[2]}else{const k=(t-a[0])/(b[0]-a[0]);p.tx=a[1]+(b[1]-a[1])*k;p.tz=a[2]+(b[2]-a[2])*k}
    while(p.si<p.sv.length&&p.sv[p.si][0]<=t){const e=p.sv[p.si++];g3SetState(p,e[1],e[2])}
    // a tackler closing in wraps the man with the ball where he actually is, so the hit always connects
    const bc=G3.bs&&G3.bs.k==='held'?G3.bs.p:null;if(bc&&bc!==p&&p.state==='tackle'&&bc.team!==p.team&&G3.t-p.st0<.45){const ddx=bc.x-p.tx,ddz=bc.z-p.tz,dd=Math.hypot(ddx,ddz);
      if(dd<3.2&&dd>.01){const k=g3S(g3K(G3.t-p.st0,0,.3)),gap=.5*(p.bulk+bc.bulk)*.5;p.tx+=(ddx-ddx/dd*gap)*k;p.tz+=(ddz-ddz/dd*gap)*k;p.wrap=bc}}}
  // ball
  while(A.bi<A.ball.length&&A.ball[A.bi].t<=t){const e=A.ball[A.bi++],b=G3.bs,o={k:e.k,p:e.p,x:b.x,y:b.y,z:b.z,spin:b.spin||0,yaw:b.yaw||0};
    if(e.k==='rest'){o.x=e.x;o.y=e.y;o.z=e.z}else if(e.k==='fly'){if(e.from){o.x=e.from.x;o.y=e.from.y;o.z=e.from.z}o.t0=e.t;o.T=e.T;o.h=e.h;o.to=e.to;o.fx=o.x;o.fy=o.y;o.fz=o.z;o.tumble=e.tumble}G3.bs=o}
  const b=G3.bs;if(b.k==='fly'){const k=cl((t-b.t0)/b.T,0,1),to=b.to,tx=to.p?to.p.hand.x:to.x,ty=to.p?to.p.hand.y+.1:to.y,tz=to.p?to.p.hand.z:to.z;
    b.x=b.fx+(tx-b.fx)*k;b.z=b.fz+(tz-b.fz)*k;b.y=b.fy+(ty-b.fy)*k+b.h*4*k*(1-k);b.yaw=Math.atan2(-(tz-b.fz),tx-b.fx);b.pitch=Math.atan2((ty-b.fy)/Math.max(1,Math.hypot(tx-b.fx,tz-b.fz))+b.h*4*(1-2*k)/Math.max(1,Math.hypot(tx-b.fx,tz-b.fz)),1)}
  while(A.ci<A.cam.length&&A.cam[A.ci][0]<=t){const e=A.cam[A.ci++];if(!A.rep)g3Cam(e[1],e[2])}
  while(A.hi<A.hy.length&&A.hy[A.hi][0]<=t){const e=A.hy[A.hi++];G3.hyT=[e[1],e[2]]}
  while(A.fi<A.fx.length&&A.fx[A.fi][0]<=t){const e=A.fx[A.fi++];if(e[1]==='pyro')g3Pyro(A.pd.dir*(A.pd.k==='int'?-1:1))}
  if(t>=A.T)g3End(0)}
function g3End(skip){const A=G3.anim;if(!A)return;G3.anim=null;const pd=A.pd;g3ShowEnd(A,skip);if(A.rep){G3.bz=A.bzKeep;for(const p of G3.P.rigs){p.wp=p.sv=null}if(S&&S.live){try{g3Place(S.live);g3Overlay()}catch(e){}}return}G3.bz=A.zEnd!=null&&pd.k!=='int'&&!pd.td&&!pd.fum?cl(A.zEnd,-6.2,6.2):pd.k==='fs'||pd.k==='sack'||(pd.k==='pass'&&pd.inc)?G3.bz||0:0;
  for(const p of G3.P.rigs){p.wp=p.sv=null}
  if(A.lock){g3Unbusy();try{render()}catch(e){}g3RpAuto(skip)}else if(S&&S.live){try{g3Place(S.live)}catch(e){}}}
