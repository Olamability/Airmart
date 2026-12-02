
import { ClerkProvider, useAuth } from "@clerk/expo";
import { tokenCache } from "@clerk/expo/token-cache";
import { Redirect, Slot, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import * as WebBrowser from "expo-web-browser";
import { useEffect } from "react";
import { Text, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { AppSessionProvider } from "@/context/AppSessionContext";

import "../../global.css";

WebBrowser.maybeCompleteAuthSession();

/**
 * Keep the native splash screen visible until the app is ready.
 */
void SplashScreen.preventAutoHideAsync();

/**
 * Configure the native splash fade transition.
 */
SplashScreen.setOptions({
  duration: 800,
  fade: true,
});

function getClerkPublishableKey(): string {
  return process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY || "";
}

const clerkPublishableKey = getClerkPublishableKey();

export default function RootLayout() {
  useEffect(() => {
    /**
     * Reveal the configuration error if Clerk is not configured.
     */
    if (!clerkPublishableKey) {
      SplashScreen.hideAsync();
    }
  }, []);

  if (!clerkPublishableKey) {
    return (
      <View className="flex-1 items-center justify-center bg-[#F28C28] px-6">
        <Text className="text-center text-base font-bold text-white">
          Configuration Error: Missing EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY.
        </Text>
      </View>
    );
  }

  return (
    <ClerkProvider
      publishableKey={clerkPublishableKey}
      tokenCache={tokenCache}
    >
      <AppSessionProvider>
        <SafeAreaProvider>
          <StatusBar style="dark" />
          <InitialLayout />
        </SafeAreaProvider>
      </AppSessionProvider>
    </ClerkProvider>
  );
}

function InitialLayout() {
  const { isLoaded, isSignedIn } = useAuth();
  const segments = useSegments();

  const firstSegment = segments[0];
  const isAuthRoute = firstSegment === "(auth)" || firstSegment === "onboarding";
  const shouldRedirectAuthenticatedUser = Boolean(isSignedIn) && isAuthRoute;

  // Hide as soon as Clerk is ready. Never depend on pathname.
  useEffect(() => {
    if (isLoaded) SplashScreen.hideAsync().catch(() => { });
  }, [isLoaded]);

  // Safety net: the user can never be stuck on the splash.
  useEffect(() => {
    const t = setTimeout(() => SplashScreen.hideAsync().catch(() => { }), 5000);
    return () => clearTimeout(t);
  }, []);

  if (!isLoaded) return <View className="flex-1 bg-[#F28C28]" />;

  if (shouldRedirectAuthenticatedUser) return <Redirect href="/(main)/home" />;

  return <Slot />;
}