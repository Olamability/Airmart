
import {
    Category,
    OrderSummary,
    Product,
    ProductVariant,
    Vendor,
} from '@/types/marketplace';
import { client } from './client';
import { resolveSanityImageUrl } from './image';

/* ====================================================================
   Sanity Order type — mirrors Spaazr orderType.ts schema fields
   ==================================================================== */

export interface SanityOrderProduct {
    _key?: string;
    product?: {
        _id: string;
        title?: string;
        description?: string;
        price?: number;
        discount?: number;
        stock?: number;
        status?: string;
        variant?: string;
        image?: { asset?: { _ref: string } }[];
    };
    quantity: number;
    price: number;
}

export interface SanityOrder {
    _id: string;
    orderNumber: string;
    orderDate: string;
    createdAt: string;
    status: string;
    paymentStatus: string;
    totalPrice: number;
    currency: string;
    amountDiscount: number;
    clerkUserId: string;
    customerName: string;
    customerEmail: string;
    products: SanityOrderProduct[];
    address?: {
        name?: string;
        address?: string;
        city?: string;
        state?: string;
        zip?: string;
    };
    stripeCheckoutSessionId?: string;
    paymentReference?: string;
}

/* ====================================================================
   GROQ Queries
   ==================================================================== */

export const APPROVED_VENDORS_GROQ = `
*[_type == "vendor" && status == "approved"] | order(businessName asc) {
    _id,
    _type,
    businessName,
    slug,
    logo,
    description,
    status,
    createdAt,
    email,
    "productCount": count(*[_type == "product" && vendor._ref == ^._id && status in ["available", "new", "hot", "sale"]])
}
`;

export const VENDOR_BY_IDENTIFIER_GROQ = `
*[_type == "vendor" && (slug.current == $identifier || _id == $identifier) && status == "approved"][0] {
    _id,
    _type,
    businessName,
    slug,
    logo,
    description,
    status,
    email,
    createdAt,
    "productCount": count(*[_type == "product" && vendor._ref == ^._id && status in ["available", "new", "hot", "sale"]])
}
`;

export const MARKETPLACE_PRODUCTS_GROQ = `
*[_type == "product" && (!defined(vendor) || vendor->status == "approved") && (!defined(status) || status in ["available", "new", "hot", "sale"])
    && ($productVariant == "all" || variant == $productVariant)
    && ($vendorIdentifier == null || vendor._ref == $vendorIdentifier)
] | order(isfeatured desc, _createdAt desc) {
    _id,
    _type,
    title,
    slug,
    description,
    price,
    discount,
    stock,
    status,
    isNew,
    variant,
    isfeatured,
    brand->{ _id, title, slug },
    categories[]->{ _id, title, slug },
    vendor->{ _id, businessName, slug, logo, status, description },
    image
}
`;

export const PRODUCT_BY_ID_GROQ = `
*[_type == "product" && _id == $id && (!defined(vendor) || vendor->status == "approved")][0] {
    _id,
    _type,
    title,
    slug,
    description,
    price,
    discount,
    stock,
    status,
    isNew,
    variant,
    isfeatured,
    brand->{ _id, title, slug },
    categories[]->{ _id, title, slug },
    vendor->{ _id, businessName, slug, logo, description, status },
    image
}
`;

export const CATEGORIES_GROQ = `
*[_type == "category"] | order(title asc) {
    _id,
    _type,
    title,
    slug,
    description,
    image
}
`;

/* ====================================================================
   Category-to-Variant Mapping
   ==================================================================== */

export const CATEGORY_IDENTIFIER_TO_VARIANT: Record<string, ProductVariant> = {
    // Gadgets & Tech
    gadget: 'gadget',
    gadgets: 'gadget',
    tech: 'gadget',
    technology: 'gadget',
    electronics: 'gadget',
    electronic: 'gadget',
    phones: 'gadget',
    smartphones: 'gadget',
    accessories: 'gadget',

    // Appliances & Kitchen
    appliances: 'appliances',
    appliance: 'appliances',
    'home-appliances': 'appliances',
    'home-appliance': 'appliances',
    'home & kitchen': 'appliances',
    kitchen: 'appliances',

    // Refrigerators & Cooling
    refrigerator: 'refrigerator',
    refrigerators: 'refrigerator',
    fridge: 'refrigerator',
    fridges: 'refrigerator',
    freezer: 'refrigerator',
    cooling: 'refrigerator',

    // Food & Beverages
    'food & beverages': 'food & beverages',
    'food-beverages': 'food & beverages',
    'food-and-beverages': 'food & beverages',
    food: 'food & beverages',
    beverages: 'food & beverages',
    drinks: 'food & beverages',

    // Groceries
    groceries: 'groceries',
    grocery: 'groceries',
    fresh: 'groceries',
    farm: 'groceries',
    supermarket: 'groceries',

    // Others
    others: 'others',
    other: 'others',
    general: 'others',
};

