/* SwapShelf shell: routing, navigation (site header or app sidebar), event delegation, boot. */
(function(){
'use strict';
const SS=window.SS, {$,$$,esc}=SS;
let raf=0, later=false;

const IC={
  shelf:'<rect x="4" y="4" width="4" height="16" rx="1"/><rect x="10" y="4" width="4" height="16" rx="1"/><path d="M16.5 5.5l3.5 14"/>',
  bundles:'<path d="M3 8l9-5 9 5v8l-9 5-9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
  wanted:'<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>',
  sell:'<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',
  bag:'<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 016 0v2"/>',
  user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>',
  help:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 015 .5c0 1.5-2.5 2-2.5 3.5M12 17h.01"/>',
  shield:'<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
  moon:'<path d="M20 14.5A8 8 0 019.5 4 8 8 0 1020 14.5z"/>',
  out:'<path d="M9 4H5v16h4M16 8l4 4-4 4M20 12H9"/>',
  check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  alert:'<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17h.01"/>',
  coin:'<circle cx="12" cy="12" r="9"/><path d="M9 9.5c.5-1 1.6-1.5 3-1.5 1.8 0 3 .8 3 2s-1.2 1.7-3 2-3 .8-3 2 1.2 2 3 2c1.4 0 2.5-.5 3-1.5M12 6v2M12 16v2"/>',
  box:'<path d="M4 8l8-4 8 4v8l-8 4-8-4z"/><path d="M4 8l8 4 8-4"/>',
  arrow:'<path d="M5 12h14M13 6l6 6-6 6"/>'
};
const ic=(n,s=20)=>`<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n]}</svg>`;
SS.ic=ic;
const LOGO='<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="3" y="5" width="7" height="22" rx="1.5" fill="currentColor"/><rect x="12" y="9" width="7" height="18" rx="1.5" fill="var(--mark)" stroke="currentColor" stroke-width="2"/><rect x="21" y="4" width="8" height="23" rx="1.5" fill="currentColor" transform="rotate(8 25 15)"/></svg>';
const SITE_NAV=[['browse','Browse'],['bundles','Bundles'],['wanted','Wanted'],['sell','Sell'],['me','Your shelf'],['how','How it works']];
const APP_NAV=[['browse','Shelf','shelf'],['bundles','Bundles','bundles'],['wanted','Wanted','wanted'],['sell','Sell','sell'],['me','Your shelf','bag']];
const TITLES={browse:'SwapShelf',bundles:'Bundles',wanted:'Wanted',sell:'Sell',me:'Your shelf',signin:'Sign in',profile:'Profile',seller:'Seller',survey:'Survey',how:'How it works',admin:'Team console',item:'SwapShelf'};
const greeting=()=>{const h=new Date().getHours();return h<5?'Good evening':h<12?'Good morning':h<17?'Good afternoon':'Good evening'};
SS.greeting=greeting;
SS.avatarHue=n=>{let h=0;for(const c of String(n||'?'))h=(h*31+c.charCodeAt(0))%360;return h};
SS.avatar=(name,size)=>`<span class="avatar-lg" style="--ah:${SS.avatarHue(name)};--s:${size||72}px" aria-hidden="true">${esc(String(name||'?')[0].toUpperCase())}</span>`;

function parse(){
  const h=SS.curHash();
  if(h.startsWith('item-')) return {name:'item',id:h.slice(5)};
  if(h.startsWith('seller-')) return {name:'seller',id:h.slice(7)};
  if(h==='admin'||h.startsWith('admin-')) return {name:'admin',tab:h.slice(6)||'overview'};
  return {name:SS.views[h]?h:'browse'};
}
function chrome(){
  const u=SS.me(), app=!!u, pc=SS.shop.pendingCount();
  document.body.dataset.mode=app?'app':'site';
  const R=SS.R.name, cur=R==='item'||R==='seller'?'browse':R==='signin'?'':R;
  const badge=pc?`<span class="nbadge" title="${pc} request${pc>1?'s':''} waiting">${pc}</span>`:'';
  if(!app){
    $('#nav').innerHTML=SITE_NAV.map(([h,l])=>`<a href="#${h}"${cur===h?' aria-current="page"':''}>${l}</a>`).join('');
    $('#who').innerHTML=`<button class="icon-btn" data-act="theme" aria-label="Switch colour theme" title="Switch theme">${ic('moon')}</button>`+
      (SS.remote&&SS.session?`<a class="btn sm" href="#signin">Finish profile</a>`:`<a class="btn sm" href="#signin">${SS.remote?'Sign in':'Create account'}</a>`);
    return;
  }
  const item=([h,l,i])=>`<a href="#${h}"${cur===h?' aria-current="page"':''}>${ic(i)}<span>${l}</span>${h==='me'?badge:''}</a>`;
  const showConsole=SS.isAdmin()||!SS.remote;
  const verified=u.verified==='verified';
  $('#side').innerHTML=`<a class="logo" href="#browse" aria-label="SwapShelf shelf">${LOGO}SwapShelf</a>
    <nav class="sidenav" aria-label="Main">${APP_NAV.map(item).join('')}</nav>
    <p class="side-label">More</p>
    <nav class="sidenav" aria-label="More">
      <a href="#profile"${cur==='profile'?' aria-current="page"':''}>${ic('user')}<span>Profile</span></a>
      <a href="#how"${cur==='how'?' aria-current="page"':''}>${ic('help')}<span>How it works</span></a>
      ${showConsole?`<a href="#admin"${cur==='admin'?' aria-current="page"':''}>${ic('shield')}<span>Team console</span></a>`:''}
    </nav>
    <div class="side-foot">
      <a class="userchip" href="#profile">${SS.avatar(u.name,36)}<span class="uc-text"><b>${esc(u.name)}</b><small>${verified?'Verified':'Verification pending'}</small></span></a>
      <button class="icon-btn sm" data-act="theme" aria-label="Switch colour theme" title="Switch theme">${ic('moon',18)}</button>
    </div>`;
  $('#mbar').innerHTML=`<a class="logo" href="#browse" aria-label="SwapShelf shelf">${LOGO}SwapShelf</a><div class="bar-r"><button class="icon-btn" data-act="theme" aria-label="Switch colour theme">${ic('moon')}</button><a class="avatar-link" href="#profile" aria-label="Profile">${SS.avatar(u.name,40)}</a></div>`;
  const tab=([h,l,i])=>`<a href="#${h}"${cur===h?' aria-current="page"':''}>${ic(i,22)}<span>${l}</span>${h==='me'?badge:''}</a>`;
  $('#tabbar').innerHTML=[['browse','Shelf','shelf'],['bundles','Bundles','bundles'],['sell','Sell','sell'],['me','Yours','bag'],['profile','Profile','user']].map(tab).join('');
}
SS.chrome=chrome;
SS.render=function(){
  SS.R=parse();
  const v=SS.views[SS.R.name]();
  $('#app').innerHTML=`<div class="view">${v}</div>`;
  chrome();
  if(SS.regions[SS.R.name]&&['browse','sell','profile'].includes(SS.R.name)) SS.regions[SS.R.name]();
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
  window.scrollTo(0,0);
  const go=()=>{SS.render();if(!SS.OPEN)$('#app').focus({preventScroll:true})};
  if(document.startViewTransition&&!matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(go); else go();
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
