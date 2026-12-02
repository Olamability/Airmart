import { Platform } from 'react-native';

/**
 * API base URL
 *
 * EXPO_PUBLIC_API_URL can override the defaults.
 *
 * Expo Web always uses the deployed backend, even during local development.
 * Native apps use the local backend during development and the deployed
 * backend in production.
 */
function getApiBaseUrl(): string {
    const configuredUrl = process.env.EXPO_PUBLIC_API_URL?.trim();

    if (configuredUrl) {
        return configuredUrl.replace(/\/+$/, '');
    }

    if (Platform.OS === 'web') {
        return 'https://spaazr.vercel.app';
    }

    if (!__DEV__) {
        return 'https://spaazr.vercel.app';
    }

    return 'http://192.168.1.243:3000';
}

/**
 * API order response types.
 */

export type ApiOrderStatus =
    | 'pending'
    | 'processing'
    | 'shipped'
    | 'out_for_delivery'
    | 'delivered'
    | 'cancelled';

export type ApiPaymentStatus =
    | 'pending'
    | 'paid'
    | 'failed'
    | 'refunded';

export interface ApiSanityImage {
    _type?: string;
    asset?: {
        _ref?: string;
        _type?: string;
        url?: string;
    };
}

export interface ApiOrderProduct {
    _key?: string;
    quantity: number;
    price: number;
    product: {
        _id: string;
        title?: string;
        imageUrl?: string | null;
        /** @deprecated Omitted by backend to reduce payload; use imageUrl */
        image?: ApiSanityImage[];
        vendorName?: string;
    } | null;
}

export interface ApiOrderAddress {
    name?: string;
    address?: string;
    city?: string;
    state?: string;
    zip?: string;
}

export interface ApiOrderStatusHistory {
    status: ApiOrderStatus;
    note?: string;
    changedBy?: string;
    changedAt?: string;
}

export interface ApiOrder {
    _id: string;
    orderNumber: string;
    /** Omitted in list endpoint to reduce payload; available in order details */
    customerName?: string;
    /** Omitted in list endpoint to reduce payload; available in order details */
    customerEmail?: string;
    paymentStatus: ApiPaymentStatus;
    status: ApiOrderStatus;
    orderDate?: string;
    createdAt?: string;
    totalPrice: number;
    currency?: string;
    amountDiscount?: number;
    address?: ApiOrderAddress;
    products: ApiOrderProduct[];
    statusHistory?: ApiOrderStatusHistory[];
}

/**
 * Address API types.
 */

export type ApiAddressLabel = 'home' | 'office' | 'other';

export interface ApiAddress {
    _id: string;
    clerkUserId: string;
    fullName: string;
    phone: string;
    email?: string;
    street: string;
    city: string;
    state: string;
    country: string;
    postalCode?: string;
    zip: string;
    Default: boolean;
    label: ApiAddressLabel;
    CreatedAT?: string;
}

export interface ApiAddressPayload {
    fullName: string;
    phone: string;
    email?: string;
    street: string;
    city: string;
    state: string;
    country?: string;
    postalCode?: string;
    zip: string;
    label: ApiAddressLabel;
    Default?: boolean;
}

/**
 * Checkout API types.
 *
 * Only product IDs, quantities and a saved address ID are sent.
 * Prices and customer identity are always resolved by the backend.
 */

export interface ApiCheckoutItem {
    productId: string;
    quantity: number;
}

export interface ApiCheckoutPayload {
    items: ApiCheckoutItem[];
    addressId: string;
}

export interface ApiCheckoutSession {
    checkoutUrl: string;
    sessionId: string;
    orderNumber: string;
}

export type ApiCheckoutPaymentStatus =
    | 'processing'
    | 'paid'
    | 'unpaid';

