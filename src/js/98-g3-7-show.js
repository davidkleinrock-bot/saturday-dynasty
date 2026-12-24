/* ---------- 3D game day: big-play replay, celebrations, finale ----------
   Replay: after a touchdown, a turnover or a 25+ yard play the field shows a Replay button. It re-stages the same play
     (g3PlayStart is seeded by pd.seed) from a second angle, slows down around the key moment and never locks the game:
     a tap on the field ends it, and calling the next play simply replaces it.
     S.opt.rpl  'b' button (default) | 'a' also runs by itself in Epic games | 'o' off
   Finale (g.over): the winners gather at midfield; trophy games get paper confetti and a trophy hoist, a rivalry win
     hoists that rivalry's trophy, and a home upset of a ranked team or a home rivalry win brings the fans onto the field.
   Everything here only draws; nothing changes a result. */
onUpgrade(S=>{S.opt??={};if(!['b','a','o'].includes(S.opt.rpl))S.opt.rpl='b'});
const g3Rpl=()=>(S&&S.opt&&S.opt.rpl)||'b';
const g3RpBig=pd=>!!(pd.td||pd.p6||pd.fum||pd.k==='int'||((pd.k==='run'||(pd.k==='pass'&&!pd.inc))&&pd.y>=25));
function g3ShowOpt(){const m=g3Rpl();return `<div class="g3-opt"><span><b>Replays</b><small>${m==='o'?'No replay button':m==='a'?'Big plays replay by themselves in Epic games':'A Replay button after touchdowns, turnovers and long gains'}</small></span><div class="g3-seg" role="group" aria-label="Replays">${[['o','Off'],['b','Button'],['a','Auto']].map(([k,n])=>`<button class="${m===k?'on':''}" data-a="g3rpl" data-v="${k}" aria-pressed="${m===k}">${n}</button>`).join('')}</div></div>`}
function g3ShowAct(a,v){if(a==='g3rpl'){if(['b','a','o'].includes(v)){S.opt??={};S.opt.rpl=v;save();render()}return true}
  if(a==='g3rp'){g3Replay();return true}return false}

/* ----- replay ----- */
const g3RpOk=()=>{const r=G3.rp,g=S&&S.live;return !!(r&&g&&r.g===g&&!g.over&&g.log[0]===r.top&&G3.R&&g3Rpl()!=='o')};
function g3RpOff(){G3.rp=null;g3OverlayClear()}
function g3OverlayClear(){if(typeof document==='undefined'||!document.getElementById)return;for(const id of['g3r','g3rb','g3ft']){const e=document.getElementById(id);if(e&&e.remove)e.remove()}}
// The DOM that rides on the field: the Replay button, the REPLAY bug, the finale caption. Rebuilt after every render.
function g3Overlay(){if(typeof document==='undefined'||!document.getElementById)return;g3OverlayClear();const host=document.getElementById('g3h');if(!host||!host.appendChild)return;
  const add=(tag,id,cls,html,a)=>{const e=document.createElement(tag);e.id=id;e.className=cls;e.innerHTML=html;if(a)e.setAttribute('data-a',a);host.appendChild(e);return e};
  if(G3.anim&&G3.anim.rep){add('div','g3r','g3-rp','<b><i></i>Replay</b><span>Tap the field to exit</span>');return}
  if(G3.fin&&G3.fin.tag&&S.live&&S.live.over){add('div','g3ft','g3-call g3-fint'+(G3.fin.tag.length>34?' lg':''),`<b>${esc(G3.fin.tag)}</b>`);return}
  if(g3RpOk()&&!(G3.anim&&G3.anim.lock))add('button','g3rb','g3-rpb','<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M12 5V2L7 6l5 4V7a5 5 0 1 1-5 5H5a7 7 0 1 0 7-7Z" fill="currentColor"/></svg>Replay','g3rp').setAttribute('aria-label','Watch the replay')}
