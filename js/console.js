/* SwapShelf team console: verification, review queue, pickups, payouts, disputes, setup, financial model, survey results. */
(function(){
'use strict';
const SS=window.SS, {$,$$,esc,inr,rid,ago,fdate,sleep,D,TIERS,CATS,RATES,STATUS,STARTER}=SS;
const A=SS.acts, FM=SS.forms;
const TABS=[['overview','Overview'],['people','People'],['review','Review'],['pickups','Pickups'],['payouts','Payouts'],['disputes','Disputes'],['survey','Survey'],['model','Model'],['setup','Setup']];
const real=()=>SS.listings().filter(x=>!x.sample);
const tab=()=>SS.R.tab||'overview';
const cp=(k,id)=>SS.openIs(k,id)?({handover:pHandover,reject:pReject,dispute:pDispute,reset:pReset})[k]():'';
const tbl=(head,rows,empty)=>rows.length?`<div class="tw"><table class="data"><thead><tr>${head.map(h=>`<th${h.startsWith('>')?' class="r"':''}>${esc(h.replace(/^>/,''))}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`:`<p class="muted empty-line">${empty}</p>`;
const savedModel=()=>SS.settings().model;

/* ---------- numbers ---------- */
function stats(){
  const L=real(), done=L.filter(x=>['handed','paid'].includes(x.status));
  const orders=new Set(done.map(SS.orderKey)).size;
  const gmv=done.reduce((a,x)=>a+SS.effPrice(x),0);
  const commission=done.reduce((a,x)=>a+SS.commission(x),0);
  const handling=done.reduce((a,x)=>a+(x.feeShare||0),0);
  const featured=L.filter(x=>x.featured==='on'&&!x.featuredFree).length*RATES.featured;
  const revenue=commission+handling+featured;
  const pend=done.filter(x=>x.status==='handed'&&!(x.dispute&&x.dispute.status==='open')).reduce((a,x)=>a+SS.payout(x),0);
  const paid=L.filter(x=>x.status==='paid').reduce((a,x)=>a+SS.payout(x),0);
  const by=s=>L.filter(x=>x.status===s).length;
  return {orders,gmv,commission,handling,featured,revenue,pend,paid,by,L};
}
function modelCalc(m=savedModel()){
  const unit=m.aov*RATES.commission+m.handling, margin=unit-m.varCost;
  const be=margin>0?Math.ceil(m.fixed/margin):null;
  const sc=m.orders.map(n=>{const rev=n*unit,exp=m.fixed+n*m.varCost;return {n,gmv:n*m.aov,rev,exp,profit:rev-exp,margin:rev?((rev-exp)/rev*100):0}});
  return {unit,margin,be,sc};
}
function attention(){
  const pplPending=[...D.accounts.values()].filter(a=>a.verified==='pending').length;
  const rev=real().filter(x=>x.status==='review').length+real().filter(x=>x.featured==='requested').length;
  const pick=real().filter(x=>x.status==='confirmed'&&x.sellerId!==undefined).length;
  const eligible=real().filter(x=>x.status==='handed'&&Date.now()>=SS.inspectUntil(x)&&!(x.dispute&&x.dispute.status==='open')).length;
  const disp=real().filter(x=>x.dispute&&x.dispute.status==='open').length;
  return {pplPending,rev,pick,eligible,disp};
}

/* ---------- gate ---------- */
function gate(){
  if(SS.remote){
    if(!SS.session) return `<section style="padding-block:40px"><div class="empty"><h1 style="font-size:30px">Team console</h1><p class="muted">Sign in with your team account first.</p><a class="btn" href="#signin">Sign in</a></div></section>`;
    return `<section style="padding-block:40px"><form class="panel" id="claim" novalidate style="max-width:420px"><h1 style="font-size:30px">Team console</h1><p class="muted">This account isn't a team admin yet. Enter the team admin code to unlock the console.</p><label class="f">Admin code<input id="cl-code" type="password" autocomplete="off"><span class="err" id="e-cl-code"></span></label><button class="btn" type="submit" id="cl-go">Unlock console</button></form></section>`;
  }
  const has=!!SS.settings().pinHash;
  return `<section style="padding-block:40px"><form class="panel" id="pin" novalidate style="max-width:420px"><h1 style="font-size:30px">Team console</h1>
   <p class="muted">${has?'Enter the team PIN to manage verification, pickups and payouts.':'Set a team PIN. You will use it to open this console on this device.'}</p>
   <label class="f">${has?'PIN':'Choose a PIN (4 or more characters)'}<input id="pin-in" type="password" autocomplete="off" inputmode="numeric"><span class="err" id="e-pin-in"></span></label>
   ${has?'':`<label class="f">Repeat the PIN<input id="pin-in2" type="password" autocomplete="off" inputmode="numeric"></label>`}
   <button class="btn" type="submit" id="pin-go">${has?'Open console':'Set PIN and open'}</button>
   <p class="muted small">This PIN only keeps casual visitors out. Everything is stored in this browser, so a real launch needs server-side sign-in.</p></form></section>`;
}
FM.pin=async()=>{
  const s=SS.settings(), v=$('#pin-in').value, err=$('#e-pin-in');
  if(s.pinHash){ if(SS.hashPin(v)!==s.pinHash){err.textContent='That PIN is not right.';$('#pin-in').focus();return} }
  else { if(v.length<4){err.textContent='Use at least 4 characters.';$('#pin-in').focus();return} if(v!==$('#pin-in2').value){err.textContent='The two PINs do not match.';return} s.pinHash=SS.hashPin(v);SS.persist() }
  SS.setAdmin(true); SS.render(); SS.toast('Console unlocked.');
};
FM.claim=async()=>{
  const v=$('#cl-code').value.trim(); if(!v){$('#e-cl-code').textContent='Enter the admin code.';return}
  const ok=await SS.withBusy($('#cl-go'),{busy:'Checking…'},()=>SS.claimAdmin(v));
  if(!ok){$('#e-cl-code').textContent='That code is not right, or it has been used up.';return}
  SS.render();SS.toast('Console unlocked.');
};
A['a-lock']=()=>{if(SS.remote){SS.go('browse');return}SS.setAdmin(false);SS.go('browse');SS.toast('Console locked.')};
A['a-make-admin']=async t=>{await SS.grantAdmin(t.dataset.id);SS.toast('Made an admin. They can open the console with their account.')};

