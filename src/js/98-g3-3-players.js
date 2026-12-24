/* ---------- 3D game day: 22 procedural players (the fallback when assets/player.glb is not available) ----------
   The skinned, animated players live in 98-g3-3b-skin.js; this file keeps the shared rig state, movement and ball.
   No models here: every athlete is a jersey torso (own number texture) plus instanced primitives (helmet with a face
   opening and mask, pads, hips, arms, hands, thighs, socks, cleats) posed each frame by a small analytic rig.
   A pose is 16 numbers (radians unless noted):
   0 lean · 1 thighL 2 kneeL 3 thighR 4 kneeR · 5 splay · 6-8 armL pitch/abduct/elbow · 9-11 armR · 12 jump (m) · 13 fall 0..1 · 14 head · 15 twist */
const G3P={PS:1.3,UA:.29,FA:.27,TH:.44,SH:.44,FT:.25,HIP:.105,SHW:.235,TOR:.5};
const G3POSE={
  stand:[.06,.06,.12,-.04,.1,.09,.1,.14,.3,.05,.14,.3,0,0,0,0],
  set2:[.34,.62,.95,.22,.72,.1,.55,.2,1.15,.5,.2,1.2,0,0,-.05,0],
  set3:[1.02,.98,1.78,.9,1.7,.24,.62,.25,1.3,1.02,.05,.02,0,0,-.35,0],
  qb:[.3,.4,.7,.36,.66,.14,.95,-.05,.9,.95,-.05,.9,0,0,0,0],
  block:[.42,.5,.85,.15,.6,.16,1.3,.12,.55,1.3,.12,.55,0,0,-.1,0],
  catch:[-.08,.2,.3,-.1,.2,.08,2.35,.16,.5,2.35,.16,.5,.12,0,-.45,0],
  tackle:[1.12,.5,.5,-.35,.25,.1,1.7,.5,.25,1.7,.5,.25,0,0,-.5,0],
  down:[.25,.25,.5,-.05,.3,.12,1.9,.5,.5,.6,.5,.9,0,1,-.2,0],
  cele:[-.1,.08,.15,-.05,.12,.12,2.95,.3,.12,2.95,.3,.12,0,0,-.25,0],
  dej:[.2,.04,.08,-.02,.08,.1,-.15,.5,1.5,-.15,.5,1.5,0,0,.5,0],
  hold:[.55,1.45,1.9,.1,1.75,.1,1.15,.1,.3,1.15,.0,.3,0,0,-.2,0],
  kneel:[.15,1.45,1.9,.1,1.75,.1,.5,.1,.9,.3,.1,.4,0,0,.2,0],
  qbu:[.6,.8,1.3,.7,1.2,.2,.85,.02,.25,.85,.02,.25,0,0,-.45,0],
  flex:[-.14,.25,.5,.2,.45,.2,1.5,1.4,2.2,1.5,1.4,2.2,0,0,-.25,0],
  point:[-.16,.12,.2,-.05,.12,.1,3.0,.25,.1,.2,.3,1.2,0,0,-.55,0],
  hoist:[-.1,.1,.25,.05,.22,.12,3.05,.22,.08,3.05,.22,.08,0,0,-.3,0]};
// states the simple players do not have a pose of their own for
const G3PA={bump:'cele',glide:'cele',kneelp:'kneel',stiff:'carry'};
function g3Kits(g){const kit=(id,home)=>{const t=T(id),c1=t.c1,c2=lum(t.c2)>.06&&t.c2.toLowerCase()!==c1.toLowerCase()?t.c2:'#f2f2ee',l1=lum(c1);
    if(home)return{j:c1,n:Math.abs(lum(c2)-l1)>.18?c2:txtOn(c1),p:lum(c2)>.2?c2:'#e9ebe6',h:c1,s:c2,m:l1>.3?'#2a2f33':'#e7e9e5',k:l1>.5?'#22262a':c1};
    return{j:'#f3f3ef',n:l1<.6?c1:'#1c2024',p:l1<.55?c1:'#d9dbd6',h:c1,s:c2,m:l1>.3?'#2a2f33':'#e7e9e5',k:'#f3f3ef'}};
  const H=kit(g.h,1),A=kit(g.a,0);if(lum(H.j)>.42){const t=T(g.a);A.j=lum(t.c1)<.3?t.c1:'#1d2226';A.n='#f3f3ef';A.p='#e9ebe6';A.k=A.j}return[H,A]}
