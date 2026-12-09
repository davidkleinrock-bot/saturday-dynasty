// Creates real v1 saves using the ORIGINAL game file, so migrations are tested against true old data.
const {load}=require('./harness');const fs=require('fs');
const orig=__dirname+'/../original/saturday-dynasty-v1.html';
function run(seed,fn,name){const T=load(orig,seed);T.newDynasty('Coach Fixture',seed%40,null);fn(T);fs.writeFileSync(__dirname+'/../tests/fixtures/'+name+'.json',JSON.stringify(T.S));console.log('wrote',name,T.S.ph,T.S.wk,T.S.yr)}
const simWeek=T=>{const gm=T.uGame();if(gm){const g=T.newGame(gm.h,gm.a,true);T.simGame(g);T.finishUser(g)}else T.completeRound()};
run(7,T=>{},'v1-fresh');
run(11,T=>{for(let i=0;i<6;i++)simWeek(T)},'v1-midseason');
run(13,T=>{for(let i=0;i<6;i++)simWeek(T);const gm=T.uGame();const g=T.newGame(gm.h,gm.a);T.S.live=g;for(let i=0;i<20;i++)T.play(g,T.autoOff(g),T.autoDef(g))},'v1-live-game');
run(17,T=>{let n=0;while(T.S.ph!=='off'&&n++<40)simWeek(T)},'v1-offseason');
run(19,T=>{for(let y=0;y<3;y++){let n=0;while(T.S.ph!=='off'&&n++<40)simWeek(T);T.nextYear()}for(let i=0;i<4;i++)simWeek(T)},'v1-year4');
// mid-postseason saves (old 8-team playoff): title week, quarterfinals (with and without a bowl), semifinals, title game
const until=(T,ph)=>{let n=0;while(T.S.ph!==ph&&n++<40)simWeek(T)};
run(29,T=>until(T,'ccg'),'v1-ccg');run(31,T=>until(T,'po1'),'v1-po1');run(37,T=>until(T,'po2'),'v1-po2');run(41,T=>until(T,'po3'),'v1-po3');
for(const seed of [43,47,53,59,61,67,71,73]){const T=load(orig,seed);T.newDynasty('Coach Fixture',seed%40,null);until(T,'po1');if(T.S.bowl){fs.writeFileSync(__dirname+'/../tests/fixtures/v1-po1-bowl.json',JSON.stringify(T.S));console.log('wrote v1-po1-bowl',seed);break}}
// custom team
{const T=load(orig,23);T.newDynasty('Custom Coach',5,{n:'My Town',m:'Mighty Ducks',ab:'MTD',c1:'#123456',c2:'#abcdef'});for(let i=0;i<3;i++)simWeek(T);fs.writeFileSync(__dirname+'/../tests/fixtures/v1-custom-team.json',JSON.stringify(T.S));console.log('wrote custom')}
