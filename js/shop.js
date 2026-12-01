/* SwapShelf storefront: browse, item, bundles, wanted, sell, your shelf, accounts, survey, how it works. */
(function(){
'use strict';
const SS=window.SS, {$,$$,esc,inr,rid,ago,fdate,sleep,D,TIERS,CATS,HUES,RATES,STATUS}=SS;
const GR=SS.GRADES, PICKUP=SS.PICKUP, STARTER=SS.STARTER;

const HEART='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-9.2-9.4C1.6 7.6 3.7 4.5 7 4.5c2 0 3.4 1.1 5 3 1.6-1.9 3-3 5-3 3.3 0 5.4 3.1 4.2 6.6-1.7 4.8-9.2 9.4-9.2 9.4z"/></svg>';
let F={q:'',cat:'all',cond:'all',sort:'new'}, TAB='buying', loaded=false;
let draft={cat:'book',cond:'hl',disc:null,photos:[null,null,null],title:'',cls:null,note:'',retail:'',featured:false,upi:''};
let retHash=null;
SS.shop={setLoaded:v=>{loaded=v},get TAB(){return TAB},set TAB(v){TAB=v}};
const school=()=>SS.school();
const me=()=>SS.me();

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
const firstPhoto=it=>it.photos&&it.photos.find(Boolean);
const artBox=(it,extra='')=>`<div class="art" style="--h:${it.hue||HUES[it.cat]||200}">${firstPhoto(it)?`<img class="photo" alt="${esc(it.title)}" src="${esc(firstPhoto(it))}">`:art(it.cat,it.subj)}${extra}</div>`;
const tierPill=c=>`<span class="pill ${c}"><i></i>${TIERS[c]?TIERS[c].label:c}</span>`;
const statusPill=s=>`<span class="pill st-${s}"><i></i>${STATUS[s]||s}</span>`;
SS.shop.art=art; SS.shop.artBox=artBox; SS.shop.tierPill=tierPill; SS.shop.statusPill=statusPill;

/* ---------- inline panels ---------- */
const curHash=SS.curHash, openIs=SS.openIs;
function focusPanel(){requestAnimationFrame(()=>{const f=$('.inline select,.inline input,.inline textarea');if(f){f.focus({preventScroll:true});f.closest('.inline').scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})}})}
SS.focusPanel=focusPanel;
SS.openPanel=o=>{SS.OPEN={route:curHash(),...o};SS.paint();focusPanel()};
SS.closePanel=()=>{SS.OPEN=null;SS.paint()};
function panelReserve(){
  const o=SS.OPEN;
  return `<div class="inline" role="group" aria-label="Reserve ${esc(o.title)}">
   <p><b>${o.ids.length>1?o.ids.length+' items':esc(o.title)}</b>. ${inr(o.total)} to pay at the pickup booth.</p>
   <label class="f">Pickup day<select id="ip-slot" data-field="slot">${PICKUP.map(x=>`<option${x===o.slot?' selected':''}>${x}</option>`).join('')}</select></label>
   <label class="f">Message to the seller <span class="hint">Optional</span><textarea id="ip-note" data-field="note" maxlength="160" placeholder="e.g. I'm in 9B, I can come after lunch.">${esc(o.note)}</textarea></label>
   <div class="acts"><button class="btn ghost" data-act="ip-close">Cancel</button><button class="btn" data-act="send-req">Send request</button></div></div>`;
}
function panelEdit(){
  const o=SS.OPEN, t=TIERS[o.cond];
  return `<div class="inline" role="group" aria-label="Edit ${esc(o.title)}">
   ${t.disc[0]!==t.disc[1]?`<label class="f"><span>Discount to retail: <b id="ip-disc-out">${o.disc}%</b></span><input id="ip-disc" data-field="disc" type="range" min="${t.disc[0]}" max="${t.disc[1]}" step="1" value="${o.disc}"></label>`:`<p class="muted">${t.label} items are priced at ${t.disc[0]}% off retail.</p>`}
   <label class="f">Condition details<textarea id="ip-note" data-field="note" maxlength="200">${esc(o.note)}</textarea></label>
   <div class="acts"><button class="btn ghost" data-act="ip-close">Cancel</button><button class="btn" data-act="edit-save">Save changes</button></div></div>`;
}
function panelReport(){
  const o=SS.OPEN;
  return `<div class="inline" role="group" aria-label="Report an issue with ${esc(o.title)}">
   <p class="muted">Tell us what is wrong. The seller is not paid until SwapShelf has looked at it, and you get a refund or a price adjustment if the item is not as graded.</p>
   <label class="f">What's wrong?<select id="ip-why" data-field="why">${SS.ISSUES.map(x=>`<option${x===o.why?' selected':''}>${x}</option>`).join('')}</select></label>
   <label class="f">Details <span class="hint">Optional</span><textarea id="ip-text" data-field="text" maxlength="200">${esc(o.text)}</textarea></label>
   <div class="acts"><button class="btn ghost" data-act="ip-close">Cancel</button><button class="btn" data-act="send-report">Send report</button></div></div>`;
}
const panelFor=(kind,id)=>openIs(kind,id)?({reserve:panelReserve,edit:panelEdit,report:panelReport})[kind]():'';
SS.shop.panelFor=panelFor;

/* ---------- cards and browse ---------- */
const emptyBlock=(h,p,a='')=>`<div class="empty"><h3>${h}</h3><p class="muted">${p}</p>${a}</div>`;
const isMine=it=>{const m=me();return !!m&&it.sellerId===m.id};
const isBuyer=it=>{const m=me();return !!m&&it.buyerId===m.id};
SS.shop.isMine=isMine; SS.shop.isBuyer=isBuyer; SS.shop.emptyBlock=emptyBlock;
const sellerLabel=it=>it.sellerId===STARTER?'Listed by SwapShelf':'Sold by '+esc(it.sellerName)+(it.sellerCls?', '+esc(it.sellerCls):'');
function actionFor(it){
  if(isMine(it)) return `<a class="btn ghost" href="#me" data-tab="selling">${it.status==='requested'?'Review request':'Your listing'}</a>`;
  if(isBuyer(it)&&['requested','confirmed','handed','paid'].includes(it.status)) return `<a class="btn" href="#me" data-tab="buying">${STATUS[it.status]}. View</a>`;
  if(it.status==='live') return `<button class="btn" data-act="reserve" data-id="${it.id}">Reserve for pickup</button>`;
  return `<button class="btn ghost" disabled>Reserved</button>`;
}
function card(it){
  const wished=SS.wish().includes(it.id);
  return `<article class="card">${artBox(it,`<span class="badge">${tierPill(it.cond)}${it.featured==='on'?'<span class="pill feat">Featured</span>':''}</span><button class="wish" data-act="wish" data-id="${it.id}" aria-pressed="${wished}" aria-label="Save ${esc(it.title)}">${HEART}</button>`)}
   <div class="cbody"><h3><a href="#item-${it.id}">${esc(it.title)}</a></h3><p class="muted small">${esc(it.cls)} · ${CATS[it.cat]}${it.sample?' · Sample':''}</p>
   <p class="price"><b>${inr(it.price)}</b><s>${inr(it.retail)}</s><span class="off">${SS.offPct(it)}% off</span></p>
   <p class="by">${sellerLabel(it)}</p>${actionFor(it)}</div></article>`;
}
SS.shop.card=card;
const skelCard=()=>`<div class="card"><div class="art skel" style="border-radius:0"></div><div class="cbody"><div class="skel" style="height:12px;width:40%"></div><div class="skel" style="height:20px;width:80%"></div><div class="skel" style="height:26px;width:55%"></div><div class="skel" style="height:44px;border-radius:999px;margin-top:10px"></div></div></div>`;
function visible(){
  const q=F.q.trim().toLowerCase();
  const v=SS.listings().filter(it=>it.school===school()&&it.status==='live'&&(F.cat==='all'||it.cat===F.cat)&&(F.cond==='all'||it.cond===F.cond)&&(!q||(it.title+' '+it.cls+' '+CATS[it.cat]).toLowerCase().includes(q)));
  const by=F.sort==='low'?(a,b)=>a.price-b.price:F.sort==='save'?(a,b)=>SS.offPct(b)-SS.offPct(a)||b.retail-a.retail:(a,b)=>(b.created||0)-(a.created||0);
  v.sort((a,b)=>((b.featured==='on')-(a.featured==='on'))||by(a,b));
  return v;
}
function gridHTML(){
  if(!loaded) return Array.from({length:6},skelCard).join('');
  const v=visible();
  if(!v.length) return `<div style="grid-column:1/-1">${emptyBlock('Nothing matches yet',`No live listings at ${esc(school())} fit these filters. Clear a filter, post what you are looking for, or list the first one yourself.`,`<div class="cta" style="margin:0"><button class="btn ghost" data-act="clear">Clear filters</button><a class="btn ghost" href="#wanted">Post a request</a><a class="btn" href="#sell">Sell something</a></div>`)}</div>`;
  return v.map(card).join('');
}
function pulseText(){
  if(!loaded) return '';
  const l=SS.listings().filter(x=>x.school===school()&&x.status==='live');
  if(!l.length) return `Nothing on the shelf at ${school()} yet. Be the first to list something.`;
  const avg=Math.round(l.reduce((a,x)=>a+SS.offPct(x),0)/l.length);
  return `${l.length} ${l.length===1?'item':'items'} on the shelf at ${school()}, averaging ${avg}% below retail.`;
}
SS.regions.browse=()=>{
  const g=$('#grid'); if(g) g.innerHTML=gridHTML();
  const c=$('#count'); if(c) c.textContent=loaded?`${visible().length} items at ${school()}`:'Loading the shelf…';
  const p=$('#pulse'); if(p) p.textContent=pulseText();
};
SS.views.browse=()=>{
  const schools=SS.settings().schools;
  return `<section class="hero">
    <div><h1>Last year's books, <span class="mark">this year's savings.</span></h1>
    <p class="lede">Parents spend thousands every year on textbooks, lab coats and calculators that sit unused after finals. Buy them from seniors at 40–60% off, graded by a four-tier rubric and handed over at a campus booth in week one.</p>
    <div class="cta"><button class="btn" data-act="shelf">Browse the shelf</button><a class="btn ghost" href="#sell">Sell your old gear</a></div>
    <p class="pulse" id="pulse">${pulseText()}</p></div>
    <aside class="card-lib" aria-label="Condition tiers">
      <div class="head"><span class="mono">SwapShelf grading card</span><span class="mono muted">Pickup: week 1</span></div>
      ${Object.values(TIERS).map(c=>`<div class="grade-row"><b>${c.label}</b><span class="muted" style="font-size:14px">${c.desc.split('.')[0]}.</span><span class="pct">−${c.disc[0]===c.disc[1]?c.disc[0]:c.disc[0]+'–'+c.disc[1]}%</span></div>`).join('')}
    </aside></section>
  <section id="shelf" aria-labelledby="shelf-h">
    <div class="sec-head"><h2 id="shelf-h">The shelf</h2>
      ${schools.length>1?`<label class="school-pick"><span class="muted small">School</span><select id="school" aria-label="School">${schools.map(s=>`<option${s===school()?' selected':''}>${esc(s)}</option>`).join('')}</select></label>`:`<p class="muted">${esc(school())}</p>`}</div>
    <div class="filters">
      <input class="search" id="q" type="text" placeholder="Search title or grade" value="${esc(F.q)}" aria-label="Search listings">
      <select id="cond" aria-label="Condition tier"><option value="all">Any condition</option>${Object.entries(TIERS).map(([k,c])=>`<option value="${k}"${F.cond===k?' selected':''}>${c.label}</option>`).join('')}</select>
      <select id="sort" aria-label="Sort by"><option value="new"${F.sort==='new'?' selected':''}>Newest first</option><option value="low"${F.sort==='low'?' selected':''}>Price, low to high</option><option value="save"${F.sort==='save'?' selected':''}>Biggest saving</option></select>
    </div>
    <div class="chips" role="group" aria-label="Category" style="margin-bottom:16px">${[['all','All'],...Object.entries(CATS)].map(([k,l])=>`<button class="chip" data-act="cat" data-cat="${k}" aria-pressed="${F.cat===k}">${l}</button>`).join('')}</div>
    <p class="muted small count" id="count"></p>
    <div class="grid" id="grid"></div>
  </section>`;
};

