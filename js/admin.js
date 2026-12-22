// لوحة الإدارة (admin.html). الحماية في القاعدة: دوال staff_* ترفض أي حساب ليس في private.staff، حتى لو عُدّل هذا الملف
// التنقل بعنوان الصفحة: ‎#ads أو ‎#ads/رقم، ومثلها people وprojects وlog
let all={ads:[],projects:[],complaints:[],reviews:[],adv:new Map()},info={log:[]},find="",only="all";
const TABS={ads:"الإعلانات",complaints:"الشكاوى",reviews:"التقييمات",people:"المعلنون",projects:"المشاريع",log:"سجل العمليات"};
const ACTS={listing_approve:"نشر إعلان",listing_reject:"رفض إعلان",listing_remove:"إخفاء إعلان",project_remove:"إخفاء مشروع",project_restore:"إعادة مشروع",verify:"توثيق حساب",unverify:"إلغاء توثيق",suspend:"إيقاف حساب",unsuspend:"رفع إيقاف",review_on:"تفعيل الموافقة قبل النشر",review_off:"إيقاف الموافقة قبل النشر",complaint_reviewing:"مراجعة شكوى",complaint_resolved:"معالجة شكوى",complaint_dismissed:"إغلاق شكوى بدون إجراء",review_hide:"إخفاء تقييم",review_show:"إعادة تقييم"};
const who=id=>all.adv.get(id),catName=d=>(CATS[d.deal].find(c=>c[0]===d.cat)||[,d.cat])[1];
const live=d=>d.active&&!d.hidden&&!d.closed;
const stateOf=d=>!d.active?"المعلن موقوف":d.closed?(d.deal==="sale"?"تم البيع":"تم التأجير"):d.hidden?HIDDEN[d.status]:"منشور";
const FILTERS={
  ads:{all:["الكل",()=>true],pending:["بانتظار الموافقة",d=>d.status==="pending"],live:["منشور",live],closed:["مباع ومؤجّر",d=>d.closed],off:["مخفي",d=>!live(d)&&!d.closed&&d.status!=="pending"]},
  people:{all:["الكل",()=>true],plain:["غير موثّق",e=>!e.verified],ok:["موثّق",e=>e.verified],off:["موقوف",e=>e.suspended]},
  projects:{all:["الكل",()=>true],live:["ظاهر",p=>!p.removed],off:["مخفي",p=>p.removed]},
  complaints:{all:["الكل",()=>true],open:["جديدة",c=>c.status==="open"],reviewing:["قيد المراجعة",c=>c.status==="reviewing"],done:["منتهية",c=>!!c.handled_at]},
  reviews:{all:["الكل",()=>true],low:["نجمة أو نجمتان",r=>r.stars<=2&&!r.hidden],live:["ظاهر",r=>!r.hidden],off:["مخفي",r=>r.hidden]}
};
const norm=s=>String(s).replace(/[\u064B-\u0652\u0640]/g,"").replace(/[أإآ]/g,"ا").replace(/ة/g,"ه").replace(/ى/g,"ي").toLowerCase();

/* ---------- البطاقات ---------- */
const tag=t=>`<span class="tag">${esc(t)}</span>`;
const adCard=d=>`<article class="card ent" role="link" tabindex="0" data-go="ads/${d.id}"><div class="pic"><img src="${esc(photosOf(d)[0].src)}" alt="" loading="lazy"><span class="badge">${stateOf(d)}</span></div>
  <div class="body"><h3>${esc(d.title)}</h3>${tag(catName(d))}<div class="meta"><span>${I.pin}${esc(d.city)}</span><span>${I.user}${esc(who(d.by).name)}</span></div><div class="price">${nf(d.price)} <small>ريال</small></div></div></article>`;
const prjCard=p=>`<article class="card ent" role="link" tabindex="0" data-go="projects/${p.id}"><div class="pic"><img src="${esc(photosOf(p)[0].src)}" alt="" loading="lazy"><span class="badge">${p.removed?"مخفي":p.status}</span></div>
  <div class="body"><h3>${esc(p.title)}</h3>${tag(p.type)}<div class="meta"><span>${I.pin}${esc(p.city)}</span><span>${I.towers}${esc(who(p.comp).name)}</span></div></div></article>`;