function g3Replay(){const r=G3.rp,g=S&&S.live;if(!g3RpOk()||(G3.anim&&G3.anim.lock))return;try{r.shown=1;g3PlayStart(g,Object.assign({},r.pd,{free:1,rep:1}));g3Overlay();g3Wake()}catch(e){G3.anim=null;try{g3Place(g)}catch(x){}}}
function g3RpAuto(skip){try{const g=S&&S.live;if(skip||g3Rpl()!=='a'||!g||g.tier!==2||!g3RpOk()||G3.rp.shown||g3Reduced())return;g3Replay()}catch(e){}}
// called at the end of g3PlayStart
function g3ShowStart(g,A){const pd=A.pd;A.keys.sort((a,b)=>a-b);
  if(!A.rep){G3.rp=A.lock&&g3RpBig(pd)?{pd,g,top:g.log[0],shown:0}:null;try{sfx3D(A,pd,g)}catch(e){}return}
  // second angle: end zone behind the offence for throws and kicks, low on the near sideline for runs and hits
  const deep=pd.k==='fg'||pd.k==='punt'||((pd.k==='pass'||pd.k==='int')&&(pd.air||pd.y||0)>=12);A.rpc=deep?'rpe':(pd.seed&1)||pd.k==='sack'||pd.fum?'rps':'rpe';
  A.T+=.25;A.rate=1;G3.los.visible=pd.k!=='ko'&&pd.k!=='punt';G3.los.position.x=pd.x0;G3.ltg.visible=false;g3Cam(A.rpc,{cut:1});try{sfxCue('whoosh')}catch(e){}}
function g3ShowStep(A,t){if(A.rep&&typeof LV!=='undefined'&&LV.t){clearTimeout(LV.t);LV.t=0;A.bmw=1}
  if(A.rep){let near=9;for(const k of A.keys)near=Math.min(near,t<k?(k-t)/.6:(t-k)/.42);const slow=1-g3S(cl(near,0,1));A.slow=slow;A.rate=g3L(.92,.22,slow)*(t<A.tm.snap?1.7:1);if(A.tm.score!=null&&!A.hero&&t>A.tm.score+.4&&G3.bs.p){A.hero=1;g3Cam('hero',{p:G3.bs.p,rev:A.pd.k==='int'})}return}
  const X=A.sx;if(X)while(A.xi<X.length&&X[A.xi][0]<=t){const e=X[A.xi++];try{sfxCue(e[1],e[2])}catch(x){}}}
function g3ShowEnd(A,skip){if(A.rep&&A.bmw&&S&&S.live&&S.live.bmw&&typeof lvSched==='function'){try{lvSched(S.live)}catch(e){}}if(A.rep){try{sfxCue('whoosh')}catch(e){}return}
  // a skipped play still gets its whistle, roar or groan: flush what matters, drop the incidental thuds
  const X=A.sx;if(X)for(;A.xi<X.length;A.xi++){const e=X[A.xi];if(e[3]){try{sfxCue(e[1],e[2])}catch(x){}}}}
// extra camera modes; returns the follow rate when it has set the shot
function g3ShowCam(cm,d,b,F,t){const m=cm.mode,A=G3.anim,s=F.dir,sl=A&&A.slow||0;
  if(m==='rpe'){const pre=A&&A.t<A.tm.snap+.5?1:0;d.p.set(cl(b.x-s*(17-sl*7+pre*3),-74,74),6.2-sl*2.6+pre,F.bz*.4+(b.z-F.bz)*.45);d.l.set(b.x+s*(4-sl*3),1.3+Math.min(6,(b.y||0)*.45),b.z);d.f=25-sl*8+pre*5;return 4.2}
  if(m==='rps'){const dist=Math.max(6,28.6-b.z);d.p.set(cl(b.x-s*3.2,-62,62),1.3,28.6);d.l.set(b.x+s*1.2,1.45+Math.min(5,(b.y||0)*.4),b.z);d.f=cl(2*Math.atan(4.1/dist)*57.3,7,32)*(1-sl*.22);return 5.5}
  if(m==='fin'){const f=G3.fin;if(!f)return 0;const ft=f.t,a=Math.sin(ft*.16+.4)*.55;
    if(f.storm&&ft<f.cut){const k=g3S(ft/f.cut);d.p.set(g3L(-46,-28,k),g3L(31,21,k),g3L(57,50,k));d.l.set(g3L(-6,0,k),g3L(2,0,k),g3L(-8,-2,k));d.f=g3L(33,29,k);return 2.2}
    if(f.kind||f.storm){if(!f.cutDone&&ft>=f.cut){f.cutDone=1;G3.camCut=1}
      if(ft<f.cut){const k=g3S(ft/f.cut);d.p.set(g3L(-16,-6,k),g3L(15,9,k),g3L(50,36,k));d.l.set(0,g3L(5,3,k),0);d.f=g3L(20,24,k);return 2.2}
      const r=f.storm?21:10.5;d.p.set(Math.sin(a)*r,f.storm?9.5:2.5+Math.sin(ft*.21)*.35,(f.storm?1.5:f.cz)+Math.cos(a)*r*1.12);d.l.set(0,f.storm?1.6:2.75,f.cz-.4);d.f=f.storm?27:30;return 2}
    return 0}
  return 0}

