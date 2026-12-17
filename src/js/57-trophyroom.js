/* ---------- trophy room data (gameday-legacy) ----------
   Shelves of everything the program has won, built from the history every save already has, so an old save shows
   its past wins at once: S.hist (titles, conference titles, bowls, title-game runs), the rivalry series (S.rv / S.rvh),
   the awards history (S.aw.h: the user's award winners and All-League picks) and the record book (S.rec).
   From now on each season also leaves a story: S.tro {year:{nt|cc|bowl:{n,op,us,them,ot}, star:{n,p,ln}}}, written
   just before the season closes (preEndSeason), so the trophy's card can show the score and the star.
   Public API: troShelves() -> [{k,n,h,items:[{id,kind,t,y,sub,tier,story:[[label,text]]}]}], troItem(id), troCount(). */
const TRO_SH=[['nat','National titles','The big one'],['conf','Conference titles','Champions of the league'],['bowl','Bowls & playoff runs','Postseason hardware'],['riv','Rivalry trophies','Won on rivalry week'],['ind','Individual awards','Your players, the league\'s best'],['rec','Records','School marks set on your watch']];
function troGameStory(o){if(!o)return null;return `${o.us>o.them?'Won':'Lost'} ${o.us}-${o.them} vs ${tn(o.op)}${o.ot?' (OT)':''}`}
function troStar(y){const s=S.tro&&S.tro[y]&&S.tro[y].star;if(s)return `${s.p} ${s.n}${s.ln?' · '+s.ln:''}`;
  const h=S.aw&&S.aw.h&&S.aw.h.find(x=>x.y===y);if(!h)return '';const a=(h.aw||[]).find(x=>x.w&&x.w.u);if(a)return `${a.w.p} ${a.w.n} · ${awardName(a.k)}${a.w.ln?' · '+a.w.ln:''}`;
  const al=(h.al||[]).find(x=>x.u);return al?`${al.p} ${al.n} · All-League${al.ln?' · '+al.ln:''}`:''}