const face=e=>`<div class="ehead"><div class="avatar ${e.kind}" aria-hidden="true">${e.ava?`<img src="${esc(e.ava)}" alt="">`:esc(e.name[0])}</div><div><h3>${esc(e.name)}</h3><small>${KIND[e.kind]}</small></div></div>`;
const manCard=e=>`<article class="card ent" role="link" tabindex="0" data-go="people/${e.id}"><div class="body">${face(e)}<div class="meta"><span>${I.pin}${esc(e.city)}</span><span>${I.list}${nf(all.ads.filter(d=>d.by===e.id).length)} إعلان</span></div>${tag(e.verified?"موثّق":"غير موثّق")}${e.suspended?tag("موقوف"):""}</div></article>`;
const cmpCard=c=>`<article class="card ent" role="link" tabindex="0" data-go="complaints/${c.ref}"><div class="body"><h3>${CMP_KIND[c.kind]}</h3>${tag(CMP_STATE[c.status])}${tag(c.ref)}<div class="meta"><span>${I.user}${esc(c.name)}</span><span>${I.clock}${when(c.created_at)}</span></div><p class="hint">${esc(c.details.slice(0,110))}</p></div></article>`;
const advName=r=>(who(r.by)||{name:"معلن محذوف أو موقوف"}).name;
const revCard=r=>`<article class="card ent" role="link" tabindex="0" data-go="reviews/${r.id}"><div class="body"><h3>${esc(advName(r))}</h3>${stars(r.stars,`${nf(r.stars)} من 5`)} ${r.hidden?tag("مخفي"):""}<div class="meta"><span>${I.user}${esc(r.name)}</span><span>${I.clock}${when(r.edited)}</span></div>${r.text?`<p class="hint">${esc(r.text.slice(0,140))}</p>`:""}</div></article>`;
const CARD={ads:adCard,people:manCard,projects:prjCard,complaints:cmpCard,reviews:revCard};
const TEXT={
  ads:d=>`${d.id} ${d.title} ${d.city} ${d.dist} ${who(d.by).name} ${who(d.by).phone} ${d.adLic}`,
  people:e=>`${e.name} ${e.phone} ${e.cr} ${e.fal} ${e.city}`,
  projects:p=>`${p.title} ${p.city} ${who(p.comp).name} ${p.lic}`,
  complaints:c=>`${c.ref} ${c.name} ${c.phone} ${c.listing_no||""} ${c.details}`,
  reviews:r=>`${r.name} ${advName(r)} ${r.text}`
};
const rowsOf=t=>t==="people"?[...all.adv.values()]:all[t];

/* ---------- الصفحات ---------- */
const box=(t,b)=>`<section class="box"><h2>${t}</h2>${b}</section>`;
const btn=(act,label,main)=>`<button class="pill${main?" add":""}" data-act="${act}">${label}</button>`;
const reason=t=>t?`<p class="closed">السبب: ${esc(t)}</p>`:"";
const shots=x=>x.imgs.length?`<div class="grid">${x.imgs.map((s,i)=>`<a class="card" href="${esc(s)}" target="_blank" rel="noopener"><div class="pic"><img src="${esc(s)}" alt="صورة ${i+1}" loading="lazy"></div></a>`).join("")}</div>`:'<p class="hint">لا توجد صور مرفوعة.</p>';
const mapLink=x=>x.geo?`<a class="pill" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${x.geo.join("%2C")}">${I.pin}${x.exact?"افتح الموقع على الخريطة":"افتح الموقع التقريبي"}</a>`:"";
const ownerRow=e=>`<div class="entrow ent" role="link" tabindex="0" data-go="people/${e.id}">${face(e)}${I.next}</div>${specs([["الجوال",e.phone],["رخصة فال",e.fal],["السجل التجاري",e.cr],["التوثيق",e.verified?"موثّق":"غير موثّق"]])}`;
const page=(top,rest)=>`<button class="back" data-back>${I.prev}رجوع</button><div class="ad">${top}${rest}</div>`;

