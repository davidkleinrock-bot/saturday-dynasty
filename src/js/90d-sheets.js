/* ---------- sheets: every overlay closes the same easy way ----------
   Bottom sheets (.psheet after a .shade: player card, release confirmation, award watch, sim ahead, the
   while-you-were-away recap) and the import sheet (#xf-sheet, 82-transfer.js) all get, after each render:
     - a sticky bar on top with the grab handle and a 44px close button (it carries the shade's own
       data-a/data-v, so closing runs exactly the action a backdrop tap runs);
     - a visible backdrop gap above the sheet (CSS: the sheet tops out at 82% and leaves 120px+), dimmed above
       the header so a tap there closes the sheet instead of hitting the menu;
     - swipe down to close: on the bar always, anywhere on the sheet once it is scrolled to the top
       (a downward pull at scrollTop 0 is never an inner scroll), 80px or a quick flick;
     - Escape closes the top sheet, or skips the full-screen shows (weekly show, bracket, awards night).
   The same sheet re-rendered by an action inside it keeps its scroll and does not slide in again.
   No saved state. */
const SH={y:0,lab:null};
function shBar(s){const sh=s.previousElementSibling,isSh=sh&&sh.classList&&sh.classList.contains('shade');
  const at=s.closest&&s.closest('#xf-sheet')?'data-xf="close"':isSh&&sh.dataset.a?`data-a="${esc(sh.dataset.a)}"${sh.dataset.v!=null?` data-v="${esc(sh.dataset.v)}"`:''}`:'data-shx="1"';
  const b=document.createElement('div');b.className='sh-bar';b.innerHTML=`<div class="grab"></div><button class="sh-x" ${at} aria-label="Close">${ico('x',22)}</button>`;return b}
function shAfter(){if(typeof document==='undefined'||!document.querySelectorAll)return;
  const L=document.querySelectorAll('.psheet,#xf-sheet .xf-in');
  for(const s of L){if(s.firstElementChild&&s.firstElementChild.classList.contains('sh-bar'))continue;
    const g=s.firstElementChild&&s.firstElementChild.classList.contains('grab')?s.firstElementChild:null,b=shBar(s);if(g)g.replaceWith(b);else s.insertBefore(b,s.firstChild);
    // the same sheet again (an action inside it re-rendered the page): no slide-in, same scroll
    const lab=s.getAttribute('aria-label')||s.className;if(SH.lab&&lab===SH.lab){s.classList.add('still');const d=s.previousElementSibling;if(d&&d.classList.contains('shade'))d.classList.add('still');if(SH.y)s.scrollTop=SH.y}}
  SH.lab=null;SH.y=0}
// called by render() before it replaces the page
function shKeep(){if(typeof document==='undefined'||!document.querySelector)return;const L=document.querySelectorAll('.psheet'),s=L[L.length-1];
  SH.lab=s?s.getAttribute('aria-label')||s.className:null;SH.y=s?s.scrollTop:0}
function shTop(){if(typeof document==='undefined')return null;const x=document.querySelector('#xf-sheet .xf-in');if(x)return x;const L=document.querySelectorAll('.psheet');return L[L.length-1]||null}
function shClose(s){s=s||shTop();if(!s)return false;const x=s.querySelector('.sh-x');if(!x)return false;
  if(x.dataset.xf){xfClose();return true}if(x.dataset.a){act(x.dataset.a,x.dataset.v);return true}
  const d=s.previousElementSibling;if(d&&d.classList.contains('shade'))d.remove();s.remove();return true}
if(typeof document!=='undefined'&&document.addEventListener){
  let D=null;
  const reset=(s,close)=>{s.style.transition='transform .22s cubic-bezier(.2,.8,.2,1)';if(close){s.style.transform='translateY(110%)';setTimeout(()=>{s.style.transform='';s.style.transition='';shClose(s)},180)}else{s.style.transform='';setTimeout(()=>{s.style.transition=''},240)}};
  document.addEventListener('touchstart',e=>{D=null;if(e.touches.length!==1)return;const t=e.target,s=t&&t.closest?t.closest('.psheet,#xf-sheet .xf-in'):null;if(!s)return;
    if(t.closest('textarea,input,select,.tgl,[type=range]'))return;
    const bar=!!t.closest('.sh-bar');if(!bar&&s.scrollTop>2)return;
    D={s,bar,x:e.touches[0].clientX,y:e.touches[0].clientY,t:Date.now(),on:0}},{passive:true});
  document.addEventListener('touchmove',e=>{if(!D)return;const dx=e.touches[0].clientX-D.x,dy=e.touches[0].clientY-D.y;
    if(!D.on){if(Math.abs(dy)<8&&Math.abs(dx)<8)return;if(dy<=0||Math.abs(dx)>Math.abs(dy)||(!D.bar&&D.s.scrollTop>2)){D=null;return}D.on=1;D.s.style.transition='none'}
    if(e.cancelable)e.preventDefault();D.dy=Math.max(0,dy);D.s.style.transform=`translateY(${D.dy}px)`},{passive:false});
  const end=()=>{if(!D)return;const d=D;D=null;if(!d.on)return;const v=(d.dy||0)/Math.max(1,Date.now()-d.t);reset(d.s,(d.dy||0)>80||(d.dy>36&&v>.6));
    // the touch that ended a drag is not a tap on whatever sits under the finger
    const kill=e=>{e.stopPropagation();e.preventDefault()};document.addEventListener('click',kill,true);setTimeout(()=>document.removeEventListener('click',kill,true),350)};
  document.addEventListener('touchend',end,{passive:true});document.addEventListener('touchcancel',()=>{if(D&&D.on)reset(D.s,false);D=null},{passive:true});
  document.addEventListener('click',e=>{const b=e.target&&e.target.closest&&e.target.closest('[data-shx]');if(b)shClose(b.closest('.psheet'))});
  document.addEventListener('keydown',e=>{if(e.key!=='Escape'||e.defaultPrevented)return;
    if(shClose()){e.preventDefault();return}
    const sk=document.querySelector('.show [data-a=shskip],.aw-ov .aw-x,.aw-ov [data-a=awbrx],.aw-ov [data-a=awanx]');if(sk){e.preventDefault();sk.click()}})}
