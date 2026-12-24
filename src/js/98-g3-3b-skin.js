/* ---------- 3D game day: skinned, animated players ----------
   assets/player.glb is a rigged mannequin (23 joints) with motion clips (idle, ready, jog, sprint, push, fall, dive,
   dance, kneel ...). Source and licence: docs/ASSETS.md. It is fetched by relative URL in the background and read by
   the small GLB reader below (the file is made by tools/make-player-asset.mjs, so only what that tool writes is
   supported). All 22 players share one geometry and one set of clips; each has its own skeleton, mixer and kit texture.
   Football moves the library lacks (three-point stance, throw, catch, kick, ball tuck ...) are baked at load from the
   same 16-number poses the simple players use, so both kinds of player follow the same choreography.
   If the file is missing or broken the simple players in 98-g3-3-players.js are used instead. */
const G3_ASSET='assets/player.glb';
const G3S={SC:1.3,TH:.4003,SH:.4281,ANK:.1037,jog:2.75,spr:4.3};
function g3Glb(buf){const dv=new DataView(buf);if(dv.getUint32(0,true)!==0x46546C67)throw new Error('not a GLB');const jl=dv.getUint32(12,true),J=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,20,jl))),b0=20+jl+8;
  const CT={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array},NC={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16};
  const acc=i=>{const a=J.accessors[i],v=J.bufferViews[a.bufferView],A=CT[a.componentType],n=NC[a.type],o=b0+(v.byteOffset||0)+(a.byteOffset||0),bpe=A.BYTES_PER_ELEMENT,st=v.byteStride||bpe*n;
    if(st===bpe*n)return new A(buf.slice(o,o+a.count*n*bpe));const k=st/bpe,raw=new A(buf.slice(o,o+a.count*st)),out=new A(a.count*n);for(let e=0;e<a.count;e++)for(let c=0;c<n;c++)out[e*n+c]=raw[e*k+c];return out};
  if(!J.skins||!J.meshes||!J.animations||!J.extras||!J.extras.shell)throw new Error('unexpected player model');return{J,acc}}
// G3.as: 0 idle, 1 loading, 2 ready, -1 unavailable. Never throws.
function g3AssetLoad(){if(G3.as)return;
  /* the model is inlined into the page at build time (works in the artifact viewer, offline and from file://) */
  const el=typeof document!=='undefined'&&document.getElementById&&document.getElementById('g3glb');
  if(el&&el.textContent.length>100){G3.as=1;G3.asT=Date.now();const go=()=>{try{const t=atob(el.textContent.trim()),b=new Uint8Array(t.length);for(let i=0;i<t.length;i++)b[i]=t.charCodeAt(i);G3.glb=g3Glb(b.buffer);G3.as=2}catch(e){G3.as=-1}g3Ready()};(typeof requestIdleCallback==='function'?requestIdleCallback:setTimeout)(go);return}
  if(typeof fetch!=='function')return;if(typeof location!=='undefined'&&location.protocol==='file:'){G3.as=-1;return}/* fetch cannot read file: URLs; the primitive players are used */G3.as=1;G3.asT=Date.now();
  const end=v=>{if(G3.as!==1)return;G3.as=v;g3Ready()};
  try{fetch(G3_ASSET,{priority:'low'}).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(b=>{G3.glb=g3Glb(b);end(2)}).catch(()=>end(-1))}catch(e){end(-1)}}
/* ----- library: skeleton description and clips, built once per page (no GL objects) ----- */
function g3SkinLib(){if(G3.lib)return G3.lib;const{J,acc}=G3.glb,nj=J.skins[0].joints.length,names=[],par=[],rest=[],Qn=THREE.Quaternion,V=THREE.Vector3,M4=THREE.Matrix4,wq=[],wp=[],wm=[];
  for(let i=0;i<nj;i++)par.push(-1);
  for(let i=0;i<nj;i++){const n=J.nodes[i];names.push(n.name);rest.push({t:n.translation||[0,0,0],r:n.rotation||[0,0,0,1]});for(const c of n.children||[])par[c]=i}
  for(let i=0;i<nj;i++){const q=new Qn().fromArray(rest[i].r),t=new V().fromArray(rest[i].t);if(par[i]<0){wq[i]=q;wp[i]=t}else{wq[i]=wq[par[i]].clone().multiply(q);wp[i]=t.applyQuaternion(wq[par[i]]).add(wp[par[i]])}
    wm[i]=new M4().compose(wp[i],wq[i],new V(1,1,1))}
  const ix={};names.forEach((n,i)=>ix[n]=i);const ibm=acc(J.skins[0].inverseBindMatrices),inv=[];for(let i=0;i<nj;i++)inv.push(new M4().fromArray(ibm,i*16));
  const L={names,par,rest,wq,wp,wm,ix,inv,nj,I4:new M4(),clips:{},one:{},loco:{},ex:J.extras};
  // a point / frame given in model space (T-pose), expressed in a joint's own frame so it rides with that joint
  L.att=(b,x,y,z)=>new V(x,y,z).applyMatrix4(new M4().copy(wm[ix[b]]).invert());
  L.attM=(b,m)=>new M4().copy(wm[ix[b]]).invert().multiply(m);
  for(const a of J.animations){const tr=[];for(const c of a.channels){const s=a.samplers[c.sampler],t=acc(s.input),o=acc(s.output),nm=names[c.target.node];
      if(c.target.path==='rotation'){const v=new Float32Array(o.length),k=o instanceof Float32Array?1:1/32767;for(let i=0;i<o.length;i++)v[i]=o[i]*k;tr.push(new THREE.QuaternionKeyframeTrack(nm+'.quaternion',t,v))}
      else if(c.target.path==='translation')tr.push(new THREE.VectorKeyframeTrack(nm+'.position',t,new Float32Array(o)))}
    L.clips[a.name]=new THREE.AnimationClip(a.name,-1,tr)}
  G3.lib=L;g3SkinMoves(L);return L}
