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

/* ---------- backend: Supabase when configured, this browser otherwise ---------- */
const CFG=window.SWAPSHELF_CONFIG||{};
SS.remote=!!(CFG.supabaseUrl&&CFG.supabaseAnonKey&&window.supabase&&window.supabase.createClient);
const sb=SS.sb=SS.remote?window.supabase.createClient(CFG.supabaseUrl,CFG.supabaseAnonKey,{auth:{flowType:'pkce',detectSessionInUrl:true,persistSession:true,autoRefreshToken:true}}):null;
SS.session=null; SS.adminFlag=false; SS.loadError=null;

/* ---------- business rules (from the Ironclad blueprint) ---------- */
SS.RATES={commission:0.15,bundleFee:40,featured:99,inspectHours:48,minPhotos:3,listCooldownSec:60,listMaxPerDay:20};
SS.CATS={book:'Textbooks',guide:'Exam guides',note:'Notebooks',lab:'Lab coats',calc:'Calculators',stat:'Geometry and drawing'};
SS.HUES={book:215,guide:340,note:100,lab:190,calc:260,stat:200};
/* Every subject gets its own colour, so a shelf reads like a real shelf. No browns or tans. */
const SUBJECT_HUE={PHYSICS:218,MATHS:352,MATH:352,CHEM:272,CHEMISTRY:272,BIO:146,BIOLOGY:146,SCIENCE:188,ENGLISH:322,SOCIAL:8,ATLAS:172,LAB:158,GEOM:205,DRAW:205,GRAPH:238,RULED:128,HINDI:300,HISTORY:12,GEOGRAPHY:170,CIVICS:240,ECONOMICS:200,COMPUTER:230};
const PALETTE=[352,218,272,146,188,322,8,172,238,128,300,205];
SS.hueFor=(cat,subj)=>{
  const k=String(subj||'').toUpperCase().trim();
  if(SUBJECT_HUE[k]!==undefined) return SUBJECT_HUE[k];
  if(cat==='lab') return 190; if(cat==='calc') return 262;
  const h=[...(k||'x')].reduce((a,c)=>a+c.charCodeAt(0),0);
  return PALETTE[h%PALETTE.length];
};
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
  settings:{schools:[SCHOOL0],domains:{},booklists:{},pinHash:null,sampleOn:true,listCooldownSec:60,listMaxPerDay:20,
    model:{fixed:3000,varCost:15,aov:1010,handling:10,orders:[40,100,200]}},
  data:{accounts:[],listings:null,wanted:[],surveys:[]}}}
