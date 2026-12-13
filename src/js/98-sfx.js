/* ---------- game-day sound and haptics ----------
   Everything is synthesised with Web Audio; there are no audio files. A looping crowd bed swells with the score,
   composure and big plays; touchdowns and turnovers get a roar or a groan; every play ends on a whistle; scores get a
   drum stinger and a short fight-song-style cadence whose melody is generated from the school's id (so each school
   has its own, and none is anyone's real song); kicks thump, pads clap, rain hisses.
     S.opt.snd 1 | 0      S.opt.vol 0..1      S.opt.hap 1 | 0 (navigator.vibrate; Android only, iOS ignores it)
   Nothing is created until the first tap on a game (autoplay rules), nothing at all while sound is off, and the audio
   clock is suspended whenever the tab is hidden or no game is on screen. Works with the 3D field (cues follow the play
   animation: g3ShowStart -> sfx3D) and with the flat one (cues fire on the engine's 'play' event).
   Listens for the optional 'timeout' / 'halftime' / 'bigMoment' / 'gameEnd' events too. */
const SFX={ac:null,out:null,on:0,g:null,stamp:{},q:[]};
onUpgrade(S=>{S.opt??={};const o=S.opt;if(o.snd!==0&&o.snd!==1)o.snd=1;if(!(o.vol>0&&o.vol<=1))o.vol=.65;if(o.hap!==0&&o.hap!==1)o.hap=1});
const sfxOn=()=>!!(S&&S.opt&&S.opt.snd);
const sfxCanVib=()=>typeof navigator!=='undefined'&&typeof navigator.vibrate==='function';
function sfxHap(p){try{if(S&&S.opt&&S.opt.hap&&sfxCanVib()&&!(typeof document!=='undefined'&&document.hidden))navigator.vibrate(p)}catch(e){}}
const SFX_HAP={td:[45,55,45,55,140],to:[130,60,130],hit:[42],fg:[30,40,60],end:[60,50,60,50,200]};
function sfxOptRow(){const o=(S&&S.opt)||{},lv=!o.snd?'0':o.vol<=.4?'1':o.vol<=.8?'2':'3',seg=(a,cur,list,lab)=>`<div class="g3-seg" role="group" aria-label="${lab}">${list.map(([k,n])=>`<button class="${cur===k?'on':''}" data-a="${a}" data-v="${k}" aria-pressed="${cur===k}">${n}</button>`).join('')}</div>`;
  return `<div class="g3-opt"><span><b>Sound</b><small>${!o.snd?'Crowd, whistle and band are off':SFX.on?'Crowd, whistle, pads and the band':'Starts with your first tap in a game'}</small></span>${seg('sfxv',lv,[['0','Off'],['1','Low'],['2','Mid'],['3','High']],'Sound volume')}</div>`
    +(sfxCanVib()?`<div class="g3-opt"><span><b>Vibration</b><small>${o.hap?'A buzz on touchdowns, turnovers and big hits':'No vibration'}</small></span>${seg('sfxh',o.hap?'1':'0',[['0','Off'],['1','On']],'Vibration')}</div>`:'')}
function sfxAct(a,v){if(a==='sfxv'){S.opt??={};const n=+v;S.opt.snd=n>0?1:0;if(n>0)S.opt.vol=[.35,.65,1][n-1]||.65;if(!S.opt.snd)sfxKill();else{sfxInit();sfxVol();sfxSync();sfxCue('whistle',.5)}save();render();return true}
  if(a==='sfxh'){S.opt??={};S.opt.hap=v==='1'?1:0;if(S.opt.hap)sfxHap(SFX_HAP.hit);save();render();return true}return false}

