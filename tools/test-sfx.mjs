// Sound and haptics (src/js/98-sfx.js), headless.
//  1. Plain Node (no AudioContext, no navigator): the module loads, its hooks do nothing and never throw,
//     old saves gain the two options, and a seeded run is unchanged by having it on or off.
//  2. With a recording stand-in for AudioContext and navigator.vibrate: nothing is built before the first
//     gesture, the crowd bed follows crowd noise and momentum, touchdowns / turnovers / the final whistle
//     buzz, a simmed drive voices one moment, and muting stops every node at once.
import {readFileSync} from 'node:fs';import {boot,step,finger} from './lib-seeded.mjs';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
// live-game renders look for the ball marker to animate it; there is none here
const noBall=B=>{const d=B.ctx.document,ge=d.getElementById;d.getElementById=id=>id==='ball'?null:ge(id);return B};
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok   '+m)};
const src=readFileSync(new URL('../src/js/98-sfx.js',import.meta.url),'utf8');
ok(!/new Audio\(|<audio|\.(mp3|ogg|wav|m4a)\b|decodeAudioData|fetch\(/.test(src),'no audio files: nothing is loaded or decoded');
ok(!/requestAnimationFrame|setInterval/.test(src),'no per-frame or repeating work in the sound layer');
// ---- 1. inert in Node
{const errs=[],con={...console,error:(...a)=>{errs.push(a.join(' '))}};
  const B=noBall(boot(html,4,{console:con})),T=B.T,X=B.ctx.__SFX;ok(X&&X.SFX,'module loads in Node');T.newDynasty('Quiet',12);while(!T.uGame())T.completeRound();
  ok(T.S.opt.snd===1&&T.S.opt.hap===1,'new dynasties start with Sound and Haptics on');
  ok(X.sfxUnlock()===false&&X.SFX.ac===null,'no AudioContext in Node: unlock does nothing');
  const gm=T.uGame(),g=T.newGame(gm.h,gm.a);T.S.live=g;T.UI.intro=1;T.act('skip');let c=0;while(!g.over&&c++<900){if(T.UI.half)T.act('gdhalf');T.act(c%9===0?'drive':g.pos===T.S.u?'oc':'dc',g.pos===T.S.u?'ps':'bl')}
  ok(g.over,'a live game plays to the end through act() with the sound hooks in place');X.sfxSync();X.sfxFlush(0);X.sfxKill();
  T.act('sfxopt','snd');ok(T.S.opt.snd===0,'Sound toggle works without audio');T.act('sfxopt','snd');T.act('sfxopt','hap');T.act('sfxopt','hap');ok(T.S.opt.snd===1&&T.S.opt.hap===1,'toggles flip back');
  T.act('done');ok(!T.S.live,'done leaves the game');ok(X.SFX.tm.size===0&&X.SFX.q.length===0&&X.SFX.live.size===0,'nothing queued, timed or sounding in Node');
  ok(errs.length===0,'no hook errors logged'+(errs[0]?': '+errs[0]:''));
  ok(/data-a="sfxopt" data-v="snd"/.test(X.sfxOptRows())&&/data-v="hap"/.test(X.sfxOptRows()),'settings rows render');
  const v1=readFileSync(new URL('../original/index.v1.html',import.meta.url),'utf8'),O=boot(v1,5);O.T.newDynasty('Old Coach',3);for(let i=0;i<4;i++){if(O.T.uGame())O.T.act('sim');else O.T.completeRound()}
  const C=boot(html,5);C.store['saturday-dynasty-v1']=JSON.stringify(O.T.S);C.T.S=C.T.loadLocal();ok(C.T.S.opt.snd===1&&C.T.S.opt.hap===1,'a v1 save gains Sound and Haptics, both on');
  C.T.S.opt.snd=0;const up=C.T.upgradeSave(JSON.parse(JSON.stringify(C.T.S)));ok(up.opt.snd===0,'the upgrade keeps a player\'s Sound off');
  const run=snd=>{const D=boot(html,23);D.T.newDynasty('Same',9);D.T.S.opt.snd=snd;D.T.S.opt.hap=snd;for(let i=0;i<30;i++)step(D.T);const o=JSON.parse(JSON.stringify(D.T.S));delete o.opt.snd;delete o.opt.hap;return finger(o)};
  ok(run(1)===run(0),'sound settings never touch the simulation (seeded run is identical on and off)')}
// ---- 2. with a recording AudioContext
function fake(){const R={made:0,ctx:[],nodes:[],buzz:[],started:0,stopped:0};
  const param=v=>{const p={value:v,calls:[]};for(const k of['setValueAtTime','linearRampToValueAtTime','exponentialRampToValueAtTime','setTargetAtTime','cancelScheduledValues','cancelAndHoldAtTime'])p[k]=(...a)=>{p.calls.push([k,...a]);if(k!=='cancelScheduledValues'&&k!=='cancelAndHoldAtTime'){if(!(a[0]>0)&&k==='exponentialRampToValueAtTime')throw new Error('exponential ramp to '+a[0]);if(!Number.isFinite(a[0])||!Number.isFinite(a[1]))throw new Error(k+' with a bad number')}return p};return p};
  const node=(kind,x={})=>{const n={kind,on:0,ended:0,connect(){return n},disconnect(){},gain:param(1),frequency:param(440),Q:param(1),start(t,o){if(n.on)throw new Error('started twice');n.on=1;R.started++},stop(t){if(t>1){n.stopAt=t;return}if(!n.ended){n.ended=1;R.stopped++;if(n.onended)n.onended()}},...x};R.nodes.push(n);return n};
  class AC{constructor(){R.made++;R.ctx.push(this);this.state='running';this.sampleRate=8000;this.currentTime=1;this.destination={}}
    createGain(){return node('gain')}createOscillator(){return node('osc')}createBiquadFilter(){return node('filter')}createBufferSource(){return node('src')}createDynamicsCompressor(){return node('comp',{threshold:param(0),knee:param(0),ratio:param(0),attack:param(0),release:param(0)})}
    createBuffer(c,n){const d=new Float32Array(n);return{getChannelData:()=>d,length:n}}resume(){this.state='running'}suspend(){this.state='suspended'}}
  return{R,AC,navigator:{vibrate:p=>{R.buzz.push(p);return true}}}}
{const F=fake(),errs=[],con={...console,error:(...a)=>{errs.push(a.join(' '))}};const timers=[];
  // timers are collected and run by hand, so the test controls when "after the tap" happens
  const B=noBall(boot(html,6,{AudioContext:F.AC,navigator:F.navigator,console:con,setTimeout:(f,ms)=>{const id=timers.length+1;timers.push({f,ms,id});return id},clearTimeout:id=>{const t=timers.find(x=>x.id===id);if(t)t.f=null}}));
  const tick=(max=1e9)=>{let n=0;for(;;){const i=timers.findIndex(x=>x.f&&x.ms<=max);if(i<0||n++>200)break;const t=timers[i];timers.splice(i,1);t.f()}};
  const T=B.T,X=B.ctx.__SFX,R=F.R,S=X.SFX;T.newDynasty('Loud',12);while(!T.uGame())T.completeRound();tick();
  ok(R.made===0,'no AudioContext before any gesture (a new dynasty, hub taps)');T.act('tab','season');T.act('tab','home');tick();ok(R.made===0&&R.nodes.length===0,'browsing the hub builds no audio');
  // kickoff: the Play tap is the gesture
  T.S.opt.skipIntro=0;T.act('play');ok(R.made===1,'the Play tap builds the AudioContext');tick(0);
  const g=T.S.live;ok(g&&S.intro===1&&S.bed,'the entrance starts with the pre-game intro');const cad=R.nodes.filter(n=>n.kind==='osc').length;ok(cad>=4,'entrance cadence is scheduled ('+cad+' drum hits and the bed)');
  T.act('skip');tick(0);ok(S.intro===0&&S.n.whistle===1&&S.n.roar===1,'skipping the intro gives the kickoff roar and whistle');
  // crowd bed follows crowd noise and momentum
  const lv=()=>{X.sfxSync();return S.lv};g.cn=0;g.mom=0;const quiet=lv();g.cn=1;const loud=lv();g.mom=90;const hot=lv();g.mom=-90;const cold=lv();
  ok(quiet<loud&&loud<hot&&cold<=loud,`bed level follows crowd noise and momentum (${quiet.toFixed(3)} < ${loud.toFixed(3)} < ${hot.toFixed(3)})`);
  ok(S.bed.g.gain.calls.some(c=>c[0]==='setTargetAtTime'),'levels move by AudioParam ramps');
  // staged results through the real play hook
  const stage=(tx,y,o)=>{B.ctx.__T.emit('play',g,{o:o??T.S.u,d:o==null?g.h===T.S.u?g.a:g.h:T.S.u,oc:'ps',dc:'bl',ytg:50,down:1,y,tx});tick(0)};
  let b0=R.buzz.length,d0=S.n.drum,w0=S.n.whistle;stage('QB hits WR for 30. TOUCHDOWN IOWA!',30);ok(S.n.drum===d0+1&&R.buzz.length===b0+1,'a user touchdown plays the drum stinger and buzzes');
  b0=R.buzz.length;d0=S.n.drum;stage('QB runs for 4. TOUCHDOWN THEM!',4,g.h===T.S.u?g.a:g.h);ok(S.n.drum===d0&&R.buzz.length===b0+1,'an opponent touchdown buzzes but gets no stinger');
  b0=R.buzz.length;stage("INTERCEPTED! QB's pass is picked off by DB.",0);ok(R.buzz.length===b0+1,'a turnover buzzes');
  b0=R.buzz.length;w0=S.n.whistle;stage('RB runs up the middle for 3.',3);ok(R.buzz.length===b0&&S.n.whistle===w0+1,'an ordinary snap is a whistle chirp, no buzz');
  w0=S.n.whistle;const r0=S.n.roar;d0=S.n.drum;for(let i=0;i<9;i++)B.ctx.__T.emit('play',g,{o:T.S.u,d:g.a,oc:'ri',dc:'bl',ytg:50,down:1,y:i===4?35:2,tx:'RB runs for '+(i===4?35:2)+'.'});tick(0);
  ok(S.n.whistle===w0+1&&S.n.roar===r0+1&&S.n.drum===d0,'nine snaps in one tap (a simmed drive) voice one moment');
  ok(X.sfxKind(g,{o:1,d:2,y:0,tx:'QB is picked off by DB, and he takes it back for a TOUCHDOWN!'}).who===2,'a pick-six is the defence\'s score');
  // haptics off
  T.act('sfxopt','hap');b0=R.buzz.length;stage('QB hits WR for 30. TOUCHDOWN IOWA!',30);ok(R.buzz.filter((p,i)=>i>=b0&&p!==0).length===0,'Haptics off: no buzz');T.act('sfxopt','hap');
  // mute stops everything at once
  stage('QB hits WR for 30. TOUCHDOWN IOWA!',30);ok(S.live.size>0&&S.bed,'sounds are playing before the mute');const made=R.nodes.length;
  T.act('sfxopt','snd');ok(T.S.opt.snd===0&&S.live.size===0&&!S.bed&&S.out.gain.value===0,'Sound off: output at zero and every node stopped, in the same tap');
  ok(R.nodes.filter(n=>n.on&&!n.ended).length===0,'no source is still running after the mute');ok(S.tm.size===0,'nothing left scheduled after the mute');tick(100);ok(R.ctx[0].state==='suspended','the context is put to sleep right after');
  stage('QB hits WR for 30. TOUCHDOWN IOWA!',30);X.sfxSync();ok(R.nodes.length===made,'while muted, plays build no audio nodes');
  T.act('sfxopt','snd');tick(0);ok(T.S.opt.snd===1&&S.bed&&S.out.gain.value>0&&R.ctx[0].state==='running','Sound back on: the bed returns');
  // final whistle, then leaving the game
  let c=0;while(!g.over&&c++<900){if(T.UI.half)T.act('gdhalf');T.act(g.pos===T.S.u?'oc':'dc',g.pos===T.S.u?'ri':'bl');tick(0)}
  ok(g.over&&S.fin===g,'final whistle fires once the game is over');const bz=R.buzz.filter(p=>Array.isArray(p)&&p[0]===220).length;ok(bz===1,'the final whistle buzzes once');
  T.act('done');tick(0);ok(!T.S.live&&!S.bed,'leaving the game fades the crowd out');tick();ok(R.ctx[0].state==='suspended','and the context sleeps between games');
  ok(R.made===1,'one AudioContext for the whole session');ok(errs.length===0,'no hook errors'+(errs[0]?': '+errs[0]:''))}
console.log('SFX OK');