let DB=SS.remote?null:store.get(KEY,null); if(!DB||DB.v!==3) DB=defaults();
const PREFS='swapshelf.prefs';
if(SS.remote){const p=store.get(PREFS,{});DB.theme=p.theme||null;DB.wish=p.wish||[];DB.school=p.school||DB.school}
SS.DB=DB;
function mk(i,title,cat,subj,grade,cond,retail,disc){
  const d=disc||SS.TIERS[cond].disc[0];
  return {id:'s'+i,title,cat,subj,hue:SS.hueFor(cat,subj),cls:grade,cond,retail,disc:d,price:SS.priceFor(retail,d),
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
if(!SS.remote){COLLS.forEach(c=>{const rows=DB.data[c]; if(rows) rows.forEach(x=>D[c].set(x.id,x))});
if(DB.data.listings===null) SS.sampleStock().forEach(x=>D.listings.set(x.id,x));
D.listings.forEach(x=>{if(x.sample)x.hue=SS.hueFor(x.cat,x.subj)})}
SS.persist=()=>{
  if(SS.remote) return store.set(PREFS,{theme:DB.theme,wish:DB.wish,school:DB.school});
  DB.data={};COLLS.forEach(c=>DB.data[c]=[...D[c].values()]);return store.set(KEY,DB)};
SS.persist();
SS.settings=()=>DB.settings;
SS.uid=()=>SS.remote?(SS.session&&SS.session.user.id)||null:DB.uid;
SS.me=()=>{const u=SS.uid();return u?D.accounts.get(u)||null:null};
SS.setUid=id=>{DB.uid=id;SS.persist()};
SS.listings=()=>[...D.listings.values()];
/* Anti-spam: one new listing per cooldown, and a daily cap. Also enforced by a database trigger. */
SS.limits=()=>({cool:DB.settings.listCooldownSec??SS.RATES.listCooldownSec,perDay:DB.settings.listMaxPerDay??SS.RATES.listMaxPerDay});
SS.cooldownLeft=()=>{const u=SS.uid();if(!u)return 0;const mine=[...D.listings.values()].filter(x=>x.sellerId===u&&x.created);const last=mine.reduce((a,x)=>Math.max(a,x.created),0);return Math.max(0,SS.limits().cool*1000-(Date.now()-last))};
SS.todayCount=()=>{const u=SS.uid();return [...D.listings.values()].filter(x=>x.sellerId===u&&Date.now()-(x.created||0)<864e5).length};
SS.school=()=>{const s=DB.settings.schools; return s.includes(DB.school)?DB.school:s[0]};
SS.setSchool=s=>{DB.school=s;SS.persist()};
SS.wish=()=>DB.wish||(DB.wish=[]);

/* ---------- writes with rollback ---------- */
SS.onData=()=>{};
const friendly=e=>{
  const m=String((e&&e.message)||'');
  if(m==='Not allowed.') return new Error("You can't make that change.");
  if(/row-level security|permission denied/i.test(m)) return new Error('You need a verified account to do that.');
  if(/Failed to fetch|NetworkError|network/i.test(m)) return new Error('No connection. Check your internet and try again.');
  return e instanceof Error?e:new Error(m||'Something went wrong. Try again.');
};
async function write(coll,id,doc){
  const m=D[coll], prev=m.get(id), existed=!!prev; doc={...doc,id}; m.set(id,doc); SS.onData();
  const undo=()=>{prev?m.set(id,prev):m.delete(id);SS.onData()};
  if(SS.remote){
    try{
      const payload=JSON.parse(JSON.stringify(doc));
      if(coll==='surveys'){const {error}=await sb.from('surveys').insert({id,data:payload});if(error)throw error}
      else if(existed){const {data,error}=await sb.from(coll).update({data:payload}).eq('id',id).select('id');if(error)throw error;if(!data||!data.length)throw new Error('Not allowed.')}
      else {const {error}=await sb.from(coll).insert({id,data:payload});if(error)throw error}
    }catch(e){undo();throw friendly(e)}
    return;
  }
  if(!SS.persist()){ undo(); throw new Error('This browser is out of storage. Remove a photo or export a backup from the team console.') }
}
SS.write=write;
SS.patch=(coll,id,f)=>write(coll,id,{...D[coll].get(id),...f});
SS.erase=async(coll,id)=>{
  const m=D[coll],prev=m.get(id);m.delete(id);SS.onData();
  if(SS.remote){try{const {data,error}=await sb.from(coll).delete().eq('id',id).select('id');if(error)throw error;if(!data||!data.length)throw new Error('Not allowed.')}catch(e){if(prev)m.set(id,prev);SS.onData();throw friendly(e)}}
  else SS.persist();
  return prev;
};
SS.resetData=()=>{store.set(KEY,null);try{localStorage.removeItem(KEY)}catch(e){}};

/* ---------- loading from Supabase, auth, photos ---------- */
const fill=(coll,rows)=>{const m=D[coll];m.clear();(rows||[]).forEach(r=>m.set(r.id,{...r.data,id:r.id}))};
SS.load=async function(){
  if(!SS.remote) return;
  try{
    const q=[sb.from('listings').select('id,data'),sb.from('wanted').select('id,data'),sb.from('settings').select('id,data')];
    const uid=SS.uid();
    if(uid) q.push(sb.from('admins').select('user_id').eq('user_id',uid),sb.from('accounts').select('id,data'));
    const r=await Promise.all(q);
    const bad=r.find(x=>x.error); if(bad) throw bad.error;
    fill('listings',r[0].data); fill('wanted',r[1].data);
    (r[2].data||[]).forEach(x=>{const st=DB.settings;if(x.id==='public'){if(x.data.schools&&x.data.schools.length)st.schools=x.data.schools;st.booklists=x.data.booklists||{};st.listCooldownSec=x.data.listCooldownSec??60;st.listMaxPerDay=x.data.listMaxPerDay??20}if(x.id==='admin'){st.domains=x.data.domains||{};if(x.data.model)st.model=x.data.model}});
    if(uid){SS.adminFlag=!!(r[3].data&&r[3].data.length);fill('accounts',r[4].data)}else{SS.adminFlag=false;D.accounts.clear()}
    if(SS.adminFlag){const sv=await sb.from('surveys').select('id,data');if(!sv.error)fill('surveys',sv.data)}
    SS.loadError=null;
  }catch(e){SS.loadError=e;}
  SS.onData();
};
let teamTried=null;
SS.claimTeam=async function(){
  const u=SS.uid(); if(!SS.remote||!u||SS.adminFlag||teamTried===u) return; teamTried=u;
  try{const {data}=await sb.rpc('claim_team'); if(data) await SS.load()}catch(e){}
};
SS.init=async function(){
  if(!SS.remote) return;
  const {data}=await sb.auth.getSession(); SS.session=data.session||null;
  sb.auth.onAuthStateChange((ev,sess)=>{const had=SS.session&&SS.session.user.id;SS.session=sess||null;if((sess&&sess.user.id)!==had){SS.load().then(()=>SS.claimTeam()).then(()=>SS.render&&SS.render())}});
  await SS.load(); await SS.claimTeam();
  setInterval(()=>{if(!document.hidden&&!SS.OPEN)SS.load()},12000);
};
SS.auth={
  signUp:async(email,password)=>{const {data,error}=await sb.auth.signUp({email,password});if(error)throw error;return data},
  signIn:async(email,password)=>{const {data,error}=await sb.auth.signInWithPassword({email,password});if(error)throw error;return data},
  google:async()=>{const {error}=await sb.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+location.pathname}});if(error)throw error},
  signOut:async()=>{await sb.auth.signOut();SS.session=null;D.accounts.clear();SS.adminFlag=false}
};
SS.claimAdmin=async code=>{const {data,error}=await sb.rpc('claim_admin',{code});if(error)throw error;if(data)await SS.load();return !!data};
SS.grantAdmin=async id=>{const {error}=await sb.rpc('grant_admin',{target:id});if(error)throw error};
SS.refreshMe=async()=>{const uid=SS.uid();if(!SS.remote||!uid)return;const {data}=await sb.from('accounts').select('id,data').eq('id',uid);if(data&&data[0])D.accounts.set(uid,{...data[0].data,id:uid});SS.onData()};
SS.uploadPhoto=async dataUrl=>{
  const blob=await (await fetch(dataUrl)).blob(), path=SS.uid()+'/'+rid()+'.jpg';
  const {error}=await sb.storage.from('listing-photos').upload(path,blob,{contentType:'image/jpeg',upsert:false});
  if(error) throw error;
  return sb.storage.from('listing-photos').getPublicUrl(path).data.publicUrl;
};
let sTimer=null;
SS.saveSettings=function(){
  if(!SS.remote){SS.persist();return}
  clearTimeout(sTimer);
  sTimer=setTimeout(async()=>{
    const st=DB.settings;
    const a=await sb.from('settings').update({data:{schools:st.schools,booklists:st.booklists,listCooldownSec:st.listCooldownSec,listMaxPerDay:st.listMaxPerDay}}).eq('id','public');
    const b=await sb.from('settings').update({data:{domains:st.domains,model:st.model}}).eq('id','admin');
    if(a.error||b.error) SS.toast('Could not save settings. Check that you are signed in as an admin.',{err:true});
  },500);
};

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
SS.isAdmin=()=>{if(SS.remote)return SS.adminFlag;try{return sessionStorage.getItem('ss-admin')==='1'}catch(e){return false}};
SS.setAdmin=on=>{if(SS.remote)return;try{on?sessionStorage.setItem('ss-admin','1'):sessionStorage.removeItem('ss-admin')}catch(e){}};
SS.verifiedMe=()=>{const m=SS.me();return !!m&&m.verified==='verified'};
SS.autoVerify=(school,email)=>{const d=(DB.settings.domains[school]||'').trim().toLowerCase().replace(/^@/,''); return !!d&&String(email).toLowerCase().endsWith('@'+d)};

/* ---------- inline panel (one open form at a time) ---------- */
SS.OPEN=null;
SS.curHash=()=>location.hash.slice(1)||'browse';
SS.openIs=(kind,id)=>!!SS.OPEN&&SS.OPEN.kind===kind&&SS.OPEN.id===id;
SS.go=h=>{location.hash='#'+h};
})();
