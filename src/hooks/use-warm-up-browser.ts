
import * as WebBrowser from "expo-web-browser";
import { useEffect } from "react";
import { Platform } from "react-native";

/**
 * Preloads Android Chrome Custom Tabs for OAuth.
 * Releases the browser connection when the component unmounts.
 */
export function useWarmUpBrowser() {
    useEffect(() => {
        if (Platform.OS !== "android") return;

        void WebBrowser.warmUpAsync().catch((error) => {
            console.warn("[OAuth] Browser warm-up failed:", error);
        });

        return () => {
            void WebBrowser.coolDownAsync().catch((error) => {
                console.warn("[OAuth] Browser cooldown failed:", error);
            });
        };
    }, []);
}
