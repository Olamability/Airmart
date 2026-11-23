import { useAuth } from "@clerk/expo";
import { Redirect } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { hasCompletedOnboarding } from "@/utils/storage";

/**
 * Root launch gate.
 *
 * Responsible for deciding where the user should go when the application
 * starts at the root route.
 *
 * Launch flow:
 *
 * 1. Wait for Clerk to restore the authentication session.
 * 2. If authenticated, go directly to the main application.
 * 3. If not authenticated, restore onboarding state.
 * 4. Returning guest -> main application.
 * 5. First-time guest -> onboarding.
 */
export default function LaunchGate() {
  const { isLoaded, isSignedIn } = useAuth();

  const [onboardingCompleted, setOnboardingCompletedState] = useState<
    boolean | null
  >(null);

  /**
   * Restore the onboarding state once Clerk has finished restoring
   * the authentication session.
   *
   * We do not need to read onboarding state for an authenticated user
   * because an authenticated user should always be allowed into the
   * main application.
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

    restoreOnboardingState();

    return () => {
      isMounted = false;
    };
  }, [isLoaded, isSignedIn]);

  /**
   * Clerk is still restoring the session.
   */
  if (!isLoaded) {
    return <LaunchLoadingScreen />;
  }

  /**
   * Authenticated users do not need to wait for onboarding storage.
   */
  if (isSignedIn) {
    return <Redirect href="/(main)" />;
  }

  /**
   * We have not finished restoring the guest's onboarding state yet.
   */
  if (onboardingCompleted === null) {
    return <LaunchLoadingScreen />;
  }

  /**
   * Returning guest.
   *
   * The user has already gone through onboarding before, so they should
   * not be forced through onboarding again.
   */
  if (onboardingCompleted) {
    return <Redirect href="/(main)" />;
  }

  /**
   * First-time user.
   */
  return <Redirect href="/onboarding" />;
}

/**
 * Loading screen used while Clerk authentication and/or local onboarding
 * state are being restored.
 */
function LaunchLoadingScreen() {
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