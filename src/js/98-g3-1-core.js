/* ---------- 3D game day: core (98-g3-*.js) ----------
   A real-time WebGL stadium, field, crowd and 22 procedural players that sits where the flat 2D field was.
   Three.js is fetched from a CDN the first time a game is opened; if the script or WebGL is missing the
   game quietly keeps the 2D field. Nothing here changes results: the engine emits 'play' after each snap
   and this layer only draws what happened.
     S.opt.gfx  'auto' | 'high' | 'low' | '2d'   (auto: starts high and steps quality down by itself to hold frame rate;
                S.opt.gfxSet=1 once the player picked a level by hand)
     S.opt.gspd 'n' normal | 'f' fast | 'i' instant (no play animation)
   Shared files call in through: g3Field, g3IntroHost, g3AfterRender, g3Snap, g3Busy, g3Skip, g3Act, g3OptRow.
   Files: 1 core (loader, renderer, loop) · 2 stadium · 3 players · 4 plays · 5 camera, weather, entrance. */
const G3_URLS=['https://cdn.jsdelivr.net/npm/three@0.158.0/build/three.min.js','https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js'];
const G3={st:0,as:0,can:null,R:null,raf:0,t:0,anim:null,intro:null,dyn:1,ms:0,msN:0,stat:{},dead:0};
const G3Q={high:{dpr:2,sh:2048,fans:15000,tex:4096,rain:2600,aniso:8,trees:260},low:{dpr:1.25,sh:0,fans:5200,tex:2048,rain:500,aniso:2,trees:90}};
let THREE=null;
// 'high' used to be the silent default, so a save that has it without gfxSet never chose it: those go to auto.
onUpgrade(S=>{S.opt??={};const o=S.opt;if(!['auto','high','low','2d'].includes(o.gfx))o.gfx='auto';if(o.gfxSet==null){if(o.gfx==='high')o.gfx='auto';o.gfxSet=o.gfx==='auto'?0:1}if(!['n','f','i'].includes(o.gspd))o.gspd='n'});
const g3Mode=()=>(S&&S.opt&&S.opt.gfx)||'auto';
const g3Spd=()=>(S&&S.opt&&S.opt.gspd)||'n';
/* ----- auto quality: a ladder the frame loop walks down when frames run long. The level is remembered per device. -----
   0 full · 1 no bloom, 1.5x pixels · 2 no shadow maps, 1.25x · 3 thinner crowd, 1x · 4 0.8x pixels, thinnest crowd */
const G3_LVK='saturday-dynasty-gfx',G3LV=[{dpr:2,post:1,sh:1,fans:1},{dpr:1.5,post:0,sh:1,fans:1},{dpr:1.25,post:0,sh:0,fans:.8},{dpr:1,post:0,sh:0,fans:.55},{dpr:.8,post:0,sh:0,fans:.38}];
function g3LvLoad(){try{const v=+localStorage.getItem(G3_LVK);if(v>=0&&v<G3LV.length&&localStorage.getItem(G3_LVK)!=null)return v|0}catch(e){}
  try{const n=navigator;return(n.deviceMemory&&n.deviceMemory<=4)||(n.hardwareConcurrency&&n.hardwareConcurrency<=4)?1:0}catch(e){return 0}}
function g3LvSet(n,keep){n=cl(n,0,G3LV.length-1);const L=G3LV[n];G3.lv=n;G3.stat.lv=n;if(keep){try{localStorage.setItem(G3_LVK,String(n))}catch(e){}}
  if(!G3.R)return;if(!L.post&&G3.post){G3.post=null;G3.stat.post=0}
  if(!L.sh&&G3.L&&G3.L.sun.castShadow){G3.L.sun.castShadow=false;G3.R.shadowMap.enabled=false;if(G3.P&&G3.P.blob)G3.P.blob.material.opacity=.8}
  for(const m of G3.fanM||[])m.count=Math.max(m.userData.keep||0,Math.round((m.userData.n||0)*L.fans));G3.skipN=20;if(G3.cv&&G3.cv.parentNode)g3Resize(G3.cv.parentNode)}
const g3Reduced=()=>{try{return !!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)}catch(e){return false}};
function g3Can(){if(G3.can!=null)return G3.can;G3.can=false;
  try{if(typeof document==='undefined'||typeof requestAnimationFrame!=='function'||typeof document.createElement!=='function'||typeof WebGLRenderingContext==='undefined')return false;
    const c=document.createElement('canvas'),gl=c.getContext('webgl2')||c.getContext('webgl');
    if(gl){G3.can=true;const x=gl.getExtension('WEBGL_lose_context');if(x)x.loseContext()}}catch(e){}
  return G3.can}
