// Engine sanity: sims many games (CPU v CPU, and user games with each tempo) and checks that
// scoring stays realistic with weather, crowd noise and tempo. Usage: node tools/engine-check.mjs [games]
import {T} from './smoke.mjs';import {balance} from './engine-check2.mjs';
const N=+(process.argv[2]||3000);let fail=0;
const chk=(ok,msg)=>{console.log((ok?'ok   ':'FAIL ')+msg);if(!ok)fail++};
T.newDynasty('Engine Check',0);const S=T.S,ids=S.T.map(t=>t.id);
const pickPair=()=>{const h=ids[Math.floor(Math.random()*ids.length)];let a=h;while(a===h)a=ids[Math.floor(Math.random()*ids.length)];return[h,a]};
// 1. CPU v CPU, mirrored pairs so team strength cancels out of the home/road split
let hp=0,ap=0,hw=0,n=0,mx=0,wet=0,wp=0,dry=0,dp=0;
for(let i=0;i<N;i++){const[h,a]=pickPair();if(h===S.u||a===S.u){i--;continue}
  for(const[x,y]of[[h,a],[a,h]]){const g=T.simGame(T.newGame(x,y,true));hp+=g.s[x];ap+=g.s[y];if(g.s[x]>g.s[y])hw++;n++;mx=Math.max(mx,g.s[x],g.s[y]);
    const w=g.wx&&(g.wx.now>0||g.wx.w>=18);if(w){wet++;wp+=g.s[x]+g.s[y]}else{dry++;dp+=g.s[x]+g.s[y]}}}
const avg=(hp+ap)/n/2;
console.log(`CPU games ${n}: home ${(hp/n).toFixed(1)} road ${(ap/n).toFixed(1)} home win ${(hw/n*100).toFixed(1)}% max ${mx}`);
chk(avg>=20&&avg<=35,`average points per team ${avg.toFixed(1)} in 20-35`);
chk(hp>ap,'home teams outscore road teams');
chk(hw/n>.5&&hw/n<.66,`home win rate ${(hw/n*100).toFixed(1)}% is a modest edge`);
chk(mx<=105,`highest score ${mx} is sane`);
if(wet&&dry){console.log(`bad weather games ${wet}: ${(wp/wet/2).toFixed(1)} pts/team · fair weather ${dry}: ${(dp/dry/2).toFixed(1)}`);chk(wp/wet<dp/dry,'bad weather lowers scoring');chk(wp/wet/2>=15,'bad weather games still score')}
// 2. user games at each tempo (user offence called by the auto caller with a forced tempo)
const res=[];
for(const tempo of[0,1,2]){let us=0,th=0,plays=0,k=0;const M=Math.round(N/4);
  for(let i=0;i<M;i++){const op=ids[1+Math.floor(Math.random()*(ids.length-1))],home=i%2,g=T.newGame(home?S.u:op,home?op:S.u,true);let c=0;
    while(!g.over&&c++<700){if(g.pos===S.u){T.play(g,T.autoOff(g),T.autoDef(g),{tempo});plays++}else T.play(g,T.autoOff(g),T.autoDef(g))}
    us+=g.s[S.u];th+=g.s[op];k++}
  const a2=(us+th)/k/2;res.push(plays/k);console.log(`tempo ${['huddle','no-huddle','hurry-up'][tempo]}: user ${(us/k).toFixed(1)} opp ${(th/k).toFixed(1)} user plays/game ${(plays/k).toFixed(0)}`);
  chk(a2>=18&&a2<=38,`tempo ${tempo} points per team ${a2.toFixed(1)} in 18-38`)}
