import React, { useMemo, useState } from 'react';
import { ProductCard } from '../ui';
import type { Ctx, Product } from '../types';

type Sort = 'new' | 'price-asc' | 'price-desc' | 'best' | 'discount';

export function Shop({ ctx, initialCategory, initialQuery }: { ctx: Ctx; initialCategory?: string; initialQuery?: string }) {
    const [category, setCategory] = useState<string>(initialCategory || 'all');
    const [size, setSize] = useState('all');
    const [colour, setColour] = useState('all');
    const [minPrice, setMinPrice] = useState('');
    const [maxPrice, setMaxPrice] = useState('');
    const [sort, setSort] = useState<Sort>('new');
    const [query, setQuery] = useState(initialQuery || '');

    const active = ctx.products.filter((product) => product.active);
    const sizeSet = new Set<string>();
    active.forEach((product) => product.sizes.forEach((entry) => sizeSet.add(entry)));
    const sizes = Array.from(sizeSet);
    const colourOptions = useMemo(() => {
        const map = new Map<string, { en: string; ar: string; hex: string }>();
        active.forEach((product) => product.colours.forEach((entry) => {
            if (!map.has(entry.en)) map.set(entry.en, { en: entry.en, ar: entry.ar, hex: entry.hex });
        }));
        return [...map.values()];
    }, [active]);

    const text = query.trim().toLowerCase();
    const list = active.filter((product) => {
        const matchCategory = category === 'all' || product.categoryId === category;
        const matchSize = size === 'all' || product.sizes.includes(size);
        const matchColour = colour === 'all' || product.colours.some((entry) => entry.en === colour);
        const matchMin = !minPrice || product.price >= Number(minPrice);
        const matchMax = !maxPrice || product.price <= Number(maxPrice);
        const matchText = !text || [product.nameEn, product.nameAr, product.descEn, product.descAr].join(' ').toLowerCase().includes(text);
        return matchCategory && matchSize && matchColour && matchMin && matchMax && matchText;
    });

    const sorted = [...list].sort((a: Product, b: Product) => {
        if (sort === 'price-asc') return a.price - b.price;
        if (sort === 'price-desc') return b.price - a.price;
        if (sort === 'discount') {
            const offA = a.compareAt ? (a.compareAt - a.price) / a.compareAt : 0;
            const offB = b.compareAt ? (b.compareAt - b.price) / b.compareAt : 0;
            return offB - offA;
        }
        if (sort === 'best') {
            const scoreA = (a.badge === 'best' ? 2 : 0) + (a.badge === 'new' ? 1 : 0);
            const scoreB = (b.badge === 'best' ? 2 : 0) + (b.badge === 'new' ? 1 : 0);
            return scoreB - scoreA;
        }
        return b.createdAt.localeCompare(a.createdAt);
    });

    const [filtersOpen, setFiltersOpen] = useState(false);
    const filtersOn = category !== 'all' || size !== 'all' || colour !== 'all' || minPrice !== '' || maxPrice !== '' || text !== '';

    if (active.length === 0) {
        return <section className="wrap page">
            <p className="label">{ctx.t('Catalogue', 'الكتالوج')}</p>
            <h1 className="page-title">{ctx.t('Shop', 'المتجر')}</h1>
            <div className="empty">
                <p>{ctx.t('The pieces are being photographed. They will be here soon.', 'القطع بتتصور دلوقتي، وهتنزل هنا قريب.')}</p>
                <button type="button" className="btn btn-primary" onClick={() => ctx.go({ name: 'contact' })}>{ctx.t('Ask us on WhatsApp', 'كلّمنا على واتساب')}</button>
            </div>
        </section>;
    }

    return <section className="wrap page">
        <div className="page-head">
            <div>
                <p className="label">{ctx.t('Catalogue', 'الكتالوج')}</p>
                <h1 className="page-title">{ctx.t('Shop', 'المتجر')}</h1>
            </div>
            <span className="count-label">{ctx.t(`${sorted.length} pieces`, `${sorted.length} قطعة`)}</span>
        </div>

        <div className="shop-search">
            <input
                className="input"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={ctx.t('Search by name or detail', 'دوّر بالاسم أو التفاصيل')}
                aria-label={ctx.t('Search', 'بحث')}
            />
            {query ? <button type="button" className="link-clear" onClick={() => setQuery('')}>{ctx.t('Clear', 'مسح')}</button> : null}
        </div>

        <button type="button" className={filtersOpen ? 'filters-toggle is-on' : 'filters-toggle'} onClick={() => setFiltersOpen(!filtersOpen)}>
            {filtersOpen ? ctx.t('Hide filters', 'اقفل الفلاتر') : ctx.t('Filters', 'الفلاتر')}
        </button>
        <div className={filtersOpen ? 'filters is-open' : 'filters'}>
            <div className="filter-row">
                <span className="filter-label">{ctx.t('Category', 'القسم')}</span>
                <div className="chips">
                    <button type="button" className={category === 'all' ? 'chip is-on' : 'chip'} onClick={() => setCategory('all')}>{ctx.t('All', 'الكل')}</button>
                    {ctx.categories.map((entry) => <button
                        key={entry.id}
                        type="button"
                        className={category === entry.id ? 'chip is-on' : 'chip'}
                        onClick={() => setCategory(entry.id)}
                    >
                        {ctx.lang === 'ar' ? entry.ar : entry.en}
                    </button>)}
                </div>
            </div>

            <div className="filter-row">
                <span className="filter-label">{ctx.t('Size', 'المقاس')}</span>
                <div className="chips">
                    <button type="button" className={size === 'all' ? 'chip is-on' : 'chip'} onClick={() => setSize('all')}>{ctx.t('All', 'الكل')}</button>
                    {sizes.map((entry) => <button key={entry} type="button" className={size === entry ? 'chip is-on' : 'chip'} onClick={() => setSize(entry)}>
                        {ctx.lang === 'ar' && entry === 'One size' ? 'مقاس واحد' : entry}
                    </button>)}
                </div>
            </div>

            <div className="filter-row">
                <span className="filter-label">{ctx.t('Colour', 'اللون')}</span>
                <div className="chips">
                    <button type="button" className={colour === 'all' ? 'chip is-on' : 'chip'} onClick={() => setColour('all')}>{ctx.t('All', 'الكل')}</button>
                    {colourOptions.map((entry) => <button key={entry.en} type="button" className={colour === entry.en ? 'chip is-on' : 'chip'} onClick={() => setColour(entry.en)}>
                        <span className="swatch swatch-sm" style={{ background: entry.hex }} />
                        {ctx.lang === 'ar' ? entry.ar : entry.en}
                    </button>)}
                </div>
            </div>

            <div className="filter-row">
                <span className="filter-label">{ctx.t('Price', 'السعر')}</span>
                <div className="price-range">
                    <input className="input input-sm" inputMode="numeric" value={minPrice} onChange={(event) => setMinPrice(event.target.value.replace(/[^\d]/g, ''))} placeholder={ctx.t('Min', 'من')} aria-label={ctx.t('Minimum price', 'أقل سعر')} />
                    <span className="dash">-</span>
                    <input className="input input-sm" inputMode="numeric" value={maxPrice} onChange={(event) => setMaxPrice(event.target.value.replace(/[^\d]/g, ''))} placeholder={ctx.t('Max', 'لـ')} aria-label={ctx.t('Maximum price', 'أعلى سعر')} />
                </div>
            </div>

            <div className="filter-row filter-row-sort">
                <span className="filter-label">{ctx.t('Sort', 'ترتيب')}</span>
                <select className="input input-sm" value={sort} onChange={(event) => setSort(event.target.value as Sort)} aria-label={ctx.t('Sort by', 'ترتيب حسب')}>
                    <option value="new">{ctx.t('Newest', 'الأحدث')}</option>
                    <option value="best">{ctx.t('Best selling', 'الأكثر مبيعًا')}</option>
                    <option value="price-asc">{ctx.t('Price: low to high', 'السعر: من الأقل')}</option>
                    <option value="price-desc">{ctx.t('Price: high to low', 'السعر: من الأعلى')}</option>
                    <option value="discount">{ctx.t('Biggest discount', 'أكبر خصم')}</option>
                </select>
                {filtersOn ? <button type="button" className="link-clear" onClick={() => {
                    setCategory('all');
                    setSize('all');
                    setColour('all');
                    setMinPrice('');
                    setMaxPrice('');
                    setQuery('');
                }}>{ctx.t('Clear filters', 'امسح الفلاتر')}</button> : null}
            </div>
        </div>

        {sorted.length === 0
            ? <div className="empty">
                <p>{ctx.t('Nothing matches these filters yet.', 'مفيش قطع مطابقة للفلاتر دي.')}</p>
                <button type="button" className="btn btn-ghost" onClick={() => { setCategory('all'); setSize('all'); setColour('all'); setMinPrice(''); setMaxPrice(''); setQuery(''); }}>
                    {ctx.t('Clear filters', 'امسح الفلاتر')}
                </button>
            </div>
            : <div className="grid">
                {sorted.map((product) => <ProductCard key={product.id} ctx={ctx} product={product} />)}
            </div>}

        
    </section>;
}
