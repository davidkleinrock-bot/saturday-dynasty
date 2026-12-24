/* ---------- save transfer: export / import a dynasty as a code or a .sdsave file ----------
   Code format: 'SD1g.' + base64url(gzip(JSON)) when the browser has CompressionStream, else 'SD1j.' + base64url(JSON).
   Import also takes the older plain save code (Program > Settings > Save file) and raw JSON. An imported save goes
   through okSave() and upgradeSave(), adds it as a new dynasty (the open one is kept in the Dynasty menu, 83-slots.js), then saves the normal way (localStorage key
   unchanged, plus the cloud save). UI: a card in Program > Settings (xferCard) and a button on the title screen
   (xferStart); both open one import sheet that lives outside #app. Buttons use data-xf (own click listener),
   so act() is untouched. Node: encode/decode are exported as globalThis.__XF for tools/test-transfer.mjs. */
const XF_B64='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const xfU8=b=>{const u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i)&255;return u};
const xfBin=u=>{let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return s};
function xfEnc64(u){let o='',i=0;for(;i+2<u.length;i+=3){const n=u[i]<<16|u[i+1]<<8|u[i+2];o+=XF_B64[n>>18&63]+XF_B64[n>>12&63]+XF_B64[n>>6&63]+XF_B64[n&63]}
  const r=u.length-i;if(r===1){const n=u[i]<<16;o+=XF_B64[n>>18&63]+XF_B64[n>>12&63]}else if(r===2){const n=u[i]<<16|u[i+1]<<8;o+=XF_B64[n>>18&63]+XF_B64[n>>12&63]+XF_B64[n>>6&63]}return o}
function xfDec64(s){s=s.replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');if(/[^A-Za-z0-9_-]/.test(s))throw new Error('bad');const L=s.length,out=new Uint8Array(Math.floor(L*3/4));let j=0,acc=0,bits=0;
  for(let i=0;i<L;i++){acc=acc<<6|XF_B64.indexOf(s[i]);bits+=6;if(bits>=8){bits-=8;out[j++]=acc>>bits&255}}return out.subarray(0,j)}
const xfGzOK=()=>typeof CompressionStream==='function'&&typeof DecompressionStream==='function';
async function xfPipe(u8,stream){const w=stream.writable.getWriter();w.write(u8).catch(()=>{});w.close().catch(()=>{});const rd=stream.readable.getReader(),parts=[];let n=0;
  for(;;){const {done,value}=await rd.read();if(done)break;parts.push(value);n+=value.length}const out=new Uint8Array(n);let o=0;for(const p of parts){out.set(p,o);o+=p.length}return out}
async function encodeSave(s){const raw=xfU8(unescape(encodeURIComponent(JSON.stringify(s))));
  if(xfGzOK()){try{return 'SD1g.'+xfEnc64(await xfPipe(raw,new CompressionStream('gzip')))}catch(e){}}return 'SD1j.'+xfEnc64(raw)}
// text -> parsed save object (not yet checked). Throws an Error with a message fit for a toast.
async function decodeSave(text){const t=String(text||'').trim();if(!t)throw new Error('Paste a save code first');
  if(t[0]==='{'){try{return JSON.parse(t)}catch(e){throw new Error("That save file couldn't be read")}}
  const c=t.replace(/\s+/g,''),m=/^SD1([gj])\.(.+)$/.exec(c);let bin;
  try{if(m){let u=xfDec64(m[2]);if(m[1]==='g'){if(!xfGzOK())throw new Error('old');u=await xfPipe(u,new DecompressionStream('gzip'))}bin=xfBin(u)}
    else bin=xfBin(xfDec64(c)); // the older save code: base64 of the UTF-8 JSON
    return JSON.parse(decodeURIComponent(escape(bin)))}
  catch(e){if(e&&e.message==='old')throw new Error('This code needs a newer browser to open');throw new Error("That code didn't work. Check it was copied in full")}}
