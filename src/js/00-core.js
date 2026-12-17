const R=Math.random,ri=(a,b)=>Math.floor(a+R()*(b-a+1)),rf=(a,b)=>a+R()*(b-a),cl=(v,a,b)=>Math.max(a,Math.min(b,v)),pick=a=>a[Math.floor(R()*a.length)],gs=()=>(R()+R()+R()+R()-2)*1.73;
const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(R()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const KEY='saturday-dynasty-v1';
/* Conferences. 0-5 are the original invented league (old saves keep them until their next season rollover, and their history
   keeps naming them); 6-16 are the real conferences, by plain-text name only, from the 2026 realignment on (S.lgv>=2). */
const CONF=['Seaboard Conference','Magnolia Conference','Heartland League','Prairie Conference','Mesa Conference','Redwood Conference',
  'SEC','Big Ten','ACC','Big 12','Pac-12','Mountain West','American','Sun Belt','MAC','Conference USA','Independent'];
const CFS=['Seaboard','Magnolia','Heartland','Prairie','Mesa','Redwood','SEC','Big Ten','ACC','Big 12','Pac-12','Mountain West','American','Sun Belt','MAC','C-USA','Independent'];
const CFG=[8,8,8,8,8,8,9,9,8,9,7,8,8,8,8,8,0];   // conference games per school (capped by conference size)
const CF_IND=16,CF_NEW=[6,7,8,9,10,11,12,13,14,15,16];
const TD_OLD=new Set([57,70,71]);   // FCS schools of the original league: not in new dynasties; independents in older ones
/* Rivalries: one rival per school, real pairings; trophy names are the game's own. Missing schools are skipped. */
const RIVALS=[['Alabama','Auburn','Yellowhammer Cup'],['Ohio State','Michigan','Great Lakes Crown'],['Clemson','South Carolina','Palmetto Lantern'],
  ['Florida','Florida State','Everglades Cup'],['Georgia','Georgia Tech','Peachtree Lantern'],['Notre Dame','Southern California','Two Coasts Cup'],
  ['Texas','Texas A&M','Brazos Bell'],['Oklahoma','Oklahoma State','Red Dirt Bell'],['Mississippi','Mississippi State','Delta Lantern'],
  ['Louisiana State','Arkansas','Ozark Paddle'],['Tennessee','Vanderbilt','Cumberland Jug'],['Kentucky','Louisville','Ohio River Oar'],
  ['Missouri','Kansas','River Drum'],['Iowa State','Kansas State','Flint Hills Plow'],['Iowa','Nebraska','Golden Corn Trophy'],
  ['Penn State','Michigan State','Keystone Bell'],['Indiana','Purdue','Limestone Lamp'],['Illinois','Northwestern','Prairie Lantern'],
  ['Wisconsin','Minnesota','Timber Saw'],['Maryland','Rutgers','Turnpike Cup'],['Oregon','Oregon State','Cascade Timber'],
  ['Washington','Washington State','Puget Sound Bell'],['Virginia','Virginia Tech','Blue Ridge Lantern'],['North Carolina','North Carolina State','Longleaf Pine Trophy'],
  ['Duke','Wake Forest','Tobacco Road Lamp'],['Pittsburgh','West Virginia','Coal Lamp'],['Syracuse','Boston College','Erie Canal Cup'],
  ['Stanford','California','Gold Rush Pan'],['Southern Methodist','Texas Christian','Trinity River Pan'],['Arizona','Arizona State','Saguaro Cup'],
  ['Utah','Brigham Young','Summit Flag'],['Colorado','Colorado State','Front Range Rifle'],['Houston','Rice','Oil Derrick Trophy'],
  ['Cincinnati','Miami (Ohio)','Queen City Oar'],['Baylor','Texas Tech','Caprock Spur'],['Central Florida','South Florida','Gulf Breeze Trophy'],
  ['Boise State','Fresno State','Orchard Lantern'],['Wyoming','Utah State','Bear River Rifle'],['New Mexico State','UTEP','Rio Grande Lantern'],
  ['Nevada','UNLV','Great Basin Spike'],['San Jose State','Hawaii','Pacific Paddle'],['Army','Navy','Garrison Cup'],['Texas State','UTSA','Hill Country Saddle'],
  ['Tulane','Southern Mississippi','Pine Belt Bell'],['Memphis','Arkansas State','Bluff City Plow'],['Florida Atlantic','Florida International','Biscayne Cup'],
  ['Appalachian State','Georgia Southern','Mountain Marsh Trophy'],['James Madison','Old Dominion','Tidewater Crown'],['Louisiana','Louisiana-Monroe','Bayou Lantern'],
  ['Troy','South Alabama','Wiregrass Cup'],['Western Kentucky','Middle Tennessee','Barren River Jug'],['Ohio','Marshall','Hocking River Lamp'],
  ['Toledo','Bowling Green','Maumee Anchor'],['Central Michigan','Western Michigan','Mitten Cup'],['Akron','Kent State','Cuyahoga Anchor'],
  ['Ball State','Northern Illinois','Corn Belt Lamp'],['Connecticut','Massachusetts','Yankee Lantern'],['Montana','Montana State','Treasure State Spur']];
const REG=['Atlantic','Southeast','Great Lakes','Plains','Mountain','Pacific']; // recruiting regions (team t.rg, prospect p.rg)
const TD0=[ // schools: [name, (no mascot), shield letters, main, trim, prestige, region, conference]. Rows are never renumbered or removed (saves keep t.sk);
   // rows 0-71 are the original league (6 invented conferences of 12 by row position), later rows joined at the 2026 realignment.
['Penn State','','PNST','#041e42','#ffffff',86,0,7],['Maryland','','MD','#e03a3e','#ffd520',66,0,7],['Virginia','','VA','#232d4b','#f84c1e',64,0,8],['Virginia Tech','','VTEC','#630031','#cf4420',71,0,8],['North Carolina','','NC','#7bafd4','#13294b',72,0,8],['North Carolina State','','NCST','#cc0000','#ffffff',70,0,8],
['Pittsburgh','','PITT','#003594','#ffb81c',69,0,8],['West Virginia','','WV','#002855','#eaaa00',69,0,9],['Syracuse','','SYR','#f76900','#000e54',65,0,8],['Boston College','','BC','#8a100b','#bc9b6a',63,0,8],['Louisville','','LOU','#ad0000','#000000',72,1,8],['Cincinnati','','CIN','#e00122','#000000',66,2,9],
['Alabama','','ALA','#9e1b32','#ffffff',91,1,6],['Auburn','','AUB','#0c2340','#e87722',79,1,6],['Georgia','','GA','#ba0c2f','#000000',91,1,6],['Florida','','FLA','#0021a5','#fa4616',82,1,6],['Florida State','','FLST','#782f40','#ceb888',80,1,8],['Miami','','MIA','#f47321','#005030',79,1,8],
['Mississippi','','MISS','#ce1126','#14213d',77,1,6],['Mississippi State','','MSST','#660000','#ffffff',68,1,6],['Tennessee','','TENN','#ff8200','#ffffff',81,1,6],['Kentucky','','KY','#0033a0','#ffffff',68,1,6],['Louisiana State','','LA','#461d7c','#fdd023',86,1,6],['Arkansas','','ARK','#9d2235','#ffffff',70,1,6],
['Ohio State','','OHST','#bb0000','#666666',92,2,7],['Michigan','','MICH','#00274c','#ffcb05',88,2,7],['Michigan State','','MIST','#18453b','#ffffff',72,2,7],['Indiana','','IND','#990000','#eeedeb',70,2,7],['Wisconsin','','WIS','#c5050c','#ffffff',76,2,7],['Minnesota','','MINN','#7a0019','#ffcc33',69,2,7],
['Iowa','','IOWA','#000000','#ffcd00',75,2,7],['Iowa State','','IAST','#c8102e','#f1be48',70,2,9],['Illinois','','ILL','#13294b','#e84a27',67,2,7],['Northern Illinois','','NILL','#ba0c2f','#000000',58,2,11],['Ohio','','OHIO','#00694e','#ffffff',58,2,14],['Toledo','','TOL','#15397f','#ffda00',60,2,14],
['Texas','','TEX','#bf5700','#ffffff',89,3,6],['Texas Tech','','TXTC','#cc0000','#000000',70,3,9],['Oklahoma','','OKLA','#841617','#fdf9d8',85,3,6],['Oklahoma State','','OKST','#ff7300','#000000',74,3,9],['Kansas','','KAN','#0051ba','#e8000d',63,3,9],['Kansas State','','KAST','#512888','#d1d1d1',72,3,9],
['Missouri','','MIZ','#f1b82d','#000000',74,3,6],['Nebraska','','NEB','#e41c38','#ffffff',74,3,7],['Houston','','HOU','#c8102e','#ffffff',64,3,9],['Tulsa','','TLSA','#002d72','#c5b783',57,3,12],['North Texas','','NTX','#00853e','#ffffff',57,3,12],['Texas State','','TXST','#501214','#8d734a',57,3,10],
['Arizona','','ARIZ','#cc0033','#003366',70,4,9],['Arizona State','','AZST','#8c1d40','#ffc627',72,4,9],['Colorado','','COLO','#cfb87c','#000000',72,4,9],['Utah','','UTAH','#cc0000','#ffffff',78,4,9],['Colorado State','','COST','#1e4d2b','#c8c372',60,4,10],['Wyoming','','WYO','#492f24','#ffc425',59,4,11],
['New Mexico','','NMEX','#ba0c2f','#a7a8aa',54,4,11],['New Mexico State','','NMST','#861f41','#ffffff',52,4,15],['Boise State','','BOIS','#0033a0','#d64309',72,4,10],['Idaho','','IDHO','#b5985a','#000000',52,4,16],['Utah State','','UTST','#0f2439','#8a8d8f',60,4,10],['Nevada','','NEV','#003366','#807f84',56,4,11],
['Oregon','','ORE','#154733','#fee123',88,5,7],['Oregon State','','ORST','#dc4405','#000000',66,5,10],['Washington','','WASH','#4b2e83','#b7a57a',82,5,7],['Washington State','','WAST','#981e32','#5e6a71',66,5,10],['California','','CAL','#003262','#fdb515',68,5,8],['Sacramento State','','SAC','#043927','#c4b581',52,5,14],
['Fresno State','','FRES','#db0032','#002e6d',63,5,10],['San Jose State','','SJST','#0055a2','#e5a823',58,5,11],['San Diego State','','SDST','#a6192e','#000000',62,5,10],['Hawaii','','HAW','#024731','#ffffff',56,5,11],['Montana','','MONT','#70003c','#999999',56,4,16],['Montana State','','MTST','#003875','#b9975b',57,4,16],
['Texas A&M','','TXAM','#500000','#ffffff',82,3,6],['South Carolina','','SC','#73000a','#000000',74,1,6],['Vanderbilt','','VAND','#000000','#a8996e',62,1,6],['Southern California','','SCAL','#990000','#ffc72c',84,5,7],['UCLA','','UCLA','#2d68c4','#f2a900',72,5,7],['Northwestern','','NW','#4e2a84','#ffffff',62,2,7],
['Purdue','','PUR','#000000','#cfb991',63,2,7],['Rutgers','','RUTG','#cc0033','#5f6a72',62,0,7],['Clemson','','CLEM','#f56600','#522d80',86,1,8],['Duke','','DUKE','#003087','#ffffff',64,0,8],['Wake Forest','','WAKE','#000000','#9e7e38',60,0,8],['Georgia Tech','','GATC','#003057','#b3a369',68,1,8],
['Stanford','','STAN','#8c1515','#ffffff',66,5,8],['Southern Methodist','','SMET','#0033a0','#c8102e',70,3,8],['Baylor','','BAY','#154734','#ffb81c',71,3,9],['Brigham Young','','BYNG','#002e5d','#ffffff',72,4,9],['Texas Christian','','TXCR','#4d1979','#a3a9ac',73,3,9],['Central Florida','','CFLA','#000000','#ba9b37',70,1,9],
['Air Force','','AIRF','#003087','#8a8d8f',60,4,11],['UNLV','','UNLV','#cf0a2c','#666666',61,4,11],['UTEP','','UTEP','#041e42','#ff8200',50,4,11],['Army','','ARMY','#000000','#d4bf91',61,0,12],['Navy','','NAVY','#00205b','#c5b783',62,0,12],['Charlotte','','CHAR','#005035','#a49665',50,0,12],
['East Carolina','','ECAR','#592a8a','#fdc82f',57,0,12],['Florida Atlantic','','FATL','#003366','#cc0000',54,1,12],['Memphis','','MEM','#003087','#898d8d',64,1,12],['Rice','','RICE','#00205b','#c1c6c8',52,3,12],['South Florida','','SFLA','#006747','#cfc493',59,1,12],['Temple','','TEM','#9d2235','#ffffff',52,0,12],
['Tulane','','TUL','#006747','#71c5e8',63,1,12],['UAB','','UAB','#1e6b52','#f4c300',53,1,12],['UTSA','','UTSA','#0c2340','#f15a22',59,3,12],['Appalachian State','','APP','#000000','#ffcc00',61,0,13],['Coastal Carolina','','CCAR','#006f71','#a27752',56,0,13],['Georgia Southern','','GASO','#041e42','#87714d',54,1,13],
['Georgia State','','GAST','#0039a6','#c60c30',50,1,13],['James Madison','','JMAD','#450084','#cbb677',62,0,13],['Marshall','','MRSH','#00b140','#ffffff',57,0,13],['Old Dominion','','ODOM','#003057','#7c878e',51,0,13],['Arkansas State','','ARST','#cc092f','#000000',52,1,13],['Louisiana','','LAFY','#ce181e','#ffffff',56,1,13],
['Louisiana-Monroe','','LAMO','#840029','#bd955a',48,1,13],['South Alabama','','SALA','#00205b','#bf0d3e',53,1,13],['Southern Mississippi','','SMIS','#000000','#ffab00',53,1,13],['Troy','','TROY','#8a2432','#b3b5b8',56,1,13],['Louisiana Tech','','LATC','#002f8b','#e31b23',53,1,13],['Akron','','AKR','#041e42','#a89968',46,2,14],
['Ball State','','BALL','#ba0c2f','#ffffff',50,2,14],['Bowling Green','','BGRN','#fe5000','#4f2c1d',52,2,14],['Buffalo','','BUF','#005bbb','#ffffff',51,0,14],['Central Michigan','','CMI','#6a0032','#ffc82e',52,2,14],['Eastern Michigan','','EMI','#006633','#ffffff',50,2,14],['Kent State','','KENT','#002664','#eaab00',45,2,14],
['Miami (Ohio)','','MIOH','#c3142d','#ffffff',56,2,14],['Western Michigan','','WMI','#6c4023','#b5a167',53,2,14],['Massachusetts','','MASS','#881c1c','#ffffff',45,0,14],['Delaware','','DEL','#00539f','#ffd200',48,0,15],['Florida International','','FINT','#081e3f','#b6862c',48,1,15],['Jacksonville State','','JXST','#cc0000','#ffffff',54,1,15],
['Kennesaw State','','KNST','#fdbb30','#000000',47,1,15],['Liberty','','LIB','#002d62','#c41230',60,0,15],['Middle Tennessee','','MTN','#0066cc','#ffffff',50,1,15],['Missouri State','','MOST','#5e0009','#ffffff',47,3,15],['Sam Houston','','SAMH','#f76800','#ffffff',48,3,15],['Western Kentucky','','WKY','#c60c30','#ffffff',55,1,15],
['Notre Dame','','ND','#0c2340','#c99700',87,2,16],['Connecticut','','CONN','#000e2f','#ffffff',55,0,16]
];
const FN='Jalen Marcus DeShawn Tyler Caleb Isaiah Jaylen Malik Bryce Cole Tre Darius Ethan Logan Xavier Javon Hunter Cam Jordan Trey Mason Elijah Quincy Roman Andre Devin Zion Kade Brody Colton Micah Josiah Terrell Nico Rashad Grant Dante Cooper Landon Amari Keon Drew Silas Tavion Reid Omar Jace Beau Kamari Luke Zach Miles Theo Dakota Corey Emeka Kobe Riley Jett Ty'.split(' ');
const LN='Brooks Hale Carter Jennings Moss Whitfield Sanders Pryor Okafor Delgado Reeves Lockett Banks Holloway Fairley Mercer Dawson Price Calloway Vance Tatum Odom Kincaid Bishop Garner Ruffin Marsh Cobb Abernathy Pruitt Stokes Langford Mack Pettaway Shelton Ingram Wofford Boykin Haskins Truitt Ellison Barlow Cantrell Fontenot Hargrove Neal Rhodes Sims Thibodeaux Upshaw Varner Walton Yates Zeller Adeyemi Burrell Castillo Dunbar Easley Fuller Gaines Hollis Irby Jamison Kemp Lyle Mayfield Nash Oakes Pickens Quarles Rollins Strickland Tolliver Underwood Whitaker'.split(' ');
const BOWLS=['Evergreen Bowl','Desert Classic','Harbor Lights Bowl','Lone Pine Bowl','Gulf Coast Classic','Canyon Bowl','Lakeshore Bowl','Rolling Hills Bowl','Pacific Mist Bowl','Riverboat Bowl','Prairie Wind Bowl','Copper State Bowl','Sunrise Bowl','Saltwater Bowl','Red Clay Bowl','Blue Ridge Bowl','Cypress Bowl','Silver Spur Bowl','Northern Lights Bowl','Old Mission Bowl','Lighthouse Bowl','Granite Bowl','Sandhills Bowl','Starlight Bowl','Iron Range Bowl','High Timber Bowl',
  'Spanish Moss Bowl','Limestone Bowl','Mesa Verde Bowl','Tidewater Bowl','High Plains Bowl','Sea Island Bowl','Prairie Fire Bowl','Cypress Knee Bowl','Smoky Mountain Bowl','Pinewood Bowl','Badlands Bowl','Harvest Moon Bowl','Coral Reef Bowl','Golden Valley Bowl','Riverbend Bowl'];
const TROPHY=['Keystone Bell','Blue Ridge Lantern','Longleaf Pine Trophy','Coal Lamp','Erie Canal Cup','Ohio River Oar','Yellowhammer Cup','Okefenokee Trophy','Everglades Cup','Delta Lantern','Cumberland Jug','Ozark Paddle','Great Lakes Crown','Mackinac Bell','Timber Saw','Golden Corn Trophy','Corn Belt Lamp','Maumee Anchor','Caprock Spur','Red Dirt Bell','Flint Hills Plow','River Drum','Oil Derrick Trophy','Hill Country Saddle','Saguaro Cup','Summit Flag','Front Range Rifle','Rio Grande Lantern','Snake River Oar','Great Basin Spike','Cascade Timber','Puget Sound Bell','Gold Rush Pan','Orchard Lantern','Pacific Paddle','Treasure State Spur'];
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
