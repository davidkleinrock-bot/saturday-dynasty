/* ---------- 3D game day: broadcast camera, weather, crowd energy, pyro, entrance ---------- */
function g3Cam(mode,o){o=o||{};G3.cm={mode,o,t0:G3.t};if(o.cut||!G3.cc)G3.camCut=1}
function g3CamStep(dt){const cam=G3.cam,cm=G3.cm||(G3.cm={mode:'bc',o:{},t0:0}),o=cm.o,t=G3.t-cm.t0,b=G3.bs,F=G3.F||{x0:0,bz:0,dir:1},V=THREE.Vector3;
  const cc=G3.cc||(G3.cc={p:new V(0,24,60),l:new V(0,1,0),f:20}),d=G3.cd||(G3.cd={p:new V(),l:new V(),f:20}),f=G3.camF||(G3.camF={x:F.x0,z:F.bz});
  const live=!!G3.anim,to=live&&cm.mode==='bc'&&o.to&&b.k==='fly'?o.to:null,car=live&&b.k==='held'&&b.p?b.p:null,A=G3.anim,rr=live&&!A.rep?Math.max(1,A.rate||1):1;/* follow in play time: plays run faster than real time */
  // lead room: look ahead of a moving ball carrier (and a little downfield of the snap, so the line stays in the picture)
  const ld=G3.camLd||(G3.camLd={x:0}),past=car?(car.x-F.x0)*F.dir:0,ldT=car?cl((car.vx||0)*.42,-6,6)+(A&&A.t<A.tm.snap+.9?F.dir*2.2:0):to?0:live?F.dir*1.5:0;ld.x+=(ldT-ld.x)*(G3.camCut?1:1-Math.exp(-dt*2.6*rr));
  const fx=to?b.x*.35+to.x*.65:live?b.x+ld.x:F.x0+F.dir*2.5,fz=to?to.z*.8+b.z*.2:live?b.z:F.bz,kf=G3.camCut?1:1-Math.exp(-dt*(live?4.2*rr:3));f.x+=(cl(fx,-56,56)-f.x)*kf;f.z+=(fz-f.z)*kf;let rate=4.5;
  // zoom: tighter on a runner in the open, wider while a long throw is in the air
  const zT=!live?14.8:to?(o.wide?16.4:15):car&&past>2.5&&Math.hypot(car.vx||0,car.vz||0)>4?12.4:car&&past>2.5?13.2:14.2;G3.camZ=G3.camZ==null||G3.camCut?zT:G3.camZ+(zT-G3.camZ)*(1-Math.exp(-dt*1.6));
  if(cm.mode==='free'){const r=G3.fr;d.p.set(r.px,r.py,r.pz);d.l.set(r.lx,r.ly,r.lz);d.f=r.fov;rate=60}
  else if(cm.mode==='wide'){const hc=b.k==='held'&&b.p&&b.p.sp>2;d.p.set(f.x*.88,hc?22:26,hc?56:64);d.l.set(f.x,2+Math.min(6,(b.y||0)*.25),f.z*.6);d.f=hc?15.5:18.5;rate=3}
  else if(cm.mode==='ez'&&o.p){const p=o.p,s=F.dir*(o.rev?-1:1);d.p.set(cl(p.x-s*15,-70,70),5.4,p.z*.72);d.l.set(p.x+s*10,1.6,p.z);d.f=36;rate=6}
  else if(cm.mode==='hero'&&o.p){const p=o.p,s=F.dir*(o.rev?-1:1),k=g3S(t/2.2);d.p.set(p.x+s*g3L(10.5,6.2,k),g3L(1.5,1.25,k),p.z+g3L(5.5,3.2,k));d.l.set(p.x,2.25,p.z);d.f=g3L(34,27,k);rate=7}
  else if(cm.mode==='fg'){d.p.set(F.x0-F.dir*27,4.8,F.bz*.3);const k=b.k==='fly'&&b.tumble?1:0,u=k?cl((b.x-F.x0)*F.dir/Math.max(10,60-F.x0*F.dir),0,1):0;
    /* behind the holder, then the shot tightens on the ball as it carries to the posts */d.l.set(g3L(F.dir*60,b.x,k*.35),g3L(3.6,b.y,k*.55),k*b.z*.6);d.f=g3L(30,15,g3S(u));rate=k?5:3}
  else if(cm.mode==='final'){const a=Math.sin(G3.t*.1)*.75;d.p.set(Math.sin(a)*30,17.5,55);d.l.set(Math.sin(a)*5,2.2,0);d.f=15.5;rate=2}
  else if((G3.cr=g3ShowCam(cm,d,b,F,t))){rate=G3.cr}
  else{const idle=live?0:1;d.p.set(f.x*.93+idle*Math.sin(G3.t*.11)*2.6,16.5,54+f.z*.22);d.l.set(f.x,1.7+(b.k==='fly'?Math.min(2.2,(b.y||0)*.2):0),f.z*.85-1);d.f=G3.camZ+idle*Math.sin(G3.t*.07)*.4}
  const k=G3.camCut?1:1-Math.exp(-dt*rate*(cm.mode==='free'?1:rr));G3.camCut=0;cc.p.lerp(d.p,k);cc.l.lerp(d.l,k);cc.f+=(d.f-cc.f)*k;G3.camMove=cc.p.distanceTo(d.p)+cc.l.distanceTo(d.l)>.06?1:0;
  cam.position.copy(cc.p);cam.lookAt(cc.l);const asp=cam.aspect||1.6,fv=asp<1.5?2*Math.atan(Math.tan(cc.f*Math.PI/360)*cl(1.5/asp,1,2.3))*180/Math.PI:cc.f;if(Math.abs(cam.fov-fv)>.01){cam.fov=fv;cam.updateProjectionMatrix()}
  // the shadow box rides with the action
  const L=G3.L;if(L&&G3.Q.sh){const sx=Math.round((cm.mode==='free'?cl(cc.l.x,-50,50):f.x)/2)*2,sz=cm.mode==='free'?cl(cc.l.z,-20,20):0;L.sun.target.position.set(sx,0,sz);L.sun.position.set(sx+L.dir.x*200,L.dir.y*200,sz+L.dir.z*200)}}