function g3JerseyPaint(cv,kit,num){const x=cv.getContext('2d');x.fillStyle=kit.j;x.fillRect(0,0,128,64);x.fillStyle=kit.n;x.globalAlpha=.9;x.fillRect(30,0,4,64);x.fillRect(94,0,4,64);x.globalAlpha=1;
  x.fillStyle=kit.p;x.fillRect(0,58,128,6);x.fillStyle='rgba(0,0,0,.18)';x.fillRect(0,54,128,4);
  x.font=g3Font(40);x.textAlign='center';x.textBaseline='middle';x.fillStyle=kit.n;x.lineWidth=3;x.strokeStyle=lum(kit.n)>.5?'rgba(0,0,0,.35)':'rgba(255,255,255,.3)';for(const px of[0,64,128]){x.strokeText(String(num),px,31);x.fillText(String(num),px,31)}}
// helmet parts (shared with the skinned players): shell with the face cut out, mask bars, centre stripe
function g3HelmetGeo(){const sh1=new THREE.SphereGeometry(.142,14,10,Math.PI/2+.62,Math.PI*2-1.24),sh2=new THREE.SphereGeometry(.142,14,5,0,Math.PI*2,0,1.12),hel=g3Merge([sh1,sh2]);hel.scale(1,1.02,1.12);
  const bars=[];for(const[y,r]of[[-.035,.13],[-.092,.125]]){const t=new THREE.TorusGeometry(r,.0105,4,10,Math.PI*.86);t.rotateX(Math.PI/2);t.rotateY(-Math.PI*.07-Math.PI*0);t.scale(1,1,1.2);t.translate(0,y,.02);bars.push(t)}
  {const b=new THREE.BoxGeometry(.016,.075,.016);b.translate(0,-.064,.172);bars.push(b);for(const s of[-1,1]){const c=new THREE.BoxGeometry(.014,.06,.014);c.translate(s*.062,-.064,.158);bars.push(c)}}
  const stripe=new THREE.TorusGeometry(.147,.012,4,12,Math.PI*.96);stripe.rotateY(Math.PI/2);stripe.rotateX(-.5);stripe.scale(2.2,1.02,1.12);return{hel,mask:g3Merge(bars),stripe:g3Keep(stripe)}}
const G3NUM=[[1,19],[20,39],[1,19],[80,89],[1,19],[80,89],[50,79],[50,79],[90,99],[50,79],[20,49]],G3TONE=['#f0c8a0','#dba57a','#b98157','#8a5a3a','#6a4129','#4b2e1e'];
// one player's state; `tor` is the primitive torso mesh (null for skinned players)
const g3RigNew=(i,g,rr,tor)=>{const side=i<11?0:1,j=i%11;return{i,side,j,team:side?g.a:g.h,tor,x:side?12:-12,z:(j-5)*3,tx:0,tz:0,yaw:0,ph:rr()*6,cyc:rr(),sp:0,dd:0,P:new Float32Array(G3POSE.stand),Q:new Float32Array(16),state:'stand',st0:0,look:null,face:side?-Math.PI/2:Math.PI/2,fdir:1,bulk:1,seed:rr(),
  hand:new THREE.Vector3(),chest:new THREE.Vector3(),head:new THREE.Vector3(),wp:null,sv:null,warp:1,on:1}};
function g3BallNew(){const sc=G3.sc,q=G3.Q,bgm=new THREE.SphereGeometry(.17,12,8);bgm.scale(1.75,1,1);const bcv=g3Cv(64,32),bx=bcv.getContext('2d');bx.fillStyle='#7a4420';bx.fillRect(0,0,64,32);bx.fillStyle='#f4f1e8';bx.fillRect(7,0,3,32);bx.fillRect(54,0,3,32);bx.fillRect(24,14,16,2);for(let i=0;i<5;i++)bx.fillRect(25+i*3.4,11,1.4,8);
  const ball=new THREE.Mesh(g3Keep(bgm),g3Mat('MeshStandardMaterial',{map:g3Tex(bcv),roughness:.6}));ball.castShadow=!!q.sh;ball.scale.setScalar(G3.as===2?1.08:1.5);sc.add(ball);G3.ball=ball;G3.bs={k:'rest',x:0,y:.2,z:0,spin:0}}