/* ----- engine ----- */
function sfxNoise(ac,sec,kind){const n=Math.floor(ac.sampleRate*sec),b=ac.createBuffer(1,n,ac.sampleRate),d=b.getChannelData(0);let s=12345+(kind?777:0),p=0,p2=0;const r=()=>(s=(s*1664525+1013904223)>>>0)/4294967296*2-1;
  if(kind){for(let i=0;i<n;i++)d[i]=r()}// white (rain, pads)
  else{// crowd: pinkish noise with a slow many-voices flutter baked in
    const ph=[r()*3,r()*3,r()*3,r()*3],fr=[.7,1.3,2.9,5.1].map(f=>Math.round(f*sec)/sec*6.2832/ac.sampleRate);
    for(let i=0;i<n;i++){const w=r();p=p*.985+w*.15;p2=p2*.6+w*.4;const fl=.7+.11*(Math.sin(i*fr[0]+ph[0])+Math.sin(i*fr[1]+ph[1])+.6*Math.sin(i*fr[2]+ph[2])+.4*Math.sin(i*fr[3]+ph[3]));d[i]=(p*2.2+p2*.35)*fl}
    const x=Math.floor(ac.sampleRate*.15);for(let i=0;i<x;i++){const k=i/x;d[i]=d[i]*k+d[n-x+i]*(1-k)}}
  return b}
// Build the graph on an AudioContext (the real one, or an OfflineAudioContext in tests).
function sfxGraph(ac){const G={ac};G.master=ac.createGain();G.master.gain.value=0;
  let dst=ac.destination;try{const c=ac.createDynamicsCompressor();c.threshold.value=-14;c.knee.value=12;c.ratio.value=5;c.attack.value=.004;c.release.value=.2;c.connect(dst);dst=c}catch(e){}
  G.master.connect(dst);G.out=G.master;
  // a short slap-back so the whistle and band sit in a stadium, not in your ear
  G.dry=ac.createGain();G.dry.connect(G.master);try{const dl=ac.createDelay(.5),fb=ac.createGain(),wet=ac.createGain(),lp=ac.createBiquadFilter();dl.delayTime.value=.13;fb.gain.value=.3;wet.gain.value=.34;lp.type='lowpass';lp.frequency.value=2300;G.dry.connect(dl);dl.connect(lp);lp.connect(fb);fb.connect(dl);lp.connect(wet);wet.connect(G.master)}catch(e){}
  G.crowd=sfxNoise(ac,3,0);G.white=sfxNoise(ac,1.5,1);
  const loop=(buf)=>{const s=ac.createBufferSource();s.buffer=buf;s.loop=true;s.start();return s};G.cs=loop(G.crowd);
  // bed: a low murmur band and a brighter "open mouths" band, each with its own level
  const band=(f,q)=>{const b=ac.createBiquadFilter();b.type='bandpass';b.frequency.value=f;b.Q.value=q;const g=ac.createGain();g.gain.value=0;G.cs.connect(b);b.connect(g);g.connect(G.master);return{b,g}};
  G.lo=band(520,.5);G.hi=band(1350,.7);G.rainG=null;return G}
function sfxInit(){if(SFX.ac||!sfxOn()||typeof window==='undefined')return;const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
  try{const ac=new AC({latencyHint:'interactive'});Object.assign(SFX,sfxGraph(ac));SFX.on=1;sfxVol();if(ac.state==='suspended')ac.resume().catch(()=>{})}catch(e){SFX.ac=null;SFX.on=0}}
function sfxKill(){const ac=SFX.ac;SFX.ac=null;SFX.on=0;SFX.out=SFX.cs=SFX.lo=SFX.hi=SFX.rainG=null;SFX.g=null;if(ac){try{ac.close()}catch(e){}}}
function sfxVol(){if(SFX.ac)SFX.master.gain.setTargetAtTime(sfxOn()?cl(S.opt.vol||.65,0,1)*.9:0,SFX.ac.currentTime,.05)}
const sfxLive=()=>!!(SFX.ac&&SFX.on&&SFX.ac.state==='running');
/* ----- voices (all take the graph G so the tests can render them offline) ----- */
const sfxEnv=(G,g,t,a,pk,d,hold)=>{const p=g.gain;p.setValueAtTime(0.0001,t);p.linearRampToValueAtTime(pk,t+a);if(hold)p.setValueAtTime(pk,t+a+hold);p.exponentialRampToValueAtTime(0.0001,t+a+(hold||0)+d)};
function sfxBurst(G,buf,t,dur,type,f0,f1,q,pk,a,dst){const ac=G.ac,s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain();s.buffer=buf;s.loop=true;b.type=type;b.Q.value=q;b.frequency.setValueAtTime(f0,t);if(f1!==f0)b.frequency.exponentialRampToValueAtTime(f1,t+dur);
  sfxEnv(G,g,t,a,pk,dur-a);s.connect(b);b.connect(g);g.connect(dst||G.master);s.start(t,Math.random()*buf.duration*.8);s.stop(t+dur+.05);return g}