export interface ApiCheckoutVerification {
    status: ApiCheckoutPaymentStatus;
    paid: boolean;
    order: Pick<
        ApiOrder,
        | '_id'
        | 'orderNumber'
        | 'status'
        | 'paymentStatus'
        | 'totalPrice'
        | 'currency'
        | 'orderDate'
    > | null;
}

/**
 * API errors retain the HTTP status.
 */

export class ApiError extends Error {
    constructor(
        message: string,
        public readonly status: number,
    ) {
        super(message);
        this.name = 'ApiError';
    }
}

type ApiRequestMethod = 'GET' | 'POST' | 'PATCH' | 'DELETE';

interface RequestCacheEntry<T = unknown> {
    data: T;
    timestamp: number;
    ttl: number;
}

const inFlightRequests = new Map<string, Promise<any>>();
const requestCache = new Map<string, RequestCacheEntry>();

function getCacheKey(token: string, endpoint: string): string {
    const tokenSlice = token.length > 24 ? token.slice(-24) : token;
    return `${tokenSlice}:${endpoint}`;
}

/**
 * Clear cached API responses.
 * Pass an optional endpoint pattern to invalidate only specific queries (e.g. '/addresses' or '/orders').
 */
export function clearApiCache(endpointPattern?: string): void {
    if (!endpointPattern) {
        requestCache.clear();
        return;
    }
    for (const key of requestCache.keys()) {
        if (key.includes(endpointPattern)) {
            requestCache.delete(key);
        }
    }
}

interface ApiRequestOptions {
    ttl?: number;
    forceRefresh?: boolean;
}

/**
 * Shared authenticated request handler with in-flight deduplication
 * and scoped client-side caching for read requests.
 *
 * Pass the Clerk session token obtained through useAuth().
 */
async function apiRequest<T>(
    endpoint: string,
    token: string,
    method: ApiRequestMethod = 'GET',
    body?: unknown,
    options?: ApiRequestOptions,
): Promise<T> {
    if (!token) {
        throw new ApiError(
            'Your session has expired. Please sign in again.',
            401,
        );
    }

    const isGet = method === 'GET';
    const cacheKey = isGet ? getCacheKey(token, endpoint) : null;

    // 1. Cache hit check for GET requests
    if (isGet && cacheKey && !options?.forceRefresh) {
        const cached = requestCache.get(cacheKey);
        if (cached && Date.now() - cached.timestamp < cached.ttl) {
            return cached.data as T;
        }
    }

    // 2. In-flight request deduplication for concurrent GET requests
    if (isGet && cacheKey) {
        const pending = inFlightRequests.get(cacheKey);
        if (pending) {
            return pending as Promise<T>;
        }
    }

    const executeRequest = async (): Promise<T> => {
        const url = `${getApiBaseUrl()}/api${endpoint}`;

        const headers: Record<string, string> = {
            Accept: 'application/json',
            Authorization: `Bearer ${token}`,
        };

        if (body !== undefined) {
            headers['Content-Type'] = 'application/json';
        }

        let response: Response;

        try {
            response = await fetch(url, {
                method,
                headers,
                ...(body !== undefined
                    ? { body: JSON.stringify(body) }
                    : {}),
            });
        } catch {
            throw new ApiError(
                'Unable to connect to Spaazr. Please check your internet connection and try again.',
                0,
            );
        }

        let result: unknown;

        try {
            result = await response.json();
        } catch {
            throw new ApiError(
                'The server returned an invalid response.',
                response.status,
            );
        }

        if (!response.ok) {
            const serverMessage =
                typeof result === 'object' &&
                    result !== null &&
                    'error' in result &&
                    typeof result.error === 'string'
                    ? result.error
                    : undefined;

            if (response.status === 401) {
                clearApiCache();
                throw new ApiError(
                    'Your session has expired. Please sign in again.',
                    401,
                );
            }

            throw new ApiError(
                serverMessage ?? 'Something went wrong. Please try again.',
                response.status,
            );
        }

        // Cache successful GET results if TTL is configured
        if (isGet && cacheKey && options?.ttl && options.ttl > 0) {
            requestCache.set(cacheKey, {
                data: result,
                timestamp: Date.now(),
                ttl: options.ttl,
            });
        }

        // Auto-invalidate caches on successful mutations
        if (!isGet) {
            if (endpoint.startsWith('/addresses')) {
                clearApiCache('/addresses');
            } else if (endpoint.startsWith('/mobile/checkout')) {
                clearApiCache('/orders');
            }
        }

        return result as T;
    };

    if (isGet && cacheKey) {
        const promise = executeRequest().finally(() => {
            inFlightRequests.delete(cacheKey);
        });
        inFlightRequests.set(cacheKey, promise);
        return promise;
    }

    return executeRequest();
}