/* ----- trophy: original, generic shapes (cup, bell, lantern, plaque) built from lathes and boxes ----- */
function g3TrophyMesh(kind,name){const grp=new THREE.Group(),parts=[],base=[],glow=[],V=(r,y)=>new THREE.Vector2(r,y),lathe=(pts,seg)=>new THREE.LatheGeometry(pts.map(p=>V(p[0],p[1])),seg||16);
  const sh=kind==='rival'?(/bell/i.test(name)?'bell':/lantern|lamp/i.test(name)?'lantern':/cup|trophy|crown/i.test(name)?'cup':'plaque'):'cup',col=kind==='title'?'#f6c64a':kind==='bowl'?'#d9dde2':'#c98a3c';
  {const b=new THREE.CylinderGeometry(.21,.25,.14,8);b.translate(0,.07,0);base.push(b);const b2=new THREE.CylinderGeometry(.16,.19,.07,8);b2.translate(0,.175,0);base.push(b2)}
  if(sh==='cup'){parts.push(lathe([[.001,.2],[.11,.21],[.055,.27],[.04,.42],[.07,.48],[.2,.6],[.27,.82],[.29,.98],[.26,.98],[.24,.84],[.17,.64],[.001,.52]]));
    if(kind!=='rival')for(const s of[-1,1]){const h=new THREE.TorusGeometry(.13,.024,6,10,Math.PI);h.rotateZ(-s*Math.PI/2);h.translate(s*.26,.8,0);parts.push(h)}
    if(kind==='title'){const f=new THREE.SphereGeometry(.085,10,8);f.scale(1,1.7,1);f.translate(0,1.16,0);parts.push(f);const st=new THREE.CylinderGeometry(.02,.02,.14,6);st.translate(0,1.02,0);parts.push(st)}}
  else if(sh==='bell'){parts.push(lathe([[.001,.98],[.06,.97],[.1,.9],[.13,.7],[.2,.44],[.3,.27],[.31,.22],[.27,.22],[.18,.42],[.1,.7],[.001,.86]]));const k=new THREE.SphereGeometry(.07,8,6);k.translate(0,.25,0);parts.push(k);const y=new THREE.TorusGeometry(.07,.022,6,10);y.translate(0,1.03,0);parts.push(y)}
  else if(sh==='lantern'){for(const[sx,sz]of[[-1,-1],[1,-1],[-1,1],[1,1]]){const p=new THREE.BoxGeometry(.03,.56,.03);p.translate(sx*.15,.5,sz*.15);parts.push(p)}const lo=new THREE.BoxGeometry(.36,.05,.36);lo.translate(0,.235,0);parts.push(lo);parts.push(lathe([[.26,.78],[.2,.86],[.07,.96],[.05,1.02],[.001,1.03]],4));const y=new THREE.TorusGeometry(.1,.018,6,10);y.translate(0,1.1,0);parts.push(y);
    const c=new THREE.BoxGeometry(.22,.48,.22);c.translate(0,.52,0);glow.push(c)}
  else{const bd=new THREE.BoxGeometry(.62,.72,.07);bd.translate(0,.62,0);base.push(bd);const pl=new THREE.CylinderGeometry(.2,.2,.03,6);pl.rotateX(Math.PI/2);pl.scale(1,1.15,1);pl.translate(0,.64,.045);parts.push(pl);const rim=new THREE.TorusGeometry(.24,.02,6,6);rim.scale(1,1.15,1);rim.translate(0,.64,.045);parts.push(rim)}
  const metal=g3Mat('MeshStandardMaterial',{color:g3Col(col),roughness:.28,metalness:.35,emissive:g3Col(col).multiplyScalar(G3.night?.5:.34),side:THREE.DoubleSide});
  const m1=new THREE.Mesh(g3Merge(parts),metal);m1.castShadow=!!G3.Q.sh;grp.add(m1);grp.add(new THREE.Mesh(g3Merge(base),g3Mat('MeshStandardMaterial',{color:g3Col('#2a1c12'),roughness:.6})));
  if(glow.length)grp.add(new THREE.Mesh(g3Merge(glow),g3Mat('MeshBasicMaterial',{color:new THREE.Color(2.2,1.5,.5)})));
  grp.scale.setScalar(1.12);return grp}