function showList(t){
  const all_=rowsOf(t),f=FILTERS[t];if(!f[only])only="all";
  $("view").innerHTML=`<h1 class="ptitle">${TABS[t]}</h1>
  ${t==="ads"?`<section class="box"><h2>الموافقة قبل النشر: ${info.require_review?"مفعّلة":"مطفية"}</h2><p>${info.require_review?"أي إعلان جديد ينتظر موافقتك قبل أن يظهر للزوار.":"الإعلانات الجديدة تظهر للزوار مباشرة."}</p><div class="logobtns">${btn("review",info.require_review?"أطفئها":"فعّلها")}</div></section>`:""}
  <div class="filters"><label class="fld">بحث<input id="find" type="search" value="${esc(find)}" placeholder="${t==="people"?"الاسم أو الجوال أو السجل":t==="complaints"?"رقم الشكوى أو الاسم أو الجوال":t==="reviews"?"اسم المقيّم أو المعلن أو نص التعليق":"العنوان أو المعلن أو رقم الترخيص"}"></label>
  <div class="kinds" style="margin-top:12px">${Object.entries(f).map(([k,[l,fn]])=>`<button class="chip" data-only="${k}" aria-pressed="${only===k}">${l} (${nf(all_.filter(fn).length)})</button>`).join("")}</div></div>
  <div class="grid" id="rows"></div>`;
  const draw=()=>{const q=norm(find).trim(),r=all_.filter(x=>f[only][1](x)&&(!q||norm(TEXT[t](x)).includes(q)));$("rows").innerHTML=r.map(CARD[t]).join("")||'<div class="empty">لا يوجد شيء هنا.</div>'};
  $("find").oninput=e=>{find=e.target.value;draw()};draw();
}
function showAd(d){
  const acts=d.status==="pending"?btn("approve","وافق وانشره",1)+btn("reject","ارفضه"):/^(removed|rejected)$/.test(d.status)?btn("approve","أعد نشره",1):btn("remove","أخفِ الإعلان");
  $("view").innerHTML=page(`<section class="box"><h1>${esc(d.title)}</h1>${tag(stateOf(d))}${tag(catName(d))}<div class="price">${nf(d.price)} <small>ريال${d.deal==="rent"?" / سنوياً":""}</small></div>${reason(d.note)}<div class="logobtns">${acts}</div></section>`,
  box("التراخيص",specs([["ترخيص الإعلان",d.adLic],["ينتهي في",d.licEnd],["صك الملكية",d.deed],["رخصة البناء",d.permit],["شهادة الإشغال",d.occup]])+'<p class="hint">طابق الأرقام في موقع الهيئة العامة للعقار. رقم الصك كاملاً لا يظهر للزوار.</p>')
  +box("المعلن",ownerRow(who(d.by)))+(s=>box("الإحصائيات (آخر 30 يوم)",specs([["المشاهدات",nf(s.views)],["ضغطات «اظهر الرقم»",nf(s.calls)],["ضغطات واتساب",nf(s.wa)]])+'<p class="hint">تقريبية: الجهاز نفسه يُحسب مرة في اليوم.</p>'))((all.stats&&all.stats.get(d.id))||{views:0,calls:0,wa:0})+box("الصور",shots(d))
  +box("العقار",specs([["رقم الإعلان",d.id],["المساحة",`${nf(d.area)} م²`],["المدينة",d.city],["الحي",d.dist],["الشارع",d.streetName],["المخطط",d.plan],["القطعة",d.plot],["الحالة",d.cond],["الإشغال",d.avail],["الاستخدام",d.use],["رهن أو قيد",d.lien]])+(d.desc?`<p style="margin-top:12px">${esc(d.desc)}</p>`:"")+mapLink(d)));
}
function showProject(p){
  $("view").innerHTML=page(`<section class="box"><h1>${esc(p.title)}</h1>${tag(p.removed?"مخفي":"ظاهر للزوار")}${reason(p.note)}<div class="logobtns">${p.removed?btn("prjShow","أعد إظهاره",1):btn("prjHide","أخفِ المشروع")}</div></section>`,
  box("بيانات المشروع",specs([["ترخيص المشروع",p.lic],["الحالة",p.status],["الإنجاز",`${nf(p.done)}٪`],["نوع الوحدات",p.type],["عدد الوحدات",nf(p.units)],["يبدأ من",`${nf(p.price)} ريال`],["المدينة",p.city],["الحي",p.dist]])+(p.desc?`<p style="margin-top:12px">${esc(p.desc)}</p>`:"")+mapLink(p))
  +box("الشركة",ownerRow(who(p.comp)))+box("الصور",shots(p)));
}
function showPerson(e){
  const ads=all.ads.filter(d=>d.by===e.id),ps=all.projects.filter(p=>p.comp===e.id),list=(t,r,c)=>r.length?`<h2 class="h3">${t} (${nf(r.length)})</h2><div class="grid">${r.map(c).join("")}</div>`:"";
  $("view").innerHTML=page(`<section class="box">${face(e)}<div style="margin-top:12px">${tag(e.verified?"موثّق":"غير موثّق")}${e.suspended?tag("موقوف"):""}</div><div class="logobtns">${e.verified?btn("unverify","ألغِ التوثيق"):btn("verify","وثّق الحساب",1)}${e.suspended?btn("unsuspend","ارفع الإيقاف",1):btn("suspend","أوقف الحساب")}</div></section>`,
  box("السجلات",specs([["السجل التجاري",e.cr],["رخصة فال",e.fal]])+(e.cr||e.fal?'<p class="hint">قبل التوثيق طابق الأرقام والاسم في مواقع وزارة التجارة والهيئة العامة للعقار. تغيير الاسم أو السجل لاحقاً يلغي التوثيق تلقائياً.</p>':'<p class="hint">حساب مالك، بدون سجل ولا رخصة فال.</p>'))
  +box("التواصل",specs([["الجوال الموثّق",e.phone],["واتساب",e.wa],["رقم آخر",e.phone2],["المدينة",e.city],["الحي",e.dist],["التخصص",e.spec]])+(e.about?`<p style="margin-top:12px">${esc(e.about)}</p>`:"")))+list("المشاريع",ps,prjCard)+list("الإعلانات",ads,adCard);
}
function showComplaint(c){
  const d=all.ads.find(x=>x.id===c.listing_no),acts=(c.status==="reviewing"?"":btn("cmpReview",c.handled_at?"أعد فتحها":"ابدأ المراجعة"))+(c.handled_at?"":btn("cmpDone","تمت المعالجة",1)+btn("cmpDrop","أغلقها بدون إجراء"));
  $("view").innerHTML=page(`<section class="box"><h1>${CMP_KIND[c.kind]}</h1>${tag(CMP_STATE[c.status])}<p style="margin-top:12px">${esc(c.details)}</p><div class="logobtns">${acts}</div></section>`,
  box("بيانات الشكوى",specs([["رقم الشكوى",c.ref],["تاريخها",when(c.created_at)],["مدة المعالجة",c.handled_at?spent(c.created_at,c.handled_at):""],["الاسم",c.name],["الجوال",c.phone],["رقم الإعلان",c.listing_no]])+'<p class="hint">الجوال كتبه مقدم الشكوى ولم يُتحقق منه برمز.</p>')
  +box("الإجراءات",timeline(c)+'<p class="hint">يراها مقدم الشكوى عندما يتابعها برقمها.</p>')+(c.listing_no?d?`<h2 class="h3">الإعلان</h2><div class="grid">${adCard(d)}</div>`:'<p class="hint">الإعلان حُذف.</p>':""));
}
function showReview(r){
  const e=who(r.by);
  $("view").innerHTML=page(`<section class="box"><h1>تقييم على «${esc(advName(r))}»</h1>${stars(r.stars,`${nf(r.stars)} من 5`)} ${tag(r.hidden?"مخفي عن الزوار":"ظاهر للزوار")}${r.text?`<p style="margin-top:12px">${esc(r.text)}</p>`:'<p class="hint">بدون تعليق.</p>'}<div class="logobtns">${r.hidden?btn("revShow","أعد إظهاره",1):btn("revHide","أخفِ التقييم")}</div></section>`,
  box("بيانات التقييم",specs([["اسم المقيّم",r.name],["النجوم",`${nf(r.stars)} من 5`],["تاريخه",when(r.at)],["آخر تعديل",r.edited>r.at?when(r.edited):""]])+'<p class="hint">الاسم كتبه المقيّم بنفسه، ودخل برقم جوال موثّق برمز. رقمه لا يظهر هنا. الإخفاء لا يحذف التقييم، ويخرجه من متوسط المعلن.</p>')
  +(e?box("المعلن",ownerRow(e)):""));
}
function showLog(){
  $("view").innerHTML=`<h1 class="ptitle">${TABS.log}</h1><p class="psub">آخر 200 عملية. لا يمكن تعديلها ولا حذفها من هنا.</p><div class="ad">${info.log.map(x=>`<section class="box"><h2>${esc(ACTS[x.action]||x.action)}${x.name||/^(complaint_|review_(hide|show))/.test(x.action)?`: <bdi>${esc(x.name||x.target)}</bdi>`:""}</h2>${x.note?`<p>السبب: ${esc(x.note)}</p>`:""}<p class="hint">${when(x.created_at)}${x.staff?` · ${esc(x.staff)}`:""}</p></section>`).join("")||'<div class="empty">لا توجد عمليات بعد.</div>'}</div>`;
}
const route=()=>{const [t,i]=location.hash.slice(1).split("/");return [TABS[t]?t:"ads",i&&decodeURIComponent(i)]};
const current=()=>{const [t,i]=route();return i&&(t==="people"?who(i):t!=="log"&&all[t].find(x=>t==="complaints"?x.ref===i:x.id===+i))};
function show(){
  const [t]=route(),x=current(),wait={ads:all.ads.filter(d=>d.status==="pending").length,complaints:all.complaints.filter(c=>c.status==="open").length};
  $("tabs").innerHTML=Object.entries(TABS).map(([k,l])=>`<button class="chip" data-tab="${k}" aria-pressed="${k===t}">${l}${wait[k]?` (${nf(wait[k])} بانتظارك)`:""}</button>`).join("");
  if(t==="log")showLog();else if(!x)showList(t);else ({ads:showAd,people:showPerson,projects:showProject,complaints:showComplaint,reviews:showReview})[t](x);
}
addEventListener("hashchange",()=>{show();scrollTo(0,0)});

