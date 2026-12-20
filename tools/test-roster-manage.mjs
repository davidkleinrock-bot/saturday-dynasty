// Roster control: release mid-season (frees a scholarship, gone from depth chart and box scores, locker-room hit,
// news), the minimum-roster blocks, redshirt / position / depth / suspension from the player page, offseason
// cut-down, and old saves (v1 at any phase) that load, upgrade idempotently and can release players.
// Usage: node tools/test-roster-manage.mjs
import {readFileSync} from 'node:fs';import {boot,step} from './lib-seeded.mjs';
const ok=(c,m)=>{if(!c){console.error('FAIL: '+m);process.exit(1)}console.log('ok   '+m)};
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const POS=['QB','RB','WR','TE','OL','DL','LB','CB','S','K','P'];

// 1. release a starter mid-season
{const {T}=boot(html,11);T.newDynasty('Manage',9);const S=T.S;for(let i=0;i<4;i++)step(T);ok(S.ph==='reg'&&S.wk>=2&&T.uGame(),'mid-season with a game this week');
  const wr=T.starters('WR'),p=wr.find(x=>x.y<4)||wr[0];const n0=S.ros.length,sp0=T.openSpots(),mod0=S.mod.off;
  S.dc.WR=T.depth('WR').map(x=>x.i); // a manual order that names him
  const inf=T.cutInfo([p.i]);ok(!inf.why&&inf.st.length===1&&inf.off,'starter release is allowed and flagged as a starter');
  T.act('pl',String(p.i));ok(/data-a="rmcut"/.test(T.playerSheet(p.i)),'player page has Release');
  T.act('rmcut',String(p.i));ok(T.UI.cut&&/Release/.test(T.rmConfirm())&&/scholarship|Class space/.test(T.rmConfirm())&&/locker room/.test(T.rmConfirm()),'confirmation shows the consequences');
  T.act('rmyes');ok(!S.ros.some(x=>x.i===p.i)&&S.ros.length===n0-1,'player is off the roster');
  ok(!T.depth('WR',1).some(x=>x.i===p.i)&&!(S.dc.WR||[]).includes(p.i),'and off the depth chart');
  ok(T.openSpots()===inf.spA&&T.openSpots()>=sp0&&(p.y>=4||sp0>=25||T.openSpots()===sp0+1),`scholarship freed (${sp0} -> ${T.openSpots()})`);
  ok(S.mod.off===mod0-1,'locker room: -1 offense this week');ok(S.news.some(n=>n.includes(p.l)&&/release/.test(n)),'release made the news');
  ok(S.cutL.some(c=>c.i===p.i),'kept in the released list');
  let box=null;T.on('userGameDone',(gm,g)=>{box=g});T.act('sim');ok(box&&box.ps&&!(p.i in box.ps),'not in the box score');
  for(let i=0;i<3;i++){step(T);ok(!box||!(p.i in box.ps),'still not in later box scores')}
  // in-season release of a backup frees a spot right away
  const b=S.ros.filter(x=>x.y<4&&!T.starters(x.p).includes(x)&&S.ros.filter(y=>y.p===x.p).length>T.posMin(x.p)+1)[0],s1=T.openSpots();T.act('rmcut',String(b.i));T.act('rmyes');
  ok(T.openSpots()===Math.min(25,s1+1),`backup release opens a class spot (${s1} -> ${T.openSpots()})`);
  // a released player with talent may land elsewhere at season's end
  const y=S.yr;let n=0;while(S.yr===y&&n++<400)step(T);ok(S.cutL.filter(c=>c.yr===y).every(c=>c.tm!=null),'released players were offered to the portal at season end')}

// 2. minimum roster
{const {T}=boot(html,12);T.newDynasty('Manage',30);const S=T.S;step(T);
  const qbs=S.ros.filter(p=>p.p==='QB');ok(/at least 2 QBs/.test(T.cutBlock(qbs.slice(1).map(p=>p.i))),'cannot cut down to one QB: '+T.cutBlock(qbs.slice(1).map(p=>p.i)));
  const k=S.ros.filter(p=>p.p==='K');ok(T.cutBlock(k.map(p=>p.i)),'cannot cut the last kicker');
  const ol=S.ros.filter(p=>p.p==='OL');for(const p of ol.slice(0,ol.length-5))p.inj=3;const fit=ol.filter(p=>!p.inj);ok(/healthy/.test(T.cutBlock([fit[0].i])),'cannot leave fewer healthy linemen than starters');for(const p of ol)p.inj=0;
  const many=S.ros.filter(p=>p.p!=='K'&&p.p!=='P').map(p=>p.i).slice(0,S.ros.length-T.ROS_MIN+1);ok(/at least 45/.test(T.cutBlock(many)),'total roster minimum');
  const n0=S.ros.length;T.UI.rmSel=qbs.slice(1).map(p=>p.i);T.act('rmmany');ok(/Can’t do that/.test(T.rmConfirm()),'blocked release explains why');T.act('rmyes');ok(S.ros.length===n0,'and nothing was cut');
  S.live={};ok(/game in progress/.test(T.cutBlock([qbs[2].i])),'no releases during a live game');S.live=null}