/* ---------- overview ---------- */
function overview(){
  const s=stats(), a=attention(), m=modelCalc();
  const todo=[[a.pplPending,'accounts waiting for verification','people'],[a.rev,'listings or featured requests to review','review'],[a.pick,'confirmed pickups to run','pickups'],[a.eligible,'payouts ready to release','payouts'],[a.disp,'open disputes','disputes']].filter(x=>x[0]);
  const pct=m.be?Math.min(100,Math.round(s.orders/m.be*100)):0;
  return `<h2 class="sub-h" style="margin-top:0">Needs attention</h2>
  ${todo.length?`<ul class="todo">${todo.map(([n,l,t])=>`<li><a href="#admin-${t}"><b>${n}</b> ${l}</a></li>`).join('')}</ul>`:`<p class="muted">Nothing is waiting on the team.</p>`}
  <h2 class="sub-h">Business so far</h2>
  ${tbl(['Measure','>Actual','Plan'],[
    ['Orders (transactions)',s.orders,`${m.be||'n/a'} to break even`],['Gross sales (GMV)',inr(s.gmv),`${inr(modelCalc().sc[1].gmv)} at the realistic case`],
    ['Commission earned (15%)',inr(s.commission),''],['Bundle handling fees',inr(s.handling),''],['Featured boosts',inr(s.featured),''],
    ['Platform revenue',inr(s.revenue),`${inr(modelCalc().sc[1].rev)} at the realistic case`],['Held for seller payouts',inr(s.pend),'Released after the 48-hour check'],['Paid out to sellers',inr(s.paid),'']
  ].map(r=>`<tr><td>${r[0]}</td><td class="r">${r[1]}</td><td class="muted">${r[2]}</td></tr>`),'')}
  <p class="muted small">Sample stock is left out of these numbers.</p>
  <div class="bar-track" role="img" aria-label="Orders so far against the break-even point"><div class="bar-fill" style="width:${pct}%"></div></div>
  <p class="muted small">${s.orders} of ${m.be||'?'} orders to cover the ${inr(savedModel().fixed)} launch costs (${pct}%).</p>
  <h2 class="sub-h">Pipeline</h2>
  ${tbl(['Stage','>Items'],['live','review','requested','confirmed','handed','paid','refunded'].map(k=>`<tr><td>${STATUS[k]}</td><td class="r">${s.by(k)}</td></tr>`),'')}`;
}

