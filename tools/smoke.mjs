// Headless smoke test: runs the game's script in Node (no DOM) via the globalThis.__T test hook.
// Usage: node tools/smoke.mjs [seasons]
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const code=html.slice(html.lastIndexOf('<script>')+8,html.lastIndexOf('</script>'));
const store={};
const ctx={console,Math,JSON,Date,Promise,setTimeout,clearTimeout,Object,Array,String,Number,Set,Map,
  localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=String(v)},removeItem:k=>{delete store[k]}}};
ctx.globalThis=ctx;ctx.window=ctx;
vm.createContext(ctx);vm.runInContext(code,ctx);
// After boot (which took the no-DOM path), give render() a tiny inert DOM.
const el=()=>({innerHTML:'',textContent:'',style:{setProperty(){}},classList:{add(){},remove(){},toggle(){}},scrollTop:0,querySelector:()=>null,querySelectorAll:()=>[]});
ctx.document={querySelector:()=>null,querySelectorAll:()=>[],getElementById:()=>el(),documentElement:el(),body:el()};
const T=ctx.__T;if(!T)throw new Error('no __T hook');
export {T,ctx,store};
if(import.meta.url===`file://${process.argv[1]}`){
  const n=+(process.argv[2]||3);
  T.newDynasty('Test Coach',0);
  let guard=0;
  for(let y=0;y<n;y++){
    const yr=T.S.yr;
    while(T.S.yr===yr&&guard++<5000){
      if(T.S.ph==='off'){if(T.S.off.step<4)T.act('next');else T.act('stay');continue}
      const g=T.uGame();if(g){T.act('sim');continue}
      T.completeRound();
    }
    const rc=T.recs()[T.S.u];console.log('season',yr,'done',rc.w+'-'+rc.l,'phase',T.S.ph);
  }
  for(const v of T.views()){try{v(T.recs())}catch(e){if(!/live|g is/.test(e.message))console.log('view error',v.name,e.message)}}
  console.log('OK');
  await import('./test-program.mjs');
}
