// الخرائط: مكتبة Leaflet (js/vendor/leaflet.js) مع خرائط OpenStreetMap.
// حاوية الخريطة اتجاهها LTR في الصفحة لأن Leaflet لا يدعم RTL، والنصوص داخل العلامات عربية
const TILES="https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const SAUDI=[[16.3,34.5],[32.2,55.7]],inSaudi=([a,b])=>a>15.5&&a<32.6&&b>34.4&&b<56;
const pinSvg='<svg viewBox="0 0 24 30" aria-hidden="true"><path d="M12 29s-10-9.200-10-16.500a10 10 0 0 1 20 0C22 19.800 12 29 12 29z"/><circle cx="12" cy="12.500" r="3.800"/></svg>';
// مكتبة الخرائط تُحمّل أول مرة تُفتح فيها خريطة، حتى لا تبطئ فتح الموقع
let leafletReady=null;
function needLeaflet(){
  return leafletReady||(leafletReady=new Promise((ok,fail)=>{
    const css=document.createElement("link");css.rel="stylesheet";css.href="css/leaflet.css";
    const mine=document.querySelector('link[href^="css/style.css"]');if(mine)mine.before(css);else document.head.append(css);
    const s=document.createElement("script");s.src="js/vendor/leaflet.js";s.onload=ok;
    s.onerror=()=>{leafletReady=null;css.remove();s.remove();fail(new Error("leaflet"))};document.head.append(s);
  }));
}
function makeMap(el){
  const m=L.map(el,{maxBounds:[[8,28],[38,64]],minZoom:4,zoomSnap:.5});
  L.tileLayer(TILES,{maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'}).addTo(m);
  m.attributionControl.setPrefix('<a href="https://leafletjs.com" target="_blank" rel="noopener">Leaflet</a>');
  return m;
}

/* ---------- اختيار الموقع في نماذج الإعلان والمشروع والحساب ---------- */
// center: [lat,lng] يبدأ منه، has: الموقع محدد سابقاً فتظهر العلامة عليه. يرجع [lat,lng] أو null عند الإلغاء
let pickM=null,pickPin=null,pickEnd=null;
async function pickPlace(center,zoom,has){
  const d=$("mdlg");d.showModal();$("mOk").disabled=true;$("mMsg").textContent="";
  const done=new Promise(r=>{pickEnd=r});
  try{await needLeaflet()}catch(e){$("mMsg").textContent="تعذّر تحميل الخريطة. تأكد من الإنترنت ثم حاول مرة ثانية.";return done}
  if(!d.open)return done;
  if(!pickM){pickM=makeMap($("pickMap"));pickM.on("click",e=>pinAt(e.latlng))}
  if(pickPin){pickPin.remove();pickPin=null}
  pickM.invalidateSize();pickM.setView(center,zoom);if(has)pinAt(L.latLng(center));
  $("mOk").disabled=!has;
  return done;
}
function pinAt(at){
  if(!pickPin){pickPin=L.marker(at,{draggable:true,keyboard:false,icon:L.divIcon({className:"mpin",html:pinSvg,iconSize:[34,42],iconAnchor:[17,41]})}).addTo(pickM)}
  else pickPin.setLatLng(at);
  $("mOk").disabled=false;
}
$("mOk").onclick=()=>{
  if(!pickPin)return;
  const p=pickPin.getLatLng(),g=[+p.lat.toFixed(6),+p.lng.toFixed(6)];
  if(!inSaudi(g)){$("mMsg").textContent="الموقع خارج السعودية. اختر مكان العقار.";return}
  pickEnd(g);pickEnd=null;$("mdlg").close();
};
$("mCancel").onclick=()=>$("mdlg").close();
$("mdlg").onclose=()=>{if(pickEnd){pickEnd(null);pickEnd=null}};
$("mMe").onclick=()=>{
  const m=$("mMsg");if(!pickM)return;if(!navigator.geolocation){m.textContent="المتصفح لا يدعم تحديد الموقع.";return}
  m.textContent="جارٍ تحديد موقعك…";
  navigator.geolocation.getCurrentPosition(x=>{const at=L.latLng(x.coords.latitude,x.coords.longitude);pickM.setView(at,17);pinAt(at);m.textContent="تأكد أن العلامة على العقار، واسحبها إذا احتاجت."},
    ()=>{m.textContent="تعذّر تحديد موقعك. اسمح للمتصفح بالوصول للموقع، أو اضغط على الخريطة."},{enableHighAccuracy:true,timeout:15000});
};

/* ---------- الإعلانات على الخريطة في صفحة استكشف ---------- */
// الإعلان بدون موقع دقيق يظهر عند وسط الحي أو المحافظة، بإزاحة صغيرة ثابتة حتى لا تتراكب العلامات
let listM=null,listLayer=null;
const shortPrice=n=>n>=1e6?`${nf(+(n/1e6).toFixed(n>=1e7?1:2))} مليون`:n>=1e3?`${nf(Math.round(n/1e3))} ألف`:nf(n);
function spot(d){
  if(d.exact)return d.geo;
  const s=d.wide?.012:.003,a=d.id*2.399;return [d.geo[0]+Math.sin(a)*s,d.geo[1]+Math.cos(a)*s];
}
function paintMap(rows,popup){
  if(!listM){listM=makeMap($("mapList"));listLayer=L.layerGroup().addTo(listM)}
  listM.invalidateSize();listLayer.clearLayers();
  const pts=rows.filter(d=>d.geo).map(d=>{
    const at=spot(d),cls=`mprice${d.closed?" done":""}${d.exact?"":" near"}`;
    L.marker(at,{title:d.title,icon:L.divIcon({className:"",html:`<span class="${cls}">${d.closed?doneLbl(d):shortPrice(d.price)}</span>`,iconSize:null})})
      .bindPopup(()=>popup(d),{minWidth:220,maxWidth:260}).addTo(listLayer);
    return at;
  });
  if(pts.length)listM.fitBounds(pts,{padding:[40,40],maxZoom:15});else listM.fitBounds(SAUDI);
  return pts.length;
}
