/* ---------- teams & players ---------- */
const T=id=>S.T[id];
/* Schools go by name only: tm() is kept for old call sites and is the same as tn(). */
const tn=id=>esc(T(id).n), tm=tn;
/* Home recruiting region (index into REG). Old saves used the conference index. */
const teamRg=id=>{const t=T(id);return t.rg??t.cf};
const ovr=id=>Math.round((T(id).off+T(id).def)/2);
const pstar=pr=>cl(Math.round((pr-46)/9),1,5);
const grade=v=>v>=92?'A+':v>=86?'A':v>=81?'B+':v>=76?'B':v>=71?'C+':v>=66?'C':'D';
const stars=n=>'★'.repeat(n)+'<span style="opacity:.25">'+'★'.repeat(5-n)+'</span>';
function lum(h){const n=parseInt(h.slice(1),16),r=(n>>16)/255,g=(n>>8&255)/255,b=(n&255)/255;const f=c=>c<=.03928?c/12.92:((c+.055)/1.055)**2.4;return .2126*f(r)+.7152*f(g)+.0722*f(b)}
const txtOn=h=>{try{return lum(h)>.38?'#0b130f':'#ffffff'}catch(e){return '#fff'}};
function badge(id,sz){const t=T(id),fg=txtOn(t.c1),ab=esc(t.ab);const fs=ab.length>3?17:21,tl=t.ab.length>3?' textLength="44" lengthAdjust="spacingAndGlyphs"':'';return `<svg class="badge" width="${sz}" height="${Math.round(sz*1.15)}" viewBox="0 0 60 69" aria-hidden="true"><path d="M30 2 56 10v24c0 17-11 27-26 33C15 61 4 51 4 34V10Z" fill="${esc(t.c1)}" stroke="${esc(t.c2)}" stroke-width="4"/><path d="M30 8 50 14v20c0 13-8 21-20 26" fill="none" stroke="#fff" stroke-opacity=".14" stroke-width="3"/><text x="30" y="${fs>18?42:41}" text-anchor="middle" font-family="Saira Condensed,Arial Narrow,sans-serif" font-weight="800" font-size="${fs}"${tl} fill="${fg}">${ab}</text></svg>`}
function newPlayer(p,o,y){o=cl(Math.round(o),38,96);const x=R();return{i:++S.pid,f:pick(FN),l:pick(LN),p,y,o,pt:cl(o+ri(2,20),o,99),st:cl(Math.round((o-44)/8),1,5),dv:x<.15?0:x<.85?1:2,s:{},c:{}}}
function genRoster(t){const r=[];for(const p of POS)for(let i=0;i<NEED[p];i++){const base=OW[p]?t.off:DW[p]?t.def:Math.max(60,t.off-4);const st=i<START[p];r.push(newPlayer(p,base+(st?rf(-5,5):rf(-17,-6)),ri(1,4)))}return r}
function starters(p){return plActive(p).slice(0,START[p])} /* depth chart, injuries and redshirts: 33-players.js */
const avgO=a=>a.length?a.reduce((s,x)=>s+x.o,0)/a.length:40;
function calcUR(){let off=0,def=0;for(const p in OW)off+=OW[p]*avgO(starters(p));for(const p in DW)def+=DW[p]*avgO(starters(p));S.ur={off:Math.round(off),def:Math.round(def),k:avgO(starters('K')),p:avgO(starters('P'))};T(S.u).off=S.ur.off;T(S.u).def=S.ur.def}
const tK=id=>id===S.u?S.ur.k:72;

