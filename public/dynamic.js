/* Loads admin-managed data (status, prices, images, banners, jack details) on top of app.js */
(async function(){
let S;try{const r=await fetch('/api/site');if(!r.ok)return;S=await r.json()}catch(e){return}
try{const cr=await fetch('/tork-catalog.json');if(cr.ok){const C=await cr.json();S.cx=[...(S.cx||[]),...(C.cx||[]).filter(x=>!(S.cx||[]).some(y=>y.id===x.id))];S.ex=[...(S.ex||[]),...(C.ex||[]).filter(x=>!(S.ex||[]).some(y=>y.key===x.key))];S.det={...(C.det||{}),...(S.det||{})};S.catalogs=[...(S.catalogs||[]),...(C.catalogs||[])]}}catch(e){console.warn('Tork catalogue is not available yet',e)}
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const EN_TERMS=[
['شیرهای برقی کنترل جهت','Solenoid directional control valves'],['شیرهای لاجیک کارتریجی','Logic cartridge valves'],['شیرهای یک‌طرفه','Check valves'],['شیرهای اطمینان پیلوت‌دار','Pilot-operated relief valves'],['شیرهای کنترل دبی','Flow control valves'],['شیرهای شاتل','Shuttle valves'],['فشارشکن کارتریجی','Cartridge relief valve'],['بدنه شیر کارتریجی','Cartridge valve body'],['بلوک‌های منیفولد','manifold blocks'],['پولکی پشت جک','cylinder rear cover plate'],['درپوش عقب جک','rear cylinder end cap'],['دسته بندی نشده','Other hydraulic products'],['شیر بالابر هیدرولیک','hydraulic elevator valve'],['شیر آسانسور هیدرولیک','hydraulic elevator valve'],['شیر پروپرشنال','proportional valve'],['شیر کنترل جریان','flow control valve'],['شیر کنترل جهت','directional control valve'],['شیر کنترل فشار','pressure control valve'],['شیر مدولار','modular valve'],['شیرهای کارتریجی','cartridge valves'],['فیلتر هیدرولیک','hydraulic filter'],['گیج فشار','pressure gauge'],['مبدل‌ های حرارتی روغن','hydraulic oil heat exchangers'],['مخزن هیدرولیک','hydraulic reservoir'],['یونیت هیدرولیک کامپکت','compact hydraulic power unit'],['بدنه شیر','valve body'],['بدنه','body'],['کنترل دبی','flow control'],['کویل','coil'],['شیر اطمینان','relief valve'],['شاتل','shuttle valve'],['پیلوت‌دار','pilot-operated'],['کارتریجی','cartridge'],['منیفولد','manifold'],['گیج','gauge'],['حرارتی','heat exchanger'],['کامپکت','compact'],['بالابری','lifting'],['آسانسور باری','freight elevator'],
['شیر ترکیدگی','rupture valve'],['راپچر ولو','rupture valve'],['مخزن کششی','drawn steel reservoir'],['پاور یونیت','hydraulic power unit'],['پاورپک','power pack'],['شیر بالابر','elevator control valve'],['شیر برقی','solenoid valve'],['شیرهای برقی','solenoid valves'],['فشارشکن','pressure relief valve'],['فشار شکن','pressure relief valve'],['ردیوسینگ','pressure reducing'],['پروپرشنال','proportional'],['بلوک هیدرولیک','hydraulic manifold block'],['فلو کنترل','flow control valve'],['کنترل جهت','directional control'],['سوپاپ یک‌طرفه','check valve'],['چک ولو','check valve'],['پمپ دنده ای','gear pump'],['پمپ دنده‌ای','gear pump'],['خنک کن','oil cooler'],['سردکن','oil cooler'],['روغن هیدرولیک','hydraulic oil'],['درپوش عقب','rear end cap'],['درپوش','end cap'],['جک هیدرولیک','hydraulic cylinder'],['گلویی','gland'],['پیستون','piston'],['قرقری','rod eye'],['سر جک','cylinder rod end'],['مانومتر','pressure gauge'],['شیر زیرگیج','gauge shut-off valve'],['پرشر سوئیچ','pressure switch'],['بالانسر','load-holding valve'],['بوبین','solenoid coil'],['دو بوبین','dual-coil'],['سه بوبین','triple-coil'],['تک بوبین','single-coil'],['شیر','valve'],['هیدرولیک','hydraulic'],['برقی','solenoid-operated'],['دستی','manual'],['مادولار','modular'],['خطی','inline'],['سری','series'],['با پورت','with port'],['فشار کاری پیشنهادی','recommended working pressure'],['فشار کاری','working pressure'],['حداکثر فشار','maximum pressure'],['دبی خروجی','output flow'],['دبی','flow rate'],['جنس بدنه','body material'],['نوع اتصال','connection type'],['نوع نصب','mounting type'],['ولتاژ کاری','operating voltage'],['دمای کاری','operating temperature'],['نوع عملکرد','actuation type'],['ظرفیت','capacity'],['وزن تقریبی','approximate weight'],['فولاد آب‌کاری‌شده','plated steel'],['فولاد مقاوم','durable steel'],['فولاد صنعتی مقاوم','industrial-grade steel'],['آلومینیوم','aluminum'],['رزوه‌ای','threaded'],['فلنجی','flanged'],['کارتریجی','cartridge-mounted'],['فشار','pressure'],['جنس','material'],['مدل','model'],['سایز','size'],['نوع','type'],['تا','up to'],['حداکثر','maximum'],['بار','bar'],['لیتر','L'],['دقیقه','min'],['درجه سانتی‌گراد','°C'],['ویژگی','feature'],['مشخصه','parameter'],['مقدار','value'],['ساختار','construction'],['پوشش بیرونی','external coating'],['رنگ پودری الکترواستاتیک ضد زنگ','anti-corrosion electrostatic powder coating'],['رنگ پودری الکترواستاتیک','electrostatic powder coating'],['بدون جوش','weldless'],['تقریبی','approx.'],['سازگاری','compatibility'],['سیستم‌های آسانسور','elevator systems'],['جک بالابر','lifting cylinders'],['مکانیکی','mechanical'],['حساس','sensitive'],['عملکرد','operation'],['هر ماه یک‌بار','monthly'],['هر دو هفته یک‌بار','every two weeks'],['هر 3 ماه یک‌بار','every three months'],['منفی','minus'],['مثبت','plus'],['مخزن','reservoir'],['قطعات','components'],['و لوازم','and accessories']
].sort((a,b)=>b[0].length-a[0].length);
const toEnglish=(value,fallback)=>{let s=String(value||'');for(const [fa,en] of EN_TERMS)s=s.split(fa).join(en);s=s.replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[؛،]/g,m=>m==='؛'?';':',');return /[\u0600-\u06FF]/.test(s)?fallback:s.replace(/\s+/g,' ').trim()};
const modelOf=x=>{const m=String(x.fa||'').match(/[A-Z0-9][A-Z0-9/-]{1,}/g);return m?m.slice(0,2).join(' '):'';
};

const IMG=p=>'../../'+p; /* P + '../../img/ID' -> /img/ID */
const ST={instock:['موجود در انبار','In stock'],sale:['حراج','On sale']};
const meta={}; /* key -> {status,price,salePrice} */
/* settings */
const ph=(S.settings&&S.settings.phone)||'0153776050';
const wa=(S.settings&&S.settings.whatsapp)||'';
const waHref=wa?'https://wa.me/'+wa.replace(/[^0-9]/g,''):'';
document.querySelectorAll('a.product-call').forEach(a=>{a.href='tel:'+ph});
if(waHref)document.querySelectorAll('a.product-whatsapp').forEach(a=>{a.href=waHref+'?text='+encodeURIComponent(lang==='en'?'Hello, I would like to enquire about price and availability.':'سلام، برای استعلام قیمت و موجودی این محصول پیام می‌دهم.');});
/* banners (edit the 4 existing slides in place so the slider keeps working) */
const slides=[...document.querySelectorAll('.slide')];
(S.banners||[]).forEach((b,i)=>{const s=slides[i];if(!s||!b)return;
 if(b.img)s.querySelector('img').src='/'+b.img;
 const h=s.querySelector('h2'),p=s.querySelector('p'),a=s.querySelector('a.btn');
 if(b.faT){h.dataset.fa=E(b.faT);h.dataset.en=E(b.enT||b.faT)}
 if(b.faD){p.dataset.fa=E(b.faD);p.dataset.en=E(b.enD||b.faD)}
 if(a){if(b.faB){a.dataset.fa=E(b.faB);a.dataset.en=E(b.enB||b.faB)}if(b.link)a.setAttribute('href',b.link)}});
/* categories: hide/rename base ones, add new ones */
cats.length=0;
const CO=S.co||{};
for(let i=cats.length-1;i>=0;i--){const c=cats[i],o=CO[c.id];if(!o)continue;if(o.hidden){cats.splice(i,1);continue}if(o.fa)c.fa=E(o.fa);if(o.en)c.en=E(o.en);if(o.faDesc)c.faDesc=E(o.faDesc);if(o.enDesc)c.enDesc=E(o.enDesc);if(o.img)c.cover=IMG(o.img)}
(S.cx||[]).forEach(x=>{if(x.hidden||cats.some(c=>c.id===x.id))return;cats.push({id:x.id,fa:E(x.fa||x.id),en:toEnglish(x.en||x.fa||x.id,'Hydraulic equipment'),faDesc:E(x.faDesc),enDesc:E(x.enDesc||x.faDesc),group:E(x.group||''),groupEn:toEnglish(x.groupEn||x.group,'Hydraulic Equipment'),cover:x.img?(x.img.startsWith('http')?x.img:IMG(x.img)):'cylinders.jpg',items:[]})});
/* items */
const find=k=>{for(const c of cats){const it=c.items.find(x=>x[1]===k);if(it)return[c,it]}return[]};
Object.entries(S.ov||{}).forEach(([k,o])=>{const [c,it]=find(k);if(!it)return;
 if(o.hidden){c.items.splice(c.items.indexOf(it),1);return}
 if(o.fa)it[0]=E(o.fa);if(o.en)it[1]=toEnglish(o.en,'Hydraulic product');if(o.img)it[2]=IMG(o.img);if(o.faD)it[3]=E(o.faD);if(o.enD)it[4]=toEnglish(o.enD,'Please contact us for model-specific product information.');if(o.faS)it[5]=E(o.faS);if(o.enS)it[6]=toEnglish(o.enS,'Please confirm model-specific technical specifications with our team.');
 meta[k]=o});
(S.ex||[]).forEach(x=>{const c=cats.find(c=>c.id===x.cat);if(!c)return;if(x.hidden)return;
 const key=x.key;c.items.push([E(x.fa||key),toEnglish(x.en||x.fa||key,'Hydraulic product '+(modelOf(x)||'')),x.img?(x.img.startsWith('http')?x.img:(x.img.startsWith('assets/products/')?x.img.slice(16):IMG(x.img))):'cylinders.jpg',E(x.faD),toEnglish(x.enD||x.faD,'Hydraulic component for industrial and mobile hydraulic systems. Confirm model, dimensions, pressure rating and connection type before ordering.'),E(x.faS),toEnglish(x.enS||x.faS,'Please confirm model-specific technical specifications with our team.')]);
 c.items[c.items.length-1].key=key;meta[key]=x});
const keyOf=it=>it.key||it[1];
const badge=k=>{const m=meta[k];if(!m||!m.status)return'';const en=lang==='en';return`<span class="hm-st hm-${m.status}">${ST[m.status][en?1:0]}</span>`};
const price=k=>{const m=meta[k];if(!m)return'';let h='';if(m.status==='sale'&&m.salePrice)h=(m.price?`<s>${E(m.price)}</s> `:'')+`<b>${E(m.salePrice)}</b>`;else if(m.price)h=`<b>${E(m.price)}</b>`;return h?`<div class="hm-pr">${h}</div>`:''};
/* wrap render */
const _rc=renderCatalog;renderCatalog=function(){_rc();document.querySelectorAll('.product-card').forEach(card=>{const c=cats.find(x=>x.id===card.dataset.c),it=c&&c.items[+card.dataset.j];if(!it)return;const k=keyOf(it);const x=(S.ex||[]).find(z=>z.key===k);const im=card.querySelector('.product-image-wrap img');if(im&&x&&x.img&&/^https:\/\//i.test(x.img))im.src='/img/catalog/'+encodeURIComponent(k);
 const w=card.querySelector('.product-image-wrap');if(w&&!w.querySelector('.hm-st'))w.insertAdjacentHTML('afterbegin',badge(k));
 const t=card.querySelector('.product-title');if(t&&!card.querySelector('.hm-pr'))t.insertAdjacentHTML('afterend',price(k));
 const call=card.querySelector('a.product-call');if(call)call.href='tel:'+ph;const waBtn=card.querySelector('a.product-whatsapp');if(waBtn&&waHref)waBtn.href=waHref+'?text='+encodeURIComponent((lang==='en'?'Hello, I would like to enquire about ':'سلام، برای استعلام قیمت و موجودی ')+it[lang==='en'?1:0]);
 const m=meta[k];if(m&&m.pdf&&!card.querySelector('.hm-pdf')){const en=lang==='en';card.querySelector('.product-more').insertAdjacentHTML('afterend',`<a class="product-quote hm-pdf" href="/${E(m.pdf)}" target="_blank" rel="noopener"><span>${en?'Download datasheet (PDF)':'دانلود دیتاشیت (PDF)'}</span><b aria-hidden="true">↓</b></a>`)}})};
const _oi=openItem;openItem=function(cid,j){_oi(cid,j);const c=cats.find(x=>x.id===cid),it=c.items[j],k=keyOf(it),d=(S.det||{})[k],box=document.querySelector('#modalBody>div');if(!box)return;const x=(S.ex||[]).find(z=>z.key===k);const image=box.querySelector('img');if(image&&x&&x.img&&/^https:\/\//i.test(x.img))image.src='/img/catalog/'+encodeURIComponent(k);
 const lst=a=>'<ul>'+a.map(x=>'<li>'+E(x)+'</li>').join('')+'</ul>',sec=(t,x)=>x&&x.length?`<h4>${t}</h4>`+(Array.isArray(x)?lst(x):`<p>${E(x)}</p>`):'';
 let h='';if(d){const tr=a=>lang==='en'?(a||[]).map(v=>toEnglish(v,'See model-specific technical documentation.')):(a||[]);const dt=v=>lang==='en'?toEnglish(v,'See model-specific technical documentation.'):v;
  h=sec(lang==='en'?'Function': 'عملکرد',tr(d.fn))+sec(lang==='en'?'Cylinder components':'اجزای جک',tr(d.comp))+sec(lang==='en'?'Installation and technical notes':'نصب و نکات فنی',dt(d.inst))+sec(lang==='en'?'Technical specifications':'مشخصات فنی',tr(d.sp))+sec(lang==='en'?'Quality factors':'عوامل مؤثر بر کیفیت',dt(d.q));
  let cur=null;const T=[];(d.tb||'').split('\n').forEach(l=>{l=l.trim();if(!l)return;if(l[0]==='#'){cur={t:l.slice(1).trim(),r:[]};T.push(cur)}else{if(!cur){cur={t:lang==='en'?'Stroke table':'جدول کورس‌ها',r:[]};T.push(cur)}const i=l.indexOf(':');cur.r.push([l.slice(0,i),l.slice(i+1)])}});
  T.forEach(t=>{h+=`<h4>${lang==='en'?toEnglish(t.t,'Technical table'):E(t.t)}</h4><div class="hm-tw"><table><tr><th>${lang==='en'?'Diameter':'قطر'}</th><th>${lang==='en'?'Strokes (mm)':'کورس‌ها (mm)'}</th></tr>${t.r.map(r=>`<tr><td>${E(lang==='en'?toEnglish(r[0],'Model'):r[0])}</td><td>${E(r[1])}</td></tr>`).join('')}</table></div>`});
  if(d.nt)h+=`<p class="hm-note">${E(dt(d.nt))}</p>`}
 
 const head=badge(k)+price(k),q=box.querySelector('.product-quote');if(head)box.querySelector('h3').insertAdjacentHTML('afterend',head);const pm=meta[k];if(pm&&pm.pdf)h+=`<p><a href="/${E(pm.pdf)}" target="_blank" rel="noopener">${lang==='en'?'Download datasheet (PDF)':'دانلود دیتاشیت (PDF)'}</a></p>`;
 if(h&&q)q.insertAdjacentHTML('beforebegin',h);if(q){q.remove();const actions=document.createElement('div');actions.className='hm-contact-options';actions.innerHTML='<a class="product-quote product-whatsapp" href="'+(waHref?waHref+'?text='+encodeURIComponent((lang==='en'?'Hello, I would like to enquire about ':'سلام، برای استعلام قیمت و موجودی ')+it[lang==='en'?1:0]):'#')+'" target="_blank" rel="noopener"><span>'+(lang==='en'?'Enquire on WhatsApp':'استعلام از طریق واتساپ')+'</span><b>↗</b></a><a class="product-quote product-call" href="tel:'+ph+'"><span>'+(lang==='en'?'Call 0153776050':'تماس با ۰۱۵۳۷۷۶۰۵۰')+'</span><b>☎</b></a>';q?.parentNode?.insertBefore(actions,q);box.appendChild(actions)}};
const st=document.createElement('style');st.textContent='.hm-st{position:absolute;top:10px;inset-inline-start:10px;z-index:2;border-radius:8px;padding:2px 12px;font-size:12px;font-weight:700;color:#fff}.hm-instock{background:#12805c}.hm-sale{background:#d62839}.product-image-wrap{position:relative}#modalBody .hm-st{position:static;display:inline-block;margin:4px 0}.hm-pr{margin:4px 0;font-size:14px}.hm-pr s{color:#8392a4;margin-inline-end:6px}.hm-pr b{color:#d62839}.hm-tw{overflow-x:auto}.hm-tw table{width:100%;border-collapse:collapse;text-align:center;font-size:13px}.hm-tw td,.hm-tw th{border:1px solid #e4eaf0;padding:4px 6px}.hm-main-catalog-title{font-size:clamp(22px,3vw,30px);font-weight:900;color:#102a50;margin:12px 0 20px}.hm-contact-options{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}.hm-contact-options .product-quote{margin:0}.product-whatsapp{background:#e8f7ef!important;color:#12643f!important;border-color:#bfe8d0!important}.product-call{background:#eef4fb!important;color:#173b60!important;border-color:#d3e1ef!important}@media(max-width:520px){.hm-contact-options{grid-template-columns:1fr}}.hm-note{background:#fff4e0;color:#5a3600;border-radius:10px;padding:8px 12px;font-size:13px}.family-card .subcategory-links{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0}.family-card .subcategory-links button{border:1px solid #dce5ee;background:#f7fafc;color:#173b60;border-radius:18px;padding:5px 10px;font:inherit;font-size:12px;cursor:pointer}.catalog-family{margin:28px 0}.catalog-family-head{display:flex;align-items:center;justify-content:space-between;gap:12px;border-bottom:2px solid #dbe5ef;padding:8px 2px;margin-bottom:12px}.catalog-family-head h2{font-size:clamp(18px,2vw,24px);margin:0;color:#102a50}.catalog-family-head span{font-size:12px;color:#718096;white-space:nowrap}.catalog-family .catalog-category{margin-top:14px}';document.head.appendChild(st);
render();
const docs = []; /* hide source-hosted documents and external Tork links */
if (docs.length) {
  const host = document.querySelector('#catalogSections');
  if (host) {
    const links = docs.filter(d => /^https?:\/\//i.test(d.url || '')).map(d =>
      '<article class="catalog-page"><span class="product-title">' + E(d.title || 'PDF catalogue') + '</span><a class="product-more" href="' + E(d.url) + '" target="_blank" rel="noopener">' + (lang === 'en' ? 'Open PDF' : 'مشاهده فایل PDF') + '</a></article>'
    ).join('');
    if (links) {
      const sec = document.createElement('section');
      sec.className = 'catalog-category hm-source-catalogs';
      sec.innerHTML = '<div class="catalog-category-head"><div><h3>' + (lang === 'en' ? 'Reference catalogues' : 'کاتالوگ‌ها و مدارک مرجع') + '</h3><p>' + (lang === 'en' ? 'Original documents hosted by the source website' : 'فایل‌ها از وب‌سایت مرجع باز می‌شوند و در این پروژه کپی نشده‌اند') + '</p></div></div><div class="catalog-page-grid">' + links + '</div>';
      host.appendChild(sec);
    }
  }
}
})();;
