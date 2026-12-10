/* Loads admin-managed data (status, prices, images, banners, jack details) on top of app.js */
(async function(){
let S;
try{const r=await fetch('/api/site',{cache:'no-store'});if(r.ok)S=await r.json()}catch(e){}
if(!S){
 try{
  const r=await fetch('/catalog.json');if(!r.ok)throw new Error('catalog unavailable');
  const C=await r.json();
  S={cx:C.map(c=>({id:c.id,fa:c.fa,en:c.en,faDesc:c.faDesc,enDesc:c.enDesc,img:c.cover?(String(c.cover).startsWith('http')?c.cover:'assets/products/'+c.cover):'',group:c.group||(c.id==='hydraulic'?'تجهیزات هیدرولیک':'تجهیزات پنوماتیک'),groupEn:c.groupEn||(c.id==='hydraulic'?'Hydraulic Equipment':'Pneumatic Equipment'),hidden:false})),
     ex:C.flatMap(c=>(c.items||[]).map((it,i)=>({key:c.id+'-'+i,cat:c.id,fa:it[0],en:it[1],img:it[2]?(String(it[2]).startsWith('http')?it[2]:'assets/products/'+it[2]):'',faD:it[3],enD:it[4],faS:it[5],enS:it[6],sourcePdfs:Array.isArray(it[7])?it[7]:[]}))),
     ov:{},det:{},co:{},banners:[],settings:{phone:'09153176755',whatsapp:'989153176755'},catalogs:[]};
 }catch(e){console.error('Site catalogue fallback failed',e);return}
}
try{const cr=await fetch('/tork-catalog.json');if(cr.ok){const C=await cr.json();const sourceSections=new Map((C.cx||[]).map(x=>[x.id,x.section||x.group||'اتصالات و لوازم هیدرولیک']));S.cx=[...(S.cx||[]),...(C.cx||[]).filter(x=>!(S.cx||[]).some(y=>y.id===x.id))].map(x=>{const section=sourceSections.get(x.id)||x.section;if(x.group==='تجهیزات هیدرولیک'||sourceSections.has(x.id))return {...x,group:'تجهیزات هیدرولیک',groupEn:'Hydraulic Equipment',section:section||'اتصالات و لوازم هیدرولیک',hidden:x.hidden===true};return x});S.ex=[...(S.ex||[]),...(C.ex||[]).filter(x=>!(S.ex||[]).some(y=>y.key===x.key))];S.det={...(C.det||{}),...(S.det||{})};S.catalogs=[...(S.catalogs||[]),...(C.catalogs||[])]}}catch(e){console.warn('Tork catalogue is not available yet',e)}
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const EN_TERMS=[
['شیرهای برقی کنترل جهت','Solenoid directional control valves'],['شیرهای لاجیک کارتریجی','Logic cartridge valves'],['شیرهای یک‌طرفه','Check valves'],['شیرهای اطمینان پیلوت‌دار','Pilot-operated relief valves'],['شیرهای کنترل دبی','Flow control valves'],['شیرهای شاتل','Shuttle valves'],['فشارشکن کارتریجی','Cartridge relief valve'],['بدنه شیر کارتریجی','Cartridge valve body'],['بلوک‌های منیفولد','manifold blocks'],['پولکی پشت جک','cylinder rear cover plate'],['درپوش عقب جک','rear cylinder end cap'],['دسته بندی نشده','Other hydraulic products'],['شیر بالابر هیدرولیک','hydraulic elevator valve'],['شیر آسانسور هیدرولیک','hydraulic elevator valve'],['شیر پروپرشنال','proportional valve'],['شیر کنترل جریان','flow control valve'],['شیر کنترل جهت','directional control valve'],['شیر کنترل فشار','pressure control valve'],['شیر مدولار','modular valve'],['شیرهای کارتریجی','cartridge valves'],['فیلتر هیدرولیک','hydraulic filter'],['گیج فشار','pressure gauge'],['مبدل‌ های حرارتی روغن','hydraulic oil heat exchangers'],['مخزن هیدرولیک','hydraulic reservoir'],['یونیت هیدرولیک کامپکت','compact hydraulic power unit'],['بدنه شیر','valve body'],['بدنه','body'],['کنترل دبی','flow control'],['کویل','coil'],['شیر اطمینان','relief valve'],['شاتل','shuttle valve'],['پیلوت‌دار','pilot-operated'],['کارتریجی','cartridge'],['منیفولد','manifold'],['گیج','gauge'],['حرارتی','heat exchanger'],['کامپکت','compact'],['بالابری','lifting'],['آسانسور باری','freight elevator'],
['شیر ترکیدگی','rupture valve'],['راپچر ولو','rupture valve'],['مخزن کششی','drawn steel reservoir'],['پاور یونیت','hydraulic power unit'],['پاورپک','power pack'],['شیر بالابر','elevator control valve'],['شیر برقی','solenoid valve'],['شیرهای برقی','solenoid valves'],['فشارشکن','pressure relief valve'],['فشار شکن','pressure relief valve'],['ردیوسینگ','pressure reducing'],['پروپرشنال','proportional'],['بلوک هیدرولیک','hydraulic manifold block'],['فلو کنترل','flow control valve'],['کنترل جهت','directional control'],['سوپاپ یک‌طرفه','check valve'],['چک ولو','check valve'],['پمپ دنده ای','gear pump'],['پمپ دنده‌ای','gear pump'],['خنک کن','oil cooler'],['سردکن','oil cooler'],['روغن هیدرولیک','hydraulic oil'],['درپوش عقب','rear end cap'],['درپوش','end cap'],['جک هیدرولیک','hydraulic cylinder'],['گلویی','gland'],['پیستون','piston'],['قرقری','rod eye'],['سر جک','cylinder rod end'],['مانومتر','pressure gauge'],['شیر زیرگیج','gauge shut-off valve'],['پرشر سوئیچ','pressure switch'],['بالانسر','load-holding valve'],['بوبین','solenoid coil'],['دو بوبین','dual-coil'],['سه بوبین','triple-coil'],['تک بوبین','single-coil'],['شیر','valve'],['هیدرولیک','hydraulic'],['برقی','solenoid-operated'],['دستی','manual'],['مادولار','modular'],['خطی','inline'],['سری','series'],['با پورت','with port'],['فشار کاری پیشنهادی','recommended working pressure'],['فشار کاری','working pressure'],['حداکثر فشار','maximum pressure'],['دبی خروجی','output flow'],['دبی','flow rate'],['جنس بدنه','body material'],['نوع اتصال','connection type'],['نوع نصب','mounting type'],['ولتاژ کاری','operating voltage'],['دمای کاری','operating temperature'],['نوع عملکرد','actuation type'],['ظرفیت','capacity'],['وزن تقریبی','approximate weight'],['فولاد آب‌کاری‌شده','plated steel'],['فولاد مقاوم','durable steel'],['فولاد صنعتی مقاوم','industrial-grade steel'],['آلومینیوم','aluminum'],['رزوه‌ای','threaded'],['فلنجی','flanged'],['کارتریجی','cartridge-mounted'],['فشار','pressure'],['جنس','material'],['مدل','model'],['سایز','size'],['نوع','type'],['تا','up to'],['حداکثر','maximum'],['بار','bar'],['لیتر','L'],['دقیقه','min'],['درجه سانتی‌گراد','°C'],['ویژگی','feature'],['مشخصه','parameter'],['مقدار','value'],['ساختار','construction'],['پوشش بیرونی','external coating'],['رنگ پودری الکترواستاتیک ضد زنگ','anti-corrosion electrostatic powder coating'],['رنگ پودری الکترواستاتیک','electrostatic powder coating'],['بدون جوش','weldless'],['تقریبی','approx.'],['سازگاری','compatibility'],['سیستم‌های آسانسور','elevator systems'],['جک بالابر','lifting cylinders'],['مکانیکی','mechanical'],['حساس','sensitive'],['عملکرد','operation'],['هر ماه یک‌بار','monthly'],['هر دو هفته یک‌بار','every two weeks'],['هر 3 ماه یک‌بار','every three months'],['منفی','minus'],['مثبت','plus'],['مخزن','reservoir'],['قطعات','components'],['و لوازم','and accessories']
].sort((a,b)=>b[0].length-a[0].length);
const toEnglish=(value,fallback)=>{let s=String(value||'');for(const [fa,en] of EN_TERMS)s=s.split(fa).join(en);s=s.replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[؛،]/g,m=>m==='؛'?';':',');return /[\u0600-\u06FF]/.test(s)?fallback:s.replace(/\s+/g,' ').trim()};
const FA_TERMS=[
['Hydraulic cylinder end cap with port','درپوش انتهایی جک هیدرولیک با پورت'],['Subplate with relief valve','زیرصفحه همراه شیر اطمینان'],['pilot operated relief valves','شیرهای اطمینان پیلوت‌دار'],['solenoid directional control valves','شیرهای برقی کنترل جهت'],['hydraulic gear pumps','پمپ‌های دنده‌ای هیدرولیک'],['pressure reducing valves','شیرهای کاهنده فشار'],['directional control valves','شیرهای کنترل جهت'],['flow control valves','شیرهای کنترل دبی'],['pressure control valves','شیرهای کنترل فشار'],['proportional valve','شیر پروپرشنال'],['relief valve','شیر اطمینان'],['check valve','سوپاپ یک‌طرفه'],['cartridge valve','شیر کارتریجی'],['modular valve','شیر مدولار'],['hydraulic tank','مخزن هیدرولیک'],['hydraulic filter','فیلتر هیدرولیک'],['hydraulic cylinder','جک هیدرولیک'],['oil cooler','خنک‌کن روغن'],['pressure gauge','گیج فشار'],['pressure switch','پرشر سوئیچ'],['manifold block','بلوک منیفولد'],['lift valve','شیر بالابر'],['elevator valve','شیر آسانسور'],['rod end','قرقری سرجک'],['end cap','درپوش انتهایی'],['piston','پیستون'],['coil','بوبین'],['filter','فیلتر'],['hydraulic','هیدرولیک'],['Hydraulic','هیدرولیک'],['Series','سری'],['Valve','شیر'],['valve','شیر'],['Block','بلوک'],['block','بلوک'],['Tank','مخزن'],['tank','مخزن'],['Pump','پمپ'],['pump','پمپ'],
['Maximum Operating Pressure','حداکثر فشار کاری'],['Max Operating Pressure','حداکثر فشار کاری'],['Operating Pressure','فشار کاری'],['Pressure Setting','تنظیم فشار'],['Pressure Range','بازه فشار'],['Rupture Pressure Range','بازه فشار ترکیدگی'],['Pressure Rating','رده فشار کاری'],['Max Pressure','حداکثر فشار'],['Maximum Pressure','حداکثر فشار'],['Flow Capacity','ظرفیت دبی'],['Flow Rate','دبی'],['Cooling Capacity','ظرفیت خنک‌کاری'],['Cooling Method','روش خنک‌کاری'],['Cooling Type','نوع خنک‌کاری'],['Fan Voltage','ولتاژ فن'],['Fan Type','نوع فن'],['Noise Level','سطح صدا'],['Operating Temperature','دمای کاری'],['Temperature Range','بازه دمایی'],['Voltage Options','گزینه‌های ولتاژ'],['Operating Voltage','ولتاژ کاری'],['Connection Type','نوع اتصال'],['Connection Size','سایز اتصال'],['Port Types','انواع پورت'],['Port Size','سایز پورت'],['Mounting Options','حالت‌های نصب'],['Mounting Style','نوع نصب'],['Mounting Type','نوع نصب'],['Seal Compatibility','سازگاری آب‌بند'],['Sealing Material','جنس آب‌بندی'],['Seal Material','جنس آب‌بند'],['Surface Treatment','عملیات سطحی'],['Surface Finish','پرداخت سطح'],['Relief Valve Type','نوع شیر اطمینان'],['Actuation Type','نوع تحریک'],['Operation Type','نوع عملکرد'],['Control Type','نوع کنترل'],['Response Time','زمان پاسخ‌دهی'],['Load Capacity','ظرفیت بار'],['Movement Angle','زاویه حرکت'],['Bearing Type','نوع یاتاقان'],['Stroke Length','طول کورس'],['Diameter','قطر'],['Weight','وزن'],['Accuracy','دقت'],['Dial Size','قطر صفحه نمایش'],['Fill','مایع پرکننده'],['Medium','سیال'],['Operating Fluid','سیال کاری'],['Fluid Type','نوع سیال'],['Dimensions','ابعاد'],['Sizes Available','سایزهای قابل ارائه'],['Reusability','قابلیت استفاده مجدد'],['Model','مدل'],['Series','سری'],['Type','نوع'],['Material','جنس'],['Body Material','جنس بدنه'],['Port Size','سایز پورت'],['Max','حداکثر'],['Up to','تا'],['depending on model','بسته به مدل'],['depending on design','بسته به طراحی'],['customizable based on needs','قابل سفارشی‌سازی بر اساس نیاز'],['optional','اختیاری'],['Available in','قابل ارائه با'],['Manual or Automatic','دستی یا خودکار'],['Adjustable','قابل تنظیم'],['Direct-acting','مستقیم'],['Spring-loaded','فنردار'],['Pilot-operated','پیلوت‌دار'],['Solenoid-Operated','سلونوئیدی'],['Subplate Mounting','نصب روی زیرصفحه'],['Inline','خطی'],['Flanged','فلنجی'],['Threaded','رزوه‌ای'],['Bolted','پیچ‌شونده'],['Welded','جوشی'],['Painted','رنگ‌شده'],['Zinc-Plated','آبکاری‌شده با روی'],['Chrome Plated','آبکاری کروم'],['Chrome-Coated','پوشش کروم'],['Phosphated','فسفاته'],['Anodized','آنادایز'],['Carbon Steel','فولاد کربنی'],['Ductile Iron','چدن نشکن'],['Cast Iron','چدن'],['Stainless Steel','فولاد زنگ‌نزن'],['Alloy Steel','فولاد آلیاژی'],['Aluminum Alloy','آلیاژ آلومینیوم'],['Hardened Steel','فولاد سخت‌کاری‌شده'],['High-strength Steel Alloy','آلیاژ فولاد با استحکام بالا'],['Steel Alloy','آلیاژ فولاد'],['Nitrile Rubber','لاستیک نیتریل'],['Nitrile','نیتریل'],['Viton','وایتون'],['PTFE','تفلون (PTFE)'],['Hydraulic Oil','روغن هیدرولیک'],['Synthetic Fluids','سیالات سنتزی'],['Air-cooled','خنک‌کاری هوایی'],['Low-noise operation','عملکرد کم‌صدا'],['High-quality','با کیفیت بالا'],['durability','دوام'],['for easy integration','برای نصب آسان'],['The valve','این شیر'],['the valve','این شیر'],['one-time-use safety solution','راهکار ایمنی یک‌بارمصرف'],['must be replaced after activation','پس از فعال‌شدن باید تعویض شود'],['or as required','یا طبق نیاز'],['Model:','مدل:'],['Feature:','ویژگی:'],['Parameter:','مشخصه:'],['Value:','مقدار:'],['Capacity:','ظرفیت:'],['Material:','جنس:'],['Type:','نوع:'],['Pressure:','فشار:'],['Flow:','دبی:'],['Voltage:','ولتاژ:']
].sort((a,b)=>b[0].length-a[0].length);
const toPersian=(value,fallback)=>{let s=String(value||'');for(const [en,fa] of FA_TERMS)s=s.replace(new RegExp(en.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'gi'),fa);return s.replace(/\s*;\s*/g,'؛ ').replace(/\s*,\s*/g,'، ').replace(/\s+/g,' ').trim()||fallback||''};
const modelOf=x=>{const m=String(x.fa||'').match(/[A-Z0-9][A-Z0-9/-]{1,}/g);return m?m.slice(0,2).join(' '):'';
};

const IMG=p=>/^https?:\/\//i.test(String(p||''))?String(p):'../../'+p; /* P + '../../img/ID' -> /img/ID */
const ST={instock:['موجود در انبار','In stock'],sale:['حراج','On sale']};
const meta={}; /* key -> {status,price,salePrice} */
/* settings */
/* One verified business contact for every pneumatic and hydraulic product. */
const ph='09153176755';
const wa='989153176755';
const waHref='https://wa.me/'+wa;
const waMessage=text=>waHref+'?text='+encodeURIComponent(text);
document.querySelectorAll('a.product-call').forEach(a=>{a.href='tel:'+ph});
const globalWa=document.querySelector('#waContact');
if(globalWa){globalWa.href=waMessage(lang==='en'?'Hello, I would like to enquire about price and availability.':'سلام، برای استعلام قیمت و موجودی محصولات پیام می‌دهم.');globalWa.removeAttribute('aria-disabled');globalWa.target='_blank';globalWa.rel='noopener noreferrer';globalWa.title='ارتباط مستقیم در واتساپ';}
if(!document.querySelector('#hmFloatingWhatsApp')){
 const floating=document.createElement('a');
 floating.id='hmFloatingWhatsApp';floating.className='hm-floating-whatsapp';
 floating.href=waMessage('سلام، برای استعلام محصولات هیدروماتیک موسوی پیام می‌دهم.');
 floating.target='_blank';floating.rel='noopener noreferrer';floating.setAttribute('aria-label','ارتباط مستقیم با هیدروماتیک موسوی در واتساپ');
 floating.innerHTML='<span class="hm-wa-icon" aria-hidden="true">◉</span><span>واتساپ · ۰۹۱۵۳۱۷۶۷۵۵</span>';
 document.body.appendChild(floating);
}
/* Four image-only homepage banners, managed from the admin panel */
const slides=[...document.querySelectorAll('.slide')];
const bannerNames=['واحدهای مراقبت هوا','جک‌ها و سیلندرهای پنوماتیک','شیرهای پنوماتیک','پاورپک و تجهیزات هیدرولیک'];
const bannerLinks=['#group-air','#group-cylinders','#group-valves','#hydraulic-equipment'];
const previousBannerLinks=['#group-air','#group-cylinders','#catalog','#catalog'];
(S.banners||[]).slice(0,4).forEach((b,i)=>{const s=slides[i];if(!s||!b)return;
 if(!b.link||b.link===previousBannerLinks[i])b.link=bannerLinks[i];
 const img=s.querySelector('img');
 if(b.img&&img)img.src=/^https?:\/\//i.test(b.img)?b.img:'/'+b.img;
 if(img)img.alt='';
 const overlay=s.querySelector('.slide-text');if(overlay)overlay.remove();
 const link=b.link||bannerLinks[i];
 s.href=link;s.style.cursor='pointer';s.setAttribute('aria-label',bannerNames[i]);
});
/* categories: hide/rename base ones, add new ones */
cats.length=0;
const CO=S.co||{};
for(let i=cats.length-1;i>=0;i--){const c=cats[i],o=CO[c.id];if(!o)continue;if(o.hidden){cats.splice(i,1);continue}if(o.fa)c.fa=E(o.fa);if(o.en)c.en=E(o.en);if(o.faDesc)c.faDesc=E(o.faDesc);if(o.enDesc)c.enDesc=E(o.enDesc);if(o.img)c.cover=IMG(o.img)}
(S.cx||[]).forEach(x=>{if(x.hidden||cats.some(c=>c.id===x.id))return;cats.push({id:x.id,fa:toPersian(x.fa||x.id,x.fa||x.id),en:toEnglish(x.en||x.fa||x.id,'Hydraulic equipment'),faDesc:toPersian(x.faDesc,x.faDesc),enDesc:E(x.enDesc||x.faDesc),group:E(x.group||''),groupEn:toEnglish(x.groupEn||x.group,'Hydraulic Equipment'),cover:x.img?(x.img.startsWith('http')?x.img:IMG(x.img)) :'hydraulic.jpg',section:x.section||'',sortOrder:Number.isFinite(Number(x.sortOrder))?Number(x.sortOrder):undefined,items:[]})});
/* items */
const find=k=>{for(const c of cats){const it=c.items.find(x=>x[1]===k);if(it)return[c,it]}return[]};
Object.entries(S.ov||{}).forEach(([k,o])=>{const [c,it]=find(k);if(!it)return;
 if(o.hidden){c.items.splice(c.items.indexOf(it),1);return}
 if(o.fa)it[0]=toPersian(o.fa,o.fa);if(o.en)it[1]=toEnglish(o.en,'Hydraulic product');if(o.img)it[2]=IMG(o.img);if(o.faD)it[3]=E(o.faD);if(o.enD)it[4]=toEnglish(o.enD,'Please contact us for model-specific product information.');if(o.faS)it[5]=toPersian(o.faS,o.faS);if(o.enS)it[6]=toEnglish(o.enS,'Please confirm model-specific technical specifications with our team.');
 meta[k]=o});
(S.ex||[]).forEach(x=>{const c=cats.find(c=>c.id===x.cat);if(!c)return;if(x.hidden)return;
 const key=x.key;c.items.push([toPersian(x.fa||key,x.fa||key),toEnglish(x.en||x.fa||key,'Hydraulic product '+(modelOf(x)||'')),x.img?(x.img.startsWith('http')?'../../img/catalog/'+encodeURIComponent(key):(x.img.startsWith('assets/products/')?x.img.slice(16):IMG(x.img))) :'hydraulic.jpg',toPersian(x.faD,x.faD),toEnglish(x.enD||x.faD,'Hydraulic component for industrial and mobile hydraulic systems. Confirm model, dimensions, pressure rating and connection type before ordering.'),toPersian(x.faS,x.faS),toEnglish(x.enS||x.faS,'Please confirm model-specific technical specifications with our team.')]);
 c.items[c.items.length-1].key=key;meta[key]=x});
for(let i=cats.length-1;i>=0;i--)if(!cats[i].items.length)cats.splice(i,1);
const pneumaticOrder=['cylinders','air','valves','fittings','tubes','couplings','accessories'];
const hydraulicOrder=['شیرها و کنترل جریان','اتصالات و لوازم هیدرولیک','پاور یونیت و مدیریت روغن','قطعات جک و سیلندر'];
const orderOf=c=>Number.isFinite(Number(c.sortOrder))?Number(c.sortOrder):(c.group==='تجهیزات پنوماتیک'?(pneumaticOrder.includes(c.id)?pneumaticOrder.indexOf(c.id)*10:900):(hydraulicOrder.includes(c.section||'')?hydraulicOrder.indexOf(c.section)*100:500));
cats.sort((a,b)=>{const rank=x=>x.group==='تجهیزات پنوماتیک'?0:x.group==='تجهیزات هیدرولیک'?1:2;return rank(a)-rank(b)||orderOf(a)-orderOf(b)||String(a.fa).localeCompare(String(b.fa),'fa')});
const keyOf=it=>it.key||it[1];
/* Apply administrator-defined product priority without changing the product/category inventory. */
cats.forEach(c=>c.items.sort((a,b)=>{const ao=Number((meta[keyOf(a)]||{}).sortOrder),bo=Number((meta[keyOf(b)]||{}).sortOrder);const av=Number.isFinite(ao)&&ao>=0?ao:Number.MAX_SAFE_INTEGER,bv=Number.isFinite(bo)&&bo>=0?bo:Number.MAX_SAFE_INTEGER;return av-bv}));
const badge=k=>{const m=meta[k];if(!m||!m.status)return'';const en=lang==='en';return`<span class="hm-st hm-${m.status}">${ST[m.status][en?1:0]}</span>`};
const price=k=>{const m=meta[k];if(!m)return'';let h='';if(m.status==='sale'&&m.salePrice)h=(m.price?`<s>${E(m.price)}</s> `:'')+`<b>${E(m.salePrice)}</b>`;else if(m.price)h=`<b>${E(m.price)}</b>`;return h?`<div class="hm-pr">${h}</div>`:''};
/* wrap render */
const _rc=renderCatalog;renderCatalog=function(){_rc();document.querySelectorAll('.product-card').forEach(card=>{const c=cats.find(x=>x.id===card.dataset.c),it=c&&c.items[+card.dataset.j];if(!it)return;const k=keyOf(it);const x=(S.ex||[]).find(z=>z.key===k);const im=card.querySelector('.product-image-wrap img');if(im&&x&&x.img&&/^https:\/\//i.test(x.img)&&x.cat!=='angle-actuators')im.src='/img/catalog/'+encodeURIComponent(k);
 const w=card.querySelector('.product-image-wrap');if(w&&!w.querySelector('.hm-st'))w.insertAdjacentHTML('afterbegin',badge(k));
 const t=card.querySelector('.product-title');if(t&&!card.querySelector('.hm-pr'))t.insertAdjacentHTML('afterend',price(k));
 const call=card.querySelector('a.product-call');if(call)call.href='tel:'+ph;const invoiceBtn=card.querySelector('a.hm-invoice');if(invoiceBtn){invoiceBtn.href=waHref?waHref+'?text='+encodeURIComponent((lang==='en'?'Please issue an official invoice for our company for ':'لطفاً برای شرکت ما فاکتور رسمی بابت محصول ')+it[lang==='en'?1:0]):'#contact';invoiceBtn.target=waHref?'_blank':'_self';invoiceBtn.rel='noopener';}const waBtn=card.querySelector('a.product-whatsapp');if(waBtn){if(waHref)waBtn.href=waHref+'?text='+encodeURIComponent((lang==='en'?'Hello, I would like to enquire about ':'سلام، برای استعلام قیمت و موجودی ')+it[lang==='en'?1:0]);else{waBtn.setAttribute('aria-disabled','true');waBtn.title='شماره واتساپ را در پنل مدیریت ثبت کنید';}}
 const m=meta[k];if(m){const en=lang==='en',more=card.querySelector('.product-more');if(m.catalogPdf&&!card.querySelector('.hm-catalog-pdf'))more.insertAdjacentHTML('afterend',`<a class="product-quote hm-catalog-pdf" href="/${E(m.catalogPdf)}" target="_blank" rel="noopener"><span>${en?'Product catalogue (PDF)':'کاتالوگ محصول (PDF)'}</span><b aria-hidden="true">↓</b></a>`);if(m.pdf&&!card.querySelector('.hm-pdf'))more.insertAdjacentHTML('afterend',`<a class="product-quote hm-pdf" href="/${E(m.pdf)}" target="_blank" rel="noopener"><span>${en?'Product datasheet (PDF)':'دیتاشیت محصول (PDF)'}</span><b aria-hidden="true">↓</b></a>`)}})};
const _oi=openItem;openItem=function(cid,j){_oi(cid,j);const c=cats.find(x=>x.id===cid),it=c&&c.items[j];if(!c||!it)return;const k=keyOf(it),d=c.group==='تجهیزات پنوماتیک'?null:(S.det||{})[k],body=document.querySelector('#modalBody'),box=body&&body.lastElementChild;if(!box)return;const x=(S.ex||[]).find(z=>z.key===k);const image=body.querySelector(':scope > img');if(image&&x&&x.img&&/^https:\/\//i.test(x.img)&&x.cat!=='angle-actuators')image.src='/img/catalog/'+encodeURIComponent(k);
 const lst=a=>'<ul>'+a.map(x=>'<li>'+E(x)+'</li>').join('')+'</ul>',sec=(t,x)=>x&&x.length?`<h4>${t}</h4>`+(Array.isArray(x)?lst(x):`<p>${E(x)}</p>`):'';
 let h='';if(d){const tr=a=>lang==='en'?(a||[]).map(v=>toEnglish(v,'See model-specific technical documentation.')) :(a||[]).map(v=>toPersian(v,v));const dt=v=>lang==='en'?toEnglish(v,'See model-specific technical documentation.'):toPersian(v,v);
  h=sec(lang==='en'?'Function': 'عملکرد',tr(d.fn))+sec(lang==='en'?'Cylinder components':'اجزای جک',tr(d.comp))+sec(lang==='en'?'Installation and technical notes':'نصب و نکات فنی',dt(d.inst))+sec(lang==='en'?'Technical specifications':'مشخصات فنی',tr(d.sp))+sec(lang==='en'?'Quality factors':'عوامل مؤثر بر کیفیت',dt(d.q));
  let cur=null;const T=[];(d.tb||'').split('\n').forEach(l=>{l=l.trim();if(!l)return;if(l[0]==='#'){cur={t:l.slice(1).trim(),r:[]};T.push(cur)}else{if(!cur){cur={t:lang==='en'?'Stroke table':'جدول کورس‌ها',r:[]};T.push(cur)}const i=l.indexOf(':');cur.r.push([l.slice(0,i),l.slice(i+1)])}});
  T.forEach(t=>{h+=`<h4>${lang==='en'?toEnglish(t.t,'Technical table'):E(t.t)}</h4><div class="hm-tw"><table><tr><th>${lang==='en'?'Diameter':'قطر'}</th><th>${lang==='en'?'Strokes (mm)':'کورس‌ها (mm)'}</th></tr>${t.r.map(r=>`<tr><td>${E(lang==='en'?toEnglish(r[0],'Model'):r[0])}</td><td>${E(r[1])}</td></tr>`).join('')}</table></div>`});
  if(d.nt)h+=`<p class="hm-note">${E(dt(d.nt))}</p>`}
 
 if(x){const sourceLinks=[...(Array.isArray(x.sourcePdfs)?x.sourcePdfs:[]).map(v=>typeof v==='string'?{url:v,label:'PDF'}:v),...(x.sourceUrl?[{url:x.sourceUrl,label:lang==='en'?'Official manufacturer product page':'صفحه رسمی همین محصول در سایت سازنده'}]:[])].filter(v=>v&&v.url&&(v.url.startsWith('https://')||v.url.startsWith('http://')));if(sourceLinks.length)h+=`<section class="hm-pneu-modal-docs"><h4>${lang==='en'?'Product-specific manufacturer documents':'کاتالوگ و مدارک اختصاصی همین محصول'}</h4><ul>${sourceLinks.map(v=>'<li><a href="'+E(v.url)+'" target="_blank" rel="noopener">'+E(v.label||'Manufacturer document')+'</a></li>').join('')}</ul></section>`;}
 const head=badge(k)+price(k),q=box.querySelector('.product-quote');const title=box.querySelector('h3');if(head&&title)title.insertAdjacentHTML('afterend',head);const pm=meta[k];if(pm&&pm.pdf)h+=`<p><a href="/${E(pm.pdf)}" target="_blank" rel="noopener">${lang==='en'?'Download datasheet (PDF)':'دانلود دیتاشیت (PDF)'}</a></p>`;
 if(h&&q)q.insertAdjacentHTML('beforebegin',h);if(q){q.remove();const actions=document.createElement('div');actions.className='hm-contact-options';actions.innerHTML='<a class="product-quote product-whatsapp" href="'+(waHref?waHref+'?text='+encodeURIComponent((lang==='en'?'Hello, I would like to enquire about ':'سلام، برای استعلام قیمت و موجودی ')+it[lang==='en'?1:0]):'#')+'" target="_blank" rel="noopener"><span>'+(lang==='en'?'Enquire on WhatsApp':'استعلام از طریق واتساپ')+'</span><b>↗</b></a><a class="product-quote product-call" href="tel:'+ph+'"><span>'+(lang==='en'?'Call 09153176755':'تماس با ۰۹۱۵۳۱۷۶۷۵۵')+'</span><b>☎</b></a><a class="product-quote hm-invoice" href="'+(waHref?waHref+'?text='+encodeURIComponent((lang==='en'?'Please issue an official invoice for our company for ':'لطفاً برای شرکت ما فاکتور رسمی بابت محصول ')+it[lang==='en'?1:0]):'#contact')+'" target="'+(waHref?'_blank':'_self')+'" rel="noopener"><span>'+(lang==='en'?'Official company invoice available':'فاکتور رسمی برای شرکت‌ها ارائه می‌شود')+'</span><b>✓</b></a>';q?.parentNode?.insertBefore(actions,q);if(!waHref){const w=actions.querySelector('.product-whatsapp');w.setAttribute('aria-disabled','true');w.title='شماره واتساپ را در پنل مدیریت ثبت کنید'}box.appendChild(actions)}};
const st=document.createElement('style');st.textContent='.hm-st{position:absolute;top:10px;inset-inline-start:10px;z-index:2;border-radius:8px;padding:2px 12px;font-size:12px;font-weight:700;color:#fff}.hm-instock{background:#12805c}.hm-sale{background:#d62839}.product-image-wrap{position:relative}#modalBody .hm-st{position:static;display:inline-block;margin:4px 0}.hm-pr{margin:4px 0;font-size:14px}.hm-pr s{color:#8392a4;margin-inline-end:6px}.hm-pr b{color:#d62839}.hm-tw{overflow-x:auto}.hm-tw table{width:100%;border-collapse:collapse;text-align:center;font-size:13px}.hm-tw td,.hm-tw th{border:1px solid #e4eaf0;padding:4px 6px}.hm-main-catalog-title{font-size:clamp(22px,3vw,30px);font-weight:900;color:#102a50;margin:12px 0 20px}.hm-contact-options{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}.hm-contact-options .product-quote{margin:0}#waContact[aria-disabled=true],.product-whatsapp[aria-disabled=true]{opacity:.48;pointer-events:none;cursor:not-allowed}.product-whatsapp{background:#e8f7ef!important;color:#12643f!important;border-color:#bfe8d0!important}.product-call{background:#eef4fb!important;color:#173b60!important;border-color:#d3e1ef!important}@media(max-width:520px){.hm-contact-options{grid-template-columns:1fr}}.hm-note{background:#fff4e0;color:#5a3600;border-radius:10px;padding:8px 12px;font-size:13px}.family-card .subcategory-links{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0}.family-card .subcategory-links button{border:1px solid #dce5ee;background:#f7fafc;color:#173b60;border-radius:18px;padding:5px 10px;font:inherit;font-size:12px;cursor:pointer}.catalog-family{margin:28px 0}.catalog-family-head{display:flex;align-items:center;justify-content:space-between;gap:12px;border-bottom:2px solid #dbe5ef;padding:8px 2px;margin-bottom:12px}.catalog-family-head h2{font-size:clamp(18px,2vw,24px);margin:0;color:#102a50}.catalog-family-head span{font-size:12px;color:#718096;white-space:nowrap}.catalog-family .catalog-category{margin-top:14px}';st.textContent += '.hm-hydraulic-library{margin-top:30px}.hm-hyd-group{border:1px solid #dce5ee;border-radius:12px;background:#fff;margin:9px 0;overflow:hidden}.hm-hyd-group>summary{cursor:pointer;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:13px 15px;color:#173b60;list-style:none}.hm-hyd-group>summary::-webkit-details-marker{display:none}.hm-hyd-group>summary span{font-size:12px;color:#718096;white-space:nowrap}.hm-hyd-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;padding:0 12px 12px}.hm-hyd-doc{border:1px solid #e4eaf0;border-radius:10px;padding:12px;min-width:0}.hm-hyd-meta{font-size:12px;color:#64748b;margin:5px 0}.hm-hyd-fit{display:block;color:#8a5b19;font-size:11px;margin:5px 0}.hm-hyd-source-note,.hm-hyd-empty{font-size:12px;line-height:1.8;color:#68788c;padding:8px 12px;background:#f4f8fb;border-radius:9px}.hm-hydraulic-library .catalog-category-head{margin-bottom:8px}';document.head.appendChild(st);
render();
/* Official pneumatic catalogue references, grouped alongside the product catalogue. */
try {
  const pr = await fetch('/pneumatic-catalogs.json');
  if (pr.ok) {
    const PC = await pr.json();
    const host = document.querySelector('#catalogSections');
    if (host && Array.isArray(PC.categories)) {
      const cards = PC.categories.map(cat => {
        const docs = (cat.docs || []).map(d => {
          const kind = d.type === 'pdf' ? 'PDF' : 'کاتالوگ آنلاین';
          const scope = d.scope === 'family' ? 'مرجع خانواده؛ برای تطبیق دقیق، کد مدل را بررسی کنید' : 'فهرست رسمی سازنده';
          return '<article class="catalog-page hm-hyd-doc hm-pneu-doc"><span class="product-title">' + E(d.title) + '</span><p class="hm-hyd-meta">' + E(d.brand) + (d.edition ? ' · ' + E(d.edition) : '') + '</p><small class="hm-hyd-fit">' + scope + '</small><a class="product-more" href="' + E(d.url) + '" target="_blank" rel="noopener noreferrer">' + (d.type === 'pdf' ? 'بازکردن فایل PDF' : 'مشاهده کاتالوگ سازنده') + ' ↗</a></article>';
        }).join('');
        return '<details class="hm-hyd-group"><summary><strong>' + E(cat.fa) + '</strong><span>' + (cat.docs || []).length + ' مرجع</span></summary><div class="hm-hyd-grid">' + docs + '</div></details>';
      }).join('');
      const sec = document.createElement('section');
      sec.className = 'catalog-category hm-hydraulic-library hm-pneumatic-library';
      sec.innerHTML = '<div class="catalog-category-head"><div><h3>کتابخانه کاتالوگ‌های پنوماتیک</h3><p>منابع رسمی سازندگان برای هفت گروه محصول پنوماتیک؛ لینک PDF یا کاتالوگ آنلاین در گروه مربوط قرار گرفته است.</p></div></div><p class="hm-hyd-source-note">' + E(PC.sourceNote || '') + ' · <a href="' + E(PC.sourceLibrary) + '" target="_blank" rel="noopener noreferrer">فهرست اصلی منابع</a></p>' + cards;
      host.insertBefore(sec, host.firstChild && host.querySelector('.hm-hydraulic-library') ? host.querySelector('.hm-hydraulic-library') : null);
      const byId = Object.fromEntries(PC.categories.map(c => [c.id, c]));
      document.querySelectorAll('.product-card').forEach(card => {
        const cat = byId[card.dataset.c];
        const first = cat && (cat.docs || []).find(d => d.scope === 'family' && d.brand !== 'Elite');
        const elite = cat && (cat.docs || []).find(d => d.brand === 'Elite');
        const anchor = card.querySelector('.product-more');
        if (elite && anchor && !card.querySelector('.hm-elite-page-link')) {
          anchor.insertAdjacentHTML('afterend', '<a class="product-quote hm-elite-page-link" href="' + E(elite.url) + '" target="_blank" rel="noopener noreferrer"><span>کاتالوگ الیت · صفحه مرتبط این گروه</span><b>PDF ↗</b></a>');
        }
        if (first && anchor && !card.querySelector('.hm-family-doc-link')) {
          anchor.insertAdjacentHTML('afterend', '<a class="product-quote hm-family-doc-link" href="' + E(first.url) + '" target="_blank" rel="noopener noreferrer"><span>مرجع فنی تکمیلی این خانواده</span><b>↗</b></a>');
        }
      });
      const baseOpen = openItem;
      openItem = function(cid, j) {
        baseOpen(cid, j);
        const cat = byId[cid];
        const box = document.querySelector('#modalBody>div');
        if (!cat || !box) return;
        const links = (cat.docs || []).map(d => '<li><a href="' + E(d.url) + '" target="_blank" rel="noopener noreferrer">' + E(d.title) + ' — ' + E(d.brand) + '</a></li>').join('');
        const note = '<p class="hm-hyd-fit">این اسناد مرجع خانواده محصول‌اند؛ برای تأیید سایز، فشار، کورس، ولتاژ و کد سفارش، دیتاشیت همان شماره فنی ملاک است.</p>';
        box.insertAdjacentHTML('beforeend', '<section class="hm-pneu-modal-docs"><h4>کاتالوگ‌ها و منابع فنی مرتبط</h4>' + note + '<ul>' + links + '</ul></section>');
      };
    }
  }
} catch (e) { console.warn('Pneumatic catalogue references could not be loaded', e); }

/* Category-specific hydraulic reference library. */

try {
  const cr = await fetch('/hydraulic-catalogs.json');
  if (cr.ok) {
    const HC = await cr.json();
    const host = document.querySelector('#catalogSections');
    if (host && Array.isArray(HC.categories)) {
      const en = lang === 'en';
      const cards = HC.categories.map(cat => {
        const docs = (cat.docs || []).map(d => {
          const note = d.match === 'needs-model'
            ? (en ? 'General source library — exact model match required' : 'کتابخانه عمومی؛ تطبیق مدل لازم است')
            : (en ? 'Family reference — verify exact model' : 'مرجع خانواده؛ مدل دقیق باید تطبیق داده شود');
          return '<article class="catalog-page hm-hyd-doc"><span class="product-title">' + E(d.title) + '</span><p class="hm-hyd-meta">' + E(d.brand) + (d.edition ? ' · ' + E(d.edition) : '') + '</p><small class="hm-hyd-fit">' + note + '</small><a class="product-more" href="' + E(d.url) + '" target="_blank" rel="noopener noreferrer">' + (en ? 'Open source PDF / catalogue' : 'بازکردن کاتالوگ از منبع') + '</a></article>';
        }).join('');
        const empty = en
          ? '<p class="hm-hyd-empty">No model-specific document has been verified for this group yet. Use the source library and confirm the manufacturer and part number before assigning a datasheet.</p>'
          : '<p class="hm-hyd-empty">برای این گروه هنوز سند مستقلِ قابل انتساب به مدل مشخص تأیید نشده است. پیش از الصاق دیتاشیت، سازنده و شماره فنی محصول باید مشخص شود.</p>';
        return '<details class="hm-hyd-group"><summary><strong>' + E(cat.fa) + '</strong><span>' + (cat.docs || []).length + (en ? ' references' : ' مرجع') + '</span></summary><div class="hm-hyd-grid">' + (docs || empty) + '</div></details>';
      }).join('');
      const sec = document.createElement('section');
      sec.className = 'catalog-category hm-hydraulic-library';
      sec.innerHTML = '<div class="catalog-category-head"><div><h3>' + (en ? 'Hydraulic catalogues — Hidromatic Mosavi' : 'کتابخانه کاتالوگ‌های هیدرولیک هیدروماتیک موسوی') + '</h3><p>' + (en ? '34 separate hydraulic groups · source documents retain their manufacturers and publishers' : '۳۴ بخش مستقل هیدرولیک · نام سازنده و ناشر اصلی هر سند حفظ شده است') + '</p></div></div><p class="hm-hyd-source-note">' + E(HC.sourceNote || '') + ' · ' + (en ? 'Checked: ' : 'بازبینی پیوندها: ') + E(HC.verifiedAt || '') + ' · <a href="' + E(HC.sourceLibrary) + '" target="_blank" rel="noopener noreferrer">' + (en ? 'Full source library' : 'کتابخانه کامل منابع') + '</a></p>' + cards;
      host.appendChild(sec);
    }
  }
} catch (e) { console.warn('Hydraulic catalogue references could not be loaded', e); }
})();;