function g3BlobNew(P){const q=G3.Q,bg=new THREE.PlaneGeometry(1,1);bg.rotateX(-Math.PI/2);const blob=new THREE.InstancedMesh(g3Keep(bg),g3Mat('MeshBasicMaterial',{map:g3Dot('blob',[[0,'rgba(0,0,0,.62)'],[.45,'rgba(0,0,0,.32)'],[1,'rgba(0,0,0,0)']],64),transparent:true,depthWrite:false,opacity:q.sh?(G3.night?.5:.34):.8}),23);blob.frustumCulled=false;blob.renderOrder=3;G3.sc.add(blob);P.blob=blob;G3.disp.push(blob)}
function g3Players(g){if(G3.as===2){try{g3SkinPlayers(g);return}catch(e){try{console.warn('3D players: model unusable, using the simple ones. '+(e&&e.stack||e))}catch(x){}G3.as=-1;if(G3.P&&G3.P.grp)G3.sc.remove(G3.P.grp);for(const k in(G3.P&&G3.P.m)||{})G3.sc.remove(G3.P.m[k]);if(G3.P&&G3.P.blob)G3.sc.remove(G3.P.blob);if(G3.ball)G3.sc.remove(G3.ball)}}
  const sc=G3.sc,q=G3.Q,lowq=G3.q==='low',kits=G3.kits||g3Kits(g),rr=g3Rnd(g.h*977+g.a*31+7),P={rigs:[],m:{}};G3.P=P;
  const std=(ro,me)=>lowq?g3Mat('MeshLambertMaterial',{color:0xffffff}):g3Mat('MeshStandardMaterial',{color:0xffffff,roughness:ro,metalness:me||0});
  const cloth=std(.78),skin=std(.6),gloss=g3Mat('MeshStandardMaterial',{color:0xffffff,roughness:.24,metalness:.32,side:THREE.DoubleSide}),mk=std(.5,.3);
  const limb=(r1,r2)=>{const c=new THREE.CylinderGeometry(r1,r2,1,8,1);c.translate(0,-.5,0);return g3Keep(c)};
  const inst=(k,geo,mat,n)=>{const m=new THREE.InstancedMesh(geo,mat,n);m.frustumCulled=false;m.castShadow=!!q.sh;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);sc.add(m);P.m[k]=m;G3.disp.push(m);return m};
  const HG=g3HelmetGeo(),hel=HG.hel;
  const face=new THREE.SphereGeometry(.112,10,8);face.translate(0,-.02,.022);const neck=new THREE.CylinderGeometry(.058,.066,.12,8);neck.translate(0,-.16,-.005);
  const pads=new THREE.SphereGeometry(1,14,8);pads.scale(.305,.12,.21);pads.translate(0,.45,0);const hips=new THREE.SphereGeometry(1,10,8);hips.scale(.19,.15,.15);hips.translate(0,.02,0);
  const foot=new THREE.BoxGeometry(.115,1,.095);foot.translate(0,-.5,-.012);
  inst('hips',g3Keep(hips),cloth,22);inst('pads',g3Keep(pads),cloth,22);inst('hel',hel,gloss,22);inst('str',HG.stripe,gloss,22);inst('mask',HG.mask,mk,22);inst('face',g3Merge([face,neck]),skin,22);
  inst('ua',limb(.079,.064),skin,44);inst('fa',limb(.064,.047),skin,44);inst('hand',g3Keep(new THREE.SphereGeometry(.062,8,6)),cloth,44);inst('th',limb(.124,.086),cloth,44);inst('sh',limb(.083,.054),cloth,44);inst('ft',g3Keep(foot),cloth,44);
  const tg=new THREE.CylinderGeometry(.215,.165,G3P.TOR,14,1);tg.translate(0,G3P.TOR/2-.01,0);tg.scale(1,1,.7);g3Keep(tg);
  g3BlobNew(P);
  const tones=G3TONE,C=h=>g3Col(h),used=[{},{}],NUM=G3NUM;
  for(let i=0;i<22;i++){const side=i<11?0:1,j=i%11,kit=kits[side];let num;do{num=Math.floor(g3L(NUM[j][0],NUM[j][1]+.99,rr()))}while(used[side][num]);used[side][num]=1;
    const cv=g3Cv(128,64);g3JerseyPaint(cv,kit,num);const mat=lowq?g3Mat('MeshLambertMaterial',{map:g3Tex(cv)}):g3Mat('MeshStandardMaterial',{map:g3Tex(cv,{aniso:Math.min(4,G3.maxAniso)}),roughness:.78});
    const tor=new THREE.Mesh(tg,mat);tor.matrixAutoUpdate=false;tor.frustumCulled=false;tor.castShadow=!!q.sh;sc.add(tor);
    const sk=C(tones[Math.min(5,Math.floor(rr()*rr()*3.2+rr()*2.9))]),sl=rr(),arm=sl<.2?C('#f3f3ef'):sl<.38?C('#17191b'):sk,gl=rr()<.5?C('#f3f3ef'):rr()<.5?C('#17191b'):C(kit.j==='#f3f3ef'?kit.n:kit.j),sock=rr()<.6?C('#f3f3ef'):C(kit.k),cleat=rr()<.5?C('#f3f3ef'):C('#17191b');
    P.m.hips.setColorAt(i,C(kit.p));P.m.pads.setColorAt(i,C(kit.j));P.m.hel.setColorAt(i,C(kit.h));P.m.str.setColorAt(i,C(kit.s));P.m.mask.setColorAt(i,C(kit.m));P.m.face.setColorAt(i,sk);
    for(let s=0;s<2;s++){const k=i*2+s;P.m.ua.setColorAt(k,sk);P.m.fa.setColorAt(k,arm);P.m.hand.setColorAt(k,gl);P.m.th.setColorAt(k,C(kit.p));P.m.sh.setColorAt(k,sock);P.m.ft.setColorAt(k,cleat)}
    P.rigs.push(g3RigNew(i,g,rr,tor))}
  for(const r of P.rigs){r.tx=r.x;r.tz=r.z}
  g3BallNew()}