function sfxTone(G,t,dur,type,f0,f1,pk,a,dst){const ac=G.ac,o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);if(f1!==f0)o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur);sfxEnv(G,g,t,a,pk,dur-a);o.connect(g);g.connect(dst||G.master);o.start(t);o.stop(t+dur+.05);return o}
function sfxWhistle(G,t,len,pk){const ac=G.ac,o=ac.createOscillator(),lf=ac.createOscillator(),lg=ac.createGain(),g=ac.createGain();o.type='sine';o.frequency.setValueAtTime(2850,t);o.frequency.linearRampToValueAtTime(2980,t+.04);
  lf.frequency.value=38;lg.gain.value=170;lf.connect(lg);lg.connect(o.frequency);const p=g.gain;p.setValueAtTime(.0001,t);p.linearRampToValueAtTime(pk,t+.012);p.setValueAtTime(pk,t+len);p.exponentialRampToValueAtTime(.0001,t+len+.07);
  o.connect(g);g.connect(G.dry);o.start(t);lf.start(t);o.stop(t+len+.1);lf.stop(t+len+.1);sfxBurst(G,G.white,t,len+.05,'bandpass',3000,3000,2,pk*.25,.01,G.dry)}
function sfxRoar(G,t,lv,dur){// body of the roar, the bright top of it, and a few fans' whistles on the big ones
  const hold=dur*.28;{const ac=G.ac;for(const[f0,f1,q,k]of[[620,1050,.6,1],[1500,2300,.8,.5],[3400,4200,.9,.16]]){const b=ac.createBiquadFilter(),g=ac.createGain();g.gain.value=0;b.type='bandpass';b.Q.value=q;b.frequency.setValueAtTime(f0,t);b.frequency.exponentialRampToValueAtTime(f1,t+.5);b.frequency.exponentialRampToValueAtTime(f0*1.1,t+dur);
      const p=g.gain;p.setValueAtTime(.0001,t);p.exponentialRampToValueAtTime(lv*k,t+.22);p.setValueAtTime(lv*k,t+.22+hold);p.exponentialRampToValueAtTime(.0001,t+dur);G.cs.connect(b);b.connect(g);g.connect(G.master);
      if(ac.constructor.name!=='OfflineAudioContext')setTimeout(()=>{try{G.cs.disconnect(b);g.disconnect()}catch(e){}},(dur+.3)*1000+(t-ac.currentTime)*1000)}}
  if(lv>=.8)for(let i=0;i<4;i++){const a=t+.3+Math.random()*dur*.5,f=1900+Math.random()*900;sfxTone(G,a,.28+Math.random()*.25,'sine',f,f*1.25,.02*lv,.05)}}
function sfxGroan(G,t,lv){const ac=G.ac;for(const[f0,f1,k]of[[470,250,1],[900,520,.35]]){const b=ac.createBiquadFilter(),g=ac.createGain();g.gain.value=0;b.type='bandpass';b.Q.value=1.3;b.frequency.setValueAtTime(f0,t);b.frequency.exponentialRampToValueAtTime(f1,t+1.3);
    const p=g.gain;p.setValueAtTime(.0001,t);p.exponentialRampToValueAtTime(lv*k,t+.14);p.exponentialRampToValueAtTime(.0001,t+1.7);G.cs.connect(b);b.connect(g);g.connect(G.master);if(ac.constructor.name!=='OfflineAudioContext')setTimeout(()=>{try{G.cs.disconnect(b);g.disconnect()}catch(e){}},2200+(t-ac.currentTime)*1000)}}