/* ---------- item page ---------- */
const TRACK=['requested','confirmed','handed','paid'];
function trackHTML(it){
  const i=TRACK.indexOf(it.status);
  return `<div class="track">${[['Requested',0],['Confirmed',1],['Handed over',2],['Seller paid',3]].map(([l,k])=>`<span class="${i>=k?'on':''}">${l}</span>`).join('')}</div>`;
}
SS.shop.trackHTML=trackHTML;
function windowNote(it){
  if(it.status!=='handed') return '';
  return SS.inWindow(it)?`You can report an issue until ${fdate(SS.inspectUntil(it))}.`:'The 48-hour check window has closed.';
}
function itemBody(){
  const it=D.listings.get(SS.R.id);
  if(!loaded) return `<div class="item"><div class="art skel"></div><div style="display:grid;gap:12px"><div class="skel" style="height:24px;width:40%"></div><div class="skel" style="height:44px"></div><div class="skel" style="height:60px"></div></div></div>`;
  if(!it) return emptyBlock('This listing is gone','It may have been sold or removed by the seller.','<a class="btn" href="#browse">Back to the shelf</a>');
  const mine=isMine(it), buyer=isBuyer(it);
  let primary;
  if(mine) primary=`<a class="btn" href="#me" data-tab="selling">${it.status==='requested'?'Review the request':'Manage on Your shelf'}</a>`;
  else if(it.status==='live') primary=`<button class="btn" data-act="reserve" data-id="${it.id}">Reserve for pickup</button>`;
  else if(buyer) primary=`<a class="btn" href="#me" data-tab="buying">${STATUS[it.status]}. View on Your shelf</a>`;
  else primary=`<button class="btn ghost" disabled>Not available</button>`;
  const more=SS.listings().filter(x=>x.id!==it.id&&x.school===it.school&&x.status==='live'&&(x.cls===it.cls||x.cat===it.cat)).slice(0,3);
  const photos=(it.photos||[]).filter(Boolean);
  const canReport=buyer&&SS.inWindow(it)&&!it.dispute;
  return `<div class="item"><div>${artBox(it,`<span class="badge">${tierPill(it.cond)}</span><button class="wish" data-act="wish" data-id="${it.id}" aria-pressed="${SS.wish().includes(it.id)}" aria-label="Save ${esc(it.title)}">${HEART}</button>`)}
   ${photos.length>1?`<div class="thumbs">${photos.map((p,i)=>`<img alt="${esc(it.title)}, photo ${i+1}" src="${esc(p)}">`).join('')}</div>`:''}</div>
   <div><h1>${esc(it.title)}</h1>
   <p class="muted">${esc(it.cls)} · ${CATS[it.cat]} · ${it.status==='live'?'Available':STATUS[it.status]}${it.sample?' · Sample listing':''}</p>
   <div class="bigprice"><b>${inr(it.price)}</b><s class="muted">${inr(it.retail)}</s><span class="off">You save ${inr(it.retail-it.price)} (${SS.offPct(it)}%)</span></div>
   <div class="cta" style="margin:0 0 6px">${primary}<button class="btn ghost" data-act="wish" data-id="${it.id}" aria-pressed="${SS.wish().includes(it.id)}">${SS.wish().includes(it.id)?'Saved':'Save for later'}</button></div>
   ${panelFor('reserve',it.id)}
   ${(buyer&&['requested','confirmed','handed','paid'].includes(it.status))?trackHTML(it)+`<p class="muted small" style="margin-top:6px">${windowNote(it)}</p>`:''}
   <dl class="meta"><div><dt>Condition tier</dt><dd>${TIERS[it.cond].label}</dd></div><div><dt>What that means</dt><dd>${esc(TIERS[it.cond].desc)}</dd></div><div><dt>Seller's note</dt><dd>${esc(it.note||'None')}</dd></div><div><dt>Seller</dt><dd>${it.sellerId===STARTER?'SwapShelf':esc(it.sellerName)+(it.sellerCls?', '+esc(it.sellerCls):'')}</dd></div><div><dt>School</dt><dd>${esc(it.school)}</dd></div>${it.sellerId===STARTER?'':`<div><dt>Listed</dt><dd>${ago(it.created)}</dd></div>`}<div><dt>Pickup</dt><dd>Campus booth, week 1 of term</dd></div></dl>
   <p class="muted small">You pay SwapShelf at the booth when you collect. The seller is paid after a 48-hour check. <a href="#how">How it works</a></p>
   ${canReport&&!SS.openIs('report',it.id)?`<div style="margin-top:14px"><button class="btn danger sm" data-act="report" data-id="${it.id}">Report an issue</button></div>`:''}
   ${panelFor('report',it.id)}
   ${it.dispute&&(buyer||mine)?`<p class="notice" style="margin-top:14px"><b>Issue ${it.dispute.status==='open'?'under review':'resolved'}:</b> ${esc(it.dispute.reason)}${it.dispute.text?'. '+esc(it.dispute.text):''}${it.dispute.status==='resolved'?'. Outcome: '+esc(it.dispute.outcome||''):''}</p>`:''}
   </div></div>
   ${more.length?`<h2 class="sub-h">More for ${esc(it.cls)}</h2><div class="grid">${more.map(card).join('')}</div>`:''}`;
}
SS.regions.item=()=>{const b=$('#body');if(b){b.innerHTML=itemBody();const it=D.listings.get(SS.R.id);if(it)document.title=it.title+' · SwapShelf'}};
SS.views.item=()=>`<a class="back" href="#browse"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 3L5 8l5 5"/></svg>Back to the shelf</a><div id="body">${itemBody()}</div>`;

