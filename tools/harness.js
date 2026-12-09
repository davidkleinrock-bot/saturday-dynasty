// Loads the game's <script> from an HTML file into a fresh VM context (no DOM) and returns the __T test hook.
const fs=require('fs'),vm=require('vm');
function load(file,seed){
  const html=fs.readFileSync(file,'utf8');
  const js=html.slice(html.indexOf('<script>')+8,html.lastIndexOf('</script>'));
  const store={};
  let s=seed||12345;const rand=()=>{s=(s*16807)%2147483647;return (s-1)/2147483646};
  const ctx={console,Math:Object.create(Math),Date,JSON,setTimeout:()=>0,clearTimeout:()=>{},Promise,
    localStorage:{getItem:k=>k in store?store[k]:null,setItem:(k,v)=>{store[k]=String(v)},removeItem:k=>{delete store[k]}},
    btoa:x=>Buffer.from(x,'binary').toString('base64'),atob:x=>Buffer.from(x,'base64').toString('binary'),
    escape,unescape,encodeURIComponent,decodeURIComponent};
  ctx.Math.random=rand;ctx.globalThis=ctx;
  vm.createContext(ctx);vm.runInContext(js,ctx,{filename:file});
  const T=ctx.__T;if(!T)throw new Error('no __T hook');T.__store=store;T.__ctx=ctx;return T;
}
module.exports={load};
