import {getApps,initializeApp} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import {getAuth,onAuthStateChanged} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import {getFirestore,doc,setDoc,deleteDoc,serverTimestamp} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
import cfg from './push-config.js';
const base=getApps()[0],au=getAuth(base),db=getFirestore(base);
/* a meglévő konfigurációhoz hozzáadjuk a küldőazonosítót (az appId második tagja) */
const app=initializeApp({...base.options,messagingSenderId:base.options.appId.split(':')[1]},'push');
const M=import('https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging.js');
let ready=null;M.then(async m=>ready={m,ok:await m.isSupported()});
const KEY='gy_push',me=document.getElementById('me');
const el=(t,p,x)=>{const e=document.createElement(t);if(x)e.textContent=x;p.append(e);return e};
const card=el('div',me);card.className='c';el('h3',card,'Telefonos értesítések');const info=el('p',card),btn=el('button',card);btn.type='button';
const ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||(/Mac/.test(navigator.userAgent)&&navigator.maxTouchPoints>1);
const installed=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
function draw(msg){const uid=au.currentUser?.uid,on=uid&&localStorage.getItem(KEY)===uid&&window.Notification?.permission==='granted';
 let t='Kérhet értesítést a híreinkről és a hűségpontjairól.',show=true;
 if(ios&&!installed){t='iPhone-on és iPaden előbb tegye ki az oldalt a Főképernyőre: Safari → Megosztás → „Főképernyőhöz adás”, majd onnan nyissa meg.';show=false}
 else if(!('serviceWorker' in navigator&&'PushManager' in window&&window.Notification)){t='Ez a böngésző nem támogatja az értesítéseket.';show=false}
 else if(!cfg.vapidKey||!cfg.url){t='Az értesítés még nincs beállítva.';show=false}
 else if(Notification.permission==='denied'){t='Az értesítéseket letiltotta. A telefon vagy a böngésző beállításaiban engedélyezheti újra.';show=false}
 else if(on)t='Az értesítések ezen az eszközön be vannak kapcsolva.';
 info.textContent=msg||t;btn.hidden=!show;btn.textContent=on?'Értesítések kikapcsolása':'Értesítések bekapcsolása';btn.dataset.on=on?'1':''}
const server=async(action,token)=>{const r=await fetch(cfg.url,{method:'POST',body:JSON.stringify({action,token,idToken:await au.currentUser.getIdToken()})});if(!(await r.json()).ok)throw new Error('server')};
const tokenRef=async(uid,t)=>doc(db,'members',uid,'tokens',[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t)))].map(b=>b.toString(16).padStart(2,'0')).join(''));
const getTok=async()=>ready.m.getToken(ready.m.getMessaging(app),{vapidKey:cfg.vapidKey,serviceWorkerRegistration:await navigator.serviceWorker.ready});
export async function subscribe(){const uid=au.currentUser.uid,token=await getTok();await setDoc(await tokenRef(uid,token),{token,at:serverTimestamp()});await server('sub',token);localStorage.setItem(KEY,uid)}
export async function unsubscribe(){const uid=au.currentUser.uid,token=await getTok();await server('unsub',token).catch(()=>{});await deleteDoc(await tokenRef(uid,token));await ready.m.deleteToken(ready.m.getMessaging(app));localStorage.removeItem(KEY)}
btn.onclick=async()=>{const off=btn.dataset.on;
 /* az engedélykérés közvetlenül a koppintásból indul (iOS ezt megköveteli) */
 if(!off&&await Notification.requestPermission()!=='granted')return draw();
 if(!ready?.ok)return draw('Ezen az eszközön az értesítés nem érhető el.');
 btn.disabled=true;try{await(off?unsubscribe():subscribe());draw()}catch{draw('Nem sikerült, próbálja újra később.')}btn.disabled=false};
onAuthStateChanged(au,async u=>{draw();await M;
 if(!u){if(localStorage.getItem(KEY)&&ready?.ok){localStorage.removeItem(KEY);ready.m.deleteToken(ready.m.getMessaging(app)).catch(()=>{})}return}
 if(localStorage.getItem(KEY)===u.uid&&Notification.permission==='granted'&&ready?.ok)subscribe().catch(()=>{})});