/* ---------- العمليات ---------- */
// نافذة تأكيد مع سبب. ترجع نص السبب، أو null عند الإلغاء
let answer;
function ask(title,text,yes,must){
  $("askTitle").textContent=title;$("askText").textContent=text;$("askYes").textContent=yes;$("askLbl").textContent=typeof must==="string"?must:must?"السبب (يظهر للمعلن)":"ملاحظة للسجل (اختياري)";$("askNote").value="";$("askNote").required=!!must;
  $("ask").showModal();
  return new Promise(r=>{answer=r});
}
$("askForm").onsubmit=e=>{e.preventDefault();if($("askNote").required&&!$("askNote").value.trim()){toast("الخانة مطلوبة");return}answer($("askNote").value.trim());$("ask").close()};
$("askNo").onclick=()=>{answer(null);$("ask").close()};$("ask").oncancel=()=>answer(null);
const cmpOp=(title,text,yes,status,done)=>x=>[title,text,yes,"الإجراء (يظهر لمقدم الشكوى)","handle_complaint",{p_ref:x.ref,p_status:status},done];
// [العنوان، الشرح، نص الزر، هل السبب مطلوب (أو عنوان خانته)، الدالة، بياناتها، رسالة النجاح]
const OPS={
  cmpReview:cmpOp("مراجعة الشكوى","اكتب ما ستفعله، مثل: نتواصل مع المعلن.","احفظ","reviewing","الشكوى قيد المراجعة."),
  cmpDone:cmpOp("إنهاء الشكوى","اكتب ما تم، مثل: أخفينا الإعلان.","أنهِها","resolved","انتهت معالجة الشكوى."),
  cmpDrop:cmpOp("إغلاق بدون إجراء","اكتب السبب، مثل: الإعلان مطابق لترخيصه.","أغلقها","dismissed","أُغلقت الشكوى."),
  approve:x=>["نشر الإعلان","يظهر الإعلان للزوار مباشرة.","انشره",0,"review_listing",{p_listing_id:x.id,p_decision:"approve"},"نُشر الإعلان."],
  reject:x=>["رفض الإعلان","لا يظهر للزوار، ويقدر المعلن يعدّله ويرسله مرة ثانية.","ارفضه",1,"review_listing",{p_listing_id:x.id,p_decision:"reject"},"رُفض الإعلان."],
  remove:x=>["إخفاء الإعلان","يختفي عن الزوار، ولا يقدر المعلن يعيده بنفسه. تقدر تعيده أنت لاحقاً.","أخفِه",1,"review_listing",{p_listing_id:x.id,p_decision:"remove"},"أُخفي الإعلان."],
  prjHide:x=>["إخفاء المشروع","يختفي عن الزوار، ولا تقدر الشركة تعيده بنفسها.","أخفِه",1,"review_project",{p_project_id:x.id,p_remove:true},"أُخفي المشروع."],
  prjShow:x=>["إعادة المشروع","يرجع المشروع ظاهراً للزوار.","أعده",0,"review_project",{p_project_id:x.id,p_remove:false},"رجع المشروع."],
  verify:x=>["توثيق الحساب","تأكدت من الاسم والأرقام في المواقع الرسمية؟ تظهر سجلاته للزوار بدون عبارة «لم يُتحقق منه».","وثّقه",0,"set_verified",{p_profile_id:x.id,p_verified:true},"وُثّق الحساب."],
  unverify:x=>["إلغاء التوثيق","ترجع عبارة «لم يُتحقق منه» بجانب سجلاته.","ألغِه",1,"set_verified",{p_profile_id:x.id,p_verified:false},"أُلغي التوثيق."],
  suspend:x=>["إيقاف الحساب","يختفي المعلن وكل إعلاناته ومشاريعه، ولا يقدر ينشر. تقدر ترفع الإيقاف لاحقاً.","أوقفه",0,"set_suspended",{p_profile_id:x.id,p_suspended:true},"أُوقف الحساب."],
  unsuspend:x=>["رفع الإيقاف","يرجع المعلن وإعلاناته للزوار.","ارفعه",0,"set_suspended",{p_profile_id:x.id,p_suspended:false},"رُفع الإيقاف."],
  revHide:x=>["إخفاء التقييم","يختفي عن الزوار ويخرج من متوسط تقييم المعلن، ولا يقدر صاحبه يعدّله.","أخفِه","السبب (للسجل)","hide_review",{p_review_id:x.id,p_hidden:true},"أُخفي التقييم."],
  revShow:x=>["إعادة التقييم","يرجع ظاهراً للزوار ويدخل في متوسط المعلن.","أعده",0,"hide_review",{p_review_id:x.id,p_hidden:false},"رجع التقييم."]
};
async function act(name,b){
  if(name==="review")return busy(b,async()=>{await db.staff("set_review",{p_required:!info.require_review});await load();toast(info.require_review?"الإعلانات الجديدة تنتظر موافقتك.":"الإعلانات الجديدة تظهر مباشرة.")});
  const [title,text,yes,must,fn,args,done]=OPS[name](current()),note=await ask(title,text,yes,must);
  if(note!==null)busy(b,async()=>{await db.staff(fn,{...args,p_note:note||null});await load();toast(done)});
}
document.onclick=e=>{
  const at=s=>e.target.closest(s);let b;
  if(b=at("[data-act]"))act(b.dataset.act,b);
  else if(b=at("[data-only]")){only=b.dataset.only;show()}
  else if(b=at("[data-tab]")){only="all";find="";location.hash=b.dataset.tab;show()}
  else if(at("[data-back]"))location.hash=route()[0];
  else if(at("[data-retry]"))start();
  else if(b=at("[data-go]"))location.hash=b.dataset.go;
};
document.onkeydown=e=>{if(e.key==="Enter"&&e.target.matches("[data-go]"))location.hash=e.target.dataset.go};

