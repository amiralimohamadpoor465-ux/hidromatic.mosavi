#!/usr/bin/env node
/*
  استخراج محصولات / دسته‌ها / عکس‌ها / دیتاشیت‌ها از یک سایت ووکامرس
  و ساخت فایل JSON سازگار با پنل مدیریت هیدروماتیک موسوی (cx = دسته‌ها، ex = محصولات، det = دیتاشیت).
  نیازها: Node 18 به بالا. هیچ پکیجی نصب نمی‌خواهد.

  نمونه:
    node catalog-import.mjs --base https://SUPPLIER-SITE --out import-out
    node catalog-import.mjs --translate                      (ترجمه فارسی با ANTHROPIC_API_KEY)
    node catalog-import.mjs --site https://SITE --user U --pass P --publish   (آپلود PDFها و انتشار مستقیم)
*/
import fs from 'node:fs/promises';
import path from 'node:path';

const A = process.argv.slice(2);
const opt = (n, d) => { const i = A.indexOf('--' + n); return i < 0 ? d : (A[i + 1] && !A[i + 1].startsWith('--') ? A[i + 1] : true); };
const BASE = String(opt('base', '')).replace(/\/$/, '');
const OUT = String(opt('out', 'import-out'));
const NO_MEDIA = !!opt('no-media');
const SITE = opt('site') && String(opt('site')).replace(/\/$/, '');
const UA = { 'user-agent': 'Mozilla/5.0 (compatible; catalog-importer)', accept: '*/*' };
const log = (...a) => console.error(...a);
const BRAND_NAMES = String(opt('brand', 'tork,elite')).split(',').map(b => b.trim()).filter(Boolean);
const BRAND = new RegExp(BRAND_NAMES.length ? BRAND_NAMES.map(b => b.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '[\\s-]*')).join('|') + '(?:[\\s-]*hydraulics?)?(?:\\.com)?' : '(?!)', 'gi');
const scrub = s => String(s || '').replace(/(?:ترک|تورک)[\s‌-]*هیدرولیک/gi, '').replace(BRAND, '').replace(/\(\s*\)|\[\s*\]/g, '').replace(/[ \t]{2,}/g, ' ').replace(/\s+([,.;:])/g, '$1').replace(/^[\s\-–|:]+|[\s\-–|:]+$/g, '').trim();
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* ---------- شبکه ---------- */
async function get(url, { json = false, bin = false, headers = {} } = {}) {
  let err;
  for (let t = 0; t < 3; t++) {
    try {
      const r = await fetch(url, { headers: { ...UA, ...headers }, redirect: 'follow', signal: AbortSignal.timeout(60000) });
      if (!r.ok) { err = new Error(r.status + ' ' + url); if (r.status < 500) throw err; await sleep(1000 * (t + 1)); continue; }
      if (bin) return Buffer.from(await r.arrayBuffer());
      const txt = await r.text();
      if (json) return JSON.parse(txt);
      // صفحه‌ی «Redirecting...» با meta refresh یا JS
      const m = /http-equiv=["']refresh["'][^>]*url=([^"'>\s]+)/i.exec(txt) || /location(?:\.href)?\s*=\s*["']([^"']+)["']/i.exec(txt);
      if (m && /Redirecting/i.test(txt) && !url.includes('__r=1')) return get(new URL(m[1], url).href + (m[1].includes('?') ? '&' : '?') + '__r=1');
      return txt;
    } catch (e) { err = e; if (/^4\d\d/.test(e.message)) throw e; await sleep(800 * (t + 1)); }
  }
  throw err;
}
async function pool(items, n, fn) { const out = []; let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const k = i++; out[k] = await fn(items[k], k).catch(e => { log('  خطا:', e.message); return null; }); } })); return out; }

