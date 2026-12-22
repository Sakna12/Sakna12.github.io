// أدوات مشتركة بين الموقع (app.js) ولوحة الإدارة (admin.js): عناصر الصفحة، الأيقونات، الرسائل، والأرقام
const $=i=>document.getElementById(i),nf=n=>Number(n).toLocaleString("ar-SA"),esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const ago=m=>m<1?"الآن":m<60?`قبل ${nf(m)} دقيقة`:m<1440?`قبل ${nf(Math.floor(m/60))} ساعة`:`قبل ${nf(Math.floor(m/1440))} يوم`;
const opt=(v,l=v)=>`<option value="${esc(v)}">${esc(l)}</option>`;
const svg=d=>`<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const I={
  pin:svg('<path d="M12 21s-7-6.200-7-11a7 7 0 0 1 14 0c0 4.800-7 11-7 11z"/><circle cx="12" cy="10" r="2.500"/>'),
  clock:svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
  user:svg('<circle cx="12" cy="8" r="4"/><path d="M4.500 21c.7-4 3.700-6.500 7.500-6.500s6.800 2.500 7.500 6.500"/>'),
  heart:svg('<path d="M12 20s-7-4.400-9-9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c-2 4.600-9 9-9 9z"/>'),
  building:svg('<path d="M6 21V4h9v17M15 9h4v12M3 21h18M9 8h3M9 12h3M9 16h3"/>'),
  towers:svg('<path d="M3 21h18M5 21V10l6-3v14M11 21V3l8 4v14M14 9h2M14 13h2M14 17h2"/>'),
  list:svg('<path d="M4 7h16M4 12h16M4 17h10"/>'),
  phone:svg('<path d="M5 4h4l2 5-2.500 1.500a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>'),
  bell:svg('<path d="M6 16V11a6 6 0 0 1 12 0v5l1.500 2h-15z"/><path d="M10 20.500a2 2 0 0 0 4 0"/>'),
  star:svg('<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.9z"/>'),
  share:svg('<circle cx="18" cy="5.500" r="2.500"/><circle cx="6" cy="12" r="2.500"/><circle cx="18" cy="18.500" r="2.500"/><path d="M8.200 10.800l7.600-4.100M8.200 13.200l7.600 4.100"/>'),
  chat:svg('<path d="M3.500 20.500l1.300-4.300A8.500 8.500 0 1 1 8 19.300z"/><path d="M9.200 8.200c-.2 3.600 3 6.800 6.600 6.600l.4-1.900-1.900-.9-1 .9c-.9-.4-1.700-1.200-2.100-2.100l.9-1-.9-1.900z"/>'),
  image:svg('<path d="M4 5h16v14H4zM4 16l5-5 4 4 2-2 5 5"/><circle cx="15.500" cy="9" r="1.300"/>'),
  next:svg('<path d="M15 6l-6 6 6 6"/>'),
  prev:svg('<path d="M9 6l6 6-6 6"/>')
};
// رسالة قصيرة داخل الصفحة، وتظهر فوق النوافذ المفتوحة أيضاً
let toastT;
function toast(m){
  const x=$("toast"),pop=!!x.showPopover;
  if(pop){if(x.matches(":popover-open"))x.hidePopover();x.showPopover()}
  x.textContent=m;x.classList.add("on");clearTimeout(toastT);
  toastT=setTimeout(()=>{x.classList.remove("on");if(pop&&x.matches(":popover-open"))x.hidePopover()},4000);
}
const KIND={office:"مكتب عقاري",marketer:"مسوّق عقاري",owner:"مالك عقار",company:"شركة عقارية"};
// أرقام عربية أو إنجليزية ← أرقام إنجليزية فقط، والجوال بصيغة 05xxxxxxxx (أو نص فارغ إن لم يكن صحيحاً)
const digits=s=>String(s).replace(/[٠-٩]/g,x=>x.charCodeAt(0)-1632).replace(/\D/g,"");
const mobile=s=>{const n="0"+digits(s).replace(/^(00)?966/,"").replace(/^0/,"");return /^05\d{8}$/.test(n)?n:""};

const HIDDEN={draft:"مسودة",pending:"بانتظار الموافقة",paused:"موقوف",rejected:"مرفوض",removed:"أزالته الإدارة",published:"انتهى ترخيص الإعلان",sold:"انتهى ترخيص الإعلان",rented:"انتهى ترخيص الإعلان"};
// الشكاوى: مشتركة بين صفحتها ولوحة الإدارة
const CMP_KIND={listing:"إعلان مخالف",advertiser:"شكوى على معلن",platform:"شكوى على سكنى",privacy:"طلب يخص بياناتي الشخصية",other:"أخرى"};
const CMP_STATE={open:"جديدة",reviewing:"قيد المراجعة",resolved:"تمت معالجتها",dismissed:"أُغلقت بدون إجراء"};
const when=t=>new Date(t).toLocaleString("ar-SA-u-ca-gregory",{dateStyle:"medium",timeStyle:"short"});
const spent=(a,b)=>{const h=Math.floor((new Date(b)-new Date(a))/36e5);return h<1?"أقل من ساعة":h<24?`${nf(h)} ساعة`:`${nf(Math.floor(h/24))} يوم`};
const timeline=c=>c.actions.map(x=>`<p><b>${CMP_STATE[x.status]}:</b> ${esc(x.note)} <small>(${when(x.at)})</small></p>`).join("")||"<p>وصلت الشكوى وتنتظر المراجعة.</p>";
// نجوم التقييم مملوءة بنسبة n من 5. label: نص يقرؤه قارئ الشاشة، وبدونه تُتجاهل النجوم
const stars=(n,label)=>`<span class="stars" style="--v:${Math.round(n/5*100)}%" ${label?`role="img" aria-label="${label}"`:'aria-hidden="true"'}>★★★★★</span>`;
const revCount=c=>c===1?"تقييم واحد":c===2?"تقييمان":c<=10?`${nf(c)} تقييمات`:`${nf(c)} تقييماً`;
const rateTxt=(n,c)=>`${nf(+(+n).toFixed(1))} من 5، ${revCount(c)}`;
const specs=rows=>`<dl class="specs">${rows.filter(r=>r[1]).map(r=>`<div><dt>${r[0]}</dt><dd>${esc(r[1])}</dd></div>`).join("")}</dl>`;
const fail=e=>{console.warn(e);toast(db.why(e))};
// يقفل الزر أثناء العمل حتى لا يتكرر الحفظ
async function busy(btn,job,label="جارٍ الحفظ…"){
  if(btn.disabled)return;
  const t=btn.textContent;btn.disabled=true;btn.textContent=label;
  try{await job()}catch(e){fail(e)}finally{btn.disabled=false;if(btn.textContent===label)btn.textContent=t}
}
// NATIVE: الموقع يعمل داخل تطبيق الجوال (Capacitor)، وليس في متصفح
const NATIVE=!!(window.Capacitor&&Capacitor.isNativePlatform&&Capacitor.isNativePlatform());
if(NATIVE)document.documentElement.classList.add("native");
