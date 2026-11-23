
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import { create } from "zustand";
import {
    createJSONStorage,
    persist,
    StateStorage,
} from "zustand/middleware";
import { useShallow } from "zustand/react/shallow";

import { CartProductAvailability } from "@/services/sanity/cartAvailabilityService";
import { CartItem, Product } from "@/types/marketplace";

export const CART_STORAGE_KEY = "spaazr_marketplace_cart_v1";

export interface VendorGroup {
    vendorId: string;
    vendorName: string;
    items: CartItem[];
    vendorTotal: number;
}

export interface CartState {
    items: CartItem[];
    isHydrated: boolean;
    storageError: string | null;
}

export interface CartActions {
    addToCart: (
        product: Product,
        quantity?: number,
        selectedVariant?: string,
    ) => void;

    removeFromCart: (
        productId: string,
        selectedVariant?: string,
    ) => void;

    updateQuantity: (
        productId: string,
        quantity: number,
        selectedVariant?: string,
    ) => void;

    refreshProductAvailability: (
        productIds: string[],
        availability: CartProductAvailability[],
    ) => void;

    clearCart: () => void;

    setHydrated: (hydrated: boolean) => void;
    setStorageError: (error: string | null) => void;
}

export type CartStore = CartState & CartActions;

/**
 * Safe in-memory fallback for web environments when localStorage is unavailable,
 * disabled, restricted, or during SSR.
 */
class MemoryStorage implements StateStorage {
    private memory = new Map<string, string>();

    getItem(name: string): string | null {
        return this.memory.get(name) ?? null;
    }

    setItem(name: string, value: string): void {
        this.memory.set(name, value);
    }

    removeItem(name: string): void {
        this.memory.delete(name);
    }
}

const memoryStorageFallback = new MemoryStorage();

/**
 * Resolve web storage safely without assuming that window/localStorage
 * is available during module evaluation or server rendering.
 */
function getWebLocalStorage(): StateStorage {
    try {
        if (typeof window !== "undefined" && window.localStorage) {
            const probeKey = "__spaazr_probe__";

            window.localStorage.setItem(probeKey, "1");
            window.localStorage.removeItem(probeKey);

            return window.localStorage;
        }
    } catch (error) {
        console.warn(
            "[CartStore] window.localStorage unavailable or restricted. " +
            "Using safe in-memory fallback.",
            error,
        );
    }

    return memoryStorageFallback;
}

/**
 * Native storage adapter using AsyncStorage.
 *
 * A legacy SecureStore migration is retained because older versions of
 * Spaazr stored cart data in SecureStore.
 *
 * New cart data is stored in AsyncStorage.
 */
const nativeCartStorage: StateStorage = {
    getItem: async (name: string): Promise<string | null> => {
        try {
            const item = await AsyncStorage.getItem(name);

            if (item !== null) {
                return item;
            }

            try {
                const legacyData = await SecureStore.getItemAsync(name);

                if (legacyData) {
                    await AsyncStorage.setItem(name, legacyData);

                    await SecureStore.deleteItemAsync(name).catch(() => {
                        // Ignore cleanup failure.
                    });

                    console.info(
                        `[CartStore] Successfully migrated cart "${name}" ` +
                        "from SecureStore to AsyncStorage.",
                    );

                    return legacyData;
                }
            } catch (legacyError) {
                console.warn(
                    "[CartStore] Legacy SecureStore migration check skipped:",
                    legacyError,
                );
            }

            return null;
        } catch (error) {
            console.warn(
                `[CartStore] Failed to read "${name}" from AsyncStorage:`,
                error,
            );

            return null;
        }
    },

    setItem: async (name: string, value: string): Promise<void> => {
        try {
            await AsyncStorage.setItem(name, value);
        } catch (error) {
            console.warn(
                `[CartStore] Failed to persist "${name}" to AsyncStorage:`,
                error,
            );
        }
    },

    removeItem: async (name: string): Promise<void> => {
        try {
            await AsyncStorage.removeItem(name);

            await SecureStore.deleteItemAsync(name).catch(() => {
                // Ignore cleanup failure.
            });
        } catch (error) {
            console.warn(
                `[CartStore] Failed to remove "${name}" from AsyncStorage:`,
                error,
            );
        }
    },
};

/**
 * Unified cross-platform storage adapter for Zustand persist.
 */
const cartStorageAdapter: StateStorage = {
    getItem: async (name: string): Promise<string | null> => {
        if (Platform.OS === "web") {
            return getWebLocalStorage().getItem(name);
        }

        return nativeCartStorage.getItem(name);
    },

    setItem: async (name: string, value: string): Promise<void> => {
        if (Platform.OS === "web") {
            getWebLocalStorage().setItem(name, value);
            return;
        }

        await nativeCartStorage.setItem(name, value);
    },

    removeItem: async (name: string): Promise<void> => {
        if (Platform.OS === "web") {
            getWebLocalStorage().removeItem(name);
            return;
        }

        await nativeCartStorage.removeItem(name);
    },
};

