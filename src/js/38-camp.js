/* ---------- fall camp position battles ----------
   Before the first game of a season, any position where the last starter and the next man are within CB_GAP
   effective overall is a battle. The coach names the starter, or lets camp decide (a short reveal with two camp notes).
   State: S.camp {y,b:[{pos,a,b,st,w,l,nt:[..],up,g,pr}]}  a = current starter id, b = challenger id,
     st 0 open, 1 coach picked, 2 camp decided, 3 lapsed at the first kickoff (nothing changes, nobody is upset);
     w/l winner and loser ids, up = winner gained a point in camp, g = loser is unhappy (p.cb = the season, read by
     riskOf in 35-roster.js as +10 risk), pr = the loser was promised next year's job (the existing p.promN promise).
   Ignoring the card costs nothing: the depth chart stays on auto and the battle lapses. Views: 93c-depth-views.js. */
const CB_GAP=2,CB_MAX=4,CB_POS=['QB','RB','WR','TE','OL','DL','LB','CB','S','K'];
const cbP=id=>S.ros.find(x=>x.i===id);
function cbMake(){const b=[];for(const pos of CB_POS){const d=depth(pos),n=START[pos],x=d[n-1],y=d[n];if(x&&y&&Math.abs(effOvr(x)-effOvr(y))<=CB_GAP)b.push({pos,a:x.i,b:y.i,st:0})}
  S.camp={y:S.yr,b:b.slice(0,CB_MAX)};return S.camp}
const cbPre=()=>!!S&&S.ph==='reg'&&!S.live&&teamGP()===0;
// the battles of this preseason (rebuilt if the roster was replaced since they were found)
function cbSync(){if(!cbPre())return null;const C=S.camp;if(!C||C.y!==S.yr||C.b.some(x=>x.st===0&&(!cbP(x.a)||!cbP(x.b))))return cbMake();return C}
const cbOpen=()=>{const C=cbSync();return C?C.b.filter(x=>x.st===0):[]};
function cbOrder(pos,w,l){const L=depth(pos,1).map(x=>x.i),i=L.indexOf(w),j=L.indexOf(l);if(i<0||j<0)return;if(i>j){L[i]=l;L[j]=w}S.dc[pos]=L}
function cbSettle(x,w,how){const l=w===x.a?x.b:x.a,W=cbP(w),Lp=cbP(l);if(!W||!Lp)return false;x.w=w;x.l=l;x.st=how;cbOrder(x.pos,w,l);
  const sore=effOvr(Lp)>effOvr(W)||Lp.y>=3,ch=how===1?(sore?.6:.35):.15;
  if(Lp.y<4&&R()<ch){x.g=1;Lp.cb=S.yr}
  calcUR();return true}
function cbPick(ix,id){const C=cbSync(),x=C&&C.b[ix];if(!x||x.st!==0||(+id!==x.a&&+id!==x.b))return false;return cbSettle(x,+id,1)}
const CB_NT={QB:[['{W} went 14 of 18 with two touchdowns in the last scrimmage.','{W} ran the two-minute drill without a mistake.','{W} took every first-team snap in the final week.'],['{L} forced a throw into coverage late in the scrimmage.','{L} held the ball too long against the first-team rush.','{L} pushed him to the last day of camp.']],
  RB:[['{W} broke two long runs in the live period.','{W} did not put the ball on the ground all camp.'],['{L} missed a blitz pickup in the scrimmage.','{L} ran hard and will still get carries.']],
  REC:[['{W} won most of his one-on-one reps.','{W} caught everything thrown his way in the scrimmage.'],['{L} dropped two balls in the last scrimmage.','{L} made it close with a late touchdown catch.']],
  OL:[['{W} graded out best in the pass-rush drills.','{W} did not give up a sack in either scrimmage.'],['{L} was beaten inside twice in the scrimmage.','{L} can play more than one spot and stays in the mix.']],
  DL:[['{W} lived in the backfield during the scrimmage.','{W} won the pass-rush drill three days running.'],['{L} lost contain on two long runs.','{L} earned snaps in the rotation.']],
  LB:[['{W} led the scrimmage in tackles.','{W} made every check at the line.'],['{L} was late in coverage on two third downs.','{L} will push for time on passing downs.']],
  DB:[['{W} broke up three passes in the scrimmage.','{W} did not get beaten deep all camp.'],['{L} gave up the long touchdown in the scrimmage.','{L} had an interception in the final practice.']],
  SP:[['{W} made 9 of 10 in the kicking period.','{W} hit from 48 to end the scrimmage.'],['{L} missed twice from inside 40.','{L} has the stronger leg and will keep competing.']]};
function cbCamp(ix){const C=cbSync(),x=C&&C.b[ix];if(!x||x.st!==0)return false;const A=cbP(x.a),B=cbP(x.b);if(!A||!B)return false;
  const sc=p=>effOvr(p)+Math.max(0,p.pt-p.o)*.05+(p.dt||0)*.5+gs()*1.6,w=sc(A)>=sc(B)?A:B,l=w===A?B:A;
  if(!cbSettle(x,w.i,2))return false;
  if(w.o<w.pt&&R()<.6){w.o++;w.sg=(w.sg||0)+1;x.up=1;calcUR()}
  const T0=CB_NT[grpOf(x.pos)]||CB_NT.LB,f=(s,p)=>s.replace('{W}',p.f+' '+p.l).replace('{L}',p.f+' '+p.l);
  x.nt=[f(pick(T0[0]),w),f(pick(T0[1]),l)];
  news(`Fall camp: ${esc(w.f+' '+w.l)} wins the ${x.pos} job at ${tn(S.u)}.`);return true}
// A playing-time promise calms the loser: he is promised next year's job (the usual three-a-year limit applies).
function cbProm(ix){const C=S.camp,x=C&&C.b[ix],p=x&&cbP(x.l);if(!x||!x.g||x.pr||!p||p.y>=4)return 'Nothing to promise here.';
  if(p.promN!==S.yr+1){if(promLeft()<=0)return 'You can only make three promises a year.';p.promN=S.yr+1}p.cb=null;x.pr=1;return ''}
on('newSeason',()=>{cbMake()});
on('userGameDone',()=>{const C=S.camp;if(C&&C.y===S.yr)for(const x of C.b)if(x.st===0)x.st=3});
onUpgrade(S=>{S.camp??=null});
