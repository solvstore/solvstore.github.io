import React, { useEffect, useState } from 'react';
import { shop } from '../data/api';
import { orders as ordersApi, tracking } from '../data/remote';
import { dateLabel, money } from '../lib/format';
import { buildOrderMessage, waLink } from '../lib/whatsapp';
import { imagesFor } from '../lib/placeholder';
import { ProductCard, WhatsAppButton } from '../ui';
import type { Ctx, Order, OrderStatus } from '../types';

const statusLabels: Record<OrderStatus, { en: string; ar: string }> = {
    new: { en: 'Received', ar: 'اتسجل' },
    confirmed: { en: 'Confirmed', ar: 'اتأكد' },
    shipped: { en: 'Shipped', ar: 'اتشحن' },
    delivered: { en: 'Delivered', ar: 'اتسلّم' },
    cancelled: { en: 'Cancelled', ar: 'اتلغى' },
};

export function statusLabel(status: OrderStatus, lang: Ctx['lang']): string {
    return lang === 'ar' ? statusLabels[status].ar : statusLabels[status].en;
}

function OrderCard({ ctx, order }: { ctx: Ctx; order: Order }) {
    return <div className="order-card">
        <div className="order-head">
            <div>
                <p className="label">{ctx.t('Order', 'طلب')}</p>
                <p className="order-no">{order.orderNo}</p>
            </div>
            <span className={`status status-${order.status}`}>{statusLabel(order.status, ctx.lang)}</span>
        </div>
        <p className="muted">{dateLabel(order.createdAt, ctx.lang)} · {order.items.reduce((total, item) => total + item.qty, 0)} {ctx.t('pieces', 'قطع')}</p>
        <ul className="sum-lines">
            {order.items.map((item, index) => <li key={index}>
                <span>{item.qty} x {ctx.lang === 'ar' ? item.nameAr : item.nameEn} <span className="muted">/ {ctx.lang === 'ar' ? item.colourAr : item.colourEn} / {item.size}</span></span>
                <span>{money(item.price * item.qty, ctx.lang)}</span>
            </li>)}
        </ul>
        <div className="sum-row"><span>{ctx.t('Subtotal', 'القطع')}</span><span>{money(order.subtotal, ctx.lang)}</span></div>
        {order.discount > 0 ? <div className="sum-row sum-discount"><span>{ctx.t('Discount', 'خصم')} {order.couponCode}</span><span>-{money(order.discount, ctx.lang)}</span></div> : null}
        <div className="sum-row"><span>{ctx.t('Shipping', 'الشحن')}</span><span>{order.shipping === 0 ? ctx.t('Free', 'مجاني') : money(order.shipping, ctx.lang)}</span></div>
        <div className="sum-row sum-total"><span>{ctx.t('Total', 'الإجمالي')}</span><span>{money(order.total, ctx.lang)}</span></div>
        <p className="muted">{ctx.t('Delivering to', 'التوصيل إلى')}: {order.customer.name}, {order.customer.address}, {order.customer.area}, {order.customer.city}, {order.customer.gov}</p>
        <p className="muted">{ctx.t('Payment', 'الدفع')}: {order.payment === 'cod' ? ctx.t('Cash on delivery', 'عند الاستلام') : 'InstaPay'}</p>
    </div>;
}

