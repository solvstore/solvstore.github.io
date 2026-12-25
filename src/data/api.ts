// The single data module every page talks to.
//
// Today it is backed by the browser (local storage) so the whole store works
// with no server. Every method is async and returns plain JSON, so moving to
// PostgreSQL or Supabase means writing one more object with the same
// `ShopData` shape and changing the export at the bottom. Pages do not change.
//
// What a real backend has to do that this module cannot:
//  - keep the catalogue, stock, orders and coupons in one shared database
//    instead of one browser, so every visitor sees the same stock;
//  - run createOrder inside a transaction with row locks, so two customers
//    cannot buy the last piece at the same time (this module checks and
//    decrements stock locally, which is only correct for one browser);
//  - verify prices, coupon validity and stock on the server, never trusting
//    the amounts the browser sends;
//  - send the order to the owner (WhatsApp Cloud API or email) and store it.

import { makeOrderNo } from '../lib/format';
import type { CartLine, Category, Coupon, Customer, Order, OrderItem, Product, Review, Settings } from '../types';
import { seedCategories, seedCoupons, seedProducts, seedReviews, seedSettings } from './seed';
import { readJson, writeJson } from './storage';

const KEYS = {
    catalog: 'solv.catalog.v2',
    settings: 'solv.settings.v2',
    orders: 'solv.orders.v2',
    coupons: 'solv.coupons.v2',
    reviews: 'solv.reviews.v2',
};

type Catalog = { categories: Category[]; products: Product[]; seedVersion?: number };

// Bumped whenever the seeded catalogue changes, so a browser holding an older
// copy picks up the new pieces and photos instead of showing stale ones.
const SEED_VERSION = 5;
const SETTINGS_VERSION = 2;

function clone<T>(value: T): T {
    return JSON.parse(JSON.stringify(value)) as T;
}

function readCatalog(): Catalog {
    const saved = readJson<Catalog | null>(KEYS.catalog, null);
    if (!saved || !Array.isArray(saved.products) || !Array.isArray(saved.categories) || saved.seedVersion !== SEED_VERSION) {
        const fresh: Catalog = { seedVersion: SEED_VERSION, categories: clone(seedCategories), products: clone(seedProducts) };
        writeJson(KEYS.catalog, fresh);
        return fresh;
    }
    return saved;
}

function writeCatalog(catalog: Catalog): void {
    writeJson(KEYS.catalog, { ...catalog, seedVersion: SEED_VERSION });
}

function readSettings(): Settings {
    const saved = readJson<(Settings & { settingsVersion?: number }) | null>(KEYS.settings, null);
    if (!saved || saved.settingsVersion !== SETTINGS_VERSION) {
        const fresh = { ...clone(seedSettings), settingsVersion: SETTINGS_VERSION } as Settings;
        writeJson(KEYS.settings, fresh);
        return fresh;
    }
    return { ...seedSettings, ...saved };
}


function readOrders(): Order[] {
    const saved = readJson<Order[]>(KEYS.orders, []);
    return Array.isArray(saved) ? saved : [];
}

function readCoupons(): Coupon[] {
    const saved = readJson<Coupon[] | null>(KEYS.coupons, null);
    return Array.isArray(saved) ? saved : clone(seedCoupons);
}

function readReviews(): Review[] {
    const saved = readJson<Review[] | null>(KEYS.reviews, null);
    return Array.isArray(saved) ? saved : clone(seedReviews);
}

export function stockOf(product: Product, colourId: string, size: string): number {
    if (product.stockBySize && size in product.stockBySize) return product.stockBySize[size];
    if (product.stockBySize && Object.keys(product.stockBySize).length && !(size in product.stockBySize)) return 0;
    if (typeof product.stock === 'number') return product.stock;
    const variant = product.variants.find((entry) => entry.colourId === colourId && entry.size === size);
    return variant ? variant.stock : 0;
}

export function colourStock(product: Product, colourId: string): number {
    if (product.stockBySize) return Object.keys(product.stockBySize).reduce((total, size) => total + product.stockBySize![size], 0);
    if (typeof product.stock === 'number') return product.stock;
    return product.variants.filter((entry) => entry.colourId === colourId).reduce((total, entry) => total + entry.stock, 0);
}

export function totalStock(product: Product): number {
    if (product.stockBySize) return Object.keys(product.stockBySize).reduce((total, size) => total + product.stockBySize![size], 0);
    if (typeof product.stock === 'number') return product.stock;
    return product.variants.reduce((total, entry) => total + entry.stock, 0);
}

export type CheckoutInput = {
    items: CartLine[];
    customer: Customer;
    payment: 'cod' | 'instapay';
    couponCode: string;
};