/* ---------- people ---------- */
function people(){
  const P=[...D.accounts.values()].sort((a,b)=>(a.verified==='pending'?0:1)-(b.verified==='pending'?0:1)||b.created-a.created);
  return tbl(['Name','Role','School and grade','School email or ID','UPI','Status',''],P.map(a=>`<tr><td>${esc(a.name)}</td><td>${esc(a.role)}</td><td>${esc(a.school)}, ${esc(a.cls)}</td><td>${esc(a.idValue)}</td><td>${esc(a.upi||'None')}</td><td>${esc(a.verified)}</td><td class="r nowrap">${a.verified!=='verified'?`<button class="btn sm" data-act="a-verify" data-id="${a.id}">Verify</button>`:''}${a.verified==='pending'?` <button class="btn danger sm" data-act="a-unverify" data-id="${a.id}">Reject</button>`:''}${SS.remote&&a.verified==='verified'?` <button class="btn ghost sm" data-act="a-make-admin" data-id="${a.id}">Make admin</button>`:''}</td></tr>`),'Nobody has signed up yet.');
}
A['a-verify']=async t=>{await SS.patch('accounts',t.dataset.id,{verified:'verified'});SS.toast('Verified.')};
A['a-unverify']=async t=>{await SS.patch('accounts',t.dataset.id,{verified:'rejected'});SS.toast('Marked as not verified.')};

/* ---------- review queue ---------- */
const pReject=()=>`<div class="inline"><label class="f">Reason the seller will see<input id="ip-reason" data-field="reason" type="text" maxlength="140" value="${esc(SS.OPEN.reason)}"></label><div class="acts"><button class="btn ghost" data-act="ip-close">Cancel</button><button class="btn danger" data-act="a-reject-do">Reject listing</button></div></div>`;
function review(){
  const q=real().filter(x=>x.status==='review'), f=real().filter(x=>x.featured==='requested');
  return `<h2 class="sub-h" style="margin-top:0">Listings to review</h2>
  ${tbl(['Listing','Seller','Why it is here',''],q.map(x=>`<tr><td><a href="#item-${x.id}">${esc(x.title)}</a><br><span class="muted small">${esc(x.cls)} · ${TIERS[x.cond].label} · ${inr(x.price)}</span></td><td>${esc(x.sellerName)}, ${esc(x.sellerCls)}</td><td>${esc((x.reviewReasons||[]).join('. '))}</td><td class="r nowrap"><button class="btn sm" data-act="a-approve" data-id="${x.id}">Approve</button> <button class="btn danger sm" data-act="a-reject" data-id="${x.id}">Reject</button>${cp('reject',x.id)}</td></tr>`),'No listings are waiting for review.')}
  <h2 class="sub-h">Featured boost requests</h2>
  ${tbl(['Listing','Seller','',''],f.map(x=>`<tr><td><a href="#item-${x.id}">${esc(x.title)}</a></td><td>${esc(x.sellerName)}</td><td class="muted">${inr(RATES.featured)}</td><td class="r nowrap"><button class="btn sm" data-act="a-feat" data-id="${x.id}">Collected ${inr(RATES.featured)}</button> <button class="btn ghost sm" data-act="a-feat-free" data-id="${x.id}">Grant free</button></td></tr>`),'No featured requests.')}`;
}
A['a-approve']=async t=>{await SS.patch('listings',t.dataset.id,{status:'live',reviewReasons:[]});SS.toast('Approved. The listing is live.')};
A['a-reject']=t=>SS.openPanel({kind:'reject',id:t.dataset.id,reason:'This title is not on the school booklist for that grade.'});
A['a-reject-do']=async t=>{const c=SS.OPEN;await SS.patch('listings',c.id,{status:'rejected',rejectReason:c.reason.trim()||'Not approved.'});SS.OPEN=null;SS.paint();SS.toast('Listing rejected.')};
A['a-feat']=async t=>{await SS.patch('listings',t.dataset.id,{featured:'on',featuredFree:false});SS.toast('Featured. It now sits at the top of the shelf.')};
A['a-feat-free']=async t=>{await SS.patch('listings',t.dataset.id,{featured:'on',featuredFree:true});SS.toast('Featured for free (early-bird).')};

