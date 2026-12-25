import type { Lang } from '../types';

export function money(amount: number, lang: Lang): string {
    const value = Math.round(amount).toLocaleString('en-US');
    return lang === 'ar' ? `${value} ج.م` : `EGP ${value}`;
}

export function dateLabel(iso: string, lang: Lang): string {
    const date = new Date(iso);
    const day = date.toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    return day;
}

export function makeOrderNo(): string {
    const stamp = Date.now().toString(36).slice(-4).toUpperCase();
    const salt = Math.random().toString(36).slice(2, 4).toUpperCase();
    return `SV-${stamp}${salt}`;
}

export function discountFor(subtotal: number, coupon: { type: 'percent' | 'fixed'; value: number } | null): number {
    if (!coupon) return 0;
    const raw = coupon.type === 'percent' ? (subtotal * coupon.value) / 100 : coupon.value;
    return Math.max(0, Math.min(Math.round(raw), subtotal));
}

export function shippingFor(subtotal: number, fee: number, freeOver: number): number {
    if (subtotal <= 0) return 0;
    if (freeOver > 0 && subtotal >= freeOver) return 0;
    return fee;
}

export function phoneOk(phone: string): boolean {
    return /^(?:\+?20|0)?1[0125]\d{8}$/.test(phone.replace(/[\s-]/g, ''));
}


export function sizeLabel(size: string, lang: Lang): string {
    return lang === 'ar' && size === 'One size' ? 'مقاس واحد' : size;
}

export function slugOf(text: string): string {
    return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'piece';
}