// 16-number pose (see 98-g3-3-players.js) -> local joint rotations. The pose is mirrored so the ball arm is the right arm.
// o.aL / o.aR = [upper-arm direction, forearm direction] in the chest's frame (x = player's left, y up, z forward) overrides an arm.
function g3PoseBones(L,Q,o){const T=g3PoseBones.t||(g3PoseBones.t={q:new THREE.Quaternion(),q2:new THREE.Quaternion(),m:new THREE.Matrix4(),m2:new THREE.Matrix4(),a:new THREE.Vector3(),b:new THREE.Vector3(),c:new THREE.Vector3(),h:new THREE.Vector3(),X:new THREE.Vector3(1,0,0),Y:new THREE.Vector3(0,1,0),Z:new THREE.Vector3(0,0,1)});
  const D={},nq=()=>new THREE.Quaternion(),rx=a=>nq().setFromAxisAngle(T.X,a),ry=a=>nq().setFromAxisAngle(T.Y,a),rz=a=>nq().setFromAxisAngle(T.Z,a),lean=Q[0],tw=-Q[15]/3,hl=lean*.3,spl=Q[5];
  D.hips=rx(hl);D.spine1=rx(lean*.25).multiply(ry(tw));D.spine2=rx(lean*.25).multiply(ry(tw));D.spine3=rx(lean*.2).multiply(ry(tw));
  const hp=-lean*.72+Q[14];D.neck=rx(hp*.4);D.head=rx(hp*.6);let hipY=0;
  for(const[s,sg,i]of[['L',1,3],['R',-1,1]]){const th=Q[i],kn=Q[i+1];D['thigh'+s]=rx(-(th+hl)).multiply(rz(sg*spl));D['shin'+s]=rx(kn);D['foot'+s]=rx(cl((th-kn)*.75,-.9,.6));
    hipY=Math.max(hipY,G3S.TH*Math.cos(th)*Math.cos(spl)*.985+G3S.SH*Math.cos(th-kn))}
  for(const[s,sg,i]of[['L',1,6],['R',-1,9]]){const ov=o&&o['a'+s],A=T.a,W=T.b;
    if(ov){A.fromArray(ov[0]).normalize();W.fromArray(ov[1]).normalize()}else{const at=Q[i],ab=Q[i+1],f=at+Q[i+2],ca=Math.cos(ab);A.set(sg*Math.sin(ab),-Math.cos(at)*ca,Math.sin(at)*ca).normalize();W.set(sg*Math.sin(ab)*.3,-Math.cos(f),Math.sin(f)).normalize()}
    const H=T.h.crossVectors(A,W);if(H.lengthSq()<1e-5)H.crossVectors(A,T.Z);if(H.lengthSq()<1e-5)H.set(1,0,0);H.normalize();
    const a0=T.c.set(sg,0,0),h0=new THREE.Vector3(0,-sg,0),el=Math.acos(cl(A.dot(W),-1,1));
    T.m.makeBasis(A,H,new THREE.Vector3().crossVectors(A,H));T.m2.makeBasis(a0,h0,new THREE.Vector3().crossVectors(a0,h0));
    D['arm'+s]=nq().setFromRotationMatrix(T.m).multiply(T.q.setFromRotationMatrix(T.m2).invert());D['fore'+s]=nq().setFromAxisAngle(h0,el)}
  const out={};for(let b=1;b<L.nj;b++){const n=L.names[b],d=D[n];out[n]=d?T.q.copy(L.wq[L.par[b]]).invert().multiply(d).multiply(L.wq[b]).clone():new THREE.Quaternion().fromArray(L.rest[b].r)}
  // hips: keep the feet on the ground, shift back a little when leaning
  const dy=hipY+G3S.ANK-L.wp[L.ix.thighL].y+(Q[12]||0),dz=-Math.sin(lean)*.16,h=T.a.set(0,dy,dz).applyQuaternion(T.q.copy(L.wq[0]).invert());
  out._hip=[L.rest[L.ix.hips].t[0]+h.x,L.rest[L.ix.hips].t[1]+h.y,L.rest[L.ix.hips].t[2]+h.z];return out}
