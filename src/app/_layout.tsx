import { ClerkProvider, useAuth } from "@clerk/expo";
import { tokenCache } from "@clerk/expo/token-cache";
import * as NavigationBar from "expo-navigation-bar";
import { Redirect, Slot, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import * as WebBrowser from "expo-web-browser";
import { useEffect } from "react";
import {
  ActivityIndicator,
  Platform,
  StyleSheet,
  View,
} from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import "../../global.css";

import { AppSessionProvider } from "@/context/AppSessionContext";

WebBrowser.maybeCompleteAuthSession();

function getClerkPublishableKey(): string {
  const key =
    process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY;

  if (!key) {
    throw new Error(
      "Missing EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY. Add it to your .env file and restart Expo.",
    );
  }

  return key;
}

const clerkPublishableKey =
  getClerkPublishableKey();

export default function RootLayout() {
  useEffect(() => {
    if (Platform.OS === "android") {
      void NavigationBar.setPositionAsync("relative");
      void NavigationBar.setBackgroundColorAsync("#FFFFFF");
      void NavigationBar.setButtonStyleAsync("dark");
    }
  }, []);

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

  useEffect(() => {
    if (!isLoaded) {
      return;
    }

    // Clerk authentication state is ready.
    // Expo Router handles the current route below.
  }, [isLoaded]);

  if (!isLoaded) {
    return <LoadingScreen />;
  }

  const firstSegment = segments[0];

  const isAuthRoute =
    firstSegment === "(auth)" ||
    firstSegment === "onboarding";

  /*
   * Authenticated users should not remain inside
   * authentication or onboarding screens.
   */
  if (isSignedIn && isAuthRoute) {
    return <Redirect href="/(main)" />;
  }

  return <Slot />;
}

function LoadingScreen() {
  return (
    <View style={styles.loadingContainer}>
      <ActivityIndicator
        size="large"
        color="#063C28"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
  },
});