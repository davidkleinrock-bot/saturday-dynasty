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
/* League data: [conference name, [[school, abbr, main, trim, prestige, home region]...], [trophies for pairs 0-1,2-3,4-5,6-7]].
   Schools go by state and place names only. Teams are listed in rivalry pairs; the ninth team's rival is in another conference (XRIV). */
const REG=['East','Midwest','South','West','Plains','Southwest'];
const LEAGUE=[
['Magnolia Belt',[['Georgia','UGA','#ba0c2f','#000000',92,2],['Florida','FLA','#0021a5','#fa4616',82,2],['Alabama','ALA','#9e1b32','#ffffff',91,2],['Auburn','AUB','#0c2340','#e87722',80,2],['Louisiana State','LSU','#461d7c','#fdd023',87,2],['Mississippi','MISS','#14213d','#ce1126',81,2],['Tennessee','TENN','#ff8200','#ffffff',84,2],['Kentucky','UK','#0033a0','#ffffff',72,2],['South Carolina','SCAR','#73000a','#000000',76,2]],['River Ferry Bell','Iron Furnace','Delta Lantern','Cumberland Fiddle']],
['Iron Lakes Conference',[['Ohio State','OSU','#bb0000','#666666',92,1],['Michigan','MICH','#00274c','#ffcb05',88,1],['South Bend','SBND','#0c2340','#c99700',87,1],['Michigan State','MSU','#18453b','#ffffff',75,1],['Wisconsin','WIS','#c5050c','#ffffff',78,1],['Minnesota','MINN','#7a0019','#ffcc33',72,1],['Iowa','IOWA','#000000','#ffcd00',77,1],['Illinois','ILL','#e84a27','#13294b',71,1],['Penn State','PSU','#041e42','#ffffff',86,0]],['Border Stone','Lakeshore Lantern','Northwoods Canoe','Corn Crib Key']],
['Piedmont Coast Conference',[['Florida State','FSU','#782f40','#ceb888',83,2],['Miami','MIA','#f47321','#005030',83,2],['North Carolina','UNC','#7bafd4','#13294b',75,0],['North Carolina State','NCST','#cc0000','#ffffff',73,0],['Virginia Tech','VT','#630031','#cf4420',74,0],['Pittsburgh','PITT','#003594','#ffb81c',72,0],['Louisville','LOU','#ad0000','#000000',75,0],['Georgia Tech','GT','#b3a369','#003057',70,2],['Clemson','CLEM','#f56600','#522d80',86,2]],['Sunshine Anchor','Longleaf Lamp','Coal Seam Pick','Brass Compass']],
['Prairie Fire Conference',[['Texas','TEX','#bf5700','#ffffff',89,5],['Oklahoma','OU','#841617','#fdf9d8',85,4],['College Station','CSTX','#500000','#ffffff',82,5],['Texas Tech','TTU','#cc0000','#000000',73,5],['Oklahoma State','OKST','#ff7300','#000000',77,4],['Kansas State','KSU','#512888','#d1d1d1',76,4],['Nebraska','NEB','#e41c38','#fdf2d9',76,4],['Missouri','MIZ','#f1b82d','#000000',77,4],['Arkansas','ARK','#9d2235','#ffffff',74,4]],['Red Dirt Saddle','Brazos Branding Iron','Flint Hills Lasso','Homestead Kettle']],
['Sierra Pacific Conference',[['Oregon','ORE','#154733','#fee123',88,3],['Washington','WASH','#4b2e83','#b7a57a',81,3],['Arizona','ARIZ','#cc0033','#003366',71,5],['Arizona State','ASU','#8c1d40','#ffc627',75,5],['California','CAL','#003262','#fdb515',69,3],['Palo Alto','PALO','#8c1515','#ffffff',68,3],['Southern California','USC','#990000','#ffc72c',84,3],['Colorado','COLO','#cfb87c','#000000',72,3],['Utah','UTAH','#cc0000','#ffffff',79,3]],['Cascade Timber Saw','Copper Canyon Cup','Bay Bridge Rivet','Sunset Summit Flag']],
['Gulfstream League',[['Central Florida','UCF','#000000','#ba9b37',70,2],['South Florida','USF','#006747','#cfc493',64,2],['Appalachian State','APP','#222222','#ffcc00',66,0],['Georgia Southern','GASO','#011e41','#a3aaae',59,2],['Coastal Carolina','CCU','#006f71','#a27752',63,2],['East Carolina','ECU','#592a8a','#fdc82f',60,0],['New Orleans','NOLA','#006747','#418fde',70,2],['Troy','TROY','#8a2432','#b3b5b8',61,2],['Memphis','MEM','#003087','#898d8d',69,2]],['Citrus Grove Crate','Blue Ridge Banjo','Outer Banks Buoy','Gulf Breeze Horn']],
['Turnpike Conference',[['Toledo','TOL','#15397f','#ffce00',64,1],['Bowling Green','BGSU','#fe5000','#4f2c1d',55,1],['Northern Illinois','NIU','#ba0c2f','#000000',60,1],['Western Michigan','WMU','#6c4023','#b5a167',58,1],['Syracuse','SYR','#f76900','#000e54',68,0],['Buffalo','BUFF','#005bbb','#ffffff',56,0],['Cincinnati','CIN','#e00122','#000000',71,1],['Ohio','OHIO','#00694e','#ffffff',61,1],['West Virginia','WVU','#002855','#eaaa00',72,0]],['Black Swamp Lantern','Lake Effect Shovel','Canal Lock Key','River Hills Jug']],
['Basin & Range Conference',[['Boise State','BSU','#0033a0','#d64309',74,3],['Fresno State','FRES','#db0032','#002e6d',66,3],['Wyoming','WYO','#492f24','#ffc425',60,3],['Colorado State','CSU','#1e4d2b','#c8c372',60,3],['San Diego State','SDSU','#a6192e','#000000',65,3],['Hawaii','HAW','#024731','#ffffff',56,3],['Nevada','NEV','#003366','#807f84',57,3],['New Mexico','UNM','#ba0c2f','#63666a',54,5],['Utah State','USU','#0f2439','#8a8d8f',61,3]],['Sagebrush Spur','Front Range Lariat','Pacific Tide Paddle','Desert Sun Canteen']]];
const XRIV=[['South Carolina','Clemson','Palmetto Anvil'],['Penn State','West Virginia','Allegheny Rail Spike'],['Arkansas','Memphis','Big River Oar'],['Utah','Utah State','Salt Flats Wheel']];
/* CONF and TD0 describe the league a NEW dynasty starts with. A running dynasty reads names from its save: use cfN(c) and S.T, never CONF[c]. */
const CONF=LEAGUE.map(c=>c[0]);
/* TD0 row: [school, '', abbr, main, trim, prestige, conference, home region] (slot 1 was the v1 nickname, now always empty) */
const TD0=LEAGUE.flatMap((c,ci)=>c[1].map(d=>[d[0],'',d[1],d[2],d[3],d[4],ci,d[5]]));
const FN='Jalen Marcus DeShawn Tyler Caleb Isaiah Jaylen Malik Bryce Cole Tre Darius Ethan Logan Xavier Javon Hunter Cam Jordan Trey Mason Elijah Quincy Roman Andre Devin Zion Kade Brody Colton Micah Josiah Terrell Nico Rashad Grant Dante Cooper Landon Amari Keon Drew Silas Tavion Reid Omar Jace Beau Kamari Luke Zach Miles Theo Dakota Corey Emeka Kobe Riley Jett Ty'.split(' ');
const LN='Brooks Hale Carter Jennings Moss Whitfield Sanders Pryor Okafor Delgado Reeves Lockett Banks Holloway Fairley Mercer Dawson Price Calloway Vance Tatum Odom Kincaid Bishop Garner Ruffin Marsh Cobb Abernathy Pruitt Stokes Langford Mack Pettaway Shelton Ingram Wofford Boykin Haskins Truitt Ellison Barlow Cantrell Fontenot Hargrove Neal Rhodes Sims Thibodeaux Upshaw Varner Walton Yates Zeller Adeyemi Burrell Castillo Dunbar Easley Fuller Gaines Hollis Irby Jamison Kemp Lyle Mayfield Nash Oakes Pickens Quarles Rollins Strickland Tolliver Underwood Whitaker'.split(' ');
const BOWLS=['Magnolia Bowl','Desert Classic','Harbor Lights Bowl','Evergreen Bowl','Lone Pine Bowl','Gulf Coast Classic','Canyon Bowl','Lakeshore Bowl','Pacific Mist Bowl','Steel Rail Bowl','Painted Sky Bowl','Low Country Classic','Prairie Wind Bowl','Old Mill Bowl','Blue Heron Bowl','Timberline Classic','Salt Marsh Bowl','Copper Dome Bowl','Lantern Bowl','First Frost Bowl'];
/* Playoff quarterfinal and semifinal sites */
const QFB=['Sunrise Bowl','Riverfront Bowl','Crescent Bowl','High Plains Bowl'],SFB=['Skyline Bowl','Seaboard Bowl'];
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
const UI={intro:0,edit:null,tab:'home',rk:'t25',poll:'m',cf:0,rt:'board',rp:'All',rs:0,open:null,sel:null,reset:0,prevX:null,seg:'sched',rpos:'ST',scf:0,dk:{},anim:1,flash:null,pop:null,gain:null,tickN:1};