/* ---------- pickups ---------- */
const pHandover=()=>{const o=SS.OPEN,it=D.listings.get(o.id);return `<div class="inline"><label class="check"><input type="checkbox" data-field="ok"${o.ok?' checked':''}><span>The item matches its listing and tier</span></label><label class="check"><input type="checkbox" data-field="paid"${o.paid?' checked':''}><span>${inr(SS.effPrice(it))} collected from ${esc(it.buyerName)}</span></label><div class="acts"><button class="btn ghost" data-act="ip-close">Cancel</button><button class="btn" data-act="a-hand-do"${o.ok&&o.paid?'':' disabled'}>Complete handover</button></div></div>`};
function pickups(){
  const C=real().filter(x=>x.status==='confirmed').sort((a,b)=>SS.PICKUP.indexOf(a.slot)-SS.PICKUP.indexOf(b.slot));
  return tbl(['Day','Item','Seller','Buyer','>To collect',''],C.map(x=>`<tr><td>${esc(x.slot)}</td><td><a href="#item-${x.id}">${esc(x.title)}</a><br><span class="muted small">${TIERS[x.cond].label}</span></td><td>${esc(x.sellerName)}</td><td>${esc(x.buyerName)}</td><td class="r">${inr(SS.effPrice(x))}</td><td class="r"><button class="btn sm" data-act="a-hand" data-id="${x.id}">Hand over</button>${cp('handover',x.id)}</td></tr>`),'No confirmed pickups yet.');
}
A['a-hand']=t=>SS.openPanel({kind:'handover',id:t.dataset.id,ok:false,paid:false});
A['a-hand-do']=async t=>{const c=SS.OPEN;await SS.patch('listings',c.id,{status:'handed',handedAt:Date.now(),collected:SS.effPrice(D.listings.get(c.id))});SS.OPEN=null;SS.paint();SS.toast('Handed over. The 48-hour check has started.')};

/* ---------- payouts ---------- */
function payouts(){
  const H=real().filter(x=>x.status==='handed'&&x.sellerId!==STARTER&&!(x.dispute&&x.dispute.status==='open')).sort((a,b)=>a.sellerName.localeCompare(b.sellerName)||a.handedAt-b.handedAt);
  const P=real().filter(x=>x.status==='paid').sort((a,b)=>b.paidAt-a.paidAt).slice(0,15);
  return `<h2 class="sub-h" style="margin-top:0">Waiting for the 48-hour check</h2>
  ${tbl(['Seller and UPI','Item','Window ends','>Payout',''],H.map(x=>{const s=D.accounts.get(x.sellerId),ok=Date.now()>=SS.inspectUntil(x);return `<tr><td>${esc(x.sellerName)}<br><span class="muted small">${esc((s&&s.upi)||'No UPI on file')}</span></td><td><a href="#item-${x.id}">${esc(x.title)}</a></td><td>${fdate(SS.inspectUntil(x))}${ok?' <span class="muted small">(closed)</span>':''}</td><td class="r">${inr(SS.payout(x))}</td><td class="r nowrap"><button class="btn${ok?'':' ghost'} sm" data-act="a-pay" data-id="${x.id}" data-early="${ok?'':'1'}">${ok?'Release payout':'Release early'}</button></td></tr>`}),'No payouts are waiting.')}
  <h2 class="sub-h">Recently paid out</h2>
  ${tbl(['Seller','Item','Paid','>Amount'],P.map(x=>`<tr><td>${esc(x.sellerName)}</td><td>${esc(x.title)}</td><td>${fdate(x.paidAt)}</td><td class="r">${inr(SS.payout(x))}</td></tr>`),'Nothing paid out yet.')}`;
}
A['a-pay']=async t=>{
  const it=D.listings.get(t.dataset.id), s=D.accounts.get(it.sellerId);
  if(!s||!s.upi) throw new Error('This seller has no UPI ID on file. Ask them to add one on their account.');
  await SS.patch('listings',it.id,{status:'paid',paidAt:Date.now()});
  SS.toast(`Marked as paid: ${inr(SS.payout(it))} to ${s.upi}. Send the UPI transfer now.`,{ms:7000});
};