// Fetch three.js (main CDN, then the backup). Never throws; G3.st: 0 idle, 1 loading, 2 ready, -1 unavailable.
function g3Load(){if(G3.st!==0||!g3Can())return;G3.st=1;let i=0;
  const done=ok=>{G3.st=ok?2:-1;if(ok){THREE=window.THREE;G3.rev=+THREE.REVISION||0;if(G3.as===1)setTimeout(g3Ready,Math.max(50,4100-(Date.now()-G3.asT)))}g3Ready()};
  const next=()=>{if(window.THREE&&window.THREE.WebGLRenderer)return done(true);if(i>=G3_URLS.length)return done(false);
    const s=document.createElement('script');s.src=G3_URLS[i++];s.async=true;try{s.fetchPriority='low'}catch(e){}s.crossOrigin='anonymous';
    s.onload=()=>{if(window.THREE&&window.THREE.WebGLRenderer)done(true);else next()};s.onerror=()=>{s.remove();next()};document.head.appendChild(s)};
  try{if(document.fonts&&document.fonts.load)document.fonts.load('800 40px "Saira Condensed"').catch(()=>{})}catch(e){}
  try{next()}catch(e){done(false)}}
// Something finished loading: if a game is on screen and nothing is mid-play, redraw so the field can switch to 3D.
function g3Ready(){try{if(S&&S.live&&!G3.anim&&typeof document!=='undefined')render()}catch(e){}}
// 3D is used once three.js is in and the player model has either arrived or had its few seconds; until then the flat field shows.
const g3On=()=>g3Mode()!=='2d'&&!G3.dead&&g3Can()&&(G3.st===0&&g3Load(),G3.as===0&&g3AssetLoad(),G3.st===2&&(G3.as!==1||Date.now()-G3.asT>4000));
// Warm both downloads as soon as the page is idle, so opening a game never waits on the network.
function g3Preload(){try{if(typeof window==='undefined'||!g3Can()||(S&&S.opt&&S.opt.gfx==='2d'))return;g3Load();g3AssetLoad()}catch(e){}}
if(typeof window!=='undefined'&&typeof document!=='undefined'&&window.addEventListener){const go=()=>(window.requestIdleCallback||(f=>setTimeout(f,400)))(g3Preload,{timeout:2500});if(document.readyState==='complete')setTimeout(go,0);else window.addEventListener('load',go)}
// Markup for the two places the canvas can live. '' means "use the 2D version".
function g3Field(g){return g3On()?`<div class="g3-host" id="g3h" aria-label="Field, ball at ${esc(spot(g))}"></div>`:''}
function g3IntroHost(g){return g3On()&&(g.tier??1)>0?'<div class="g3-host g3-ih" id="g3i"></div>':''}
function g3OptRow(){const m=g3Mode(),sp=g3Spd(),un=G3.st===-1||G3.dead||G3.can===false,seg=(a,cur,list,lab)=>`<div class="g3-seg" role="group" aria-label="${lab}">${list.map(([k,n])=>`<button class="${cur===k?'on':''}" data-a="${a}" data-v="${k}" aria-pressed="${cur===k}">${n}</button>`).join('')}</div>`;
  return `<div class="g3-opt"><span><b>Game speed</b><small>${sp==='i'?'No play animation, straight to the result':sp==='f'?'Quick plays. Tap the field to skip one':'Plays run about two seconds. Tap to skip'}</small></span>${seg('g3spd',sp,[['n','Normal'],['f','Fast'],['i','Instant']],'Game speed')}</div>
<div class="g3-opt"><span><b>Game graphics</b><small>${un?'3D is not available on this device right now':m==='2d'?'Classic flat field':m==='low'?'3D stadium, lighter on battery':m==='high'?'3D stadium, full detail':'3D stadium, tuned to this phone'}</small></span>${seg('g3gfx',m,[['auto','Auto'],['high','High'],['low','Low'],['2d','2D']],'Game graphics')}</div>`+g3ShowOpt()+sfxOptRow()}
function g3Act(a,v){if(g3ShowAct(a,v)||sfxAct(a,v))return true;if(a==='g3spd'){if(['n','f','i'].includes(v)){S.opt??={};S.opt.gspd=v;if(G3.anim&&G3.anim.lock){g3End(1);save()}else{save();render()}}return true}
  if(a!=='g3gfx')return false;if(!['auto','high','low','2d'].includes(v))return true;S.opt??={};S.opt.gfx=v;S.opt.gfxSet=v==='auto'?0:1;G3.dead=0;if(G3.st===-1)G3.st=0;G3.dyn=1;if(v==='auto'){try{localStorage.removeItem(G3_LVK)}catch(e){}}if(G3.anim)g3End(1);save();render();return true}

