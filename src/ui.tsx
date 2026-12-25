import React, { useEffect, useState } from 'react';
import { IconBag, IconBell, IconChat, IconChevron, IconClose, IconHeart, IconHoodie, IconCrew, IconMenu, IconSearch, IconStar, IconUser, IconWhatsApp, IconMoon, IconSun, IconDownload, BrandWhatsApp, BrandFacebook, BrandInstagram, BrandTikTok, IconInstagram, IconFacebook, IconTikTok } from './lib/icons';
import { colourStock, stockOf, totalStock } from './data/api';
import { money, sizeLabel } from './lib/format';
import { imagesFor } from './lib/placeholder';
import { Shot } from './lib/shot';
import { canInstall, onInstallChange, promptInstall } from './lib/pwa';
import { orders as ordersApi, profiles as profilesApi } from './data/remote';
import type { Ctx, Product } from './types';

export function Stars({ rating, size = 12 }: { rating: number; size?: number }) {
    return <span className="stars" aria-label={`${rating} / 5`} style={{ fontSize: size }}>
        {[1, 2, 3, 4, 5].map((step) => <span key={step} className={step <= Math.round(rating) ? 'star is-on' : 'star'}>★</span>)}
    </span>;
}

export function Price({ product, lang }: { product: Product; lang: Ctx['lang'] }) {
    return <span className="price">
        <span className="price-now">{money(product.price, lang)}</span>
        {product.compareAt && product.compareAt > product.price
            ? <span className="price-was">{money(product.compareAt, lang)}</span>
            : null}
    </span>;
}

export function Badge({ kind, lang }: { kind: 'new' | 'best'; lang: Ctx['lang'] }) {
    return <span className={kind === 'new' ? 'badge badge-new' : 'badge badge-best'}>
        {kind === 'new' ? (lang === 'ar' ? 'جديد' : 'New') : (lang === 'ar' ? 'الأكثر مبيعًا' : 'Best seller')}
    </span>;
}

export function ProductCard({ ctx, product }: { ctx: Ctx; product: Product }) {
    const colour = product.colours[0];
    const image = colour ? imagesFor(product, colour, ctx.lang)[0] : '';
    const saved = ctx.favourites.includes(product.id);
    const out = totalStock(product) === 0;
    const category = ctx.categories.find((entry) => entry.id === product.categoryId);
    return <article className="card">
        <button type="button" className="card-media" onClick={() => ctx.go({ name: 'product', id: product.id })} aria-label={product.nameEn}>
            <Shot src={image} alt={product.nameEn} sizes="(min-width: 900px) 300px, 45vw" eager={false} />
            {product.badge ? <Badge kind={product.badge} lang={ctx.lang} /> : null}
            {out ? <span className="badge badge-out">{ctx.t('Sold out', 'خلص')}</span> : null}
        </button>
        <button
            type="button"
            className={saved ? 'card-heart is-on' : 'card-heart'}
            aria-label={ctx.t('Save', 'احفظ')}
            onClick={() => ctx.toggleFavourite(product.id)}
        >
            {saved ? '♥' : '♡'}
        </button>
        <div className="card-body">
            <p className="card-cat">{category ? (ctx.lang === 'ar' ? category.ar : category.en) : ''}</p>
            <h3 className="card-name">
                <button type="button" className="link-plain" onClick={() => ctx.go({ name: 'product', id: product.id })}>
                    {ctx.lang === 'ar' ? product.nameAr : product.nameEn}
                </button>
            </h3>
            <p className="card-desc">{ctx.lang === 'ar' ? product.descAr : product.descEn}</p>
            <div className="card-foot">
                <Price product={product} lang={ctx.lang} />
                <button type="button" className="btn btn-ghost btn-xs" onClick={() => ctx.go({ name: 'product', id: product.id })}>
                    {ctx.t('Details', 'التفاصيل')}
                </button>
            </div>
        </div>
    </article>;
}