export function mapCategoryToVariant(
    slug?: string,
    title?: string,
): ProductVariant | undefined {
    const cleanSlug = slug?.trim().toLowerCase();

    if (cleanSlug && CATEGORY_IDENTIFIER_TO_VARIANT[cleanSlug]) {
        return CATEGORY_IDENTIFIER_TO_VARIANT[cleanSlug];
    }

    const cleanTitle = title?.trim().toLowerCase();

    if (cleanTitle && CATEGORY_IDENTIFIER_TO_VARIANT[cleanTitle]) {
        return CATEGORY_IDENTIFIER_TO_VARIANT[cleanTitle];
    }

    return undefined;
}

export function getCategoryIcon(
    variant?: ProductVariant,
    slug?: string,
): string {
    switch (variant) {
        case 'gadget':
            return 'headset-outline';

        case 'groceries':
            return 'leaf-outline';

        case 'appliances':
            return 'flash-outline';

        case 'food & beverages':
            return 'fast-food-outline';

        case 'refrigerator':
            return 'snow-outline';

        default:
            return 'pricetag-outline';
    }
}

/* ====================================================================
   Default Categories
   ==================================================================== */

export const DEFAULT_CATEGORIES: Category[] = [
    {
        _id: 'cat-all',
        _type: 'category',
        title: 'All Items',
        slug: { current: 'all' },
        icon: 'grid-outline',
    },
    {
        _id: 'cat-gadgets',
        _type: 'category',
        title: 'Gadgets',
        slug: { current: 'gadget' },
        variantKey: 'gadget',
        icon: 'headset-outline',
        description: 'Smartphones, audio, tech gear and accessories',
    },
    {
        _id: 'cat-groceries',
        _type: 'category',
        title: 'Groceries',
        slug: { current: 'groceries' },
        variantKey: 'groceries',
        icon: 'leaf-outline',
        description: 'Fresh farm produce, pantry staples & everyday goods',
    },
    {
        _id: 'cat-appliances',
        _type: 'category',
        title: 'Appliances',
        slug: { current: 'appliances' },
        variantKey: 'appliances',
        icon: 'flash-outline',
        description: 'Kitchen and home electronic appliances',
    },
    {
        _id: 'cat-food',
        _type: 'category',
        title: 'Food & Drinks',
        slug: { current: 'food & beverages' },
        variantKey: 'food & beverages',
        icon: 'fast-food-outline',
        description: 'Packaged foods, beverages and snacks',
    },
    {
        _id: 'cat-refrigerator',
        _type: 'category',
        title: 'Cooling',
        slug: { current: 'refrigerator' },
        variantKey: 'refrigerator',
        icon: 'snow-outline',
        description: 'Freezers, chillers and cooling appliances',
    },
];

/* ====================================================================
   Product Normalization
   ==================================================================== */

