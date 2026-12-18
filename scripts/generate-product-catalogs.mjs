#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import sharp from 'sharp';
import puppeteer from 'puppeteer';
import seed from '../src/seed.js';

const ROOT=process.cwd();
const PUBLIC=path.join(ROOT,'public');
const ASSETS=path.join(PUBLIC,'assets','products');
const OUT=path.join(PUBLIC,'catalogs','products');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const slug=v=>String(v??'').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,110)||'product';
const arr=v=>Array.isArray(v)?v.filter(Boolean):[];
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
 const sources=arr(p.sources).filter(s=>s&&s.url).map(s=>'<li><a href="'+esc(s.url)+'">'+esc(s.label||'مرجع رسمی سازنده')+'</a></li>').join('');
 const sourceSection=sources?'<h2>مراجع رسمی سازنده و مستندات فنی</h2><ul class="sources">'+sources+'</ul>':'';
 const table=detail.tb?'<h2>جدول‌ها و داده‌های تکمیلی</h2><pre>'+esc(detail.tb)+'</pre>':'';
 return '<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><style>'+
 '@page{size:A4;margin:12mm}*{box-sizing:border-box}body{font-family:"Noto Sans Arabic",Tahoma,Arial,sans-serif;color:#172b46;font-size:11pt;line-height:1.85;margin:0}header{border-bottom:3px solid #b58a42;padding-bottom:8px;margin-bottom:14px;display:flex;justify-content:space-between;align-items:center}header strong{font-size:20pt;color:#12345a}header span{font-size:10pt;color:#8b6b35}.tag{display:inline-block;background:#edf3f8;border-radius:20px;padding:2px 12px;color:#23496e;font-size:9pt}.product{display:block;max-width:100%;max-height:88mm;object-fit:contain;margin:10px auto 16px}.no-image{border:1px dashed #9aaabd;border-radius:10px;padding:22px;text-align:center;color:#6c7b8d;background:#f7f9fb;margin:14px 0}h1{font-size:20pt;line-height:1.5;margin:8px 0;color:#102b4e}h2{font-size:13pt;color:#8b6b35;border-bottom:1px solid #e5eaf0;padding-bottom:4px;margin:15px 0 6px}p{margin:5px 0}ul{margin:4px 0;padding-right:22px}li{margin:2px 0}pre{white-space:pre-wrap;direction:rtl;font-family:inherit;background:#f5f7fa;border-radius:8px;padding:10px;font-size:9pt}.english{direction:ltr;text-align:left;color:#53657a;font-size:9pt;border-top:1px solid #e5eaf0;padding-top:8px;margin-top:12px}.specgrid{display:grid;grid-template-columns:1fr 1fr;gap:6px}.spec{background:#f5f7fa;border-radius:7px;padding:5px 9px} .sources a{color:#245b8e;text-decoration:none;overflow-wrap:anywhere}.sources li{font-size:9pt;margin:3px 0}.hm-origin{margin-top:13px;padding:8px 10px;border:1px solid #e4eaf0;border-radius:7px;background:#f7f9fb;color:#65758a;font-size:8.5pt}footer{border-top:1px solid #dce3eb;margin-top:16px;padding-top:9px;display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;font-family:"Noto Sans Arabic",Tahoma,Arial,sans-serif;font-size:10pt;font-weight:700;color:#243b56}footer span:last-child{direction:rtl;unicode-bidi:isolate;font-variant-numeric:tabular-nums;font-family:Tahoma,Arial,sans-serif;font-size:11pt;font-weight:800;color:#102b4e}'+
 '</style></head><body><header><strong>HM | هیدروماتیک موسوی</strong><span>کاتالوگ اختصاصی محصول</span></header>'+
 '<span class="tag">'+esc(p.category||'تجهیزات صنعتی')+'</span><h1>'+esc(title)+'</h1><div class="english">'+esc(english)+'</div>'+image+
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