/* =========================================================
   ORDER API FUNCTIONS
   ========================================================= */

export interface GetOrdersOptions {
    forceRefresh?: boolean;
}

export async function getOrders(
    token: string,
    options?: GetOrdersOptions,
): Promise<ApiOrder[]> {
    const response = await apiRequest<{ orders: ApiOrder[] }>(
        '/orders',
        token,
        'GET',
        undefined,
        { ttl: 30000, forceRefresh: options?.forceRefresh },
    );

    return response.orders;
}

export async function getOrderById(
    token: string,
    orderId: string,
    options?: GetOrdersOptions,
): Promise<ApiOrder> {
    if (!orderId.trim()) {
        throw new ApiError('An order ID is required.', 400);
    }

    const response = await apiRequest<{ order: ApiOrder }>(
        `/orders/${encodeURIComponent(orderId)}`,
        token,
        'GET',
        undefined,
        { ttl: 45000, forceRefresh: options?.forceRefresh },
    );

    return response.order;
}

/* =========================================================
   ADDRESS API FUNCTIONS
   ========================================================= */

export async function getAddresses(
    token: string,
    options?: GetOrdersOptions,
): Promise<ApiAddress[]> {
    const response = await apiRequest<{ addresses: ApiAddress[] }>(
        '/addresses',
        token,
        'GET',
        undefined,
        { ttl: 30000, forceRefresh: options?.forceRefresh },
    );

    return response.addresses;
}

export async function createAddress(
    token: string,
    address: ApiAddressPayload,
): Promise<ApiAddress> {
    const response = await apiRequest<{
        message: string;
        address: ApiAddress;
    }>(
        '/addresses',
        token,
        'POST',
        address,
    );

    return response.address;
}

export async function updateAddress(
    token: string,
    addressId: string,
    address: ApiAddressPayload,
): Promise<ApiAddress> {
    if (!addressId.trim()) {
        throw new ApiError('An address ID is required.', 400);
    }

    const response = await apiRequest<{
        message: string;
        address: ApiAddress;
    }>(
        `/addresses/${encodeURIComponent(addressId)}`,
        token,
        'PATCH',
        address,
    );

    return response.address;
}

export async function setDefaultAddress(
    token: string,
    addressId: string,
): Promise<void> {
    if (!addressId.trim()) {
        throw new ApiError('An address ID is required.', 400);
    }

    await apiRequest<{ message: string }>(
        `/addresses/${encodeURIComponent(addressId)}`,
        token,
        'PATCH',
        { Default: true },
    );
}

export async function deleteAddress(
    token: string,
    addressId: string,
): Promise<void> {
    if (!addressId.trim()) {
        throw new ApiError('An address ID is required.', 400);
    }

    await apiRequest<{ message: string }>(
        `/addresses/${encodeURIComponent(addressId)}`,
        token,
        'DELETE',
    );
}

/* =========================================================
   CHECKOUT API FUNCTIONS
   ========================================================= */

/**
 * Create a Stripe Hosted Checkout Session.
 * POST /api/mobile/checkout
 *
 * The platform is sent explicitly so the backend can choose
 * the correct browser or native-app return URL.
 */
