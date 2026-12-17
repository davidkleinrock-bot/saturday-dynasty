/* ---------- transfer portal window (offseason step, before signing day) ----------
   Builds on what is already there: 35-roster.js decides who leaves the user's roster at season's end (riskOf),
   50-recruiting.js adds the incoming transfers to the pool (genPortal: p.tp, class year p.y) and signs them like any
   prospect. This file adds the window itself:
     out   the user's players who entered: who and why, one chance to talk one back, then they land at CPU schools
     in    a quick board: up to PT_TG targets, PT_PIT pitches a round for PT_RDS rounds. A pitch that matches what he
           wants (p.mo[0..1], always from PT_WANT for transfers) moves his interest (p.ui, the recruiting number) a
           lot. CPU schools work the same players each round (the weekly recruiting step, transfers only).
           A transfer who picks you signs at once and joins the roster with his class year (addSignee). Scholarship
           room, position limits and the league's portal cap are the recruiting rules (stageStep's room()).
   Anyone still undecided when the window closes stays in the pool for the normal offseason recruiting weeks.
   League balance: CPU rosters are not modelled, so a transfer nudges ratings instead: the school he joins may gain a
   point on his side of the ball and the school he left (p.fr) may lose one, with the same odds. Net zero across the
   league; it runs for every signed transfer (ptlBal), also when the window is skipped.
   State: S.ptl {y,u,out:[{p,why,v,st,tm}],talk,rd,tg:[ids],pit:{id:key},used,done,in:[..],log:[..]}
     out.st 0 in the portal, 1 talked back, 2 talk failed (tf stays set), 3 landed at tm, 4 found no school. */
const PT_RDS=3,PT_TG=5,PT_PIT=3,PT_WANT=['pt','win','home','pro'],PT_PN={pt:'Playing time',win:'Contender',home:'Close to home',pro:'Development'};
const ptl=()=>S&&S.ptl&&S.ptl.y===S.yr&&S.ptl.u===S.u&&S.ph==='off'?S.ptl:null;
const ptlSide=pos=>OW[pos]?'off':DW[pos]?'def':null;
const ptlNudge=(id,side,d)=>{const t=S.T[id];if(t&&side)t[side]=cl(t[side]+d,45,96)};
const ptlOdds=st=>cl(.3+.2*((st||2)-2),.2,.9);
function ptlBal(p){if(p.bal||p.cm==null)return;p.bal=1;const side=ptlSide(p.p),d=ptlOdds(p.st);
  if(p.cm!==S.u&&R()<d)ptlNudge(p.cm,side,1);
  if(p.fr!=null&&p.fr!==S.u&&p.fr!==p.cm&&R()<d)ptlNudge(p.fr,side,-1)}
function ptlWants(){const w={pt:45,win:25,home:20,pro:10},a=[];while(a.length<2){let tot=0;for(const k in w)tot+=w[k];let x=R()*tot;for(const k in w){x-=w[k];if(x<=0){a.push(k);delete w[k];break}}}return a}
// transfers get a school they are leaving and two plain wants
function ptlDress(){for(const p of S.pool){if(!p.tp||p.fr!==undefined)continue;const c=pickCands(p.st,p.rg,3)[0];p.fr=c?c.id:null;
    const w=ptlWants();p.mo=w.concat((p.mo||[]).filter(k=>!w.includes(k))).slice(0,3)}}
function ptlOpen(){const out=[];for(const p of S._trp||[]){if(p.y>=4)continue;p.o=cl(Math.round(p.o+Math.max(0,p.pt-p.o)*.23+.75),38,p.pt);p.y++;out.push({p,why:p.trw||'Wants a fresh start',v:p.trv||20,st:0,tm:null})}
  delete S._trp;ptlDress();
  S.ptl={y:S.yr,u:S.u,out,talk:0,rd:0,tg:[],pit:{},used:0,done:0,in:[],log:[]}}