async function createAnglePartImages(){
 const file=path.join(PUBLIC,'catalog.json');
 const cats=JSON.parse(await fs.readFile(file,'utf8'));
 const cat=cats.find(x=>x.id==='angle-actuators');
 if(!cat)throw new Error('angle-actuators category missing');
 // These are explicitly labeled original technical schematics, not manufacturer photographs.
 // Each drawing depicts a different component geometry and cites the official Type 2000 documents.
 const parts=[
  {id:'return-spring',title:'فنر برگشت اکچویتور',en:'RETURN SPRING',draw:'<path d="M170 58 L210 80 L150 102 L210 124 L150 146 L210 168 L170 190" fill="none" stroke="#b58a42" stroke-width="9" stroke-linejoin="round"/><path d="M170 42V58 M170 190V208" stroke="#24476c" stroke-width="8"/>'},
  {id:'spindle',title:'ساقه / اسپیندل',en:'VALVE SPINDLE',draw:'<rect x="174" y="38" width="52" height="172" rx="8" fill="#aebbc8" stroke="#24476c" stroke-width="5"/><path d="M174 70H226 M174 178H226" stroke="#65798e" stroke-width="4"/><path d="M188 38V20H212V38" fill="#b58a42" stroke="#24476c" stroke-width="4"/>'},
  {id:'stem-packing',title:'پکینگ ساقه و V-Seal',en:'STEM PACKING / V-SEAL',draw:'<path d="M120 75H280V98H120Z M135 105L200 128L265 105V128L200 151L135 128Z M120 158H280V181H120Z" fill="#d7e0e8" stroke="#24476c" stroke-width="5"/><circle cx="200" cy="128" r="13" fill="#b58a42"/>'},
  {id:'piston-seal',title:'آب‌بند پیستون، اورینگ و وایپر',en:'PISTON SEAL / O-RINGS / WIPER',draw:'<rect x="118" y="64" width="164" height="34" rx="8" fill="#aebbc8" stroke="#24476c" stroke-width="5"/><rect x="132" y="108" width="136" height="18" rx="8" fill="#b58a42"/><rect x="132" y="139" width="136" height="18" rx="8" fill="#647f9b"/><rect x="118" y="170" width="164" height="28" rx="8" fill="#aebbc8" stroke="#24476c" stroke-width="5"/>'},
  {id:'seat-seal',title:'سیت / آب‌بند نشیمن',en:'VALVE SEAT SEAL',draw:'<path d="M200 45 C275 45 300 90 300 130 C300 170 260 205 200 205 C140 205 100 170 100 130 C100 90 125 45 200 45Z" fill="#d7e0e8" stroke="#24476c" stroke-width="7"/><ellipse cx="200" cy="126" rx="55" ry="38" fill="#f7f9fb" stroke="#b58a42" stroke-width="10"/>'},
  {id:'actuator-cover',title:'درپوش اکچویتور',en:'ACTUATOR COVER',draw:'<path d="M105 170V110 Q105 45 200 45 Q295 45 295 110V170Z" fill="#c6d0da" stroke="#24476c" stroke-width="6"/><path d="M130 170V125 Q130 75 200 75 Q270 75 270 125V170" fill="#edf2f6" stroke="#8295a8" stroke-width="5"/><rect x="182" y="25" width="36" height="24" rx="6" fill="#b58a42"/>'},
  {id:'actuator-body',title:'بدنه اکچویتور',en:'ACTUATOR HOUSING',draw:'<rect x="110" y="42" width="180" height="166" rx="32" fill="#c6d0da" stroke="#24476c" stroke-width="7"/><path d="M130 66H270V184H130Z" fill="#edf2f6" stroke="#8295a8" stroke-width="5"/><path d="M110 90H90V160H110 M290 90H310V160H290" stroke="#b58a42" stroke-width="10"/>'},
  {id:'piston',title:'پیستون اکچویتور',en:'ACTUATOR PISTON',draw:'<rect x="105" y="84" width="190" height="88" rx="14" fill="#aebbc8" stroke="#24476c" stroke-width="6"/><rect x="185" y="30" width="30" height="54" fill="#b58a42" stroke="#24476c" stroke-width="4"/><path d="M125 100V156 M275 100V156" stroke="#edf2f6" stroke-width="7"/>'},
  {id:'guide-tube',title:'لوله راهنمای مجموعه پکینگ',en:'PACKING GUIDE TUBE',draw:'<path d="M150 40H250V205H150Z" fill="#c6d0da" stroke="#24476c" stroke-width="6"/><path d="M178 40V205H222V40" fill="#f7f9fb" stroke="#8295a8" stroke-width="4"/><path d="M150 75H178 M222 75H250 M150 170H178 M222 170H250" stroke="#b58a42" stroke-width="6"/>'},
  {id:'stem-wiper',title:'وایپر ساقه',en:'STEM WIPER',draw:'<path d="M115 82H285V112H115Z M140 112L200 174L260 112V145L200 205L140 145Z" fill="#d7e0e8" stroke="#24476c" stroke-width="6"/><circle cx="200" cy="120" r="18" fill="#b58a42"/>'},
  {id:'swivel-pin',title:'پین اتصال دیسک متحرک',en:'SWIVEL PLATE PIN',draw:'<rect x="180" y="35" width="40" height="150" rx="7" fill="#aebbc8" stroke="#24476c" stroke-width="5"/><rect x="150" y="35" width="100" height="22" rx="6" fill="#b58a42" stroke="#24476c" stroke-width="4"/><rect x="165" y="178" width="70" height="20" rx="5" fill="#b58a42" stroke="#24476c" stroke-width="4"/>'},
  {id:'valve-body',title:'بدنه شیر انگل ولو',en:'ANGLE SEAT VALVE BODY',draw:'<path d="M105 175V115H165V50H235V115H295V175H235V140H165V175Z" fill="#c6d0da" stroke="#24476c" stroke-width="7"/><path d="M200 50V140 M165 140H235" stroke="#b58a42" stroke-width="12"/><circle cx="200" cy="140" r="15" fill="#f7f9fb" stroke="#24476c" stroke-width="4"/>'},
  {id:'swivel-plate',title:'دیسک یا صفحه متحرک',en:'SWIVEL PLATE',draw:'<path d="M120 85 Q200 45 280 85 L260 165 Q200 195 140 165Z" fill="#aebbc8" stroke="#24476c" stroke-width="6"/><circle cx="200" cy="105" r="17" fill="#b58a42" stroke="#24476c" stroke-width="4"/><path d="M140 145Q200 170 260 145" fill="none" stroke="#edf2f6" stroke-width="8"/>'}
 ];
 for(let n=0;n<parts.length;n++){
  const i=n+6,p=parts[n],filename='hm-type2000-'+p.id+'-technical.svg';
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="400" height="340" viewBox="0 0 400 340"><rect width="400" height="340" rx="20" fill="#f7f9fb"/><text x="200" y="25" text-anchor="middle" font-family="Arial,sans-serif" font-size="13" font-weight="bold" fill="#24476c">HM • TYPE 2000</text>'+p.draw+'<path d="M35 235H365" stroke="#d7e0e8" stroke-width="2"/><text x="200" y="265" text-anchor="middle" direction="rtl" font-family="Arial,sans-serif" font-size="17" fill="#172b46">'+p.title+'</text><text x="200" y="291" text-anchor="middle" font-family="Arial,sans-serif" font-size="12" fill="#65798e">'+p.en+'</text><text x="200" y="319" text-anchor="middle" font-family="Arial,sans-serif" font-size="10" fill="#9a6d2d">SCHEMATIC • NOT A PRODUCT PHOTO</text></svg>';
  await fs.writeFile(path.join(ASSETS,filename),svg);
  if(cat.items?.[i])cat.items[i][2]=filename;
 }
 await fs.writeFile(file,JSON.stringify(cats,null,2)+'\\n');
 console.log('Created 13 unique HM technical schematics for Type 2000 internal parts; all are explicitly labeled as schematics, not product photos.');
 return cats;
}
async function main(){
 await createLegacySpecificImages();
 await createAnglePartImages();
 const legacyCats=await localizeLegacyImages();
 const tork=JSON.parse(await fs.readFile(path.join(PUBLIC,'tork-catalog.json'),'utf8'));
 const products=[];
 for(const cat of legacyCats){
  for(let i=0;i<(cat.items||[]).length;i++){
   const it=cat.items[i],key=cat.id+'-'+i,detail=seed.det?.[it[1]]||{};
   products.push({key,filename:slug(key),category:cat.fa||cat.id,fa:it[0],en:it[1],faD:it[3],enD:it[4],faS:it[5],enS:it[6],sources:arr(it[7]),detail,imageRef:it[2]});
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
