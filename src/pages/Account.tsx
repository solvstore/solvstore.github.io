import React, { useEffect, useState } from 'react';
import { orders as ordersApi, profiles as profilesApi } from '../data/remote';
import { money } from '../lib/format';
import type { Ctx } from '../types';

type Mode = 'in' | 'up' | 'forgot';

export function AccountPage({ ctx }: { ctx: Ctx }) {
    const [mode, setMode] = useState<Mode>('in');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const [mine, setMine] = useState<any[]>([]);
    const [name, setName] = useState('');
    const [phone, setPhone] = useState('');
    const [profileBusy, setProfileBusy] = useState(false);
    const [profileNote, setProfileNote] = useState('');

    useEffect(() => {
        let live = true;
        if (!ctx.user) {
            setMine([]);
            return;
        }
        ordersApi.mine()
            .then((rows) => { if (live) setMine(rows); })
            .catch(() => { if (live) setMine([]); });
        profilesApi.get(ctx.user.id)
            .then((row) => { if (live && row) { setName(String(row.name || '')); setPhone(String(row.phone || '')); } })
            .catch(() => { /* the order list still works without the profile */ });
        return () => { live = false; };
    }, [ctx.user]);

    const submit = async () => {
        setError('');
        setNotice('');
        const clean = email.trim().toLowerCase();
        if (mode !== 'forgot' && password.length < 6) {
            setError(ctx.t('Use at least 6 characters for the password.', 'خلي الباسورد 6 حروف على الأقل.'));
            return;
        }
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(clean)) {
            setError(ctx.t('Enter a valid email address.', 'اكتب إيميل صح.'));
            return;
        }
        setBusy(true);
        try {
            if (mode === 'forgot') {
                const { auth } = await import('../data/remote');
                await auth.recover(clean);
                setNotice(ctx.t('Check your inbox for the reset link.', 'بص على إيميلك، فيه لينك تغيير الباسورد.'));
            } else if (mode === 'up') {
                if (name.trim().length < 2) {
                    setError(ctx.t('Write your name.', 'اكتب اسمك.'));
                    setBusy(false);
                    return;
                }
                if (!/^01[0125][0-9]{8}$/.test(phone.trim())) {
                    setError(ctx.t('Write an Egyptian mobile number, 11 digits starting 01.', 'اكتب رقم موبايل مصري، 11 رقم ويبدأ بـ 01.'));
                    setBusy(false);
                    return;
                }
                await ctx.signUp(clean, password, { name: name.trim(), phone: phone.trim() });
            } else {
                await ctx.signIn(clean, password);
            }
            setPassword('');
        } catch (failure) {
            const message = String((failure as Error).message || '');
            if (/already registered|already exists/i.test(message)) {
                setError(ctx.t('This email already has an account. Sign in instead.', 'الإيميل ده عليه حساب بالفعل. سجّل دخول.'));
            } else if (mode === 'forgot') {
                setError(ctx.t(
                    'That address could not be used. Check it is spelled right, or message us on WhatsApp.',
                    'الإيميل ده مش مقبول. اتأكد إنه مكتوب صح، أو كلّمنا على واتساب.',
                ));
            } else if (/invalid|credentials/i.test(message)) {
                setError(ctx.t('Wrong email or password.', 'الإيميل أو الباسورد غلط.'));
            } else {
                setError(ctx.t('That did not work. Try again in a moment.', 'محصلش حاجة. جرب تاني بعد شوية.'));
            }
        } finally {
            setBusy(false);
        }
    };

    if (ctx.user) {
        return <section className="wrap page">
            <div className="page-head">
                <h1 className="page-title">{ctx.t('My account', 'حسابي')}</h1>
                <button type="button" className="link-clear" onClick={() => { ctx.signOutUser(); }}>{ctx.t('Sign out', 'خروج')}</button>
            </div>
            <div className="form account-form profile-form">
                <label className="field">
                    <span className="field-label">{ctx.t('Full name', 'الاسم بالكامل')}</span>
                    <input className="input" value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" />
                </label>
                <label className="field">
                    <span className="field-label">{ctx.t('Mobile number', 'رقم الموبايل')}</span>
                    <input className="input" type="tel" dir="ltr" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="01xxxxxxxxx" autoComplete="tel" />
                </label>
                <p className="note">{ctx.user.email}</p>
                {profileNote ? <p className="note">{profileNote}</p> : null}
                <button type="button" className="btn btn-primary" disabled={profileBusy} onClick={async () => {
                    setProfileNote('');
                    if (!/^01[0125][0-9]{8}$/.test(phone.trim())) {
                        setProfileNote(ctx.t('Write an Egyptian mobile number, 11 digits starting 01.', 'اكتب رقم موبايل مصري، 11 رقم ويبدأ بـ 01.'));
                        return;
                    }
                    if (name.trim().length < 2) {
                        setProfileNote(ctx.t('Write your name.', 'اكتب اسمك.'));
                        return;
                    }
                    setProfileBusy(true);
                    try {
                        await profilesApi.save(ctx.user.id, ctx.user.email, { name: name.trim(), phone: phone.trim() });
                        setProfileNote(ctx.t('Saved.', 'اتحفظ.'));
                    } catch {
                        setProfileNote(ctx.t('Could not save. Try again.', 'مش قادرين نحفظ، جرّب تاني.'));
                    } finally {
                        setProfileBusy(false);
                    }
                }}>{profileBusy ? ctx.t('Saving…', 'بيتحفظ…') : ctx.t('Save my details', 'احفظ بياناتي')}</button>
            </div>

            <h2 className="section-title">{ctx.t('My orders', 'طلباتي')}</h2>
            {mine.length === 0 ? <div className="empty">
                <p>{ctx.t('No orders yet.', 'مفيش طلبات لسه.')}</p>
                <button type="button" className="btn btn-primary" onClick={() => ctx.go({ name: 'shop' })}>{ctx.t('Shop the drop', 'تسوّق الدروب')}</button>
            </div> : <div className="order-list">
                {mine.map((order) => <article className="order-card" key={order.id || order.order_number}>
                    <div className="order-head">
                        <strong>{order.order_number}</strong>
                        <span className={`status status-${order.status}`}>{order.status}</span>
                    </div>
                    <p className="note">{new Date(order.created_at).toLocaleDateString(ctx.lang === 'ar' ? 'ar-EG' : 'en-GB')}</p>
                    <ul className="order-lines">
                        {(Array.isArray(order.items) ? order.items : []).map((line: any, index: number) => <li key={index}>
                            {ctx.lang === 'ar' ? (line.name_ar || line.nameAr || line.name) : (line.name_en || line.nameEn || line.name)} · {line.size} · ×{line.qty}
                        </li>)}
                    </ul>
                    <div className="order-total">{money(Number(order.total_egp) || 0, ctx.lang)}</div>
                </article>)}
            </div>}
        </section>;
    }

    return <section className="wrap page">
        <h1 className="page-title">{mode === 'up' ? ctx.t('Create an account', 'اعمل حساب') : mode === 'forgot' ? ctx.t('Reset your password', 'غيّر الباسورد') : ctx.t('Sign in', 'تسجيل الدخول')}</h1>
        <p className="note">{ctx.t(
            'An account keeps your orders together and makes checkout one step.',
            'الحساب بيجمع طلباتك في مكان واحد وبيخلي الطلب خطوة واحدة.',
        )}</p>

        <div className="form account-form">
            {mode === 'up' ? <>
                <label className="field">
                    <span className="field-label">{ctx.t('Full name', 'الاسم بالكامل')}</span>
                    <input className="input" value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" />
                </label>
                <label className="field">
                    <span className="field-label">{ctx.t('Mobile number', 'رقم الموبايل')}</span>
                    <input className="input" type="tel" dir="ltr" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="01xxxxxxxxx" autoComplete="tel" />
                </label>
            </> : null}
            <label className="field">
                <span className="field-label">{ctx.t('Email', 'الإيميل')}</span>
                <input className="input" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} />
            </label>
            {mode !== 'forgot' ? <label className="field">
                <span className="field-label">{ctx.t('Password', 'الباسورد')}</span>
                <input className="input" type="password" autoComplete={mode === 'up' ? 'new-password' : 'current-password'} value={password} onChange={(event) => setPassword(event.target.value)} />
            </label> : null}

            {error ? <p className="error">{error}</p> : null}
            {notice ? <p className="note">{notice}</p> : null}

            <button type="button" className="btn btn-primary" disabled={busy} onClick={submit}>
                {busy ? ctx.t('One moment…', 'لحظة…') : mode === 'up' ? ctx.t('Create account', 'اعمل الحساب') : mode === 'forgot' ? ctx.t('Send the reset link', 'ابعت لينك التغيير') : ctx.t('Sign in', 'دخول')}
            </button>

            <div className="account-links">
                {mode !== 'in' ? <button type="button" className="link-clear" onClick={() => { setMode('in'); setError(''); setNotice(''); }}>{ctx.t('I already have an account', 'عندي حساب بالفعل')}</button> : null}
                {mode !== 'up' ? <button type="button" className="link-clear" onClick={() => { setMode('up'); setError(''); setNotice(''); }}>{ctx.t('Create a new account', 'اعمل حساب جديد')}</button> : null}
                {mode !== 'forgot' ? <button type="button" className="link-clear" onClick={() => { setMode('forgot'); setError(''); setNotice(''); }}>{ctx.t('Forgot your password?', 'نسيت الباسورد؟')}</button> : null}
            </div>
        </div>
    </section>;
}
