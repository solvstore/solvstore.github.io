import type { Colour, Product } from '../types';

const viewLabels = { en: ['FRONT', 'BACK', 'DETAIL'], ar: ['أمامي', 'خلفي', 'تفاصيل'] };

function escapeXml(text: string): string {
    return text.replace(/[<>&'"]/g, (character) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' }[character] as string));
}

// Product photography is not in yet, so every colour gets three clean studio
// slots: a tinted ground in the colour itself, the view name, and the piece.
// Uploading a real photo in the dashboard replaces the slot.
export function slotImage(product: Product, colour: Colour, view: number, lang: 'en' | 'ar' = 'en'): string {
    const label = viewLabels[lang][view % 3];
    const name = lang === 'ar' ? product.nameAr : product.nameEn;
    const colourName = lang === 'ar' ? colour.ar : colour.en;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000">
<defs>
<linearGradient id="ground" x1="0" y1="0" x2="0" y2="1">
<stop offset="0" stop-color="#F7F8FA"/>
<stop offset="1" stop-color="#E3E6EA"/>
</linearGradient>
</defs>
<rect width="800" height="1000" fill="url(#ground)"/>
<circle cx="400" cy="430" r="248" fill="${colour.hex}" opacity="0.12"/>
<circle cx="400" cy="430" r="120" fill="${colour.hex}" opacity="0.55"/>
<text x="48" y="74" font-family="Inter, Helvetica, Arial, sans-serif" font-size="19" letter-spacing="6" fill="#9AA0A6">SÖLV</text>
<text x="752" y="74" text-anchor="end" font-family="Inter, Helvetica, Arial, sans-serif" font-size="17" letter-spacing="4" fill="#9AA0A6">${lang === 'ar' ? 'عينة' : 'SAMPLE'}</text>
<text x="400" y="782" text-anchor="middle" font-family="Inter, Helvetica, Arial, sans-serif" font-size="30" letter-spacing="8" fill="#142B49">${label}</text>
<text x="400" y="838" text-anchor="middle" font-family="Inter, Helvetica, Arial, sans-serif" font-size="22" fill="#6B7280">${escapeXml(colourName)} / ${escapeXml(name)}</text>
<rect x="48" y="912" width="704" height="1" fill="#C9CED5"/>
<text x="400" y="960" text-anchor="middle" font-family="Inter, Helvetica, Arial, sans-serif" font-size="17" letter-spacing="3" fill="#9AA0A6">${lang === 'ar' ? 'مكان صورة' : 'PHOTO SLOT'}</text>
</svg>`;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function imagesFor(product: Product, colour: Colour, lang: 'en' | 'ar' = 'en'): string[] {
    if (colour.images.length > 0) return colour.images;
    return [0, 1, 2].map((view) => slotImage(product, colour, view, lang));
}
