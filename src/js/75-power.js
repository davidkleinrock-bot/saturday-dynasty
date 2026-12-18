/* ---------- power and politics at the school (Part B) ----------
   The people who run the school, each with a favor meter (0-100, 50 = neutral) and an agenda:
     ad   the athletic director (15-program.js: his goals, his type t.adt, job security)
     pres the university president      brd the board of trustees      bst the booster council (and two big boosters)
     fac  the faculty senate
   Political capital (pc, 0-100) grows with winning, titles, goals met and tenure. You spend it on requests (once each a
   season). The people also make demands of you, at most one at a time and rarely; each has a default, applied when it
   lapses (two rounds in season, or at kickoff of the next season), so nothing ever blocks a week.
   Standing: at the season-end review (adReview, wrapped), the president's and the board's favor move job security, and
   so do the coordinators you hired yourself (a good year +1 each, a bad one -1). Power (polPow, 0-100) grows with
   tenure, titles and reputation; an established winner can push the AD out or take on the AD's duties himself.
   Booster council favor scales booster gifts (polBstMul: 50 = no change, +-20% at the ends).
   State: S.pol {pc,f:{ad,pres,brd,bst,fac},big:[{n,w,f}],dem,dl,req:{y,u:[]},capX,sch:{y,n},ptl:{y,n},mqw,mq,
          adn:{u,n,y},adc,ox,st:{y,w},ls,log:[{y,tx}]}. Created only by the onUpgrade below.
   Public API: POL_P, POL_REQ, POL_DEM, polPow(), polAsk(k), polOdds(k), polDem(k), polPick(i), polFavor(k,d,why),
               polOust(), polTakeAD(), polGiveAD(), polBig(), polStudy(), polPortal(), polBstMul(). */
const POL_P={
  ad:{n:'Athletic director',ag:'Wins, his goals met, and a marquee game now and then.'},
  pres:{n:'University president',ag:'Academic standards and a program with no scandals.'},
  brd:{n:'Board of trustees',ag:'Results and a clean program. Losing streaks get its attention.'},
  bst:{n:'Booster council',ag:'Wins over the rival, titles, and a say in who you hire.'},
  fac:{n:'Faculty senate',ag:'Players in class and on track to graduate.'}};
const POL_W={riv:'beat the rival',conf:'win the conference',hire:'have a say in your hires',stad:'see a bigger stadium',po:'make the playoff'};
const polOn=()=>!!(S&&S.pol&&S.coach&&S.T);
const polF=k=>(S.pol&&S.pol.f&&S.pol.f[k])??50;
const polName=k=>{const u=S.u;if(k==='ad')return adName(u);if(k==='pres')return FN[(u*17+9)%FN.length]+' '+LN[(u*23+14)%LN.length];
  if(k==='brd')return LN[(u*29+3)%LN.length]+', board chair';if(k==='bst')return LN[(u*31+8)%LN.length]+', council chair';return LN[(u*37+21)%LN.length]+', senate chair'};
