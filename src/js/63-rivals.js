/* ---------- many rivals: a list per school, intensity, a rival that emerges, the Rivals page ----------
   Every school has 1-4 rivals from real pairings (RX2 plus the primary pairs in RIVALS, trophy names invented), and the
   user's school can grow one more from its own history (close games, upsets, title games, recruiting battles).
   t.riv / t.tr stay the PRIMARY rival (rivalry week, the schedule's g.rv flag and every older reader); t.rivs mirrors
   the full list as ids (rxSyncT). Pairs are looked up by TD0 school name (t.sk), never by the editable t.n.
   Intensity S.rx.i[key] 10-100 starts from the pair's tier (Heated / Bitter / Hated) and moves with every meeting
   (close games, overtime, upsets, both ranked, the trophy changing hands, postseason; blowouts and long one-sided
   streaks cool it) and drifts back toward the tier between seasons. rxMul(a,b) (about 0.45-1.35) scales what a rivalry
   game is worth: focus edge (GLE), crowd and attendance (97i-crowd.js), booster money, recruiting in the rival's region.
   Every rival pair keeps its series in S.rv (55-awards.js), rvRecord now records all of them; a pair new to a save gets
   the usual back story (rvSeed) ending the season before. Annual pairs are protected in the schedule (rxProtect, called
   from genSchedTry): in-conference by swapping two conference games (no school's count changes), across conferences as
   a fixed non-conference game.
   State (onUpgrade, idempotent): S.rx {i:{key:intensity}, tr:{key:trophy name, kept once seen so names survive
   realignment}, dyn:{key:{a,b,y,tr,why}} emerged rivals, heat:{opId:n} the user's heat with non-rivals, hg:{opId:[{y,w,ws,ls}]}
   those meetings, hu: the school the heat belongs to, log:[{y,tx}] rivalry notes, rf: last intensity update year}.
   Public API: rxList(id), rxIs(a,b), rxPair(a,b), rxInt(a,b), rxMul(a,b), rxTier(v), rxTr(a,b), rxSyncT(), rxProtect(...),
   rxView() (League > Rivals), RX_T. */
const RX_T=['Rising','Heated','Bitter','Hated'],RX_BASE=[30,38,58,78],RX_DYN=14;
// tier of each primary pair in RIVALS (default 2 = Bitter)
const RX_PT={'Alabama|Auburn':3,'Ohio State|Michigan':3,'Clemson|South Carolina':3,'Florida|Florida State':3,'Georgia|Georgia Tech':3,'Texas|Texas A&M':3,
  'Oklahoma|Oklahoma State':3,'Mississippi|Mississippi State':3,'Tennessee|Vanderbilt':1,'Kentucky|Louisville':3,'Missouri|Kansas':3,'Iowa|Nebraska':1,
  'Penn State|Michigan State':1,'Illinois|Northwestern':1,'Maryland|Rutgers':1,'Oregon|Oregon State':3,'Washington|Washington State':3,'Virginia|Virginia Tech':3,
  'North Carolina|North Carolina State':3,'Duke|Wake Forest':1,'Pittsburgh|West Virginia':3,'Syracuse|Boston College':1,'Stanford|California':3,'Arizona|Arizona State':3,
  'Utah|Brigham Young':3,'Houston|Rice':1,'Central Florida|South Florida':3,'Wyoming|Utah State':1,'Nevada|UNLV':3,'San Jose State|Hawaii':1,'Army|Navy':3,
  'Memphis|Arkansas State':1,'Appalachian State|Georgia Southern':3,'Ohio|Marshall':1,'Toledo|Bowling Green':3,'Central Michigan|Western Michigan':3,
  'Ball State|Northern Illinois':1,'Connecticut|Massachusetts':1,'Montana|Montana State':3};
