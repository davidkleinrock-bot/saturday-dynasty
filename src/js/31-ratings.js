/* ---------- player ratings in the play engine ----------
   roster(g,id) (30-engine.js) gives every name on the field a rating r, so play() can settle each snap by who is
   involved: the passer against the coverage, the targeted receiver against the man covering him, the ball carrier
   and the line against the front, the line against the pass rush.
     the user's team   r = effOvr (form and wear count), the line ol and the rush pr are posVal of the units.
                       If something sets the team rating away from the roster (tests, a job change) the players
                       move with it, so T(id).off/def and the players never disagree.
     CPU teams         no roster is modelled, so ratings are drawn around the team's off/def from a hash of
                       (team, season, slot): the same team has the same pecking order all season, WR1 above WR3.
                       Old live games in saves have g.nm entries without r; rtFill adds them.
   rtPick chooses the target (better and more open receivers see more balls), rtCov the man covering him.
   RT holds the tuning. tools/engine-corr.mjs measures the result (--assert holds the targets). */
const RT={lam:.85, // each matchup is measured beyond the team gap: (player - opponent) - lam * (team off - opponent def)
  tp:.3,tr:.3, // share of the team edge (off-def) taken out of the old team-level terms on pass / run snaps
  // passes: accuracy (a catchable ball) then the catch; c is the old completion rate (PL[oc].c) split between them
  a:{ps:.80,pd:.52,pa:.67},h:{ps:.85,pd:.77,pa:.82},
  qa:{ps:.007,pd:.016,pa:.009},   // accuracy per point of QB over the coverage
  sep:.0032,                       // accuracy per point of receiver over his defender (getting open)
  hw:.0095,                        // catch per point of receiver over his defender
  dr0:.3,drs:.012,                // of the catchable balls not caught: share dropped (the rest broken up), by receiver rating
  pz:.002,                         // accuracy lost per point of pass rush over the line (pressure)
  qi:{ps:.02,pd:.034,pa:.024},i0:.9,     // interceptions: exp(-qi * (QB - coverage))
  wi:.012,                         // interceptions: exp(-wi * (receiver - defender))
  sk:.032,skq:.008,sk0:.92,                // sacks: exp(-sk * (line - rush) - skq * (QB - rush))
  yac:.07,big:.0012,               // yards after the catch and long-gain chance per point of receiver over defender
  rb:.045,ol:.04,rm:0,br0:.06,brk:.004,fum:.02,bg:.0011, // runs: per point of back / line over the front; broken tackles; fumbles; breakaways
  tw:.035};                        // target weight per point of receiver over his defender
const rtH=(a,b)=>{let n=(Math.imul(a|0,2654435761)^Math.imul((b|0)+0x9e37,40503))>>>0;n=Math.imul(n^(n>>>15),2246822519)>>>0;n=(n^(n>>>13))>>>0;return (n%10007)/10007};
const rtAvg=a=>{let s=0,n=0;for(const x of a)if(x&&x.r!=null){s+=x.r;n++}return n?s/n:60};
// CPU teams (and old saved games): fill r once per game object
function rtFill(g,id,R0){if(R0.ol!=null&&R0.QB.r!=null)return R0;const t=T(id),o=t.off,d=t.def,y=S.yr||0,h=k=>rtH(id*131+k,y*7+3);
  const set=(x,base,k,sp)=>{if(x&&x.r==null)x.r=Math.round(cl(base+(h(k)-.5)*2*sp,40,99))};
  // offsets and spread match what a real roster built by genRoster gives (starters are the best of each unit)
  set(R0.QB,o,1,4);R0.RB.forEach((x,i)=>set(x,o+(i?-8:0),2+i,4));R0.WR.forEach((x,i)=>set(x,o+[2.7,.5,-1.9][i],4+i,4));set(R0.TE,o+.5,7,5);
  R0.D.forEach((x,i)=>set(x,d+[3,.2,2.2,3.1][i],8+i,3.5));if(R0.PR)R0.PR.forEach((x,i)=>set(x,d,14+i,4));
  R0.ol??=Math.round(cl(o+(h(12)-.5)*4,40,99));R0.pr??=Math.round(cl(d+(h(13)-.5)*3,40,99));R0.cv??=Math.round(cl(d+(h(15)-.5)*3,40,99));return R0}
