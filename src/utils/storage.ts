import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

const ONBOARDING_COMPLETED_KEY = "spaazr_onboarding_completed";

/**
 * Checks whether the user has already completed the onboarding flow.
 *
 * Web:
 *   Uses localStorage.
 *
 * Native:
 *   Uses Expo SecureStore.
 */
export async function hasCompletedOnboarding(): Promise<boolean> {
  try {
    if (Platform.OS === "web") {
      if (typeof window !== "undefined" && window.localStorage) {
        return (
          window.localStorage.getItem(ONBOARDING_COMPLETED_KEY) === "true"
        );
      }

      return false;
    }

    /**
     * SecureStore should normally resolve quickly, but we don't want the
     * launch gate to remain stuck forever if the native storage layer fails
     * to respond.
     */
    const timeoutPromise = new Promise<null>((resolve) => {
      setTimeout(() => resolve(null), 1500);
    });

    const result = await Promise.race([
      SecureStore.getItemAsync(ONBOARDING_COMPLETED_KEY),
      timeoutPromise,
    ]);

    return result === "true";
  } catch (error) {
    console.warn(
      "[Storage] Failed to read onboarding state:",
      error
    );

    return false;
  }
}

/**
 * Marks onboarding as completed or resets the onboarding state.
 *
 * Passing true:
 *   User has completed onboarding.
 *
 * Passing false:
 *   User should see onboarding again on the next launch.
 */
export async function setOnboardingCompleted(
  completed: boolean = true
): Promise<void> {
  try {
    const value = completed ? "true" : "false";

    if (Platform.OS === "web") {
      if (typeof window !== "undefined" && window.localStorage) {
        window.localStorage.setItem(
          ONBOARDING_COMPLETED_KEY,
          value
        );
      }

      return;
    }

    await SecureStore.setItemAsync(
      ONBOARDING_COMPLETED_KEY,
      value
    );
  } catch (error) {
    console.warn(
      "[Storage] Failed to save onboarding state:",
      error
    );
  }
}