/* More real pairings: [school, school, tier 1-3, invented trophy, annual 1/0]. Pairs only, both ways. */
const RX2=[['Georgia','Florida',3,'St. Johns River Cup',1],['Georgia','Auburn',2,'Deep South Bell',1],['Georgia','South Carolina',1,'Savannah River Lantern',0],
  ['Alabama','Tennessee',3,'Third Saturday Urn',1],['Alabama','Louisiana State',2,'Gulf Coast Saber',0],['Florida','Tennessee',2,'Orange Grove Kettle',0],
  ['Florida','Miami',2,'Sunshine Anchor',0],['Mississippi','Louisiana State',2,'Magnolia Crescent',0],['Tennessee','Kentucky',1,'Bluegrass Rail',0],
  ['Louisiana State','Texas A&M',1,'Sabine Lantern',0],['Arkansas','Texas',2,'Southwest Spur',0],['Arkansas','Texas A&M',1,'Arlington Bell',0],
  ['Arkansas','Missouri',1,'Ozark Crown',0],['Texas','Oklahoma',3,'Fairground Saddle',1],['Texas','Texas Tech',1,'Llano Estacado Plate',0],
  ['Oklahoma','Nebraska',2,'Plains Lantern',0],['Missouri','Illinois',1,'Gateway Drum',0],['Mississippi State','Southern Mississippi',1,'Piney Woods Cup',0],
  ['Kentucky','Vanderbilt',1,'Nashville Pike Trophy',0],
  ['Ohio State','Penn State',2,'Allegheny Crown',1],['Ohio State','Michigan State',1,'Erie Shore Bell',0],['Michigan','Michigan State',3,'Grand River Shield',1],
  ['Michigan','Minnesota',2,'Lake Country Jar',0],['Michigan','Notre Dame',2,'Northern Lights Cup',0],['Penn State','Pittsburgh',2,'Keystone Rail',0],
  ['Iowa','Iowa State',3,'Des Moines River Cup',1],['Iowa','Minnesota',2,'Bluff Country Bell',1],['Iowa','Wisconsin',2,'Driftless Axe',0],
  ['Wisconsin','Nebraska',1,'Platte River Anvil',0],['Nebraska','Colorado',2,'High Plains Spur',0],['Indiana','Michigan State',1,'Lakes Brass Lamp',0],
  ['Purdue','Notre Dame',2,'Wabash Bell',0],['Purdue','Illinois',1,'Grand Prairie Lamp',0],['Maryland','Virginia',1,'Potomac Crown',0],
  ['Maryland','West Virginia',1,'Mason-Dixon Lantern',0],['Rutgers','Temple',1,'Delaware Valley Cup',0],['Oregon','Washington',3,'Northwest Timber Cup',1],
  ['Southern California','UCLA',3,'Sunset Boulevard Bell',1],['UCLA','California',1,'Golden Coast Plate',0],['Oregon State','Washington State',1,'Palouse Plow',0],
  ['Clemson','Florida State',2,'Coastal Plain Torch',0],['Clemson','Georgia Tech',1,'Piedmont Lantern',0],['Florida State','Miami',3,'Peninsula Crown',1],
  ['Virginia','North Carolina',2,'Old South Bell',1],['Virginia Tech','West Virginia',2,'Appalachian Anvil',0],['Virginia Tech','Miami',1,'Atlantic Coast Anchor',0],
  ['North Carolina','Duke',3,'Durham Highway Bell',1],['North Carolina State','East Carolina',2,'Neuse River Cup',0],['North Carolina State','Wake Forest',1,'Capital Pines Cup',0],
  ['Pittsburgh','Syracuse',1,'Northern Rail Cup',0],['Louisville','Cincinnati',2,'Ohio Valley Anvil',0],['Louisville','Memphis',1,'Bluegrass Delta Cup',0],
  ['Stanford','Southern California',1,'Pacific Shore Cup',0],['Southern Methodist','Houston',1,'Gulf to Prairie Cup',0],['Southern Methodist','North Texas',1,'Dallas Gateway Bell',0],
  ['West Virginia','Marshall',1,'Coal Country Cup',0],['Kansas','Kansas State',3,'Sunflower Crown',1],['Texas Tech','Texas Christian',2,'West Texas Saddle',0],
  ['Baylor','Texas Christian',3,'Central Texas Lantern',1],['Oklahoma State','Tulsa',1,'Green Country Cup',0],['Utah','Utah State',2,'Wasatch Spike',0],
  ['Utah','Colorado',1,'Rocky Mountain Rail',0],['Brigham Young','Utah State',2,'Cache Valley Wagon',0],
  ['Wyoming','Colorado State',3,'Cheyenne Pass Saddle',1],['Colorado State','Air Force',1,'Pikes Peak Cup',0],['New Mexico','New Mexico State',3,'Mesilla Valley Cup',1],
  ['New Mexico','UTEP',1,'Desert Pass Lantern',0],['Hawaii','Fresno State',1,'Island Valley Cup',0],['San Jose State','Fresno State',2,'Central Valley Pan',0],
  ['Fresno State','San Diego State',1,'Golden State Derrick',0],['Air Force','Army',2,'Academy Saber',1],['Air Force','Navy',2,'Academy Anchor',1],
  ['Navy','Notre Dame',1,'Annapolis Bell',1],['Sacramento State','Nevada',1,'Sierra Crossing Cup',0],['Idaho','Boise State',1,'Snake River Spur',0],['Idaho','Montana',1,'Bitterroot Bell',0],
  ['Tulsa','Houston',1,'Oil Patch Cup',0],['North Texas','UTSA',1,'Interstate Lantern',0],['Charlotte','East Carolina',1,'Carolina Rail Cup',0],
  ['Charlotte','Coastal Carolina',1,'Grand Strand Cup',0],['East Carolina','Marshall',2,'Memorial Bell',0],['Memphis','UAB',1,'Magic City Cup',0],
  ['South Florida','Florida Atlantic',1,'Gulf to Atlantic Cup',0],['Temple','Connecticut',1,'Northeast Corridor Cup',0],['Tulane','Louisiana Tech',1,'Crescent Pine Cup',0],
  ['UAB','Southern Mississippi',1,'Black Belt Bell',0],['Appalachian State','Coastal Carolina',1,'Ridge to Shore Cup',0],['Appalachian State','Marshall',1,'Mountain State Lantern',0],
  ['Georgia Southern','Georgia State',2,'Peach State Lantern',1],['Georgia State','Kennesaw State',1,'Metro Atlanta Cup',0],['James Madison','Liberty',1,'Shenandoah Bell',0],
  ['James Madison','Delaware',1,'Colonial Cup',0],['Old Dominion','Liberty',1,'Commonwealth Lamp',0],['Arkansas State','Louisiana',1,'Delta Bayou Cup',0],
  ['Arkansas State','Missouri State',1,'Ozark Plateau Bell',0],['Louisiana','Louisiana Tech',2,'Pelican State Trophy',0],['Louisiana-Monroe','Louisiana Tech',2,'Ouachita Lantern',1],
  ['Southern Mississippi','Louisiana Tech',1,'Rails to Bayou Cup',0],['Troy','Jacksonville State',1,'Alabama Hills Bell',0],['Jacksonville State','Kennesaw State',1,'Lookout Mountain Cup',0],
  ['Ohio','Miami (Ohio)',2,'Brick Street Bell',1],['Sam Houston','Texas State',2,'Piney Hills Trophy',0],['Buffalo','Massachusetts',1,'Northeast Snow Cup',0],
  ['Buffalo','Kent State',1,'Lake Erie Lantern',0],['Central Michigan','Eastern Michigan',2,'Michigan Highway Cup',1],['Western Michigan','Eastern Michigan',1,'Kalamazoo Line Bell',0]];
