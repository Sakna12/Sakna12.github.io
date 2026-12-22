// كل التعامل مع قاعدة البيانات: القراءة، الدخول برمز الجوال، الحفظ، والصور
// الأسماء والقيم في الواجهة عربية ومختصرة، وهذا الملف يحوّلها من أسماء القاعدة وإليها. شرح القاعدة في supabase/README.md
const db=(()=>{
  // لوحة الإدارة لها جلسة منفصلة عن الموقع (data-session)، وتنتهي بإغلاق الصفحة
  const own=document.documentElement.dataset.session;
  const sb=supabase.createClient(SUPABASE_URL,SUPABASE_KEY,own?{auth:{storageKey:own,storage:sessionStorage}}:{}),MAX=1000;
  const ok=({data,error})=>{if(error)throw error;return data};
  // تعديل أو حذف لم يؤثر على أي صف يعني أن الصلاحيات منعته
  const hit=r=>{if(!ok(r).length)throw {code:"42501"}};
  const flip=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[v,k]));
  const COND={new:"جديد",good:"مستخدم بحالة جيدة",needs_renovation:"يحتاج ترميم",under_construction:"تحت الإنشاء",land_developed:"مطوّرة وجاهزة للبناء",land_raw:"خام غير مطوّرة"},
    AVAIL={vacant:"شاغر",rented:"مؤجّر",owner_occupied:"يسكنه المالك"},
    USE={residential:"سكني",commercial:"تجاري",mixed:"سكني تجاري",investment:"استثماري",agricultural:"زراعي",industrial:"صناعي"},
    FACE={north:"شمالية",south:"جنوبية",east:"شرقية",west:"غربية",north_east:"شمالية شرقية",north_west:"شمالية غربية",south_east:"جنوبية شرقية",south_west:"جنوبية غربية"},
    STAGE={off_plan:"على الخارطة",under_construction:"تحت الإنشاء",ready:"جاهز للتسليم"};
  const condId=flip(COND),availId=flip(AVAIL),useId=flip(USE),faceId=flip(FACE),stageId=flip(STAGE),unitOf=flip(UNIT_CAT);
  // الجوال: +9665xxxxxxxx في القاعدة، و05xxxxxxxx في الواجهة
  const local=s=>(s||"").replace(/^\+?966(?=5)/,"0"),intl=s=>s?"+966"+s.slice(1):null;
  let user=null;
  const me=()=>user&&{id:user.id,phone:local(user.phone)};

  /* ---------- الصور: في القاعدة مسار الملف، وفي الواجهة رابطه ---------- */
  const files=sb.storage.from("media"),MEDIA=`${SUPABASE_URL}/storage/v1/object/public/media/`;
  const url=p=>p?MEDIA+p:"",pathOf=u=>u&&u.startsWith(MEDIA)?u.slice(MEDIA.length):"";
  const drop=async list=>{list=list.filter(Boolean);if(list.length)try{ok(await files.remove(list))}catch(e){console.warn("تعذّر حذف ملفات",e)}};
  // يرفع الصور الجديدة (data URL) وينفّذ الحفظ بمساراتها. إذا فشل الحفظ تُحذف الجديدة، وإذا نجح تُحذف القديمة المستبعدة
  async function withImages(imgs,before,save){
    const added=[],paths=[];
    try{
      for(const s of imgs){
        let p=pathOf(s);
        if(!p){
          const b=await(await fetch(s)).blob();p=`${user.id}/${crypto.randomUUID()}.${b.type.split("/")[1].replace("jpeg","jpg")}`;
          ok(await files.upload(p,b,{contentType:b.type,cacheControl:"31536000"}));added.push(p);
        }
        paths.push(p);
      }
      const r=await save(paths);
      await drop(before.map(pathOf).filter(p=>!paths.includes(p)));
      return r;
    }catch(e){await drop(added);throw e}
  }

  /* ---------- القراءة ---------- */
  const mins=t=>t?Math.max(0,Math.floor((Date.now()-new Date(t))/6e4)):0;
  // wide: الموقع التقريبي على مستوى المحافظة كلها، وليس الحي
  function place(r,city){
    const c=GEO[city],geo=r.lat!=null?[r.lat,r.lng]:c,exact=!!r.location_is_exact;
    return {city,dist:r.district_name||"",geo,exact,wide:!exact&&(!c||!geo||geo[0]===c[0]&&geo[1]===c[1])};
  }
  function toAd(r,deeds){
    const closed=r.status==="sold"||r.status==="rented",licEnd=r.ad_license_expires_on||"",expired=!!licEnd&&licEnd<new Date().toLocaleDateString("en-CA");
    return {id:r.id,prop:r.property_id,by:r.advertiser_id,deal:r.deal,cat:r.category_key,title:r.title,desc:r.description||"",price:+r.price,area:+r.area_sqm,...place(r,r.city_name),
      status:r.status,note:r.review_note||"",active:r.advertiser_active,closed,hidden:expired||!closed&&r.status!=="published",locked:!!r.published_at,mins:mins(r.published_at),at:r.published_at?Date.parse(r.published_at):0,
      adLic:r.ad_license_no,licEnd,deed:deeds.get(r.property_id)||r.deed_last4||"",permit:r.building_permit_no||"",occup:r.occupancy_cert_no||"",
      cond:COND[r.condition],avail:AVAIL[r.occupancy],use:USE[r.usage],lien:r.has_lien==null?"":r.has_lien?"يوجد":"لا يوجد",age:r.age_years??undefined,
      streetName:r.street_name||"",street:+r.street_width_m||0,face:FACE[r.facing]||"",plan:r.plan_no||"",plot:r.plot_no||"",rooms:r.bedrooms||0,baths:r.bathrooms||0,imgs:(r.images||[]).map(url)};
  }
  const toAdvertiser=r=>({id:r.id,kind:r.account_type,name:r.display_name,about:r.bio||"",...place(r,r.city_name||""),spec:r.specialty||"",cr:r.commercial_reg_no||"",fal:r.fal_license_no||"",
    phone:local(r.phone),wa:local(r.whatsapp),phone2:r.other_phone||"",ava:url(r.avatar_path),logo:url(r.cover_path),verified:r.is_verified,suspended:r.is_suspended,rate:+r.rating_avg||0,rates:r.rating_count||0});
  // من كتب التقييم لا يُقرأ من القاعدة، فقط الاسم الذي اختاره
  const REV="id,advertiser_id,reviewer_name,rating,comment,is_hidden,created_at,updated_at";
  const toReview=r=>({id:r.id,by:r.advertiser_id,name:r.reviewer_name,stars:r.rating,text:r.comment||"",hidden:r.is_hidden,at:r.created_at,edited:r.updated_at});
  const toProject=r=>({id:r.id,comp:r.company_id,title:r.title,desc:r.description||"",type:unitOf[r.property_categories.key]||"",cat:r.property_categories.key,...place(r,r.cities.name_ar),status:STAGE[r.status],done:r.progress_pct,
    year:r.delivery_year,units:r.units_count,price:+r.price_from,a0:+r.area_min_sqm,a1:+r.area_max_sqm||0,lic:r.license_no||"",feat:r.features,removed:!!r.removed_at,note:r.review_note||"",imgs:r.project_images.sort((a,b)=>a.sort_order-b.sort_order).map(i=>url(i.storage_path))});

  // كل ما تعرضه الواجهة دفعة واحدة. الحد 1000 إعلان: عند الاقتراب منه يُنقل البحث والفلاتر إلى القاعدة
  async function load(){
    const s=ok(await sb.auth.getSession()).session;user=s?s.user:null;
    const since=new Date(Date.now()-30*864e5).toLocaleDateString("en-CA");
    const none={data:[]},[ads,adv,prj,deeds,favs,revs,prof,daily]=(await Promise.all([
      sb.from("listing_cards").select("*").order("published_at",{ascending:false}).limit(MAX),
      sb.from("advertisers").select("*").order("created_at",{ascending:false}).limit(MAX),
      sb.from("projects").select("*,property_categories(key),cities(name_ar),project_images(storage_path,sort_order)").order("id",{ascending:false}).limit(MAX),
      user?sb.from("property_deeds").select("property_id,deed_no"):none,
      user?sb.from("favorites").select("listing_id"):none,
      user?sb.rpc("my_reviews"):none,
      user?sb.from("profiles").select("display_name").eq("id",user.id):none,
      user?sb.from("listing_daily").select("listing_id,day,views,calls,whatsapp").gte("day",since).order("day",{ascending:false}).limit(MAX):none])).map(ok);
    // إحصائيات آخر 30 يوم لإعلانات الداخل (والإدارة تقرأ الكل). week: مشاهدات آخر 7 أيام
    const week=new Date(Date.now()-7*864e5).toLocaleDateString("en-CA"),stats=new Map();
    for(const r of daily){
      const s=stats.get(r.listing_id)||{views:0,calls:0,wa:0,week:0};
      s.views+=r.views;s.calls+=r.calls;s.wa+=r.whatsapp;if(r.day>week)s.week+=r.views;stats.set(r.listing_id,s);
    }
    const map=new Map(adv.map(r=>[r.id,toAdvertiser(r)])),full=new Map(deeds.map(r=>[r.property_id,r.deed_no]));
    return {me:me(),adv:map,ads:ads.map(r=>toAd(r,full)).filter(d=>map.has(d.by)),projects:prj.map(toProject).filter(p=>map.has(p.comp)),favs:favs.map(r=>r.listing_id),
      myRevs:new Map((revs||[]).map(r=>[r.advertiser_id,{stars:r.rating,text:r.comment||"",hidden:r.is_hidden}])),myName:prof[0]?prof[0].display_name:"",stats};
  }

  /* ---------- الحفظ ---------- */
  const text=s=>s||null;
  // أرقام المدينة والقسم والحي في القاعدة من أسمائها
  async function ids({city,dist,cat}){
    const [c,k]=(await Promise.all([sb.from("cities").select("id").eq("name_ar",city).eq("is_main",true).limit(1),cat?sb.from("property_categories").select("id").eq("key",cat):{data:[]}])).map(ok);
    if(!c.length)throw {code:"23514"};
    const d=dist?ok(await sb.from("districts").select("id").eq("city_id",c[0].id).eq("name_ar",dist).limit(1)):[];
    return {city_id:c[0].id,...(cat?{category_id:k[0].id,district_id:d.length?d[0].id:null}:{})};
  }
  const where=o=>({district_name:text(o.dist),lat:o.geo?o.geo[0]:null,lng:o.geo?o.geo[1]:null,location_is_exact:o.exact});

  async function saveAd(d,old){
    const ref=await ids(d);
    return withImages(d.imgs,old?old.imgs:[],async images=>ok(await sb.rpc("save_listing",{p_listing_id:old?old.id:null,p:{images,deed_no:d.deed,
      property:{...ref,...where(d),street_name:text(d.streetName),street_width_m:d.street||null,facing:faceId[d.face]||null,plan_no:text(d.plan),plot_no:text(d.plot),area_sqm:d.area,bedrooms:d.rooms||null,bathrooms:d.baths||null,age_years:d.age??null,
        condition:condId[d.cond],usage:useId[d.use],building_permit_no:text(d.permit),occupancy_cert_no:text(d.occup)},
      listing:{deal:d.deal,title:d.title,description:text(d.desc),price:d.price,ad_license_no:d.adLic,ad_license_expires_on:text(d.licEnd),occupancy:availId[d.avail],has_lien:d.lien?d.lien==="يوجد":null,status:old&&old.status==="rejected"?"published":null}}})));  // المرفوض يرجع للمراجعة بعد تعديله
  }
  const setClosed=async(d,closed)=>hit(await sb.from("listings").update({status:!closed?"published":d.deal==="sale"?"sold":"rented"}).eq("id",d.id).select("id"));
  // حذف العقار يحذف إعلانه وصكه وسجلات صوره معه
  async function dropAd(d){hit(await sb.from("properties").delete().eq("id",d.prop).select("id"));await drop(d.imgs.map(pathOf))}

  async function saveProject(p,old){
    const row={...await ids(p),...where(p),title:p.title,description:text(p.desc),status:stageId[p.status],progress_pct:p.done,delivery_year:p.year,units_count:p.units,price_from:p.price,area_min_sqm:p.a0,area_max_sqm:p.a1||null,license_no:text(p.lic),features:p.feat};
    return withImages(p.imgs,old?old.imgs:[],async paths=>{
      let id=old&&old.id;
      if(old)hit(await sb.from("projects").update(row).eq("id",id).select("id"));
      else id=ok(await sb.from("projects").insert({...row,company_id:user.id}).select("id").single()).id;
      try{
        const had=old?old.imgs.map(pathOf):[],gone=had.filter(x=>!paths.includes(x)),fresh=paths.map((storage_path,sort_order)=>({project_id:id,storage_path,sort_order})).filter(x=>!had.includes(x.storage_path));
        if(gone.length)ok(await sb.from("project_images").delete().in("storage_path",gone));
        for(const [i,x] of paths.entries())if(had.includes(x)&&had.indexOf(x)!==i)ok(await sb.from("project_images").update({sort_order:i}).eq("storage_path",x));
        if(fresh.length)ok(await sb.from("project_images").insert(fresh));
      }catch(e){if(!old)await sb.from("projects").delete().eq("id",id);throw e}
      return id;
    });
  }
  async function dropProject(p){hit(await sb.from("projects").delete().eq("id",p.id).select("id"));await drop(p.imgs.map(pathOf))}

  async function saveAccount(kind,a,old){
    const {city_id}=await ids({city:a.city});
    ok(await sb.rpc("save_account",{p:{profile:{account_type:kind,display_name:a.name,bio:text(a.about),city_id,district_name:text(a.dist),avatar_path:old?text(pathOf(old.ava)):null},
      contact:{whatsapp:intl(a.wa),other_phone:text(a.phone2)},
      details:{commercial_reg_no:text(a.cr),fal_license_no:text(a.fal),specialty:text(a.spec),...where(a),cover_path:old?text(pathOf(old.logo)):null}}}));
  }
  // k: ava الصورة الشخصية، logo شعار الخلفية. src فارغ = إزالة
  const setPic=(k,a,src)=>withImages(src?[src]:[],[a[k]],async([p=null])=>hit(k==="ava"
    ?await sb.from("profiles").update({avatar_path:p}).eq("id",a.id).select("id")
    :await sb.from(a.kind==="office"?"office_profiles":"company_profiles").update({cover_path:p}).eq("profile_id",a.id).select("profile_id")));

  async function dropAccount(){
    const id=user.id;
    for(const b of ["media","verification-docs"]){
      const box=sb.storage.from(b);let l;
      while((l=ok(await box.list(id,{limit:100}))).length)if(!ok(await box.remove(l.map(f=>`${id}/${f.name}`))).length)break;
    }
    ok(await sb.rpc("delete_my_account"));await logout();
  }

  /* ---------- الدخول والمفضلة ---------- */
  // الرسالة نفسها يرسلها الخادم (supabase/functions/send-sms)، والواجهة لا تعرف المزوّد
  const sendCode=async phone=>{
    const {error:e}=await sb.auth.signInWithOtp({phone:intl(phone)});
    if(e)throw e.status>=500||/^hook_/.test(e.code||"")?{code:"sms_send_failed",cause:e}:e;
  };
  const verify=async(phone,token)=>{user=ok(await sb.auth.verifyOtp({phone:intl(phone),token,type:"sms"})).user};
  const logout=async()=>{await sb.auth.signOut({scope:"local"});user=null};
  const addFavs=async list=>list.length&&ok(await sb.from("favorites").insert(list.map(listing_id=>({user_id:user.id,listing_id}))));
  const setFav=async(i,on)=>on?addFavs([i]):ok(await sb.from("favorites").delete().eq("listing_id",i));

  /* ---------- التقييمات: بالدخول برقم الجوال. name لمن ليس له حساب معلن ---------- */
  const reviews=async id=>ok(await sb.from("reviews").select(REV).eq("advertiser_id",id).eq("is_hidden",false).order("updated_at",{ascending:false}).limit(100)).map(toReview);
  const rate=async(id,stars,text,name)=>ok(await sb.rpc("review_advertiser",{p_advertiser:id,p_rating:stars,p_comment:text||null,p_name:name||null}));
  const unrate=async id=>ok(await sb.rpc("delete_my_review",{p_advertiser:id}));
  const allReviews=async()=>ok(await sb.from("reviews").select(REV).order("id",{ascending:false}).limit(MAX)).map(toReview);

  // مشاهدة أو ضغطة اتصال. فشلها لا يوقف شيئاً
  const trackAd=(id,kind)=>sb.rpc("track_listing",{p_listing_id:id,p_kind:kind}).then(({error})=>{if(error)console.warn(error)},console.warn);

  /* ---------- الشكاوى: بدون حساب ---------- */
  const complain=async c=>ok(await sb.rpc("submit_complaint",{p_kind:c.kind,p_name:c.name,p_phone:intl(c.phone),p_details:c.text,p_listing_no:c.ad}));
  const track=async(ref,phone)=>ok(await sb.rpc("track_complaint",{p_ref:ref,p_phone:intl(phone)}));

  /* ---------- لوحة الإدارة ---------- */
  const complaints=async()=>ok(await sb.from("complaints").select("*").order("id",{ascending:false}).limit(MAX)).map(c=>({...c,phone:local(c.phone)}));
  const session=async()=>!!ok(await sb.auth.getSession()).session;
  const signIn=async(email,password)=>ok(await sb.auth.signInWithPassword({email,password}));
  const staff=async(fn,args)=>ok(await sb.rpc("staff_"+fn,args));

  // سبب الفشل بالعربي. رسائل القاعدة العربية تأتي في hint
  function why(e){
    const c=String(e&&(e.code||e.status)||"");
    if(/[\u0600-\u06FF]/.test(e&&e.hint||""))return e.hint;
    if(/otp_expired|invalid_credentials/.test(c))return "الرمز غير صحيح أو انتهى وقته.";
    if(/rate_limit|429/.test(c))return "طلبت رموزاً كثيرة. انتظر دقيقة ثم حاول.";
    if(/sms_send_failed|phone_provider|otp_disabled/.test(c))return "تعذّر إرسال الرمز لهذا الرقم. حاول بعد قليل.";
    if(c==="23505")return "هذه البيانات مسجّلة من قبل.";
    if(/^(22|23)/.test(c))return "بعض البيانات غير صحيحة. راجع الخانات ثم حاول.";
    if(c==="42501")return "حسابك لا يملك صلاحية لهذه العملية.";
    return "تعذّر الاتصال. تأكد من الإنترنت ثم حاول مرة ثانية.";
  }
  return {load,saveAd,setClosed,dropAd,saveProject,dropProject,saveAccount,setPic,dropAccount,sendCode,verify,logout,addFavs,setFav,reviews,rate,unrate,allReviews,trackAd,complain,track,complaints,session,signIn,staff,why};
})();