export interface ShopData {
    listCategories: () => Promise<Category[]>;
    listProducts: () => Promise<Product[]>;
    getProduct: (id: string) => Promise<Product | null>;
    getSettings: () => Promise<Settings>;
    listOrders: () => Promise<Order[]>;
    findOrder: (orderNo: string, phone: string) => Promise<Order | null>;
    createOrder: (input: CheckoutInput) => Promise<Order>;
    checkCoupon: (code: string, subtotal: number) => Promise<{ ok: boolean; coupon: Coupon | null; reason: string }>;
    listReviews: (productId: string) => Promise<Review[]>;
    addReview: (review: Omit<Review, 'id' | 'createdAt'>) => Promise<Review[]>;
}

class OutOfStock extends Error {
    item: string;
    constructor(item: string) {
        super(`OUT_OF_STOCK:${item}`);
        this.item = item;
    }
}

export const shop: ShopData = {
    async listCategories() {
        return readCatalog().categories.sort((a, b) => a.order - b.order);
    },



    async listProducts() {
        return readCatalog().products;
    },

    async getProduct(id) {
        return readCatalog().products.find((product) => product.id === id) || null;
    },




    async getSettings() {
        return readSettings();
    },



    async listOrders() {
        return readOrders();
    },

    async findOrder(orderNo, phone) {
        const clean = orderNo.trim().toUpperCase();
        const digits = phone.replace(/[^\d]/g, '');
        const order = readOrders().find((entry) => entry.orderNo.toUpperCase() === clean);
        if (!order) return null;
        if (digits && order.customer.phone.replace(/[^\d]/g, '') !== digits) return null;
        return order;
    },

    async createOrder(input) {
        const catalog = readCatalog();
        const settings = readSettings();
        const items: OrderItem[] = [];
        const reserved: { variant: { stock: number }; qty: number }[] = [];
        let subtotal = 0;

        for (const line of input.items) {
            const product = catalog.products.find((entry) => entry.id === line.productId);
            if (!product) throw new OutOfStock(line.productId);
            const variant = product.variants.find((entry) => entry.colourId === line.colourId && entry.size === line.size);
            const colour = product.colours.find((entry) => entry.id === line.colourId);
            if (!variant || !colour || variant.stock < line.qty) {
                throw new OutOfStock(`${product.nameEn} / ${line.size}`);
            }
            reserved.push({ variant, qty: line.qty });
            items.push({
                productId: product.id,
                nameEn: product.nameEn,
                nameAr: product.nameAr,
                colourEn: colour.en,
                colourAr: colour.ar,
                colourHex: colour.hex,
                size: line.size,
                qty: line.qty,
                price: product.price,
            });
            subtotal += product.price * line.qty;
        }

        let discount = 0;
        let couponCode = '';
        if (input.couponCode) {
            const coupon = readCoupons().find((entry) => entry.code.toUpperCase() === input.couponCode.trim().toUpperCase());
            if (coupon && coupon.active && subtotal >= coupon.minSubtotal) {
                discount = coupon.type === 'percent' ? Math.round((subtotal * coupon.value) / 100) : Math.min(coupon.value, subtotal);
                couponCode = coupon.code;
                const coupons = readCoupons().map((entry) => (entry.id === coupon.id ? { ...entry, used: entry.used + 1 } : entry));
                writeJson(KEYS.coupons, coupons);
            }
        }

        const shipping = settings.freeShippingOver > 0 && subtotal - discount >= settings.freeShippingOver ? 0 : settings.shippingFee;
        const order: Order = {
            orderNo: makeOrderNo(),
            createdAt: new Date().toISOString(),
            items,
            subtotal,
            shipping,
            discount,
            total: subtotal - discount + shipping,
            couponCode,
            customer: input.customer,
            payment: input.payment,
            status: 'new',
        };

        // Stock is held down here. A real backend does this inside the same
        // transaction that writes the order.
        reserved.forEach((entry) => {
            entry.variant.stock = Math.max(0, entry.variant.stock - entry.qty);
        });
        writeCatalog(catalog);

        const orders = readOrders();
        orders.unshift(order);
        writeJson(KEYS.orders, orders);
        return order;
    },





    async checkCoupon(code, subtotal) {
        const clean = code.trim().toUpperCase();
        if (!clean) return { ok: false, coupon: null, reason: 'EMPTY' };
        const coupon = readCoupons().find((entry) => entry.code.toUpperCase() === clean);
        if (!coupon || !coupon.active) return { ok: false, coupon: null, reason: 'INVALID' };
        if (subtotal < coupon.minSubtotal) return { ok: false, coupon, reason: 'MIN' };
        return { ok: true, coupon, reason: 'OK' };
    },

    async listReviews(productId) {
        return readReviews().filter((review) => review.productId === productId);
    },

    async addReview(review) {
        const reviews = readReviews();
        reviews.unshift({ ...review, id: `r${Date.now().toString(36)}`, createdAt: new Date().toISOString() });
        writeJson(KEYS.reviews, reviews);
        return reviews;
    },



};

export { OutOfStock };