/* ---------- disputes ---------- */
const pDispute=()=>{const o=SS.OPEN,it=D.listings.get(o.id);return `<div class="inline"><label class="f">Outcome<select id="ip-out" data-field="out"><option value="refund"${o.out==='refund'?' selected':''}>Refund the buyer in full</option><option value="adjust"${o.out==='adjust'?' selected':''}>Adjust the price</option><option value="reject"${o.out==='reject'?' selected':''}>Reject the claim</option></select></label>${o.out==='adjust'?`<label class="f">Refund to the buyer (₹)<input id="ip-amt" data-field="amt" type="number" min="1" max="${SS.effPrice(it)}" value="${esc(o.amt)}"></label>`:''}<div class="acts"><button class="btn ghost" data-act="ip-close">Cancel</button><button class="btn" data-act="a-disp-do">Apply outcome</button></div></div>`};
function disputes(){
  const O=real().filter(x=>x.dispute&&x.dispute.status==='open'), R=real().filter(x=>x.dispute&&x.dispute.status==='resolved').slice(0,15);
  return `<h2 class="sub-h" style="margin-top:0">Open</h2>
  ${tbl(['Item','Buyer','Seller','Reported','Reason',''],O.map(x=>`<tr><td><a href="#item-${x.id}">${esc(x.title)}</a><br><span class="muted small">${TIERS[x.cond].label} · ${inr(SS.effPrice(x))}</span></td><td>${esc(x.buyerName)}</td><td>${esc(x.sellerName)}</td><td>${fdate(x.dispute.at)}</td><td>${esc(x.dispute.reason)}${x.dispute.text?'<br><span class="muted small">'+esc(x.dispute.text)+'</span>':''}</td><td class="r"><button class="btn sm" data-act="a-disp" data-id="${x.id}">Resolve</button>${cp('dispute',x.id)}</td></tr>`),'No open disputes.')}
  <h2 class="sub-h">Resolved</h2>
  ${tbl(['Item','Buyer','Outcome'],R.map(x=>`<tr><td>${esc(x.title)}</td><td>${esc(x.buyerName)}</td><td>${esc(x.dispute.outcome||'')}</td></tr>`),'Nothing resolved yet.')}`;
}
A['a-disp']=t=>SS.openPanel({kind:'dispute',id:t.dataset.id,out:'refund',amt:''});
A['a-disp-do']=async()=>{
  const c=SS.OPEN,it=D.listings.get(c.id); let f;
  if(c.out==='refund') f={status:'refunded',dispute:{...it.dispute,status:'resolved',outcome:'Refunded in full.'}};
  else if(c.out==='adjust'){const n=Math.round(+c.amt);if(!(n>0&&n<=SS.effPrice(it)))throw new Error('Enter a refund between ₹1 and the item price.');f={adjust:(it.adjust||0)+n,dispute:{...it.dispute,status:'resolved',outcome:`Price adjusted by ${inr(n)}.`}}}
  else f={dispute:{...it.dispute,status:'resolved',outcome:'Claim not upheld. The seller will be paid.'}};
  await SS.patch('listings',c.id,f);SS.OPEN=null;SS.paint();SS.toast('Outcome applied.');
};

