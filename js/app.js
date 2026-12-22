// منطق الواجهة: العروض، الفلاتر، تفاصيل الإعلان، المفضلة، المكاتب، المسوقون والملاك، حسابي وإضافة الإعلانات والمشاريع
// boot: حالة تحميل البيانات (loading أو ok أو error)، me: رقم الدخول، mine: حساب المعلن المسجّل
let deal="sale",cat="all",favs=new Set(),dirKind="offices",dirFilter="all",st={v:"explore"},boot="loading",me=null,mine=null;
// myRevs: تقييمات الداخل برقمه حسب المعلن، myName: اسمه في القاعدة (مشترٍ أو معلن)
let myRevs=new Map(),myName="";
// stats: إحصائيات إعلانات الداخل لآخر 30 يوم، حسب رقم الإعلان
let stats=new Map();
// يُحسب كل نوع مرة واحدة لكل إعلان في اليوم من نفس الجهاز، ولا تُحسب زيارات صاحب الإعلان
const SEEN_KEY="sakna_seen";
function count(id,kind){
  const d=data.find(x=>x.id===id);if(!d||isMine(d)||d.hidden)return;
  const today=new Date().toLocaleDateString("en-CA"),k=`${kind}:${id}`;let s;
  try{s=JSON.parse(localStorage.getItem(SEEN_KEY))}catch(e){}
  if(!s||s.day!==today)s={day:today,k:[]};
  if(s.k.includes(k))return;
  s.k.push(k);try{localStorage.setItem(SEEN_KEY,JSON.stringify(s))}catch(e){}
  db.trackAd(id,kind);
}
const adIdAt=b=>+((b.closest("[data-ad]")||{dataset:{}}).dataset.ad||st.ad||0);
const statsBox=d=>{const s=stats.get(d.id)||{views:0,calls:0,wa:0,week:0};
  return `<div class="stats" aria-label="إحصائيات آخر 30 يوم"><div><b>${nf(s.views)}</b><small>مشاهدة</small></div><div><b>${nf(s.calls)}</b><small>ضغطة «اظهر الرقم»</small></div><div><b>${nf(s.wa)}</b><small>ضغطة واتساب</small></div></div>
  <p class="hint">آخر 30 يوم، منها ${nf(s.week)} مشاهدة في آخر 7 أيام. الأرقام تقريبية: الجهاز نفسه يُحسب مرة في اليوم، وزياراتك لإعلانك ما تُحسب. تظهر لك وحدك.</p>`};
/* ---------- حاسبة التمويل: تقديرية، تُحسب في الجهاز وتُحفظ قيمها فيه ---------- */
const FIN_KEY="sakna_fin";
let fin={down:"10",years:"25",rate:""};
try{Object.assign(fin,JSON.parse(localStorage.getItem(FIN_KEY))||{})}catch(e){}
const finBox=()=>`<section class="box fin"><h2>حاسبة التمويل التقديرية</h2>
  <div class="fgrid"><label class="fld">الدفعة الأولى (٪)<input id="finDown" type="number" inputmode="decimal" min="0" max="99" step="1" value="${esc(fin.down)}"></label>
  <label class="fld">مدة التمويل (سنة)<input id="finYears" type="number" inputmode="numeric" min="1" max="30" step="1" value="${esc(fin.years)}"></label>
  <label class="fld wide">النسبة السنوية من البنك (٪)<input id="finRate" type="number" inputmode="decimal" min="0" max="30" step="0.01" value="${esc(fin.rate)}" placeholder="اكتب النسبة اللي عرضها عليك البنك"></label></div>
  <div id="finOut" role="status" aria-live="polite"></div>
  <p class="hint">حساب تقريبي بقسط شهري ثابت على الرصيد المتناقص. القسط الفعلي والرسوم وشروط التمويل يحددها البنك أو جهة التمويل، وهذي الحاسبة ليست استشارة مالية.</p></section>`;
function finCalc(price){
  const v=k=>$(k).value.trim(),down=+v("finDown"),years=+v("finYears"),rate=v("finRate")===""?NaN:+v("finRate"),out=$("finOut");
  fin={down:v("finDown"),years:v("finYears"),rate:v("finRate")};try{localStorage.setItem(FIN_KEY,JSON.stringify(fin))}catch(e){}
  if(v("finDown")===""||!(down>=0&&down<100)||!(years>=1&&years<=30&&Number.isInteger(years))){out.innerHTML='<p class="hint">اكتب دفعة أولى أقل من 100٪، ومدة من سنة إلى 30 سنة.</p>';return}
  if(!(rate>=0&&rate<=30)){out.innerHTML='<p class="hint">اكتب النسبة السنوية لتشوف القسط الشهري.</p>';return}
  const pay=price*down/100,loan=price-pay,n=years*12,r=rate/1200,m=r?loan*r/(1-Math.pow(1+r,-n)):loan/n,sar=x=>`${nf(Math.round(x))} ريال`;
  out.innerHTML=`<div class="finres"><small>القسط الشهري التقريبي</small><b>${nf(Math.round(m))} <small>ريال</small></b></div>
  ${specs([["الدفعة الأولى",sar(pay)],["مبلغ التمويل",sar(loan)],["عدد الأقساط",`${nf(n)} شهر`],["مجموع الأقساط",sar(m*n)],["مجموع الربح",sar(m*n-loan)]])}`;
}

/* ---------- شاهدتها مؤخراً: آخر 12 إعلان فتحها الزائر، في جهازه فقط ---------- */
const RECENT_KEY="sakna_recent";
let recent=[];
try{recent=(JSON.parse(localStorage.getItem(RECENT_KEY))||[]).filter(Number.isInteger)}catch(e){}
const keepRecent=()=>{try{localStorage.setItem(RECENT_KEY,JSON.stringify(recent))}catch(e){}};
function addRecent(d){if(isMine(d))return;recent=[d.id,...recent.filter(x=>x!==d.id)].slice(0,12);keepRecent()}
/* ---------- المقارنة: حتى 3 إعلانات جنب بعض، محفوظة في الجهاز فقط ---------- */
const CMP_KEY="sakna_compare",CMP_MAX=3;
let cmp=[];
try{cmp=(JSON.parse(localStorage.getItem(CMP_KEY))||[]).filter(Number.isInteger).slice(0,CMP_MAX)}catch(e){}
const keepCmp=()=>{try{localStorage.setItem(CMP_KEY,JSON.stringify(cmp))}catch(e){}};
const cmpAds=()=>cmp.map(i=>data.find(d=>d.id===i)).filter(d=>d&&!d.hidden);
const cmpN=n=>n===2?"إعلانين":`${nf(n)} إعلانات`;
const cmpLbl=on=>on?"في المقارنة ✓":"أضف للمقارنة";
const cmpBtn=d=>d.hidden||d.closed||isMine(d)?"":`<button class="pill" data-cmp="${d.id}" aria-pressed="${cmp.includes(d.id)}">${cmpLbl(cmp.includes(d.id))}</button>`;
function toggleCmp(id){
  if(cmp.includes(id)){cmp=cmp.filter(x=>x!==id);keepCmp();toast("أُزيل من المقارنة.")}
  else{
    if(boot==="ok")cmp=cmp.filter(i=>data.some(d=>d.id===i&&!d.hidden));
    if(cmp.length>=CMP_MAX){toast(`تقدر تقارن ${cmpN(CMP_MAX)} بالكثير. أزل واحداً من قسم المقارنة في المفضلة.`);return}
    cmp.push(id);keepCmp();
    toast(cmp.length>1?`عندك ${cmpN(cmp.length)} للمقارنة. قارن بينهم من المفضلة.`:"أُضيف للمقارنة. أضف إعلاناً ثانياً وقارن بينهم من المفضلة.");
  }
  document.querySelectorAll(`[data-cmp="${id}"]`).forEach(b=>{const on=cmp.includes(id);b.setAttribute("aria-pressed",on);b.textContent=cmpLbl(on)});
}
function renderCmp(){
  const rows=cmpAds();
  $("cmpBox").innerHTML=rows.length?`<section class="box alerts"><h2>المقارنة</h2>${rows.map(d=>`<div class="arow"><div><b>${esc(d.title)}</b><small>${nf(d.price)} ريال، ${esc(d.city)}${d.closed?`، ${doneLbl(d)}`:""}</small></div><button class="pill" data-ad="${d.id}">اعرض</button><button class="pill" data-uncmp="${d.id}">إزالة</button></div>`).join("")}
    ${rows.length>1?`<button class="pill add" data-cmpgo>قارن بين ${cmpN(rows.length)}</button>`:'<p class="hint">افتح إعلاناً ثانياً واضغط «أضف للمقارنة».</p>'}</section>`:"";
}
function openCmp(){
  const rows=cmpAds();if(rows.length<2)return;
  const same=rows.every(d=>d.deal===rows[0].deal),open=rows.filter(d=>!d.closed);
  const low=f=>{const v=open.map(f).filter(x=>x>0);return same&&v.length>1&&new Set(v).size>1?Math.min(...v):null};
  const ppm=d=>d.area?Math.round(d.price/d.area):0,lowP=low(d=>d.price),lowM=low(ppm);
  const tagLow=on=>on?' <span class="tag low">الأقل</span>':"";
  const line=(label,f)=>{const v=rows.map(f);return v.some(x=>x!==""&&x!=null)?`<tr><th scope="row">${label}</th>${v.map(x=>`<td>${x===""||x==null?"—":x}</td>`).join("")}</tr>`:""};
  $("cmpOut").innerHTML=`<table class="cmp" style="min-width:${100+rows.length*110}px"><thead><tr><td></td>${rows.map(d=>`<th scope="col"><img src="${esc(photosOf(d)[0].src)}" alt=""><button data-ad="${d.id}">${esc(d.title)}</button></th>`).join("")}</tr></thead><tbody>
    ${line("السعر",d=>`${nf(d.price)} ريال${d.deal==="rent"?" / سنوياً":""}${tagLow(!d.closed&&d.price===lowP)}`)}
    ${line("سعر المتر",d=>ppm(d)?`${nf(ppm(d))} ريال${tagLow(!d.closed&&ppm(d)===lowM)}`:"")}
    ${line("الإتاحة",d=>d.closed?doneLbl(d):"متاح")}
    ${line("نوع الإعلان",d=>d.deal==="sale"?"للبيع":"للإيجار")}
    ${line("القسم",d=>esc(catOf(d)[1]))}
    ${line("المساحة",d=>`${nf(d.area)} م²`)}
    ${line("الغرف",d=>d.rooms&&nf(d.rooms))}
    ${line("دورات المياه",d=>d.baths&&nf(d.baths))}
    ${line("عمر العقار",d=>d.age==null?"":d.age?`${nf(d.age)} سنة`:"جديد")}
    ${line("حالة العقار",d=>esc(d.cond||""))}
    ${line("المحافظة",d=>esc(d.city))}
    ${line("الحي",d=>esc(d.dist||""))}
    ${line("الواجهة",d=>esc(d.face||""))}
    ${line("عرض الشارع",d=>d.street&&`${nf(d.street)} م`)}
    ${line("المعلن",d=>`${esc(pub(d).name)}<br><small>${KIND[pub(d).kind]}</small>`)}
    ${line("التقييم",d=>pub(d).rates?rateTxt(pub(d).rate,pub(d).rates):"")}
    ${line("وقت النشر",d=>ago(d.mins))}
  </tbody></table>`;
  $("cmpMix").hidden=same;$("cmpdlg").showModal();$("cmpTitle").focus();$("cmpdlg").scrollTop=0;$("cmpOut").scrollLeft=0;
}
$("cmpClose").onclick=()=>$("cmpdlg").close();
function renderRecent(){
  const rows=recent.map(i=>data.find(d=>d.id===i)).filter(d=>d&&!d.hidden).slice(0,8);
  $("recentBox").innerHTML=rows.length?`<div class="rhead"><h3 class="h3">شاهدتها مؤخراً</h3><button class="pill" data-clearrecent>امسح السجل</button></div><div class="grid">${rows.map(card).join("")}</div>`:"";
}

