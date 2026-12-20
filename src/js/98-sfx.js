/* ---------- synthesized sound and haptics (v2) ----------
   Everything is made with WebAudio at run time: no audio files, no samples, no tunes. Percussion only,
   in original rhythms.
     crowd bed    looping filtered noise; its level follows g.cn (crowd noise) and g.mom (momentum)
     roar         a second band of the same noise that swells on big plays, turnovers and scores
     whistle      two close sine tones with a fast trill; one chirp when a snap ends, three blasts at the final
     drum line    kick / snare / tom / cymbal hits built from oscillators and noise; a short stinger when
                  the user's team scores, a slow cadence under the pre-game entrance
     haptics      navigator.vibrate pulses on touchdowns, turnovers and the final whistle
   Options: S.opt.snd and S.opt.hap (both default on). Nothing is created before the first user gesture
   (autoplay policy): the AudioContext is built inside that gesture. There is no per-frame work at all: levels
   move with AudioParam ramps, and sfxSync() runs once after each tap. Muting stops every node at once.
   Inert in Node and wherever AudioContext is missing.
   Shared files call in through: sfxAct (95-actions.js), sfxOptRows (settings and game day options). */
const SFX={ac:null,out:null,noise:null,bed:null,live:new Set(),tm:new Set(),q:[],ft:0,sy:0,intro:0,introT:0,fin:null,pat:0,vol:.8,n:{bed:0,roar:0,whistle:0,drum:0,buzz:0}};
const sfxAC=()=>typeof AudioContext!=='undefined'?AudioContext:typeof webkitAudioContext!=='undefined'?webkitAudioContext:null;
const sfxOn=()=>!!(S&&S.opt&&S.opt.snd);
const sfxCanBuzz=()=>typeof navigator!=='undefined'&&!!navigator&&typeof navigator.vibrate==='function';
const sfxHapOn=()=>!!(S&&S.opt&&S.opt.hap)&&sfxCanBuzz();
onUpgrade(S=>{S.opt??={};S.opt.snd??=1;S.opt.hap??=1});
function sfxT(f,ms){if(typeof setTimeout==='undefined')return 0;const id=setTimeout(()=>{SFX.tm.delete(id);try{f()}catch(e){}},ms);SFX.tm.add(id);return id}
function sfxBuzz(p){if(!sfxHapOn())return;try{navigator.vibrate(p);SFX.n.buzz++}catch(e){}}
/* ----- context: built and resumed only inside a user gesture ----- */
function sfxNoise(ac){const n=Math.floor(ac.sampleRate*2),b=ac.createBuffer(1,n,ac.sampleRate),d=b.getChannelData(0);let l=0;
  for(let i=0;i<n;i++){const w=Math.random()*2-1;l=l*.82+w*.18;d[i]=l*1.9+w*.12}
  for(let i=0;i<2000;i++){const k=i/2000;d[i]=d[i]*k+d[n-2000+i]*(1-k)} // soften the loop point
  return b}
function sfxUnlock(go){if(!sfxOn())return false;const AC=sfxAC();if(!AC)return false;
  try{if(!SFX.ac){const ac=SFX.ac=new AC();SFX.out=ac.createGain();SFX.out.gain.value=SFX.vol;
      // a limiter on the way out, so a stinger over a roar can never clip
      if(ac.createDynamicsCompressor){const c=ac.createDynamicsCompressor();c.threshold.value=-9;c.knee.value=6;c.ratio.value=10;c.attack.value=.003;c.release.value=.18;SFX.out.connect(c);c.connect(ac.destination)}else SFX.out.connect(ac.destination);
      SFX.noise=sfxNoise(ac)}
    const hid=typeof document!=='undefined'&&document.hidden;
    if((S.live||go)&&!hid){SFX.out.gain.value=SFX.vol;if(SFX.ac.state!=='running'&&SFX.ac.resume)SFX.ac.resume()}}catch(e){SFX.ac=null;return false}
  return true}