const sfxThump=(G,t,pk)=>{sfxTone(G,t,.2,'sine',165,44,pk,.004);sfxBurst(G,G.white,t,.03,'lowpass',900,900,.7,pk*.5,.002)};
const sfxPads=(G,t,pk)=>{sfxBurst(G,G.white,t,.1,'bandpass',1700,1300,1.1,pk,.003);sfxBurst(G,G.white,t+.017,.06,'bandpass',3300,3000,2.2,pk*.6,.002);sfxTone(G,t,.11,'sine',120,58,pk*.9,.004)};
/* band: snare, bass drum, crash, and a small brass section */
const sfxSnare=(G,t,pk)=>{sfxBurst(G,G.white,t,.11,'highpass',1700,1700,.7,pk,.002,G.dry);sfxTone(G,t,.07,'triangle',210,170,pk*.5,.002,G.dry)};
const sfxBass=(G,t,pk)=>sfxTone(G,t,.2,'sine',98,46,pk,.004,G.dry);
const sfxCrash=(G,t,pk)=>sfxBurst(G,G.white,t,.9,'highpass',5200,4200,.7,pk,.004,G.dry);
function sfxBrass(G,t,len,midi,pk){const ac=G.ac,f=440*Math.pow(2,(midi-69)/12),lp=ac.createBiquadFilter(),g=ac.createGain();lp.type='lowpass';lp.Q.value=1.2;lp.frequency.setValueAtTime(700,t);lp.frequency.linearRampToValueAtTime(2600,t+.035);lp.frequency.linearRampToValueAtTime(1500,t+len);
  const p=g.gain;p.setValueAtTime(.0001,t);p.linearRampToValueAtTime(pk,t+.02);p.setValueAtTime(pk*.8,t+Math.max(.03,len-.04));p.linearRampToValueAtTime(.0001,t+len);lp.connect(g);g.connect(G.dry);
  for(const[m,d,k]of[[1,-5,.5],[1,6,.5],[.5,0,.32]]){const o=ac.createOscillator(),og=ac.createGain();o.type='sawtooth';o.frequency.value=f*m;o.detune.value=d;og.gain.value=k;o.connect(og);og.connect(lp);o.start(t);o.stop(t+len+.02)}}
// A school's cadence: key, tempo and melody all come from its id. Returns [[beat,len,degree]...] in a major scale.
function sfxTune(id){const r=gdRng((id+3)*7919+101),SC=[0,2,4,5,7,9,11],cells=[[[0,1],[1,.5],[1.5,.5]],[[0,.75],[.75,.25],[1,1]],[[0,.5],[.5,.5],[1,.5],[1.5,.5]],[[0,1.5],[1.5,.5]],[[0,.5],[.5,1],[1.5,.5]]];
  const root=[58,60,63,65,56,62][Math.floor(r()*6)],bpm=132+Math.floor(r()*5)*5,notes=[];let deg=[4,0,2][Math.floor(r()*3)];
  for(let bar=0;bar<3;bar++){const c=cells[Math.floor(r()*cells.length)];for(const[b,l]of c){notes.push([bar*2+b,l,deg]);const st=r();deg+=st<.3?1:st<.5?2:st<.72?-1:st<.85?-2:st<.93?3:0;deg=cl(deg,-1,9)}}
  // land on the tonic: a pickup run into a held top note
  const top=7;notes.push([6,.5,top-3],[6.5,.5,top-2],[7,.5,top-1],[7.5,.5,top-1],[8,1.6,top]);
  return{root,bpm,notes,midi:d=>root+12*Math.floor(d/7)+SC[((d%7)+7)%7]}}
// kind 'td' the whole cadence, 'fg' its last bar and the hit, 'drum' drums only
function sfxScore(G,t,id,kind,pk){const tu=sfxTune(id),b=60/tu.bpm;pk=pk||.5;
  if(kind==='drum'){sfxBass(G,t,pk);sfxBass(G,t+b*.5,pk);sfxSnare(G,t+b,pk*.9);sfxCrash(G,t+b,pk*.35);return b*2}
  const from=kind==='fg'?6:0,t0=t+b*.5-from*b;for(let i=0;i<4;i++)sfxSnare(G,t+i*b*.125,pk*(.3+i*.15));// roll in
  for(const[bt,l,d]of tu.notes){if(bt<from)continue;const at=t0+bt*b,m=tu.midi(d);sfxBrass(G,at,l*b*.92,m,pk*.2);sfxBrass(G,at,l*b*.92,tu.midi(d-2),pk*.11);if(bt>=8){sfxBrass(G,at,l*b*.92,tu.midi(d-4),pk*.11);sfxBrass(G,at,l*b*.92,tu.midi(d-7)-12,pk*.12)}}
  for(let bt=from;bt<8;bt+=.5){const at=t0+bt*b;if(bt%1===0)sfxBass(G,at,pk*.8);else sfxSnare(G,at,pk*.55);if(bt%2===1.5)sfxSnare(G,at+b*.25,pk*.35)}
  sfxBass(G,t0+8*b,pk);sfxSnare(G,t0+8*b,pk*.8);sfxCrash(G,t0+8*b,pk*.4);return (8.5-from)*b+1.6*b}
