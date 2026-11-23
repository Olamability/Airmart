
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import {
    createJSONStorage,
    persist,
} from 'zustand/middleware';

import type { Product } from '@/types/marketplace';

const WISHLIST_STORAGE_KEY = 'spaazr_marketplace_wishlist_v1';

interface WishlistState {
    favoriteProduct: Product[];
    isHydrated: boolean;
}

interface WishlistActions {
    addToWishlist: (product: Product) => void;
    removeFromWishlist: (productId: string) => void;
    toggleWishlist: (product: Product) => void;
    clearWishlist: () => void;
    isFavorite: (productId: string) => boolean;
    setHydrated: (hydrated: boolean) => void;
}

type WishlistStore = WishlistState & WishlistActions;

export const useWishlistStore = create<WishlistStore>()(
    persist(
        (set, get) => ({
            favoriteProduct: [],
            isHydrated: false,

            addToWishlist: (product) => {
                set((state) => {
                    const alreadyExists = state.favoriteProduct.some(
                        (item) => item._id === product._id
                    );

                    if (alreadyExists) return state;

                    return {
                        favoriteProduct: [...state.favoriteProduct, product],
                    };
                });
            },

            removeFromWishlist: (productId) => {
                set((state) => ({
                    favoriteProduct: state.favoriteProduct.filter(
                        (item) => item._id !== productId
                    ),
                }));
            },

            toggleWishlist: (product) => {
                const exists = get().favoriteProduct.some(
                    (item) => item._id === product._id
                );

                if (exists) {
                    get().removeFromWishlist(product._id);
                } else {
                    get().addToWishlist(product);
                }
            },

            clearWishlist: () => set({ favoriteProduct: [] }),

            isFavorite: (productId) =>
                get().favoriteProduct.some(
                    (item) => item._id === productId
                ),

            setHydrated: (hydrated) => set({ isHydrated: hydrated }),
        }),
        {
            name: WISHLIST_STORAGE_KEY,
            storage: createJSONStorage(() => AsyncStorage),
            partialize: (state) => ({
                favoriteProduct: state.favoriteProduct,
            }),
            onRehydrateStorage: () => (state, error) => {
                if (error) {
                    console.error('Wishlist hydration failed:', error);
                }

                state?.setHydrated(true);
            },
        }
    )
);
