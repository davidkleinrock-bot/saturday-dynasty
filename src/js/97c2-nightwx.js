/* ---------- weather that matters, night games under the lights (gameday-legacy) ----------
   Weather already lives in 94-gameday.js (g.wx, gdWxFx: rain and downpour raise fumbles and cut completions and deep
   gains, wind cuts deep balls and kicks). On top of it:
     snow slows the game: longer between snaps (fewer plays) and shorter gains on the slick footing; a downpour a little.
     the booth calls weather plays: a wet fumble, a deep ball lost in the rain or the wind (wxBooth, from bthPlay).
   Night games: a big home game for the user (the rival, or a ranked visitor) kicks off under the lights.
   Night + big stage at home: NIGHT_EDGE rating points for the home side (GLE, 37-facilities.js), a louder crowd
   (94-gameday.js gdNoise), and official visitors at a home night game get +NIGHT_VIS (coachBonus('visit')).
   Public API: gdNightPick(gm), glHub(gm), wxBooth(c,xs,ev,g,x), WX_SNOW. */
const WX_SNOW={cs:5,e:.35},WX_POUR={cs:2,e:.1};
const gdWxFxF=gdWxFx;
gdWxFx=function(g,oc){const X=gdWxFxF(g,oc),n=(g.wx&&g.wx.now)||0;if(n===3){X.cs=(X.cs||0)+WX_SNOW.cs;X.e-=WX_SNOW.e}else if(n===2){X.cs=(X.cs||0)+WX_POUR.cs;X.e-=WX_POUR.e}return X};
// a big home game for the user goes under the lights
function gdNightPick(gm){try{if(!S||S.ph!=='reg'||!gm||!hasU(gm)||gm.h!==S.u||gdNeutral(gm))return false;const ro=S.rk[gm.a]||99,ru=S.rk[gm.h]||99;
  return !!gm.rv||T(gm.h).riv===gm.a||ro<=12||(ro<=25&&ru<=25)}catch(e){return false}}
const gdMetaF=gdMeta;
gdMeta=function(gm,keep){if(gm.wx&&gm.ko!=null)return gm;const m=gdMetaF(gm,false);if(m.ko!==2&&gdNightPick(gm))m.ko=2;if(keep){gm.ko=m.ko;gm.wx=m.wx}return m};
// hub tags for this week's game: under the lights, attendance
function glHub(gm){try{if(!S||!gm||S.ph==='off')return '';const m=gdMeta(gm,true),tags=[];
  if(m.ko===2&&gm.h===S.u&&!gdNeutral(gm)&&gdTier(gm,2)===2)tags.push(`<span class="tag epic">Under the lights · home edge +${NIGHT_EDGE}${S.ph==='reg'?' · visits +'+Math.round(NIGHT_VIS*100)+'%':''}</span>`);
  if(!gdNeutral(gm)){const a=bstAttend(gm.h,gm);tags.push(`<span class="tag">${a.sell?'Sellout · '+a.cap.toLocaleString():a.n.toLocaleString()+' expected'}</span>`)}
  const w=m.wx;if(w&&w.p>=45)tags.push(`<span class="tag">${w.t<=34?'Snow likely: slower game, slick ball':'Rain likely: fumbles up, deep balls down'}</span>`);else if(w&&w.w>=18)tags.push('<span class="tag">Windy: deep balls and kicks suffer</span>');
  return tags.length?`<div class="gds gl-tags">${tags.join('')}</div>`:''}catch(e){return ''}}
// booth: a line for weather plays (called from bthPlay in 97c-booth.js)
function wxBooth(c,xs,ev,g,x){try{const w=g.wx||{},n=w.now||0,deep=x.oc==='pd';let k='';
  if(ev==='fum'&&n)k='fum';else if(ev==='inc'&&deep&&(n||w.w>=18))k=n?'wet':'wind';else if(ev==='stop'&&n===3)k='snow';
  if(!k)return false;c.wxe=k;xs.unshift('xwet');return true}catch(e){return false}}
if(typeof BTH==='object'&&BTH)Object.assign(BTH,{xwet:[
  ['wx_f1',0,c=>c.wxe==='fum'?'That wet ball is like a bar of soap. The weather claims another one.':''],
  ['wx_f2',0,c=>c.wxe==='fum'?'Ball security in this stuff is everything, and that one got away.':''],
  ['wx_f3',0,c=>c.wxe==='fum'?'You could see that coming. Nobody can hold on to it tonight.':''],
  ['wx_d1',0,c=>c.wxe==='wet'?'Tough to throw it deep with a wet ball. That one died in the rain.':''],
  ['wx_d2',0,c=>c.wxe==='wet'?'The receiver never had a chance. A slick ball does not travel.':''],
  ['wx_w1',0,c=>c.wxe==='wind'?`The wind took that one. ${c.wind} gusts, and the deep ball is a gamble.`:''],
  ['wx_w2',0,c=>c.wxe==='wind'?'Knocked down by the gusts. I would keep it underneath today.':''],
  ['wx_s1',0,c=>c.wxe==='snow'?'In the snow every yard is a fight. Nobody can cut out there.':''],
  ['wx_s2',0,c=>c.wxe==='snow'?'Footing is gone. This is going to be a slow, grinding night.':'']]});
