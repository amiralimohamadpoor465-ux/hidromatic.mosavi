
import SEED from './seed.js';

const J=(o,s=200,h={})=>new Response(JSON.stringify(o),{status:s,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store',...h}});
const enc=new TextEncoder(),b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const eq=(a,b)=>{a=String(a);b=String(b);let d=a.length^b.length;for(let i=0;i<Math.max(a.length,b.length);i++)d|=(a.charCodeAt(i)||0)^(b.charCodeAt(i)||0);return d===0};
async function hmac(k,m){const key=await crypto.subtle.importKey('raw',enc.encode(k),{name:'HMAC',hash:'SHA-256'},false,['sign']);return b64(await crypto.subtle.sign('HMAC',key,enc.encode(m)))}
async function pbk(p,salt){const key=await crypto.subtle.importKey('raw',enc.encode(p),'PBKDF2',false,['deriveBits']);return b64(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:enc.encode(salt),iterations:100000},key,256))}
const cookie=(r,n)=>((r.headers.get('cookie')||'').split(/;\s*/).find(x=>x.startsWith(n+'='))||'').slice(n.length+1);
async function authed(r,env){if(!env.SESSION_SECRET)return false;const c=cookie(r,'hm_s');const [exp,u,sig]=c.split('.');if(!sig||+exp<Date.now())return false;return eq(sig,await hmac(env.SESSION_SECRET,exp+'|'+u))}
async function creds(env){const a=await env.SITE_KV.get('auth',{type:'json'});return a||(env.ADMIN_USER&&env.ADMIN_PASS?{u:env.ADMIN_USER,plain:env.ADMIN_PASS}:null)}
async function getSite(env){
 const saved=(await env.SITE_KV.get('site',{type:'json'}))||SEED;
 let catalog={},legacy=[];
 try{const r=await env.ASSETS.fetch(new Request('https://assets/tork-catalog.json'));if(r.ok)catalog=await r.json()}catch(e){}
 try{
  const r=await env.ASSETS.fetch(new Request('https://assets/catalog.json'));
  if(r.ok){
   const source=await r.json();
   const pneumaticSource=source.filter(c=>c.id!=='hydraulic');
   legacy=pneumaticSource.map(c=>({
    id:c.id,fa:c.fa,en:c.en,faDesc:c.faDesc,enDesc:c.enDesc,
    img:'assets/products/'+(c.cover||'hydraulic.jpg'),
    group:'تجهیزات پنوماتیک',groupEn:'Pneumatic Equipment'
   }));
   const hydraulicSource=source.find(c=>c.id==='hydraulic');
   const hydraulicAccessories={id:'hydraulic-accessories',fa:'اتصالات و لوازم هیدرولیک',en:'Hydraulic Fittings & Accessories',faDesc:'کوپلینگ‌ها و متعلقات مدار هیدرولیک',enDesc:'Hydraulic couplings and circuit accessories',img:'assets/products/hydraulic.jpg',group:'تجهیزات هیدرولیک',groupEn:'Hydraulic Equipment',section:'اتصالات و لوازم هیدرولیک'};
   const hydraulicValves={id:'hydraulic-valves',fa:'شیرها و کنترل جریان',en:'Hydraulic Valves & Flow Control',faDesc:'شیرهای یک‌طرفه و کنترل دبی هیدرولیک',enDesc:'Hydraulic check and flow-control valves',img:'assets/products/hydraulic.jpg',group:'تجهیزات هیدرولیک',groupEn:'Hydraulic Equipment',section:'شیرها و کنترل جریان'};
   const hydraulicRows=(hydraulicSource?.items||[]);
   if(hydraulicRows.length){legacy.push(hydraulicAccessories,hydraulicValves);}
   const seen={};
   const products=pneumaticSource.flatMap(c=>(c.items||[]).map(it=>{
    const base=String(it[1]||it[0]||'Pneumatic product').trim();
    seen[base]=(seen[base]||0)+1;
    return {key:seen[base]===1?base:c.id+'-'+base,cat:c.id,fa:it[0],en:it[1],img:'assets/products/'+it[2],faD:it[3],enD:it[4],faS:it[5],enS:it[6],status:'',price:'',salePrice:''};
   }));
   hydraulicRows.forEach((it,i)=>{
    const isValve=/سوپاپ|فلوکنترل|شیر فلو/i.test(String(it[0]||''));
    const cat=isValve?'hydraulic-valves':'hydraulic-accessories';
    products.push({key:'legacy-hydraulic-'+i,cat,fa:it[0],en:it[1],img:'assets/products/'+it[2],faD:it[3],enD:it[4],faS:it[5],enS:it[6],status:'',price:'',salePrice:''});
   });
   // The original seed also contains a separately documented rotary pneumatic actuator.
   legacy.products=products;
  }
 }catch(e){}
 const by=(...args)=>{const k=args.pop();return [...new Map(args.flatMap(a=>a||[]).map(x=>[x[k],x])).values()]};
 const mergedCx=by(catalog.cx,legacy,saved.cx,'id');
 const hydraulicIds=new Set([...(catalog.cx||[]).map(x=>x.id),...legacy.filter(x=>x.group==='تجهیزات هیدرولیک').map(x=>x.id)]);
 const pneumaticIds=new Set(legacy.filter(x=>x.group==='تجهیزات پنوماتیک').map(x=>x.id));
 // Restore every source catalogue category, regardless of an old admin hidden flag.
 const cx=mergedCx.map(x=>{
  if(hydraulicIds.has(x.id))return {...x,hidden:false,section:x.section||x.group||'اتصالات و لوازم هیدرولیک',group:'تجهیزات هیدرولیک',groupEn:'Hydraulic Equipment'};
  if(pneumaticIds.has(x.id))return {...x,hidden:false,group:'تجهیزات پنوماتیک',groupEn:'Pneumatic Equipment'};
  return x;
 });
 const baseProducts=[...(catalog.ex||[]),...(legacy.products||[]),...(SEED.ex||[])];
 const ex=by(catalog.ex,legacy.products||[],SEED.ex||[],saved.ex,'key').map(x=>{
  const base=baseProducts.find(y=>y.key===x.key);
  return base?{...x,cat:base.cat,hidden:false}:x;
 });
 return {...saved,settings:{...(catalog.settings||{}),...(saved.settings||{}),phone:'09153176755',whatsapp:'989153176755'},cx,ex,det:{...(catalog.det||{}),...(SEED.det||{}),...(saved.det||{})},catalogs:by(catalog.catalogs,saved.catalogs,'url')};
}
const str=(v,n)=>typeof v==='string'?v.slice(0,n):'';
const arr=(v,n,m)=>Array.isArray(v)?v.slice(0,m).map(x=>str(x,n)):[];
const ST=new Set(['','instock','sale']);
const pdfp=v=>{v=str(v,60);return /^pdf\/[A-Za-z0-9_-]{6,40}$/.test(v)?v:''};
const cid=v=>{v=str(v,30);return /^[a-z0-9_-]{2,30}$/.test(v)?v:''};
const img=v=>{
 v=str(v,200);
 return /^(img\/[A-Za-z0-9_-]{6,40}|assets\/products\/[A-Za-z0-9._-]+)$/.test(v)?v:'';
};
const sourceUrl=v=>{v=str(v,500);try{const u=new URL(v);return u.protocol==='https:'&&u.hostname==='torkhydraulics.com'&&u.pathname.startsWith('/fa/product/')?v:''}catch(e){return ''}};
const sourcePdfs=v=>Array.isArray(v)?v.slice(0,20).map(x=>{x=str(x,500);try{const u=new URL(x);return u.protocol==='https:'&&u.hostname==='torkhydraulics.com'&&/\.pdf$/i.test(u.pathname)?x:''}catch(e){return ''}}).filter(Boolean):[];

