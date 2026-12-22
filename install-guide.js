(function(){
var ua=navigator.userAgent,D=document,iOS=/iPhone|iPad|iPod/.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1),AND=/Android/i.test(ua);
var mb=D.getElementById('pwa-menu-dl');
if(!(iOS||AND)||matchMedia('(display-mode: standalone)').matches||navigator.standalone===true){if(mb&&mb.parentNode)mb.parentNode.style.setProperty('display','none','important');return}
var LS=function(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){}};
var br=/GSA\//.test(ua)?'g':/CriOS|EdgiOS|FxiOS/.test(ua)?'c':/OPT\/|OPiOS|OPR\//.test(ua)?'o':navigator.brave?'b':AND?'c':'s';
var GS=iOS&&br==='g';if(GS)br='c';
// Android böngésző felismerése (a telepítési útmutató és a sáv helye böngészőnként más)
var AB=!AND?'':/SamsungBrowser/i.test(ua)?'sam':/EdgA\//.test(ua)?'edge':/OPR\/|OPT\/|Opera/.test(ua)?'opera':/Firefox\//.test(ua)?'ff':/Vivaldi/i.test(ua)?'viv':/DuckDuckGo/i.test(ua)?'ddg':/UCBrowser|UCWEB/i.test(ua)?'uc':/HuaweiBrowser/i.test(ua)?'hw':/MiuiBrowser|XiaoMi/i.test(ua)?'mi':navigator.brave?'brave':'chrome';
// alkalmazáson belüli böngésző (Messenger, Facebook, Instagram, Google app stb.): itt nem telepíthető, külső böngészőben kell megnyitni
var INAPP=/FBAN|FBAV|FB_IAB|FBIOS|Messenger|Instagram|MicroMessenger|Snapchat|TikTok|musical_ly|Bytedance|LinkedInApp|Pinterest|Twitter|Viber|KAKAOTALK|WhatsApp|GSA\//i.test(ua)||(iOS&&!/Safari\//.test(ua))||(AND&&/;\s*wv\)|\bwv\b/.test(ua));
var noBIP=AB==='ff'||AB==='ddg'; // ezek nem küldenek beforeinstallprompt eseményt
var bar=LS('igBar')||(iOS?(br==='c'?'t':'b'):(br==='o'||AB==='sam'||AB==='edge'||AB==='opera'?'b':'t'));
var old=D.getElementById('pwa-install-banner'),ICON=(old&&old.querySelector('img')||{}).src||'icon-192.png',NAME='Gyógyszertáram';
if(old)old.remove();
var BL=iOS?'#007AFF':'#1a73e8',SAFE='env(safe-area-inset-bottom,0px)';
var st=D.createElement('style');st.textContent='.ig-pop,.ig-card{position:fixed;z-index:99000;background:#fff;color:#1a1a1a;border-radius:14px;box-shadow:0 6px 22px rgba(0,0,0,.3);font:13px/1.3 -apple-system,"Segoe UI",system-ui,sans-serif;left:8px;right:8px;max-width:440px;margin:auto}'+
'.ig-pop{display:none;align-items:center;gap:8px;padding:6px 8px}.ig-pop.on{display:flex}.ig-pop img{width:34px;height:34px;border-radius:8px}.ig-pop div{flex:1;min-width:0}.ig-pop b{display:block;font-size:.8rem}.ig-pop span{font-size:.68rem;color:#555}'+
'.ig-btn{border:0;border-radius:999px;background:'+BL+';color:#fff;font-weight:700;padding:6px 13px;font-size:.78rem}'+
'.ig-top{top:var(--ig-top,0)}.ig-bot{bottom:calc(8px + '+SAFE+')}.ig-bot.ar{bottom:calc(56px + '+SAFE+')}'+
'.ig-card{display:none;padding:5px 3px 3px}.ig-card.on{display:block}.ig-row{display:flex;align-items:center;gap:2px}.ig-nav{flex:none;width:24px;height:40px;border:0;border-radius:12px;background:#eef1f4;font-size:20px;color:#333;padding:0}'+
'.ig-body{flex:1;min-width:0;display:flex;gap:7px;align-items:center}.ig-ill{flex:0 0 46%}.ig-svg{display:block;width:100%;height:auto;border-radius:8px}.ig-tx{flex:1;min-width:0}.ig-tx>b{display:block;font-size:.8rem}.ig-tx p{margin:2px 0 0;font-size:.7rem;line-height:1.28;color:#444}'+
'.ig-h{font-size:.66rem;font-weight:700;color:#555;padding:0 8px 2px}.ig-foot{display:flex;align-items:center;justify-content:space-between;padding:3px 8px 0}.ig-alt{min-width:104px;font-size:.62rem;color:#777}.ig-dots{display:flex;gap:4px}.ig-dots i{font-style:normal;width:18px;height:18px;border-radius:50%;background:#dde2e7;color:#555;font-size:.62rem;line-height:18px;text-align:center}.ig-dots i.on{background:'+BL+';color:#fff}'+
'.ig-x{background:#222;color:#fff;border:0;border-radius:999px;font-size:.74rem;font-weight:700;padding:7px 13px;white-space:nowrap}.ig-pop .ig-x{background:none;color:#888;font-size:22px;font-weight:400;padding:0 2px}'+
'.ig-arr{position:fixed;z-index:99001;display:none;flex-direction:column;align-items:center;gap:2px;pointer-events:none}.ig-arr.on{display:flex}.ig-ch{font-size:46px;line-height:1;color:#e53935;animation:igb .85s ease-in-out infinite;text-shadow:0 0 6px #fff,0 0 16px rgba(255,255,255,.9);filter:drop-shadow(0 0 8px rgba(229,57,53,.95))}.ig-ic{width:46px;height:46px;box-sizing:border-box;border:3px solid #e53935;border-radius:50%;background:rgba(255,255,255,.96);display:grid;place-items:center;animation:igpulse 1.4s ease-out infinite}.ig-ic svg{width:24px;height:24px}@keyframes igpulse{0%{box-shadow:0 0 0 0 rgba(229,57,53,.6)}70%{box-shadow:0 0 0 15px rgba(229,57,53,0)}100%{box-shadow:0 0 0 0 rgba(229,57,53,0)}}@keyframes igb{0%,100%{transform:translateY(0) scale(1);opacity:1}50%{transform:translateY(var(--d,12px)) scale(1.3);opacity:.55}}.ig-ring{animation:igp 1.2s infinite}@keyframes igp{50%{opacity:.25}}@media(prefers-reduced-motion:reduce){.ig-ch,.ig-ic,.ig-ring,.ig-mk{animation:none}}'+
'.ig-bg{display:none;position:fixed;left:0;right:0;top:var(--ig-top,0);bottom:0;z-index:98900;background:#3b3f45;flex-direction:column;align-items:center;box-sizing:border-box;font:13px/1.3 -apple-system,system-ui,sans-serif}.ig-bg.on{display:flex}.ig-or{margin:6px 0 0;font-size:.7rem;color:#c9ced6;letter-spacing:.08em}.ig-lbl{margin:0 0 6px;font-size:.78rem;font-weight:700;color:#fff;text-align:center}.ig-steps{position:absolute;right:8px;top:50%;transform:translateY(-50%);display:flex;flex-direction:column;gap:10px;z-index:2}.ig-steps i{box-sizing:border-box;width:30px;height:30px;border:2px solid rgba(255,255,255,.9);border-radius:50%;color:#fff;font:700 .8rem/26px -apple-system,system-ui,sans-serif;font-style:normal;text-align:center;background:transparent;transition:background .2s,color .2s}.ig-steps i.on{background:#fff;color:#3b3f45}.ig-intro{position:fixed;inset:0;z-index:99500;display:none;align-items:center;justify-content:center;padding:24px;background:rgba(0,0,0,.62)}.ig-intro.on{display:flex}.ig-intro div{max-width:340px;background:#fff;color:#1a1a1a;border-radius:20px;padding:22px 20px 18px;text-align:center;font:15px/1.5 -apple-system,system-ui,sans-serif;box-shadow:0 14px 40px rgba(0,0,0,.4)}.ig-intro p{margin:0 0 16px}.ig-intro button{display:inline-flex;align-items:center;gap:8px;border:0;border-radius:999px;background:#007AFF;color:#fff;font-weight:700;font-size:.9rem;padding:11px 20px}.ig-cap{color:#fff;font:700 .85rem/1.35 -apple-system,system-ui,sans-serif;text-align:center;margin-top:8px;min-height:2.7em;max-width:340px}.ig-toast{position:fixed;left:12px;right:12px;bottom:calc(86px + env(safe-area-inset-bottom,0px));max-width:380px;margin:auto;z-index:99600;display:none;align-items:center;gap:10px;background:#222;color:#fff;border-radius:14px;padding:11px 14px;font:13px/1.4 -apple-system,"Segoe UI",system-ui,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.4)}.ig-toast.on{display:flex}.ig-toast span{flex:1}.ig-toast button{border:0;background:none;color:#8ab4f8;font-weight:700;font-size:13px;padding:2px 4px}.ig-vbtn{display:none;align-items:center;justify-content:center;gap:12px;border:0;border-radius:999px;background:linear-gradient(135deg,#007AFF,#0a5fd6);color:#fff;font:800 1.02rem/1.25 -apple-system,system-ui,sans-serif;padding:16px 24px;max-width:300px;text-align:left;box-shadow:0 0 0 4px rgba(255,255,255,.16),0 12px 28px rgba(0,122,255,.45);-webkit-tap-highlight-color:transparent}.ig-vbtn:active{transform:scale(.97)}.ig-vbtn svg{flex:none;width:34px;height:34px}.ig-bg:not(.vplay){justify-content:center}.ig-bg:not(.vplay) .ig-vbtn{display:inline-flex}.ig-bg:not(.vplay) .ig-or,.ig-bg:not(.vplay) .ig-lbl,.ig-bg:not(.vplay) .ig-vw,.ig-bg:not(.vplay) .ig-cap,.ig-bg:not(.vplay) .ig-steps{display:none}.ig-vw{position:relative;flex:1;min-height:0;aspect-ratio:400/802;max-width:100%;box-sizing:border-box}.ig-vi{position:absolute;inset:0;border:6px solid #1c1c1e;border-radius:24px;box-sizing:border-box;overflow:hidden;box-shadow:0 6px 18px rgba(0,0,0,.25)}.ig-ctl{position:absolute;left:calc(100% + 8px);top:50%;transform:translateY(-50%);display:flex;flex-direction:column;gap:10px;z-index:3}.ig-cb{width:40px;height:40px;border:0;border-radius:50%;background:#7a8089;color:#fff;display:grid;place-items:center;padding:0;box-shadow:0 3px 10px rgba(0,0,0,.35);-webkit-tap-highlight-color:transparent}.ig-cb:active{transform:scale(.93)}.ig-cb svg{width:20px;height:20px;display:block}.ig-pp .i-play,.ig-mu .i-off{display:none}.ig-pp.paused .i-play,.ig-mu.muted .i-off{display:block}.ig-pp.paused .i-pause,.ig-mu.muted .i-on{display:none}.ig-vw video{width:100%;height:100%;display:block;object-fit:cover}.ig-mk{position:absolute;border:3px solid #e53935;box-sizing:border-box;transform:translate(-50%,-50%);display:none;animation:igp 1.2s infinite;pointer-events:none}'+
'.ig-ic{position:relative}.ig-l1w{position:absolute;top:50%;transform:translateY(-50%);display:flex;flex-direction:column;gap:4px;width:150px}.ig-l1w.l{right:calc(100% + 13px);align-items:flex-end}.ig-l1w.r{left:calc(100% + 13px);align-items:flex-start}.ig-l1w.a{top:auto;bottom:calc(100% + 14px);left:50%;transform:translateX(-50%);align-items:center}.ig-l1{white-space:nowrap;background:#e53935;color:#fff;border:2px solid #fff;border-radius:999px;padding:5px 11px;font:800 .8rem/1.2 -apple-system,"Segoe UI",system-ui,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.4)}.ig-l0i{display:block;width:150px;box-sizing:border-box;border:2px solid #fff;border-radius:9px;overflow:hidden;background:#fff;box-shadow:0 4px 14px rgba(0,0,0,.4)}.ig-l0i .ig-svg,.ig-ic .ig-l0i svg{display:block;width:100%;height:auto;border-radius:0}.ig-pn{display:none;position:fixed;z-index:99000;left:8px;right:8px;max-width:440px;margin:auto;flex-direction:column;gap:3px;box-sizing:border-box;padding:2px 0 0;font-family:-apple-system,"Segoe UI",system-ui,sans-serif}.ig-pn.on{display:flex}.ig-ph{display:flex;align-items:center;gap:8px;min-height:30px}.ig-ph .ig-x{padding:5px 13px}.ig-pt{flex:1;min-width:0;text-align:center;color:#fff;font-weight:800;font-size:.9rem;letter-spacing:.06em}.ig-hint{display:flex;align-items:center;gap:8px;box-sizing:border-box;background:#e53935;color:#fff;border:2px solid #fff;border-radius:14px;padding:5px 8px;font:700 .86rem/1.3 -apple-system,"Segoe UI",system-ui,sans-serif;box-shadow:0 6px 18px rgba(0,0,0,.35);visibility:hidden;opacity:0;transform:translateY(-8px);transition:opacity .35s ease,transform .35s ease,visibility 0s linear .35s}.ig-hint.on{visibility:visible;opacity:1;transform:none;transition:opacity .35s ease,transform .35s ease,visibility 0s}.ig-hi{flex:none;width:22px;height:22px;border-radius:50%;background:#fff;display:grid;place-items:center}.ig-hi svg{width:15px;height:15px}.ig-htx{flex:1;min-width:0}.ig-hill{flex:0 0 32%;border:2px solid #fff;border-radius:9px;overflow:hidden;background:#fff}.ig-hill .ig-svg{border-radius:0}.ig-pn.vp .ig-hill{display:none}.ig-pn.vp .ig-hint{padding:4px 8px;font-size:.76rem;line-height:1.25;border-radius:11px}.ig-pn.vp .ig-hi{width:20px;height:20px}.ig-pn.vp .ig-hi svg{width:14px;height:14px}.ig-pn.vp{gap:4px}html.ig-nonav nav{display:none!important}.ig-pn.tt{gap:3px}.ig-pn.tt .ig-hi{display:none}.ig-pn.tt .ig-hill{flex-basis:27%}.ig-pn.tt .ig-hint{padding:3px 7px;gap:7px}.ig-alt2{align-self:center;font-size:.68rem;color:#c9ced6;text-decoration:underline;padding:2px 8px}.ig-hint.pl,.ig-l1.pl{animation:igpl .9s ease-out}@keyframes igpl{0%{scale:1;box-shadow:0 0 0 0 rgba(255,255,255,.95),0 6px 18px rgba(0,0,0,.35)}40%{scale:1.05;box-shadow:0 0 0 9px rgba(255,255,255,.4),0 6px 18px rgba(0,0,0,.35)}100%{scale:1;box-shadow:0 0 0 16px rgba(255,255,255,0),0 6px 18px rgba(0,0,0,.35)}}@media(prefers-reduced-motion:reduce){.ig-hint{transition:none;transform:none}.ig-hint.pl,.ig-l1.pl{animation:none}}.ig-it{margin:0 0 12px;font:800 1.02rem/1.28 -apple-system,"Segoe UI",system-ui,sans-serif;color:#111;letter-spacing:.01em}.ig-info{display:flex;align-items:flex-start;gap:9px;text-align:left;font-size:.88rem;line-height:1.4;color:#333}.ig-info svg{flex:none;width:22px;height:22px;margin-top:1px}.ig-intro button{max-width:100%;justify-content:center;text-align:center}.ig-intro button span{text-align:center}'+
'.ig-bt{display:none;align-self:center;align-items:center;justify-content:center;flex-wrap:wrap;gap:8px;margin-top:6px}.ig-bg.vplay .ig-bt{display:flex}.ig-pipb,.ig-redb{border:0;border-radius:999px;background:#fff;color:#1a1a1a;font:700 .76rem/1.2 -apple-system,system-ui,sans-serif;padding:8px 14px;box-shadow:0 3px 10px rgba(0,0,0,.35)}.ig-redb{background:#e53935;color:#fff}.ig-pipnote{display:none;position:absolute;inset:0;z-index:1;align-items:center;justify-content:center;text-align:center;padding:14px;background:#1c1c1e;color:#fff;font:700 .85rem/1.4 -apple-system,system-ui,sans-serif}.ig-bg.pip .ig-pipnote{display:flex}.ig-bg.pip .ig-mk{display:none!important}.ig-pf{display:none;position:fixed;z-index:99100;left:11px;top:calc(max(env(safe-area-inset-top,0px),59px) + 2px);width:183px;height:370px;box-sizing:border-box;background:#e53935;border:3px solid #b71c1c;border-radius:18px;color:#fff;text-align:center;font:800 .8rem/1.3 -apple-system,system-ui,sans-serif;pointer-events:none;overflow:hidden}.ig-pf.on{display:block}.ig-pf b,.ig-pf i{position:absolute;left:0;display:flex;align-items:center;justify-content:center;box-sizing:border-box;font-style:normal;font-weight:800}.ig-pf b{top:0;width:110px;height:220px;padding:0 12px}.ig-pf i{right:0;bottom:0;height:140px;padding:0 14px;opacity:0;transition:opacity .4s}.ig-pf.tip i{opacity:1}.ig-pn.nohints .ig-hint,.ig-pn.nohints .ig-alt2{display:none}.ig-bg.red .ig-bt-alt{display:none}';
st.textContent+='.ig-pop,.ig-ext{z-index:12000}.ig-pop .ig-x{min-width:34px;min-height:34px}';
D.head.appendChild(st);
// ---- SVG kellékek ----
function R(x,y,w,h,r,f,s){return'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+(f||'none')+'"'+(s?' stroke="'+s+'" stroke-width="1.2"':'')+'/>'}
function T(x,y,t,z,f,a,w){z=z||10;return'<text x="'+x+'" y="'+y+'" font-size="'+z+'" fill="'+(f||'#222')+'" text-anchor="'+(a||'start')+'"'+(w?' font-weight="700"':'')+'>'+t.split('|').map(function(s,i){return'<tspan x="'+x+'" dy="'+(i?z*1.15:0)+'">'+s+'</tspan>'}).join('')+'</text>'}
function C(x,y,r,f){return'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+f+'"/>'}
function ring(x,y,r){return'<circle class="ig-ring" cx="'+x+'" cy="'+y+'" r="'+r+'" fill="none" stroke="#e53935" stroke-width="3"/>'}
function box(x,y,w,h){return'<rect class="ig-ring" x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="7" fill="none" stroke="#e53935" stroke-width="3"/>'}
function g(x,y,p,c,s){s=s||1.2;return'<g transform="translate('+x+','+y+') scale('+s+')" fill="none" stroke="'+(c||'#333')+'" stroke-width="'+(1.8/s)+'" stroke-linecap="round" stroke-linejoin="round">'+p+'</g>'}
function ic(p,c){return'<svg width="15" height="15" viewBox="-10 -10 20 20" style="vertical-align:-3px" fill="none" stroke="'+(c||'#333')+'" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+p+'</svg>'}
function S(i,bg){return'<svg class="ig-svg" viewBox="0 0 240 80">'+R(0,0,240,80,0,bg||'#e9ecef')+i+'</svg>'}
var SH='<path d="M-3.5-3H-5a2.2 2.2 0 0 0-2.2 2.2V6.5A2.5 2.5 0 0 0-4.7 9H4.7a2.5 2.5 0 0 0 2.5-2.5V-.8A2.2 2.2 0 0 0 5-3H3.5M0 4.5V-9M-3.5-5.5L0-9l3.5 3.5"/>',
PL='<rect x="-7" y="-7" width="14" height="14" rx="3.5"/><path d="M0-3.5v7M-3.5 0h7"/>',CV='<path d="M-7-2.5L0 4l7-6.5"/>',
CP='<rect x="-6" y="-3" width="9" height="11" rx="2"/><path d="M-3-6h6.5a2 2 0 0 1 2 2V5"/>',BM='<path d="M-4.5-7h9v14l-4.5-3.5-4.5 3.5z"/>',
GL='<circle cx="-4.5" cy="1" r="3.5"/><circle cx="4.5" cy="1" r="3.5"/><path d="M-1 .5h2"/>',ST='<path d="M0-8l2.4 5 5.4.7-4 3.8 1 5.4L0 4l-4.8 2.9 1-5.4-4-3.8 5.4-.7z"/>',
LP='<circle cx="-4" cy="-5" r="3"/><path d="M-4-6.5v3M-5.5-5h3M1-5h7M-7 0h15M-7 5h15"/>',DC='<rect x="-5" y="-6" width="10" height="13" rx="2"/><path d="M-2 0l2 2 3-4"/>',
RM='<rect x="-6" y="-7" width="12" height="14" rx="2.5"/><path d="M-3-3h6M-3 0h6M-3 3h3"/>',SR='<circle cx="-1.5" cy="-1.5" r="5"/><path d="M2 2l5 5"/>',
DH='<circle cx="-5" r="1.6" fill="#fff"/><circle r="1.6" fill="#fff"/><circle cx="5" r="1.6" fill="#fff"/>',DV='<circle cy="-5" r="1.6" fill="#333"/><circle r="1.6" fill="#333"/><circle cy="5" r="1.6" fill="#333"/>',
BK='<path d="M2-6l-6 6 6 6"/>',FW='<path d="M-2-6l6 6-6 6"/>',BOOK='<path d="M0-4v11M0-4C-2-6-6-6-9-5v11c3-1 7-1 9 1 2-2 6-2 9-1V-5C6-6 2-6 0-4z"/>',TABS='<rect x="-7" y="-4" width="11" height="11" rx="2.5"/><path d="M-4-7h8a3 3 0 0 1 3 3v8"/>',LINES='<path d="M-6-3h12M-6 0h8M-6 3h5"/>',RELOAD='<path d="M5-2a5 5 0 1 0 1 4M5-6v4h-4"/>';
function HOME(){return S([20,78,136].map(function(x){return R(x,10,36,36,9,'#fff')}).join('')+'<image href="'+ICON+'" x="188" y="10" width="36" height="36"/>'+ring(206,28,27)+T(206,62,NAME,9,'#222','middle'),'#cfe0f0')}
function steps(){var L=steps0();if(AND&&AB==='sam')L.push({t:'Ha hibát jelez',d:'Ha a végén „Nem sikerült letölteni” üzenetet kap: frissítse a Samsung Internetet és a Google Play Áruházat, majd próbálja újra – vagy nyissa meg az oldalt Chrome-ban.',s:S(R(30,16,180,48,10,'#fff')+T(120,36,'Nem sikerült letölteni',10,'#c62828','middle',1)+T(120,53,'Frissítés, majd újra',8.5,'#444','middle'))});return L}
function steps0(){
 var top=bar==='t';
 var HM='<path d="M-7 1L0-6 7 1M-5 0v7h4v-4h2v4h4V0"/>',TN='<path d="M-6-2h7M4-2h2M-6 3h2M0 3h6"/><circle cx="3" cy="-2" r="1.6"/><circle cx="-2" cy="3" r="1.6"/>',DVW='<circle cy="-5" r="1.6" fill="#fff"/><circle r="1.6" fill="#fff"/><circle cy="5" r="1.6" fill="#fff"/>',MENUBG='#f6f4fb';
 var AL={t:'Menüpont kiválasztása',l:'Telepítés és parancsikon',d:'Görgess lefelé, és koppints a <b>Telepítés és parancsikon</b> pontra (régebbi Chrome: <b>Alkalmazás telepítése</b>).',m:'Koppints a <b>⋮</b> gombra a '+(top?'jobb felső':'jobb alsó')+' sarokban.'};
 if(AB==='sam')AL={t:'Hozzáadás a kezdőképernyőhöz',l:'Hozzáadás ehhez',d:'Koppints a <b>Hozzáadás ehhez</b> (vagy <b>Oldal hozzáadása</b>) pontra, majd válaszd a <b>Kezdőképernyő</b> lehetőséget. Ha a menü lapozható (régebbi verzió), húzd oldalra, amíg meglátod. Ha a címsor mellett megjelenik a <b>Telepítés</b> ikon, arra is koppinthatsz.',m:'Koppints a <b>≡</b> menügombra a '+(top?'jobb felső':'jobb alsó')+' sarokban.'};
 else if(AB==='edge')AL={t:'Hozzáadás a telefonhoz',l:'Hozzáadás a telefonhoz',d:'Koppints a <b>Hozzáadás a telefonhoz</b> (vagy <b>Telepítés</b>) pontra.',m:'Koppints a <b>⋯</b> gombra az alsó sávban.'};
 else if(AB==='opera')AL={t:'Hozzáadás a kezdőképernyőhöz',l:'Kezdőképernyő',d:'Koppints a <b>Hozzáadás a kezdőképernyőhöz</b> pontra.',m:'Koppints a <b>⋮</b> gombra a '+(top?'jobb felső':'jobb alsó')+' sarokban.'};
 else if(AB==='ff')AL={t:'Telepítés',l:'Telepítés',d:'Koppints a <b>Telepítés</b> pontra (régebbi Firefoxban: <b>Hozzáadás a kezdőképernyőhöz</b>).',m:'Koppints a <b>⋮</b> gombra a jobb felső sarokban.'};
 if(AND&&AB==='ddg')return[{t:'Nyisd meg másik böngészőben',d:'A DuckDuckGo nem tud webalkalmazást telepíteni. Nyisd meg az oldalt <b>Chrome</b>-ban vagy <b>Samsung Internet</b>-ben, és ott folytasd.',s:S(R(30,20,180,40,10,'#fff')+T(120,45,'Megnyitás másik böngészőben',9.5,'#222','middle')+box(34,24,172,32))}];
 if(AND){return[
 {t:'Menü megnyitása',d:AL.m,s:S(top?R(0,0,240,34,0,'#1b1b1d')+g(16,17,HM,'#fff',1)+R(30,6,120,22,11,'#3b3b3e')+g(42,17,TN,'#fff',.9)+T(54,20,'gyogyszertarorgovany.hu',7,'#fff')+g(166,17,'<path d="M0-6v12M-6 0h12"/>','#fff',1)+R(181,10,14,14,4,'none','#fff')+T(188,20,'43',7,'#fff','middle')+g(222,17,DVW,'#fff',1)+ring(222,17,14)+R(0,34,240,46,0,'#d5dae0'):R(6,6,228,22,11,'#dfe3e8')+T(120,21,'gyogyszertarorgovany.hu',10,'#555','middle')+R(6,54,228,22,11,'#dfe3e8')+g(222,65,DV,'#333',1)+ring(222,65,13))},
 {t:AL.t,d:AL.d,s:S(R(66,2,170,76,10,MENUBG,'#ccc')+T(76,16,'Fordítás…',8.5)+T(76,30,'Olvasási mód megjelenítése…',8.5)+T(76,45,AL.l,8.5,'#111',0,1)+T(76,61,'Asztali webhely',8.5)+R(214,52,12,12,2,'none','#222')+box(70,34,162,16))},
 {t:'Megerősítés',d:'A megjelenő ablakban koppints a <b>Telepítés</b> (vagy <b>Hozzáadás</b>) gombra.',s:S(R(14,4,212,72,14,'#f9f9fe','#ddd')+T(24,20,'Alkalmazás telepítése',10,'#111')+'<image href="'+ICON+'" x="24" y="27" width="22" height="22"/>'+T(54,37,NAME+' –',8,'#111')+T(54,46,'Gondviselés Gyógyszertár',8,'#111')+T(54,56,'gyogyszertarorgovany.hu',6.5,'#555')+T(130,69,'Mégse',8.5,'#1a73e8')+T(180,69,'Telepítés',8.5,'#1a73e8','start',1)+box(172,58,50,15))},
 {t:'Hozzáadás',d:'Ha a rendszer megkérdezi: „Felveszi a kezdőképernyőre?”, koppints a <b>Hozzáadás</b> gombra.',s:S(R(14,4,212,74,14,'#f2f2f0','#ddd')+T(24,19,'Felveszi a kezdőképernyőre?',9,'#111',0,1)+R(22,25,196,30,8,'#e4e4e4')+'<image href="'+ICON+'" x="108" y="27" width="16" height="16"/>'+T(120,51,NAME,6.5,'#555','middle')+T(66,70,'Mégse',9,'#111','middle',1)+T(170,70,'Hozzáadás',9,'#111','middle',1)+box(124,58,92,16))},
 {t:'Kész!',d:'Az ikont a főképernyőn találod.',s:HOME()}]}
 var s1=top?S(R(6,6,228,26,13,'#d1d1d6')+T(120,23,'gyogyszertarorgovany.hu',11,'#333','middle')+g(214,19,SH,'#333',1)+ring(214,19,15)+R(6,40,228,34,8,'#dfe3e8')):
  br==='b'?S(R(6,6,228,26,13,'#1c1c1e')+T(120,23,'gyogyszertarorgovany.hu',11,'#fff','middle')+R(0,40,240,40,0,'#2c2c2e')+g(24,60,BK,'#fff')+g(71,60,SH,'#fff',1)+ring(71,60,15)+g(118,60,'<path d="M0-7v14M-7 0h14"/>','#fff',1)+R(158,53,14,14,3,'none','#fff')+g(211,60,DH,'#fff'),'#555'):
  S(R(6,4,228,24,12,'#1c1c1e')+T(120,20,'gyogyszertarorgovany.hu',11,'#fff','middle')+g(24,16,LINES,'#fff',.9)+g(216,16,RELOAD,'#fff',.9)+R(6,36,228,40,20,'#f2f2f7','#c7c7cc')+g(32,56,BK)+g(75,56,FW,'#bbb')+g(117,56,SH)+ring(117,56,15)+g(161,56,BOOK)+g(205,56,TABS));
 var it={s:[[CP,'Másolás'],[BM,'Hozzáadás|ehhez:|Könyvjelzők'],[GL,'Hozzáadás az|olvasási|listához']],c:[[CP,'Másolás'],[LP,'Hozzáadás az|Olvasólistá-|hoz'],[ST,'Hozzáadás a|könyvjelzők-|höz']],b:[[CP,'Másolás'],[DC,'Tiszta|hivatkozás|másolása'],[RM,'Olvasó mód|átkapcsolása']]}[br==='c'?'c':br==='s'?'s':'b'].concat([[CV,'Továbbiak|megtekintése']]);
 var s2=S(R(4,2,232,76,14,'#f2f2f7','#c7c7cc')+it.map(function(a,n){var x=32+n*57;return C(x,26,16,'#e5e5ea')+g(x,26,a[0],'#333',1.1)+T(x,52,a[1],7.5,'#333','middle')}).join('')+ring(203,26,19));
 var s3=S(R(4,2,232,76,14,'#f2f2f7','#c7c7cc')+T(14,22,'Keresés az oldalon',10.5)+g(216,18,SR,'#333',.9)+'<path d="M14 29H226M14 55H226" stroke="#d1d1d6"/>'+T(14,46,'Főképernyőhöz adás',10.5,'#111',0,1)+g(216,42,PL,'#333',.9)+T(14,70,'Nyomtatás',10.5)+box(8,32,224,20));
 var s4=S(R(4,2,232,76,14,'#f2f2f7','#c7c7cc')+T(14,18,'Mégse',10,BL)+T(120,18,'Főképernyőhöz adás',10,'#111','middle',1)+T(226,18,'Hozzáadás',10,BL,'end',1)+box(168,6,62,16)+'<image href="'+ICON+'" x="12" y="28" width="24" height="24"/>'+R(42,28,184,24,6,'#fff')+T(50,44,NAME,10.5)+T(14,70,'Megnyitás webalkalmazásként',9)+R(190,60,32,16,8,'#34c759')+C(214,68,6,'#fff'));
 return[{t:'Megosztás',d:'Koppints a '+ic(SH)+' <b>Megosztás</b> ikonra '+(top?'a címsor jobb szélén.':'az alsó sávban. Egyszerűsített nézetben: <b>⋯</b> gomb.'),s:s1},
 {t:'Továbbiak',d:'A panel alján koppints a '+ic(CV)+' <b>Továbbiak megtekintése</b> gombra.',s:s2},
 {t:'Főképernyőhöz adás',d:'A listán válaszd a '+ic(PL)+' <b>Főképernyőhöz adás</b> sort (görgess, ha nem látod).',s:s3},
 {t:'Hozzáadás',d:'Hagyd bekapcsolva a <b>Megnyitás webalkalmazásként</b> kapcsolót, majd: <b>Hozzáadás</b>.',s:s4},
 {t:'Kész!',d:'Az ikon a főképernyőn van, onnan nyisd meg.',s:HOME()}]}
// ---- Felület ----
var pop=D.createElement('div');pop.className='ig-pop';pop.setAttribute('role','dialog');pop.innerHTML='<img src="'+ICON+'" alt=""><div><b>Töltse le alkalmazásunkat!</b><span>Gyorsabb elérés a főképernyőről</span></div><button class="ig-btn" type="button">Letöltés</button><button class="ig-x" type="button" aria-label="Bezárás">&times;</button>';
var GLOBE='<svg class="gl" viewBox="0 0 24 24" fill="none" stroke="#333" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>',
EXTI='<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><path d="M15 3h6v6"/><path d="M10 14L21 3"/></svg>';
var st2=D.createElement('style');st2.textContent='.ig-ext{display:none;position:fixed;z-index:99000;left:8px;right:8px;max-width:440px;margin:auto;top:var(--ig-top,0);background:#fff;color:#1a1a1a;border-radius:14px;box-shadow:0 6px 22px rgba(0,0,0,.3);padding:12px 38px 12px 12px;font:13px/1.35 -apple-system,"Segoe UI",system-ui,sans-serif}.ig-ext.on{display:block}.ig-ext .r{display:flex;gap:10px;align-items:center}.ig-ext .gl{flex:none;width:28px;height:28px}.ig-ext .r b{font-size:.9rem;line-height:1.3}.ig-ext .xb{position:absolute;top:4px;right:6px;width:30px;height:30px;border:0;background:none;font-size:22px;line-height:1;color:#666}.ig-ext .go{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;margin-top:10px;border:0;border-radius:999px;background:'+BL+';color:#fff;font-weight:700;font-size:.85rem;padding:11px 14px}.ig-ext .go svg{flex:none;width:18px;height:18px}.ig-ext .hint{display:none;margin:9px 2px 0;font-size:.75rem;line-height:1.45;color:#444}.ig-ext .hint.on{display:block}.ig-ext .cp{display:block;width:100%;margin:9px 0 0;border:1.5px solid '+BL+';background:#fff;color:'+BL+';border-radius:999px;padding:9px 12px;font-weight:700;font-size:.78rem}';D.head.appendChild(st2);
var ext=D.createElement('div');ext.className='ig-ext';ext.setAttribute('role','dialog');ext.setAttribute('aria-label','Megnyitás böngészőben');
ext.innerHTML='<button class="xb" type="button" aria-label="Bezárás">&times;</button><div class="r">'+GLOBE+'<b>Az alkalmazáshoz nyissa meg az oldalt egy böngészőben</b></div><button class="go" type="button">'+EXTI+'<span>Megnyitás az alapértelmezett böngészőben</span></button><div class="hint"></div>';
D.body.appendChild(ext);
st2.textContent+='.ig-ext{z-index:12000}';
var extLeft=false;D.addEventListener('visibilitychange',function(){if(D.hidden)extLeft=true});addEventListener('pagehide',function(){extLeft=true});
function copyLink(btn){ // tartalék: a hivatkozás vágólapra másolása, hogy bármelyik böngészőbe beilleszthető legyen
 var u=location.href,done=function(){btn.textContent='Hivatkozás másolva – illessze be a böngészőbe'};
 function fb(){try{var t=D.createElement('textarea');t.value=u;t.setAttribute('readonly','');t.style.cssText='position:fixed;top:0;left:0;opacity:0';D.body.appendChild(t);t.select();t.setSelectionRange(0,u.length);D.execCommand('copy');D.body.removeChild(t);done()}catch(e){btn.textContent='Másolja ki a hivatkozást a címsorból'}}
 try{if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(u).then(done,fb);else fb()}catch(e){fb()}
}
function openExt(){ // az oldal megnyitása a telefon alapértelmezett böngészőjében (iOS-en az alkalmazások ezt gyakran blokkolják: ilyenkor útmutató + másolás)
 var u=location.href,h=ext.querySelector('.hint');extLeft=false;h.classList.remove('on');
 try{
  if(AND){var m=u.match(/^(https?):\/\/([^\/]+)([^#]*)/);if(m)location.href='intent://'+m[2]+m[3]+'#Intent;scheme='+m[1]+';action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;S.browser_fallback_url='+encodeURIComponent(u)+';end'}
  else location.href='x-safari-'+u;
 }catch(e){}
 setTimeout(function(){
  if(extLeft)return;
  h.innerHTML='<b>Ha nem nyílt meg automatikusan:</b><br>1. Koppintson a '+(AND?'<b>⋮</b> menüre':'<b>⋯</b> (vagy a Megosztás) ikonra')+' az alkalmazás sarkában.<br>2. Válassza a <b>„Megnyitás böngészőben”</b>'+(AND?'':' (Safariban)')+' pontot.<br>Vagy másolja ki a hivatkozást, és illessze be a böngésző címsorába.<button type="button" class="cp">Hivatkozás másolása</button>';
  var cp=h.querySelector('.cp');cp.onclick=function(){copyLink(cp)};
  h.classList.add('on');
 },1200);
}
ext.querySelector('.go').onclick=openExt;
ext.querySelector('.xb').onclick=function(){ext.classList.remove('on');LS('igPopX',String(Date.now()))};
var card=D.createElement('div');card.className='ig-card';card.setAttribute('role','dialog');card.setAttribute('aria-label','Telepítési útmutató');
var arr=D.createElement('div');arr.className='ig-arr';
var intro=D.createElement('div');intro.className='ig-intro';intro.innerHTML='<div><h2 class="ig-it">KÖVESSE A MEGJELENŐ UTASÍTÁSOKAT A LETÖLTÉSHEZ!</h2><p class="ig-info"><svg viewBox="0 0 24 24" fill="none" stroke="#007AFF" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 11v6"/><circle cx="12" cy="7.6" r="1.1" fill="#007AFF" stroke="none"/></svg><span>Az Apple Inc. webalkalmazásokra vonatkozó korlátozásai miatt 4 lépésben végezhető el a telepítés.</span></p><button type="button"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7 10l5 5 5-5M4 20h16"/></svg><span>A LETÖLTÉS lépéseinek megtekintése</span></button></div>';
D.body.appendChild(intro);
var introGo=false;
function toTop(){ // az oldal tetejére ugrik, hogy a böngésző címsora a teljes (nem összecsukott) méretben jelenjen meg
 try{window.scrollTo({top:0,left:0,behavior:'instant'})}catch(e){try{window.scrollTo(0,0)}catch(e2){}}
 D.documentElement.scrollTop=0;if(D.body)D.body.scrollTop=0;
}
intro.addEventListener('click',function(){ // a képernyő bármely pontjára koppintva
 if(introGo)return;introGo=true;intro.classList.remove('on');toTop();
 if(bgOn){bg.classList.add('on');playVideo()} // a koppintás pillanatában indul a videó és a lebegő ablak (iOS csak így engedi)
 setTimeout(function(){introGo=false;open()},180); // a címsor kibomlása után számoljuk ki az elrendezést
});
var bgOn=iOS&&br!=='g',bg=D.createElement('div');bg.className='ig-bg';
bg.innerHTML='<div class="ig-lbl">▶ Videós bemutató az alkalmazás telepítéséhez</div><div class="ig-vw"><div class="ig-vi"><video loop playsinline preload="none" poster="install-guide.jpg?v=20261111" data-src="install-guide.mp4?v=20261111"></video><div class="ig-mk"></div><div class="ig-pipnote">A videó a lebegő ablakban van lejátszva.<br>Közben végezze el a lépéseket!</div></div><div class="ig-ctl"><button type="button" class="ig-cb ig-pp"><svg class="i-play" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg><svg class="i-pause" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z" fill="currentColor"/></svg></button><button type="button" class="ig-cb ig-mu"><svg class="i-on" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.6l5 4.5V5L7.6 9.5z" fill="currentColor"/><path d="M15.8 8.6a5 5 0 0 1 0 6.8M18.4 6a8.6 8.6 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg><svg class="i-off" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.6l5 4.5V5L7.6 9.5z" fill="currentColor"/><path d="M16 9.5l5 5M21 9.5l-5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button></div></div><div class="ig-cap"></div><div class="ig-or">— vagy —</div><div class="ig-bt"><button type="button" class="ig-pipb"></button><button type="button" class="ig-redb"></button><a class="ig-alt2 ig-bt-alt" href="#"></a></div><div class="ig-steps"><i>1</i><i>2</i><i>3</i><i>4</i><i>5</i></div><button type="button" class="ig-vbtn"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#fff"/><path d="M10 7.8l6.2 4.2-6.2 4.2z" fill="#007AFF"/></svg><span>Megnézem a videós útmutatót!</span></button>';
var vid=bg.querySelector('video'),mk=bg.querySelector('.ig-mk'),raf,stepEls=bg.querySelectorAll('.ig-steps i'),capEl=bg.querySelector('.ig-cap'),curStep=-1,STX=['1. Koppintson a Megosztás ikonra','2. Koppintson a „Továbbiak megtekintése” gombra','3. Válassza a „Főképernyőhöz adás” sort','4. Koppintson a „Hozzáadás” gombra','5. Kész! Az ikon a főképernyőn található'];vid.muted=false;
// [kezdet,vég (mp), középpont x,y, szélesség,magasság (arány), kör?, minden böngészőre?] — mindig csak az éppen kattintandó elem van jelölve
var TIP=[30,38]; // másodperc [mettől, meddig]: ekkor látszik a „dupla koppintással kinagyíthatja” szöveg a piros keretben
var K=[[0,40.9,.49,.946,.17,.085,1,0],[40.9,57.9,.808,.905,.2,.098,1,1],[57.9,62.9,.5,.903,.93,.062,0,1],[62.9,70.6,.81,.046,.3,.06,0,1],[74.8,94.5,.16,.085,.24,.117,1,1]];
function tick(){var t=vid.currentTime,k=null,sn=t<40.9?0:t<57.9?1:t<62.9?2:t<71?3:4;if(sn!==curStep){curStep=sn;capEl.textContent=STX[sn];for(var q=0;q<stepEls.length;q++)stepEls[q].className=q===sn?'on':''}K.forEach(function(a){if(t>=a[0]&&t<a[1]&&(a[7]||br==='s'))k=a});fr.classList.toggle('tip',t>=TIP[0]&&t<TIP[1]);var m=mk.style;if(k){m.display='block';m.left=k[2]*100+'%';m.top=k[3]*100+'%';m.width=k[4]*100+'%';m.height=k[5]*100+'%';m.borderRadius=k[6]?'50%':'14px'}else m.display='none';raf=requestAnimationFrame(tick)}
function playVideo(){curStep=-1;if(!vid.getAttribute('src')){vid.setAttribute('src',vid.getAttribute('data-src'));try{vid.load()}catch(e){}}if(vid.currentTime>=1){try{vid.currentTime=0}catch(e){}}bg.classList.add('vplay');if(bar!=='t')hn.classList.add('vp');if(hn.classList.contains('on'))fitPanel();vid.muted=false;var pp=vid.play();enterPip();if(pp&&pp.then)pp.then(function(){if(!inPip())enterPip()},function(){vid.muted=true;ctlSync();var p2=vid.play();if(p2&&p2.then)p2.then(function(){if(!inPip())enterPip()},function(){bg.classList.remove('vplay')})});cancelAnimationFrame(raf);tick()}
bg.querySelector('.ig-vbtn').onclick=function(){playVideo()};
function preloadVid(){if(!bgOn||vid.getAttribute('src'))return;vid.preload='auto';vid.setAttribute('src',vid.getAttribute('data-src'));try{vid.load()}catch(e){}}

// ---- Lebegő (Picture-in-Picture) lejátszó: a videó a telepítés lépései közben is látszik ----
var fr=D.createElement('div');fr.className='ig-pf';fr.setAttribute('aria-hidden','true');fr.innerHTML='<b>Finoman húzza IDE a videó lebegő ablakát!</b><i>Az ablakon gyors dupla koppintással kinagyíthatja a videót.</i>';
var pipB=bg.querySelector('.ig-pipb');
function inPip(){return vid.webkitPresentationMode==='picture-in-picture'||D.pictureInPictureElement===vid}
function enterPip(){try{if(inPip())return true;if(vid.webkitSetPresentationMode&&(!vid.webkitSupportsPresentationMode||vid.webkitSupportsPresentationMode('picture-in-picture'))){vid.webkitSetPresentationMode('picture-in-picture');return true}if(vid.requestPictureInPicture){var p=vid.requestPictureInPicture();if(p&&p.catch)p.catch(function(){});return true}}catch(e){}return false}
function exitPip(){try{if(vid.webkitPresentationMode==='picture-in-picture')vid.webkitSetPresentationMode('inline');else if(D.pictureInPictureElement===vid&&D.exitPictureInPicture)D.exitPictureInPicture().catch(function(){})}catch(e){}}
function pipSync(){var on=inPip();bg.classList.toggle('pip',on);fr.classList.toggle('on',on);pipB.textContent=on?'Vissza a lejátszóhoz':'Lebegő ablak indítása'}
pipB.onclick=function(){if(inPip()){exitPip();return}if(!enterPip())toast('Ez a böngésző nem támogatja a lebegő lejátszót.',4000)};
['webkitpresentationmodechanged','enterpictureinpicture','leavepictureinpicture'].forEach(function(n){vid.addEventListener(n,pipSync)});pipSync();
var ppB=bg.querySelector('.ig-pp'),muB=bg.querySelector('.ig-mu');
function ctlSync(){ppB.classList.toggle('paused',vid.paused);muB.classList.toggle('muted',vid.muted);ppB.setAttribute('aria-label',vid.paused?'Lejátszás':'Szünet');muB.setAttribute('aria-label',vid.muted?'Hang bekapcsolása':'Némítás')}
ppB.onclick=function(){if(vid.paused){var p=vid.play();if(p&&p.catch)p.catch(function(){})}else vid.pause()};
muB.onclick=function(){vid.muted=!vid.muted;ctlSync()};
['play','pause','volumechange'].forEach(function(n){vid.addEventListener(n,ctlSync)});ctlSync();
var redB=bg.querySelector('.ig-redb'),redOn=false;
redB.onclick=function(){showRed(!redOn,false)};
bg.querySelector('.ig-vi').addEventListener('click',function(){if(vid.paused){var p=vid.play();if(p&&p.catch)p.catch(function(){})}enterPip()}); // a videóra koppintva is lebegő ablakba kerül
bg.querySelector('.ig-bt-alt').onclick=function(e){e.preventDefault();bar=bar==='t'?'b':'t';LS('igBar',bar);open()};
function showRed(on,fx){ // a fejléc (Bezárás), a nyíl és az animációk mindig látszanak; csak a lépés-kártyák opcionálisak
 redOn=on;stopHints();D.documentElement.classList.toggle('ig-nonav',bar==='b');setTop();bg.classList.toggle('red',on);
 buildPanel();if(bg.classList.contains('vplay')&&bar!=='t')hn.classList.add('vp');hn.classList.toggle('nohints',!on);
 placePanel();hn.classList.add('on');arr.classList.add('on');fitPanel();placeLabel();startHints();if(fx)introFx();
 redB.textContent=on?'Lépések elrejtése':'Lépések megjelenítése';
 bg.querySelector('.ig-bt-alt').textContent=bar==='t'?'Alul van a címsor?':'Felül van a címsor?';
}
D.body.appendChild(pop);D.body.appendChild(bg);D.body.appendChild(fr);D.body.appendChild(card);D.body.appendChild(arr);
// ---- iOS: piros lépésről-lépésre panel (a lapozós útmutató helyett) ----
var hintsOn=bgOn,hn=D.createElement('div'),ht=null,hto=[],hs=[];
hn.className='ig-pn';D.body.appendChild(hn);
var idx=0,auto=true,tm,jt,list=[],defer=window.__bip||null,arrowOn=true;
function setTop(){var n=D.querySelector('nav'),h=n?n.getBoundingClientRect().bottom:0;D.documentElement.style.setProperty('--ig-top',Math.max(h,0)+'px')}
function bump(){clearInterval(tm);if(auto)tm=setInterval(function(){go(idx+1)},4300)}
function render(){
 var s=list[idx];
 card.innerHTML='<div class="ig-h">Az alkalmazás telepítése lépésről lépésre</div><div class="ig-row"><button class="ig-nav" aria-label="Előző">&#8249;</button><div class="ig-body" aria-live="polite"><div class="ig-ill">'+s.s+'</div><div class="ig-tx"><b>'+(idx+1)+'. '+s.t+'</b><p>'+s.d+'</p></div></div><button class="ig-nav" aria-label="Következő">&#8250;</button></div><div class="ig-foot"><a class="ig-alt" href="#">'+(iOS&&br!=='g'?(bar==='t'?'Alul van a címsor?':'Felül van a címsor?'):'')+'</a><span class="ig-dots">'+list.map(function(_,n){return'<i class="'+(n===idx?'on':'')+'">'+(n+1)+'</i>'}).join('')+'</span><button class="ig-x" type="button">Bezárás &times;</button></div>';
 var b=card.querySelectorAll('.ig-nav');b[0].onclick=function(){bump();go(idx-1)};b[1].onclick=function(){bump();go(idx+1)};
 card.querySelector('.ig-x').onclick=close;
 var al=card.querySelector('.ig-alt');al.onclick=function(e){e.preventDefault();if(!al.textContent)return;bar=bar==='t'?'b':'t';LS('igBar',bar);open()};
 arr.classList.toggle('on',arrowOn&&card.classList.contains('on'));
}
function go(n){idx=(n+list.length)%list.length;render()}
function stopHints(){clearInterval(ht);for(var q=0;q<hto.length;q++)clearTimeout(hto[q]);hto=[];hn.classList.remove('on');var l=arr.querySelector('.ig-l1');for(q=0;q<hs.length;q++){hs[q].classList.remove('on');hs[q].classList.remove('pl')}if(l)l.classList.remove('pl')}
function placePanel(){hn.style.top='';hn.style.bottom='';if(bar==='b')hn.style.top='var(--ig-top,0px)';else hn.style.bottom='calc(8px + '+SAFE+')'}
function fitPanel(){var on=hn.classList.contains('on'),ph=on?hn.offsetHeight:0;bg.style.padding=bar==='b'?(on?ph+8:8)+'px 10px 136px':'46px 10px calc('+(on?ph+16:16)+'px + '+SAFE+')'}
function placeLabel(){ // „0. Koppints erre:” + ábra az ikon előtt; ha nincs hely, mellé/fölé kerül
 var l=arr.querySelector('.ig-l1w');if(!l||!arr.classList.contains('on'))return;
 l.className='ig-l1w l';var r=l.getBoundingClientRect();
 if(r.left<6){l.className='ig-l1w r';r=l.getBoundingClientRect();if(r.right>innerWidth-6)l.className='ig-l1w a'}}
function buildPanel(){
 hn.classList.remove('vp');hn.classList.toggle('tt',bar==='t');
 function it(ic,tx,svg){return'<div class="ig-hint"><span class="ig-hi"><svg viewBox="-10 -10 20 20" fill="none" stroke="#333" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+ic+'</svg></span><span class="ig-htx">'+tx+'</span><div class="ig-hill">'+svg+'</div></div>'}
 function ALT(){return'<a class="ig-alt2" href="#">'+(bar==='t'?'Alul van a címsor?':'Felül van a címsor?')+'</a>'}
 hn.innerHTML='<div class="ig-ph"><span class="ig-pt">KÖVESSE A LÉPÉSEKET!</span><button type="button" class="ig-x">Bezárás &times;</button></div>'
  +(bar==='t'?ALT():'')
  +it(CV,'2. Koppints az oldal alján a „Továbbiak” lehetőségre!',list[1].s)
  +it(PL,'3. Majd keresd meg a „Főképernyőhöz adás” lehetőséget!',list[2].s)
  +it('<path d="M-6 0l4 4 8-8"/>','4. Hagyd bekapcsolva a kapcsolót, majd koppints a „Hozzáadás” gombra!',list[3].s)
  +(bar==='t'?'':ALT());
 hs=hn.querySelectorAll('.ig-hint');
 hn.querySelector('.ig-x').onclick=close;
 hn.querySelector('.ig-alt2').onclick=function(e){e.preventDefault();bar=bar==='t'?'b':'t';LS('igBar',bar);open()};
}
function startHints(){ // 1. azonnal; 2–4. egymás után 2,5 mp-enként; utána másodpercenként egy-egy elem pulzál, növekvő sorrendben
 stopHintTimers();
 for(var i=0;i<3;i++)(function(i){hto.push(setTimeout(function(){hs[i].classList.add('on')},2500*(i+1)))})(i);
 hto.push(setTimeout(function(){var c=0;ht=setInterval(function(){
  var n=c++%4,nh=hn.classList.contains('nohints'),t=nh?(n?null:arr.querySelector('.ig-l1')):(n?hs[n-1]:arr.querySelector('.ig-l1'));if(!t)return;
  t.classList.remove('pl');void t.offsetWidth;t.classList.add('pl');
  setTimeout(function(){t.classList.remove('pl')},950)},1000)},8500));
}
function stopHintTimers(){clearInterval(ht);for(var q=0;q<hto.length;q++)clearTimeout(hto[q]);hto=[]}
function introFx(){ // az 1. lépés (megosztás ikon) középről, nagyban úszik a helyére
 if(!hintsOn||!arr.classList.contains('on')||!arr.animate||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 var a=arr.getBoundingClientRect(),w=arr.querySelector('.ig-l1w'),L=a.left,R=a.right,T=a.top,B=a.bottom;
 if(w){var q=w.getBoundingClientRect();L=Math.min(L,q.left);R=Math.max(R,q.right);T=Math.min(T,q.top);B=Math.max(B,q.bottom)}
 var k=1.55,ox=a.left+a.width/2,oy=a.top+a.height/2,dx=innerWidth/2-ox-k*((L+R)/2-ox),dy=innerHeight/2-oy-k*((T+B)/2-oy),f='translate('+dx+'px,'+dy+'px) scale('+k+')';
 try{arr.animate([{transform:f,easing:'linear',offset:0},{transform:f,easing:'cubic-bezier(.5,0,.2,1)',offset:.42},{transform:'none',offset:1}],{duration:2400})}catch(e){}}
var opened=false;
function hide(){clearInterval(tm);clearTimeout(jt);stopHints();if(D.documentElement.classList.contains('ig-nonav')){D.documentElement.classList.remove('ig-nonav');setTop()}bg.classList.remove('on','vplay','pip');fr.classList.remove('on','tip');redOn=false;exitPip();vid.pause();ctlSync();cancelAnimationFrame(raf);card.classList.remove('on');arr.classList.remove('on')}
function close(){hide();if(opened){opened=false;try{if(history.state&&history.state.ig)history.back()}catch(e){}}}
addEventListener('popstate',function(){if(opened){opened=false;hide()}});
addEventListener('resize',function(){if(hn.classList.contains('on')){setTop();placePanel();fitPanel();placeLabel()}else if(card.classList.contains('on'))setTop()});
function fit(){card.style.minHeight='';var h=0,i;for(i=0;i<list.length;i++){idx=i;render();h=Math.max(h,card.offsetHeight)}card.style.minHeight=h+'px';idx=0;render();
 if(bgOn)bg.style.padding=bar==='b'?(h+8)+'px 10px 112px':'46px 10px calc('+(h+16)+'px + '+SAFE+')'}
function open(){
 pop.classList.remove('on');clearInterval(tm);clearTimeout(jt);stopHints();list=steps();idx=0;arrowOn=br!=='g';setTop();
 auto=!matchMedia('(prefers-reduced-motion: reduce)').matches;var tp=bar==='b';
 card.className=hintsOn?'ig-card':'ig-card on '+(tp?(arrowOn&&!bgOn?'ig-bot ar':'ig-top'):'ig-bot');
 if(bgOn){bg.classList.toggle('rev',bar!=='b');bg.classList.add('on');preloadVid();if(!bg.classList.contains('vplay')||vid.paused)playVideo()}
 var up=bar==='t';var chv='<span class="ig-ch">'+(up?'\u25B2':'\u25BC')+'</span>',icn=iOS?'<span class="ig-ic">'+(hintsOn?'<span class="ig-l1w"><span class="ig-l1">'+(up?'Koppintson erre fent:':'Koppintson alul erre:')+'</span><span class="ig-l0i">'+list[0].s+'</span></span>':'')+'<svg viewBox="-10 -10 20 20" fill="none" stroke="#333" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+SH+'</svg></span>':'';arr.innerHTML=up?chv+icn:icn+chv;arr.style.setProperty('--d',up?'-12px':'12px');
 arr.style.cssText=(up?'--d:-12px;top:2px;right:'+(iOS?(GS?'59px':'20px'):'8px'):'--d:12px;bottom:calc(2px + '+SAFE+');'+(AND?'right:8px':'left:'+(br==='b'?'27%':'47%')));
 if(hintsOn){showRed(redOn,true)}else{render();fit()}
 if(!opened){opened=true;try{history.pushState({ig:1},'')}catch(e){}}
 if(!hintsOn)tm=setInterval(function(){if(auto)go(idx+1)},4300);
 // alsó sávos böngészőnél a panel pár mp múlva a fejléc alá ugrik (a megosztási panel ne takarja)
 if(tp&&arrowOn&&!bgOn)jt=setTimeout(function(){card.className='ig-card on ig-top'},3500);
 card.onpointerdown=bump;var x0;card.ontouchstart=function(e){x0=e.touches[0].clientX};card.ontouchend=function(e){var dx=e.changedTouches[0].clientX-x0;if(Math.abs(dx)>40){bump();go(idx+(dx<0?1:-1))}};
}
pop.querySelector('.ig-x').onclick=function(){pop.classList.remove('on');LS('igPopX',String(Date.now()))}; // kiikszelés után 12 óráig nem jelenik meg újra
var toastEl=D.createElement('div');toastEl.className='ig-toast';D.body.appendChild(toastEl);
var waiting=false,waitT=null,toastT=null;
function toast(html,ms,onGuide){
 toastEl.innerHTML='<span>'+html+'</span>'+(onGuide?'<button type="button">Útmutató</button>':'');
 toastEl.classList.add('on');clearTimeout(toastT);toastT=setTimeout(function(){toastEl.classList.remove('on')},ms||4000);
 if(onGuide)toastEl.querySelector('button').onclick=function(){toastEl.classList.remove('on');onGuide()};
}
function nativePrompt(){
 var p=defer;defer=null;window.__bip=null;pop.classList.remove('on');toastEl.classList.remove('on');
 try{p.prompt();if(p.userChoice)p.userChoice.then(function(c){if(c&&c.outcome==='accepted')LS('gyInstalled','1')})}catch(e){open()}
}
function start(){ // rendszerszintű telepítési ablak, ha elérhető; a lépéses útmutató csak végső tartalék
 if(INAPP){pop.classList.remove('on');setTop();ext.classList.add('on');return}
 if(defer){nativePrompt();return}
 if(iOS&&br!=='g'){pop.classList.remove('on');preloadVid();intro.classList.add('on');return}
 if(AND&&br!=='g'&&!noBIP){
  pop.classList.remove('on');
  if(waiting)return;
  waiting=true;toast('Telepítési ablak megnyitása…',3600);
  waitT=setTimeout(function(){ // a böngésző nem jelezte, hogy telepíthető
   waiting=false;toastEl.classList.remove('on');
   if(LS('gyInstalled'))toast('Az alkalmazás már telepítve van – keresse a főképernyőn: Gyógyszertáram.',5000,open);
   else open();
  },AB==='sam'?6500:3500);
  return;
 }
 open();
}
pop.querySelector('.ig-btn').onclick=start;
addEventListener('beforeinstallprompt',function(e){e.preventDefault();defer=e;if(waiting){waiting=false;clearTimeout(waitT);nativePrompt()}else if(AND&&card.classList.contains('on')){toast('Most már telepíthető – koppintson ide a telepítéshez.',12000,function(){close();nativePrompt()})}});
addEventListener('appinstalled',function(){LS('gyInstalled','1');pop.classList.remove('on');close()});
function consent(){try{var d=JSON.parse(localStorage.getItem('gyogyszertar_cookie_v3'));return!!(d&&d.ts&&(d.ver||1)===(window.GY_COOKIE_VER||1)&&Date.now()-d.ts<31536e6)}catch(e){return false}}
function reveal(){if(popOff)return;if(Date.now()-parseInt(LS('igPopX')||'0',10)<432e5)return;setTimeout(function(){setTop();pop.className='ig-pop on ig-top'},1200)}
consent()?reveal():addEventListener('cookieConsentDecided',reveal,{once:true});
var ck=D.getElementById('check'),popWas=false,popOff=false;if(ck)ck.addEventListener('change',function(){if(ck.checked){popWas=pop.classList.contains('on');pop.classList.remove('on');if(card.classList.contains('on')||hn.classList.contains('on'))close()}else if(popWas&&!popOff){popWas=false;pop.classList.add('on')}});
var extWas=false;if(ck)ck.addEventListener('change',function(){if(ck.checked){extWas=ext.classList.contains('on');ext.classList.remove('on')}else if(extWas&&!popOff){extWas=false;ext.classList.add('on')}});
if(mb)mb.addEventListener('click',function(e){e.preventDefault();var c=D.getElementById('check');if(c)c.checked=false;popOff=true;popWas=false;pop.classList.remove('on');start()});
if(/[?&]app=1/.test(location.search))setTimeout(start,600);
if(/[?&]igdebug/.test(location.search))(function(){ // diagnosztika: az oldal címéhez fűzd hozzá: ?igdebug=1
 var o=D.createElement('pre');o.style.cssText='position:fixed;z-index:2147483000;left:6px;right:6px;bottom:6px;max-height:70vh;overflow:auto;margin:0;padding:10px;background:#111;color:#9f9;font:11px/1.35 monospace;border-radius:10px;white-space:pre-wrap';D.body.appendChild(o);
 function p(t){o.textContent+=t+'\n'}
 p('UA: '+ua);p('Böngésző: '+(AND?AB:iOS?br:'?')+' | alkalmazásbeli böngésző: '+INAPP+' | HTTPS: '+(location.protocol==='https:'));
 p('telepített módban fut: '+(matchMedia('(display-mode: standalone)').matches));
 p('Service Worker támogatás: '+('serviceWorker' in navigator));
 if(navigator.serviceWorker)navigator.serviceWorker.getRegistration().then(function(r){p('SW regisztráció: '+(r?('igen, aktív='+!!r.active+', scope='+r.scope):'NINCS'));p('SW irányítja az oldalt: '+!!navigator.serviceWorker.controller)});
 p('beforeinstallprompt eddig: '+(defer?'megjött':'még nem'));addEventListener('beforeinstallprompt',function(){p('beforeinstallprompt MEGJÖTT')});
 var ml=D.querySelector('link[rel="manifest"]');p('manifest link: '+(ml?ml.href:'NINCS'));
 if(ml)fetch(ml.href,{cache:'no-store'}).then(function(r){p('manifest HTTP: '+r.status+' '+(r.headers.get('content-type')||''));return r.json()}).then(function(m){p('name: '+m.name+' | start_url: '+m.start_url+' | display: '+m.display);(m.icons||[]).forEach(function(ic){var u=new URL(ic.src,ml.href).href,im=new Image();im.onload=function(){p('ikon OK '+im.naturalWidth+'x'+im.naturalHeight+' ('+ic.purpose+') '+u)};im.onerror=function(){p('ikon HIBA: '+u)};im.src=u})}).catch(function(e){p('manifest HIBA: '+e)});
})();
})();