// bake fn(t,Q[,o]) into a clip
function g3Bake(L,name,dur,fps,fn){const n=Math.max(2,Math.round(dur*fps)+1),times=new Float32Array(n),tr={},Q=new Float32Array(16),hip=new Float32Array(n*3);
  for(let b=1;b<L.nj;b++)tr[L.names[b]]=new Float32Array(n*4);
  for(let f=0;f<n;f++){const t=dur*f/(n-1);times[f]=t;for(let i=0;i<16;i++)Q[i]=G3POSE.stand[i];const o={};fn(t,Q,o);const B=g3PoseBones(L,Q,o);for(const k in tr){const q=B[k],a=tr[k];if(f&&a[f*4-4]*q.x+a[f*4-3]*q.y+a[f*4-2]*q.z+a[f*4-1]*q.w<0){q.x=-q.x;q.y=-q.y;q.z=-q.z;q.w=-q.w}q.toArray(a,f*4)}hip.set(B._hip,f*3)}
  const tracks=Object.keys(tr).map(k=>new THREE.QuaternionKeyframeTrack(k+'.quaternion',times,tr[k]));tracks.push(new THREE.VectorKeyframeTrack('hips.position',times,hip));return L.clips[name]=new THREE.AnimationClip(name,-1,tracks)}
// copy of a clip with some joints held at fixed rotations (ball tuck, hands up ...)
function g3Variant(L,name,base,fix){const src=L.clips[base],t2=new Float32Array([0,src.duration]),tracks=src.tracks.filter(t=>!fix[t.name.split('.')[0]]||!/quaternion/.test(t.name));
  for(const k in fix){const q=fix[k];tracks.push(new THREE.QuaternionKeyframeTrack(k+'.quaternion',t2,new Float32Array([q.x,q.y,q.z,q.w,q.x,q.y,q.z,q.w])))}return L.clips[name]=new THREE.AnimationClip(name,src.duration,tracks)}