/* ---------- bundles: live items for one grade, one pickup ---------- */
function bundleGroups(){
  const g={}, m=me();
  SS.listings().filter(x=>x.school===school()&&x.status==='live'&&(!m||x.sellerId!==m.id)).forEach(x=>{(g[x.cls]=g[x.cls]||[]).push(x)});
  return GR.filter(c=>g[c]&&g[c].length>=2).map(c=>{
    const items=g[c].sort((a,b)=>(b.created||0)-(a.created||0)).slice(0,8);
    return {cls:c,key:'b-'+c.replace(/\s/g,''),items,retail:items.reduce((a,x)=>a+x.retail,0),price:items.reduce((a,x)=>a+x.price,0)};
  });
}
function bundlesBody(){
  if(!loaded) return `<div class="bundles">${[1,2].map(()=>`<div class="bundle"><div class="skel" style="min-height:180px;border-radius:0"></div><div class="bb"><div class="skel" style="height:24px;width:50%"></div><div class="skel" style="height:70px"></div></div></div>`).join('')}</div>`;
  const B=bundleGroups();
  if(!B.length) return emptyBlock('No bundles yet',`A bundle appears when two or more items for the same grade are live on the shelf.`,'<a class="btn" href="#sell">Sell something</a>');
  return `<div class="bundles">${B.map(b=>`<article class="bundle"><div class="art" style="--h:${b.items[0].hue||200}">${b.items.slice(0,3).map(x=>art(x.cat,x.subj)).join('')}</div>
    <div class="bb"><p class="muted small">${b.items.length} items · one pickup</p>
    <h3 style="font-size:24px">${esc(b.cls)} bundle</h3>
    <ul>${b.items.map(x=>`<li><span><a href="#item-${x.id}">${esc(x.title)}</a></span><span>${inr(x.price)}</span></li>`).join('')}</ul>
    <p class="price"><b>${inr(b.price)}</b><s>${inr(b.retail)}</s><span class="off">Save ${inr(b.retail-b.price)}</span></p>
    ${SS.openIs('reserve',b.key)?panelReserve():`<button class="btn" data-act="reserve-bundle" data-cls="${esc(b.cls)}">Reserve all ${b.items.length} items</button>`}</div></article>`).join('')}</div>`;
}
SS.regions.bundles=()=>{const b=$('#body');if(b)b.innerHTML=bundlesBody()};
SS.views.bundles=()=>`<section style="padding-block:36px 0"><div class="sec-head"><h1>Grade bundles</h1></div>
  <p class="muted lede-sm">At ${esc(school())}. Everything one grade needs from the shelf, collected in a single booth visit. Bundles build themselves from live listings, so they change as sellers add items.</p><div id="body">${bundlesBody()}</div></section>`;
SS.shop.bundleGroups=bundleGroups;

/* ---------- wanted board ---------- */
function wantedBody(){
  if(!loaded) return `<div class="list">${[1,2,3].map(()=>`<div class="skel" style="height:72px;border-radius:16px"></div>`).join('')}</div>`;
  const m=me(), W=[...D.wanted.values()].filter(w=>w.school===school()&&!w.found).sort((a,b)=>b.created-a.created);
  if(!W.length) return emptyBlock('No requests yet',`Looking for a specific book or kit at ${esc(school())}? Post it and seniors who have it can list it.`);
  return `<div class="list">${W.map(w=>{const mineW=m&&w.userId===m.id;
    return `<div class="lrow" style="grid-template-columns:minmax(0,1fr) auto"><div style="min-width:0"><h3>${esc(w.title)}</h3><p class="muted small">${esc(w.cls)} · asked by ${esc(w.userName)} · ${ago(w.created)}${w.note?' · '+esc(w.note):''}</p></div>
    <div class="acts">${mineW?`<button class="btn ghost sm" data-act="w-found" data-id="${w.id}">Mark as found</button><button class="btn danger sm" data-act="w-del" data-id="${w.id}">Remove</button>`:`<button class="btn sm" data-act="w-have" data-id="${w.id}">I have this</button>`}</div></div>`}).join('')}</div>`;
}
SS.regions.wanted=()=>{const w=$('#wlist');if(w)w.innerHTML=wantedBody()};
SS.views.wanted=()=>`<section style="padding-block:36px 0"><div class="sec-head"><h1>Wanted</h1></div>
  <div class="cols"><div><p class="muted lede-sm">At ${esc(school())}. Can't find a book on the shelf? Ask for it. Sellers see requests for their school and can list the item straight from here.</p><div id="wlist">${wantedBody()}</div></div>
  <form class="panel" id="wform" novalidate><h3 style="font-size:22px">Ask for something</h3>
   <label class="f">What do you need?<input id="w-title" type="text" placeholder="e.g. Concise Chemistry Part 1" autocomplete="off"><span class="err" id="e-w-title"></span></label>
   <label class="f">Grade<select id="w-cls" style="width:100%">${GR.map(c=>`<option${me()&&me().cls===c?' selected':''}>${c}</option>`).join('')}</select></label>
   <label class="f">Anything else? <input id="w-note" type="text" maxlength="80" placeholder="Edition, size, budget" autocomplete="off"></label>
   <button class="btn" type="submit" id="w-go">Post request</button></form></div></section>`;

/* ---------- accounts ---------- */
const gate=(h,p,a='<a class="btn" href="#signin" data-act="gate">Create account</a>')=>`<section style="padding-block:40px"><div class="empty"><h3>${h}</h3><p class="muted">${p}</p>${a}</div></section>`;
SS.shop.gate=gate;
function verifyBanner(){
  const m=me(); if(!m) return '';
  if(m.verified==='pending') return `<p class="notice"><b>Waiting for verification.</b> SwapShelf is checking your ${esc(m.idType)}. You can browse and save items now. Listing and reserving open up once you're verified, usually at the booth or by email.</p>`;
  if(m.verified==='rejected') return `<p class="notice"><b>We couldn't verify this account.</b> Update your school email or admission ID on your profile, or ask the SwapShelf team at the booth.</p>`;
  return '';
}
let authMode='up';
function profileFields(u){
  const v=u||{};
  return `<label class="f">First name<input id="rp-name" type="text" value="${esc(v.name||'')}" autocomplete="given-name"><span class="err" id="e-rp-name"></span></label>
    <div class="row2"><label class="f">I am a<select id="rp-role" style="width:100%"><option value="student"${v.role==='student'?' selected':''}>Student</option><option value="parent"${v.role==='parent'?' selected':''}>Parent</option></select></label>
    <label class="f">Grade<select id="rp-cls" style="width:100%">${GR.map(c=>`<option${c===(v.cls||'Grade 10')?' selected':''}>${c}</option>`).join('')}</select></label></div>
    <label class="f">School<select id="rp-school" style="width:100%">${SS.settings().schools.map(s=>`<option${s===(v.school||school())?' selected':''}>${esc(s)}</option>`).join('')}</select></label>
    <label class="f">Admission ID<input id="rp-id" type="text" value="${esc(v.idValue||'')}" placeholder="Your admission number"><span class="hint">The SwapShelf team checks this against the school. Signing in with a school Google account can verify you automatically.</span><span class="err" id="e-rp-id"></span></label>
    <label class="f">UPI ID for payouts <span class="hint">Needed to sell. You can add it later.</span><input id="rp-upi" type="text" value="${esc(v.upi||'')}" placeholder="name@bank" autocomplete="off"></label>`;
}
function remoteSignin(){
  if(SS.session&&!me()) return `<section class="cols" style="padding-block:40px"><form class="panel" id="rprofile" novalidate><h1 style="font-size:32px">Finish your profile</h1><p class="muted">Signed in as ${esc(SS.session.user.email||'')}. Buyers and sellers only see your first name and grade.</p>${profileFields()}<button class="btn" type="submit" id="rp-go">Save profile</button></form>
   <div class="panel"><h3 style="font-size:22px">What happens next</h3><ol class="steps"><li><div><b>We verify you</b><p class="muted">Your school Google account verifies instantly. Otherwise the team checks your admission ID, usually at the booth.</p></div></li><li><div><b>Browse, reserve and sell</b><p class="muted">Listing and reserving open once you're verified.</p></div></li></ol></div></section>`;
  if(SS.session) return `<section style="padding-block:40px"><div class="empty"><h3>You're signed in</h3><p class="muted">${esc(me().name)}, ${esc(me().cls)} at ${esc(me().school)}.</p><div class="cta" style="margin:0"><a class="btn" href="#sell">Start selling</a><a class="btn ghost" href="#browse">Browse the shelf</a></div></div></section>`;
  return `<section class="cols" style="padding-block:40px"><div class="panel"><h1 style="font-size:32px">${authMode==='up'?'Create your account':'Sign in'}</h1>
   <button class="btn" data-act="google" type="button"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 01-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62z"/><path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.7H.96v2.33A9 9 0 009 18z"/><path fill="#FBBC05" d="M3.97 10.72A5.4 5.4 0 013.68 9c0-.6.1-1.18.29-1.72V4.95H.96A9 9 0 000 9c0 1.45.35 2.83.96 4.05l3.01-2.33z"/><path fill="#EA4335" d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58A9 9 0 009 0 9 9 0 00.96 4.95l3.01 2.33C4.68 5.16 6.66 3.58 9 3.58z"/></svg>Continue with Google</button>
   <p class="muted small">A school Google account lets us verify you instantly.</p>
   <p class="or"><span>or with an email</span></p>
   <form id="rauth" novalidate style="display:grid;gap:14px"><label class="f">Email<input id="ra-email" type="text" inputmode="email" autocomplete="email"><span class="err" id="e-ra-email"></span></label>
   <label class="f">Password<input id="ra-pw" type="password" autocomplete="${authMode==='up'?'new-password':'current-password'}"><span class="err" id="e-ra-pw"></span></label>
   <button class="btn ghost" type="submit" id="ra-go">${authMode==='up'?'Create account':'Sign in'}</button></form>
   <p class="muted small">${authMode==='up'?'Already have an account?':'New here?'} <a href="#signin" data-act="auth-mode">${authMode==='up'?'Sign in':'Create an account'}</a></p></div>
   <div class="panel"><h3 style="font-size:22px">How selling works</h3><ol class="steps"><li><div><b>Get verified</b><p class="muted">SwapShelf checks your school Google account or admission ID.</p></div></li><li><div><b>List with three photos</b><p class="muted">Pick a condition tier. The price lands 40–60% below retail.</p></div></li><li><div><b>Hand over at the booth</b><p class="muted">The buyer pays SwapShelf. After a 48-hour check you get your payout by UPI.</p></div></li></ol></div></section>`;
}
SS.views.signin=()=>{
  if(SS.remote) return remoteSignin();
  const accts=[...D.accounts.values()];
  return `<section class="cols" style="padding-block:40px">
   <form class="panel" id="signup" novalidate>
    <h1 style="font-size:32px">Create your account</h1>
    <p class="muted">One account for buying and selling. Your school email or admission ID keeps the shelf limited to families at your school.</p>
    <div class="row2"><label class="f">First name<input id="su-name" type="text" autocomplete="given-name"><span class="err" id="e-su-name"></span></label>
    <label class="f">I am a<select id="su-role" style="width:100%"><option value="student">Student</option><option value="parent">Parent</option></select></label></div>
    <div class="row2"><label class="f">School<select id="su-school" style="width:100%">${SS.settings().schools.map(s=>`<option${s===school()?' selected':''}>${esc(s)}</option>`).join('')}</select></label>
    <label class="f">Grade<select id="su-cls" style="width:100%">${GR.map(c=>`<option${c==='Grade 10'?' selected':''}>${c}</option>`).join('')}</select></label></div>
    <label class="f">School email or admission ID<input id="su-id" type="text" autocomplete="email" placeholder="you@school.edu or admission number"><span class="err" id="e-su-id"></span></label>
    <label class="f">UPI ID for payouts <span class="hint">Needed to sell. You can add it later.</span><input id="su-upi" type="text" placeholder="name@bank" autocomplete="off"></label>
    <button class="btn" type="submit" id="su-go">Create account</button>
    <p class="muted small">Data stays in this browser. See <a href="#how">how SwapShelf works</a>.</p>
   </form>
   <div class="panel"><h3 style="font-size:22px">${accts.length?'Accounts on this device':'How selling works'}</h3>
   ${accts.length?`<div class="list">${accts.map(a=>`<div class="lrow" style="grid-template-columns:minmax(0,1fr) auto"><div><h3>${esc(a.name)}${me()&&me().id===a.id?' (you)':''}</h3><p class="muted small">${esc(a.cls)} · ${esc(a.school)} · ${a.verified==='verified'?'Verified':a.verified==='pending'?'Waiting for verification':'Not verified'}</p></div><div class="acts"><button class="btn ghost sm" data-act="switch" data-id="${a.id}">${me()&&me().id===a.id?'Current':'Continue as '+esc(a.name)}</button></div></div>`).join('')}</div>`
   :`<ol class="steps"><li><div><b>Get verified</b><p class="muted">SwapShelf checks your school email or admission ID.</p></div></li><li><div><b>List with three photos</b><p class="muted">Pick a condition tier. The price lands 40–60% below retail.</p></div></li><li><div><b>Hand over at the booth</b><p class="muted">The buyer pays SwapShelf. After a 48-hour check you get your payout by UPI.</p></div></li></ol>`}</div>
  </section>`;
};
SS.views.profile=()=>{
  const u=me(); if(!u) return SS.views.signin();
  const accts=SS.remote?[]:[...D.accounts.values()].filter(a=>a.id!==u.id);
  return `<section style="padding-block:36px 0"><div class="sec-head"><h1>Your account</h1></div>${verifyBanner()}
  <div class="cols"><form class="panel" id="pform" novalidate>
   <label class="f">First name<input id="pf-name" type="text" value="${esc(u.name)}" autocomplete="given-name"><span class="err" id="e-pf-name"></span></label>
   <div class="row2"><label class="f">School<select id="pf-school" style="width:100%">${SS.settings().schools.map(x=>`<option${x===u.school?' selected':''}>${esc(x)}</option>`).join('')}</select></label>
   <label class="f">Grade<select id="pf-cls" style="width:100%">${GR.map(c=>`<option${c===u.cls?' selected':''}>${c}</option>`).join('')}</select></label></div>
   <label class="f">School email or admission ID<input id="pf-id" type="text" value="${esc(u.idValue)}"><span class="hint">Changing this sends you back to verification.</span></label>
   <label class="f">UPI ID for payouts<input id="pf-upi" type="text" value="${esc(u.upi||'')}" placeholder="name@bank"></label>
   <div class="acts"><button class="btn" type="submit" id="pf-go">Save changes</button><button class="btn ghost" type="button" data-act="signout">Sign out</button></div>
  </form>
  <div class="panel"><h3 style="font-size:20px">Status</h3><p>${u.verified==='verified'?'Verified student or parent at '+esc(u.school)+'.':u.verified==='pending'?'Waiting for verification.':'Not verified.'}</p>
   ${accts.length?`<h3 style="font-size:20px">Other accounts on this device</h3><div class="list">${accts.map(a=>`<div class="lrow" style="grid-template-columns:minmax(0,1fr) auto"><div><h3>${esc(a.name)}</h3><p class="muted small">${esc(a.cls)}</p></div><div class="acts"><button class="btn ghost sm" data-act="switch" data-id="${a.id}">Switch</button></div></div>`).join('')}</div>`:''}
   ${SS.remote?`<p class="muted small">Signed in as ${esc((SS.session&&SS.session.user.email)||'')}.</p>`:'<a class="btn ghost" href="#signin">Add another account</a>'}</div></div></section>`;
};

