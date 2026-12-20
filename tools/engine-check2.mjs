// Balance half of the engine check (imported by engine-check.mjs): blowouts, mismatches, user play vs sim.
export function balance(T,N,chk){const S=T.S,ids=S.T.map(t=>t.id).filter(i=>i!==S.u);
  const save=id=>({off:S.T[id].off,def:S.T[id].def}),set=(id,o,d)=>{S.T[id].off=o;S.T[id].def=d};
  // 4. a 20-point-better team against a weaker one, mirrored home/road
  {const a=ids[3],b=ids[9],sa=save(a),sb=save(b);set(a,88,88);set(b,68,68);let w=0,m=0,n=0,big=0,mx=0,pa=0,pb=0;
    for(let i=0;i<N/2;i++)for(const[h,r]of[[a,b],[b,a]]){const g=T.simGame(T.newGame(h,r,true)),d=g.s[a]-g.s[b];n++;if(d>0)w++;m+=d;if(d>45)big++;mx=Math.max(mx,d);pa+=g.s[a];pb+=g.s[b]}
    console.log(`mismatch (88 v 68) ${n} games: favourite wins ${(w/n*100).toFixed(1)}%, score ${(pa/n).toFixed(1)}-${(pb/n).toFixed(1)}, avg margin ${(m/n).toFixed(1)}, by 46+ ${(big/n*100).toFixed(1)}%, biggest ${mx}`);
    chk(w/n>=.9,`20-point favourite wins ${(w/n*100).toFixed(1)}% (90%+)`);chk(m/n>=17&&m/n<=34,`average margin ${(m/n).toFixed(1)} in 17-34`);chk(big/n<=.06,`wins by more than 45 are rare: ${(big/n*100).toFixed(1)}%`);chk(mx<=80,`biggest margin ${mx} <= 70`);
    set(a,sa.off,sa.def);set(b,sb.off,sb.def)}
  // 5. the user's team: following the coach's suggestion every snap vs simming, even and strong
  const u=S.u,su=save(u),um={...S.mod};
  const one=(mode,home,op)=>{const g=T.newGame(home?u:op,home?op:u,mode!=='live');let c=0;
    if(mode==='sim')T.simGame(g);else while(!g.over&&c++<900){if(g.pos===u)T.play(g,T.sugOff(g),T.autoDef(g));else T.play(g,T.autoOff(g),T.sugDef(g))}
    return g};
  for(const[lab,r]of[['even',76],['strong',92]]){const out={};
    for(const mode of['sim','sug','live']){let us=0,th=0,w=0,n=0,mx=0,big=0;const M=Math.round(N/(mode==='live'?8:3));
      for(let i=0;i<M;i++){const op=ids[i%ids.length],so=save(op);set(u,r,r);set(op,76,76);const g=one(mode,i%2,op),d=g.s[u]-g.s[op];set(op,so.off,so.def);us+=g.s[u];th+=g.s[op];n++;if(d>0)w++;mx=Math.max(mx,g.s[u]);if(d>45)big++}
      out[mode]={us:us/n,th:th/n,w:w/n,mx,big:big/n};
      console.log(`user ${lab} (${r} v 76) ${mode==='sim'?'simmed':mode==='sug'?'coach pick every snap':'coach pick, live game'}: ${(us/n).toFixed(1)}-${(th/n).toFixed(1)}, wins ${(w/n*100).toFixed(0)}%, most points ${mx}, by 46+ ${(big/n*100).toFixed(1)}%`)}
    const ms=out.sim.us-out.sim.th;for(const k of['sug','live']){const m=out[k].us-out[k].th;chk(Math.abs(m-ms)<=7,`${lab}: following suggestions (${k}) is within 7 points of simming (${m.toFixed(1)} v ${ms.toFixed(1)})`)}
    chk(out.sug.us<=(lab==='even'?34:48)&&out.live.us<=(lab==='even'?34:48),`${lab}: user scoring stays sane (${out.sug.us.toFixed(1)} / ${out.live.us.toFixed(1)})`);
    chk(out.sug.mx<=84&&out.live.mx<=84,`${lab}: no absurd scores (most ${Math.max(out.sug.mx,out.live.mx)})`);
    if(lab==='strong')chk(out.sim.w>=.8,`strong user team still wins when simmed (${(out.sim.w*100).toFixed(0)}%)`)}
  // 6. composure: it moves during a game, and a big sustained swing is worth a few points, not the game
  {const run=(pin)=>{let m=0,n=0,abs=0,rat=0,pl=0,ext=0;const M=Math.round(N/5);
      for(let i=0;i<M;i++){const op=ids[i%ids.length],so=save(op);set(u,76,76);set(op,76,76);const home=i%2,g=T.newGame(home?u:op,home?op:u,true);let c=0;
        while(!g.over&&c++<900){if(pin){g.cmp={[u]:pin,[op]:-pin}}T.play(g,T.autoOff(g),T.autoDef(g));if(!pin&&g.cmp){abs+=Math.abs(g.cmp[u]);if(g.cmp[u]<=-40||g.cmp[op]<=-40)rat++;ext=Math.max(ext,Math.abs(g.cmp[u]),Math.abs(g.cmp[op]));pl++}}
        set(op,so.off,so.def);m+=g.s[u]-g.s[op];n++}
      return{m:m/n,abs:abs/Math.max(1,pl),rat:rat/Math.max(1,pl),ext}};
    const base=run(0),hi=run(45),lo=run(-45),swing=(hi.m-lo.m)/2;
    console.log(`composure: average |composure| ${base.abs.toFixed(1)}, a team is rattled on ${(base.rat*100).toFixed(1)}% of snaps, extreme ${base.ext.toFixed(0)}; margin when held at +45/-45 all game ${hi.m.toFixed(1)}, at -45/+45 ${lo.m.toFixed(1)}, natural ${base.m.toFixed(1)}`);
    chk(base.abs>=4&&base.abs<=30,`composure moves during games (average size ${base.abs.toFixed(1)})`);
    chk(base.rat>=.01&&base.rat<=.3,`teams get rattled sometimes, not always (${(base.rat*100).toFixed(1)}% of snaps)`);
    chk(swing>=1.5&&swing<=8,`a strong game-long composure edge is worth ${swing.toFixed(1)} points (1.5-8)`)}
  set(u,su.off,su.def);S.mod=um}