function g3SkinMoves(L){const P=G3POSE,cp=(Q,a)=>{for(let i=0;i<16;i++)Q[i]=a[i]},br=(t,s)=>Math.sin(t*Math.PI*2/s);
  g3Bake(L,'set3',2,4,(t,Q)=>{cp(Q,P.set3);Q[0]=1.12;Q[1]=1.12;Q[2]=2.02;Q[3]=1.0;Q[4]=1.9;Q[9]=1.12;Q[14]=-.55;Q[0]+=br(t,2)*.012});
  // two-point football crouch (linebackers, safeties, corners, receivers): knees bent, hips back, chest over the toes, hands at the knees
  g3Bake(L,'set2',2,4,(t,Q,o)=>{cp(Q,P.set2);Q[0]=.68;Q[1]=1.0;Q[2]=1.55;Q[3]=.86;Q[4]=1.42;Q[5]=.16;Q[14]=-.5;Q[0]+=br(t,2)*.014;Q[12]=-Math.abs(br(t,2))*.008;o.aL=[[.2,-.62,.76],[.06,-.42,.9]];o.aR=[[-.2,-.62,.76],[-.06,-.42,.9]]});
  g3Bake(L,'qb',2,4,(t,Q,o)=>{cp(Q,P.qb);Q[0]+=br(t,2)*.015;o.aL=[[.1,-.82,.5],[-.42,-.5,.76]];o.aR=[[-.1,-.82,.5],[.42,-.5,.76]]});
  // under centre: knees bent, back flat, hands together under the snapper (the shotgun stance above stays taller)
  g3Bake(L,'qbu',2,4,(t,Q,o)=>{cp(Q,P.qbu);Q[0]+=br(t,2)*.012;o.aL=[[.1,-.78,.62],[-.1,-.5,.86]];o.aR=[[-.1,-.78,.62],[.1,-.5,.86]]});
  // line play: punch, anchor, reach (left / right) and a rip move, so blockers and rushers do not share one push pose
  g3Bake(L,'blkPunch',.8,20,(t,Q,o)=>{cp(Q,P.block);const e=Math.pow(Math.max(0,br(t,.8)),.7),b=br(t,.4);Q[0]=.34+e*.14;Q[1]+=b*.16;Q[3]-=b*.16;Q[2]+=Math.max(0,b)*.25;Q[4]+=Math.max(0,-b)*.25;Q[14]=-.2;
    const up=[.26-.06*e,-.72+.55*e,.62+.3*e],fo=[.08,.5-.42*e,.86+.1*e];o.aL=[up,fo];o.aR=[[-up[0],up[1],up[2]],[-fo[0],fo[1],fo[2]]]});
  g3Bake(L,'blkAnchor',1.4,10,(t,Q,o)=>{cp(Q,P.block);const b=br(t,1.4),j=br(t,.35);Q[0]=.16+b*.05;Q[1]=.78;Q[2]=1.45+b*.08;Q[3]=.62;Q[4]=1.3+b*.08;Q[5]=.3;Q[12]=-.02+j*.012;Q[14]=-.12;o.aL=[[.24,-.22,.94],[.1,.06,.99]];o.aR=[[-.24,-.22,.94],[-.1,.06,.99]]});
  for(const[nm,sg]of[['blkReachL',1],['blkReachR',-1]])g3Bake(L,nm,.7,16,(t,Q,o)=>{cp(Q,P.block);const b=br(t,.7);Q[0]=.3;Q[5]=.3;Q[15]=-sg*.4;Q[1]=.55+b*.2;Q[2]=.9+Math.max(0,b)*.3;Q[3]=.35-b*.2;Q[4]=.75+Math.max(0,-b)*.3;Q[14]=-.15;
    const far=[[sg*.58,-.2,.79],[sg*.4,.02,.92]],near=[[-sg*.22,-.7,.66],[sg*.1,.35,.93]];o[sg>0?'aL':'aR']=far;o[sg>0?'aR':'aL']=near});
  g3Bake(L,'blkRip',1,16,(t,Q,o)=>{cp(Q,P.block);const u=.5+.5*br(t,1),b=br(t,.5);Q[0]=.5-u*.12;Q[1]+=b*.22;Q[3]-=b*.22;Q[2]+=Math.max(0,b)*.3;Q[4]+=Math.max(0,-b)*.3;Q[15]=.3*u;
    o.aR=[[-.35,-.45+1.2*u,.82-.3*u],[-.05+.2*u,-.1+.95*u,.95-.45*u]];o.aL=[[.3,-.5,.8],[-.1,.15,.98]]});
  // celebrations: flex, point to the sky, a chest-bump leap, and the trophy hoist
  g3Bake(L,'flex',1.2,12,(t,Q,o)=>{const k=Math.abs(br(t,1.2)),e=.5+.5*br(t,.6);Q[0]=-.14;Q[1]=.25;Q[2]=.5+k*.15;Q[3]=.2;Q[4]=.45+k*.15;Q[5]=.2;Q[12]=k*.05;Q[14]=-.25;o.aL=[[.93,.05+e*.1,.25],[.25-e*.3,.93,.2]];o.aR=[[-.93,.05+e*.1,.25],[-.25+e*.3,.93,.2]]});
  g3Bake(L,'point',1.6,8,(t,Q,o)=>{const k=br(t,1.6);Q[0]=-.16;Q[1]=.12;Q[2]=.2;Q[3]=-.05;Q[4]=.12;Q[12]=Math.abs(br(t,.8))*.06;Q[14]=-.55;o.aL=[[.3,.93,.18+k*.05],[.16,.97,.15]];o.aR=[[-.35,-.85,.3],[-.05,-.35,.93]]});
  g3Bake(L,'bump',.9,24,(t,Q,o)=>{const u=t/.9,cr=g3S(g3K(u,0,.28))*(1-g3S(g3K(u,.28,.45))),air=Math.sin(Math.PI*g3K(u,.3,.85));Q[0]=.25*cr-.32*air;Q[1]=.5*cr+.25*air;Q[2]=cr+1.4*air*(1-air);Q[3]=.45*cr+.15*air;Q[4]=.9*cr+.5*air;Q[12]=air*.5;Q[14]=-.3*air;
    const z=.3-.6*air;o.aL=[[.55,-.6+air*.2,z],[.5,-.5,z+.3]];o.aR=[[-.55,-.6+air*.2,z],[-.5,-.5,z+.3]]});
  g3Bake(L,'hoist',1.1,12,(t,Q,o)=>{const k=Math.abs(br(t,1.1));Q[0]=-.1;Q[1]=.1+k*.12;Q[2]=.2+(1-k)*.25;Q[3]=.05+k*.1;Q[4]=.2+(1-k)*.25;Q[12]=k*.1;Q[14]=-.3;o.aL=[[.3,.93,.12],[-.12,.98,.1]];o.aR=[[-.3,.93,.12],[.12,.98,.1]]});
  g3Bake(L,'qbHold',1.2,5,(t,Q,o)=>{Q[0]=.04;Q[1]=.3;Q[2]=.45;Q[3]=-.2;Q[4]=.25;Q[12]=Math.abs(br(t,1.2))*.02;o.aL=[[.25,-.9,.2],[-.75,.45,.5]];o.aR=[[-.3,-.9,.12],[.6,.62,.5]]});
  g3Bake(L,'catch',1,4,(t,Q,o)=>{cp(Q,P.catch);Q[12]=0;o.aL=[[.32,.55,.77],[.02,.82,.57]];o.aR=[[-.32,.55,.77],[-.02,.82,.57]]});
  g3Bake(L,'dej',2,4,(t,Q,o)=>{cp(Q,P.dej);Q[0]=.16+br(t,2)*.012;o.aL=[[.5,-.82,-.25],[-.7,-.45,.55]];o.aR=[[-.5,-.82,-.25],[.7,-.45,.55]]});
  g3Bake(L,'cheer',.9,20,(t,Q,o)=>{cp(Q,P.cele);const k=Math.abs(br(t,.9));Q[12]=k*.3;Q[1]=.1+k*.25;Q[2]=.2+(1-k)*.7;Q[3]=.05+k*.2;Q[4]=.2+(1-k)*.7;const w=br(t,.45)*.12;o.aL=[[.5+w,.84,.1],[.25,.95,.15]];o.aR=[[-.5+w,.84,.1],[-.25,.95,.15]]});
  g3Bake(L,'throw',.5,30,(t,Q,o)=>{const k=g3K(t,0,.46);Q[1]=.35;Q[2]=.4;Q[3]=-.3;Q[4]=.2;const a=k<.5?g3S(k/.5):g3S((k-.5)/.5),mix=(u,v)=>u.map((x,i)=>x+(v[i]-x)*a);
    if(k<.5){Q[15]=-.6*a;Q[0]=-.1*a;o.aR=[mix([-.3,-.85,.3],[-.75,.3,-.55]),mix([.35,.7,.6],[-.25,.95,-.2])]}else{Q[15]=g3L(-.6,.55,a);Q[0]=g3L(-.1,.26,a);o.aR=[mix([-.75,.3,-.55],[-.25,.25,.93]),mix([-.25,.95,-.2],[.05,-.25,.96])]}
    o.aL=[[.45,-.55,.7],[.1,.2,.97]]});
  g3Bake(L,'kick',.55,30,(t,Q)=>{const k=g3K(t,0,.5),a=g3S(k);Q[1]=k<.35?g3L(0,-.95,k/.35):g3L(-.95,1.55,g3S((k-.35)/.65));Q[2]=k<.35?g3L(.1,1.3,k/.35):g3L(1.3,.02,(k-.35)/.65);Q[3]=-.1;Q[4]=.2;Q[0]=g3L(.1,-.18,a);Q[7]=.7;Q[10]=.9;Q[9]=.5*a;Q[6]=-.4*a;Q[12]=k>.5?.08:0});
  // arm overrides on top of the run cycles
  const Q0=new Float32Array(P.stand),tuck=g3PoseBones(L,Q0,{aR:[[-.16,-.93,-.2],[.72,.18,.67]]}),two=g3PoseBones(L,Q0,{aL:[[.25,-.9,.2],[-.75,.45,.5]],aR:[[-.3,-.9,.12],[.6,.62,.5]]}),up=g3PoseBones(L,Q0,{aL:[[.32,.5,.8],[.02,.8,.6]],aR:[[-.32,.5,.8],[-.02,.8,.6]]});
  const arms=(B,s)=>{const o={};for(const k of s)for(const n of['arm','fore'])o[n+k]=B[n+k];return o};
  const sky=g3PoseBones(L,Q0,{aL:[[.3,.93,.18],[.16,.97,.15]]}),wide=g3PoseBones(L,Q0,{aL:[[.97,.12,-.05],[.98,.15,.05]],aR:[[-.97,.12,-.05],[-.98,.15,.05]]});g3Variant(L,'kneelp','kneel',arms(sky,'L'));g3Variant(L,'glideJog','jog',arms(wide,'LR'));
  g3Variant(L,'carryJog','jog',arms(tuck,'R'));g3Variant(L,'carrySprint','sprint',arms(tuck,'R'));{const sa=g3PoseBones(L,Q0,{aR:[[-.16,-.93,-.2],[.72,.18,.67]],aL:[[.22,.12,.97],[.16,.2,.97]]}),ar=arms(sa,'LR');g3Variant(L,'stiffJog','jog',ar);g3Variant(L,'stiffSprint','sprint',ar)}g3Variant(L,'dropJog','jog',arms(two,'LR'));g3Variant(L,'catchJog','jog',arms(up,'LR'));g3Variant(L,'catchSprint','sprint',arms(up,'LR'));
  for(const k of['throw','kick','dive','fall','bump'])L.one[k]=1;for(const k of['glideJog','jog','sprint','carryJog','carrySprint','stiffJog','stiffSprint','dropJog','catchJog','catchSprint'])L.loco[k]=1;
  // how far the dive ends above the ground (hips height at its last key)
  const dv=L.clips.dive.tracks.find(t=>t.name==='hips.position');L.diveH=dv?Math.max(0,new THREE.Vector3().fromArray(dv.values,dv.values.length-3).applyQuaternion(L.wq[0]).y-.17):.6}