// نفس النوع والقسم والمحافظة، المتاح فقط. الأقرب: نفس الحي، ثم الأقرب سعراً
const similar=d=>data.filter(x=>x.id!==d.id&&!x.hidden&&!x.closed&&x.deal===d.deal&&x.cat===d.cat&&x.city===d.city)
  .sort((a,b)=>(b.dist===d.dist)-(a.dist===d.dist)||Math.abs(a.price-d.price)-Math.abs(b.price-d.price)).slice(0,4);
/* ---------- الناشر: مكتب أو مسوق أو مالك ---------- */
const pub=d=>ADV.get(d.by);
// hidden: إعلان لا يراه إلا صاحبه (ينتظر الموافقة، أو انتهى ترخيصه، أو أُزيل)
const listingsOf=e=>data.filter(d=>d.by===e.id&&!d.hidden);
// closed: إعلان انتهى (بيع أو تأجير). يظهر بشريط أحمر بعد كل الإعلانات المتاحة، وبدون أزرار اتصال
const doneLast=(a,b)=>!!a.closed-!!b.closed;
const openOf=e=>listingsOf(e).filter(d=>!d.closed),doneLbl=d=>d.deal==="sale"?"تم البيع":"تم التأجير",ribbon=d=>d.closed?`<span class="ribbon">${doneLbl(d)}</span>`:"";
// كل صفحة دليل وقائمتها. المكاتب والشركات لها غلاف (شعار الخلفية)
const hasCover=e=>e.kind==="office"||e.kind==="company";
const viewOf=k=>k==="office"?"offices":k==="company"?"companies":"people",entRef=e=>`${viewOf(e.kind)}:${e.id}`;
const newestFirst=ps=>[...ps].sort((a,b)=>b.id-a.id);
const projectsOf=e=>newestFirst(PROJECTS.filter(p=>p.comp===e.id));
const catOf=d=>CATS[d.deal].find(x=>x[0]===d.cat);

const avaOf=e=>e.ava||(hasCover(e)?e.logo:"")||"";
function cover(e){
  const l=e.logo;
  return l?`<div class="cover has"><img class="blur" src="${esc(l)}" alt=""><img class="mark" src="${esc(l)}" alt="شعار ${esc(e.name)}"></div>`:`<div class="cover">${e.kind==="company"?I.towers:I.building}</div>`;
}

/* ---------- المفضلة: على الجهاز للزائر، وفي القاعدة أيضاً لصاحب الحساب ---------- */
const FAV_KEY="sakna_saved";
try{favs=new Set(JSON.parse(localStorage.getItem(FAV_KEY))||[])}catch(e){}
const keepFavs=()=>{try{localStorage.setItem(FAV_KEY,JSON.stringify([...favs]))}catch(x){}};
function setFav(i,on){on?favs.add(i):favs.delete(i);keepFavs();if(mine)db.setFav(i,on).catch(e=>toast(db.why(e)))}
const myProjects=()=>mine&&mine.kind==="company"?projectsOf(mine):[];

/* ---------- البطاقات ---------- */
const priceOf=d=>`<div class="price">${nf(d.price)} <small>ريال${d.deal==="rent"?" / سنوياً":""}</small></div>`;
const waBtn=(phone,text,label)=>mobile(phone)?`<a class="wa" target="_blank" rel="noopener" aria-label="راسل على واتساب" href="https://wa.me/966${mobile(phone).slice(1)}?text=${encodeURIComponent(text)}">${I.chat}${label||""}</a>`:"";
const contact=(phone,text,label,wa)=>phone?`<div class="contact"><button class="call" data-phone="${esc(phone)}">${I.phone}اظهر الرقم</button>${waBtn(wa||phone,text,label)}</div>`:"";
const isMine=d=>!!mine&&d.by===mine.id;
const callBtn=(d,label)=>d.closed?"":contact(pub(d).phone,`السلام عليكم، أستفسر عن إعلانك في سكنى: ${d.title} (رقم الإعلان ${d.id})`,label,pub(d).wa);
const heartBtn=d=>`<button class="heart" data-id="${d.id}" aria-pressed="${favs.has(d.id)}" aria-label="أضف للمفضلة">${I.heart}</button>`;
function card(d){
  const p=pub(d),ph=photosOf(d);
  return `<article class="card" data-ad="${d.id}"><div class="pic"><img src="${esc(ph[0].src)}" alt="" loading="lazy" draggable="false">
  <span class="badge">${d.deal==="sale"?"بيع":"إيجار"}</span>${ribbon(d)}${heartBtn(d)}</div>
  <div class="body"><h3><button class="open">${esc(d.title)}</button></h3>${freshIds.has(d.id)?'<span class="tag new">جديد</span>':""}${d.hidden?`<span class="tag">${HIDDEN[d.status]}</span>`:""}<span class="tag">${esc(catOf(d)[1])}</span><span class="tag">${nf(d.area)} م²</span>
  <div class="meta"><span>${I.pin}${esc(d.city)}</span><span>${I.clock}${ago(d.mins)}</span><span>${avaOf(p)?`<img class="mini" src="${esc(avaOf(p))}" alt="">`:p.kind==="office"?I.building:p.kind==="company"?I.towers:I.user}${esc(p.name)}</span></div>
  <div class="foot">${priceOf(d)}${callBtn(d)}</div></div></article>`;
}
const blank=t=>`<div class="empty">${boot==="ok"?t:boot==="loading"?"جارٍ التحميل…":'تعذّر الاتصال. تأكد من الإنترنت.<p><button class="pill" data-retry>حاول مرة ثانية</button></p>'}</div>`;
const paint=(el,rows,empty,tpl=card)=>{el.innerHTML=rows.length?rows.map(tpl).join(""):blank(empty)};

/* ---------- استكشف ---------- */
function renderCats(){
  document.querySelectorAll("#seg button").forEach(x=>x.setAttribute("aria-selected",x.dataset.deal===deal));
  const chip=(k,l)=>`<button class="chip" role="tab" data-cat="${k}" aria-selected="${cat===k}">${l}</button>`;
  const x=$("cats").scrollLeft;
  $("cats").innerHTML=chip("all",`كل العقارات ${deal==="sale"?"للبيع":"للإيجار"}`)+CATS[deal].map(c=>chip(c[0],c[1])).join("");
  $("cats").scrollLeft=x;stripArrows();
}
// شريط الأقسام: لمس على الجوال، وسحب بالماوس أو أسهم على الكمبيوتر. في RTL تكون scrollLeft سالبة
function stripArrows(){
  const c=$("cats"),pos=Math.abs(c.scrollLeft),max=c.scrollWidth-c.clientWidth;
  $("catsPrev").hidden=pos<4;$("catsNext").hidden=pos>max-4;
}
const stripBy=dir=>$("cats").scrollBy({left:dir*$("cats").clientWidth*.7,behavior:"smooth"});
$("catsNext").onclick=()=>stripBy(-1);$("catsPrev").onclick=()=>stripBy(1);
$("cats").onscroll=stripArrows;addEventListener("resize",stripArrows);
$("cats").onpointerdown=e=>{
  if(e.pointerType!=="mouse"||e.button)return;
  const c=$("cats"),x0=e.clientX,s0=c.scrollLeft;
  const move=m=>{if(Math.abs(m.clientX-x0)>5)c.classList.add("drag");if(c.classList.contains("drag"))c.scrollLeft=s0-(m.clientX-x0)};
  const up=()=>{removeEventListener("pointermove",move);removeEventListener("pointerup",up);removeEventListener("pointercancel",up);setTimeout(()=>c.classList.remove("drag"))};
  addEventListener("pointermove",move);addEventListener("pointerup",up);addEventListener("pointercancel",up);
};
// المحافظة تُفتح بعد اختيار المنطقة، والحي بعد اختيار المحافظة
function setOptions(sel,values,on,label=v=>v){const old=sel.value;sel.innerHTML=opt("","الكل")+values.map(v=>opt(v,label(v))).join("");sel.value=values.includes(old)?old:"";sel.disabled=!on}
const citiesOf=r=>(REGIONS.find(x=>x[0]===r)||[,[]])[1],regionCities=()=>citiesOf($("region").value);
// توحيد الكتابة للمقارنة والبحث: أ/إ/آ=ا، ة=ه، ى=ي، وبدون تشكيل
const norm=s=>String(s).replace(/[\u064B-\u0652\u0640]/g,"").replace(/[أإآ]/g,"ا").replace(/ة/g,"ه").replace(/ى/g,"ي").replace(/\s+/g," ").trim();
const bare=s=>s.replace(/^حي /,""),distKey=s=>bare(norm(s));
// أحياء المحافظة: القائمة من districts.js، ومعها أي حي كتبه معلن ولم يكن فيها
function distsOf(c){
  const m=new Map((DISTRICTS[c]||[]).map(d=>[distKey(d[0]),d[0]]));
  for(const d of data)if(d.city===c&&d.dist&&!m.has(distKey(d.dist)))m.set(distKey(d.dist),d.dist);
  return [...m.values()].sort((a,b)=>bare(a).localeCompare(bare(b),"ar"));
}
function syncPlaces(){
  setOptions($("city"),regionCities(),!!$("region").value);
  const c=$("city").value;
  const ds=c?distsOf(c):[];
  setOptions($("dist"),ds,ds.length>0,bare);
}
// f: فلاتر بحث (الحالية في الصفحة، أو بحث محفوظ). الإعلان المخفي لا يطابق أي بحث
const nowFilter=()=>({deal,cat,region:$("region").value,city:$("city").value,dist:$("dist").value,q:$("q").value.trim(),pMin:$("pMin").value,pMax:$("pMax").value,aMin:$("aMin").value,aMax:$("aMax").value});
function fits(d,f){
  const n=(v,none)=>v===""||v==null?none:+v,q=norm(f.q||""),dk=distKey(f.dist||"");
  return !d.hidden&&d.deal===f.deal&&(f.cat==="all"||d.cat===f.cat)&&(!f.region||citiesOf(f.region).includes(d.city))&&(!f.city||d.city===f.city)&&(!dk||distKey(d.dist||"")===dk)
    &&d.price>=n(f.pMin,-Infinity)&&d.price<=n(f.pMax,Infinity)&&d.area>=n(f.aMin,-Infinity)&&d.area<=n(f.aMax,Infinity)&&(!q||norm(`${d.title} ${REGION_OF[d.city]} ${d.city} ${d.dist||""}`).includes(q));
}
function renderList(){
  const s=$("sort").value,f=nowFilter(),rows=data.filter(d=>fits(d,f));syncSaveBtn(f);
  rows.sort((a,b)=>doneLast(a,b)||(s==="low"?a.price-b.price:s==="high"?b.price-a.price:a.mins-b.mins));
  const done=rows.filter(d=>d.closed).length;
  $("count").textContent=boot!=="ok"?"":`${nf(rows.length-done)} إعلان${done?` + ${nf(done)} ${deal==="sale"?"مباع":"مؤجّر"}`:""}`;
  paintResults(rows,data.some(d=>!d.hidden)?"لا توجد إعلانات مطابقة. جرّب قسم أو محافظة ثانية.":"لا توجد إعلانات منشورة بعد.");
}
// asMap: عرض نتائج البحث على الخريطة بدل القائمة
let asMap=false;
const mapPop=d=>{const p=photosOf(d)[0];return `<div class="mpop" data-ad="${d.id}" role="button" tabindex="0"><img src="${esc(p.src)}" alt=""><b>${esc(d.title)}</b>${priceOf(d)}<small>${esc(d.city)}${d.dist?`، ${esc(d.dist)}`:""}${d.exact?"":"، موقع تقريبي"}</small></div>`};
function paintResults(rows,empty){
  $("list").hidden=asMap;$("mapWrap").hidden=!asMap;$("sort").hidden=asMap;
  ["asList","asMap"].forEach(i=>$(i).setAttribute("aria-pressed",(i==="asMap")===asMap));
  if(!asMap)return paint($("list"),rows,empty);
  if(!window.L){
    $("mapNote").textContent="جارٍ تحميل الخريطة…";
    needLeaflet().then(()=>{if(asMap)renderList()},()=>{$("mapNote").textContent="تعذّر تحميل الخريطة. تأكد من الإنترنت ثم حاول مرة ثانية."});
    return;
  }
  const n=paintMap(rows,mapPop);
  $("mapNote").textContent=boot!=="ok"?"":!n?empty:"الإعلانات التي حدّد معلنها الموقع تظهر بمكانها. والباقي عند وسط الحي أو المحافظة، بحدّ متقطع.";
}
$("asList").onclick=()=>{if(asMap){asMap=false;renderList()}};
$("asMap").onclick=()=>{if(!asMap){asMap=true;renderList();$("results").scrollIntoView({block:"start"})}};
const render=()=>{renderCats();renderList()};
$("seg").onclick=e=>{const b=e.target.closest("button");if(b){deal=b.dataset.deal;cat="all";$("cats").scrollLeft=0;render()}};
$("cats").onclick=e=>{const b=e.target.closest("button");if(b&&!$("cats").classList.contains("drag")){cat=b.dataset.cat;render()}};
$("searchForm").onsubmit=e=>{e.preventDefault();$("q").blur();renderList();$("results").scrollIntoView({block:"start"})};
$("region").onchange=$("city").onchange=()=>{syncPlaces();renderList()};
["q","pMin","pMax","aMin","aMax"].forEach(i=>$(i).oninput=renderList);
$("dist").onchange=$("sort").onchange=renderList;
$("moreBtn").onclick=()=>{const m=$("more");m.hidden=!m.hidden;$("moreBtn").setAttribute("aria-expanded",!m.hidden)};