/* ----- small helpers ----- */
const g3Col=h=>{const c=new THREE.Color(h);if(G3.rev<152)c.convertSRGBToLinear();return c};
const g3Font=(px,w)=>`${w||800} ${px}px "Saira Condensed","Arial Narrow","Roboto Condensed",Arial,sans-serif`;
const g3Rnd=s=>gdRng(s>>>0||1);
const g3L=(a,b,k)=>a+(b-a)*k,g3S=k=>{k=cl(k,0,1);return k*k*(3-2*k)},g3K=(t,a,b)=>cl((t-a)/(b-a),0,1);
function g3Cv(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function g3Tex(cv,o){o=o||{};const t=new THREE.CanvasTexture(cv);if(o.srgb!==false){if(G3.rev>=152)t.colorSpace=THREE.SRGBColorSpace;else t.encoding=THREE.sRGBEncoding}
  if(o.rep){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(o.rep[0],o.rep[1])}t.anisotropy=o.aniso||1;G3.disp.push(t);return t}
const g3Keep=x=>{G3.disp.push(x);return x};
// Merge BufferGeometries (position, normal, uv) into one; inputs are disposed.
function g3Merge(list){let n=0;const parts=list.map(g=>{const x=g.index?g.toNonIndexed():g;if(x!==g)g.dispose();n+=x.attributes.position.count;return x});
  const P=new Float32Array(n*3),N=new Float32Array(n*3),U=new Float32Array(n*2);let o=0;
  for(const x of parts){const c=x.attributes.position.count;P.set(x.attributes.position.array,o*3);if(x.attributes.normal)N.set(x.attributes.normal.array,o*3);if(x.attributes.uv)U.set(x.attributes.uv.array,o*2);o+=c;x.dispose()}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setAttribute('uv',new THREE.BufferAttribute(U,2));return g3Keep(g)}
const g3Mat=(k,o)=>g3Keep(new THREE[k](o));
// Soft round sprite texture (glows, smoke, blob shadows), cached per build.
function g3Dot(key,stops,sz){const c=G3.dots[key];if(c)return c;const cv=g3Cv(sz||128,sz||128),x=cv.getContext('2d'),r=cv.width/2,gr=x.createRadialGradient(r,r,0,r,r,r);
  for(const[o,col]of stops)gr.addColorStop(o,col);x.fillStyle=gr;x.fillRect(0,0,cv.width,cv.height);return G3.dots[key]=g3Tex(cv)}

/* ----- lifecycle ----- */
function g3Dispose(){if(G3.raf){cancelAnimationFrame(G3.raf);G3.raf=0}G3.anim=null;G3.intro=null;g3Unbusy();
  for(const d of G3.disp||[]){try{d.dispose()}catch(e){}}G3.disp=[];G3.dots={};
  const R0=G3.R;G3.R=null;if(R0){try{R0.dispose();if(R0.forceContextLoss)R0.forceContextLoss()}catch(e){}}
  if(G3.cv&&G3.cv.parentNode)G3.cv.parentNode.removeChild(G3.cv);
  G3.R=G3.cv=G3.sc=G3.cam=G3.key=null;G3.P=null;G3.W=null;G3.post=null;G3.fin=G3.paper=G3.storm=G3.tro=G3.rp=null}
function g3Fail(e){try{if(typeof console!=='undefined'&&console.warn)console.warn('3D view off: '+(e&&e.stack||e))}catch(x){}
  G3.dead=1;try{g3Dispose()}catch(x){}setTimeout(()=>{try{render()}catch(x){}},0)}
function g3Build(g){g3Dispose();const auto=g3Mode()==='auto',q=Object.assign({},G3Q[g3Mode()]||G3Q.high,G3.dbgQ),cv=document.createElement('canvas');cv.className='g3-cv';
  const R=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:false,powerPreference:'high-performance',stencil:false});
  G3.R=R;G3.cv=cv;G3.Q=q;G3.q=auto?'high':g3Mode();G3.auto=auto;G3.lv=0;G3.fanM=null;G3.disp=[];G3.dots={};G3.LI=G3.rev>=155?Math.PI:1;G3.dyn=1;G3.ms=0;G3.msN=0;
  if(G3.rev>=152)R.outputColorSpace=THREE.SRGBColorSpace;else R.outputEncoding=THREE.sRGBEncoding;
  R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1;
  if(q.sh){R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap}
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();if(G3.cv===cv&&G3.R)g3Fail('context lost')});
  G3.sc=new THREE.Scene();G3.cam=new THREE.PerspectiveCamera(24,1.6,1,5200);
  G3.u=S.u;G3.home=g.h;G3.away=g.a;G3.ko=g.ko??1;G3.tier=g.tier??1;G3.night=G3.ko===2;
  G3.maxAniso=Math.min(q.aniso,R.capabilities.getMaxAnisotropy?R.capabilities.getMaxAnisotropy():1);
  R.info.autoReset=false;g3Env(g);g3Stadium(g);g3Players(g);g3Fx(g);g3PostInit();if(auto)g3LvSet(g3LvLoad());G3.skipN=12;G3.slow=0;
  G3.key=g3Key(g);G3.w=G3.h=0;G3.wx=-1;G3.shot=null;G3.idle0=performance.now();G3.seen=null;G3.kicked=0}