// name -> [{o, tier, tr, an, pri}]
const RXN=(()=>{const m={},put=(a,b,x)=>{(m[a]||(m[a]=[])).push({o:b,...x})};
  for(const [a,b,tr] of RIVALS){const x={tier:RX_PT[a+'|'+b]||2,tr,an:1,pri:1};put(a,b,x);put(b,a,x)}
  for(const [a,b,tier,tr,an] of RX2){const x={tier,tr,an,pri:0};put(a,b,x);put(b,a,x)}return m})();
const rxNm=t=>t&&t.sk!=null&&TD0[t.sk]?TD0[t.sk][0]:null;
// cache of every pair in the league, rebuilt when the league, the conference set or the emerged rivals change
let RXC=null;
function rxCache(){const sig=S?`${S.T.length}|${S.lgv||0}|${S.u}|${S.rx&&S.rx.dv||0}|${S.T[0]&&S.T[0].riv}`:'';if(RXC&&RXC.S===S&&RXC.sig===sig)return RXC;
  const byN={};for(const t of S.T){const n=rxNm(t);if(n&&byN[n]==null)byN[n]=t.id}
  const P=new Map(),L={},add=(a,b,x)=>{if(a===b||!S.T[a]||!S.T[b])return;const k=rvKey(a,b);if(P.has(k)){const y=P.get(k);if(x.pri)y.pri=1;return}P.set(k,{k,a:Math.min(a,b),b:Math.max(a,b),...x});(L[a]||(L[a]=[])).push(b);(L[b]||(L[b]=[])).push(a)};
  for(const t of S.T){const n=rxNm(t);for(const r of (n&&RXN[n])||[]){const o=byN[r.o];if(o!=null&&o>t.id)add(t.id,o,{tier:r.tier,tr:r.tr,an:r.an,pri:0})}}
  for(const t of S.T)if(t.riv!=null&&S.T[t.riv]&&T(t.riv).riv===t.id&&t.id<t.riv)add(t.id,t.riv,{tier:RX_PT[(rxNm(t)||'')+'|'+(rxNm(T(t.riv))||'')]||RX_PT[(rxNm(T(t.riv))||'')+'|'+(rxNm(t)||'')]||2,tr:t.tr,an:1,pri:1});
  for(const P0 of P.values())if(!P0.pri&&T(P0.a).riv===P0.b&&T(P0.b).riv===P0.a)P0.pri=1;
  const D=(S.rx&&S.rx.dyn)||{};for(const k in D){const d=D[k];add(d.a,d.b,{tier:0,tr:d.tr,an:0,pri:0,dyn:1})}
  // at most 5 per school: the primary and an emerged rival always stay, then by tier
  for(const id in L)if(L[id].length>5){const me=+id,sc=o=>{const x=P.get(rvKey(me,o));return (x.pri?10:0)+(x.dyn?9:0)+x.tier};L[id].sort((x,y)=>sc(y)-sc(x));L[id].length=5}
  RXC={S,sig,P,L};return RXC}