export function ConfirmPage({ ctx, orderNo }: { ctx: Ctx; orderNo: string }) {
    const [order, setOrder] = useState<Order | null>(null);
    const [copied, setCopied] = useState(false);
    useEffect(() => {
        let cached: Order | null = null;
        try {
            const raw = sessionStorage.getItem('solv.lastOrder.v1');
            if (raw) cached = JSON.parse(raw) as Order;
        } catch {
            cached = null;
        }
        if (cached && cached.orderNo === orderNo) {
            setOrder(cached);
            return;
        }
        shop.listOrders().then((orders) => setOrder(orders.find((entry) => entry.orderNo === orderNo) || null));
    }, [orderNo]);

    if (!order) {
        return <section className="wrap page">
            <h1 className="page-title">{ctx.t('Order not found', 'الطلب مش موجود')}</h1>
            <button type="button" className="btn btn-primary" onClick={() => ctx.go({ name: 'shop' })}>{ctx.t('Back to shop', 'رجوع للمتجر')}</button>
        </section>;
    }

    const message = buildOrderMessage(order, ctx.lang);
    return <section className="wrap page">
        <p className="label">{ctx.t('Order placed', 'الطلب اتسجل')}</p>
        <h1 className="order-no-big">{order.orderNo}</h1>
        <p className="lede">{ctx.t(
            'Keep this number. Send the order on WhatsApp so the shop confirms it, then pay cash on delivery.',
            'احتفظ بالرقم ده. ابعت الطلب على واتساب عشان المحل يأكده، والدفع عند الاستلام.',
        )}</p>
        <div className="confirm-actions">
            <a className="btn btn-primary" href={waLink(ctx.settings.whatsapp, message)} target="_blank" rel="noreferrer">
                {ctx.t('Send order on WhatsApp', 'ابعت الطلب على واتساب')}
            </a>
            <button type="button" className="btn btn-ghost" onClick={() => {
                const clipboard = typeof navigator === 'undefined' ? undefined : navigator.clipboard;
                if (clipboard && clipboard.writeText) {
                    clipboard.writeText(message).then(() => setCopied(true)).catch(() => setCopied(false));
                }
            }}>{copied ? ctx.t('Copied', 'اتنسخ') : ctx.t('Copy order', 'انسخ الطلب')}</button>
            <button type="button" className="btn btn-ghost" onClick={() => ctx.go({ name: 'track' })}>{ctx.t('Track this order', 'تابع الطلب')}</button>
        </div>
        <OrderCard ctx={ctx} order={order} />
        <details className="copy-block">
            <summary>{ctx.t('Order text', 'نص الطلب')}</summary>
            <pre className="copy-box">{message}</pre>
        </details>
        <button type="button" className="link-more" onClick={() => ctx.go({ name: 'shop' })}>
            <span aria-hidden="true">{ctx.lang === 'ar' ? '→' : '←'}</span> {ctx.t('Keep shopping', 'كمّل تسوق')}
        </button>
    </section>;
}

export function TrackPage({ ctx }: { ctx: Ctx }) {
    const [orderNo, setOrderNo] = useState('');
    const [phone, setPhone] = useState('');
    const [result, setResult] = useState<any | null>(null);
    const [searched, setSearched] = useState(false);
    const [busy, setBusy] = useState(false);
    const [failed, setFailed] = useState(false);

    const [missing, setMissing] = useState(false);
    const [phoneError, setPhoneError] = useState(false);

    const find = async () => {
        if (!orderNo.trim() || !phone.trim()) {
            setMissing(true);
            setSearched(false);
            setResult(null);
            return;
        }
        // The phone has to be the whole number the order was placed with, not
        // the last digits of it.
        const digits = phone.replace(/[^\d]/g, '');
        if (!/^01[0125][0-9]{8}$/.test(digits)) {
            setMissing(true);
            setSearched(false);
            setResult(null);
            setFailed(false);
            setPhoneError(true);
            return;
        }
        setPhoneError(false);
        setMissing(false);
        setBusy(true);
        setFailed(false);
        try {
            const found = await tracking.find(orderNo, digits);
            setResult(found && found.found ? found : null);
        } catch {
            setResult(null);
            setFailed(true);
        } finally {
            setBusy(false);
            setSearched(true);
        }
    };

    const steps = Array.isArray(result && result.timeline) ? result.timeline : [];
    const lines = Array.isArray(result && result.items) ? result.items : [];
    const status = result ? String(result.status || 'new') : '';

    return <section className="wrap page">
        <p className="label">{ctx.t('Order tracking', 'تتبع الطلب')}</p>
        <h1 className="page-title">{ctx.t('Where is my order?', 'طلبي فين؟')}</h1>
        <p className="note">{ctx.t('Enter the order number and the phone you ordered with.', 'اكتب رقم الطلب والموبايل اللي طلبت بيه.')}</p>
        <div className="track-form">
            <label className="field">
                <span className="field-label">{ctx.t('Order number', 'رقم الطلب')}</span>
                <input className="input" value={orderNo} onChange={(event) => setOrderNo(event.target.value)} placeholder="SOLV-01001" />
            </label>
            <label className="field">
                <span className="field-label">{ctx.t('Phone on the order', 'الموبايل')}</span>
                <input className="input" value={phone} onChange={(event) => setPhone(event.target.value)} inputMode="tel" placeholder="01xxxxxxxxx" />
            </label>
            <button type="button" className="btn btn-primary" disabled={busy} onClick={find}>
                {busy ? ctx.t('Looking…', 'بيدوّر…') : ctx.t('Find order', 'دوّر على الطلب')}
            </button>
        </div>
        {missing ? <p className="note note-warn">{phoneError
            ? ctx.t('Write the full mobile number the order was placed with: 11 digits starting 01.', 'اكتب رقم الموبايل كامل اللي طلبت بيه: 11 رقم ويبدأ بـ 01.')
            : ctx.t('Write the order number and the phone first.', 'اكتب رقم الطلب والموبايل الأول.')}</p> : null}
        {searched && !result ? <p className="note note-warn">{failed
            ? ctx.t('That did not go through. Try again, or message us on WhatsApp.', 'محصلش حاجة. جرّب تاني أو كلّمنا على واتساب.')
            : ctx.t('No order with that number and phone.', 'مفيش طلب بالرقم والموبايل دول.')}</p> : null}
        {result ? <>
            <div className="track-head">
                <strong>{result.order_number || orderNo}</strong>
                <span className={`status status-${status}`}>{statusLabel(status as OrderStatus, ctx.lang)}</span>
            </div>
            {steps.length ? <div className="timeline">
                {steps.map((step: any, index: number) => <div key={index} className="step-dot is-on">
                    <span className="dot" />
                    <span>{statusLabel(String(step.status || step) as OrderStatus, ctx.lang)}{step.at ? ' · ' + new Date(step.at).toLocaleDateString(ctx.lang === 'ar' ? 'ar-EG' : 'en-GB') : ''}</span>
                </div>)}
            </div> : null}
            {lines.length ? <ul className="order-lines">
                {lines.map((line: any, index: number) => {
                    const item = ctx.products.find((entry) => entry.id === line.product_id);
                    const colour = item ? item.colours.find((entry) => entry.id === line.colour || entry.en.toLowerCase() === String(line.colour || '').toLowerCase() || entry.key === line.colour) : undefined;
                    const colourName = colour
                        ? (ctx.lang === 'ar' ? colour.ar : colour.en)
                        : (item && item.colours[0] ? (ctx.lang === 'ar' ? item.colours[0].ar : item.colours[0].en) : '');
                    const unit = Number(line.unit_price_egp || 0);
                    const lineDiscount = Number(line.discount_egp || 0);
                    return <li key={index}>
                        <span>
                            {line.qty || 1}× {ctx.lang === 'ar' ? (line.name_ar || line.name) : (line.name_en || line.name)}
                            {colourName ? ' — ' + colourName : ''}{line.size ? ' — ' + line.size : ''}
                        </span>
                        <span>
                            {money(unit, ctx.lang)}
                            {lineDiscount > 0 ? <span className="muted"> · {ctx.t('after', 'بعد')} {money(Number(line.line_total_egp || unit * (line.qty || 1)), ctx.lang)}</span> : null}
                        </span>
                    </li>;
                })}
            </ul> : null}
            <div className="track-totals">
                <span>{ctx.t('Subtotal', 'الإجمالي قبل الشحن')}: {money(Number(result.subtotal_egp || 0), ctx.lang)}</span>
                <span>{ctx.t('Shipping', 'الشحن')}: {money(Number(result.shipping_egp || 0), ctx.lang)}</span>
                {Number(result.discount_egp) > 0 ? <span className="track-discount">{ctx.t('Discount', 'الخصم')}: −{money(Number(result.discount_egp), ctx.lang)}</span> : null}
                <strong>{ctx.t('Total', 'الإجمالي')}: {money(Number(result.total_egp || 0), ctx.lang)}</strong>
            </div>
        </> : null}
    </section>;
}