export function Stepper({ qty, max, onChange, label }: { qty: number; max: number; onChange: (qty: number) => void; label: string }) {
    return <div className="stepper">
        <button type="button" className="step" onClick={() => onChange(Math.max(1, qty - 1))} aria-label={`${label} minus`} disabled={qty <= 1}>−</button>
        <span className="step-value">{qty}</span>
        <button type="button" className="step" onClick={() => onChange(Math.min(max, qty + 1))} aria-label={`${label} plus`} disabled={qty >= max}>+</button>
    </div>;
}

export function Header({ ctx, active, query, onQuery }: { ctx: Ctx; active: string; query: string; onQuery: (value: string) => void }) {
    const count = ctx.cart.reduce((total, line) => total + line.qty, 0);
    const savedCount = ctx.favourites.length;
    const announcement = ctx.lang === 'ar' ? ctx.settings.announcementAr : ctx.settings.announcementEn;
    const [menu, setMenu] = useState(false);
    const [installable, setInstallable] = useState(canInstall());
    useEffect(() => onInstallChange(setInstallable), []);
    const [searchOpen, setSearchOpen] = useState(false);
    const links = [
        { key: 'home', label: ctx.t('Home', 'الرئيسية'), on: active === 'home', icon: <IconStar size={18} />, go: () => ctx.go({ name: 'home' }) },
        { key: 'shop', label: ctx.t('Shop', 'المتجر'), on: active === 'shop', icon: <IconBag size={18} />, go: () => ctx.go({ name: 'shop' }) },
        ...ctx.categories.map((category) => ({
            key: category.id,
            label: ctx.lang === 'ar' ? category.ar : category.en,
            on: false,
            icon: category.id === 'hoodies' ? <IconHoodie size={18} /> : <IconCrew size={18} />,
            go: () => ctx.go({ name: 'shop', category: category.id }),
        })),
        { key: 'saved', label: ctx.t('Saved', 'المحفوظ'), on: active === 'saved', icon: <IconHeart size={18} />, go: () => ctx.go({ name: 'saved' }) },
        { key: 'account', label: ctx.user ? ctx.t('My account', 'حسابي') : ctx.t('Sign in', 'دخول'), on: active === 'account', icon: <IconUser size={18} />, go: () => ctx.go({ name: 'account' }) },
        { key: 'contact', label: ctx.t('Contact', 'تواصل معنا'), on: active === 'contact', icon: <IconChat size={18} />, go: () => ctx.go({ name: 'contact' }) },
    ];
    return <header className="hdr">
        <Greeting ctx={ctx} />
        {announcement ? <div className="hdr-note">{announcement}</div> : null}
        <div className="wrap hdr-bar">
            <button type="button" className="hdr-burger" aria-label={ctx.t('Menu', 'القائمة')} onClick={() => setMenu(true)}>
                <IconMenu size={22} />
            </button>
            <button type="button" className="brand hdr-brand" onClick={() => ctx.go({ name: 'home' })}>SÖLV</button>
            <nav className="hdr-links" aria-label={ctx.t('Sections', 'الأقسام')}>
                {links.slice(0, 5).map((link) => <button key={link.key} type="button"
                    className={link.on ? 'hdr-link is-on' : 'hdr-link'}
                    onClick={link.go}>{link.label}</button>)}
            </nav>
            <div className="hdr-icons">
                <button type="button" className="hdr-icon" aria-label={ctx.t('Search', 'بحث')} onClick={() => setSearchOpen(!searchOpen)}>
                    <IconSearch size={20} />
                </button>
                <button type="button" className="hdr-icon is-mobile-extra" aria-label={ctx.t('Saved', 'المحفوظ')} onClick={() => ctx.go({ name: 'saved' })}>
                    <IconHeart size={20} />
                    {savedCount > 0 ? <span className="hdr-dot">{savedCount}</span> : null}
                </button>
                <button type="button" className="hdr-icon" aria-label={ctx.t('Cart', 'السلة')} onClick={() => ctx.go({ name: 'cart' })}>
                    <IconBag size={20} />
                    {count > 0 ? <span className="hdr-dot">{count}</span> : null}
                </button>
                <button type="button" className="hdr-icon" aria-label={ctx.user ? ctx.t('My account', 'حسابي') : ctx.t('Sign in', 'دخول')} onClick={() => ctx.go({ name: 'account' })}>
                    <IconUser size={20} />
                </button>
                <button type="button" className="hdr-icon is-mobile-extra" onClick={() => ctx.setTheme(ctx.theme === 'dark' ? 'light' : 'dark')} aria-label={ctx.t('Switch theme', 'غيّر الوضع')}>
                    {ctx.theme === 'dark' ? <IconSun size={20} /> : <IconMoon size={20} />}
                </button>
                <button type="button" className="lang hdr-lang is-mobile-extra" onClick={() => ctx.setLang(ctx.lang === 'en' ? 'ar' : 'en')} aria-label={ctx.t('Switch language', 'غيّر اللغة')}>
                    {ctx.lang === 'en' ? 'ع' : 'EN'}
                </button>
            </div>
        </div>
        {searchOpen ? <div className="wrap hdr-searchbar">
            <form onSubmit={(event) => { event.preventDefault(); setSearchOpen(false); ctx.go({ name: 'shop', q: query }); }}>
                <input
                    className="search-input"
                    value={query}
                    onChange={(event) => onQuery(event.target.value)}
                    placeholder={ctx.t('Search pieces', 'دوّر على قطعة')}
                    aria-label={ctx.t('Search', 'بحث')}
                    autoFocus
                />
                <button type="submit" className="search-go" aria-label={ctx.t('Search', 'بحث')}><IconSearch size={18} /></button>
            </form>
        </div> : null}
        <div className={menu ? 'hdr-drawer is-open' : 'hdr-drawer'} aria-hidden={!menu}>
            <div className="drawer-panel">
                <div className="drawer-head">
                    <span className="drawer-brand">SÖLV</span>
                    <button type="button" className="hdr-icon" aria-label={ctx.t('Close', 'اقفل')} onClick={() => setMenu(false)}><IconClose size={22} /></button>
                </div>
                <nav className="drawer-links">
                    {links.map((link) => <button key={link.key} type="button" className="drawer-link"
                        onClick={() => { setMenu(false); link.go(); }}>
                        <span className="drawer-icon">{link.icon}</span>
                        <span>{link.label}</span>
                    </button>)}
                    <button type="button" className="drawer-link" onClick={() => { setMenu(false); ctx.setTheme(ctx.theme === 'dark' ? 'light' : 'dark'); }}>
                        <span className="drawer-icon">{ctx.theme === 'dark' ? <IconSun size={18} /> : <IconMoon size={18} />}</span>
                        <span>{ctx.theme === 'dark' ? ctx.t('Light mode', 'الوضع الفاتح') : ctx.t('Dark mode', 'الوضع الغامق')}</span>
                    </button>
                    <button type="button" className="drawer-link" onClick={() => { setMenu(false); ctx.setLang(ctx.lang === 'en' ? 'ar' : 'en'); }}>
                        <span className="drawer-icon drawer-icon-lang">{ctx.lang === 'en' ? 'ع' : 'EN'}</span>
                        <span>{ctx.lang === 'en' ? ctx.t('Switch to Arabic', 'التحويل للعربي') : 'Switch to English'}</span>
                    </button>
                    {installable ? <button type="button" className="drawer-link" onClick={() => { setMenu(false); promptInstall(); }}>
                        <span className="drawer-icon"><IconDownload size={18} /></span>
                        <span>{ctx.t('Install the app', 'ثبّت التطبيق')}</span>
                    </button> : null}
                </nav>
            </div>
            <button type="button" className="drawer-veil" aria-label={ctx.t('Close', 'اقفل')} onClick={() => setMenu(false)} />
        </div>
    </header>;
}

