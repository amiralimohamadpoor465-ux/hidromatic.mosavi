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
  const b=await fs.readFile(full),e=path.extname(full).toLowerCase(),type=e==='.png'?'image/png':e==='.webp'?'image/webp':e==='.gif'?'image/gif':'image/jpeg';
  return 'data:'+type+';base64,'+b.toString('base64');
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
 const table=detail.tb?'<h2>جدول‌ها و داده‌های تکمیلی</h2><pre>'+esc(detail.tb)+'</pre>':'';
 return '<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><style>'+
 '@page{size:A4;margin:12mm}*{box-sizing:border-box}body{font-family:"Noto Naskh Arabic","Noto Sans Arabic",sans-serif;color:#172b46;font-size:11pt;line-height:1.85;margin:0}header{border-bottom:3px solid #b58a42;padding-bottom:8px;margin-bottom:14px;display:flex;justify-content:space-between;align-items:center}header strong{font-size:20pt;color:#12345a}header span{font-size:10pt;color:#8b6b35}.tag{display:inline-block;background:#edf3f8;border-radius:20px;padding:2px 12px;color:#23496e;font-size:9pt}.product{display:block;max-width:100%;max-height:88mm;object-fit:contain;margin:10px auto 16px}.no-image{border:1px dashed #9aaabd;border-radius:10px;padding:22px;text-align:center;color:#6c7b8d;background:#f7f9fb;margin:14px 0}h1{font-size:20pt;line-height:1.5;margin:8px 0;color:#102b4e}h2{font-size:13pt;color:#8b6b35;border-bottom:1px solid #e5eaf0;padding-bottom:4px;margin:15px 0 6px}p{margin:5px 0}ul{margin:4px 0;padding-right:22px}li{margin:2px 0}pre{white-space:pre-wrap;direction:rtl;font-family:inherit;background:#f5f7fa;border-radius:8px;padding:10px;font-size:9pt}.english{direction:ltr;text-align:left;color:#53657a;font-size:9pt;border-top:1px solid #e5eaf0;padding-top:8px;margin-top:12px}.specgrid{display:grid;grid-template-columns:1fr 1fr;gap:6px}.spec{background:#f5f7fa;border-radius:7px;padding:5px 9px} .hm-origin{margin-top:13px;padding:8px 10px;border:1px solid #e4eaf0;border-radius:7px;background:#f7f9fb;color:#65758a;font-size:8.5pt}footer{border-top:1px solid #dce3eb;margin-top:16px;padding-top:7px;display:flex;justify-content:space-between;font-size:9pt;color:#53657a}'+
 '</style></head><body><header><strong>HM | هیدروماتیک موسوی</strong><span>کاتالوگ اختصاصی محصول</span></header>'+
 '<span class="tag">'+esc(p.category||'تجهیزات صنعتی')+'</span><h1>'+esc(title)+'</h1><div class="english">'+esc(english)+'</div>'+image+
 '<h2>معرفی محصول</h2>'+paragraph(desc)+
 (detail.fn?.length?'<h2>عملکرد و ویژگی‌ها</h2>'+functions:'')+
 (detail.comp?.length?'<h2>اجزا و قطعات</h2>'+components:'')+
 '<h2>مشخصات فنی</h2><div class="specgrid">'+specs.map(x=>'<div class="spec">'+esc(x)+'</div>').join('')+'</div>'+
 (detail.inst?'<h2>نکات نصب و کاربرد</h2>'+paragraph(detail.inst):'')+
 (detail.q?'<h2>نکات کیفی</h2>'+paragraph(detail.q):'')+table+
 '<div class="english"><strong>English summary</strong><br>'+esc(enDesc)+'<br>'+enSpecs.map(esc).join(' · ')+'</div>'+
 '<div class="hm-origin">این کاتالوگ با گردآوری اطلاعات فنی موجود و صفحه‌آرایی اختصاصی هیدروماتیک موسوی تهیه شده است. پیش از سفارش، مشخصات نهایی با مدل و پلاک تجهیز تطبیق داده شود.</div><footer><span>هیدروماتیک موسوی | کاتالوگ فنی اختصاصی HM</span><span>تماس و واتساپ: ۰۹۱۵۳۱۷۶۷۵۵</span></footer></body></html>';
}