/* ----- paper confetti: tumbling instanced rectangles, lit by which way they face, settling on the turf ----- */
function g3Paper(id){const sc=G3.sc,n=G3.q==='low'?700:1600,t=T(id),r=g3Rnd(id*37+5);
  if(G3.paper){sc.remove(G3.paper.m);G3.paper=null}
  const geo=g3Keep(new THREE.PlaneGeometry(.34,.19)),mat=g3Mat('MeshBasicMaterial',{color:0xffffff,side:THREE.DoubleSide}),u={uCt:{value:0},uCh:{value:19}};
  mat.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.vertexShader='attribute vec4 aC;uniform float uCt;uniform float uCh;\n'+s.vertexShader
    .replace('#include <color_vertex>',`#include <color_vertex>
float g3f=uCt*aC.w-aC.z,g3G=uCh*1.1,g3q=max(g3f,0.),g3m=mod(g3q,uCh+g3G),g3lap=floor(g3q/(uCh+g3G));
float g3h1=fract(sin((aC.x+g3lap*7.13)*12.9898+aC.y*78.233)*43758.5453),g3h2=fract(g3h1*91.7+g3lap*.37);
float g3y=uCh-g3m,g3lie=step(g3y,.05),g3a=mix(uCt*(3.+g3h1*5.)+g3h1*40.,1.5708,g3lie),g3b=mix(uCt*(2.+g3h2*4.),0.,g3lie)+g3h2*30.;
vec3 g3v=position*step(0.,g3f);g3v=vec3(g3v.x,g3v.y*cos(g3a),g3v.y*sin(g3a));g3v=vec3(g3v.x*cos(g3b)+g3v.z*sin(g3b),g3v.y,g3v.z*cos(g3b)-g3v.x*sin(g3b));
vec3 g3n=vec3(cos(g3a)*sin(g3b),-sin(g3a),cos(g3a)*cos(g3b));
vec3 g3rot=g3v;g3v+=vec3(aC.x+(g3h1-.5)*9.*min(g3lap,1.)+sin(uCt*1.3+g3h1*6.28)*.9*(1.-g3lie),max(g3y,.04+g3h1*.03),aC.y+(g3h2-.5)*7.*min(g3lap,1.)+cos(uCt*1.1+g3h2*6.28)*.7*(1.-g3lie));
{float g3k=smoothstep(1.5,7.,distance(cameraPosition,(modelMatrix*vec4(g3v,1.)).xyz));g3v-=g3rot*(1.-g3k);}
vColor.xyz*=.5+.5*abs(dot(g3n,vec3(.3,.9,.3)));`).replace('#include <begin_vertex>','vec3 transformed=g3v;')};
  const m=new THREE.InstancedMesh(geo,mat,n),a=new Float32Array(n*4),I=new THREE.Matrix4(),c2=lum(t.c2)>.08&&t.c2.toLowerCase()!==t.c1.toLowerCase()?t.c2:'#ffffff',pal=[t.c1,c2,'#ffffff','#f6c64a',lum(t.c1)>.08?t.c1:c2].map(g3Col),gs=()=>(r()+r()+r()-1.5)/1.5;
  for(let i=0;i<n;i++){a[i*4]=cl(gs()*26,-46,46);a[i*4+1]=cl(1.5+gs()*15,-24,24);a[i*4+2]=r()*r()*46;a[i*4+3]=2.3+r()*2.2;m.setMatrixAt(i,I);m.setColorAt(i,pal[Math.floor(r()*pal.length)])}
  geo.setAttribute('aC',new THREE.InstancedBufferAttribute(a,4));m.frustumCulled=false;m.renderOrder=4;sc.add(m);G3.disp.push(m);G3.paper={m,u,t:0}}