// the user's team: real ratings (effOvr), shifted if the team rating was set away from the roster
const rtShift=id=>{const t=T(id),ur=S.ur||{};return{o:ur.off!=null?t.off-ur.off:0,d:ur.def!=null?t.def-ur.def:0}};
const rtR=(p,sh)=>Math.round(cl((p?effOvr(p):45)+sh,30,99));
function rtUnits(R0,sh){R0.ol=Math.round(posVal('OL')+sh.o);R0.pr=Math.round((posVal('DL')*DW.DL+posVal('LB')*DW.LB)/(DW.DL+DW.LB)+sh.d);R0.cv=Math.round((posVal('CB')*DW.CB+posVal('S')*DW.S)/(DW.CB+DW.S)+sh.d);return R0}
// who covers each target: CB1 on WR1, CB2 on WR2, the safety on WR3 and the tight end, a linebacker on the back
const RT_COV=[0,1,2,2,3],RT_W={ps:[28,22,15,18,17],pd:[40,30,18,8,4],pa:[30,24,16,18,12]};
// pick the target: the play's slot weights, leaning to better receivers and to the ones who beat their man
// weights are cached on the offence's roster object (not enumerable, so never saved) while it faces the same defence
function rtPick(ro,rd,oc,G){let C=ro._pw;if(!C||C.rd!==rd){C={rd};Object.defineProperty(ro,'_pw',{value:C,writable:true,configurable:true})}
  const D=rd.D,P=[ro.WR[0],ro.WR[1],ro.WR[2],ro.TE,ro.RB[0]];let W=C[oc];
  if(!W){const w=RT_W[oc]||RT_W.ps;W=C[oc]=[];let s=0;for(let i=0;i<5;i++){s+=w[i]*Math.exp(RT.tw*(P[i].r-D[RT_COV[i]].r));W.push(s)}}
  const tg=G&&G.tg;if(tg&&tg.p>0&&R()<tg.p)return{x:P[tg.i],c:D[RT_COV[tg.i]]}; // gameplan target lean (97e-gameplan.js)
  const x=R()*W[4];let k=4;for(let i=0;i<4;i++)if(x<W[i]){k=i;break}
  if(tg&&tg.p<0&&k===tg.i&&R()<-tg.p){const wi=i=>W[i]-(i?W[i-1]:0);let y=R()*(W[4]-wi(k));for(let i=0;i<5;i++){if(i===k)continue;y-=wi(i);if(y<0){k=i;break}}}
  return{x:P[k],c:D[RT_COV[k]]}}
// The matchup line on the user's offensive play cards: who carries the play, against whom (94-gameday-ui.js)
function rtCard(g,k){try{const P=PL[k];if(!P||!S||g.pos!==S.u)return '';const ro=roster(g,S.u),rd=roster(g,oth(g,S.u));let t,e;
    if(P.t==='r'){t=`RB ${ro.RB[0].r} · OL ${ro.ol} v ${rd.pr}`;e=(ro.RB[0].r-rd.pr)+(ro.ol-rd.pr)}
    else{let i=0;if(k==='ps'){let b=-99;[0,1,2,3].forEach(j=>{const x=[ro.WR[0],ro.WR[1],ro.WR[2],ro.TE][j],c=rd.D[RT_COV[j]];if(x.r-c.r>b){b=x.r-c.r;i=j}})}
      const x=[ro.WR[0],ro.WR[1],ro.WR[2],ro.TE][i],c=rd.D[RT_COV[i]];t=`QB ${ro.QB.r} · ${i<3?'WR':'TE'} ${x.r} v ${c.r}`;e=(x.r-c.r)+(ro.QB.r-rd.cv)*(k==='pd'?1.5:.5)}
    return `<span class="rtmx" style="color:var(--${e>=0?'win':'loss'})">${t}</span>`}catch(err){return ''}}
if(typeof document!=='undefined'&&document.head&&document.createElement){const st=document.createElement('style');st.textContent='.rtmx{display:block;margin-top:4px;font:700 12px/1.1 var(--d);letter-spacing:.03em;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}';document.head.appendChild(st)}
