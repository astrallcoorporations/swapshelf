(function(){
'use strict';
const $=(s,r=document)=>r.querySelector(s);
const $$=(s,r=document)=>Array.from(r.querySelectorAll(s));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const inr=n=>'₹'+Math.round(n).toLocaleString('en-IN');
const rid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const store={get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}}};
const ago=t=>{const m=Math.max(1,Math.round((Date.now()-t)/60000));if(m<60)return m+' min ago';const h=Math.round(m/60);if(h<24)return h+' h ago';const d=Math.round(h/24);return d+(d===1?' day ago':' days ago')};

const CATS={book:'Textbooks',lab:'Lab gear',calc:'Calculators',stat:'Stationery',note:'Notebooks'};
const HUES={book:215,lab:190,calc:260,stat:35,note:100};
const COND={
  new:{label:'Like New',desc:'No marks. Pages and spine are crisp.',disc:40},
  hl:{label:'Highlighted',desc:'Some highlighting or underlining. Fully readable.',disc:45},
  an:{label:'Annotated',desc:'Notes in the margins. Complete and usable.',disc:50}
};
const SCHOOLS=['Lakeview International School','Marina Heights Senior Secondary','Adyar Valley School','St. Aldric\'s Matriculation'];
const CLASSES=['Class 6','Class 7','Class 8','Class 9','Class 10','Class 11','Class 12'];
const PICKUP=['Mon, week 1','Tue, week 1','Wed, week 1','Thu, week 1','Fri, week 1'];
const FEE=0.12, BUNDLE_FEE=40, STARTER='swapshelf';
const priceFor=(retail,d)=>Math.max(5,Math.round(retail*(1-d/100)/5)*5);
const feeFor=p=>Math.round(p*FEE);
const STATUS={live:'Live',requested:'Request sent',confirmed:'Confirmed',sold:'Handed over'};
const ISSUES=['Not in the condition listed','Pages or parts missing','Wrong item','Something else'];

const CK='<svg class="ck" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8.5l3.2 3L13 4.5"/></svg>';
const HEART='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-9.2-9.4C1.6 7.6 3.7 4.5 7 4.5c2 0 3.4 1.1 5 3 1.6-1.9 3-3 5-3 3.3 0 5.4 3.1 4.2 6.6-1.7 4.800-9.200 9.400-9.200 9.400z"/></svg>';

/* ---------- art ---------- */
function art(cat,subj){
  const s=String(subj||'').toUpperCase().slice(0,8);
  const V='viewBox="0 0 200 150" aria-hidden="true"';
  if(cat==='lab') return `<svg ${V}><path class="s3" stroke="hsl(var(--h) 40% 40%)" stroke-width="2.5" stroke-linejoin="round" d="M72 16l28 14 28-14 28 22-12 22-8-6v70H64V54l-8 6-12-22z"/><path class="s4" d="M100 30v100M86 50l14 14 14-14"/><rect class="s1" x="74" y="92" width="18" height="16" rx="2"/><rect class="s1" x="108" y="92" width="18" height="16" rx="2"/></svg>`;
  if(cat==='calc') return `<svg ${V}><rect class="s2" x="62" y="12" width="76" height="126" rx="10"/><rect class="s3" x="71" y="22" width="58" height="26" rx="3"/><text class="t" x="124" y="41" text-anchor="end">0.</text>${[0,1,2,3].map(r=>[0,1,2,3].map(c=>`<circle class="${r===3&&c===3?'s1':'s3'}" cx="${79+c*15.3}" cy="${64+r*17}" r="5.2" style="opacity:${r===3&&c===3?1:.85}"/>`).join('')).join('')}</svg>`;
  if(cat==='stat') return `<svg ${V}><rect class="s1" x="34" y="48" width="132" height="78" rx="8"/><rect class="s2" x="34" y="48" width="132" height="22" rx="8"/><path class="s3" d="M70 48a30 30 0 0160 0z" style="opacity:.9"/><path class="s4" d="M100 48V22M86 40l14-16 14 16"/><rect class="s3" x="82" y="88" width="36" height="16" rx="3"/><text class="t" x="100" y="100" text-anchor="middle">${esc(s)||'SET'}</text></svg>`;
  if(cat==='note') return `<svg ${V}><rect class="s2" x="52" y="24" width="96" height="112" rx="5" transform="rotate(-5 100 80)"/><rect class="s1" x="52" y="18" width="96" height="112" rx="5" transform="rotate(2 100 80)"/><rect class="s3" x="66" y="40" width="68" height="20" rx="3" transform="rotate(2 100 80)"/>${[0,1,2,3,4].map(i=>`<circle class="s3" cx="${64+i*18}" cy="20" r="3.5" transform="rotate(2 100 80)"/>`).join('')}<text class="t" x="100" y="55" text-anchor="middle" transform="rotate(2 100 80)">${esc(s)||'NOTES'}</text></svg>`;
  return `<svg ${V}><rect class="s1" x="56" y="12" width="88" height="126" rx="5"/><rect class="s2" x="56" y="12" width="13" height="126" rx="4"/><rect class="s3" x="78" y="32" width="56" height="34" rx="3"/><text class="t" x="106" y="53" text-anchor="middle">${esc(s)}</text><rect class="s3" x="78" y="80" width="38" height="4" rx="2" style="opacity:.7"/><rect class="s3" x="78" y="90" width="28" height="4" rx="2" style="opacity:.5"/></svg>`;
}
const artBox=(it,extra='')=>`<div class="art" style="--h:${it.hue||HUES[it.cat]||200}">${it.photo?`<img class="photo" alt="${esc(it.title)}" src="${esc(it.photo)}">`:art(it.cat,it.subj)}${extra}</div>`;
const condPill=c=>`<span class="pill ${c}"><i></i>${COND[c].label}</span>`;

/* ---------- starter stock (SwapShelf's own seed inventory) ---------- */
function mk(i,title,cat,subj,hue,cls,cond,retail,school){
  return {id:'s'+i,title,cat,subj,hue,cls,cond,retail,price:priceFor(retail,COND[cond].disc),note:(cat==='book'||cat==='note')?COND[cond].desc:{new:'Like new. No marks or wear.',hl:'Light use. Fully working.',an:'Some wear. Complete and working.'}[cond],
    sellerId:STARTER,sellerName:'SwapShelf starter stock',sellerCls:'',school,status:'live',created:1760000000000+i*3600000};
}
function starter(){
  const L=SCHOOLS[0],M=SCHOOLS[1],A=SCHOOLS[2],S=SCHOOLS[3];
  return [
    mk(1,'Concise Physics, Part 1','book','PHYSICS',215,'Class 11','hl',520,L),
    mk(2,'Mathematics, R.D. Sharma','book','MATHS',20,'Class 10','new',790,L),
    mk(3,'Science Lab Manual','book','LAB',150,'Class 9','an',340,L),
    mk(4,'Lab coat, size M, white cotton','lab','',190,'Class 9','new',450,L),
    mk(5,'Casio fx-991EX scientific calculator','calc','',260,'Class 11','new',1450,L),
    mk(6,'Camlin geometry box, complete','stat','GEOM',35,'Class 6','hl',220,L),
    mk(7,'Oxford English Grammar','book','ENGLISH',340,'Class 8','hl',395,L),
    mk(8,'Set of 6 Classmate notebooks, unused','note','RULED',100,'Class 8','new',360,L),
    mk(9,'Science, Class 9 textbook','book','SCIENCE',150,'Class 9','hl',395,L),
    mk(10,'Chemistry Part 2','book','CHEM',170,'Class 12','an',480,M),
    mk(11,'Lab coat, size S','lab','',280,'Class 8','hl',450,M),
    mk(12,'Orient BlackSwan School Atlas','book','ATLAS',60,'Class 7','new',310,M),
    mk(13,'Biology Companion','book','BIO',130,'Class 10','hl',410,M),
    mk(14,'Drawing kit with compass','stat','DRAW',300,'Class 6','new',275,A),
    mk(15,'Casio fx-82MS calculator','calc','',45,'Class 9','hl',650,A),
    mk(16,'Social Science, Class 10','book','SOCIAL',10,'Class 10','an',360,A),
    mk(17,'Graph and rough notebooks, pack of 4','note','GRAPH',200,'Class 7','new',240,S),
    mk(18,'Lab coat, size L','lab','',80,'Class 11','an',450,S),
    mk(19,'Mathematics Class 12, Part 1','book','MATHS',250,'Class 12','hl',520,S)
  ];
}