const g3Rig=i=>G3.P.rigs[i];
function g3SetState(p,s,o){if(p.state===s&&!o)return;p.state=s;if(s!=='tackle'&&s!=='down')p.wrap=null;p.st0=G3.t;if(o&&o.fdir!=null)p.fdir=o.fdir;if(o&&o.look)p.look=o.look;if(o&&o.bv!=null)p.bv=o.bv}
// target pose for the rig's current state
function g3PoseOf(p,Q){const s=G3PA[p.state]||p.state,t=G3.t-p.st0,sp=p.sp,ph=p.ph;let base=G3POSE[s];
  const run=(amp,back)=>{const A=cl(.22+sp*.085,0,.95)*amp,sn=Math.sin(ph),k=x=>.14+A*1.85*Math.pow(Math.max(0,Math.cos(x+.35)),1.4);
    Q[0]=back?.05:cl(.1+sp*.032,0,.4);Q[1]=A*sn+.13*A;Q[2]=k(ph);Q[3]=-A*sn+.13*A;Q[4]=k(ph+Math.PI);Q[5]=.06;
    Q[6]=-A*sn*.95+.12;Q[7]=.12;Q[8]=1.45;Q[9]=A*sn*.95+.12;Q[10]=.12;Q[11]=1.45;Q[12]=Math.abs(Math.cos(ph))*.035*A;Q[13]=0;Q[14]=0;Q[15]=sn*.12*A};
  if(base){for(let i=0;i<16;i++)Q[i]=base[i];
    if(s==='stand'||s==='set2'||s==='qb'||s==='qbu'){const b=Math.sin(G3.t*1.7+p.seed*40)*.02;Q[0]+=b;Q[8]+=b*2;Q[11]+=b*2;if(sp>.9){run(.9,0);return}}
    else if(s==='block'){const b=Math.sin(G3.t*9+p.seed*30);Q[1]+=b*.22;Q[3]-=b*.22;Q[2]+=Math.max(0,b)*.3;Q[4]+=Math.max(0,-b)*.3;Q[0]+=Math.sin(G3.t*4+p.seed*9)*.06;Q[6]+=b*.1;Q[9]-=b*.1;const v=p.bv;if(v==='anchor'){Q[0]-=.2;Q[2]+=.35;Q[4]+=.35;Q[5]=.3}else if(v==='punch'){const e=Math.max(0,Math.sin(G3.t*8+p.seed*9));Q[8]=Q[11]=.55+e*.9}else if(v==='reachL'||v==='reachR'){const L=v==='reachL';Q[L?7:10]+=.75;Q[15]=L?.35:-.35;Q[5]=.28}else if(v==='rip'){Q[9]=1.3+Math.sin(G3.t*5+p.seed*7)*1.2}}
    else if(s==='cele'){Q[12]=Math.abs(Math.sin(G3.t*6.5+p.seed*6))*.34;Q[7]+=Math.sin(G3.t*13+p.seed)*.12;Q[10]=Q[7];if(sp>1.5){const a6=Q[6],a9=Q[9];run(1,0);Q[6]=a6;Q[9]=a9;Q[8]=Q[11]=.15}}
    else if(s==='tackle'){const k=g3K(t,.12,.42);Q[13]=k*.92;Q[1]=g3L(.5,-.15,k);Q[3]=g3L(-.35,-.25,k)}
    else if(s==='down'){const k=g3S(g3K(t,0,.34));Q[13]=k;Q[0]=g3L(.5,.2,k)}
    else if(s==='catch'&&sp>2){const a=Q[6];run(1,0);Q[6]=Q[9]=a;Q[8]=Q[11]=.5;Q[14]=-.4}
    return}
  if(s==='run'||s==='rush')run(1,0);else if(s==='bp')run(.62,1);
  else if(s==='carry'){run(1,0);Q[9]=.42;Q[10]=-.28;Q[11]=2.05}
  else if(s==='drop'){run(.6,1);Q[6]=.85;Q[7]=-.2;Q[8]=1.9;Q[9]=.85;Q[10]=-.2;Q[11]=1.9;if(sp<.8){Q[1]=.3;Q[2]=.45;Q[3]=-.2;Q[4]=.25;Q[0]=.04}}
  else if(s==='throw'){const k=g3K(t,0,.46);for(let i=0;i<16;i++)Q[i]=G3POSE.stand[i];Q[1]=.35;Q[2]=.4;Q[3]=-.3;Q[4]=.2;
    if(k<.5){const a=g3S(k/.5);Q[9]=g3L(.8,-.55,a);Q[10]=g3L(.2,1.25,a);Q[11]=g3L(1.8,1.75,a);Q[15]=-.55*a;Q[0]=-.08*a}else{const a=g3S((k-.5)/.5);Q[9]=g3L(-.55,2.35,a);Q[10]=g3L(1.25,.25,a);Q[11]=g3L(1.75,.25,a);Q[15]=g3L(-.55,.5,a);Q[0]=g3L(-.08,.24,a)}
    Q[6]=.9;Q[7]=.3;Q[8]=1}
  else if(s==='kick'){const k=g3K(t,0,.5),a=g3S(k);for(let i=0;i<16;i++)Q[i]=G3POSE.stand[i];Q[3]=k<.35?g3L(0,-.95,k/.35):g3L(-.95,1.55,g3S((k-.35)/.65));Q[4]=k<.35?g3L(.1,1.3,k/.35):g3L(1.3,.02,(k-.35)/.65);Q[1]=-.1;Q[2]=.2;Q[0]=g3L(.1,-.18,a);Q[7]=.9;Q[10]=.7;Q[6]=.5*a;Q[9]=-.4*a;Q[12]=k>.5?.08:0}
  else{for(let i=0;i<16;i++)Q[i]=G3POSE.stand[i]}}