/* ----- kit: one texture per player. Top half = the body as a front | back paper doll, bottom half = the jersey shell front | back ----- */
function g3KitPaint(cv,L,kit,num,v){const S=cv.width,x=cv.getContext('2d'),H=S/2,dk=L.ex.doll.k,sh=L.ex.shell,jp=L.ex.joints;
  // body doll: rect in model metres (x across, y up), drawn on both the front and the back half
  const R=(x0,y0,x1,y1,c)=>{x.fillStyle=c;for(const o of[.25,.75]){const px=(o+Math.min(x0,x1)*dk)*S,py=(.5-Math.max(y0,y1)*dk)*S;x.fillRect(px,py,Math.abs(x1-x0)*dk*S,Math.abs(y1-y0)*dk*S)}},M=(x0,y0,x1,y1,c)=>{R(x0,y0,x1,y1,c);R(-x0,y0,-x1,y1,c)};
  x.fillStyle=v.sk;x.fillRect(0,0,S,H);
  const ay=jp.armL[1],elb=jp.foreL[0],wr=jp.handL[0],knee=jp.shinL[1],ank=jp.footL[1];
  R(-.3,.0,.3,1.03,kit.p);M(.172,knee-.1,.3,1.0,lum(kit.p)>.6?kit.j:kit.s);                 // pants with a side stripe
  R(-.3,0,.3,knee-.1,v.sock);R(-.3,knee-.14,.3,knee-.1,kit.j);R(-.3,0,.3,ank+.03,v.cleat);                    // socks, top band, cleats
  R(-.24,1.0,.24,1.5,kit.j);R(-.3,.985,.3,1.03,'#1b1e20');                                                  // jersey under the shell, belt
  M(.2,ay-.16,elb-.05,ay+.16,kit.j);M(elb-.09,ay-.16,elb-.05,ay+.16,kit.n);                                  // sleeve and cuff
  M(elb-.05,ay-.16,wr-.03,ay+.16,v.arm);M(wr-.06,ay-.16,wr-.01,ay+.16,'#f3f3ef');M(wr-.01,ay-.2,1.02,ay+.2,v.gl); // arm / undershirt, wrist tape, gloves
  // jersey shell
  x.fillStyle=kit.j;x.fillRect(0,H,S,H);const k=sh.k,sy=y=>(.75-(y-sh.y0)*k)*S,sx=(o,xm)=>(o+xm*k)*S;
  for(const o of[.25,.75]){x.fillStyle=kit.n;for(const s of[-1,1]){x.fillRect(sx(o,s*.3)-(s<0?0:.03*k*S),sy(1.47),.03*k*S,sy(1.25)-sy(1.47));x.fillRect(sx(o,s*.262)-(s<0?0:.012*k*S),sy(1.47),.012*k*S,sy(1.25)-sy(1.47))}
    x.beginPath();x.ellipse(sx(o,0),sy(1.54),.125*k*S,.05*k*S,0,0,7);x.fill();                               // collar
    x.fillStyle='rgba(0,0,0,.16)';x.fillRect(sx(o,-.4),sy(1.0),.8*k*S,sy(.96)-sy(1.0))}
  x.textAlign='center';x.textBaseline='middle';x.fillStyle=kit.n;x.lineJoin='round';x.strokeStyle=lum(kit.n)>.5?'rgba(0,0,0,.4)':'rgba(255,255,255,.35)';
  const N=String(num);x.font=g3Font(.2*k*S,800);x.lineWidth=S/170;x.strokeText(N,sx(.25,0),sy(1.285));x.fillText(N,sx(.25,0),sy(1.285));
  x.font=g3Font(.27*k*S,800);x.strokeText(N,sx(.75,0),sy(1.27));x.fillText(N,sx(.75,0),sy(1.27))}