/* ---------- data layer: shared db when available, this browser otherwise ---------- */
const ENV={mode:'local',db:null,user:null,uid:null,canWrite:true,error:null};
const D={listings:new Map(),wanted:new Map(),profile:null,loaded:false};
const MAP={listings:D.listings,wanted:D.wanted};
const LS='swapshelf.v2';
let L=store.get(LS,{});
const persist=()=>store.set(LS,{
  uid:L.uid,theme:L.theme,school:L.school,wish:L.wish||[],
  profile:ENV.mode==='local'?D.profile:null,
  listings:ENV.mode==='local'?[...D.listings.values()]:L.listings,
  wanted:ENV.mode==='local'?[...D.wanted.values()]:L.wanted
});
function ME(){return D.profile&&ENV.uid?{...D.profile,id:ENV.uid}:null}
const strip=o=>JSON.parse(JSON.stringify(o));
function explain(e){
  if(e&&e.code==='invalid_argument') return new Error('You have view-only access. Ask the owner for Contributor access to list and reserve.');
  if(e&&e.code==='quota_exceeded') return new Error('The shelf is full for now. Try again later.');
  return e instanceof Error?e:new Error('Something went wrong. Try again.');
}
async function write(coll,id,doc){
  const m=MAP[coll], prev=m.get(id); doc={...doc,id}; m.set(id,doc); onData();
  try{ if(ENV.mode==='remote') await ENV.db.doc(coll+'/'+id).set(strip(doc)); else if(!persist()) throw new Error('This browser has no room left. Remove a photo and try again.'); }
  catch(e){ prev?m.set(id,prev):m.delete(id); onData(); throw explain(e) }
}
const patch=(coll,id,f)=>write(coll,id,{...MAP[coll].get(id),...f});
async function erase(coll,id){
  const m=MAP[coll], prev=m.get(id); m.delete(id); onData();
  try{ if(ENV.mode==='remote') await ENV.db.doc(coll+'/'+id).delete(); else persist(); }
  catch(e){ if(prev)m.set(id,prev); onData(); throw explain(e) }
  return prev;
}
async function saveProfile(p){
  const prev=D.profile; D.profile=p;
  try{ if(ENV.mode==='remote') await ENV.db.doc('profiles/'+ENV.uid).set(strip(p)); else persist(); }
  catch(e){ D.profile=prev; throw explain(e) }
}
async function initData(){
  try{
    if(window.claude&&claude.use){
      const [db,user]=await Promise.all([claude.use('db'),claude.use('user')]);
      if(db&&user){const id=await user.id(); if(id){ENV.db=db;ENV.user=user;ENV.uid=id;ENV.mode='remote'}}
    }
  }catch(e){}
  if(ENV.mode==='remote'){
    try{ENV.canWrite=(await ENV.user.can('data.write'))!==false}catch(e){}
    try{const s=await ENV.db.doc('profiles/'+ENV.uid).get(); if(s.exists) D.profile=s.data()}catch(e){}
    const got={};
    const sub=(coll)=>ENV.db.collection(coll).onSnapshot(snap=>{
      const m=MAP[coll]; m.clear(); snap.docs.forEach(d=>m.set(d.id,{...d.data(),id:d.id}));
      got[coll]=true; if(got.listings&&got.wanted&&!D.loaded){D.loaded=true} onData(true);
    },err=>{ENV.error=err;D.loaded=true;onData(true)});
    sub('listings'); sub('wanted');
    setTimeout(()=>{if(!D.loaded){D.loaded=true;onData(true)}},10000);
  }else{
    L.uid=L.uid||('u'+rid()); ENV.uid=L.uid; D.profile=L.profile||null;
    (L.listings||starter()).forEach(x=>D.listings.set(x.id,x));
    (L.wanted||[]).forEach(x=>D.wanted.set(x.id,x));
    persist(); await sleep(450); D.loaded=true; onData(true);
  }
}

/* ---------- toasts and busy buttons ---------- */
function toast(msg,o={}){
  const el=document.createElement('div'); el.className='toast'+(o.err?' err':'');
  el.innerHTML=`<span>${esc(msg)}</span>`;
  let t=null; const kill=()=>{clearTimeout(t);el.remove()};
  if(o.action){const b=document.createElement('button');b.textContent=o.action.label;b.onclick=()=>{o.action.fn();kill()};el.appendChild(b)}
  const wrap=$('#toasts'); wrap.appendChild(el); while(wrap.children.length>3) wrap.firstChild.remove();
  if(!o.err){const ms=o.ms||4000;const arm=()=>{t=setTimeout(kill,ms)};arm();el.onmouseenter=()=>clearTimeout(t);el.onmouseleave=arm;el.onfocusin=()=>clearTimeout(t)}
  else if(!o.action){const b=document.createElement('button');b.textContent='Dismiss';b.onclick=kill;el.appendChild(b)}
}
const fail=e=>toast(e&&e.message?e.message:'Something went wrong. Try again.',{err:true});
async function withBusy(btn,{busy,done},fn){
  if(btn.getAttribute('aria-busy')==='true') return;
  const orig=btn.innerHTML; btn.style.minWidth=btn.offsetWidth+'px';
  btn.setAttribute('aria-busy','true'); btn.innerHTML=`<span class="spin"></span>${busy}`;
  try{
    const r=await fn(); btn.removeAttribute('aria-busy');
    if(done&&btn.isConnected){btn.classList.add('is-done');btn.innerHTML=CK+done;await sleep(900)}
    if(btn.isConnected){btn.classList.remove('is-done');btn.innerHTML=orig;btn.style.minWidth=''}
    return r;
  }catch(e){btn.removeAttribute('aria-busy');btn.innerHTML=orig;btn.style.minWidth='';throw e}
}
/* ---------- state ---------- */
let R={name:'browse'}, F={q:'',cat:'all',cond:'all',sort:'new'}, TAB='buying';
let school=(L.school&&SCHOOLS.includes(L.school))?L.school:SCHOOLS[0];
let draft={cond:'hl',disc:null,photo:null,title:'',cls:null};
let retHash=null, raf=0, later=false;
/* Inline panels: the one open form (reserve, edit, report) lives here so snapshot re-renders keep its values. */
let OPEN=null;
const curHash=()=>location.hash.slice(1)||'browse';
const openIs=(kind,id)=>!!OPEN&&OPEN.kind===kind&&OPEN.id===id;
function focusPanel(){requestAnimationFrame(()=>{const f=$('.inline select,.inline input,.inline textarea');if(f){f.focus({preventScroll:true});f.closest('.inline').scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})}})}
function panelReserve(){
  const o=OPEN;
  return `<div class="inline" role="group" aria-label="Reserve ${esc(o.title)}">
   <p><b>${o.ids.length>1?o.ids.length+' items':esc(o.title)}</b>. ${inr(o.total)} to pay at pickup.</p>
   <label class="f">Pickup day<select id="ip-slot" data-field="slot">${PICKUP.map(x=>`<option${x===o.slot?' selected':''}>${x}</option>`).join('')}</select></label>
   <label class="f">Message to the seller <span class="hint">Optional</span><textarea id="ip-note" data-field="note" maxlength="160" placeholder="e.g. I'm in 9B, I can come after lunch.">${esc(o.note)}</textarea></label>
   <div class="acts"><button class="btn ghost" data-act="ip-close">Cancel</button><button class="btn" data-act="send-req">Send request</button></div></div>`;
}
function panelEdit(){
  const o=OPEN;
  return `<div class="inline" role="group" aria-label="Edit ${esc(o.title)}">
   <label class="f"><span>Discount to retail: <b id="ip-disc-out">${o.disc}%</b></span><input id="ip-disc" data-field="disc" type="range" min="40" max="50" step="1" value="${o.disc}"></label>
   <label class="f">Condition details<textarea id="ip-note" data-field="note" maxlength="200">${esc(o.note)}</textarea></label>
   <div class="acts"><button class="btn ghost" data-act="ip-close">Cancel</button><button class="btn" data-act="edit-save">Save changes</button></div></div>`;
}
function panelReport(){
  const o=OPEN;
  return `<div class="inline" role="group" aria-label="Report an issue with ${esc(o.title)}">
   <p class="muted">Tell the seller what is wrong. The listing is flagged until you both sort it out.</p>
   <label class="f">What's wrong?<select id="ip-why" data-field="why">${ISSUES.map(x=>`<option${x===o.why?' selected':''}>${x}</option>`).join('')}</select></label>
   <label class="f">Details <span class="hint">Optional</span><textarea id="ip-text" data-field="text" maxlength="200">${esc(o.text)}</textarea></label>
   <div class="acts"><button class="btn ghost" data-act="ip-close">Cancel</button><button class="btn" data-act="send-report">Send report</button></div></div>`;
}
const panelFor=(kind,id)=>openIs(kind,id)?({reserve:panelReserve,edit:panelEdit,report:panelReport})[kind]():'';
function openPanel(o){OPEN={route:curHash(),...o};paint();focusPanel()}
const closePanel=()=>{OPEN=null;paint()};
const wish=()=>L.wish||(L.wish=[]);
const isMine=it=>{const m=ME();return !!m&&it.sellerId===m.id};
const isBuyer=it=>{const m=ME();return !!m&&it.buyerId===m.id};
const go=h=>{location.hash='#'+h};
const net=it=>it.price-feeFor(it.price);
const listings=()=>[...D.listings.values()];
function themeApply(){if(L.theme) document.documentElement.dataset.theme=L.theme}

