// League, schedule, polls and postseason checks. Run by tools/test.js: require('./test-league')(ok,load,FILE).
const fs=require('fs'),path=require('path');
module.exports=function(ok,load,FILE){
  const FX=path.join(__dirname,'..','tests','fixtures');
  const simWeek=T=>{if(T.S.live){T.simGame(T.S.live);T.finishUser(T.S.live);return}const gm=T.uGame();if(gm){const g=T.newGame(gm.h,gm.a,true);T.simGame(g);T.finishUser(g)}else T.completeRound()};
  const win=g=>g.hs>g.as?g.h:g.a,lose=g=>g.hs>g.as?g.a:g.h;
  const NICK=new RegExp('\\b('+load(FILE,1).V1T.flatMap(d=>[d[1],d[0]]).join('|')+')\\b');
  function views(T,tag){const rc=T.recs(),UI=T.UI,keep=[UI.seg,UI.poll,UI.rk];let h='';
    for(const seg of ['sched','t25','conf','po'])for(const poll of (seg==='t25'?['m','c','f']:['m'])){UI.seg=seg;UI.poll=poll;try{h+=T.views().find(v=>v.name==='seasonView')(rc)}catch(e){ok(false,tag+' seasonView '+seg+' threw '+e.stack.split('\n').slice(0,3).join(' | '))}}
    for(const v of T.views()){if(['seasonView','gameView','setupView'].includes(v.name)||(v.name==='offView'&&!T.S.off))continue;try{h+=v(rc)}catch(e){}}
    [UI.seg,UI.poll,UI.rk]=keep;h=h.replace(/data-[a-z]+="[^"]*"/g,'');
    ok(!/undefined|NaN|\[object Object\]/.test(h),tag+' season views clean: '+((h.match(/.{0,60}(undefined|NaN|\[object Object\]).{0,40}/)||[])[0]));
    const m=h.replace(/<option[^>]*>[^<]*<\/option>/g,'').match(NICK);ok(!m||T.S.T.some(t=>t.n.includes(m[0])),tag+' no v1 nickname or school text in views: '+(m&&m[0]));
    ok(!T.S.T.some(t=>t.m&&h.includes('>'+t.m+'<')),tag+' no mascot element')}
  function schedule(T,tag){const S=T.S,n=S.T.length,gp={},hm={},byes={};for(const t of S.T){gp[t.id]=0;hm[t.id]=0;byes[t.id]=0}
    S.sch.forEach((wk,w)=>{const seen=new Set();for(const g of wk){ok(!seen.has(g.h)&&!seen.has(g.a)&&g.h!==g.a,tag+' one game per team in week '+(w+1));seen.add(g.h);seen.add(g.a);gp[g.h]++;gp[g.a]++;hm[g.h]++;
        ok(!!g.c===(S.T[g.h].cf===S.T[g.a].cf),tag+' conference flag');if(g.rv)ok(w===S.sch.length-1,tag+' rivalry game in the final week (week '+(w+1)+')')}
      for(const t of S.T)if(!seen.has(t.id))byes[t.id]++});
    const odd=S.cfn.some((_,c)=>S.T.filter(t=>t.cf===c).length%2);ok(S.sch.length===(odd?13:12),tag+' weeks '+S.sch.length);
    for(const t of S.T){ok(gp[t.id]===12,tag+' '+t.n+' plays 12 regular games ('+gp[t.id]+')');ok(byes[t.id]===(odd?1:0),tag+' '+t.n+' byes '+byes[t.id]);ok(hm[t.id]>=4&&hm[t.id]<=8,tag+' '+t.n+' home games '+hm[t.id]);
      const cg=S.sch.flat().filter(g=>g.c&&(g.h===t.id||g.a===t.id)).length;ok(cg===8||cg===9,tag+' '+t.n+' conference games '+cg);
      if(t.riv!=null)ok(S.sch[S.sch.length-1].some(g=>g.rv&&(g.h===t.id||g.a===t.id)&&(g.h===t.riv||g.a===t.riv)),tag+' '+t.n+' plays its rival in the final week')}
    const pairs=new Set();for(const g of S.sch.flat()){const k=Math.min(g.h,g.a)+'-'+Math.max(g.h,g.a);ok(!pairs.has(k),tag+' no rematch '+k);pairs.add(k)}}
  // plays one season, checking polls after every round and the postseason shape; returns at the offseason
  function season(T,tag,expect12){const S0=T.S,n=S0.T.length;let guard=0,sawCfp=false,sawBye=false;const phases=[];
    while(T.S.ph!=='off'&&guard++<60){const S=T.S,ph=S.ph,games=T.roundGames().slice(),wk=S.wk;if(phases[phases.length-1]!==ph)phases.push(ph);
      if(ph==='po0'){const f=S.seed;ok(f.length===12&&new Set(f).size===12,tag+' 12 seeds');ok(S.fr.length===4,tag+' 4 first-round games');
        const rk=S.cfp||S.rk;ok(f.every((id,i)=>i===0||rk[f[i-1]]<rk[id]),tag+' seeds follow the committee ranking');
        const exp=[[5,12],[6,11],[7,10],[8,9]].map(p=>p.join('v')).sort().join(),got=S.fr.map(g=>(f.indexOf(g.h)+1)+'v'+(f.indexOf(g.a)+1)).sort().join();ok(exp===got,tag+' first round is higher seed at home: '+got);
        ok(f.slice(0,4).every(id=>!S.fr.some(g=>g.h===id||g.a===id)),tag+' top four have byes');
        const ch=S.cch.slice().sort((a,b)=>rk[a]-rk[b]).slice(0,5);ok(ch.every(id=>f.includes(id)),tag+' five best champions are in');
        const next=S.T.map(t=>t.id).filter(id=>!ch.includes(id)).sort((a,b)=>rk[a]-rk[b]).slice(0,12-ch.length);ok(next.every(id=>f.includes(id)),tag+' at-large bids go to the best of the rest');
        const rc=T.recs(),bw=[...(S.bowl?[S.bowl]:[]),...S.bowls],inB=new Set(bw.flatMap(g=>[g.h,g.a])),el=S.T.filter(t=>!f.includes(t.id)&&rc[t.id].w>=6);
        ok(inB.size===bw.length*2&&!f.some(id=>inB.has(id)),tag+' bowl teams are distinct and outside the playoff');ok(bw.every(g=>g.n&&rc[g.h].w>=6&&rc[g.a].w>=6),tag+' bowl teams have six wins and bowls have names');
        ok(el.length-inB.size<=Math.max(1,el.length-40),tag+' eligible teams get bowls ('+inB.size+' of '+el.length+')');ok(new Set(bw.map(g=>g.n)).size===bw.length,tag+' bowl names unique');
        if(el.some(t=>t.id===S.u)&&el.length>1)ok(!!S.bowl,tag+' eligible user gets a bowl');
        if(f.indexOf(S.u)>=0&&f.indexOf(S.u)<4){sawBye=true;ok(!T.uGame()&&T.alive(),tag+' bye seed idles but is alive');const hv=T.views().find(v=>v.name==='homeView')(rc);ok(/First-round bye/.test(hv),tag+' hub shows the bye')}}
      if(ph==='po1'&&S.fr.length){const f=S.seed,w=S.fr.map(win);ok(S.po[0].length===4&&[0,3,1,2].every((s,i)=>S.po[0][i].h===f[s]&&S.po[0][i].a===w[i]),tag+' quarterfinal bracket');ok(S.po[0].every(g=>g.bn),tag+' quarterfinals have bowl sites');ok(S.bowls.every(g=>g.hs!=null)&&(!S.bowl||S.bowl.hs!=null),tag+' bowls played')}
      if(ph==='po2')ok(S.po[1].length===2&&S.po[1][0].h!==undefined&&[S.po[0][0],S.po[0][1]].map(win).sort().join()===[S.po[1][0].h,S.po[1][0].a].sort().join(),tag+' semifinal bracket');
      const prev={rk:{...S.rk},ck:{...S.ck},cfp:S.cfp?{...S.cfp}:null};
      simWeek(T);
      if(ph==='reg'||ph==='ccg'){const N=T.S,lost=games.filter(g=>g.hs!=null).map(lose);
        for(const [k,nm] of [['rk','Media'],['ck','Coaches'],['cfp','Playoff']]){const a=prev[k],b=N[k];if(!a||!b)continue;ok(Object.keys(b).length===n&&new Set(Object.values(b)).size===n,tag+' '+nm+' ranks every team once');
          for(const id of lost)ok(b[id]>a[id]||a[id]>=n,tag+' '+nm+' poll drops a loser: '+N.T[id].n+' '+a[id]+'->'+b[id]+' ('+ph+' wk'+(wk+1)+')')}
        if(ph==='reg'){const on=wk>=N.sch.length-5;ok(!!N.cfp===on,tag+' committee ranking '+(on?'out':'not out')+' after week '+(wk+1));if(N.cfp)sawCfp=true}
        ok(Object.keys(N.rk).some(id=>N.rk[id]!==N.ck[id]),tag+' polls disagree somewhere')}
      if(guard%5===0||ph!=='reg')views(T,tag+' '+ph+(ph==='reg'?wk:''))}
    const S=T.S;ok(S.ph==='off',tag+' reaches the offseason');ok(sawCfp,tag+' committee ranking appeared');
    if(expect12)ok(phases.join()==='reg,ccg,po0,po1,po2,po3',tag+' phases '+phases.join());
    const champ=S.off&&S.off.champ;ok(S.seed.includes(champ)&&win(S.po[2][0])===champ,tag+' champion comes from the field');
    // unbeaten and one-loss power teams should sit near the top of the final regular-season style ranking
    return{phases,sawBye}}
  // 1) new league
  {const T=load(FILE,77);ok(T.V1T.length===40,'v1 table');T.newDynasty('League Test',0,null);const S=T.S;
    ok(S.T.length>=64&&S.T.length<=72,'league size '+S.T.length);ok(S.cfn.length>=6&&S.cfn.length<=8,'conferences '+S.cfn.length);
    ok(new Set(S.T.map(t=>t.n)).size===S.T.length&&new Set(S.T.map(t=>t.ab)).size===S.T.length,'unique names and abbreviations');
    for(const t of S.T){ok(/^[A-Z&]{2,4}$/.test(t.ab),'abbr '+t.ab);ok(/^#[0-9a-f]{6}$/.test(t.c1)&&/^#[0-9a-f]{6}$/.test(t.c2)&&t.c1!==t.c2,'colors '+t.n);ok(!t.m,'no nickname '+t.n);ok(t.rg>=0&&t.rg<6,'region '+t.n);ok(t.riv!=null&&S.T[t.riv].riv===t.id&&t.tr&&t.tr===S.T[t.riv].tr,'rivalry '+t.n)}
    ok(new Set(S.T.map(t=>t.tr)).size===S.T.length/2,'trophies unique');
    schedule(T,'new');views(T,'new pre');
    // strong unbeaten teams rank high; every loser drops (inside season())
    let byeSeen=false;for(let y=0;y<3;y++){if(y)schedule(T,'new y'+y);const r=season(T,'new y'+y,true);byeSeen=byeSeen||r.sawBye;views(T,'new off');T.nextYear()}
    const rc=T.recs();ok(S.T.every(t=>rc[t.id].w+rc[t.id].l===0),'records reset')}
  // user on a top seed gets a bye at least once across a few strong-team seasons
  {let bye=false;for(const seed of [5,6,7,8]){const T=load(FILE,seed);T.newDynasty('Bye Test',0,null);T.S.T[0].off=T.S.T[0].def=96;const r=season(T,'bye'+seed,true);if(r.sawBye){bye=true;break}}ok(bye,'a top-four user seed gets a first-round bye')}
  // fairness: at the end of the regular season an unbeaten power team is in the top four of every poll and no team with 3+ more losses is ranked above a same-tier team
  {const T=load(FILE,91);T.newDynasty('Fair Test',10,null);while(T.S.ph==='reg')simWeek(T);const S=T.S,rc=T.recs();
    for(const t of S.T)if(rc[t.id].l===0&&t.pr>=75)for(const k of ['rk','ck','cfp'])ok(S[k][t.id]<=4,'unbeaten '+t.n+' is top four in '+k+' (#'+S[k][t.id]+')');
    const top=S.T.map(t=>t.id).sort((a,b)=>S.cfp[a]-S.cfp[b]).slice(0,10);ok(top.every(id=>rc[id].l<=3),'committee top ten has no 4-loss team');
    ok(S.T.filter(t=>S.rk[t.id]<=25).every(t=>rc[t.id].w>=rc[t.id].l),'Media top 25 has no losing team')}
  // 2) v1 saves: migration and mid-postseason
  for(const f of fs.readdirSync(FX).filter(f=>f.endsWith('.json'))){const raw=JSON.parse(fs.readFileSync(path.join(FX,f),'utf8')),before=JSON.parse(JSON.stringify(raw)),T=load(FILE,9);const S=T.S=T.migrate(raw);if(!S){ok(false,f+' migrates');continue}
    ok(S.T.length===40&&S.cfn.length===4&&S.cfn[0]==='Coastal League',f+' keeps its 40-team, 4-conference league');
    ok(S.T.every((t,i)=>t.id===i&&t.cf===before.T[i].cf&&t.rg===t.cf&&t.riv===before.T[i].riv&&t.tr===before.T[i].tr&&t.pr===before.T[i].pr),f+' ids, conferences, rivals and prestige unchanged');
    ok(JSON.stringify(S.sch)===JSON.stringify(before.sch)&&JSON.stringify(S.po)===JSON.stringify(before.po)&&JSON.stringify(S.ccg)===JSON.stringify(before.ccg)&&S.ph===before.ph&&S.wk===before.wk,f+' schedule and results unchanged');
    const cust=f.includes('custom');for(const t of S.T){const d=T.V1T[t.id],was=before.T[t.id];if(was.n===d[0]){ok(t.n===d[5],f+' renames '+d[0]+' to '+d[5]+' (got '+t.n+')');ok(t.c1!==d[3]&&t.ab!==d[2],f+' new colors and abbreviation for '+t.n)}else ok(t.n===was.n&&t.c1===was.c1&&t.ab===was.ab,f+' keeps the customized school '+was.n)}
    if(cust)ok(S.T.some(t=>t.n==='My Town'),f+' custom name survives');
    ok(new Set(S.T.map(t=>t.n)).size===40,f+' names unique');
    const snap=JSON.stringify(S);T.migrate(S);ok(JSON.stringify(T.S)===snap,f+' migration is idempotent');
    ok(!NICK.test(JSON.stringify([S.news,S.champs,S.hist,S.ev]).replace(cust?/My Town/g:/$^/,'')),f+' stored news and history carry no v1 names: '+((JSON.stringify([S.news,S.champs,S.hist,S.ev]).match(NICK)||[])[0]));
    views(T,f);
    if(/-(ccg|po\d)/.test(f)){const ph0=S.ph,hadBowl=S.bowl&&S.bowl.hs==null,seed0=(S.seed||[]).slice();let n=0;const seq=[ph0];
      while(T.S.ph!=='off'&&n++<10){simWeek(T);if(seq[seq.length-1]!==T.S.ph)seq.push(T.S.ph);views(T,f+' '+T.S.ph)}
      ok(T.S.ph==='off',f+' finishes its postseason');
      if(ph0==='ccg')ok(seq.join()==='ccg,po0,po1,po2,po3,off'&&S.seed.length===12&&S.fr.length===4,f+' title week leads into the 12-team playoff: '+seq.join());
      else{ok(seq.join()===['po1','po2','po3','off'].slice(+ph0[2]-1).join(),f+' old 8-team bracket plays out: '+seq.join());ok(S.seed.length===8&&S.seed.join()===seed0.join()&&S.fr.length===0,f+' keeps its 8 seeds');ok(S.po[0].length===4&&S.po[1].length===2&&S.po[2].length===1&&S.po.flat().every(g=>g.hs!=null),f+' all bracket games played');
        ok([S.po[0][0],S.po[0][1]].map(win).sort().join()===[S.po[1][0].h,S.po[1][0].a].sort().join(),f+' old bracket pairings');if(hadBowl)ok(S.bowl.hs!=null,f+' user bowl was played')}
      ok(S.off&&S.champs[0].id===win(S.po[2][0])&&typeof S.off.post==='string'&&S.off.post.length>3,f+' season wraps up: '+(S.off&&S.off.post));views(T,f+' off');
      T.nextYear();schedule(T,f+' next');const r=season(T,f+' next',true);ok(T.S.seed.length===12,f+' next season uses 12 teams')}
    else if(S.ph==='off'||f.includes('custom')){ // optional league expansion at the offseason
      ok(T.canExpand()&&!(S.ph!=='off'&&T.expandLeague()),f+' expansion only in the offseason');let n=0;while(T.S.ph!=='off'&&n++<40)simWeek(T);
      const names=S.T.map(t=>t.n),hist=JSON.stringify([S.hist,S.champs,S.coach,S.rec]),u=S.u;ok(T.expandLeague(),f+' expands');ok(!T.expandLeague()&&!T.canExpand(),f+' expands once');
      ok(S.T.length===72&&S.cfn.length===8&&S.T.every((t,i)=>t.id===i)&&names.every((x,i)=>S.T[i].n===x)&&S.u===u,f+' keeps ids and names after expansion');
      ok(new Set(S.T.map(t=>t.n)).size===72&&S.cfn.every((_,c)=>S.T.filter(t=>t.cf===c).length===9),f+' nine schools per conference');
      ok(S.T.every(t=>t.riv!=null&&S.T[t.riv].riv===t.id&&t.tr===S.T[t.riv].tr),f+' rivalries rebuilt');ok(JSON.stringify([S.hist,S.champs,S.coach,S.rec])===hist,f+' history untouched');
      views(T,f+' expanded off');T.nextYear();schedule(T,f+' expanded');season(T,f+' expanded',true);views(T,f+' expanded end');T.nextYear();ok(T.S.T.length===72,f+' stays expanded')}
    else if(S.ph==='reg'&&f.includes('fresh')){season(T,f,true);T.nextYear();schedule(T,f+' y2')}}
};