// 3. player page: depth, redshirt, position, suspension
{const {T}=boot(html,13);T.newDynasty('Manage',44);const S=T.S;step(T);
  const L=T.depth('RB'),last=L[L.length-1];T.act('rmdep',last.i+':top');ok(T.depth('RB')[0].i===last.i,'Start him puts him at the top');
  T.act('rmdep',last.i+':down');ok(T.depth('RB')[1].i===last.i,'down one');T.act('rmdep',last.i+':up');ok(T.depth('RB')[0].i===last.i,'up one');
  const fr=S.ros.find(p=>!p.rsd&&(p.gp||0)<=4&&!T.starters(p.p).includes(p)&&p.y<=2);T.act('rsx',String(fr.i));ok(fr.rsx===1,'redshirt protection on');T.act('rsx',String(fr.i));ok(!fr.rsx,'and off');
  const mv=S.ros.find(p=>p.p==='WR'&&!T.starters('WR').includes(p)),o0=mv.o;ok(/data-a="rmpos"/.test(T.playerSheet(mv.i)),'position buttons on the player page');
  T.act('rmpos',mv.i+':CB');ok(mv.p==='CB'&&mv.o===Math.max(38,o0-3),'position change WR -> CB');ok(/already/.test(T.posMoveWhy(mv,'S')),'one position change a year');
  while(!T.uGame())T.completeRound(); // a bye week has nothing to sit out
  const qb=T.starters('QB')[0];T.act('rmsus',String(qb.i));ok(T.susOn(qb)&&!T.starters('QB').includes(qb),'suspended starter sits');let box=null;T.on('userGameDone',(gm,g)=>{box=g});T.act('sim');
  ok(box&&!(qb.i in box.ps),'suspended QB has no stats');ok(!T.susOn(qb)&&T.starters('QB').includes(qb),'suspension lasts one week')}

// 4. offseason cut-down day and views
{const {T}=boot(html,14);T.newDynasty('Manage',60);const S=T.S;let n=0;while(S.ph!=='off'&&n++<400)step(T);ok(S.ph==='off','offseason');
  T.UI.tab='team';T.UI.pg='team';T.UI.rseg='man';const v=T.rmView();ok(/Cut-down day/.test(v)&&/data-a="rmsel"/.test(v),'Manage roster page');
  ok(/team:man/.test(T.teamHome(T.recs())),'Team home has a Manage roster row');
  T.act('rmsug');const sel=T.UI.rmSel.slice();ok(sel.length>0,'suggested cuts: '+sel.length);const sp=T.openSpots(),r0=S.ros.length;T.act('rmmany');T.act('rmyes');
  ok(S.ros.length===r0-sel.length,'multi-release');ok(T.openSpots()>=sp,`class space follows (${sp} -> ${T.openSpots()})`);
  for(const p of POS)ok(S.ros.filter(x=>x.p===p).length>=T.posMin(p),p+' above the minimum');
  n=0;while(S.ph==='off'&&n++<200)step(T);ok(S.ph==='reg','next season starts after cut-down day');for(const p of POS)ok(T.starters(p).length>=1,p+' has a starter')}

// 5. v1 saves at any phase
{const v1=readFileSync(new URL('../original/index.v1.html',import.meta.url),'utf8');const old=boot(v1,4);old.T.newDynasty('Old',5);const snaps=[];let last='';
  for(let i=0;i<60;i++){const ph=old.T.S.ph;if(ph!==last){snaps.push(JSON.stringify(old.T.S));last=ph}if(ph==='off'){old.T.act('stay');continue}if(old.T.uGame())old.T.act('sim');else old.T.completeRound()}
  let k=0;for(const j of snaps){const nu=boot(html,70+k);nu.store['saturday-dynasty-v1']=j;const T=nu.T;T.S=T.loadLocal();const S=T.S;
    const once=JSON.stringify(S);T.upgradeSave(S);ok(JSON.stringify(S)===once&&Array.isArray(S.cutL),'v1 '+S.ph+': upgrade idempotent');
    const p=S.ros.slice().sort((a,b)=>a.o-b.o).find(x=>!T.cutBlock([x.i]));ok(/Manage/.test(T.playerSheet(p.i)),'v1 '+S.ph+': player page draws');
    const r=T.cutPlayers([p.i]);ok(r.ok&&!S.ros.includes(p),'v1 '+S.ph+': release works');
    const y=S.yr;let n=0;while(S.yr===y&&n++<300)step(T);ok(S.yr===y+1,'v1 '+S.ph+': plays on');k++}}
console.log('roster manage tests OK');