function normalizeProduct(raw: any): Product {
    // Sanity's product image field is normally an array, but accepting a
    // single image object as well keeps older product documents compatible.
    const rawImages: any[] = Array.isArray(raw.image)
        ? raw.image
        : raw.image
            ? [raw.image]
            : [];

    // Preserve Sanity's gallery order. The first uploaded image is the
    // canonical primary image used by both ProductCard and Product Details.
    const galleryImages: string[] = rawImages
        .map(
            (img: any): string | undefined =>
                resolveSanityImageUrl(img) as string | undefined,
        )
        .filter(
            (url): url is string =>
                typeof url === 'string' && url.length > 0,
        );

    // Remove duplicate URLs without changing the original gallery order.
    const images: string[] = Array.from(
        new Set<string>(galleryImages),
    );

    const fallbackImageUrl: string | undefined =
        typeof raw.imageUrl === 'string' && raw.imageUrl.length > 0
            ? raw.imageUrl
            : undefined;

    const imageUrl: string | undefined =
        images[0] || fallbackImageUrl;

    // Keep imageUrl and images consistent even for older records that only
    // contain a single imageUrl and no Sanity gallery.
    if (images.length === 0 && imageUrl) {
        images.push(imageUrl);
    }

    const vendorLogoUrl =
        raw.vendor?.logoUrl ||
        resolveSanityImageUrl(raw.vendor?.logo) ||
        undefined;

    const parsedStock = Number(raw.stock);

    const stock =
        raw.stock !== undefined &&
            raw.stock !== null &&
            Number.isFinite(parsedStock) &&
            parsedStock >= 0
            ? parsedStock
            : 0;

    return {
        _id: raw._id,
        _type: 'product',
        title: raw.title || 'Untitled Product',
        slug: raw.slug || { current: raw._id },
        description: raw.description || '',
        price: Number(raw.price) || 0,
        discount: raw.discount ? Number(raw.discount) : 0,
        stock,
        status: raw.status || 'available',
        isNew: Boolean(raw.isNew),
        variant: raw.variant || 'gadget',
        isfeatured: Boolean(raw.isfeatured),
        brand: raw.brand,
        categories: raw.categories,
        vendor: raw.vendor
            ? {
                _id: raw.vendor._id,
                businessName: raw.vendor.businessName || 'Verified Merchant',
                slug: raw.vendor.slug,
                logoUrl: vendorLogoUrl,
                status: raw.vendor.status || 'approved',
                description: raw.vendor.description || '',
                verified: true,
            }
            : undefined,
        imageUrl,
        images,
    };
}

function normalizeVendor(raw: any): Vendor {
    const logoUrl =
        raw.logoUrl ||
        resolveSanityImageUrl(raw.logo) ||
        undefined;

    return {
        _id: raw._id,
        _type: 'vendor',
        businessName: raw.businessName || 'Merchant Store',
        slug: raw.slug || { current: raw._id },
        logoUrl,
        description: raw.description || '',
        email: raw.email || '',
        status: raw.status || 'approved',
        createdAt: raw.createdAt,
        productCount: Number(raw.productCount) || 0,
        rating: 4.8,
        verified: raw.status === 'approved',
        location: raw.location || 'Lagos, Nigeria',
    };
}

/* ====================================================================
   Marketplace Service API Functions & In-Memory Deduplication/Cache
   ==================================================================== */

interface MarketplaceCacheEntry<T> {
    data: T;
    timestamp: number;
}

const MARKETPLACE_CACHE_TTL = 60000; // 60 seconds
let categoriesCache: MarketplaceCacheEntry<Category[]> | null = null;
let vendorsCache: MarketplaceCacheEntry<Vendor[]> | null = null;
const productsCache = new Map<string, MarketplaceCacheEntry<Product[]>>();
const inFlightMarketplace = new Map<string, Promise<any>>();

export function clearMarketplaceCache(): void {
    categoriesCache = null;
    vendorsCache = null;
    productsCache.clear();
}

export async function getApprovedVendors(options?: { forceRefresh?: boolean }): Promise<Vendor[]> {
    if (!client) return [];

    if (!options?.forceRefresh && vendorsCache && Date.now() - vendorsCache.timestamp < MARKETPLACE_CACHE_TTL) {
        return vendorsCache.data;
    }

    const cacheKey = 'vendors:approved';
    const pending = inFlightMarketplace.get(cacheKey);
    if (pending) {
        return pending as Promise<Vendor[]>;
    }

    const fetchPromise = (async () => {
        try {
            const rawVendors = await client.fetch<any[]>(
                APPROVED_VENDORS_GROQ,
            );

            if (!rawVendors?.length) return [];

            const result = rawVendors
                .filter((vendor) => vendor.status === 'approved')
                .map(normalizeVendor);

            vendorsCache = { data: result, timestamp: Date.now() };
            return result;
        } catch (error) {
            console.warn('[Sanity] Error fetching approved vendors:', error);
            return vendorsCache?.data || [];
        } finally {
            inFlightMarketplace.delete(cacheKey);
        }
    })();

    inFlightMarketplace.set(cacheKey, fetchPromise);
    return fetchPromise;
}

export async function getVendorByIdentifier(
    identifier: string,
): Promise<Vendor | null> {
    if (!identifier || !client) return null;

    try {
        const rawVendor = await client.fetch<any>(
            VENDOR_BY_IDENTIFIER_GROQ,
            { identifier },
        );

        if (rawVendor?.status === 'approved') {
            return normalizeVendor(rawVendor);
        }
    } catch (error) {
        console.warn('[Sanity] Error fetching vendor by identifier:', error);
    }

    return null;
}