export function Footer({ ctx }: { ctx: Ctx }) {
    return <footer className="foot">
        <div className="wrap foot-grid">
            <div className="foot-brand">
                <p className="foot-mark">SÖLV</p>
                <p className="foot-line">{ctx.t('Menswear cut in Alexandria, shipped across Egypt.', 'ملابس رجالي بتتقص في الإسكندرية وبتتشحن لكل مصر.')}</p>
                <div className="foot-social">
                    <a className="foot-social-link" href={`https://wa.me/${ctx.settings.whatsapp}`} target="_blank" rel="noreferrer" aria-label="WhatsApp">
                        <BrandWhatsApp size={18} />
                    </a>
                    <a className="foot-social-link" href={`tel:+${ctx.settings.phone || ctx.settings.whatsapp}`} aria-label={ctx.t('Call us', 'اتصل بنا')}>
                        <IconChat size={18} />
                    </a>
                    {ctx.settings.instagram ? <a className="foot-social-link" href={ctx.settings.instagram} target="_blank" rel="noreferrer" aria-label="Instagram"><BrandInstagram size={18} /></a> : null}
                    {ctx.settings.facebook ? <a className="foot-social-link" href={ctx.settings.facebook} target="_blank" rel="noreferrer" aria-label="Facebook"><BrandFacebook size={18} /></a> : null}
                    {ctx.settings.tiktok ? <a className="foot-social-link foot-social-tt" href={ctx.settings.tiktok} target="_blank" rel="noreferrer" aria-label="TikTok"><BrandTikTok size={18} /></a> : null}
                </div>
            </div>
            <div className="foot-col">
                <p className="label">{ctx.t('Shop', 'المتجر')}</p>
                <button type="button" className="foot-link" onClick={() => ctx.go({ name: 'shop' })}>{ctx.t('All pieces', 'كل القطع')}</button>
                {ctx.categories.map((category) => <button key={category.id} type="button" className="foot-link" onClick={() => ctx.go({ name: 'shop', category: category.id })}>
                    {ctx.lang === 'ar' ? category.ar : category.en}
                </button>)}
            </div>
            <div className="foot-col">
                <p className="label">{ctx.t('Help', 'مساعدة')}</p>
                <button type="button" className="foot-link" onClick={() => ctx.go({ name: 'track' })}>{ctx.t('Track an order', 'تابع طلب')}</button>
                <button type="button" className="foot-link" onClick={() => ctx.go({ name: 'contact' })}>{ctx.t('Contact us', 'تواصل معنا')}</button>
                <button type="button" className="foot-link" onClick={() => ctx.go({ name: 'shipping' })}>الشحن والتوصيل</button>
                <button type="button" className="foot-link" onClick={() => ctx.go({ name: 'returns' })}>الاستبدال والاسترجاع</button>
                <a className="foot-link" href={`https://wa.me/${ctx.settings.whatsapp}`} target="_blank" rel="noreferrer">{ctx.t('WhatsApp us', 'كلّمنا على واتساب')}</a>
                <button type="button" className="foot-link" onClick={() => ctx.go({ name: 'saved' })}>{ctx.t('Saved pieces', 'القطع المحفوظة')}</button>
            </div>
            <div className="foot-col">
                <p className="label">{ctx.t('Orders', 'الطلبات')}</p>
                <span className="foot-text">{ctx.t('Cash on delivery', 'الدفع عند الاستلام')}</span>
                <span className="foot-text">{ctx.t(`Shipping ${money(ctx.settings.shippingFee, ctx.lang)}`, `الشحن ${money(ctx.settings.shippingFee, ctx.lang)}`)}</span>
                <span className="foot-text">{ctx.t(`Free shipping over ${money(ctx.settings.freeShippingOver, ctx.lang)}`, `شحن مجاني فوق ${money(ctx.settings.freeShippingOver, ctx.lang)}`)}</span>
                <span className="foot-text">{ctx.t('Delivery in 2 to 4 working days', 'التوصيل من 2 إلى 4 أيام عمل')}</span>
            </div>
        </div>
        <div className="wrap foot-base">
            <span>© 2026 SÖLV</span>
            <span>{ctx.t('Prices in Egyptian pounds', 'الأسعار بالجنيه المصري')}</span>
        </div>
    </footer>;
}

