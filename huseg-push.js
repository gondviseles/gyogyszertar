import {getApps,initializeApp} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import {getAuth,onAuthStateChanged} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import {getFirestore,doc,getDoc,setDoc,deleteDoc,serverTimestamp} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
import cfg from './push-config.js';
const base=getApps().find(a=>a.name==='[DEFAULT]')||initializeApp({apiKey:'AIzaSyCO8fQ8rju6U82WTbMaNn1JCstzd7lcm1o',authDomain:'gondviseles-web-admin.firebaseapp.com',projectId:'gondviseles-web-admin',appId:'1:617670756001:web:414dcd99e31d6e1b5052e0'});
const au=getAuth(base),db=getFirestore(base);
const app=initializeApp({...base.options,messagingSenderId:base.options.appId.split(':')[1]},'push');
const M=import('https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging.js');
let ready=null;const R=M.then(async m=>ready={m,ok:await m.isSupported()}).catch(()=>{});
const KEY='gy_push',WANT='gy_push_want',ASKED='gy_push_asked',REASK='gy_push_reask';
const later=()=>setTimeout(()=>{if(localStorage.getItem(REASK)&&!isOn())openPush(true)},Math.max(0,5000-(Date.now()-Number(localStorage.getItem(REASK)))));
const supported=()=>'serviceWorker' in navigator&&'PushManager' in window&&!!window.Notification;
const isOn=()=>localStorage.getItem(WANT)==='1'&&window.Notification?.permission==='granted';
const server=async(action,token)=>{const r=await fetch(cfg.url,{method:'POST',body:JSON.stringify({action,token,idToken:await au.currentUser.getIdToken()})});if(!(await r.json()).ok)throw new Error('server')};
const tokenRef=async(uid,t)=>doc(db,'members',uid,'tokens',[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t)))].map(b=>b.toString(16).padStart(2,'0')).join(''));
const getTok=async()=>ready.m.getToken(ready.m.getMessaging(app),{vapidKey:cfg.vapidKey,serviceWorkerRegistration:await navigator.serviceWorker.ready});
async function subscribe(){await R;const uid=au.currentUser.uid,token=await getTok();await setDoc(await tokenRef(uid,token),{token,at:serverTimestamp()});await server('sub',token);localStorage.setItem(KEY,uid)}
async function unsubscribe(){await R;localStorage.removeItem(WANT);if(au.currentUser){const uid=au.currentUser.uid,token=await getTok();await server('unsub',token).catch(()=>{});await deleteDoc(await tokenRef(uid,token))}await ready.m.deleteToken(ready.m.getMessaging(app));localStorage.removeItem(KEY)}
const style=document.createElement('style');style.textContent='.gyq{position:fixed;inset:0;margin:auto;height:max-content;max-height:85dvh;overflow:auto;box-sizing:border-box;border:0;border-radius:24px;padding:22px;width:min(90vw,380px);text-align:center;background:#fff;color:#1d2420;box-shadow:0 20px 60px #0006;font:16px system-ui}.gyq{transition:opacity .4s,transform .4s}.gyq.out{opacity:0;transform:translateY(16px)}.gyq::backdrop{background:#000a}.gyq h3{margin:0 0 8px}.gyq button{display:block;width:100%;margin-top:10px;padding:13px;border:0;border-radius:99px;font:700 16px system-ui;background:#1b6b2a;color:#fff}.gyq button.g{background:#eef1ef;color:#1d2420}';document.head.appendChild(style);
/* first=true: kötelező döntés (nem zárható be), különben a Beállításokból nyitott ablak */
export async function openPush(first){if(document.querySelector('dialog.gyq'))return;
 const d=document.createElement('dialog');d.className='gyq';const el=(t,x,c)=>{const e=document.createElement(t);e.textContent=x;if(c)e.className=c;d.append(e);return e};
 el('h3','Telefonos értesítések');const p=el('p','');d.addEventListener('cancel',e=>{if(first)e.preventDefault()});
 const done=()=>{localStorage.setItem(ASKED,'1');if(first)localStorage.removeItem(REASK);d.classList.add('out');d.querySelectorAll('button').forEach(b=>b.disabled=true);setTimeout(()=>{d.close();d.remove()},400)};
 const can=supported()&&cfg.vapidKey&&cfg.url&&Notification.permission!=='denied',on=isOn();
 p.textContent=!supported()?'Ez az eszköz nem támogatja az értesítéseket.':Notification.permission==='denied'?'Az értesítéseket letiltotta. A telefon beállításaiban engedélyezheti újra.':!can?'Az értesítés még nincs beállítva.':on?(au.currentUser?'Az értesítések be vannak kapcsolva.':'Engedélyezve. A Hűségpontoknál történő bejelentkezés után érkeznek az értesítések.'):'Kér értesítést a híreinkről és a hűségpontjairól? A Beállításokban bármikor módosíthatja.';
 if(can){const b=el('button',on?'Kikapcsolás':'Bekapcsolom');b.onclick=async()=>{
   /* az engedélykérés közvetlenül a koppintásból indul (iOS ezt megköveteli) */
   const perm=on?'granted':await Notification.requestPermission();done();
   /* a szerveres rész a háttérben fut, az ablak nem várja meg */
   try{if(on){localStorage.removeItem(WANT);localStorage.setItem(REASK,String(Date.now()));later();await unsubscribe()}
    else if(perm==='granted'){localStorage.setItem(WANT,'1');await au.authStateReady();if(au.currentUser)await subscribe()}}
   catch{const t=document.createElement('div');t.textContent='Az értesítés beállítása nem sikerült, próbálja újra a Beállításokban.';t.style.cssText='position:fixed;left:16px;right:16px;bottom:110px;z-index:99999;padding:14px;border-radius:16px;background:#222;color:#fff;text-align:center';document.body.append(t);setTimeout(()=>t.remove(),5000)}}}
 el('button',first?(can?'Kikapcsolva hagyom':'Rendben'):'Bezárás','g').onclick=done;document.body.append(d);d.showModal()}
