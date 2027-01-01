import {tetelek,lejartPont} from '/huseg-lejarat.js';
import {getApps} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import {getAuth,onAuthStateChanged} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import {getFirestore,doc,getDoc,setDoc,collection,onSnapshot,serverTimestamp} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
const app=getApps()[0],au=getAuth(app),db=getFirestore(app),$=i=>document.getElementById(i);
const el=(t,p,x,c)=>{const e=document.createElement(t);if(x)e.textContent=x;if(c)e.className=c;p.append(e);return e};
const svg=(d,c)=>`<svg class="${c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const GIFT='<path d="M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7C9 7 7 6 7 4.500S10 2 12 7c2-5 5-4 5-2.500S15 7 12 7"/>';
el('style',document.head,`html.gy-app .gy-set{display:none}body:not(.okc) #me{display:none!important}.hg{display:grid;grid-template-columns:1fr 1fr;gap:10px}.ho{font:inherit;color:inherit;background:#fff;border:0;border-radius:18px;padding:10px;box-shadow:0 4px 14px #0f3d1a1f;display:flex;flex-direction:column;align-items:center;gap:6px}main .ho{width:100%;border-radius:18px;background:#fff;color:#1d2420;margin:0}.ho i{width:96px;height:96px;border-radius:50%;border:3px solid #e9a93a;display:grid;place-items:center;overflow:hidden}.ho img{width:100%;height:100%;object-fit:contain}.hi{width:44px;color:#9aa29d}.ho span{border:1.5px solid var(--g);border-radius:99px;padding:1px 12px;font-weight:700;font-size:14px}.ho b{font-size:14px;line-height:1.25}.ho.no i,.ho.no img{opacity:.45}.ho.no span{color:#777;border-color:#999}.he{grid-column:1/-1;color:#8b938e;text-align:center;padding:14px}.he svg{width:56px}.hx{position:fixed;inset:0;margin:auto;height:max-content;border:0;border-radius:24px;padding:18px;width:min(92vw,400px);max-height:80vh;overflow:auto;box-sizing:border-box;text-align:center}.hx button{font:inherit;padding:10px 24px;border-radius:99px;border:0;background:#1b6b2a;color:#fff}.hx::backdrop{background:#0007}.hx p{white-space:pre-wrap;text-align:left}.hx svg,.hx img{max-width:200px;width:100%}main .hbox{margin-top:20px;margin-bottom:20px}.hh{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;margin:0 2px 4px}.hh h3{margin:0;font-size:20px}main .hh .hm{width:auto;margin:0;display:inline-flex;align-items:center;gap:6px;padding:7px 8px 7px 13px;border:1px solid #1b6b2a33;border-radius:99px;background:#fff;color:var(--g);font-size:13px;font-weight:700;box-shadow:0 3px 10px #0f3d1a14}.hm[hidden],main .hh .hm[hidden]{display:none}.hm svg{width:18px;height:18px;padding:2px;box-sizing:border-box;border-radius:50%;background:var(--g);color:#fff;stroke-width:2.6}.hg.hr{display:flex;gap:12px;overflow-x:auto;scroll-snap-type:x mandatory;-webkit-overflow-scrolling:touch;overscroll-behavior-x:contain;margin:0 -14px;padding:8px 14px 16px;scroll-padding:0 14px;scrollbar-width:none}.hr::-webkit-scrollbar{display:none}main .hr .ho{flex:0 0 164px;width:164px;margin:0;scroll-snap-align:start;justify-content:flex-start;padding:14px 10px}.hr .he{flex:1}.ho b{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}.ha{position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:0;border:0;background:#f4f7f4;color:#1d2420;box-sizing:border-box}.ha[open]{display:flex;flex-direction:column}.ha::backdrop{background:#f4f7f4}.hat{flex:none;display:flex;align-items:center;gap:12px;padding:calc(14px + env(safe-area-inset-top,0px)) 14px 14px;background:#17523d;color:#fff;border-radius:0 0 28px 28px;font-size:20px;position:relative;z-index:1}.hat button{width:40px;height:40px;border:0;border-radius:50%;background:#fff;color:#1b6b2a;font:700 26px/1 system-ui}.ha>.hg{flex:1;overflow-y:auto;align-content:start;width:100%;max-width:430px;margin:-28px auto 0;box-sizing:border-box;padding:40px 14px calc(30px + env(safe-area-inset-bottom,0px))}.ha .ho{margin:0;width:100%;justify-content:flex-start;cursor:pointer}`);
let terms={version:1,text:'Betöltés…'},base='',offers=[],points=0,uid=null,off=[],ok=false,done,n=0;
window.husegOk=new Promise(r=>done=r);
const dlg=el('dialog',document.body,'','hx');
const open=f=>{dlg.textContent='';f();el('button',dlg,'Bezárás').onclick=()=>dlg.close();dlg.showModal()};
const read=()=>open(()=>{el('h3',dlg,terms.title||'Hűségprogram szabályzata (ÁRF)');el('p',dlg,terms.text)});
document.addEventListener('click',e=>{if(e.target.closest('[data-aff]')){e.preventDefault();read()}});
const main=document.querySelector('main');
const gate=el('div',main,'','c');gate.hidden=true;
el('h2',gate,'Frissült a szabályzat');el('p',gate,'A hűségpontok használatához fogadja el a feltételeket.');
const gt=el('p',gate);gt.style.cssText='white-space:pre-wrap;text-align:left;max-height:40vh;overflow:auto';
const yes=el('button',gate,'Elolvastam és elfogadom'),msg=el('p',gate);
el('button',gate,'Kilépés').onclick=()=>$('out').click();
el('button',gate,'Fiók törlése – kilépés a Programból').dataset.del='';
const set=el('div',main,'','c gy-set');el('h3',set,'Beállítások');const rb=el('button',set,'Szabályzat elolvasása');rb.type='button';rb.dataset.aff='';
let susp=false;const sus=el('div',main,'','c');sus.hidden=true;el('h2',sus,'A fiókja fel van függesztve');el('button',sus,'Fiók törlése – kilépés a Programból').dataset.del='';el('p',sus,'A hűségpontok felülete most nem érhető el. Kérjük, érdeklődjön a gyógyszertárban.');el('button',sus,'Kilépés').onclick=()=>$('out').click();
const box=document.createElement('div');box.className='hbox';
const head=el('div',box,'','hh');el('h3',head,'Hűségajánlatok');const more=el('button',head,'','hm');more.type='button';more.hidden=true;
more.innerHTML='Összes megtekintése '+svg('<path d="M5 12h14M13 6l6 6-6 6"/>','');
const grid=el('div',box,'','hg hr');
const all=el('dialog',document.body,'','ha'),top=el('div',all,'','hat'),back=el('button',top,'‹');back.type='button';back.setAttribute('aria-label','Vissza');el('b',top,'Hűségajánlatok');const full=el('div',all,'','hg');
back.onclick=()=>all.close();more.onclick=()=>{all.showModal();full.scrollTop=0};
$('me').firstElementChild.after(box);
const card=(o,p)=>{const can=points>=o.points,b=el('button',p,'','ho'+(can?'':' no'));b.type='button';const i=el('i',b);
 if(/^data:image\//.test(o.img||'')){const m=el('img',i);m.src=o.img;m.alt=''}else i.innerHTML=svg(GIFT,'hi');
 el('span',b,(can?'':'🔒 ')+o.points+' pont');el('b',b,o.title);
 b.onclick=()=>open(()=>{el('h3',dlg,o.title);el('p',dlg,can?'Mutassa fel ezt a kódot a gyógyszertárban a beváltáshoz.':'Még '+(o.points-points)+' pont hiányzik.');if(can)el('div',dlg).innerHTML=$('qr').innerHTML})};
const draw=()=>{const x=grid.scrollLeft;grid.textContent='';full.textContent='';more.hidden=offers.length<2;if(!offers.length){const e=el('div',grid,'','he');e.innerHTML=svg(GIFT,'');el('div',e,'Jelenleg nincsenek beváltható hűségajánlatok');return}
 offers.forEach(o=>{card(o,grid);card(o,full)});grid.scrollLeft=x};
const lock=()=>{ok=false;document.body.classList.remove('okc');gate.hidden=true};
const accept=()=>setDoc(doc(db,'members',uid,'consent',String(terms.version)),{v:String(terms.version),at:serverTimestamp()});
const unlock=()=>{ok=true;gate.hidden=true;document.body.classList.add('okc');done()};
async function check(){if(!uid||susp||$('soon').hidden===false)return;const my=++n;lock();gt.textContent=terms.text;msg.textContent='';
 try{const c=await getDoc(doc(db,'members',uid,'consent',String(terms.version)));if(my!==n)return;
  if(c.exists())return unlock();
  if(sessionStorage.getItem('gy_aff')===String(terms.version)){await accept();sessionStorage.removeItem('gy_aff');return unlock()}}catch(e){}
 if(my===n)gate.hidden=false}
yes.onclick=async()=>{yes.disabled=true;try{await accept();unlock()}catch{msg.textContent='Nem sikerült menteni, próbálja újra.'}yes.disabled=false};
window.husegMark=()=>sessionStorage.setItem('gy_aff',String(terms.version));
const fallback=async()=>{try{base=base||await(await fetch('/huseg-alap.txt')).text()}catch{}return base};
let ask=new URLSearchParams(location.search).has('aff');
onSnapshot(doc(db,'legal','szabalyzat'),async s=>{terms=s.exists()?s.data():{version:1,text:await fallback()};try{localStorage.setItem('gy_arf_cim',terms.title||'')}catch{}check();if(ask){ask=false;read()}},async()=>{terms={version:1,text:await fallback()};check()});
onAuthStateChanged(au,u=>{off.forEach(f=>f());off=[];uid=null;lock();susp=false;sus.hidden=true;if(!u)return;
 off=[onSnapshot(doc(db,'members',u.uid),s=>{if(!s.exists())return;points=s.data().points;draw();const was=susp,del=!!s.data().deleting;susp=!!s.data().suspended&&!del;if(del&&!s.metadata.hasPendingWrites)setTimeout(()=>window.husegTorlesFolytat?.(),600);sus.hidden=!susp;if(susp){uid=u.uid;n++;lock()}else if(!uid||was){uid=u.uid;check()}}),
  onSnapshot(collection(db,'rewards'),s=>{offers=s.docs.map(d=>d.data()).sort((a,b)=>(a.order??a.points)-(b.order??b.points));draw()},()=>draw())]});

/* Pontlejárat: a legrégebbi pontok fogynak először */
const {getDocs,runTransaction,query,where,writeBatch,updateDoc,deleteDoc}=await import('https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js');
window.husegLejar=async uid=>{const ref=doc(db,'members',uid),h=(await getDoc(doc(db,'legal','pont'))).data()?.lejarat;
 const e=lejartPont(tetelek((await getDocs(collection(ref,'log'))).docs.map(d=>({id:d.id,...d.data()})),h));if(e<=0)return;const l=doc(ref,'log','lej-'+new Date().toISOString().slice(0,10));
 await runTransaction(db,async t=>{const p=(await t.get(ref)).data().points;if((await t.get(l)).exists())return;const n=Math.min(e,p);if(n<1)return;t.update(ref,{points:p-n});t.set(l,{delta:-n,note:'Lejárt pontok',at:serverTimestamp()})})};
/* Fiók törlése: egy ablakban, kijelentkezés nélkül; a félbemaradt törlés folytatható */
const {deleteUser,reauthenticateWithPopup,reauthenticateWithCredential,GoogleAuthProvider,EmailAuthProvider}=await import('https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js');
async function torol(u){
 const ref=doc(db,'members',u.uid);
 if((await getDoc(ref)).exists()){await updateDoc(ref,{deleting:true,suspended:true});
  const all=[];for(const c of['claims','log','consent','notifs','tokens'])(await getDocs(collection(ref,c))).forEach(d=>all.push(d.ref));
  (await getDocs(query(collection(db,'requests'),where('uid','==',u.uid)))).forEach(d=>all.push(d.ref));
  const key=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode((u.email||'').toLowerCase()))),b=>b.toString(16).padStart(2,'0')).join('');
  for(const d of (await getDocs(collection(ref,'claims'))).docs)await setDoc(doc(db,'used',d.id+'_'+key),{uid:u.uid,code:d.id}).catch(()=>{});
  if((await getDoc(doc(ref,'log','hirlevel'))).exists())await setDoc(doc(db,'used','hirlevel_'+key),{uid:u.uid,code:'hirlevel'}).catch(()=>{});
  for(let i=0;i<all.length;i+=400){const w=writeBatch(db);all.slice(i,i+400).forEach(r=>w.delete(r));await w.commit()}
  await deleteDoc(ref)}
 await deleteUser(u);['gy_taj_','gy_tajk_'].forEach(k=>localStorage.removeItem(k+u.uid));localStorage.removeItem('gy_member')}