/* ---------- متن ---------- */
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', times: '×', deg: '°', plusmn: '±', micro: 'µ', hellip: '…' };
const dec = s => String(s || '').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&([a-z]+);/gi, (m, n) => ENT[n.toLowerCase()] ?? m);
const strip = h => dec(String(h || '').replace(/<(script|style)[\s\S]*?<\/\1>/gi, '').replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|div|h\d|li|tr|ul|ol|table)>/gi, '\n').replace(/<[^>]+>/g, '')).replace(/[ \t ]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{2,}/g, '\n').trim();
const cut = (s, n) => { s = String(s || ''); return s.length <= n ? s : s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…'; };
const slugify = s => decodeURIComponent(String(s || '')).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const lis = h => [...String(h || '').matchAll(/<li[^>]*>([\s\S]*?)<\/li>/gi)].map(m => strip(m[1])).filter(Boolean);
const rows = h => [...String(h || '').matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)].map(m => [...m[1].matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/gi)].map(c => strip(c[1]).replace(/\n/g, ' '))).filter(r => r.length >= 2 && r[0] && r[1]);
const pdfLinks = (h, base) => [...new Set([...String(h || '').matchAll(/href=["']([^"']+?\.pdf(?:\?[^"']*)?)["']/gi)].map(m => { try { return new URL(dec(m[1]), base).href } catch { return null } }).filter(Boolean))];

/* ---------- دریافت داده از سایت ---------- */
async function pages(p) {
  const all = [];
  for (let n = 1; n < 60; n++) {
    let r; try { r = await get(`${BASE}${p}${p.includes('?') ? '&' : '?'}per_page=100&page=${n}`, { json: true }); } catch (e) { if (n === 1) throw e; break; }
    if (!Array.isArray(r) || !r.length) break; all.push(...r); if (r.length < 100) break;
  }
  return all;
}
async function viaStoreApi() {
  const cs = await pages('/wp-json/wc/store/v1/products/categories');
  const ps = await pages('/wp-json/wc/store/v1/products');
  if (!ps.length) throw new Error('Store API empty');
  const cmap = Object.fromEntries(cs.map(c => [c.id, c]));
  return {
    cats: cs.map(c => ({ id: c.id, slug: c.slug, name: dec(c.name), desc: strip(c.description), parent: c.parent })),
    prods: ps.map(p => ({
      name: dec(p.name), slug: p.slug, link: p.permalink, sku: p.sku || '', short: p.short_description, desc: p.description,
      images: (p.images || []).map(i => i.src), cats: (p.categories || []).map(c => ({ ...c, parent: cmap[c.id]?.parent || 0 })),
      attrs: (p.attributes || []).map(a => [dec(a.name), (a.terms || []).map(t => dec(t.name)).join(', ')]).filter(a => a[1])
    }))
  };
}
async function viaWpRest() {
  const cs = await pages('/wp-json/wp/v2/product_cat');
  const ps = await pages('/wp-json/wp/v2/product?_embed=1');
  if (!ps.length) throw new Error('WP REST empty');
  const cmap = Object.fromEntries(cs.map(c => [c.id, c]));
  return {
    cats: cs.map(c => ({ id: c.id, slug: c.slug, name: dec(c.name), desc: strip(c.description), parent: c.parent })),
    prods: ps.map(p => ({
      name: strip(p.title?.rendered), slug: p.slug, link: p.link, sku: '', short: p.excerpt?.rendered || '', desc: p.content?.rendered || '',
      images: [p._embedded?.['wp:featuredmedia']?.[0]?.source_url].filter(Boolean),
      cats: (p.product_cat || []).map(id => ({ id, slug: cmap[id]?.slug, name: cmap[id]?.name, parent: cmap[id]?.parent || 0 })).filter(c => c.slug), attrs: []
    }))
  };
}
async function viaHtml() { // آخرین راه: سایت‌مپ + پارس HTML صفحه‌ها (تقریبی)
  const urls = new Set();
  for (const sm of ['/product-sitemap.xml', '/wp-sitemap-posts-product-1.xml', '/sitemap.xml']) {
    try { const x = await get(BASE + sm); for (const m of x.matchAll(/<loc>([^<]+)<\/loc>/g)) { if (/\/product\//.test(m[1])) urls.add(m[1]); else if (/sitemap/.test(m[1]) && /product/.test(m[1])) { const y = await get(m[1]); for (const k of y.matchAll(/<loc>([^<]+)<\/loc>/g)) urls.add(k[1]); } } if (urls.size) break; } catch { }
  }
  if (!urls.size) throw new Error('no sitemap');
  const cats = new Map();
  const prods = (await pool([...urls], 5, async u => {
    const h = await get(u);
    const name = strip(/<h1[^>]*product_title[^>]*>([\s\S]*?)<\/h1>/i.exec(h)?.[1] || /<meta property="og:title" content="([^"]+)"/i.exec(h)?.[1] || '').replace(/\s*[-–|]\s*Tork Hydraulics$/i, '');
    const posted = /class="posted_in"[^>]*>([\s\S]*?)<\/span>/i.exec(h)?.[1] || '';
    const cs = [...posted.matchAll(/<a[^>]*href="[^"]*product-category\/([^"\/]+)\/?"[^>]*>([\s\S]*?)<\/a>/gi)].map(m => { const c = { id: m[1], slug: m[1], name: strip(m[2]), parent: 0 }; cats.set(c.slug, c); return c; });
    const gal = [...h.matchAll(/data-large_image="([^"]+)"/gi)].map(m => m[1]);
    return {
      name, slug: slugify(u.split('/').filter(Boolean).pop()), link: u, sku: strip(/class="sku"[^>]*>([\s\S]*?)<\/span>/i.exec(h)?.[1] || ''),
      short: /woocommerce-product-details__short-description[^>]*>([\s\S]*?)<\/div>/i.exec(h)?.[1] || '', desc: /id="tab-description"[^>]*>([\s\S]*?)<\/div>\s*(?:<div class="woocommerce-Tabs-panel|<\/div>)/i.exec(h)?.[1] || '',
      images: gal, cats, attrs: rows(/id="tab-additional_information"[\s\S]*?<\/table>/i.exec(h)?.[0] || '')
    };
  })).filter(Boolean);
  return { cats: [...cats.values()], prods };
}
async function loadAll() {
  for (const [n, f] of [['WooCommerce Store API', viaStoreApi], ['WordPress REST', viaWpRest], ['HTML + sitemap', viaHtml]]) {
    try { log('تلاش:', n); const r = await f(); if (r.prods.length) { log(`  ${r.prods.length} محصول، ${r.cats.length} دسته`); return r; } } catch (e) { log('  ناموفق:', e.message); }
  }
  throw new Error(`از ${BASE} داده‌ای خوانده نشد. با --base آدرس واقعی سایت را بدهید (اگر ریدایرکت می‌شود، آدرس مقصد).`);
}
async function mediaPdfs() { try { return (await pages('/wp-json/wp/v2/media?mime_type=application/pdf')).map(m => ({ url: m.source_url, title: strip(m.title?.rendered) })); } catch { return []; } }

/* ---------- تبدیل به قالب سایت ---------- */
function build({ cats, prods }, media) {
  cats = cats.map(c => ({ ...c, name: scrub(c.name), desc: scrub(c.desc) }));
  prods = prods.map(p => ({ ...p, name: scrub(p.name), slug: scrub(p.slug) || p.slug.replace(BRAND, ''), short: scrub(p.short), desc: scrub(p.desc), sku: scrub(p.sku), attrs: p.attrs.map(a => [scrub(a[0]), scrub(a[1])]), cats: p.cats.map(c => ({ ...c, name: scrub(c.name) })) }));
  media = media.map(m => ({ ...m, title: scrub(m.title) }));
  const used = new Map(); // slug -> cat
  const idOf = new Map(), ids = new Set();
  const catId = c => {
    if (idOf.has(c.slug)) return idOf.get(c.slug);
    let id = ('imp-' + slugify(c.slug)).slice(0, 30).replace(/-+$/, ''), n = 1; while (ids.has(id)) id = id.slice(0, 27) + '-' + (++n);
    ids.add(id); idOf.set(c.slug, id); return id;
  };
  const items = [];
  const keyCounts = new Map();
  for (const p of prods) {
    const real = p.cats.filter(c => c.slug && c.slug !== 'uncategorized');
    const depth = c => { let d = 0, x = c; const m = Object.fromEntries(cats.map(k => [k.id, k])); while (x && x.parent && m[x.parent] && d < 5) { x = m[x.parent]; d++ } return d; };
    const cat = real.sort((a, b) => depth(b) - depth(a))[0] || { slug: 'other', name: 'Other', parent: 0 };
    used.set(cat.slug, cats.find(k => k.slug === cat.slug) || cat);
    const dtext = strip(p.desc), stext = strip(p.short);
    const spec = [...p.attrs, ...rows(p.desc), ...rows(p.short)].map(([a, b]) => `${a}: ${b}`);
    const feats = [...lis(p.short), ...lis(p.desc)].filter(x => x.length > 2);
    const pdfs = [...new Set([...pdfLinks(p.desc, p.link), ...pdfLinks(p.short, p.link)])];
    const slug = slugify(p.slug) || slugify(p.name) || 'product';
    const keyCount = (keyCounts.get(slug) || 0) + 1; keyCounts.set(slug, keyCount);
    const productKey = ('imp-' + slug + (keyCount > 1 ? '-' + keyCount : '')).slice(0, 120);
    const mp = media.filter(m => { const t = slugify(m.title + ' ' + m.url.split('/').pop()); return slug.length > 4 && t.includes(slug); }).map(m => m.url);
    items.push({
      key: productKey, cat: catId(cat), en: cut(p.name, 120), enD: 'Confirm the model code and technical specifications against the circuit and operating conditions.', enS: cut(spec.slice(0, 12).join('; ') || (p.sku ? 'SKU: ' + p.sku : ''), 1500),
      img: p.images[0] || '', sourceImage: p.images[0] || '', sourceImages: [...new Set(p.images || [])], pdfs: [...new Set([...pdfs, ...mp])], sourcePdfs: [...new Set([...pdfs, ...mp])], src: p.link,
      det: { intro: '', fn: [], comp: [], inst: '', sp: spec.slice(0, 40).map(x => cut(x, 300)), q: '', nt: '', tb: '' }
    });
  }
  const catList = [...new Map([...cats.filter(c => c.slug && c.slug !== 'uncategorized'), ...used.values()].map(c => [c.slug, c])).values()].filter(c => c.slug && c.slug !== 'uncategorized').map(c => ({ id: catId(c), en: cut(c.name, 80), enDesc: '', src: c.slug }));
  return { catList, items };
}

/* ---------- ترجمه فارسی (اختیاری) ---------- */
async function translate(obj) {
  const key = process.env.ANTHROPIC_API_KEY; if (!key) throw new Error('ANTHROPIC_API_KEY تنظیم نشده');
  const api = (process.env.ANTHROPIC_BASE_URL || 'https://api.anthropic.com') + '/v1/messages', model = process.env.TRANSLATE_MODEL || 'claude-sonnet-5-5';
  const jobs = [];
  obj.catList.forEach(c => jobs.push({ id: 'c:' + c.id, name: c.en, desc: c.enDesc }));
  obj.items.forEach(i => jobs.push({ id: 'p:' + i.key, name: i.en, desc: i.enD, spec: i.enS, fn: i.det.fn, sp: i.det.sp }));
  const batches = []; for (let i = 0; i < jobs.length; i += 8) batches.push(jobs.slice(i, i + 8));
  const res = {};
  await pool(batches, 3, async b => {
    for (let t = 0; t < 3; t++) {
      const r = await fetch(api, { method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' }, body: JSON.stringify({ model, max_tokens: 8000, messages: [{ role: 'user', content: 'Translate these hydraulic/industrial product records from English to Persian (Farsi). Keep part numbers, units, symbols and brand names in Latin. Use standard Persian technical terminology. Keep the same JSON structure, ids and array lengths. Return ONLY a JSON array.\n' + JSON.stringify(b) }] }) });
      if (!r.ok) { await sleep(2000 * (t + 1)); continue; }
      const txt = (await r.json()).content?.map(c => c.text || '').join('') || '';
      try { for (const x of JSON.parse(txt.slice(txt.indexOf('['), txt.lastIndexOf(']') + 1))) res[x.id] = x; return; } catch { }
    }
    log('  ترجمه‌ی یک دسته ناموفق بود؛ متن انگلیسی می‌ماند');
  });
  return res;
}

/* ---------- خروجی ---------- */
const empty = () => ({ v: 1, settings: { phone: '' }, banners: [{}, {}, {}, {}], ov: {}, det: {}, ex: [], cx: [], co: {} });
async function main() {
  await fs.mkdir(path.join(OUT, 'assets/products'), { recursive: true });
  const data = await loadAll();
  const media = await mediaPdfs(); log('PDF در کتابخانه‌ی رسانه:', media.length);
  const R = build(data, media);

  let loose = [];
  if (!NO_MEDIA) {
  // دانلود رسانه فقط در حالت صریح؛ حالت پیش‌فرض به فایل‌های دارای حق نشر دست نمی‌زند.
  // عکس‌ها
  const imageHashes = new Set();
  for (const it of R.items) {
    const candidates = it.sourceImages?.length ? it.sourceImages : (it.img ? [it.img] : []);
    let chosen = null, chosenBuffer = null;
    const tryCandidate = async url => {
      try {
        const buffer = await get(url, { bin: true });
        if (buffer.length < 1000) return false;
        const hash = (await import('node:crypto')).createHash('sha256').update(buffer).digest('hex');
        if (imageHashes.has(hash)) return false;
        chosen = url; chosenBuffer = buffer; imageHashes.add(hash); return true;
      } catch (e) { log('  دریافت تصویر ناموفق:', it.key, e.message); return false; }
    };
    for (const url of candidates) if (await tryCandidate(url)) break;
    // اگر تصویر Store API قبلاً برای محصول دیگری استفاده شده بود، گالری صفحه رسمی را هم بررسی کن.
    if (!chosen && it.src) {
      try {
        const html = await get(it.src);
        const gallery = [...html.matchAll(/(?:data-large_image|data-src|data-original|src)=[\""']([^\""']+\.(?:jpe?g|png|webp)(?:\?[^\""']*)?)[\""']/gi)]
          .map(m => { try { return new URL(dec(m[1]), it.src).href; } catch { return ''; } })
          .filter(u => u && /torkhydraulics\.com/i.test(new URL(u).hostname));
        for (const url of [...new Set(gallery)]) if (await tryCandidate(url)) break;
      } catch (e) { log('  دریافت گالری صفحه ناموفق:', it.key, e.message); }
    }
    if (!chosen) throw new Error('No unique official gallery image found for product ' + it.key + ' (' + it.src + ')');
    it.img = chosen;
    const ext = (new URL(chosen).pathname.match(/\.(jpe?g|png|webp|gif)$/i)?.[1] || 'jpg').toLowerCase();
    const name = (it.key + '.' + ext).replace(/[^A-Za-z0-9._-]/g, '-');
    await fs.writeFile(path.join(OUT, 'assets/products', name), chosenBuffer);
    it.imgPath = 'assets/products/' + name;
  }
  if (imageHashes.size !== R.items.length) throw new Error('Unique official images mismatch: ' + imageHashes.size + '/' + R.items.length);
  // PDF ها
  await fs.mkdir(path.join(OUT, 'pdfs'), { recursive: true });
  const seen = new Map();
  await pool(R.items, 4, async it => {
    for (const u of it.pdfs.slice(0, 1)) {
      if (!seen.has(u)) { const buf = await get(u, { bin: true }); const f = `${it.key}.pdf`.replace(/[^A-Za-z0-9._-]/g, '-'); await fs.writeFile(path.join(OUT, 'pdfs', f), buf); seen.set(u, f); }
      it.pdfFile = seen.get(u);
    }
  });
  const used = new Set(R.items.flatMap(i => i.pdfs)); loose = [...new Map(media.filter(m => !used.has(m.url)).map(m => [m.url, m])).values()];
  await fs.mkdir(path.join(OUT, 'catalogs'), { recursive: true });
  const catLines = [];
  await pool(loose, 4, async m => { const f = (slugify(scrub(m.title)) || slugify(m.url.split('/').pop())).slice(0, 80) + '.pdf'; await fs.writeFile(path.join(OUT, 'catalogs', f), await get(m.url, { bin: true })); catLines.push(`${f}\t${scrub(m.title)}`); });
  await fs.writeFile(path.join(OUT, 'catalogs/INDEX.tsv'), catLines.join('\n'));
  } else {
    log('حالت بدون دانلود رسانه فعال است؛ تصاویر و PDFها فقط به‌صورت پیوند منبع نگه داشته می‌شوند.');
  }

  // ترجمه
  let T = {};
  if (opt('translate')) { log('ترجمه‌ی فارسی...'); T = await translate(R); }

  // ساخت JSON
  let site = empty(), cookie = '';
  if (SITE) { // ورود به پنل برای ادغام و آپلود PDF
    const r = await fetch(SITE + '/api/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ u: opt('user'), p: opt('pass') }) });
    if (!r.ok) throw new Error('ورود به پنل ناموفق: ' + r.status);
    cookie = (r.headers.get('set-cookie') || '').split(';')[0];
    site = { ...empty(), ...(await get(SITE + '/api/site', { json: true })) };
  } else if (opt('merge')) site = { ...empty(), ...JSON.parse(await fs.readFile(String(opt('merge')), 'utf8')) };
  site.ex = (site.ex || []).filter(x => !String(x.key).startsWith('imp-')); site.cx = (site.cx || []).filter(x => !String(x.id).startsWith('imp-'));
  if (SITE) for (const it of R.items) if (it.pdfFile) {
    const r = await fetch(SITE + '/api/admin/pdf', { method: 'POST', headers: { 'content-type': 'application/pdf', 'x-hm': '1', cookie }, body: await fs.readFile(path.join(OUT, 'pdfs', it.pdfFile)) });
    if (r.ok) it.pdf = (await r.json()).path; else log('  آپلود PDF ناموفق:', it.key, r.status);
  }
  const categoryGroup = c => {
    const n = (c.en + ' ' + c.src).toLowerCase();
    if (/جک|سیلندر|پیستون|گلویی|قرقری|پولکی|piston|cylinder/.test(n)) return ['قطعات جک و سیلندر', 'Cylinder and Jack Parts'];
    if (/پمپ|مخزن|فیلتر|مبدل|یونیت|بلوک|pump|tank|filter|cooler|manifold/.test(n)) return ['پاور یونیت و مدیریت روغن', 'Power Units and Oil Management'];
    if (/شیر|ولو|بوبین|پرشر|گیج|valve|coil|pressure|gauge|lcv|hlsv|ltc|shuttle|relief/.test(n)) return ['شیرها و کنترل جریان', 'Valves and Flow Control'];
    return ['اتصالات و لوازم هیدرولیک', 'Hydraulic Fittings and Accessories'];
  };
  for (const c of R.catList) { const t = T['c:' + c.id] || {}, g = categoryGroup(c); site.cx.push({ id: c.id, fa: t.name || c.en, en: c.en, faDesc: '', enDesc: '', group: g[0], groupEn: g[1], img: '', hidden: false }); }
  const missing = [];
  for (const it of R.items) {
    const t = T['p:' + it.key] || {}; if (!t.name) missing.push(it.key);
    site.ex.push({ key: it.key, cat: it.cat, status: '', price: '', salePrice: '', img: NO_MEDIA ? (it.sourceImage || '') : (it.imgPath || ''), pdf: it.pdf || '', sourceUrl: it.src, sourcePdfs: it.sourcePdfs || [], hidden: false, fa: t.name || it.en, en: it.en, faD: t.desc || 'برای انتخاب دقیق، کد مدل و مشخصات فنی را با نقشه مدار و شرایط کاری تطبیق دهید.', enD: it.enD, faS: t.spec || it.enS, enS: it.enS });
    site.det[it.key] = { ...it.det, sourceUrl: it.src, sourcePdfs: it.sourcePdfs || [], fn: t.fn?.length === it.det.fn.length ? t.fn : it.det.fn, sp: t.sp?.length === it.det.sp.length ? t.sp : it.det.sp };
  }
  site.catalogs = media.filter(m => /\.pdf(?:$|[?#])/i.test(m.url || '')).map(m => ({ title: scrub(m.title), url: m.url }));
  await fs.writeFile(path.join(OUT, 'site-import.json'), JSON.stringify(site, null, 1));
  await fs.writeFile(path.join(OUT, 'REPORT.txt'), `محصولات: ${R.items.length}\nدسته‌ها: ${R.catList.length}\nعکس: ${R.items.filter(i => i.imgPath).length}\nPDF محصول: ${R.items.filter(i => i.pdfFile).length}\nکاتالوگ‌های جدا: ${loose.length}\nبدون ترجمه فارسی: ${opt('translate') ? missing.length : 'همه (ترجمه اجرا نشد)'}\n`);
  const left = (JSON.stringify(site).match(BRAND) || []).length; await fs.appendFile(path.join(OUT, 'REPORT.txt'), `باقی‌مانده‌ی نام برند در JSON: ${left}\n`);
  log('\n' + await fs.readFile(path.join(OUT, 'REPORT.txt'), 'utf8'));
  if (SITE && opt('publish')) {
    const r = await fetch(SITE + '/api/admin/site', { method: 'PUT', headers: { 'content-type': 'application/json', 'x-hm': '1', cookie }, body: JSON.stringify(site) });
    log(r.ok ? 'منتشر شد.' : 'انتشار ناموفق: ' + r.status + ' ' + await r.text());
  }
}
main().catch(e => { log('خطا:', e.message); process.exit(1); });
