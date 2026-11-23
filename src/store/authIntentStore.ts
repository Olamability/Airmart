import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import {
    createJSONStorage,
    persist,
} from "zustand/middleware";

export type AuthIntent =
    | "default"
    | "checkout";

interface AuthIntentState {
    intent: AuthIntent;

    /**
     * Mark where authentication was initiated from.
     */
    setIntent: (intent: AuthIntent) => void;

    /**
     * Read and immediately clear the current intent.
     *
     * This prevents a checkout redirect from accidentally
     * affecting a future, unrelated authentication flow.
     */
    consumeIntent: () => AuthIntent;

    /**
     * Reset the authentication intent.
     */
    clearIntent: () => void;
}

export const useAuthIntentStore =
    create<AuthIntentState>()(
        persist(
            (set, get) => ({
                intent: "default",

                setIntent: (intent) => {
                    set({
                        intent,
                    });
                },

                consumeIntent: () => {
                    const currentIntent =
                        get().intent;

                    set({
                        intent: "default",
                    });

                    return currentIntent;
                },

                clearIntent: () => {
                    set({
                        intent: "default",
                    });
                },
            }),
            {
                name: "spaazr-auth-intent",

                storage: createJSONStorage(
                    () => AsyncStorage,
                ),

                /**
                 * Only the authentication intent is persisted.
                 */
                partialize: (state) => ({
                    intent: state.intent,
                }),
            },
        ),
    );