/* ---------- chrome ---------- */
const NAV=[['browse','Browse'],['bundles','Bundles'],['wanted','Wanted'],['sell','Sell'],['me','Your shelf'],['how','How it works']];
function pendingCount(){const m=ME();return m?listings().filter(x=>x.sellerId===m.id&&x.status==='requested').length:0}
function renderChrome(){
  const cur=R.name==='item'?'browse':R.name==='profile'?'':R.name; const pc=pendingCount();
  $('#nav').innerHTML=NAV.map(([h,l])=>`<a href="#${h}"${cur===h?' aria-current="page"':''}>${l}${h==='me'&&pc?`<span class="nbadge" title="${pc} request${pc>1?'s':''} waiting">${pc}</span>`:''}</a>`).join('');
  const u=ME();
  $('#who').innerHTML=`<button class="icon-btn" data-act="theme" aria-label="Switch colour theme" title="Switch theme"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M20 14.5A8 8 0 019.5 4 8 8 0 1020 14.5z"/></svg></button>`+
    (u?`<a class="avatar" href="#profile" aria-label="Your profile, ${esc(u.name)}" title="${esc(u.name)}">${esc(u.name[0].toUpperCase())}</a>`:`<a class="btn sm" href="#signin">Create profile</a>`);
  $('#foot-mode').textContent=ENV.mode==='remote'?'Listings are shared with everyone at your school.':'Listings are saved in this browser.';
}

/* ---------- cards ---------- */
const offPct=it=>Math.round((1-it.price/it.retail)*100);
function actionFor(it){
  if(isMine(it)) return `<a class="btn ghost" href="#me" data-tab="selling">${it.status==='requested'?'Review request':'Your listing'}</a>`;
  if(isBuyer(it)&&['requested','confirmed','sold'].includes(it.status)) return `<a class="btn" href="#me" data-tab="buying">${STATUS[it.status]}. View</a>`;
  if(it.status==='live') return `<button class="btn" data-act="reserve" data-id="${it.id}">Reserve for pickup</button>`;
  return `<button class="btn ghost" disabled>Reserved</button>`;
}
function card(it){
  const wished=wish().includes(it.id);
  return `<article class="card">${artBox(it,`<span class="badge">${condPill(it.cond)}</span><button class="wish" data-act="wish" data-id="${it.id}" aria-pressed="${wished}" aria-label="Save ${esc(it.title)}">${HEART}</button>`)}
   <div class="cbody"><h3><a href="#item-${it.id}">${esc(it.title)}</a></h3><p class="muted small">${esc(it.cls)} · ${CATS[it.cat]}</p>
   <p class="price"><b>${inr(it.price)}</b><s>${inr(it.retail)}</s><span class="off">${offPct(it)}% off</span></p>
   <p class="by">${it.sellerId===STARTER?'SwapShelf starter stock':'Sold by '+esc(it.sellerName)+(it.sellerCls?', '+esc(it.sellerCls):'')}</p>${actionFor(it)}</div></article>`;
}
const skelCard=()=>`<div class="card"><div class="art skel" style="border-radius:0"></div><div class="cbody"><div class="skel" style="height:12px;width:40%"></div><div class="skel" style="height:20px;width:80%"></div><div class="skel" style="height:26px;width:55%"></div><div class="skel" style="height:44px;border-radius:999px;margin-top:10px"></div></div></div>`;
const emptyBlock=(h,p,a='')=>`<div class="empty"><h3>${h}</h3><p class="muted">${p}</p>${a}</div>`;

/* ---------- browse ---------- */
function visible(){
  const q=F.q.trim().toLowerCase();
  let v=listings().filter(it=>it.school===school&&it.status!=='sold'&&(F.cat==='all'||it.cat===F.cat)&&(F.cond==='all'||it.cond===F.cond)&&(!q||(it.title+' '+it.cls+' '+CATS[it.cat]).toLowerCase().includes(q)));
  v.sort(F.sort==='low'?(a,b)=>a.price-b.price:F.sort==='save'?(a,b)=>offPct(b)-offPct(a)||b.retail-a.retail:(a,b)=>(b.created||0)-(a.created||0));
  return v;
}
function gridHTML(){
  if(!D.loaded) return Array.from({length:6},skelCard).join('');
  if(ENV.error) return `<div style="grid-column:1/-1">${emptyBlock('The shelf could not load','Check your connection and reload the page.')}</div>`;
  const v=visible();
  if(!v.length) return `<div style="grid-column:1/-1">${emptyBlock('Nothing matches yet',`No listings at ${esc(school)} fit these filters. Clear a filter, post what you are looking for, or list the first one yourself.`,`<div class="cta" style="margin:0"><button class="btn ghost" data-act="clear">Clear filters</button><a class="btn ghost" href="#wanted">Post a request</a><a class="btn" href="#sell">Sell something</a></div>`)}</div>`;
  return v.map(card).join('');
}
function updateGrid(){
  const g=$('#grid'); if(g) g.innerHTML=gridHTML();
  const c=$('#count'); if(c) c.textContent=D.loaded?`${visible().length} items at ${school}`:'Loading the shelf…';
  const s=$('#pulse'); if(s) s.textContent=pulseText();
}
function pulseText(){
  if(!D.loaded) return '';
  const l=listings().filter(x=>x.school===school&&x.status==='live');
  if(!l.length) return `Nothing on the shelf at ${school} yet. Be the first to list something.`;
  const avg=Math.round(l.reduce((a,x)=>a+offPct(x),0)/l.length);
  return `${l.length} ${l.length===1?'item':'items'} on the shelf at ${school}, averaging ${avg}% below retail.`;
}
function vBrowse(){
  return `<section class="hero">
    <div><h1>Last year's books, <span class="mark">this year's savings.</span></h1>
    <p class="lede">Parents spend thousands every year on textbooks, lab coats and calculators that sit unused after finals. Buy them from seniors at 40–50% off, graded and handed over on campus in week one.</p>
    <div class="cta"><button class="btn" data-act="shelf">Browse the shelf</button><a class="btn ghost" href="#sell">Sell your old gear</a></div>
    <p class="pulse" id="pulse">${pulseText()}</p></div>
    <aside class="card-lib" aria-label="Condition grades">
      <div class="head"><span class="mono">SwapShelf grading card</span><span class="mono muted">Pickup: week 1</span></div>
      ${Object.values(COND).map(c=>`<div class="grade-row"><b>${c.label}</b><span class="muted" style="font-size:14px">${c.desc}</span><span class="pct">−${c.disc}%</span></div>`).join('')}
    </aside></section>
  <section id="shelf" aria-labelledby="shelf-h">
    <div class="sec-head"><h2 id="shelf-h">The shelf</h2>
      <label class="school-pick"><span class="muted small">School</span><select id="school" aria-label="School">${SCHOOLS.map(s=>`<option${s===school?' selected':''}>${esc(s)}</option>`).join('')}</select></label></div>
    <div class="filters">
      <input class="search" id="q" type="text" placeholder="Search title or class" value="${esc(F.q)}" aria-label="Search listings">
      <select id="cond" aria-label="Condition"><option value="all">Any condition</option>${Object.entries(COND).map(([k,c])=>`<option value="${k}"${F.cond===k?' selected':''}>${c.label}</option>`).join('')}</select>
      <select id="sort" aria-label="Sort by"><option value="new"${F.sort==='new'?' selected':''}>Newest first</option><option value="low"${F.sort==='low'?' selected':''}>Price, low to high</option><option value="save"${F.sort==='save'?' selected':''}>Biggest saving</option></select>
    </div>
    <div class="chips" role="group" aria-label="Category" style="margin-bottom:16px">${[['all','All'],...Object.entries(CATS)].map(([k,l])=>`<button class="chip" data-act="cat" data-cat="${k}" aria-pressed="${F.cat===k}">${l}</button>`).join('')}</div>
    <p class="muted small count" id="count"></p>
    <div class="grid" id="grid"></div>
  </section>`;
}

