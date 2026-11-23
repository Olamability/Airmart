import { SANITY_DATASET, SANITY_PROJECT_ID } from './client';

export interface ImageTransformOptions {
    width?: number;
    height?: number;
    quality?: number;
    fit?: 'clip' | 'crop' | 'fill' | 'fillmax' | 'max' | 'scale' | 'min';
}

/**
 * Applies Sanity image transformation parameters to a CDN URL.
 * Reduces mobile network payload from original multi-megabyte images down to
 * appropriately sized, compressed WebP/AVIF formats.
 */
export function getOptimizedImageUrl(
    url?: string | null,
    options?: ImageTransformOptions,
): string | undefined {
    if (!url || typeof url !== 'string') return undefined;

    // Only apply Sanity transformations to Sanity CDN URLs
    if (!url.includes('cdn.sanity.io')) {
        return url;
    }

    try {
        const [base, queryString] = url.split('?');
        const params: string[] = [];

        // Parse existing query parameters if any
        const existing = new Map<string, string>();
        if (queryString) {
            queryString.split('&').forEach((pair) => {
                const [k, v] = pair.split('=');
                if (k && v) existing.set(k, v);
            });
        }

        const width = options?.width || (existing.has('w') ? Number(existing.get('w')) : undefined);
        const height = options?.height || (existing.has('h') ? Number(existing.get('h')) : undefined);
        const quality = options?.quality || (existing.has('q') ? Number(existing.get('q')) : 80);
        const fit = options?.fit || (existing.has('fit') ? existing.get('fit') : (width && height ? 'crop' : undefined));

        if (width) params.push(`w=${width}`);
        if (height) params.push(`h=${height}`);
        if (fit) params.push(`fit=${fit}`);
        if (quality) params.push(`q=${quality}`);
        params.push('auto=format');

        return `${base}?${params.join('&')}`;
    } catch {
        return url;
    }
}

/**
 * Pre-set optimization for compact thumbnails (e.g. cart items, order preview badges, search results).
 */
export function getThumbnailUrl(url?: string | null, size = 120): string | undefined {
    return getOptimizedImageUrl(url, {
        width: size,
        height: size,
        fit: 'crop',
        quality: 80,
    });
}

/**
 * Pre-set optimization for catalog/grid product cards.
 */
export function getCardImageUrl(url?: string | null, width = 360): string | undefined {
    return getOptimizedImageUrl(url, {
        width,
        quality: 82,
    });
}

/**
 * Pre-set optimization for avatar & vendor storefront logos.
 */
export function getAvatarUrl(url?: string | null, size = 96): string | undefined {
    return getOptimizedImageUrl(url, {
        width: size,
        height: size,
        fit: 'crop',
        quality: 80,
    });
}

/**
 * Pre-set optimization for product detail hero gallery.
 */
export function getDetailImageUrl(url?: string | null, width = 720): string | undefined {
    return getOptimizedImageUrl(url, {
        width,
        quality: 85,
    });
}

/**
 * Parses a Sanity image asset reference into a CDN URL.
 * Sanity asset ref format: image-Tb9qgh0461GAKgLdaThYduKa-2000x3000-jpg
 */
export function resolveSanityImageUrl(
    imageSource: any,
    options?: ImageTransformOptions,
): string | null {
    if (!imageSource) return null;

    // 1. Direct URL already provided
    if (typeof imageSource === 'string') {
        return getOptimizedImageUrl(imageSource, options) || imageSource;
    }

    if (imageSource.url && typeof imageSource.url === 'string') {
        return getOptimizedImageUrl(imageSource.url, options) || imageSource.url;
    }

    // 2. Direct asset with url
    if (imageSource.asset?.url && typeof imageSource.asset.url === 'string') {
        return getOptimizedImageUrl(imageSource.asset.url, options) || imageSource.asset.url;
    }

    // 3. Resolve from Sanity asset _ref
    const ref =
        imageSource.asset?._ref ||
        (typeof imageSource === 'object' && imageSource._ref ? imageSource._ref : null);

    if (ref && typeof ref === 'string' && ref.startsWith('image-')) {
        const parts = ref.split('-');
        if (parts.length >= 4) {
            const assetId = parts[1];
            const dimensions = parts[2];
            const format = parts[3];

            const projectId = SANITY_PROJECT_ID || 'w64nxh50';
            const dataset = SANITY_DATASET || 'production';

            const cdnUrl = `https://cdn.sanity.io/images/${projectId}/${dataset}/${assetId}-${dimensions}.${format}`;

            return getOptimizedImageUrl(cdnUrl, options) || cdnUrl;
        }
    }

    return null;
}
