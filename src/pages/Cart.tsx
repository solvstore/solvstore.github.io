import React, { useEffect, useState } from 'react';
import { colourStock, shop, stockOf } from '../data/api';
import { money, shippingFor, sizeLabel } from '../lib/format';
import { campaigns as campaignsApi, quote as quoteApi } from '../data/remote';
import { imagesFor } from '../lib/placeholder';
import { Shot } from '../lib/shot';
import { Stepper } from '../ui';
import type { Ctx } from '../types';

export function CartPage({ ctx }: { ctx: Ctx }) {
    const [live, setLive] = useState<any[]>([]);
    const [serverQuote, setServerQuote] = useState<any | null>(null);

    useEffect(() => {
        campaignsApi.list().then(setLive).catch(() => setLive([]));
    }, []);

    useEffect(() => {
        let alive = true;
        const items = ctx.cart.map((line) => ({
            productId: line.productId,
            qty: line.qty,
            colour: line.colourId,
            size: line.size,
        }));
        if (!items.length) { setServerQuote(null); return; }
        quoteApi.get(items).then((result) => { if (alive) setServerQuote(result); });
        return () => { alive = false; };
    }, [JSON.stringify(ctx.cart)]);

    const lines = ctx.cart.map((line) => {
        const product = ctx.products.find((entry) => entry.id === line.productId);
        if (!product) return null;
        const chosen = product.colours.find((entry) => entry.id === line.colourId);
        const colour = chosen || product.colours[0];
        const needsChoice = !chosen || !line.size;
        return { line, product, colour, needsChoice };
    }).filter((entry): entry is NonNullable<typeof entry> => Boolean(entry));

    const subtotal = lines.reduce((total, entry) => total + entry.product.price * entry.line.qty, 0);
    const discount = 0;

    const quotedSubtotal = serverQuote && serverQuote.subtotal_egp !== undefined ? Number(serverQuote.subtotal_egp) : subtotal;
    const quotedDiscount = serverQuote && serverQuote.discount_egp !== undefined ? Number(serverQuote.discount_egp) : 0;
    const quotedShipping = serverQuote && serverQuote.shipping_egp !== undefined ? Number(serverQuote.shipping_egp) : shippingFor(subtotal, ctx.settings.shippingFee, ctx.settings.freeShippingOver);
    const quotedTotal = serverQuote && serverQuote.total_egp !== undefined ? Number(serverQuote.total_egp) : quotedSubtotal - quotedDiscount + quotedShipping;

    if (lines.length === 0) {
        return <section className="wrap page">
            <h1 className="page-title">{ctx.t('Cart', 'السلة')}</h1>
            <div className="empty">
                <p>{ctx.t('Your cart is empty.', 'السلة فاضية.')}</p>
                <button type="button" className="btn btn-primary" onClick={() => ctx.go({ name: 'shop' })}>{ctx.t('Shop the drop', 'تسوّق الدروب')}</button>
            </div>
        </section>;
    }

    return <section className="wrap page">
        <div className="page-head">
            <h1 className="page-title">{ctx.t('Cart', 'السلة')}</h1>
            <span className="count-label">{ctx.t(`${lines.length} items`, `${lines.length} قطع`)}</span>
        </div>

        <div className="cart-layout">
            <div className="cart-lines">
                {lines.map(({ line, product, colour, needsChoice }, index) => {
                    const stock = stockOf(product, line.colourId, line.size);
                    const image = imagesFor(product, colour)[0];
                    return <article className="cart-line" key={`${line.productId}-${line.colourId}-${line.size}`}>
                        <div className="cart-thumb"><Shot src={image} alt={ctx.lang === 'ar' ? product.nameAr : product.nameEn} sizes="80px" width={480} height={756} /></div>
                        <div className="cart-main">
                            <div className="cart-top">
                                <button type="button" className="link-plain cart-name" onClick={() => ctx.go({ name: 'product', id: product.id })}>
                                    {ctx.lang === 'ar' ? product.nameAr : product.nameEn}
                                </button>
                                <span className="cart-price">{money(product.price * line.qty, ctx.lang)}</span>
                            </div>
                            <p className="muted cart-colour">{ctx.lang === 'ar' ? colour.ar : colour.en}</p>
                            <div className="cart-controls">
                                <label className="field field-inline">
                                    <span className="field-label">{ctx.t('Size', 'المقاس')}</span>
                                    <select
                                        className="input input-sm"
                                        value={line.size}
                                        onChange={(event) => ctx.setLine(index, { size: event.target.value })}
                                    >
                                        {product.sizes.map((entry) => <option key={entry} value={entry} disabled={stockOf(product, line.colourId, entry) === 0}>
                                            {sizeLabel(entry, ctx.lang)}
                                        </option>)}
                                    </select>
                                </label>
                                <label className="field field-inline">
                                    <span className="field-label">{ctx.t('Colour', 'اللون')}</span>
                                    <select
                                        className="input input-sm"
                                        value={line.colourId}
                                        onChange={(event) => ctx.setLine(index, { colourId: event.target.value, size: product.sizes.find((entry) => stockOf(product, event.target.value, entry) > 0) || line.size })}
                                    >
                                        {product.colours.map((entry) => <option key={entry.id} value={entry.id} disabled={colourStock(product, entry.id) === 0}>
                                            {ctx.lang === 'ar' ? entry.ar : entry.en}
                                        </option>)}
                                    </select>
                                </label>
                                <div className="field field-inline">
                                    <span className="field-label">{ctx.t('Quantity', 'الكمية')}</span>
                                    <Stepper qty={line.qty} max={Math.max(1, stock)} onChange={(qty) => ctx.setLine(index, { qty })} label={ctx.t('Quantity', 'الكمية')} />
                                </div>
                            </div>
                            {needsChoice ? <p className="stock stock-low">{ctx.t('Pick the colour and size for this piece.', 'اختار اللون والمقاس للقطعة دي.')}</p> : null}
                            {stock === 0 ? <p className="stock stock-out">{ctx.t('This variant is out of stock. Pick another size.', 'المقاس ده خلص. اختار مقاس تاني.')}</p> : null}
                            {stock > 0 && line.qty > stock ? <p className="stock stock-low">{ctx.t(`Only ${stock} left in this variant.`, `فاضل ${stock} بس في المقاس ده.`)}</p> : null}
                            <button type="button" className="link-clear" onClick={() => ctx.removeLine(index)}>{ctx.t('Remove', 'شيل')}</button>
                        </div>
                    </article>;
                })}
                <button type="button" className="link-more" onClick={() => ctx.go({ name: 'shop' })}>
                    <span aria-hidden="true">{ctx.lang === 'ar' ? '→' : '←'}</span> {ctx.t('Keep shopping', 'كمّل تسوق')}
                </button>
            </div>

            <aside className="summary">
                <h2 className="summary-title">{ctx.t('Summary', 'الملخص')}</h2>
                {live.length ? <div className="coupon">
                    <span className="field-label">{ctx.t('Running offer', 'عرض ساري')}</span>
                    {live.slice(0, 2).map((campaign) => <p className="note" key={campaign.id}>
                        {ctx.lang === 'ar' ? (campaign.title_ar || campaign.title_en) : (campaign.title_en || campaign.title_ar)}
                        {campaign.ends_at ? ' · ' + ctx.t('ends', 'لحد') + ' ' + new Date(campaign.ends_at).toLocaleDateString(ctx.lang === 'ar' ? 'ar-EG' : 'en-GB') : ''}
                    </p>)}
                </div> : null}
                <div className="sum-row"><span>{ctx.t('Subtotal', 'القطع')}</span><span>{money(quotedSubtotal, ctx.lang)}</span></div>
                {quotedDiscount > 0 ? <div className="sum-row sum-discount"><span>{ctx.t('Discount', 'خصم')}</span><span>-{money(quotedDiscount, ctx.lang)}</span></div> : null}
                <div className="sum-row"><span>{ctx.t('Shipping', 'الشحن')}</span><span>{quotedShipping === 0 ? ctx.t('Free', 'مجاني') : money(quotedShipping, ctx.lang)}</span></div>
                <div className="sum-row sum-total"><span>{ctx.t('Total', 'الإجمالي')}</span><span>{money(quotedTotal, ctx.lang)}</span></div>
                {!ctx.user ? <p className="note note-warn">{ctx.t('You need an account to complete the order. Sign in or create one at checkout.', 'محتاج حساب عشان تكمل الطلب. سجّل دخول أو اعمل حساب في صفحة الطلب.')}</p> : null}
                <button type="button" className="btn btn-primary btn-block" onClick={() => ctx.go({ name: 'checkout' })}>{ctx.t('Checkout', 'إتمام الطلب')}</button>
                <p className="note">{ctx.t(
                    `Free shipping over ${money(ctx.settings.freeShippingOver, ctx.lang)}. Cash on delivery across Egypt.`,
                    `شحن مجاني فوق ${money(ctx.settings.freeShippingOver, ctx.lang)}. الدفع عند الاستلام في كل مصر.`,
                )}</p>
            </aside>
        </div>
    </section>;
}