function rxIs(a,b){if(!S||!S.T||a==null||b==null||a===b)return false;const C=rxCache(),x=C.P.get(rvKey(a,b));if(!x)return false;const L=C.L[a];return !!L&&L.includes(b)}
function rxPair(a,b){return rxIs(a,b)?rxCache().P.get(rvKey(a,b)):null}
function rxInt(a,b){const x=rxPair(a,b);if(!x)return 0;const v=S.rx&&S.rx.i?S.rx.i[x.k]:null;return v!=null?v:RX_BASE[x.tier]}
const rxTier=v=>v>=70?3:v>=45?2:1;
function rxMul(a,b){const v=rxInt(a,b);return v?cl(v/75,.45,1.35):0}
function rxTr(a,b){const x=rxPair(a,b),k=rvKey(a,b);return (S.rx&&S.rx.tr&&S.rx.tr[k])||(x&&x.tr)||(T(a).riv===b?T(a).tr:T(b).riv===a?T(b).tr:null)||'Rivalry trophy'}
function rxLabel(a,b){const x=rxPair(a,b);if(!x)return '';const v=rxInt(a,b);return x.dyn&&v<45?RX_T[0]:RX_T[rxTier(v)]}
// a school's rivals, primary first, then by intensity
function rxList(id){if(!S||!S.T[id])return [];const L=(rxCache().L[id]||[]).slice(),t=T(id);
  return L.map(o=>{const x=rxPair(id,o);return{id:o,k:x.k,pri:T(id).riv===o&&T(o).riv===id?1:0,dyn:x.dyn?1:0,an:x.an,i:rxInt(id,o),tr:rxTr(id,o),lab:rxLabel(id,o)}})
    .sort((p,q)=>q.pri-p.pri||q.i-p.i)}