/* ---------- item page ---------- */
function trackHTML(it){
  const s=it.status, order=['requested','confirmed','sold'], i=order.indexOf(s);
  return `<div class="track">${[['Requested',0],['Confirmed',1],['Handed over',2]].map(([l,k])=>`<span class="${i>=k?'on':''}">${l}</span>`).join('')}</div>`;
}
function itemBody(){
  const it=D.listings.get(R.id);
  if(!D.loaded) return `<div class="item"><div class="art skel"></div><div style="display:grid;gap:12px"><div class="skel" style="height:24px;width:40%"></div><div class="skel" style="height:44px"></div><div class="skel" style="height:60px"></div></div></div>`;
  if(!it) return emptyBlock('This listing is gone','It may have been sold or removed by the seller.','<a class="btn" href="#browse">Back to the shelf</a>');
  const mine=isMine(it), buyer=isBuyer(it);
  let primary;
  if(mine) primary=`<a class="btn" href="#me" data-tab="selling">${it.status==='requested'?'Review the request':'Manage on Your shelf'}</a>`;
  else if(it.status==='live') primary=`<button class="btn" data-act="reserve" data-id="${it.id}">Reserve for pickup</button>`;
  else if(buyer) primary=`<a class="btn" href="#me" data-tab="buying">${STATUS[it.status]}. View on Your shelf</a>`;
  else primary=`<button class="btn ghost" disabled>Reserved by another buyer</button>`;
  const more=listings().filter(x=>x.id!==it.id&&x.school===it.school&&x.status==='live'&&(x.cls===it.cls||x.cat===it.cat)).slice(0,3);
  return `<div class="item">${artBox(it,`<span class="badge">${condPill(it.cond)}</span><button class="wish" data-act="wish" data-id="${it.id}" aria-pressed="${wish().includes(it.id)}" aria-label="Save ${esc(it.title)}">${HEART}</button>`)}
   <div><h1>${esc(it.title)}</h1>
   <p class="muted">${esc(it.cls)} · ${CATS[it.cat]} · ${it.status==='live'?'Available':STATUS[it.status]}</p>
   <div class="bigprice"><b>${inr(it.price)}</b><s class="muted">${inr(it.retail)}</s><span class="off">You save ${inr(it.retail-it.price)} (${offPct(it)}%)</span></div>
   <div class="cta" style="margin:0 0 6px">${primary}<button class="btn ghost" data-act="wish" data-id="${it.id}" aria-pressed="${wish().includes(it.id)}">${wish().includes(it.id)?'Saved':'Save for later'}</button></div>
   ${panelFor('reserve',it.id)}
   ${(buyer&&it.status!=='live')?trackHTML(it):''}
   <dl class="meta"><div><dt>Condition</dt><dd>${COND[it.cond].label}</dd></div><div><dt>Seller's note</dt><dd>${esc(it.note||COND[it.cond].desc)}</dd></div><div><dt>Seller</dt><dd>${it.sellerId===STARTER?'SwapShelf starter stock':esc(it.sellerName)+(it.sellerCls?', '+esc(it.sellerCls):'')}</dd></div><div><dt>School</dt><dd>${esc(it.school)}</dd></div>${it.sellerId===STARTER?'':`<div><dt>Listed</dt><dd>${ago(it.created)}</dd></div>`}<div><dt>Pickup</dt><dd>Campus, first week of term</dd></div></dl>
   <p class="muted small">Pay the seller in cash or UPI at handover. If it is not as graded, report it within 48 hours. <a href="#how">How SwapShelf works</a></p>
   ${(buyer&&['confirmed','sold'].includes(it.status)&&!it.issue&&!openIs('report',it.id))?`<div style="margin-top:14px"><button class="btn danger sm" data-act="report" data-id="${it.id}">Report an issue</button></div>`:''}
   ${panelFor('report',it.id)}
   ${it.issue&&(buyer||mine)?`<p class="notice" style="margin-top:14px"><b>Issue reported:</b> ${esc(it.issue.reason)}${it.issue.text?'. '+esc(it.issue.text):''}</p>`:''}
   </div></div>
   ${more.length?`<h2 class="sub-h">More for ${esc(it.cls)}</h2><div class="grid">${more.map(card).join('')}</div>`:''}`;
}
function vItem(){return `<a class="back" href="#browse"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 3L5 8l5 5"/></svg>Back to the shelf</a><div id="body">${itemBody()}</div>`}

/* ---------- bundles (grouped live items per class) ---------- */
function bundleGroups(){
  const g={};
  listings().filter(x=>x.school===school&&x.status==='live').forEach(x=>{(g[x.cls]=g[x.cls]||[]).push(x)});
  const m=ME();
  return CLASSES.filter(c=>g[c]&&g[c].filter(x=>!m||x.sellerId!==m.id).length>=2).map(c=>{
    const items=g[c].filter(x=>!m||x.sellerId!==m.id).sort((a,b)=>(b.created||0)-(a.created||0)).slice(0,6);
    return {cls:c,key:'b-'+c.replace(/\s/g,''),items,retail:items.reduce((a,x)=>a+x.retail,0),price:items.reduce((a,x)=>a+x.price,0)+BUNDLE_FEE};
  });
}
function bundlesBody(){
  if(!D.loaded) return `<div class="bundles">${[1,2].map(()=>`<div class="bundle"><div class="skel" style="min-height:180px;border-radius:0"></div><div class="bb"><div class="skel" style="height:24px;width:50%"></div><div class="skel" style="height:70px"></div></div></div>`).join('')}</div>`;
  const B=bundleGroups();
  if(!B.length) return emptyBlock('No bundles at your school yet',`A bundle appears when two or more items for the same class are on the shelf. Be the one to list the second item.`,'<a class="btn" href="#sell">Sell something</a>');
  return `<div class="bundles">${B.map(b=>{
    const lowest=b.items.reduce((a,x)=>COND[x.cond].disc>COND[a].disc?x.cond:a,'new');
    return `<article class="bundle"><div class="art" style="--h:${b.items[0].hue||200}">${b.items.slice(0,3).map(x=>art(x.cat,x.subj)).join('')}</div>
    <div class="bb"><div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">${condPill(lowest)}<span class="muted small">${b.items.length} items · graded by the lowest item</span></div>
    <h3 style="font-size:24px">${esc(b.cls)} bundle</h3>
    <ul>${b.items.map(x=>`<li><span><a href="#item-${x.id}">${esc(x.title)}</a></span><span>${inr(x.price)}</span></li>`).join('')}<li><span>Handling fee, one handover</span><span>${inr(BUNDLE_FEE)}</span></li></ul>
    <p class="price"><b>${inr(b.price)}</b><s>${inr(b.retail)}</s><span class="off">Save ${inr(b.retail-b.price)}</span></p>
    ${openIs('reserve',b.key)?panelReserve():`<button class="btn" data-act="reserve-bundle" data-cls="${esc(b.cls)}">Reserve all ${b.items.length} items</button>`}</div></article>`}).join('')}</div>`;
}
function vBundles(){return `<section style="padding-block:36px 0"><div class="sec-head"><h1>Class bundles</h1></div>
  <p class="muted lede-sm">At ${esc(school)}. Everything one class needs from the shelf, in a single pickup. Bundles build themselves from live listings, so they change as sellers add items.</p><div id="body">${bundlesBody()}</div></section>`}

/* ---------- wanted board ---------- */
function wantedBody(){
  if(!D.loaded) return `<div class="list">${[1,2,3].map(()=>`<div class="skel" style="height:72px;border-radius:16px"></div>`).join('')}</div>`;
  const m=ME(), W=[...D.wanted.values()].filter(w=>w.school===school&&!w.found).sort((a,b)=>b.created-a.created);
  if(!W.length) return emptyBlock('No requests yet',`Looking for a specific book or kit at ${esc(school)}? Post it and seniors who have it can list it.`);
  return `<div class="list">${W.map(w=>{
    const mine=m&&w.userId===m.id;
    return `<div class="lrow" style="grid-template-columns:minmax(0,1fr) auto"><div style="min-width:0"><h3>${esc(w.title)}</h3><p class="muted small">${esc(w.cls)} · asked by ${esc(w.userName)} · ${ago(w.created)}${w.note?' · '+esc(w.note):''}</p></div>
    <div class="acts">${mine?`<button class="btn ghost sm" data-act="w-found" data-id="${w.id}">Mark as found</button><button class="btn danger sm" data-act="w-del" data-id="${w.id}">Remove</button>`:`<button class="btn sm" data-act="w-have" data-id="${w.id}">I have this</button>`}</div></div>`}).join('')}</div>`;
}
function vWanted(){
  return `<section style="padding-block:36px 0"><div class="sec-head"><h1>Wanted</h1></div>
  <div class="cols"><div><p class="muted lede-sm">At ${esc(school)}. Can't find a book on the shelf? Ask for it. Sellers see requests for their school and can list the item straight from here.</p><div id="wlist">${wantedBody()}</div></div>
  <form class="panel" id="wform" novalidate><h3 style="font-size:22px">Ask for something</h3>
   <label class="f">What do you need?<input id="w-title" type="text" placeholder="e.g. Concise Chemistry Part 1" autocomplete="off"><span class="err" id="e-w-title"></span></label>
   <label class="f">Class<select id="w-cls" style="width:100%">${CLASSES.map(c=>`<option${ME()&&ME().cls===c?' selected':''}>${c}</option>`).join('')}</select></label>
   <label class="f">Anything else? <input id="w-note" type="text" maxlength="80" placeholder="Edition, size, budget" autocomplete="off"></label>
   <button class="btn" type="submit" id="w-go">Post request</button></form></div></section>`;
}

