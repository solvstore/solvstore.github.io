// Builds solv-site/index.html from the template, injecting Product structured data
// generated from the seeded catalogue so the markup never drifts from the shop.
import { buildSync } from 'esbuild';
import fs from 'node:fs';

const SITE = 'https://solvstore.github.io/';
const compiled = buildSync({
    entryPoints: ['/downloads/solv-file/src/data/seed.ts'],
    bundle: true, format: 'cjs', platform: 'node', write: false, logLevel: 'silent',
});
const mod = { exports: {} };
new Function('module', 'exports', 'require', compiled.outputFiles[0].text)(mod, mod.exports, () => ({}));
const { seedProducts, seedCategories } = mod.exports;

const catEn = (id) => (seedCategories.find((c) => c.id === id) || {}).en || '';

// The catalogue in structured data comes from the live shop, not the seed, so
// every piece on sale is described with the price and photo it really has.
const KEY = 'sb_publishable_wL5ySqDuHJY2tCcW_uK9xg_hY7J_8qx';
let rows = [];
try {
    const res = await fetch('https://uxbebtoqbdqpfanvbjpm.supabase.co/rest/v1/products?select=*&active=eq.true&order=sort_order.asc', {
        headers: { apikey: KEY, Authorization: 'Bearer ' + KEY },
    });
    const json = await res.json();
    if (Array.isArray(json)) rows = json;
} catch {
    rows = [];
}

const photoOf = (row) => (row.images || []).find(Boolean)
    || (row.colours || []).map((c) => (c.images || []).find(Boolean)).find(Boolean) || '';

const liveItemList = rows.map((row, index) => {
    const canonical = `${SITE}product/${row.id}/`;
    const product = {
        '@type': 'Product',
        '@id': canonical,
        url: canonical,
        name: row.name_en,
        alternateName: row.name_ar,
        description: row.description_en || '',
        sku: row.id,
        brand: { '@type': 'Brand', name: 'SÖLV' },
        category: catEn(row.category) || row.category || '',
        offers: {
            '@type': 'Offer',
            price: String(Math.round(Number(row.price_egp))),
            priceCurrency: 'EGP',
            availability: Number(row.stock) > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
            itemCondition: 'https://schema.org/NewCondition',
            url: canonical,
            seller: { '@id': `${SITE}#org` },
        },
    };
    const photo = photoOf(row);
    if (photo) product.image = photo;
    return { '@type': 'ListItem', position: index + 1, item: product };
});

const seedItemList = seedProducts.filter((p) => p.active).map((p, index) => {
    const stock = p.variants.reduce((total, v) => total + v.stock, 0);
    const photo = p.colours.map((c) => c.images[0]).find(Boolean);
    const product = {
        '@type': 'Product',
        '@id': `${SITE}product/${p.id}/`,
        url: `${SITE}product/${p.id}/`,
        name: p.nameEn,
        alternateName: p.nameAr,
        description: p.descEn,
        sku: p.id,
        brand: { '@type': 'Brand', name: 'SÖLV' },
        category: catEn(p.categoryId),
        offers: {
            '@type': 'Offer',
            price: String(p.price),
            priceCurrency: 'EGP',
            availability: stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
            itemCondition: 'https://schema.org/NewCondition',
            url: `${SITE}product/${p.id}/`,
            seller: { '@id': `${SITE}#org` },
        },
    };
    if (photo) product.image = `${SITE}${photo}`;
    return { '@type': 'ListItem', position: index + 1, item: product };
});

const itemList = liveItemList.length ? liveItemList : seedItemList;

const graph = {
    '@context': 'https://schema.org',
    '@graph': [
        {
            '@type': 'Organization',
            '@id': `${SITE}#org`,
            name: 'SÖLV',
            url: SITE,
            areaServed: 'EG',
            contactPoint: { '@type': 'ContactPoint', telephone: '+201557864784', contactType: 'sales', areaServed: 'EG', availableLanguage: ['ar', 'en'] },
        },
        {
            '@type': 'WebSite',
            '@id': `${SITE}#site`,
            url: SITE,
            name: 'SÖLV',
            inLanguage: ['en', 'ar'],
            publisher: { '@id': `${SITE}#org` },
        },
        { '@type': 'ItemList', '@id': `${SITE}#catalogue`, name: 'SÖLV catalogue', numberOfItems: itemList.length, itemListElement: itemList },
    ],
};

const json = JSON.stringify(graph, null, 2).replace(/<\//g, '<\\/');
const block = `<script type="application/ld+json">\n${json}\n</script>`;

const assetsDir = '/downloads/solv-site/assets';
const files = fs.readdirSync(assetsDir);
const newest = (pattern) => files
    .filter((f) => pattern.test(f))
    .map((f) => ({ f, t: fs.statSync(assetsDir + '/' + f).mtimeMs }))
    .sort((a, b) => b.t - a.t)
    .map((entry) => entry.f)[0];
const css = newest(/^app\.[A-Za-z0-9]+\.css$/);
const js = newest(/^app\.[A-Za-z0-9]+\.js$/);
if (!css || !js) throw new Error('hashed assets missing: ' + files.join(', '));

const template = fs.readFileSync('/downloads/solv-build/index.html', 'utf8');
if (!template.includes('<!--JSONLD-->')) throw new Error('index.html template is missing the <!--JSONLD--> placeholder');
const html = template.replace('__CSS__', css).replace('__JS__', js).replace('<!--JSONLD-->', block);
if (html.indexOf('__CSS__') !== -1 || html.indexOf('__JS__') !== -1) throw new Error('placeholder left in html');
fs.writeFileSync('/downloads/solv-site/index.html', html);
console.log('assets:', css, js);
console.log('index.html written, products in structured data:', itemList.length, 'bytes:', block.length);
