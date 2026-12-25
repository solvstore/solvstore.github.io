import { readJson, storage, writeJson } from '../data/storage';
import type { CartLine, Lang } from '../types';

const LANG = 'solv.lang.v1';
const CART = 'solv.cart.v2';
const FAV = 'solv.fav.v1';
const RECENT = 'solv.recent.v1';
const COUPON = 'solv.coupon.v1';
const THEME = 'solv.theme.v1';

export function loadLang(): Lang {
    return storage.get(LANG) === 'ar' ? 'ar' : 'en';
}

export function saveLang(lang: Lang): void {
    storage.set(LANG, lang);
}

export function loadCart(): CartLine[] {
    const cart = readJson<CartLine[]>(CART, []);
    return Array.isArray(cart) ? cart.filter((line) => line && line.productId && line.colourId && line.size) : [];
}

export function saveCart(cart: CartLine[]): void {
    writeJson(CART, cart);
}

export function loadFavourites(): string[] {
    const ids = readJson<string[]>(FAV, []);
    return Array.isArray(ids) ? ids : [];
}

export function saveFavourites(ids: string[]): void {
    writeJson(FAV, ids);
}

export function loadRecent(): string[] {
    const ids = readJson<string[]>(RECENT, []);
    return Array.isArray(ids) ? ids : [];
}

export function saveRecent(ids: string[]): void {
    writeJson(RECENT, ids);
}

export function loadCoupon(): string {
    return storage.get(COUPON) || '';
}

export function saveCoupon(code: string): void {
    storage.set(COUPON, code);
}

export function loadTheme(): 'light' | 'dark' {
    return storage.get(THEME) === 'dark' ? 'dark' : 'light';
}

export function saveTheme(theme: 'light' | 'dark'): void {
    storage.set(THEME, theme);
}
