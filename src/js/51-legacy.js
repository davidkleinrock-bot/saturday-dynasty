/* ---------- legacy recruits (gameday-legacy) ----------
   Former stars come back around. About 18 seasons after a star leaves (an award winner, an All-League or
   All-Conference pick, a record holder or a pro), his son can turn up in the recruiting pool with the same last name,
   a family-ties tag and a pull toward his father's school. Younger brothers and nephews can come much sooner (from a
   couple of seasons before the star leaves to six after), so long saves and short ones both see them.
   Most come from your own program; now and then a famous name from another school has a son or brother too.
   Alumni are read from the awards history (S.aw.h, 55-awards.js), your record book (S.rec) and the players who leave
   your roster (endSeason deps), so an old save already has its stars on the list.
   State: S.lgc {al:[{k,n,f,l,p,t,y,why,ln,u}] alumni (best 160 kept), sn:{k:1} sons used, rl:{k:1} relatives used, last:year}
          prospect p.lgc {rel,n,t,y,why,ln}; a signed player keeps it as p.lgc.
   Public API: lgcAdd(a), lgcBackfill(), lgcSpawn(force), lgcTag(p), lgcLine(p), LGC_PULL. */
const LGC_PULL=1.25,LGC_SON=[17,22],LGC_REL=[-2,6];
const lgcName=n=>{const a=String(n||'').trim().split(/\s+/);return{f:a[0]||'',l:a.slice(1).join(' ')||a[0]||''}};
const lgcWhyN={award:'award winner',al:'All-League pick',ac:'All-Conference pick',pro:'left early for the pros',rec:'school record holder',star:'star'};
function lgcAdd(a){if(!S||!S.lgc||!a||!a.n||a.t==null||!S.T[a.t])return null;const k=a.n+'|'+a.t,L=S.lgc.al,o=L.find(x=>x.k===k);
  const rank={award:5,pro:4,al:3,rec:2,ac:1,star:0};
  if(o){if((rank[a.why]||0)>(rank[o.why]||0)){o.why=a.why;if(a.ln)o.ln=a.ln}if(a.y>o.y)o.y=a.y;if(a.hon)o.hon=[...new Set([...(o.hon||[]),...a.hon])].slice(0,4);return o}
  const nm=lgcName(a.n),x={k,n:a.n,f:nm.f,l:nm.l,p:a.p||'',t:a.t,y:a.y,why:a.why||'star',ln:a.ln||'',u:a.t===S.u?1:0,hon:a.hon||[]};L.push(x);
  if(L.length>160){L.sort((p,q)=>(q.u-p.u)||((rank[q.why]||0)-(rank[p.why]||0))||(q.y-p.y));L.length=160}return x}
// awards history: winners, All-League, the user's All-Conference team
function lgcBackfill(){if(!S.aw||!S.aw.h)return;for(const h of S.aw.h){const lv=s=>h.y+Math.max(0,4-(s.y||4));
  for(const a of h.aw||[]){const s=a.w;if(s)lgcAdd({n:s.n,p:s.p,t:s.t,y:lv(s),why:'award',ln:`${awardName(a.k)} ${h.y}`,hon:[awardName(a.k)+' '+h.y]})}
  for(const s of h.al||[])lgcAdd({n:s.n,p:s.p,t:s.t,y:lv(s),why:'al',ln:`All-League ${h.y}${s.ln?' · '+s.ln:''}`,hon:['All-League '+h.y]});
  for(const s of (h.ac&&h.ac.l)||[])if(s.t===S.u||s.u)lgcAdd({n:s.n,p:s.p,t:s.t,y:lv(s),why:'ac',ln:`All-Conference ${h.y}${s.ln?' · '+s.ln:''}`,hon:['All-Conference '+h.y]})}
  const R0=(S.rec&&S.rec[S.u])||{},RK={py:'passing yards',pt:'passing TDs',ry:'rushing yards',cy:'receiving yards',sk:'sacks'};
  for(const k in RK){const r=R0[k];if(r&&r.n&&/\s/.test(r.n))lgcAdd({n:r.n,t:S.u,y:r.y,why:'rec',ln:`School record: ${r.v.toLocaleString()} ${RK[k]} in ${r.y}`})}}
