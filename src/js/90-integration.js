/* ---------- integration: wires feature modules together ---------- */
/* Coach abilities that boost recruiting (from the coach module, if present). Positive gains only; losses are not amplified. */
function cxFx(k){try{return typeof coachFx==='function'?(+coachFx(k)||0):0}catch(e){return 0}}
const cxBoost=(v,k)=>v>0?v*(1+cxFx(k)):v;
function pitchGain(p,k,hard){return cxBoost(pitchGain0(p,k,hard),'pitch')}
function visitGain(p,gm,vis){return cxBoost(visitGain0(p,gm,vis),'visit')}
/* Recruit motivations read the program's real school grades. */
if(typeof schoolGrade==='function')for(const k in RG)RG[k]=(id,p)=>schoolGrade(id,k,p);