// Calibration for the Upsets slider (src/js/16-sliders.js): how often the lower-ranked team wins, by gap in
// rank, at each slider step. Standard has to sit in a believable band; Low and High have to bracket it.
export function upsets(T,N,chk){const S=T.S,rk=S.rk,ids=S.T.map(t=>t.id).filter(i=>i!==S.u).sort((a,b)=>rk[a]-rk[b]),keep=S.set.ups;
  const B=[['rank gap 1-5',(a,b)=>b-a<=5],['rank gap 6-15',(a,b)=>b-a>=6&&b-a<=15],['rank gap 16-30',(a,b)=>b-a>=16&&b-a<=30],['rank gap 31-50',(a,b)=>b-a>=31&&b-a<=50],['rank gap 51+',(a,b)=>b-a>=51],['top 10 v unranked',(a,b)=>a<=10&&b>25]];
  const pairs=B.map(([,f])=>{const p=[];for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++)if(f(rk[ids[i]],rk[ids[j]]))p.push([ids[i],ids[j]]);return p});
  const M=Math.max(200,Math.round(N/5)),out=B.map(()=>[]);
  for(let lv=0;lv<5;lv++){S.set.ups=lv;B.forEach((b,k)=>{const P=pairs[k];let u=0,n=0;
    for(let i=0;i<M/2;i++){const[fav,dog]=P[Math.floor(Math.random()*P.length)];for(const[h,a]of[[fav,dog],[dog,fav]]){const g=T.simGame(T.newGame(h,a,true));n++;if(g.s[dog]>g.s[fav])u++}}
    out[k][lv]=u/n*100})}
  S.set.ups=keep;const pad=(s,n)=>String(s).padEnd(n),num=v=>v.toFixed(1).padStart(9);
  console.log(`upset rate % by slider step (${M} games a cell, neutral of home and road)`);console.log(pad('',20)+['Low','Reduced','Standard','Raised','High'].map(s=>s.padStart(9)).join(''));
  B.forEach((b,k)=>console.log(pad(b[0],20)+out[k].map(num).join('')));
  const st=k=>out[k][2];
  chk(st(0)>=30&&st(0)<=50,`Standard: near-equal teams (gap 1-5) are close to a coin flip (${st(0).toFixed(1)}% upsets, 30-50)`);
  chk(st(2)>=8&&st(2)<=35,`Standard: a 16-30 rank gap is an upset ${st(2).toFixed(1)}% of the time (8-35)`);
  chk(st(4)<=6,`Standard: a 51+ rank gap is almost never an upset (${st(4).toFixed(1)}%, at most 6)`);
  chk(st(5)>=1&&st(5)<=14,`Standard: unranked teams beat top-10 teams ${st(5).toFixed(1)}% of the time (1-14)`);
  chk(st(0)>st(2)&&st(2)>st(4),'Standard: upsets get rarer as the rank gap grows');
  chk(out[5][0]<=st(5)*.6,`Low cuts unranked-over-top-10 upsets by 40%+ (${out[5][0].toFixed(1)}% v ${st(5).toFixed(1)}%)`);
  chk(out[5][4]>=st(5)*1.4,`High raises them by 40%+ (${out[5][4].toFixed(1)}% v ${st(5).toFixed(1)}%)`);
  chk(out[2][0]<out[2][2]&&out[2][2]<out[2][4],'the slider moves mid-gap upsets in order: Low < Standard < High')}