function clean(s){
 const o={v:1,settings:{phone:str(s?.settings?.phone,30),whatsapp:str(s?.settings?.whatsapp,30)},banners:[],ov:{},det:{},ex:[],cx:[],co:{},catalogs:Array.isArray(s?.catalogs)?s.catalogs.slice(0,20).map(x=>({title:str(x.title,120),url:sourcePdfs([x.url])[0]||''})).filter(x=>x.url):[]};

 for(let i=0;i<4;i++){
  const b=s?.banners?.[i]||{};
  o.banners.push({
   img:img(b.img),
   faT:str(b.faT,120),
   enT:str(b.enT,120),
   faD:str(b.faD,240),
   enD:str(b.enD,240),
   faB:str(b.faB,40),
   enB:str(b.enB,40),
   link:/^(#[\w-]*|https?:\/\/[^\s"'<>]+)$/.test(b.link||'')?b.link:''
  });
 }

 const item=x=>({
  status:ST.has(x?.status)?x.status:'',
  price:str(x?.price,40),
  salePrice:str(x?.salePrice,40),
  img:img(x?.img),
  pdf:pdfp(x?.pdf),
  catalogPdf:pdfp(x?.catalogPdf),
  sortOrder:Number.isFinite(Number(x?.sortOrder))?Math.max(0,Math.min(999999,Math.floor(Number(x.sortOrder)))):undefined,
  hidden:!!x?.hidden,
  fa:str(x?.fa,120),
  en:str(x?.en,120),
  faD:str(x?.faD,1500),
  enD:str(x?.enD,1500),
  faS:str(x?.faS,1500),
  enS:str(x?.enS,1500),
  sourceUrl:sourceUrl(x?.sourceUrl),
  sourcePdfs:sourcePdfs(x?.sourcePdfs)
 });

 // حداکثر ۱۲۰۰ محصول
 for(const [k,v] of Object.entries(s?.ov||{}).slice(0,1200))
  o.ov[str(k,120)]=item(v);

 // حداکثر ۱۲۰۰ مجموعه جزئیات محصول
 for(const [k,v] of Object.entries(s?.det||{}).slice(0,1200))
  o.det[str(k,120)]={
   intro:str(v.intro,3000),
   fn:arr(v.fn,600,30),
   comp:arr(v.comp,300,30),
   inst:str(v.inst,2000),
   sp:arr(v.sp,300,40),
   q:str(v.q,2000),
   nt:str(v.nt,1000),
   tb:str(v.tb,8000),
   sourceUrl:sourceUrl(v.sourceUrl),
   sourcePdfs:sourcePdfs(v.sourcePdfs)
  };

 // حداکثر ۱۰۰۰ محصول جدید
 for(const v of (s?.ex||[]).slice(0,1000))
  o.ex.push({
   key:str(v.key,120)||('x'+Math.random().toString(36).slice(2,10)),
   cat:str(v.cat,30),
   ...item(v)
  });

 const ct=x=>({
  fa:str(x?.fa,80),
  en:str(x?.en,80),
  faDesc:str(x?.faDesc,300),
  enDesc:str(x?.enDesc,300),
  img:img(x?.img),
  hidden:!!x?.hidden,
  group:str(x?.group,80),
  groupEn:str(x?.groupEn,80),
  section:str(x?.section,80),
  sortOrder:Number.isFinite(Number(x?.sortOrder))?Math.max(0,Math.min(9999,Math.floor(Number(x.sortOrder)))):undefined
 });

 // حداکثر ۱۰۰ دسته جدید
 for(const v of (s?.cx||[]).slice(0,100)){
  const id=cid(v?.id);
  if(id)o.cx.push({id,...ct(v)});
 }

 // حداکثر ۱۰۰ تنظیم دسته‌بندی
 for(const [k,v] of Object.entries(s?.co||{}).slice(0,100)){
  const id=cid(k);
  if(id)o.co[id]=ct(v);
 }

 return o;
}

async function ip(r){return r.headers.get('cf-connecting-ip')||'x'}

export default {
 async fetch(r,env){
  const u=new URL(r.url),p=u.pathname;

  try{
   if(p.startsWith('/img/catalog/')&&r.method==='GET'){
    const key=decodeURIComponent(p.slice('/img/catalog/'.length));
    if(!/^imp-[a-z0-9-]{1,110}$/.test(key))return new Response('bad',{status:400});
    const cr=await env.ASSETS.fetch(new Request('https://assets/tork-catalog.json'));
    if(!cr.ok)return new Response('not found',{status:404});
    const c=await cr.json(),item=(c.ex||[]).find(x=>x.key===key),src=item&&item.img;
    if(!src)return new Response('not found',{status:404});
    let u;try{u=new URL(src)}catch(e){return new Response('bad image',{status:400})}
    if(u.protocol!=='https:'||u.hostname!=='torkhydraulics.com'||!u.pathname.startsWith('/wp-content/uploads/'))return new Response('bad image',{status:400});
    const upstream=await fetch(u.toString(),{headers:{'accept':'image/avif,image/webp,image/*'}});
    if(!upstream.ok)return new Response('image unavailable',{status:upstream.status});
    const type=upstream.headers.get('content-type')||'image/jpeg';
    if(!type.startsWith('image/'))return new Response('bad image type',{status:415});
    return new Response(upstream.body,{headers:{'content-type':type,'cache-control':'public, max-age=86400, s-maxage=604800','x-content-type-options':'nosniff','access-control-allow-origin':'*'}});
   }

   if(p.startsWith('/img/')&&r.method==='GET'){
    const id=p.slice(5);
    if(!/^[A-Za-z0-9_-]{6,40}$/.test(id))return new Response('bad',{status:400});
    const {value,metadata}=await env.SITE_KV.getWithMetadata('img:'+id,{type:'arrayBuffer'});
    if(!value)return new Response('not found',{status:404});
    return new Response(value,{
     headers:{
      'content-type':metadata?.t||'image/jpeg',
      'cache-control':'public, max-age=31536000, immutable',
      'x-content-type-options':'nosniff'
     }
    });
   }

   if(p.startsWith('/pdf/')&&r.method==='GET'){
    const id=p.slice(5);
    if(!/^[A-Za-z0-9_-]{6,40}$/.test(id))return new Response('bad',{status:400});
    const v=await env.SITE_KV.get('pdf:'+id,{type:'arrayBuffer'});
    if(!v)return new Response('not found',{status:404});
    return new Response(v,{
     headers:{
      'content-type':'application/pdf',
      'content-disposition':'inline; filename="datasheet.pdf"',
      'cache-control':'public, max-age=31536000, immutable',
      'x-content-type-options':'nosniff'
     }
    });
   }

   if(p==='/api/site'&&r.method==='GET'){
    const s=await getSite(env);
    return J(s,200,{'cache-control':'public, max-age=20'});
   }

   if(p==='/api/login'&&r.method==='POST'){
    if(!env.SESSION_SECRET)return J({e:'SESSION_SECRET تنظیم نشده'},500);
    const k='fail:'+await ip(r),n=+(await env.SITE_KV.get(k)||0);
    if(n>=6)return J({e:'تلاش بیش از حد؛ ۱۵ دقیقه بعد دوباره امتحان کنید'},429);
    const b=await r.json().catch(()=>({})),c=await creds(env);
    let ok=false;
    if(c){
     const uo=eq(b.u||'',c.u);
     ok=c.plain!==undefined?(uo&&eq(b.p||'',c.plain)):(uo&&eq(await pbk(b.p||'',c.salt),c.h));
    }
    if(!ok){
     await env.SITE_KV.put(k,String(n+1),{expirationTtl:900});
     return J({e:'نام کاربری یا رمز اشتباه است'},401);
    }
    await env.SITE_KV.delete(k);
    const exp=Date.now()+8*3600e3,sig=await hmac(env.SESSION_SECRET,exp+'|'+c.u);
    return J({ok:1},200,{
     'set-cookie':`hm_s=${exp}.${encodeURIComponent(c.u)}.${sig}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=28800`
    });
   }

   if(p==='/api/logout'){
    return J({ok:1},200,{
     'set-cookie':'hm_s=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0'
    });
   }

   if(p.startsWith('/api/admin/')){
    if(!(await authed(r,env)))return J({e:'نیاز به ورود'},401);
    if(r.method!=='GET'&&r.headers.get('x-hm')!=='1')return J({e:'درخواست نامعتبر'},403);

    if(p==='/api/admin/pneumatic-reports'){
     const key='pneumatic:daily-reports';
     if(r.method==='GET'){
      const items=(await env.SITE_KV.get(key,{type:'json'}))||[];
      return J({items:Array.isArray(items)?items:[]});
     }
     if(r.method==='POST'){
      const b=await r.json().catch(()=>({}));
      const date=str(b.date,10),kind=str(b.kind,20),product=str(b.product,160),category=str(b.category,80),unit=str(b.unit,20),note=str(b.note,300);
      const allowedKinds=new Set(['production','sales','dispatch','returns']);
      const allowedUnits=new Set(['عدد','متر','کیلوگرم','لیتر','سفارش','مجموعه']);
      const d=new Date(date+'T00:00:00Z');
      if(!/^\\d{4}-\\d{2}-\\d{2}$/.test(date)||!Number.isFinite(d.getTime())||d.toISOString().slice(0,10)!==date)return J({e:'تاریخ معتبر نیست'},400);
      if(!allowedKinds.has(kind)||!product||!allowedUnits.has(unit))return J({e:'نوع عملیات، محصول یا واحد معتبر نیست'},400);
      const qty=Number(b.quantity);
      if(!Number.isFinite(qty)||qty<=0||qty>1000000000)return J({e:'مقدار باید عددی بزرگ‌تر از صفر باشد'},400);
      const items=(await env.SITE_KV.get(key,{type:'json'}))||[];
      const item={id:b64(crypto.getRandomValues(new Uint8Array(12))),date,kind,product,category,unit,quantity:qty,note,createdAt:new Date().toISOString()};
      items.push(item);
      if(items.length>5000)items.splice(0,items.length-5000);
      await env.SITE_KV.put(key,JSON.stringify(items));
      return J({ok:1,item});
     }
     if(r.method==='DELETE'){
      const id=str(u.searchParams.get('id'),40);
      if(!id)return J({e:'شناسه گزارش لازم است'},400);
      const items=(await env.SITE_KV.get(key,{type:'json'}))||[];
      const next=items.filter(x=>x.id!==id);
      if(next.length===items.length)return J({e:'گزارش پیدا نشد'},404);
      await env.SITE_KV.put(key,JSON.stringify(next));
      return J({ok:1});
     }
    }

    if(p==='/api/admin/me')return J({ok:1});

    if(p==='/api/admin/site'&&r.method==='PUT'){
     const t=await r.text();

     // محدودیت ورودی: ۲۰ مگابایت
     if(enc.encode(t).byteLength>20*1024*1024)
      return J({e:'حجم اطلاعات بیشتر از ۲۰ مگابایت است'},413);

     const s=clean(JSON.parse(t));
     const data=JSON.stringify(s);

     // کنترل حجم داده نهایی پیش از ذخیره در KV
     if(enc.encode(data).byteLength>20*1024*1024)
      return J({e:'حجم اطلاعات نهایی بیشتر از ۲۰ مگابایت است'},413);

     await env.SITE_KV.put('site',data);
     return J({ok:1});
    }

    if(p==='/api/admin/upload'&&r.method==='POST'){
     const ty=r.headers.get('content-type')||'';
     if(!/^image\/(jpeg|png|webp|gif)$/.test(ty))
      return J({e:'فقط تصویر JPG/PNG/WebP'},415);

     const buf=await r.arrayBuffer();
     if(buf.byteLength>5e6||!buf.byteLength)
      return J({e:'حداکثر ۵ مگابایت'},413);

     const id=b64(crypto.getRandomValues(new Uint8Array(12)));
     await env.SITE_KV.put('img:'+id,buf,{metadata:{t:ty}});
     return J({path:'img/'+id});
    }

    if(p==='/api/admin/pdf'&&r.method==='POST'){
     if(!/^application\/pdf/.test(r.headers.get('content-type')||''))
      return J({e:'فقط فایل PDF'},415);

     const buf=await r.arrayBuffer();
     if(!buf.byteLength||buf.byteLength>2.4e7)
      return J({e:'حداکثر ۲۴ مگابایت'},413);

     if(new TextDecoder().decode(new Uint8Array(buf,0,4))!=='%PDF')
      return J({e:'فایل PDF معتبر نیست'},415);

     const id=b64(crypto.getRandomValues(new Uint8Array(12)));
     await env.SITE_KV.put('pdf:'+id,buf);
     return J({path:'pdf/'+id});
    }

    if(p==='/api/admin/password'&&r.method==='POST'){
     const b=await r.json();
     if(!b.p||b.p.length<8||!b.u)
      return J({e:'رمز حداقل ۸ کاراکتر'},400);

     const salt=b64(crypto.getRandomValues(new Uint8Array(12)));
     await env.SITE_KV.put('auth',JSON.stringify({
      u:str(b.u,40),
      salt,
      h:await pbk(b.p,salt)
     }));
     return J({ok:1},200,{
      'set-cookie':'hm_s=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0'
     });
    }
   }

   return J({e:'not found'},404);
  }catch(e){
   return J({e:'خطای سرور'},500);
  }
 }
};