/* ----- weather, crowd energy, particles ----- */
function g3Fx(g){const sc=G3.sc,q=G3.Q,n=q.rain,r=g3Rnd(77),H=g3HT(g);G3.hy=[.1,.1];G3.hyT=[.14,.14];G3.fxLive=0;
  const base=new Float32Array(n*3);for(let i=0;i<n*3;i++)base[i]=r();
  const rg=g3Keep(new THREE.BufferGeometry());rg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*6),3).setUsage(THREE.DynamicDrawUsage));
  const rain=new THREE.LineSegments(rg,g3Mat('LineBasicMaterial',{color:g3Col(G3.night?'#cfe0ff':'#dfe8f2'),transparent:true,opacity:.34,depthWrite:false}));rain.frustumCulled=false;rain.visible=false;sc.add(rain);
  const sg=g3Keep(new THREE.BufferGeometry());sg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3).setUsage(THREE.DynamicDrawUsage));
  const snow=new THREE.Points(sg,g3Mat('PointsMaterial',{size:.42,sizeAttenuation:true,map:g3Dot('pt',[[0,'rgba(255,255,255,1)'],[.4,'rgba(255,255,255,.5)'],[1,'rgba(255,255,255,0)']],32),transparent:true,depthWrite:false,opacity:.9,color:0xffffff}));snow.frustumCulled=false;snow.visible=false;sc.add(snow);
  // pyro sparks
  const m=420,pg=g3Keep(new THREE.BufferGeometry());pg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(m*3),3).setUsage(THREE.DynamicDrawUsage));pg.setAttribute('color',new THREE.BufferAttribute(new Float32Array(m*3),3).setUsage(THREE.DynamicDrawUsage));
  const py=new THREE.Points(pg,g3Mat('PointsMaterial',{size:1.5,sizeAttenuation:true,map:g3Dot('pt'),vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}));py.frustumCulled=false;py.visible=false;sc.add(py);
  // smoke puffs
  const sm=[],st=g3Dot('smoke',[[0,'rgba(255,255,255,.55)'],[.35,'rgba(255,255,255,.3)'],[1,'rgba(255,255,255,0)']],128),tint=g3Col('#ffffff').lerp(g3Col(H.c1),.22).multiplyScalar(G3.night?.62:1);
  for(let i=0;i<14;i++){const s=new THREE.Sprite(g3Mat('SpriteMaterial',{map:st,transparent:true,depthWrite:false,opacity:0,color:tint}));s.visible=false;sc.add(s);sm.push({s,life:0,v:[0,0,0]})}
  // ball trail: a short fading streak behind a ball in the air, so throws and kicks read on a small screen
  const TN=16,tg=g3Keep(new THREE.BufferGeometry());tg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(TN*3),3).setUsage(THREE.DynamicDrawUsage));tg.setAttribute('color',new THREE.BufferAttribute(new Float32Array(TN*3),3).setUsage(THREE.DynamicDrawUsage));
  const trail=new THREE.Points(tg,g3Mat('PointsMaterial',{size:.5,sizeAttenuation:true,map:g3Dot('pt',[[0,'rgba(255,255,255,1)'],[.4,'rgba(255,255,255,.5)'],[1,'rgba(255,255,255,0)']],32),vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}));trail.frustumCulled=false;trail.visible=false;sc.add(trail);
  G3.trail={m:trail,n:TN,h:[],on:0};
  G3.W={n,base,rain,snow,py,pm:m,pv:new Float32Array(m*3),pl:new Float32Array(m),pr:new Float32Array(m).fill(.8),pg:new Float32Array(m).fill(17),pi:0,emit:null,sm,smk:0,smT:0,pc:[g3Col('#ffd37a'),g3Col('#ffffff'),g3Col(lum(H.c1)>.08?H.c1:H.c2)]}}