function polLog(tx){const P=S.pol;P.log.unshift({y:S.yr,tx:String(tx)});if(P.log.length>24)P.log.length=24}
function polFavor(k,d,why){if(!polOn()||!d)return;const P=S.pol;if(k==='pc'){P.pc=cl(Math.round(P.pc+d),0,100)}else if(P.f[k]!=null)P.f[k]=cl(Math.round(P.f[k]+d),0,100);if(why)polLog(why)}
const polBig=()=>{const B=(S.pol&&S.pol.big)||[];return B.find(b=>b.w==='hire')||B[0]||{n:'a booster',w:'hire',f:50}};
// Power: tenure, titles, reputation and the capital you hold.
function polPow(){const c=S.coach||{},P=S.pol||{};return cl(Math.round((c.ten||0)*5+(c.nt||0)*10+(c.cc||0)*4+Math.max(0,(c.rep||0)-50)*.4+(P.pc||0)*.2+((c.sec??50)-50)*.1),0,100)}
const polBstMul=()=>polOn()?cl(1+(polF('bst')-50)/250,.8,1.2):1;
const polStudy=()=>polOn()&&S.pol.st&&S.pol.st.y===S.yr&&S.ph==='reg'&&S.wk<S.pol.st.w?.94:1;
const polPortal=()=>polOn()&&S.pol.ptl&&S.pol.ptl.y===S.yr?S.pol.ptl.n:0;
const polSpots=()=>polOn()&&S.pol.sch&&S.pol.sch.y===S.yr?S.pol.sch.n:0;
/* ----- requests ----- */
const POL_REQ=[
  {k:'bud',n:'Bigger budget',w:'ad',c:20,h:()=>`A one-time grant of ${Math.round(((S.bud&&S.bud.al)||schoolBudget(S.u))*.15)} for the program fund.`,
    go:()=>{const n=Math.round(((S.bud&&S.bud.al)||schoolBudget(S.u))*.15);fundAdd(n,'Request: budget grant','pol');return `The AD finds ${n} for the program fund.`}},
  {k:'cap',n:'Payroll cap raise',w:'ad',c:20,h:()=>'+10 on the staff payroll cap, for good.',go:()=>{S.pol.capX=(S.pol.capX||0)+10;return 'The staff payroll cap goes up 10.'}},
  {k:'fac',n:'Facilities project',w:'brd',c:30,ok:()=>facRoom(),h:()=>'The school pays for one facility level.',go:()=>{const f=facGift('a board project');return f?`The board funds ${f.n.toLowerCase()} level ${facLv(f.k)}.`:''}},
  {k:'stad',n:'Stadium expansion vote',w:'brd',c:35,ok:()=>facLv('st')<FAC_MAX&&polF('brd')>=40,why:()=>facLv('st')>=FAC_MAX?'The stadium is already at its top level.':'The board will not take a vote below 40 favor.',
    h:()=>'The board votes on one stadium level: more seats, a louder crowd, a bigger home edge.',go:()=>{S.bst.lv.st=facLv('st')+1;facSync();news(`The board votes to expand the stadium at ${tn(S.u)}.`);return `Stadium expansion approved: level ${facLv('st')}.`}},
  {k:'ext',n:'Contract extension and raise',w:'pres',c:25,h:()=>'+12 job security and +4 reputation.',go:()=>{const c=S.coach;c.sec=cl(c.sec+12,0,100);c.rep=cl((c.rep||0)+4,0,100);return 'The president signs off on a new deal: +12 job security.'}},
  {k:'schl',n:'More scholarships',w:'pres',c:20,h:()=>'Two more roster spots for this recruiting class.',go:()=>{S.pol.sch={y:S.yr,n:2};return 'Two more scholarships for this class.'}},
  {k:'ptl',n:'Portal room',w:'ad',c:15,ok:()=>portalCapBase()>0&&portalCapBase()<99,why:()=>portalCapBase()>=99?'The league has no portal cap.':'The portal is off in this league.',
    h:()=>'Two more incoming transfers allowed this cycle.',go:()=>{S.pol.ptl={y:S.yr,n:2};return 'Two more transfers allowed this cycle.'}},
  {k:'sch',n:'Schedule control',w:'ad',c:15,h:()=>'You set the non-conference slate: no marquee-game demands for two seasons.',go:()=>{S.pol.mqw=S.yr+2;return 'The AD leaves the non-conference schedule to you.'}}];
const portalCapBase=()=>{const v=setting('portal');return v==null?99:+v};
const polReq=k=>POL_REQ.find(r=>r.k===k);
const polUsed=k=>{const R0=S.pol.req;return R0&&R0.y===S.yr&&R0.u.includes(k)};
function polOdds(k){const r=polReq(k);if(!r)return 0;if(r.w==='ad'&&S.pol.adc)return 1;return cl(.4+(polF(r.w)-50)/80+polPow()/250,.1,.95)}
function polAsk(k){if(!polOn()||S.live)return {err:'Not now.'};const r=polReq(k),P=S.pol;if(!r)return {err:'No such request.'};
  if(polUsed(k))return {err:'You already asked this season.'};if(r.ok&&!r.ok())return {err:r.why?r.why():'That is not possible right now.'};if(P.pc<r.c)return {err:`You need ${r.c} political capital.`};
  tbSeed(61+P.log.length);const yes=tR()<polOdds(k);if(!P.req||P.req.y!==S.yr)P.req={y:S.yr,u:[]};P.req.u.push(k);
  if(yes){P.pc-=r.c;const tx=r.go()||'Done.';polFavor(r.w,-2);polLog(`${r.n}: yes. ${tx}`);return {ok:1,tx}}
  P.pc-=Math.ceil(r.c/2);polFavor(r.w,-3);const tx=`${POL_P[r.w].n} says no to "${r.n}". Half the capital is gone.`;polLog(tx);return {ok:0,tx}}
