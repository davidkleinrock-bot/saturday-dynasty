// Save transfer (src/js/82-transfer.js): export -> import round trips at several phases, a v1 save from the
// original build, the older plain save code, both the gzip and the plain code path, and bad input.
import {readFileSync} from 'node:fs';import vm from 'node:vm';
function boot(file,gz=true){const html=readFileSync(new URL(file,import.meta.url),'utf8');const code=html.slice(html.lastIndexOf('<script>')+8,html.lastIndexOf('</script>'));const store={};
 const ctx={console,Math,JSON,Date,Promise,setTimeout,clearTimeout,Uint8Array,localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=String(v)},removeItem:k=>{delete store[k]}}};
 if(gz){ctx.CompressionStream=CompressionStream;ctx.DecompressionStream=DecompressionStream}
 ctx.globalThis=ctx;ctx.window=ctx;vm.createContext(ctx);vm.runInContext(code,ctx);
 const el=()=>({innerHTML:'',textContent:'',style:{setProperty(){}},classList:{add(){},remove(){},toggle(){}},querySelector:()=>null,querySelectorAll:()=>[]});ctx.document={querySelector:()=>null,querySelectorAll:()=>[],getElementById:()=>el(),documentElement:el(),body:el()};return {T:ctx.__T,X:ctx.__XF,ctx,store}}
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m)};
const sim=(T,n)=>{for(let i=0;i<n;i++){const s=T.S;if(s.live){T.act('fin');T.act('done');continue}if(s.ph==='off'){if(s.off.step<T.offSteps().length-1)T.act('next');else T.act('stay');continue}if(T.uGame())T.act('sim');else T.completeRound()}};
// 1) snapshots from the current build at several phases
const A=boot('../index.html');A.T.newDynasty('Transfer Coach',5);
const snaps=[['new',JSON.stringify(A.T.S)]];let last=A.T.S.ph;
for(let i=0;i<120&&snaps.length<10;i++){if(i>=2&&!snaps.some(s=>s[0]==='live')){const gm=A.T.uGame();if(gm){const g=A.T.newGame(gm.h,gm.a);g.lab='Live';for(let k=0;k<40&&!g.over;k++)A.T.play(g,A.T.autoOff(g),A.T.autoDef(g));A.T.S.live=g;snaps.push(['live',JSON.stringify(A.T.S)]);A.T.S.live=null}}sim(A.T,1);const ph=A.T.S.ph;if(ph!==last){snaps.push([ph+'@'+A.T.S.yr,JSON.stringify(A.T.S)]);last=ph}}
// 2) v1 saves from the original build (patterns of test-v1-save.mjs)
const O=boot('../original/index.v1.html');O.T.newDynasty('Old Coach',3);O.T.S.T[7].n='Lakeside Tech';
snaps.push(['v1 reg',JSON.stringify(O.T.S)]);for(let i=0;i<40&&O.T.S.ph!=='po1';i++){if(O.T.uGame())O.T.act('sim');else O.T.completeRound()}snaps.push(['v1 '+O.T.S.ph,JSON.stringify(O.T.S)]);
const phases=new Set(snaps.map(s=>JSON.parse(s[1]).ph));ok(snaps.some(s=>JSON.parse(s[1]).live),'a live-game snapshot');ok(phases.has('reg')&&phases.has('off')&&[...phases].some(p=>/^p|^po/.test(p)),'snapshots cover regular season, postseason and offseason: '+[...phases]);
let n=0;
for(const gz of [true,false]){const B=boot('../index.html',gz);
 for(const [name,j] of snaps){const src=JSON.parse(j);
  const code=await B.X.encodeSave(src);ok(code.startsWith(gz?'SD1g.':'SD1j.'),name+': code prefix '+code.slice(0,5));ok(/^SD1[gj]\.[A-Za-z0-9_-]+$/.test(code),name+': base64url only');
  const back=await B.X.decodeSave(code);ok(JSON.stringify(back)===j,name+': decoded save equals the export');
  const wrapped=code.replace(/(.{76})/g,'$1\n');ok(JSON.stringify(await B.X.decodeSave('  '+wrapped+'\n'))===j,name+': line-wrapped code still decodes');
  const up=B.X.xfCheck(back);ok(up&&up.v===2,name+': import accepted and upgraded');
  if(src.v===2)ok(JSON.stringify(up)===JSON.stringify(B.X.xfCheck(src)),name+': import equals a direct upgrade');
  // what import saves is what loads next time, and it plays on
  const C=boot('../index.html');C.store['saturday-dynasty-v1']=JSON.stringify(up);C.T.S=C.T.loadLocal();ok(C.T.S&&C.T.S.u===src.u&&C.T.S.yr===src.yr,name+': imported save loads');
  ok(JSON.stringify(C.T.S)===JSON.stringify(up),name+': reload is identical to the import');sim(C.T,6);ok(C.T.S.v===2,name+': plays on');n++}
 if(gz)console.log('gzip code for a fresh dynasty:',(await B.X.encodeSave(JSON.parse(snaps[0][1]))).length,'chars vs',snaps[0][1].length,'JSON');}
// 3) a gzip code opened where there is no DecompressionStream says so; plain codes always work
{const G=boot('../index.html',true),P=boot('../index.html',false),j=snaps[0][1];const gc=await G.X.encodeSave(JSON.parse(j));
 let msg='';try{await P.X.decodeSave(gc)}catch(e){msg=e.message}ok(/newer browser/.test(msg),'gzip code without DecompressionStream: '+msg);
 ok(JSON.stringify(await G.X.decodeSave(await P.X.encodeSave(JSON.parse(j))))===j,'plain code opens anywhere')}
// 4) the older save code (Program > Settings > Save file: btoa of UTF-8 JSON) and raw JSON still import
{const B=boot('../index.html'),s=JSON.parse(snaps[2][1]);s.T[s.u].n='Café Ünion';const j=JSON.stringify(s);const legacy=Buffer.from(j,'utf8').toString('base64');
 ok(JSON.stringify(await B.X.decodeSave(legacy))===j,'older save code imports (with non-ASCII names)');ok(JSON.stringify(await B.X.decodeSave(j))===j,'raw JSON imports');
 const c=await B.X.encodeSave(s);ok((await B.X.decodeSave(c)).T[s.u].n==='Café Ünion','non-ASCII survives the new code')}
// 5) junk is refused, never thrown at the user unhandled
{const B=boot('../index.html');for(const bad of ['','hello there','SD1g.!!!!','SD1j.'+Buffer.from('{"v":9}').toString('base64url'),'{"a":1}']){
  let o=null,err='';try{o=await B.X.decodeSave(bad)}catch(e){err=e.message}ok(err||!B.X.xfCheck(o),'refused: '+JSON.stringify(bad).slice(0,30))}}
console.log('transfer round trips:',n,'(gzip and plain) across',[...new Set(snaps.map(s=>s[0]))].join(', '));
