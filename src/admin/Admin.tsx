import React, { useEffect, useState } from 'react';
import { auth } from '../data/remote';
import { admin, type AdminProductRow } from '../data/remote-admin';

type Tab = 'products' | 'orders' | 'customers' | 'campaigns' | 'settings';

const blank: AdminProductRow = {
    id: '',
    slug: '',
    name_en: '',
    name_ar: '',
    description_en: '',
    description_ar: '',
    price_egp: 0,
    compare_at_egp: null,
    category: 'hoodies',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    stock: 0,
    active: true,
    sort_order: 100,
    colours: [{ key: 'default', en: 'Default', ar: 'افتراضي', hex: '#142B49', images: [] }],
    images: [],
};

function Field({ label, children }: { label: string; children: React.ReactNode }) {
    return <label className="field">
        <span className="field-label">{label}</span>
        {children}
    </label>;
}

export function AdminApp() {
    const [user, setUser] = useState(auth.session());
    const [owner, setOwner] = useState(false);
    const [checking, setChecking] = useState(false);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [tab, setTab] = useState<Tab>('products');
    const [products, setProducts] = useState<AdminProductRow[]>([]);
    const [orders, setOrders] = useState<any[]>([]);
    const [campaigns, setCampaigns] = useState<any[]>([]);
    const [customers, setCustomers] = useState<any[]>([]);
    const [customerQuery, setCustomerQuery] = useState('');
    const [openCustomer, setOpenCustomer] = useState<any | null>(null);
    const [campaignDraft, setCampaignDraft] = useState<any | null>(null);
    const [campaignError, setCampaignError] = useState('');
    const [draft, setDraft] = useState<AdminProductRow | null>(null);
    const [note, setNote] = useState('');
    const [form, setForm] = useState<Record<string, string>>({ whatsapp: '', phone: '', instagram: '', facebook: '', tiktok: '', shipping_fee: '', free_shipping_threshold: '' });
    const [formError, setFormError] = useState('');
    const [busy, setBusy] = useState(false);

    const loadAll = async () => {
        const [nextProducts, nextOrders, nextSettings, nextCampaigns, nextCustomers] = await Promise.all([admin.products(), admin.orders(), admin.settings().catch(() => null), admin.campaigns().catch(() => []), admin.customers().catch(() => [])]);
        setProducts(nextProducts);
        setOrders(nextOrders);
        setCampaigns(Array.isArray(nextCampaigns) ? nextCampaigns : []);
        setCustomers(Array.isArray(nextCustomers) ? nextCustomers : []);
        if (nextSettings) {
            setForm({
                whatsapp: String(nextSettings.whatsapp || ''),
                phone: String(nextSettings.phone || ''),
                instagram: String(nextSettings.instagram || ''),
                facebook: String(nextSettings.facebook || ''),
                tiktok: String(nextSettings.tiktok || ''),
                shipping_fee: String(nextSettings.shipping_fee || ''),
                free_shipping_threshold: String(nextSettings.free_shipping_threshold || ''),
            });
        }
    };

    const looksLikeLink = (value: string) => /^https?:\/\/[^\s]+\.[^\s]+$/i.test(value.trim());
    const saveSettings = async () => {
        setFormError('');
        setNote('');
        const digits = (value: string) => value.replace(/[^\d]/g, '');
        if (form.whatsapp && digits(form.whatsapp).length < 10) { setFormError('رقم واتساب لازم يكون بالكود الدولي، مثال 201557864784.'); return; }
        for (const key of ['instagram', 'facebook', 'tiktok']) {
            if (form[key] && !looksLikeLink(form[key])) { setFormError('اللينك لازم يبدأ بـ https:// ويكون لينك كامل.'); return; }
        }
        setBusy(true);
        try {
            const saved = await admin.saveSettings({
                whatsapp: digits(form.whatsapp),
                phone: digits(form.phone),
                instagram: form.instagram.trim(),
                facebook: form.facebook.trim(),
                tiktok: form.tiktok.trim(),
                shipping_fee: String(Number(form.shipping_fee) || 70),
                free_shipping_threshold: String(Number(form.free_shipping_threshold) || 3000),
            });
            if (String(saved.instagram || '') !== form.instagram.trim()) throw new Error('NOT_SAVED');
            setNote('اتحفظ. التغيير ظاهر على الموقع حالًا.');
        } catch (problem: any) {
            setFormError('مش قادر أحفظ: ' + String((problem && problem.message) || problem));
        } finally {
            setBusy(false);
        }
    };

    useEffect(() => {
        if (!user) {
            setOwner(false);
            return;
        }
        setChecking(true);
        admin.isOwner()
            .then(async (ok) => {
                setOwner(ok);
                if (ok) await loadAll();
            })
            .catch((problem) => {
                setOwner(false);
                setError('Could not check access: ' + String((problem && problem.message) || problem));
            })
            .finally(() => setChecking(false));
    }, [user]);

    const [forgot, setForgot] = useState(false);
    const [recovery, setRecovery] = useState<string | null>(auth.recoveryToken());
    const [newPassword, setNewPassword] = useState('');
    const [newPassword2, setNewPassword2] = useState('');

    const sendReset = async () => {
        setError('');
        setBusy(true);
        try {
            await auth.recover(email.trim().toLowerCase(), window.location.origin + window.location.pathname);
            setNote('بعتنالك لينك على الإيميل، افتحه وحط باسورد جديد.');
            setForgot(false);
        } catch {
            setError('مش قادرين نبعت اللينك دلوقتي، جرّب تاني.');
        } finally {
            setBusy(false);
        }
    };

    const finishRecovery = async () => {
        setError('');
        if (newPassword.length < 6) { setError('الباسورد قصير، خليه 6 حروف أو أكتر.'); return; }
        if (newPassword !== newPassword2) { setError('الباسوردين مش زي بعض.'); return; }
        setBusy(true);
        try {
            const me = await auth.completeRecovery(newPassword);
            setUser(me);
            setNewPassword('');
            setNewPassword2('');
            setRecovery(null);
        } catch {
            setError('اللينك انتهت صلاحيته، اطلب لينك جديد.');
        } finally {
            setBusy(false);
        }
    };

    const signIn = async () => {
        setError('');
        setBusy(true);
        try {
            const session = await auth.signIn(email.trim().toLowerCase(), password);
            setUser(session);
            setPassword('');
        } catch {
            setError('Wrong email or password.');
        } finally {
            setBusy(false);
        }
    };

    const signOut = async () => {
        await auth.signOut();
        setUser(null);
        setOwner(false);
        setProducts([]);
        setOrders([]);
    };

    const saveCampaign = async () => {
        if (!campaignDraft) return;
        let titleAr = String(campaignDraft.title_ar || '').trim();
        let titleEn = String(campaignDraft.title_en || '').trim();
        if (!titleAr && !titleEn) { setCampaignError('اكتب اسم العرض'); return; }
        // The database only requires the English name, so an Arabic-only entry
        // is mirrored into it instead of being refused.
        if (!titleEn) titleEn = titleAr;
        if (!titleAr) titleAr = titleEn;
        if (!Number(campaignDraft.discount_value)) { setCampaignError('اكتب نسبة الخصم'); return; }
        setBusy(true);
        setCampaignError('');
        try {
            const row: Record<string, any> = {
                title_ar: titleAr || null,
                title_en: titleEn || null,
                discount_value: Number(campaignDraft.discount_value),
                starts_at: campaignDraft.starts_at || null,
                ends_at: campaignDraft.ends_at || null,
                active: campaignDraft.active !== false,
            };
            if (campaignDraft.id) row.id = campaignDraft.id;
            await admin.saveCampaign(row);
            await loadAll();
            setCampaignDraft(null);
            setNote('العرض اتحفظ');
        } catch (failure) {
            const message = String((failure as Error).message || failure);
            setCampaignError('الحفظ فشل، جرّب تاني — ' + message);
            console.error('campaign save failed', failure);
        } finally {
            setBusy(false);
        }
    };

    const removeCampaign = async (id: string) => {
        if (!window.confirm('تمسح العرض نهائيًا؟')) return;
        setBusy(true);
        try {
            await admin.deleteCampaign(id);
            await loadAll();
            setNote('العرض اتمسح');
        } catch (failure) {
            setCampaignError('المسح فشل، جرّب تاني — ' + String((failure as Error).message || failure));
        } finally {
            setBusy(false);
        }
    };

    const stopCampaign = async (id: string) => {
        setBusy(true);
        try {
            await admin.endCampaign(id);
            await loadAll();
            setNote('العرض اتوقف');
        } catch (failure) {
            setCampaignError('الوقف فشل، جرّب تاني — ' + String((failure as Error).message || failure));
        } finally {
            setBusy(false);
        }
    };

    const save = async () => {
        if (!draft) return;
        setBusy(true);
        setNote('');
        try {
            const row = { ...draft };
            if (!row.id) row.id = 'p' + Date.now().toString(36);
            // The database requires an English name; an Arabic-only entry is mirrored into it.
            if (!String(row.name_en || '').trim() && String(row.name_ar || '').trim()) row.name_en = String(row.name_ar).trim();
            if (!String(row.name_en || '').trim()) { setNote('Write the piece name first.'); setBusy(false); return; }
            if (!row.slug) row.slug = String(row.name_en || row.id).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
            await admin.saveProduct(row);
            setNote('Saved. It is live on the shop now.');
            setDraft(null);
            await loadAll();
        } catch (failure) {
            setNote('Could not save: ' + String((failure as Error).message || failure));
        } finally {
            setBusy(false);
        }
    };

    const remove = async (row: AdminProductRow) => {
        if (!window.confirm('Delete ' + (row.name_en || row.id) + '? This cannot be undone.')) return;
        setBusy(true);
        try {
            await admin.deleteProduct(row.id);
            await loadAll();
        } finally {
            setBusy(false);
        }
    };

    const upload = async (file: File | null) => {
        if (!file || !draft) return;
        setBusy(true);
        setNote('Uploading…');
        try {
            const url = await admin.uploadImage(file, String(draft.id || ('p' + Date.now().toString(36))));
            const colours = draft.colours && draft.colours.length ? [...draft.colours] : [{ key: 'default', en: 'Default', ar: 'افتراضي', hex: '#142B49', images: [] }];
            colours[0] = { ...colours[0], images: [...(colours[0].images || []), url] };
            setDraft({ ...draft, colours, images: colours[0].images });
            setNote('Photo added. Press Save to publish.');
        } catch {
            setNote('The upload failed. Try a smaller JPG or PNG.');
        } finally {
            setBusy(false);
        }
    };

    if (!user) {
        return <div className="admin-shell">
            <header className="admin-top"><span className="admin-brand">SÖLV</span><span className="admin-sub">Owner</span></header>
            <main className="admin-body">
                {recovery ? <>
                    <h1 className="page-title">باسورد جديد</h1>
                    <div className="form account-form">
                        <Field label="الباسورد الجديد"><input className="input" type="password" dir="ltr" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} autoComplete="new-password" /></Field>
                        <Field label="اكتبه تاني"><input className="input" type="password" dir="ltr" value={newPassword2} onChange={(event) => setNewPassword2(event.target.value)} autoComplete="new-password" /></Field>
                        {error ? <p className="error">{error}</p> : null}
                        <button type="button" className="btn btn-primary" disabled={busy} onClick={finishRecovery}>{busy ? 'بيتحفظ…' : 'احفظ الباسورد'}</button>
                    </div>
                </> : <>
                <h1 className="page-title">{forgot ? 'استرجاع الباسورد' : 'Sign in'}</h1>
                <div className="form account-form">
                    <Field label="Email"><input className="input" type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" /></Field>
                    {forgot ? null : <Field label="Password"><input className="input" type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" /></Field>}
                    {note ? <p className="note">{note}</p> : null}
                    {error ? <p className="error">{error}</p> : null}
                    {forgot
                        ? <button type="button" className="btn btn-primary" disabled={busy} onClick={sendReset}>{busy ? 'بيبعت…' : 'ابعت لينك الاسترجاع'}</button>
                        : <button type="button" className="btn btn-primary" disabled={busy} onClick={signIn}>{busy ? 'One moment…' : 'Sign in'}</button>}
                    <button type="button" className="link-clear" onClick={() => { setError(''); setForgot(!forgot); }}>
                        {forgot ? 'رجوع لتسجيل الدخول' : 'نسيت الباسورد'}
                    </button>
                </div>
                </>}
            </main>
        </div>;
    }

    if (checking) return <div className="admin-shell"><main className="admin-body"><p className="note">Checking access…</p></main></div>;

    if (!owner) {
        return <div className="admin-shell">
            <main className="admin-body">
                <h1 className="page-title">No access</h1>
                <p className="note">This account is not the shop owner.</p>
                {error ? <p className="error">{error}</p> : null}
                <button type="button" className="btn btn-ghost" onClick={signOut}>Sign out</button>
            </main>
        </div>;
    }

    return <div className="admin-shell">
        <header className="admin-top">
            <span className="admin-brand">SÖLV</span>
            <span className="admin-sub">Owner</span>
            <nav className="admin-tabs">
                <button type="button" className={tab === 'products' ? 'admin-tab is-on' : 'admin-tab'} onClick={() => { setTab('products'); setDraft(null); }}>Pieces</button>
                <button type="button" className={tab === 'orders' ? 'admin-tab is-on' : 'admin-tab'} onClick={() => { setTab('orders'); setDraft(null); }}>Orders</button>
                <button type="button" className={tab === 'customers' ? 'admin-tab is-on' : 'admin-tab'} onClick={() => { setTab('customers'); setDraft(null); setOpenCustomer(null); }}>العملاء</button>
                <button type="button" className={tab === 'campaigns' ? 'admin-tab is-on' : 'admin-tab'} onClick={() => { setTab('campaigns'); setDraft(null); setCampaignDraft(null); }}>العروض</button>
                <button type="button" className={tab === 'settings' ? 'admin-tab is-on' : 'admin-tab'} onClick={() => { setTab('settings'); setDraft(null); }}>الإعدادات</button>
            </nav>
            <button type="button" className="link-clear" onClick={signOut}>{user.email} · sign out</button>
        </header>

        <main className="admin-body">
            {note ? <p className="note">{note}</p> : null}

            {tab === 'products' && !draft ? <>
                <div className="page-head">
                    <h1 className="page-title">Pieces</h1>
                    <button type="button" className="btn btn-primary" onClick={() => setDraft({ ...blank })}>Add a piece</button>
                </div>
                <div className="admin-list">
                    {products.map((row) => <article className="admin-row" key={row.id}>
                        <div className="admin-row-main">
                            <strong>{row.name_en}</strong>
                            <span className="note">{row.id} · EGP {Number(row.price_egp).toLocaleString('en-EG')} · stock {row.stock} · {row.active ? 'live' : 'hidden'}</span>
                        </div>
                        <div className="admin-row-actions">
                            <button type="button" className="btn btn-ghost" onClick={() => setDraft({ ...row })}>Edit</button>
                            <button type="button" className="link-clear" onClick={() => remove(row)}>Delete</button>
                        </div>
                    </article>)}
                </div>
            </> : null}

            {tab === 'products' && draft ? <div className="form admin-form">
                <div className="page-head">
                    <h1 className="page-title">{draft.id ? 'Edit piece' : 'New piece'}</h1>
                    <button type="button" className="link-clear" onClick={() => setDraft(null)}>Back</button>
                </div>
                <Field label="Name (English)"><input className="input" value={draft.name_en || ''} onChange={(event) => setDraft({ ...draft, name_en: event.target.value })} /></Field>
                <Field label="Name (Arabic)"><input className="input" dir="rtl" value={draft.name_ar || ''} onChange={(event) => setDraft({ ...draft, name_ar: event.target.value })} /></Field>
                <Field label="Description (English)"><textarea className="input" rows={3} value={draft.description_en || ''} onChange={(event) => setDraft({ ...draft, description_en: event.target.value })} /></Field>
                <Field label="Description (Arabic)"><textarea className="input" rows={3} dir="rtl" value={draft.description_ar || ''} onChange={(event) => setDraft({ ...draft, description_ar: event.target.value })} /></Field>
                <Field label="Price in EGP"><input className="input" inputMode="numeric" value={draft.price_egp ?? 0} onChange={(event) => setDraft({ ...draft, price_egp: Number(event.target.value.replace(/[^\d.]/g, '')) || 0 })} /></Field>
                <Field label="Compare-at price (optional)"><input className="input" inputMode="numeric" value={draft.compare_at_egp ?? ''} onChange={(event) => setDraft({ ...draft, compare_at_egp: event.target.value ? Number(event.target.value.replace(/[^\d.]/g, '')) : null })} /></Field>
                <Field label="Stock"><input className="input" inputMode="numeric" value={draft.stock ?? 0} onChange={(event) => setDraft({ ...draft, stock: Number(event.target.value.replace(/[^\d]/g, '')) || 0 })} /></Field>
                <Field label="Sizes (comma separated)"><input className="input" value={(draft.sizes || []).join(', ')} onChange={(event) => setDraft({ ...draft, sizes: event.target.value.split(',').map((s) => s.trim()).filter(Boolean) })} /></Field>
                <Field label="Category"><input className="input" value={draft.category || ''} onChange={(event) => setDraft({ ...draft, category: event.target.value.trim() })} /></Field>
                <Field label="Colour name (English)"><input className="input" value={(draft.colours && draft.colours[0] && draft.colours[0].en) || ''} onChange={(event) => {
                    const colours = draft.colours && draft.colours.length ? [...draft.colours] : [{ key: 'default', en: '', ar: '', hex: '#142B49', images: [] }];
                    colours[0] = { ...colours[0], en: event.target.value };
                    setDraft({ ...draft, colours });
                }} /></Field>
                <Field label="Colour name (Arabic)"><input className="input" dir="rtl" value={(draft.colours && draft.colours[0] && draft.colours[0].ar) || ''} onChange={(event) => {
                    const colours = draft.colours && draft.colours.length ? [...draft.colours] : [{ key: 'default', en: '', ar: '', hex: '#142B49', images: [] }];
                    colours[0] = { ...colours[0], ar: event.target.value };
                    setDraft({ ...draft, colours });
                }} /></Field>
                <Field label="Colour code"><input className="input" value={(draft.colours && draft.colours[0] && draft.colours[0].key) || ''} onChange={(event) => {
                    const colours = draft.colours && draft.colours.length ? [...draft.colours] : [{ key: '', en: '', ar: '', hex: '#142B49', images: [] }];
                    colours[0] = { ...colours[0], key: event.target.value.trim().toLowerCase() };
                    setDraft({ ...draft, colours });
                }} /></Field>

                <div className="field">
                    <span className="field-label">Photos</span>
                    <div className="admin-photos">
                        {((draft.colours && draft.colours[0] && draft.colours[0].images) || []).map((src: string, index: number) => <div className="admin-photo" key={index}>
                            <img src={src} alt="" />
                            <button type="button" className="link-clear" onClick={() => {
                                const colours = [...draft.colours];
                                colours[0] = { ...colours[0], images: colours[0].images.filter((_, i) => i !== index) };
                                setDraft({ ...draft, colours, images: colours[0].images });
                            }}>Remove</button>
                        </div>)}
                    </div>
                    <input type="file" accept="image/*" onChange={(event) => upload(event.target.files ? event.target.files[0] : null)} />
                </div>

                <Field label="Live on the shop">
                    <input type="checkbox" checked={draft.active !== false} onChange={(event) => setDraft({ ...draft, active: event.target.checked })} />
                </Field>

                <button type="button" className="btn btn-primary" disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Save'}</button>
            </div> : null}

            {tab === 'customers' ? <>
                <div className="page-head">
                    <h1 className="page-title">العملاء</h1>
                    <span className="note">{customers.length} عميل</span>
                </div>
                <input className="input" value={customerQuery} onChange={(event) => setCustomerQuery(event.target.value)} placeholder="دوّر بالاسم أو الموبايل أو الإيميل" dir="rtl" />
                {openCustomer ? <div className="admin-list">
                    <button type="button" className="link-clear" onClick={() => setOpenCustomer(null)}>رجوع للعملاء</button>
                    <h2 className="page-title">{openCustomer.name || openCustomer.email}</h2>
                    <p className="note">{openCustomer.phone || 'مفيش رقم'} · {openCustomer.email}</p>
                    {orders.filter((row) => row.customer_id === openCustomer.id).length
                        ? orders.filter((row) => row.customer_id === openCustomer.id).map((row) => <article className="admin-row" key={row.id}>
                            <div className="admin-row-main">
                                <strong>{row.order_no || row.id}</strong>
                                <span className="note">{row.status} · {Number(row.total_egp || 0).toLocaleString('en-EG')} ج.م · {String(row.created_at || '').slice(0, 10)}</span>
                            </div>
                        </article>)
                        : <p className="note">مفيش طلبات لهذا العميل.</p>}
                </div> : <div className="admin-list">
                    {customers
                        .filter((row) => {
                            const q = customerQuery.trim().toLowerCase();
                            if (!q) return true;
                            return String(row.name || '').toLowerCase().indexOf(q) >= 0 || String(row.phone || '').indexOf(q) >= 0 || String(row.email || '').toLowerCase().indexOf(q) >= 0;
                        })
                        .map((row) => <button type="button" className="admin-row" key={row.id} onClick={() => setOpenCustomer(row)}>
                            <div className="admin-row-main">
                                <strong>{row.name || row.email}{row.profile_incomplete ? <span className="note"> · بيانات ناقصة</span> : null}</strong>
                                <span className="note">{row.phone || 'مفيش رقم'} · {row.email}</span>
                                <span className="note">{row.orders_count || 0} طلب · {Number(row.total_spent_egp || 0).toLocaleString('en-EG')} ج.م · من {String(row.joined_at || '').slice(0, 10)}</span>
                            </div>
                        </button>)}
                    {customers.length ? null : <p className="note">مفيش عملاء لسه.</p>}
                </div>}
            </> : null}

            {tab === 'campaigns' ? <>
                <div className="page-head">
                    <h1 className="page-title">العروض</h1>
                    <button type="button" className="btn btn-primary" onClick={() => { setCampaignError(''); setCampaignDraft({ title_en: '', title_ar: '', discount_value: 10, starts_at: new Date().toISOString().slice(0, 10), ends_at: '', active: true }); }}>عرض جديد</button>
                </div>
                <p className="note">العرض بيظهر في السلة، والخصم بيتحسب على السيرفر. أوقفه في أي وقت وهيختفي.</p>
                {campaignError ? <p className="note">{campaignError}</p> : null}
                {campaignDraft ? <div className="form admin-form">
                    <Field label="اسم العرض (عربي)"><input className="input" dir="rtl" value={campaignDraft.title_ar || ''} onChange={(event) => setCampaignDraft({ ...campaignDraft, title_ar: event.target.value })} /></Field>
                    <Field label="اسم العرض (إنجليزي)"><input className="input" dir="ltr" value={campaignDraft.title_en || ''} onChange={(event) => setCampaignDraft({ ...campaignDraft, title_en: event.target.value })} /></Field>
                    <Field label="نسبة الخصم %"><input className="input" inputMode="numeric" value={campaignDraft.discount_value ?? ''} onChange={(event) => setCampaignDraft({ ...campaignDraft, discount_value: Number(event.target.value.replace(/[^0-9.]/g, '')) || 0 })} /></Field>
                    <Field label="يبدأ"><input className="input" type="date" dir="ltr" value={String(campaignDraft.starts_at || '').slice(0, 10)} onChange={(event) => setCampaignDraft({ ...campaignDraft, starts_at: event.target.value || null })} /></Field>
                    <Field label="ينتهي (فاضية = مفتوح)"><input className="input" type="date" dir="ltr" value={String(campaignDraft.ends_at || '').slice(0, 10)} onChange={(event) => setCampaignDraft({ ...campaignDraft, ends_at: event.target.value || null })} /></Field>
                    <Field label="شغّال"><input type="checkbox" checked={campaignDraft.active !== false} onChange={(event) => setCampaignDraft({ ...campaignDraft, active: event.target.checked })} /></Field>
                    <div className="admin-row-actions">
                        <button type="button" className="btn btn-primary" disabled={busy} onClick={saveCampaign}>{busy ? 'بيتحفظ…' : 'احفظ'}</button>
                        <button type="button" className="link-clear" onClick={() => setCampaignDraft(null)}>رجوع</button>
                    </div>
                </div> : <div className="admin-list">
                    {campaigns.length ? campaigns.map((row) => <article className="admin-row" key={row.id}>
                        <div className="admin-row-main">
                            <strong>{row.title_ar || row.title_en || row.id}</strong>
                            <span className="note">خصم {row.discount_value}% · {row.active ? 'شغّال' : 'موقوف'}{row.ends_at ? ' · لحد ' + String(row.ends_at).slice(0, 10) : ''}</span>
                        </div>
                        <div className="admin-row-actions">
                            <button type="button" className="btn btn-ghost" onClick={() => { setCampaignError(''); setCampaignDraft({ ...row }); }}>تعديل</button>
                            {row.active ? <button type="button" className="link-clear" onClick={() => stopCampaign(row.id)}>أوقف</button> : null}
                            <button type="button" className="link-clear" onClick={() => removeCampaign(row.id)}>امسح</button>
                        </div>
                    </article>) : <p className="note">مفيش عروض لسه.</p>}
                </div>}
            </> : null}

            {tab === 'settings' ? <>
                <h1 className="page-title">إعدادات المتجر</h1>
                <p className="note">اللينكات والأرقام اللي بتظهر في الفوتر. سيب أي خانة فاضية وعنصرها مش هيظهر.</p>
                <div className="form account-form">
                    <Field label="واتساب (بالكود الدولي بدون +)"><input className="input" inputMode="tel" dir="ltr" value={form.whatsapp} onChange={(event) => setForm({ ...form, whatsapp: event.target.value })} placeholder="201557864784" /></Field>
                    <Field label="رقم التليفون"><input className="input" inputMode="tel" dir="ltr" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} placeholder="201557864784" /></Field>
                    <Field label="إنستجرام"><input className="input" dir="ltr" value={form.instagram} onChange={(event) => setForm({ ...form, instagram: event.target.value })} placeholder="https://instagram.com/…" /></Field>
                    <Field label="فيسبوك"><input className="input" dir="ltr" value={form.facebook} onChange={(event) => setForm({ ...form, facebook: event.target.value })} placeholder="https://facebook.com/…" /></Field>
                    <Field label="تيك توك"><input className="input" dir="ltr" value={form.tiktok} onChange={(event) => setForm({ ...form, tiktok: event.target.value })} placeholder="https://tiktok.com/@…" /></Field>
                    <Field label="مصاريف الشحن (ج.م)"><input className="input" inputMode="numeric" value={form.shipping_fee} onChange={(event) => setForm({ ...form, shipping_fee: event.target.value })} placeholder="70" /></Field>
                    <Field label="الشحن يبقى مجاني بعد (ج.م)"><input className="input" inputMode="numeric" value={form.free_shipping_threshold} onChange={(event) => setForm({ ...form, free_shipping_threshold: event.target.value })} placeholder="3000" /></Field>
                    {formError ? <p className="error">{formError}</p> : null}
                    <button type="button" className="btn btn-primary" disabled={busy} onClick={saveSettings}>{busy ? 'بيتحفظ…' : 'احفظ'}</button>
                </div>
            </> : null}

            {tab === 'orders' ? <>
                <h1 className="page-title">Orders</h1>
                {orders.length === 0 ? <p className="note">No orders yet.</p> : <div className="admin-list">
                    {orders.map((order) => <article className="admin-order" key={order.id}>
                        <div className="admin-row-main">
                            <strong>{order.order_number}</strong>
                            <span className="note">{new Date(order.created_at).toLocaleString('en-GB')} · {order.customer_name} · {order.customer_phone} · {order.customer_email || 'no email'}</span>
                            <span className="note">{order.governorate} · {order.address}</span>
                            <span className="note">{Array.isArray(order.items) ? order.items.map((line: any) => `${line.qty}× ${line.name_en || line.product_id} ${line.colour || ''} ${line.size || ''}`).join(', ') : ''}</span>
                            {order.notes ? <span className="note">Note: {order.notes}</span> : null}
                        </div>
                        <div className="admin-row-actions">
                            <strong>EGP {Number(order.total_egp).toLocaleString('en-EG')}</strong>
                            <select className="input input-sm" value={order.status || 'new'} disabled={order.status === 'cancelled'} onChange={async (event) => {
                                await admin.setOrderStatus(order.id, event.target.value);
                                await loadAll();
                            }}>
                                {['new', 'confirmed', 'shipped', 'delivered', 'cancelled'].map((status) => <option key={status} value={status}>{status}</option>)}
                            </select>
                            <button type="button" className="btn btn-ghost btn-xs" disabled={order.status === 'cancelled' || order.status === 'shipped' || order.status === 'delivered'} onClick={async () => {
                                setNote('');
                                try {
                                    const result = await admin.cancelOrder(order.id);
                                    if (result && result.cancelled) {
                                        const back = Array.isArray(result.restored) ? result.restored.reduce((total: number, line: any) => total + Number(line.qty || 0), 0) : 0;
                                        setNote(order.order_number + ' cancelled. ' + back + ' item(s) put back in stock.');
                                    } else {
                                        setNote(order.order_number + ': ' + ((result && result.reason) || 'not cancelled') + '. Nothing was changed.');
                                    }
                                } catch (problem: any) {
                                    setNote('Could not cancel ' + order.order_number + ': ' + String((problem && problem.message) || problem));
                                }
                                await loadAll();
                            }}>Cancel</button>
                            <button type="button" className="link-clear" disabled={order.status !== 'cancelled'} title={order.status === 'cancelled' ? 'Removes the record for good. Stock is not returned.' : 'Cancel the order first'} onClick={async () => {
                                setNote('');
                                if (!window.confirm('Delete ' + order.order_number + ' for good? The order record is removed and the stock is not returned.')) return;
                                try {
                                    await admin.deleteOrder(order.id);
                                    setNote(order.order_number + ' deleted.');
                                } catch (problem: any) {
                                    setNote('Could not delete ' + order.order_number + ': ' + String((problem && problem.message) || problem) + '. Cancel the order first.');
                                }
                                await loadAll();
                            }}>Delete</button>
                        </div>
                    </article>)}
                </div>}
            </> : null}
        </main>
    </div>;
}