/* ----- demands ----- */
const POL_DEM={
  bhire:{w:'bst',mk:()=>{const b=polBig(),ch=tPick(STC.filter(c=>!c.fo&&tbP(c.k)));if(!ch)return null;const p=tbMake(ch.k,'boost');p.bk=b.n;
      return{tx:`${b.n}, one of your biggest boosters, wants his guy ${p.n} (grade ${p.g}) hired as your ${ch.n.toLowerCase()}. He will cover the buyout.`,o:['Hire him','Thank him and say no'],df:1,p,ch:ch.k}},
    go:(d,i)=>{const b=polBig();if(i===0){const st=S.staff,cur=st.tr[d.ch];tbHrs(()=>{st.tr[d.ch]={...d.p,h:1,y0:S.yr}});delete st.tr[d.ch].ch;
        tbLog(`Hired ${d.p.n} as ${stc(d.ch).n.toLowerCase()} for ${b.n}${cur?', replacing '+cur.n:''}`);polFavor('bst',12);polFavor('pc',4);b.f=cl(b.f+15,0,100);return `${d.p.n} joins the staff. The boosters are delighted.`}
      polFavor('bst',-6);b.f=cl(b.f-12,0,100);return `${b.n} is not happy, but the staff stays yours.`}},
  aca:{w:'pres',mk:()=>({tx:'The president wants your players in study hall. Practice time drops for three weeks.',o:['Agree','Push back'],df:0}),
    go:(d,i)=>{if(i===0){S.pol.st={y:S.yr,w:(S.ph==='reg'?S.wk:0)+3};polFavor('pres',8);polFavor('fac',10);return 'Study hall it is: practice XP down 6% for three weeks. The president and faculty are pleased.'}
      polFavor('pres',-8);polFavor('fac',-12);polFavor('pc',-3);return 'You pushed back. The president and the faculty will remember.'}},
  brd:{w:'brd',mk:()=>({tx:'The board wants answers after the losing. A trustee asks what you will change.',o:['Promise changes (10 capital)','Stand firm'],df:S.pol.pc>=10?0:1}),
    go:(d,i)=>{if(i===0&&S.pol.pc>=10){polFavor('pc',-10);polFavor('brd',8);return 'The board takes you at your word. For now.'}polFavor('brd',-8);S.coach.sec=cl(S.coach.sec-3,0,100);return 'You stood firm. The board is unhappy: -3 job security.'}},
  mq:{w:'ad',mk:()=>({tx:'The AD wants a marquee non-conference game next season. A big TV payout comes with it.',o:['Agree (+25 to the fund)','Decline'],df:0}),
    go:(d,i)=>{if(i===0){fundAdd(25,'Marquee game TV payout','pol');polFavor('ad',8);const x=polMarquee();return x?`Done: you play ${tn(x)} next season. +25 to the program fund.`:'The AD takes the TV money and will look for a date. +25 to the program fund.'}
      polFavor('ad',-8);return 'You declined. The AD wanted that game.'}},
  scan:{w:'brd',mk:()=>{const L=S.ros.filter(p=>!p.inj&&p.y>=2);const p=tPick(L.length?L:S.ros);return{tx:`${p.p} ${esc(p.f+' '+p.l)} was cited after an off-campus incident.`,o:['Suspend him for a game','Handle it quietly'],df:0,pid:p.i}},
    go:(d,i)=>{const p=S.ros.find(x=>x.i===d.pid);if(i===0){if(p&&S.ph==='reg'&&typeof suspend==='function'){try{suspend(p.i)}catch(e){}}polFavor('brd',4);polFavor('pres',4);return p?`${esc(p.f+' '+p.l)} sits a game. The board and the president approve.`:'Handled by the book.'}
      tbSeed(71);if(tR()<.5){polFavor('brd',-12);polFavor('pres',-10);S.coach.sec=cl(S.coach.sec-4,0,100);return 'It leaked. The board and the president are angry: -4 job security.'}return 'It stayed quiet. This time.'}}};
function polDem(k){const D=POL_DEM[k],P=S.pol;if(!D||P.dem)return null;tbSeed(67+(S.wk|0));const d=D.mk();if(!d)return null;P.dem={k,w:D.w,y:S.yr,ph:S.ph==='off'?'off':'reg',left:2,...d};P.dl={y:S.yr,wk:S.ph==='off'?99:S.wk};return P.dem}
function polPick(i,auto){const P=S.pol,d=P&&P.dem;if(!d)return '';const D=POL_DEM[d.k];i=cl(i|0,0,d.o.length-1);P.dem=null;const tx=D.go(d,i);polLog(`${auto?'(No answer: '+d.o[i].toLowerCase()+') ':''}${tx}`);if(auto)news(`${POL_P[d.w].n}: ${tx}`);return tx}
// a marquee game on next season's calendar: replace the weakest non-conference opponent with a strong one, if the schedule allows
function polMarquee(){try{if(S.ph!=='off'||typeof sbOffOk!=='function'||!sbOffOk())return null;const W=sbEnsure();if(!W)return null;const U=S.u;
    const mine=[];W.forEach((wk,w)=>{const g=sbOf(W,w,U);if(g&&sbEditable(g))mine.push({w,o:oth(g,U)})});if(!mine.length)return null;mine.sort((a,b)=>T(a.o).pr-T(b.o).pr);
    const top=S.T.filter(t=>t.id!==U&&!sameCf(t.id,U)&&!sbMeets(W,U,t.id)).sort((a,b)=>b.pr-a.pr).slice(0,8);
    for(const t of top){const r=schPlace(W,{wS:mine[0].w,wT:mine[0].w,x:t.id,uh:true},0);if(r&&!r.err&&sbApply(r)){S.pol.mq=S.yr+1;return t.id}}}catch(e){}return null}