const g3Key=g=>[G3.as===2?1:0,g.cn===0?1:0,g.lab,g.h,g.a,g.ko,g.tier,g3Mode(),S.u,T(g.h).c1,T(g.h).c2,T(g.a).c1,T(g.h).ab].join('|');
function g3Resize(host){const w=host.clientWidth||390,h=host.clientHeight||240,pr=Math.min(window.devicePixelRatio||1,G3.Q.dpr,G3.auto?G3LV[G3.lv].dpr:9)*G3.dyn;
  if(w===G3.w&&h===G3.h&&pr===G3.pr)return;G3.w=w;G3.h=h;G3.pr=pr;G3.R.setPixelRatio(pr);G3.R.setSize(w,h,false);G3.cam.aspect=w/h;G3.cam.updateProjectionMatrix()}
// Called after every render(): put the canvas into this render's host, or let go of everything when the game view is gone.
function g3AfterRender(){try{sfxSync()}catch(e){}if(typeof document==='undefined'||!document.getElementById||G3.st!==2)return;
  const g=S&&S.live,host=g&&g3On()?(document.getElementById('g3i')||document.getElementById('g3h')):null;
  if(!host||!host.appendChild){if(G3.R&&(!g||g3Mode()==='2d'))g3Dispose();return}
  try{if(!G3.R||G3.key!==g3Key(g))g3Build(g);
    if(G3.cv.parentNode!==host)host.appendChild(G3.cv);g3Resize(host);
    g3Sync(g,host.id==='g3i');g3Overlay();g3Wake();g3Frame(0)}catch(e){g3Fail(e)}}
/* ----- frame loop: runs only while something moves; a slow idle pan otherwise, then sleeps ----- */
function g3Wake(){G3.idle0=performance.now();if(!G3.raf&&G3.R)G3.raf=requestAnimationFrame(g3Tick)}
function g3Tick(now){G3.raf=0;if(!G3.R||G3.pause)return;
  if(!G3.cv.isConnected||document.hidden){G3.last=0;return}
  const busy=!!(G3.anim||G3.intro||G3.camMove>0||G3.fxLive>0||g3ShowLive()),idle=(now-G3.idle0)/1000;
  if(!busy){if(g3Reduced()||idle>40)return;const gap=idle<10?40:100;if(now-(G3.drawn||0)<gap){G3.raf=requestAnimationFrame(g3Tick);return}}
  const raw=G3.last?now-G3.last:16,dt=G3.last?Math.min(G3.maxDt||.05,raw/1000):.016;G3.last=now;G3.drawn=now;
  try{g3Frame(busy?dt:Math.min(.1,dt*1))}catch(e){g3Fail(e);return}
  const ms=performance.now()-now;G3.stat.cpu=G3.stat.cpu?G3.stat.cpu*.95+ms*.05:ms;
  // measured while something moves: windows of about 30 frames (or 1.4 s) of real frame time; two slow windows in a row, or one very slow one, step auto quality down
  if(busy){if(G3.skipN>0){G3.skipN--;G3.ms=0;G3.msN=0}else{G3.ms+=Math.min(100,raw);if(++G3.msN>=30||G3.ms>=1400&&G3.msN>=8){const av=G3.ms/G3.msN;G3.stat.frame=av;G3.ms=0;G3.msN=0;
      if(G3.auto&&!G3.noAdapt&&G3.lv<G3LV.length-1){if(av>23){if(++G3.slow>=2||av>40){G3.slow=0;g3LvSet(Math.min(G3LV.length-1,G3.lv+(av>70?2:1)),1)}}else G3.slow=0}}}}
  G3.raf=requestAnimationFrame(g3Tick)}
