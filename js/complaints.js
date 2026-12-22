// صفحة الشكاوى والبلاغات (complaints.html): تقديم شكوى بدون حساب، ومتابعتها برقم القيد والجوال
const kinds=Object.entries(CMP_KIND),need=(i,ok,msg)=>{ok?$(i).removeAttribute("aria-invalid"):$(i).setAttribute("aria-invalid","true");if(!ok){$(i).focus();toast(msg)}return ok};
$("cKind").innerHTML=kinds.map(([k,l])=>opt(k,l)).join("");
const syncKind=()=>{$("cAdReq").hidden=$("cKind").value!=="listing";$("wAd").hidden=!/listing|advertiser/.test($("cKind").value)};
$("cKind").onchange=syncKind;
// رابط «أبلغ عن الإعلان» في صفحة الإعلان يرسل رقمه: complaints.html?ad=5
$("cAd").value=digits(new URLSearchParams(location.search).get("ad")||"");syncKind();

$("cForm").onsubmit=e=>{
  e.preventDefault();
  const kind=$("cKind").value,ad=$("wAd").hidden?"":digits($("cAd").value),phone=mobile($("cPhone").value),name=$("cName").value.trim(),text=$("cText").value.trim();
  if(!need("cAd",kind!=="listing"||ad,"اكتب رقم الإعلان")||!need("cText",text.length>9,"اشرح المشكلة بعشرة أحرف على الأقل")||!need("cName",name.length>1,"اكتب اسمك")||!need("cPhone",phone,"اكتب رقم جوال صحيح يبدأ بـ 05"))return;
  busy($("cSend"),async()=>{
    const ref=await db.complain({kind,ad:ad?+ad:null,phone,name,text});
    $("cForm").hidden=true;$("cDone").hidden=false;$("cRef").textContent=ref;$("tRef").value=ref;$("tPhone").value=phone;$("cText").value="";
    $("cDone").scrollIntoView({block:"center"});
  },"جارٍ الإرسال…");
};
$("cNew").onclick=()=>{$("cForm").hidden=false;$("cDone").hidden=true};

$("tForm").onsubmit=e=>{
  e.preventDefault();
  const n=digits($("tRef").value),phone=mobile($("tPhone").value);
  if(!need("tRef",n.length===10,"اكتب رقم الشكوى كاملاً، وهو 10 أرقام")||!need("tPhone",phone,"اكتب رقم الجوال الذي قدمت به الشكوى"))return;
  busy($("tSend"),async()=>{
    const c=await db.track(`${n.slice(0,4)}-${n.slice(4)}`,phone);
    $("tOut").innerHTML=c?`${specs([["رقم الشكوى",c.ref],["الحالة",CMP_STATE[c.status]],["نوعها",CMP_KIND[c.kind]],["رقم الإعلان",c.listing_no],["تاريخ التقديم",when(c.created_at)],["مدة المعالجة",c.handled_at?spent(c.created_at,c.handled_at):""]])}<h3>الإجراءات</h3>${timeline(c)}`:'<p class="closed">لا توجد شكوى بهذا الرقم مع هذا الجوال. راجع الرقمين.</p>';
  },"جارٍ البحث…");
};