/* ---------- sell ---------- */
const PH={book:['Front cover','Index page','Middle pages'],guide:['Front cover','Index page','Middle pages'],note:['Front cover','Inside page','Back cover'],lab:['Front','Back','Pockets and cuffs'],calc:['Front with display on','Battery compartment','Back'],stat:['Whole set','Compass or divider','Case']};
function tiersHTML(){
  const ok=Object.entries(TIERS).filter(([k,t])=>t.cats.includes(draft.cat));
  if(!ok.some(([k])=>k===draft.cond)){draft.cond=ok[0][0];draft.disc=null}
  const t=TIERS[draft.cond], d=draft.disc??t.disc[0];
  return `<fieldset style="border:0;padding:0;margin:0"><legend style="font-weight:500;margin-bottom:8px">Condition tier</legend><div class="grades">
    ${ok.map(([k,c])=>`<label class="grade"><input type="radio" name="cond" value="${k}"${draft.cond===k?' checked':''}><span><b>${c.label}</b><small>${c.desc}</small></span><span class="pct">−${c.disc[0]===c.disc[1]?c.disc[0]:c.disc[0]+'–'+c.disc[1]}%</span></label>`).join('')}</div></fieldset>
    ${t.disc[0]!==t.disc[1]?`<label class="f"><span>Discount to retail: <b id="disc-out">${d}%</b></span><input id="f-disc" type="range" min="${t.disc[0]}" max="${t.disc[1]}" step="1" value="${d}"><span class="hint">${t.label} items can go between ${t.disc[0]}% and ${t.disc[1]}% off.</span></label>`:`<p class="muted small">${t.label} items are priced at ${t.disc[0]}% off retail.</p>`}`;
}
function photosHTML(){
  const L=PH[draft.cat];
  return `<div class="photos">${[0,1,2].map(i=>`<label class="pslot${draft.photos[i]?' has':''}" data-slot="${i}">${draft.photos[i]?`<img alt="${L[i]} photo" src="${draft.photos[i]}">`:`<span class="pplus">Add</span>`}<span class="plabel">${L[i]}</span><input type="file" accept="image/*" class="sr" data-photo="${i}" aria-label="Photo ${i+1}: ${L[i]}"></label>`).join('')}</div>`;
}
function formVals(){
  const retail=+($('#f-retail')?.value)||0, t=TIERS[draft.cond], d=+($('#f-disc')?.value)||t.disc[0];
  return {title:$('#f-title')?.value.trim()||'',cat:draft.cat,cls:$('#f-cls')?.value||me().cls,retail,disc:d,price:SS.priceFor(retail||0,d),note:$('#f-note')?.value.trim()||''};
}
function updatePreview(){
  const v=formVals(), p=$('#prev'); if(!p) return;
  const it={title:v.title||'Your listing title',cat:v.cat,subj:(v.title||'').split(/[ ,]/)[0],hue:HUES[v.cat],cls:v.cls,cond:draft.cond,retail:v.retail,price:v.price,disc:v.disc,photos:draft.photos,sellerName:me().name,sellerCls:me().cls,featured:draft.featured?'on':''};
  const off=v.retail?SS.offPct(it):v.disc;
  p.innerHTML=`<p class="muted small" style="margin-bottom:8px">Preview, as buyers see it</p><article class="card">${artBox(it,`<span class="badge">${tierPill(it.cond)}${draft.featured?'<span class="pill feat">Featured</span>':''}</span>`)}<div class="cbody"><h3>${esc(it.title)}</h3><p class="muted small">${esc(it.cls)} · ${CATS[it.cat]}</p><p class="price"><b>${v.retail?inr(it.price):'₹–'}</b>${v.retail?`<s>${inr(it.retail)}</s>`:''}<span class="off">${off}% off</span></p><p class="by">Sold by ${esc(it.sellerName)}, ${esc(it.sellerCls)}</p></div></article>`;
  const com=Math.round(it.price*RATES.commission);
  $('#payout').innerHTML=`<h3 style="font-size:18px">What you earn</h3><div class="sum"><div><span class="muted">Buyer pays SwapShelf</span><span>${v.retail?inr(it.price):'₹–'}</span></div><div><span class="muted">Commission (${Math.round(RATES.commission*100)}%)</span><span>${v.retail?'−'+inr(com):'₹–'}</span></div>${draft.featured?`<div><span class="muted">Featured boost, paid at the booth</span><span>${inr(RATES.featured)}</span></div>`:''}<div class="total"><span>Your payout</span><span>${v.retail?inr(it.price-com):'₹–'}</span></div></div><p class="muted small">Paid to your UPI ID after the buyer's 48-hour check. Bundle sales also share a ${inr(RATES.bundleFee)} handling fee between sellers.</p>`;
}
function dashHTML(){
  const m=me(); const mineL=SS.listings().filter(x=>x.sellerId===m.id).sort((a,b)=>b.created-a.created);
  if(!mineL.length) return emptyBlock('Nothing listed yet',`Your listings show up here with their status and what you'll earn. Fill in the form to add your first one.`);
  return sellerRows(mineL,true);
}
function sellerRows(L2,withSummary){
  const live=L2.filter(x=>x.status==='live').length, inprog=L2.filter(x=>['requested','confirmed'].includes(x.status)).length;
  const pending=L2.filter(x=>x.status==='handed').reduce((a,x)=>a+SS.payout(x),0), paid=L2.filter(x=>x.status==='paid').reduce((a,x)=>a+SS.payout(x),0);
  return `${withSummary?`<p class="summary"><b>${live}</b> live · <b>${inprog}</b> in progress · <b>${inr(pending)}</b> in the 48-hour check · <b>${inr(paid)}</b> paid out</p>`:''}
  <div class="list">${L2.map(it=>{
    let a=statusPill(it.status)+(it.dispute&&it.dispute.status==='open'?'<span class="pill st-requested"><i></i>Issue open</span>':'');
    if(it.status==='requested') a+=`<button class="btn sm" data-act="accept" data-id="${it.id}">Confirm</button><button class="btn ghost sm" data-act="decline" data-id="${it.id}">Decline</button>`;
    if(it.status==='live') a+=`<button class="btn ghost sm" data-act="edit" data-id="${it.id}">Edit</button><button class="btn danger sm" data-act="del" data-id="${it.id}">Delete</button>`;
    if(it.status==='rejected') a+=`<button class="btn danger sm" data-act="del" data-id="${it.id}">Delete</button>`;
    const sub=`${esc(it.cls)} · ${TIERS[it.cond].label} · ${inr(it.price)} · payout ${inr(SS.payout(it))}${it.featured==='requested'?' · Featured, pay ₹99 at the booth':''}`;
    let extra='';
    if(it.status==='requested'||it.status==='confirmed') extra=`<p class="small" style="margin-top:4px"><b>${esc(it.buyerName)}</b> wants pickup ${esc(it.slot)}${it.buyerNote?`. “${esc(it.buyerNote)}”`:''}${it.status==='confirmed'?'. Bring the item to the booth that day.':''}</p>`;
    if(it.status==='review') extra=`<p class="small" style="margin-top:4px">${esc((it.reviewReasons||['Waiting for a SwapShelf check']).join('. '))}.</p>`;
    if(it.status==='rejected') extra=`<p class="small" style="margin-top:4px">${esc(it.rejectReason||'Not approved.')}</p>`;
    if(it.status==='handed') extra=`<p class="small muted" style="margin-top:4px">${windowNote(it)} Payout releases after that.</p>`;
    return `<div class="lrow${it.status==='requested'?' req':''}" data-row="${it.id}">${artBox(it)}<div style="min-width:0"><h3><a href="#item-${it.id}">${esc(it.title)}</a></h3><p class="muted small">${sub}</p>${extra}</div><div class="acts">${a}</div>${panelFor('edit',it.id)}</div>`}).join('')}</div>`;
}
SS.regions.sell=()=>{const d=$('#dash');if(d&&me()&&loaded)d.innerHTML=dashHTML();if($('#prev'))updatePreview()};
SS.views.sell=()=>{
  const m=me(); if(!m) return gate('Create an account to sell','It takes a minute. Buyers only see your first name and grade.');
  if(m.verified!=='verified') return `<section style="padding-block:36px 0"><div class="sec-head"><h1>List something</h1></div>${verifyBanner()}<div class="empty"><h3>Listing opens once you're verified</h3><p class="muted">Every seller and buyer is checked against the school, so families can trust who they are meeting at the booth.</p><a class="btn ghost" href="#profile">Review your account</a></div><div class="sec-head" style="margin-top:44px"><h2>Your listings</h2></div><div id="dash">${loaded?dashHTML():''}</div></section>`;
  const needUpi=!m.upi;
  return `<section style="padding-block:36px 0"><div class="sec-head"><h1>List something</h1></div>
  <p class="muted lede-sm">Selling as ${esc(m.name)}, ${esc(m.cls)} at ${esc(m.school)}. Three photos and a condition tier are required so buyers know exactly what they're getting.</p>
  <div class="cols"><form class="panel" id="sellform" novalidate>
    <label class="f">What are you selling?<input id="f-title" type="text" placeholder="e.g. Concise Physics, Part 1" autocomplete="off" value="${esc(draft.title)}"><span class="err" id="e-title"></span></label>
    <div class="row2"><label class="f">Category<select id="f-cat" style="width:100%">${Object.entries(CATS).map(([k,l])=>`<option value="${k}"${k===draft.cat?' selected':''}>${l}</option>`).join('')}</select></label>
    <label class="f">Grade it's for<select id="f-cls" style="width:100%">${GR.map(c=>`<option${c===(draft.cls||m.cls)?' selected':''}>${c}</option>`).join('')}</select></label></div>
    <div id="tiers">${tiersHTML()}</div>
    <label class="f">Condition details <span class="hint">Optional. Mention anything a buyer should know.</span><textarea id="f-note" maxlength="200" placeholder="e.g. Highlighted in chapters 1 to 4. No torn pages.">${esc(draft.note)}</textarea></label>
    <label class="f">Original price in shops (₹)<input id="f-retail" type="number" inputmode="numeric" min="20" max="10000" placeholder="e.g. 520" value="${esc(draft.retail)}"><span class="err" id="e-retail"></span></label>
    <div><b id="ph-h">Photos</b><p class="muted small" style="margin-bottom:8px">All three are required.</p><div id="photos">${photosHTML()}</div><span class="err" id="e-photos"></span></div>
    ${needUpi?`<label class="f">UPI ID for your payout<input id="f-upi" type="text" placeholder="name@bank" autocomplete="off" value="${esc(draft.upi)}"><span class="err" id="e-upi"></span></label>`:`<p class="muted small">Payout goes to ${esc(m.upi)}. Change it on your <a href="#profile">account</a>.</p>`}
    <label class="check"><input id="f-feat" type="checkbox"${draft.featured?' checked':''}><span>Feature on top of the shelf for ${inr(RATES.featured)} <span class="hint">Paid at the booth. Early-bird sellers can get this free from the team.</span></span></label>
    <button class="btn" type="submit" id="list-go">List it on the shelf</button>
   </form>
   <aside class="sticky" style="display:grid;gap:16px"><div id="prev"></div><div class="panel" id="payout"></div></aside></div>
  <div class="sec-head" style="margin-top:44px"><h2>Your listings</h2></div><div id="dash">${loaded?dashHTML():''}</div></section>`;
};