/* ----- fans on the field: shader-driven runners (from the wall to a spot around midfield), then a bouncing crowd ----- */
const G3_RUSH=`float g3k=clamp((uSt-aB.x)/aB.y,0.,1.),g3e=1.-(1.-g3k)*(1.-g3k),g3run=step(.0001,g3k)*step(g3k,.999);
vec2 g3xz=mix(aA.xy,aA.zw,g3e);float g3dr=mix(1.9,0.,clamp((uSt-aB.x)/.55,0.,1.));
float g3hp=abs(sin(uSt*mix(5.2+aB.z*3.,10.,g3run)+aB.z*40.))*mix(.42*step(aB.z,.8),.2,g3run);
vec3 g3of=vec3(g3xz.x,g3dr+g3hp*uHop,g3xz.y);mat3 g3m=mat3(instanceMatrix);float g3on=step(aB.x,uSt);
`;
function g3Storm(g){const sc=G3.sc,n=G3.q==='low'?420:900,r=g3Rnd(g.h*71+g.a*13+9),u={uSt:{value:0}},ring=g3Ring(.6),pal=g3Palette(g.h).map(g3Col),skin=['#f1c9a5','#d9a57c','#b07c56','#7c5236','#4f3424'].map(g3Col),pants=['#27384f','#1d2226','#b9ad8f','#3b4a63','#5a5148'].map(g3Col);
  if(G3.storm){for(const m of G3.storm.ms)sc.remove(m);G3.storm=null}
  // one fan, in three colour groups: shirt (torso + raised arms), skin (head), legs
  const lt=new THREE.LatheGeometry([[.27,0],[.36,.5],[.4,.78],[.26,.92],[.1,.98]].map(p=>new THREE.Vector2(p[0],p[1])),7);lt.scale(1,1,.6);lt.translate(0,.98,0);const tor=[lt];
  for(const s of[-1,1]){const a=new THREE.CylinderGeometry(.07,.09,.74,5,1,true);a.translate(0,.37,0);a.rotateZ(-s*.42);a.translate(s*.34,1.74,0);tor.push(a)}
  const head=new THREE.IcosahedronGeometry(.2,0);head.scale(1,1.12,1);head.translate(0,2.2,0);const hs=[head];for(const s of[-1,1]){const f=new THREE.IcosahedronGeometry(.075,0);f.translate(s*.65,2.44,0);hs.push(f)}
  const legs=[];for(const s of[-1,1]){const l=new THREE.CylinderGeometry(.15,.1,1,6,1,true);l.translate(s*.16,.5,0);legs.push(l)}
  const A=new Float32Array(n*4),B=new Float32Array(n*3),dm=new THREE.Object3D(),mk=(geo,ms,hop)=>{const mat=g3Mat(ms?'MeshBasicMaterial':'MeshLambertMaterial',ms||{color:0xffffff});
    mat.onBeforeCompile=s=>{Object.assign(s.uniforms,u,{uHop:{value:hop}});s.vertexShader='attribute vec4 aA;attribute vec3 aB;uniform float uSt;uniform float uHop;\n'+s.vertexShader.replace('#include <begin_vertex>',G3_RUSH+'float g3ar=step(1.72,position.y)*step(.26,abs(position.x))*uHop,g3dn=step(.52,fract(aB.z*7.3))*(1.-.6*g3run);vec3 g3q=position;g3q.y=mix(g3q.y,3.3-g3q.y,g3ar*g3dn);g3q.x+=g3ar*(1.-g3dn)*sin(uSt*7.+aB.z*31.)*.16*(position.y-1.72);g3q.z+=g3ar*g3dn*.12;vec3 transformed=g3q*g3on*mix(1.,1.-g3hp*.5,1.-uHop)+vec3(dot(g3m[0],g3of)/dot(g3m[0],g3m[0]),dot(g3m[1],g3of)/dot(g3m[1],g3m[1]),dot(g3m[2],g3of)/dot(g3m[2],g3m[2]))*vec3(1.,uHop,1.);')};
    geo.setAttribute('aA',new THREE.InstancedBufferAttribute(A,4));geo.setAttribute('aB',new THREE.InstancedBufferAttribute(B,3));const m=new THREE.InstancedMesh(geo,mat,n);m.frustumCulled=false;sc.add(m);G3.disp.push(m);return m};
  const bg=g3Keep(new THREE.PlaneGeometry(1.5,1.5));bg.rotateX(-Math.PI/2);bg.translate(0,.045,0);
  const ms=[mk(g3Merge(tor)),mk(g3Merge(hs)),mk(g3Merge(legs)),mk(bg,{map:g3Dot('blob',[[0,'rgba(0,0,0,.62)'],[.45,'rgba(0,0,0,.32)'],[1,'rgba(0,0,0,0)']],64),transparent:true,depthWrite:false,opacity:G3.night?.5:.4},0)];ms[3].renderOrder=3;
  let maxT=0;for(let i=0;i<n;i++){let st;do{st=Math.floor(r()*(ring.length-1))}while(ring[st].x<-G3D.A+2&&Math.abs(ring[st].z)<9);const p=ring[st],q=ring[st+1],k=r(),fx=g3L(p.x,q.x,k),fz=g3L(p.z,q.z,k);
    // where they end up: a thick ring around the players at midfield, thinning toward the numbers
    const ang=r()*6.283,rad=6.2+Math.pow(r(),.75)*26,tx=cl(Math.cos(ang)*rad*1.55,-57,57),tz=cl(Math.sin(ang)*rad*.82,-25,25),dist=Math.hypot(tx-fx,tz-fz),del=r()*r()*7.5+(i<n*.12?0:.4),dur=dist/(6.4+r()*3.2);
    A[i*4]=fx;A[i*4+1]=fz;A[i*4+2]=tx;A[i*4+3]=tz;B[i*3]=del;B[i*3+1]=dur;B[i*3+2]=r();maxT=Math.max(maxT,del+dur);
    const s=.92+r()*.2;dm.position.set(0,0,0);dm.rotation.y=Math.atan2(tx-fx,tz-fz);dm.scale.set(s,s*(.95+r()*.12),s);dm.updateMatrix();for(const m of ms)m.setMatrixAt(i,dm.matrix);
    ms[0].setColorAt(i,pal[Math.floor(r()*pal.length)]);ms[1].setColorAt(i,skin[Math.floor(r()*r()*4.99)]);ms[2].setColorAt(i,pants[Math.floor(r()*pants.length)])}
  G3.storm={ms,u,maxT}}

