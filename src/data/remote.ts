// Everything that talks to the live Supabase project lives here: the public
// catalogue, customer accounts and orders. Only the publishable key is in
// this file; it is safe to ship in the browser.

import type { Category, Product } from '../types';

export const SUPABASE_URL = 'https://uxbebtoqbdqpfanvbjpm.supabase.co';
const KEY = 'sb_publishable_wL5ySqDuHJY2tCcW_uK9xg_hY7J_8qx';
const SESSION_KEY = 'solv.session.v1';

export type SessionUser = { id: string; email: string };
type Session = { access_token: string; refresh_token: string; expires_at: number; user: SessionUser };

function readSession(): Session | null {
    try {
        const raw = localStorage.getItem(SESSION_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw) as Session;
        return parsed && parsed.access_token ? parsed : null;
    } catch {
        return null;
    }
}

function writeSession(session: Session | null): void {
    try {
        if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
        else localStorage.removeItem(SESSION_KEY);
    } catch {
        /* storage may be unavailable; the session simply will not persist */
    }
}

function sessionFromToken(json: any): Session {
    const user = json.user || {};
    const expires = typeof json.expires_in === 'number' ? json.expires_in : 3600;
    return {
        access_token: json.access_token,
        refresh_token: json.refresh_token || '',
        expires_at: Date.now() + (expires - 60) * 1000,
        user: { id: user.id || '', email: user.email || '' },
    };
}