/* ----- cues ----- */
const SFX_CUE={
  whistle:(G,t,a)=>sfxWhistle(G,t,a>1?.75:.3*(a||1),.16),
  whistle2:(G,t)=>{sfxWhistle(G,t,.16,.16);sfxWhistle(G,t+.26,.42,.16)},
  snap:(G,t)=>{for(let i=0;i<4;i++)sfxPads(G,t+i*.03+Math.random()*.03,.1+Math.random()*.08)},
  hit:(G,t,a)=>sfxPads(G,t,cl(.3*(a||1),.1,.6)),
  kick:(G,t)=>sfxThump(G,t,.75),
  catch:(G,t)=>sfxBurst(G,G.white,t,.05,'lowpass',700,500,.7,.3,.003),
  whoosh:(G,t)=>sfxBurst(G,G.white,t,.5,'bandpass',350,2600,.9,.2,.22),
  roar:(G,t,a)=>sfxRoar(G,t,cl(.62*(a||1),.05,.75),2.6+2.4*cl(a||1,0,1.4)),
  groan:(G,t,a)=>sfxGroan(G,t,cl(.5*(a||1),.05,.6)),
  swell:(G,t,a)=>sfxRoar(G,t,.14*(a||1),1.6),
  score:(G,t,a)=>sfxScore(G,t,a.id,a.kind,a.pk),
  hap:(G,t,a)=>sfxHap(SFX_HAP[a])};
function sfxCue(name,arg){if(SFX.dbg)SFX.dbg.push(name);if(name==='hap'){sfxHap(SFX_HAP[arg]);return}if(!sfxLive())return;const f=SFX_CUE[name];if(f)try{f(SFX,SFX.ac.currentTime+.012,arg)}catch(e){}}
// What the crowd, band and phone do about a result. x: {g,o,d,td,p6,to,sack,inc,fg:1 good / -1 missed,y,punt}; returns [[cue,arg,delay]...]
function sfxPlan(x){const g=x.g,u=S.u,h=g.h,neu=!(g.cn>0),out=[],good=id=>{const ours=neu?1:id===h?1:0;return ours},scorer=x.p6?x.d:x.td||x.fg>0?x.o:null,ben=x.to||x.p6||x.sack||x.fg<0?x.d:x.o;
  const react=(lvl,id)=>{if(neu)out.push(['roar',lvl*.75,0]);else if(id===h)out.push(['roar',lvl,0]);else{out.push(['groan',Math.min(1,lvl),0]);if(lvl>=.9)out.push(['roar',.22,.15])}};
  if(x.pat){if(x.pat>0){react(x.two?.85:.34,x.o);if(x.two){out.push(['score',{id:x.o,kind:'drum',pk:.4},.3]);out.push(['hap','fg',0])}}else react(x.two?.75:.55,x.d);return out}
  if(x.on){if(x.on>0){react(1.1,x.o);out.push(['hap','to',0])}else react(.5,x.d);return out}
  if(x.calm)return out;
  if(scorer!=null){react(x.td||x.p6?1.15:.7,scorer);out.push(['score',{id:scorer,kind:scorer===h||scorer===u||neu?(x.td||x.p6?'td':'fg'):'drum',pk:scorer===h||scorer===u?.5:.36},x.td||x.p6?.55:.3]);out.push(['hap',x.td||x.p6?(scorer===u?'td':'to'):'fg',0])}
  else if(x.to){react(1.05,x.d);out.push(['hap','to',0])}
  else if(x.sack){react(.6,x.d);out.push(['hap','hit',0])}
  else if(x.fg<0)react(.55,x.d);
  else if(x.inc){if(!neu)out.push(x.o===h?['groan',.3,0]:['roar',.28,0])}
  else if(x.y>=15)react(x.y>=25?.85:.55,x.o);
  else if(x.y<=-3&&!x.punt){react(.4,x.d);out.push(['hap','hit',0])}
  else if(x.fd&&x.o===h&&!neu)out.push(['roar',.24,0]);
  return out}
