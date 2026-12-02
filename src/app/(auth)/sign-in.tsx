import { useSSO } from "@clerk/expo";
import { useSignIn } from "@clerk/expo/legacy";
import { Ionicons } from "@expo/vector-icons";
import * as AuthSession from "expo-auth-session";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import {
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import Logo from "@/components/ui/Logo";
import { useWarmUpBrowser } from "@/hooks/use-warm-up-browser";
import { useAuthIntentStore } from "@/store/authIntentStore";
import { setOnboardingCompleted } from "@/utils/storage";

type AuthMethod = "password" | "emailCode";

type VerificationMode =
    | "emailCode"
    | "secondFactorEmail"
    | null;

function getAuthErrorMessage(
    error: unknown,
    fallback: string,
): string {
    if (
        typeof error === "object" &&
        error !== null &&
        "errors" in error
    ) {
        const errors = (
            error as {
                errors?: Array<{
                    message?: string;
                    longMessage?: string;
                }>;
            }
        ).errors;

        const firstError = errors?.[0];

        if (firstError?.longMessage) {
            return firstError.longMessage;
        }

        if (firstError?.message) {
            return firstError.message;
        }
    }

    if (error instanceof Error && error.message) {
        return error.message;
    }

    return fallback;
}

export default function SignInScreen() {
    useWarmUpBrowser();
    const insets = useSafeAreaInsets();
    const router = useRouter();

    const {
        signIn,
        setActive,
        isLoaded,
    } = useSignIn();

    const { startSSOFlow } = useSSO();

    const [emailAddress, setEmailAddress] = useState("");
    const [password, setPassword] = useState("");
    const [verificationCode, setVerificationCode] = useState("");

    const [emailError, setEmailError] = useState("");
    const [passwordError, setPasswordError] = useState("");

    const [authMethod, setAuthMethod] =
        useState<AuthMethod>("password");

    const [loading, setLoading] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");
    const [passwordVisible, setPasswordVisible] = useState(false);

    const [verificationRequired, setVerificationRequired] =
        useState(false);

    const [verificationMode, setVerificationMode] =
        useState<VerificationMode>(null);

    const navigateAfterAuthentication = () => {
        const intent = useAuthIntentStore
            .getState()
            .consumeIntent();

        if (intent === "checkout") {
            router.replace("/(main)/checkout");
            return;
        }

        router.replace("/(main)/home");
    };

    const finishSignIn = async (
        sessionId: string | null | undefined,
        activateSession:
            | NonNullable<typeof setActive>
            | undefined,
    ) => {
        if (!sessionId) {
            setErrorMessage(
                "Sign-in was not completed. Please try again.",
            );
            return false;
        }

        if (!activateSession) {
            setErrorMessage(
                "Authentication is not ready yet. Please try again.",
            );
            return false;
        }

        try {
            await activateSession({ session: sessionId });
            await setOnboardingCompleted(true);
            navigateAfterAuthentication();
            return true;
        } catch (error: unknown) {
            setErrorMessage(
                getAuthErrorMessage(
                    error,
                    "Your account was verified, but we could not complete the sign-in. Please try again.",
                ),
            );
            return false;
        }
    };

    const handlePasswordSignIn = async () => {
        if (!isLoaded || !signIn) return;

        let hasError = false;

        if (!emailAddress.trim()) {
            setEmailError("Enter your email address");
            hasError = true;
        }

        if (!password) {
            setPasswordError("Enter your password");
            hasError = true;
        }

        if (hasError) return;

        setLoading(true);
        setErrorMessage("");

        try {
            const result = await signIn.create({
                identifier: emailAddress.trim(),
                password,
            });

            if (result.status === "complete") {
                await finishSignIn(
                    result.createdSessionId,
                    setActive,
                );
                return;
            }

            if (result.status === "needs_first_factor") {
                setErrorMessage(
                    "Additional verification is required to complete your sign-in.",
                );
                return;
            }

            if (result.status === "needs_second_factor") {
                try {
                    await signIn.prepareSecondFactor({
                        strategy: "email_code",
                    });

                    setVerificationRequired(true);
                    setVerificationMode("secondFactorEmail");
                } catch (error: unknown) {
                    setErrorMessage(
                        getAuthErrorMessage(
                            error,
                            "We could not send the verification code. Please try again.",
                        ),
                    );
                }
                return;
            }

            setErrorMessage(
                "Your sign-in requires additional verification. Please follow the verification steps.",
            );
        } catch (error: unknown) {
            setErrorMessage(
                getAuthErrorMessage(
                    error,
                    "Unable to sign in. Please check your email and password.",
                ),
            );
        } finally {
            setLoading(false);
        }
    };

    const handleSendEmailCode = async () => {
        if (!isLoaded || !signIn) return;

        if (!emailAddress.trim()) {
            setEmailError("Enter your email address");
            return;
        }

        setLoading(true);
        setErrorMessage("");

        try {
            const result = await signIn.create({
                identifier: emailAddress.trim(),
            });

            const emailCodeFactor =
                result.supportedFirstFactors?.find(
                    (factor) =>
                        factor.strategy === "email_code" &&
                        "emailAddressId" in factor,
                );

            if (
                !emailCodeFactor ||
                !("emailAddressId" in emailCodeFactor)
            ) {
                setErrorMessage(
                    "Email verification is not available for this account. Please try another sign-in method.",
                );
                return;
            }

            await signIn.prepareFirstFactor({
                strategy: "email_code",
                emailAddressId: emailCodeFactor.emailAddressId,
            });

            setVerificationRequired(true);
            setVerificationMode("emailCode");
        } catch (error: unknown) {
            setErrorMessage(
                getAuthErrorMessage(
                    error,
                    "We could not send the verification code. Please try again.",
                ),
            );
        } finally {
            setLoading(false);
        }
    };

    const handleVerifyEmailCode = async () => {
        if (!isLoaded || !signIn) return;

        if (!verificationCode.trim()) {
            setErrorMessage("Please enter the verification code.");
            return;
        }

        setLoading(true);
        setErrorMessage("");

        try {
            let result;

            if (verificationMode === "secondFactorEmail") {
                result = await signIn.attemptSecondFactor({
                    strategy: "email_code",
                    code: verificationCode.trim(),
                });
            } else {
                result = await signIn.attemptFirstFactor({
                    strategy: "email_code",
                    code: verificationCode.trim(),
                });
            }

            if (result.status === "complete") {
                await finishSignIn(
                    result.createdSessionId,
                    setActive,
                );
                return;
            }

            if (result.status === "needs_second_factor") {
                setVerificationMode("secondFactorEmail");
                setErrorMessage(
                    "A second verification step is required.",
                );
                return;
            }

            setErrorMessage(
                "The verification is not complete yet. Please continue with the required steps.",
            );
        } catch (error: unknown) {
            setErrorMessage(
                getAuthErrorMessage(
                    error,
                    "The verification code is invalid or has expired.",
                ),
            );
        } finally {
            setLoading(false);
        }
    };

    const handleResendCode = async () => {
        if (!isLoaded || !signIn) return;

        setLoading(true);
        setErrorMessage("");

        try {
            if (verificationMode === "secondFactorEmail") {
                await signIn.prepareSecondFactor({
                    strategy: "email_code",
                });
            } else {
                const emailCodeFactor =
                    signIn.supportedFirstFactors?.find(
                        (factor) =>
                            factor.strategy === "email_code" &&
                            "emailAddressId" in factor,
                    );

                if (
                    !emailCodeFactor ||
                    !("emailAddressId" in emailCodeFactor)
                ) {
                    setErrorMessage(
                        "We could not determine the email address for verification.",
                    );
                    return;
                }

                await signIn.prepareFirstFactor({
                    strategy: "email_code",
                    emailAddressId: emailCodeFactor.emailAddressId,
                });
            }

            Alert.alert(
                "Code sent",
                "A new verification code has been sent to your email.",
            );
        } catch (error: unknown) {
            setErrorMessage(
                getAuthErrorMessage(
                    error,
                    "We could not resend the verification code.",
                ),
            );
        } finally {
            setLoading(false);
        }
    };

    const handleOAuth = async (
        strategy: "oauth_google" | "oauth_facebook",
    ) => {
        if (!isLoaded) return;

        setLoading(true);
        setErrorMessage("");

        try {
            const redirectUrl = AuthSession.makeRedirectUri({
                scheme: "spaazr",
                path: "sso-callback",
            });

            const {
                createdSessionId,
                setActive: setSSOActive,
            } = await startSSOFlow({
                strategy,
                redirectUrl,
            });

            if (createdSessionId) {
                await finishSignIn(
                    createdSessionId,
                    setSSOActive || setActive,
                );
            }
        } catch (error: unknown) {
            const message = getAuthErrorMessage(
                error,
                "Unable to continue with social sign-in.",
            );

            if (message.toLowerCase().includes("cancel")) {
                return;
            }

            setErrorMessage(message);
        } finally {
            setLoading(false);
        }
    };

    const handleContinueAsGuest = async () => {
        if (loading) return;

        setLoading(true);
        setErrorMessage("");

        try {
            useAuthIntentStore.getState().clearIntent();
            await setOnboardingCompleted(true);
            router.replace("/(main)/home");
        } catch (error: unknown) {
            setErrorMessage(
                getAuthErrorMessage(
                    error,
                    "Unable to continue as a guest. Please try again.",
                ),
            );
        } finally {
            setLoading(false);
        }
    };

    /**
     * Back navigation:
     * 1. Return from verification to the sign-in form first.
     * 2. Otherwise, return to the previous screen when history exists.
     * 3. If Sign In was opened directly, return to onboarding.
     */
    const handleBack = () => {
        if (loading) return;

        if (verificationRequired) {
            setVerificationRequired(false);
            setVerificationMode(null);
            setVerificationCode("");
            setErrorMessage("");
            return;
        }

        if (router.canGoBack()) {
            router.back();
            return;
        }

        router.replace("/onboarding");
    };

    return (
        <KeyboardAvoidingView
            className="flex-1 bg-[#F7F9F6]"
            behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
            <StatusBar style="dark" />

            <ScrollView
                className="flex-1"
                contentContainerClassName="flex-grow"
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
            >
                <View
                    className="flex-1 px-6 pb-10"
                    style={{
                        paddingTop: Math.max(insets.top, 16) + 8,
                    }}
                >
                    {/* Top navigation */}
                    <View className="mb-8 flex-row items-center justify-between">
                        <TouchableOpacity
                            onPress={handleBack}
                            disabled={loading}
                            className="h-10 w-10 items-center justify-center rounded-full border border-[#E5EBE5] bg-white shadow-sm"
                            accessibilityRole="button"
                            accessibilityLabel="Go back"
                        >
                            <Text className="text-xl font-semibold text-[#063C28]">
                                ‹
                            </Text>
                        </TouchableOpacity>

                        <View className="flex-row items-center">
                            <Logo />
                        </View>

                        {!verificationRequired ? (
                            <TouchableOpacity
                                onPress={handleContinueAsGuest}
                                disabled={loading}
                                className="flex-row items-center rounded-full border border-[#C9D8C9] bg-[#EDF5EC] px-3.5 py-1.5"
                                accessibilityRole="button"
                                accessibilityLabel="Continue as guest"
                            >
                                <Text className="text-xs font-bold text-[#063C28]">
                                    Continue as Guest
                                </Text>
                            </TouchableOpacity>
                        ) : (
                            <View className="h-10 w-10" />
                        )}
                    </View>

                    {/* Brand introduction */}
                    <View className="mb-7">
                        <Text className="mb-3 text-[32px] font-extrabold leading-[39px] text-[#14251B]">
                            {verificationRequired
                                ? "Verify your email"
                                : "Welcome back."}
                        </Text>

                        <Text className="text-base leading-6 text-[#718078]">
                            {verificationRequired
                                ? "Enter the verification code sent to your email to securely access your account."
                                : "Everything you need, all in one place. Sign in to continue your Spaazr experience."}
                        </Text>
                    </View>

                    {/* Decorative brand accent */}
                    <View className="mb-7 h-1.5 w-16 overflow-hidden rounded-full bg-[#E8EEE8]">
                        <View className="h-full w-10 rounded-full bg-[#F28C28]" />
                    </View>

                    {/* Authentication form */}
                    <View className="rounded-[28px] border border-[#E9EEE8] bg-white p-5 shadow-sm">
                        {errorMessage ? (
                            <View className="mb-5 rounded-2xl border border-[#F5D6D2] bg-[#FFF4F2] p-3.5">
                                <Text className="text-sm font-medium leading-5 text-[#B42318]">
                                    {errorMessage}
                                </Text>
                            </View>
                        ) : null}

                        {verificationRequired ? (
                            <>
                                <Text className="mb-2 text-sm font-bold text-[#26372D]">
                                    Verification code
                                </Text>

                                <TextInput
                                    className="mb-5 h-14 rounded-2xl border border-[#DCE5DC] bg-[#F8FAF7] px-4 text-base font-semibold tracking-[4px] text-[#14251B]"
                                    value={verificationCode}
                                    onChangeText={setVerificationCode}
                                    placeholder="Enter your code"
                                    placeholderTextColor="#9AA79D"
                                    keyboardType="number-pad"
                                    autoCapitalize="none"
                                    editable={!loading}
                                />

                                <TouchableOpacity
                                    className={`h-14 items-center justify-center rounded-2xl bg-[#063C28] ${loading ? "opacity-60" : ""}`}
                                    onPress={handleVerifyEmailCode}
                                    disabled={loading}
                                    activeOpacity={0.85}
                                >
                                    {loading ? (
                                        <ActivityIndicator color="#FFFFFF" />
                                    ) : (
                                        <Text className="text-base font-bold text-white">
                                            Verify and continue
                                        </Text>
                                    )}
                                </TouchableOpacity>

                                <TouchableOpacity
                                    onPress={handleResendCode}
                                    disabled={loading}
                                    className="mt-5 items-center py-2"
                                >
                                    <Text className="text-sm font-bold text-[#063C28]">
                                        Didn't receive a code? Resend
                                    </Text>
                                </TouchableOpacity>
                            </>
                        ) : (
                            <>
                                {/* Authentication method */}
                                <View className="mb-6 flex-row rounded-2xl bg-[#F1F5F0] p-1">
                                    <TouchableOpacity
                                        className={`flex-1 items-center justify-center rounded-xl py-3 ${authMethod === "password" ? "bg-white shadow-sm" : ""}`}
                                        onPress={() => {
                                            setAuthMethod("password");
                                            setErrorMessage("");
                                            setEmailError("");
                                            setPasswordError("");
                                        }}
                                        disabled={loading}
                                    >
                                        <Text
                                            className={`text-sm font-bold ${authMethod === "password" ? "text-[#063C28]" : "text-[#829087]"}`}
                                        >
                                            Password
                                        </Text>
                                    </TouchableOpacity>

                                    <TouchableOpacity
                                        className={`flex-1 items-center justify-center rounded-xl py-3 ${authMethod === "emailCode" ? "bg-white shadow-sm" : ""}`}
                                        onPress={() => {
                                            setAuthMethod("emailCode");
                                            setErrorMessage("");
                                            setEmailError("");
                                            setPasswordError("");
                                        }}
                                        disabled={loading}
                                    >
                                        <Text
                                            className={`text-sm font-bold ${authMethod === "emailCode" ? "text-[#063C28]" : "text-[#829087]"}`}
                                        >
                                            Email code
                                        </Text>
                                    </TouchableOpacity>
                                </View>

                                {/* Email */}
                                <Text className="mb-2 text-sm font-bold text-[#26372D]">
                                    Email address
                                </Text>

                                <TextInput
                                    className={`h-14 rounded-2xl border bg-[#F8FAF7] px-4 text-base text-[#14251B] ${emailError
                                        ? "border-[#DC2626] mb-1.5"
                                        : "border-[#DCE5DC] mb-5"
                                        }`}
                                    value={emailAddress}
                                    onChangeText={(text) => {
                                        setEmailAddress(text);
                                        if (emailError) setEmailError("");
                                    }}
                                    placeholder="you@example.com"
                                    placeholderTextColor="#9AA79D"
                                    keyboardType="email-address"
                                    autoCapitalize="none"
                                    autoCorrect={false}
                                    editable={!loading}
                                />
                                {emailError ? (
                                    <Text className="-mt-0.5 mb-4 px-1 text-xs font-semibold text-[#DC2626]">
                                        {emailError}
                                    </Text>
                                ) : null}

                                {authMethod === "password" ? (
                                    <>
                                        <Text className="mb-2 text-sm font-bold text-[#26372D]">
                                            Password
                                        </Text>

                                        <View
                                            className={`h-14 flex-row items-center rounded-2xl border bg-[#F8FAF7] px-4 ${passwordError
                                                ? "border-[#DC2626] mb-1.5"
                                                : "border-[#DCE5DC] mb-6"
                                                }`}
                                        >
                                            <TextInput
                                                className="flex-1 py-0 text-base text-[#14251B]"
                                                value={password}
                                                onChangeText={(text) => {
                                                    setPassword(text);
                                                    if (passwordError) setPasswordError("");
                                                }}
                                                placeholder="Enter your password"
                                                placeholderTextColor="#9AA79D"
                                                secureTextEntry={!passwordVisible}
                                                autoCapitalize="none"
                                                editable={!loading}
                                            />

                                            <TouchableOpacity
                                                onPress={() =>
                                                    setPasswordVisible(!passwordVisible)
                                                }
                                                disabled={loading}
                                                className="ml-3 py-2"
                                            >
                                                <Text className="text-xs font-bold text-[#3B9C3C]">
                                                    {passwordVisible ? "HIDE" : "SHOW"}
                                                </Text>
                                            </TouchableOpacity>
                                        </View>
                                        {passwordError ? (
                                            <Text className="-mt-1 mb-5 px-1 text-xs font-semibold text-[#DC2626]">
                                                {passwordError}
                                            </Text>
                                        ) : null}

                                        <TouchableOpacity
                                            className={`h-14 flex-row items-center justify-center rounded-2xl bg-[#063C28] ${loading ? "opacity-60" : ""}`}
                                            onPress={handlePasswordSignIn}
                                            disabled={loading}
                                            activeOpacity={0.85}
                                        >
                                            {loading ? (
                                                <ActivityIndicator color="#FFFFFF" />
                                            ) : (
                                                <Text className="text-base font-bold text-white">
                                                    Sign in
                                                </Text>
                                            )}
                                        </TouchableOpacity>
                                    </>
                                ) : (
                                    <TouchableOpacity
                                        className={`h-14 flex-row items-center justify-center rounded-2xl bg-[#063C28] ${loading ? "opacity-60" : ""}`}
                                        onPress={handleSendEmailCode}
                                        disabled={loading}
                                        activeOpacity={0.85}
                                    >
                                        {loading ? (
                                            <ActivityIndicator color="#FFFFFF" />
                                        ) : (
                                            <Text className="text-base font-bold text-white">
                                                Send verification code
                                            </Text>
                                        )}
                                    </TouchableOpacity>
                                )}

                                {/* Divider */}
                                <View className="my-6 flex-row items-center">
                                    <View className="h-px flex-1 bg-[#E8EDE8]" />
                                    <Text className="mx-4 text-xs font-bold tracking-widest text-[#9AA79D]">
                                        OR CONTINUE WITH
                                    </Text>
                                    <View className="h-px flex-1 bg-[#E8EDE8]" />
                                </View>

                                {/* Social login */}
                                <TouchableOpacity
                                    className="mb-3 h-14 flex-row items-center justify-center rounded-2xl border border-[#E1E8E0] bg-white"
                                    onPress={() => handleOAuth("oauth_google")}
                                    disabled={loading}
                                    activeOpacity={0.8}
                                >
                                    <Ionicons
                                        name="logo-google"
                                        size={22}
                                        color="#4285F4"
                                        style={{ marginRight: 12 }}
                                    />
                                    <Text className="text-sm font-bold text-[#26372D]">
                                        Continue with Google
                                    </Text>
                                </TouchableOpacity>

                                <TouchableOpacity
                                    className="h-14 flex-row items-center justify-center rounded-2xl border border-[#E1E8E0] bg-white"
                                    onPress={() => handleOAuth("oauth_facebook")}
                                    disabled={loading}
                                    activeOpacity={0.8}
                                >
                                    <Ionicons
                                        name="logo-facebook"
                                        size={22}
                                        color="#1877F2"
                                        style={{ marginRight: 12 }}
                                    />
                                    <Text className="text-sm font-bold text-[#26372D]">
                                        Continue with Facebook
                                    </Text>
                                </TouchableOpacity>

                                {/* Sign up */}
                                <View className="mt-7 flex-row items-center justify-center">
                                    <Text className="text-sm text-[#718078]">
                                        Don't have an account?{" "}
                                    </Text>

                                    <TouchableOpacity
                                        onPress={() =>
                                            router.push("/(auth)/sign-up")
                                        }
                                        disabled={loading}
                                    >
                                        <Text className="text-sm font-extrabold text-[#063C28]">
                                            Sign up
                                        </Text>
                                    </TouchableOpacity>
                                </View>
                            </>
                        )}
                    </View>

                    {/* Footer */}
                    <View className="mt-auto items-center pt-9">
                        <Text className="text-xs text-[#96A199]">
                            Your everyday needs, made simpler.
                        </Text>
                        <Text className="mt-2 text-[10px] font-semibold tracking-widest text-[#A7B1A8]">
                            SPAAZR • SECURE ACCOUNT ACCESS
                        </Text>
                    </View>
                </View>
            </ScrollView>
        </KeyboardAvoidingView>
    );
}
