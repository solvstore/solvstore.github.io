import React, { useState } from 'react';
import { auth } from '../data/remote';
import type { Ctx } from '../types';

export function ResetPage({ ctx }: { ctx: Ctx }) {
    const [password, setPassword] = useState('');
    const [repeat, setRepeat] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const hasToken = Boolean(auth.recoveryToken());

    const submit = async () => {
        setError('');
        if (password.length < 6) {
            setError(ctx.t('Use at least 6 characters for the password.', 'خلي الباسورد 6 حروف على الأقل.'));
            return;
        }
        if (password !== repeat) {
            setError(ctx.t('The two passwords do not match.', 'الباسوردين مش زي بعض.'));
            return;
        }
        setBusy(true);
        try {
            const user = await auth.completeRecovery(password);
            await ctx.signIn(user.email, password);
            ctx.go({ name: 'account' });
        } catch {
            setError(ctx.t('This reset link has expired. Ask for a new one from the sign-in page.', 'لينك التغيير انتهت صلاحيته. اطلب واحد جديد من صفحة الدخول.'));
        } finally {
            setBusy(false);
        }
    };

    return <section className="wrap page">
        <h1 className="page-title">{ctx.t('Set a new password', 'حدد باسورد جديد')}</h1>
        {!hasToken ? <div className="empty">
            <p>{ctx.t('Open the link from the reset email to choose a new password.', 'افتح اللينك اللي في الإيميل عشان تحدد باسورد جديد.')}</p>
            <button type="button" className="btn btn-primary" onClick={() => ctx.go({ name: 'account' })}>{ctx.t('Back to sign in', 'رجوع لتسجيل الدخول')}</button>
        </div> : <div className="form account-form">
            <label className="field">
                <span className="field-label">{ctx.t('New password', 'الباسورد الجديد')}</span>
                <input className="input" type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} />
            </label>
            <label className="field">
                <span className="field-label">{ctx.t('Repeat the password', 'كرر الباسورد')}</span>
                <input className="input" type="password" autoComplete="new-password" value={repeat} onChange={(event) => setRepeat(event.target.value)} />
            </label>
            {error ? <p className="error">{error}</p> : null}
            <button type="button" className="btn btn-primary" disabled={busy} onClick={submit}>
                {busy ? ctx.t('Saving…', 'بيتحفظ…') : ctx.t('Save and sign in', 'احفظ وادخل')}
            </button>
        </div>}
    </section>;
}