export function SavedPage({ ctx }: { ctx: Ctx }) {
    const saved = ctx.products.filter((product) => ctx.favourites.includes(product.id));
    const recent = ctx.recent.map((id) => ctx.products.find((product) => product.id === id)).filter((product): product is NonNullable<typeof product> => Boolean(product));
    return <section className="wrap page">
        <p className="label">{ctx.t('Your list', 'قائمتك')}</p>
        <h1 className="page-title">{ctx.t('Saved pieces', 'القطع المحفوظة')}</h1>
        {saved.length === 0
            ? <div className="empty">
                <p>{ctx.t('Nothing saved yet. Tap the heart on a piece.', 'مفيش حاجة محفوظة. دوس على القلب في أي قطعة.')}</p>
                <button type="button" className="btn btn-primary" onClick={() => ctx.go({ name: 'shop' })}>{ctx.t('Shop the drop', 'تسوّق الدروب')}</button>
            </div>
            : <div className="grid">{saved.map((product) => <ProductCard key={product.id} ctx={ctx} product={product} />)}</div>}

        {recent.length > 0 ? <>
            <h2 className="section-title block">{ctx.t('Recently viewed', 'شوفتها قريب')}</h2>
            <div className="grid">{recent.map((product) => <ProductCard key={product.id} ctx={ctx} product={product} />)}</div>
        </> : null}
        <div className="block"><WhatsAppButton ctx={ctx} /></div>
    </section>;
}

export function orderImage(ctx: Ctx, productId: string, colourId: string): string {
    const product = ctx.products.find((entry) => entry.id === productId);
    if (!product) return '';
    const colour = product.colours.find((entry) => entry.id === colourId) || product.colours[0];
    return colour ? imagesFor(product, colour, ctx.lang)[0] : '';
}