const sfxRead=(g,d)=>{const tx=d.tx||'',P=PL[d.oc],c=d.oc;return{pat:c==='xp'?(/is good/.test(tx)&&!/no good/.test(tx)?1:-1):c==='two'?(/convert/.test(tx)?1:-1):0,two:c==='two',on:c==='onside'?(/RECOVER!/.test(tx)?1:-1):0,calm:c==='kneel'||c==='spike'||c==='kd',kick:c==='xp'||c==='kd'||c==='onside',g,o:d.o,d:d.d,td:/TOUCHDOWN/.test(tx)&&!/INTERCEPT|picked off|fumble/i.test(tx),p6:/INTERCEPT|picked off|fumble/i.test(tx)&&/TOUCHDOWN/.test(tx),to:/INTERCEPT|picked off|fumbles/.test(tx),sack:/sacked/.test(tx),inc:/incomplete/.test(tx),fg:d.oc==='fg'?(/GOOD/.test(tx)?1:-1):0,punt:d.oc==='punt',y:P?d.y||0:0,fd:/First down/.test(tx)}};
// 3D: lay the cues along the play's own timeline (times are play seconds; the last flag marks cues a skip still plays)
function sfx3D(A,pd,g){A.sx=null;A.xi=0;if(!sfxOn()&&!(S.opt&&S.opt.hap))return;const tm=A.tm,X=[],k=pd.k,x={g,o:pd.o,d:pd.d,pat:pd.pat||0,two:!!pd.two,on:pd.on||0,calm:k==='kneel'||k==='spike',td:pd.td&&!pd.pat,p6:pd.p6,to:k==='int'||pd.fum,sack:k==='sack',inc:pd.inc,fg:k==='fg'&&!pd.pat?(pd.good?1:-1):0,punt:k==='punt'||k==='ko',y:k==='run'||k==='pass'||k==='sack'?pd.y:0,fd:/First down/.test(pd.tx||'')};
  if(k==='fs'){X.push([.55,'whistle2',0,1]);A.sx=X;return}
  if(k==='run'||k==='pass'||k==='int'||k==='sack'||k==='fg'||k==='punt'||x.calm)X.push([tm.snap+.05,'snap']);if(k==='spike')X.push([tm.snap+.5,'hit',.5]);
  if(tm.kick!=null)X.push([tm.kick,'kick']);if(tm.cat!=null&&!pd.inc)X.push([tm.cat,'catch']);for(const t of tm.hit)X.push([t,'hit',k==='sack'||x.y<=-3?1.6:1]);
  if(tm.thr!=null&&(pd.air||pd.y||0)>=18)X.push([tm.thr+.15,'swell',1.2]);
  const tr=tm.score!=null?tm.score:tm.to!=null?tm.to:tm.res!=null?tm.res:k==='int'?tm.cat:pd.inc?tm.cat+.15:tm.hit.length?tm.hit[tm.hit.length-1]-(x.y>=15?.5:0):A.T-.3;
  for(const[c,a,dl]of sfxPlan(x))X.push([Math.max(0,tr+dl*A.rate),c,a,1]);
  if(k!=='ko'||pd.on)X.push([Math.max(tr+.1,A.T-.5),x.td||x.p6||x.fg>0||x.pat>0?'whistle2':'whistle',1,1]);
  X.sort((a,b)=>a[0]-b[0]);A.sx=X;SFX.took=pd.tx||1}
// flat field / instant speed / sim drive: cue straight off the engine's event (deferred a tick so the 3D layer can claim it)
on('play',(g,d)=>{if(typeof window==='undefined'||!hasU(g)||(!sfxOn()&&!(S.opt&&S.opt.hap)))return;SFX.q.push(sfxRead(g,d));if(SFX.q.length>1)return;
  setTimeout(()=>{const q=SFX.q;SFX.q=[];try{if(typeof G3!=='undefined'&&G3.anim&&G3.anim.lock&&G3.anim.sx)return;if(q.length>14)return;
    const rank=x=>x.td||x.p6?5:x.to?4:x.fg?3:x.sack?2:x.y>=15?1:0,x=q.slice().sort((a,b)=>rank(b)-rank(a))[0],one=q.length===1,PLx=PL[q[0].oc];
    if(one){if(x.punt||x.fg||x.kick)sfxCue('kick');else if(!x.calm)sfxCue('hit',x.sack?1.5:.8)}
    for(const[c,a,dl]of sfxPlan(x))setTimeout(()=>sfxCue(c,a),(one?180:60)+dl*1000);if(!(one&&q[0].calm&&q[0].kick))setTimeout(()=>sfxCue(x.td||x.p6||x.fg>0||x.pat>0?'whistle2':'whistle',1),one?330:120)}catch(e){}},0)});