/* ---------- الدخول ---------- */
async function load(){info=await db.staff("overview");const [a,complaints,reviews]=await Promise.all([db.load(),db.complaints(),db.allReviews()]);all={...a,complaints,reviews};show()}
function screen(inside){$("loginView").hidden=inside;$("view").hidden=$("tabsWrap").hidden=$("out").hidden=!inside}
async function start(){
  try{
    if(!await db.session()){screen(false);return}
    screen(true);$("view").innerHTML='<div class="empty" style="margin-top:22px">جارٍ التحميل…</div>';await load();
  }catch(e){
    if(e.code==="42501"){await db.logout();screen(false);toast("هذا الحساب ليس من فريق الإدارة.");return}
    console.warn(e);$("view").innerHTML=`<div class="empty" style="margin-top:22px">${db.why(e)}<p><button class="pill" data-retry>حاول مرة ثانية</button></p></div>`;
  }
}
$("loginForm").onsubmit=e=>{
  e.preventDefault();
  busy($("enter"),async()=>{
    try{await db.signIn($("email").value.trim(),$("pass").value)}
    catch(x){if(x.code==="invalid_credentials"){toast("البريد أو كلمة المرور غير صحيحة.");return}throw x}
    finally{$("pass").value=""}
    await start();
  },"جارٍ الدخول…");
};
$("out").onclick=async()=>{await db.logout();all={ads:[],projects:[],complaints:[],reviews:[],adv:new Map()};info={log:[]};$("view").innerHTML="";screen(false)};
start();