/**
 * Resolve the maximum quantity that can be placed in the client cart.
 *
 * Unknown stock is treated as unavailable until refreshed.
 * The backend independently validates actual stock during checkout.
 */
function getMaxQuantity(product: Product): number {
    if (
        typeof product.stock !== "number" ||
        !Number.isFinite(product.stock)
    ) {
        return 0;
    }

    return Math.max(0, product.stock);
}

/**
 * A cart item is eligible for the current estimated payable total only
 * when its cached stock can satisfy the entire requested quantity.
 */
export function isCartItemPurchasable(item: CartItem): boolean {
    const stock = getMaxQuantity(item.product);

    return stock > 0 && item.quantity > 0 && item.quantity <= stock;
}

/**
 * Zustand Cart Store.
 *
 * Product information is cached locally for the shopping experience.
 * Prices, discounts, stock and final payable totals are not authoritative.
 * The backend must independently recalculate and validate checkout values.
 */
export const useCartStore = create<CartStore>()(
    persist(
        (set) => ({
            items: [],
            isHydrated: false,
            storageError: null,

            setHydrated: (hydrated: boolean) => {
                set({ isHydrated: hydrated });
            },

            setStorageError: (error: string | null) => {
                set({ storageError: error });
            },

            addToCart: (
                product: Product,
                quantity = 1,
                selectedVariant?: string,
            ) => {
                if (quantity <= 0) {
                    return;
                }

                const maxStock = getMaxQuantity(product);

                if (maxStock <= 0) {
                    return;
                }

                set((state) => {
                    const index = state.items.findIndex(
                        (item) =>
                            item.product._id === product._id &&
                            (item.selectedVariant || "") ===
                            (selectedVariant || ""),
                    );

                    if (index > -1) {
                        const updatedItems = [...state.items];
                        const existingItem = updatedItems[index];

                        const newQuantity = Math.min(
                            existingItem.quantity + quantity,
                            maxStock,
                        );

                        updatedItems[index] = {
                            ...existingItem,
                            product,
                            quantity: newQuantity,
                            selectedVariant:
                                selectedVariant ?? existingItem.selectedVariant,
                        };

                        return { items: updatedItems };
                    }

                    const newItem: CartItem = {
                        product,
                        quantity: Math.min(quantity, maxStock),
                        selectedVariant,
                    };

                    return {
                        items: [...state.items, newItem],
                    };
                });
            },

            removeFromCart: (
                productId: string,
                selectedVariant?: string,
            ) => {
                set((state) => ({
                    items: state.items.filter((item) => {
                        if (item.product._id !== productId) {
                            return true;
                        }

                        if (selectedVariant !== undefined) {
                            return item.selectedVariant !== selectedVariant;
                        }

                        return false;
                    }),
                }));
            },

            updateQuantity: (
                productId: string,
                quantity: number,
                selectedVariant?: string,
            ) => {
                set((state) => {
                    if (quantity <= 0) {
                        return {
                            items: state.items.filter((item) => {
                                if (item.product._id !== productId) {
                                    return true;
                                }

                                if (selectedVariant !== undefined) {
                                    return item.selectedVariant !== selectedVariant;
                                }

                                return false;
                            }),
                        };
                    }

                    return {
                        items: state.items.map((item) => {
                            const matches =
                                item.product._id === productId &&
                                (selectedVariant === undefined ||
                                    item.selectedVariant === selectedVariant);

                            if (!matches) {
                                return item;
                            }

                            const maxStock = getMaxQuantity(item.product);

                            // Preserve unavailable products in the cart.
                            // The customer can still remove them explicitly.
                            if (maxStock <= 0) {
                                return item;
                            }

                            return {
                                ...item,
                                quantity: Math.min(quantity, maxStock),
                            };
                        }),
                    };
                });
            },

            refreshProductAvailability: (
                productIds: string[],
                availability: CartProductAvailability[],
            ) => {
                const requestedIds = new Set(productIds);
                const availabilityById = new Map(
                    availability.map((product) => [
                        product._id,
                        product,
                    ]),
                );

                set((state) => ({
                    items: state.items.map((item) => {
                        const productId = item.product._id;

                        if (!requestedIds.has(productId)) {
                            return item;
                        }

                        const latest = availabilityById.get(productId);

                        // A missing Sanity document means the product
                        // is no longer available in the catalogue.
                        if (!latest || !latest.isAvailable) {
                            return {
                                ...item,
                                product: {
                                    ...item.product,
                                    stock: 0,
                                },
                            };
                        }

                        return {
                            ...item,
                            product: {
                                ...item.product,
                                stock: latest.stock,
                            },
                        };
                    }),
                }));
            },

            clearCart: () => {
                set({ items: [] });
            },
        }),
        {
            name: CART_STORAGE_KEY,
            storage: createJSONStorage(() => cartStorageAdapter),

            partialize: (state) => ({
                items: state.items,
            }),

            onRehydrateStorage: () => (state, error) => {
                if (error) {
                    console.warn(
                        "[CartStore] Cart storage rehydration encountered an error:",
                        error,
                    );

                    state?.setStorageError(
                        error instanceof Error
                            ? error.message
                            : "Cart rehydration failed",
                    );
                }

                state?.setHydrated(true);
            },
        },
    ),
);