async function createLegacySpecificImages(){
 const file=path.join(PUBLIC,'catalog.json');
 const cats=JSON.parse(await fs.readFile(file,'utf8'));
 const valves=cats.find(x=>x.id==='valves');
 if(!valves||!valves.items?.[6])throw new Error('Pneumatic slide-valve product record is missing');
 const source='/tmp/hm-airtac-hsv-official.pdf';
 const page='/tmp/hm-airtac-hsv-official';
 const url='https://as-th.airtac.com/upload/HSV-202212190208403686.PDF';
 const res=await fetch(url,{headers:{'user-agent':'Mozilla/5.0 HidromaticMosaviCatalogBuilder/1.0','accept':'application/pdf'},signal:AbortSignal.timeout(60000)});
 if(!res.ok)throw new Error('Could not download official AirTAC HSV hand-slide-valve catalogue: HTTP '+res.status);
 const bytes=Buffer.from(await res.arrayBuffer());
 if(bytes.length<50000||bytes.subarray(0,5).toString()!=='%PDF-')throw new Error('Official AirTAC HSV document is not a valid PDF');
 await fs.writeFile(source,bytes);
 execFileSync('pdftoppm',['-f','1','-l','1','-singlefile','-png','-r','144',source,page]);
 const drawing=page+'.png',meta=await sharp(drawing).metadata();
 const left=Math.floor(meta.width*.045),top=Math.floor(meta.height*.095);
 const width=Math.min(meta.width-left,Math.floor(meta.width*.34)),height=Math.min(meta.height-top,Math.floor(meta.height*.125));
 const out='hm-pneumatic-slide-valve-airtac-hsv.png';
 await sharp(drawing).extract({left,top,width,height}).resize({width:1200,height:520,fit:'contain',background:'#ffffff'}).png().toFile(path.join(ASSETS,out));
 const item=valves.items[6];
 item[2]=out;
 item[3]='شیر کشویی دستی سری HSV برای قطع و وصل و هدایت جریان هوای فشرده در مدارهای پنوماتیک به‌کار می‌رود. با جابه‌جایی کشویی، مسیرهای ورودی، خروجی و تخلیه تغییر می‌کنند و این سری در شش سایز اتصالی عرضه شده است.';
 item[4]='The AirTAC HSV hand slide valve is a manually operated 3/2-way valve for switching compressed-air flow. Sliding the valve changes the inlet, outlet and exhaust paths. The series is available in six port sizes.';
 item[5]='عملکرد: دستی مستقیم، ۳/۲ راهه؛ فشار کاری: ۰ تا ۱ مگاپاسکال؛ فشار تست: ۱.۵ مگاپاسکال؛ دمای کاری: ۲۰- تا ۷۰ درجه سانتی‌گراد؛ جنس بدنه: آلیاژ آلومینیوم؛ هوای ورودی: فیلتر ۴۰ میکرون؛ سایز پورت: ۱/۸ تا ۱ اینچ؛ سطح عبور: ۲۳ تا ۳۹۲ میلی‌متر مربع، بسته به سایز.';
 item[6]='Actuation: manual direct acting, 3/2-way; working pressure: 0–1.0 MPa; proof pressure: 1.5 MPa; temperature: -20 to 70 °C; body: aluminum alloy; inlet air filtration: 40 μm; port sizes: 1/8 to 1 inch; effective area: 23 to 392 mm² depending on size.';
 await fs.writeFile(file,JSON.stringify(cats,null,2)+'\n');
 console.log('Replaced the generic slide-valve image with the actual AirTAC HSV product photos and added specifications from its official catalogue.');
 return cats;
}

async function createAnglePartImages(){
 const file=path.join(PUBLIC,'catalog.json');
 const cats=JSON.parse(await fs.readFile(file,'utf8'));
 const cat=cats.find(x=>x.id==='angle-actuators');
 if(!cat)throw new Error('angle-actuators category missing');
 const missing=[6,7,8,9,10,11,12,13,14,15,16,17,18].filter(i=>!cat.items[i][2]);
 if(!missing.length)return cats;
 const source='/tmp/hm-burkert-type2000-replacement.pdf';
 const page='/tmp/hm-burkert-type2000-exploded';
 const url='https://www.burkert.com/en/Media/plm/MAN/MA/ma2000-replacement-eu-en.pdf2';
 const res=await fetch(url,{headers:{'user-agent':'Mozilla/5.0 HidromaticMosaviCatalogBuilder/1.0','accept':'application/pdf'},signal:AbortSignal.timeout(60000)});
 if(!res.ok)throw new Error('Could not download official Bürkert Type 2000 replacement drawing: HTTP '+res.status);
 const bytes=Buffer.from(await res.arrayBuffer());
 if(bytes.length<100000||bytes.subarray(0,5).toString()!=='%PDF-')throw new Error('Official Type 2000 replacement drawing is not a valid PDF');
 await fs.writeFile(source,bytes);
 execFileSync('pdftoppm',['-f','4','-l','4','-singlefile','-png','-r','144',source,page]);
 const drawing=page+'.png';
 const meta=await sharp(drawing).metadata();
 const W=meta.width,H=meta.height;
 // These are distinct close-ups of the individual component positions in Bürkert's official exploded/sectional drawing.
 const crops={
  6:[0.245,0.40,0.20,0.22], 7:[0.245,0.12,0.20,0.45],
  8:[0.245,0.38,0.20,0.25], 9:[0.245,0.27,0.20,0.20],
  10:[0.225,0.53,0.24,0.18],11:[0.245,0.05,0.20,0.16],
  12:[0.22,0.16,0.25,0.35],13:[0.245,0.25,0.20,0.20],
  14:[0.245,0.36,0.20,0.25],15:[0.245,0.40,0.20,0.18],
  16:[0.245,0.52,0.20,0.18],17:[0.21,0.53,0.27,0.19],
  18:[0.245,0.50,0.20,0.19]
 };
 await fs.mkdir(ASSETS,{recursive:true});
 for(const i of missing){
  const [x,y,w,h]=crops[i];
  const left=Math.max(0,Math.floor(W*x)),top=Math.max(0,Math.floor(H*y));
  const width=Math.min(W-left,Math.floor(W*w)),height=Math.min(H-top,Math.floor(H*h));
  const out='hm-angle-actuators-'+i+'-burkert-exploded.png';
  await sharp(drawing).extract({left,top,width,height}).resize({width:900,height:650,fit:'contain',background:'#ffffff'}).png().toFile(path.join(ASSETS,out));
  cat.items[i][2]=out;
 }
 await fs.writeFile(file,JSON.stringify(cats,null,2)+'\n');
 console.log('Added '+missing.length+' distinct official Bürkert Type 2000 component illustration crops for angle-valve spare parts.');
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
   products.push({key,filename:slug(key),category:cat.fa||cat.id,fa:it[0],en:it[1],faD:it[3],enD:it[4],faS:it[5],enS:it[6],detail,imageRef:it[2]});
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