/* ---------- sign in / profile ---------- */
const notice=()=>ENV.mode==='local'?`<p class="notice">You're using SwapShelf without a shared account, so what you list stays in this browser.</p>`:(!ENV.canWrite?`<p class="notice">You have view-only access. Ask the owner to make you a Contributor so you can list and reserve.</p>`:'');
function vSignin(){
  const u=ME();
  if(u) return `<section style="padding-block:40px"><div class="empty"><h3>You're set up, ${esc(u.name)}</h3><p class="muted">${esc(u.cls)} at ${esc(u.school)}.</p><div class="cta" style="margin:0"><a class="btn" href="#sell">Start selling</a><a class="btn ghost" href="#browse">Browse the shelf</a></div></div></section>`;
  return `<section class="cols" style="padding-block:40px">
   <form class="panel" id="signin" novalidate>
    <h1 style="font-size:32px">Create your profile</h1>
    ${notice()}
    <label class="f">Your name<input id="si-name" type="text" autocomplete="name" placeholder="e.g. Aarav Menon"><span class="err" id="e-si-name"></span></label>
    <div class="row2">
      <label class="f">School<select id="si-school" style="width:100%">${SCHOOLS.map(s=>`<option${s===school?' selected':''}>${esc(s)}</option>`).join('')}</select></label>
      <label class="f">Class<select id="si-cls" style="width:100%">${CLASSES.map(c=>`<option${c==='Class 10'?' selected':''}>${c}</option>`).join('')}</select></label>
    </div>
    <button class="btn" type="submit" id="si-go">Create profile</button>
    <p class="muted small">Buyers and sellers see your first name and class, so you know who you are meeting at pickup.</p>
   </form>
   <div class="panel"><h3 style="font-size:22px">How selling works</h3>
     <ol class="steps"><li><div><b>List it</b><p class="muted">Add a photo, pick the condition grade, and the price lands 40–50% below retail.</p></div></li>
     <li><div><b>A buyer sends a request</b><p class="muted">You confirm or decline. A confirmed request locks in a pickup day.</p></div></li>
     <li><div><b>Hand it over on campus</b><p class="muted">Meet in week 1 of term. You keep the sale price minus a ${Math.round(FEE*100)}% commission.</p></div></li></ol></div>
  </section>`;
}
function vProfile(){
  const u=ME(); if(!u) return vSignin();
  return `<section style="padding-block:36px 0"><div class="sec-head"><h1>Your profile</h1></div>${notice()}
  <form class="panel" id="pform" novalidate style="max-width:520px">
   <label class="f">Name<input id="pf-name" type="text" value="${esc(u.name)}" autocomplete="given-name"><span class="err" id="e-pf-name"></span></label>
   <div class="row2"><label class="f">School<select id="pf-school" style="width:100%">${SCHOOLS.map(x=>`<option${x===u.school?' selected':''}>${esc(x)}</option>`).join('')}</select></label>
   <label class="f">Class<select id="pf-cls" style="width:100%">${CLASSES.map(c=>`<option${c===u.cls?' selected':''}>${c}</option>`).join('')}</select></label></div>
   <div class="acts"><button class="btn" type="submit" id="pf-go">Save changes</button>${ENV.mode==='local'?'<button class="btn danger" type="button" data-act="signout">Sign out</button>':''}</div>
  </form></section>`;
}

/* ---------- sell ---------- */
function dashHTML(){
  const m=ME(); const mineL=listings().filter(x=>x.sellerId===m.id).sort((a,b)=>b.created-a.created);
  if(!mineL.length) return emptyBlock('Nothing listed yet',`Your listings show up here with their status and what you'll earn. Fill in the form to add your first one.`);
  return sellerRows(mineL,true);
}
function sellerRows(L2,withStats){
  const live=L2.filter(x=>x.status==='live'), pend=L2.filter(x=>x.status==='requested'||x.status==='confirmed'), sold=L2.filter(x=>x.status==='sold');
  return `${withStats?`<p class="summary"><b>${live.length}</b> live · <b>${pend.length}</b> in progress · <b>${inr(sold.reduce((a,x)=>a+net(x),0))}</b> earned</p>`:''}
  <div class="list">${L2.map(it=>{
    let a=`<span class="pill ${it.status}"><i></i>${STATUS[it.status]}</span>`+(it.issue?`<span class="pill issue"><i></i>Issue</span>`:'');
    if(it.status==='requested') a+=`<button class="btn sm" data-act="accept" data-id="${it.id}">Confirm</button><button class="btn ghost sm" data-act="decline" data-id="${it.id}">Decline</button>`;
    if(it.status==='confirmed') a+=`<button class="btn sm" data-act="handover" data-id="${it.id}">Mark as handed over</button>`;
    if(it.status==='live') a+=`<button class="btn ghost sm" data-act="edit" data-id="${it.id}">Edit</button><button class="btn danger sm" data-act="del" data-id="${it.id}">Delete</button>`;
    const sub=`${esc(it.cls)} · ${COND[it.cond].label} · ${inr(it.price)} · you ${it.status==='sold'?'earned':'earn'} ${inr(net(it))}`;
    const req=(it.status==='requested'||it.status==='confirmed')?`<p class="small" style="margin-top:4px"><b>${esc(it.buyerName)}</b> wants pickup ${esc(it.slot)}${it.buyerNote?`. “${esc(it.buyerNote)}”`:''}</p>`:'';
    return `<div class="lrow${it.status==='requested'?' req':''}" data-row="${it.id}">${artBox(it)}<div style="min-width:0"><h3><a href="#item-${it.id}">${esc(it.title)}</a></h3><p class="muted small">${sub}</p>${req}</div><div class="acts">${a}</div>${panelFor('edit',it.id)}</div>`}).join('')}</div>`;
}
function vSell(){
  const m=ME(); if(!m) return gate('Create a profile to sell','It takes a few seconds. Buyers at your school will see your first name and class.');
  const sel=COND[draft.cond]; const disc=draft.disc??sel.disc;
  return `<section style="padding-block:36px 0"><div class="sec-head"><h1>List something</h1></div>
  <p class="muted lede-sm">Selling as ${esc(m.name)}, ${esc(m.cls)} at ${esc(m.school)}.</p>${notice()}
  <div class="cols"><form class="panel" id="sellform" novalidate>
    <label class="f">What are you selling?<input id="f-title" type="text" placeholder="e.g. Concise Physics, Part 1" autocomplete="off" value="${esc(draft.title)}"><span class="err" id="e-title"></span></label>
    <div class="row2"><label class="f">Category<select id="f-cat" style="width:100%">${Object.entries(CATS).map(([k,l])=>`<option value="${k}">${l}</option>`).join('')}</select></label>
    <label class="f">Class it's for<select id="f-cls" style="width:100%">${CLASSES.map(c=>`<option${c===(draft.cls||m.cls)?' selected':''}>${c}</option>`).join('')}</select></label></div>
    <fieldset style="border:0;padding:0;margin:0"><legend style="font-weight:500;margin-bottom:8px">Condition grade</legend><div class="grades">
      ${Object.entries(COND).map(([k,c])=>`<label class="grade"><input type="radio" name="cond" value="${k}"${draft.cond===k?' checked':''}><span><b>${c.label}</b><small>${c.desc}</small></span><span class="pct">−${c.disc}%</span></label>`).join('')}</div></fieldset>
    <label class="f">Condition details <span class="hint">Optional. Mention anything a buyer should know.</span><textarea id="f-note" maxlength="200" placeholder="e.g. Highlighted in chapters 1 to 4. No torn pages."></textarea></label>
    <label class="f">Original price in shops (₹)<input id="f-retail" type="number" inputmode="numeric" min="20" max="10000" placeholder="e.g. 520"><span class="err" id="e-retail"></span></label>
    <label class="f"><span>Discount to retail: <b id="disc-out">${disc}%</b></span><input id="f-disc" type="range" min="40" max="50" step="1" value="${disc}"><span class="hint">Listings stay between 40% and 50% off so buyers know what to expect.</span></label>
    <div class="drop"><div id="photo-prev">${draft.photo?`<img alt="Preview of your photo" src="${draft.photo}">`:''}</div><div><b>Photo</b><p class="muted small">Optional. Shows the real condition.</p></div>
      <label class="btn ghost sm" style="cursor:pointer;margin-left:auto">${draft.photo?'Change photo':'Add photo'}<input id="f-photo" type="file" accept="image/*" class="sr"></label></div>
    <button class="btn" type="submit" id="list-go">List it on the shelf</button>
   </form>
   <aside class="sticky" style="display:grid;gap:16px"><div id="prev"></div><div class="panel" id="payout"></div></aside></div>
  <div class="sec-head" style="margin-top:44px"><h2>Your listings</h2></div><div id="dash">${D.loaded?dashHTML():''}</div></section>`;
}
function gate(h,p){return `<section style="padding-block:40px"><div class="empty"><h3>${h}</h3><p class="muted">${p}</p><a class="btn" href="#signin" data-act="gate">Create profile</a></div></section>`}
function formVals(){
  const retail=+($('#f-retail')?.value)||0, d=+($('#f-disc')?.value)||COND[draft.cond].disc;
  return {title:$('#f-title')?.value.trim()||'',cat:$('#f-cat')?.value||'book',cls:$('#f-cls')?.value||ME().cls,retail,disc:d,price:priceFor(retail||0,d),note:$('#f-note')?.value.trim()||''};
}
function updatePreview(){
  const v=formVals(), p=$('#prev'); if(!p) return;
  const it={title:v.title||'Your listing title',cat:v.cat,subj:(v.title||'').split(/[ ,]/)[0],hue:HUES[v.cat],cls:v.cls,cond:draft.cond,retail:v.retail,price:v.price,photo:draft.photo,sellerName:ME().name,sellerCls:ME().cls};
  const off=v.retail?offPct(it):v.disc;
  p.innerHTML=`<p class="muted small" style="margin-bottom:8px">Preview, as buyers see it</p><article class="card">${artBox(it,`<span class="badge">${condPill(it.cond)}</span>`)}<div class="cbody"><h3>${esc(it.title)}</h3><p class="muted small">${esc(it.cls)} · ${CATS[it.cat]}</p><p class="price"><b>${v.retail?inr(it.price):'₹–'}</b>${v.retail?`<s>${inr(it.retail)}</s>`:''}<span class="off">${off}% off</span></p><p class="by">Sold by ${esc(it.sellerName)}, ${esc(it.sellerCls)}</p></div></article>`;
  const fee=feeFor(it.price);
  $('#payout').innerHTML=`<h3 style="font-size:18px">What you earn</h3><div class="sum"><div><span class="muted">Buyer pays</span><span>${v.retail?inr(it.price):'₹–'}</span></div><div><span class="muted">SwapShelf commission (${Math.round(FEE*100)}%)</span><span>${v.retail?'−'+inr(fee):'₹–'}</span></div><div class="total"><span>You get</span><span>${v.retail?inr(it.price-fee):'₹–'}</span></div></div><p class="muted small">Paid by the buyer on campus at handover, in week 1 of term.</p>`;
}