/* ----- build ----- */
function g3SkinPlayers(g){const L=g3SkinLib(),sc=G3.sc,q=G3.Q,lowq=G3.q==='low',kits=G3.kits||g3Kits(g),rr=g3Rnd(g.h*977+g.a*31+7),P={rigs:[],m:{},skin:1};G3.P=P;
  const grp=new THREE.Group();sc.add(grp);P.grp=grp;
  const{J,acc}=G3.glb,pr=J.meshes[0].primitives[0],A=pr.attributes,geo=g3Keep(new THREE.BufferGeometry()),BA=THREE.BufferAttribute;
  geo.setAttribute('position',new BA(acc(A.POSITION),3));geo.setAttribute('normal',new BA(acc(A.NORMAL),3,true));geo.setAttribute('uv',new BA(acc(A.TEXCOORD_0),2,true));
  geo.setAttribute('skinIndex',new BA(new Uint16Array(acc(A.JOINTS_0)),4));geo.setAttribute('skinWeight',new BA(acc(A.WEIGHTS_0),4,true));geo.setIndex(new BA(acc(pr.indices),1));
  geo.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,.9,0),1.7);geo.boundingBox=new THREE.Box3(new THREE.Vector3(-1,0,-1),new THREE.Vector3(1,1.9,1));
  const gloss=g3Mat('MeshStandardMaterial',{color:0xffffff,roughness:.24,metalness:.32,side:THREE.DoubleSide}),mk=lowq?g3Mat('MeshLambertMaterial',{color:0xffffff}):g3Mat('MeshStandardMaterial',{color:0xffffff,roughness:.5,metalness:.3});
  const inst=(k,geo2,mat,n)=>{const m=new THREE.InstancedMesh(geo2,mat,n);m.frustumCulled=false;m.castShadow=!!q.sh;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);sc.add(m);P.m[k]=m;G3.disp.push(m);return m};
  const HG=g3HelmetGeo();inst('hel',HG.hel,gloss,22);inst('str',HG.stripe,gloss,22);inst('mask',HG.mask,mk,22);g3BlobNew(P);
  // where the helmet sits on the head joint (model space: head centre, scaled to the mannequin's head)
  const hs=.87;P.helC=L.attM('head',new THREE.Matrix4().compose(new THREE.Vector3(0,L.wp[L.ix.head].y+.142,.012),new THREE.Quaternion(),new THREE.Vector3(hs,hs,hs)));
  P.palmR=L.att('handR',L.wp[L.ix.handR].x-.085,L.wp[L.ix.handR].y-.03,L.wp[L.ix.handR].z+.02);P.palmL=L.att('handL',L.wp[L.ix.handL].x+.085,L.wp[L.ix.handL].y-.03,L.wp[L.ix.handL].z+.02);
  P.chestL=L.att('spine3',0,L.wp[L.ix.spine3].y+.02,.2);P.bellyL=L.att('spine2',-.07,L.wp[L.ix.spine2].y,.2);
  const C=h=>g3Col(h),used=[{},{}],ts=lowq?256:512,hex=c=>'#'+c.getHexString();
  for(let i=0;i<22;i++){const side=i<11?0:1,j=i%11,kit=kits[side];let num;do{num=Math.floor(g3L(G3NUM[j][0],G3NUM[j][1]+.99,rr()))}while(used[side][num]);used[side][num]=1;
    const sk=G3TONE[Math.min(5,Math.floor(rr()*rr()*3.2+rr()*2.9))],sl=rr(),v={sk,arm:sl<.2?'#f3f3ef':sl<.38?'#17191b':sk,gl:rr()<.5?'#f3f3ef':rr()<.5?'#17191b':(kit.j==='#f3f3ef'?kit.n:kit.j),sock:rr()<.6?'#f3f3ef':kit.k,cleat:rr()<.5?'#f3f3ef':'#17191b'};
    const cv=g3Cv(ts,ts);g3KitPaint(cv,L,kit,num,v);const tex=g3Tex(cv,{aniso:Math.min(4,G3.maxAniso)});tex.flipY=false;
    const mat=lowq?g3Mat('MeshLambertMaterial',{map:tex}):g3Mat('MeshStandardMaterial',{map:tex,roughness:.74,metalness:0});
    const bones=L.names.map((n,k)=>{const b=new THREE.Bone();b.name=n;b.position.fromArray(L.rest[k].t);b.quaternion.fromArray(L.rest[k].r);return b});L.par.forEach((p,k)=>{if(p>=0)bones[p].add(bones[k])});
    const o=new THREE.Group(),mesh=new THREE.SkinnedMesh(geo,mat),skel=new THREE.Skeleton(bones,L.inv);o.add(bones[0]);o.add(mesh);mesh.frustumCulled=false;mesh.castShadow=!!q.sh;mesh.bind(skel,L.I4);grp.add(o);G3.disp.push(skel);
    P.m.hel.setColorAt(i,C(kit.h));P.m.str.setColorAt(i,C(kit.s));P.m.mask.setColorAt(i,C(kit.m));
    const p=g3RigNew(i,g,rr,null);p.grip=new THREE.Vector3();p.sk={o,mesh,bones,mx:new THREE.AnimationMixer(o),W:{},st0:-1,sink:0,b:{head:bones[L.ix.head],handR:bones[L.ix.handR],handL:bones[L.ix.handL],foreR:bones[L.ix.foreR],spine3:bones[L.ix.spine3],spine2:bones[L.ix.spine2],hips:bones[L.ix.hips]}};P.rigs.push(p)}
  for(const r of P.rigs){r.tx=r.x;r.tz=r.z;r.snap=1}g3BallNew()}
