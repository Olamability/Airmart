
import { useAuth } from "@clerk/expo";
import { Redirect } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  View,
} from "react-native";

import { hasCompletedOnboarding } from "@/utils/storage";

/**
 * Root launch gate.
 *
 * Determines where the user should go when the application starts.
 *
 * Launch flow:
 * 1. Wait for Clerk to restore the authentication session.
 * 2. Authenticated user -> main application.
 * 3. Restore onboarding state for guests.
 * 4. Returning guest -> main application.
 * 5. First-time guest -> onboarding.
 *
 * The native splash is controlled by the root layout.
 */
export default function LaunchGate() {
  const { isLoaded, isSignedIn } = useAuth();

  const [onboardingCompleted, setOnboardingCompletedState] =
    useState<boolean | null>(null);

  /**
   * Restore onboarding state after Clerk has initialized.
   */
  useEffect(() => {
    if (!isLoaded) {
      return;
    }

    if (isSignedIn) {
      setOnboardingCompletedState(true);
      return;
    }

    let isMounted = true;

    const restoreOnboardingState = async () => {
      const completed = await hasCompletedOnboarding();

      if (isMounted) {
        setOnboardingCompletedState(completed);
      }
    };

    void restoreOnboardingState();

    return () => {
      isMounted = false;
    };
  }, [isLoaded, isSignedIn]);

  /**
   * Clerk is still restoring the authentication session.
   *
   * The native splash remains visible above this fallback.
   */
  if (!isLoaded) {
    return <LaunchLoadingScreen />;
  }

  /**
   * Authenticated users can enter the main application immediately.
   */
  if (isSignedIn) {
    return <Redirect href="/(main)/home" />;
  }

  /**
   * Wait until the guest's onboarding state has been restored.
   */
  if (onboardingCompleted === null) {
    return <LaunchLoadingScreen />;
  }

  /**
   * Returning guest.
   */
  if (onboardingCompleted) {
    return <Redirect href="/(main)/home" />;
  }

  /**
   * First-time guest.
   */
  return <Redirect href="/onboarding" />;
}

/**
 * Fallback loading screen.
 *
 * Normally covered by the native splash during startup.
 */
function LaunchLoadingScreen() {
  return (
    <View className="flex-1 items-center justify-center bg-[#F28C28]">
      <ActivityIndicator
        size="large"
        color="#FFFFFF"
      />
    </View>
  );
}