/* ----- finale ----- */
function g3FinaleOff(){if(!G3.fin)return;G3.fin=null;const sc=G3.sc;if(G3.paper){sc.remove(G3.paper.m);G3.paper=null}if(G3.storm){for(const m of G3.storm.ms)sc.remove(m);G3.storm=null}if(G3.tro){sc.remove(G3.tro);G3.tro=null}}
// What the finale stages comes from celCalc (97d-celebrate.js), the one place that decides what a win earns.
function g3FinaleKind(g){const w=g.s[g.h]>g.s[g.a]?g.h:g.a;let c=null;try{const L=typeof celLive==='function'?celLive(g):null;c=L&&L.c}catch(e){}
  const mine=!!(c&&S&&w===S.u),tro=mine&&c.title?c.title.t:'',kind=tro?(c.title.nat?'title':'bowl'):mine&&c.hoist?'rival':'',storm=mine&&!!c.storm;
  return{w,kind,storm,name:kind==='rival'?String((c&&c.hoist&&c.hoist.tr)||'Rivalry trophy'):tro,tag:storm?(kind?String((c&&c.hoist&&c.hoist.tr)||'Rivalry win')+' · Fans storm the field':'Upset! The fans storm the field'):kind==='rival'?String((c&&c.hoist&&c.hoist.tr)||'Rivalry trophy')+' · '+T(w).n:''}}