let torloAblak=null;
function torlesAblak(felbemaradt){
 const u=au.currentUser;if(!u||torloAblak)return;
 const friss=Date.now()-Date.parse(u.metadata.lastSignInTime)<24e4,google=u.providerData.some(p=>p.providerId==='google.com');
 torloAblak=document.createElement('dialog');torloAblak.style.cssText='max-width:340px;width:calc(100% - 40px);border:0;border-radius:16px;padding:20px';
 const add=(tag,text,css)=>{const e=document.createElement(tag);e.textContent=text;if(css)e.style.cssText=css;torloAblak.append(e);return e};
 add('h3','Fiók törlése','margin-top:0');
 add('p',felbemaradt?'A törlés korábban félbemaradt. Fejezze be az alábbi gombbal.':'A fiókja, a pontjai és a kuponjai véglegesen törlődnek.');
 let jelszo=null;
 if(!friss&&!google){jelszo=add('input','','width:100%;box-sizing:border-box;padding:12px;font-size:16px');jelszo.type='password';jelszo.placeholder='A jelszava';jelszo.autocomplete='current-password'}
 else if(!friss)add('p','A gomb után válassza ki ugyanazt a Google-fiókot.');
 const uzen=add('p','','color:#b3261e;min-height:1.2em');
 const igen=add('button','Végleg törlöm','width:100%;padding:13px;border:0;border-radius:10px;background:#b3261e;color:#fff;font-size:16px');
 const nem=add('button','Mégsem','width:100%;padding:12px;margin-top:8px;border:1px solid #888;border-radius:10px;background:none;color:inherit;font-size:16px');
 igen.type=nem.type='button';
 const zar=()=>{torloAblak.close();torloAblak.remove();torloAblak=null};
 nem.onclick=zar;torloAblak.addEventListener('cancel',e=>e.preventDefault());
 igen.onclick=async()=>{
  if(jelszo&&!jelszo.value)return uzen.textContent='Írja be a jelszavát.';
  igen.disabled=nem.disabled=true;
  try{
   if(jelszo)await reauthenticateWithCredential(u,EmailAuthProvider.credential(u.email,jelszo.value));
   else if(!friss)await reauthenticateWithPopup(u,new GoogleAuthProvider());
   uzen.textContent='Törlés folyamatban… ne zárja be.';
   await torol(u);alert('A fiókját töröltük.');location.reload()}
  catch(x){igen.disabled=nem.disabled=false;const c=x.code||'';
   uzen.textContent=/wrong-password|invalid-credential|missing-password/.test(c)?'Hibás jelszó.':/user-mismatch/.test(c)?'Másik Google-fiókot választott.':/popup/.test(c)?'A Google-ablak bezárult vagy le van tiltva. Próbálja újra.':/network|unavailable/.test(c)?'Nincs internetkapcsolat. Próbálja újra.':/permission-denied/.test(c)?'Ezt a fiókot nem lehet innen törölni. Kérjük, írjon nekünk a gyógyszertár e-mail-címére.':'A törlés nem sikerült ('+(c||x)+'). Próbálja újra.'}};
 document.body.append(torloAblak);torloAblak.showModal()}