// Mute: silence the output, stop every sounding node, drop anything still scheduled.
function sfxKill(){for(const id of SFX.tm)clearTimeout(id);SFX.tm.clear();SFX.q.length=0;SFX.ft=0;SFX.sy=0;SFX.intro=0;SFX.introT=0;const ac=SFX.ac;if(!ac)return;
  try{SFX.out.gain.cancelScheduledValues(0);SFX.out.gain.value=0}catch(e){}
  for(const n of SFX.live){try{n.stop()}catch(e){}}SFX.live.clear();sfxBedStop(1);
  // the output is already silent; the context itself is put to sleep a moment later to save battery
  if(typeof setTimeout!=='undefined')setTimeout(()=>{try{if(!sfxOn()&&ac.suspend)ac.suspend()}catch(e){}},90)}
/* ----- one-shot voices ----- */
function sfxKeep(n,t1){SFX.live.add(n);n.onended=()=>{SFX.live.delete(n)};n.stop(t1)}
function sfxTone(type,f0,f1,t,dur,vol,to){const ac=SFX.ac,o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);if(f1!==f0)o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.006);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g);g.connect(to||SFX.out);o.start(t);sfxKeep(o,t+dur+.03);return g}
function sfxHit(ftype,freq,t,dur,vol){const ac=SFX.ac,s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=SFX.noise;f.type=ftype;f.frequency.value=freq;
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);s.connect(f);f.connect(g);g.connect(SFX.out);s.start(t,Math.random()*1.5);sfxKeep(s,t+dur+.03)}
const sfxKick=(t,v)=>sfxTone('sine',150,46,t,.24,.8*v);
const sfxSnare=(t,v)=>{sfxHit('highpass',1900,t,.13,.42*v);sfxTone('triangle',196,150,t,.08,.22*v)};
const sfxTom=(t,f,v)=>sfxTone('sine',f,f*.62,t,.22,.5*v);
const sfxCym=(t,v)=>sfxHit('highpass',6200,t,.7,.2*v);
// Three original sixteenth-note figures; each ends on a full hit. Steps are sixteenths at 126 beats a minute.
const SFX_PAT=[{k:[0,6,10,12],s:[3,4,7,12],t:[[8,220],[9,180],[11,140]],c:[12]},{k:[0,3,8,12],s:[2,5,6,10,11,12],t:[[7,200],[9,160]],c:[12]},{k:[0,4,7,12],s:[1,2,6,9,10,11,12],t:[[5,240],[8,170]],c:[0,12]}];
function sfxStinger(t,v){const P=SFX_PAT[SFX.pat++%SFX_PAT.length],st=60/126/4;SFX.n.drum++;
  for(const i of P.k)sfxKick(t+i*st,v);for(const i of P.s)sfxSnare(t+i*st,v*(i===12?1:.75));for(const[i,f]of P.t)sfxTom(t+i*st,f,v);for(const i of P.c)sfxCym(t+i*st,v)}
function sfxWhistle(t,dur,vol){const ac=SFX.ac,g=ac.createGain(),tr=ac.createOscillator(),tg=ac.createGain();SFX.n.whistle++;
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.012);g.gain.setValueAtTime(vol,t+dur-.03);g.gain.exponentialRampToValueAtTime(.0001,t+dur);g.connect(SFX.out);
  tr.type='square';tr.frequency.value=34;tg.gain.value=vol*.45;tr.connect(tg);tg.connect(g.gain);tr.start(t);sfxKeep(tr,t+dur+.03);
  for(const f of[2140,2385]){const o=ac.createOscillator();o.type='sine';o.frequency.setValueAtTime(f*.97,t);o.frequency.linearRampToValueAtTime(f,t+.03);o.connect(g);o.start(t);sfxKeep(o,t+dur+.03)}}
/* ----- crowd ----- */
function sfxBedStart(){const ac=SFX.ac;if(!ac||SFX.bed)return;const src=ac.createBufferSource(),lp=ac.createBiquadFilter(),g=ac.createGain(),hp=ac.createBiquadFilter(),rg=ac.createGain(),lfo=ac.createOscillator(),lg=ac.createGain();
  src.buffer=SFX.noise;src.loop=true;lp.type='bandpass';lp.frequency.value=540;lp.Q.value=.45;g.gain.value=.0001;hp.type='bandpass';hp.frequency.value=1650;hp.Q.value=.6;rg.gain.value=.0001;
  lfo.frequency.value=.13;lg.gain.value=.012;lfo.connect(lg);lg.connect(g.gain); // slow breathing, done by the audio graph
  src.connect(lp);lp.connect(g);g.connect(SFX.out);src.connect(hp);hp.connect(rg);rg.connect(SFX.out);src.start();lfo.start();SFX.bed={src,g,rg,lfo};SFX.n.bed++}