function lgcRel(rel,a){return rel==='son'?'son':rel==='brother'?'younger brother':'nephew'}
function lgcSpawn(force){if(!S||!S.lgc||!S.pool||S.ph==='off')return [];const out=[],yr=S.yr,L=S.lgc.al,used=S.lgc;used.last??=yr;
  const sons=L.filter(a=>!used.sn[a.k]&&yr-a.y>=LGC_SON[0]&&yr-a.y<=LGC_SON[1]),rels=L.filter(a=>!used.rl[a.k]&&yr-a.y>=LGC_REL[0]&&yr-a.y<=LGC_REL[1]);
  for(const a of shuf(sons)){if(out.length>=2)break;if(R()<(a.u?.55:.12))out.push(['son',a])}
  let nr=0;for(const a of shuf(rels)){if(nr>=2)break;if(R()<(a.u?.3:.05)){out.push([R()<.6?'brother':'nephew',a]);nr++}}
  if(!out.length&&(force||yr-(used.last||yr)>=2)){const mine=[...sons,...rels].filter(a=>a.u);const a=mine.length?pick(mine):null;if(a)out.push([sons.includes(a)?'son':'brother',a])}
  const made=[];for(const [rel,a] of out){const x=R(),st=rel==='son'?(x<.3?5:x<.75?4:3):(x<.15?5:x<.5?4:3),ps=[];for(const p of POS)for(let i=0;i<PW[p];i++)ps.push(p);
    const pos=a.p&&PW[a.p]&&R()<.6?a.p:pick(ps),rg=treg(T(a.t)),p=mkProspect(st,pos,rg);p.l=a.l;if(rel==='son'&&R()<.3){p.f=a.f;p.l=a.l+' Jr.'}
    p.lgc={rel,n:a.n,t:a.t,y:a.y,why:a.why,ln:a.ln};
    if(a.t===S.u)p.ui+=th(p)*.22;else p.ci[a.t]=Math.max(p.ci[a.t]||0,18)+th(p)*.2;
    S.pool.push(p);made.push(p);(rel==='son'?used.sn:used.rl)[a.k]=1;used.last=yr;
    news(`Family ties: ${st}★ ${pos} ${esc(p.f+' '+p.l)}, ${lgcRel(rel)} of former ${tn(a.t)} ${a.p?esc(a.p)+' ':''}${esc(a.n)}${a.ln?' ('+esc(a.ln)+')':''}, is on the recruiting trail.`)}
  if(made.length)S.pool.sort((a,b)=>b.st-a.st||b.est-a.est);return made}
// tags and lines for the recruiting views (91-recruit-views.js)
function lgcTag(p,cls){return p&&p.lgc?`<i class="mk lgc ${cls||''}">Family ties</i>`:''}
function lgcLine(p){if(!p||!p.lgc)return '';const g=p.lgc,mine=g.t===S.u;
  return `<div class="lgc-l"><b>${ico('legacy',16)} Family ties</b><span>${esc(g.rel==='son'?'Son':g.rel==='brother'?'Younger brother':'Nephew')} of ${esc(g.n)}, ${g.why==='pro'?'who left '+tn(g.t)+' early for the pros':'a former '+tn(g.t)+' '+esc(lgcWhyN[g.why]||'star')}${g.ln?' ('+esc(g.ln)+')':''}${g.y?', gone since '+g.y:''}.</span><span>${mine?`He grew up on ${tn(g.t)}: your pitches land ${Math.round((LGC_PULL-1)*100)}% harder.`:`${tn(g.t)} start with a head start on him.`}</span></div>`}
const rMultF=rMult;
rMult=function(p){const m=rMultF(p);return p&&p.lgc&&S&&p.lgc.t===S.u?m*LGC_PULL:m};
/* ----- hooks ----- */
let lgcPre=null;
on('preEndSeason',()=>{try{lgcPre={};for(const p of S.ros||[])if(p.y>=3)lgcPre[p.f+' '+p.l]=p}catch(e){lgcPre=null}});
on('endSeason',o=>{if(!S.lgc)return;try{lgcBackfill();
  for(const d of o.deps||[]){if(!/Graduated|pros/.test(d.why||''))continue;const p=lgcPre&&lgcPre[d.n],hon=(p&&p.hon||[]).map(h=>h.t+' '+h.y),c=p?{...(p.c||{})}:{};if(p)for(const k in p.s||{})c[k]=(c[k]||0)+p.s[k];
    const pro=/pros/.test(d.why);if(!(pro||hon.length||d.o>=84))continue;
    const st=c.py>=3000?`${c.py.toLocaleString()} career passing yards`:c.ry>=1500?`${c.ry.toLocaleString()} career rushing yards`:c.cy>=1500?`${c.cy.toLocaleString()} career receiving yards`:c.sk>=12?`${c.sk} career sacks`:'';
    lgcAdd({n:d.n,p:d.p,t:S.u,y:S.yr,why:pro?'pro':hon.some(h=>/All-League/.test(h))?'al':hon.length?'ac':'star',ln:[hon[0],st].filter(Boolean).join(' · ')||`${d.o} overall`,hon})}
  for(const p of S.ros)if(p.rid&&!p.lgc){const q=S.pool.find(x=>x.i===p.rid);if(q&&q.lgc)p.lgc=q.lgc}}catch(e){}lgcPre=null});
on('newSeason',()=>{if(S.lgc)lgcSpawn()});
onUpgrade(s=>{s.lgc??={al:[],sn:{},rl:{},last:null};const G=s.lgc;G.al??=[];G.sn??={};G.rl??={};if(!G.bf){G.bf=1;if(s.aw&&s.aw.h)try{lgcBackfill()}catch(e){}}});
if(typeof document!=='undefined'&&document.head&&document.createElement){const st=document.createElement('style');st.textContent=`
.mk.lgc{background:rgba(255,214,90,.18);color:#ffd65a;border-color:rgba(255,214,90,.5)}
.lgc-l{display:flex;flex-direction:column;gap:4px;margin:10px 0;padding:10px 12px;border-radius:12px;background:rgba(255,214,90,.1);border:1px solid rgba(255,214,90,.4);font-size:14px}
.lgc-l b{display:flex;align-items:center;gap:6px;font:800 15px/1 var(--d);text-transform:uppercase;color:#ffd65a}`;document.head.appendChild(st)}
