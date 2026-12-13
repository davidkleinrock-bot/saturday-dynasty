/* ---------- league sliders (v2) ----------
   Five plain sliders in league settings. Each is a 0-4 step stored in S.set (keys live in SET0 in
   15-program.js, so the settings upgrade there fills them for old saves); 2 = Standard.
   At Standard every helper returns a neutral value (x1, +0), so the sim is unchanged.
     ups   Upsets            how much the ratings gap between two teams counts (play() in 30-engine.js)
     inj   Injuries          chance of practice and game injuries (35-roster.js)
     riv   Recruiting rivals how fast other schools build interest with prospects (50-recruiting.js)
     grow  Player growth     practice, game and offseason development (growthMult in 35-roster.js)
     agg   CPU aggression    other teams' fourth-down tries and deep shots (autoOff / goCall in 30-engine.js)
   Helpers: slMul(k), slEdge(o,d), slAgg(g), slCard(). SLD.off=1 bypasses every slider (tests). */
const SLN=['Low','Reduced','Standard','Raised','High'];
const SLD={off:0,keys:['ups','inj','riv','grow','agg'],
  ups:{n:'Upsets',m:[1.6,1.28,1,.78,.58],h:['Favourites almost always hold serve','Favourites win a little more often','Upsets happen at the normal rate','Underdogs bite a little more often','Any given Saturday, anyone can lose']},
  inj:{n:'Injuries',m:[.4,.7,1,1.4,1.9],h:['Players rarely get hurt','Fewer injuries than normal','A normal season of knocks','More injuries than normal','Depth gets tested every week']},
  riv:{n:'Recruiting rivals',m:[.8,.9,1,1.1,1.22],h:['Other schools recruit slowly','Other schools ease off a little','Other schools recruit at full pace','Other schools push harder','Every prospect is a street fight']},
  grow:{n:'Player growth',m:[.7,.85,1,1.15,1.3],h:['Players improve slowly','Players improve a little slower','Players improve at the normal pace','Players improve a little faster','Players improve quickly']},
  agg:{n:'CPU aggression',m:[.55,.8,1,1.3,1.7],d:[-1,0,0,1,2],f:[-15,-6,0,8,15],h:['Other coaches punt and play it safe','Other coaches are a little cautious','Other coaches call it by the book','Other coaches gamble a little more','Other coaches go for it and throw deep']}};
const slLv=k=>{if(SLD.off)return 2;const v=+setting(k);return v>=0&&v<=4&&v===Math.round(v)?v:2};
const slMul=k=>SLD[k].m[slLv(k)];
// Upsets: scales the gap between the two teams' overall ratings. Both offences get the same shift with
// opposite signs, so league scoring stays level while the better team's edge grows or shrinks.
function slEdge(o,d){const k=slMul('ups');if(k===1)return 0;const a=T(o),b=T(d);return (a.off+a.def-b.off-b.def)/20*(k-1)}
const SL_AGG0={d:0,f:0,deep:1};
function slAgg(g){const l=slLv('agg');if(l===2||!S||g.pos===S.u)return SL_AGG0;const A=SLD.agg;return {d:A.d[l],f:A.f[l],deep:A.m[l]}}
onUpgrade(S=>{S.set??={};for(const k of SLD.keys){const v=+S.set[k];if(!(v>=0&&v<=4&&v===Math.round(v)))S.set[k]=2}});
function slCard(){
  return `<h2>Sliders</h2><div class="card sl-card">${SLD.keys.map(k=>{const D=SLD[k],v=slLv(k);
    return `<label class="sl-row"><span class="sl-top"><b>${D.n}</b><em class="${v===2?'':'on'}" data-slv="${k}">${SLN[v]}</em></span><input class="sl-in" type="range" min="0" max="4" step="1" value="${v}" data-sl="${k}" aria-label="${D.n}" aria-valuetext="${SLN[v]}" style="--p:${v*25}%"><small data-slh="${k}">${D.h[v]}</small></label>`}).join('')}
  <p class="mu sm" style="margin:10px 0 0">Standard is how the game is tuned. Sliders shape the whole league from the next snap on.</p></div>`}
const SLCSS=`.sl-card{padding-top:4px;padding-bottom:12px}.sl-row{display:block;padding:10px 0 8px;border-top:1px solid var(--ln)}.sl-row:first-child{border-top:0}
.sl-top{display:flex;align-items:baseline;justify-content:space-between;gap:10px}.sl-top b{font:800 16px/1 var(--d);text-transform:uppercase;letter-spacing:.03em}
.sl-top em{font:800 14px/1 var(--d);font-style:normal;text-transform:uppercase;letter-spacing:.05em;color:var(--mu)}.sl-top em.on{color:var(--gold)}
.sl-row small{display:block;font-size:12.5px;color:var(--mu)}
.sl-in{-webkit-appearance:none;appearance:none;display:block;width:100%;height:44px;margin:0;background:transparent;touch-action:pan-y;cursor:pointer}
.sl-in::-webkit-slider-runnable-track{height:8px;border-radius:4px;border:1px solid var(--ln2);background:linear-gradient(90deg,var(--mu) var(--p),var(--pn3) var(--p))}
.sl-in::-moz-range-track{height:8px;border-radius:4px;border:1px solid var(--ln2);background:linear-gradient(90deg,var(--mu) var(--p),var(--pn3) var(--p))}
.sl-in::-webkit-slider-thumb{-webkit-appearance:none;width:28px;height:28px;margin-top:-11px;border-radius:50%;background:#fff;border:3px solid var(--mu2);box-shadow:0 2px 8px rgba(0,0,0,.5)}
.sl-in::-moz-range-thumb{width:22px;height:22px;border-radius:50%;background:#fff;border:3px solid var(--mu2);box-shadow:0 2px 8px rgba(0,0,0,.5)}
.sl-in:focus-visible{outline:2px solid var(--gold);outline-offset:2px;border-radius:8px}`;
if(typeof document!=='undefined'&&document.head&&document.createElement){const st=document.createElement('style');st.textContent=SLCSS;document.head.appendChild(st);
  // dragging updates the label in place; letting go stores the value (the existing 'set' action saves and re-renders)
  document.addEventListener('input',e=>{const t=e.target,k=t&&t.dataset&&t.dataset.sl;if(!k||!SLD[k])return;const v=cl(+t.value||0,0,4);t.style.setProperty('--p',v*25+'%');
    const a=document.querySelector(`[data-slv="${k}"]`),h=document.querySelector(`[data-slh="${k}"]`);if(a){a.textContent=SLN[v];a.className=v===2?'':'on'}if(h)h.textContent=SLD[k].h[v]});
  document.addEventListener('change',e=>{const t=e.target,k=t&&t.dataset&&t.dataset.sl;if(!k||!SLD[k])return;act('set',k+':'+cl(Math.round(+t.value||0),0,4))});
}else if(typeof globalThis!=='undefined')globalThis.__SL=SLD; // headless tests: the bypass switch and the tables