/* ---------- survey results ---------- */
function surveyData(){
  const S=[...D.surveys.values()].sort((a,b)=>b.at-a.at), n=S.length;
  const avg=k=>{const v=S.map(x=>x[k]).filter(x=>x>0);return v.length?Math.round(v.reduce((a,b)=>a+b,0)/v.length):0};
  const pc=k=>n?Math.round(S.filter(x=>x[k]==='Yes').length/n*100):0;
  return {S,n,spend:avg('spend'),buy:pc('buy'),sell:pc('sell'),max:avg('maxBundle')};
}
function survey(){
  const d=surveyData(), ok=(v,t)=>v>t?'Above target':'Below target';
  return `<p class="muted" style="margin-bottom:14px">Share <a href="#survey">the survey page</a> with students and parents. The deck needs 30–50 responses before 13 Dec.</p>
  ${tbl(['Measure','>Result','Target'],[
    ['Responses',d.n,'30–50 before 13 Dec'],['Average yearly spend on books and gear',d.n?inr(d.spend):'None yet','Estimate ₹4,000–₹8,000'],
    ['Would buy used at about 50% off',d.n?d.buy+'%':'None yet','Above 65% ('+(d.n?ok(d.buy,65):'no data')+')'],['Would sell old books and gear',d.n?d.sell+'%':'None yet','Above 60% ('+(d.n?ok(d.sell,60):'no data')+')'],
    ['Average max price for a full-grade bundle',d.max?inr(d.max):'None yet','₹1,800–₹2,200']
  ].map(r=>`<tr><td>${r[0]}</td><td class="r">${r[1]}</td><td class="muted">${r[2]}</td></tr>`),'')}
  ${d.n<30?`<p class="notice" style="margin-top:14px">Only ${d.n} ${d.n===1?'response':'responses'} so far. Quote the real number in the deck until you reach 30.</p>`:''}
  <div class="cta"><button class="btn ghost sm" data-act="a-csv">Download responses (CSV)</button></div>
  <h2 class="sub-h">Responses</h2>
  ${tbl(['Who','Grade','>Spend','Buy used','Sell','Most wanted','>Max bundle','Concern'],d.S.map(x=>`<tr><td>${esc(x.role)}</td><td>${esc(x.grade)}</td><td class="r">${inr(x.spend)}</td><td>${x.buy}</td><td>${x.sell}</td><td>${esc(x.want)}</td><td class="r">${x.maxBundle?inr(x.maxBundle):''}</td><td>${esc(x.concern||'')}</td></tr>`),'No responses yet.')}`;
}
function download(name,text,type){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
A['a-csv']=()=>{
  const q=v=>'"'+String(v??'').replace(/"/g,'""')+'"', rows=[['Role','Grade','Annual spend','Buy used','Sell','Most wanted','Max bundle price','Concern','Date']];
  surveyData().S.forEach(x=>rows.push([x.role,x.grade,x.spend,x.buy,x.sell,x.want,x.maxBundle,x.concern,new Date(x.at).toISOString()]));
  download('swapshelf-survey.csv',rows.map(r=>r.map(q).join(',')).join('\n'),'text/csv');
};

/* ---------- model ---------- */
const MF=[['fixed','Fixed launch costs (₹)'],['varCost','Variable cost per order (₹)'],['aov','Average order value (₹)'],['handling','Handling fee per order, blended (₹)']];
function model(){
  const m=savedModel(), c=modelCalc();
  return `<p class="muted" style="margin-bottom:14px">Plan from the Unit Economics sheet. Change an assumption and the three scenarios update. Commission is ${Math.round(RATES.commission*100)}%.</p>
  <div class="panel" style="margin-bottom:18px"><div class="row3">${MF.map(([k,l])=>`<label class="f">${l}<input type="number" data-model="${k}" value="${m[k]}" min="0"></label>`).join('')}</div>
   <div class="row3">${[0,1,2].map(i=>`<label class="f">${['Conservative','Realistic','Optimistic'][i]} orders<input type="number" data-model="o${i}" value="${m.orders[i]}" min="0"></label>`).join('')}</div></div>
  <div id="mcalc">${modelTable(c)}</div>`;
}
function modelTable(c){
  const s=stats(), m=savedModel();
  const row=(l,f)=>`<tr><td>${l}</td>${c.sc.map(x=>`<td class="r">${f(x)}</td>`).join('')}<td class="r">${l==='Orders'?s.orders:l==='Gross sales (GMV)'?inr(s.gmv):l==='Platform revenue'?inr(s.revenue):''}</td></tr>`;
  return tbl(['','>Conservative','>Realistic','>Optimistic','>Actual so far'],[
    row('Orders',x=>x.n),row('Gross sales (GMV)',x=>inr(x.gmv)),row('Platform revenue',x=>inr(x.rev)),row('Operating costs',x=>inr(x.exp)),row('Net profit',x=>inr(x.profit)),row('Profit margin',x=>Math.round(x.margin)+'%')],'')
   +`<p class="muted small" style="margin-top:10px">Revenue per order is ${inr(c.unit)} (${Math.round(RATES.commission*100)}% of ${inr(m.aov)} plus ${inr(m.handling)} handling). Break-even is ${c.be||'n/a'} orders: ${inr(m.fixed)} ÷ (${inr(c.unit)} − ${inr(m.varCost)}).</p>`;
}
SS.inputs.push(e=>{
  const k=e.target.dataset&&e.target.dataset.model; if(!k)return;
  const m=savedModel(), v=Math.max(0,+e.target.value||0);
  if(k[0]==='o'&&k.length===2) m.orders[+k[1]]=v; else m[k]=v;
  SS.saveSettings(); const c=modelCalc(), el=$('#mcalc'); if(el) el.innerHTML=modelTable(c);
});

/* ---------- setup ---------- */
const pReset=()=>`<div class="inline"><label class="f">Type RESET to erase everything on this device<input id="ip-rs" data-field="text" type="text" autocomplete="off"></label><div class="acts"><button class="btn ghost" data-act="ip-close">Cancel</button><button class="btn danger" data-act="a-reset-do"${SS.OPEN.text==='RESET'?'':' disabled'}>Erase all data</button></div></div>`;
let blSel={school:null,grade:'Grade 9'};
function setup(){
  const S=SS.settings(), sch=blSel.school&&S.schools.includes(blSel.school)?blSel.school:S.schools[0];
  const bl=((S.booklists[sch]||{})[blSel.grade]||[]).join('\n');
  const hasSample=SS.listings().some(x=>x.sample);
  return `<h2 class="sub-h" style="margin-top:0">Schools</h2>
  ${tbl(['School','Auto-verify emails ending in',''],S.schools.map(s=>`<tr><td>${esc(s)}</td><td><input type="text" class="cell" data-domain="${esc(s)}" value="${esc(S.domains[s]||'')}" placeholder="e.g. school.edu" aria-label="Email domain for ${esc(s)}"></td><td class="r">${S.schools.length>1?`<button class="btn danger sm" data-act="a-school-del" data-school="${esc(s)}">Remove</button>`:''}</td></tr>`),'')}
  <form class="inline-form" id="schoolform" novalidate><label class="f" style="flex:1">Add a school<input id="sc-name" type="text" placeholder="School name"></label><button class="btn" type="submit">Add school</button></form>
  <h2 class="sub-h">Listing limits</h2>
  <p class="muted small" style="margin-bottom:10px">Stops spam and keeps the shelf tidy. Enforced by the database, so it holds even if someone bypasses the site.</p>
  <div class="row2"><label class="f">Wait between listings (seconds)<input type="number" min="0" max="3600" data-limit="cool" value="${SS.limits().cool}"></label><label class="f">Most listings per person per day<input type="number" min="1" max="500" data-limit="day" value="${SS.limits().perDay}"></label></div>
  <h2 class="sub-h">Official booklists</h2>
  <p class="muted small" style="margin-bottom:10px">One title per line. Books and guides that don't match the list for their school and grade go to the review queue. Leave a grade empty to skip the check.</p>
  <div class="row2"><label class="f">School<select id="bl-school" style="width:100%">${S.schools.map(s=>`<option${s===sch?' selected':''}>${esc(s)}</option>`).join('')}</select></label><label class="f">Grade<select id="bl-grade" style="width:100%">${SS.GRADES.map(g=>`<option${g===blSel.grade?' selected':''}>${g}</option>`).join('')}</select></label></div>
  <label class="f" style="margin-top:12px">Titles<textarea id="bl-text" rows="6" placeholder="Concise Physics, Part 1">${esc(bl)}</textarea></label>
  <div class="cta"><button class="btn" data-act="a-bl-save">Save booklist</button></div>
  <h2 class="sub-h">Stock${SS.remote?'':' and data'}</h2>
  <div class="cta" style="margin-top:0">${hasSample?`<button class="btn ghost" data-act="a-sample-off">Remove sample stock</button>`:`<button class="btn ghost" data-act="a-sample-on">Load sample stock</button>`}${SS.remote?'':`<button class="btn ghost" data-act="a-export">Download backup</button><label class="btn ghost" style="cursor:pointer">Restore backup<input type="file" accept="application/json" class="sr" id="restore"></label>`}</div>
  ${SS.remote?'<p class="muted small" style="margin-top:8px">Data is stored in your Supabase project. Back it up from the Supabase dashboard.</p>':`<p class="muted small" style="margin-top:8px">Everything lives in this browser. Download a backup before clearing browser data or switching devices.</p>
  <h2 class="sub-h">Console PIN</h2>
  <form class="inline-form" id="pinchange" novalidate><label class="f" style="flex:1">New PIN<input id="np" type="password" autocomplete="off" inputmode="numeric"></label><button class="btn ghost" type="submit">Change PIN</button></form>
  <h2 class="sub-h">Danger zone</h2>
  <button class="btn danger" data-act="a-reset">Erase all data on this device</button>${cp('reset','all')}`}`;
}
A['a-school-del']=async t=>{const S=SS.settings(),s=t.dataset.school;S.schools=S.schools.filter(x=>x!==s);delete S.domains[s];SS.saveSettings();SS.toast('School removed. Its listings stay in the data.');SS.paint()};
A['a-bl-save']=t=>{const S=SS.settings(),sch=$('#bl-school').value,g=$('#bl-grade').value;(S.booklists[sch]=S.booklists[sch]||{})[g]=$('#bl-text').value.split('\n').map(x=>x.trim()).filter(Boolean);SS.saveSettings();SS.toast(`Booklist saved for ${g}.`)};
A['a-sample-on']=async()=>{for(const x of SS.sampleStock()){if(!D.listings.has(x.id))await SS.write('listings',x.id,x)}SS.toast('Sample stock loaded.');SS.paint()};
A['a-sample-off']=async()=>{for(const x of SS.listings().filter(x=>x.sample))await SS.erase('listings',x.id);SS.toast('Sample stock removed.');SS.paint()};
A['a-export']=()=>download('swapshelf-backup-'+new Date().toISOString().slice(0,10)+'.json',JSON.stringify(SS.DB),'application/json');
A['a-reset']=()=>SS.openPanel({kind:'reset',id:'all',text:''});
A['a-reset-do']=()=>{SS.resetData();location.hash='#browse';location.reload()};
SS.changes.push(async e=>{
  const t=e.target;
  if(t.dataset&&t.dataset.domain!==undefined){const S=SS.settings();S.domains[t.dataset.domain]=t.value.trim();SS.saveSettings();SS.toast('Saved.',{ms:1500})}
  if(t.dataset&&t.dataset.limit){const S=SS.settings(),v=Math.max(0,Math.round(+t.value||0));if(t.dataset.limit==='cool')S.listCooldownSec=v;else S.listMaxPerDay=Math.max(1,v);SS.saveSettings();SS.toast('Limit saved.',{ms:1500})}
  if(t.id==='bl-school'){blSel.school=t.value;SS.paint()}
  if(t.id==='bl-grade'){blSel.grade=t.value;blSel.school=$('#bl-school').value;SS.paint()}
  if(t.id==='restore'&&t.files[0]){
    try{const d=JSON.parse(await t.files[0].text());if(!d||d.v!==3||!d.data||!d.settings)throw 0;localStorage.setItem('swapshelf.v3',JSON.stringify(d));SS.toast('Backup restored. Reloading.');setTimeout(()=>location.reload(),600)}
    catch(err){SS.toast('That file is not a SwapShelf backup.',{err:true})}
  }
});
FM.schoolform=async()=>{const v=$('#sc-name').value.trim(),S=SS.settings();if(v.length<3){$('#sc-name').focus();return}if(S.schools.includes(v)){SS.toast('That school is already added.',{err:true});return}S.schools.push(v);SS.saveSettings();SS.toast('School added.');SS.paint()};
FM.pinchange=async()=>{const v=$('#np').value;if(v.length<4){SS.toast('Use at least 4 characters.',{err:true});return}SS.settings().pinHash=SS.hashPin(v);SS.persist();$('#np').value='';SS.toast('PIN changed.')};

/* ---------- view ---------- */
const BODY={overview,people,review,pickups,payouts,disputes,survey,model,setup};
SS.regions.admin=()=>{const b=$('#cbody');if(!b||!SS.isAdmin())return;
  const f=document.activeElement; if(f&&f.closest&&f.closest('#cbody')&&['INPUT','TEXTAREA','SELECT'].includes(f.tagName)&&!f.closest('.inline'))return;
  b.innerHTML=(BODY[tab()]||overview)();
  const a=attention(), n={people:a.pplPending,review:a.rev,pickups:a.pick,payouts:a.eligible,disputes:a.disp};
  $$('.ctabs a').forEach(l=>{const k=l.dataset.t,c=n[k];const old=l.querySelector('.nbadge');if(old)old.remove();if(c)l.insertAdjacentHTML('beforeend',`<span class="nbadge">${c}</span>`)});
};
SS.views.admin=()=>{
  if(!SS.isAdmin()) return gate();
  const a=attention(), n={people:a.pplPending,review:a.rev,pickups:a.pick,payouts:a.eligible,disputes:a.disp};
  return `<section style="padding-block:30px 0"><div class="sec-head"><h1>Team console</h1><button class="btn ghost sm" data-act="a-lock">Lock console</button></div>
  <nav class="ctabs" aria-label="Console sections">${TABS.map(([k,l])=>`<a href="#admin-${k}" data-t="${k}"${tab()===k?' aria-current="page"':''}>${l}${n[k]?`<span class="nbadge">${n[k]}</span>`:''}</a>`).join('')}</nav>
  <div id="cbody">${(BODY[tab()]||overview)()}</div></section>`;
};
})();
