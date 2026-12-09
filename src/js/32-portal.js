/* ---------- transfer portal ----------
   Opens at Early Signing Day and runs through the postseason until National Signing Day.
   Transfers are prospects with p.tr=1: a current class year p.y (joins next season as p.ty), the school he left p.fr,
   a short list (3 schools, 5 for four- and five-stars) that may or may not include you, and higher NIL expectations.
   A few of your own unhappy backups can enter too (p.fr===S.u, p.rid = roster id): win them back or lose them. */
function openPortal(){if(!S.rcx||S.rcx.po)return;S.rcx.po=1;const n=Math.round(S.T.length*.8),cpu=S.T.filter(t=>t.id!==S.u);let mine=0;
  const mk=(st,pos,o,y,fr,x)=>{const N=st>=4?5:3,p=newProspect({st,p:pos,o,rg:trg(fr),tr:1,n:0,x:{tr:1,y,ty:y+1,fr,stg:1,sc:1,t5:0,t3:S.rcx.n+1+ri(0,1),...x}});
    p.est=cl(p.o+ri(-4,4),40,99);const want=30+st*13,me=Math.exp(-Math.abs(T(S.u).pr-want)/11)*(trg(S.u)===p.rg?1.8:1)*R();
    const c=S.T.filter(t=>t.id!==fr&&dbOk(p,t.id)).map(t=>({id:t.id,w:t.id===S.u?me:Math.exp(-Math.abs(t.pr-want)/11)*(trg(t.id)===p.rg?1.8:1)*R()})).sort((a,b)=>b.w-a.w).slice(0,N);
    for(const x of c)if(x.id!==S.u)p.ci[x.id]=+rf(0,th(p)*.25).toFixed(1);
    if(fr!==S.u&&!c.some(x=>x.id===S.u))p.lo=1;return p};
  for(let i=0;i<n;i++){const x=R(),st=x<.06?5:x<.22?4:x<.55?3:x<.85?2:1,pos=pick(POS.filter(q=>q!=='K'&&q!=='P'));mk(st,pos,Math.round([0,55,61,67,73,79][st]+rf(0,6)),ri(1,3),pick(cpu).id)}
  /* your own unhappy backups: young, good enough to play, stuck behind a starter */
  const cand=shuf(S.ros.filter(x=>x.y<=3&&x.o>=60&&!starters(x.p).some(s=>s.i===x.i))).slice(0,ri(0,3));
  for(const x of cand){const p=mk(x.st||cl(Math.round((x.o-44)/8),1,5),x.p,x.o,x.y,S.u,{rid:x.i,f:x.f,l:x.l,pt:x.pt,dv:x.dv??1,sc:3});p.ui=+(th(p)*.4).toFixed(1);if(board().length<RBOARD)p.b=1;mine++}
  summ('in',`The transfer portal is open: ${n+mine} players.${mine?` ${mine} of yours entered it.`:''}`);if(mine)news(`${mine} ${tn(S.u)} player${mine>1?'s':''} entered the transfer portal.`)}
const portalOpen=()=>!!(S.rcx&&S.rcx.po&&!S.rcx.nsd&&S.ph!=='off');
Object.assign(TEST,{openPortal,portalOpen});