on('endSeason',()=>{ptlOpen()});
onUpgrade(S=>{S.ptl??=null;if(S._trp&&S.ph!=='off')delete S._trp});

/* ----- your players in the portal ----- */
const ptlRoom=()=>S.ros.length-walkOns()<ROSTER_MAX||S.ros.some(x=>x.wo);
const ptlTalkOdds=e=>cl(Math.round(70-e.v*1.2),20,65);
function ptlTalk(ix){const P=ptl(),e=P&&P.out[ix];if(!e||e.st!==0)return {err:'He has already made up his mind.'};if(P.talk)return {err:'You only get one of these talks a year.'};
  if(!ptlRoom())return {err:'No scholarship is open for him.'};P.talk=1;
  if(R()*100>=ptlTalkOdds(e)){e.st=2;e.tf=1;return {ok:0}}
  const p=e.p;e.st=1;p.tro=0;delete p.trw;delete p.trv;if(S.ros.length>=ROSTER_MAX){const ix=S.ros.findIndex(x=>x.wo);if(ix>=0)S.ros.splice(ix,1)}
  S.ros.push(ensureP(p));const o=S.off;if(o&&o.deps){const n=p.f+' '+p.l,i=o.deps.findIndex(d=>d.n===n&&d.p===p.p&&/portal/.test(d.why));if(i>=0)o.deps.splice(i,1)}
  calcUR();news(`${p.p} ${esc(p.f+' '+p.l)} pulls his name out of the portal and stays at ${tn(S.u)}.`);return {ok:1}}
function ptlLand(e){const p=e.p;if(p.o<56&&R()<.5){e.st=4;return}
  const L=S.T.filter(t=>t.id!==S.u).map(t=>({t,k:Math.abs(ovr(t.id)-(p.o+4))+rf(0,6)})).sort((a,b)=>a.k-b.k),t=L[0].t;e.st=3;e.tm=t.id;
  if(R()<cl((p.o-ovr(t.id)+12)/20,.1,.9))ptlNudge(t.id,ptlSide(p.p),1);
  if(p.o>=72)news(`Portal: ${p.p} ${esc(p.f+' '+p.l)} leaves ${tn(S.u)} for ${tn(t.id)}.`)}
function ptlLandSome(all){const P=S.ptl;if(!P||P.u!==S.u)return;for(const e of P.out)if((e.st===0||e.st===2)&&(all||R()<.5))ptlLand(e)}

/* ----- the board ----- */
const ptlPool=()=>S.pool.filter(p=>p.tp&&p.cm==null&&!p.sn&&!p.lo);
const ptlTg=()=>{const P=ptl();return P?P.tg.map(id=>S.pool.find(p=>p.i===id)).filter(Boolean):[]};
const ptlCanSign=()=>portalCap()>0&&portalIn()<portalCap()&&spotsLeft()>0;
function ptlAdd(id){const P=ptl(),p=S.pool.find(x=>x.i===+id);if(!P||P.done||!p||!p.tp)return 'The window is closed.';if(P.tg.includes(p.i))return '';
  if(p.cm!=null||p.sn)return 'He has already picked a school.';if(p.lo)return 'He has cut his list without you.';
  if(!portalCap())return 'The transfer portal is off in this league.';if(portalIn()>=portalCap())return 'You have reached the transfer portal cap.';
  if(spotsLeft()<=0)return 'No scholarship is open. Release a player first.';if(posFull(p))return `You are full at ${p.p}.`;
  if(P.tg.length>=PT_TG)return `You can chase ${PT_TG} transfers at a time. Drop one first.`;
  if(!p.b){const e=boardAdd(p);if(e)return e}p.of=1;P.tg.push(p.i);return ''}