function g3Weather(now){if(now===G3.wx||!G3.W)return;G3.wx=now;const e=G3.env,W=G3.W,L=G3.L,LI=G3.LI,ov=now>0;G3.ovr=ov;g3SkyPaint(ov?1:0);
  L.sun.intensity=e.si*LI*(ov&&!G3.night?(now===2?.3:.42):1);L.hemi.intensity=e.hi*LI*(ov&&!G3.night?1.28:1);G3.sunSp.visible=!ov;
  G3.sc.fog.density=e.fd*[1,1.9,2.9,2.5][now];if(ov&&!G3.night)G3.sc.fog.color.copy(g3Col(now===3?'#c9d1d8':G3.ko===1?'#8d8f98':'#9aa5b0'));else G3.sc.fog.color.copy(g3Col(e.fog));
  G3.R.toneMappingExposure=e.ex*(ov&&!G3.night?1.08:1);
  const t=G3.turf;t.roughness=now===3?.85:now?(now===2?.3:.42):.93;t.metalness=now&&now<3?.12:0;t.color.setScalar(now===3?1:now?.78:1);t.normalScale.setScalar(now&&now<3?.9:.5);
  W.rain.visible=now===1||now===2;W.rain.geometry.setDrawRange(0,(now===2?W.n:Math.round(W.n*.5))*2);W.rain.material.opacity=now===2?.3:.22;
  W.snow.visible=now===3;G3.snow.visible=now===3;G3.snow.material.opacity=now===3?.62:0;g3Lamps()}
function g3Pyro(side,at){const W=G3.W;if(!W)return;const x=side*63.5;W.emit={t:at?1.1:1.5,pts:at||[[x,0,-22],[x,0,-8],[x,0,8],[x,0,22],[side*52,0,-30],[side*52,0,30]]}}
// trophy games end under falling confetti in the winner's colours
function g3Confetti(id){g3Paper(id)} // paper confetti lives in 98-g3-7-show.js
function g3TrailStep(){const T=G3.trail,b=G3.bs,ball=G3.ball;if(!T||!ball)return 0;const fly=b&&b.k==='fly'&&G3.anim&&b.T>.3;
  if(fly){T.h.unshift([ball.position.x,ball.position.y,ball.position.z]);if(T.h.length>T.n)T.h.length=T.n}else if(T.h.length)T.h.pop();
  const on=T.h.length>1;T.m.visible=on;if(!on)return 0;const P=T.m.geometry.attributes.position.array,C=T.m.geometry.attributes.color.array,k=G3.night?.75:.55;
  for(let i=0;i<T.n;i++){const q=T.h[Math.min(i,T.h.length-1)],a=i<T.h.length?(1-i/T.n)*k:0;P[i*3]=q[0];P[i*3+1]=q[1];P[i*3+2]=q[2];C[i*3]=C[i*3+1]=a;C[i*3+2]=a*.92}
  T.m.geometry.attributes.position.needsUpdate=true;T.m.geometry.attributes.color.needsUpdate=true;return 1}
