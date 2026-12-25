import React from 'react';

// Photos ship as WebP with a JPEG fallback, a 480px card copy and the 720px
// original, so a phone downloads small files and nothing shifts while loading.
function variant(src: string, suffix: string, ext: string): string {
    if (src.indexOf('data:') === 0) return src;
    return src.replace(/\.(jpg|jpeg|png)$/i, '') + suffix + '.' + ext;
}

type ShotProps = {
    src: string;
    alt: string;
    sizes?: string;
    eager?: boolean;
    width?: number;
    height?: number;
    className?: string;
    onClick?: () => void;
};

export function Shot({ src, alt, sizes = '(min-width: 900px) 320px, 45vw', eager = true, width = 480, height = 600, className, onClick }: ShotProps) {
    if (!src) return null;
    // Photos in Supabase Storage are already web-sized and have no -480 twin,
    // so they load straight from their public URL.
    if (src.indexOf('/storage/v1/object/public/') >= 0) {
        return <img className={className} src={src} alt={alt} width={width} height={height} loading={eager ? 'eager' : 'lazy'} decoding={eager ? 'sync' : 'async'} onClick={onClick} />;
    }
    if (src.indexOf('data:') === 0) {
        return <img className={className} src={src} alt={alt} width={width} height={height} loading="eager" onClick={onClick} />;
    }
    const smallJpg = variant(src, '-480', 'jpg');
    const smallWebp = variant(src, '-480', 'webp');
    const fullWebp = variant(src, '', 'webp');
    return <picture className={className}>
        <source type="image/webp" srcSet={smallWebp + ' 480w, ' + fullWebp + ' 720w'} sizes={sizes} />
        <img
            src={smallJpg}
            srcSet={smallJpg + ' 480w, ' + src + ' 720w'}
            sizes={sizes}
            width={width}
            height={height}
            alt={alt}
            loading="eager"
            decoding={eager ? 'sync' : 'async'}
            onClick={onClick}
        />
    </picture>;
}
