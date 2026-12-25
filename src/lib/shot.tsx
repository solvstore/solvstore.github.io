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
    // Photos live in Supabase Storage. The shop ships a 320 and a 640 copy of
    // each one under /photos/v, so a grid of 128 cards never pulls the original.
    if (src.indexOf('/storage/v1/object/public/') >= 0) {
        const marker = '/product-photos/';
        const at = src.indexOf(marker);
        const rel = at >= 0 ? src.slice(at + marker.length).replace(/\.(jpe?g|png)$/i, '') : '';
        if (rel) {
            const small = '/photos/v/' + rel + '-320.jpg';
            const big = '/photos/v/' + rel + '-640.jpg';
            return <img
                className={className}
                src={big}
                srcSet={small + ' 320w, ' + big + ' 640w'}
                sizes={sizes}
                alt={alt}
                width={width}
                height={height}
                loading={eager ? 'eager' : 'lazy'}
                decoding={eager ? 'sync' : 'async'}
                onClick={onClick}
                onError={(event) => {
                    // A photo added since the last build has no variants yet.
                    const img = event.currentTarget;
                    if (img.dataset.fallback) return;
                    img.dataset.fallback = '1';
                    img.removeAttribute('srcset');
                    img.src = src;
                }}
            />;
        }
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
