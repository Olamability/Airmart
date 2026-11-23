
import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import {
    createJSONStorage,
    persist,
} from "zustand/middleware";

import {
    DeliveryAddress,
    PaymentMethodId,
} from "@/types/marketplace";

interface CheckoutState {
    /**
     * Address currently selected for this checkout.
     *
     * This is kept in memory only.
     * Sanity remains the source of truth for saved addresses.
     */
    selectedAddress: DeliveryAddress | null;

    /**
     * Selected delivery option.
     */
    selectedDeliveryId: string;

    /**
     * Selected payment method.
     */
    selectedPayment: PaymentMethodId;

    /**
     * Select an address for the current checkout.
     */
    setSelectedAddress: (
        address: DeliveryAddress | null,
    ) => void;

    /**
     * Change the selected delivery option.
     */
    setSelectedDeliveryId: (
        deliveryId: string,
    ) => void;

    /**
     * Change the selected payment method.
     */
    setSelectedPayment: (
        paymentMethod: PaymentMethodId,
    ) => void;

    /**
     * Clear all checkout state.
     *
     * Called after a successful order or when checkout
     * is intentionally abandoned.
     */
    clearCheckout: () => void;
}

interface InitialCheckoutState {
    selectedAddress: DeliveryAddress | null;
    selectedDeliveryId: string;
    selectedPayment: PaymentMethodId;
}

const initialCheckoutState: InitialCheckoutState = {
    selectedAddress: null,
    selectedDeliveryId: "standard",
    selectedPayment: "wallet",
};

export const useCheckoutStore =
    create<CheckoutState>()(
        persist(
            (set) => ({
                ...initialCheckoutState,

                setSelectedAddress: (address) => {
                    set({
                        selectedAddress: address,
                    });
                },

                setSelectedDeliveryId: (
                    deliveryId,
                ) => {
                    set({
                        selectedDeliveryId:
                            deliveryId,
                    });
                },

                setSelectedPayment: (
                    paymentMethod,
                ) => {
                    set({
                        selectedPayment:
                            paymentMethod,
                    });
                },

                clearCheckout: () => {
                    set({
                        ...initialCheckoutState,
                    });
                },
            }),
            {
                name: "spaazr-checkout",

                version: 2,

                storage: createJSONStorage(
                    () => AsyncStorage,
                ),

                /**
                 * Only non-sensitive checkout preferences
                 * are persisted.
                 *
                 * We intentionally do NOT persist:
                 * - selectedAddress
                 * - saved address collections
                 * - card numbers
                 * - payment tokens
                 * - Clerk user IDs
                 * - authentication credentials
                 * - cart totals
                 */
                partialize: (state) => ({
                    selectedDeliveryId:
                        state.selectedDeliveryId,

                    selectedPayment:
                        state.selectedPayment,
                }),

                /**
                 * Discard previously persisted temporary
                 * addresses when migrating the old store.
                 */
                migrate: (persistedState) => {
                    const previousState =
                        persistedState as
                        | Partial<CheckoutState>
                        | undefined;

                    return {
                        selectedAddress: null,

                        selectedDeliveryId:
                            previousState?.selectedDeliveryId ??
                            initialCheckoutState.selectedDeliveryId,

                        selectedPayment:
                            previousState?.selectedPayment ??
                            initialCheckoutState.selectedPayment,
                    };
                },

                /**
                 * Ensure legacy persisted address data is
                 * never merged back into the active store.
                 */
                merge: (
                    persistedState,
                    currentState,
                ) => {
                    const persisted =
                        persistedState as
                        | Partial<CheckoutState>
                        | undefined;

                    return {
                        ...currentState,

                        selectedAddress: null,

                        selectedDeliveryId:
                            persisted?.selectedDeliveryId ??
                            currentState.selectedDeliveryId,

                        selectedPayment:
                            persisted?.selectedPayment ??
                            currentState.selectedPayment,
                    };
                },
            },
        ),
    );

/**
 * Selector for the currently selected checkout address.
 */
export const selectCheckoutAddress = (
    state: CheckoutState,
) => state.selectedAddress;

/**
 * Selector for the selected delivery option.
 */
export const selectCheckoutDeliveryId = (
    state: CheckoutState,
) => state.selectedDeliveryId;

/**
 * Selector for the selected payment method.
 */
export const selectCheckoutPayment = (
    state: CheckoutState,
) => state.selectedPayment;