function rxSyncT(){if(!S||!S.T)return;RXC=null;for(const t of S.T){const L=rxList(t.id);t.rivs=L.map(x=>x.id).sort((a,b)=>(b===t.riv)-(a===t.riv)||(rxPair(t.id,b).tier-rxPair(t.id,a).tier)||a-b); // stable order: primary, tier, id
  if(t.riv!=null&&S.rx&&S.rx.tr){const k=rvKey(t.id,t.riv);if(S.rx.tr[k]&&t.tr!==S.rx.tr[k])t.tr=S.rx.tr[k]}}}
// a series new to this save: the back story ends the season before; an emerged rival starts from the games that made it
function rxSeries(a,b){const k=rvKey(a,b);if(S.rv[k])return S.rv[k];const x=rxPair(a,b);
  if(x&&x.dyn&&S.rx){const op=a===S.u?b:a,L=(S.rx.hg[op]||[]).slice().sort((p,q)=>p.y-q.y),r=rvNew(a,b);for(const m of L)rvAdd(r,m.y,m.w,m.ws,m.ls);return S.rv[k]=r}
  return S.rv[k]=rvSeed(a,b,S.yr)}

/* ----- every rival game is recorded and moves the intensity ----- */
rvRecord=function(g){if(g.hs==null||g.rvr||!S.T[g.h]||!S.T[g.a]||!rxIs(g.h,g.a))return;g.rvr=1;const r=rxSeries(g.h,g.a),prev=rvStreak(r),w=winner(g);
  rvAdd(r,S.yr,w,Math.max(g.hs,g.as),Math.min(g.hs,g.as));if(S.rx&&S.rx.i)rxHeat(g,prev,r)};
function rxHeat(g,prev,r){const k=rvKey(g.h,g.a),x=rxPair(g.h,g.a);if(!x)return;const I=S.rx.i,v0=I[k]??RX_BASE[x.tier],w=winner(g),l=loser(g),d=Math.abs(g.hs-g.as),rw=S.rk[w]||99,rl=S.rk[l]||99;
  let n=0;const why=[];if(d<=7){n+=4;why.push('a one-score game')}if(g.ot){n+=3;why.push('overtime')}if(d>=28)n-=3;
  if(rw<=25&&rl<=25){n+=3;why.push('both ranked')}if((rl<=25&&rw>rl+5)||T(w).pr<T(l).pr-12){n+=4;why.push('an upset')}
  if(prev.id!=null&&prev.id!==w){n+=2;why.push('the trophy changed hands')}if(isPost()||S.ph==='ccg'){n+=5;why.push('a postseason meeting')}
  const s=rvStreak(r);if(s.n>=5)n-=2;I[k]=cl(Math.round(v0+n),10,100);
  if((g.h===S.u||g.a===S.u)&&n>=5){S.rx.log.unshift({y:S.yr,tx:`${esc(rxTr(g.h,g.a))}: hotter after ${why.slice(0,2).join(' and ')} (${I[k]}).`});if(S.rx.log.length>12)S.rx.log.length=12}}

/* ----- a rival that emerges from history (the user's school) ----- */
function rxHeatAdd(op,n,why){const X=S.rx;if(!X||op==null||op===S.u||rxIs(S.u,op)||!(n>0))return;X.heat[op]=Math.round(((X.heat[op]||0)+n)*10)/10;if(why)X.hw[op]=why}
function rxEmerge(){const X=S.rx,u=S.u;if(!X)return;const act=Object.values(X.dyn).filter(d=>d.a===u||d.b===u);if(act.length)return;
  let best=null;for(const k in X.heat){const op=+k;if(!S.T[op]||rxIs(u,op))continue;if(X.heat[op]>=RX_DYN&&(best==null||X.heat[op]>X.heat[best]))best=op}if(best==null)return;
  if((rxCache().L[u]||[]).length>=5)return;
  const k=rvKey(u,best),tr=rxDynTr(u,best);X.dyn[k]={a:Math.min(u,best),b:Math.max(u,best),y:S.yr,tr,why:X.hw[best]||'years of close calls'};X.dv=(X.dv||0)+1;X.tr[k]??=tr;X.i[k]=42;delete X.heat[best];
  RXC=null;rxSeries(u,best);for(const g of allGames())if(g.hs!=null&&((g.h===u&&g.a===best)||(g.h===best&&g.a===u)))g.rvr=1; // already in the series it starts with
  rxSyncT();if(typeof rwSync==='function')rwSync();const tx=`A new rivalry: ${tn(u)} and ${tn(best)} now play for the ${esc(X.tr[k])}, born of ${esc(X.dyn[k].why)}.`;news(tx);X.log.unshift({y:S.yr,tx});if(X.log.length>12)X.log.length=12}