export async function getMarketplaceProducts(options?: {
    variant?: string;
    vendorId?: string;
    searchQuery?: string;
    featuredOnly?: boolean;
    forceRefresh?: boolean;
}): Promise<Product[]> {
    const {
        variant,
        vendorId,
        searchQuery,
        featuredOnly,
        forceRefresh,
    } = options || {};

    const baseCacheKey = `products:${variant || 'all'}:${vendorId || 'all'}`;

    let products: Product[] = [];

    // Cache hit for unfiltered base queries
    if (!forceRefresh && !searchQuery && productsCache.has(baseCacheKey)) {
        const cached = productsCache.get(baseCacheKey)!;
        if (Date.now() - cached.timestamp < MARKETPLACE_CACHE_TTL) {
            products = cached.data;
        }
    }

    if (products.length === 0 && client) {
        const pending = inFlightMarketplace.get(baseCacheKey);
        if (pending && !forceRefresh) {
            products = await pending;
        } else {
            const fetchPromise = (async () => {
                try {
                    const rawProducts = await client.fetch<any[]>(
                        MARKETPLACE_PRODUCTS_GROQ,
                        {
                            productVariant: variant || 'all',
                            vendorIdentifier: vendorId || null,
                        },
                    );

                    if (rawProducts?.length) {
                        return rawProducts
                            .filter(
                                (product) =>
                                    !product.vendor ||
                                    product.vendor.status === 'approved',
                            )
                            .map(normalizeProduct);
                    }
                    return [];
                } catch (error) {
                    console.warn('[Sanity] Error fetching marketplace products:', error);
                    return productsCache.get(baseCacheKey)?.data || [];
                } finally {
                    inFlightMarketplace.delete(baseCacheKey);
                }
            })();

            inFlightMarketplace.set(baseCacheKey, fetchPromise);
            products = await fetchPromise;

            if (products.length > 0) {
                productsCache.set(baseCacheKey, {
                    data: products,
                    timestamp: Date.now(),
                });
            }
        }
    }

    if (searchQuery?.trim()) {
        const query = searchQuery.trim().toLowerCase();

        products = products.filter(
            (product) =>
                product.title.toLowerCase().includes(query) ||
                product.description?.toLowerCase().includes(query) ||
                product.brand?.title?.toLowerCase().includes(query) ||
                product.vendor?.businessName?.toLowerCase().includes(query),
        );
    }

    if (featuredOnly) {
        products = products.filter(
            (product) =>
                product.isfeatured || product.status === 'hot',
        );
    }

    return products;
}

export async function getProductById(
    id: string,
): Promise<Product | null> {
    if (!id || !client) return null;

    try {
        const rawProduct = await client.fetch<any>(
            PRODUCT_BY_ID_GROQ,
            { id },
        );

        if (
            rawProduct &&
            (!rawProduct.vendor || rawProduct.vendor.status === 'approved')
        ) {
            return normalizeProduct(rawProduct);
        }
    } catch (error) {
        console.warn('[Sanity] Error fetching product by ID:', error);
    }

    return null;
}

export async function getMarketplaceCategories(options?: { forceRefresh?: boolean }): Promise<Category[]> {
    if (!options?.forceRefresh && categoriesCache && Date.now() - categoriesCache.timestamp < MARKETPLACE_CACHE_TTL) {
        return categoriesCache.data;
    }

    const cacheKey = 'categories:all';
    const pending = inFlightMarketplace.get(cacheKey);
    if (pending) {
        return pending as Promise<Category[]>;
    }

    const fetchPromise = (async () => {
        if (client) {
            try {
                const rawCategories = await client.fetch<any[]>(
                    CATEGORIES_GROQ,
                );

                if (rawCategories?.length) {
                    const fetched = rawCategories.map((category) => {
                        const slugValue =
                            category.slug?.current ||
                            category.slug ||
                            '';

                        const variantKey = mapCategoryToVariant(
                            slugValue,
                            category.title,
                        );

                        return {
                            _id: category._id,
                            _type: 'category' as const,
                            title: category.title,
                            slug: category.slug || {
                                current: slugValue || category._id,
                            },
                            description: category.description,
                            variantKey,
                            icon: getCategoryIcon(variantKey, slugValue),
                        };
                    });

                    const result = [DEFAULT_CATEGORIES[0], ...fetched];
                    categoriesCache = { data: result, timestamp: Date.now() };
                    return result;
                }
            } catch (error) {
                console.warn('[Sanity] Error fetching categories:', error);
            }
        }
        return DEFAULT_CATEGORIES;
    })().finally(() => {
        inFlightMarketplace.delete(cacheKey);
    });

    inFlightMarketplace.set(cacheKey, fetchPromise);
    return fetchPromise;
}