function g3FxStep(dt){const W=G3.W;if(!W)return;g3TrailStep();const t=G3.t,u=G3.uCrowd,hy=G3.hy,hT=G3.hyT,f=G3.camF||{x:0,z:0};
  for(let i=0;i<2;i++){hy[i]+=(hT[i]-hy[i])*Math.min(1,dt*3.2);hT[i]=Math.max(.14,hT[i]-dt*.16)}u.uT.value=t;u.uH.value.set(hy[0],hy[1]);
  let liveN=hy[0]>.3||hy[1]>.3?1:0;
  if(W.rain.visible){const P=W.rain.geometry.attributes.position.array,B=W.base,n=W.rain.geometry.drawRange.count/2,hard=G3.wx===2,sp=hard?58:46,len=hard?1.5:1.1;
    for(let i=0;i<n;i++){const x=f.x-36+B[i*3]*72,z=-30+B[i*3+2]*82,y=26-((B[i*3+1]*26+t*sp)%26),o=i*6;P[o]=x;P[o+1]=y;P[o+2]=z;P[o+3]=x+len*.16;P[o+4]=y+len;P[o+5]=z+len*.05}W.rain.geometry.attributes.position.needsUpdate=true;liveN=1}
  if(W.snow.visible){const P=W.snow.geometry.attributes.position.array,B=W.base,n=W.n;for(let i=0;i<n;i++){const y=24-((B[i*3+1]*24+t*(3.2+B[i*3]*2))%24);P[i*3]=f.x-36+B[i*3]*72+Math.sin(t*.8+i)*1.2;P[i*3+1]=y;P[i*3+2]=-30+B[i*3+2]*82+Math.cos(t*.6+i*1.7)*1.2}W.snow.geometry.attributes.position.needsUpdate=true;liveN=1}
  // sparks
  const P=W.py.geometry.attributes.position.array,C=W.py.geometry.attributes.color.array,V=W.pv,Lf=W.pl,m=W.pm;let any=0;
  if(W.emit){const e=W.emit,rn=Math.random;e.t-=dt;let k=Math.round(dt*(e.conf?64:260))+1+(e.burst||0);const bst=e.burst?1:0;e.burst=0;while(k-->0){const i=W.pi=(W.pi+1)%m;Lf[i]=1;
      if(e.conf){P[i*3]=(rn()-.5)*64;P[i*3+1]=bst?1+rn()*15:12+rn()*6;P[i*3+2]=-18+rn()*38;V[i*3]=(rn()-.5)*3;V[i*3+1]=-2.5-rn()*2.5;V[i*3+2]=(rn()-.5)*3;W.pr[i]=.17;W.pg[i]=.5}
      else{const s=e.pts[Math.floor(rn()*e.pts.length)];P[i*3]=s[0];P[i*3+1]=s[1]+.5;P[i*3+2]=s[2];V[i*3]=(rn()-.5)*3.4;V[i*3+1]=15+rn()*10;V[i*3+2]=(rn()-.5)*3.4;W.pr[i]=.8;W.pg[i]=17}}if(e.t<=0)W.emit=null}
  for(let i=0;i<m;i++){if(Lf[i]<=0){C[i*3]=C[i*3+1]=C[i*3+2]=0;continue}any++;Lf[i]-=dt*W.pr[i];V[i*3+1]-=W.pg[i]*dt;P[i*3]+=V[i*3]*dt;P[i*3+1]+=V[i*3+1]*dt;P[i*3+2]+=V[i*3+2]*dt;const c=W.pc[i%3],a=Math.max(0,Lf[i])*2.2;C[i*3]=c.r*a;C[i*3+1]=c.g*a;C[i*3+2]=c.b*a}
  W.py.visible=any>0;if(any){W.py.geometry.attributes.position.needsUpdate=true;W.py.geometry.attributes.color.needsUpdate=true}
  // smoke
  if(W.smk>0){W.smT-=dt;if(W.smT<=0){W.smT=.13;const s=W.sm.find(x=>x.life<=0);if(s){s.life=1;s.s.position.set(-G3D.A+1+Math.random()*6,.8+Math.random()*2,(Math.random()-.5)*8);s.v=[1+Math.random()*2,1+Math.random()*1.4,(Math.random()-.5)*1.6];s.sz=3.5+Math.random()*3;s.s.visible=true}}}
  for(const s of W.sm){if(s.life<=0)continue;any++;s.life-=dt*.36;s.s.position.x+=s.v[0]*dt;s.s.position.y+=s.v[1]*dt;s.s.position.z+=s.v[2]*dt;const k=1-s.life;s.s.scale.setScalar(s.sz+k*9);s.s.material.opacity=Math.max(0,Math.min(k*6,1)*s.life*.4*W.smk0);if(s.life<=0)s.s.visible=false}
  for(const s of G3.glows||[]){const dd=s.position.distanceTo(G3.cam.position);s.material.opacity=(s.userData.o||0)*cl((dd-70)/150,0,1)}
  G3.fxLive=any+liveN}