export async function createMobileCheckoutSession(
    token: string,
    payload: ApiCheckoutPayload,
): Promise<ApiCheckoutSession> {
    if (!payload.addressId.trim()) {
        throw new ApiError(
            'Please select a delivery address.',
            400,
        );
    }

    if (!payload.items.length) {
        throw new ApiError('Your cart is empty.', 400);
    }

    const response = await apiRequest<ApiCheckoutSession>(
        '/mobile/checkout',
        token,
        'POST',
        {
            ...payload,
            platform: Platform.OS,
        },
    );

    if (
        !response.checkoutUrl ||
        !response.sessionId ||
        !response.orderNumber
    ) {
        throw new ApiError(
            'The checkout server returned an incomplete payment session.',
            502,
        );
    }

    return response;
}

/**
 * Verify a Stripe Checkout Session and its webhook-created order.
 * GET /api/mobile/checkout/status
 */
export async function verifyMobileCheckout(
    token: string,
    sessionId: string,
): Promise<ApiCheckoutVerification> {
    if (!sessionId.trim()) {
        throw new ApiError(
            'A checkout session ID is required.',
            400,
        );
    }

    return apiRequest<ApiCheckoutVerification>(
        `/mobile/checkout/status?session_id=${encodeURIComponent(sessionId)}`,
        token,
    );
}

/* =========================================================
   REVIEW API FUNCTIONS (backed by Sanity "review" documents)
   ========================================================= */

export type ApiReviewStatus = 'pending' | 'approved' | 'rejected';

export interface ApiReview {
    _id: string;
    customerName: string;
    rating: number;
    comment?: string;
    createdAt: string;
}

export interface ApiReviewSummary {
    averageRating: number;
    reviewCount: number;
}

export interface ApiReviewsResponse {
    summary: ApiReviewSummary;
    reviews: ApiReview[];
}

export interface ApiMyReview {
    productId: string;
    status: ApiReviewStatus;
    rating: number;
}

/** Public read (no token), so guests can see reviews. */
async function publicGet<T>(path: string): Promise<T> {
    let response: Response;

    try {
        response = await fetch(`${getApiBaseUrl()}/api${path}`, {
            headers: { Accept: 'application/json' },
        });
    } catch {
        throw new ApiError(
            'Unable to connect. Please check your internet connection.',
            0,
        );
    }

    if (!response.ok) {
        throw new ApiError('Unable to load reviews.', response.status);
    }

    return (await response.json()) as T;
}

export function getProductReviews(
    productId: string,
): Promise<ApiReviewsResponse> {
    return publicGet<ApiReviewsResponse>(
        `/reviews?productId=${encodeURIComponent(productId)}`,
    );
}

export async function getReviewSummaries(
    productIds: string[],
): Promise<Record<string, ApiReviewSummary>> {
    const ids = Array.from(new Set(productIds)).slice(0, 50);

    if (ids.length === 0) return {};

    const response = await publicGet<{
        summaries: Record<string, ApiReviewSummary>;
    }>(`/reviews/summary?ids=${encodeURIComponent(ids.join(','))}`);

    return response.summaries;
}

export async function getMyOrderReviews(
    token: string,
    orderId: string,
): Promise<ApiMyReview[]> {
    const response = await apiRequest<{ reviews: ApiMyReview[] }>(
        `/reviews/mine?orderId=${encodeURIComponent(orderId)}`,
        token,
    );

    return response.reviews;
}

export async function submitReview(
    token: string,
    payload: {
        orderId: string;
        productId: string;
        rating: number;
        comment: string;
    },
): Promise<string> {
    if (payload.rating < 1 || payload.rating > 5) {
        throw new ApiError('Please choose a rating from 1 to 5.', 400);
    }

    const response = await apiRequest<{ message: string }>(
        '/reviews',
        token,
        'POST',
        payload,
    );

    return response.message;
}