/* ---------- البحث المحفوظ: على الجهاز بدون حساب، حتى 10 بحوث ----------
   seen: آخر مرة فتح فيها البحث. الإعلان الجديد: نُشر بعدها، ومتاح، وليس من إعلاناتك */
const ALERT_KEY="sakna_alerts",ALERT_MAX=10;
let alerts=[],freshIds=new Set(),alertToast=false;
try{alerts=(JSON.parse(localStorage.getItem(ALERT_KEY))||[]).filter(a=>a&&a.f&&a.id)}catch(e){}
const keepAlerts=()=>{try{localStorage.setItem(ALERT_KEY,JSON.stringify(alerts))}catch(x){}};
const sameF=(a,b)=>JSON.stringify(a)===JSON.stringify(b),alertOf=f=>alerts.find(a=>sameF(a.f,f));
const freshOf=a=>data.filter(d=>!d.closed&&!isMine(d)&&d.at>a.seen&&fits(d,a.f));
const span=(a,b)=>a&&b?`${nf(+a)} – ${nf(+b)}`:a?`من ${nf(+a)}`:`حتى ${nf(+b)}`;
const alertName=f=>[f.cat==="all"?`كل العقارات ${f.deal==="sale"?"للبيع":"للإيجار"}`:(CATS[f.deal].find(c=>c[0]===f.cat)||[,""])[1],
  f.dist?bare(f.dist):f.city||f.region||"كل المناطق",f.q&&`«${f.q}»`,(f.pMin||f.pMax)&&`السعر ${span(f.pMin,f.pMax)} ريال`,(f.aMin||f.aMax)&&`المساحة ${span(f.aMin,f.aMax)} م²`].filter(Boolean).join("، ");
function syncSaveBtn(f=nowFilter()){
  const on=!!alertOf(f);$("saveSearch").setAttribute("aria-pressed",on);
  $("saveSearch").innerHTML=`${I.bell}${on?"البحث محفوظ":"احفظ البحث"}`;
}
$("saveSearch").onclick=()=>{
  const f=nowFilter(),a=alertOf(f);
  if(a){alerts=alerts.filter(x=>x!==a);toast("أُلغي حفظ البحث.")}
  else if(alerts.length>=ALERT_MAX){toast(`وصلت للحد: ${nf(ALERT_MAX)} بحوث محفوظة. احذف واحداً من المفضلة أولاً.`);return}
  else{alerts.unshift({id:Date.now(),f,seen:Date.now()});toast("حُفظ البحث. نعرض لك الإعلانات الجديدة اللي تناسبه في المفضلة.")}
  keepAlerts();syncSaveBtn(f);syncAlerts();
};
// عدد الإعلانات الجديدة على زر المفضلة، وتنبيه مرة واحدة عند فتح الموقع
function syncAlerts(){
  const n=boot==="ok"?alerts.reduce((s,a)=>s+freshOf(a).length,0):0,b=document.querySelector('nav.tabs [data-view="fav"]');
  let dot=b.querySelector(".dot");if(!dot){dot=document.createElement("b");dot.className="dot";b.append(dot)}
  dot.hidden=!n;dot.textContent=n>99?"+99":nf(n);dot.setAttribute("aria-label",`${nf(n)} إعلان جديد`);
  if(n&&!alertToast){alertToast=true;toast(`${nf(n)} إعلان جديد يناسب بحوثك المحفوظة. شوفها في المفضلة.`)}
}
function renderAlerts(){
  $("alertBox").innerHTML=`<section class="box alerts"><h2>${I.bell}بحوثي المحفوظة</h2>${alerts.length?alerts.map(a=>{const n=freshOf(a).length;return `<div class="arow"><div><b>${esc(alertName(a.f))}</b><small class="${n?"has":""}">${n?`${nf(n)} إعلان جديد`:"لا يوجد جديد"}</small></div><button class="pill add" data-alert="${a.id}">اعرض</button><button class="pill" data-unalert="${a.id}">حذف</button></div>`}).join("")
    :'<p class="hint">احفظ أي بحث من صفحة «استكشف» بزر «احفظ البحث»، ونعرض لك هنا الإعلانات الجديدة اللي تناسبه.</p>'}<p class="hint">البحوث محفوظة على هذا الجهاز فقط.</p></section>`;
}
// يفتح البحث المحفوظ في استكشف، ويعلّم إعلاناته الجديدة بكلمة «جديد»
function openAlert(id){
  const a=alerts.find(x=>x.id===id);if(!a)return;const f=a.f;
  freshIds=new Set(freshOf(a).map(d=>d.id));a.seen=Date.now();keepAlerts();
  deal=f.deal;cat=f.cat;$("region").value=f.region;syncPlaces();$("city").value=f.city;syncPlaces();$("dist").value=f.dist;
  for(const k of ["q","pMin","pMax","aMin","aMax"])$(k).value=f[k]||"";
  const more=!!(f.pMin||f.pMax||f.aMin||f.aMax);$("more").hidden=!more;$("moreBtn").setAttribute("aria-expanded",more);
  go("explore");syncAlerts();requestAnimationFrame(()=>$("results").scrollIntoView({block:"start"}));
}

/* ---------- الخريطة ---------- */
function mapBox(geo,span,note,place){
  if(!geo)return `<p class="hint">لا يوجد موقع محدد على الخريطة. ابحث عن المكان في خرائط Google.</p><a class="pill" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place+" السعودية")}">${I.pin}ابحث في خرائط Google</a>`;
  const [lat,lng]=geo;
  const f=n=>n.toFixed(5),box=[lng-span,lat-span*.6,lng+span,lat+span*.6].map(f).join("%2C");
  return `<iframe class="map" title="الموقع على الخريطة" loading="lazy" src="https://www.openstreetmap.org/export/embed.html?bbox=${box}&layer=mapnik&marker=${f(lat)}%2C${f(lng)}"></iframe>
  <p class="hint">${note}</p><a class="pill" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${f(lat)}%2C${f(lng)}">${I.pin}افتح في خرائط Google</a>`;
}

