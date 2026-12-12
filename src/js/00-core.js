const R=Math.random,ri=(a,b)=>Math.floor(a+R()*(b-a+1)),rf=(a,b)=>a+R()*(b-a),cl=(v,a,b)=>Math.max(a,Math.min(b,v)),pick=a=>a[Math.floor(R()*a.length)],gs=()=>(R()+R()+R()+R()-2)*1.73;
const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(R()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const KEY='saturday-dynasty-v1';
const CONF=['Seaboard Conference','Magnolia Conference','Heartland League','Prairie Conference','Mesa Conference','Redwood Conference'];
const REG=['Atlantic','Southeast','Great Lakes','Plains','Mountain','Pacific']; // recruiting regions (team t.rg, prospect p.rg)
const TD0=[ // 72 schools: [name, (no mascot), shield letters, main, trim, prestige, region]; 12 per conference in CONF order, rows 2k/2k+1 are rivals
['Penn State','','PNST','#041e42','#ffffff',86,0],['Maryland','','MD','#e03a3e','#ffd520',66,0],['Virginia','','VA','#232d4b','#f84c1e',64,0],['Virginia Tech','','VTEC','#630031','#cf4420',71,0],['North Carolina','','NC','#7bafd4','#13294b',72,0],['North Carolina State','','NCST','#cc0000','#ffffff',70,0],
['Pittsburgh','','PITT','#003594','#ffb81c',69,0],['West Virginia','','WV','#002855','#eaaa00',69,0],['Syracuse','','SYR','#f76900','#000e54',65,0],['Boston College','','BC','#8a100b','#bc9b6a',63,0],['Louisville','','LOU','#ad0000','#000000',72,1],['Cincinnati','','CIN','#e00122','#000000',66,2],
['Alabama','','ALA','#9e1b32','#ffffff',91,1],['Auburn','','AUB','#0c2340','#e87722',79,1],['Georgia','','GA','#ba0c2f','#000000',91,1],['Florida','','FLA','#0021a5','#fa4616',82,1],['Florida State','','FLST','#782f40','#ceb888',80,1],['Miami','','MIA','#f47321','#005030',79,1],
['Mississippi','','MISS','#ce1126','#14213d',77,1],['Mississippi State','','MSST','#660000','#ffffff',68,1],['Tennessee','','TENN','#ff8200','#ffffff',81,1],['Kentucky','','KY','#0033a0','#ffffff',68,1],['Louisiana State','','LA','#461d7c','#fdd023',86,1],['Arkansas','','ARK','#9d2235','#ffffff',70,1],
['Ohio State','','OHST','#bb0000','#666666',92,2],['Michigan','','MICH','#00274c','#ffcb05',88,2],['Michigan State','','MIST','#18453b','#ffffff',72,2],['Indiana','','IND','#990000','#eeedeb',70,2],['Wisconsin','','WIS','#c5050c','#ffffff',76,2],['Minnesota','','MINN','#7a0019','#ffcc33',69,2],
['Iowa','','IOWA','#000000','#ffcd00',75,2],['Iowa State','','IAST','#c8102e','#f1be48',70,2],['Illinois','','ILL','#13294b','#e84a27',67,2],['Northern Illinois','','NILL','#ba0c2f','#000000',58,2],['Ohio','','OHIO','#00694e','#ffffff',58,2],['Toledo','','TOL','#15397f','#ffda00',60,2],
['Texas','','TEX','#bf5700','#ffffff',89,3],['Texas Tech','','TXTC','#cc0000','#000000',70,3],['Oklahoma','','OKLA','#841617','#fdf9d8',85,3],['Oklahoma State','','OKST','#ff7300','#000000',74,3],['Kansas','','KAN','#0051ba','#e8000d',63,3],['Kansas State','','KAST','#512888','#d1d1d1',72,3],
['Missouri','','MIZ','#f1b82d','#000000',74,3],['Nebraska','','NEB','#e41c38','#ffffff',74,3],['Houston','','HOU','#c8102e','#ffffff',64,3],['Tulsa','','TLSA','#002d72','#c5b783',57,3],['North Texas','','NTX','#00853e','#ffffff',57,3],['Texas State','','TXST','#501214','#8d734a',57,3],
['Arizona','','ARIZ','#cc0033','#003366',70,4],['Arizona State','','AZST','#8c1d40','#ffc627',72,4],['Colorado','','COLO','#cfb87c','#000000',72,4],['Utah','','UTAH','#cc0000','#ffffff',78,4],['Colorado State','','COST','#1e4d2b','#c8c372',60,4],['Wyoming','','WYO','#492f24','#ffc425',59,4],
['New Mexico','','NMEX','#ba0c2f','#a7a8aa',54,4],['New Mexico State','','NMST','#861f41','#ffffff',52,4],['Boise State','','BOIS','#0033a0','#d64309',72,4],['Idaho','','IDHO','#b5985a','#000000',52,4],['Utah State','','UTST','#0f2439','#8a8d8f',60,4],['Nevada','','NEV','#003366','#807f84',56,4],
['Oregon','','ORE','#154733','#fee123',88,5],['Oregon State','','ORST','#dc4405','#000000',66,5],['Washington','','WASH','#4b2e83','#b7a57a',82,5],['Washington State','','WAST','#981e32','#5e6a71',66,5],['California','','CAL','#003262','#fdb515',68,5],['Sacramento State','','SAC','#043927','#c4b581',52,5],
['Fresno State','','FRES','#db0032','#002e6d',63,5],['San Jose State','','SJST','#0055a2','#e5a823',58,5],['San Diego State','','SDST','#a6192e','#000000',62,5],['Hawaii','','HAW','#024731','#ffffff',56,5],['Montana','','MONT','#70003c','#999999',56,4],['Montana State','','MTST','#003875','#b9975b',57,4]
];
const FN='Jalen Marcus DeShawn Tyler Caleb Isaiah Jaylen Malik Bryce Cole Tre Darius Ethan Logan Xavier Javon Hunter Cam Jordan Trey Mason Elijah Quincy Roman Andre Devin Zion Kade Brody Colton Micah Josiah Terrell Nico Rashad Grant Dante Cooper Landon Amari Keon Drew Silas Tavion Reid Omar Jace Beau Kamari Luke Zach Miles Theo Dakota Corey Emeka Kobe Riley Jett Ty'.split(' ');
const LN='Brooks Hale Carter Jennings Moss Whitfield Sanders Pryor Okafor Delgado Reeves Lockett Banks Holloway Fairley Mercer Dawson Price Calloway Vance Tatum Odom Kincaid Bishop Garner Ruffin Marsh Cobb Abernathy Pruitt Stokes Langford Mack Pettaway Shelton Ingram Wofford Boykin Haskins Truitt Ellison Barlow Cantrell Fontenot Hargrove Neal Rhodes Sims Thibodeaux Upshaw Varner Walton Yates Zeller Adeyemi Burrell Castillo Dunbar Easley Fuller Gaines Hollis Irby Jamison Kemp Lyle Mayfield Nash Oakes Pickens Quarles Rollins Strickland Tolliver Underwood Whitaker'.split(' ');
const BOWLS=['Evergreen Bowl','Desert Classic','Harbor Lights Bowl','Lone Pine Bowl','Gulf Coast Classic','Canyon Bowl','Lakeshore Bowl','Rolling Hills Bowl','Pacific Mist Bowl','Riverboat Bowl','Prairie Wind Bowl','Copper State Bowl','Sunrise Bowl','Saltwater Bowl','Red Clay Bowl','Blue Ridge Bowl','Cypress Bowl','Silver Spur Bowl','Northern Lights Bowl','Old Mission Bowl','Lighthouse Bowl','Granite Bowl','Sandhills Bowl','Starlight Bowl','Iron Range Bowl','High Timber Bowl'];
const TROPHY=['Keystone Bell','Blue Ridge Lantern','Longleaf Pine Trophy','Coal Lamp','Erie Canal Cup','Ohio River Oar','Yellowhammer Cup','Okefenokee Trophy','Everglades Cup','Delta Lantern','Cumberland Jug','Ozark Paddle','Great Lakes Crown','Mackinac Bell','Timber Saw','Golden Corn Trophy','Corn Belt Lamp','Maumee Anchor','Caprock Spur','Red Dirt Bell','Flint Hills Plow','River Drum','Oil Derrick Trophy','Hill Country Saddle','Saguaro Cup','Summit Flag','Front Range Rifle','Rio Grande Lantern','Snake River Oar','Great Basin Spike','Cascade Timber','Puget Sound Bell','Gold Rush Pan','Orchard Lantern','Pacific Paddle','Treasure State Spur'];
const RPAIR=[[0,1],[2,3],[4,5],[6,7],[8,9],[10,11]]; // rival slots inside a conference of 12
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

/* ---------- extension points (v2) ----------
   UPGRADES: idempotent fns(S) that fill in any missing v2 fields. They run on every load
   (old v1 saves included) and at the end of newDynasty, so new and old saves share one shape.
   HOOKS: feature files subscribe with on('event',fn); core code calls emit('event',...args). */
const SAVE_V=2,UPGRADES=[],HOOKS={};
const onUpgrade=f=>UPGRADES.push(f);
const on=(ev,f)=>(HOOKS[ev]||(HOOKS[ev]=[])).push(f);
function emit(ev,...a){for(const f of HOOKS[ev]||[]){try{f(...a)}catch(e){if(typeof console!=='undefined')console.error('hook '+ev,e)}}}

/* Shield lettering uses state-style abbreviations, not universities' own short forms.
   Saves made before this change keep their ids; any school still wearing an old default gets the new one. */
const AB_OLD={'PSU':'PNST','UVA':'VA','VT':'VTEC','UNC':'NC','WVU':'WV','UGA':'GA','FSU':'FLST','LSU':'LA','UK':'KY','OSU':'OHST','MSU':'MIST','ISU':'IAST','NIU':'NILL','TTU':'TXTC','OU':'OKLA','KU':'KAN','KSU':'KAST','UNT':'NTX','ASU':'AZST','CSU':'COST','UNM':'NMEX','NMSU':'NMST','BSU':'BOIS','USU':'UTST','WSU':'WAST','SJSU':'SJST','SDSU':'SDST'};
onUpgrade(S=>{for(const t of S.T){const nw=AB_OLD[t.ab];if(nw&&t.sk!=null&&TD0[t.sk]&&TD0[t.sk][2]===nw)t.ab=nw}});