export function WhatsAppButton({ ctx, label, product }: { ctx: Ctx; label?: string; product?: Product }) {
    const text = product
        ? ctx.t(`Hello SÖLV, I want to ask about ${product.nameEn}.`, `أهلاً SÖLV، عايز أسأل عن ${product.nameAr}.`)
        : ctx.t('Hello SÖLV, I have a question.', 'أهلاً SÖLV، عندي سؤال.');
    return <a className="btn btn-wa" href={`https://wa.me/${ctx.settings.whatsapp}?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer">
        <span className="wa-dot" aria-hidden="true" />
        {label || ctx.t('Chat on WhatsApp', 'كلّمنا على واتساب')}
    </a>;
}

export function stockLine(ctx: Ctx, product: Product, colourId: string, size: string) {
    const stock = stockOf(product, colourId, size);
    if (stock === 0) return <span className="stock stock-out">{ctx.t('Out of stock in this size', 'المقاس ده خلص')}</span>;
    if (stock <= 3) return <span className="stock stock-low">{ctx.t(`Only ${stock} left`, `فاضل ${stock} بس`)}</span>;
    return <span className="stock stock-in">{ctx.t('In stock', 'متوفر')}</span>;
}

export function colourAvailability(ctx: Ctx, product: Product, colourId: string) {
    const stock = colourStock(product, colourId);
    return stock === 0 ? ctx.t('Sold out', 'خلص') : '';
}

export function SizeRow({ ctx, product, colourId, value, onChange }: { ctx: Ctx; product: Product; colourId: string; value: string; onChange: (size: string) => void }) {
    return <div className="sizes">
        {product.sizes.map((size) => {
            const stock = stockOf(product, colourId, size);
            return <button
                key={size}
                type="button"
                className={value === size ? 'size is-on' : 'size'}
                disabled={stock === 0}
                onClick={() => onChange(size)}
            >
                {sizeLabel(size, ctx.lang)}
            </button>;
        })}
    </div>;
}

export function ColourRow({ ctx, product, value, onChange }: { ctx: Ctx; product: Product; value: string; onChange: (colourId: string) => void }) {
    return <div className="colours">
        {product.colours.map((colour) => {
            const soldOut = colourStock(product, colour.id) === 0;
            return <button
                key={colour.id}
                type="button"
                className={value === colour.id ? 'colour is-on' : 'colour'}
                onClick={() => onChange(colour.id)}
                title={soldOut ? ctx.t('Sold out', 'خلص') : undefined}
            >
                <span className="swatch" style={{ background: colour.hex }} />
                <span className="colour-name">{ctx.lang === 'ar' ? colour.ar : colour.en}</span>
                {soldOut ? <span className="colour-out">{ctx.t('sold out', 'خلص')}</span> : null}
            </button>;
        })}
    </div>;
}


export function ScrollTop({ ctx }: { ctx: Ctx }) {
    const [show, setShow] = useState(false);
    useEffect(() => {
        const onScroll = () => setShow(window.scrollY > 900);
        window.addEventListener('scroll', onScroll, { passive: true });
        onScroll();
        return () => window.removeEventListener('scroll', onScroll);
    }, []);
    return <button
        type="button"
        className={show ? 'to-top is-on' : 'to-top'}
        aria-label={ctx.t('Back to top', 'لأعلى الصفحة')}
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
    >
        <span aria-hidden="true">↑</span>
    </button>;
}


/* ---------- greeting band: who is shopping, where it goes, and search ---------- */

type SavedAddress = { gov: string; city: string; area: string; address: string };

const ADDRESS_KEY = 'solv.address.v1';

function readAddress(): SavedAddress | null {
    try {
        const raw = localStorage.getItem(ADDRESS_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        return parsed && parsed.address ? parsed : null;
    } catch {
        return null;
    }
}

export function Greeting({ ctx }: { ctx: Ctx }) {
    const [profile, setProfile] = useState<{ name?: string; phone?: string } | null>(null);
    const [orders, setOrders] = useState<any[]>([]);
    const [open, setOpen] = useState<'none' | 'address' | 'bell'>('none');
    const [query, setQuery] = useState('');
    const [picked, setPicked] = useState<SavedAddress | null>(readAddress());

    const userId = ctx.user ? ctx.user.id : '';
    useEffect(() => {
        let alive = true;
        if (!userId) {
            setProfile(null);
            setOrders([]);
            return;
        }
        profilesApi.get(userId).then((row) => { if (alive) setProfile(row); }).catch(() => {});
        ordersApi.mine().then((rows) => { if (alive) setOrders(Array.isArray(rows) ? rows : []); }).catch(() => {});
        return () => { alive = false; };
    }, [userId]);

    const past: SavedAddress[] = [];
    orders.forEach((order) => {
        const customer = order && order.customer ? order.customer : null;
        if (!customer || !customer.address) return;
        const entry = { gov: String(customer.governorate || ''), city: String(customer.city || ''), area: String(customer.area || ''), address: String(customer.address) };
        if (!past.some((item) => item.address === entry.address && item.gov === entry.gov)) past.push(entry);
    });
    const saved = picked && picked.address ? picked : (past[0] || null);

    const name = profile && profile.name ? profile.name.trim() : '';
    const initial = name ? name.charAt(0) : '';
    const statusLabel = (status: string) => {
        if (status === 'confirmed') return ctx.t('Confirmed', 'اتأكد');
        if (status === 'shipped') return ctx.t('On the way', 'في الطريق');
        if (status === 'delivered') return ctx.t('Delivered', 'اتوصل');
        if (status === 'cancelled') return ctx.t('Cancelled', 'اتلغى');
        return ctx.t('Received', 'وصلنا');
    };
    const addressLine = saved
        ? [saved.area || saved.city, saved.gov].filter(Boolean).join('، ') || saved.address
        : '';

    const choose = (entry: SavedAddress) => {
        setPicked(entry);
        try { localStorage.setItem(ADDRESS_KEY, JSON.stringify(entry)); } catch { /* private mode */ }
        setOpen('none');
    };

    return <section className="greet" aria-label={ctx.t('Account and delivery', 'الحساب والتوصيل')}>
        <div className="wrap greet-top">
            <div className="greet-side">
                <button type="button" className="greet-avatar" onClick={() => ctx.go({ name: 'account' })}
                    aria-label={ctx.user ? ctx.t('My account', 'حسابي') : ctx.t('Sign in', 'سجّل دخول')}>
                    {initial ? <span>{initial}</span> : <IconUser size={20} />}
                </button>
                <button type="button" className="greet-bell" onClick={() => setOpen(open === 'bell' ? 'none' : 'bell')}
                    aria-label={ctx.t('Notifications', 'الإشعارات')}>
                    <IconBell size={20} />
                    {ctx.user && orders.length ? <span className="greet-dot" aria-hidden="true" /> : null}
                </button>
            </div>
            <div className="greet-text">
                <p className="greet-hello">
                    {ctx.user
                        ? <>{ctx.t('Hello', 'مرحبًا')}{name ? <span className="greet-name"> {name}</span> : null}</>
                        : <>{ctx.t('Hello', 'مرحبًا')}
                            <span className="greet-sep" aria-hidden="true">·</span>
                            <button type="button" className="greet-link" onClick={() => ctx.go({ name: 'account' })}>
                                {ctx.t('Sign in', 'سجّل دخول')}
                            </button>
                        </>}
                </p>
                <button type="button" className="greet-addr" onClick={() => setOpen(open === 'address' ? 'none' : 'address')}>
                    <span className="greet-addr-label">{ctx.t('Deliver to', 'التوصيل إلى')}</span>
                    <span className={addressLine ? 'greet-addr-value' : 'greet-addr-value is-empty'}>
                        {addressLine || ctx.t('Choose a delivery address', 'اختر عنوان التوصيل')}
                    </span>
                    <IconChevron size={14} />
                </button>
            </div>
        </div>
        <div className="wrap"><form className="greet-search" onSubmit={(event) => { event.preventDefault(); setOpen('none'); ctx.go({ name: 'shop', q: query.trim() || undefined }); }}>
            <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={ctx.t('Looking for something specific?', 'تبحث عن شيء محدد؟')}
                aria-label={ctx.t('Search the shop', 'دوّر في المتجر')}
            />
            <button type="submit" className="greet-search-go" aria-label={ctx.t('Search', 'بحث')}>
                <IconSearch size={18} />
            </button>
        </form></div>
        {open === 'address' ? <div className="greet-panel" role="dialog" aria-label={ctx.t('Delivery address', 'عنوان التوصيل')}>
            <div className="greet-panel-head">
                <strong>{ctx.t('Deliver to', 'التوصيل إلى')}</strong>
                <button type="button" className="greet-panel-close" onClick={() => setOpen('none')} aria-label={ctx.t('Close', 'إغلاق')}><IconClose size={16} /></button>
            </div>
            {past.length ? <>
                <p className="greet-panel-note">{ctx.t('Addresses you ordered to before.', 'العناوين اللي طلبت عليها قبل كده.')}</p>
                {past.map((entry) => <button key={entry.address + entry.gov} type="button" className="greet-option" onClick={() => choose(entry)}>
                    <span className="greet-option-main">{entry.address}</span>
                    <span className="greet-option-sub">{[entry.area || entry.city, entry.gov].filter(Boolean).join('، ')}</span>
                </button>)}
            </> : <p className="greet-panel-note">
                {ctx.t('No saved address yet. Add one when you check out.', 'لسه مفيش عنوان محفوظ. اكتبه وقت الطلب.')}
            </p>}
            <button type="button" className="btn btn-primary btn-block greet-panel-btn" onClick={() => { setOpen('none'); ctx.go(ctx.cart.length ? { name: 'checkout' } : { name: 'shop' }); }}>
                {ctx.cart.length ? ctx.t('Add an address at checkout', 'اكتب عنوان في صفحة الطلب') : ctx.t('Pick a piece first', 'اختار قطعة الأول')}
            </button>
        </div> : null}
        {open === 'bell' ? <div className="greet-panel" role="dialog" aria-label={ctx.t('Notifications', 'الإشعارات')}>
            <div className="greet-panel-head">
                <strong>{ctx.t('Notifications', 'الإشعارات')}</strong>
                <button type="button" className="greet-panel-close" onClick={() => setOpen('none')} aria-label={ctx.t('Close', 'إغلاق')}><IconClose size={16} /></button>
            </div>
            {!ctx.user ? <>
                <p className="greet-panel-note">{ctx.t('Sign in to see your order updates.', 'سجّل دخول عشان تشوف تحديثات طلباتك.')}</p>
                <button type="button" className="btn btn-primary btn-block greet-panel-btn" onClick={() => { setOpen('none'); ctx.go({ name: 'account' }); }}>
                    {ctx.t('Sign in', 'سجّل دخول')}
                </button>
            </> : orders.length ? orders.slice(0, 5).map((order) => <button key={order.order_no || order.orderNo} type="button" className="greet-option"
                onClick={() => { setOpen('none'); ctx.go({ name: 'track' }); }}>
                <span className="greet-option-main">{ctx.t('Order', 'طلب')} {order.order_no || order.orderNo}</span>
                <span className="greet-option-sub">{statusLabel(String(order.status || 'new'))}</span>
            </button>) : <p className="greet-panel-note">{ctx.t('Nothing yet. Your order updates land here.', 'مفيش إشعارات لسه. تحديثات طلباتك هتظهر هنا.')}</p>}
        </div> : null}
    </section>;
}