/* ---------- your shelf ---------- */
function buyingRows(){
  const m=me();
  const B=SS.listings().filter(x=>x.buyerId===m.id&&['requested','confirmed','handed','paid','refunded'].includes(x.status)).sort((a,b)=>(b.reqAt||0)-(a.reqAt||0));
  if(!B.length) return emptyBlock('No reservations yet','Reserve an item on the shelf and pick a pickup day in the first week of term.','<a class="btn" href="#browse">Browse the shelf</a>');
  const due=B.filter(x=>['requested','confirmed'].includes(x.status)).reduce((a,x)=>a+SS.effPrice(x),0);
  return `<div class="list">${B.map(it=>{
    let a=statusPill(it.status)+(it.dispute?`<span class="pill st-${it.dispute.status==='open'?'requested':'paid'}"><i></i>Issue ${it.dispute.status==='open'?'open':'resolved'}</span>`:'');
    if(['requested','confirmed'].includes(it.status)) a+=`<button class="btn ghost sm" data-act="cancel" data-id="${it.id}">Cancel</button>`;
    if(SS.inWindow(it)&&!it.dispute&&!SS.openIs('report',it.id)) a+=`<button class="btn danger sm" data-act="report" data-id="${it.id}">Report an issue</button>`;
    const adj=it.adjust?` · adjusted by ${inr(it.adjust)}`:'';
    return `<div class="lrow">${artBox(it)}<div style="min-width:0"><h3><a href="#item-${it.id}">${esc(it.title)}</a></h3><p class="muted small">${it.sellerId===STARTER?'SwapShelf':esc(it.sellerName)} · ${inr(SS.effPrice(it))}${adj} · pickup ${esc(it.slot||'')}</p>${it.status==='refunded'?'':trackHTML(it)}${it.status==='handed'?`<p class="muted small" style="margin-top:6px">${windowNote(it)}</p>`:''}${it.dispute&&it.dispute.status==='resolved'?`<p class="small" style="margin-top:6px">Outcome: ${esc(it.dispute.outcome||'')}</p>`:''}</div><div class="acts">${a}</div>${panelFor('report',it.id)}</div>`}).join('')}</div>
  ${due?`<div class="panel" style="margin-top:14px"><div class="sum"><div class="total"><span>To pay at the booth</span><span>${inr(due)}</span></div></div><p class="muted small">Pay SwapShelf by UPI or cash when you collect. Sellers are paid after the 48-hour check, so your money is protected if something isn't as graded.</p></div>`:''}`;
}
function meBody(){
  const m=me(); if(!loaded) return `<div class="list">${[1,2].map(()=>`<div class="skel" style="height:80px;border-radius:16px"></div>`).join('')}</div>`;
  if(TAB==='selling'){
    const L2=SS.listings().filter(x=>x.sellerId===m.id).sort((a,b)=>(b.reqAt||b.created||0)-(a.reqAt||a.created||0));
    return L2.length?sellerRows(L2,true)+`<div class="cta"><a class="btn" href="#sell">List another item</a></div>`:emptyBlock('You have not listed anything','List a book, lab coat or calculator from last year.','<a class="btn" href="#sell">Sell something</a>');
  }
  if(TAB==='saved'){
    const W=SS.listings().filter(x=>SS.wish().includes(x.id)&&x.status==='live');
    return W.length?`<div class="grid">${W.map(card).join('')}</div>`:emptyBlock('Nothing saved','Tap the heart on any listing to keep it here.','<a class="btn" href="#browse">Browse the shelf</a>');
  }
  return buyingRows();
}
function pendingCount(){const m=me();return m?SS.listings().filter(x=>x.sellerId===m.id&&x.status==='requested').length:0}
SS.shop.pendingCount=pendingCount;
SS.regions.me=()=>{const b=$('#body');if(b)b.innerHTML=meBody()};
SS.views.me=()=>{
  const m=me(); if(!m) return gate('Create an account to see your shelf','Your requests, listings and saved items live here.');
  const pc=pendingCount();
  return `<section style="padding-block:36px 0"><div class="sec-head"><h1>Your shelf</h1></div>${verifyBanner()}
  <div class="tabs" role="group" aria-label="Section">${[['buying','Buying'],['selling','Selling'+(pc?` (${pc} waiting)`:'')],['saved','Saved']].map(([k,l])=>`<button class="chip" data-act="tab" data-tab="${k}" aria-pressed="${TAB===k}">${l}</button>`).join('')}</div>
  <div id="body">${meBody()}</div></section>`;
};