/* ----- per-frame: pick clips for each player's state, blend, place, hang the helmet and ball on the skeleton ----- */
// state -> [clip when still, family when moving]   families: r run · c carry · d drop back · k hands up
const G3SK={stand:['idle','r'],set2:['set2','r'],set3:['set3','r'],qb:['qb','r'],run:['ready','r'],rush:['ready','r'],bp:['ready','r'],carry:['ready','c'],stiff:['ready','s'],drop:['qbHold','d'],catch:['catch','k'],block:['push',''],cele:['cheer','r'],dej:['dej','r'],hold:['kneel',''],kneel:['kneel',''],throw:['throw',''],kick:['kick',''],tackle:['dive',''],down:['dive',''],qbu:['qbu','r'],flex:['flex','r'],point:['point','r'],bump:['bump',''],glide:['cheer','g'],kneelp:['kneelp',''],hoist:['hoist','r']};
const G3BV={punch:'blkPunch',anchor:'blkAnchor',reachL:'blkReachL',reachR:'blkReachR',rip:'blkRip'};
const G3FAM={r:['jog','sprint'],c:['carryJog','carrySprint'],s:['stiffJog','stiffSprint'],d:['dropJog','dropJog'],k:['catchJog','catchSprint'],g:['glideJog','glideJog']};
// body lean from the feet: into the acceleration (forward when driving off, back when planting to stop) and into a turn
const G3LN={f:.011,s:.014,fmax:.2,bmax:.16,smax:.26};
function g3Lean(p,dt){const s=p.state,on=!(s==='down'||s==='tackle'||s==='kneel'||s==='hold'||s==='kneelp'||s==='block'||s==='throw'||s==='kick'||s==='bump')&&p.ax!=null&&!p.snap,sy=Math.sin(p.yaw),cy=Math.cos(p.yaw);
  let f=0,l=0;if(on){const aF=p.ax*sy+p.az*cy,aL=p.ax*cy-p.az*sy,v=Math.hypot(p.vx||0,p.vz||0),back=s==='bp'||s==='drop';f=cl(aF*G3LN.f*(back?-.6:1),-G3LN.bmax,G3LN.fmax);l=cl(-aL*G3LN.s*cl(v/4,0,1),-G3LN.smax,G3LN.smax)}
  const k=p.snap?1:dt<=0?0:Math.min(1,dt*9);p.lnF=(p.lnF||0)+(f-(p.lnF||0))*k;p.lnS=(p.lnS||0)+(l-(p.lnS||0))*k}