/* ----- power moves ----- */
const polOustOk=()=>polPow()>=70&&S.coach.sec>=60&&polF('brd')>=50&&!S.pol.adc&&S.pol.pc>=40&&!(S.pol.ox&&S.yr-S.pol.ox<3);
function polOust(){if(!polOn()||S.live||!polOustOk())return 'You do not have the standing for that yet.';const P=S.pol,old=adName(S.u);tbSeed(73);
  P.pc-=40;P.ox=S.yr;P.adn={u:S.u,n:tPick(FN)+' '+tPick(LN),y:S.yr};T(S.u).adt=0;P.f.ad=65;polFavor('brd',-5);
  const tx=`You pushed athletic director ${old} out. ${P.adn.n} takes over, and he is a patient man.`;polLog(tx);news(`${tn(S.u)} part ways with athletic director ${esc(old)}. ${esc(P.adn.n)} is the new AD.`);return ''}
const polTakeOk=()=>polPow()>=85&&S.coach.sec>=70&&!S.pol.adc&&S.pol.pc>=50;
function polTakeAD(){if(!polOn()||S.live||!polTakeOk())return 'You do not have the standing for that yet.';const P=S.pol,old=adName(S.u);
  P.pc-=50;P.adc={u:S.u,t:T(S.u).adt??1,y:S.yr};T(S.u).adt=0;P.f.ad=100;polLog(`You took on the athletic director's duties. ${old} steps aside. You answer to the board now.`);
  news(`${esc(S.coach.n)} takes on the athletic director's job at ${tn(S.u)} as well.`);return ''}
function polGiveAD(){const P=S.pol;if(!P||!P.adc)return 'You are not the AD.';T(S.u).adt=P.adc.t??1;P.adc=0;P.f.ad=60;tbSeed(79);P.adn={u:S.u,n:tPick(FN)+' '+tPick(LN),y:S.yr};polLog(`You handed the AD's job to ${P.adn.n}.`);return ''}
/* ----- hooks ----- */
// The AD's name, when you pushed him out or took the job yourself
function adNow(id){const P=S&&S.pol;if(P&&P.adc&&P.adc.u===id)return S.coach.n+' (you)';if(P&&P.adn&&P.adn.u===id)return P.adn.n;return adName0(id)}
on('userGameDone',(gm,g,won)=>{if(!polOn())return;const P=S.pol,op=oth(gm,S.u),rk=(S.rk[op]||99)<=25;
  if(won){P.ls=0;polFavor('pc',2+(rk?1:0)+(gm.rv?2:0));polFavor('ad',1);polFavor('brd',1);polFavor('bst',2+(gm.rv?2:0));for(const b of P.big)if(gm.rv&&b.w==='riv')b.f=cl(b.f+10,0,100)}
  else{P.ls=(P.ls||0)+1;polFavor('ad',-1);polFavor('brd',P.ls>=2?-2:-1);polFavor('bst',-2-(gm.rv?2:0));for(const b of P.big)if(gm.rv&&b.w==='riv')b.f=cl(b.f-12,0,100)}});
on('roundDone',()=>{if(!polOn()||S.ph==='off')return;const P=S.pol,d=P.dem;
  if(d&&d.ph==='reg'){d.left--;if(d.left<=0)polPick(d.df,1);return}
  if(d||S.ph!=='reg'||S.wk<2||S.wk>12)return;const last=P.dl&&P.dl.y===S.yr?P.dl.wk:-9;if(S.wk-last<3)return;tbSeed(83+S.wk);
  if((P.ls||0)>=2&&!(P.dl&&P.dl.y===S.yr&&P.dl.b)&&tR()<.6){polDem('brd');P.dl.b=1;return}
  if(tR()<.09){const L=['bhire','aca','scan'];polDem(tPick(L))}});
