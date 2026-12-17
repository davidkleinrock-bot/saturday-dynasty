// Loads a save produced by the ORIGINAL v1 build into the current build and plays on.
import {readFileSync} from 'node:fs';import vm from 'node:vm';
function boot(file){const html=readFileSync(new URL(file,import.meta.url),'utf8');const code=html.slice(html.lastIndexOf('<script>')+8,html.lastIndexOf('</script>'));const store={};
 const ctx={console,Math,JSON,Date,Promise,setTimeout,clearTimeout,localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=String(v)},removeItem:k=>{delete store[k]}}};ctx.globalThis=ctx;ctx.window=ctx;vm.createContext(ctx);vm.runInContext(code,ctx);
 const el=()=>({innerHTML:'',textContent:'',style:{setProperty(){}},classList:{add(){},remove(){},toggle(){}},querySelector:()=>null,querySelectorAll:()=>[]});ctx.document={querySelector:()=>null,querySelectorAll:()=>[],getElementById:()=>el(),documentElement:el(),body:el()};return {T:ctx.__T,ctx,store}}
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m)};
const old=boot('../original/index.v1.html');old.T.newDynasty('Old Coach',3);
const V1=old.T.S.T.map(t=>[t.n,t.m]);
// a customised school (name + mascot) that must keep its name
const cu=old.T.S.T[7];cu.n='Lakeside Tech';cu.m='Moles';
// play into mid-season, every postseason phase and the offseason, saving snapshots along the way
const snaps=[];let last='';for(let i=0;i<60;i++){const ph=old.T.S.ph;if(ph!==last){snaps.push(JSON.stringify(old.T.S));last=ph}
 if(ph==='off'){snaps.push(JSON.stringify(old.T.S));old.T.act('stay');continue}if(old.T.uGame())old.T.act('sim');else old.T.completeRound();if(i%7===0)snaps.push(JSON.stringify(old.T.S))}
// and one mid-game (live) save
{const gm=old.T.uGame();if(gm){const g=old.T.newGame(gm.h,gm.a);g.lab='Week 3';for(let k=0;k<60&&!g.over;k++)old.T.play(g,old.T.autoOff(g),old.T.autoDef(g));old.T.S.live=g;snaps.push(JSON.stringify(old.T.S));old.T.S.live=null}}
const phases=new Set(snaps.map(j=>JSON.parse(j).ph));ok(['reg','ccg','po1','po2','po3','off'].every(p=>phases.has(p)),'snapshots cover every v1 phase: '+[...phases]);
const mascots=[...new Set(V1.map(v=>v[1]).concat('Moles'))],bad=new RegExp('\\b('+mascots.join('|')+')\\b','i');
const defaultNames=V1.filter((v,i)=>i!==7).map(v=>v[0]);
function viewText(s){let out='';for(const v of s.views()){try{out+=v(s.recs())}catch(e){if(!/reading '(pos|step)'/.test(e.message))throw new Error(v.name+': '+e.message)}}
 out+=s.S.news.join(' ')+JSON.stringify(s.S.champs)+JSON.stringify(s.S.hist);return out}
let n=0;for(const j of snaps){const nu=boot('../index.html');nu.store['saturday-dynasty-v1']=j;const s=nu.ctx.__T;
 s.S=s.loadLocal();if(!s.S)throw new Error('save did not load');if(s.S.v!==2)throw new Error('not upgraded');
 const S=s.S;ok(S.T.length===40,'v1 league stays 40 teams until the next season');ok(S.T.every(t=>t.m===''),'mascots dropped');
 ok(S.T[7].n==='Lakeside Tech','custom name kept');ok(S.T.every((t,i)=>i===7||!defaultNames.includes(t.n)),'v1 names replaced');
 const tx=viewText(s);const m=tx.match(bad);ok(!m,'mascot left in views/news: '+(m&&m[0])+' … '+(m&&tx.slice(Math.max(0,m.index-80),m.index+40)));
 for(const d of defaultNames){const i=tx.indexOf(d);ok(i<0,'v1 default school name left: '+d+' … '+tx.slice(Math.max(0,i-100),i+40))}
 if(S.live){s.act('fin');s.act('done')}
 const yr=S.yr;let g=0;while(s.S.yr===yr&&g++<200){if(s.S.ph==='off'){if(s.S.off.step<s.offSteps().length-1)s.act('next');else s.act('stay');continue}if(s.uGame())s.act('sim');else s.completeRound()}
 ok(s.S.yr===yr+1,'finished the old season');
 ok(s.S.T.length===137&&s.confs().length===10&&s.S.lgv>=2,'league is the real 137-school league after the next season starts');
 ok(s.S.sch.length===14&&s.S.ph==='reg','new calendar');ok(s.S.T[7].n==='Lakeside Tech','custom name survives expansion');
 // play the whole expanded season through the 12-team playoff
 const y2=s.S.yr;let saw=0;g=0;while(s.S.yr===y2&&g++<300){if(s.S.ph==='p1'&&!saw){saw=1;ok(s.S.seed.length===12,'12-team field after expansion')}if(s.S.ph==='off'){if(s.S.off.step<s.offSteps().length-1)s.act('next');else s.act('stay');continue}if(s.uGame())s.act('sim');else s.completeRound()}
 ok(saw&&s.S.yr===y2+1,'expanded season completed');
 const tx2=viewText(s);ok(!bad.test(tx2),'no mascots after a full expanded season');n++}
console.log('v1 saves loaded and played on:',n+'/'+snaps.length);