/* ----- the bed follows the game ----- */
function sfxMood(g){const h=g.h,a=g.a,neu=!(g.cn>0),cn=neu?.55:g.cn,m=g.s[h]-g.s[a],late=g.ot||g.q>=4?1:g.q===3?.5:0,close=Math.abs(m)<=8?1:Math.abs(m)<=16?.5:0;
  let lv=.2+.42*cn;lv*=1+.4*late*close;if(!neu){lv*=m<=-17?.6:m<=-9?.8:m>=17?.9:1;if(g.cmp&&g.cmp[h]!=null)lv*=1+cl(g.cmp[h]/100,-1,1)*.22;else if(g.mom!=null)lv*=1+cl(g.mom/100,-1,1)*.18;
    if(!g.over&&g.pos===a&&g.down>=3)lv*=1.3}// their third down: the house gets loud
  if(g.tier===2)lv*=1.1;return cl(lv,.08,.95)}
function sfxRain(now){const G=SFX;if(!G.ac)return;const want=now===2?.16:now===1?.085:0;
  if(want&&!G.rainG){const ac=G.ac,s=ac.createBufferSource(),hp=ac.createBiquadFilter(),lp=ac.createBiquadFilter(),g=ac.createGain();s.buffer=G.white;s.loop=true;hp.type='highpass';hp.frequency.value=2400;lp.type='lowpass';lp.frequency.value=8500;g.gain.value=0;s.connect(hp);hp.connect(lp);lp.connect(g);g.connect(G.master);s.start();G.rainG=g;G.rainS=s}
  if(G.rainG){G.rainG.gain.setTargetAtTime(want,G.ac.currentTime,.6);if(!want&&G.rainS){const s=G.rainS,g=G.rainG;G.rainS=G.rainG=null;setTimeout(()=>{try{s.stop();g.disconnect()}catch(e){}},2500)}}}
const sfxOnce=(k,ms)=>{const n=Date.now();if(SFX.stamp[k]&&n-SFX.stamp[k]<(ms||1500))return false;SFX.stamp[k]=n;return true};
// called after every render: start / stop the bed, follow the mood, notice quarter ends, halftime and the final whistle
function sfxSync(){if(typeof document==='undefined'||!document.querySelector)return;const g=S&&S.live,inGame=!!(g&&sfxOn()&&!document.hidden&&document.querySelector('.gm'));
  if(!SFX.ac){if(g&&SFX.g!==g){SFX.g=g;SFX.over=!!g.over;SFX.qtr=g.q;SFX.half=0}return}
  const ac=SFX.ac,t=ac.currentTime;
  if(!inGame){SFX.lo.g.gain.setTargetAtTime(0,t,.25);SFX.hi.g.gain.setTargetAtTime(0,t,.25);sfxRain(0);if(!g)SFX.g=null;clearTimeout(SFX.zz);SFX.zz=setTimeout(()=>{if(SFX.ac&&!(S&&S.live&&document.querySelector('.gm')&&!document.hidden))SFX.ac.suspend().catch(()=>{})},1200);return}
  clearTimeout(SFX.zz);if(ac.state==='suspended'&&SFX.tapped)ac.resume().catch(()=>{});sfxVol();
  const intro=!!document.querySelector('.intro'),lv=sfxMood(g)*(intro?1.15:1);SFX.lo.g.gain.setTargetAtTime(lv*.5,t,.7);SFX.hi.g.gain.setTargetAtTime(lv*lv*.42,t,.7);sfxRain(g.wx?g.wx.now||0:0);
  if(SFX.g!==g){SFX.g=g;SFX.over=!!g.over;SFX.qtr=g.q;SFX.half=0;if(intro&&sfxOnce('intro',4000)){sfxCue('roar',.8);if(!S.opt.skipIntro)setTimeout(()=>sfxCue('score',{id:g.h,kind:'fg',pk:.42}),700)}return}
  const half=typeof UI!=='undefined'&&UI.half&&!g.over?1:0;
  if(g.over&&!SFX.over){SFX.over=1;sfxEnd(g)}
  else if(half&&!SFX.half){if(sfxOnce('half'))sfxHalf(g)}
  else if(g.q!==SFX.qtr&&!g.over&&!half&&sfxOnce('qtr',900))setTimeout(()=>sfxCue('whistle',2),420);
  SFX.half=half;SFX.qtr=g.q}