function g3SkinStep(dt){const P=G3.P,L=G3.lib,M=P.m,SC=G3S.SC,kb=dt>0?1-Math.exp(-dt*11):1,T=g3SkinStep.t||(g3SkinStep.t={m:new THREE.Matrix4(),v:new THREE.Vector3(),v2:new THREE.Vector3(),s:new THREE.Vector3()}),hd=T.m,out=T.v;
  for(const p of P.rigs){const sk=p.sk,o=sk.o,W=sk.W,s=p.state,sp=p.sp,t=G3.t-p.st0,def=G3SK[s]||G3SK.stand,fresh=sk.st0!==p.st0||sk.st!==s;sk.st0=p.st0;sk.st=s;
    for(const k in W)W[k].t=0;
    const want=(name,w)=>{if(w<=0)return;let e=W[name];if(!e){const a=sk.mx.clipAction(L.clips[name]);e=W[name]={a,w:0,t:0,on:0,one:!!L.one[name],loco:!!L.loco[name]};if(e.one){a.setLoop(THREE.LoopOnce,1);a.clampWhenFinished=true}if(e.loco)a.timeScale=0}
      e.t=w;if(!e.on||(fresh&&e.one)){e.on=1;e.a.reset();e.a.play();if(!e.one&&!e.loco)e.a.time=p.seed*e.a.getClip().duration;if(e.one)e.a.timeScale=name==='fall'?1.5:name==='dive'?1.15:1}};
    let still=def[0];const fam=G3FAM[def[1]];
    if(s==='down'&&p.fdir<0)still='fall';else if(s==='cele'&&p.seed>.8&&p!==G3.bs.p)still='dance';else if((s==='run'||s==='rush'||s==='bp')&&sp<.4&&t>.5)still='idle';
    const mv=fam?g3S(g3K(sp,.7,2.2)):0,fast=g3S(g3K(sp,4.6,7.4));
    if(still==='push'){const bv=G3BV[p.bv];if(bv)want(bv,1-mv);else{want('push',(1-mv)*.62);want('ready',(1-mv)*.38)}}else want(still,1-mv);if(mv>0){want(fam[0],mv*(1-fast));want(fam[1],mv*fast)}
    // run cycle follows the ground covered, so feet do not slide (and a backpedal plays the cycle in reverse)
    const back=s==='bp'||s==='drop';p.cyc+=p.dd/(g3L(G3S.jog,G3S.spr,fast)*SC)*(back?-1:1);const cy=p.cyc-Math.floor(p.cyc);
    for(const k in W){const e=W[k];if(!e.on)continue;e.w=p.snap||dt<=0&&fresh?e.t:e.w+(e.t-e.w)*kb;if(e.w<.004&&e.t===0){e.on=0;e.w=0;e.a.stop();continue}e.a.enabled=true;e.a.weight=e.w;if(e.loco)e.a.time=cy*e.a.getClip().duration}
    sk.mx.update(dt);
    // a dive ends in the air in the clip: bring the body down to the turf
    const dive=W.dive&&W.dive.on?W.dive.w:0,sinkT=dive*g3S(g3K(t,.08,.34))*L.diveH;sk.sink+=(sinkT-sk.sink)*(p.snap?1:Math.min(1,dt*14+(dt<=0?1:0)));
    const bk=1+(p.bulk-1)*.62;o.position.set(p.x+p.ox,p.oy-sk.sink*SC,p.z+p.oz);g3Lean(p,dt);o.rotation.set(p.lnF,p.yaw,p.lnS,'YXZ');o.scale.set(SC*bk,SC*(1+(p.bulk-1)*.12),SC*(1+(p.bulk-1)*.8));o.updateMatrixWorld(true);
    const B=sk.b;hd.multiplyMatrices(B.head.matrixWorld,P.helC);M.hel.setMatrixAt(p.i,hd);M.str.setMatrixAt(p.i,hd);M.mask.setMatrixAt(p.i,hd);p.head.setFromMatrixPosition(hd);
    p.chest.copy(P.chestL).applyMatrix4(B.spine3.matrixWorld);const hR=T.v2.copy(P.palmR).applyMatrix4(B.handR.matrixWorld);
    // where the ball sits for this state (two hands, tucked, or in the throwing hand)
    if(s==='catch'||s==='qb'||s==='qbu'||s==='drop'||s==='hold'||s==='hoist'){p.hand.copy(P.palmL).applyMatrix4(B.handL.matrixWorld).add(hR).multiplyScalar(.5);p.grip.copy(p.hand);p.gy=1.57;p.gz=0}
    else{p.hand.copy(hR);if(s==='carry'||s==='stiff'||s==='down'||s==='tackle'||s==='kneel'){p.grip.copy(P.bellyL).applyMatrix4(B.spine2.matrixWorld).lerp(hR,.45);p.gy=.5;p.gz=.2}else{p.grip.copy(hR);p.gy=1.2;p.gz=.5}}
    const fall=Math.min(1,dive+(W.fall&&W.fall.on?W.fall.w*g3K(t,.2,.7):0)),bs=(1.5+fall*1.3)*p.bulk;T.s.set(bs,1,bs*(1+fall*.9));
    out.setFromMatrixPosition(B.hips.matrixWorld);hd.makeRotationY(p.yaw).scale(T.s).setPosition(g3L(p.x+p.ox,out.x,fall),.04+p.i*.0004,g3L(p.z+p.oz,out.z,fall));P.blob.setMatrixAt(p.i,hd);p.snap=0}}
