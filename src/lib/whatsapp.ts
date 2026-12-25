import { money } from './format';
import type { Lang, Order } from '../types';

export function waLink(phone: string, text: string): string {
    const digits = phone.replace(/[^\d]/g, '');
    return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

export function buildOrderMessage(order: Order, lang: Lang): string {
    const ar = lang === 'ar';
    const rows: string[] = [];
    rows.push(`${ar ? 'طلب جديد من SÖLV' : 'New SÖLV order'} - ${order.orderNo}`);
    rows.push('');
    order.items.forEach((item) => {
        const name = ar ? item.nameAr : item.nameEn;
        const colour = ar ? item.colourAr : item.colourEn;
        rows.push(`${item.qty} x ${name} / ${colour} / ${item.size} - ${money(item.price * item.qty, lang)}`);
    });
    rows.push('');
    rows.push(`${ar ? 'القطع' : 'Subtotal'}: ${money(order.subtotal, lang)}`);
    if (order.discount > 0) rows.push(`${ar ? 'خصم' : 'Discount'}${order.couponCode ? ` (${order.couponCode})` : ''}: -${money(order.discount, lang)}`);
    rows.push(`${ar ? 'الشحن' : 'Shipping'}: ${order.shipping === 0 ? (ar ? 'مجاني' : 'Free') : money(order.shipping, lang)}`);
    rows.push(`${ar ? 'الإجمالي' : 'Total'}: ${money(order.total, lang)}`);
    rows.push('');
    rows.push(`${ar ? 'الاسم' : 'Name'}: ${order.customer.name}`);
    rows.push(`${ar ? 'الموبايل' : 'Phone'}: ${order.customer.phone}`);
    rows.push(`${ar ? 'المحافظة' : 'Governorate'}: ${order.customer.gov}`);
    if (order.customer.city) rows.push(`${ar ? 'المدينة' : 'City'}: ${order.customer.city}`);
    if (order.customer.area) rows.push(`${ar ? 'المنطقة' : 'Area'}: ${order.customer.area}`);
    rows.push(`${ar ? 'العنوان' : 'Address'}: ${order.customer.address}`);
    if (order.customer.notes) rows.push(`${ar ? 'ملاحظات' : 'Notes'}: ${order.customer.notes}`);
    rows.push('');
    rows.push(`${ar ? 'طريقة الدفع' : 'Payment'}: ${order.payment === 'cod' ? (ar ? 'الدفع عند الاستلام' : 'Cash on delivery') : 'InstaPay'}`);
    return rows.join('\n');
}