/* ====================================================================
   Orders
   ==================================================================== */

export const MY_ORDERS_GROQ = `
*[_type == "order" && clerkUserId == $userId] | order(orderDate desc) {
    _id,
    orderNumber,
    orderDate,
    createdAt,
    status,
    paymentStatus,
    totalPrice,
    currency,
    amountDiscount,
    clerkUserId,
    customerName,
    customerEmail,
    address,
    stripeCheckoutSessionId,
    paymentReference,
    products[]{
        _key,
        quantity,
        price,
        product->{
            _id,
            title,
            description,
            price,
            discount,
            stock,
            status,
            variant,
            image
        }
    }
}
`;

function normalizePaymentStatus(
    status?: string,
): OrderSummary['paymentStatus'] {
    const normalized = status?.trim().toLowerCase();

    switch (normalized) {
        case 'pending':
            return 'pending';

        case 'paid':
            return 'paid';

        case 'failed':
            return 'failed';

        case 'refunded':
            return 'refunded';

        default:
            return 'pending';
    }
}

/**
 * Normalizes a raw Sanity order document into the mobile OrderSummary shape.
 */
function normalizeSanityOrder(raw: SanityOrder): OrderSummary {
    const items = (raw.products || []).map((item) => {
        const product = item.product;

        const imageUrl = product?.image?.[0]
            ? resolveSanityImageUrl(
                product.image[0],
                { width: 300, quality: 80 },
            ) || undefined
            : undefined;

        return {
            productId: product?._id || '',
            title: product?.title || 'Product',
            quantity: item.quantity || 1,
            price: item.price || product?.price || 0,
            imageUrl,
            vendorName: undefined,
        };
    });

    const totalItems = items.reduce(
        (total, item) => total + item.quantity,
        0,
    );

    const rawStatus = raw.status || 'pending';

    const allowedOrderStatuses: OrderSummary['status'][] = [
        'pending',
        'processing',
        'shipped',
        'out_for_delivery',
        'delivered',
        'cancelled',
    ];

    // Correctly validate the Sanity status against the mobile status union.
    const mobileStatus: OrderSummary['status'] =
        allowedOrderStatuses.includes(
            rawStatus as OrderSummary['status'],
        )
            ? (rawStatus as OrderSummary['status'])
            : 'pending';

    const mobilePaymentStatus = normalizePaymentStatus(
        raw.paymentStatus,
    );

    const shippingParts = [
        raw.address?.address,
        raw.address?.city,
        raw.address?.state,
    ].filter(Boolean);

    return {
        id: raw._id,
        orderNumber: raw.orderNumber || raw._id,
        createdAt:
            raw.orderDate ||
            raw.createdAt ||
            new Date().toISOString(),
        status: mobileStatus,
        paymentStatus: mobilePaymentStatus,
        items,
        totalItems,
        totalAmount: raw.totalPrice || 0,
        discount: raw.amountDiscount || 0,
        currency: raw.currency || 'NGN',
        recipientName: raw.address?.name || raw.customerName,
        shippingAddress:
            shippingParts.length > 0
                ? shippingParts.join(', ')
                : undefined,
    };
}

/* ====================================================================
   Order Security Boundary
   ==================================================================== */

/**
 * Customer order reads must go through an authenticated backend endpoint.
 *
 * The mobile application only has public Sanity credentials. It must not
 * query private order documents using a client-supplied Clerk user ID.
 *
 * Required backend capability:
 * GET /api/orders
 *
 * The backend must:
 * 1. Validate the Clerk Bearer JWT.
 * 2. Resolve the authenticated user's identity server-side.
 * 3. Query Sanity using the protected backend client.
 * 4. Return only orders belonging to the authenticated customer.
 *
 * Direct public-CDN order reads remain blocked until that endpoint exists.
 */

export async function getMyOrders(
    _userId: string,
): Promise<OrderSummary[]> {
    return [];
}

export async function getOrderBySanityId(
    _orderId: string,
    _userId: string,
): Promise<OrderSummary | null> {
    return null;
}
