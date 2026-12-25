import type { Category, Colour, Coupon, Product, Review, Settings, Variant } from '../types';

export const seedCategories: Category[] = [
    { id: 'hoodies', en: 'Hoodies', ar: 'هوديز', order: 1 },
    { id: 'crewnecks', en: 'Crewnecks', ar: 'سويت شيرت', order: 2 },
];

export const letterSizes = ['S', 'M', 'L', 'XL', 'XXL'];
export const waistSizes = ['30', '32', '34', '36', '38'];

const palette: Record<string, { en: string; ar: string; hex: string }> = {
    black: { en: 'Black', ar: 'أسود', hex: '#14171A' },
    bone: { en: 'Bone', ar: 'عضمي', hex: '#EDE7DA' },
    navy: { en: 'Navy', ar: 'كحلي', hex: '#142B49' },
    grey: { en: 'Grey', ar: 'رمادي', hex: '#9AA0A6' },
    white: { en: 'Off white', ar: 'أوف وايت', hex: '#F4F3EF' },
    sand: { en: 'Sand', ar: 'رملي', hex: '#D8CBB6' },
    olive: { en: 'Olive', ar: 'زيتي', hex: '#687258' },
    red: { en: 'Red', ar: 'أحمر', hex: '#E63037' },
    burgundy: { en: 'Burgundy', ar: 'عنابي', hex: '#703355' },
    brown: { en: 'Brown', ar: 'بني', hex: '#3C2F2C' },
    charcoal: { en: 'Charcoal', ar: 'فحمي', hex: '#33373B' },
    clay: { en: 'Clay', ar: 'طيني', hex: '#9A6A52' },
};

function colour(productId: string, key: keyof typeof palette): Colour {
    const entry = palette[key];
    return { id: `${productId}-${key}`, en: entry.en, ar: entry.ar, hex: entry.hex, images: [] };
}

function hash(text: string): number {
    let value = 2166136261;
    for (let index = 0; index < text.length; index += 1) {
        value ^= text.charCodeAt(index);
        value = Math.imul(value, 16777619);
    }
    return Math.abs(value);
}

// A small first drop: mostly 3 to 8 per variant, some sold out, some nearly gone.
function stockFor(productId: string, colourId: string, size: string): number {
    const seed = hash(`${productId}|${colourId}|${size}`);
    if (seed % 8 === 0) return 0;
    if (seed % 17 === 0) return 1;
    if (seed % 11 === 0) return 2;
    return 3 + (seed % 6);
}

function variantsFor(productId: string, colours: Colour[], sizes: string[]): Variant[] {
    const rows: Variant[] = [];
    colours.forEach((colourEntry) => {
        sizes.forEach((size) => {
            rows.push({ colourId: colourEntry.id, size, stock: stockFor(productId, colourEntry.id, size) });
        });
    });
    return rows;
}

type Draft = {
    id: string;
    nameEn: string;
    nameAr: string;
    descEn: string;
    descAr: string;
    price: number;
    compareAt: number | null;
    categoryId: string;
    badge: 'new' | 'best' | null;
    colours: (keyof typeof palette)[];
    sizes: string[];
    materialsEn: string;
    materialsAr: string;
    fitEn: string;
    fitAr: string;
    careEn: string;
    careAr: string;
    createdAt: string;
};