const RX_W1=['Crossroads','Heartbreak','Overtime','Border','Night Train','Lantern Hill','Iron Gate','Old Mill','High Water','Long Haul'],RX_W2=['Cup','Bell','Lantern','Plate','Spur','Anvil','Saber','Crown'];
const rxDynTr=(a,b)=>{const h=rtH(Math.min(a,b)*131+Math.max(a,b),977);return RX_W1[Math.floor(h*RX_W1.length)]+' '+RX_W2[Math.floor(rtH(a+b,h*1e4|0)*RX_W2.length)]};
on('userGameDone',(gm,g,won)=>{try{const X=S.rx;if(!X)return;const u=S.u,op=oth(gm,u);
  if(rxIs(u,op)){const m=rxMul(u,op);if(won&&!gm.rv&&typeof bstEarn==='function')bstEarn(Math.round(3+3*m),'Rivalry win');
    if(!gm.rv)news(`${won?tn(u)+' win':tn(op)+' take'} the ${esc(rxTr(u,op))}${won?' over '+tn(op):' from '+tn(u)}.`);
    const rg=treg(T(op));for(const p of S.pool||[])if(p.rg===rg&&p.cm==null&&(p.ui||0)>0)p.ui+=won?4*m:-2*m;   // recruits in the rival's region noticed
    return}
  const d=Math.abs(gm.hs-gm.as),ru=S.rk[u]||99,ro=S.rk[op]||99,w=winner(gm),rw=w===u?ru:ro,rl=w===u?ro:ru;let n=0,why='';
  if(d<=7){n+=3;why='close games'}if(gm.ot){n+=2;why='overtime finishes'}if(S.ph==='ccg'){n+=5;why='a conference title game'}else if(isPost()){n+=4;why='a postseason meeting'}
  if(ru<=25&&ro<=25)n+=2;if(rl<=25&&rw>rl+7){n+=3;why=why||'an upset'}if(sameCf(u,op)&&S.ph==='reg'&&S.wk>=8){const r=recs();if(r[u].l<=2&&r[op].l<=2){n+=2;why=why||'a title race'}}
  const L=X.hg[op]||(X.hg[op]=[]);L.push({y:S.yr,w,ws:Math.max(gm.hs,gm.as),ls:Math.min(gm.hs,gm.as)});if(L.length>8)L.shift();
  if(n>0){rxHeatAdd(op,n,why);rxEmerge()}}catch(e){if(typeof console!=='undefined')console.error('rivals',e)}});
// recruiting battles: a prospect you offered who commits elsewhere
function rxBattles(){const X=S.rx;if(!X||!S.pool)return;let c=0;for(const p of S.pool)if(p.of&&p.cm!=null&&p.cm!==S.u&&!p.rxb&&S.T[p.cm]){p.rxb=1;if(c++<6)rxHeatAdd(p.cm,p.st>=4?1.5:1,'recruiting battles')}rxEmerge()}
on('roundDone',()=>{try{rxBattles()}catch(e){}});
on('endSeason',()=>{try{rxBattles()}catch(e){}});
on('newSeason',()=>{try{const X=S.rx;if(!X)return;if(X.rf===S.yr)return;X.rf=S.yr;
  for(const k in X.i){const x=RXC&&RXC.P.get(k),b=x?RX_BASE[x.tier]:RX_BASE[1];X.i[k]=Math.round(X.i[k]+(b-X.i[k])*.12)}
  for(const k in X.heat){X.heat[k]=Math.round(X.heat[k]*.55*10)/10;if(X.heat[k]<1){delete X.heat[k];delete X.hw[k]}}
  // an emerged rival with no heat left fades (its series stays in the record book)
  for(const k in X.dyn){const d=X.dyn[k],last=(S.rv[k]&&S.rv[k].m[0])||null;if((X.i[k]??42)<30&&(!last||last.y<S.yr-2)){delete X.dyn[k];X.dv=(X.dv||0)+1;news(`The ${esc(X.tr[k]||'rivalry')} between ${tn(d.a)} and ${tn(d.b)} has gone quiet.`)}}
  rxFill(S);rxSyncT()}catch(e){if(typeof console!=='undefined')console.error('rivals',e)}});
