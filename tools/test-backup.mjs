// Backups (src/js/84-backups.js), headless: the ring of 5 + one per season start for the last 3 seasons, the same
// state never kept twice, the weekly cadence (a new week AND an hour), the build stamp S.bv, the pre-update copy
// queued for a save from another build, and an upgrade that throws: the raw save comes back, the open dynasty is
// marked broken (no cloud writes), and a normal load still upgrades in place.
// Usage: node tools/test-backup.mjs
import {T,ctx} from './smoke.mjs';
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok   '+m)};
const B=ctx.__BK;ok(B&&B.bkPlace,'__BK hook');
const H=3600e3;
// ---- ring buffer and season slots ----
let ix=B.bkIx0();const keys=[];
for(let i=0;i<12;i++){const p=B.bkPlace(ix,{id:'a',kind:'r',src:'a|'+i,yr:2027,why:'Weekly'});ok(p.k,'ring copy '+i+' -> '+p.k);ix=p.ix;keys.push(p.k)}
ok(ix.L.filter(x=>x.kind==='r').length===5,'the ring holds 5 copies');
ok(new Set(keys).size===5&&keys.every(k=>/^backup-[0-4]$/.test(k)),'ring copies use backup-0..4');
ok(ix.L.map(x=>x.src).sort().join()===['a|7','a|8','a|9','a|10','a|11'].sort().join(),'the 5 newest are kept');
{const p=B.bkPlace(ix,{id:'a',kind:'r',src:'a|11'});ok(p.k===null&&p.ix.L.length===5,'the same state is not kept twice')}
for(let y=2027;y<2033;y++){const p=B.bkPlace(ix,{id:'a',kind:'s',src:'a|s'+y,yr:y});ix=p.ix;ok(/^backup-[5-7]$/.test(p.k),'season '+y+' -> '+p.k)}
ok(ix.L.filter(x=>x.kind==='s').map(x=>x.yr).sort().join()==='2030,2031,2032','the last 3 season starts are kept');
{const p=B.bkPlace(ix,{id:'a',kind:'s',src:'a|again',yr:2032});ok(p.ix.L.filter(x=>x.kind==='s').length===3&&p.ix.L.find(x=>x.yr===2032).src==='a|again','the same season start again replaces itself')}
{const p=B.bkPlace(ix,{id:'b',kind:'s',src:'b|1',yr:2032});ok(p.ix.L.filter(x=>x.kind==='s').length===3,'another dynasty\'s season start rotates the 3 season slots')}
ok(ix.L.length===8,'5 + 3 copies at most ('+ix.L.length+')');
// ---- weekly cadence ----
ok(B.bkDue({last:{at:0,key:''}},'2027-reg-3',H),'first week is due');
ok(!B.bkDue({last:{at:0,key:'2027-reg-3'}},'2027-reg-3',10*H),'same week is not due again');
ok(!B.bkDue({last:{at:5*H,key:'2027-reg-3'}},'2027-reg-4',5.5*H),'a new week inside the hour is not due');
ok(B.bkDue({last:{at:5*H,key:'2027-reg-3'}},'2027-reg-4',6*H),'a new week after an hour is due');
// ---- build stamp and update guard ----
T.newDynasty('Backup Coach',10);ok(typeof T.S.bv==='string'&&T.S.bv.length>0,'new dynasties carry the build stamp S.bv ('+T.S.bv+')');
for(let i=0;i<30&&T.S.wk<2;i++){if(T.S.live){T.act('fin');T.act('done')}else if(T.uGame())T.act('sim');else T.completeRound()}
T.S.at=Date.now();
const old=JSON.parse(JSON.stringify(T.S));old.bv='an-older-build';B.BK.pre.length=0;
const up=T.upgradeSave(JSON.parse(JSON.stringify(old)));ok(up&&up.bv===T.S.bv,'loading a save from another build re-stamps it');
ok(B.BK.pre.length===1&&JSON.parse(B.BK.pre[0].raw).bv==='an-older-build','the pre-update copy is queued, untouched');
T.upgradeSave(JSON.parse(JSON.stringify(old)));ok(B.BK.pre.length===1,'the same save is queued once');
const same=JSON.parse(JSON.stringify(up));B.BK.pre.length=0;T.upgradeSave(same);ok(B.BK.pre.length===0,'a save from this build queues nothing');
// an upgrade that throws
const n0=B.UPGRADES.length;B.UPGRADES.push(s=>{s.halfway=1;throw new Error('boom')});
const raw=JSON.parse(JSON.stringify(old));delete raw.sid;const r=T.upgradeSave(raw);B.UPGRADES.length=n0;
ok(r&&r.halfway===undefined&&r.bv==='an-older-build','an upgrade that throws gives back the raw save, not a half-changed one');
ok(B.BK.broken==='boom','the open dynasty is marked: no cloud writes this session');
B.BK.broken='';
const r2=T.upgradeSave(JSON.parse(JSON.stringify(old)));ok(r2&&r2.bv===T.S.bv&&!B.BK.broken,'without the bad upgrade it loads normally');
// old saves still load
ok(T.loadLocal()!==undefined,'loadLocal still runs');
console.log('backup tests OK');
