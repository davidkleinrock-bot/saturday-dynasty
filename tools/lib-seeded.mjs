// Shared helpers for seeded headless runs: boot any build of the page in a fresh vm context with a seeded
// Math.random, play whole seasons, and fingerprint the save. Used by test-sliders.mjs and test-sfx.mjs.
import vm from 'node:vm';import {createHash} from 'node:crypto';
export function rng(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}}
// Each boot gets its own Math object, so its seeded random never leaks into another context.
export function boot(html,seed,extra={}){const code=html.slice(html.lastIndexOf('<script>')+8,html.lastIndexOf('</script>'));const store={};
  const M={};for(const k of Object.getOwnPropertyNames(Math))M[k]=Math[k];if(seed!=null)M.random=rng(seed);
  const ctx={console,Math:M,JSON,Date,Promise,setTimeout,clearTimeout,Object,Array,String,Number,Set,Map,Uint8Array,performance,
    localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=String(v)},removeItem:k=>{delete store[k]}},...extra};
  ctx.globalThis=ctx;ctx.window=ctx;vm.createContext(ctx);vm.runInContext(code,ctx);
  const el=()=>({innerHTML:'',textContent:'',style:{setProperty(){}},classList:{add(){},remove(){},toggle(){}},scrollTop:0,querySelector:()=>null,querySelectorAll:()=>[]});
  ctx.document={querySelector:()=>null,querySelectorAll:()=>[],getElementById:()=>el(),documentElement:el(),body:el()};
  if(!ctx.__T)throw new Error('no __T hook');return{T:ctx.__T,ctx,store,reseed:s=>{M.random=rng(s)}}}
// One step of "sim everything": the user's game, a bye round, or the next offseason screen.
export function step(T){const S=T.S;if(S.live){T.act('fin');T.act('done');return}
  if(S.ph==='off'){if(S.off.step<T.offSteps().length-1)T.act('next');else T.act('stay');return}
  if(T.uGame())T.act('sim');else T.completeRound()}
export function playSeasons(T,n,each){const y0=T.S.yr;let guard=0;while(T.S.yr<y0+n&&guard++<20000){const ph=T.S.ph,wk=T.S.wk;step(T);if(each)each(ph,wk)}}
export const finger=S=>{const o=JSON.parse(JSON.stringify(S));delete o.at;delete o.sid;return createHash('sha1').update(JSON.stringify(o)).digest('hex')};