function troSeason(h){const L=[['Season',`${h.y} · ${esc(h.n)}`],['Record',`${h.w}-${h.l}${(h.rk||99)<=25?' · finished #'+h.rk:''}`]];const st=troStar(h.y);if(st)L.push(['Star',esc(st)]);return L}
function troShelves(){if(!S)return [];const u=S.u,sh={};for(const [k] of TRO_SH)sh[k]=[];const X=S.tro||{};
  for(const h of S.hist||[]){const x=X[h.y]||{};
    if(h.post==='National champions')sh.nat.push({id:'nat'+h.y,kind:'nat',t:'National champions',y:h.y,sub:esc(h.n),tier:3,story:[...troSeason(h),...(x.nt?[['Title game',esc(troGameStory(x.nt))]]:[])]});
    if(h.cc)sh.conf.push({id:'cc'+h.y,kind:'conf',t:x.cc&&x.cc.n?esc(x.cc.n)+' champions':'Conference champions',y:h.y,sub:esc(h.n),tier:2,story:[...troSeason(h),...(x.cc?[['Title game',esc(troGameStory(x.cc))]]:[])]});
    if(/^Won the /.test(h.post||'')){const bn=h.post.slice(8);sh.bowl.push({id:'bw'+h.y,kind:'bowl',t:esc(bn)+' champions',y:h.y,sub:esc(h.n),tier:1,story:[...troSeason(h),...(x.bowl?[['Bowl',esc(troGameStory(x.bowl))]]:[])]})}
    if(h.post==='Lost in the title game')sh.bowl.push({id:'ru'+h.y,kind:'plaque',t:'Title game',y:h.y,sub:'Runner-up',tier:0,story:[...troSeason(h),...(x.nt?[['Title game',esc(troGameStory(x.nt))]]:[])]});
    else if(/Lost in the semifinal/.test(h.post||''))sh.bowl.push({id:'sf'+h.y,kind:'plaque',t:'Final four',y:h.y,sub:'Semifinal',tier:0,story:troSeason(h)})}
  try{const t=T(u);if(t.riv!=null&&S.T[t.riv]){const i=rwInfo(u,t.riv);if(i){const won=i.log.filter(m=>m.w===u),yrs=won.map(m=>m.y);
    if(won.length||i.hold===u){const last=i.last;sh.riv.push({id:'rv'+t.riv,kind:'riv',t:esc(i.tr),y:i.hold===u?'Held':'',sub:i.hold===u?'In your case now':`Won ${won.length}x`,tier:i.hold===u?2:1,
      story:[['Rival',tn(t.riv)],['All-time series',`${i.me}-${i.them}`],['Your wins',yrs.length?yrs.join(', '):'None yet on your watch'],...(last?[['Last meeting',`${last.y}: ${esc(T(last.w).ab)} ${last.ws}-${last.ls}`]]:[]),['Holder',i.hold!=null?tn(i.hold)+(i.sn>1?` · ${i.sn} straight`:''):'Nobody yet']]})}}}}catch(e){}
  for(const h of (S.aw&&S.aw.h)||[]){for(const a of h.aw||[])if(a.w&&a.w.u)sh.ind.push({id:'aw'+h.y+a.k,kind:'ind',t:esc(awardName(a.k)),y:h.y,sub:esc(a.w.n),tier:a.k==='top'?3:2,story:[['Winner',`${esc(a.w.p)} ${esc(a.w.n)}`],['Season',String(h.y)],...(a.w.ln?[['Line',esc(a.w.ln)]]:[]),['Award',esc((AWD.find(x=>x.k===a.k)||{h:''}).h)]]});
    const al=(h.al||[]).filter(x=>x.u);if(al.length)sh.ind.push({id:'al'+h.y,kind:'plaque',t:'All-League',y:h.y,sub:al.length+' pick'+(al.length>1?'s':''),tier:1,story:[['Season',String(h.y)],...al.slice(0,6).map(x=>[esc(x.p),esc(x.n)+(x.ln?' · '+esc(x.ln):'')])]})}
  const R0=(S.rec&&S.rec[u])||{},RK={py:'Passing yards',pt:'Passing TDs',ry:'Rushing yards',cy:'Receiving yards',sk:'Sacks',w:'Wins'};
  for(const k in RK){const r=R0[k];if(r&&r.v>0)sh.rec.push({id:'rc'+k,kind:'rec',t:RK[k],y:r.y,sub:esc(r.n),tier:1,story:[['Record',`${r.v.toLocaleString()} ${RK[k].toLowerCase()}`],['Set by',esc(r.n)],['Season',String(r.y)]]})}
  return TRO_SH.map(([k,n,h])=>({k,n,h,items:sh[k].sort((a,b)=>(+b.y||9999)-(+a.y||9999))}))}
function troItem(id){for(const s of troShelves())for(const x of s.items)if(x.id===id)return x;return null}
const troCount=()=>troShelves().reduce((a,s)=>a+s.items.length,0);
on('preEndSeason',()=>{try{const u=S.u,X=S.tro||(S.tro={}),x=X[S.yr]={},g2=g=>g&&g.hs!=null?{op:oth(g,u),us:g.h===u?g.hs:g.as,them:g.h===u?g.as:g.hs,ot:g.ot?1:0}:null;
  const fin=S.po.filter(r=>r.length).pop();if(fin&&fin[0]&&hasU(fin[0]))x.nt=g2(fin[0]);
  const cg=(S.ccg||[]).find(hasU);if(cg){x.cc=g2(cg);if(x.cc)x.cc.n=cfn(cg.cf)}
  const b=uBowl();if(b){x.bowl=g2(b);if(x.bowl)x.bowl.n=b.n||''}
  let best=null,bv=0;for(const p of S.ros||[]){const s=p.s||{},v=(s.py||0)/25+(s.ry||0)/10+(s.cy||0)/10+(s.sk||0)*8+(s.di||0)*10+((s.pt||0)+(s.rt||0)+(s.ct||0))*6;if(v>bv){bv=v;best=p}}
  if(best)x.star={n:best.f+' '+best.l,p:best.p,ln:typeof sline==='function'?sline(best):''};
  const ys=Object.keys(X).map(Number).sort((a,b)=>b-a);for(const y of ys.slice(40))delete X[y]}catch(e){}});
onUpgrade(s=>{s.tro??={}});
