/* ---------- recruiting: actions ----------
   Pure functions (return an error/toast string, or '' on success) so tests can drive them; ACT wrappers save and render. */
const rP=id=>S.pool.find(p=>p.i==id);
const canTalk=p=>p&&!p.lo&&p.stg<5&&S.ph!=='off'&&!(p.cm!=null&&p.cm!==S.u&&p.stg>=4);
function rcAdd(p){if(!p||p.b)return '';if(board().length>=RBOARD)return `Your board is full (${RBOARD}). Remove someone first.`;if(p.lo)return 'He has locked you out.';p.b=1;return ''}
function rcRemove(p){if(!p||!p.b)return '';if(p.ac){S.hrs+=planH(p);p.hw=Math.max(0,p.hw-planH(p))}if(p.ov){S.hrs+=visCost(p);p.ov=0}p.ac=p.pc=p.pp=0;p.b=0;return ''}
function spend(p,h){if(S.hrs<h)return 'Not enough hours left this week.';if((p.hw|0)+h>RCAP)return `Max ${RCAP} hours a week on one player.`;S.hrs-=h;p.hw=(p.hw|0)+h;return ''}
function rcScout(p){if(!p||p.sc>=3)return '';const e=spend(p,10);if(e)return e;p.sc++;return ''}
function rcOffer(p){if(!canTalk(p)||p.of)return '';if(offersOut()>=maxOffers())return 'No scholarship offers left. Pull one or land a commit first.';const e=spend(p,5);if(e)return e;p.of=1;p.ui+=8*rMult(p);return ''}
/* Weekly plan: contact type c (0..3) and pitch type s (0..2). Hours are reserved now and every following week. */
function rcPlan(p,c,s){if(!canTalk(p))return 'He is not talking to you.';if(!p.b&&(c||s)){const e=rcAdd(p);if(e)return e}if(s&&p.stg<1)return 'You can pitch once you make his Top 5.';
  const old=p.ac?planH(p):0,nw=CON[c].h+(s?PIT[s].h:0),d=nw-old;
  if(d>0&&S.hrs<d)return 'Not enough hours left this week.';if((p.hw|0)-old+nw>RCAP)return `Max ${RCAP} hours a week on one player.`;
  S.hrs-=d;p.hw=Math.max(0,(p.hw|0)+d);p.pc=c;p.pp=s;p.ac=nw?1:0;return ''}
function rcVisit(p){if(!p)return '';if(p.ov){S.hrs+=visCost(p);p.hw=Math.max(0,p.hw-visCost(p));p.ov=0;return ''}
  if(!canTalk(p))return 'He is not talking to you.';if(p.v)return 'He already took his official visit.';if(p.stg<1||!p.of)return 'Make his Top 5 and offer before inviting him.';
  if(!visitOpen())return 'Visits happen at home games and bye weeks.';if(visitsBooked()>=4)return 'Four visits a week at most.';const e=spend(p,visCost(p));if(e)return e;p.ov=1;return ''}
function rcNil(p,r){if(!p)return '';const old=nilAmt(p),nw=Math.round((p.nx||0)*r);if(nw-old>nilLeft())return 'Not enough NIL budget left.';p.nr=r;return ''}
/* re-render keeping the prospect sheet's scroll position and without replaying its slide-in */
function rcRender(msg){let y=0;if(typeof document!=='undefined'&&document.querySelector){const s=document.querySelector('.psheet');if(s)y=s.scrollTop}UI.rqa=0;save();render();
  if(y&&typeof document!=='undefined'){const s=document.querySelector('.psheet');if(s)s.scrollTop=y}if(msg)toast(msg)}
const rcDo=(f,ok)=>v=>{const [id,a]=String(v).split(':'),p=rP(id);const e=f(p,a);rcRender(e||ok||'')};
ACT.rq=v=>{UI.rq=v===''||v==null||UI.rq==v?null:+v;UI.rqa=1;render()};
ACT.rb=rcDo(p=>rcAdd(p),'Added to your board');
ACT.rx=rcDo(p=>rcRemove(p),'Removed from your board');
ACT.rsc=v=>{const p=rP(v),e=rcScout(p);rcRender(e||(p.sc===3?'Fully scouted.':p.sc===2&&p.dv!==1?(p.dv===2?'Scouting report: he is a gem!':'Scouting report: bust risk.'):'Scouting report updated.'))};
ACT.ro=rcDo(p=>rcOffer(p),'Scholarship offered');
ACT.rcn=rcDo((p,a)=>rcPlan(p,+a,p?p.pp|0:0));
ACT.rpp=rcDo((p,a)=>rcPlan(p,p?p.pc|0:0,+a));
ACT.rpk=v=>{const [id,k]=String(v).split(':'),p=rP(id);if(p&&RMOT[k])p.pk=k;rcRender('')};
ACT.rv=rcDo(p=>rcVisit(p));
ACT.rnl=rcDo((p,a)=>rcNil(p,+a));
ACT.rr=v=>{UI.rr=+v;render()};
ACT.rbf=v=>{UI.rbf=v;render()};
Object.assign(TEST,{rcAdd,rcRemove,rcScout,rcOffer,rcPlan,rcVisit,rcNil,rP});