export async function request(path: string, options: { method?: string; body?: unknown; token?: string | null; headers?: Record<string, string> } = {}) {
    const headers: Record<string, string> = {
        apikey: KEY,
        Authorization: 'Bearer ' + (options.token || KEY),
        'Content-Type': 'application/json',
    };
    Object.assign(headers, options.headers || {});
    const response = await fetch(SUPABASE_URL + path, {
        method: options.method || 'GET',
        headers,
        body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
    const text = await response.text();
    let data: any = null;
    try {
        data = text ? JSON.parse(text) : null;
    } catch {
        data = text;
    }
    if (!response.ok) {
        const message = (data && (data.message || data.error_description || data.msg || data.error)) || 'HTTP ' + response.status;
        const error = new Error(String(message));
        (error as any).status = response.status;
        (error as any).data = data;
        throw error;
    }
    return data;
}

export async function authToken(): Promise<string | null> {
    let session = readSession();
    if (!session) return null;
    if (Date.now() > session.expires_at && session.refresh_token) {
        try {
            const json = await request('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: session.refresh_token } });
            session = sessionFromToken(json);
            writeSession(session);
        } catch {
            writeSession(null);
            return null;
        }
    }
    return session.access_token;
}

export const profiles = {
    async get(id: string): Promise<{ email?: string; name?: string; phone?: string } | null> {
        const token = await authToken();
        if (!token) return null;
        const rows = (await request('/rest/v1/profiles?select=email,name,phone&id=eq.' + encodeURIComponent(id), { token })) as any[];
        return Array.isArray(rows) && rows.length ? rows[0] : null;
    },

    async save(id: string, email: string | undefined, patch: { name: string; phone: string }): Promise<void> {
        const token = await authToken();
        if (!token) throw new Error('NO_SESSION');
        await request('/rest/v1/profiles', {
            method: 'POST', token,
            body: [{ id, email: email || null, ...patch }],
            headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
        });
    },
};

export const auth = {
    session(): SessionUser | null {
        const session = readSession();
        return session ? session.user : null;
    },

    async signUp(email: string, password: string, data?: { name?: string; phone?: string }): Promise<SessionUser> {
        const body: Record<string, any> = { email, password };
        if (data && (data.name || data.phone)) body.data = data;
        const json = await request('/auth/v1/signup', { method: 'POST', body });
        if (json && json.access_token) {
            const session = sessionFromToken(json);
            writeSession(session);
            return session.user;
        }
        return auth.signIn(email, password);
    },

    async signIn(email: string, password: string): Promise<SessionUser> {
        const json = await request('/auth/v1/token?grant_type=password', { method: 'POST', body: { email, password } });
        const session = sessionFromToken(json);
        writeSession(session);
        return session.user;
    },

    async signOut(): Promise<void> {
        const token = await authToken();
        writeSession(null);
        if (token) {
            try {
                await request('/auth/v1/logout', { method: 'POST', token });
            } catch {
                /* the local session is already gone */
            }
        }
    },

    async recover(email: string, redirectTo?: string): Promise<void> {
        const body: Record<string, any> = { email };
        if (redirectTo) body.redirect_to = redirectTo;
        await request('/auth/v1/recover', { method: 'POST', body });
    },

    async updatePassword(password: string, accessToken?: string): Promise<void> {
        const token = accessToken || (await authToken());
        if (!token) throw new Error('NO_SESSION');
        await request('/auth/v1/user', { method: 'PUT', body: { password }, token });
    },

    recoveryToken(): string | null {
        const raw = String(window.location.hash || '') + String(window.location.search || '');
        const match = raw.match(/access_token=([^&]+)/);
        return match ? decodeURIComponent(match[1]) : null;
    },

    // The reset link carries a one-time session in the fragment; use it to set
    // the new password, then keep it as the customer's session.
    async completeRecovery(password: string): Promise<SessionUser> {
        const params = new URLSearchParams(String(window.location.hash || '').replace(/^#/, ''));
        const access = params.get('access_token');
        const refresh = params.get('refresh_token') || '';
        if (!access) throw new Error('NO_TOKEN');
        await request('/auth/v1/user', { method: 'PUT', body: { password }, token: access });
        const me = await request('/auth/v1/user', { token: access });
        writeSession({ access_token: access, refresh_token: refresh, expires_at: Date.now() + 3500 * 1000, user: { id: me.id, email: me.email } });
        return { id: me.id, email: me.email };
    },
};

type ProductRow = {
    id: string;
    name_en: string;
    name_ar: string;
    description_en?: string;
    description_ar?: string;
    price_egp: number;
    compare_at_egp?: number | null;
    category?: string;
    colours?: { key?: string; en: string; ar: string; hex: string; images?: string[] }[];
    sizes?: string[];
    stock?: number;
    stock_by_size?: Record<string, number> | null;
    images?: string[];
    active?: boolean;
    created_at?: string;
};

// Per-size stock, when the owner has set it. Empty or missing means the piece
// still runs on its single stock number.
function readStockBySize(raw: any): Record<string, number> | undefined {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
    const out: Record<string, number> = {};
    Object.keys(raw).forEach((size) => {
        const value = Number(raw[size]);
        if (isFinite(value)) out[size] = value;
    });
    return Object.keys(out).length ? out : undefined;
}

export function mapProduct(row: ProductRow): Product {
    const rawColours = row.colours && row.colours.length ? row.colours : [{ key: 'default', en: 'Default', ar: 'افتراضي', hex: '#142B49', images: row.images || [] }];
    // Photos now live in Supabase Storage; the row-level list is the migrated
    // one, so a single-colour piece uses it whenever the colour still points at
    // the old copies.
    const onStorage = (list?: string[]) => !!list && list.some((src) => src.indexOf('/storage/v1/object/public/') >= 0);
    const colours = rawColours.map((colour, index) => {
        const own = colour.images && colour.images.length ? colour.images : [];
        const useRow = rawColours.length === 1 && row.images && row.images.length && !onStorage(own);
        return {
            id: row.id + '-' + (colour.key || index),
            en: colour.en,
            ar: colour.ar,
            hex: colour.hex,
            images: useRow ? row.images! : (own.length ? own : (row.images || [])),
        };
    });
    const sizes = row.sizes && row.sizes.length ? row.sizes : ['One size'];
    const variants = colours.reduce((all, colour) => all.concat(sizes.map((size) => ({ colourId: colour.id, size, stock: row.stock || 0 }))), [] as { colourId: string; size: string; stock: number }[]);
    return {
        id: row.id,
        nameEn: row.name_en,
        nameAr: row.name_ar,
        descEn: row.description_en || '',
        descAr: row.description_ar || '',
        price: Number(row.price_egp) || 0,
        compareAt: row.compare_at_egp ? Number(row.compare_at_egp) : null,
        categoryId: row.category || 'hoodies',
        badge: null,
        active: row.active !== false,
        createdAt: row.created_at || new Date().toISOString(),
        colours,
        sizes,
        variants,
        stock: Number(row.stock) || 0,
        stockBySize: readStockBySize(row.stock_by_size),
        materialsEn: '',
        materialsAr: '',
    } as Product;
}

const CATEGORY_LABELS: Record<string, { en: string; ar: string }> = {
    hoodies: { en: 'Hoodies', ar: 'هوديز' },
    crewnecks: { en: 'Crewnecks', ar: 'سويت شيرت' },
    jackets: { en: 'Jackets', ar: 'جاكيت' },
    tees: { en: 'Tees', ar: 'تيشيرتات' },
    shirts: { en: 'Shirts', ar: 'قمصان' },
    overshirts: { en: 'Overshirts', ar: 'أوفرشيرت وشاكيت' },
    polo: { en: 'Polo', ar: 'بولو' },
    'longsleeve-tees': { en: 'Long-sleeve tees', ar: 'تيشيرتات بكم' },
    pants: { en: 'Pants', ar: 'بناطيل' },
};

export function categoriesFrom(products: Product[]): Category[] {
    const seen: string[] = [];
    products.forEach((product) => { if (seen.indexOf(product.categoryId) === -1) seen.push(product.categoryId); });
    return seen.map((id, index) => {
        const label = CATEGORY_LABELS[id] || { en: id.charAt(0).toUpperCase() + id.slice(1), ar: id };
        return { id, en: label.en, ar: label.ar, order: index + 1 };
    });
}

export const catalogue = {
    async list(): Promise<Product[]> {
        const rows = await request('/rest/v1/products?select=*&active=eq.true&order=sort_order.asc');
        return (rows as ProductRow[]).map(mapProduct);
    },
};

export type OrderLineInput = { productId: string; colourKey: string; size: string; qty: number };

export type PlaceOrderInput = {
    items: OrderLineInput[];
    customer: { name: string; phone: string; email: string; governorate: string; address: string; notes: string };
};

export type PlacedOrder = { orderNumber: string; total: number | null; raw: any };

// Owner-editable settings, one row (id = 1). Falls back to the embedded defaults
// when the row or the network is missing.
export const siteSettings = {
    async load(): Promise<Record<string, any> | null> {
        try {
            const rows = await request('/rest/v1/settings?select=*&id=eq.1');
            return Array.isArray(rows) ? (rows[0] || null) : null;
        } catch {
            return null;
        }
    },
};

// Server quote: the same pricing logic place_order uses, so the cart cannot
// show one number and the order charge another.
export const quote = {
    async get(items: { productId: string; qty: number; colour: string; size: string }[]): Promise<any | null> {
        try {
            const raw = await request('/rest/v1/rpc/quote_order', {
                method: 'POST',
                body: { p_items: items.map((line) => ({ product_id: line.productId, qty: line.qty, colour: line.colour, size: line.size })) },
            });
            return Array.isArray(raw) ? (raw[0] || null) : raw;
        } catch {
            return null;
        }
    },
};

// Live campaigns. RLS already returns only the ones running now; the discount
// itself is applied by the server when the order is placed.
export const campaigns = {
    async list(): Promise<any[]> {
        const rows = await request('/rest/v1/campaigns?select=*');
        return Array.isArray(rows) ? (rows as any[]) : [];
    },
};

// Reviews: customers submit through the RPC (a plain insert is refused by RLS)
// and read back only what the owner has approved.
export const reviews = {
    async list(productId: string): Promise<{ rating: number; body: string; created_at: string }[]> {
        const rows = await request('/rest/v1/reviews?select=rating,body,created_at&product_id=eq.' + encodeURIComponent(productId) + '&order=created_at.desc');
        return Array.isArray(rows) ? (rows as any[]) : [];
    },

    async submit(productId: string, rating: number, body: string): Promise<void> {
        const token = await authToken();
        if (!token) throw new Error('NO_SESSION');
        await request('/rest/v1/rpc/submit_review', { method: 'POST', token, body: { p_product_id: productId, p_rating: rating, p_body: body } });
    },
};

// Public order tracking: the RPC checks the order number against the phone,
// so the browser never reads the orders table for this.
export const tracking = {
    async find(orderNumber: string, phone: string): Promise<any> {
        const raw = await request('/rest/v1/rpc/track_order', {
            method: 'POST',
            body: { p_order_number: orderNumber.trim(), p_phone: phone.trim() },
        });
        return Array.isArray(raw) ? (raw[0] || null) : raw;
    },
};

// Best sellers come from real order data, never from a guess. While the shop
// has no such ranking the call answers nothing and the home row stays hidden.
export const bestSellers = {
    async list(limit = 8): Promise<string[]> {
        try {
            const raw = await request('/rest/v1/rpc/best_sellers', { method: 'POST', body: { p_limit: limit } });
            if (!Array.isArray(raw)) return [];
            return raw
                .map((row: any) => (typeof row === 'string' ? row : row && (row.product_id || row.id)))
                .filter((id: any) => typeof id === 'string' && id.length > 0)
                .slice(0, limit);
        } catch {
            return [];
        }
    },
};

// Newsletter: anon may only call the RPC, never insert into the table directly.
export const newsletter = {
    async subscribe(email: string): Promise<boolean> {
        const clean = email.trim().toLowerCase();
        // Refuse anything that is not a plausible address before it reaches the
        // server, and never report success for an answer that was not true.
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(clean)) throw new Error('BAD_EMAIL');
        const result = await request('/rest/v1/rpc/subscribe', { method: 'POST', body: { p_email: clean } });
        return result === true;
    },
};

// The server recomputes every price, forces status "new" and applies shipping.
export const orders = {
    async place(input: PlaceOrderInput): Promise<PlacedOrder> {
        const token = await authToken();
        if (!token) throw new Error('NO_SESSION');
        const body = {
            p_items: input.items.map((line) => ({ product_id: line.productId, colour: line.colourKey, size: line.size, qty: line.qty })),
            p_customer_name: input.customer.name,
            p_customer_phone: input.customer.phone,
            p_customer_email: input.customer.email,
            p_governorate: input.customer.governorate,
            p_address: input.customer.address,
            p_notes: input.customer.notes,
        };
        const raw = await request('/rest/v1/rpc/place_order', { method: 'POST', body, token });
        const row = Array.isArray(raw) ? raw[0] : raw;
        const orderNumber = row && (row.order_number || row.order_no || row.number || row.place_order);
        const total = row && (row.total_egp || row.total || null);
        return { orderNumber: orderNumber ? String(orderNumber) : '', total: total === null ? null : Number(total), raw };
    },

    async mine() {
        // No client-side filter: row level security already limits this to the
        // signed-in customer's own orders.
        const token = await authToken();
        if (!token) return [];
        return (await request('/rest/v1/orders?select=*&order=created_at.desc', { token })) as any[];
    },
};
