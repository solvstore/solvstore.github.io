import React, { useEffect, useState } from 'react';
import { bestSellers, newsletter } from '../data/remote';
import { imagesFor } from '../lib/placeholder';
import { Shot } from '../lib/shot';
import { money } from '../lib/format';
import { IconArrow, IconCash, IconChat, IconCrew, IconHoodie, IconMail, IconMap, IconStar, IconTruck, IconWhatsApp } from '../lib/icons';
import { ProductCard } from '../ui';
import type { Ctx, Product } from '../types';

function photo(ctx: Ctx, product: Product | undefined, index = 0): string {
    if (!product) return '';
    const list = imagesFor(product, product.colours[0], ctx.lang);
    return list[index] || list[0] || '';
}

export function Home({ ctx }: { ctx: Ctx }) {
    const active = ctx.products.filter((product) => product.active);
    const newest = [...active].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const [bestIds, setBestIds] = useState<string[]>([]);
    useEffect(() => {
        let alive = true;
        bestSellers.list(8).then((ids) => { if (alive) setBestIds(ids); }).catch(() => {});
        return () => { alive = false; };
    }, []);
    const best = bestIds
        .map((id) => active.find((product) => product.id === id))
        .filter((product): product is Product => Boolean(product))
        .slice(0, 4);
    const free = money(ctx.settings.freeShippingOver, ctx.lang);
    const [email, setEmail] = useState('');
    const [mail, setMail] = useState<'idle' | 'busy' | 'done' | 'bad' | 'rejected' | 'error'>('idle');
    const sendMail = async () => {
        if (!email.trim() || mail === 'busy') return;
        setMail('busy');
        try {
            const ok = await newsletter.subscribe(email);
            if (ok) {
                setMail('done');
                setEmail('');
            } else {
                // The server said no. Say so instead of thanking him.
                setMail('rejected');
            }
        } catch (failure) {
            setMail(String((failure as Error).message || '') === 'BAD_EMAIL' ? 'bad' : 'error');
        }
    };

    const bannerAlt = ctx.t('SÖLV: your style, simply. Shop now.', 'SÖLV: أسلويك، ببساطة. تسوق الآن');

    const features = [
        { icon: <IconTruck size={20} />, title: ctx.t('Fast shipping', 'شحن سريع'), line: ctx.t('2 to 4 working days', 'خلال 2 - 4 أيام عمل') },
        { icon: <IconCash size={20} />, title: ctx.t('Cash on delivery', 'دفع آمن'), line: ctx.t('Pay when it arrives', 'تدفع عند الاستلام') },
        { icon: <IconMap size={20} />, title: ctx.t('Every governorate', 'توصيل لكل مصر'), line: ctx.t('From Alexandria', 'من الإسكندرية') },
        { icon: <IconWhatsApp size={20} />, title: ctx.t('WhatsApp support', 'خدمة العملاء'), line: ctx.t('Message us any time', 'كلّمنا في أي وقت') },
    ];

    const info = [
        { icon: <IconChat size={18} />, label: ctx.t('WhatsApp support', 'خدمة عملاء'), sub: ctx.t('Any time', 'في أي وقت') },
        { icon: <IconTruck size={18} />, label: ctx.t('Shipping', 'توصيل'), sub: ctx.t('Across Egypt', 'لكل المحافظات') },
        { icon: <IconStar size={18} />, label: ctx.t('Free over', 'شحن مجاني فوق'), sub: free },
        { icon: <IconCash size={18} />, label: ctx.t('Cash on delivery', 'الدفع عند الاستلام'), sub: ctx.t('Only', 'بس') },
    ];

    return <>
        <section className="wrap hm-hero">
            <a className="hm-banner" href="/shop" onClick={(event) => { event.preventDefault(); ctx.go({ name: 'shop' }); }} aria-label={bannerAlt}>
                <picture>
                    <source media="(max-width: 760px)" srcSet="/photos/banner-mobile.jpg" width={900} height={1018} />
                    <img src="/photos/banner.jpg" width={1429} height={877} alt={bannerAlt} fetchPriority="high" decoding="async" />
                </picture>
            </a>
        </section>

        <section className="wrap hm-block">
            <div className="hm-head">
                <h2 className="hm-title">{ctx.t('Just in', 'وصل حديثًا')}</h2>
                <button type="button" className="link-more" onClick={() => ctx.go({ name: 'shop' })}>{ctx.t('See all', 'عرض الكل')}</button>
            </div>
            <div className="hm-grid">
                {newest.slice(0, 4).map((product) => <ProductCard key={product.id} ctx={ctx} product={product} />)}
            </div>
        </section>

        {best.length ? <section className="wrap hm-block">
            <div className="hm-head">
                <h2 className="hm-title">{ctx.t('Best sellers', 'الأكثر مبيعًا')}</h2>
                <button type="button" className="link-more" onClick={() => ctx.go({ name: 'shop' })}>{ctx.t('See all', 'عرض الكل')}</button>
            </div>
            <div className="hm-grid">
                {best.map((product) => <ProductCard key={product.id} ctx={ctx} product={product} />)}
            </div>
        </section> : null}

        <section className="wrap hm-block">
            <h2 className="hm-title">{ctx.t('Main categories', 'تصنيفات رئيسية')}</h2>
            <div className="hm-cats">
                {ctx.categories.slice(0, 2).map((category) => {
                    const count = active.filter((product) => product.categoryId === category.id).length;
                    return <button key={category.id} type="button" className="hm-cat" onClick={() => ctx.go({ name: 'shop', category: category.id })}>
                        <span className="hm-cat-icon">{category.id === 'hoodies' ? <IconHoodie size={26} /> : <IconCrew size={26} />}</span>
                        <span className="hm-cat-name">{ctx.lang === 'ar' ? category.ar : category.en}</span>
                        <span className="hm-cat-count">{count}</span>
                    </button>;
                })}
                <button type="button" className="hm-cat" onClick={() => ctx.go({ name: 'shop' })}>
                    <span className="hm-cat-icon"><IconStar size={26} /></span>
                    <span className="hm-cat-name">{ctx.t('Best sellers', 'الأكثر مبيعًا')}</span>
                    <span className="hm-cat-count">{active.length}</span>
                </button>
                <button type="button" className="hm-cat" onClick={() => ctx.go({ name: 'saved' })}>
                    <span className="hm-cat-icon"><IconMail size={26} /></span>
                    <span className="hm-cat-name">{ctx.t('Saved', 'المحفوظ')}</span>
                    <span className="hm-cat-count">{ctx.favourites.length}</span>
                </button>
            </div>
        </section>

        <section className="wrap hm-block">
            <h2 className="hm-title">{ctx.t('Offers and services', 'عروض وبنرات ترويجية')}</h2>
            <div className="hm-offers">
                <div className="hm-offer hm-offer-navy">
                    <span className="hm-offer-kicker">{ctx.t('Shipping', 'الشحن')}</span>
                    <strong className="hm-offer-big">{ctx.t('Free over', 'مجاني فوق')}</strong>
                    <span className="hm-offer-price">{free}</span>
                    <button type="button" className="hm-offer-btn" onClick={() => ctx.go({ name: 'shop' })}>{ctx.t('Shop now', 'تسوق الآن')}</button>
                </div>
                {newest[0] ? <button type="button" className="hm-offer hm-offer-photo" onClick={() => ctx.go({ name: 'product', id: newest[0].id })}>
                    <span className="hm-offer-body">
                        <strong>{ctx.lang === 'ar' ? newest[0].nameAr : newest[0].nameEn}</strong>
                        <span className="hm-offer-line">{ctx.t('Just in', 'وصل حديثًا')}</span>
                        <span className="hm-offer-cta">{ctx.t('Shop', 'تسوق')}</span>
                    </span>
                    <span className="hm-offer-media"><Shot src={photo(ctx, newest[0])} alt="" sizes="90px" width={480} height={756} /></span>
                </button> : null}
                <div className="hm-offer hm-offer-soft">
                    <span className="hm-offer-kicker">{ctx.t('Payment', 'الدفع')}</span>
                    <strong className="hm-offer-big">{ctx.t('Cash on delivery', 'الدفع عند الاستلام')}</strong>
                    <span className="hm-offer-line">{ctx.t('In every governorate', 'في كل المحافظات')}</span>
                </div>
            </div>
        </section>

        <section className="wrap hm-block">
            <h2 className="hm-title">{ctx.t('Store features', 'مميزات المتجر')}</h2>
            <div className="hm-features">
                {features.map((feature) => <div className="hm-feature" key={feature.title}>
                    <span className="hm-feature-icon">{feature.icon}</span>
                    <strong>{feature.title}</strong>
                    <span className="hm-feature-line">{feature.line}</span>
                </div>)}
            </div>
        </section>

        <section className="wrap hm-block">
            <h2 className="hm-title">{ctx.t('Newsletter', 'الاشتراك في النشرة البريدية')}</h2>
            <div className="hm-news">
                <span className="hm-news-icon"><IconMail size={22} /></span>
                <div className="hm-news-copy">
                    <strong>{ctx.t('Join the SÖLV list', 'اشترك في نشرتنا البريدية')}</strong>
                    <span>{ctx.t('New pieces and restocks, by email.', 'احصل على آخر العروض والمنتجات الجديدة على بريدك')}</span>
                </div>
                {mail === 'done'
                    ? <span className="hm-news-done">{ctx.t('You are on the list.', 'انت على اللستة.')}</span>
                    : <form className="hm-news-form" onSubmit={(event) => { event.preventDefault(); sendMail(); }}>
                        <input className="hm-news-input" type="email" required value={email} onChange={(event) => setEmail(event.target.value)}
                            placeholder={ctx.t('Your email', 'ادخل بريدك الإلكتروني')} aria-label={ctx.t('Your email', 'بريدك الإلكتروني')} />
                        <button type="submit" className="hm-news-btn" disabled={mail === 'busy'} aria-label={ctx.t('Subscribe', 'اشترك')}><IconArrow size={16} /></button>
                    </form>}
                {mail === 'bad' ? <span className="hm-news-err">{ctx.t('That email does not look right.', 'الإيميل ده مش مظبوط.')}</span> : null}
                {mail === 'rejected' ? <span className="hm-news-err">{ctx.t('That address was not accepted. Try another.', 'الإيميل ده مش مقبول، جرّب واحد تاني.')}</span> : null}
                {mail === 'error' ? <span className="hm-news-err">{ctx.t('Try again', 'جرّب تاني')}</span> : null}
            </div>
        </section>

        <section className="wrap hm-block hm-info">
            {info.map((item) => <div className="hm-info-item" key={item.label}>
                <span className="hm-info-icon">{item.icon}</span>
                <span className="hm-info-label">{item.label}</span>
                <span className="hm-info-sub">{item.sub}</span>
            </div>)}
        </section>
    </>;
}
