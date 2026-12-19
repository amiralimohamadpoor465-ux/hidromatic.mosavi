#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import sharp from 'sharp';
import puppeteer from 'puppeteer';
import seed from '../src/seed.js';

// Catalogue generation workflow is enabled; generated product images and PDFs are committed back to main.
const ROOT=process.cwd();
const PUBLIC=path.join(ROOT,'public');
const ASSETS=path.join(PUBLIC,'assets','products');
const OUT=path.join(PUBLIC,'catalogs','products');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const slug=v=>String(v??'').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,110)||'product';
const arr=v=>Array.isArray(v)?v.filter(Boolean):[];
let EMBEDDED_PERSIAN_FONT_CSS='';
async function loadEmbeddedPersianFont(){
 const regularCandidates=['/usr/share/fonts/truetype/noto/NotoNaskhArabic-Regular.ttf','/usr/share/fonts/truetype/noto/NotoSansArabic-Regular.ttf','/usr/share/fonts/opentype/noto/NotoNaskhArabic-Regular.ttf'];
 const boldCandidates=['/usr/share/fonts/truetype/noto/NotoNaskhArabic-Bold.ttf','/usr/share/fonts/truetype/noto/NotoSansArabic-Bold.ttf','/usr/share/fonts/opentype/noto/NotoNaskhArabic-Bold.ttf'];
 async function first(paths){for(const p of paths){try{return {path:p,bytes:await fs.readFile(p)}}catch{}}return null}
 const regular=await first(regularCandidates);if(!regular)throw new Error('Persian Noto font file is missing; refusing to generate PDFs with fallback fonts.');
 const bold=await first(boldCandidates);
 EMBEDDED_PERSIAN_FONT_CSS='@font-face{font-family:"HM Noto";src:url(data:font/ttf;base64,'+regular.bytes.toString('base64')+') format("truetype");font-weight:400;font-style:normal}'+(bold?'@font-face{font-family:"HM Noto";src:url(data:font/ttf;base64,'+bold.bytes.toString('base64')+') format("truetype");font-weight:700;font-style:normal}':'');
 console.log('Embedded Persian font: '+regular.path+(bold?' + '+bold.path:''));
}
const lines=v=>Array.isArray(v)?v:String(v??'').split(/[؛;\n]+/).map(x=>x.trim()).filter(Boolean);
const extFrom=(type,url)=>({ 'image/png':'png','image/webp':'webp','image/gif':'gif','image/jpeg':'jpg' }[String(type||'').split(';')[0].toLowerCase()]||path.extname(new URL(url).pathname).slice(1).toLowerCase()||'jpg');
async function localizeLegacyImages(){
 const file=path.join(PUBLIC,'catalog.json');
 const cats=JSON.parse(await fs.readFile(file,'utf8'));
 let changed=false,downloaded=0;
 await fs.mkdir(ASSETS,{recursive:true});
 for(const cat of cats){
  for(let i=0;i<(cat.items||[]).length;i++){
   const item=cat.items[i],src=String(item[2]||'');
   if(!/^https?:\/\//i.test(src))continue;
   const response=await fetch(src,{headers:{'user-agent':'Mozilla/5.0 HidromaticMosaviCatalogBuilder/1.0','accept':'image/avif,image/webp,image/png,image/jpeg,*/*','referer':new URL(src).origin+'/'},signal:AbortSignal.timeout(45000)});
   if(!response.ok)throw new Error('Could not download product image '+cat.id+'-'+i+': HTTP '+response.status+' '+src);
   const type=response.headers.get('content-type')||'';
   if(!/^image\//i.test(type))throw new Error('Product image URL did not return an image: '+src+' ('+type+')');
   const bytes=Buffer.from(await response.arrayBuffer());
   if(bytes.length<700)throw new Error('Downloaded image is too small: '+src);
   const filename='hm-'+slug(cat.id+'-'+i)+'-'+crypto.createHash('sha1').update(src).digest('hex').slice(0,7)+'.'+extFrom(type,src);
   await fs.writeFile(path.join(ASSETS,filename),bytes);
   item[2]=filename;changed=true;downloaded++;
  }
 }
 if(changed)await fs.writeFile(file,JSON.stringify(cats,null,2)+'\n');
 console.log('Localized '+downloaded+' manufacturer product images in public/assets/products.');
 return cats;
}
function imageData(file){
 if(!file)return '';
 const p=String(file).replace(/^assets\/products\//,'').replace(/^\/+/,'');
 return p;
}
async function getImageData(ref){
 if(!ref)return '';
 if(/^https?:\/\//i.test(ref)){
  const r=await fetch(ref,{headers:{'user-agent':'Mozilla/5.0','accept':'image/*','referer':new URL(ref).origin+'/'},signal:AbortSignal.timeout(30000)});
  if(!r.ok)return '';
  const b=Buffer.from(await r.arrayBuffer()),type=r.headers.get('content-type')||'image/jpeg';
  if(b.length<700||!/^image\//i.test(type))return '';
  return 'data:'+type.split(';')[0]+';base64,'+b.toString('base64');
 }
 const rel=imageData(ref),full=path.join(ASSETS,rel);
 try{
  const b=await fs.readFile(full); const png=await sharp(b).png().toBuffer();
  return 'data:image/png;base64,'+png.toString('base64');
 }catch{return ''}
}
function listHtml(v){const a=lines(v);return a.length?'<ul>'+a.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>':''}
function paragraph(v){return v?'<p>'+esc(v).replace(/\n/g,'<br>')+'</p>':''}
function makeHtml(p){
 const title=p.fa||p.en||p.key,english=p.en||p.key,detail=p.detail||{};
 const desc=p.faD||detail.intro||'',enDesc=p.enD||'';
 const specs=arr(detail.sp).length?arr(detail.sp):lines(p.faS);
 const enSpecs=lines(p.enS);
 const image=p.image?'<img class="product" src="'+p.image+'" alt="'+esc(title)+'">':'<div class="no-image">تصویر مستقلِ تأییدشده برای این قطعه در فایل‌های موجود ثبت نشده است.<br>برای جلوگیری از نمایش تصویر اشتباه، عکس جایگزین استفاده نشده است.</div>';
 const functions=listHtml(detail.fn),components=listHtml(detail.comp);
 const sources=arr(p.sources).filter(s=>s&&s.url).map(s=>'<li>'+esc(s.label||'مرجع رسمی سازنده')+'</li>').join('');
 const imageCaption=p.imageCaption?'<div class="image-caption">'+esc(p.imageCaption)+'</div>':'';
 const sourceSection=sources?'<h2>مراجع رسمی سازنده و مستندات فنی</h2><ul class="sources">'+sources+'</ul>':'';
 const table=detail.tb?'<h2>جدول‌ها و داده‌های تکمیلی</h2><pre>'+esc(detail.tb)+'</pre>':'';
 return '<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><style>'+EMBEDDED_PERSIAN_FONT_CSS+
 '@page{size:A4;margin:12mm}*{box-sizing:border-box}body{font-family:"HM Noto",sans-serif;color:#172b46;font-size:11pt;line-height:1.85;margin:0}header{border-bottom:3px solid #b58a42;padding-bottom:8px;margin-bottom:14px;display:flex;justify-content:space-between;align-items:center}header strong{font-size:20pt;color:#12345a}header span{font-size:10pt;color:#8b6b35}.tag{display:inline-block;background:#edf3f8;border-radius:20px;padding:2px 12px;color:#23496e;font-size:9pt}.product{display:block;width:100%;max-width:100%;height:auto;max-height:125mm;object-fit:contain;object-position:center;margin:12px auto 18px;page-break-inside:avoid}.image-caption{text-align:center;color:#7b633b;font-size:9pt;font-weight:700;margin:-10px 0 14px}.no-image{border:1px dashed #9aaabd;border-radius:10px;padding:22px;text-align:center;color:#6c7b8d;background:#f7f9fb;margin:14px 0}h1{font-size:20pt;line-height:1.5;margin:8px 0;color:#102b4e}h2{font-size:13pt;color:#8b6b35;border-bottom:1px solid #e5eaf0;padding-bottom:4px;margin:15px 0 6px}p{margin:5px 0}ul{margin:4px 0;padding-right:22px}li{margin:2px 0}pre{white-space:pre-wrap;direction:rtl;font-family:inherit;background:#f5f7fa;border-radius:8px;padding:10px;font-size:9pt}.english{direction:ltr;text-align:left;color:#53657a;font-size:9pt;border-top:1px solid #e5eaf0;padding-top:8px;margin-top:12px}.specgrid{display:grid;grid-template-columns:1fr 1fr;gap:6px}.spec{background:#f5f7fa;border-radius:7px;padding:5px 9px} .sources a{color:#245b8e;text-decoration:none;overflow-wrap:anywhere}.sources li{font-size:9pt;margin:3px 0}.hm-origin{margin-top:13px;padding:8px 10px;border:1px solid #e4eaf0;border-radius:7px;background:#f7f9fb;color:#65758a;font-size:8.5pt}footer{border-top:1px solid #dce3eb;margin-top:16px;padding-top:7px;display:flex;justify-content:space-between;font-size:9pt;color:#53657a}'+
 '</style></head><body><header><strong>HM | هیدروماتیک موسوی</strong><span>کاتالوگ اختصاصی محصول</span></header>'+
 '<span class="tag">'+esc(p.category||'تجهیزات صنعتی')+'</span><h1>'+esc(title)+'</h1><div class="english">'+esc(english)+'</div>'+image+imageCaption+
 '<h2>معرفی محصول</h2>'+paragraph(desc)+
 (detail.fn?.length?'<h2>عملکرد و ویژگی‌ها</h2>'+functions:'')+
 (detail.comp?.length?'<h2>اجزا و قطعات</h2>'+components:'')+
 '<h2>مشخصات فنی</h2><div class="specgrid">'+specs.map(x=>'<div class="spec">'+esc(x)+'</div>').join('')+'</div>'+
 (detail.inst?'<h2>نکات نصب و کاربرد</h2>'+paragraph(detail.inst):'')+
 (detail.q?'<h2>نکات کیفی</h2>'+paragraph(detail.q):'')+table+
 '<div class="english"><strong>English summary</strong><br>'+esc(enDesc)+'<br>'+enSpecs.map(esc).join(' · ')+'</div>'+
 sourceSection+'<div class="hm-origin">این کاتالوگ با گردآوری اطلاعات فنی موجود و صفحه‌آرایی اختصاصی هیدروماتیک موسوی تهیه شده است. پیش از سفارش، مشخصات نهایی با مدل و پلاک تجهیز تطبیق داده شود.</div><footer><span>هیدروماتیک موسوی | کاتالوگ فنی اختصاصی HM</span><span>تماس و واتساپ: ۰۹۱۵۳۱۷۶۷۵۵</span></footer></body></html>';
}

async function createLegacySpecificImages(){
 await fs.mkdir(ASSETS,{recursive:true});
 const file=path.join(PUBLIC,'catalog.json');
 const cats=JSON.parse(await fs.readFile(file,'utf8'));
 const valves=cats.find(x=>x.id==='valves');
 if(!valves||!valves.items?.[6])throw new Error('Pneumatic slide-gate product record is missing');
 const source='/tmp/hm-stanelle-smfs-ep-official.pdf';
 const page='/tmp/hm-stanelle-smfs-ep-official';
 const url='https://www.stanelle.de/download/prospekte/Schieber_4Seiter_EN.pdf';
 const res=await fetch(url,{headers:{'user-agent':'Mozilla/5.0 HidromaticMosaviCatalogBuilder/1.0','accept':'application/pdf'},signal:AbortSignal.timeout(60000)});
 if(!res.ok)throw new Error('Could not download official STANELLE SMFS-EP catalogue: HTTP '+res.status);
 const bytes=Buffer.from(await res.arrayBuffer());
 if(bytes.length<50000||bytes.subarray(0,5).toString()!=='%PDF-')throw new Error('Official STANELLE SMFS-EP document is not a valid PDF');
 await fs.writeFile(source,bytes);
 execFileSync('pdftoppm',['-f','2','-l','2','-singlefile','-png','-r','144',source,page]);
 const drawing=page+'.png',meta=await sharp(drawing).metadata();
 const left=Math.floor(meta.width*.13),top=Math.floor(meta.height*.60);
 const width=Math.min(meta.width-left,Math.floor(meta.width*.19)),height=Math.min(meta.height-top,Math.floor(meta.height*.30));
 const out='hm-pneumatic-slide-gate-stanelle-smfs-ep.png';
 await sharp(drawing).extract({left,top,width,height}).resize({width:900,height:1400,fit:'contain',background:'#ffffff'}).png().toFile(path.join(ASSETS,out));
 const item=valves.items[6];
 item[2]=out;
 item[3]='شیر کشویی تخت پنوماتیکی سری SMFS-EP برای قطع، تخلیه و تنظیم جریان مواد پودری و دانه‌ای در خروجی سیلو و مخزن طراحی شده است. این مجموعه با سیلندر پنوماتیک، صفحه کشویی هدایت‌شده و آب‌بندی قابل تنظیم عرضه می‌شود و برای مواد با اندازه دانه تا ۸ میلی‌متر معرفی شده است.';
 item[4]='The SMFS-EP pneumatically actuated flat slide gate is designed for shut-off, discharge and flow regulation at silo and vessel outlets handling dusty or granular bulk materials. It uses a pneumatic cylinder, guided slide plate and adjustable sealing, for material grain sizes up to 8 mm.';
 item[5]='سایز اسمی: ۲۰۰×۲۰۰، ۳۰۰×۳۰۰، ۴۰۰×۴۰۰ و ۵۰۰×۵۰۰ میلی‌متر؛ وزن تقریبی: ۴۸، ۵۵، ۶۵ و ۹۵ کیلوگرم؛ تعداد سیلندر: یک عدد برای سه سایز اول و دو عدد برای ۵۰۰×۵۰۰؛ لیمیت‌سوئیچ: Reed؛ سرعت بسته‌شدن: حدود ۱۰۰ میلی‌متر بر ثانیه؛ جنس صفحه کشویی: استنلس استیل 1.4301؛ مناسب مواد دانه‌ای تا ۸ میلی‌متر.';
 item[6]='Nominal sizes: 200×200, 300×300, 400×400 and 500×500 mm; approximate weights: 48, 55, 65 and 95 kg; cylinder count: one on the first three sizes and two on 500×500; limit switch: Reed; closing speed: approx. 100 mm/s; slide plate: stainless steel 1.4301; suitable for bulk material grain sizes up to 8 mm.';
 await fs.writeFile(file,JSON.stringify(cats,null,2)+'\n');
 console.log('Replaced the generic slide-gate image with the actual pneumatic SMFS-EP product photo and added technical data from the official STANELLE catalogue.');
 return cats;
}

async function normalizeAngleActuatorAssets(){
 const file=path.join(PUBLIC,'catalog.json');
 const cats=JSON.parse(await fs.readFile(file,'utf8'));
 const cat=cats.find(x=>x.id==='angle-actuators');
 if(!cat||cat.items?.length<19)throw new Error('The 19 angle-actuator product records are required');
 await fs.mkdir(ASSETS,{recursive:true});
 // Keep the six existing manufacturer images as PNGs.
 for(let i=0;i<6;i++){
  const item=cat.items[i],ref=path.basename(String(item[2]||''));
  if(!ref)throw new Error('Missing official image for angle-actuator record '+i);
  const full=path.join(ASSETS,ref),bytes=await fs.readFile(full);
  await fs.writeFile(full,await sharp(bytes).png().toBuffer());
 }
 // Official Bürkert service manual: exploded Type 2000 actuator/valve drawings, page 8.
 const manualUrl='https://www.burkert.com/en/content/download/354737/file/MA2000-Service-EU-ML.pdf';
 const mr=await fetch(manualUrl,{headers:{'user-agent':'Mozilla/5.0 HidromaticMosaviCatalogBuilder/1.0','accept':'application/pdf'},signal:AbortSignal.timeout(60000)});
 if(!mr.ok)throw new Error('Could not download official Bürkert Type 2000 service manual: HTTP '+mr.status);
 const mb=Buffer.from(await mr.arrayBuffer());
 if(mb.length<50000||mb.subarray(0,5).toString()!=='%PDF-')throw new Error('Official Bürkert service manual is not a valid PDF');
 const manual='/tmp/hm-burkert-type-2000-service.pdf',mp='/tmp/hm-burkert-type-2000-service-page';
 await fs.writeFile(manual,mb);
 execFileSync('pdftoppm',['-f','8','-l','8','-singlefile','-png','-r','160',manual,mp]);
 const manualPage=mp+'.png',mm=await sharp(manualPage).metadata();
 if(!mm.width||!mm.height)throw new Error('Could not render official Bürkert service drawing');
 // Callout positions are measured against the rendered page. Each image highlights
 // the actual numbered part in the manufacturer's exploded drawing.
 const sx=mm.width/1024,sy=mm.height/1447;
 const parts={
  6:{marks:[[660,368,'28'],[660,394,'29']],label:'RETURN SPRINGS 28 / 29',fa:'فنرهای برگشت؛ شماره‌های ۲۸ و ۲۹ در نقشه انفجاری رسمی.'},
  7:{marks:[[660,870,'2']],label:'SPINDLE 2',fa:'اسپیندل؛ شماره ۲ در نقشه انفجاری رسمی.'},
  8:{marks:[[360,850,'13'],[360,930,'13'],[180,920,'16']],label:'PACKING GLAND / V-SEALS',fa:'مجموعه پکینگ و V-Seal؛ اجزای مجموعه در نمای نزدیک رسمی مشخص شده‌اند.'},
  9:{marks:[[660,510,'22'],[660,540,'23'],[660,565,'21'],[660,590,'30'],[360,1020,'7']],label:'ACTUATOR SEAL SET',fa:'مجموعه آب‌بندها و اورینگ‌های اکچویتور؛ شامل آب‌بند پیستون و اجزای آب‌بندی نشان‌داده‌شده در راهنمای سرویس.'},
  10:{marks:[],label:'SEAT SEAL 12',fa:'آب‌بند نشیمن شیر؛ شماره ۱۲ در نقشه مواد رسمی Bürkert Type 2000. جنس‌های معرفی‌شده شامل PTFE و گزینه‌های PEEK، NBR یا FKM است.'},
  11:{marks:[[660,284,'31']],label:'ACTUATOR COVER 31',fa:'درپوش اکچویتور؛ شماره ۳۱ در نقشه انفجاری رسمی.'},
  12:{marks:[[660,720,'12']],label:'ACTUATOR HOUSING 12',fa:'بدنه/پوسته اکچویتور؛ شماره ۱۲ در نقشه انفجاری رسمی.'},
  13:{marks:[[660,510,'22']],label:'PISTON 22',fa:'پیستون اکچویتور؛ شماره ۲۲ در نقشه انفجاری رسمی.'},
  14:{marks:[[660,825,'6/8']],label:'PACKING GLAND TUBE 8',fa:'لوله مجموعه پکینگ؛ شماره ۸ در نقشه انفجاری رسمی.'},
  15:{marks:[[360,1020,'7']],label:'SCRAPER / WIPER 7',fa:'وایپر/اسکریپر؛ شماره ۷ در نمای نزدیک رسمی مجموعه پکینگ.'},
  16:{marks:[[660,910,'4']],label:'CONNECTING PIN 4',fa:'پین اتصال؛ شماره ۴ در نقشه انفجاری رسمی.'},
  17:{marks:[[660,1055,'1']],label:'VALVE BODY 1',fa:'بدنه شیر؛ شماره ۱ در نقشه انفجاری رسمی.'},
  18:{marks:[[660,940,'3']],label:'SWIVEL PLATE 3',fa:'صفحه متحرک؛ شماره ۳ در نقشه انفجاری رسمی.'}
 };
 for(let i=6;i<19;i++){
  const p=parts[i];
  if(!p)throw new Error('No official service-manual reference for angle-actuator product '+i);
  const marks=p.marks.map(([x,y,n])=>{
   const cx=Math.round(x*sx),cy=Math.round(y*sy),r=Math.round(23*sx),sw=Math.max(5,Math.round(4*sx));
   return '<circle cx="'+cx+'" cy="'+cy+'" r="'+r+'" fill="#d6a64a" fill-opacity=".20" stroke="#b17b20" stroke-width="'+sw+'"/><text x="'+cx+'" y="'+(cy+Math.round(8*sy))+'" text-anchor="middle" font-family="Arial,sans-serif" font-size="'+Math.round(20*sx)+'" font-weight="700" fill="#8a4e00">'+n+'</text>';
  }).join('');
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+mm.width+'" height="'+mm.height+'">'+marks+
   '<rect x="'+Math.round(55*sx)+'" y="'+Math.round(1300*sy)+'" width="'+Math.round(914*sx)+'" height="'+Math.round(76*sy)+'" rx="'+Math.round(12*sx)+'" fill="#102b4e" fill-opacity=".96"/>'+
   '<text x="'+Math.round(512*sx)+'" y="'+Math.round(1348*sy)+'" text-anchor="middle" font-family="Arial,sans-serif" font-size="'+Math.round(22*sx)+'" font-weight="700" fill="#ffffff">'+p.label+'</text></svg>';
  const out='hm-angle-actuator-part-'+i+'-official-drawing.png';
  await sharp(manualPage).composite([{input:Buffer.from(svg)}]).png().toFile(path.join(ASSETS,out));
  const item=cat.items[i];
  item[2]=out;
  item[3]=p.fa+' تصویر این محصول از نقشه انفجاری/نمای نزدیک راهنمای سرویس رسمی Bürkert Type 2000 استخراج و شماره قطعه روی آن مشخص شده است؛ تصویر فنی است و عکس مستقل قطعه نیست.';
  item[4]='Official Bürkert Type 2000 service-manual exploded drawing with the relevant part number highlighted. This is a technical illustration, not a standalone product photograph.';
  item[8]='نقشه فنی رسمی Bürkert Type 2000؛ شماره قطعه مشخص شده است (تصویر فنی، نه عکس مستقل محصول).';
 }

 // The seat seal is callout 12 in the official Type 2000 material drawing.
 const dsUrl='https://www.burkert.com/en/Media/plm/DTS/DS/ds2000-standard-eu-en.pdf';
 const dr=await fetch(dsUrl,{headers:{'user-agent':'Mozilla/5.0 HidromaticMosaviCatalogBuilder/1.0','accept':'application/pdf'},signal:AbortSignal.timeout(60000)});
 if(!dr.ok)throw new Error('Could not download official Bürkert Type 2000 data sheet: HTTP '+dr.status);
 const db=Buffer.from(await dr.arrayBuffer());
 if(db.length<50000||db.subarray(0,5).toString()!=='%PDF-')throw new Error('Official Bürkert Type 2000 data sheet is not a valid PDF');
 const dp='/tmp/hm-burkert-type-2000-materials';
 await fs.writeFile('/tmp/hm-burkert-type-2000-datasheet.pdf',db);
 execFileSync('pdftoppm',['-f','9','-l','9','-singlefile','-png','-r','160','/tmp/hm-burkert-type-2000-datasheet.pdf',dp]);
 const dpage=dp+'.png',dm=await sharp(dpage).metadata(),dx=dm.width/1024,dy=dm.height/1447;
 const dcx=Math.round(385*dx),dcy=Math.round(1007*dy),drad=Math.round(25*dx);
 const dsvg='<svg xmlns="http://www.w3.org/2000/svg" width="'+dm.width+'" height="'+dm.height+'"><circle cx="'+dcx+'" cy="'+dcy+'" r="'+drad+'" fill="#d6a64a" fill-opacity=".20" stroke="#b17b20" stroke-width="'+Math.max(5,Math.round(4*dx))+'"/><rect x="'+Math.round(55*dx)+'" y="'+Math.round(1300*dy)+'" width="'+Math.round(914*dx)+'" height="'+Math.round(76*dy)+'" rx="'+Math.round(12*dx)+'" fill="#102b4e" fill-opacity=".96"/><text x="'+Math.round(512*dx)+'" y="'+Math.round(1348*dy)+'" text-anchor="middle" font-family="Arial,sans-serif" font-size="'+Math.round(22*dx)+'" font-weight="700" fill="#ffffff">OFFICIAL TYPE 2000 • SEAT SEAL CALLOUT 12</text></svg>';
 const seatImage='hm-angle-actuator-part-10-official-seat-seal.png';
 await sharp(dpage).composite([{input:Buffer.from(dsvg)}]).png().toFile(path.join(ASSETS,seatImage));
 cat.items[10][2]=seatImage;
 cat.items[10][3]=parts[10].fa+' تصویر از نقشه مواد رسمی Bürkert Type 2000 استخراج شده و شماره ۱۲ مشخص شده است؛ تصویر فنی است و عکس مستقل قطعه نیست.';
 cat.items[10][4]='Official Bürkert Type 2000 material drawing with seat-seal callout 12 highlighted. This is a technical illustration, not a standalone product photograph.';
 cat.items[10][8]='نقشه مواد رسمی Bürkert Type 2000؛ آب‌بند نشیمن شماره ۱۲ مشخص شده است (تصویر فنی، نه عکس مستقل محصول).';

 await fs.writeFile(file,JSON.stringify(cats,null,2)+'\n');
 console.log('Created 13 separately labelled images from the official Bürkert Type 2000 service-manual exploded drawings.');
}
async function main(){
 await loadEmbeddedPersianFont();
 await createLegacySpecificImages();
 await normalizeAngleActuatorAssets();
 const legacyCats=await localizeLegacyImages();
 const tork=JSON.parse(await fs.readFile(path.join(PUBLIC,'tork-catalog.json'),'utf8'));
 const products=[];
 for(const cat of legacyCats){
  for(let i=0;i<(cat.items||[]).length;i++){
   const it=cat.items[i],key=cat.id+'-'+i,detail=seed.det?.[it[1]]||{};
   products.push({key,filename:slug(key),category:cat.fa||cat.id,fa:it[0],en:it[1],faD:it[3],enD:it[4],faS:it[5],enS:it[6],sources:arr(it[7]),detail,imageRef:it[2],imageCaption:it[8]||''});
  }
 }
 for(const it of seed.ex||[]){
  const detail=seed.det?.[it.key]||{};
  products.push({key:it.key,filename:slug(it.key),category:'جک‌ها و عملگرهای پنوماتیک',...it,detail,imageRef:it.img});
 }
 for(const it of tork.ex||[]){
  products.push({key:it.key,filename:slug(it.key),category:(tork.cx||[]).find(c=>c.id===it.cat)?.fa||'تجهیزات هیدرولیک',...it,detail:tork.det?.[it.key]||{},imageRef:it.img});
 }
 const seen=new Set();
 for(const p of products){if(seen.has(p.filename))throw new Error('Duplicate product catalogue filename: '+p.filename);seen.add(p.filename)}
 if((tork.ex||[]).length!==162)throw new Error('Expected all 162 hydraulic product records.');
 await fs.rm(OUT,{recursive:true,force:true});await fs.mkdir(OUT,{recursive:true});
 const browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage']});
 try{
  const page=await browser.newPage();page.setDefaultTimeout(30000);
  let count=0,withoutImage=0;
  for(const p of products){
   p.image=await getImageData(p.imageRef);
   if(!p.image)withoutImage++;
   await page.setContent(makeHtml(p),{waitUntil:'load'});
   const fontReady=await page.evaluate(async()=>{await document.fonts.ready;return document.fonts.check('11pt "HM Noto"')});
   if(!fontReady)throw new Error('Embedded Persian font did not load for '+p.key);
   await page.pdf({path:path.join(OUT,p.filename+'.pdf'),format:'A4',printBackground:true,preferCSSPageSize:true});
   count++;
   if(count%25===0)console.log('Generated '+count+'/'+products.length+' product catalogues.');
  }
  await page.close();
 }finally{await browser.close()}
 const index={brand:'هیدروماتیک موسوی',generatedAt:new Date().toISOString(),total:products.length,hydraulic:(tork.ex||[]).length,products:products.map(p=>({key:p.key,title:p.fa||p.en,category:p.category,pdf:'/catalogs/products/'+p.filename+'.pdf',hasImage:!!p.image}))};
 await fs.writeFile(path.join(PUBLIC,'catalogs','catalog-index.json'),JSON.stringify(index,null,2)+'\n');
 const files=await fs.readdir(OUT);
 if(files.length!==products.length)throw new Error('PDF count mismatch: '+files.length+'/'+products.length);
 console.log('Created '+files.length+' local HM product PDFs; '+index.products.filter(p=>!p.hasImage).length+' products have no verified source image.');
}
main().catch(e=>{console.error(e);process.exit(1)});
