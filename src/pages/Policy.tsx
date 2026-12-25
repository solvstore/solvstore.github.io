import React from 'react';
import { IconWhatsApp } from '../lib/icons';
import type { Ctx } from '../types';

// The owner's own words, approved for these pages. Do not rewrite or shorten
// them; the only moving part is the WhatsApp number, which comes from settings.
function waDigits(ctx: Ctx): string {
    return String(ctx.settings.whatsapp || '201557864784').replace(/[^\d]/g, '');
}

function waNumber(ctx: Ctx): string {
    return waDigits(ctx).replace(/^20/, '0');
}

function WhatsAppLine({ ctx }: { ctx: Ctx }) {
    return <a className="policy-wa" href={`https://wa.me/${waDigits(ctx)}`} target="_blank" rel="noreferrer">
        <IconWhatsApp size={18} />
        <span>كلّمني على واتساب</span>
    </a>;
}

export function ReturnsPage({ ctx }: { ctx: Ctx }) {
    return <section className="wrap page policy">
        <h1 className="page-title">سياسة الاستبدال والاسترجاع</h1>
        <div className="policy-body">
            <p>عندك 14 يوم من يوم ما توصلك القطعة إنك تستبدلها أو ترجعها.</p>
            <p>الشرط إن القطعة متكونش اتلبست ولا اتغسلت، والتاج لسه عليها.</p>
            <p>لو المقاس مش مظبوط، كلمني على واتساب والشيبمنت على العميل. ولو القطعة فيها عيب أو جاتلك غلط، الإرجاع علينا وإحنا بنبعت البديل.</p>
            <p>الفلوس بترجعلك كاش أو تحويل في 7 أيام من يوم ما القطعة توصلني.</p>
            <p>أي حالة تانية، كلمني على واتساب ونتفاهم.</p>
            <p>كل حاجة على واتساب: {waNumber(ctx)}.</p>
        </div>
        <WhatsAppLine ctx={ctx} />
    </section>;
}

export function ShippingPage({ ctx }: { ctx: Ctx }) {
    return <section className="wrap page policy">
        <h1 className="page-title">الشحن والتوصيل</h1>
        <div className="policy-body">
            <p>بنشحن لكل محافظات مصر، الـ27 كلهم.</p>
            <p>الشحن 70 جنيه على أي أوردر، ومجاني لو الأوردر فوق 3000 جنيه.</p>
            <p>الدفع كاش عند الاستلام، مش بتدفع أي حاجة قبل ما القطعة توصلك.</p>
            <p>التوصيل من 2 إلى 4 أيام عمل في كل المحافظات.</p>
            <p>عايز تعرف أوردرك فين؟ كلمني على واتساب: {waNumber(ctx)}.</p>
        </div>
        <WhatsAppLine ctx={ctx} />
    </section>;
}
