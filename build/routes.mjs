// Gives every page its own URL on GitHub Pages: one directory per route with the
// same app shell and page-specific title/description, plus a 404 shell so deep
// links like /product/p6 still open the shop.
import fs from 'node:fs';

const SITE = 'https://solvstore.github.io';
const OUT = '/downloads/solv-site';
const base = fs.readFileSync(OUT + '/index.html', 'utf8')
    .replace(/href="\.\/assets\//g, 'href="/assets/')
    .replace(/src="\.\/assets\//g, 'src="/assets/')
    .replace(/href="\.\/photos\//g, 'href="/photos/')
    .replace(/imagesrcset="\.\/photos\//g, 'imagesrcset="/photos/')
    .replace(/,\.\/photos\//g, ',/photos/')
    .replace(/srcSet="\.\/photos\//g, 'srcSet="/photos/');

const pages = [
    { path: 'shop', title: 'Shop — SÖLV', desc: 'Every SÖLV piece: heavyweight hoodies and crewnecks, cut in Alexandria. Cash on delivery across Egypt.', index: true },
    { path: 'contact', title: 'Contact — SÖLV', desc: 'Talk to the SÖLV studio in Alexandria on WhatsApp about sizes, colours and orders.', index: true },
    { path: 'track', title: 'Track an order — SÖLV', desc: 'Follow a SÖLV order with the order number and the phone you ordered with.', index: true },
    { path: 'shipping', title: 'الشحن والتوصيل — SÖLV', desc: 'الشحن 70 جنيه لكل محافظات مصر، مجاني فوق 3000 جنيه، الدفع كاش عند الاستلام، والتوصيل من 2 إلى 4 أيام عمل.', index: true },
    { path: 'returns', title: 'الاستبدال والاسترجاع — SÖLV', desc: 'استبدال أو استرجاع خلال 14 يوم من يوم ما توصلك القطعة، بشرط إنها متكونش اتلبست ولا اتغسلت والتاج لسه عليها.', index: true },
    { path: 'cart', title: 'Cart — SÖLV', desc: '', index: false },
    { path: 'checkout', title: 'Checkout — SÖLV', desc: '', index: false },
    { path: 'account', title: 'My account — SÖLV', desc: '', index: false },
    { path: 'saved', title: 'Saved pieces — SÖLV', desc: '', index: false },
    { path: 'reset', title: 'Set a new password — SÖLV', desc: '', index: false },
    { path: 'product', title: 'SÖLV', desc: '', index: false },
];

const LD_RE = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/;
const ldMatch = base.match(LD_RE);
if (!ldMatch) throw new Error('base html has no JSON-LD block');
const siteGraph = JSON.parse(ldMatch[1]);
const graphNode = (type) => siteGraph['@graph'].find((node) => node['@type'] === type);
const ORG = graphNode('Organization');
const WEBSITE = graphNode('WebSite');
const CATALOGUE = graphNode('ItemList');
const bySku = new Map(CATALOGUE.itemListElement.map((entry) => [entry.item.sku, entry.item]));

function ldBlock(graph) {
    const json = JSON.stringify(graph, null, 2).replace(/<\//g, '<\\/');
    return `<script type="application/ld+json">\n${json}\n</script>`;
}

function render(html, { title, desc, canonical, index, jsonld }) {
    let out = html
        .replace(/<title>[^<]*<\/title>/, `<title>${title}</title>`)
        .replace(/<link rel="canonical" href="[^"]*" \/>/, `<link rel="canonical" href="${canonical}" />`)
        .replace(/<meta name="robots" content="[^"]*" \/>/, `<meta name="robots" content="${index ? 'index,follow,max-image-preview:large' : 'noindex,follow'}" />`)
        .replace(/<meta property="og:title" content="[^"]*" \/>/, `<meta property="og:title" content="${title}" />`)
        .replace(/<meta property="og:url" content="[^"]*" \/>/, `<meta property="og:url" content="${canonical}" />`);
    if (desc) {
        out = out
            .replace(/<meta name="description" content="[^"]*" \/>/, `<meta name="description" content="${desc}" />`)
            .replace(/<meta property="og:description" content="[^"]*" \/>/, `<meta property="og:description" content="${desc}" />`);
    }
    if (jsonld === null) {
        out = out.replace(LD_RE, '');
    } else if (jsonld) {
        out = out.replace(LD_RE, ldBlock(jsonld));
    }
    return out;
}

// Pages that are not indexed do not describe the catalogue to a crawler.
const NO_INDEX = { jsonld: null };

for (const page of pages) {
    const dir = OUT + '/' + page.path;
    fs.mkdirSync(dir, { recursive: true });
    const canonical = `${SITE}/${page.path}/`;
    fs.writeFileSync(dir + '/index.html', render(base, { ...page, canonical, ...(page.index ? {} : NO_INDEX) }));
}

// One real page per piece, taken from the live catalogue so the URLs match what
// the shop actually sells.
const KEY = 'sb_publishable_wL5ySqDuHJY2tCcW_uK9xg_hY7J_8qx';
let products = [];
try {
    const res = await fetch('https://uxbebtoqbdqpfanvbjpm.supabase.co/rest/v1/products?select=id,name_en,name_ar&active=eq.true&order=sort_order.asc', {
        headers: { apikey: KEY, Authorization: 'Bearer ' + KEY },
    });
    products = await res.json();
} catch {
    products = [];
}
const ids = products.map((row) => row.id);
// Drop pages for pieces that are no longer sold.
for (const entry of fs.readdirSync(OUT + '/product', { withFileTypes: true })) {
    if (entry.isDirectory() && ids.indexOf(entry.name) === -1) {
        fs.rmSync(OUT + '/product/' + entry.name, { recursive: true, force: true });
    }
}
for (const row of products) {
    const dir = OUT + '/product/' + row.id;
    fs.mkdirSync(dir, { recursive: true });
    const title = `${row.name_en} — SÖLV | ${row.name_ar}`;
    const canonical = `${SITE}/product/${row.id}/`;
    const item = bySku.get(row.id);
    const jsonld = item ? {
        '@context': 'https://schema.org',
        '@graph': [
            ORG,
            WEBSITE,
            { ...item, '@id': canonical + '#product', url: canonical, mainEntityOfPage: canonical,
              offers: { ...item.offers, url: canonical } },
            {
                '@type': 'BreadcrumbList',
                '@id': canonical + '#breadcrumbs',
                itemListElement: [
                    { '@type': 'ListItem', position: 1, name: 'SÖLV', item: SITE + '/' },
                    { '@type': 'ListItem', position: 2, name: 'المتجر / Shop', item: SITE + '/shop/' },
                    { '@type': 'ListItem', position: 3, name: row.name_ar, item: canonical },
                ],
            },
        ],
    } : undefined;
    fs.writeFileSync(dir + '/index.html', render(base, {
        title, desc: '', canonical, index: true, jsonld,
    }));
}

// One real page per category the shop actually sells, taken from the live
// catalogue so a new category never lands on the 404 page.
const CAT_LABELS = {
    hoodies: { title: 'هوديز — SÖLV', desc: 'هوديز قطن تقيل من SÖLV، بتتقص في الإسكندرية والدفع عند الاستلام في كل مصر.' },
    crewnecks: { title: 'سويت شيرت — SÖLV', desc: 'سويت شيرتات قطن تقيل من SÖLV، بتتقص في الإسكندرية والدفع عند الاستلام في كل مصر.' },
    jackets: { title: 'جاكيت — SÖLV', desc: 'جاكيتات بومبر من SÖLV، بتتقص في الإسكندرية والدفع عند الاستلام في كل مصر.' },
    tees: { title: 'تيشيرتات — SÖLV', desc: 'تيشيرتات قطن من SÖLV، بتتقص في الإسكندرية والدفع عند الاستلام في كل مصر.' },
    shirts: { title: 'قمصان — SÖLV', desc: 'قمصان قطن من SÖLV، بتتقص في الإسكندرية والدفع عند الاستلام في كل مصر.' },
    overshirts: { title: 'أوفرشيرت وشاكيت — SÖLV', desc: 'أوفرشيرت وشاكيت من SÖLV، بتتقص في الإسكندرية والدفع عند الاستلام في كل مصر.' },
    polo: { title: 'بولو — SÖLV', desc: 'بولو بيكيه من SÖLV، بتتقص في الإسكندرية والدفع عند الاستلام في كل مصر.' },
    'longsleeve-tees': { title: 'تيشيرتات بكم — SÖLV', desc: 'تيشيرتات بكم طويل من SÖLV، بتتقص في الإسكندرية والدفع عند الاستلام في كل مصر.' },
};
let categoryIds = [];
try {
    const res = await fetch('https://uxbebtoqbdqpfanvbjpm.supabase.co/rest/v1/products?select=category&active=eq.true', {
        headers: { apikey: KEY, Authorization: 'Bearer ' + KEY },
    });
    const rows = await res.json();
    categoryIds = [...new Set(rows.map((row) => row.category).filter(Boolean))];
} catch {
    categoryIds = Object.keys(CAT_LABELS);
}
for (const id of categoryIds) {
    const label = CAT_LABELS[id] || { title: id + ' — SÖLV', desc: '' };
    const dir = OUT + '/shop/' + id;
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(dir + '/index.html', render(base, { path: 'shop/' + id, title: label.title, desc: label.desc, canonical: `${SITE}/shop/${id}/`, index: true }));
}

// Deep links: GitHub Pages serves this for any path without its own file.
const notFound = `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>الصفحة مش موجودة — SÖLV</title>
<meta name="robots" content="noindex,follow" />
<meta name="theme-color" content="#142B49" />
<style>
  html, body { margin: 0; height: 100%; }
  body { display: grid; place-items: center; background: #ffffff; color: #142B49;
    font-family: Cairo, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; text-align: center; padding: 24px; }
  .mark { font-size: 26px; font-weight: 700; letter-spacing: 0.22em; margin-bottom: 26px; }
  h1 { font-size: 20px; margin: 0 0 10px; }
  p { margin: 0 0 22px; color: #6b7280; font-size: 14px; line-height: 1.7; max-width: 30ch; }
  .links { display: flex; gap: 10px; justify-content: center; flex-wrap: wrap; }
  a { border-radius: 9px; padding: 11px 20px; font-size: 14px; text-decoration: none; }
  .primary { background: #142B49; color: #fff; }
  .ghost { border: 1px solid #d6dbe3; color: #142B49; }
</style>
</head>
<body>
  <div>
    <div class="mark">SÖLV</div>
    <h1>الصفحة مش موجودة</h1>
    <p>اللينك ده مش موجود أو اتنقل. تقدر ترجع للمتجر أو تتكلم معانا على واتساب.</p>
    <div class="links">
      <a class="primary" href="/">الرئيسية</a>
      <a class="ghost" href="/shop/">المتجر</a>
      <a class="ghost" href="https://wa.me/201557864784">كلّمنا</a>
    </div>
  </div>
</body>
</html>
`;
fs.writeFileSync(OUT + '/404.html', notFound);

// Sitemap: only pages that should be indexed.
const urls = ['/', '/shop/', ...categoryIds.map((id) => '/shop/' + id + '/'), '/contact/', '/track/', '/shipping/', '/returns/', ...ids.map((id) => '/product/' + id + '/')];
const today = new Date().toISOString().slice(0, 10);
fs.writeFileSync(OUT + '/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${SITE}${u}</loc><lastmod>${today}</lastmod></url>`).join('\n')}
</urlset>
`);
console.log('routes written:', pages.map((p) => '/' + p.path).join(' '), '+ 404.html');
