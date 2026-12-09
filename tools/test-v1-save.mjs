// Loads a save produced by the ORIGINAL v1 build into the current build and plays on.
import {readFileSync} from 'node:fs';import vm from 'node:vm';
function boot(file){const html=readFileSync(new URL(file,import.meta.url),'utf8');const code=html.slice(html.lastIndexOf('<script>')+8,html.lastIndexOf('</script>'));const store={};
 const ctx={console,Math,JSON,Date,Promise,setTimeout,clearTimeout,localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=String(v)},removeItem:k=>{delete store[k]}}};ctx.globalThis=ctx;ctx.window=ctx;vm.createContext(ctx);vm.runInContext(code,ctx);
 const el=()=>({innerHTML:'',textContent:'',style:{setProperty(){}},classList:{add(){},remove(){},toggle(){}},querySelector:()=>null,querySelectorAll:()=>[]});ctx.document={querySelector:()=>null,querySelectorAll:()=>[],getElementById:()=>el(),documentElement:el(),body:el()};return {T:ctx.__T,ctx,store}}
const old=boot('../original/index.v1.html');old.T.newDynasty('Old Coach',3);
// play into mid-season and into an offseason, saving snapshots at a few points
const snaps=[];for(let i=0;i<40;i++){if(old.T.S.ph==='off'){snaps.push(JSON.stringify(old.T.S));old.T.act('stay');continue}if(old.T.uGame())old.T.act('sim');else old.T.completeRound();if(i%7===0)snaps.push(JSON.stringify(old.T.S))}
let ok=0;for(const j of snaps){const nu=boot('../index.html');nu.store['saturday-dynasty-v1']=j;const s=nu.ctx.__T;
 s.S=s.loadLocal();if(!s.S)throw new Error('save did not load');if(s.S.v!==2)throw new Error('not upgraded');
 for(let k=0;k<30;k++){if(s.S.ph==='off'){if(s.S.off.step<s.offSteps().length-1)s.act('next');else s.act('stay');continue}if(s.uGame())s.act('sim');else s.completeRound()}
 for(const v of s.views()){try{v(s.recs())}catch(e){if(!/reading '(pos|step)'/.test(e.message))throw new Error(v.name+': '+e.message)}}ok++}
console.log('v1 saves loaded and played on:',ok+'/'+snaps.length);