document.addEventListener('click',e=>{if(!e.target.closest('[data-del]'))return;e.preventDefault();torlesAblak(false)});
window.husegTorlesFolytat=()=>torlesAblak(true);

/* Hűségkártya: kártyaszám, és koppintásra nagy kód alulról felnyíló panelen; közben a kijelző nem alszik el. */
/* Kártyaszám: a fiókazonosítóból képzett 9 jegyű szám (az oldalon és az adminban ugyanez a képlet). */
const cardNo=async id=>{const h=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('GY:'+id)));return String(h.slice(0,6).reduce((n,b)=>n*256+b,0)%1e9).padStart(9,'0')},showNo=n=>n.replace(/(...)(?=.)/g,'$1 ');
const hcard=document.querySelector('#me .card'),kn=el('b',hcard,'','kn');$('qr').after(kn);el('span',hcard,'Koppintson a kártyára a nagyításhoz','kt');
el('style',document.head,`#me .card{cursor:pointer;-webkit-tap-highlight-color:transparent}.kn{display:block;font:800 22px/1.2 system-ui;letter-spacing:.08em;margin:0 0 6px;font-variant-numeric:tabular-nums}.kt{display:block;font-size:13px;opacity:.75;margin-top:6px}
.hk{position:fixed;inset:auto 0 0;margin:0 auto;width:100%;max-width:560px;height:calc(100dvh - env(safe-area-inset-top,0px) - 12px);max-height:none;padding:0;border:0;border-radius:28px 28px 0 0;background:#fff;color:#1d2420;overflow:auto;animation:hkUp .28s cubic-bezier(.2,.8,.2,1)}.hk::backdrop{background:#000a}@keyframes hkUp{from{transform:translateY(100%)}}
.hkh{display:grid;grid-template-columns:44px 1fr 44px;align-items:center;padding:14px;text-align:center;font-size:19px}.hkh button{width:44px;height:44px;border:1px solid #0002;border-radius:50%;background:#fff;color:#1d2420;font:400 28px/1 system-ui;padding:0}
.hkb{background:#1b5e3a;padding:36px 20px;text-align:center}.hkw{display:inline-block;width:min(72vw,300px);background:#fff;border-radius:18px;padding:18px}.hkw svg{display:block;width:100%;height:auto}.hkw b{display:block;margin-top:12px;font:800 30px/1.2 system-ui;letter-spacing:.06em;color:#000}.hk p{text-align:center;padding:0 24px;font:16px/1.5 system-ui}`);
const sheet=el('dialog',document.body,'','hk'),hd=el('div',sheet,'','hkh'),x=el('button',hd,'×');x.type='button';x.setAttribute('aria-label','Bezárás');el('b',hd,'Hűségkártya');
const big=el('div',el('div',sheet,'','hkb'),'','hkw'),qbox=el('div',big),num=el('b',big);el('p',sheet,'Mutassa fel a kódot a gyógyszertárban. Ha nem olvasható be, mondja be a kártyaszámot.');
let lockS=null;
const wake=async()=>{try{if(sheet.open&&!lockS){lockS=await navigator.wakeLock.request('screen');lockS.addEventListener('release',()=>lockS=null);if(!sheet.open)lockS.release()}}catch{}};
const ttl=hd.querySelector('b'),tip=sheet.lastChild,pic=el('img',sheet);pic.alt='';pic.style.cssText='display:block;max-width:70%;max-height:30vh;margin:12px auto 24px;border-radius:14px';
const panel=(title,code,text,label,img)=>{ttl.textContent=title;qbox.innerHTML=code;num.textContent=label;tip.textContent=text;pic.hidden=!img;if(img)pic.src=img;sheet.showModal();sheet.scrollTop=0;wake()};
const CARDTIP=tip.textContent;
hcard.onclick=()=>{if($('qr').firstChild)panel('Hűségkártya',$('qr').innerHTML,CARDTIP,kn.textContent)};
window.husegKupon=(title,code,img)=>panel('Kupon',code,title+' – mutassa fel a kódot a gyógyszertárban.','',img);
x.onclick=()=>sheet.close();sheet.onclick=e=>{if(e.target===sheet&&e.clientY<sheet.getBoundingClientRect().top)sheet.close()};
sheet.onclose=()=>{lockS?.release().catch(()=>{});lockS=null};
document.addEventListener('visibilitychange',()=>{if(!document.hidden)wake()});
onAuthStateChanged(au,async u=>{kn.textContent='';if(!u){sheet.close();return}kn.textContent=showNo(await cardNo(u.uid))});