/* ---------- survey ---------- */
let surveyDone=false;
SS.views.survey=()=>{
  if(surveyDone) return `<section style="padding-block:40px"><div class="empty"><h1 style="font-size:32px">Thank you</h1><p class="muted">Your answers help shape SwapShelf.</p><div class="cta" style="margin:0"><button class="btn" data-act="survey-again">Submit another response</button><a class="btn ghost" href="#browse">Back to the shelf</a></div></div></section>`;
  return `<section style="padding-block:36px 0"><div class="sec-head"><h1>Two-minute survey</h1></div>
  <p class="muted lede-sm">Help us understand what families spend on books and gear, and whether a school-only shelf would help. No account needed.</p>
  <form class="panel" id="survey" novalidate style="max-width:640px">
   <div class="row2"><label class="f">I am a<select id="sv-role" style="width:100%"><option>Parent</option><option>Student</option></select></label>
   <label class="f">Grade<select id="sv-grade" style="width:100%">${GR.map(c=>`<option>${c}</option>`).join('')}</select></label></div>
   <label class="f">About how much do you spend a year on books and gear? (₹)<input id="sv-spend" type="number" inputmode="numeric" min="0" max="50000" placeholder="e.g. 5500"><span class="err" id="e-sv-spend"></span></label>
   <fieldset class="radios"><legend>Would you buy used books and gear at about 50% off?</legend><label><input type="radio" name="sv-buy" value="Yes"> Yes</label><label><input type="radio" name="sv-buy" value="No"> No</label><span class="err" id="e-sv-buy"></span></fieldset>
   <fieldset class="radios"><legend>Would you sell your old books and gear?</legend><label><input type="radio" name="sv-sell" value="Yes"> Yes</label><label><input type="radio" name="sv-sell" value="No"> No</label><span class="err" id="e-sv-sell"></span></fieldset>
   <label class="f">What would you most want to find?<select id="sv-want" style="width:100%"><option>Full grade book bundle</option><option>Single textbooks</option><option>Exam guides and question banks</option><option>Scientific calculator</option><option>Lab coat</option><option>Geometry or drawing kit</option><option>Something else</option></select></label>
   <label class="f">Most you'd pay for a full-grade bundle (₹)<input id="sv-max" type="number" inputmode="numeric" min="0" max="20000" placeholder="e.g. 2200"></label>
   <label class="f">Biggest worry about buying used <span class="hint">Optional</span><textarea id="sv-concern" maxlength="240" placeholder="e.g. Torn or missing pages"></textarea></label>
   <button class="btn" type="submit" id="sv-go">Send my answers</button>
  </form></section>`;
};

/* ---------- how it works ---------- */
SS.views.how=()=>`<section style="padding-block:40px 0"><div class="sec-head"><h1>How SwapShelf works</h1></div>
  <div class="cols" style="margin-bottom:36px"><div class="panel"><h3 style="font-size:22px">If you're buying</h3><ol class="steps"><li><div><b>Find it on your school's shelf</b><p class="muted">Every item shows its condition tier, photos and how far below retail it is.</p></div></li><li><div><b>Reserve and pick a day</b><p class="muted">Send a request with a pickup day in week 1. The seller confirms.</p></div></li><li><div><b>Pay and collect at the booth</b><p class="muted">Inspect the item, pay SwapShelf by UPI or cash, take it home. You have 48 hours to report a problem.</p></div></li></ol></div>
  <div class="panel"><h3 style="font-size:22px">If you're selling</h3><ol class="steps"><li><div><b>Get verified and list it</b><p class="muted">Three photos and a condition tier. SwapShelf checks the title against your school's booklist.</p></div></li><li><div><b>Confirm a request</b><p class="muted">Bring the item to the booth on the pickup day.</p></div></li><li><div><b>Get paid after the check</b><p class="muted">When the 48-hour window closes with no issue, your payout goes to your UPI ID.</p></div></li></ol></div></div>
  <h2 class="sub-h" style="margin-top:0">The four condition tiers</h2>
  <div class="panel tw"><table class="fee-table"><thead><tr><th>Tier</th><th>What we check</th><th>Off retail</th></tr></thead><tbody>${Object.values(TIERS).map(t=>`<tr><td><b>${t.label}</b></td><td>${t.desc}</td><td>${t.disc[0]===t.disc[1]?t.disc[0]+'%':t.disc[0]+'–'+t.disc[1]+'%'}</td></tr>`).join('')}</tbody></table></div>
  <h2 class="sub-h">What it costs</h2>
  <div class="panel tw"><table class="fee-table"><tbody><tr><td>Buying</td><td>The listed price</td></tr><tr><td>Selling</td><td>${Math.round(RATES.commission*100)}% commission on the sale price</td></tr><tr><td>Grade bundle</td><td>${inr(RATES.bundleFee)} handling fee, shared by the sellers in the bundle</td></tr><tr><td>Listing an item</td><td>Free</td></tr><tr><td>Featured on top of the shelf</td><td>${inr(RATES.featured)} (early-bird sellers get this free)</td></tr></tbody></table></div>
  <h2 class="sub-h">Questions</h2>
  <details><summary>Why not just share books on the class WhatsApp group?</summary><p>Class groups only connect parents within the same grade, but books move down one grade. SwapShelf matches outgoing seniors with incoming juniors, and lets a parent reserve a whole grade's books in one go.</p></details>
  <details><summary>What if a seller lies about the condition?</summary><p>Every listing needs three photos and one of four condition tiers. At the booth we check the item against its tier before the buyer pays. If it doesn't match, the buyer gets a refund or a price adjustment, and the seller is paid only for what was sold.</p></details>
  <details><summary>When does the seller get paid?</summary><p>After the buyer's 48-hour check window closes with no open issue. The payout goes to the UPI ID on the seller's account, minus the ${Math.round(RATES.commission*100)}% commission.</p></details>
  <details><summary>What if the school changes its syllabus or edition?</summary><p>Core textbooks, reference books, calculators and lab coats usually stay the same for years. The SwapShelf team checks each school's official booklist and flags titles that aren't on it for review before they go live.</p></details>
  <details><summary>Who can use it?</summary><p>Students and parents at schools SwapShelf runs in. We verify a school email or admission ID before you can list or reserve.</p></details>
  <details><summary>When is pickup?</summary><p>During the first week of the academic term, at the SwapShelf booth on campus. You choose the day when you reserve.</p></details>
  </section>`;