function g3Frame(dt){const R=G3.R,pt=dt*(G3.anim&&!G3.intro?G3.anim.rate||1:1);G3.t+=pt;
  if(G3.intro)g3IntroStep(dt);else if(G3.anim)g3PlayStep(pt);
  g3PlayersStep(pt);g3ShowTick(dt);g3CamStep(dt);g3FxStep(dt);
  R.info.reset();g3Render();const i=R.info.render;G3.stat.calls=i.calls;G3.stat.tris=i.triangles;G3.stat.post=G3.post?1:0;G3.frames=(G3.frames||0)+1}
if(typeof document!=='undefined'&&document.addEventListener){document.addEventListener('visibilitychange',()=>{if(!document.hidden&&G3.R){G3.last=0;g3Wake()}});
  if(typeof window!=='undefined'){window.addEventListener('resize',()=>{if(G3.R&&G3.cv.parentNode){try{g3Resize(G3.cv.parentNode);g3Wake()}catch(e){}}});window.__G3=G3;G3.dbg={frame:dt=>g3Frame(dt),play:pd=>g3PlayStart(S.live,pd),place:()=>g3Place(S.live),cam:(m,o)=>g3Cam(m,o),wx:n=>g3Weather(n),end:()=>g3End(1),rigs:()=>G3.P.rigs,live:()=>S.live,lv:(n,k)=>g3LvSet(n,k),state:(p,s)=>g3SetState(p,s),ov:()=>g3Overlay(),rp:()=>g3Replay()}}
  document.addEventListener('pointerdown',e=>{if(!G3.R)return;G3.eat=0;if(G3.anim&&G3.anim.rep){if(e.target&&e.target.closest&&e.target.closest('.g3-host')){e.preventDefault();e.stopPropagation();G3.eat=performance.now();g3End(1)}else g3Wake()}else if(G3.anim&&G3.anim.lock){if(e.target&&e.target.closest&&e.target.closest('.gm')&&!e.target.closest('.g3-seg')){e.preventDefault();e.stopPropagation();G3.eat=performance.now();g3Skip()}}else g3Wake()},true);
  document.addEventListener('click',e=>{if(G3.eat&&performance.now()-G3.eat<450){e.preventDefault();e.stopPropagation();G3.eat=0}},true)}

/* ----- snap hand-off from the action handler ----- */
on('play',(g,d)=>{d.g=g;G3.lp=d});
function g3Unbusy(){if(typeof document==='undefined'||!document.querySelector)return;const gm=document.querySelector('.gm.g3-busy');if(gm)gm.classList.remove('g3-busy');const c=document.getElementById('g3c');if(c&&c.remove)c.remove()}
const g3Busy=()=>!!(G3.anim&&G3.anim.lock);
function g3Skip(){if(G3.anim)g3End(1)}
// Returns true when it has taken over: the play is animated first and render() is called when it ends (or on a tap).
function g3Snap(g,pre,a){const d=G3.lp;G3.lp=null;
  try{if(!G3.R||!G3.cv.isConnected||g3Mode()==='2d'||g3Reduced()||!document.getElementById('g3h'))return false;
    if(g3Spd()==='i'){/* instant: nothing is animated, but a big play can still be watched afterwards */G3.rp=null;if(d&&d.g===g&&g.log[0]!==pre.top){const q=g3Describe(g,pre,d);if(q&&g3RpBig(q))G3.rp={pd:q,g,top:g.log[0],shown:0}}return false}
    let pd=null;if(/False start/.test(g.lastTx||'')&&g.log[0]!==pre.top&&g.log[0].tx===g.lastTx){const dir=pre.pos===S.u?1:-1;pd={k:'fs',o:pre.pos,d:oth(g,pre.pos),dir,x0:dir*(50-pre.ytg),ytg:pre.ytg,y:0,lab:'False start'}}else if(d&&d.g===g)pd=g3Describe(g,pre,d);
    if(!pd)return false;
    g3PlayStart(g,pd);const gm=document.querySelector('.gm');if(gm)gm.classList.add('g3-busy');
    const host=document.getElementById('g3h');if(host){const c=document.createElement('div');c.id='g3c';c.className='g3-call';c.innerHTML=`<b>${esc(pd.lab||'')}</b><span>Tap to skip</span>`;host.appendChild(c)}
    g3Wake();return true}catch(e){g3Fail(e);return false}}