/* ---------- المشاركة: رابط لكل إعلان ومشروع، يفتح الصفحة مباشرة ---------- */
const linkTo=q=>{const b=SITE.url?SITE.url.replace(/\/*$/,"/"):NATIVE?"":location.origin+location.pathname;return b?`${b}?${q}`:""};
const adShare=d=>({title:d.title,text:`${d.title}\n${nf(d.price)} ريال${d.deal==="rent"?" سنوياً":""}، ${d.city}${d.dist?`، ${d.dist}`:""}`,url:linkTo(`ad=${d.id}`)});
const prjShare=p=>({title:p.title,text:`${p.title}\nمشروع ${ADV.get(p.comp).name}، ${p.city}${p.dist?`، ${p.dist}`:""}\nيبدأ من ${nf(p.price)} ريال`,url:linkTo(`project=${p.id}`)});
const shareRow=(s,extra="")=>`<div class="share"><a class="pill" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(s.url?`${s.text}\n${s.url}`:s.text)}">${I.chat}أرسله بالواتساب</a><button class="pill" data-share>${I.share}${NATIVE||navigator.share?"مشاركة":"انسخ الرابط"}</button>${extra}</div>`;
async function share(s){
  // في التطبيق: قائمة المشاركة في الجوال. الرابط يُضاف إذا كان SITE.url مكتوباً
  if(NATIVE){try{await Capacitor.Plugins.Share.share({title:s.title,text:s.text,url:s.url||undefined,dialogTitle:"شارك"})}catch(e){}return}
  if(navigator.share){try{await navigator.share(s)}catch(e){}return}
  try{await navigator.clipboard.writeText(s.url);toast("نُسخ الرابط. الصقه في أي محادثة.")}catch(e){prompt("انسخ الرابط:",s.url)}
}

/* ---------- تفاصيل الإعلان ---------- */
const gallery=(ph,extra)=>`<div class="gal"><div class="track" id="track">${ph.map((x,i)=>`<button data-zoom="${i}" aria-label="تكبير الصورة ${i+1}"><img src="${esc(x.src)}" alt="${esc(x.alt)}" draggable="false"></button>`).join("")}</div>
  ${ph.length>1?`<button class="garrow prev" data-slide="1" aria-label="الصورة السابقة" hidden>${I.prev}</button><button class="garrow next" data-slide="-1" aria-label="الصورة التالية">${I.next}</button><span class="gnum" id="gnum"></span>`:""}
  ${extra}</div>`;
function showAd(d){
  const p=pub(d),ph=photosOf(d),real=d.imgs.length,c=catOf(d);
  $("adView").innerHTML=`<button class="back" data-back>${I.prev}رجوع</button><div class="adgrid">
  <div>${gallery(ph,ribbon(d)+heartBtn(d))}${real?"":'<p class="hint">رسوم توضيحية: المعلن لم يرفع صوراً حقيقية لهذا العقار.</p>'}</div>
  <div class="ad side"><section class="box"><h1>${esc(d.title)}</h1><div class="meta"><span>${I.pin}${esc(d.city)}${d.dist?`، ${esc(d.dist)}`:""}</span><span>${I.clock}${ago(d.mins)}</span></div>${priceOf(d)}${d.closed?`<p class="closed">${doneLbl(d)}. ${isMine(d)?"أزرار الاتصال مخفية عن الزوار.":"العقار لم يعد متاحاً."}</p>`:d.hidden?`<p class="closed">${HIDDEN[d.status]}. الإعلان مخفي عن الزوار.${d.note?` السبب: ${esc(d.note)}`:""}${d.status==="rejected"?" عدّله واحفظه ليرجع للمراجعة.":""}</p>`:callBtn(d,"واتساب")}${isMine(d)?`<div class="logobtns">${d.locked?"":'<button class="pill add" data-editad>تعديل الإعلان</button>'}${d.hidden?"":`<button class="pill" data-closead>${d.closed?"أعد عرض الإعلان":doneLbl(d)}</button>`}<button class="pill" data-dropad>حذف الإعلان</button></div>${d.locked?'<p class="hint">لا يمكن تعديل الإعلان بعد نشره. إذا تغيّر شيء أو تجدد الترخيص، احذفه وأضفه من جديد.</p>':""}`:""}${d.hidden?"":shareRow(adShare(d),cmpBtn(d))}</section>${isMine(d)&&d.locked?`<section class="box"><h2>إحصائيات الإعلان</h2>${statsBox(d)}</section>`:""}</div>
  <div class="ad"><section class="box"><h2>بيانات الإعلان</h2>${specs([["رقم الإعلان",d.id],["نوع الإعلان",d.deal==="sale"?"للبيع":"للإيجار"],["القسم",c[1]],["المساحة",`${nf(d.area)} م²`],["سعر المتر",`${nf(Math.round(d.price/d.area))} ريال`],["الغرف",d.rooms&&nf(d.rooms)],["دورات المياه",d.baths&&nf(d.baths)],["وقت النشر",ago(d.mins)]])}</section>
  ${d.deal==="sale"&&!d.closed&&!d.hidden&&d.price>0?finBox():""}
  <section class="box"><h2>بيانات المعلن</h2><div class="entrow ent" data-ent="${entRef(p)}" role="button" tabindex="0">${head(p,"h3")}${I.next}</div>${specs([["صفة المعلن",KIND[p.kind]],["المحافظة",p.city],["عدد إعلاناته",nf(openOf(p).length)],["التقييم",p.rates?rateTxt(p.rate,p.rates):""]])}</section>
  <section class="box"><h2>بيانات الترخيص</h2>${specs([["رقم ترخيص الإعلان",d.adLic],["تاريخ انتهاء الترخيص",d.licEnd],["رقم رخصة فال",p.fal],["صك الملكية",d.deed&&(isMine(d)?d.deed:`ينتهي بـ ${d.deed}`)],["رقم رخصة البناء",d.permit],["رقم شهادة الإشغال",d.occup]])}${isMine(d)?'<p class="hint">رقم الصك كامل يظهر لك وحدك. الزوار يشوفون آخر 4 أرقام.</p>':""}<p class="hint">البيانات كتبها المعلن، ولم تتحقق منها سكنى. تأكد من الترخيص لدى الهيئة العامة للعقار.</p>${isMine(d)?"":`<a class="pill" href="complaints.html?ad=${d.id}">أبلغ عن الإعلان</a>`}</section>
  <section class="box"><h2>حالة العقار</h2>${specs([["حالة العقار",d.cond],["الإشغال",d.avail],["الاستخدام",d.use],["عمر العقار",d.age==null?"":d.age?`${nf(d.age)} سنة`:"جديد"],["رهن أو قيد",d.lien]])}</section>
  <section class="box"><h2>الوصف</h2><p>${esc(d.desc||"لم يكتب المعلن وصفاً لهذا العقار.")}</p></section>
  <section class="box"><h2>تفاصيل الموقع</h2>${specs([["المنطقة",REGION_OF[d.city]],["المحافظة",d.city],["الحي",d.dist],["اسم الشارع",d.streetName],["عرض الشارع",d.street&&`${nf(d.street)} م`],["الواجهة",d.face],["رقم المخطط",d.plan],["رقم القطعة",d.plot]])}${mapBox(d.geo,d.exact?.006:d.wide?.08:.02,d.exact?"الموقع حدّده المعلن.":"موقع تقريبي. اطلب الموقع الدقيق من المعلن.",`${d.dist||""} ${d.city}`)}</section></div></div>
  ${(sim=>sim.length?`<section class="similar"><h2 class="h3">إعلانات مشابهة</h2><div class="grid">${sim.map(card).join("")}</div></section>`:"")(similar(d))}`;
  $("track").onscroll=slideNum;slideNum();count(d.id,"view");addRecent(d);
  if($("finOut")){for(const k of ["finDown","finYears","finRate"])$(k).oninput=()=>finCalc(d.price);finCalc(d.price)}
}
/* ---------- المشاريع ---------- */
const fromPrice=p=>`<div class="price"><small>يبدأ من</small> ${nf(p.price)} <small>ريال</small></div>`;
const progress=p=>`<div class="progl"><span>نسبة الإنجاز</span><span>${nf(p.done)}٪</span></div><div class="prog"><i style="width:${p.done}%"></i></div>`;
const askProject=(p,label)=>contact(ADV.get(p.comp).phone,`السلام عليكم، أستفسر عن ${p.title} في ${p.city} المعروض في سكنى.`,label,ADV.get(p.comp).wa);
function projCard(p){
  return `<article class="card" data-prj="${p.id}"><div class="pic"><img src="${esc(photosOf(p)[0].src)}" alt="" loading="lazy" draggable="false"><span class="badge">${p.status}</span></div>
  <div class="body"><h3><button class="open">${esc(p.title)}</button></h3><span class="tag">${esc(p.type)}</span><span class="tag">${nf(p.units)} وحدة</span>
  <div class="meta"><span>${I.pin}${esc(p.city)}، ${esc(p.dist)}</span><span>${I.towers}${esc(ADV.get(p.comp).name)}</span></div>${progress(p)}
  <div class="foot">${fromPrice(p)}${askProject(p)}</div></div></article>`;
}
function showProject(p){
  const c=ADV.get(p.comp);
  $("adView").innerHTML=`<button class="back" data-back>${I.prev}رجوع</button><div class="adgrid">
  <div>${gallery(photosOf(p),"")}${p.imgs.length?"":'<p class="hint">رسوم توضيحية: الشركة لم ترفع صوراً حقيقية للمشروع.</p>'}</div>
  <div class="ad side"><section class="box"><h1>${esc(p.title)}</h1><div class="meta"><span>${I.pin}${esc(p.city)}، ${esc(p.dist)}</span></div>${fromPrice(p)}${progress(p)}${p.removed?`<p class="closed">أخفته الإدارة عن الزوار. السبب: ${esc(p.note)}</p>`:askProject(p,"واتساب")}${c===mine?'<div class="logobtns"><button class="pill add" data-editprj>تعديل المشروع</button><button class="pill" data-dropprj>حذف المشروع</button></div>':""}${p.removed?"":shareRow(prjShare(p))}</section></div>
  <div class="ad"><section class="box"><h2>بيانات المشروع</h2>${specs([["حالة المشروع",p.status],["نوع الوحدات",p.type],["عدد الوحدات",nf(p.units)],["المساحات",p.a1>p.a0?`${nf(p.a0)} – ${nf(p.a1)} م²`:`${nf(p.a0)} م²`],[p.done===100?"سنة الإنجاز":"التسليم المتوقع",p.year],["رقم ترخيص المشروع",p.lic]])}<p class="hint">البيانات كتبتها الشركة، ولم تتحقق منها سكنى. تأكد من الترخيص لدى الهيئة العامة للعقار.</p></section>${p.desc?`<section class="box"><h2>الوصف</h2><p>${esc(p.desc)}</p></section>`:""}
  <section class="box"><h2>الشركة المطوّرة</h2><div class="entrow ent" data-ent="${entRef(c)}" role="button" tabindex="0">${head(c,"h3")}${I.next}</div>${c.about?`<p>${esc(c.about)}</p>`:""}</section>
  ${p.feat.length?`<section class="box"><h2>مميزات المشروع</h2><div class="feats">${p.feat.map(f=>`<span class="tag">${esc(f)}</span>`).join("")}</div></section>`:""}
  <section class="box"><h2>موقع المشروع</h2>${mapBox(p.geo,p.exact?.006:p.wide?.08:.02,p.exact?"الموقع حدّدته الشركة.":"موقع تقريبي.",`${p.dist} ${p.city}`)}</section></div></div>`;
  $("track").onscroll=slideNum;slideNum();
}
const slideAt=()=>{const t=$("track");return t.clientWidth?Math.round(Math.abs(t.scrollLeft)/t.clientWidth):0};
function slideNum(){
  const n=$("gnum");if(!n)return;const i=slideAt(),all=$("track").children.length;
  n.textContent=`${nf(i+1)} / ${nf(all)}`;
  document.querySelector(".garrow.prev").hidden=i===0;document.querySelector(".garrow.next").hidden=i===all-1;
}
$("zoomX").onclick=$("zoomImg").onclick=()=>$("zoom").close();

/* ---------- المفضلة: كل المحفوظ، بيع وإيجار معاً ---------- */
function renderFav(){
  renderAlerts();renderCmp();renderRecent();
  const rows=data.filter(d=>favs.has(d.id)&&!d.hidden);
  $("favCount").textContent=boot!=="ok"?"":`${nf(rows.length)} إعلان محفوظ`;
  paint($("favList"),rows,"ما أضفت شي للمفضلة بعد. اضغط على القلب في أي إعلان.");
}

/* ---------- مكاتب العقار / المسوقين والملاك (نفس الصفحة ببيانات مختلفة) ---------- */
function avatar(e){
  const a=avaOf(e);if(a)return `<img src="${esc(a)}" alt="">`;
  return e.kind==="office"?I.building:e.kind==="company"?I.towers:esc(e.name.replace(/^(أبو|أم) /,"")[0]);
}
const head=(e,t)=>`<div class="ehead"><div class="avatar ${e.kind}" aria-hidden="true">${avatar(e)}</div><div><${t}>${esc(e.name)}</${t}><small>${KIND[e.kind]}</small></div></div>`;
const unv=e=>e.verified?"":" (لم يُتحقق منه)";
const rateChip=e=>e.rates?`<span class="rated">${stars(e.rate,`التقييم ${rateTxt(e.rate,e.rates)}`)}<span aria-hidden="true">${nf(+e.rate.toFixed(1))} (${nf(e.rates)})</span></span>`:"";
const fal=e=>e.fal?`<span class="tag">ترخيص فال ${esc(e.fal)}${unv(e)}</span>`:"";
function showDir(){
  $("dirList").hidden=false;$("dirDetail").hidden=true;
  const off=dirKind==="offices",com=dirKind==="companies",r=$("dirRegion").value,c=$("dirCity").value,here=e=>(!r||REGION_OF[e.city]===r)&&(!c||e.city===c);
  $("dirTitle").textContent=off?"مكاتب العقار":com?"الشركات العقارية والمشاريع":"المسوقين والمالكين العقاريين";
  $("dirSub").textContent=off?"اضغط على المكتب لعرض عقاراته وموقعه.":com?"تصفّح شركات التطوير العقاري ومشاريعها.":"اضغط على الاسم لعرض عقاراته والتواصل معه مباشرة.";
  $("dirKinds").innerHTML=off?"":(com?[["all","الشركات"],["projects","المشاريع"]]:[["all","الكل"],["marketer","المسوقين"],["owner","الملاك"]]).map(([k,l])=>`<button class="chip" role="tab" data-k="${k}" aria-selected="${dirFilter===k}">${l}</button>`).join("");
  $("dirKinds").hidden=off;
  if(com&&dirFilter==="projects")return paint($("dirGrid"),newestFirst(PROJECTS.filter(here)),"لا توجد مشاريع في هذا المكان بعد.",projCard);
  const rows=ENTS[dirKind].filter(e=>here(e)&&(dirFilter==="all"||e.kind===dirFilter));
  $("dirGrid").innerHTML=rows.map(e=>`<article class="card ent" tabindex="0" role="button" data-ent="${entRef(e)}">${hasCover(e)?cover(e):""}<div class="body">${head(e,"h3")}<div class="meta"><span>${I.pin}${esc(e.city)}</span>${rateChip(e)}<span>${I.list}${com?`عدد المشاريع: ${nf(projectsOf(e).length)}`:`${nf(openOf(e).length)} إعلان`}</span></div>${com?`<span class="tag">${esc(e.spec)}</span>`:fal(e)}</div></article>`).join("")||blank("لا يوجد أحد مسجّل في هذا المكان بعد.");
}
// رأس صفحة الناشر. manage: نسخة صاحب الحساب داخل «حسابي» ومعها أزرار الإدارة
function profile(e,manage){
  const cov=hasCover(e),has=k=>e[k];
  const btns=(k,add,change,drop)=>`<button class="pill" data-pic="${k}">${k==="ava"?I.user:I.image}${has(k)?change:add}</button>${has(k)?`<button class="pill" data-drop="${k}">${drop}</button>`:""}`;
  const reach=`<div class="contact"><a class="call" href="tel:${esc(e.phone)}">${I.phone}${e.kind==="office"?"اتصل بالمكتب":e.kind==="company"?"اتصل بالشركة":"اتصل الآن"}</a>${waBtn(e.wa||e.phone,"السلام عليكم، وصلت لكم من سكنى وأستفسر عن العقارات المعروضة.","واتساب")}</div>${e.phone2||e===mine?`<div class="logobtns">${e.phone2?`<a class="pill" href="tel:${esc(e.phone2)}">${I.phone}رقم آخر: ${esc(e.phone2)}</a>`:""}${e===mine?'<button class="pill add" data-account>إدارة حسابي</button>':""}</div>`:""}`;
  const tools=()=>`${specs([["رقم الجوال",e.phone],["رقم الواتساب",e.wa||e.phone],["رقم آخر",e.phone2]])}
  <div class="logobtns"><button class="pill" data-editacc>تعديل البيانات</button>${btns("ava","أضف صورة شخصية","تغيير الصورة الشخصية","إزالة الصورة")}${cov?btns("logo","أضف شعار الخلفية","تغيير شعار الخلفية","إزالة الشعار"):""}<button class="pill" data-ent="${entRef(e)}">صفحتي عند الزوار</button><button class="pill" data-logout>تسجيل الخروج</button><button class="pill" data-dropacc>حذف الحساب</button></div>`;
  return `<div class="ohead">${cov?cover(e):""}${head(e,"h2")}<div class="meta"><span>${I.pin}${esc(e.city)}${e.dist?`، ${esc(e.dist)}`:""}</span>${rateChip(e)}${e.spec?`<span class="tag">${esc(e.spec)}</span>`:""}${e.cr?`<span class="tag">سجل تجاري ${esc(e.cr)}${unv(e)}</span>`:""}${fal(e)}</div>${e.about?`<p class="hint">${esc(e.about)}</p>`:""}${manage?tools():reach}</div>`;
}
function showEntity(e){
  $("dirList").hidden=true;$("dirDetail").hidden=false;$("dirHead").innerHTML=profile(e);
  const cov=hasCover(e),geo=cov&&e.geo||GEO[e.city];
  revFor=e.id;$("dirRev").innerHTML=revBox(e);loadRevs(e);
  $("dirMap").innerHTML=e.kind==="owner"?"":`<section class="box" style="margin-top:14px"><h2>${e.kind==="office"?"موقع المكتب":e.kind==="company"?"مقر الشركة":"نطاق العمل"}</h2>${mapBox(geo,!cov?.12:e.exact?.006:e.wide?.08:.02,!cov?`يعمل في ${esc(e.city)} وما حولها.`:e.exact?"الموقع حدّده صاحب الحساب.":"موقع تقريبي.",`${e.dist||""} ${e.city}`)}</section>`;
  const rows=listingsOf(e).sort((a,b)=>doneLast(a,b)||a.mins-b.mins),title=`العقارات المعروضة (${nf(openOf(e).length)})`;$("dirMore").innerHTML="";
  if(e.kind==="company"){
    const ps=projectsOf(e);$("dirCount").textContent=`مشاريع الشركة (${nf(ps.length)})`;
    paint($("dirItems"),ps,"لا توجد مشاريع معروضة حالياً.",projCard);
    if(rows.length)$("dirMore").innerHTML=`<h3 class="h3">${title}</h3><div class="grid">${rows.map(card).join("")}</div>`;
    return;
  }
  $("dirCount").textContent=title;
  paint($("dirItems"),rows,"لا توجد عقارات معروضة حالياً.");
}

/* ---------- تقييم المعلن: بالدخول برقم الجوال، تقييم واحد لكل رقم ويتعدّل ---------- */
let revFor=null;const revCache=new Map();
const day=t=>new Date(t).toLocaleDateString("ar-SA-u-ca-gregory",{dateStyle:"medium"});
function revBox(e){
  const my=myRevs.get(e.id),own=!!mine&&mine.id===e.id;
  const act=own?'<p class="hint">هذي تقييمات الزوار لحسابك. ما تقدر تعدّلها ولا تحذفها، وتقدر تبلّغ عن تقييم مسيء من صفحة الشكاوى.</p>'
    :my&&my.hidden?'<p class="closed">أخفت الإدارة تقييمك لهذا المعلن.</p>'
    :`<div class="logobtns"><button class="pill add" data-rate>${I.star}${my?"عدّل تقييمك":"قيّم المعلن"}</button>${my?'<button class="pill" data-unrate>احذف تقييمي</button>':""}</div>`;
  return `<section class="box revs" style="margin-top:14px"><h2>التقييمات</h2>${e.rates?`<div class="rsum"><b aria-hidden="true">${nf(+e.rate.toFixed(1))}</b><div>${stars(e.rate,`التقييم ${rateTxt(e.rate,e.rates)}`)}<small>${revCount(e.rates)}</small></div></div>`:'<p class="hint">ما عنده تقييمات بعد.</p>'}
  ${act}<div id="revList"></div>${own?"":'<p class="hint">التقييم لمن يدخل برقم جواله: تقييم واحد لكل رقم، وتقدر تعدّله. يظهر اسمك ونجومك وتعليقك، ورقمك ما يظهر لأحد.</p>'}</section>`;
}
async function loadRevs(e){
  const put=l=>{if(revFor!==e.id||!$("revList"))return;$("revList").innerHTML=l.map(r=>`<article class="rev"><div><b>${esc(r.name)}</b>${stars(r.stars,`${nf(r.stars)} من 5`)}</div>${r.text?`<p>${esc(r.text)}</p>`:""}<small>${day(r.edited)}${r.edited>r.at?" (معدّل)":""}</small></article>`).join("")};
  if(!e.rates)return;
  if(revCache.has(e.id))return put(revCache.get(e.id));
  try{const l=await db.reviews(e.id);revCache.set(e.id,l);put(l)}catch(x){console.warn(x)}
}
const vdlg=$("vdlg"),WORD=["","سيئ","مقبول","جيد","جيد جداً","ممتاز"];let vFor=null,vPick=0;
$("vStars").innerHTML=[1,2,3,4,5].map(i=>`<button type="button" role="radio" aria-checked="false" data-v="${i}" aria-label="${nf(i)} من 5، ${WORD[i]}">★</button>`).join("");
function pickStars(n){
  vPick=n;$("vWord").textContent=n?WORD[n]:"اضغط على النجوم";
  $("vStars").querySelectorAll("button").forEach(b=>{b.classList.toggle("on",+b.dataset.v<=n);b.setAttribute("aria-checked",+b.dataset.v===n)});
}
$("vStars").onclick=e=>{const b=e.target.closest("button");if(b)pickStars(+b.dataset.v)};
// غير الداخل: يدخل برقم جواله أولاً، ثم تفتح نافذة التقييم
function openRate(e){
  if(!e)return;
  if(!me){openLogin(null,()=>openRate(ADV.get(e.id)));return}
  if(mine&&mine.id===e.id)return;
  const my=myRevs.get(e.id);if(my&&my.hidden){toast("أخفت الإدارة تقييمك لهذا المعلن، ولا يمكن تعديله.");return}
  vFor=e;$("vdlgTitle").textContent=my?`عدّل تقييمك لـ«${e.name}»`:`قيّم «${e.name}»`;
  $("wVName").hidden=!!mine;$("vName").value=myName;$("vText").value=my?my.text:"";pickStars(my?my.stars:0);
  $("vSend").textContent=my?"احفظ التعديل":"انشر التقييم";vdlg.showModal();
}
$("vCancel").onclick=()=>vdlg.close();
$("vSend").onclick=()=>{
  const name=$("vName").value.trim(),text=$("vText").value.trim(),e=vFor,had=myRevs.has(e.id);
  if(!vPick){toast("اختر عدد النجوم");return}
  if(!mine&&name.length<2){$("vName").focus();toast("اكتب اسمك، حرفين على الأقل");return}
  busy($("vSend"),async()=>{
    await db.rate(e.id,vPick,text,mine?null:name);revCache.delete(e.id);await reload();vdlg.close();show();
    toast(had?"حُفظ تعديل تقييمك.":"شكراً، نُشر تقييمك.");
  },"جارٍ النشر…");
};
function unrate(btn){
  const e=ADV.get(revFor);if(!e||!confirm(`حذف تقييمك لـ«${e.name}»؟`))return;
  busy(btn,async()=>{await db.unrate(e.id);revCache.delete(e.id);await reload();show();toast("حُذف تقييمك.")},"جارٍ الحذف…");
}

/* ---------- حسابي: اختيار نوع الحساب والتسجيل، ثم الإدارة وإضافة الإعلانات ---------- */
const TYPES={marketer:[I.user,"تسوّق عقارات غيرك برخصة فال"],owner:[I.pin,"تعرض عقارك بنفسك"],office:[I.building,"مكتب وساطة بسجل تجاري ورخصة فال"],company:[I.towers,"شركة تعرض مشاريعها وعقاراتها"]};
function showAccount(){
  const v=$("accView"),plus=svg('<path d="M12 5v14M5 12h14"/>');
  if(boot!=="ok"){v.innerHTML=blank();return}
  if(!mine){
    v.innerHTML=`<h1 class="ptitle">حسابي</h1><p class="psub">تبي تعلن عن عقار؟ اختر نوع حسابك وسجّل بياناتك، وبعدها تضيف إعلاناتك من هنا.</p>
    <p class="by free">تبي تشتري أو تستأجر؟ ما تحتاج تسجيل. تصفّح واتصل بالمعلن مباشرة.</p>
    <div class="logobtns">${me?`<button class="pill" data-logout>دخلت برقم ${esc(me.phone)}. تسجيل الخروج</button>${myName?'<button class="pill" data-dropacc>حذف حسابي وتقييماتي</button>':""}`:'<button class="pill" data-login>عندك حساب؟ سجّل دخولك</button>'}</div>
    ${me&&myName?`<p class="hint">دخلت باسم «${esc(myName)}» لتقييم المعلنين، وقيّمت ${myRevs.size?`${nf(myRevs.size)} من المعلنين`:"لا أحد بعد"}. حسابك هذا ما يظهر في الدليل.</p>`:""}
    <div class="types">${Object.entries(TYPES).map(([k,[i,t]])=>`<button data-reg="${k}"><span class="avatar ${k}" aria-hidden="true">${i}</span><span><b>${KIND[k]}</b><small>${t}</small></span>${I.next}</button>`).join("")}</div>`;
    return;
  }
  const ads=data.filter(isMine).sort((a,b)=>b.id-a.id),ps=myProjects(),com=mine.kind==="company",seen=ads.reduce((n,d)=>n+(stats.get(d.id)||{views:0}).views,0);
  const part=(t,rows,tpl,empty)=>`<h3 class="h3">${t} (${nf(rows.length)})</h3><div class="grid">${rows.map(tpl).join("")||`<div class="empty">${empty}</div>`}</div>`;
  v.innerHTML=`<h1 class="ptitle">حسابي</h1><p class="psub">إعلاناتك محفوظة في حسابك وتظهر لكل زوار سكنى.${ads.length?` انشافت ${nf(seen)} مرة في آخر 30 يوم، وتفاصيلها في صفحة كل إعلان.`:""}</p>${mine.suspended?'<p class="by free">حسابك موقوف من الإدارة، وإعلاناتك مخفية عن الزوار.</p>':""}
  <div class="addrow"><button class="pill" data-addad>${plus}أضف إعلان</button>${com?`<button class="pill" data-addprj>${plus}أضف مشروع</button>`:""}</div>${profile(mine,true)}
  ${com?part("مشاريعي",ps,projCard,"ما أضفت أي مشروع بعد."):""}${part("إعلاناتي",ads,card,"ما أضفت أي إعلان بعد.")}`;
}$("dirKinds").onclick=e=>{const b=e.target.closest("button");if(b){dirFilter=b.dataset.k;showDir()}};
const syncDir=()=>{setOptions($("dirCity"),citiesOf($("dirRegion").value),!!$("dirRegion").value)};
$("dirRegion").onchange=()=>{syncDir();showDir()};$("dirCity").onchange=showDir;
$("back").onclick=()=>history.back();
let picking="ava";
$("picFile").onchange=async e=>{
  const f=e.target.files[0],who=mine,k=picking;e.target.value="";if(!f||!who)return;
  let src;try{src=await shrink(f,k==="logo"?700:320,k==="logo"?{alpha:true}:{square:true})}
  catch(x){toast("تعذّر فتح الملف. اختر صورة بصيغة PNG أو JPG.");return}
  toast("جارٍ رفع الصورة…");await changePic(k,src,"حُفظت الصورة.");
};
async function changePic(k,src,done){
  try{await db.setPic(k,mine,src);await reload();if(st.v==="account"&&!st.ad&&st.prj==null)showAccount();toast(done)}catch(e){fail(e)}
}

/* ---------- الضغط على الإعلانات والناشرين والقلب والرقم في كل الصفحات ---------- */
document.addEventListener("click",e=>{
  const at=s=>e.target.closest(s);let b;
  if(b=at(".heart")){
    const i=+b.dataset.id;setFav(i,!favs.has(i));
    document.querySelectorAll(`.heart[data-id="${i}"]`).forEach(x=>x.setAttribute("aria-pressed",favs.has(i)));
    if(st.v==="fav"&&!st.ad)renderFav();
  }else if(b=at(".call[data-phone]")){
    if(b.dataset.shown)location.href="tel:"+b.dataset.phone;else{b.dataset.shown=1;b.textContent=b.dataset.phone;const id=adIdAt(b);if(id)count(id,"call")}
  }else if(b=at("a")){if(b.matches(".wa")){const id=adIdAt(b);if(id)count(id,"whatsapp")}return}
  else if(b=at("[data-pic]")){picking=b.dataset.pic;$("picFile").click()}
  else if(b=at("[data-drop]")){const k=b.dataset.drop;changePic(k,"",k==="logo"?"أُزيل الشعار.":"أُزيلت الصورة.")}
  else if(at("[data-retry]")){boot="loading";show();reload().then(show)}
  else if(at("[data-login]"))openLogin();
  else if(at("[data-logout]"))db.logout().then(()=>reload()).then(()=>{show();scrollTo(0,0);toast("سجّلت خروجك.")});
  else if(at("[data-addprj]"))openProjectForm();
  else if(at("[data-addad]"))openAdForm();
  else if(b=at("[data-reg]"))openAccountForm(b.dataset.reg);
  else if(at("[data-editacc]"))openAccountForm(mine.kind);
  else if(b=at("[data-dropacc]"))dropAccount(b);
  else if(at("[data-rate]"))openRate(ADV.get(revFor));
  else if(b=at("[data-unrate]"))unrate(b);
  else if(at("[data-account]"))go("account");
  else if(at("[data-editad]"))openAdForm(data.find(d=>d.id===st.ad&&isMine(d)));
  else if(b=at("[data-closead]"))closeAd(st.ad,b);
  else if(b=at("[data-dropad]"))dropAd(st.ad,b);
  else if(at("[data-editprj]"))openProjectForm(myProjects().find(p=>p.id===st.prj));
  else if(b=at("[data-dropprj]"))dropProject(st.prj,b);
  else if(at("[data-back]"))history.back();
  else if(b=at("[data-alert]"))openAlert(+b.dataset.alert);
  else if(b=at("[data-cmp]"))toggleCmp(+b.dataset.cmp);
  else if(b=at("[data-uncmp]")){cmp=cmp.filter(x=>x!==+b.dataset.uncmp);keepCmp();renderCmp();toast("أُزيل من المقارنة.")}
  else if(at("[data-cmpgo]"))openCmp();
  else if(at("[data-clearrecent]")){recent=[];keepRecent();renderRecent();toast("مُسح سجل الإعلانات اللي شفتها.")}
  else if(b=at("[data-unalert]")){alerts=alerts.filter(a=>a.id!==+b.dataset.unalert);keepAlerts();renderAlerts();syncAlerts();syncSaveBtn();toast("حُذف البحث المحفوظ.")}
  else if(at("[data-share]")){const d=st.ad&&data.find(d=>d.id===st.ad),p=st.prj!=null&&PROJECTS.find(p=>p.id===st.prj);if(d||p)share(d?adShare(d):prjShare(p))}
  else if(b=at("[data-slide]"))$("track").scrollBy({left:b.dataset.slide*$("track").clientWidth,behavior:"smooth"});
  else if(b=at("[data-zoom]")){const i=b.querySelector("img");$("zoomImg").src=i.src;$("zoomImg").alt=i.alt;$("zoom").showModal()}
  else if(b=at("[data-ent]")){const [v,ent]=b.dataset.ent.split(":");open_({v,ent})}
  else if(b=at("[data-prj]"))open_({...st,prj:+b.dataset.prj});
  else if(b=at("[data-ad]")){if(b.closest("#cmpdlg"))$("cmpdlg").close();open_({...st,ad:+b.dataset.ad})}
});
document.addEventListener("keydown",e=>{if((e.key==="Enter"||e.key===" ")&&e.target.matches("[data-ent],.mpop")){e.preventDefault();e.target.click()}});

/* ---------- التنقل: كل صفحة لها خطوة في سجل المتصفح ليعمل زر الرجوع في الجوال ---------- */
function show(){
  const ad=st.ad&&data.find(d=>d.id===st.ad),prj=st.prj!=null&&PROJECTS.find(p=>p.id===st.prj);
  // إعلان أو مشروع مفتوح لم يعد موجوداً. أثناء التحميل ننتظر وصول البيانات
  const wait=boot!=="ok"&&!ad&&!prj&&!!(st.ad||st.prj!=null);if(!wait&&(st.ad&&!ad||st.prj!=null&&!prj)){st={v:st.v};history.replaceState(st,"",urlOf(st));toast("الإعلان غير متاح. ربما حُذف أو انتهى ترخيصه.")}
  const sub=!!(ad||prj)||wait,v=st.v,dir=v in ENTS,ent=dir&&ENTS[v].find(e=>e.id===st.ent);if(dir)dirKind=v;
  if($("zoom").open)$("zoom").close();
  ["heroBody","catsWrap","exploreView"].forEach(i=>$(i).hidden=v!=="explore"||sub);
  $("favView").hidden=v!=="fav"||sub;$("dirView").hidden=!dir||sub;$("accView").hidden=v!=="account"||sub;$("adView").hidden=!sub;
  document.querySelectorAll("nav.tabs button").forEach(b=>{const on=b.dataset.view===v;b.classList.toggle("on",on);on?b.setAttribute("aria-current","page"):b.removeAttribute("aria-current")});
  if(ad)showAd(ad);else if(prj)showProject(prj);else if(wait)$("adView").innerHTML=blank();else{
    $("adView").innerHTML="";
    if(v==="fav")renderFav();else if(v==="account")showAccount();else if(!dir)render();else if(ent)showEntity(ent);else showDir();
  }
}
// عنوان الصفحة في المتصفح: ?ad=5 للإعلان، و?project=3 للمشروع، و?offices=… لصفحة المعلن. يُنسخ ويُشارك
const urlOf=s=>s.ad?`?ad=${s.ad}`:s.prj!=null?`?project=${s.prj}`:s.ent!=null?`?${s.v}=${encodeURIComponent(s.ent)}`:location.pathname;
function open_(s){history.replaceState({...st,y:scrollY},"");st={...s,y:0};history.pushState(st,"",urlOf(st));show();scrollTo(0,0)}
function go(v){
  if(v!==st.v&&v in ENTS){dirFilter="all";$("dirRegion").value=$("region").value;syncDir();$("dirCity").value=$("city").value}
  if(v===st.v&&!st.ad&&st.prj==null&&st.ent==null){show();scrollTo(0,0)}else open_({v});
}
addEventListener("popstate",e=>{st=e.state||{v:"explore"};show();scrollTo(0,st.y||0)});
document.querySelector("nav.tabs").onclick=e=>{const b=e.target.closest("button");if(b)go(b.dataset.view)};
$("home").onclick=e=>{e.preventDefault();go("explore")};
$("loginBtn").onclick=()=>go("account");
const syncAccount=()=>{$("loginBtn").textContent=mine?"حسابي":"سجّل كمعلن"};

/* ---------- البيانات من القاعدة ---------- */
// merge: بعد الدخول مباشرة، تُضاف مفضلة الجهاز إلى مفضلة الحساب. بعدها مفضلة الحساب هي المرجع
async function reload(merge){
  try{
    const r=await db.load();me=r.me;data=r.ads;PROJECTS=r.projects;ADV=r.adv;mine=me&&ADV.get(me.id)||null;myRevs=r.myRevs;myName=r.myName;stats=r.stats;
    for(const k in ENTS)ENTS[k]=[...ADV.values()].filter(e=>viewOf(e.kind)===k);
    if(mine){
      const extra=merge?[...favs].filter(i=>!r.favs.includes(i)&&data.some(d=>d.id===i)):[];
      favs=new Set([...r.favs,...extra]);keepFavs();if(extra.length)db.addFavs(extra).catch(console.warn);
    }
    boot="ok";
  }catch(e){console.warn(e);if(boot!=="ok")boot="error"}
  syncAccount();syncPlaces();syncAlerts();
}
/* ---------- انقطاع الإنترنت: شريط أعلى الصفحة، وتحديث البيانات لما يرجع الاتصال ---------- */
const syncNet=()=>{$("netBar").hidden=navigator.onLine!==false};
addEventListener("offline",syncNet);
addEventListener("online",()=>{
  syncNet();const was=boot;toast("رجع الاتصال.");
  reload().then(()=>{if(was!=="ok"&&!document.querySelector("dialog[open]"))show()});
});
syncNet();
/* ---------- الدخول برمز الجوال: للمعلنين، ولمن يقيّم معلناً ---------- */
const ldlg=$("ldlg");let loginKind=null,codeFor="",afterLogin=null;
function loginStep(phone){
  codeFor=phone||"";$("wLPhone").hidden=!!phone;$("wLCode").hidden=$("wLAgain").hidden=!phone;$("lCode").value="";
  $("lLegend").textContent=phone?"رمز التحقق":"رقم الجوال";$("lSend").textContent=phone?"تأكيد":"أرسل الرمز";
  $("lHint").textContent=phone?`أرسلنا رمزاً إلى ${phone}.`:afterLogin?"نرسل رمزاً لجوالك للتأكد أن الرقم لك، حتى يكون لكل رقم تقييم واحد. رقمك ما يظهر مع تقييمك.":"نرسل رمزاً لجوالك للتأكد أن الرقم لك. هذا الرقم يظهر للزوار في إعلاناتك.";
  $(phone?"lCode":"lPhone").focus();
}
// kind: نوع الحساب الذي اختاره المعلن الجديد، ويفتح نموذجه بعد الدخول
// then: ما يُنفّذ بعد الدخول بدل فتح «حسابي»، مثل نافذة التقييم
function openLogin(kind,then){loginKind=kind||null;afterLogin=then||null;ldlg.showModal();loginStep()}
$("lCancel").onclick=()=>{afterLogin=null;ldlg.close()};ldlg.oncancel=()=>{afterLogin=null};$("lAgain").onclick=()=>loginStep();
ldlg.onkeydown=e=>{if(e.key==="Enter"&&e.target.matches("input")){e.preventDefault();$("lSend").click()}};
$("lSend").onclick=()=>{
  if(!codeFor){
    const p=mobile($("lPhone").value);if(!p){toast("اكتب رقم جوال صحيح يبدأ بـ 05");return}
    return busy($("lSend"),async()=>{await db.sendCode(p);loginStep(p)},"جارٍ الإرسال…");
  }
  const c=digits($("lCode").value);if(c.length!==6){toast("الرمز 6 أرقام");return}
  busy($("lSend"),async()=>{
    await db.verify(codeFor,c);await reload(true);
    if(afterLogin){const then=afterLogin;afterLogin=null;ldlg.close();show();then();return}
    ldlg.close();go("account");
    if(mine)toast(`أهلاً ${mine.name}`);else if(loginKind)openAccountForm(loginKind);else toast("ما عندك حساب بهذا الرقم. اختر نوع حسابك للتسجيل.");
  },"جارٍ التحقق…");
};

/* ---------- المشترك بين النماذج: الصور والموقع والتحقق ----------
   p بادئة معرّفات الخانات: f للإعلان وj للمشروع وr للحساب (بدون صور) */
function placeSelects(reg,city,onCity=()=>{}){
  reg.innerHTML=REGIONS.map(r=>opt(r[0])).join("");
  reg.onchange=()=>{city.innerHTML=citiesOf(reg.value).map(c=>opt(c)).join("");onCity()};
  city.onchange=onCity;reg.onchange();
}
function formKit(p,box){
  const E=n=>$(p+n),hint=E("GeoMsg").textContent,k={imgs:[],geo:null};
  box.addEventListener("input",e=>e.target.removeAttribute("aria-invalid"));
  // قيمة الخانة، وفارغة إذا كانت مخفية
  k.val=n=>E(n).closest("[hidden]")?"":E(n).value.trim();
  k.lic=n=>/^\d{6,15}$/.test(digits(k.val(n)));
  // rules: [الخانة، صحيحة؟، الرسالة]. يعلّم كل الخانات الناقصة وينقل لأول واحدة. الخانات المخفية لا تُطلب
  k.check=rules=>{
    const bad=rules.filter(([n,ok])=>!ok&&!E(n).closest("[hidden]"));k.clear();
    bad.forEach(([n])=>E(n).setAttribute("aria-invalid","true"));
    if(bad.length){E(bad[0][0]).focus();toast(bad[0][2]+(bad.length>1?`. الخانات الناقصة: ${nf(bad.length)}`:""))}
    return !bad.length;
  };
  k.clear=()=>box.querySelectorAll("[aria-invalid]").forEach(x=>x.removeAttribute("aria-invalid"));
  const thumbs=()=>{if(!E("Thumbs"))return;E("Thumbs").hidden=!k.imgs.length;E("Thumbs").innerHTML=k.imgs.map((s,i)=>`<button type="button" data-x="${i}" aria-label="حذف الصورة ${i+1}"><img src="${s}" alt=""><span aria-hidden="true">×</span></button>`).join("")};
  if(E("Imgs"))E("Imgs").onchange=async e=>{
    const files=[...e.target.files],to=k.imgs;e.target.value="";let bad=0;
    for(const f of files){if(to.length>=8)break;try{to.push(await shrink(f,1400))}catch(x){bad++}}
    thumbs();if(bad)toast("بعض الملفات ليست صوراً مدعومة ولم تُضف.");
  };
  if(E("Thumbs"))E("Thumbs").onclick=e=>{const b=e.target.closest("[data-x]");if(b){k.imgs.splice(+b.dataset.x,1);thumbs()}};
  // الخريطة تبدأ من الموقع المحدد، أو من الحي المكتوب، أو من المحافظة المختارة
  E("Geo").onclick=async()=>{
    const city=E("City").value,typed=k.val("Dist"),hit=typed&&(DISTRICTS[city]||[]).find(d=>distKey(d[0])===distKey(typed)),near=hit&&hit.length>1?hit.slice(1):null;
    const g=await pickPlace(k.geo||near||GEO[city]||[24.7136,46.6753],k.geo?17:near?15:12,!!k.geo);
    if(g){k.geo=g;E("GeoMsg").textContent="تم تحديد الموقع. سيظهر للزوار بعد النشر."}
  };
  placeSelects(E("Region"),E("City"),()=>{E("Dists").innerHTML=distsOf(E("City").value).map(d=>opt(d,bare(d))).join("")});
  // يملأ الموقع والصور من عنصر محفوظ (إعلان أو مشروع أو حساب) لتعديله
  let from=null;
  k.load=o=>{
    from=o;E("Region").value=REGION_OF[o.city];E("Region").onchange();E("City").value=o.city;E("City").onchange();E("Dist").value=o.dist||"";
    k.imgs=[...(o.imgs||[])];k.geo=o.exact?o.geo:null;thumbs();E("GeoMsg").textContent=o.exact?"الموقع محدد سابقاً. اضغط الزر لتحديثه.":hint;
  };
  k.place=()=>{
    const city=E("City").value;
    // غيّر المحافظة بدون تحديد موقع جديد: الموقع القديم لم يعد صحيحاً
    if(from&&k.geo===from.geo&&city!==from.city)k.geo=null;
    const typed=k.val("Dist"),hit=typed&&(DISTRICTS[city]||[]).find(d=>distKey(d[0])===distKey(typed)),at=hit&&hit.length>1;
    return {city,dist:hit?hit[0]:typed,geo:k.geo||(at?hit.slice(1):GEO[city]),exact:!!k.geo,wide:!at};
  };
  k.reset=names=>{names.forEach(n=>E(n).value="");from=null;k.imgs=[];k.geo=null;thumbs();E("GeoMsg").textContent=hint};
  return k;
}

/* ---------- إضافة إعلان وتعديله ---------- */
const dlg=$("dlg"),fill=()=>{$("fCat").innerHTML=CATS[$("fDeal").value].map(c=>opt(c[0],c[1])).join("");syncForm()};
const pick=(i,values)=>{const old=$(i).value;$(i).innerHTML=opt("","اختر")+values.map(v=>Array.isArray(v)?opt(v[0],v[1]):opt(v)).join("");$(i).value=old;if($(i).selectedIndex<0)$(i).value=""};
// الخانات تتغير حسب النوع: الأرض بدون غرف وعمر، والرهن للبيع فقط، ورخصة البناء للمباني
function syncForm(){
  const land=$("fCat").value.startsWith("land_"),sale=$("fDeal").value==="sale";
  ["wRooms","wBaths","wAge"].forEach(i=>$(i).hidden=land);
  $("wPermit").hidden=$("wOccup").hidden=NO_PERMIT.test($("fCat").value);
  $("wLien").hidden=!sale;
  $("fPriceLbl").textContent=sale?"السعر (ريال)":"الإيجار السنوي (ريال)";
  pick("fCond",land?["مطوّرة وجاهزة للبناء","خام غير مطوّرة"]:["جديد","مستخدم بحالة جيدة","يحتاج ترميم","تحت الإنشاء"]);
}
pick("fAvail",["شاغر","مؤجّر","يسكنه المالك"]);pick("fUse",["سكني","تجاري","سكني تجاري","استثماري","زراعي","صناعي"]);
pick("fLien",["لا يوجد","يوجد"]);pick("fFace",[...FACES,"شمالية شرقية","شمالية غربية","جنوبية شرقية","جنوبية غربية"]);
$("fCat").onchange=syncForm;
const adForm=formKit("f",dlg);
const today=()=>new Date().toLocaleDateString("en-CA");
function formOk(){
  const {val,lic}=adForm;
  return adForm.check([["Title",val("Title").length>2,"اكتب عنوان الإعلان"],["Area",+val("Area")>0,"اكتب مساحة أكبر من صفر"],["Price",+val("Price")>0,"اكتب سعراً أكبر من صفر"],
    ["AdLic",lic("AdLic"),"اكتب رقم ترخيص الإعلان بالأرقام"],["LicEnd",val("LicEnd")>=today(),val("LicEnd")?"تاريخ الترخيص منتهي":"اكتب تاريخ انتهاء الترخيص"],["Deed",lic("Deed"),"اكتب رقم صك الملكية بالأرقام"],["Permit",digits(val("Permit")).length>2,"اكتب رقم رخصة البناء"],
    ["Cond",val("Cond"),"اختر حالة العقار"],["Avail",val("Avail"),"اختر الإشغال"],["Use",val("Use"),"اختر استخدام العقار"],["Lien",val("Lien"),"حدد هل على العقار رهن أو قيد"],
    ["Dist",val("Dist").length>1,"اكتب اسم الحي"]]);
}
$("fDeal").onchange=fill;
// الخانة ← الاسم في بيانات الإعلان
const AD_FIELDS={Title:"title",Area:"area",Price:"price",Desc:"desc",Rooms:"rooms",Baths:"baths",AdLic:"adLic",LicEnd:"licEnd",Deed:"deed",Permit:"permit",Occup:"occup",Cond:"cond",Avail:"avail",Use:"use",Lien:"lien",Age:"age",StreetName:"streetName",Street:"street",Face:"face",Plan:"plan",Plot:"plot"};
const clearAd=()=>{adForm.reset([...Object.keys(AD_FIELDS),"Dist"]);editAd=null};let editAd=null;
// d: إعلان منشور لتعديله، وبدونه إعلان جديد
function openAdForm(d){
  if(editAd)clearAd();editAd=d||null;adForm.clear();
  $("dlgTitle").textContent=d?"تعديل الإعلان":"أضف إعلانك";$("save").textContent=d?"احفظ التعديل":"انشر الإعلان";
  $("fBy").innerHTML=`<b>${esc(mine.name)}</b> (${KIND[mine.kind]}) ${esc(mine.phone)}`;
  $("fDeal").value=d?d.deal:deal;fill();if(d||cat!=="all")$("fCat").value=d?d.cat:cat;syncForm();
  if(d){adForm.load(d);for(const n in AD_FIELDS){const x=d[AD_FIELDS[n]];$("f"+n).value=n==="Age"?x??"":x||""}}
  $("fLicEnd").min=today();dlg.showModal();dlg.scrollTop=0;
}
$("cancel").onclick=()=>dlg.close();
$("save").onclick=()=>{
  if(!mine||!formOk())return;
  const v=adForm.val,old=editAd;
  const rec={deal:$("fDeal").value,cat:$("fCat").value,title:v("Title"),...adForm.place(),area:+v("Area"),price:+v("Price"),desc:v("Desc"),
    adLic:digits(v("AdLic")),licEnd:v("LicEnd"),deed:digits(v("Deed")),permit:v("Permit"),occup:v("Occup"),cond:v("Cond"),avail:v("Avail"),use:v("Use"),lien:v("Lien"),
    age:v("Age")===""?undefined:Math.max(0,+v("Age")),streetName:v("StreetName"),street:Math.max(0,+v("Street")),face:v("Face"),plan:v("Plan"),plot:v("Plot"),
    rooms:Math.max(0,+v("Rooms")),baths:Math.max(0,+v("Baths")),imgs:adForm.imgs};
  busy($("save"),async()=>{
    const n=await db.saveAd(rec,old);await reload();clearAd();dlg.close();
    if(old){show();scrollTo(0,0);toast("حُفظ التعديل.");return}
    const d=data.find(d=>d.id===n);open_({v:"account",ad:n});toast(d&&d.hidden?"وصل إعلانك، ويظهر للزوار بعد الموافقة.":"نُشر إعلانك.");
  });
};
function closeAd(n,btn){
  const d=data.find(d=>d.id===n&&isMine(d));if(!d)return;
  busy(btn,async()=>{await db.setClosed(d,!d.closed);await reload();show();toast(d.closed?"رجع الإعلان متاحاً.":`${doneLbl(d)}. ظهر الشريط الأحمر على الإعلان.`)});
}
function dropAd(n,btn){
  const d=data.find(d=>d.id===n&&isMine(d));
  if(!d||!confirm(`حذف «${d.title}»؟ لا يمكن التراجع.`))return;
  busy(btn,async()=>{await db.dropAd(d);favs.delete(n);keepFavs();await reload();open_({v:"account"});toast("حُذف الإعلان.")},"جارٍ الحذف…");
}

/* ---------- تسجيل الحساب وتعديله ---------- */
const rdlg=$("rdlg"),regForm=formKit("r",rdlg);let regKind="owner";
const NAME_LBL={marketer:"اسم المسوّق",owner:"اسم المالك",office:"اسم المكتب",company:"اسم الشركة"};
pick("rSpec",["تطوير عقاري","تطوير وإدارة أملاك","استثمار عقاري","إسكان وتطوير","تطوير سياحي","مقاولات وتطوير"]);
// الخانات تتغير حسب نوع الحساب: السجل التجاري للمكتب والشركة، وفال للجميع عدا المالك (واختيارية للشركة)
function openAccountForm(kind){
  if(!me)return openLogin(kind);
  const cov=hasCover({kind});regKind=kind;regForm.clear();
  $("rdlgTitle").textContent=mine?"تعديل البيانات":`تسجيل حساب: ${KIND[kind]}`;$("rSave").textContent=mine?"احفظ التعديل":"سجّل الحساب";
  $("rNameLbl").textContent=NAME_LBL[kind];$("wSpec").hidden=kind!=="company";$("wDocs").hidden=kind==="owner";$("wCr").hidden=$("wGeo").hidden=$("rDistReq").hidden=!cov;$("rFalReq").hidden=kind==="company";
  if(mine){
    regForm.load(mine);
    for(const [n,x] of [["Name",mine.name],["Spec",mine.spec],["About",mine.about],["Cr",mine.cr],["Fal",mine.fal],["Wa",mine.wa],["Phone2",mine.phone2]])$("r"+n).value=x||"";
  }
  $("rPhone").value=me.phone;rdlg.showModal();rdlg.scrollTop=0;
}
const clearReg=()=>regForm.reset(["Name","Spec","About","Cr","Fal","Phone","Wa","Phone2","Dist"]);
$("rCancel").onclick=()=>rdlg.close();
rdlg.onclose=()=>{if(mine)clearReg()};
$("rSave").onclick=()=>{
  const v=regForm.val,cov=hasCover({kind:regKind}),taken=cov&&[...ENTS.offices,...ENTS.companies].some(c=>c!==mine&&norm(c.name)===norm(v("Name")));
  if(!regForm.check([["Name",v("Name").length>1&&!taken,taken?"هذا الاسم مسجّل لحساب آخر":`اكتب ${NAME_LBL[regKind]}`],["Spec",v("Spec"),"اختر التخصص"],["Cr",/^\d{10}$/.test(digits(v("Cr"))),"رقم السجل التجاري 10 أرقام"],
    ["Fal",regKind==="company"&&!v("Fal")||regForm.lic("Fal"),"اكتب رقم رخصة فال بالأرقام"],["Wa",!v("Wa")||mobile(v("Wa")),"رقم الواتساب يبدأ بـ 05"],
    ["Phone2",!v("Phone2")||/^\d{7,14}$/.test(digits(v("Phone2"))),"الرقم الآخر غير صحيح"],["Dist",!cov&&!v("Dist")||v("Dist").length>1,"اكتب اسم الحي"]]))return;
  const fresh=!mine;
  const info={name:v("Name"),...regForm.place(),spec:v("Spec"),about:v("About"),cr:digits(v("Cr")),fal:digits(v("Fal")),wa:mobile(v("Wa")),phone2:digits(v("Phone2"))};
  busy($("rSave"),async()=>{
    await db.saveAccount(regKind,info,mine);await reload(fresh);clearReg();rdlg.close();show();scrollTo(0,0);
    toast(fresh?"سُجّل حسابك. تقدر تضيف إعلانك الآن.":"حُفظ التعديل.");
  });
};
// المعلن يحذف حسابه وإعلاناته، ومن دخل للتقييم فقط يحذف حسابه وتقييماته
function dropAccount(btn){
  const adv=!!mine;
  if(!me||!confirm(adv?`حذف حساب «${mine.name}» وكل إعلاناته${mine.kind==="company"?" ومشاريعه":""} وتقييماته نهائياً؟ لا يمكن التراجع.`:"حذف حسابك وكل تقييماتك نهائياً؟ لا يمكن التراجع."))return;
  busy(btn,async()=>{await db.dropAccount();revCache.clear();await reload();show();scrollTo(0,0);toast(adv?"حُذف الحساب وإعلاناته.":"حُذف حسابك وتقييماتك.")},"جارٍ الحذف…");
}
function dropProject(n,btn){
  const p=myProjects().find(p=>p.id===n);
  if(!p||!confirm(`حذف «${p.title}»؟ لا يمكن التراجع.`))return;
  busy(btn,async()=>{await db.dropProject(p);await reload();open_({v:"account"});toast("حُذف المشروع.")},"جارٍ الحذف…");
}

/* ---------- إضافة مشروع وتعديله: للشركة المسجّلة فقط، وينزل باسمها ---------- */
const pdlg=$("pdlg"),prjForm=formKit("j",pdlg),READY="جاهز للتسليم",OFFPLAN="على الخارطة";
pick("jType",Object.keys(UNIT_CAT));pick("jStatus",[OFFPLAN,"تحت الإنشاء",READY]);
$("jFeats").innerHTML=["حديقة","مسجد","مواقف خاصة","مصاعد","حراسة","مسبح","نادٍ رياضي","منطقة أطفال","ممشى","مدخل ذكي"].map(f=>`<button type="button" class="chip" aria-pressed="false">${f}</button>`).join("");
$("jFeats").onclick=e=>{const b=e.target.closest("button");if(b)b.setAttribute("aria-pressed",b.getAttribute("aria-pressed")!=="true")};
// الخانات تتغير حسب الحالة: الترخيص مطلوب للبيع على الخارطة، والجاهز إنجازه 100٪
function syncProject(){
  const s=$("jStatus").value;
  $("wDone").hidden=s===READY;$("jLicReq").hidden=s!==OFFPLAN;
  $("jYearLbl").textContent=s===READY?"سنة الإنجاز":"سنة التسليم المتوقعة";
}
$("jStatus").onchange=syncProject;
const PRJ_FIELDS={Title:"title",Type:"type",Units:"units",Price:"price",A0:"a0",A1:"a1",Desc:"desc",Status:"status",Done:"done",Year:"year",Lic:"lic"};
const featBtns=[...$("jFeats").children],pressFeats=list=>featBtns.forEach(b=>b.setAttribute("aria-pressed",list.includes(b.textContent)));
const clearPrj=()=>{prjForm.reset([...Object.keys(PRJ_FIELDS),"More","Dist"]);pressFeats([]);editPrj=null};let editPrj=null;
// p: مشروع منشور لتعديله، وبدونه مشروع جديد
function openProjectForm(p){
  if(editPrj)clearPrj();editPrj=p||null;prjForm.clear();
  $("pdlgTitle").textContent=p?"تعديل المشروع":"أضف مشروع";$("jSave").textContent=p?"احفظ التعديل":"انشر المشروع";
  if(p){
    prjForm.load(p);for(const n in PRJ_FIELDS)$("j"+n).value=n==="Done"?(p.done===100?"":p.done):p[PRJ_FIELDS[n]]||"";
    pressFeats(p.feat);$("jMore").value=p.feat.filter(f=>!featBtns.some(b=>b.textContent===f)).join("، ");
  }
  $("jBy").textContent=mine.name;syncProject();pdlg.showModal();pdlg.scrollTop=0;
}
$("jCancel").onclick=()=>pdlg.close();
$("jSave").onclick=()=>{
  const {val:v,lic}=prjForm,int=(n,a,b)=>/^\d+$/.test(v(n))&&+v(n)>=a&&+v(n)<=b,year=new Date().getFullYear(),ready=v("Status")===READY;
  if(!mine||!prjForm.check([["Title",v("Title").length>2,"اكتب اسم المشروع"],["Type",v("Type"),"اختر نوع الوحدات"],["Units",int("Units",1,1e6),"اكتب عدد الوحدات"],["Price",+v("Price")>0,"اكتب سعراً أكبر من صفر"],
    ["A0",+v("A0")>0,"اكتب مساحة أكبر من صفر"],["A1",!v("A1")||+v("A1")>=+v("A0"),"المساحة «إلى» أصغر من المساحة «من»"],
    ["Status",v("Status"),"اختر حالة المشروع"],["Done",int("Done",0,99),"اكتب نسبة الإنجاز من 0 إلى 99"],["Year",ready?int("Year",1950,year):int("Year",year,year+20),ready?"اكتب سنة إنجاز صحيحة":"اكتب سنة تسليم من هذه السنة أو بعدها"],
    ["Lic",v("Status")===OFFPLAN||v("Lic")?lic("Lic"):true,"اكتب رقم ترخيص المشروع بالأرقام"],["Dist",v("Dist").length>1,"اكتب اسم الحي"]]))return;
  const old=editPrj,feat=featBtns.filter(b=>b.getAttribute("aria-pressed")==="true").map(b=>b.textContent).concat(v("More").split(/[،,]/).map(s=>s.trim()).filter(Boolean));
  const rec={title:v("Title"),...prjForm.place(),type:v("Type"),cat:UNIT_CAT[v("Type")],status:v("Status"),done:ready?100:+v("Done"),units:+v("Units"),price:+v("Price"),
    a0:+v("A0"),a1:+v("A1"),year:+v("Year"),feat:[...new Set(feat)],lic:digits(v("Lic")),desc:v("Desc"),imgs:prjForm.imgs};
  busy($("jSave"),async()=>{
    const n=await db.saveProject(rec,old);await reload();clearPrj();pdlg.close();
    if(old){show();scrollTo(0,0);toast("حُفظ التعديل.");return}
    open_({v:"account",prj:n});toast("نُشر المشروع.");
  });
};

/* ---------- البداية ---------- */
$("region").innerHTML=opt("","الكل")+REGIONS.map(r=>opt(r[0])).join("");
$("dirRegion").innerHTML=$("region").innerHTML;
syncPlaces();syncDir();syncAccount();syncSaveBtn();
history.scrollRestoration="manual";
// رابط مشارَك يفتح الإعلان أو المشروع أو المعلن، وزر الرجوع يرجع لاستكشف بدل الخروج من الموقع
if(history.state&&history.state.v)st=history.state;else{
  const q=new URLSearchParams(location.search),n=k=>Math.max(0,parseInt(q.get(k),10)||0);let deep=null;
  if(n("ad"))deep={v:"explore",ad:n("ad")};else if(n("project"))deep={v:"companies",prj:n("project")};
  else for(const v of ["offices","companies","people"])if(q.get(v))deep={v,ent:q.get(v)};
  history.replaceState(st,"",location.pathname);if(deep){st={...deep,y:0};history.pushState(st,"",urlOf(st))}
}
show();reload().then(()=>{show();scrollTo(0,st.y||0)});
if(document.fonts)document.fonts.ready.then(stripArrows);
