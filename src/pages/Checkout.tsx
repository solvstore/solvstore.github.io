import React, { useEffect, useState } from 'react';
import { OutOfStock, shop, stockOf } from '../data/api';
import { quote as quoteApi, orders as ordersApi } from '../data/remote';
import { governorates } from '../lib/eg';
import { money, phoneOk, shippingFor } from '../lib/format';
import { buildOrderMessage, waLink } from '../lib/whatsapp';
import type { Ctx, Order } from '../types';

export function CheckoutPage({ ctx }: { ctx: Ctx }) {
    const [name, setName] = useState('');
    const [phone, setPhone] = useState('');
    const [gov, setGov] = useState('');
    const [city, setCity] = useState('');
    const [area, setArea] = useState('');
    const [address, setAddress] = useState('');
    const [notes, setNotes] = useState('');
    const [payment, setPayment] = useState<'cod' | 'instapay'>('cod');
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [failure, setFailure] = useState('');
    const [busy, setBusy] = useState(false);
    const discount = 0;
    const [serverQuote, setServerQuote] = useState<any | null>(null);

    const lines = ctx.cart.map((line) => {
        const product = ctx.products.find((entry) => entry.id === line.productId);
        const colour = product ? product.colours.find((entry) => entry.id === line.colourId) : undefined;
        return product && colour ? { line, product, colour } : null;
    }).filter((entry): entry is NonNullable<typeof entry> => Boolean(entry));

    const subtotal = lines.reduce((total, entry) => total + entry.product.price * entry.line.qty, 0);

    useEffect(() => {
        let alive = true;
        const items = ctx.cart.map((line) => ({ productId: line.productId, qty: line.qty, colour: line.colourId, size: line.size }));
        if (!items.length) { setServerQuote(null); return; }
        quoteApi.get(items).then((result) => { if (alive) setServerQuote(result); });
        return () => { alive = false; };
    }, [JSON.stringify(ctx.cart)]);
    const shipping = serverQuote && serverQuote.shipping_egp !== undefined ? Number(serverQuote.shipping_egp) : shippingFor(subtotal, ctx.settings.shippingFee, ctx.settings.freeShippingOver);
    const quotedSubtotal = serverQuote && serverQuote.subtotal_egp !== undefined ? Number(serverQuote.subtotal_egp) : subtotal;
    const quotedDiscount = serverQuote && serverQuote.discount_egp !== undefined ? Number(serverQuote.discount_egp) : 0;
    const total = serverQuote && serverQuote.total_egp !== undefined ? Number(serverQuote.total_egp) : Math.max(0, quotedSubtotal - quotedDiscount + shipping);

    const submit = async () => {
        const next: Record<string, string> = {};
        if (name.trim().length < 2) next.name = ctx.t('Enter your full name', 'اكتب اسمك بالكامل');
        if (!phoneOk(phone)) next.phone = ctx.t('Enter a valid Egyptian mobile number', 'اكتب رقم موبايل مصري صح');
        if (!gov) next.gov = ctx.t('Choose your governorate', 'اختار المحافظة');
        if (city.trim().length < 2) next.city = ctx.t('Enter your city or district', 'اكتب المدينة أو الحي');
        if (address.trim().length < 6) next.address = ctx.t('Enter the street, building and floor', 'اكتب الشارع ورقم العمارة والدور');
        setErrors(next);
        if (Object.keys(next).length > 0) return;
        if (lines.length === 0 && ctx.cart.length > 0) {
        return <section className="wrap page">
            <h1 className="page-title">{ctx.t('Finish your cart first', 'كمّل السلة الأول')}</h1>
            <p className="note">{ctx.t('One piece in your cart still needs a colour and a size.', 'في قطعة في السلة محتاجة لون ومقاس.')}</p>
            <button type="button" className="btn btn-primary" onClick={() => ctx.go({ name: 'cart' })}>{ctx.t('Back to the cart', 'رجوع للسلة')}</button>
        </section>;
    }

    if (lines.length === 0) {
            ctx.go({ name: 'cart' });
            return;
        }
        const stale = lines.find((entry) => stockOf(entry.product, entry.line.colourId, entry.line.size) < entry.line.qty);
        if (stale) {
            setFailure(ctx.t('A piece in your cart is no longer available in that size. Check the cart.', 'في قطعة في السلة مش متوفرة بالمقاس ده. راجع السلة.'));
            return;
        }
        setBusy(true);
        setFailure('');
        try {
            const placed = await ordersApi.place({
                items: lines.map((entry) => ({
                    productId: entry.product.id,
                    colourKey: entry.colour.id.indexOf(entry.product.id + '-') === 0 ? entry.colour.id.slice(entry.product.id.length + 1) : entry.colour.en.toLowerCase(),
                    size: entry.line.size,
                    qty: entry.line.qty,
                })),
                customer: {
                    name: name.trim(),
                    phone: phone.trim(),
                    email: ctx.user ? ctx.user.email : '',
                    governorate: gov,
                    address: [area.trim(), city.trim(), address.trim()].filter(Boolean).join(', '),
                    notes: notes.trim(),
                },
            });
            const row: any = (placed as any).raw || {};
            const serverRow = Array.isArray(row) ? row[0] : row;
            const serverItems = Array.isArray(serverRow && serverRow.items) ? serverRow.items : null;
            const saved: Order = {
                orderNo: placed.orderNumber,
                createdAt: serverRow && serverRow.created_at ? String(serverRow.created_at) : new Date().toISOString(),
                items: serverItems
                    ? serverItems.map((line: any) => ({
                        productId: line.product_id || '',
                        nameEn: line.name_en || line.name || '',
                        nameAr: line.name_ar || line.name_en || line.name || '',
                        colourEn: line.colour || '',
                        colourAr: line.colour || '',
                        colourHex: '#142B49',
                        size: line.size || '',
                        qty: Number(line.qty) || 1,
                        price: Number(line.line_total_egp || line.unit_price_egp || 0),
                    }))
                    : lines.map((entry) => ({
                        productId: entry.product.id,
                        nameEn: entry.product.nameEn,
                        nameAr: entry.product.nameAr,
                        colourEn: entry.colour.en,
                        colourAr: entry.colour.ar,
                        colourHex: entry.colour.hex,
                        size: entry.line.size,
                        qty: entry.line.qty,
                        price: entry.product.price * entry.line.qty,
                    })),
                subtotal: Number(serverRow && serverRow.subtotal_egp) || subtotal,
                shipping: serverRow && serverRow.shipping_egp !== undefined ? Number(serverRow.shipping_egp) : shipping,
                discount: Number(serverRow && serverRow.discount_egp) || 0,
                total: placed.total === null ? total : placed.total,
                couponCode: '',
                customer: { name: name.trim(), phone: phone.trim(), gov, city: city.trim(), area: area.trim(), address: address.trim(), notes: notes.trim() },
                payment,
                status: 'new',
            };
            try {
                sessionStorage.setItem('solv.lastOrder.v1', JSON.stringify(saved));
            } catch {
                /* the confirmation screen falls back to the order number alone */
            }
            ctx.clearCart();
            await ctx.reload();
            const message = buildOrderMessage(saved, ctx.lang);
            try {
                window.open(waLink(ctx.settings.whatsapp, message), '_blank');
            } catch {
                // The confirmation screen carries the same text.
            }
            ctx.go({ name: 'confirm', orderNo: saved.orderNo });
        } catch (error) {
            if (error instanceof OutOfStock) {
                setFailure(ctx.t(`Out of stock: ${error.item}. Adjust the cart and try again.`, `خلص من المخزن: ${error.item}. عدّل السلة وجرب تاني.`));
            } else {
                setFailure(ctx.t('The order could not be saved. Try again.', 'الطلب ماتحفظش. جرب تاني.'));
            }
        } finally {
            setBusy(false);
        }
    };

    if (!ctx.user) {
        return <section className="wrap page">
            <h1 className="page-title">{ctx.t('Sign in to order', 'سجّل دخول عشان تطلب')}</h1>
            <div className="empty">
                <p>{ctx.t('Orders are tied to your account so you can follow them any time.', 'الطلبات بتتربط بحسابك عشان تقدر تتابعها في أي وقت.')}</p>
                <button type="button" className="btn btn-primary" onClick={() => ctx.go({ name: 'account' })}>{ctx.t('Sign in or create an account', 'دخول أو حساب جديد')}</button>
            </div>
        </section>;
    }

    if (lines.length === 0) {
        return <section className="wrap page">
            <h1 className="page-title">{ctx.t('Checkout', 'إتمام الطلب')}</h1>
            <div className="empty">
                <p>{ctx.t('There is nothing to check out.', 'مفيش حاجة للإتمام.')}</p>
                <button type="button" className="btn btn-primary" onClick={() => ctx.go({ name: 'shop' })}>{ctx.t('Shop the drop', 'تسوّق الدروب')}</button>
            </div>
        </section>;
    }

    return <section className="wrap page">
        <div className="page-head">
            <h1 className="page-title">{ctx.t('Checkout', 'إتمام الطلب')}</h1>
            <button type="button" className="link-clear" onClick={() => ctx.go({ name: 'cart' })}>{ctx.t('Back to cart', 'رجوع للسلة')}</button>
        </div>

        <div className="checkout-layout">
            <div className="form">
                <h2 className="form-title">{ctx.t('Delivery details', 'بيانات التوصيل')}</h2>
                <label className="field">
                    <span className="field-label">{ctx.t('Full name', 'الاسم بالكامل')}</span>
                    <input className={errors.name ? 'input is-bad' : 'input'} value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" />
                    {errors.name ? <span className="err">{errors.name}</span> : null}
                </label>
                <div className="form-row">
                    <label className="field">
                        <span className="field-label">{ctx.t('Mobile number', 'رقم الموبايل')}</span>
                        <input className={errors.phone ? 'input is-bad' : 'input'} value={phone} onChange={(event) => setPhone(event.target.value)} inputMode="tel" placeholder="01xxxxxxxxx" autoComplete="tel" />
                        {errors.phone ? <span className="err">{errors.phone}</span> : null}
                    </label>
                    <label className="field">
                        <span className="field-label">{ctx.t('Governorate', 'المحافظة')}</span>
                        <select className={errors.gov ? 'input is-bad' : 'input'} value={gov} onChange={(event) => setGov(event.target.value)}>
                            <option value="">{ctx.t('Choose', 'اختار')}</option>
                            {governorates.map((entry) => <option key={entry.en} value={ctx.lang === 'ar' ? entry.ar : entry.en}>
                                {ctx.lang === 'ar' ? entry.ar : entry.en}
                            </option>)}
                        </select>
                        {errors.gov ? <span className="err">{errors.gov}</span> : null}
                    </label>
                </div>
                <div className="form-row">
                    <label className="field">
                        <span className="field-label">{ctx.t('City / district', 'المدينة / الحي')}</span>
                        <input className={errors.city ? 'input is-bad' : 'input'} value={city} onChange={(event) => setCity(event.target.value)} />
                        {errors.city ? <span className="err">{errors.city}</span> : null}
                    </label>
                    <label className="field">
                        <span className="field-label">{ctx.t('Area / landmark', 'المنطقة / علامة مميزة')}</span>
                        <input className="input" value={area} onChange={(event) => setArea(event.target.value)} />
                    </label>
                </div>
                <label className="field">
                    <span className="field-label">{ctx.t('Detailed address', 'العنوان بالتفصيل')}</span>
                    <textarea className={errors.address ? 'input area is-bad' : 'input area'} rows={3} value={address} onChange={(event) => setAddress(event.target.value)} placeholder={ctx.t('Street, building, floor, apartment', 'الشارع، رقم العمارة، الدور، الشقة')} />
                    {errors.address ? <span className="err">{errors.address}</span> : null}
                </label>
                <label className="field">
                    <span className="field-label">{ctx.t('Notes (optional)', 'ملاحظات (اختياري)')}</span>
                    <textarea className="input area" rows={2} value={notes} onChange={(event) => setNotes(event.target.value)} />
                </label>

                <h2 className="form-title">{ctx.t('Payment', 'الدفع')}</h2>
                <div className="pay-options">
                    <button type="button" className={payment === 'cod' ? 'pay is-on' : 'pay'} onClick={() => setPayment('cod')}>
                        <span className="pay-title">{ctx.t('Cash on delivery', 'الدفع عند الاستلام')}</span>
                        <span className="pay-sub">{ctx.t('Pay the courier when it arrives.', 'تدفع للمندوب لما يوصلك.')}</span>
                    </button>
                    <button type="button" className={payment === 'instapay' ? 'pay is-on' : 'pay'} onClick={() => setPayment('instapay')}>
                        <span className="pay-title">InstaPay</span>
                        <span className="pay-sub">{ctx.t('We send the transfer details on WhatsApp after the order.', 'بنبعت بيانات التحويل على واتساب بعد الطلب.')}</span>
                    </button>
                </div>
                {failure ? <p className="err err-block">{failure}</p> : null}
            </div>

            <aside className="summary">
                <h2 className="summary-title">{ctx.t('Order summary', 'ملخص الطلب')}</h2>
                <ul className="sum-lines">
                    {lines.map(({ line, product, colour }) => <li key={`${line.productId}-${line.colourId}-${line.size}`}>
                        <span className="sum-line-name">
                            {line.qty} x {ctx.lang === 'ar' ? product.nameAr : product.nameEn}
                            <span className="muted"> / {ctx.lang === 'ar' ? colour.ar : colour.en} / {line.size}</span>
                        </span>
                        <span>{money(product.price * line.qty, ctx.lang)}</span>
                    </li>)}
                </ul>
                <div className="sum-row"><span>{ctx.t('Subtotal', 'القطع')}</span><span>{money(quotedSubtotal, ctx.lang)}</span></div>
                {quotedDiscount > 0 ? <div className="sum-row sum-discount"><span>{ctx.t('Discount', 'خصم')}</span><span>-{money(quotedDiscount, ctx.lang)}</span></div> : null}
                <div className="sum-row"><span>{ctx.t('Shipping', 'الشحن')}</span><span>{shipping === 0 ? ctx.t('Free', 'مجاني') : money(shipping, ctx.lang)}</span></div>
                <div className="sum-row sum-total"><span>{ctx.t('Total', 'الإجمالي')}</span><span>{money(total, ctx.lang)}</span></div>
                <button type="button" className="btn btn-primary btn-block" onClick={submit} disabled={busy}>
                    {busy ? ctx.t('Placing order', 'بيتسجل') : ctx.t('Place order', 'أكّد الطلب')}
                </button>
                <p className="note">{ctx.t(
                    'The order is saved here and opens in WhatsApp so it reaches the shop. Cash on delivery unless you picked InstaPay.',
                    'الطلب بيتسجل هنا ويفتح في واتساب عشان يوصل للمحل. الدفع عند الاستلام إلا لو اخترت إنستا باي.',
                )}</p>
            </aside>
        </div>
    </section>;
}
