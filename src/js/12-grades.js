/* ---------- school grades (shared API) ----------
   Every school carries letter grades that recruits and players care about. Grades are
   computed live from team state (0-100 numbers), so they move as the program wins or slides.
   Public API (used by recruiting, roster happiness, the school picker and My School):
     GRADES                 ordered list of {k,n,h} (76-school.js moves academics, campus, tradition and crowd each rollover)
     gradeNum(id,k,ctx)     0-100 value of grade k for team id (ctx: optional prospect/player, for
                            per-person grades such as playing time and close to home)
     gradeLetter(v)         0-100 -> 'D-'..'A+'
     teamPrestige(id)       0-5 stars (half stars allowed), rolled up from the grades
   Features may add inputs to a grade with gradeMods[k].push((id,ctx)=>delta). */
const GRADES=[
  {k:'pt',n:'Playing time',h:'Chance to start early at his position'},
  {k:'win',n:'Winning now',h:'Ranking and recent results'},
  {k:'trad',n:'Tradition',h:'Prestige built over years'},
  {k:'pro',n:'Path to the pros',h:'Track record of developing pros'},
  {k:'brand',n:'TV spotlight',h:'TV games, rankings and buzz'},
  {k:'atm',n:'Game-day crowd',h:'Crowd, rivalry and home record'},
  {k:'fac',n:'Facilities',h:'Training, locker room and stadium upgrades'},
  {k:'aca',n:'Academics',h:'Classes, tutoring and graduation. Moves with the classroom score and school investments'},
  {k:'camp',n:'Campus life',h:'Student life, the student section and the campus'},
  {k:'conf',n:'League strength',h:'Strength of the league'},
  {k:'cpres',n:'Coach reputation',h:'Your reputation'},
  {k:'stab',n:'Staff stability',h:'Job security and tenure'},
  {k:'home',n:'Close to home',h:'Same region as the recruit'},
];
/* Four pillars: how the game groups the grades on screen. Keys and gradeNum() are unchanged, so saves and
   features that read single grades are unaffected. pillarNum averages a pillar's school-wide grades
   (playing time and close to home only count when a person is given). */
const PILLARS=[{k:'win',n:'Win',h:'Results, tradition and league',ks:['win','trad','conf']},
  {k:'grow',n:'Grow',h:'Snaps, the pro path and facilities',ks:['pt','pro','fac']},
  {k:'shine',n:'Shine',h:'Spotlight, crowd and coach',ks:['brand','atm','cpres']},
  {k:'belong',n:'Belong',h:'Classes, campus, home and stability',ks:['aca','camp','home','stab']}];
const pillarOf=k=>PILLARS.find(p=>p.ks.includes(k))||PILLARS[0];
const pillarKs=(pk,ctx)=>pk.ks.filter(k=>ctx||(k!=='pt'&&k!=='home'));
function pillarNum(id,pk,ctx){const ks=pillarKs(pk,ctx);return Math.round(ks.reduce((s,k)=>s+gradeNum(id,k,ctx),0)/ks.length)}
const gradeMods={};
function gradeLetter(v){const L=['D-','D','D+','C-','C','C+','B-','B','B+','A-','A','A+'];return L[cl(Math.floor((cl(v,0,100)-40)/5.2),0,11)]}
function gradeNum(id,k,ctx){const t=T(id),u=id===S.u,rk=(S.rk&&S.rk[id])||99,c=S.coach||{};let v=60;
  switch(k){
    case'pt':{if(!ctx||!ctx.p)return 60;if(!u)return cl(55+(70-t.pr)*.8,30,95);const n=S.ros.filter(x=>x.p===ctx.p&&x.y<4&&x.o>=(ctx.o||60)-3).length;v=95-n*14;break}
    case'win':v=rk<=4?97:rk<=10?90:rk<=25?80:44+t.pr*.45;break;
    case'trad':v=t.trad??(30+t.pr*.75);break;
    case'pro':v=36+t.pr*.62+(u?(c.rep||0)*.06:0);break;
    case'brand':v=38+t.pr*.5+(rk<=25?(26-rk)*.6:0);break;
    case'atm':v=t.atm??(34+t.pr*.62);break;
    case'fac':v=34+(t.fac||3)*12;break;
    case'aca':v=t.acaN??(36+(t.aca||3)*12);break;
    case'camp':v=t.camp??(46+((id*37)%45));break;
    case'conf':{const cf=t.cf===CF_IND?[t]:S.T.filter(x=>x.cf===t.cf);v=cf.reduce((a,x)=>a+x.pr,0)/cf.length*1.05+8;break}
    case'cpres':v=u?30+(c.rep||0)*.68:40+t.pr*.5;break;
    case'stab':v=u?28+(c.sec||50)*.45+Math.min(c.ten||0,8)*3:60;break;
    case'home':{if(!ctx||ctx.rg==null)return 60;v=ctx.rg===(t.rg??t.cf)?92:52;break}
  }
  for(const f of gradeMods[k]||[])v+=f(id,ctx)||0;
  return Math.round(cl(v,20,99));
}
function teamPrestige(id){const ks=['win','trad','pro','brand','atm','fac','conf'];const a=ks.reduce((s,k)=>s+gradeNum(id,k),0)/ks.length;return cl(Math.round((a-45)/9*2)/2,0.5,5)}
