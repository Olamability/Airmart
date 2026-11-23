
export type VendorStatus = 'pending' | 'approved' | 'suspended';

export interface Vendor {
    _id: string;
    _type: 'vendor';
    businessName: string;
    slug: { current: string };
    logo?: {
        _type?: string;
        asset?: {
            _ref: string;
            url?: string;
        };
    };
    logoUrl?: string;
    description?: string;
    clerkUserId?: string;
    email?: string;
    status: VendorStatus;
    createdAt?: string;
    productCount?: number;
    rating?: number;
    verified?: boolean;
    location?: string;
}

export type ProductStatus = 'new' | 'hot' | 'sale' | 'available';

export type ProductVariant =
    | 'gadget'
    | 'appliances'
    | 'refrigerator'
    | 'food & beverages'
    | 'groceries'
    | 'others';

export interface Product {
    _id: string;
    _type: 'product';
    title: string;
    slug: { current: string };
    description?: string;
    price: number;
    discount?: number;
    stock: number;
    status?: ProductStatus;
    isNew?: boolean;
    variant?: ProductVariant;
    isfeatured?: boolean;
    brand?: {
        _id: string;
        title: string;
        slug?: { current: string };
    };
    categories?: {
        _id: string;
        title: string;
        slug?: { current: string };
    }[];
    vendor?: {
        _id: string;
        businessName: string;
        slug?: { current: string };
        logo?: {
            asset?: {
                _ref: string;
                url?: string;
            };
        };
        logoUrl?: string;
        status?: VendorStatus;
        description?: string;
        verified?: boolean;
    };
    image?: {
        _key?: string;
        _type?: string;
        asset?: {
            _ref: string;
            url?: string;
        };
    }[];
    imageUrl?: string;
    images?: string[];
}

export interface Category {
    _id: string;
    _type: 'category';
    title: string;
    slug: { current: string };
    description?: string;
    variantKey?: ProductVariant;
    icon?: string;
    image?: {
        asset?: {
            _ref: string;
            url?: string;
        };
    };
}

export interface PromotionalCollection {
    id: string;
    badge: string;
    title: string;
    subtitle: string;
    discountText: string;
    gradientColors: [string, string];
    categoryFilter?: ProductVariant;
    image?: any;
}

export interface CartItem {
    product: Product;
    quantity: number;
    selectedVariant?: string;
}

export type AddressLabel = 'home' | 'office' | 'other';

/**
 * Delivery address contract aligned with the Spaazr Sanity address schema.
 */
export interface DeliveryAddress {
    id: string;

    clerkUserId?: string;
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
    label: AddressLabel;
    CreatedAT?: string;

    // Mobile UX and backward-compatibility aliases
    recipientName?: string;
    phoneNumber?: string;
    streetAddress?: string;
    isDefault?: boolean;
    deliveryNotes?: string;
}

export type PaymentMethodId = 'wallet' | 'card' | 'transfer';

export interface DeliveryOption {
    id: string;
    title: string;
    estimatedDays: string;
    fee: number;
    description: string;
}

/**
 * Fulfillment statuses supported by the Sanity order schema.
 */
export type OrderStatus =
    | 'pending'
    | 'processing'
    | 'shipped'
    | 'out_for_delivery'
    | 'delivered'
    | 'cancelled';

/**
 * Payment statuses supported by the Sanity order schema.
 */
export type OrderPaymentStatus =
    | 'pending'
    | 'paid'
    | 'failed'
    | 'refunded';

/**
 * Product information stored or resolved from a Sanity order.
 *
 * Price represents the purchase-time unit price, not the current
 * product catalogue price.
 */
export interface OrderItem {
    productId: string;
    title: string;
    quantity: number;
    price: number;
    imageUrl?: string;
    vendorName?: string;
}

/**
 * Customer-facing order summary.
 *
 * Only fields supported by the actual order record are included.
 * Payment method, delivery fee, package count, and estimated delivery
 * are intentionally excluded because the current Sanity order schema
 * does not store them.
 */
export interface OrderSummary {
    id: string;
    orderNumber: string;
    createdAt: string;
    status: OrderStatus;
    paymentStatus: OrderPaymentStatus;

    items: OrderItem[];
    totalItems: number;

    totalAmount: number;
    discount: number;
    currency: string;

    recipientName?: string;
    shippingAddress?: string;
}

/**
 * Full order details returned by the authenticated order API.
 */
export interface OrderDetails extends OrderSummary {
    customerName?: string;
    customerEmail?: string;

    statusHistory: {
        status: OrderStatus;
        note?: string;
        changedBy?: string;
        changedAt?: string;
    }[];
}

/**
 * Server-authoritative checkout input contract.
 *
 * The client sends customer inputs (IDs, quantities, variants,
 * address, and delivery/payment preferences). The server validates
 * prices, inventory, vendor status, and computes the final total.
 */
export interface CheckoutItemInput {
    productId: string;
    quantity: number;
    selectedVariant?: string;
}

export interface CheckoutSubmissionPayload {
    items: CheckoutItemInput[];
    deliveryAddress: {
        recipientName: string;
        phoneNumber: string;
        streetAddress: string;
        city: string;
        state: string;
        deliveryNotes?: string;
    };
    deliveryOptionId: string;
    paymentMethod: PaymentMethodId;
}

/**
 * Expected response contract from the server-authoritative
 * checkout endpoint.
 */
export interface CheckoutServerResponse {
    orderId: string;
    orderNumber: string;
    status: OrderStatus;
    paymentStatus: OrderPaymentStatus;
    authorizedAmount: number;
    currency: string;
    clientSecret?: string;
    requiresAction?: boolean;
    verificationNotice?: string;
}