function g3Finale(g){const P=G3.P,H=G3.home,key=G3.key+'|'+g.s[g.h]+'-'+g.s[g.a];G3.anim=null;
  if(!G3.fin||G3.fin.key!==key){g3FinaleOff();const K=g3FinaleKind(g);G3.fin=Object.assign(K,{key,t:0,cut:K.storm?7.5:K.kind?3.4:0,cz:1.4,T:K.storm?30:K.kind?34:6});
    if(K.kind){if(K.kind!=='rival')g3Paper(K.w);G3.tro=g3TrophyMesh(K.kind,K.name);G3.sc.add(G3.tro)}if(K.storm)g3Storm(g);if(g3Reduced())G3.fin.t=G3.fin.T;try{sfxFinale(g,G3.fin)}catch(e){}}
  const F=G3.fin,w=F.w,W=g3Team(w),L=g3Team(oth(g,w)),ls=w===H?-1:1,ring=F.kind||F.storm;
  if(ring){// hoister (or the loudest man) in the middle facing the main camera, the rest in two arcs behind and beside him
    const C=W[0];C.tx=0;C.tz=F.cz;C.face=0;C.bulk=G3BULK.o[0];g3SetState(C,F.kind?'hoist':'flex');F.hp=F.kind?C:null;const sty=['cele','flex','cele','point','cele','flex','kneelp','cele','point','cele'];
    W.slice(1).forEach((p,i)=>{const inner=i<4,a=inner?(-1.05+i*.7):(-1.5+(i-4)*.6),rr=inner?2.5:4.4;p.tx=Math.sin(a)*rr*1.15;p.tz=F.cz-Math.cos(a)*rr*.62-(inner?.2:.5);p.face=-a*.35;p.bulk=G3BULK.o[p.j];g3SetState(p,sty[i])});
    L.forEach((p,i)=>{p.tx=-ls*(15+i*2.3)-(i%2)*.8;p.tz=ls*(15.5+(i%3)*2.2);p.face=ls>0?0:Math.PI;p.bulk=G3BULK.o[p.j];g3SetState(p,'dej')})}
  else for(const p of P.rigs){const mine=p.team===w,sd=p.team===H?-1:1,r=p.j;p.tx=sd*(2.2+(r%3)*2.6)+(mine?0:sd*3);p.tz=(Math.floor(r/3)-1.5)*3.2+(r%2);p.face=sd<0?Math.PI/2:-Math.PI/2;p.bulk=G3BULK.o[r];g3SetState(p,mine?['cele','flex','cele','point'][r%4]:'dej')}
  for(const p of P.rigs){p.look=null;p.wp=p.sv=null;p.snap=1}
  G3.bs={k:'rest',x:ring?7:0,y:.22,z:9,spin:0};G3.los.visible=G3.ltg.visible=false;G3.hyT=[w===H?1:.1,w===H?.1:1];g3Cam(ring?'fin':'final',{cut:1})}
// every frame: finale clock, shader clocks, trophy on the hoister's hands
function g3ShowTick(dt){const f=G3.fin;g3BallSize();if(!f)return;if(f.t<f.T)f.t=Math.min(f.T,f.t+dt);
  if(G3.paper)G3.paper.u.uCt.value=f.t;if(G3.storm)G3.storm.u.uSt.value=f.t;
  if(f.t<f.T){const hi=f.w===G3.home?0:1;G3.hyT[hi]=1;if(f.storm)G3.hyT[0]=1}
    const tr=G3.tro,p=f.hp;if(tr&&p){tr.position.set(p.hand.x,p.hand.y-.02,p.hand.z);tr.rotation.set(0,p.yaw+Math.sin(f.t*1.3)*.25,Math.sin(f.t*2.1)*.05)}}
// the ball is drawn big for the broadcast angle; close shots bring it back to size
function g3BallSize(){if(G3.ball&&G3.cam){const d=G3.cam.position.distanceTo(G3.ball.position);G3.ball.scale.setScalar((G3.as===2?1.08:1.5)*cl(d/30,.62,G3.bs&&G3.bs.k==='fly'?1.7:1))/* a ball in the air far from the camera stays readable on a phone */}}
const g3ShowLive=()=>G3.fin&&G3.fin.t<G3.fin.T?1:0;
