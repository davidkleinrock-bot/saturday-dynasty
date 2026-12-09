/* ---------- boot ---------- */
if(typeof document!=='undefined'){
  document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;act(b.dataset.a,b.dataset.v)});
  document.addEventListener('change',e=>{if(e.target.id==='eid'){UI.edit=+e.target.value;render()}});
  document.addEventListener('toggle',e=>{const d=e.target;if(d&&d.dataset&&d.dataset.k)UI.dk[d.dataset.k]=d.open},true);
  const start=d=>{S=(d&&okSave(d.S))?upgradeSave(d.S):loadLocal();if(S&&S.live)UI.prevX=null;render();cloudInit()};
  try{window.claude?.hot?.snapshot?.(()=>({S}))}catch(e){}
  if(window.claude?.hot?.ready)window.claude.hot.ready(start);else start(window.claude?.hot?.data??{});
}else{globalThis.__T={get S(){return S},set S(v){S=v},loadLocal,upgradeSave,emit,newDynasty,uGame,newGame,simGame,finishUser,completeRound,recs,nextYear,takeJob,play,autoOff,autoDef,recruitWeek,rMult,autoRecruit,nationalSigningDay,classRanks,ranks,doScout,doOffer,doVisit,setContact,setSell,setSway,boardAdd,visitCtx,spotsLeft,hrsWk,isOffRec,prospectSheet,signingStep,th,commits,openSpots,ovr,calcUR,resolveEvent,pitches,sg,act:(x,y)=>act(x,y),isPost,confs,postProj,rankAll,crPub,uBowl,seedOf,genSched,on,effOvr,starters,depth,offSteps,riskOf,prepWeek,posMoves,movePos,playedIds,adReview,addXP,coachBonus,budget,spendBudget,buyUpgrade,buyAbility,setArch,setting,adGoals,goalStat,gameEdge,makeDraft,startDynasty,progAct:(a,v)=>progAct(a,v),views:()=>[programView,progSetupView,homeView,schedView,pollView,bowlsView,rosterView,recruitView,legacyView,offView,gameView,setupView,seasonView],UI,playFlash,gdFill,gdMeta,gdPoll,gdShowView,gdHubStrip,gdIntro,gdPicture,sugOff,sugDef,simDrive}}
