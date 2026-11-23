import React from "react";

/**
 * @deprecated
 *
 * The legacy CartContext has been retired.
 *
 * Spaazr now uses Zustand as the single authoritative client-side
 * cart store.
 *
 * Prefer importing directly from:
 *
 *   @/store/cartStore
 *
 * This compatibility layer remains temporarily so older screens,
 * tests, or external callers do not break unnecessarily.
 */

import {
    selectSubtotal,
    selectTotal,
    selectTotalDiscount,
    selectTotalItems,
    selectVendorGroups,
    useCart,
    useCartActions,
    useCartStore,
} from "@/store/cartStore";

export {
    selectSubtotal, selectTotal, selectTotalDiscount, selectTotalItems, selectVendorGroups, useCart,
    useCartActions,
    useCartStore
};

export type {
    CartActions,
    CartState,
    CartStore,
    VendorGroup
} from "@/store/cartStore";

/**
 * No-op compatibility provider.
 *
 * Zustand does not require a provider, so this component simply
 * renders its children.
 *
 * It can eventually be deleted once all legacy CartProvider imports
 * have been removed from the application.
 */
export function CartProvider({
    children,
}: {
    children: React.ReactNode;
}) {
    return <>{children}</>;
}

export default useCart;