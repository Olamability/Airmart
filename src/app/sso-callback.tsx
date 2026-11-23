import { useAuth } from "@clerk/expo";
import { Redirect } from "expo-router";
import { useEffect, useState } from "react";
import {
    ActivityIndicator,
    StyleSheet,
    View,
} from "react-native";

import { useAuthIntentStore } from "@/store/authIntentStore";

type CallbackDestination =
    | "loading"
    | "checkout"
    | "main";

export default function SSOCallbackScreen() {
    const {
        isLoaded,
        isSignedIn,
    } = useAuth();

    const [destination, setDestination] =
        useState<CallbackDestination>(
            "loading",
        );

    useEffect(() => {
        if (!isLoaded) {
            return;
        }

        /**
         * Authentication has succeeded.
         *
         * Consume the pending intent only after Clerk
         * confirms that the user is signed in.
         */
        if (isSignedIn) {
            const intent =
                useAuthIntentStore
                    .getState()
                    .consumeIntent();

            if (intent === "checkout") {
                setDestination("checkout");
                return;
            }

            setDestination("main");
            return;
        }

        /**
         * Authentication did not produce a session.
         *
         * Do NOT consume the intent here.
         *
         * This allows the user to return to sign-in and
         * try authentication again without losing the
         * original checkout context.
         */
        setDestination("main");
    }, [isLoaded, isSignedIn]);

    if (!isLoaded || destination === "loading") {
        return (
            <View style={styles.container}>
                <ActivityIndicator
                    size="large"
                    color="#063C28"
                />
            </View>
        );
    }

    /**
     * OAuth failed or no authenticated session exists.
     */
    if (!isSignedIn) {
        return (
            <Redirect href="/(auth)/sign-in" />
        );
    }

    /**
     * Authentication started from checkout.
     */
    if (destination === "checkout") {
        return (
            <Redirect href="/(main)/checkout" />
        );
    }

    /**
     * Normal authentication.
     */
    return <Redirect href="/(main)" />;
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#FFFFFF",
    },
});