function sfxBedStop(now){const b=SFX.bed;if(!b)return;SFX.bed=null;const ac=SFX.ac,t=ac.currentTime;
  try{if(now){b.src.stop();b.lfo.stop();b.g.disconnect();b.rg.disconnect()}else{for(const p of[b.g.gain,b.rg.gain]){p.cancelScheduledValues(t);p.setTargetAtTime(.0001,t,.25)}b.src.stop(t+1.4);b.lfo.stop(t+1.4)}}catch(e){}}
function sfxHold(p,t){try{if(p.cancelAndHoldAtTime)p.cancelAndHoldAtTime(t);else p.cancelScheduledValues(t)}catch(e){}}
function sfxLevel(g){let v=.05+.1*(g.cn||0)+.04*Math.max(0,(g.mom||0)/100)*(g.cn>0?1:.5);if(g.q>=4&&!g.over&&Math.abs(g.s[g.h]-g.s[g.a])<=8)v+=.02;if(g.over)v*=.7;return v}
function sfxRoar(amt,dur){const b=SFX.bed;if(!b||!(amt>0))return;const t=SFX.ac.currentTime;SFX.n.roar++;
  sfxHold(b.rg.gain,t);b.rg.gain.setTargetAtTime(amt,t,.09);b.rg.gain.setTargetAtTime(.0001,t+dur,.55);
  sfxHold(b.g.gain,t);b.g.gain.setTargetAtTime(Math.min(.3,(SFX.lv||.05)+amt*.6),t,.12);b.g.gain.setTargetAtTime(SFX.lv||.05,t+dur,.8)}
// how much of the building is behind this team: the home side owns the crowd, a neutral site splits it
const sfxFans=(g,id)=>g.cn>0?(id===g.h?.55+.45*g.cn:.18):.5;
/* ----- pre-game entrance: the crowd builds over a slow drum cadence, then the kickoff roar ----- */
function sfxIntroStart(g){const ms=typeof gdIntroMs==='function'?gdIntroMs(g):3200;SFX.intro=1;SFX.introT=sfxT(()=>{SFX.introT=0;sfxSync()},ms+60);if(ms<600)return;sfxBedStart();const b=SFX.bed,ac=SFX.ac,t=ac.currentTime,d=ms/1000,tier=g.tier!=null?g.tier:1,top=sfxLevel(g)+.03+.025*tier;
  SFX.lv=top;sfxHold(b.g.gain,t);b.g.gain.setValueAtTime(.012,t);b.g.gain.linearRampToValueAtTime(top,t+d);sfxHold(b.rg.gain,t);b.rg.gain.setValueAtTime(.0001,t);b.rg.gain.linearRampToValueAtTime(.03+.03*tier,t+d);
  const beat=60/92,fig=[[0,0],[1.5,1],[2,1],[3,2]];let n=0; // boom . . boom-boom . tom
  for(let bar=0;bar*4*beat<d-.3&&n<40;bar++)for(const[at,k]of fig){const tt=t+.25+(bar*4+at)*beat;if(tt>t+d-.2)break;const v=.35+.55*(tt-t)/d;n++;if(k===2)sfxTom(tt,150,v);else if(k===1)sfxTom(tt,105,v*.8);else sfxKick(tt,v)}}
function sfxIntroEnd(g){SFX.intro=0;if(SFX.introT){clearTimeout(SFX.introT);SFX.tm.delete(SFX.introT);SFX.introT=0}const ac=SFX.ac,t=ac.currentTime;
  for(const n of SFX.live){try{n.stop(t+.05)}catch(e){}} // a skipped entrance drops the rest of the cadence
  sfxBedStart();SFX.lv=sfxLevel(g);sfxRoar(.1+.1*(g.cn||0),1.3);sfxKick(t+.02,.6);sfxCym(t+.02,.7);sfxWhistle(t+.35,.3,.07)}
