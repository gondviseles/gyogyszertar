import {getApps} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import {getAuth,onAuthStateChanged} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import {getFirestore,doc,getDoc,setDoc,collection,onSnapshot,serverTimestamp} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
const app=getApps()[0],au=getAuth(app),db=getFirestore(app),$=i=>document.getElementById(i);
const el=(t,p,x,c)=>{const e=document.createElement(t);if(x)e.textContent=x;if(c)e.className=c;p.append(e);return e};
const svg=(d,c)=>`<svg class="${c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const GIFT='<path d="M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7C9 7 7 6 7 4.500S10 2 12 7c2-5 5-4 5-2.500S15 7 12 7"/>';
el('style',document.head,`html.gy-app .gy-set{display:none}body:not(.okc) #me{display:none!important}.hg{display:grid;grid-template-columns:1fr 1fr;gap:10px}.ho{font:inherit;color:inherit;background:#fff;border:0;border-radius:18px;padding:10px;box-shadow:0 4px 14px #0f3d1a1f;display:flex;flex-direction:column;align-items:center;gap:6px}main .ho{width:100%;border-radius:18px;background:#fff;color:#1d2420;margin:0}.ho i{width:96px;height:96px;border-radius:50%;border:3px solid #e9a93a;display:grid;place-items:center;overflow:hidden}.ho img{width:100%;height:100%;object-fit:contain}.hi{width:44px;color:#9aa29d}.ho span{border:1.5px solid var(--g);border-radius:99px;padding:1px 12px;font-weight:700;font-size:14px}.ho b{font-size:14px;line-height:1.25}.ho.no i,.ho.no img{opacity:.45}.ho.no span{color:#777;border-color:#999}.he{grid-column:1/-1;color:#8b938e;text-align:center;padding:14px}.he svg{width:56px}.hx{position:fixed;inset:0;margin:auto;height:max-content;border:0;border-radius:24px;padding:18px;width:min(92vw,400px);max-height:80vh;overflow:auto;box-sizing:border-box;text-align:center}.hx button{font:inherit;padding:10px 24px;border-radius:99px;border:0;background:#1b6b2a;color:#fff}.hx::backdrop{background:#0007}.hx p{white-space:pre-wrap;text-align:left}.hx svg,.hx img{max-width:200px;width:100%}`);
let terms={version:1,text:'Betöltés…'},base='',offers=[],points=0,uid=null,off=[],ok=false,done,n=0;
window.husegOk=new Promise(r=>done=r);
const dlg=el('dialog',document.body,'','hx');
const open=f=>{dlg.textContent='';f();el('button',dlg,'Bezárás').onclick=()=>dlg.close();dlg.showModal()};
const read=()=>open(()=>{el('h3',dlg,'Szabályzat (ÁFF)');el('p',dlg,terms.text)});
document.addEventListener('click',e=>{if(e.target.closest('[data-aff]')){e.preventDefault();read()}});
const main=document.querySelector('main');
const gate=el('div',main,'','c');gate.hidden=true;
el('h2',gate,'Frissült a szabályzat');el('p',gate,'A hűségpontok használatához fogadja el a feltételeket.');
const gt=el('p',gate);gt.style.cssText='white-space:pre-wrap;text-align:left;max-height:40vh;overflow:auto';
const yes=el('button',gate,'Elolvastam és elfogadom'),msg=el('p',gate);
el('button',gate,'Kilépés').onclick=()=>$('out').click();
const set=el('div',main,'','c gy-set');el('h3',set,'Beállítások');const rb=el('button',set,'Szabályzat elolvasása');rb.type='button';rb.dataset.aff='';
let susp=false;const sus=el('div',main,'','c');sus.hidden=true;el('h2',sus,'A fiókja fel van függesztve');el('p',sus,'A hűségpontok felülete most nem érhető el. Kérjük, érdeklődjön a gyógyszertárban.');el('button',sus,'Kilépés').onclick=()=>$('out').click();
const box=document.createElement('div');box.className='c';el('h3',box,'Hűségajánlatok');const grid=el('div',box,'','hg');
$('me').firstElementChild.after(box);
const draw=()=>{grid.textContent='';if(!offers.length){const e=el('div',grid,'','he');e.innerHTML=svg(GIFT,'');el('div',e,'Jelenleg nincsenek beváltható hűségajánlatok');return}
 offers.forEach(o=>{const can=points>=o.points,b=el('button',grid,'','ho'+(can?'':' no'));b.type='button';const i=el('i',b);
  if(/^data:image\//.test(o.img||'')){const m=el('img',i);m.src=o.img;m.alt=''}else i.innerHTML=svg(GIFT,'hi');
  el('span',b,(can?'':'🔒 ')+o.points+' pont');el('b',b,o.title);
  b.onclick=()=>open(()=>{el('h3',dlg,o.title);el('p',dlg,can?'Mutassa fel ezt a kódot a gyógyszertárban a beváltáshoz.':'Még '+(o.points-points)+' pont hiányzik.');if(can)el('div',dlg).innerHTML=$('qr').innerHTML})})};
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
onSnapshot(doc(db,'legal','szabalyzat'),async s=>{terms=s.exists()?s.data():{version:1,text:await fallback()};check();if(ask){ask=false;read()}},async()=>{terms={version:1,text:await fallback()};check()});
onAuthStateChanged(au,u=>{off.forEach(f=>f());off=[];uid=null;lock();susp=false;sus.hidden=true;if(!u)return;
 off=[onSnapshot(doc(db,'members',u.uid),s=>{if(!s.exists())return;points=s.data().points;draw();const was=susp;susp=!!s.data().suspended;sus.hidden=!susp;if(susp){uid=u.uid;n++;lock()}else if(!uid||was){uid=u.uid;check()}}),
  onSnapshot(collection(db,'rewards'),s=>{offers=s.docs.map(d=>d.data()).sort((a,b)=>a.points-b.points);draw()},()=>draw())]});
