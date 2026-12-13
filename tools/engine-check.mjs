// Engine sanity: sims many games (CPU v CPU, and user games with each tempo) and checks that
// scoring stays realistic with weather, crowd noise and tempo. Usage: node tools/engine-check.mjs [games]
import {T} from './smoke.mjs';import {balance,upsets} from './engine-check2.mjs';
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
balance(T,N,chk);upsets(T,N,chk);
// 3. speed: one league week
const t0=Date.now();for(let i=0;i<36;i++){const[h,a]=pickPair();T.simGame(T.newGame(h,a,true))}const ms=Date.now()-t0;
chk(ms<150,`36 games simmed in ${ms} ms`);
if(fail){console.log(fail+' check(s) failed');process.exit(1)}console.log('ENGINE OK');
