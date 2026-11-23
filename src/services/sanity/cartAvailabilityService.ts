
import { client } from './client';

export interface CartProductAvailability {
    _id: string;
    stock: number;
    isAvailable: boolean;
}

interface SanityCartProductAvailability {
    _id: string;
    stock?: number | null;
    status?: string | null;
    vendorStatus?: string | null;
}

const CART_PRODUCT_AVAILABILITY_GROQ = `
*[_type == "product" && _id in $productIds] {
    _id,
    stock,
    status,
    "vendorStatus": vendor->status
}
`;

const ALLOWED_PRODUCT_STATUSES = [
    'available',
    'new',
    'hot',
    'sale',
];

/**
 * Fetch the latest availability information for products in the cart.
 *
 * This uses the same public Sanity client as the Marketplace catalogue.
 * It does not replace the backend's authoritative checkout validation.
 *
 * Products not returned by Sanity are treated as unavailable by the cart
 * store when the results are reconciled.
 */
export async function getCartProductAvailability(
    productIds: string[],
): Promise<CartProductAvailability[]> {
    const uniqueIds = Array.from(
        new Set(
            productIds
                .map((id) => id.trim())
                .filter(Boolean),
        ),
    );

    if (uniqueIds.length === 0) {
        return [];
    }

    if (!client) {
        throw new Error(
            'The product catalogue is currently unavailable.',
        );
    }

    const products =
        await client.fetch<SanityCartProductAvailability[]>(
            CART_PRODUCT_AVAILABILITY_GROQ,
            { productIds: uniqueIds },
        );

    return (products ?? []).map((product) => {
        const parsedStock = Number(product.stock);

        const stock =
            product.stock !== undefined &&
                product.stock !== null &&
                Number.isFinite(parsedStock) &&
                parsedStock >= 0
                ? parsedStock
                : 0;

        const validStatus =
            !product.status ||
            ALLOWED_PRODUCT_STATUSES.includes(product.status);

        const approvedVendor =
            !product.vendorStatus ||
            product.vendorStatus === 'approved';

        const isAvailable =
            validStatus &&
            approvedVendor &&
            stock > 0;

        return {
            _id: product._id,
            stock: isAvailable ? stock : 0,
            isAvailable,
        };
    });
}