// a parsed save -> an upgraded copy ready to play, or null
function xfCheck(o){try{if(!okSave(o)||!Array.isArray(o.T)||o.T.length<40)return null;return upgradeSave(JSON.parse(JSON.stringify(o)))}catch(e){return null}}
if(typeof document==='undefined')globalThis.__XF={encodeSave,decodeSave,xfCheck};
/* ----- UI ----- */
const XF={code:'',at:-1,busy:0,pend:null};
const xfSum=s=>{try{const t=s.T[s.u];return esc(t.n)+' · '+esc(String(s.yr))+(s.coach&&s.coach.n?' · '+esc(s.coach.n):'')}catch(e){return 'A dynasty'}};
const XF_CSS=`.xf p{margin:0 0 12px}.xf-b{display:grid;grid-template-columns:1fr 1fr;gap:8px}.xf-b .btn{min-height:46px;padding:0 10px}.xf-b .full{grid-column:1/-1}
.xf textarea,#xf-sheet textarea{width:100%;min-height:96px;resize:vertical;font:13px/1.35 ui-monospace,Menlo,monospace;color:#f2f6f3;background:#0c1210;border:1px solid #33463e;border-radius:12px;padding:10px;word-break:break-all}
.xf-start{margin:16px 0 4px;padding:12px 14px;border:1px dashed #33463e;border-radius:16px;display:flex;align-items:center;gap:12px}.xf-start p{margin:0;flex:1}.xf-start .btn{flex:none}
#xf-sheet{position:fixed;inset:0;z-index:40;display:flex;align-items:flex-end;justify-content:center;background:rgba(2,5,4,.72)}
#xf-sheet .xf-in{width:100%;max-width:520px;max-height:min(82vh,calc(100vh - 120px));overflow:auto;overscroll-behavior:contain;background:linear-gradient(180deg,#18231f,#111917);border:1px solid #33463e;border-bottom:0;border-radius:20px 20px 0 0;padding:8px 16px calc(16px + env(safe-area-inset-bottom,0px));color:#f2f6f3;font:15px/1.4 Barlow,system-ui,sans-serif}
#xf-sheet h3{margin:0 0 6px;font:800 24px/1 'Saira Condensed','Arial Narrow',sans-serif;text-transform:uppercase}#xf-sheet .row{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}
#xf-sheet .btn{width:100%}#xf-sheet .msg{min-height:20px;margin:8px 0 0;color:#ff7a6b;font-weight:600}#xf-sheet .who{margin:10px 0;padding:10px 12px;border-radius:12px;background:#0c1210;border:1px solid #26352f}
#xf-sheet .who span{display:block;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:#97aba1}#xf-sheet .danger{background:#a4161a;border-color:#a4161a;color:#fff}
.xf-file{position:relative;overflow:hidden}.xf-file input{position:absolute;inset:0;opacity:0;width:100%;height:100%;cursor:pointer}`;
const xfStyle=()=>{if(typeof document!=='undefined')offCss('xf-css',XF_CSS)};
function xfPrep(){if(!S||XF.at===S.at||XF.busy)return;const at=S.at;XF.busy=1;encodeSave(S).then(c=>{XF.code=c;XF.at=at}).catch(()=>{}).finally(()=>{XF.busy=0})}
// Program > Settings card (one hook line in setSeg, 92-program-views.js)
function xferCard(){if(!S)return '';xfStyle();if(typeof setTimeout!=='undefined'&&typeof document!=='undefined')setTimeout(xfPrep,0);const sh=typeof navigator!=='undefined'&&typeof navigator.share==='function';
  return `<h2>Move your dynasty</h2><div class="card xf"><p class="mu sm">Take ${esc(T(S.u).n)} to another phone or browser, or keep a spare copy. The code or file holds your whole dynasty.</p>
  <div class="xf-b">${sh?'<button class="btn" data-xf="share">Share save</button>':''}<button class="btn" data-xf="copy">Copy code</button><button class="btn ${sh?'full':''}" data-xf="dl">Download file</button><button class="btn full" data-xf="open">Import a save</button></div>
  <textarea id="xf-out" readonly spellcheck="false" aria-label="Save code" style="display:none;margin-top:10px"></textarea></div>
  ${typeof offCanSW==='function'&&offCanSW()?`<h2>App version</h2><div class="card xf"><p class="mu sm">Version ${esc(offVer())}. Updates arrive on their own when you open the game with a good connection; tap below to check now. Your dynasty stays.</p><div class="xf-b"><button class="btn full" data-xf="upd">Check for update</button></div></div>`:''}`}
// title screen entry (one hook line in setupBody, 92-program-views.js)
function xferStart(){xfStyle();return `<div class="xf-start"><p class="mu sm">Moving from another phone? Bring your dynasty with you.</p><button class="btn" data-xf="open">Import a save</button></div>`}
async function xfCode(){if(S&&XF.at===S.at&&XF.code)return XF.code;const c=await encodeSave(S);XF.code=c;XF.at=S.at;return c}
const xfName=()=>{const t=T(S.u);return (String(t.n||'dynasty').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'dynasty')+'-'+S.yr+'.sdsave'};
function xfShowCode(c){const ta=document.getElementById('xf-out');if(!ta)return;ta.style.display='block';ta.value=c;try{ta.focus();ta.select()}catch(e){}}
function xfCopy(c){try{if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(c).then(()=>toast('Save code copied'),()=>{xfShowCode(c);toast('Select the code below and copy it')});return}}catch(e){}
  xfShowCode(c);toast('Select the code below and copy it')}
