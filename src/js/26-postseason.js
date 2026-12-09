/* ---------- postseason: conference title games, 12-team playoff, bowls ----------
   S.ccg: title games ({cf}). S.seed: playoff teams in seed order (12; 8 in seasons started under the old format).
   S.fr: first-round games (seeds 5-12, at the higher seed). S.po: [quarterfinals, semifinals, [title game]] ({bn}: bowl site).
   S.bowl: the user's bowl; S.bowls: every other bowl ({n}: bowl name). */
const G0=(h,a,x)=>({h,a,hs:null,as:null,c:false,...x});
const seedOf=id=>(S.seed||[]).indexOf(id)+1;
function setCCG(){S.ccg=S.cfn.map((_,c)=>{const st=standings(c);return st.length>1?G0(st[0],st[1],{cf:c}):null}).filter(Boolean);
  if(S.ccg.some(hasU))news(`${tn(S.u)} are headed to the ${esc(cfN(T(S.u).cf))} championship game.`)}
/* Five highest-ranked champions get in automatically, the best of the rest fill the field, and seeds follow the ranking. */
function poField(champs){const rk=seedRk(),by=(a,b)=>rk[a]-rk[b],auto=champs.slice().sort(by).slice(0,5),n=Math.min(12,S.T.length);
  return [...auto,...S.T.map(t=>t.id).filter(id=>!auto.includes(id)).sort(by).slice(0,Math.max(0,n-auto.length))].sort(by)}
function setBowls(field){const u=S.u,rc=recs(),el=S.T.map(t=>t.id).filter(id=>!field.includes(id)&&rc[id].w>=6).sort((a,b)=>S.rk[a]-S.rk[b]);
  const n=Math.min(BOWLS.length*2,el.length&~1),sel=el.slice(0,n),out=[];if(n&&el.includes(u)&&!sel.includes(u))sel[n-1]=u;
  while(sel.length>1){const x=sel.shift();let j=sel.slice(0,4).findIndex(y=>T(y).cf!==T(x).cf);if(j<0)j=0;const y=sel.splice(j,1)[0];out.push(G0(x,y,{n:BOWLS[out.length]}))}
  S.bowl=out.find(hasU)||null;S.bowls=out.filter(g=>!hasU(g))}
function setField(){const u=S.u,ch=S.ccg.map(winner);S.cch=ch;for(const g of S.ccg)if(T(u).cf===g.cf||S.ccg.length<=4)news(`${tn(winner(g))} win the ${esc(cfN(g.cf))} title.`);
  const f=poField(ch);S.seed=f;S.fr=f.length>=12?[[7,8],[4,11],[6,9],[5,10]].map(([x,y])=>G0(f[x],f[y])):[];S.po=[[],[],[]];
  news(`Playoff field set. Top seeds: ${f.slice(0,4).map((id,i)=>'#'+(i+1)+' '+tn(id)).join(', ')}.`);
  setBowls(f);const sd=f.indexOf(u)+1;
  if(sd)news(`${tn(u)} are in the playoff as the #${sd} seed${sd<=4&&S.fr.length?' with a first-round bye':''}!`);
  else{news(`${tn(u)} miss the ${f.length}-team playoff.`);if(S.bowl)news(`${tn(u)} accept a bid to the ${S.bowl.n} against ${tn(oth(S.bowl,u))}.`)}
  if(S.fr.length)S.ph='po0';else{setQF(f.slice(4).reverse());S.ph='po1'}}
/* Quarterfinals: seeds 1,4,2,3 against the first-round winners (8/9, 5/12, 7/10, 6/11). */
function setQF(w){const f=S.seed;S.po[0]=[0,3,1,2].map((s,i)=>G0(f[s],w[i],{bn:QFB[(i+S.yr)%QFB.length]}))}
const hiSeed=(x,y)=>seedOf(x)&&seedOf(y)&&seedOf(y)<seedOf(x)?[y,x]:[x,y];
/* Called by completeRound once a round is in the books and the polls are updated. */
function advancePhase(){
  if(S.ph==='reg'){S.wk++;if(S.wk<S.sch.length)newEvent();else{S.ph='ccg';setCCG()}}
  else if(S.ph==='ccg')setField();
  else if(S.ph==='po0'){setQF(S.fr.map(winner));S.ph='po1';if(S.bowl&&S.bowl.hs!=null)news(`Bowl season: ${tn(winner(S.bowl))} win the ${S.bowl.n}.`)}
  else if(S.ph==='po1'){const w=S.po[0].map(winner),nw=(S.fr||[]).length;S.po[1]=[[0,1],[2,3]].map(([x,y],i)=>{const [h,a]=hiSeed(w[x],w[y]);return G0(h,a,nw?{bn:SFB[(i+S.yr)%SFB.length]}:{})});S.ph='po2'}
  else if(S.ph==='po2'){const w=S.po[1].map(winner),[h,a]=hiSeed(w[0],w[1]);S.po[2]=[G0(h,a)];S.ph='po3'}
  else if(S.ph==='po3')endSeason()}
/* Is the user still playing for the title (or waiting out a bye)? */
const alive=()=>seedOf(S.u)>0&&![...(S.fr||[]),...S.po.flat()].some(g=>g.hs!=null&&hasU(g)&&loser(g)===S.u);
/* What the hub says when the user has no game this round: [headline, detail]. */
function idleMsg(){if(S.ph==='reg')return['Bye week','Rest up. Recruiting hours still reset.'];
  if(S.ph==='ccg')return['Title week',`${tn(S.u)} are not in the conference title game. The playoff field and bowl bids come next.`];
  if(alive())return['First-round bye',`A top-four seed. ${tn(S.u)} go straight to the quarterfinals.`];
  return['Watch the rest','Your season is done. See who wins it all.']}
/* Where the user's postseason ended, for the season recap. */
function poExit(u){if((S.fr||[]).some(g=>hasU(g)&&g.hs!=null&&loser(g)===u))return'Lost in the playoff first round';const ix=S.po.findIndex(rd=>rd.some(g=>hasU(g)&&g.hs!=null&&loser(g)===u));return'Lost in the '+(['quarterfinal','semifinal','title game'][ix]||'playoff')}
MIG.push(s=>{if(!s.fr)s.fr=[];if(!s.bowls)s.bowls=[];if(!s.po)s.po=[[],[],[]]});
Object.assign(TEST,{poField,setBowls,alive,seedOf,advancePhase});
