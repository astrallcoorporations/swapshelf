/* SwapShelf shell: routing, header, event delegation, boot. */
(function(){
'use strict';
const SS=window.SS, {$,$$,esc}=SS;
const NAV=[['browse','Browse'],['bundles','Bundles'],['wanted','Wanted'],['sell','Sell'],['me','Your shelf'],['how','How it works']];
const TITLES={browse:'SwapShelf',bundles:'Bundles',wanted:'Wanted',sell:'Sell',me:'Your shelf',signin:'Create account',profile:'Your account',survey:'Survey',how:'How it works',admin:'Team console',item:'SwapShelf'};
let raf=0, later=false;

function parse(){
  const h=SS.curHash();
  if(h.startsWith('item-')) return {name:'item',id:h.slice(5)};
  if(h==='admin'||h.startsWith('admin-')) return {name:'admin',tab:h.slice(6)||'overview'};
  return {name:SS.views[h]?h:'browse'};
}
function chrome(){
  const cur=SS.R.name==='item'?'browse':SS.R.name==='profile'?'':SS.R.name;
  const pc=SS.shop.pendingCount();
  $('#nav').innerHTML=NAV.map(([h,l])=>`<a href="#${h}"${cur===h?' aria-current="page"':''}>${l}${h==='me'&&pc?`<span class="nbadge" title="${pc} request${pc>1?'s':''} waiting">${pc}</span>`:''}</a>`).join('');
  const u=SS.me();
  $('#who').innerHTML=`<button class="icon-btn" data-act="theme" aria-label="Switch colour theme" title="Switch theme"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M20 14.5A8 8 0 019.5 4 8 8 0 1020 14.5z"/></svg></button>`+
    (u?`<a class="avatar" href="#profile" aria-label="Your account, ${esc(u.name)}" title="${esc(u.name)}">${esc(u.name[0].toUpperCase())}</a>`:SS.remote&&SS.session?`<a class="btn sm" href="#signin">Finish profile</a>`:`<a class="btn sm" href="#signin">${SS.remote?'Sign in':'Create account'}</a>`);
}
SS.render=function(){
  SS.R=parse();
  const v=SS.views[SS.R.name]();
  $('#app').innerHTML=`<div class="view">${v}</div>`;
  chrome();
  if(SS.regions[SS.R.name]&&['browse','sell'].includes(SS.R.name)) SS.regions[SS.R.name]();
  const it=SS.R.name==='item'&&SS.D.listings.get(SS.R.id);
  document.title=it?it.title+' · SwapShelf':(SS.R.name==='browse'?'SwapShelf':TITLES[SS.R.name]+' · SwapShelf');
  if(SS.OPEN) SS.focusPanel();
};
SS.paint=function(){
  chrome();
  const f=SS.regions[SS.R.name]; if(f) f();
};
SS.onData=function(){
  if(raf) return;
  raf=requestAnimationFrame(()=>{raf=0;
    if(SS.OPEN&&document.activeElement&&document.activeElement.closest&&document.activeElement.closest('.inline')){later=true;return}
    SS.paint()});
};
document.addEventListener('focusout',e=>{if(later&&e.target.closest&&e.target.closest('.inline')){later=false;setTimeout(SS.paint,0)}});
window.addEventListener('hashchange',()=>{
  if(SS.OPEN&&SS.OPEN.route!==SS.curHash()) SS.OPEN=null;
  window.scrollTo(0,0); SS.render();
  if(!SS.OPEN) $('#app').focus({preventScroll:true});
});

/* theme */
function themeApply(){if(SS.DB.theme) document.documentElement.dataset.theme=SS.DB.theme}
SS.acts.theme=()=>{const cur=document.documentElement.dataset.theme||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');SS.DB.theme=cur==='dark'?'light':'dark';themeApply();SS.persist()};

/* events */
document.addEventListener('click',async e=>{
  const tl=e.target.closest('a[data-tab]'); if(tl) SS.shop.TAB=tl.dataset.tab;
  const t=e.target.closest('[data-act]'); if(!t) return;
  const f=SS.acts[t.dataset.act]; if(!f) return;
  try{await f(t,e)}catch(err){SS.fail(err)}
});
function capture(e,final){
  const t=e.target, k=t.dataset&&t.dataset.field;
  if(!SS.OPEN||!k) return false;
  SS.OPEN[k]=t.type==='checkbox'?t.checked:t.value;
  if(t.id==='ip-disc'){const o=$('#ip-disc-out');if(o)o.textContent=t.value+'%'}
  if(final&&(t.type==='checkbox'||t.tagName==='SELECT')&&SS.R.name==='admin'){
    const sel=`[data-field="${k}"]`; SS.paint(); const n=document.querySelector(sel); if(n)n.focus();
  }
  return true;
}
document.addEventListener('input',e=>{if(capture(e,false))return;SS.inputs.forEach(f=>f(e))});
document.addEventListener('change',e=>{if(capture(e,true))return;SS.changes.forEach(f=>f(e))});
document.addEventListener('submit',async e=>{
  e.preventDefault(); const f=SS.forms[e.target.id]; if(!f) return;
  try{await f(e.target,e)}catch(err){SS.fail(err)}
});

/* boot */
themeApply();
SS.render();
SS.init().then(()=>new Promise(r=>setTimeout(r,SS.remote?0:350))).then(()=>{SS.shop.setLoaded(true);SS.render()});
})();
