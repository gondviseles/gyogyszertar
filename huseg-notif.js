import {initializeApp,getApps} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import {getAuth,onAuthStateChanged} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import {getFirestore,collection,doc,query,orderBy,limit,onSnapshot,writeBatch,deleteDoc} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
const D=document,H=D.documentElement;
if(H.classList.contains('gy-app')){
const app=getApps()[0]||initializeApp({
  apiKey: "AIzaSyCO8fQ8rju6U82WTbMaNn1JCstzd7lcm1o",
  authDomain: "gondviseles-web-admin.firebaseapp.com",
  projectId: "gondviseles-web-admin",
  appId: "1:617670756001:web:414dcd99e31d6e1b5052e0"
}),au=getAuth(app),db=getFirestore(app);
const st=D.createElement('style');st.textContent='#gy-bell{position:relative;width:40px;height:40px;margin:0 6px;padding:0;border:0;border-radius:50%;background:#ffffff2e;color:inherit;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;flex:none}#gy-bell svg{width:22px;height:22px}#gy-bell i{position:absolute;top:-3px;right:-3px;min-width:18px;height:18px;padding:0 4px;box-sizing:border-box;border-radius:99px;background:#e53935;color:#fff;font:800 11px/18px system-ui;text-align:center;font-style:normal;border:2px solid #fff}#gy-np{position:fixed;left:10px;right:10px;top:calc(var(--gy-top,70px) + 6px);z-index:98800;max-height:65vh;overflow:auto;padding:12px;border-radius:24px;background:#fffffff2;color:#1d2420;box-shadow:0 16px 40px #0004;-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);font:15px system-ui}#gy-np h3{margin:2px 6px 8px}#gy-np .n{padding:10px 12px;margin:6px 0;border-radius:16px;background:#f1f4f1}#gy-np .n.u{background:#e3f3e5;border-left:4px solid #2e7d32}#gy-np small{display:block;opacity:.6;margin-top:3px}#gy-np a{display:inline-block;margin-top:6px;padding:6px 14px;border-radius:99px;background:#1b6b2a;color:#fff;text-decoration:none;font-weight:700}';D.head.appendChild(st);const s2=D.createElement('style');s2.textContent='#gy-np{background:#eef1ef!important}#gy-np .n{display:flex;gap:10px;align-items:flex-start;padding:12px;margin:8px 0;border-radius:20px;background:#fff!important;border:0!important;box-shadow:0 2px 10px #0002;position:relative}#gy-np .n.u::after{content:"";position:absolute;top:12px;right:12px;width:9px;height:9px;border-radius:50%;background:#2979ff}#gy-np .ic{flex:none;width:38px;height:38px;border-radius:10px;background:linear-gradient(135deg,#1b6b2a,#43a047);color:#fff;font:800 26px/38px system-ui;text-align:center}#gy-np .bd{flex:1;min-width:0}#gy-np .tp{display:flex;justify-content:space-between;gap:8px;padding-right:14px;font-size:13px}#gy-np .tp small{margin:0;opacity:.55}#gy-np .tx{margin-top:2px;font-size:15px;line-height:1.35;word-break:break-word}';D.head.appendChild(s2);
const s3=D.createElement('style');s3.textContent='#gy-np img.ic{background:none;object-fit:cover}#gy-np .n{touch-action:pan-y;transition:opacity .2s}#gy-np .tr{flex:none;align-self:flex-end;width:34px;height:34px;padding:7px;border:0;border-radius:50%;background:#fdecea;color:#e53935;cursor:pointer}#gy-np .tr svg{display:block;width:20px;height:20px}';D.head.appendChild(s3);
let rd=new Set(),bell=null,items=[],uid=null,off=null,panel=null;
const mk=()=>{if(bell||!D.body)return;bell=D.getElementById('gy-bell')||(window.gyMkBell&&window.gyMkBell());if(bell){window.gyBellClick=toggle;cnt()}};
const all=()=>[...(window.gySysNotes?.()||[]),...items];
const cnt=()=>{const n=all().filter(x=>!x.read&&!rd.has(x.id)).length;try{localStorage.setItem('gy_ncnt',String(n))}catch(e){}window.gyBellCount&&window.gyBellCount(n)};
const ago=t=>{if(!t)return'';const m=Math.max(0,Math.round((Date.now()-t.toMillis())/6e4));return m<1?'most':m<60?m+' perce':m<1440?Math.round(m/60)+' órája':Math.round(m/1440)+' napja'};
const saveRd=()=>{try{localStorage.setItem('gy_nread',JSON.stringify([...rd].slice(-200)))}catch(e){}};
let hold=0,want=new URLSearchParams(location.search).has('ertesitesek');
window.gyOpenNotifs=()=>{hold=Date.now()+1200;mk();if(bell&&!panel)toggle()};
const shut=()=>{if(Date.now()<hold)return;if(panel){panel.remove();panel=null}};
const away=e=>{const t=e.target;if(panel&&!(t instanceof Node&&(panel.contains(t)||bell?.contains(t))))shut()};
['pointerdown','touchmove','wheel','scroll'].forEach(n=>D.addEventListener(n,away,{capture:true,passive:true}));
D.addEventListener('keydown',e=>{if(e.key==='Escape')shut()});['blur','hashchange','pagehide','resize'].forEach(n=>addEventListener(n,shut));
function toggle(){if(panel){shut();return}
 panel=D.createElement('div');panel.id='gy-np';const h=D.createElement('h3');h.textContent='Értesítések';panel.append(h);
 if(!all().length){const p=D.createElement('p');p.textContent='Nincs értesítés.';panel.append(p)}
 const un=all().filter(x=>!x.read&&!rd.has(x.id));
 all().forEach(x=>{const isU=un.includes(x),n=D.createElement('div');n.className='n'+(isU?' u':'');
  const ic=D.createElement('img');ic.className='ic';ic.src='/icon-192.png';ic.alt='';const bd=D.createElement('div');bd.className='bd';
  const tp=D.createElement('div');tp.className='tp';const tt=D.createElement('b');tt.textContent=x.title||'Gondviselés Gyógyszertár';const tm=D.createElement('small');tm.textContent=ago(x.at);tp.append(tt,tm);
  const tx=D.createElement('div');tx.className='tx';tx.textContent=x.text;bd.append(tp,tx);
  if(/^(\/|#|https:\/\/)/.test(x.link||'')){const a=D.createElement('a');a.href=x.link;if(/^https:/.test(x.link)){a.target='_blank';a.rel='noopener'}a.textContent='Megnyitás';bd.append(a)}
  n.append(ic,bd);panel.append(n);
  const del=async()=>{n.style.opacity='.4';try{await deleteDoc(doc(db,'members',uid,'notifs',x.id));items=items.filter(y=>y.id!==x.id);n.remove();cnt();if(panel&&!panel.querySelector('.n')){const p=D.createElement('p');p.textContent='Nincs értesítés.';panel.append(p)}}catch(e){n.style.opacity='';n.style.transform=''}};
  const tr=D.createElement('button');tr.type='button';tr.className='tr';tr.setAttribute('aria-label','Értesítés törlése');tr.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>';tr.onclick=del;if(!x.sys)n.append(tr);
  let x0=null,y0=0,dx=0;n.addEventListener('touchstart',e=>{x0=e.touches[0].clientX;y0=e.touches[0].clientY;dx=0},{passive:true});
  n.addEventListener('touchmove',e=>{if(x0===null)return;const mx=e.touches[0].clientX-x0;if(Math.abs(mx)>Math.abs(e.touches[0].clientY-y0)){dx=Math.min(0,mx);n.style.transform='translateX('+dx+'px)'}},{passive:true});
  n.addEventListener('touchend',()=>{x0=null;if(dx<-100&&!x.sys)del();else n.style.transform=''})});
 D.body.append(panel);
 un.forEach(x=>rd.add(x.id));saveRd();cnt();
 if(un.some(x=>!x.sys)){const b=writeBatch(db);un.filter(x=>!x.sys).forEach(x=>b.update(doc(db,'members',uid,'notifs',x.id),{read:true}));b.commit().catch(()=>{})}}
const auto=setInterval(()=>{if(!want)return clearInterval(auto);mk();if(bell&&uid&&items.length){want=false;clearInterval(auto);history.replaceState(history.state,'',location.pathname);setTimeout(window.gyOpenNotifs,900)}},300);setTimeout(()=>clearInterval(auto),15000);
onAuthStateChanged(au,u=>{if(off){off();off=null}items=[];try{rd=new Set(JSON.parse(localStorage.getItem('gy_nread')||'[]'))}catch(e){}uid=u&&u.uid;
 if(!u){try{localStorage.removeItem('gy_member')}catch(e){}try{localStorage.removeItem('gy_ncnt')}catch(e){}bell=null;window.gyBellClick=null;if(panel){panel.remove();panel=null}window.gyGuestBell?.();return}
 const go=()=>{mk();off=onSnapshot(query(collection(db,'members',u.uid,'notifs'),orderBy('at','desc'),limit(30)),s=>{items=s.docs.map(d=>({id:d.id,...d.data()}));cnt()},()=>{})};
 D.readyState==='loading'?D.addEventListener('DOMContentLoaded',go):go()});
}