// Movement with momentum: each body chases its scripted spot with a speed and acceleration limit, so starts build up,
// stops plant, cuts round off and nobody zips across the field when a script point jumps. The target's own velocity is
// fed forward (from frame-to-frame differences), so a body on a straight path does not trail it. p.ax/p.az keep the
// smoothed acceleration for the lean (98-g3-3b-skin.js).
const G3MV={G:7.5,acc:30,vmax:11.5,vcatch:16,bulk:.14};
function g3Move(p,dt){if(p.snap||dt<=0||p.vx==null){if(p.snap||p.vx==null){p.x=p.tx;p.z=p.tz;p.vx=p.vz=0;p.ax=p.az=0}p.ptx=p.tx;p.ptz=p.tz;return}
  let tvx=(p.tx-p.ptx)/dt,tvz=(p.tz-p.ptz)/dt;p.ptx=p.tx;p.ptz=p.tz;const tv=Math.hypot(tvx,tvz),M=G3MV,vm=M.vmax*(1-(p.bulk-1)*M.bulk*2);if(tv>vm){tvx*=vm/tv;tvz*=vm/tv}
  const ex=p.tx-p.x,ez=p.tz-p.z,e=Math.hypot(ex,ez);let vx=tvx+ex*M.G,vz=tvz+ez*M.G;const cap=e>2.5?M.vcatch:vm,v=Math.hypot(vx,vz);if(v>cap){vx*=cap/v;vz*=cap/v}
  // close to a still target: settle exactly (no orbiting around a spot)
  if(e<.04&&tv<.05){p.ax*=.8;p.az*=.8;p.vx=p.vz=0;p.x=p.tx;p.z=p.tz;return}
  let dvx=vx-p.vx,dvz=vz-p.vz;const dv=Math.hypot(dvx,dvz),am=M.acc*dt*(1-(p.bulk-1)*.8)*(p.state==='down'||p.state==='tackle'?2.6:1);/* contact stops a body hard */if(dv>am){dvx*=am/dv;dvz*=am/dv}
  p.vx+=dvx;p.vz+=dvz;p.x+=p.vx*dt;p.z+=p.vz*dt;const ka=Math.min(1,dt*10);p.ax+=(dvx/dt-p.ax)*ka;p.az+=(dvz/dt-p.az)*ka}