/* ----- snap results ----- */
function sfxKind(g,pl){const tx=String(pl.tx||''),o=pl.o,d=pl.d;
  if(/TOUCHDOWN/.test(tx))return{k:'td',who:/takes it back/.test(tx)?d:o,pr:5};
  if(/INTERCEPTED|picked off|fumbles/.test(tx))return{k:'to',who:d,pr:4};
  if(/Safety!/.test(tx))return{k:'big',who:d,pr:3};
  if(/is GOOD/.test(tx))return{k:'fg',who:o,pr:3};
  if(pl.y>=20)return{k:'big',who:o,pr:3};
  if(/Turnover on downs|no good/.test(tx))return{k:'stop',who:d,pr:2};
  if(/sacked/.test(tx))return{k:'stop',who:d,pr:1};
  return{k:'snap',who:o,pr:0}}
function sfxEvent(g,e){const u=S.u;
  if(e.k==='td')sfxBuzz([70,50,140]);else if(e.k==='to')sfxBuzz([40,60,40]);
  const ac=SFX.ac;if(!ac||!sfxOn()||!SFX.bed)return;const t=ac.currentTime,f=sfxFans(g,e.who);
  if(e.k==='td'){sfxRoar(.06+.2*f,2.4);if(e.who===u)sfxStinger(t+.12,.6);else{sfxKick(t+.05,.5);sfxWhistle(t+.3,.22,.05)}}
  else if(e.k==='to'){sfxRoar(.04+.15*f,1.5);sfxSnare(t+.02,.8);sfxWhistle(t+.35,.2,.055)}
  else if(e.k==='big'||e.k==='fg'){sfxRoar(.03+.12*f,1.2);sfxWhistle(t+.3,.16,.05)}
  else if(e.k==='stop'){sfxRoar(.02+.08*f,.9);sfxWhistle(t+.12,.16,.05)}
  else sfxWhistle(t+.05,.12,.04)}
// One flush per tap: a simmed drive is many snaps in one go, so only its biggest moment is voiced.
// While the 3D field is still playing the snap out, the result waits for it.
function sfxFlush(n){SFX.ft=0;const g=S&&S.live;if(!g){SFX.q.length=0;return}
  if(typeof g3Busy==='function'&&g3Busy()&&(n|0)<70){SFX.ft=sfxT(()=>sfxFlush((n|0)+1),120);return}
  const q=SFX.q;SFX.q=[];let e=null;for(const x of q)if(!e||x.pr>e.pr)e=x;sfxSync();if(e)sfxEvent(g,e);
  if(g.over&&SFX.fin!==g){SFX.fin=g;sfxBuzz([220,90,220]);if(SFX.ac&&sfxOn()&&SFX.bed){const t=SFX.ac.currentTime+(e&&e.k!=='snap'?1.1:.25);sfxWhistle(t,.26,.07);sfxWhistle(t+.36,.26,.07);sfxWhistle(t+.72,.75,.075);sfxRoar(.05+.14*sfxFans(g,g.s[g.h]>g.s[g.a]?g.h:g.a),2.6)}}}
on('play',(g,pl)=>{if(!S||g!==S.live||(!SFX.ac&&!sfxHapOn()))return;SFX.q.push(sfxKind(g,pl));if(!SFX.ft)SFX.ft=sfxT(()=>sfxFlush(0),0)});
/* ----- state sync: once after each tap ----- */
function sfxSync(){const ac=SFX.ac,g=S&&S.live;
  if(!ac||!sfxOn()||!g){SFX.intro=0;if(ac&&SFX.bed){sfxBedStop();sfxT(()=>{if(!(S&&S.live)&&SFX.ac&&SFX.ac.suspend)try{SFX.ac.suspend()}catch(e){}},1600)}return}
  if(typeof UI!=='undefined'&&UI.intro){if(!SFX.intro)sfxIntroStart(g);return}
  if(SFX.intro){sfxIntroEnd(g);return}
  if(!SFX.bed)sfxBedStart();SFX.lv=sfxLevel(g);SFX.bed.g.gain.setTargetAtTime(SFX.lv,ac.currentTime,.7)}
