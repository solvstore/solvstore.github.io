import React, { useEffect, useRef, useState } from 'react';
import { colourStock, shop, stockOf, totalStock } from '../data/api';
import { dateLabel, money, sizeLabel } from '../lib/format';
import { imagesFor } from '../lib/placeholder';
import { Shot } from '../lib/shot';
import { ColourRow, Price, ProductCard, SizeRow, Stars, Stepper, WhatsAppButton } from '../ui';
import { reviews as reviewsApi } from '../data/remote';
import type { Ctx, Review } from '../types';

const sizeGuide: Record<string, { size: string; chest: string; length: string }[]> = {
    letters: [
        { size: 'S', chest: '104', length: '68' },
        { size: 'M', chest: '110', length: '70' },
        { size: 'L', chest: '116', length: '72' },
        { size: 'XL', chest: '122', length: '74' },
        { size: 'XXL', chest: '128', length: '76' },
    ],
    waist: [
        { size: '30', chest: '76', length: '102' },
        { size: '32', chest: '81', length: '103' },
        { size: '34', chest: '86', length: '104' },
        { size: '36', chest: '91', length: '105' },
        { size: '38', chest: '96', length: '106' },
    ],
};

export function ProductPage({ ctx, id }: { ctx: Ctx; id: string }) {
    const product = ctx.products.find((entry) => entry.id === id);
    const [colourId, setColourId] = useState(product ? (product.colours.find((colour) => colourStock(product, colour.id) > 0) || product.colours[0]).id : '');
    const [size, setSize] = useState('');
    const [qty, setQty] = useState(1);
    const [imageIndex, setImageIndex] = useState(0);
    const [zoomed, setZoomed] = useState(false);
    const [guide, setGuide] = useState(false);
    const [added, setAdded] = useState(false);
    const [reviews, setReviews] = useState<Review[]>([]);
    const [reviewText, setReviewText] = useState('');
    const [reviewRating, setReviewRating] = useState(5);
    const [reviewNote, setReviewNote] = useState('');
    const [reviewsOpen, setReviewsOpen] = useState(false);

    // Remember the piece once, as soon as the catalogue has arrived: on a cold
    // load the product is undefined at first paint. The ref keeps it to one
    // write per piece, so a re-render can never start a loop.
    const markedRef = useRef('');
    useEffect(() => {
        if (!product || markedRef.current === product.id) return;
        markedRef.current = product.id;
        ctx.markViewed(product.id);
    }, [product]);

    useEffect(() => {
        reviewsApi.list(id).then((rows) => setReviews(rows.map((row, index) => ({
            id: 'r' + index,
            productId: id,
            name: '',
            rating: Number(row.rating) || 0,
            text: row.body || '',
            createdAt: row.created_at || '',
        })))).catch(() => setReviews([]));
    }, [id]);

    // The catalogue arrives after the first paint, so a cold load starts with no
    // product at all. Pick a real colour (and so a real size) as soon as it lands.
    useEffect(() => {
        if (!product || !product.colours.length) return;
        if (product.colours.some((entry) => entry.id === colourId)) return;
        const first = product.colours.find((entry) => colourStock(product, entry.id) > 0) || product.colours[0];
        if (first) setColourId(first.id);
    }, [product, colourId]);

    useEffect(() => {
        if (!product) return;
        const available = product.sizes.find((entry) => stockOf(product, colourId, entry) > 0);
        setSize(available || '');
        setImageIndex(0);
        setQty(1);
    }, [colourId, id]);

    if (!product) {
        return <section className="wrap page">
            <h1 className="page-title">{ctx.t('Piece not found', 'القطعة مش موجودة')}</h1>
            <button type="button" className="btn btn-primary" onClick={() => ctx.go({ name: 'shop' })}>{ctx.t('Back to shop', 'رجوع للمتجر')}</button>
        </section>;
    }

    const colour = product.colours.find((entry) => entry.id === colourId) || product.colours[0];
    const images = imagesFor(product, colour, ctx.lang);
    const stock = stockOf(product, colourId, size);
    const soldOut = totalStock(product) === 0;
    const saved = ctx.favourites.includes(product.id);
    const needAccount = !ctx.user;
    const rating = reviews.length ? reviews.reduce((total, review) => total + review.rating, 0) / reviews.length : 0;
    const category = ctx.categories.find((entry) => entry.id === product.categoryId);
    const related = ctx.products.filter((entry) => entry.active && entry.categoryId === product.categoryId && entry.id !== product.id).slice(0, 4);
    // What he opened before, newest first, from this device only.
    const seen = ctx.recent
        .filter((id) => id !== product.id)
        .map((id) => ctx.products.find((entry) => entry.id === id && entry.active))
        .filter((entry): entry is Product => Boolean(entry))
        .slice(0, 4);
    const guideRows = product.sizes.includes('One size') ? [] : (product.sizes.includes('S') ? sizeGuide.letters : sizeGuide.waist);
    const discount = product.compareAt && product.compareAt > product.price ? Math.round(((product.compareAt - product.price) / product.compareAt) * 100) : 0;

    const add = (then?: 'cart' | 'checkout') => {
        if (stock === 0) return;
        ctx.addToCart(product.id, colourId, size, qty);
        setAdded(true);
        window.setTimeout(() => setAdded(false), 2200);
        if (then === 'checkout') ctx.go({ name: 'checkout' });
        if (then === 'cart') ctx.go({ name: 'cart' });
    };

    return <>
        <section className="wrap page product">
            <button type="button" className="back" onClick={() => ctx.go({ name: 'shop', category: product.categoryId })}>
                <span aria-hidden="true">{ctx.lang === 'ar' ? '→' : '←'}</span> {ctx.t('Shop', 'المتجر')}
            </button>

            <div className="product-grid">
                <div className="gallery">
                    <div className={zoomed ? 'gallery-main is-zoomed' : 'gallery-main'}>
                        <Shot src={images[imageIndex] || images[0]} alt={`${product.nameEn} ${colour.en}`} sizes="(min-width: 900px) 560px, 100vw" width={720} height={900} onClick={() => setZoomed(!zoomed)} />
                    </div>
                    <div className="gallery-bar">
                        <div className="thumbs">
                            {images.map((image, index) => <button
                                key={index}
                                type="button"
                                className={index === imageIndex ? 'thumb is-on' : 'thumb'}
                                onClick={() => { setImageIndex(index); setZoomed(false); }}
                                aria-label={`${ctx.t('Image', 'صورة')} ${index + 1}`}
                            >
                                <Shot src={image} alt={ctx.lang === 'ar' ? product.nameAr : product.nameEn} sizes="90px" width={480} height={756} />
                            </button>)}
                        </div>
                        <button type="button" className="zoom-toggle" onClick={() => setZoomed(!zoomed)}>
                            {zoomed ? ctx.t('Fit to screen', 'صغّر الصورة') : ctx.t('Zoom', 'كبّر')}
                        </button>
                    </div>
                </div>

                <div className="product-info">
                    <p className="label">{category ? (ctx.lang === 'ar' ? category.ar : category.en) : ''}</p>
                    <div className="product-title-row">
                        <h1 className="product-title">{ctx.lang === 'ar' ? product.nameAr : product.nameEn}</h1>
                        <button
                            type="button"
                            className={saved ? 'card-heart product-heart is-on' : 'card-heart product-heart'}
                            aria-label={ctx.t('Save', 'احفظ')}
                            onClick={() => ctx.toggleFavourite(product.id)}
                        >{saved ? '♥' : '♡'}</button>
                    </div>
                    {reviews.length ? <div className="product-rating">
                        <Stars rating={rating} />
                        <span className="muted">{ctx.t(`${reviews.length} reviews`, `${reviews.length} تقييم`)}</span>
                    </div> : <button type="button" className="link-clear product-rating-empty" onClick={() => {
                        setReviewsOpen(true);
                        window.setTimeout(() => {
                            const target = document.getElementById('reviews');
                            if (target) target.scrollIntoView({ behavior: 'smooth' });
                        }, 120);
                    }}>{ctx.t('No reviews yet - be the first', 'لسه مفيش تقييمات - كن أول واحد يقيّم')}</button>}
                    <div className="product-price">
                        <Price product={product} lang={ctx.lang} />
                        {discount > 0 ? <span className="save">{ctx.lang === 'ar' ? <>وفّر <bdi>{discount}%</bdi></> : ctx.t(`Save ${discount}%`, '')}</span> : null}
                    </div>
                    <p className="product-desc">{ctx.lang === 'ar' ? product.descAr : product.descEn}</p>

                    <div className="field">
                        <span className="field-label">{ctx.t('Colour', 'اللون')}</span>
                        <ColourRow ctx={ctx} product={product} value={colourId} onChange={setColourId} />
                    </div>

                    <div className="field">
                        <div className="field-head">
                            <span className="field-label">{ctx.t('Size', 'المقاس')}</span>
                            <button type="button" className="link-clear" onClick={() => setGuide(!guide)}>
                                {ctx.t('Size guide', 'دليل المقاسات')}
                            </button>
                        </div>
                        <SizeRow ctx={ctx} product={product} colourId={colourId} value={size} onChange={setSize} />
                        {guide && guideRows.length > 0 ? <table className="size-table">
                            <thead><tr>
                                <th>{ctx.t('Size', 'المقاس')}</th>
                                <th>{product.sizes.includes('S') ? ctx.t('Chest cm', 'الصدر سم') : ctx.t('Waist cm', 'الوسط سم')}</th>
                                <th>{product.sizes.includes('S') ? ctx.t('Length cm', 'الطول سم') : ctx.t('Length cm', 'الطول سم')}</th>
                            </tr></thead>
                            <tbody>
                                {guideRows.map((row) => <tr key={row.size}>
                                    <td>{row.size}</td>
                                    <td>{row.chest}</td>
                                    <td>{row.length}</td>
                                </tr>)}
                            </tbody>
                        </table> : null}
                        {guide && guideRows.length === 0 ? <p className="note">{ctx.t('One size, adjustable strap.', 'مقاس واحد بحزام قابل للتعديل.')}</p> : null}
                    </div>

                    <div className="field">
                        <span className="field-label">{ctx.t('Quantity', 'الكمية')}</span>
                        <div className="buy-row">
                            <Stepper qty={qty} max={Math.max(1, stock)} onChange={setQty} label={ctx.t('Quantity', 'الكمية')} />
                            <span className="stock-line">
                                {soldOut ? <span className="stock stock-out">{ctx.t('Sold out', 'خلص')}</span>
                                    : stock === 0 ? <span className="stock stock-out">{ctx.t('Pick another size', 'اختار مقاس تاني')}</span>
                                        : stock <= 3 ? <span className="stock stock-low">{ctx.t(`Only ${stock} left`, `فاضل ${stock} بس`)}</span>
                                            : <span className="stock stock-in">{ctx.t('In stock', 'متوفر')}</span>}
                            </span>
                        </div>
                    </div>

                    <div className="buy-actions">
                        <button type="button" className="btn btn-primary btn-block" disabled={stock === 0} onClick={() => add('cart')}>
                            {added ? ctx.t('Added to cart', 'اتضاف للسلة') : ctx.t('Add to cart', 'أضف للسلة')}
                        </button>
                        {added && needAccount ? <p className="note note-warn">{ctx.t('You need an account to complete the order.', 'محتاج حساب عشان تكمل الطلب.')}</p> : null}
                        <button type="button" className="btn btn-navy-outline btn-block" disabled={stock === 0} onClick={() => add('checkout')}>
                            {ctx.t('Buy now', 'اشتري دلوقتي')}
                        </button>
                    </div>
                    <div className="product-extra">
                        <WhatsAppButton ctx={ctx} product={product} label={ctx.t('Ask about this piece', 'اسأل عن القطعة دي')} />
                    </div>

                    <dl className="specs">
                        <div><dt>{ctx.t('Fabric', 'الخامة')}</dt><dd>{ctx.lang === 'ar' ? product.materialsAr : product.materialsEn}</dd></div>
                        {(product.fitEn || product.fitAr)
                            ? <div><dt>{ctx.t('Fit', 'القصة')}</dt><dd>{ctx.lang === 'ar' ? product.fitAr : product.fitEn}</dd></div>
                            : null}
                        {(product.careEn || product.careAr)
                            ? <div><dt>{ctx.t('Care', 'العناية')}</dt><dd>{ctx.lang === 'ar' ? product.careAr : product.careEn}</dd></div>
                            : null}
                        <div><dt>{ctx.t('Shipping', 'الشحن')}</dt><dd>{ctx.t('2 to 4 working days across Egypt, cash on delivery.', 'من 2 لـ 4 أيام عمل في كل مصر، الدفع عند الاستلام.')}</dd></div>
                        <div><dt>{ctx.t('Returns', 'الاسترجاع')}</dt><dd>{ctx.t('Exchange within 14 days, unworn with the tag on.', 'استبدال خلال 14 يوم، بشرط عدم الاستخدام وباقي التاج.')}</dd></div>
                    </dl>
                </div>
            </div>
        </section>

        <section className="wrap block">
            <button type="button" className={reviewsOpen ? 'reviews-toggle is-on' : 'reviews-toggle'} onClick={() => setReviewsOpen(!reviewsOpen)}>
                {reviewsOpen ? ctx.t('Hide reviews', 'اقفل التقييمات') : ctx.t(`Reviews (${reviews.length})`, `التقييمات (${reviews.length})`)}
            </button>
            {reviewsOpen ? <div className="reviews-wrap" id="reviews">
            <div className="block-head">
                <h2 className="section-title">{ctx.t('Reviews', 'التقييمات')}</h2>
                <span className="muted">{rating > 0 ? `${rating.toFixed(1)} / 5` : ''}</span>
            </div>
            <div className="reviews">
                {reviews.length === 0 ? <p className="note">{ctx.t('No reviews on this piece yet.', 'مفيش تقييمات على القطعة دي لحد دلوقتي.')}</p> : null}
                {reviews.map((review) => <article key={review.id} className="review">
                    <div className="review-head">
                        <Stars rating={review.rating} />
                        <span className="muted">{dateLabel(review.createdAt, ctx.lang)}</span>
                        {review.sample ? <span className="sample-tag">{ctx.t('Sample', 'عينة')}</span> : null}
                    </div>
                    <p>{review.text}</p>
                </article>)}
            </div>
            <div className="review-form">
                <h3 className="field-label">{ctx.t('Write a review', 'اكتب تقييم')}</h3>
                <div className="form-row">
                    <label className="field">
                        <span className="field-label">{ctx.t('Rating', 'التقييم')}</span>
                        <select className="input" value={reviewRating} onChange={(event) => setReviewRating(Number(event.target.value))}>
                            {[5, 4, 3, 2, 1].map((value) => <option key={value} value={value}>{value}</option>)}
                        </select>
                    </label>
                </div>
                <label className="field">
                    <span className="field-label">{ctx.t('Your review', 'تقييمك')}</span>
                    <textarea className="input area" rows={3} value={reviewText} onChange={(event) => setReviewText(event.target.value)} />
                </label>
                {reviewNote ? <p className="note">{reviewNote}</p> : null}
                {!ctx.user ? <p className="note">{ctx.t('Sign in to leave a review.', 'سجّل دخول عشان تكتب تقييم.')}</p> : null}
                <button type="button" className="btn btn-ghost" disabled={!ctx.user} onClick={async () => {
                    if (!ctx.user) {
                        setReviewNote(ctx.t('Sign in to leave a review.', 'سجّل دخول عشان تكتب تقييم.'));
                        return;
                    }
                    if (reviewText.trim().length < 4) {
                        setReviewNote(ctx.t('Write a line about the piece.', 'اكتب سطر عن القطعة.'));
                        return;
                    }
                    try {
                        await reviewsApi.submit(product.id, reviewRating, reviewText.trim());
                        setReviewText('');
                        setReviewNote(ctx.t('Your review is waiting for approval.', 'تقييمك مستني الموافقة.'));
                    } catch {
                        setReviewNote(ctx.t('That did not go through. Try again in a moment.', 'محصلش حاجة. جرّب تاني بعد شوية.'));
                    }
                }}>{ctx.t('Submit review', 'أرسل التقييم')}</button>
            </div>
            </div> : null}
        </section>

        {related.length > 0 ? <section className="wrap block">
            <h2 className="section-title">{ctx.t('You may also like', 'ممكن يعجبك كمان')}</h2>
            <div className="grid">
                {related.map((entry) => <ProductCard key={entry.id} ctx={ctx} product={entry} />)}
            </div>
        </section> : null}

        {seen.length > 0 ? <section className="wrap block">
            <h2 className="section-title">{ctx.t('You looked at', 'شوفت قبل كدا')}</h2>
            <div className="grid">
                {seen.map((entry) => <ProductCard key={entry.id} ctx={ctx} product={entry} />)}
            </div>
        </section> : null}
    </>;
}
