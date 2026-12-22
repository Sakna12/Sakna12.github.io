// صفحات التعريف والخصوصية والشروط: تعبئة بيانات الجهة من SITE في js/config.js
document.querySelectorAll("[data-site]").forEach(x=>{const v=SITE[x.dataset.site];x.hidden=!v;x.querySelector("dd").textContent=v});
document.querySelectorAll("[data-missing]").forEach(x=>{x.hidden=!!SITE[x.dataset.missing]});
document.querySelectorAll("[data-mail]").forEach(x=>{x.hidden=!SITE.email;x.href="mailto:"+SITE.email;x.textContent=SITE.email});
document.querySelectorAll("[data-tel]").forEach(x=>{x.hidden=!SITE.phone;x.href="tel:"+SITE.phone;x.textContent=SITE.phone});
