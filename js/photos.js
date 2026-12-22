// الصور: رسوم توضيحية للإعلانات التي ليس لها صور، وتصغير الصور التي يرفعها المستخدم
const SCENE_KIND={land_res:"land",land_com:"land",land_inv:"land",villa:"house",floor:"house",duplex:"house",compound:"house",chalet:"house",room:"tower",apt:"tower",building:"tower",office:"tower",shop:"shop",store:"shop",hall:"shop",farm:"green",nursery:"green",rest:"green",camp:"tent"};
const SCENES={land:["land","plot"],house:["house","living","kitchen","plan"],tower:["tower","living","kitchen","plan"],shop:["shop","plan"],green:["green","plot"],tent:["tent","plot"]};
const SCENE_NAME={land:"الأرض",plot:"مخطط القطعة",house:"الواجهة",tower:"المبنى",shop:"الواجهة",green:"المنظر العام",tent:"المخيم",living:"الصالة",kitchen:"المطبخ",plan:"المخطط الداخلي"};
const SKY=[["#b9deea","#eef6f1"],["#f5cb85","#fdf1dc"],["#9fcfbe","#eef7f2"]];

const rect=(x,y,w,h,f,r=0,o="")=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${o}/>`;
const palm=(x,y,s=1)=>`<g transform="translate(${x} ${y}) scale(${s})"><path d="M-3 0Q2-35-1-66L4-66Q7-34 4 0z" fill="#8a6a43"/><g fill="none" stroke="#2f7d5c" stroke-width="7" stroke-linecap="round"><path d="M1-66Q-18-86-36-66M1-66Q-14-70-28-46M1-66Q20-86 38-66M1-66Q16-70 30-46M1-66Q0-84 8-96"/></g></g>`;
const windows=(x,y,cols,rows,w,h,gx,gy,f)=>Array.from({length:cols*rows},(_,i)=>rect(x+(i%cols)*gx,y+Math.floor(i/cols)*gy,w,h,f,2)).join("");
const outside=(ground,body)=>rect(0,0,400,260,"url(#s)")+`<circle cx="330" cy="52" r="20" fill="#fff" opacity=".75"/>`+rect(0,200,400,60,ground)+body;
const DRAW={
  land:()=>outside("#dcc69c",rect(30,168,50,34,"#c9d6d3")+rect(86,150,34,52,"#b9cac6")+rect(300,160,60,42,"#c9d6d3")+rect(0,190,400,70,"#dcc69c")+'<path d="M95 235 145 185H285L335 235z" fill="#ecdcb9" stroke="#d9780b" stroke-width="3" stroke-dasharray="9 7"/>'+[[95,235],[145,185],[285,185],[335,235]].map(([x,y])=>rect(x-2,y-18,4,20,"#0b4f3b")).join("")+rect(0,246,400,14,"#7d8a8c")),
  house:()=>outside("#d8c9a6",rect(92,104,130,104,"#f6efe0")+rect(205,72,112,136,"#e9dcc2")+rect(86,98,142,9,"#0f6e52")+rect(199,66,124,9,"#0f6e52")+rect(112,128,34,32,"#8fc0cc",2)+rect(166,128,34,32,"#8fc0cc",2)+rect(226,92,70,40,"#8fc0cc",2)+rect(258,92,4,40,"#e9dcc2")+rect(240,156,38,52,"#7a5432",2)+rect(118,174,76,34,"#c7b48c",2)+palm(56,212,1.2)+palm(348,212,1)+rect(0,208,400,6,"#b9a57b")),
  tower:()=>outside("#c9cfca",rect(40,96,78,108,"#cfdcd7")+windows(52,110,3,4,12,12,22,22,"#9fb9b3")+rect(132,34,142,170,"#f3ead8")+rect(126,28,154,9,"#0f6e52")+windows(148,52,4,5,20,17,30,27,"#86b8c5")+rect(188,182,30,22,"#7a5432",2)+rect(290,120,70,84,"#dbe4df")+windows(302,134,3,3,11,12,18,22,"#a9c1ba")+palm(312,214,.7)+rect(0,204,400,5,"#a9b2ac")),
  shop:()=>outside("#cfcabd",rect(60,78,280,126,"#f3ead8")+rect(60,78,280,26,"#0f6e52")+Array.from({length:10},(_,i)=>`<path d="M${60+i*28} 104h28v16a14 9 0 0 1-28 0z" fill="${i%2?"#fff":"#d9780b"}"/>`).join("")+rect(80,136,88,56,"#93c3ce",2)+rect(232,136,88,56,"#93c3ce",2)+rect(180,136,40,68,"#7fb0bc",2)+rect(198,136,3,68,"#f3ead8")+rect(0,204,400,5,"#aaa594")),
  green:()=>outside("#a9c08a",'<path d="M0 214h400M0 230h400M0 247h400" stroke="#8ba86c" stroke-width="5"/>'+rect(236,160,84,46,"#f3ead8")+rect(230,154,96,8,"#0f6e52")+rect(268,176,20,30,"#7a5432",2)+palm(50,216,1.1)+palm(110,210,.95)+palm(168,214,1.05)+palm(362,214,1)),
  tent:()=>outside("#dfc797",'<path d="M40 208 130 104 220 208z" fill="#f3ead8"/><path d="M130 104 112 208h36z" fill="#7a3b1d"/><path d="M40 208 130 104l-34 104z" fill="#e2d2af"/><path d="M214 208 288 124l74 84z" fill="#f3ead8"/><path d="M288 124l-15 84h30z" fill="#0f6e52"/>'+rect(0,206,400,5,"#c9ae7a")),
  living:()=>rect(0,0,400,260,"#f2ebdd")+rect(0,186,400,74,"#cda97a")+rect(60,36,130,92,"#fff",3)+rect(67,43,116,78,"url(#s)")+rect(123,43,4,78,"#fff")+rect(250,48,74,54,"#0f6e52",3)+'<path d="M256 96l22-26 14 14 10-9 16 21z" fill="#f8bd24"/>'+'<ellipse cx="200" cy="222" rx="150" ry="22" fill="#e9dcc2"/>'+rect(96,138,208,52,"#1b7d5f",12)+rect(84,156,30,46,"#0f6e52",9)+rect(286,156,30,46,"#0f6e52",9)+rect(112,170,176,26,"#2a9371",7)+rect(132,146,34,28,"#f8bd24",6)+rect(150,210,100,8,"#7a5432",4)+rect(162,216,6,18,"#7a5432")+rect(232,216,6,18,"#7a5432")+rect(350,106,4,96,"#7a5432")+'<path d="M332 106h40l-9-30h-22z" fill="#f8bd24"/>',
  kitchen:()=>rect(0,0,400,260,"#eef3ef")+rect(0,212,400,48,"#d3c2a0")+rect(30,34,216,54,"#0f6e52",3)+[84,138,192].map(x=>rect(x,34,2,54,"#0b4f3b")).join("")+rect(30,136,230,10,"#fbf6ea",2)+rect(30,146,230,66,"#1b7d5f")+[87,144,201].map(x=>rect(x,146,2,66,"#0b4f3b")).join("")+'<path d="M120 136v-18a10 10 0 0 1 20 0" fill="none" stroke="#8d9a9a" stroke-width="5"/>'+rect(186,130,56,6,"#39484b",2)+rect(282,58,82,154,"#d9e0e0",5)+rect(282,116,82,3,"#aeb9b9")+rect(294,84,5,24,"#8d9a9a",2)+rect(294,126,5,36,"#8d9a9a",2),
  plan:()=>rect(0,0,400,260,"#f7f9f8")+'<g fill="none" stroke="#0b4f3b" stroke-width="6"><path d="M70 36h260v188H70z"/><path d="M190 36v66M190 134v90M70 128h62M160 128h30M190 112h72M296 112h34M262 112v0M190 168h36M258 168h72" /></g><g fill="none" stroke="#d9780b" stroke-width="3"><path d="M132 128a28 28 0 0 1 28-28M226 168a32 32 0 0 1 32-32M262 112a34 34 0 0 1 34-34"/></g>'+rect(88,54,52,34,"#d6e8e0",4)+rect(214,54,36,38,"#d6e8e0",4)+rect(92,158,70,42,"#fbecc8",4)+rect(276,186,38,24,"#d6e8e0",4),
  plot:()=>rect(0,0,400,260,"#eef2ee")+[[24,22],[116,22],[208,22],[300,22],[24,156],[116,156],[300,156]].map(([x,y])=>rect(x,y,78,82,"#dbe5dd",4)).join("")+rect(208,156,78,82,"#f8bd24",4,'stroke="#d9780b" stroke-width="4"')+rect(0,116,400,28,"#c3cbc8")+'<path d="M10 130h380" stroke="#fff" stroke-width="3" stroke-dasharray="16 12"/><path d="M247 212s-15-13-15-25a15 15 0 0 1 30 0c0 12-15 25-15 25z" fill="#0b4f3b"/><circle cx="247" cy="187" r="5" fill="#fff"/>'
};
const sceneCache={};
function scene(name,tone){
  const k=name+tone,[a,b]=SKY[tone];
  return sceneCache[k]||(sceneCache[k]="data:image/svg+xml,"+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 260" width="800" height="520"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>${DRAW[name]()}</svg>`));
}
// صور الإعلان: المرفوعة إن وُجدت، وإلا الرسوم التوضيحية حسب نوع العقار
const photosOf=d=>d.imgs&&d.imgs.length?d.imgs.map((src,i)=>({src,alt:`صورة ${i+1} من ${d.title}`})):SCENES[SCENE_KIND[d.cat]].map(n=>({src:scene(n,d.id%3),alt:`رسم توضيحي: ${SCENE_NAME[n]}`}));

// يصغّر صورة من الجهاز ويعيدها كنص data URL. alpha: يحافظ على الشفافية (للشعارات)، square: يقص المنتصف مربعاً (للصور الشخصية)
function shrink(file,max,{alpha,square}={}){
  return new Promise((ok,fail)=>{
    const u=URL.createObjectURL(file),i=new Image();
    i.onerror=()=>{URL.revokeObjectURL(u);fail(new Error("not an image"))};
    i.onload=()=>{
      const w0=i.naturalWidth||max,h0=i.naturalHeight||max,s=Math.min(w0,h0),w=square?s:w0,h=square?s:h0,k=Math.min(1,max/Math.max(w,h)),c=document.createElement("canvas"),x=c.getContext("2d");
      c.width=Math.max(1,Math.round(w*k));c.height=Math.max(1,Math.round(h*k));
      if(!alpha){x.fillStyle="#fff";x.fillRect(0,0,c.width,c.height)}
      if(i.naturalWidth)x.drawImage(i,(w0-w)/2,(h0-h)/2,w,h,0,0,c.width,c.height);else x.drawImage(i,0,0,c.width,c.height);URL.revokeObjectURL(u);
      ok(alpha?c.toDataURL("image/webp",.9):c.toDataURL("image/jpeg",.82));
    };
    i.src=u;
  });
}