function ptlDrop(id){const P=ptl();if(!P)return;P.tg=P.tg.filter(i=>i!==+id);delete P.pit[+id]}
const ptlHit=(p,k)=>p.mo[0]===k?2:p.mo[1]===k?1:0;
function ptlGain(p,k){const h=ptlHit(p,k);return th(p)*[.14,.36,.42][h]*cl(.45+(gN(S.u,k,p)-40)/50,.35,1.4)*(dbOK(p)?1:.4)*(1+cbon('recruitPitch'))*rdiff().u}
function ptlPitch(id,k){const P=ptl(),p=S.pool.find(x=>x.i===+id);if(!P||P.done||!p||!P.tg.includes(p.i)||!PT_PN[k])return 'The window is closed.';
  if(P.pit[p.i])return 'You already pitched him this round.';if(P.used>=PT_PIT)return `Only ${PT_PIT} pitches a round. Advance to the next round.`;
  const g=ptlGain(p,k);p.ui=Math.max(0,p.ui+g);P.pit[p.i]=k;P.used++;return ''}
function ptlSign(p){const P=S.ptl;p.sn=1;p.sg=4;p.sd=2;dropPlan(p);p.vw=0;if(!p.en)addSignee(p);ptlBal(p);
  P.in.push({i:p.i,n:p.f+' '+p.l,p:p.p,o:p.o,y:p.y,st:p.st,fr:p.fr??null});P.tg=P.tg.filter(i=>i!==p.i);calcUR()}
// One round: CPU schools push, players cut lists and commit, your signings join, your leavers find homes.
function ptlRound(){const P=ptl();if(!P||P.done)return false;const u=S.u,cnt={},log=[];for(const p of S.pool)if(p.cm!=null)cnt[p.cm]=(cnt[p.cm]||0)+1;
  for(const p of S.pool){if(!p.tp||p.sn)continue;const was=p.cm;
    for(const id in p.ci){const tt=S.T[+id];if(!tt||+id===u){delete p.ci[id];continue}p.ci[id]+=rf(4,10.5)*rdiff().c*slMul('riv')*(1+.22*Math.max(0,p.st-3))*p.pc*fitMul(fitOf(+id,p))*(p.cm!=null&&p.cm!==+id?.5:1)}
    stageStep(p,cnt);
    if(p.cm===u){ptlSign(p);log.push({k:'in',tx:`${p.p} ${p.f} ${p.l} signs with you.`})}
    else if(p.cm!=null&&was==null){p.sn=1;p.sg=4;p.sd=2;dropPlan(p);ptlBal(p);const mine=P.tg.includes(p.i);P.tg=P.tg.filter(i=>i!==p.i);if(p.b){p.b=0;p.fav=0}
      if(mine)log.push({k:'x',tx:`${p.p} ${p.f} ${p.l} picks ${T(p.cm).n}.`});else if(p.st>=4)log.push({k:'n',tx:`${p.st}-star ${p.p} ${p.f} ${p.l} transfers to ${T(p.cm).n}.`})}
    else if(p.lo&&P.tg.includes(p.i)){P.tg=P.tg.filter(i=>i!==p.i);log.push({k:'x',tx:`${p.p} ${p.f} ${p.l} cut his list without you.`})}}
  S.rw.sum=(S.rw.sum||[]).concat(S.rw.pend||[]);S.rw.pend=[];
  P.rd++;P.used=0;P.pit={};ptlLandSome(P.rd>=PT_RDS);for(const e of P.out)if(e.st===3&&!e.lg){e.lg=1;log.push({k:'o',tx:`${e.p.p} ${e.p.f} ${e.p.l} lands at ${T(e.tm).n}.`})}
  P.log=log;if(P.rd>=PT_RDS){P.done=1;news(`The transfer portal window closes. ${tn(u)} add ${P.in.length} transfer${P.in.length===1?'':'s'} and lose ${P.out.filter(e=>e.st!==1).length}.`)}
  return true}
// signing day settles every transfer still open; a skipped window resolves here too
on('signingDone',()=>{for(const p of S.pool)if(p.tp&&p.cm!=null)ptlBal(p);const P=S.ptl;if(P&&!P.fin){P.fin=1;ptlLandSome(true);P.done=1}});
