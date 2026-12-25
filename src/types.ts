export type Lang = 'en' | 'ar';

export type Category = { id: string; en: string; ar: string; order: number };

export type Colour = { id: string; en: string; ar: string; hex: string; images: string[] };

export type Variant = { colourId: string; size: string; stock: number };

export type Product = {
    id: string;
    nameEn: string;
    nameAr: string;
    descEn: string;
    descAr: string;
    price: number;
    compareAt: number | null;
    categoryId: string;
    badge: 'new' | 'best' | null;
    active: boolean;
    createdAt: string;
    colours: Colour[];
    sizes: string[];
    variants: Variant[];
    stock?: number;
    stockBySize?: Record<string, number>;
    materialsEn: string;
    materialsAr: string;
    fitEn?: string;
    fitAr?: string;
    careEn?: string;
    careAr?: string;
};

export type CartLine = { productId: string; colourId: string; size: string; qty: number };

export type Customer = { name: string; phone: string; gov: string; city: string; area: string; address: string; notes: string };

export type OrderItem = { productId: string; nameEn: string; nameAr: string; colourEn: string; colourAr: string; colourHex: string; size: string; qty: number; price: number };

export type OrderStatus = 'new' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled';

export type Order = {
    orderNo: string;
    createdAt: string;
    items: OrderItem[];
    subtotal: number;
    shipping: number;
    discount: number;
    total: number;
    couponCode: string;
    customer: Customer;
    payment: 'cod' | 'instapay';
    status: OrderStatus;
    sample?: boolean;
};

export type Coupon = { id: string; code: string; type: 'percent' | 'fixed'; value: number; minSubtotal: number; active: boolean; used: number };

export type Review = { id: string; productId: string; name: string; rating: number; text: string; createdAt: string; sample?: boolean };

export type Settings = {
    shippingFee: number;
    freeShippingOver: number;
    whatsapp: string;
    phone?: string;
    instagram?: string;
    facebook?: string;
    tiktok?: string;
    bannerImage: string;
    bannerTitleEn: string;
    bannerTitleAr: string;
    bannerSubEn: string;
    bannerSubAr: string;
    announcementEn: string;
    announcementAr: string;
};


export type Route =
    | { name: 'home' }
    | { name: 'shop'; category?: string; q?: string }
    | { name: 'product'; id: string }
    | { name: 'cart' }
    | { name: 'checkout' }
    | { name: 'confirm'; orderNo: string }
    | { name: 'track' }
    | { name: 'saved' }
    | { name: 'account' }
    | { name: 'reset' }
    | { name: 'contact' }
    | { name: 'returns' }
    | { name: 'shipping' };

export type Ctx = {
    lang: Lang;
    t: (en: string, ar: string) => string;
    go: (route: Route) => void;
    setLang: (lang: Lang) => void;
    theme: 'light' | 'dark';
    setTheme: (theme: 'light' | 'dark') => void;
    products: Product[];
    categories: Category[];
    settings: Settings;
    cart: CartLine[];
    favourites: string[];
    recent: string[];
    addToCart: (productId: string, colourId: string, size: string, qty: number) => void;
    setLine: (index: number, patch: Partial<CartLine>) => void;
    removeLine: (index: number) => void;
    clearCart: () => void;
    toggleFavourite: (productId: string) => void;
    markViewed: (productId: string) => void;
    reload: () => Promise<void>;
    user: { id: string; email: string } | null;
    signIn: (email: string, password: string) => Promise<void>;
    signUp: (email: string, password: string, data?: { name?: string; phone?: string }) => Promise<void>;
    signOutUser: () => Promise<void>;
};
