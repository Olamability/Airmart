
import { useSSO } from "@clerk/expo";
import { useSignUp } from "@clerk/expo/legacy";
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
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import Logo from "@/components/ui/Logo";
import { useWarmUpBrowser } from "@/hooks/use-warm-up-browser";
import { useAuthIntentStore } from "@/store/authIntentStore";
import { setOnboardingCompleted } from "@/utils/storage";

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

export default function SignUpScreen() {
    useWarmUpBrowser();
    const insets = useSafeAreaInsets();
    const router = useRouter();

    const {
        signUp,
        setActive,
        isLoaded,
    } = useSignUp();

    const { startSSOFlow } = useSSO();

    const [emailAddress, setEmailAddress] = useState("");
    const [password, setPassword] = useState("");
    const [verificationCode, setVerificationCode] = useState("");

    const [loading, setLoading] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");

    const [passwordVisible, setPasswordVisible] = useState(false);
    const [verificationRequired, setVerificationRequired] = useState(false);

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

    const finishSignUp = async (
        sessionId: string | null | undefined,
        activateSession:
            | NonNullable<typeof setActive>
            | undefined,
    ) => {
        if (!sessionId) {
            setErrorMessage(
                "Account creation was not completed. Please try again.",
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
                    "Your account was created, but we could not complete the sign-in. Please try again.",
                ),
            );

            return false;
        }
    };

    const handleSignUp = async () => {
        if (!isLoaded || !signUp) return;

        if (!emailAddress.trim()) {
            setErrorMessage("Please enter your email address.");
            return;
        }

        if (!password) {
            setErrorMessage("Please enter a password.");
            return;
        }

        if (password.length < 8) {
            setErrorMessage(
                "Your password must contain at least 8 characters.",
            );
            return;
        }

        setLoading(true);
        setErrorMessage("");

        try {
            await signUp.create({
                emailAddress: emailAddress.trim(),
                password,
            });

            await signUp.prepareEmailAddressVerification({
                strategy: "email_code",
            });

            setVerificationRequired(true);
        } catch (error: unknown) {
            setErrorMessage(
                getAuthErrorMessage(
                    error,
                    "Unable to create your account. Please check your details and try again.",
                ),
            );
        } finally {
            setLoading(false);
        }
    };

    const handleVerifyEmail = async () => {
        if (!isLoaded || !signUp) return;

        if (!verificationCode.trim()) {
            setErrorMessage("Please enter the verification code.");
            return;
        }

        setLoading(true);
        setErrorMessage("");

        try {
            const result =
                await signUp.attemptEmailAddressVerification({
                    code: verificationCode.trim(),
                });

            if (result.status === "complete") {
                await finishSignUp(
                    result.createdSessionId,
                    setActive,
                );
                return;
            }

            setErrorMessage(
                "Your email verification is not complete yet. Please continue with the required steps.",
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

    const handleResendVerification = async () => {
        if (!isLoaded || !signUp) return;

        setLoading(true);
        setErrorMessage("");

        try {
            await signUp.prepareEmailAddressVerification({
                strategy: "email_code",
            });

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
                await finishSignUp(
                    createdSessionId,
                    setSSOActive || setActive,
                );
            }
        } catch (error: unknown) {
            const message = getAuthErrorMessage(
                error,
                "Unable to continue with social sign-up.",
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
                    "Please try again.",
                ),
            );
        } finally {
            setLoading(false);
        }
    };

    const handleBack = () => {
        if (loading) return;

        if (verificationRequired) {
            setVerificationRequired(false);
            setVerificationCode("");
            setErrorMessage("");
            return;
        }

        router.back();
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
                    style={{ paddingTop: Math.max(insets.top, 16) + 8 }}
                >

                    {/* Top navigation */}
                    <View className="mb-8 flex-row items-center justify-between">
                        <TouchableOpacity
                            onPress={handleBack}
                            disabled={loading}
                            className="h-10 w-10 items-center justify-center rounded-full border border-[#E5EBE5] bg-white"
                            activeOpacity={0.8}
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
                                activeOpacity={0.8}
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
                                : "Create your account."}
                        </Text>

                        <Text className="text-base leading-6 text-[#718078]">
                            {verificationRequired
                                ? "Enter the verification code sent to your email to complete your Spaazr registration."
                                : "Everything you need, all in one place. Create your account and enjoy the Spaazr experience."}
                        </Text>
                    </View>

                    {/* Decorative brand accent */}
                    <View className="mb-7 h-1.5 w-16 overflow-hidden rounded-full bg-[#E8EEE8]">
                        <View className="h-full w-10 rounded-full bg-[#F28C28]" />
                    </View>

                    {/* Authentication form */}
                    <View className="rounded-[28px] border border-[#E9EEE8] bg-white p-5 shadow-sm">

                        {/* Error message */}
                        {errorMessage ? (
                            <View className="mb-5 rounded-2xl border border-[#F5D6D2] bg-[#FFF4F2] p-4">
                                <View className="mb-1 flex-row items-center">
                                    <Text className="mr-2 text-base font-bold text-[#B42318]">
                                        !
                                    </Text>

                                    <Text className="text-sm font-bold text-[#B42318]">
                                        Sign-up issue
                                    </Text>
                                </View>

                                <Text className="text-sm leading-5 text-[#9C3932]">
                                    {errorMessage}
                                </Text>
                            </View>
                        ) : null}

                        {verificationRequired ? (
                            <>
                                {/* Verification */}
                                <View className="mb-6 items-center rounded-2xl bg-[#F1F5F0] px-5 py-6">
                                    <View className="mb-4 h-14 w-14 items-center justify-center rounded-full bg-[#E1EFE5]">
                                        <Text className="text-2xl">✉</Text>
                                    </View>

                                    <Text className="mb-2 text-lg font-bold text-[#14251B]">
                                        Check your inbox
                                    </Text>

                                    <Text className="text-center text-sm leading-5 text-[#718078]">
                                        We sent a verification code to{" "}
                                        <Text className="font-semibold text-[#063C28]">
                                            {emailAddress.trim()}
                                        </Text>
                                    </Text>
                                </View>

                                <Text className="mb-2 text-sm font-bold text-[#26372D]">
                                    Verification code
                                </Text>

                                <TextInput
                                    className="mb-5 h-14 rounded-2xl border border-[#DCE5DC] bg-[#F8FAF7] px-4 text-center text-base font-semibold tracking-[4px] text-[#14251B]"
                                    value={verificationCode}
                                    onChangeText={setVerificationCode}
                                    placeholder="Enter your code"
                                    placeholderTextColor="#9AA79D"
                                    keyboardType="number-pad"
                                    autoCapitalize="none"
                                    editable={!loading}
                                />

                                <TouchableOpacity
                                    className={`h-14 flex-row items-center justify-center rounded-2xl bg-[#063C28] ${loading ? "opacity-60" : ""
                                        }`}
                                    onPress={handleVerifyEmail}
                                    disabled={loading}
                                    activeOpacity={0.85}
                                >
                                    {loading ? (
                                        <ActivityIndicator color="#FFFFFF" />
                                    ) : (
                                        <>
                                            <Text className="text-base font-bold text-white">
                                                Verify and create account
                                            </Text>

                                            <Text className="ml-2 text-lg font-bold text-[#F28C28]">
                                                →
                                            </Text>
                                        </>
                                    )}
                                </TouchableOpacity>

                                <TouchableOpacity
                                    onPress={handleResendVerification}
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
                                {/* Email */}
                                <Text className="mb-2 text-sm font-bold text-[#26372D]">
                                    Email address
                                </Text>

                                <TextInput
                                    className="mb-5 h-14 rounded-2xl border border-[#DCE5DC] bg-[#F8FAF7] px-4 text-base text-[#14251B]"
                                    value={emailAddress}
                                    onChangeText={setEmailAddress}
                                    placeholder="you@example.com"
                                    placeholderTextColor="#9AA79D"
                                    keyboardType="email-address"
                                    autoCapitalize="none"
                                    autoCorrect={false}
                                    editable={!loading}
                                />

                                {/* Password */}
                                <Text className="mb-2 text-sm font-bold text-[#26372D]">
                                    Password
                                </Text>

                                <View className="mb-2 h-14 flex-row items-center rounded-2xl border border-[#DCE5DC] bg-[#F8FAF7] px-4">
                                    <TextInput
                                        className="flex-1 py-0 text-base text-[#14251B]"
                                        value={password}
                                        onChangeText={setPassword}
                                        placeholder="At least 8 characters"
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
                                        activeOpacity={0.7}
                                    >
                                        <Text className="text-xs font-bold text-[#3B9C3C]">
                                            {passwordVisible ? "HIDE" : "SHOW"}
                                        </Text>
                                    </TouchableOpacity>
                                </View>

                                <Text className="mb-6 text-xs text-[#89958C]">
                                    Use at least 8 characters for your password.
                                </Text>

                                {/* Create account */}
                                <TouchableOpacity
                                    className={`h-14 flex-row items-center justify-center rounded-2xl bg-[#063C28] ${loading ? "opacity-60" : ""
                                        }`}
                                    onPress={handleSignUp}
                                    disabled={loading}
                                    activeOpacity={0.85}
                                >
                                    {loading ? (
                                        <ActivityIndicator color="#FFFFFF" />
                                    ) : (
                                        <>
                                            <Text className="text-base font-bold text-white">
                                                Create account
                                            </Text>
                                        </>
                                    )}
                                </TouchableOpacity>

                                {/* Divider */}
                                <View className="my-6 flex-row items-center">
                                    <View className="h-px flex-1 bg-[#E8EDE8]" />

                                    <Text className="mx-4 text-xs font-bold tracking-widest text-[#9AA79D]">
                                        OR CONTINUE WITH
                                    </Text>

                                    <View className="h-px flex-1 bg-[#E8EDE8]" />
                                </View>

                                {/* Google sign-up */}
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

                                {/* Facebook sign-up */}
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
                                    />

                                    <Text className="text-sm font-bold text-[#26372D]">
                                        Continue with Facebook
                                    </Text>
                                </TouchableOpacity>

                                {/* Sign in */}
                                <View className="mt-7 flex-row items-center justify-center">
                                    <Text className="text-sm text-[#718078]">
                                        Already have an account?{" "}
                                    </Text>

                                    <TouchableOpacity
                                        onPress={() =>
                                            router.push("/(auth)/sign-in")
                                        }
                                        disabled={loading}
                                        activeOpacity={0.7}
                                    >
                                        <Text className="text-sm font-extrabold text-[#063C28]">
                                            Sign in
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
                            SPAAZR  •  SECURE ACCOUNT ACCESS
                        </Text>
                    </View>
                </View>
            </ScrollView>
        </KeyboardAvoidingView>
    );
}
