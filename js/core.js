/* SwapShelf core: config, business rules, data layer, shared UI helpers.
   Everything hangs off window.SS so the view files stay small. */
(function(){
'use strict';
const SS=window.SS={views:{},regions:{},acts:{},forms:{},inputs:[],changes:[],R:{name:'browse'}};

/* ---------- helpers ---------- */
const $=(s,r=document)=>r.querySelector(s);
const $$=(s,r=document)=>Array.from(r.querySelectorAll(s));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const inr=n=>'₹'+Math.round(n).toLocaleString('en-IN');
const rid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const ago=t=>{const m=Math.max(1,Math.round((Date.now()-t)/60000));if(m<60)return m+' min ago';const h=Math.round(m/60);if(h<24)return h+' h ago';const d=Math.round(h/24);return d+(d===1?' day ago':' days ago')};
const fdate=t=>new Date(t).toLocaleString('en-IN',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'});
const store={get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}}};
Object.assign(SS,{$,$$,sleep,esc,inr,rid,ago,fdate,store});

/* ---------- business rules (from the Ironclad blueprint) ---------- */
SS.RATES={commission:0.15,bundleFee:40,featured:99,inspectHours:48,minPhotos:3};
SS.CATS={book:'Textbooks',guide:'Exam guides',note:'Notebooks',lab:'Lab coats',calc:'Calculators',stat:'Geometry and drawing'};
SS.HUES={book:215,guide:340,note:100,lab:190,calc:260,stat:35};
SS.TIERS={
  new:{label:'Like New',disc:[40,40],cats:['book','guide','note'],desc:'Pristine cover and spine, no pen or pencil marks, no torn or dog-eared pages, access codes intact.'},
  hl:{label:'Lightly Highlighted',disc:[50,50],cats:['book','guide','note'],desc:'Clean binding with minor, neat highlighter or faint pencil notes. Fully legible, no water damage.'},
  an:{label:'Exam Annotated',disc:[60,60],cats:['book','guide'],desc:'Intact binding with extensive margin notes, solved formula tips and past-year question tags.'},
  gear:{label:'Verified Gear',disc:[45,55],cats:['lab','calc','stat'],desc:'Fully working electronics, sanitised lab coats, complete geometry instruments.'}
};
SS.GRADES=['Grade 3','Grade 4','Grade 5','Grade 6','Grade 7','Grade 8','Grade 9','Grade 10','Grade 11','Grade 12'];
SS.PICKUP=['Mon, week 1','Tue, week 1','Wed, week 1','Thu, week 1','Fri, week 1'];
SS.STATUS={live:'Live',review:'In review',rejected:'Not approved',requested:'Request sent',confirmed:'Confirmed',handed:'In 48-hour check',paid:'Paid out',refunded:'Refunded'};
SS.ISSUES=['Not in the condition listed','Pages or parts missing','Wrong item or edition','Something else'];
SS.priceFor=(retail,d)=>Math.max(5,Math.round(retail*(1-d/100)/5)*5);
SS.effPrice=it=>Math.max(0,it.price-(it.adjust||0));
SS.commission=it=>Math.round(SS.effPrice(it)*SS.RATES.commission);
SS.payout=it=>Math.max(0,SS.effPrice(it)-SS.commission(it)-(it.feeShare||0));
SS.offPct=it=>Math.round((1-it.price/it.retail)*100);
SS.inspectUntil=it=>it.handedAt?it.handedAt+SS.RATES.inspectHours*3600e3:0;
SS.inWindow=it=>it.status==='handed'&&Date.now()<SS.inspectUntil(it);
SS.orderKey=it=>it.bundleId?(it.bundleId+'|'+it.buyerId+'|'+(it.reqAt||'')):it.id;
SS.STARTER='swapshelf';
const norm=s=>String(s||'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
SS.norm=norm;

/* ---------- state ---------- */
const KEY='swapshelf.v3', COLLS=['accounts','listings','wanted','surveys'];
const D=SS.D={}; COLLS.forEach(c=>D[c]=new Map());
const SCHOOL0='Chettinad Sarvalokaa International School';
function defaults(){return {v:3,uid:null,theme:null,school:SCHOOL0,wish:[],
  settings:{schools:[SCHOOL0],domains:{},booklists:{},pinHash:null,sampleOn:true,
    model:{fixed:3000,varCost:15,aov:1010,handling:10,orders:[40,100,200]}},
  data:{accounts:[],listings:null,wanted:[],surveys:[]}}}
let DB=store.get(KEY,null); if(!DB||DB.v!==3) DB=defaults();
SS.DB=DB;
function mk(i,title,cat,subj,grade,cond,retail,disc){
  const d=disc||SS.TIERS[cond].disc[0];
  return {id:'s'+i,title,cat,subj,hue:SS.HUES[cat],cls:grade,cond,retail,disc:d,price:SS.priceFor(retail,d),
    note:SS.TIERS[cond].desc,sellerId:SS.STARTER,sellerName:'SwapShelf',sellerCls:'',school:SCHOOL0,status:'live',sample:true,created:Date.now()-i*3600e3};
}
SS.sampleStock=()=>[
  mk(1,'Concise Physics, Part 1','book','PHYSICS','Grade 11','hl',520),
  mk(2,'Mathematics, R.D. Sharma','book','MATHS','Grade 10','new',790),
  mk(3,'Science Lab Manual','book','LAB','Grade 9','hl',340),
  mk(4,'Lab coat, size M, white cotton','lab','','Grade 9','gear',450,50),
  mk(5,'Casio fx-991EX scientific calculator','calc','','Grade 11','gear',1300,50),
  mk(6,'Camlin geometry box, complete','stat','GEOM','Grade 6','gear',220,50),
  mk(7,'Oxford English Grammar','book','ENGLISH','Grade 8','hl',395),
  mk(8,'Set of 6 Classmate notebooks, unused','note','RULED','Grade 8','new',360),
  mk(9,'Science textbook','book','SCIENCE','Grade 9','hl',395),
  mk(10,'Chemistry, Part 2','book','CHEM','Grade 12','an',480),
  mk(11,'Board exam guide, Biology','guide','BIOLOGY','Grade 10','an',410),
  mk(12,'Social Science textbook','book','SOCIAL','Grade 10','hl',360),
  mk(13,'Orient BlackSwan School Atlas','book','ATLAS','Grade 7','new',310),
  mk(14,'Drawing kit with compass','stat','DRAW','Grade 6','gear',275,50),
  mk(15,'Board exam guide, Physics','guide','PHYSICS','Grade 12','an',650),
  mk(16,'Mathematics, Part 1','book','MATHS','Grade 12','hl',520)
];
COLLS.forEach(c=>{const rows=DB.data[c]; if(rows) rows.forEach(x=>D[c].set(x.id,x))});
if(DB.data.listings===null) SS.sampleStock().forEach(x=>D.listings.set(x.id,x));
SS.persist=()=>{DB.data={};COLLS.forEach(c=>DB.data[c]=[...D[c].values()]);return store.set(KEY,DB)};
SS.persist();
SS.settings=()=>DB.settings;
SS.me=()=>D.accounts.get(DB.uid)||null;
SS.setUid=id=>{DB.uid=id;SS.persist()};
SS.listings=()=>[...D.listings.values()];
SS.school=()=>{const s=DB.settings.schools; return s.includes(DB.school)?DB.school:s[0]};
SS.setSchool=s=>{DB.school=s;SS.persist()};
SS.wish=()=>DB.wish||(DB.wish=[]);

/* ---------- writes with rollback ---------- */
SS.onData=()=>{};
async function write(coll,id,doc){
  const m=D[coll], prev=m.get(id); doc={...doc,id}; m.set(id,doc); SS.onData();
  if(!SS.persist()){ prev?m.set(id,prev):m.delete(id); SS.onData(); throw new Error('This browser is out of storage. Remove a photo or export a backup from the team console.') }
}
SS.write=write;
SS.patch=(coll,id,f)=>write(coll,id,{...D[coll].get(id),...f});
SS.erase=async(coll,id)=>{const m=D[coll],prev=m.get(id);m.delete(id);SS.onData();SS.persist();return prev};
SS.resetData=()=>{store.set(KEY,null);try{localStorage.removeItem(KEY)}catch(e){}};

/* ---------- toasts and busy buttons ---------- */
SS.toast=function(msg,o={}){
  const el=document.createElement('div'); el.className='toast'+(o.err?' err':''); el.innerHTML=`<span>${esc(msg)}</span>`;
  let t=null; const kill=()=>{clearTimeout(t);el.remove()};
  if(o.action){const b=document.createElement('button');b.textContent=o.action.label;b.onclick=()=>{o.action.fn();kill()};el.appendChild(b)}
  const wrap=$('#toasts'); wrap.appendChild(el); while(wrap.children.length>3) wrap.firstChild.remove();
  if(!o.err){const ms=o.ms||4200;const arm=()=>{t=setTimeout(kill,ms)};arm();el.onmouseenter=()=>clearTimeout(t);el.onmouseleave=arm;el.onfocusin=()=>clearTimeout(t)}
  else if(!o.action){const b=document.createElement('button');b.textContent='Dismiss';b.onclick=kill;el.appendChild(b)}
};
SS.fail=e=>SS.toast(e&&e.message?e.message:'Something went wrong. Try again.',{err:true});
const CK='<svg class="ck" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8.5l3.2 3L13 4.5"/></svg>';
SS.CK=CK;
SS.withBusy=async function(btn,{busy,done},fn){
  if(!btn||btn.getAttribute('aria-busy')==='true') return fn();
  const orig=btn.innerHTML; btn.style.minWidth=btn.offsetWidth+'px';
  btn.setAttribute('aria-busy','true'); btn.innerHTML=`<span class="spin"></span>${busy}`;
  try{
    const r=await fn(); btn.removeAttribute('aria-busy');
    if(done&&btn.isConnected){btn.classList.add('is-done');btn.innerHTML=CK+done;await sleep(800)}
    if(btn.isConnected){btn.classList.remove('is-done');btn.innerHTML=orig;btn.style.minWidth=''}
    return r;
  }catch(e){btn.removeAttribute('aria-busy');btn.innerHTML=orig;btn.style.minWidth='';throw e}
};

/* ---------- accounts and the team console gate ---------- */
const hash=s=>{let h=2166136261;const t='ss|'+s;for(let i=0;i<t.length;i++){h^=t.charCodeAt(i);h=Math.imul(h,16777619)}return (h>>>0).toString(36)};
SS.hashPin=hash;
SS.isAdmin=()=>{try{return sessionStorage.getItem('ss-admin')==='1'}catch(e){return false}};
SS.setAdmin=on=>{try{on?sessionStorage.setItem('ss-admin','1'):sessionStorage.removeItem('ss-admin')}catch(e){}};
SS.verifiedMe=()=>{const m=SS.me();return !!m&&m.verified==='verified'};
SS.autoVerify=(school,email)=>{const d=(DB.settings.domains[school]||'').trim().toLowerCase().replace(/^@/,''); return !!d&&String(email).toLowerCase().endsWith('@'+d)};

/* ---------- inline panel (one open form at a time) ---------- */
SS.OPEN=null;
SS.curHash=()=>location.hash.slice(1)||'browse';
SS.openIs=(kind,id)=>!!SS.OPEN&&SS.OPEN.kind===kind&&SS.OPEN.id===id;
SS.go=h=>{location.hash='#'+h};
})();