export async function firstAsk(){if(!supported()||!cfg.vapidKey||!cfg.url)return;
 /* a telefon beállításaiban visszavont engedély is kikapcsolásnak számít */
 if(localStorage.getItem(WANT)==='1'&&Notification.permission!=='granted'){localStorage.removeItem(WANT);localStorage.setItem(REASK,String(Date.now()))}
 if(localStorage.getItem(REASK))return later();
 if(localStorage.getItem(ASKED)==='1')return;
 if(localStorage.getItem(KEY)&&Notification.permission==='granted'){localStorage.setItem(WANT,'1');localStorage.setItem(ASKED,'1');return}
 openPush(true)}
onAuthStateChanged(au,async u=>{await R;if(!ready?.ok)return;
 if(!u){if(localStorage.getItem(KEY)){localStorage.removeItem(KEY);ready.m.deleteToken(ready.m.getMessaging(app)).catch(()=>{})}return}
 if(localStorage.getItem(KEY)===u.uid)localStorage.setItem(WANT,'1');
 if(isOn())subscribe().catch(()=>{});
 if(matchMedia('(display-mode: standalone)').matches||navigator.standalone)askDraw().catch(()=>{})});

/* Napi meglepetés: értesítés, ha újra lehet pörgetni (appban és – ha az eszköz tudja – telefonon is). */
export async function setDraw(on,url){
 /* az engedélykérés közvetlenül a koppintásból indul (iOS ezt megköveteli) */
 const perm=on&&supported()?await Notification.requestPermission():'';
 const r=await fetch(url.replace(/\/$/,'')+'/notify',{method:'POST',headers:{Authorization:'Bearer '+await au.currentUser.getIdToken(),'Content-Type':'application/json'},body:JSON.stringify({on})});
 if(!r.ok)throw new Error('notify');
 if(!on)return 'Értesítés kikapcsolva.';
 if(perm==='granted'){try{localStorage.setItem(WANT,'1');await R;await subscribe();return 'Appban és telefonon is szólunk.'}catch{}}
 return 'Az appban szólunk. A telefonos értesítés ezen az eszközön nincs bekapcsolva.'}
/* Egyszer kérdez; ha a kerék rejtett volt és újra elérhető, ismét megkérdezi. */
async function askDraw(){
 const c=(await getDoc(doc(db,'draw','config'))).data(),on=c&&c.url&&(c.mode==='permanent'||c.mode==='timed'&&Date.now()>=c.from&&Date.now()<=c.to);
 if(!on)return localStorage.removeItem('gy_draw_asked');
 if(localStorage.getItem('gy_draw_asked'))return;
 while(document.querySelector('dialog[open]'))await new Promise(r=>setTimeout(r,2000));
 const d=document.createElement('dialog');d.className='gyq';const el=(t,x,k)=>{const e=document.createElement(t);e.textContent=x;if(k)e.className=k;d.append(e);return e};
 el('h3',c.title);el('p','Szóljunk, ha újra pörgethet? Bármikor kikapcsolhatja a keréknél.');
 const close=()=>{d.close();d.remove()};
 el('button','Kérem az értesítést').onclick=()=>{const p=setDraw(true,c.url);close();p.catch(()=>localStorage.removeItem('gy_draw_asked'))};
 el('button','Most nem','g').onclick=close;
 localStorage.setItem('gy_draw_asked','1');document.body.append(d);d.showModal()}
