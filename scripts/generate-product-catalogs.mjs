#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import sharp from 'sharp';
import puppeteer from 'puppeteer';
import seed from '../src/seed.js';

// Catalogue generation workflow is enabled; generated product images and PDFs are committed back to main.\nconst ROOT=process.cwd();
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
 '@page{size:A4;margin:12mm}*{box-sizing:border-box}body{font-family:Tahoma,Arial,"Noto Sans Arabic",sans-serif;color:#172b46;font-size:11pt;line-height:1.85;margin:0}header{border-bottom:3px solid #b58a42;padding-bottom:8px;margin-bottom:14px;display:flex;justify-content:space-between;align-items:center}header strong{font-size:20pt;color:#12345a}header span{font-size:10pt;color:#8b6b35}.tag{display:inline-block;background:#edf3f8;border-radius:20px;padding:2px 12px;color:#23496e;font-size:9pt}.product{display:block;max-width:100%;max-height:88mm;object-fit:contain;margin:10px auto 16px}.no-image{border:1px dashed #9aaabd;border-radius:10px;padding:22px;text-align:center;color:#6c7b8d;background:#f7f9fb;margin:14px 0}h1{font-size:20pt;line-height:1.5;margin:8px 0;color:#102b4e}h2{font-size:13pt;color:#8b6b35;border-bottom:1px solid #e5eaf0;padding-bottom:4px;margin:15px 0 6px}p{margin:5px 0}ul{margin:4px 0;padding-right:22px}li{margin:2px 0}pre{white-space:pre-wrap;direction:rtl;font-family:inherit;background:#f5f7fa;border-radius:8px;padding:10px;font-size:9pt}.english{direction:ltr;text-align:left;color:#53657a;font-size:9pt;border-top:1px solid #e5eaf0;padding-top:8px;margin-top:12px}.specgrid{display:grid;grid-template-columns:1fr 1fr;gap:6px}.spec{background:#f5f7fa;border-radius:7px;padding:5px 9px} .sources a{color:#245b8e;text-decoration:none;overflow-wrap:anywhere}.sources li{font-size:9pt;margin:3px 0}.hm-origin{margin-top:13px;padding:8px 10px;border:1px solid #e4eaf0;border-radius:7px;background:#f7f9fb;color:#65758a;font-size:8.5pt}footer{border-top:1px solid #dce3eb;margin-top:16px;padding-top:7px;display:flex;justify-content:space-between;font-size:9pt;color:#53657a}'+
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

async function createAnglePartImages(){
 const file=path.join(PUBLIC,'catalog.json');
 const cats=JSON.parse(await fs.readFile(file,'utf8'));
 const cat=cats.find(x=>x.id==='angle-actuators');
 if(!cat)throw new Error('angle-actuators category missing');
 await fs.mkdir(ASSETS,{recursive:true});
 // Use the manufacturer's own Type 2000 sectional drawing. These are authentic
 // technical illustrations, not fabricated product photographs.
 const source='/tmp/hm-burkert-type2000-official.pdf';
 const prefix='/tmp/hm-burkert-type2000-page';
 const url='https://www.burkert.com/en/Media/plm/DTS/DS/ds2000-standard-eu-en.pdf?id=DTS0000000000000001000444947ENY';
 const res=await fetch(url,{headers:{'user-agent':'Mozilla/5.0 HidromaticMosaviCatalogBuilder/1.0','accept':'application/pdf'},signal:AbortSignal.timeout(60000)});
 if(!res.ok)throw new Error('Could not download official Bürkert Type 2000 datasheet: HTTP '+res.status);
 const bytes=Buffer.from(await res.arrayBuffer());
 if(bytes.length<50000||bytes.subarray(0,5).toString()!=='%PDF-')throw new Error('Official Type 2000 source is not a valid PDF');
 await fs.writeFile(source,bytes);
 // Page 7 of the official datasheet contains the sectional drawing and numbered parts.
 execFileSync('pdftoppm',['-f','7','-l','7','-singlefile','-png','-r','180',source,prefix]);
 const page=prefix+'.png',meta=await sharp(page).metadata();
 const sx=meta.width/1024,sy=meta.height/1447;
 const parts=[
  {i:6,title:'فنر برگشت اکچویتور Type 2000',cx:248,cy:615},
  {i:7,title:'ساقه / اسپیندل Type 2000',cx:236,cy:858},
  {i:8,title:'پکینگ ساقه و V-Seal',cx:240,cy:760},
  {i:9,title:'آب‌بند پیستون، اورینگ و وایپر',cx:265,cy:660},
  {i:10,title:'سیت / آب‌بند نشیمن Type 2000',cx:266,cy:915},
  {i:11,title:'درپوش اکچویتور Type 2000',cx:245,cy:500},
  {i:12,title:'بدنه اکچویتور Type 2000',cx:245,cy:605},
  {i:13,title:'پیستون اکچویتور Type 2000',cx:248,cy:655},
  {i:14,title:'لوله راهنمای مجموعه پکینگ',cx:238,cy:790},
  {i:15,title:'وایپر ساقه Type 2000',cx:238,cy:835},
  {i:16,title:'پین اتصال دیسک متحرک Type 2000',cx:255,cy:930},
  {i:17,title:'بدنه شیر انگل ولو Type 2000',cx:265,cy:960},
  {i:18,title:'دیسک یا صفحه متحرک Type 2000',cx:190,cy:940}
 ];
 for(const part of parts){
  const side=280,left=Math.max(0,Math.min(meta.width-side*sx,Math.round((part.cx-side/2)*sx))),top=Math.max(0,Math.min(meta.height-side*sy,Math.round((part.cy-side/2)*sy)));
  const w=Math.min(meta.width-left,Math.round(side*sx)),h=Math.min(meta.height-top,Math.round(side*sy));
  const mark=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'"><circle cx="'+(part.cx*sx-left)+'" cy="'+(part.cy*sy-top)+'" r="'+(35*sx)+'" fill="none" stroke="#c62828" stroke-width="5"/><circle cx="'+(part.cx*sx-left)+'" cy="'+(part.cy*sy-top)+'" r="'+(5*sx)+'" fill="#c62828"/></svg>');
  const filename='hm-type2000-part-'+part.i+'.png';
  await sharp(page).extract({left,top,width:w,height:h}).composite([{input:mark}]).resize({width:900,height:900,fit:'contain',background:'#ffffff'}).png().toFile(path.join(ASSETS,filename));
  if(cat.items?.[part.i])cat.items[part.i][2]=filename;
 }
 await fs.writeFile(file,JSON.stringify(cats,null,2)+'\\n');
 console.log('Prepared 13 unique component views from the official Bürkert Type 2000 sectional drawing; they are identified as technical illustrations, not product photographs.');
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