if(S.live!==undefined&&T.S.T[0]&&res[2]!==res[0])chk(res[2]>res[0],'hurry-up runs more plays than huddle');
// 2b. late-game levers in CPU games: rare, sane, and the game length stays put
{let n2=0,two=0,os=0,osr=0,kn=0,pl=0,pts=0;const M=Math.round(N/3);
  for(let i=0;i<M;i++){const[h,a]=pickPair();if(h===S.u||a===S.u){i--;continue}const g=T.newGame(h,a,false);g.lab='x';let c=0;
    while(!g.over&&c++<600){T.play(g,T.autoOff(g),T.autoDef(g))}g.log.forEach(l=>{if(/go for two/.test(l.tx))two++;if(/NSIDE KICK|Onside kick/.test(l.tx)){os++;if(/RECOVER!/.test(l.tx))osr++}if(/takes a knee/.test(l.tx))kn++});pl+=g.bx[h].pl+g.bx[a].pl;pts+=g.s[h]+g.s[a];n2++}
  console.log(`levers in ${n2} CPU games: two-point tries ${(two/n2).toFixed(2)}/game, onside ${(os/n2).toFixed(2)}/game (${os?(osr/os*100).toFixed(0):0}% recovered), kneels ${(kn/n2).toFixed(2)}/game, plays ${(pl/n2).toFixed(0)}/game, points ${(pts/n2/2).toFixed(1)}/team`);
  chk(two/n2<1.2,'CPU goes for two only by the chart ('+(two/n2).toFixed(2)+' per game)');chk(os/n2<.6,'onside kicks stay rare ('+(os/n2).toFixed(2)+' per game)');
  chk(pl/n2>=110&&pl/n2<=175,'snaps per game '+(pl/n2).toFixed(0)+' in 110-175')}
// 2c. halftime adjustments: each moves second-half rates the way it says (user games, 200+ each)
{const u=S.u,M=Math.max(200,Math.round(N/10)),run=adj=>{let ra=0,ry=0,pa=0,py=0,sk=0,to=0,ora=0,ory=0,opa=0,opy=0;
    for(let i=0;i<M;i++){const op=ids[1+(i%(ids.length-1))],home=i%2,g=T.newGame(home?u:op,home?op:u,true);let c=0;
      while(!g.over&&c++<700){const h2=g.q>=3,b0=g.bx[g.pos],py0=b0.py,ry0=b0.ry,to0=b0.to,o=g.pos,oc=T.autoOff(g);if(h2)g.adj=adj;T.play(g,oc,T.autoDef(g));if(!h2)continue;const b=g.bx[o],P={ri:'r',ro:'r',ps:'p',pd:'p',pa:'p'}[oc];
        if(o===u){if(P==='r'){ra++;ry+=b.ry-ry0}else if(P==='p'){pa++;py+=b.py-py0;if(/sacked/.test(g.lastTx||''))sk++}to+=b.to-to0}else{if(P==='r'){ora++;ory+=b.ry-ry0}else if(P==='p'){opa++;opy+=b.py-py0}}}}
    return{ypc:ry/ra,ypa:py/pa,sk:sk/pa,to:to/M,oypc:ory/ora,oypa:opy/opa}};
  const b=run(null),f=x=>x.toFixed(2),r={run:run('run'),prot:run('prot'),sec:run('sec'),spyp:run('spyp'),spyr:run('spyr')};
  console.log(`second half, no adjustment: ypc ${f(b.ypc)} ypa ${f(b.ypa)} sack ${f(b.sk*100)}% TO ${f(b.to)} | opp ypc ${f(b.oypc)} ypa ${f(b.oypa)}`);
  for(const k in r){const x=r[k];console.log(`  ${k}: ypc ${f(x.ypc)} ypa ${f(x.ypa)} sack ${f(x.sk*100)}% TO ${f(x.to)} | opp ypc ${f(x.oypc)} ypa ${f(x.oypa)}`)}
  chk(r.run.ypc>b.ypc,'Lean on the run: more yards per carry');chk(r.prot.sk<b.sk*.8,'Protect the passer: fewer sacks');chk(r.sec.to<b.to,'Ball security: fewer turnovers');
  chk(r.spyp.oypa<b.oypa,'Bracket their receiver: their passing drops');chk(r.spyr.oypc<b.oypc,'Load up on their back: their runs drop');
  chk(Math.abs(r.run.ypc-b.ypc)<1.5,'adjustments are modest (run +'+f(r.run.ypc-b.ypc)+' ypc)')}
balance(T,N,chk);
// 3. speed: one league week
const t0=Date.now();for(let i=0;i<36;i++){const[h,a]=pickPair();T.simGame(T.newGame(h,a,true))}const ms=Date.now()-t0;
chk(ms<150,`36 games simmed in ${ms} ms`);
if(fail){console.log(fail+' check(s) failed');process.exit(1)}console.log('ENGINE OK');
