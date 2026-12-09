{
'use strict';
const R=Math.random,ri=(a,b)=>Math.floor(a+R()*(b-a+1)),rf=(a,b)=>a+R()*(b-a),cl=(v,a,b)=>Math.max(a,Math.min(b,v)),pick=a=>a[Math.floor(R()*a.length)],gs=()=>(R()+R()+R()+R()-2)*1.73;
const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(R()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const KEY='saturday-dynasty-v1';
/* Save format version. Saves from v1 (the original single-file game) are upgraded by migrate() on load. */
const SAVE_V=2;
/* Hook bus: feature modules subscribe with on('event',fn); core code calls emit('event',...). */
const HK={};const on=(e,f)=>{(HK[e]||(HK[e]=[])).push(f)};const emit=(e,...a)=>{for(const f of HK[e]||[])try{f(...a)}catch(err){if(typeof console!=='undefined')console.error('hook '+e,err)}};
/* Action registry: feature modules add UI actions with ACT.name=(v)=>{...}; act() checks it before the built-in actions. */
const ACT={};
/* Migration registry: MIG.push(s=>{...}) fills in fields a feature needs on any loaded save (old or new). Must be idempotent. */
const MIG=[];
/* View slots: modules add HTML fragments with addSlot('home.top',()=>html); views call slot('home.top'). */
/* Test exports: modules add internals for tools/test.js with Object.assign(TEST,{fnA,fnB}); merged into globalThis.__T. */
const TEST={};
const SLOTS={};const addSlot=(n,f)=>{(SLOTS[n]||(SLOTS[n]=[])).push(f)};const slot=(n,...a)=>(SLOTS[n]||[]).map(f=>{try{return f(...a)||''}catch(e){if(typeof console!=='undefined')console.error('slot '+n,e);return ''}}).join('');
const CONF=['Coastal League','Heartland League','Southern Pines','Frontier Conference'];
const REG=['East','Midwest','South','West'];
const TD0=[
['Kingsbridge','Knights','KNG','#5b2a86','#e0c068',88],['Harbor City','Gulls','HBC','#1d4e89','#f2c14e',83],['Marlow State','Marauders','MAR','#a4161a','#f5f3f4',79],['Wexford','Wolves','WEX','#2b2d42','#8d99ae',76],['Pinecrest Tech','Engineers','PTC','#c75000','#222222',74],['Bayport','Pelicans','BAY','#0f7c8c','#f4a259',70],['Ashford','Foxes','ASH','#7a1f2b','#e9c46a',68],['Grayson State','Bison','GSU','#3b5b2a','#d9b26f',66],['Saltmarsh','Herons','SAL','#4a6fa5','#ffffff',61],['Cedar Ridge','Rams','CDR','#146b3a','#f1e4c3',58],
['Prairie State','Stampede','PRS','#9b1d20','#f0e6d2',86],['Ironwood','Miners','IRW','#1c3144','#d4a017',82],['Fort Lyle','Cavalry','FTL','#1f3a93','#e74c3c',78],['Ridgeway','Rangers','RDG','#006d5b','#f2f2f2',75],['Maple Falls','Lumberjacks','MPF','#8c2f1b','#7fd1a5',72],['Blue River','Otters','BRV','#0b6e99','#ffd166',69],['Clearwater Tech','Comets','CWT','#3a0ca3','#4cc9f0',67],['Redfield','Raptors','RED','#b5121b','#f1f1f1',64],['Hollow Creek','Hornets','HOL','#222222','#ffc300',60],['Granite Bluff','Goats','GRB','#5c677d','#e5e5e5',57],
['Magnolia State','Monarchs','MAG','#6a0d2f','#f5d0a9',87],['Palmetto Bay','Sharks','PAL','#005f73','#94d2bd',84],['Delta Valley','Gators','DEL','#1b5e20','#ff8f00',80],['Live Oak','Lions','LOK','#4b2e83','#d8c690',76],['Tidewater','Titans','TDW','#0a2342','#2ca58d',73],['Cypress Point','Cougars','CYP','#b23a48','#fcb9b2',70],['Bayou Tech','Bayhawks','BYT','#3d405b','#e07a5f',67],['Copper Springs','Coyotes','CPS','#b87333','#2e2e2e',64],['Crescent Bay','Crusaders','CRB','#12355b','#ff5a6e',61],['Sable Coast','Stingrays','SAB','#2f3e46','#a7d1b1',58],
['Canyon State','Condors','CNY','#bf360c','#ffe0b2',85],['Summit Valley','Eagles','SUM','#0d47a1','#ffca28',83],['Sierra Tech','Sentinels','SIT','#37474f','#ff7043',78],['Timberline','Bears','TBL','#3e2723','#a5d6a7',75],['Mesa Grande','Mustangs','MES','#8e24aa','#fdd835',72],['Silver Peak','Scorpions','SLP','#455a64','#cfd8dc',69],['High Desert','Hawks','HDH','#e65100','#4e342e',66],['Westport','Sea Lions','WSP','#00695c','#fff59d',63],['Redrock','Rattlers','RRK','#a1260d','#f4e1c1',60],['Golden Plains','Pronghorns','GPL','#8a6a00','#ffe08a',56]];
const FN='Jalen Marcus DeShawn Tyler Caleb Isaiah Jaylen Malik Bryce Cole Tre Darius Ethan Logan Xavier Javon Hunter Cam Jordan Trey Mason Elijah Quincy Roman Andre Devin Zion Kade Brody Colton Micah Josiah Terrell Nico Rashad Grant Dante Cooper Landon Amari Keon Drew Silas Tavion Reid Omar Jace Beau Kamari Luke Zach Miles Theo Dakota Corey Emeka Kobe Riley Jett Ty'.split(' ');
const LN='Brooks Hale Carter Jennings Moss Whitfield Sanders Pryor Okafor Delgado Reeves Lockett Banks Holloway Fairley Mercer Dawson Price Calloway Vance Tatum Odom Kincaid Bishop Garner Ruffin Marsh Cobb Abernathy Pruitt Stokes Langford Mack Pettaway Shelton Ingram Wofford Boykin Haskins Truitt Ellison Barlow Cantrell Fontenot Hargrove Neal Rhodes Sims Thibodeaux Upshaw Varner Walton Yates Zeller Adeyemi Burrell Castillo Dunbar Easley Fuller Gaines Hollis Irby Jamison Kemp Lyle Mayfield Nash Oakes Pickens Quarles Rollins Strickland Tolliver Underwood Whitaker'.split(' ');
const BOWLS=['Magnolia Bowl','Desert Classic','Harbor Lights Bowl','Evergreen Bowl','Lone Pine Bowl','Gulf Coast Classic','Canyon Bowl','Lakeshore Bowl','Bluegrass Bowl','Pacific Mist Bowl'];
const TROPHY=['Old Lantern','Iron Skillet','Brass Bell','Golden Spur','Timber Axe','Harbor Cup','Copper Kettle','Silver Spike','Prairie Plow','Lighthouse Trophy','Canyon Saddle','Magnolia Cup','Bayou Paddle','Frontier Rifle','Oak Leaf','Tide Bell','Granite Boot','River Oar','Summit Flag','Desert Lantern'];
const RPAIR=[[0,3],[1,2],[4,7],[5,6],[8,9]];
const MOT={fac:'Facilities',aca:'Academics',win:'Contender',pt:'Playing time',pro:'Pro potential',home:'Close to home'};
const DEV=['Bust','Solid','Gem'];
const POS=['QB','RB','WR','TE','OL','DL','LB','CB','S','K','P'];
const NEED={QB:3,RB:4,WR:6,TE:3,OL:9,DL:8,LB:6,CB:5,S:4,K:1,P:1};
const START={QB:1,RB:1,WR:3,TE:1,OL:5,DL:4,LB:3,CB:3,S:2,K:1,P:1};
const OW={QB:.3,RB:.12,WR:.23,TE:.07,OL:.28},DW={DL:.32,LB:.23,CB:.27,S:.18};
const PW={QB:6,RB:8,WR:12,TE:6,OL:16,DL:14,LB:10,CB:10,S:8,K:2,P:2};
const YR=['','FR','SO','JR','SR'];
const PL={ri:{t:'r',m:3.9,s:3.2,n:'Inside run',h:'Power up the middle'},ro:{t:'r',m:4.2,s:6,n:'Outside run',h:'Stretch to the edge'},ps:{t:'p',m:6.6,s:4,c:.68,i:.018,n:'Quick pass',h:'Slants and outs'},pd:{t:'p',m:24,s:9,c:.4,i:.045,n:'Deep shot',h:'Go route, big gain or bust'},pa:{t:'p',m:14,s:7,c:.55,i:.03,n:'Play action',h:'Fake the run, throw it'}};
const DC={rs:{n:'Stack the box',h:'Sell out vs the run'},bl:{n:'Base defense',h:'Balanced'},bz:{n:'Blitz',h:'Bring pressure'},cv:{n:'Drop deep',h:'Take away big plays'}};
const MX={ri:{rs:-2.4,bl:0,bz:1.2,cv:2.2},ro:{rs:-1.8,bl:0,bz:2.5,cv:2},ps:{rs:1.5,bl:0,bz:.8,cv:-1.2},pd:{rs:5,bl:0,bz:-1,cv:-9},pa:{rs:6,bl:0,bz:-3,cv:-3}};
const CX={ps:{rs:.04,bl:0,bz:.03,cv:-.05},pd:{rs:.1,bl:0,bz:.02,cv:-.15},pa:{rs:.12,bl:0,bz:-.08,cv:-.04}};
let S=null;
const UI={intro:0,edit:null,tab:'home',rk:'t25',cf:0,rt:'board',rp:'All',rs:0,open:null,sel:null,reset:0,prevX:null,seg:'sched',rpos:'ST',scf:0,dk:{},anim:1,flash:null,pop:null,gain:null,tickN:1};