/* ---------- your shelf ---------- */
function meBody(){
  const m=ME(); if(!D.loaded) return `<div class="list">${[1,2].map(()=>`<div class="skel" style="height:80px;border-radius:16px"></div>`).join('')}</div>`;
  if(TAB==='selling'){
    const mineL=listings().filter(x=>x.sellerId===m.id).sort((a,b)=>(b.reqAt||b.created||0)-(a.reqAt||a.created||0));
    return mineL.length?sellerRows(mineL,true)+`<div class="cta"><a class="btn" href="#sell">List another item</a></div>`:emptyBlock('You have not listed anything','List a book, lab coat or calculator from last year.','<a class="btn" href="#sell">Sell something</a>');
  }
  if(TAB==='saved'){
    const W=listings().filter(x=>wish().includes(x.id)&&x.status!=='sold');
    return W.length?`<div class="grid">${W.map(card).join('')}</div>`:emptyBlock('Nothing saved','Tap the heart on any listing to keep it here.','<a class="btn" href="#browse">Browse the shelf</a>');
  }
  const B=listings().filter(x=>x.buyerId===m.id&&['requested','confirmed','sold'].includes(x.status)).sort((a,b)=>(b.reqAt||0)-(a.reqAt||0));
  if(!B.length) return emptyBlock('No reservations yet','Reserve an item on the shelf and pick a pickup day in the first week of term.','<a class="btn" href="#browse">Browse the shelf</a>');
  const due=B.filter(x=>x.status!=='sold').reduce((a,x)=>a+x.price,0);
  return `<div class="list">${B.map(it=>{
    let a=`<span class="pill ${it.status}"><i></i>${STATUS[it.status]}</span>`+(it.issue?`<span class="pill issue"><i></i>Issue</span>`:'');
    if(it.status!=='sold') a+=`<button class="btn ghost sm" data-act="cancel" data-id="${it.id}">Cancel</button>`;
     if(['confirmed','sold'].includes(it.status)&&!it.issue&&!openIs('report',it.id)) a+=`<button class="btn danger sm" data-act="report" data-id="${it.id}">Report an issue</button>`;
    return `<div class="lrow">${artBox(it)}<div style="min-width:0"><h3><a href="#item-${it.id}">${esc(it.title)}</a></h3><p class="muted small">${it.sellerId===STARTER?'SwapShelf starter stock':esc(it.sellerName)} · ${inr(it.price)} · pickup ${esc(it.slot)}</p>${trackHTML(it)}</div><div class="acts">${a}</div>${panelFor('report',it.id)}</div>`}).join('')}</div>
  ${due?`<div class="panel" style="margin-top:14px"><div class="sum"><div class="total"><span>To pay at pickup</span><span>${inr(due)}</span></div></div><p class="muted small">Pay each seller in cash or UPI at handover. SwapShelf takes no online payment.</p></div>`:''}`;
}
function vMe(){
  const m=ME(); if(!m) return gate('Create a profile to see your shelf','Your requests, listings and saved items live here.');
  const pc=pendingCount();
  return `<section style="padding-block:36px 0"><div class="sec-head"><h1>Your shelf</h1></div>${notice()}
  <div class="tabs" role="group" aria-label="Section">${[['buying','Buying'],['selling','Selling'+(pc?` (${pc} waiting)`:'')],['saved','Saved']].map(([k,l])=>`<button class="chip" data-act="tab" data-tab="${k}" aria-pressed="${TAB===k}">${l}</button>`).join('')}</div>
  <div id="body">${meBody()}</div></section>`;
}

/* ---------- how it works ---------- */
function vHow(){
  return `<section style="padding-block:40px 0"><div class="sec-head"><h1>How SwapShelf works</h1></div>
  <div class="cols" style="margin-bottom:36px"><div class="panel"><h3 style="font-size:22px">If you're buying</h3><ol class="steps"><li><div><b>Find it on your school's shelf</b><p class="muted">Every item shows its grade and how far below retail it is.</p></div></li><li><div><b>Reserve and pick a day</b><p class="muted">Send a request with a pickup day in week 1. Starter stock confirms instantly.</p></div></li><li><div><b>Collect and pay on campus</b><p class="muted">Check the item, pay the seller in cash or UPI, done.</p></div></li></ol></div>
  <div class="panel"><h3 style="font-size:22px">If you're selling</h3><ol class="steps"><li><div><b>List it with a grade</b><p class="muted">Pick Like New, Highlighted or Annotated. The price is set 40–50% below retail.</p></div></li><li><div><b>Confirm a request</b><p class="muted">You choose which requests to accept.</p></div></li><li><div><b>Hand it over and get paid</b><p class="muted">You keep the sale price minus a ${Math.round(FEE*100)}% commission.</p></div></li></ol></div></div>
  <h2 class="sub-h" style="margin-top:0">What it costs</h2>
  <div class="panel tw"><table class="fee-table"><tbody><tr><td>Buying</td><td>The listed price</td></tr><tr><td>Selling one item</td><td>${Math.round(FEE*100)}% commission on the sale price</td></tr><tr><td>Class bundle</td><td>${inr(BUNDLE_FEE)} handling fee</td></tr><tr><td>Listing an item</td><td>Free</td></tr></tbody></table></div>
  <h2 class="sub-h">Questions</h2>
  <details><summary>How are conditions graded?</summary><p>Sellers grade their own item. Like New means no marks. Highlighted means light highlighting or underlining but fully readable. Annotated means notes in the margins but complete. The grade sets the discount: 40%, 45% and 50% below retail.</p></details>
  <details><summary>What if an item isn't as described?</summary><p>Check it at handover. If it does not match the grade, say so on the spot, or report it from Your shelf within 48 hours. The seller sees the report, and the listing is flagged until it is sorted out between both sides.</p></details>
  <details><summary>How do I pay?</summary><p>You pay the seller in cash or UPI when you collect the item. SwapShelf takes no online payment, so there is nothing to refund.</p></details>
  <details><summary>When is pickup?</summary><p>During the first week of the academic term, on campus. You choose the day when you reserve.</p></details>
  <details><summary>Why is my school's shelf small?</summary><p>Supply peaks as a term starts and as finals end. Post what you need on the Wanted board and sellers will see it.</p></details>
  </section>`;
}