/* ----- entrance: flyover, run-out through the smoke, settle to the broadcast angle ----- */
function g3IntroStart(g){const P=G3.P,tier=g.tier??1,T2=Math.max(2,gdIntroMs(g)/1000),I={t:0,tier,T:T2,tf:tier===2?3.7:2.7,tr:0,py:0};I.tr=I.tf;I.tu=tier===2?6.7:4.6;G3.intro=I;G3.anim=null;
  for(const p of P.rigs){p.wp=p.sv=null;p.look=null;p.snap=1;p.bulk=G3BULK.o[p.j];
    if(p.team===G3.home){p.tx=-92-p.j*1.3;p.tz=((p.j%4)-1.5)*2;p.face=Math.PI/2;g3SetState(p,'run')}else{p.tx=4+p.j*2.3;p.tz=-24.3-(p.j%2)*1.5;p.face=0;g3SetState(p,'stand')}}
  G3.bs={k:'rest',x:0,y:-3,z:0,spin:0};G3.los.visible=G3.ltg.visible=false;G3.W.smk=0;G3.W.smk0=tier===2?1:.55;G3.lampK=G3.night?.04:1;g3Lamps();G3.hyT=[.5,.2];G3.cm={mode:'free',o:{},t0:G3.t};G3.fr={px:0,py:40,pz:110,lx:0,ly:3,lz:0,fov:32};G3.camCut=1;g3IntroStep(0)}
function g3IntroEnd(){const W=G3.W;if(W){W.smk=0;for(const s of W.sm){s.life=0;s.s.visible=false}}G3.lampK=1;g3Lamps();G3.placed=0}
function g3IntroStep(dt){const I=G3.intro,P=G3.P,fr=G3.fr,red=g3Reduced();if(!I)return;I.t+=dt;const t=red?I.tf-.01:Math.min(I.t,I.T+4);
  if(G3.night){const k=t<.3?.04:t<1.15?(Math.sin(t*61)>.1?.9:.2)*g3K(t,.3,1.15)+.1:1;if(k!==G3.lampK){G3.lampK=k;g3Lamps()}}
  if(t<I.tf){const k0=I.tier===2?0:.3,k=g3L(k0,1,g3S(t/I.tf)),a=(1-k)*(1-k),b=2*k*(1-k),c=k*k;
    /* in over the closed end, between the light towers (a path outside them put a lamp bank's dark back across the opening shot) */fr.px=a*-262+b*-120+c*36;fr.py=a*108+b*96+c*62;fr.pz=a*-12+b*44+c*99;fr.lx=g3L(-24,0,k);fr.ly=g3L(4,2,k);fr.lz=g3L(-4,0,k);fr.fov=g3L(36,30,k);return}
  const tr=t-I.tr;
  if(t<I.tu){if(!I.cut){I.cut=1;G3.camCut=1;G3.W.smk=1;G3.W.smT=0;G3.hyT=[1,.15]}
    fr.px=-51.5+tr*1.1;fr.py=1.45+tr*.12;fr.pz=9.5+tr*.3;fr.lx=-74+tr*4.6;fr.ly=2.7;fr.lz=1.2;fr.fov=30;
    if(I.tier===2&&tr>.5&&I.py<1){I.py=1;g3Pyro(-1,[[-70,0,-9.5],[-70,0,9.5],[-64,0,-15],[-64,0,15]])}if(I.tier===2&&tr>1.5&&I.py<2){I.py=2;g3Pyro(-1,[[-58,0,-19],[-58,0,19],[-52,0,-23],[-52,0,23]])}
    if(tr>1.9)G3.W.smk=0;G3.hyT[0]=1}
  else{const k=g3S((t-I.tu)/Math.max(.6,I.T-I.tu)),u=I.tu-I.tr,ux=-51.5+u*1.1;G3.W.smk=0;fr.px=g3L(ux,-20,k);fr.py=g3L(1.45+u*.12,16.5,k);fr.pz=g3L(9.5+u*.3,54,k);fr.lx=g3L(-74+u*4.6,-20,k);fr.ly=g3L(2.7,1.7,k);fr.lz=g3L(1.2,-1,k);fr.fov=g3L(30,17,k)}
  for(const p of P.rigs){if(p.team!==G3.home)continue;const s=Math.max(0,tr-.12-p.j*.11),row=Math.floor(p.j/3),x=Math.min(-81+s*10.5,-30-row*3.2-(p.j%3)*.8);p.tx=x;p.tz=((p.j%4)-1.5)*2.1+Math.min(1,s*.25)*((p.j%3)-1)*4;if(s>0&&p.tx>=-30.2-row*3.2-(p.j%3)*.8&&p.state==='run')g3SetState(p,'cele')}}
