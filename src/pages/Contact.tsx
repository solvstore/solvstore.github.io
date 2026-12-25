import React, { useState } from 'react';
import { newsletter } from '../data/remote';
import { IconMail } from '../lib/icons';
import { IconCash, IconChat, IconMap, IconTruck, IconWhatsApp } from '../lib/icons';
import type { Ctx } from '../types';

export function ContactPage({ ctx }: { ctx: Ctx }) {
    const wa = `https://wa.me/${ctx.settings.whatsapp}`;
    const [email, setEmail] = useState('');
    const [mailState, setMailState] = useState<'idle' | 'busy' | 'done' | 'error'>('idle');
    const sendMail = async () => {
        if (!email.trim() || mailState === 'busy') return;
        setMailState('busy');
        try {
            await newsletter.subscribe(email);
            setMailState('done');
            setEmail('');
        } catch {
            setMailState('error');
        }
    };
    return <section className="wrap page">
        <p className="label">{ctx.t('Contact', 'تواصل معنا')}</p>
        <h1 className="page-title">{ctx.t('Talk to the studio', 'كلّم الاستوديو')}</h1>
        <p className="lede">{ctx.t(
            'SÖLV is a small menswear studio in Alexandria. WhatsApp is the fastest way to reach us about a size, a colour or an order.',
            'SÖLV استوديو صغير للملابس الرجالي في الإسكندرية. واتساب أسرع طريقة تكلمنا بيها عن مقاس أو لون أو طلب.',
        )}</p>
        <div className="contact-grid">
            <a className="contact-card" href={wa} target="_blank" rel="noreferrer">
                <span className="contact-icon"><IconWhatsApp size={22} /></span>
                <strong>{ctx.t('WhatsApp', 'واتساب')}</strong>
                <span className="muted" dir="ltr">+20 155 786 4784</span>
            </a>
            <div className="contact-card">
                <span className="contact-icon"><IconMap size={22} /></span>
                <strong>{ctx.t('Where we are', 'مكاننا')}</strong>
                <span className="muted">{ctx.t('Alexandria, Egypt', 'الإسكندرية، مصر')}</span>
            </div>
            <div className="contact-card">
                <span className="contact-icon"><IconCash size={22} /></span>
                <strong>{ctx.t('Paying', 'الدفع')}</strong>
                <span className="muted">{ctx.t('Cash on delivery across Egypt.', 'الدفع عند الاستلام في كل مصر.')}</span>
            </div>
            <div className="contact-card">
                <span className="contact-icon"><IconTruck size={22} /></span>
                <strong>{ctx.t('Shipping', 'الشحن')}</strong>
                <span className="muted">{ctx.t('To every governorate, free over 3,000.', 'لكل المحافظات، ومجاني فوق 3,000.')}</span>
            </div>
        </div>
        <div className="hx-news contact-news">
            <div className="hx-news-icon"><IconMail size={24} /></div>
            <h2 className="hx-news-title">{ctx.t('Join the SÖLV list', 'اشترك في نشرة SÖLV')}</h2>
            <p className="hx-news-sub">{ctx.t('New pieces and restocks, by email. Nothing else.', 'القطع الجديدة ورجوع المقاسات، على إيميلك. مفيش حاجة تانية.')}</p>
            {mailState === 'done'
                ? <p className="hx-news-done">{ctx.t('You are on the list. Thank you.', 'انت على اللستة. شكرًا.')}</p>
                : <form className="hx-news-form" onSubmit={(event) => { event.preventDefault(); sendMail(); }}>
                    <input className="hx-news-input" type="email" required value={email} onChange={(event) => setEmail(event.target.value)}
                        placeholder={ctx.t('Your email', 'إيميلك')} aria-label={ctx.t('Your email', 'إيميلك')} />
                    <button type="submit" className="hx-news-go" disabled={mailState === 'busy'} aria-label={ctx.t('Subscribe', 'اشترك')}>→</button>
                </form>}
            {mailState === 'error' ? <p className="hx-news-error">{ctx.t('That did not go through. Try again, or message us on WhatsApp.', 'مش عارف أسجلها. جرّب تاني أو كلّمنا على واتساب.')}</p> : null}
        </div>
        <div className="contact-actions">
            <a className="btn btn-primary" href={wa} target="_blank" rel="noreferrer">
                <IconChat size={16} /> {ctx.t('Message us on WhatsApp', 'كلّمنا على واتساب')}
            </a>
            <button type="button" className="btn btn-ghost" onClick={() => ctx.go({ name: 'track' })}>{ctx.t('Track an order', 'تابع طلب')}</button>
            <button type="button" className="btn btn-ghost" onClick={() => ctx.go({ name: 'shop' })}>{ctx.t('Shop the pieces', 'شوف القطع')}</button>
        </div>
    </section>;
}
