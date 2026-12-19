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
 if(!cat)throw new Error('angle-actuators category missing');
 await fs.mkdir(ASSETS,{recursive:true});
 // Re-encode the six existing official manufacturer images as true PNG files.
 for(let i=0;i<Math.min(6,cat.items?.length||0);i++){
  const item=cat.items[i],ref=path.basename(String(item[2]||''));
  if(!ref)throw new Error('Missing official image for angle-actuator record '+i);
  const full=path.join(ASSETS,ref),bytes=await fs.readFile(full);
  await fs.writeFile(full,await sharp(bytes).png().toBuffer());
 }
 // Use the manufacturer's own Type 2000 material-section drawing for the 13
 // internal parts. Each card highlights its numbered callout and is explicitly
 // labelled as a technical drawing, never as a standalone product photograph.
 const url='https://www.burkert.com/en/Media/plm/DTS/DS/ds2000-standard-eu-en.pdf?id=DTS0000000000000001000444947ENY';
 const response=await fetch(url,{headers:{'user-agent':'Mozilla/5.0 HidromaticMosaviCatalogBuilder/1.0','accept':'application/pdf'},signal:AbortSignal.timeout(60000)});
 if(!response.ok)throw new Error('Could not download official Bürkert Type 2000 datasheet: HTTP '+response.status);
 const pdf=Buffer.from(await response.arrayBuffer());
 if(pdf.length<50000||pdf.subarray(0,5).toString()!=='%PDF-')throw new Error('Official Bürkert Type 2000 datasheet is not a valid PDF');
 const source='/tmp/hm-burkert-type-2000-official.pdf',prefix='/tmp/hm-burkert-type-2000-page';
 await fs.writeFile(source,pdf);
 execFileSync('pdftoppm',['-f','11','-l','11','-singlefile','-png','-r','160',source,prefix]);
 const rendered=prefix+'.png',meta=await sharp(rendered).metadata();
 if(!meta.width||!meta.height)throw new Error('Could not rasterize official Type 2000 material drawing');
 const sx=meta.width/1024,sy=meta.height/1447;
 const callouts={
  6:{n:6,x:527,y:528,label:'SPRING'},
  7:{n:10,x:505,y:669,label:'SPINDLE'},
  8:{n:5,x:527,y:505,label:'PACKING GLAND'},
  9:{n:4,x:572,y:412,label:'PISTON SEAL'},
  10:{n:12,x:509,y:727,label:'SEAT SEAL'},
  11:{n:1,x:535,y:226,label:'ACTUATOR COVER'},
  12:{n:3,x:591,y:398,label:'ACTUATOR'},
  13:{n:4,x:572,y:412,label:'PISTON ASSEMBLY'},
  14:{n:7,x:534,y:563,label:'GUIDE TUBE'},
  15:{n:8,x:522,y:602,label:'STEM WIPER'},
  16:{n:11,x:526,y:714,label:'CONNECTING PIN'},
  17:{n:13,x:585,y:761,label:'VALVE BODY'},
  18:{n:14,x:478,y:724,label:'SWIVEL PLATE'}
 };
 const disclosures={
  6:'فنر برگشت؛ شماره ۶ در نقشه مقطع رسمی Bürkert Type 2000.',
  7:'اسپیندل؛ شماره ۱۰ در نقشه مقطع رسمی Bürkert Type 2000.',
  8:'مجموعه پکینگ و آب‌بندی ساقه؛ محل مجموعه در مقطع رسمی مشخص شده است.',
  9:'آب‌بند پیستون؛ شماره ۴ در نقشه مقطع رسمی Bürkert Type 2000.',
  10:'آب‌بند نشیمن؛ شماره ۱۲ در نقشه مقطع رسمی Bürkert Type 2000.',
  11:'درپوش بالایی اکچویتور؛ شماره ۱ در نقشه مقطع رسمی Bürkert Type 2000.',
  12:'مجموعه بدنه محرک پنوماتیک؛ شماره ۳ در نقشه مقطع رسمی Bürkert Type 2000.',
  13:'نمای مقطع مجموعه پیستون و آب‌بند آن؛ برای سفارش، شماره آرتیکل و سریال باید تطبیق داده شود.',
  14:'لوله راهنمای مجموعه پکینگ؛ شماره ۷ در نقشه مقطع رسمی Bürkert Type 2000.',
  15:'وایپر ساقه؛ شماره ۸ در نقشه مقطع رسمی Bürkert Type 2000.',
  16:'پین اتصال؛ شماره ۱۱ در نقشه مقطع رسمی Bürkert Type 2000.',
  17:'بدنه شیر؛ شماره ۱۳ در نقشه مقطع رسمی Bürkert Type 2000.',
  18:'دیسک یا صفحه متحرک؛ شماره ۱۴ در نقشه مقطع رسمی Bürkert Type 2000.'
 };
 for(let i=6;i<Math.min(19,cat.items.length);i++){
  const item=cat.items[i],part=callouts[i];
  if(!part)throw new Error('No verified technical drawing callout mapping for angle-actuator item '+i);
  const cx=Math.round(part.x*sx),cy=Math.round(part.y*sy),r=Math.round(25*sx),stroke=Math.max(5,Math.round(4*sx));
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+meta.width+'" height="'+meta.height+'"><circle cx="'+cx+'" cy="'+cy+'" r="'+r+'" fill="#d6a64a" fill-opacity=".16" stroke="#b17b20" stroke-width="'+stroke+'"/><circle cx="'+cx+'" cy="'+cy+'" r="'+Math.max(7,Math.round(5*sx))+'" fill="#b17b20"/><rect x="'+Math.round(80*sx)+'" y="'+Math.round(1280*sy)+'" width="'+Math.round(860*sx)+'" height="'+Math.round(70*sy)+'" rx="'+Math.round(12*sx)+'" fill="#102b4e" fill-opacity=".94"/><text x="'+Math.round(510*sx)+'" y="'+Math.round(1327*sy)+'" text-anchor="middle" font-family="Arial,sans-serif" font-size="'+Math.round(24*sx)+'" font-weight="700" fill="#ffffff">OFFICIAL TYPE 2000 SECTION • CALLOUT '+part.n+'</text></svg>';
  const out='hm-angle-actuator-part-'+i+'-technical.png';
  await sharp(rendered).composite([{input:Buffer.from(svg)}]).png().toFile(path.join(ASSETS,out));
  item[2]=out;
  item[3]=disclosures[i]+' تصویر درج‌شده نقشه فنی رسمی سازنده با محل قطعه مشخص‌شده است و عکس مستقل قطعه محسوب نمی‌شود.';
  item[4]='Official Bürkert Type 2000 sectional drawing with the relevant callout highlighted. This is a technical drawing, not a standalone product photograph.';
  item[8]='نقشه فنی رسمی Bürkert Type 2000؛ محل قطعه با نشان مشخص شده است (تصویر فنی، نه عکس مستقل محصول).';
 }
 await fs.writeFile(file,JSON.stringify(cats,null,2)+'\n');
 console.log('Created 13 individually highlighted official Type 2000 technical-drawing images for the internal angle-valve and actuator parts.');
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