on('endSeason',o=>{if(!polOn())return;const P=S.pol,c=S.coach;
  if(P.dem&&P.dem.ph==='reg')polPick(P.dem.df,1);
  let g=3;if(o.cc)g+=10;if(o.champ===S.u)g+=20;for(const r of (o.ad&&o.ad.res)||[])if(r.met)g+=3;polFavor('pc',g);
  for(const r of (o.ad&&o.ad.res)||[])polFavor('ad',r.met?3:r.f?-4:0);if(o.cc)polFavor('brd',5);if(o.champ===S.u){for(const k in P.f)polFavor(k,8)}
  const aca=gradeNum(S.u,'aca');polFavor('fac',Math.round((aca-62)/8));P.f.pres=cl(Math.round(P.f.pres*.7+(P.f.brd+P.f.fac)/2*.3),0,100);
  // the big boosters judge their wants
  const inPO=(S.seed||[]).includes(S.u);for(const b of P.big){const met=b.w==='riv'?(c.rw>(b.rw??c.rw-1)):b.w==='conf'?!!o.cc:b.w==='po'?inPO:b.w==='stad'?facLv('st')>(b.st??0):b.w==='hire'?Object.values(S.staff.tr||{}).some(p=>p&&p.src==='boost'):false;
    b.rw=c.rw;b.st=facLv('st');if(met){b.f=cl(b.f+10,0,100);fundAdd(15,`Boosters: ${b.n} is pleased`,'boost')}else b.f=cl(b.f-6,0,100)}
  for(const k in P.f)P.f[k]=cl(Math.round(50+(P.f[k]-50)*.85),0,100); // memories fade
  tbSeed(89);if(!P.dem&&tR()<.4){const can=['aca'];if(!(P.mqw>=S.yr+1)&&typeof sbOffOk==='function'&&sbOffOk())can.push('mq','mq');polDem(tPick(can))}});
on('newSeason',()=>{if(!polOn())return;const P=S.pol;if(P.dem&&P.dem.ph==='off')polPick(P.dem.df,1);P.ls=0});
// Season-end review: the president and the board weigh in, and so do the coordinators you picked yourself.
const adReviewP=adReview;
adReview=function(dw,cc,champ,clsRank){const r=adReviewP(dw,cc,champ,clsRank);if(!polOn()||!r)return r;const c=S.coach,A=ADT[adtOf(S.u)]||ADT[1],P=S.pol;
  let x=Math.round((polF('pres')-50)/12+(polF('brd')-50)/12);const st=S.staff||{},good=dw>=0;let h=0;for(const sd of['oc','dc'])if(st[sd]&&st[sd].h)h+=good?1:-1;x+=h;
  if(P.adc&&polF('brd')>=30)x=Math.max(x,A.thr+1-c.sec); // as your own AD, only the board can end it
  if(x){c.sec=cl(c.sec+x,0,100);r.d+=x;r.a=c.sec;r.pol=x;r.res=r.res||[]}
  r.fired=!!setting('fire')&&(c.ten||0)>=2&&c.sec<A.thr;return r};
// more scholarships: two more roster spots for the class
const openSpotsP=openSpots;
openSpots=function(){return openSpotsP()+polSpots()};
function polInit(s){const u=s.u,c=s.coach,h=x=>rtH(u*41+7,x);
  const big=[0,1].map(i=>({n:FN[(u*19+i*7+2)%FN.length]+' '+LN[(u*23+i*11+6)%LN.length],w:['riv','conf','hire','stad','po'][Math.floor(h(i+1)*5)],f:55}));if(big[0].w===big[1].w)big[1].w=big[0].w==='hire'?'riv':'hire';
  return{pc:cl(20+Math.min(40,(c.ten||0)*5+(c.nt||0)*5),0,100),f:{ad:cl(Math.round(50+((c.sec??60)-60)/2),20,80),pres:55,brd:cl(50+Math.min(20,(c.nt||0)*5+(c.cc||0)*2),0,100),bst:50,fac:50},
    big,dem:null,dl:null,req:null,capX:0,sch:null,ptl:null,mqw:0,mq:0,adn:null,adc:0,ox:0,st:null,ls:0,log:[]}}
onUpgrade(s=>{if(!s.coach)return;if(!s.pol)s.pol=polInit(s);const P=s.pol;P.f??={ad:50,pres:50,brd:50,bst:50,fac:50};for(const k in POL_P)P.f[k]??=50;P.big??=[];P.log??=[];P.pc??=20;P.capX??=0});
on('jobChange',()=>{if(!S.pol)return;const pc=S.pol.pc;S.pol=polInit(S);S.pol.pc=Math.round(pc*.5);S.pol.f.ad=50;polLog('A new school, new people to win over.')});