async function xfExport(k){if(!S)return;const c=await xfCode().catch(()=>null);if(!c){toast("Couldn't make a save code");return}
  if(k==='copy')return xfCopy(c);
  if(k==='share'){try{await navigator.share({title:'Saturday Dynasty save',text:c})}catch(e){if(!e||e.name!=='AbortError')xfCopy(c)}return}
  if(k==='dl'){const C=typeof window!=='undefined'&&window.claude;if(C&&C.use){C.use('downloads').then(d=>{if(!d){xfCopy(c);return}return d.save({filename:xfName(),data:c}).then(()=>toast('Save file downloaded'))}).catch(()=>toast('Download cancelled'));return}
    try{const u=URL.createObjectURL(new Blob([c],{type:'application/octet-stream'})),a=document.createElement('a');a.href=u;a.download=xfName();a.rel='noopener';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);toast('Save file downloaded')}catch(e){xfCopy(c)}}}
function xfSheet(html){xfStyle();let d=document.getElementById('xf-sheet');if(!d){d=document.createElement('div');d.id='xf-sheet';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');
    d.addEventListener('click',e=>{if(e.target===d)xfClose()});document.body.appendChild(d)}d.innerHTML=`<div class="xf-in" aria-label="Import">${html}</div>`;shAfter();return d}
function xfClose(){const d=document.getElementById('xf-sheet');if(d)d.remove();XF.pend=null}
function xfOpen(msg){xfSheet(`<h3>Import a save</h3><p class="mu sm" style="margin:0 0 10px">Paste a save code, or choose a .sdsave file you exported.</p>
  <textarea id="xf-code" spellcheck="false" autocomplete="off" placeholder="Paste a save code" aria-label="Save code"></textarea><p class="msg" id="xf-msg">${esc(msg||'')}</p>
  <button class="btn pri" data-xf="imp">Import code</button><div class="row"><label class="btn xf-file">Choose file<input type="file" id="xf-file" accept=".sdsave,.txt,.json,text/plain,application/json,application/octet-stream"></label><button class="btn" data-xf="close">Cancel</button></div>`)}
const xfMsg=m=>{const e=document.getElementById('xf-msg');if(e)e.textContent=m;else toast(m)};
async function xfImport(text){let o;try{o=await decodeSave(text)}catch(e){xfMsg(e.message);return}
  const s=xfCheck(o);if(!s){xfMsg("That isn't a Saturday Dynasty save");return}
  if(!S){xfApply(s);return}
  XF.pend=s;xfSheet(`<h3>Add this dynasty?</h3><p class="mu sm" style="margin:0">It opens now. Your current dynasty is kept in the Dynasty menu.</p>
  <div class="who"><span>Current</span>${xfSum(S)}</div><div class="who"><span>Importing</span>${xfSum(s)}</div><div class="row"><button class="btn" data-xf="close">Cancel</button><button class="btn pri" data-xf="yes">Add and open</button></div>`)}
async function xfApply(s){xfClose();if(!(await slAdopt(s)))return; // the open dynasty is kept as a slot (83-slots.js)
  UI.menu=0;UI.tab='home';UI.open=null;UI.sid=null;UI.edit=null;UI.reset=0;UI.prevX=null;UI.anim=1;if(S.live)UI.intro=0;XF.at=-1;save();render();toast('Dynasty imported: '+T(S.u).n)}
function xfAct(k){if(k==='upd')return offCheckUpdate();if(k==='open')return xfOpen();if(k==='close')return xfClose();
  if(k==='imp'){const t=document.getElementById('xf-code');return xfImport(t?t.value:'')}
  if(k==='yes'){if(XF.pend){if(typeof bkRisky==='function')bkRisky('Before an import');xfApply(XF.pend)}return}
  return xfExport(k)}
if(typeof document!=='undefined'){
  document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-xf]');if(!b)return;e.preventDefault();xfAct(b.dataset.xf)});
  document.addEventListener('change',e=>{const f=e.target;if(!f||f.id!=='xf-file'||!f.files||!f.files[0])return;const r=new FileReader();r.onload=()=>xfImport(String(r.result||''));r.onerror=()=>xfMsg("That file couldn't be read");r.readAsText(f.files[0])})}