function sfxHalf(g){setTimeout(()=>sfxCue('whistle',2),300);setTimeout(()=>sfxCue('score',{id:g.h,kind:'td',pk:.4}),1100)}
function sfxEnd(g){if(!sfxOnce('end',4000))return;const u=S.u,w=g.s[g.h]>g.s[g.a]?g.h:g.a,neu=!(g.cn>0);sfxCue('whistle2');setTimeout(()=>sfxCue('whistle',2),650);
  setTimeout(()=>{if(neu||w===g.h)sfxCue('roar',1.25);else{sfxCue('groan',.8);sfxCue('roar',.3)}if(hasU(g))sfxHap(SFX_HAP.end)},350);
  if(w===g.h||w===u||neu)setTimeout(()=>sfxCue('score',{id:w,kind:'td',pk:.5}),1500)}
// the 3D finale adds its own layer: a field-storm keeps roaring, a trophy gets the cadence again
function sfxFinale(g,f){if(f.storm){for(const ms of[2600,6000,9500,13000])setTimeout(()=>{if(S&&S.live===g&&g.over)sfxCue('roar',1.2)},ms)}
  if(f.kind)setTimeout(()=>{if(S&&S.live===g&&g.over){sfxCue('roar',1);sfxCue('score',{id:f.w,kind:'td',pk:.5})}},6500)}
on('timeout',()=>{if(sfxOnce('to',700))sfxCue('whistle2')});on('halftime',g=>{try{if(sfxOnce('half'))sfxHalf(g&&g.h!=null?g:S.live)}catch(e){}});
on('bigMoment',()=>{if(sfxOnce('big',2500))sfxCue('swell',1.6)});on('gameEnd',g=>{try{const G2=g&&g.s?g:S.live;if(G2&&!SFX.over){SFX.over=1;sfxEnd(G2)}}catch(e){}});
/* ----- unlock on the first tap of a game, sleep when hidden ----- */
if(typeof document!=='undefined'&&document.addEventListener){
  const tap=e=>{try{if(!sfxOn())return;const t=e.target,play=t&&t.closest&&t.closest('[data-a="play"]');if(!SFX.ac){if(!(S.live||play))return;sfxInit();setTimeout(()=>{try{sfxSync()}catch(x){}},60)}SFX.tapped=1;
    if(SFX.ac&&SFX.ac.state==='suspended'&&(S.live||play))SFX.ac.resume().then(()=>{try{sfxSync()}catch(x){}}).catch(()=>{})}catch(x){}};
  for(const ev of['pointerup','touchend','click','keydown'])document.addEventListener(ev,tap,{capture:true,passive:true});
  document.addEventListener('visibilitychange',()=>{try{if(!SFX.ac)return;if(document.hidden)SFX.ac.suspend().catch(()=>{});else sfxSync()}catch(e){}});
  if(typeof window!=='undefined'){window.__SFX=SFX;
    // test hook: render one cue through an OfflineAudioContext and report its level
    SFX.test=async(name,arg,sec)=>{const OC=window.OfflineAudioContext||window.webkitOfflineAudioContext,ac=new OC(1,Math.floor(44100*(sec||3)),44100),G=sfxGraph(ac);G.master.gain.value=.6;
      if(name==='bed'){G.lo.g.gain.value=arg*.5;G.hi.g.gain.value=arg*arg*.42}else SFX_CUE[name](G,.05,arg);const b=await ac.startRendering(),d=b.getChannelData(0);let pk=0,sq=0,zc=0;for(let i=0;i<d.length;i++){const v=d[i];if(Math.abs(v)>pk)pk=Math.abs(v);sq+=v*v;if(i&&(v>0)!==(d[i-1]>0))zc++}
      return{peak:+pk.toFixed(3),rms:+Math.sqrt(sq/d.length).toFixed(4),hz:Math.round(zc/2/(d.length/44100)),nan:d.some(v=>v!==v)}}}}