/* ---------- router & render ---------- */
function parseRoute(){
  const h=location.hash.slice(1)||'browse';
  if(h.startsWith('item-')) return {name:'item',id:h.slice(5)};
  return {name:['browse','bundles','wanted','sell','me','signin','profile','how'].includes(h)?h:'browse'};
}
const TITLES={browse:'SwapShelf',bundles:'Bundles · SwapShelf',wanted:'Wanted · SwapShelf',sell:'Sell · SwapShelf',me:'Your shelf · SwapShelf',signin:'Create profile · SwapShelf',profile:'Your profile · SwapShelf',how:'How it works · SwapShelf',item:'SwapShelf'};
function render(){
  R=parseRoute();
  const v={browse:vBrowse,bundles:vBundles,wanted:vWanted,sell:vSell,me:vMe,signin:vSignin,profile:vProfile,how:vHow,item:vItem}[R.name]();
  $('#app').innerHTML=`<div class="view">${v}</div>`;
  renderChrome();
  if(R.name==='browse') updateGrid();
  if(R.name==='sell'&&ME()) updatePreview();
  const it=R.name==='item'&&D.listings.get(R.id);
  document.title=it?it.title+' · SwapShelf':TITLES[R.name];
}
function onData(){
  if(raf) return;
  raf=requestAnimationFrame(()=>{raf=0;
    if(OPEN&&document.activeElement&&document.activeElement.closest&&document.activeElement.closest('.inline')){later=true;return}
    paint()});
}
document.addEventListener('focusout',e=>{if(later&&e.target.closest&&e.target.closest('.inline')){later=false;setTimeout(paint,0)}});
function paint(){
    renderChrome();
    const b=$('#body');
    switch(R.name){
      case 'browse':updateGrid();break;
      case 'sell':{const d=$('#dash');if(d&&ME()&&D.loaded)d.innerHTML=dashHTML();break}
      case 'wanted':{const w=$('#wlist');if(w)w.innerHTML=wantedBody();break}
      case 'me':if(b)b.innerHTML=meBody();break;
      case 'item':if(b){b.innerHTML=itemBody();const it=D.listings.get(R.id);if(it)document.title=it.title+' · SwapShelf'}break;
      case 'bundles':if(b)b.innerHTML=bundlesBody();break;
    }
}
window.addEventListener('hashchange',()=>{if(OPEN&&OPEN.route!==curHash())OPEN=null;window.scrollTo(0,0);render();if(OPEN)focusPanel();else $('#app').focus({preventScroll:true})});

/* ---------- reserve / request flow ---------- */
function needProfile(){
  if(ME()) return false;
  retHash=location.hash.slice(1)||'browse';
  toast('Create a profile first so the seller knows who you are.',{action:{label:'Create profile',fn:()=>go('signin')}});
  return true;
}
function needWrite(){if(ENV.mode==='remote'&&!ENV.canWrite){toast('You have view-only access. Ask the owner for Contributor access to reserve.',{err:true});return true}return false}
async function requestItems(ids,slot,note,key){
  const m=ME(), prev=new Map(ids.map(id=>[id,D.listings.get(id)]));
  if([...prev.values()].some(x=>!x||x.status!=='live')) throw new Error('Someone just reserved one of these items. Pick another.');
  const res=await Promise.allSettled(ids.map(id=>patch('listings',id,{status:prev.get(id).sellerId===STARTER?'confirmed':'requested',buyerId:m.id,buyerName:m.name,slot,buyerNote:note,bundleId:key||null,reqAt:Date.now()})));
  const bad=res.filter(r=>r.status==='rejected');
  if(bad.length){await Promise.allSettled(res.map((r,i)=>r.status==='fulfilled'?write('listings',ids[i],prev.get(ids[i])):0));throw bad[0].reason}
}
const clearBuyer={buyerId:null,buyerName:null,slot:null,buyerNote:null,bundleId:null,reqAt:null};

/* ---------- events ---------- */
document.addEventListener('click',async e=>{
  const tl=e.target.closest('a[data-tab]'); if(tl) TAB=tl.dataset.tab;
  const t=e.target.closest('[data-act]'); if(!t) return;
  const act=t.dataset.act, id=t.dataset.id;
  try{
  if(act==='ip-close'){closePanel();return}
  if(act==='theme'){const cur=document.documentElement.dataset.theme||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');L.theme=cur==='dark'?'light':'dark';themeApply();persist();return}
  if(act==='shelf'){$('#shelf').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});return}
  if(act==='gate'){retHash=location.hash.slice(1);return}
  if(act==='cat'){F.cat=t.dataset.cat;$$('.chip[data-cat]').forEach(c=>c.setAttribute('aria-pressed',c.dataset.cat===F.cat));updateGrid();return}
  if(act==='clear'){F={q:'',cat:'all',cond:'all',sort:'new'};render();return}
  if(act==='tab'){TAB=t.dataset.tab;$$('.tabs .chip').forEach(c=>c.setAttribute('aria-pressed',c.dataset.tab===TAB));$('#body').innerHTML=meBody();return}
  if(act==='wish'){
    const w=wish(), on=!w.includes(id); L.wish=on?[...w,id]:w.filter(x=>x!==id); persist();
    $$(`[data-act="wish"][data-id="${id}"]`).forEach(b=>{b.setAttribute('aria-pressed',on);if(b.classList.contains('btn'))b.textContent=on?'Saved':'Save for later'});
    if(R.name==='me'&&TAB==='saved')$('#body').innerHTML=meBody(); return;
  }
  if(act==='signout'){D.profile=null;persist();toast('Signed out.');go('browse');return}
  if(act==='reserve'){
    if(needProfile()||needWrite())return; const it=D.listings.get(id); if(!it||it.status!=='live')return;
    const o={kind:'reserve',id,ids:[id],title:it.title,total:it.price,key:null,slot:PICKUP[0],note:'',route:'item-'+id};
    if(R.name==='item'&&R.id===id) openPanel(o); else {OPEN=o;go('item-'+id)} return;
  }
  if(act==='reserve-bundle'){
    if(needProfile()||needWrite())return; const b=bundleGroups().find(x=>x.cls===t.dataset.cls); if(!b)return;
    openPanel({kind:'reserve',id:b.key,ids:b.items.map(x=>x.id),title:b.cls+' bundle',total:b.price,key:b.key,slot:PICKUP[0],note:''});return;
  }
  if(act==='send-req'){
    const c=OPEN; if(!c||c.kind!=='reserve')return;
    const auto=c.ids.every(i=>D.listings.get(i)?.sellerId===STARTER), slot=c.slot;
    await withBusy(t,{busy:'Sending…',done:'Sent'},()=>requestItems(c.ids,slot,c.note.trim(),c.key));
    OPEN=null; TAB='buying'; paint();
    toast(auto?`Confirmed for ${slot}. See you at pickup.`:'Request sent. The seller will confirm.',{action:{label:'View',fn:()=>go('me')}}); return;
  }
  if(act==='cancel'){
    const it=D.listings.get(id), was={...it};
    await patch('listings',id,{status:'live',...clearBuyer});
    toast('Reservation cancelled. The item is back on the shelf.',{action:{label:'Undo',fn:()=>write('listings',id,was).catch(fail)}});return;
  }
  if(act==='accept'){await patch('listings',id,{status:'confirmed'});toast('Confirmed. The buyer can see the pickup day.');return}
  if(act==='decline'){
    const it=D.listings.get(id), was={...it};
    await patch('listings',id,{status:'live',...clearBuyer});
    toast('Declined. Your listing is live again.',{action:{label:'Undo',fn:()=>write('listings',id,was).catch(fail)}});return;
  }
  if(act==='handover'){const it=D.listings.get(id);await patch('listings',id,{status:'sold',soldAt:Date.now()});toast(`Handed over. You earned ${inr(net(it))}.`);return}
  if(act==='del'){
    const row=t.closest('.lrow'); if(row){row.style.opacity='0';row.style.transform='translateX(-8px)';await sleep(180)}
    const prev=await erase('listings',id);
    toast(`Deleted "${prev.title}".`,{ms:6000,action:{label:'Undo',fn:()=>write('listings',id,prev).catch(fail)}});return;
  }
  if(act==='edit'){
    const it=D.listings.get(id); if(!it)return; const d=Math.round((1-it.price/it.retail)*100);
    openPanel({kind:'edit',id,title:it.title,disc:Math.min(50,Math.max(40,d)),note:it.note||''});return;
  }
  if(act==='edit-save'){
    const c=OPEN; if(!c||c.kind!=='edit')return; const it=D.listings.get(c.id);
    await withBusy(t,{busy:'Saving…',done:'Saved'},()=>patch('listings',c.id,{price:priceFor(it.retail,+c.disc),note:c.note.trim()}));
    OPEN=null;paint();toast('Listing updated.');return;
  }
  if(act==='report'){
    const it=D.listings.get(id); if(!it)return;
    openPanel({kind:'report',id,title:it.title,why:ISSUES[0],text:''});return;
  }
  if(act==='send-report'){
    const c=OPEN; if(!c||c.kind!=='report')return;
    await withBusy(t,{busy:'Sending…',done:'Sent'},()=>patch('listings',c.id,{issue:{reason:c.why,text:c.text.trim(),at:Date.now()}}));
    OPEN=null;paint();toast('Reported. The seller can see it.');return;
  }
  if(act==='w-found'){await patch('wanted',id,{found:true});toast('Marked as found.');return}
  if(act==='w-del'){const prev=await erase('wanted',id);toast('Request removed.',{action:{label:'Undo',fn:()=>write('wanted',id,prev).catch(fail)}});return}
  if(act==='w-have'){const w=D.wanted.get(id);draft={cond:'hl',disc:null,photo:null,title:w.title,cls:w.cls};if(!ME()){retHash='sell';toast('Create a profile to list it.',{action:{label:'Create profile',fn:()=>go('signin')}});return}go('sell');return}
  }catch(err){fail(err)}
});

