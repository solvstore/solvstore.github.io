import React, { useEffect, useState } from 'react';
import { shop, stockOf } from './data/api';
import { auth, catalogue, categoriesFrom, profiles, siteSettings } from './data/remote';
import { loadCart, loadFavourites, loadLang, loadRecent, loadTheme, saveCart, saveFavourites, saveLang, saveRecent, saveTheme } from './lib/local';
import { Footer, Header, ScrollTop } from './ui';
import { Home } from './pages/Home';
import { Shop } from './pages/Shop';
import { ProductPage } from './pages/Product';
import { CartPage } from './pages/Cart';
import { CheckoutPage } from './pages/Checkout';
import { ConfirmPage, SavedPage, TrackPage } from './pages/Misc';
import { AccountPage } from './pages/Account';
import { ResetPage } from './pages/Reset';
import { ContactPage } from './pages/Contact';
import { ReturnsPage, ShippingPage } from './pages/Policy';
import { seedCategories, seedSettings } from './data/seed';
import type { CartLine, Category, Ctx, Lang, Product, Route, Settings } from './types';

function parseRoute(): Route {
    // Real paths first (/shop, /product/p6). Old hash links still work.
    const hash = typeof window === 'undefined' ? '' : String(window.location.hash || '').replace(/^#/, '');
    const pathname = typeof window === 'undefined' ? '' : String(window.location.pathname || '').replace(/^\/admin\/?.*$/, '/');
    const source = hash && hash !== '/' ? hash : pathname;
    const [path, search] = source.split('?');
    const parts = path.split('/').filter(Boolean);
    if (parts[0] === 'shop') {
        // Any category the catalogue actually sells gets its own page, so a new
        // series never falls back to "show everything".
        const category = parts[1] ? decodeURIComponent(parts[1]) : undefined;
        const query = new URLSearchParams(search || '').get('q') || undefined;
        return { name: 'shop', category, q: query };
    }
    if (parts[0] === 'product' && parts[1]) return { name: 'product', id: decodeURIComponent(parts[1]) };
    if (parts[0] === 'cart') return { name: 'cart' };
    if (parts[0] === 'checkout') return { name: 'checkout' };
    if (parts[0] === 'confirm' && parts[1]) return { name: 'confirm', orderNo: decodeURIComponent(parts[1]) };
    if (parts[0] === 'track') return { name: 'track' };
    if (parts[0] === 'saved') return { name: 'saved' };
    if (parts[0] === 'account') return { name: 'account' };
    if (parts[0] === 'reset') return { name: 'reset' };
    if (parts[0] === 'contact') return { name: 'contact' };
    if (parts[0] === 'returns') return { name: 'returns' };
    if (parts[0] === 'shipping') return { name: 'shipping' };
    return { name: 'home' };
}

function pathOf(route: Route): string {
    if (route.name === 'shop') {
        const base = route.category ? `/shop/${route.category}` : '/shop';
        return route.q ? `${base}?q=${encodeURIComponent(route.q)}` : base;
    }
    if (route.name === 'product') return `/product/${encodeURIComponent(route.id)}`;
    if (route.name === 'cart') return '/cart';
    if (route.name === 'checkout') return '/checkout';
    if (route.name === 'confirm') return `/confirm/${encodeURIComponent(route.orderNo)}`;
    if (route.name === 'track') return '/track';
    if (route.name === 'saved') return '/saved';
    if (route.name === 'account') return '/account';
    if (route.name === 'reset') return '/reset';
    if (route.name === 'contact') return '/contact';
    if (route.name === 'returns') return '/returns';
    if (route.name === 'shipping') return '/shipping';
    return '/';
}

export function App() {
    const [theme, setThemeState] = useState<'light' | 'dark'>(() => loadTheme());
    const [lang, setLangState] = useState<Lang>(() => loadLang());
    const [products, setProducts] = useState<Product[]>([]);
    const [categories, setCategories] = useState<Category[]>(seedCategories);
    const [settings, setSettings] = useState<Settings>(seedSettings);
    const [cart, setCart] = useState<CartLine[]>(() => loadCart());
    const [favourites, setFavourites] = useState<string[]>(() => loadFavourites());
    const [recent, setRecent] = useState<string[]>(() => loadRecent());
    const [route, setRoute] = useState<Route>(() => parseRoute());
    const [query, setQuery] = useState('');
    const [ready, setReady] = useState(false);
    const [user, setUser] = useState(() => auth.session());

    // The catalogue comes from the live database, so an edit in the owner's
    // admin shows up on the next load. The embedded list is only a fallback
    // for when the network is down.
    const reload = async () => {
        const nextSettings = await shop.getSettings();
        let nextProducts: Product[] = [];
        try {
            nextProducts = await catalogue.list();
        } catch {
            nextProducts = [];
        }
        if (!nextProducts.length) nextProducts = await shop.listProducts();
        setProducts(nextProducts);
        setCategories(nextProducts.length ? categoriesFrom(nextProducts) : await shop.listCategories());
        setSettings(nextSettings);
        siteSettings.load().then((row) => {
            if (!row) return;
            setSettings((current) => ({
                ...current,
                whatsapp: row.whatsapp || current.whatsapp,
                phone: row.phone || current.phone,
                instagram: row.instagram || '',
                facebook: row.facebook || '',
                tiktok: row.tiktok || '',
                shippingFee: Number(row.shipping_fee) > 0 ? Number(row.shipping_fee) : current.shippingFee,
                freeShippingOver: Number(row.free_shipping_threshold) > 0 ? Number(row.free_shipping_threshold) : current.freeShippingOver,
            }));
        }).catch(() => { /* keep the embedded defaults */ });
        setReady(true);
    };

    useEffect(() => {
        reload();
        // A password-reset link comes back with the tokens in the URL fragment.
        if (auth.recoveryToken()) setRoute({ name: 'reset' });
        const onHash = () => setRoute(parseRoute());
        window.addEventListener('hashchange', onHash);
        window.addEventListener('popstate', onHash);
        return () => {
            window.removeEventListener('hashchange', onHash);
            window.removeEventListener('popstate', onHash);
        };
    }, []);

    useEffect(() => { saveCart(cart); }, [cart]);
    useEffect(() => { saveFavourites(favourites); }, [favourites]);
    useEffect(() => { saveRecent(recent); }, [recent]);
    useEffect(() => {
        document.documentElement.dataset.theme = theme;
    }, [theme]);

    useEffect(() => {
        const root = document.documentElement;
        root.lang = lang;
        root.dir = lang === 'ar' ? 'rtl' : 'ltr';
        const base = lang === 'ar'
            ? 'SÖLV — ملابس رجالي من الإسكندرية | Menswear from Alexandria'
            : 'SÖLV — Menswear from Alexandria | ملابس رجالي من الإسكندرية';
        const titles: Record<string, { en: string; ar: string }> = {
            shop: { en: 'Shop — SÖLV', ar: 'المتجر — SÖLV' },
            contact: { en: 'Contact — SÖLV', ar: 'تواصل معنا — SÖLV' },
            track: { en: 'Track an order — SÖLV', ar: 'تتبع الطلب — SÖLV' },
            cart: { en: 'Cart — SÖLV', ar: 'السلة — SÖLV' },
            checkout: { en: 'Checkout — SÖLV', ar: 'إتمام الطلب — SÖLV' },
            account: { en: 'My account — SÖLV', ar: 'حسابي — SÖLV' },
            saved: { en: 'Saved pieces — SÖLV', ar: 'المحفوظ — SÖLV' },
            reset: { en: 'Set a new password — SÖLV', ar: 'باسورد جديد — SÖLV' },
        };
        if (route.name === 'product') {
            const piece = products.find((item) => item.id === (route as { name: 'product'; id: string }).id);
            if (piece) {
                document.title = (lang === 'ar' ? piece.nameAr : piece.nameEn) + ' — SÖLV';
                return;
            }
        }
        if (route.name === 'shop' && (route as { category?: string }).category) {
            const category = categories.find((item) => item.id === (route as { category?: string }).category);
            if (category) {
                document.title = (lang === 'ar' ? category.ar : category.en) + ' — SÖLV';
                return;
            }
        }
        const entry = titles[route.name];
        document.title = entry ? entry[lang] : base;
    }, [lang, route.name, products, categories]);

    const go = (next: Route) => {
        setRoute(next);
        const path = pathOf(next);
        try {
            window.history.pushState({ solv: true }, '', path);
        } catch {
            try { window.location.hash = path; } catch { /* in-page only */ }
        }
        try { window.scrollTo({ top: 0, behavior: 'auto' }); } catch { /* frame follows page */ }
    };

    const ctx: Ctx = {
        lang,
        t: (en, ar) => (lang === 'ar' ? ar : en),
        go,
        setLang: (next) => { saveLang(next); setLangState(next); },
        theme,
        setTheme: (next) => { saveTheme(next); setThemeState(next); },
        products,
        categories,
        settings,
        cart,
        favourites,
        recent,
        addToCart: (productId, colourId, size, qty) => {
            const product = products.find((entry) => entry.id === productId);
            const available = product ? stockOf(product, colourId, size) : 0;
            if (available <= 0) return;
            setCart((current) => {
                const found = current.find((line) => line.productId === productId && line.colourId === colourId && line.size === size);
                if (found) {
                    return current.map((line) => (line === found ? { ...line, qty: Math.min(available, line.qty + qty) } : line));
                }
                return [...current, { productId, colourId, size, qty: Math.min(available, qty) }];
            });
        },
        setLine: (index, patch) => setCart((current) => current.map((line, position) => (position === index ? { ...line, ...patch } : line))),
        removeLine: (index) => setCart((current) => current.filter((_, position) => position !== index)),
        clearCart: () => setCart([]),
        toggleFavourite: (productId) => setFavourites((current) => (current.includes(productId) ? current.filter((id) => id !== productId) : [...current, productId])),
        markViewed: (productId) => setRecent((current) => [productId, ...current.filter((id) => id !== productId)].slice(0, 8)),
        reload,
        user,
        signIn: async (email, password) => { setUser(await auth.signIn(email, password)); },
        signUp: async (email, password, data) => {
            const created = await auth.signUp(email, password, data);
            // Write the name and phone exactly as typed. Sign-up metadata can be
            // merged into the profile row by the database, which once left a
            // doubled name in the owner's customer list.
            if (data && data.name && data.phone) {
                try {
                    await profiles.save(created.id, created.email, { name: data.name.trim(), phone: data.phone.trim() });
                } catch {
                    /* the account exists; the profile row can be filled on the account page */
                }
            }
            setUser(created);
        },
        signOutUser: async () => { await auth.signOut(); setUser(null); },
    };

    const shopRoute = route.name === 'shop' ? route : null;

    let page: React.ReactNode;
    if (route.name === 'shop') page = <Shop key={`shop-${route.category || 'all'}-${route.q || ''}`} ctx={ctx} initialCategory={route.category} initialQuery={route.q} />;
    else if (route.name === 'product') page = <ProductPage key={route.id} ctx={ctx} id={route.id} />;
    else if (route.name === 'cart') page = <CartPage ctx={ctx} />;
    else if (route.name === 'checkout') page = <CheckoutPage ctx={ctx} />;
    else if (route.name === 'confirm') page = <ConfirmPage ctx={ctx} orderNo={route.orderNo} />;
    else if (route.name === 'track') page = <TrackPage ctx={ctx} />;
    else if (route.name === 'saved') page = <SavedPage ctx={ctx} />;
    else if (route.name === 'account') page = <AccountPage ctx={ctx} />;
    else if (route.name === 'reset') page = <ResetPage ctx={ctx} />;
    else if (route.name === 'contact') page = <ContactPage ctx={ctx} />;
    else if (route.name === 'returns') page = <ReturnsPage ctx={ctx} />;
    else if (route.name === 'shipping') page = <ShippingPage ctx={ctx} />;
    else page = <Home ctx={ctx} />;

    const active = shopRoute || route.name === 'product' ? 'shop' : route.name === 'cart' || route.name === 'checkout' ? 'cart' : route.name === 'saved' ? 'saved' : '';

    const needsCatalogue = route.name === 'cart' || route.name === 'checkout';
    const body = ready || !needsCatalogue
        ? page
        : <div className="wrap page"><p className="note">{lang === 'ar' ? 'لحظة، بيتحمّل…' : 'One moment, loading…'}</p></div>;

    return <div className="root" lang={lang} dir={lang === 'ar' ? 'rtl' : 'ltr'}>
        <Header ctx={ctx} active={active} query={query} onQuery={setQuery} />
        <main className={ready ? 'main' : 'main is-loading'}>{body}</main>
        <ScrollTop ctx={ctx} />
        <Footer ctx={ctx} />
    </div>;
}