// ------------------------------------------------------
// PURE SELECTORS
// ------------------------------------------------------

export const selectCartItems = (state: CartState) => state.items;

export const selectIsHydrated = (state: CartState) =>
    state.isHydrated;

export const selectStorageError = (state: CartState) =>
    state.storageError;

/**
 * Counts all items in the cart, including unavailable products.
 * These products remain visible so customers can remove them.
 */
export const selectTotalItems = (
    state: CartState,
): number => {
    return state.items.reduce(
        (total, item) => total + item.quantity,
        0,
    );
};

/**
 * Only purchasable items contribute to the estimated subtotal.
 */
export const selectSubtotal = (
    state: CartState,
): number => {
    return state.items.reduce(
        (total, item) => {
            if (!isCartItemPurchasable(item)) {
                return total;
            }

            return total + item.product.price * item.quantity;
        },
        0,
    );
};

/**
 * Discounts are calculated only for purchasable items.
 */
export const selectTotalDiscount = (
    state: CartState,
): number => {
    return state.items.reduce((total, item) => {
        if (!isCartItemPurchasable(item)) {
            return total;
        }

        const discount = item.product.discount;

        if (!discount || discount <= 0) {
            return total;
        }

        const itemSavings =
            item.product.price *
            (discount / 100) *
            item.quantity;

        return total + itemSavings;
    }, 0);
};

/**
 * Estimated total after product-level discounts.
 * This remains a client-side estimate, not the authoritative checkout amount.
 */
export const selectTotal = (
    state: CartState,
): number => {
    const subtotal = selectSubtotal(state);
    const discount = selectTotalDiscount(state);

    return Math.max(0, subtotal - discount);
};

// ------------------------------------------------------
// VENDOR GROUPS
// ------------------------------------------------------

let lastItemsRef: CartItem[] | null = null;
let cachedVendorGroups: VendorGroup[] = [];

export const selectVendorGroups = (
    state: CartState,
): VendorGroup[] => {
    if (state.items === lastItemsRef) {
        return cachedVendorGroups;
    }

    if (!state.items || state.items.length === 0) {
        lastItemsRef = state.items;
        cachedVendorGroups = [];

        return cachedVendorGroups;
    }

    const groups: Record<string, VendorGroup> = {};

    state.items.forEach((item) => {
        const vendorId =
            item.product.vendor?._id || "direct";

        const vendorName =
            item.product.vendor?.businessName ||
            "Spaazr Direct";

        if (!groups[vendorId]) {
            groups[vendorId] = {
                vendorId,
                vendorName,
                items: [],
                vendorTotal: 0,
            };
        }

        groups[vendorId].items.push(item);

        if (!isCartItemPurchasable(item)) {
            return;
        }

        const discount = item.product.discount;

        const itemPrice =
            discount && discount > 0
                ? item.product.price * (1 - discount / 100)
                : item.product.price;

        groups[vendorId].vendorTotal +=
            itemPrice * item.quantity;
    });

    lastItemsRef = state.items;
    cachedVendorGroups = Object.values(groups);

    return cachedVendorGroups;
};

// ------------------------------------------------------
// CART ACTION HOOK
// ------------------------------------------------------

export const useCartActions = () =>
    useCartStore(
        useShallow((state) => ({
            addToCart: state.addToCart,
            removeFromCart: state.removeFromCart,
            updateQuantity: state.updateQuantity,
            refreshProductAvailability: state.refreshProductAvailability,
            clearCart: state.clearCart,
        })),
    );

// ------------------------------------------------------
// BACKWARDS-COMPATIBLE COMPOSITE HOOK
// ------------------------------------------------------

export function useCart() {
    const items = useCartStore(selectCartItems);
    const isHydrated = useCartStore(selectIsHydrated);
    const storageError = useCartStore(selectStorageError);

    const totalItems = useCartStore(selectTotalItems);
    const subtotal = useCartStore(selectSubtotal);
    const totalDiscount = useCartStore(selectTotalDiscount);
    const total = useCartStore(selectTotal);
    const vendorGroups = useCartStore(selectVendorGroups);

    const actions = useCartActions();

    return {
        items,
        isHydrated,
        storageError,

        totalItems,
        subtotal,
        totalDiscount,
        total,

        vendorGroups,

        ...actions,
    };
}