document.addEventListener('input',e=>{
  const t=e.target;
  if(OPEN&&t.dataset&&t.dataset.field){OPEN[t.dataset.field]=t.value;if(t.id==='ip-disc')$('#ip-disc-out').textContent=t.value+'%';return}
  if(t.id==='q'){F.q=t.value;updateGrid()}
  if(t.id==='f-disc'){draft.disc=+t.value;$('#disc-out').textContent=t.value+'%';updatePreview()}
  if(['f-title','f-retail','f-note'].includes(t.id)){t.removeAttribute('aria-invalid');const er=$('#e-'+t.id.slice(2));if(er)er.textContent='';if(t.id==='f-title')draft.title=t.value;updatePreview()}
  if(['si-name','w-title','pf-name'].includes(t.id)){t.removeAttribute('aria-invalid');const er=$('#e-'+t.id);if(er)er.textContent=''}
});
document.addEventListener('change',async e=>{
  const t=e.target;
  if(OPEN&&t.dataset&&t.dataset.field){OPEN[t.dataset.field]=t.value;return}
  if(t.id==='school'){school=t.value;L.school=school;persist();updateGrid()}
  if(t.id==='cond'){F.cond=t.value;updateGrid()}
  if(t.id==='sort'){F.sort=t.value;updateGrid()}
  if(t.id==='f-cat'||t.id==='f-cls') updatePreview();
  if(t.name==='cond'){draft.cond=t.value;draft.disc=COND[t.value].disc;const r=$('#f-disc');r.value=draft.disc;$('#disc-out').textContent=draft.disc+'%';updatePreview()}
  if(t.id==='f-photo'&&t.files[0]){
    try{draft.photo=await shrink(t.files[0]);$('#photo-prev').innerHTML=`<img alt="Preview of your photo" src="${draft.photo}">`;updatePreview()}
    catch(err){toast('That photo could not be read. Try a JPG or PNG.',{err:true})}
  }
});
function shrink(file){return new Promise((res,rej)=>{const fr=new FileReader();fr.onerror=rej;fr.onload=()=>{const im=new Image();im.onerror=rej;im.onload=()=>{const m=520,k=Math.min(1,m/Math.max(im.width,im.height));const c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);res(c.toDataURL('image/jpeg',.72))};im.src=fr.result};fr.readAsDataURL(file)})}

document.addEventListener('submit',async e=>{
  e.preventDefault(); const f=e.target.id;
  try{
  if(f==='signin'){
    const name=$('#si-name').value.trim();
    if(name.length<2){const i=$('#si-name');i.setAttribute('aria-invalid','true');$('#e-si-name').textContent='Enter your name so buyers know who they are meeting.';i.focus();return}
    await withBusy($('#si-go'),{busy:'Creating…',done:'Created'},()=>saveProfile({name:name.split(' ')[0],school:$('#si-school').value,cls:$('#si-cls').value}));
    school=D.profile.school;L.school=school;persist();
    const to=retHash&&retHash!=='signin'?retHash:'sell';retHash=null;toast(`Welcome, ${D.profile.name}.`);
    if(location.hash==='#'+to)render();else go(to);return;
  }
  if(f==='pform'){
    const name=$('#pf-name').value.trim();
    if(name.length<2){$('#pf-name').setAttribute('aria-invalid','true');$('#e-pf-name').textContent='Enter your name.';$('#pf-name').focus();return}
    await withBusy($('#pf-go'),{busy:'Saving…',done:'Saved'},()=>saveProfile({name:name.split(' ')[0],school:$('#pf-school').value,cls:$('#pf-cls').value}));
    school=D.profile.school;L.school=school;persist();renderChrome();toast('Profile saved.');return;
  }
  if(f==='wform'){
    if(!ME()){retHash='wanted';toast('Create a profile to post a request.',{action:{label:'Create profile',fn:()=>go('signin')}});return}
    if(needWrite())return;
    const title=$('#w-title').value.trim();
    if(title.length<3){$('#w-title').setAttribute('aria-invalid','true');$('#e-w-title').textContent='Say what you are looking for.';$('#w-title').focus();return}
    const id='w'+rid();
    await withBusy($('#w-go'),{busy:'Posting…',done:'Posted'},()=>write('wanted',id,{title,cls:$('#w-cls').value,note:$('#w-note').value.trim(),school:ME().school,userId:ME().id,userName:ME().name,created:Date.now(),found:false}));
    $('#w-title').value='';$('#w-note').value='';toast('Posted. Sellers at your school can see it.');return;
  }
  if(f==='sellform'){
    if(needWrite())return;
    const v=formVals(); let bad=null;
    if(v.title.length<4){$('#f-title').setAttribute('aria-invalid','true');$('#e-title').textContent='Add a title so buyers can find it.';bad=bad||$('#f-title')}
    if(!(v.retail>=20&&v.retail<=10000)){$('#f-retail').setAttribute('aria-invalid','true');$('#e-retail').textContent='Enter the shop price between ₹20 and ₹10,000.';bad=bad||$('#f-retail')}
    if(bad){bad.focus();return}
    const m=ME(), id='u'+rid();
    const doc={title:v.title,cat:v.cat,subj:v.title.split(/[ ,]/)[0],hue:HUES[v.cat],cls:v.cls,cond:draft.cond,retail:v.retail,price:v.price,note:v.note||COND[draft.cond].desc,sellerId:m.id,sellerName:m.name,sellerCls:m.cls,school:m.school,status:'live',created:Date.now(),photo:draft.photo||null};
    await withBusy($('#list-go'),{busy:'Listing…',done:'Listed'},()=>write('listings',id,doc));
    draft={cond:'hl',disc:null,photo:null,title:'',cls:null}; render();
    document.querySelector('[data-row="'+id+'"]')?.classList.add('new-in');
    toast(`Listed. Buyers at ${m.school} can see it now.`,{action:{label:'View',fn:()=>go('item-'+id)}});return;
  }
  }catch(err){fail(err)}
});

/* ---------- boot ---------- */
themeApply();
render();
initData().then(()=>render());
})();