/* ---------- actions ---------- */
const A=SS.acts, FM=SS.forms;
function needAccount(){
  if(!me()){ retHash=curHash(); SS.toast(SS.remote&&SS.session?'Finish your profile first so the seller knows who you are.':'Sign in first so the seller knows who you are.',{action:{label:SS.remote&&SS.session?'Finish profile':'Sign in',fn:()=>SS.go('signin')}}); return true }
  if(!SS.verifiedMe()){ SS.toast('Your account is waiting for verification. You can reserve once the SwapShelf team has checked your school email or ID.',{err:true}); return true }
  return false;
}
A.reserve=(t)=>{
  if(needAccount())return; const it=D.listings.get(t.dataset.id); if(!it||it.status!=='live')return;
  const o={kind:'reserve',id:it.id,ids:[it.id],title:it.title,total:it.price,key:null,slot:PICKUP[0],note:'',route:'item-'+it.id};
  if(SS.R.name==='item'&&SS.R.id===it.id) SS.openPanel(o); else {SS.OPEN=o;SS.go('item-'+it.id)}
};
A['reserve-bundle']=(t)=>{
  if(needAccount())return; const b=bundleGroups().find(x=>x.cls===t.dataset.cls); if(!b)return;
  SS.openPanel({kind:'reserve',id:b.key,ids:b.items.map(x=>x.id),title:b.cls+' bundle',total:b.price,key:b.key,slot:PICKUP[0],note:''});
};
async function requestItems(ids,slot,note,key){
  const m=me(), prev=new Map(ids.map(id=>[id,D.listings.get(id)]));
  if([...prev.values()].some(x=>!x||x.status!=='live')) throw new Error('Someone just reserved one of these items. Pick another.');
  const share=key?Math.round(RATES.bundleFee/ids.length):0, at=Date.now();
  const res=await Promise.allSettled(ids.map(id=>SS.patch('listings',id,{status:prev.get(id).sellerId===STARTER?'confirmed':'requested',buyerId:m.id,buyerName:m.name,slot,buyerNote:note,bundleId:key||null,feeShare:share,reqAt:at})));
  const bad=res.filter(r=>r.status==='rejected');
  if(bad.length){await Promise.allSettled(res.map((r,i)=>r.status==='fulfilled'?SS.write('listings',ids[i],prev.get(ids[i])):0));throw bad[0].reason}
}
A['send-req']=async(t)=>{
  const c=SS.OPEN; if(!c||c.kind!=='reserve')return;
  const auto=c.ids.every(i=>D.listings.get(i)?.sellerId===STARTER), slot=c.slot;
  await SS.withBusy(t,{busy:'Sending…',done:'Sent'},()=>requestItems(c.ids,slot,c.note.trim(),c.key));
  SS.OPEN=null; TAB='buying'; SS.paint();
  SS.toast(auto?`Confirmed for ${slot}. Pay at the booth when you collect.`:'Request sent. The seller will confirm.',{action:{label:'View',fn:()=>SS.go('me')}});
};
A['ip-close']=()=>SS.closePanel();
const clearBuyer={buyerId:null,buyerName:null,slot:null,buyerNote:null,bundleId:null,reqAt:null,feeShare:0};
A.cancel=async(t)=>{const id=t.dataset.id,was={...D.listings.get(id)};await SS.patch('listings',id,{status:'live',...clearBuyer});SS.toast('Reservation cancelled. The item is back on the shelf.',{action:{label:'Undo',fn:()=>SS.write('listings',id,was).catch(SS.fail)}})};
A.accept=async(t)=>{await SS.patch('listings',t.dataset.id,{status:'confirmed'});SS.toast('Confirmed. Bring the item to the booth on the pickup day.')};
A.decline=async(t)=>{const id=t.dataset.id,was={...D.listings.get(id)};await SS.patch('listings',id,{status:'live',...clearBuyer});SS.toast('Declined. Your listing is live again.',{action:{label:'Undo',fn:()=>SS.write('listings',id,was).catch(SS.fail)}})};
A.del=async(t)=>{
  const id=t.dataset.id,row=t.closest('.lrow'); if(row){row.style.opacity='0';row.style.transform='translateX(-8px)';await sleep(180)}
  const prev=await SS.erase('listings',id);
  SS.toast(`Deleted "${prev.title}".`,{ms:6000,action:{label:'Undo',fn:()=>SS.write('listings',id,prev).catch(SS.fail)}});
};
A.edit=(t)=>{const it=D.listings.get(t.dataset.id);if(!it)return;SS.openPanel({kind:'edit',id:it.id,title:it.title,cond:it.cond,disc:it.disc||SS.TIERS[it.cond].disc[0],note:it.note||''})};
A['edit-save']=async(t)=>{
  const c=SS.OPEN; if(!c||c.kind!=='edit')return; const it=D.listings.get(c.id), tier=TIERS[it.cond];
  const d=Math.min(tier.disc[1],Math.max(tier.disc[0],+c.disc));
  await SS.withBusy(t,{busy:'Saving…',done:'Saved'},()=>SS.patch('listings',c.id,{disc:d,price:SS.priceFor(it.retail,d),note:c.note.trim()}));
  SS.OPEN=null;SS.paint();SS.toast('Listing updated.');
};
A.report=(t)=>{const it=D.listings.get(t.dataset.id);if(!it)return;SS.openPanel({kind:'report',id:it.id,title:it.title,why:SS.ISSUES[0],text:''})};
A['send-report']=async(t)=>{
  const c=SS.OPEN; if(!c||c.kind!=='report')return; const it=D.listings.get(c.id);
  if(!SS.inWindow(it)) throw new Error('The 48-hour check window for this item has closed.');
  await SS.withBusy(t,{busy:'Sending…',done:'Sent'},()=>SS.patch('listings',c.id,{dispute:{status:'open',reason:c.why,text:c.text.trim(),at:Date.now()}}));
  SS.OPEN=null;SS.paint();SS.toast('Reported. The seller is not paid until SwapShelf has looked at it.');
};
A.wish=(t)=>{
  const id=t.dataset.id,w=SS.wish(),on=!w.includes(id);SS.DB.wish=on?[...w,id]:w.filter(x=>x!==id);SS.persist();
  $$(`[data-act="wish"][data-id="${id}"]`).forEach(b=>{b.setAttribute('aria-pressed',on);if(b.classList.contains('btn'))b.textContent=on?'Saved':'Save for later'});
  if(SS.R.name==='me'&&TAB==='saved')$('#body').innerHTML=meBody();
};
A.tab=(t)=>{TAB=t.dataset.tab;$$('.tabs .chip').forEach(c=>c.setAttribute('aria-pressed',c.dataset.tab===TAB));$('#body').innerHTML=meBody()};
A.cat=(t)=>{F.cat=t.dataset.cat;$$('.chip[data-cat]').forEach(c=>c.setAttribute('aria-pressed',c.dataset.cat===F.cat));SS.regions.browse()};
A.clear=()=>{F={q:'',cat:'all',cond:'all',sort:'new'};SS.render()};
A.shelf=()=>{$('#shelf').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})};
A.gate=()=>{retHash=curHash()};
A.switch=(t)=>{TAB='buying';SS.setUid(t.dataset.id);SS.toast('Switched account.');SS.go('me')};
A.signout=async()=>{if(SS.remote)await SS.auth.signOut();else SS.setUid(null);SS.toast('Signed out.');SS.go('browse');SS.render()};
A.google=async()=>{await SS.auth.google()};
A['auth-mode']=(t,e)=>{e.preventDefault();authMode=authMode==='up'?'in':'up';SS.render()};
A['w-found']=async(t)=>{await SS.patch('wanted',t.dataset.id,{found:true});SS.toast('Marked as found.')};
A['w-del']=async(t)=>{const prev=await SS.erase('wanted',t.dataset.id);SS.toast('Request removed.',{action:{label:'Undo',fn:()=>SS.write('wanted',prev.id,prev).catch(SS.fail)}})};
A['w-have']=(t)=>{
  const w=D.wanted.get(t.dataset.id);draft={...draft,title:w.title,cls:w.cls};
  if(needAccount())return; SS.go('sell');
};
A['survey-again']=()=>{surveyDone=false;SS.render()};

/* inputs */
SS.inputs.push(e=>{
  const t=e.target;
  if(t.id==='q'){F.q=t.value;SS.regions.browse()}
  if(t.id==='f-disc'){draft.disc=+t.value;$('#disc-out').textContent=t.value+'%';updatePreview()}
  if(t.id==='f-note'){draft.note=t.value}
  if(['f-title','f-retail'].includes(t.id)){t.removeAttribute('aria-invalid');const er=$('#e-'+t.id.slice(2));if(er)er.textContent='';if(t.id==='f-title')draft.title=t.value;if(t.id==='f-retail')draft.retail=t.value;updatePreview()}
  if(t.id==='f-upi'){draft.upi=t.value;t.removeAttribute('aria-invalid');$('#e-upi').textContent=''}
  if(['su-name','su-id','w-title','pf-name','sv-spend'].includes(t.id)){t.removeAttribute('aria-invalid');const er=$('#e-'+t.id);if(er)er.textContent=''}
});
SS.changes.push(async e=>{
  const t=e.target;
  if(t.id==='school'){SS.setSchool(t.value);SS.regions.browse()}
  if(t.id==='cond'){F.cond=t.value;SS.regions.browse()}
  if(t.id==='sort'){F.sort=t.value;SS.regions.browse()}
  if(t.id==='f-cat'){draft.cat=t.value;$('#tiers').innerHTML=tiersHTML();$('#photos').innerHTML=photosHTML();updatePreview()}
  if(t.id==='f-cls'){draft.cls=t.value;updatePreview()}
  if(t.id==='f-feat'){draft.featured=t.checked;updatePreview()}
  if(t.name==='cond'){draft.cond=t.value;draft.disc=null;$('#tiers').innerHTML=tiersHTML();updatePreview()}
  if(t.dataset&&t.dataset.photo!==undefined&&t.files[0]){
    try{draft.photos[+t.dataset.photo]=await shrink(t.files[0]);$('#photos').innerHTML=photosHTML();$('#e-photos').textContent='';updatePreview()}
    catch(err){SS.toast('That photo could not be read. Try a JPG or PNG.',{err:true})}
  }
});
function shrink(file){return new Promise((res,rej)=>{const fr=new FileReader();fr.onerror=rej;fr.onload=()=>{const im=new Image();im.onerror=rej;im.onload=()=>{const m=480,k=Math.min(1,m/Math.max(im.width,im.height));const c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);res(c.toDataURL('image/jpeg',.62))};im.src=fr.result};fr.readAsDataURL(file)})}