// integrate movement, pose every rig and write the instance matrices
function g3PlayersStep(dt){const P=G3.P;if(!P)return;const PS=G3P.PS,M=P.m,mR=g3PlayersStep.a||(g3PlayersStep.a=[new THREE.Matrix4(),new THREE.Matrix4(),new THREE.Matrix4(),new THREE.Matrix4(),new THREE.Matrix4()]),
  vA=g3PlayersStep.v||(g3PlayersStep.v=[new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3()]);
  const root=mR[0],tor=mR[1],tmp=mR[2],hd=mR[3],out=mR[4],A=vA[0],B=vA[1],X=vA[2],Y=vA[3],Z=vA[4],ref=vA[5],Cc=vA[6],e=out.elements;
  // one limb segment from local point a to b (in frame fr), thickness k
  const seg=(mesh,idx,fr,ax,ay,az,bx,by,bz,k)=>{A.set(ax,ay,az).applyMatrix4(fr);B.set(bx,by,bz).applyMatrix4(fr);Y.subVectors(A,B);const len=Y.length()||1e-4;ref.setFromMatrixColumn(fr,2).normalize();X.crossVectors(Y,ref);
    if(X.lengthSq()<1e-6){ref.setFromMatrixColumn(fr,1);X.crossVectors(Y,ref)}X.normalize();Z.crossVectors(X,Y).multiplyScalar(1/len);const s=PS*k;
    e[0]=X.x*s;e[1]=X.y*s;e[2]=X.z*s;e[3]=0;e[4]=Y.x;e[5]=Y.y;e[6]=Y.z;e[7]=0;e[8]=Z.x*s;e[9]=Z.y*s;e[10]=Z.z*s;e[11]=0;e[12]=A.x;e[13]=A.y;e[14]=A.z;e[15]=1;mesh.setMatrixAt(idx,out)};
  const kf=1-Math.exp(-dt*13),kp=dt>0?1-Math.exp(-dt*16):1,ky=1-Math.exp(-dt*11);
  // bodies keep a little room: upright players are nudged apart, and men on the ground stack instead of sinking into each other
  {const R2=P.rigs,n=R2.length,kd=Math.exp(-dt*2.5),ks=Math.min(1,dt*12),hold=G3.bs&&G3.bs.k==='held'?G3.bs.p:null;
    for(const p of R2){if(p.ox==null||p.snap){p.ox=p.oz=p.oy=0}p.ox*=kd;p.oz*=kd;p.lay=(p.state==='down'||p.state==='tackle')&&G3.t-p.st0>.22?1:0;p.oyT=0}
    if(dt>0)for(let i=0;i<n;i++){const a=R2[i];for(let j=i+1;j<n;j++){const b=R2[j],dx=a.x+a.ox-b.x-b.ox,dz=a.z+a.oz-b.z-b.oz;if(dx>1.4||dx<-1.4||dz>1.4||dz<-1.4)continue;
      const lay=a.lay||b.lay,need=(lay?1.02:.8)*(a.bulk+b.bulk)*.5*(a.wrap===b||b.wrap===a?.3:1),d=Math.hypot(dx,dz);if(d>=need)continue;
      if(a.lay&&b.lay){const top=a.st0>b.st0?a:b;top.oyT=Math.min(.56,top.oyT+.28)}
      const ux=d>.01?dx/d:Math.cos(a.seed*6.3),uz=d>.01?dz/d:Math.sin(a.seed*6.3),wa=a===hold?.12:a.lay?.3:.6,wb=b===hold?.12:b.lay?.3:.6,ps=(need-d)*ks/(wa+wb);
      a.ox+=ux*ps*wa;a.oz+=uz*ps*wa;b.ox-=ux*ps*wb;b.oz-=uz*ps*wb}}
    for(const p of R2)p.oy+=(p.oyT-p.oy)*Math.min(1,dt*9)}
  for(const p of P.rigs){
    // movement
    const ox=p.x,oz=p.z;g3Move(p,dt)
    const dx=p.x-ox,dz=p.z-oz,d=Math.hypot(dx,dz),v=dt>0&&!p.snap?d/dt:0;p.dd=p.snap?0:d;p.sp+=(v-p.sp)*(p.snap?1:Math.min(1,dt*12));
    const back=p.state==='bp'||p.state==='drop';p.ph+=d*2.05*(back?-1:1);
    let ty=p.yaw;if(p.look&&(back||p.sp<1.2||p.state==='block'||p.state==='catch'||p.state==='throw'||p.state==='kick'))ty=Math.atan2(p.look.x-p.x,p.look.z-p.z);else if(p.sp>1.2&&d>0)ty=Math.atan2(dx,dz)+(back?Math.PI:0);else if(p.face!=null&&p.sp<1.2)ty=p.face;
    if(p.state!=='down'&&p.state!=='tackle'||p.snap){let da=ty-p.yaw;while(da>Math.PI)da-=6.2832;while(da<-Math.PI)da+=6.2832;p.yaw+=da*(p.snap?1:ky)}
    if(P.skin)continue;
    // pose
    const Q=p.Q,Pz=p.P;g3PoseOf(p,Q);if(p.snap)for(let i=0;i<16;i++)Pz[i]=Q[i];else for(let i=0;i<16;i++)Pz[i]+=(Q[i]-Pz[i])*(i===13?Math.min(1,dt*9):kp);p.snap=0;
    const k=p.bulk,fall=Pz[13],TH=G3P.TH,SH=G3P.SH,thL=Pz[1],knL=Pz[2],thR=Pz[3],knR=Pz[4],spl=Pz[5];
    const legY=(th,kn)=>TH*Math.cos(th)*.985+SH*Math.cos(th-kn),hipY=(Math.max(legY(thL,knL),legY(thR,knR))+.085)*(1-fall*.25)+Pz[12];
    root.makeRotationY(p.yaw);tmp.makeRotationX(fall*1.5*p.fdir);root.multiply(tmp);tmp.makeTranslation(0,hipY*PS,0);root.multiply(tmp);
    root.scale(Cc.set(PS,PS,PS));{const re=root.elements;re[12]+=p.x+p.ox;re[13]+=fall*.26*PS*k+p.oy;re[14]+=p.z+p.oz}
    tmp.makeRotationX(Pz[0]);tor.multiplyMatrices(root,tmp);if(Pz[15]){tmp.makeRotationY(Pz[15]);tor.multiply(tmp)}
    hd.copy(tor);tmp.makeTranslation(0,G3P.TOR+.2,.012);hd.multiply(tmp);tmp.makeRotationX(-Pz[0]*.72+Pz[14]);hd.multiply(tmp);hd.scale(Cc.set(1.13,1.13,1.13));
    M.hel.setMatrixAt(p.i,hd);M.str.setMatrixAt(p.i,hd);M.mask.setMatrixAt(p.i,hd);M.face.setMatrixAt(p.i,hd);p.head.setFromMatrixPosition(hd);
    out.copy(tor).scale(Cc.set(k,1,k*1.04));M.pads.setMatrixAt(p.i,out);p.tor.matrix.copy(out);p.tor.matrixWorldNeedsUpdate=true;
    out.copy(root).scale(Cc.set(k,1,k));M.hips.setMatrixAt(p.i,out);p.chest.set(0,.3,.2).applyMatrix4(tor);
    for(let s=0;s<2;s++){const sg=s?1:-1,ix=p.i*2+s,th=s?thR:thL,kn=s?knR:knL,o=s?9:6,at=Pz[o],ab=Pz[o+1],el=Pz[o+2];
      // leg (root frame)
      const hx=sg*G3P.HIP*k,sx=sg*Math.sin(spl),cy=Math.cos(spl),kx=hx+sx*TH,ky2=-Math.cos(th)*cy*TH,kz=Math.sin(th)*cy*TH,a2=th-kn,ax2=kx+sx*SH*.25,ay2=ky2-Math.cos(a2)*SH,az2=kz+Math.sin(a2)*SH;
      seg(M.th,ix,root,hx,0,0,kx,ky2,kz,k);seg(M.sh,ix,root,kx,ky2,kz,ax2,ay2,az2,k);
      seg(M.ft,ix,root,ax2,ay2-.01,az2-.04,ax2+sg*.02,ay2-.01+Math.sin(a2)*G3P.FT*.5,az2+Math.cos(a2)*G3P.FT*.8+.02,k);
      // arm (torso frame)
      const shx=sg*G3P.SHW*k,shy=G3P.TOR-.045,ca=Math.cos(ab),ex=shx+sg*Math.sin(ab)*G3P.UA,ey=shy-Math.cos(at)*ca*G3P.UA,ez=Math.sin(at)*ca*G3P.UA,f=at+el,wx=ex+sg*Math.sin(ab)*G3P.FA*.25-sg*Math.sin(el)*.05,wy=ey-Math.cos(f)*G3P.FA,wz=ez+Math.sin(f)*G3P.FA;
      seg(M.ua,ix,tor,shx,shy,0,ex,ey,ez,k);seg(M.fa,ix,tor,ex,ey,ez,wx,wy,wz,k);
      A.set(wx,wy-.02,wz+.02).applyMatrix4(tor);out.makeScale(PS*k,PS*k,PS*k).setPosition(A);M.hand.setMatrixAt(ix,out);if(s)p.hand.copy(A)}
    // contact shadow
    const bs=(1.5+fall*1.3)*k;out.makeRotationY(p.yaw).scale(Cc.set(bs,1,bs*(1+fall*.9))).setPosition(p.x+p.ox,.04+p.i*.0004,p.z+p.oz+fall*Math.cos(p.yaw)*.9*p.fdir);if(fall)out.elements[12]+=fall*Math.sin(p.yaw)*.9*p.fdir;P.blob.setMatrixAt(p.i,out)}
  if(P.skin)g3SkinStep(dt);
  for(const k in M)M[k].instanceMatrix.needsUpdate=true;
  // ball
  const b=G3.bs,ball=G3.ball;if(b.k==='held'&&b.p&&b.p.grip){const p=b.p;ball.position.copy(p.grip);ball.rotation.set(0,p.yaw+(p.gy||0),p.gz||0);b.x=ball.position.x;b.y=ball.position.y;b.z=ball.position.z}
  else if(b.k==='held'&&b.p){const p=b.p,c=p.state==='carry'||p.state==='drop'||p.state==='qb'||p.state==='down'||p.state==='cele'?p.chest:p.hand;if(p.state==='cele'||p.state==='throw'||p.state==='catch')ball.position.copy(p.hand);else ball.position.lerpVectors(p.hand,c,.6);ball.rotation.set(0,p.yaw+1.2,.5);b.x=ball.position.x;b.y=ball.position.y;b.z=ball.position.z}
  else{ball.position.set(b.x,b.y,b.z);if(b.k==='fly'){b.spin+=dt*(b.tumble?9:22);if(b.tumble)ball.rotation.set(0,b.yaw||0,b.spin);else ball.rotation.set(b.spin,b.yaw||0,b.pitch||0,'YZX')}else ball.rotation.set(0,b.yaw||0,0)}
  out.makeScale(.8,1,.8).setPosition(b.x,.05,b.z);P.blob.setMatrixAt(22,out);P.blob.instanceMatrix.needsUpdate=true}
