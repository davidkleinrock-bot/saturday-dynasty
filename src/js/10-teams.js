/* ---------- teams & players ---------- */
const T=id=>S.T[id];
const tn=id=>esc(T(id).n), tm=tn; // schools have no mascots: tm() kept as an alias of tn()
const ovr=id=>Math.round((T(id).off+T(id).def)/2);
const pstar=pr=>cl(Math.round((pr-46)/9),1,5);
const grade=v=>v>=92?'A+':v>=86?'A':v>=81?'B+':v>=76?'B':v>=71?'C+':v>=66?'C':'D';
const stars=n=>'★'.repeat(n)+'<span style="opacity:.25">'+'★'.repeat(5-n)+'</span>';
function lum(h){const n=parseInt(h.slice(1),16),r=(n>>16)/255,g=(n>>8&255)/255,b=(n&255)/255;const f=c=>c<=.03928?c/12.92:((c+.055)/1.055)**2.4;return .2126*f(r)+.7152*f(g)+.0722*f(b)}
const txtOn=h=>{try{return lum(h)>.38?'#0b130f':'#ffffff'}catch(e){return '#fff'}};
// Shield lettering that always fits: size by the estimated width of the letters (wide W/M, narrow I), then pin the
// drawn width with textLength so a fallback font cannot spill over the shield's edge.
function abFit(ab){ab=String(ab||'');let w=0;for(const c of ab)w+=/[WM]/i.test(c)?.8:/[I1.' ]/i.test(c)?.32:/[A-Z0-9]/.test(c)?.56:.5;const fs=Math.max(10,Math.min(ab.length>3?17:21,35/Math.max(.1,w)));
  return `y="${(34.5+fs*.36).toFixed(1)}" font-size="${fs.toFixed(1)}" textLength="${Math.min(36,w*fs).toFixed(1)}" lengthAdjust="spacingAndGlyphs"`}
function badge(id,sz){const t=T(id),fg=txtOn(t.c1),ab=esc(t.ab);return `<svg class="badge" width="${sz}" height="${Math.round(sz*1.15)}" viewBox="0 0 60 69" aria-hidden="true"><path d="M30 2 56 10v24c0 17-11 27-26 33C15 61 4 51 4 34V10Z" fill="${esc(t.c1)}" stroke="${esc(t.c2)}" stroke-width="4"/><path d="M30 8 50 14v20c0 13-8 21-20 26" fill="none" stroke="#fff" stroke-opacity=".14" stroke-width="3"/><text x="30" ${abFit(t.ab)} text-anchor="middle" font-family="Saira Condensed,Arial Narrow,sans-serif" font-weight="800" fill="${fg}">${ab}</text></svg>`}
function newPlayer(p,o,y){o=cl(Math.round(o),38,96);const x=R();return{i:++S.pid,f:pick(FN),l:pick(LN),p,y,o,pt:cl(o+ri(2,20),o,99),st:cl(Math.round((o-44)/8),1,5),dv:x<.15?0:x<.85?1:2,s:{},c:{}}}
function genRoster(t){const r=[];for(const p of POS)for(let i=0;i<NEED[p];i++){const base=OW[p]?t.off:DW[p]?t.def:Math.max(60,t.off-4);const st=i<START[p];r.push(newPlayer(p,base+(st?rf(-5,5):rf(-17,-6)),ri(1,4)))}return r}
// depth() and posVal() live in 35-roster.js: effective ratings, injured / week-off players skipped
function starters(p){return depth(p).slice(0,START[p])}
const avgO=a=>a.length?a.reduce((s,x)=>s+x.o,0)/a.length:40;
function calcUR(){let off=0,def=0;for(const p in OW)off+=OW[p]*posVal(p);for(const p in DW)def+=DW[p]*posVal(p);S.ur={off:Math.round(off),def:Math.round(def),k:posVal('K'),p:posVal('P')};T(S.u).off=S.ur.off;T(S.u).def=S.ur.def}
const tK=id=>id===S.u?S.ur.k:72;


/* ---------- league structure ----------
   Each team carries t.sk (its row in TD0), t.cf (conference index into CONF), t.rg (recruiting region into REG).
   S.lgv>=2: the real league (2026 realignment): conference = TD0[sk][7], rivals from RIVALS (one each, some have none).
   Older saves (no S.lgv) keep their 6 invented conferences of 12 (cf = floor(sk/12), rival row sk^1, TROPHY[sk>>1])
   until their next season rollover, when realignLeague() adds the new schools and moves everyone. */
const CSZ=12;
const allCfs=()=>[...new Set(S.T.map(t=>t.cf))].sort((a,b)=>a-b);
// conferences that crown a champion (independents are not a conference)
const confs=()=>{const n={};for(const t of S.T)n[t.cf]=(n[t.cf]||0)+1;return Object.keys(n).map(Number).filter(c=>c!==CF_IND&&n[c]>1).sort((a,b)=>a-b)};
const cfn=c=>CONF[c]||'Conference', cfs=c=>CFS[c]||cfn(c).split(' ')[0];
const isInd=id=>T(id).cf===CF_IND;
const sameCf=(a,b)=>T(a).cf===T(b).cf&&T(a).cf!==CF_IND;   // a conference game (two independents meeting is not one)
const tdCf=sk=>TD0[sk]&&TD0[sk][7]!=null?TD0[sk][7]:CF_IND;
function schoolTeam(sk,id){const d=TD0[sk];return{id,sk,n:d[0],m:'',ab:d[2],c1:d[3],c2:d[4],cf:tdCf(sk),rg:d[6],pr:d[5],fac:cl(Math.round((d[5]-50)/9)+ri(-1,1),1,5),aca:ri(1,5),riv:null,tr:null,off:cl(Math.round(d[5]*.75+18)+ri(-3,3),50,95),def:cl(Math.round(d[5]*.75+18)+ri(-3,3),50,95)}}
// TD0 rows a brand-new dynasty uses (the original league's FCS schools only live on in older saves)
const newLeagueRows=()=>TD0.map((d,sk)=>sk).filter(sk=>!TD_OLD.has(sk));
const RIVN=(()=>{const m={};for(const [a,b,tr] of RIVALS){m[a]={o:b,tr};m[b]={o:a,tr}}return m})();
function setRivals(){const by={},byN={};for(const t of S.T){by[t.sk]=t;if(t.sk!=null&&TD0[t.sk])byN[TD0[t.sk][0]]=t}
  if(!(S.lgv>=2)){for(const t of S.T){const o=by[t.sk^1];if(o){t.riv=o.id;t.tr=TROPHY[t.sk>>1]}}return}
  for(const t of S.T){t.riv=null;t.tr=null}
  for(const t of S.T){const d=t.sk!=null&&TD0[t.sk],r=d&&RIVN[d[0]],o=r&&byN[r.o];if(o&&o!==t){t.riv=o.id;t.tr=r.tr}}}
/* The 2026 realignment (from newSeason, between seasons only): every school of the real league that is missing joins
   with a new id, every school moves to its real conference, rivals follow the real pairings. Ids, ratings, prestige,
   history and running rivalry series are untouched. Also grows a 40-team v1 league. */
function realignLeague(){const used=new Set(S.T.map(t=>t.sk)),n0=S.T.length;
  for(const sk of newLeagueRows())if(!used.has(sk))S.T.push(schoolTeam(sk,S.T.length));
  for(const t of S.T){if(t.sk!=null&&TD0[t.sk]){t.cf=tdCf(t.sk);t.rg??=TD0[t.sk][6]}else t.cf=CF_IND}
  for(const g of allGames())if(g.hs!=null)g.rvr=1;   // last season's games were not rivalry games for pairs that are rivals only from now on
  S.lgv=2;setRivals();
  // new rivalries get their back story ending the year before the season just played (which they did not play)
  if(S.rv&&typeof rvSeed==='function')for(const t of S.T)if(t.riv!=null&&t.id<t.riv&&!S.rv[rvKey(t.id,t.riv)])S.rv[rvKey(t.id,t.riv)]=rvSeed(t.id,t.riv,S.yr-1);
  upgradeSave(S);const u=T(S.u);
  news(`Realignment: the league ${S.T.length>n0?'grows to '+S.T.length+' schools and ':''}moves to the real conferences. ${esc(u.n)} play in the ${esc(cfn(u.cf))}${u.riv!=null?`, with ${esc(T(u.riv).n)} as the rivalry game`:''}.`)}
const expandLeague=realignLeague;
/* v1 default school names and mascots (original/index.v1.html TD0), used only to upgrade old saves */
const V1N=[["Kingsbridge","Knights"],["Harbor City","Gulls"],["Marlow State","Marauders"],["Wexford","Wolves"],["Pinecrest Tech","Engineers"],["Bayport","Pelicans"],["Ashford","Foxes"],["Grayson State","Bison"],["Saltmarsh","Herons"],["Cedar Ridge","Rams"],["Prairie State","Stampede"],["Ironwood","Miners"],["Fort Lyle","Cavalry"],["Ridgeway","Rangers"],["Maple Falls","Lumberjacks"],["Blue River","Otters"],["Clearwater Tech","Comets"],["Redfield","Raptors"],["Hollow Creek","Hornets"],["Granite Bluff","Goats"],["Magnolia State","Monarchs"],["Palmetto Bay","Sharks"],["Delta Valley","Gators"],["Live Oak","Lions"],["Tidewater","Titans"],["Cypress Point","Cougars"],["Bayou Tech","Bayhawks"],["Copper Springs","Coyotes"],["Crescent Bay","Crusaders"],["Sable Coast","Stingrays"],["Canyon State","Condors"],["Summit Valley","Eagles"],["Sierra Tech","Sentinels"],["Timberline","Bears"],["Mesa Grande","Mustangs"],["Silver Peak","Scorpions"],["High Desert","Hawks"],["Westport","Sea Lions"],["Redrock","Rattlers"],["Golden Plains","Pronghorns"]];
const V1CF=[0,2,1,5]; // v1 conference -> v2 conference (Coastal->Seaboard, Heartland->Heartland, Southern Pines->Magnolia, Frontier->Redwood)
// v1 team i -> TD0 row: v1 rival pairs (best first) map onto the five strongest rival pairs of the matching v2 conference.
function v1Map(){const out=[],VP=[[0,3],[1,2],[4,7],[5,6],[8,9]];
  for(let c=0;c<4;c++){const base=V1CF[c]*CSZ,prs=[0,1,2,3,4,5].map(k=>[base+2*k,base+2*k+1].sort((a,b)=>TD0[b][5]-TD0[a][5])).sort((a,b)=>TD0[b[0]][5]-TD0[a[0]][5]);
    VP.forEach(([x,y],k)=>{out[c*10+x]=prs[k][0];out[c*10+y]=prs[k][1]})}return out}
onUpgrade(S=>{
  S.bowls??=[];S.cp??={};S.pcp??={};S.cr??={};S.pcr??={};
  if(!S.lg&&S.T.length===40&&S.T[0].sk==null){ // v1 league: rename to place-name schools, drop mascots, keep ids/ratings/history
    const map=v1Map(),rep=new Map(),up=new Map(),add=(a,b)=>{if(a&&a!==b&&!rep.has(a))rep.set(a,b)};
    S.T.forEach((t,i)=>{const sk=map[i],d=TD0[sk],v=V1N[i]||['',''],custom=t.n!==v[0],nn=custom?t.n:d[0];
      for(const m of new Set([t.m,v[1]]))if(m){add(t.n+' '+m,nn);add(esc(t.n)+' '+esc(m),esc(nn));up.set(m.toUpperCase(),nn.toUpperCase())}
      if(!custom){add(t.n,nn);t.n=d[0];t.ab=d[2];t.c1=d[3];t.c2=d[4]}
      t.m='';t.sk=sk;t.cf=V1CF[t.cf]??t.cf;t.rg=d[6]});
    for(const g of S.ccg||[])if(g.cf!=null)g.cf=V1CF[g.cf]??g.cf;
    const keys=[...rep.keys()].sort((a,b)=>b.length-a.length).map(k=>k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));
    const rx=keys.length?new RegExp(keys.join('|'),'g'):null,fix=s=>rx&&typeof s==='string'?s.replace(rx,m=>rep.get(m)):s;
    S.news=(S.news||[]).map(fix);
    for(const c of S.champs||[])if(S.T[c.id])c.n=S.T[c.id].n;
    for(const h of S.hist||[])h.n=fix(h.n);
    for(const id in S.rec||{})for(const k in S.rec[id]){const r=S.rec[id][k];if(r&&r.n)r.n=fix(r.n)}
    if(S.live){S.live.lab=fix(S.live.lab);for(const l of S.live.log||[]){l.tx=fix(l.tx);for(const [m,n] of up)l.tx=l.tx.split('TOUCHDOWN '+m+'!').join('TOUCHDOWN '+n+'!')}}
    if(S.lastRes)S.lastRes.lab=fix(S.lastRes.lab);
  }
  for(const t of S.T){t.m='';if(t.sk!=null)t.rg??=TD0[t.sk][6];t.rg??=t.cf}
  S.lg=1;
});