/* forms */
function newAccount(f){
  const name=$('#su-name').value.trim(), idv=$('#su-id').value.trim(); let bad=null;
  if(name.length<2){$('#su-name').setAttribute('aria-invalid','true');$('#e-su-name').textContent='Enter your first name.';bad=$('#su-name')}
  if(idv.length<3){$('#su-id').setAttribute('aria-invalid','true');$('#e-su-id').textContent='Enter your school email or admission ID so we can verify you.';bad=bad||$('#su-id')}
  if(bad){bad.focus();return null}
  const sch=$('#su-school').value, isEmail=idv.includes('@');
  return {name:name.split(' ')[0],role:$('#su-role').value,school:sch,cls:$('#su-cls').value,idType:isEmail?'school email':'admission ID',idValue:idv,upi:$('#su-upi').value.trim(),verified:SS.autoVerify(sch,idv)?'verified':'pending',created:Date.now()};
}
FM.signup=async(f)=>{
  const a=newAccount(f); if(!a)return; const id='a'+rid();
  await SS.withBusy($('#su-go'),{busy:'Creating…',done:'Created'},()=>SS.write('accounts',id,a));
  SS.setUid(id);SS.setSchool(a.school);
  SS.toast(a.verified==='verified'?`Welcome, ${a.name}. You're verified.`:`Welcome, ${a.name}. We'll verify your ${a.idType} shortly.`);
  const to=retHash&&retHash!=='signin'?retHash:(a.verified==='verified'?'sell':'me');retHash=null;
  if(SS.curHash()===to)SS.render();else SS.go(to);
};
FM.rauth=async()=>{
  const email=$('#ra-email').value.trim(), pw=$('#ra-pw').value; let bad=null;
  if(!/^\S+@\S+\.\S+$/.test(email)){$('#e-ra-email').textContent='Enter a valid email address.';bad=$('#ra-email')}
  if(pw.length<6){$('#e-ra-pw').textContent='Use at least 6 characters.';bad=bad||$('#ra-pw')}
  if(bad){bad.focus();return}
  const d=authMode==='up'?await SS.withBusy($('#ra-go'),{busy:'Creating…'},()=>SS.auth.signUp(email,pw)):await SS.withBusy($('#ra-go'),{busy:'Signing in…'},()=>SS.auth.signIn(email,pw));
  if(authMode==='up'&&!(d&&d.session)){authMode='in';SS.toast('Check your email to confirm your address, then sign in.',{ms:7000});SS.render();return}
  await SS.load();SS.render();
};
FM.rprofile=async()=>{
  const name=$('#rp-name').value.trim(), idv=$('#rp-id').value.trim(); let bad=null;
  if(name.length<2){$('#e-rp-name').textContent='Enter your first name.';bad=$('#rp-name')}
  if(idv.length<3){$('#e-rp-id').textContent='Enter your admission ID so we can verify you.';bad=bad||$('#rp-id')}
  if(bad){bad.focus();return}
  const doc={name:name.split(' ')[0],role:$('#rp-role').value,school:$('#rp-school').value,cls:$('#rp-cls').value,idType:'admission ID',idValue:idv,upi:$('#rp-upi').value.trim(),created:Date.now()};
  await SS.withBusy($('#rp-go'),{busy:'Saving…',done:'Saved'},()=>SS.write('accounts',SS.uid(),doc));
  await SS.refreshMe(); SS.setSchool(doc.school);
  const v=me()&&me().verified;
  SS.toast(v==='verified'?`Welcome, ${doc.name}. You're verified.`:`Welcome, ${doc.name}. We'll verify your admission ID shortly.`);
  const to=retHash&&retHash!=='signin'?retHash:(v==='verified'?'sell':'me');retHash=null;
  if(SS.curHash()===to)SS.render();else SS.go(to);
};
FM.pform=async()=>{
  const u=me(), name=$('#pf-name').value.trim();
  if(name.length<2){$('#pf-name').setAttribute('aria-invalid','true');$('#e-pf-name').textContent='Enter your first name.';$('#pf-name').focus();return}
  const idv=$('#pf-id').value.trim(), changed=idv!==u.idValue, sch=$('#pf-school').value;
  const upd={name:name.split(' ')[0],school:sch,cls:$('#pf-cls').value,idValue:idv,idType:idv.includes('@')?'school email':'admission ID',upi:$('#pf-upi').value.trim()};
  if(changed||sch!==u.school) upd.verified=SS.autoVerify(sch,idv)?'verified':'pending';
  await SS.withBusy($('#pf-go'),{busy:'Saving…',done:'Saved'},()=>SS.patch('accounts',u.id,upd));
  SS.setSchool(sch);SS.render();SS.toast('Account saved.');
};
FM.wform=async()=>{
  if(needAccount())return;
  const title=$('#w-title').value.trim();
  if(title.length<3){$('#w-title').setAttribute('aria-invalid','true');$('#e-w-title').textContent='Say what you are looking for.';$('#w-title').focus();return}
  await SS.withBusy($('#w-go'),{busy:'Posting…',done:'Posted'},()=>SS.write('wanted','w'+rid(),{title,cls:$('#w-cls').value,note:$('#w-note').value.trim(),school:me().school,userId:me().id,userName:me().name,created:Date.now(),found:false}));
  $('#w-title').value='';$('#w-note').value='';SS.toast('Posted. Sellers at your school can see it.');
};
function bookCheck(v,m){
  if(!['book','guide'].includes(v.cat)) return [];
  const bl=((SS.settings().booklists[m.school]||{})[v.cls]||[]).filter(Boolean);
  if(!bl.length) return [];
  const n=SS.norm(v.title);
  return bl.some(t=>{const x=SS.norm(t);return x&&(n.includes(x)||x.includes(n))})?[]:[`This title isn't on the ${v.cls} booklist for ${m.school}`];
}
FM.sellform=async()=>{
  const m=me(); if(!SS.verifiedMe()){SS.toast('Your account needs to be verified before you can list.',{err:true});return}
  const v=formVals(); let bad=null;
  if(v.title.length<4){$('#f-title').setAttribute('aria-invalid','true');$('#e-title').textContent='Add a title so buyers can find it.';bad=bad||$('#f-title')}
  if(!(v.retail>=20&&v.retail<=10000)){$('#f-retail').setAttribute('aria-invalid','true');$('#e-retail').textContent='Enter the shop price between ₹20 and ₹10,000.';bad=bad||$('#f-retail')}
  if(draft.photos.some(p=>!p)){$('#e-photos').textContent='Add all three photos. Buyers rely on them.';bad=bad||$('#photos label')}
  let upi=m.upi; if(!upi){upi=($('#f-upi')?.value||'').trim();if(!/^[\w.\-]{2,}@[\w]{2,}$/.test(upi)){$('#f-upi').setAttribute('aria-invalid','true');$('#e-upi').textContent='Enter a UPI ID like name@bank so we can pay you.';bad=bad||$('#f-upi')}}
  if(bad){bad.focus();return}
  const id='u'+rid(), reasons=bookCheck(v,m);
  const doc={title:v.title,cat:v.cat,subj:v.title.split(/[ ,]/)[0],hue:HUES[v.cat],cls:v.cls,cond:draft.cond,retail:v.retail,disc:v.disc,price:v.price,note:v.note||'',photos:draft.photos.slice(),sellerId:m.id,sellerName:m.name,sellerCls:m.cls,school:m.school,status:reasons.length?'review':'live',reviewReasons:reasons,featured:draft.featured?'requested':'',created:Date.now()};
  await SS.withBusy($('#list-go'),{busy:'Listing…',done:'Listed'},async()=>{await sleep(400);if(SS.remote)doc.photos=await Promise.all(doc.photos.map(SS.uploadPhoto));if(!m.upi)await SS.patch('accounts',m.id,{upi});await SS.write('listings',id,doc)});
  draft={cat:'book',cond:'hl',disc:null,photos:[null,null,null],title:'',cls:null,note:'',retail:'',featured:false,upi:''}; SS.render();
  document.querySelector('[data-row="'+id+'"]')?.classList.add('new-in');
  SS.toast(reasons.length?'Listed, but it needs a quick check by the SwapShelf team before it goes live.':`Listed. Buyers at ${m.school} can see it now.`,{action:{label:'View',fn:()=>SS.go('item-'+id)}});
};
FM.survey=async()=>{
  let bad=null; const g=n=>(document.querySelector(`input[name="${n}"]:checked`)||{}).value;
  const spend=$('#sv-spend').value;
  if(spend===''||+spend<0){$('#sv-spend').setAttribute('aria-invalid','true');$('#e-sv-spend').textContent='Enter an amount, even a rough one.';bad=$('#sv-spend')}
  if(!g('sv-buy')){$('#e-sv-buy').textContent='Choose yes or no.';bad=bad||$('input[name="sv-buy"]')}
  if(!g('sv-sell')){$('#e-sv-sell').textContent='Choose yes or no.';bad=bad||$('input[name="sv-sell"]')}
  if(bad){bad.focus();return}
  await SS.withBusy($('#sv-go'),{busy:'Sending…',done:'Sent'},()=>SS.write('surveys','v'+rid(),{role:$('#sv-role').value,grade:$('#sv-grade').value,spend:+spend,buy:g('sv-buy'),sell:g('sv-sell'),want:$('#sv-want').value,maxBundle:+($('#sv-max').value||0),concern:$('#sv-concern').value.trim(),school:school(),at:Date.now()}));
  surveyDone=true;SS.render();
};
})();
