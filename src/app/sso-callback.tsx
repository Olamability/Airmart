import { useAuth } from "@clerk/expo";
import { useRouter } from "expo-router";
import { useEffect, useRef } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { useAuthIntentStore } from "@/store/authIntentStore";

/**
 * OAuth redirect landing screen (spaazr://sso-callback).
 *
 * The sign-in screen owns post-auth navigation and consumes the auth intent.
 * This screen is only a fallback: if sign-in has not navigated away shortly
 * after the session becomes active, it routes the user itself.
 * When sign-in navigates first, this screen unmounts and the timers below
 * are cancelled, so the intent is consumed exactly once.
 */
export default function SSOCallbackScreen() {
    const { isLoaded, isSignedIn } = useAuth();
    const router = useRouter();
    const hasNavigated = useRef(false);

    useEffect(() => {
        if (!isLoaded || hasNavigated.current) return;

        // Session active: give sign-in a moment to navigate, then take over.
        if (isSignedIn) {
            const timeout = setTimeout(() => {
                if (hasNavigated.current) return;
                hasNavigated.current = true;

                const intent = useAuthIntentStore.getState().consumeIntent();
                router.replace(intent === "checkout" ? "/(main)/checkout" : "/(main)/home");
            }, 1500);

            return () => clearTimeout(timeout);
        }

        // No session yet: wait for the sign-in flow to finish, then fall back.
        // The intent is NOT consumed here, so a checkout context survives a retry.
        const timeout = setTimeout(() => {
            if (hasNavigated.current) return;
            hasNavigated.current = true;
            router.replace("/(auth)/sign-in");
        }, 8000);

        return () => clearTimeout(timeout);
    }, [isLoaded, isSignedIn, router]);

    return (
        <View style={styles.container}>
            <ActivityIndicator size="large" color="#063C28" />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#FFFFFF",
    },
});