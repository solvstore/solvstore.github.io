import React from 'react';

type IconProps = { size?: number };

function svg(path: React.ReactNode, size = 20) {
    return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}
        strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{path}</svg>;
}

export const IconSearch = ({ size }: IconProps) => svg(<><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4.5 4.5" /></>, size);

export const IconHeart = ({ size }: IconProps) => svg(<path d="M12 20s-7.5-4.6-7.5-9.4A4.1 4.1 0 0 1 12 7.6a4.1 4.1 0 0 1 7.5 3C19.5 15.4 12 20 12 20z" />, size);

export const IconBag = ({ size }: IconProps) => svg(<><path d="M5 8h14l-1 12H6L5 8z" /><path d="M9 8V6.5a3 3 0 0 1 6 0V8" /></>, size);

export const IconUser = ({ size }: IconProps) => svg(<><circle cx="12" cy="8.5" r="3.5" /><path d="M4.8 20a7.2 7.2 0 0 1 14.4 0" /></>, size);

export const IconMenu = ({ size }: IconProps) => svg(<><path d="M4 7h16" /><path d="M4 12h16" /><path d="M4 17h16" /></>, size);

export const IconClose = ({ size }: IconProps) => svg(<><path d="M6 6l12 12" /><path d="M18 6L6 18" /></>, size);

export const IconArrow = ({ size }: IconProps) => svg(<><path d="M5 12h14" /><path d="M13 6l6 6-6 6" /></>, size);

export const IconTruck = ({ size }: IconProps) => svg(<><path d="M3 7h10v9H3z" /><path d="M13 10h4l3 3v3h-7z" /><circle cx="7" cy="18" r="1.6" /><circle cx="17" cy="18" r="1.6" /></>, size);

export const IconCash = ({ size }: IconProps) => svg(<><rect x="3" y="6.5" width="18" height="11" rx="2" /><circle cx="12" cy="12" r="2.6" /></>, size);

export const IconMap = ({ size }: IconProps) => svg(<><path d="M12 21s6-5.4 6-10a6 6 0 1 0-12 0c0 4.6 6 10 6 10z" /><circle cx="12" cy="11" r="2.2" /></>, size);

export const IconChat = ({ size }: IconProps) => svg(<><path d="M20 12.5c0 3.6-3.6 6.5-8 6.5-1 0-2-.2-2.9-.5L4 20l1.4-3.6A6.4 6.4 0 0 1 4 12.5C4 8.9 7.6 6 12 6s8 2.9 8 6.5z" /></>, size);

export const IconHoodie = ({ size }: IconProps) => svg(<><path d="M8 5.5 12 4l4 1.5 3.5 3-2 3-1.5-1V20h-8V10.5L6.5 11.5l-2-3z" /><path d="M9.5 6.2c0 1.4 1.1 2.3 2.5 2.3s2.5-.9 2.5-2.3" /></>, size);

export const IconCrew = ({ size }: IconProps) => svg(<><path d="M8 5.5 12 4l4 1.5 3.5 3-2 3-1.5-1V20h-8V10.5L6.5 11.5l-2-3z" /><path d="M9.2 5.6c.5.9 1.5 1.4 2.8 1.4s2.3-.5 2.8-1.4" /></>, size);

export const IconStar = ({ size }: IconProps) => svg(<path d="M12 4.5l2.3 4.8 5.2.7-3.8 3.6.9 5.1-4.6-2.5-4.6 2.5.9-5.1L4.5 10l5.2-.7z" />, size);

export const IconMail = ({ size }: IconProps) => svg(<><rect x="3" y="5.5" width="18" height="13" rx="2" /><path d="M3.8 7l8.2 6 8.2-6" /></>, size);

export const IconWhatsApp = ({ size = 20 }: IconProps) => <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M12.04 2C6.6 2 2.2 6.4 2.2 11.84c0 1.94.54 3.75 1.49 5.29L2 22l4.99-1.63a9.83 9.83 0 0 0 5.05 1.39h.01c5.43 0 9.84-4.4 9.84-9.84 0-2.63-1.03-5.1-2.9-6.96A9.78 9.78 0 0 0 12.04 2zm0 1.79c2.15 0 4.17.84 5.69 2.36a8 8 0 0 1 2.36 5.69c0 4.45-3.62 8.06-8.06 8.06a8.2 8.2 0 0 1-4.17-1.14l-.3-.18-3.1 1.01 1.03-3.02-.2-.31a8.02 8.02 0 0 1-1.24-4.29c0-4.44 3.62-8.05 8.06-8.05zm-2.4 3.9c-.22 0-.58.08-.88.4-.3.32-1.15 1.12-1.15 2.73s1.18 3.17 1.34 3.39c.17.22 2.28 3.64 5.53 4.96.77.33 1.38.53 1.85.68.78.25 1.49.21 2.05.13.63-.09 1.93-.79 2.2-1.55.27-.77.27-1.42.19-1.56-.08-.14-.3-.22-.63-.38-.33-.17-1.93-.95-2.23-1.06-.3-.11-.52-.17-.74.17-.22.33-.85 1.06-1.04 1.28-.19.22-.38.25-.71.08-.33-.17-1.38-.51-2.63-1.62-.97-.87-1.63-1.94-1.82-2.27-.19-.33-.02-.51.15-.68.15-.15.33-.38.5-.57.17-.19.22-.33.33-.55.11-.22.06-.41-.03-.57-.08-.17-.74-1.77-1.01-2.42-.22-.53-.44-.54-.62-.55h-.53z" /></svg>;

export const IconMoon = ({ size }: IconProps) => svg(<path d="M20 14.5A8 8 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" />, size);

export const IconSun = ({ size }: IconProps) => svg(<><circle cx="12" cy="12" r="4" /><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6L17 7M7 17l-1.4 1.4" /></>, size);

export const IconInstagram = ({ size = 18 }: IconProps) => svg(<><rect x="4" y="4" width="16" height="16" rx="4.5" /><circle cx="12" cy="12" r="3.6" /><circle cx="16.6" cy="7.4" r="0.9" fill="currentColor" stroke="none" /></>, size);

export const IconFacebook = ({ size = 18 }: IconProps) => svg(<path d="M14.5 8.5h2.2V5.6h-2.4c-2.2 0-3.6 1.3-3.6 3.6v1.7H8.5v3h2.2V20h3.2v-6.1h2.3l.4-3h-2.7V9.4c0-.6.2-.9.6-.9z" />, size);

export const IconTikTok = ({ size = 18 }: IconProps) => svg(<><path d="M14 4.5v8.9a3.1 3.1 0 1 1-2.6-3.05" /><path d="M14 4.5c.4 2.1 1.9 3.5 4 3.7" /></>, size);

export function IconDownload({ size = 18 }: { size?: number }) {
    return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 4v10" />
        <path d="m8 11 4 4 4-4" />
        <path d="M5 19h14" />
    </svg>;
}

// Brand marks in their own colours. They are inline SVG so they stay crisp and
// keep the official colours on both themes; TikTok's black mark sits in a light
// container on the dark theme so it still reads.
export function BrandWhatsApp({ size = 18 }: { size?: number }) {
    return <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" fill="#25D366">
        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.347-.347.52-.52.174-.174.232-.298.347-.497.115-.198.057-.371-.058-.52-.115-.148-.66-1.59-.904-2.177-.238-.571-.48-.494-.66-.503l-.56-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.71.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347M12.05 21.785h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L0 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.422-8.413" />
    </svg>;
}

export function BrandFacebook({ size = 18 }: { size?: number }) {
    return <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" fill="#1877F2">
        <path d="M24 12.073C24 5.446 18.627 0 12 0S0 5.446 0 12.073c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073" />
    </svg>;
}

export function BrandInstagram({ size = 18, id = 'ig-brand' }: { size?: number; id?: string }) {
    return <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
        <defs>
            <linearGradient id={id} x1="0" y1="1" x2="1" y2="0">
                <stop offset="0" stopColor="#FEDA75" />
                <stop offset="0.25" stopColor="#FA7E1E" />
                <stop offset="0.5" stopColor="#D62976" />
                <stop offset="0.75" stopColor="#962FBF" />
                <stop offset="1" stopColor="#4F5BD5" />
            </linearGradient>
        </defs>
        <rect x="1" y="1" width="22" height="22" rx="6" fill={`url(#${id})`} />
        <rect x="5" y="5" width="14" height="14" rx="4.4" fill="none" stroke="#fff" strokeWidth="1.7" />
        <circle cx="12" cy="12" r="3.5" fill="none" stroke="#fff" strokeWidth="1.7" />
        <circle cx="16.9" cy="7.1" r="1.05" fill="#fff" />
    </svg>;
}

export function BrandTikTok({ size = 18 }: { size?: number }) {
    return <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07" fill="#25F4EE" transform="translate(-1.1 0.9)" />
        <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07" fill="#FE2C55" transform="translate(1.1 -0.9)" />
        <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07" fill="#000000" />
    </svg>;
}

export const IconBell = ({ size }: IconProps) => svg(<><path d="M6.5 9.5a5.5 5.5 0 1 1 11 0c0 3.8 1.5 5 1.5 5H5s1.5-1.2 1.5-5z" /><path d="M10 18a2 2 0 0 0 4 0" /></>, size);

export const IconChevron = ({ size }: IconProps) => svg(<path d="M6 9.5l6 6 6-6" />, size);
