import {initializeApp,getApps} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import {getAuth,onAuthStateChanged} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import {getFirestore,collection,doc,query,orderBy,limit,onSnapshot,writeBatch} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
const D=document,H=D.documentElement;
if(H.classList.contains('gy-app')){
const app=getApps()[0]||initializeApp({
  apiKey: "AIzaSyCO8fQ8rju6U82WTbMaNn1JCstzd7lcm1o",
  authDomain: "gondviseles-web-admin.firebaseapp.com",
  projectId: "gondviseles-web-admin",
  appId: "1:617670756001:web:414dcd99e31d6e1b5052e0"
}),au=getAuth(app),db=getFirestore(app);
const st=D.createElement('style');st.textContent='#gy-bell{position:relative;width:40px;height:40px;margin:0 6px;padding:0;border:0;border-radius:50%;background:#ffffff2e;color:inherit;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;flex:none}#gy-bell svg{width:22px;height:22px}#gy-bell i{position:absolute;top:-3px;right:-3px;min-width:18px;height:18px;padding:0 4px;box-sizing:border-box;border-radius:99px;background:#e53935;color:#fff;font:800 11px/18px system-ui;text-align:center;font-style:normal;border:2px solid #fff}#gy-np{position:fixed;left:10px;right:10px;top:calc(var(--gy-top,70px) + 6px);z-index:98800;max-height:65vh;overflow:auto;padding:12px;border-radius:24px;background:#fffffff2;color:#1d2420;box-shadow:0 16px 40px #0004;-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);font:15px system-ui}#gy-np h3{margin:2px 6px 8px}#gy-np .n{padding:10px 12px;margin:6px 0;border-radius:16px;background:#f1f4f1}#gy-np .n.u{background:#e3f3e5;border-left:4px solid #2e7d32}#gy-np small{display:block;opacity:.6;margin-top:3px}#gy-np a{display:inline-block;margin-top:6px;padding:6px 14px;border-radius:99px;background:#1b6b2a;color:#fff;text-decoration:none;font-weight:700}';D.head.appendChild(st);
let bell=null,items=[],uid=null,off=null,panel=null;
const mk=()=>{if(bell||!D.body)return;const nav=D.querySelector('nav');if(!nav)return;bell=D.createElement('button');bell.id='gy-bell';bell.type='button';bell.setAttribute('aria-label','Értesítések');bell.innerHTML='<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a6 6 0 0 0-6 6v3.6L4.3 15a1 1 0 0 0 .9 1.5h13.6a1 1 0 0 0 .9-1.5L18 11.6V8a6 6 0 0 0-6-6zm0 20a3 3 0 0 0 2.8-2H9.2A3 3 0 0 0 12 22z"/></svg><i hidden></i>';bell.onclick=toggle;nav.insertBefore(bell,nav.lastElementChild);cnt()};
const cnt=()=>{if(!bell)return;const n=items.filter(x=>!x.read).length,b=bell.querySelector('i');b.hidden=!n;b.textContent=n>9?'9+':n};
function toggle(){if(panel){panel.remove();panel=null;return}
 panel=D.createElement('div');panel.id='gy-np';const h=D.createElement('h3');h.textContent='Értesítések';panel.append(h);
 if(!items.length){const p=D.createElement('p');p.textContent='Nincs értesítés.';panel.append(p)}
 items.forEach(x=>{const n=D.createElement('div');n.className='n'+(x.read?'':' u');const t=D.createElement('div');t.textContent=x.text;n.append(t);
  if(/^\/[a-z]/i.test(x.link||'')){const a=D.createElement('a');a.href=x.link;a.textContent='Megnyitás';n.append(a)}
  const s=D.createElement('small');s.textContent=x.at?x.at.toDate().toLocaleString('hu-HU'):'';n.append(s);panel.append(n)});
 D.body.append(panel);
 const un=items.filter(x=>!x.read);if(un.length){const b=writeBatch(db);un.forEach(x=>b.update(doc(db,'members',uid,'notifs',x.id),{read:true}));b.commit().catch(()=>{})}}
onAuthStateChanged(au,u=>{if(off){off();off=null}items=[];uid=u&&u.uid;
 if(!u){try{localStorage.removeItem('gy_member')}catch(e){}if(bell){bell.remove();bell=null}if(panel){panel.remove();panel=null}return}
 const go=()=>{mk();off=onSnapshot(query(collection(db,'members',u.uid,'notifs'),orderBy('at','desc'),limit(30)),s=>{items=s.docs.map(d=>({id:d.id,...d.data()}));cnt()},()=>{})};
 D.readyState==='loading'?D.addEventListener('DOMContentLoaded',go):go()});
}