const drafts: Draft[] = [
    {
        id: 'p1',
        nameEn: 'Red Zip Hoodie',
        nameAr: 'هودي بسحاب أحمر',
        descEn: 'Full zip, stand collar, clean chest, metal zip.',
        descAr: 'سحاب كامل، رقبة واقفة، صدر نضيف، سحاب معدن.',
        price: 2100,
        compareAt: null,
        categoryId: 'hoodies',
        badge: 'best',
        colours: ['red'],
        sizes: letterSizes,
        materialsEn: '80% cotton, 20% polyester, 420 gsm.',
        materialsAr: 'قطن 80%، بوليستر 20%، 420 جرام.',
        fitEn: 'Regular fit, roomy through the chest.',
        fitAr: 'قصة عادية، واسعة في الصدر.',
        careEn: 'Zip closed, cold wash, hang dry.',
        careAr: 'اقفل السحاب، غسيل بارد، نشّف معلق.',
        createdAt: '2026-12-22T10:00:00.000Z',
    },
    {
        id: 'p2',
        nameEn: 'Olive Oversized Hoodie',
        nameAr: 'هودي أوفرسايز زيتي',
        descEn: '480 gsm brushed fleece, double hood, dropped shoulder.',
        descAr: 'فليس مبطن 480 جرام، هود مزدوج، كتف مسدول.',
        price: 2250,
        compareAt: 2600,
        categoryId: 'hoodies',
        badge: 'new',
        colours: ['olive'],
        sizes: letterSizes,
        materialsEn: '80% cotton, 20% polyester, 480 gsm brushed fleece.',
        materialsAr: 'قطن 80%، بوليستر 20%، فليس مبطن 480 جرام.',
        fitEn: 'Oversized. Take one size down if you want it regular.',
        fitAr: 'أوفرسايز. نزّل مقاس لو عايزها عادية.',
        careEn: 'Cold wash inside out, no fabric softener.',
        careAr: 'غسيل بارد على الوش التاني، من غير منعّم.',
        createdAt: '2026-12-20T10:00:00.000Z',
    },
    {
        id: 'p3',
        nameEn: 'Charcoal Heavy Crewneck',
        nameAr: 'سويت شيرت تقيل فحمي',
        descEn: 'No hood, no print, just weight and a clean neckline.',
        descAr: 'من غير هود ومن غير طبعات، تقل وركبة نضيفة.',
        price: 1950,
        compareAt: 2300,
        categoryId: 'crewnecks',
        badge: 'new',
        colours: ['charcoal'],
        sizes: letterSizes,
        materialsEn: '100% cotton loopback, 450 gsm.',
        materialsAr: 'قطن 100% لوب باك، 450 جرام.',
        fitEn: 'Boxy and slightly cropped.',
        fitAr: 'قصة مربعة وقصيرة شوية.',
        careEn: 'Cold wash, reshape while damp.',
        careAr: 'غسيل بارد، رجّع الشكل وهو مبلول.',
        createdAt: '2026-12-18T10:00:00.000Z',
    },
    {
        id: 'p4',
        nameEn: 'Burgundy Heavy Crewneck',
        nameAr: 'سويت شيرت تقيل عنابي',
        descEn: 'No hood, no print, just weight and a clean neckline.',
        descAr: 'من غير هود ومن غير طبعات، تقل وركبة نضيفة.',
        price: 1950,
        compareAt: 2300,
        categoryId: 'crewnecks',
        badge: null,
        colours: ['burgundy'],
        sizes: letterSizes,
        materialsEn: '100% cotton loopback, 450 gsm.',
        materialsAr: 'قطن 100% لوب باك، 450 جرام.',
        fitEn: 'Boxy and slightly cropped.',
        fitAr: 'قصة مربعة وقصيرة شوية.',
        careEn: 'Cold wash, reshape while damp.',
        careAr: 'غسيل بارد، رجّع الشكل وهو مبلول.',
        createdAt: '2026-12-15T10:00:00.000Z',
    },
    {
        id: 'p5',
        nameEn: 'Brown Heavy Crewneck',
        nameAr: 'سويت شيرت تقيل بني',
        descEn: 'No hood, no print, just weight and a clean neckline.',
        descAr: 'من غير هود ومن غير طبعات، تقل وركبة نضيفة.',
        price: 1950,
        compareAt: 2300,
        categoryId: 'crewnecks',
        badge: null,
        colours: ['brown'],
        sizes: letterSizes,
        materialsEn: '100% cotton loopback, 450 gsm.',
        materialsAr: 'قطن 100% لوب باك، 450 جرام.',
        fitEn: 'Boxy and slightly cropped.',
        fitAr: 'قصة مربعة وقصيرة شوية.',
        careEn: 'Cold wash, reshape while damp.',
        careAr: 'غسيل بارد، رجّع الشكل وهو مبلول.',
        createdAt: '2026-12-12T10:00:00.000Z',
    },
];

// His own photographs, three shots per colourway. Colour ids are
// `${productId}-${paletteKey}`, so each set lands on the right variant.
const photoSets: Record<string, string[]> = {
    'p1-red': ['photos/p6-red-1.jpg', 'photos/p6-red-2.jpg', 'photos/p6-red-3.jpg'],
    'p2-olive': ['photos/p5-olive-1.jpg', 'photos/p5-olive-2.jpg', 'photos/p5-olive-3.jpg'],
    'p3-charcoal': ['photos/p7-charcoal-1.jpg', 'photos/p7-charcoal-2.jpg', 'photos/p7-charcoal-3.jpg'],
    'p4-burgundy': ['photos/p7-burgundy-1.jpg', 'photos/p7-burgundy-2.jpg', 'photos/p7-burgundy-3.jpg'],
    'p5-brown': ['photos/p7-brown-2.jpg', 'photos/p7-brown-1.jpg', 'photos/p7-brown-3.jpg'],
};

export const seedProducts: Product[] = drafts.map((draft) => {
    const colours = draft.colours.map((key) => colour(draft.id, key));
    colours.forEach((entry) => {
        const photos = photoSets[entry.id];
        if (photos) entry.images = photos;
    });
    return {
        id: draft.id,
        nameEn: draft.nameEn,
        nameAr: draft.nameAr,
        descEn: draft.descEn,
        descAr: draft.descAr,
        price: draft.price,
        compareAt: draft.compareAt,
        categoryId: draft.categoryId,
        badge: draft.badge,
        active: true,
        createdAt: draft.createdAt,
        colours,
        sizes: draft.sizes,
        variants: variantsFor(draft.id, colours, draft.sizes),
        materialsEn: draft.materialsEn,
        materialsAr: draft.materialsAr,
        fitEn: draft.fitEn,
        fitAr: draft.fitAr,
        careEn: draft.careEn,
        careAr: draft.careAr,
    };
});

export const seedCoupons: Coupon[] = [
    { id: 'c1', code: 'WELCOME10', type: 'percent', value: 10, minSubtotal: 1000, active: true, used: 0 },
    { id: 'c2', code: 'SOLV200', type: 'fixed', value: 200, minSubtotal: 2000, active: true, used: 0 },
];

export const seedReviews: Review[] = [];

export const seedSettings: Settings = {
    shippingFee: 70,
    freeShippingOver: 3000,
    whatsapp: '201557864784',
    phone: '201557864784',
    instagram: '',
    facebook: '',
    tiktok: '',
    bannerImage: '',
    bannerTitleEn: 'Essentials, cut sharp.',
    bannerTitleAr: 'أساسيات بقصّة حادة.',
    bannerSubEn: 'Heavy cotton, cut in Alexandria, shipped across Egypt.',
    bannerSubAr: 'قطن تقيل بيتقص في الإسكندرية، وبيتشحن لكل مصر.',
    announcementEn: 'Cash on delivery across Egypt. Free shipping over EGP 3,000.',
    announcementAr: 'الدفع عند الاستلام في كل مصر. الشحن مجاني فوق 3,000 ج.م.',
};
