import { useAuth, useUser } from "@clerk/expo";
import {
    createContext,
    ReactNode,
    useContext,
    useMemo,
} from "react";

/**
 * Application-level session states.
 *
 * "loading":
 *   Clerk has not finished restoring the authentication session.
 *
 * "guest":
 *   Clerk has finished loading and there is no authenticated session.
 *
 * "authenticated":
 *   Clerk has finished loading and the user has an active session.
 */
export type AppSessionStatus =
    | "loading"
    | "guest"
    | "authenticated";

/**
 * Central application session model.
 *
 * This intentionally sits above individual screens so that the rest of
 * the application does not need to repeatedly interpret Clerk state.
 */
export interface AppSession {
    status: AppSessionStatus;

    /**
     * True while Clerk is restoring the authentication session.
     */
    isLoading: boolean;

    /**
     * True when the current application session belongs to an
     * authenticated Clerk user.
     */
    isAuthenticated: boolean;

    /**
     * True when the application is operating as a guest.
     *
     * A guest is simply a user who has completed Clerk initialization
     * but does not currently have an authenticated session.
     */
    isGuest: boolean;

    /**
     * Clerk user ID for authenticated users.
     *
     * This is undefined for guests.
     */
    userId: string | null;

    /**
     * Clerk user object for authenticated users.
     *
     * This is undefined/null for guests.
     */
    user: ReturnType<typeof useUser>["user"];
}

const AppSessionContext = createContext<AppSession | undefined>(
    undefined,
);

/**
 * Provides the single application-level session model.
 *
 * Clerk remains the authentication source of truth.
 *
 * This provider does NOT:
 * - store authentication state separately
 * - create a fake guest account
 * - persist a guest flag
 * - decide onboarding completion
 * - perform navigation
 *
 * Its only responsibility is to translate Clerk's authentication state
 * into a simple application session model.
 */
export function AppSessionProvider({
    children,
}: {
    children: ReactNode;
}) {
    const { isLoaded, isSignedIn } = useAuth();
    const { user } = useUser();

    const session = useMemo<AppSession>(() => {
        /**
         * Clerk has not finished restoring the session.
         */
        if (!isLoaded) {
            return {
                status: "loading",
                isLoading: true,
                isAuthenticated: false,
                isGuest: false,
                userId: null,
                user: null,
            };
        }

        /**
         * Clerk is loaded and there is an authenticated user.
         */
        if (isSignedIn && user) {
            return {
                status: "authenticated",
                isLoading: false,
                isAuthenticated: true,
                isGuest: false,
                userId: user.id,
                user,
            };
        }

        /**
         * Clerk is loaded but no authenticated session exists.
         *
         * This is our explicit guest state.
         */
        return {
            status: "guest",
            isLoading: false,
            isAuthenticated: false,
            isGuest: true,
            userId: null,
            user: null,
        };
    }, [isLoaded, isSignedIn, user]);

    return (
        <AppSessionContext.Provider value={session}>
            {children}
        </AppSessionContext.Provider>
    );
}

/**
 * Access the current Spaazr application session.
 *
 * Components should use this hook instead of repeatedly implementing
 * their own guest/authenticated checks where application-level session
 * behavior is required.
 */
export function useAppSession(): AppSession {
    const context = useContext(AppSessionContext);

    if (!context) {
        throw new Error(
            "useAppSession must be used inside an AppSessionProvider.",
        );
    }

    return context;
}