on('jobChange',()=>{if(S.rx){S.rx.heat={};S.rx.hw={};S.rx.hg={};S.rx.hu=S.u;RXC=null;rxSyncT()}});
// the primary pairs follow setRivals (new dynasty, realignment); the rest follow from the table
const rxSetRivals0=setRivals;
setRivals=function(){rxSetRivals0();RXC=null;if(S&&S.rx){rxFill(S);rxSyncT()}};
// names, intensities and series for every pair present (idempotent)
function rxFill(s,seed){const X=s.rx;RXC=null;const C=rxCache();
  for(const t of s.T)if(t.riv!=null&&t.tr&&s.T[t.riv]&&T(t.riv).riv===t.id){const k=rvKey(t.id,t.riv);X.tr[k]??=t.tr}
  for(const x of C.P.values()){X.tr[x.k]??=x.tr||'Rivalry trophy';X.i[x.k]??=RX_BASE[x.tier]}
  if(seed&&s.rv&&s.T)for(const x of C.P.values())if(!s.rv[x.k]&&!x.dyn)s.rv[x.k]=rvSeed(x.a,x.b,s.yr)}
onUpgrade(s=>{const was=S;S=s;try{s.rx??={};const X=s.rx;X.i??={};X.tr??={};X.dyn??={};X.heat??={};X.hw??={};X.hg??={};X.log??=[];X.dv??=0;X.hu??=s.u;X.rf??=null;
  if(X.hu!==s.u){X.heat={};X.hw={};X.hg={};X.hu=s.u}
  s.rv??={};rxFill(s,1);rxSyncT();
  // games already played this season against a rival that is new to this save
  if(s.sch&&s.sch.length)for(const g of allGames())rvRecord(g);
  if(typeof rwSync==='function')rwSync()}finally{S=was}});

/* ----- schedule: annual rivals are protected (from genSchedTry, 20-season.js) ----- */
function rxProtect(E,met,key,deg,add){if(!S||!S.T)return;const C=rxCache(),prot=new Set();for(const e of E)if(e.rv)prot.add(key(e.a,e.b));
  for(const x of C.P.values())if(x.pri&&met.has(x.k))prot.add(x.k);
  const want=shuf([...C.P.values()].filter(x=>x.an&&!x.pri&&!x.dyn&&rxIs(x.a,x.b)));
  for(const x of want){const a=x.a,b=x.b,k=key(a,b);if(met.has(k)){prot.add(k);continue}
    if(sameCf(a,b)){const oth2=(e,v)=>e.a===v?e.b:e.a,mine=v=>E.filter(e=>e.c&&(e.a===v||e.b===v)&&!prot.has(key(e.a,e.b)));let done=false;
      for(const e1 of shuf(mine(a))){const xo=oth2(e1,a);if(xo===b)continue;for(const e2 of mine(b)){const yo=oth2(e2,b);if(yo===a||yo===xo||met.has(key(xo,yo))||T(xo).cf!==T(yo).cf)continue;
        for(const e of [e1,e2]){E.splice(E.indexOf(e),1);met.delete(key(e.a,e.b))}
        E.push({a,b,c:true,rv:0,w:-1},{a:xo,b:yo,c:true,rv:0,w:-1});met.add(k);met.add(key(xo,yo));prot.add(k);done=true;break}if(done)break}}
    else if(deg[a]<11&&deg[b]<11){add(a,b,false,0);prot.add(k)}}}