function sfxLater(){if(SFX.sy||(!SFX.ac&&!sfxAC()))return;SFX.sy=sfxT(()=>{SFX.sy=0;sfxSync()},0)}
/* ----- actions and settings rows ----- */
function sfxAct(a,v){
  if(a==='sfxopt'){S.opt??={};
    if(v==='snd'){S.opt.snd=S.opt.snd?0:1;if(S.opt.snd){sfxUnlock();sfxSync();if(SFX.ac&&SFX.ac.state!=='closed'&&S.live&&!SFX.intro)try{sfxWhistle(SFX.ac.currentTime+.05,.14,.05)}catch(e){}}else sfxKill();save();render();toast(S.opt.snd?(sfxAC()?'Sound on':'Sound is not available in this browser'):'Sound off')}
    else if(v==='hap'){S.opt.hap=S.opt.hap?0:1;if(S.opt.hap)sfxBuzz([40]);else if(sfxCanBuzz())try{navigator.vibrate(0)}catch(e){}save();render();toast(S.opt.hap?(sfxCanBuzz()?'Haptics on':'This device does not vibrate from the browser'):'Haptics off')}
    return true}
  if(SFX.ac||sfxAC()){if(a==='play'||S.live)sfxUnlock(a==='play');sfxLater()}
  // Sim drive / sim to end run with g.ns set (97b-moments.js), so no 'play' events fire: flush once after the tap anyway, so the final whistle and buzz still come.
  if(S&&S.live&&(SFX.ac||sfxHapOn())&&!SFX.ft)SFX.ft=sfxT(()=>sfxFlush(0),0);
  return false}
function sfxOptRows(){const o=(S&&S.opt)||{},tg=(k,l,s)=>`<button class="tgl ${o[k]?'on':''}" data-a="sfxopt" data-v="${k}" role="switch" aria-checked="${o[k]?'true':'false'}"><span><b>${l}</b><small>${s}</small></span><i></i></button>`;
  return tg('snd','Sound',sfxAC()?'Crowd, whistle and drums on game day':'Not available in this browser')+tg('hap','Haptics',sfxCanBuzz()?'A buzz on touchdowns, turnovers and the final whistle':'This device does not vibrate from the browser')}
if(typeof document!=='undefined'&&document.addEventListener){
  // The first real gesture builds the audio context; later ones only wake it if the browser put it to sleep.
  const wake=()=>{try{if(S&&S.live&&sfxOn()&&(!SFX.ac||SFX.ac.state!=='running')){sfxUnlock();sfxLater()}}catch(e){}};
  for(const ev of['pointerup','touchend','click','keydown'])document.addEventListener(ev,wake,true);
  document.addEventListener('visibilitychange',()=>{const ac=SFX.ac;if(!ac)return;try{if(document.hidden){if(ac.suspend)ac.suspend()}else if(S&&S.live&&sfxOn()&&ac.resume)ac.resume()}catch(e){}});
  // phone check: __SFX.n counts what has played; __SFX.dbg('td'|'to'|'big'|'stop'|'snap') stages a result in a live game
  SFX.dbg=(k,them)=>{const g=S&&S.live;if(g)sfxEvent(g,{k,who:them?oth(g,S.u):S.u})};
  if(typeof window!=='undefined')window.__SFX=SFX;
}else if(typeof globalThis!=='undefined')globalThis.__SFX={SFX,sfxUnlock,sfxSync,sfxKill,sfxAct,sfxOptRows,sfxKind,sfxFlush};
/* Hooks the 3D show layer (98-g3-7-show.js) calls. This sound engine already plays every snap from the engine's
   'play' event and the final whistle / celebration roar on its own, so these only add the replay swish. */
function sfx3D(){}
function sfxFinale(){}
function sfxCue(k){try{if(k!=='whoosh'||!SFX.ac||!SFX.bed||!sfxOn())return;sfxRoar(.08,.6)}catch(e){}}
