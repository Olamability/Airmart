
import { useAuth } from "@clerk/expo";
import { Ionicons } from "@expo/vector-icons";
import {
    useLocalSearchParams,
    useRouter,
} from "expo-router";
import * as WebBrowser from "expo-web-browser";
import {
    useCallback,
    useEffect,
    useRef,
    useState,
} from "react";
import {
    ActivityIndicator,
    Alert,
    Platform,
    ScrollView,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import AddressSelector from "@/components/checkout/AddressSelector";
import { useAppSession } from "@/context/AppSessionContext";
import { useWarmUpBrowser } from "@/hooks/use-warm-up-browser";
import {
    createMobileCheckoutSession,
    verifyMobileCheckout,
} from "@/lib/api";
import { useAuthIntentStore } from "@/store/authIntentStore";
import { useCart, useCartStore } from "@/store/cartStore";
import { useCheckoutStore } from "@/store/checkoutStore";

const STRIPE_RETURN_URL = "spaazr://checkout/success";

const VERIFICATION_ATTEMPTS = 12;
const VERIFICATION_INTERVAL_MS = 1500;

function wait(milliseconds: number): Promise<void> {
    return new Promise((resolve) => {
        setTimeout(resolve, milliseconds);
    });
}

function getQueryValue(
    value: string | string[] | undefined,
): string | null {
    if (Array.isArray(value)) {
        return value[0] ?? null;
    }

    return value ?? null;
}

export default function CheckoutScreen() {
    useWarmUpBrowser();
    const insets = useSafeAreaInsets();
    const router = useRouter();

    const { getToken } = useAuth();

    const params = useLocalSearchParams<{
        session_id?: string | string[];
        payment_return?: string | string[];
    }>();

    const returnedSessionId = getQueryValue(
        params.session_id,
    );

    const paymentReturn = getQueryValue(
        params.payment_return,
    );

    const {
        isLoading: isSessionLoading,
        isAuthenticated,
    } = useAppSession();

    const setAuthIntent = useAuthIntentStore(
        (state) => state.setIntent,
    );

    const { items, total } = useCart();

    const clearCart = useCartStore(
        (state) => state.clearCart,
    );

    const {
        selectedAddress,
        clearCheckout,
    } = useCheckoutStore();

    const [isSubmitting, setIsSubmitting] = useState(false);

    const handledReturnRef = useRef<string | null>(null);

    const hasItems = items.length > 0;
    const hasAddress = Boolean(selectedAddress?.id);

    const isCheckoutValid = hasItems && hasAddress;

    const verifyPayment = useCallback(
        async (token: string, sessionId: string) => {
            for (
                let attempt = 0;
                attempt < VERIFICATION_ATTEMPTS;
                attempt += 1
            ) {
                const verification =
                    await verifyMobileCheckout(token, sessionId);

                if (
                    verification.status === "paid" &&
                    verification.order
                ) {
                    return verification.order;
                }

                if (verification.status === "unpaid") {
                    return null;
                }

                if (attempt < VERIFICATION_ATTEMPTS - 1) {
                    await wait(VERIFICATION_INTERVAL_MS);
                }
            }

            return null;
        },
        [],
    );

    const completeOrder = useCallback(
        (order: {
            _id: string;
            orderNumber: string;
            totalPrice: number;
        }) => {
            // Only clear the cart after payment and order verification.
            clearCart();
            clearCheckout();

            router.replace({
                pathname: "/(main)/order-confirmation",
                params: {
                    orderId: order._id,
                    orderNumber: order.orderNumber,
                    total: String(order.totalPrice),
                    paymentMethod: "card",
                },
            });
        },
        [clearCart, clearCheckout, router],
    );

    /*
     * Handle Stripe's browser return.
     *
     * On web, Stripe redirects the browser back to:
     * /checkout?payment_return=success&session_id=cs_...
     *
     * The app reloads, obtains the authenticated Clerk token,
     * and verifies the payment and webhook-created Sanity order.
     */
    useEffect(() => {
        if (Platform.OS !== "web") {
            return;
        }

        if (isSessionLoading || !paymentReturn) {
            return;
        }

        if (paymentReturn === "cancelled") {
            if (handledReturnRef.current === "cancelled") {
                return;
            }

            handledReturnRef.current = "cancelled";

            Alert.alert(
                "Checkout cancelled",
                "Your payment was not completed. Your cart is still saved.",
            );

            router.replace("/(main)/checkout");
            return;
        }

        if (paymentReturn !== "success") {
            return;
        }

        if (!returnedSessionId) {
            if (handledReturnRef.current === "missing-session") {
                return;
            }

            handledReturnRef.current = "missing-session";

            Alert.alert(
                "Payment not confirmed",
                "The payment return did not include a valid checkout session. Your cart has been preserved.",
            );

            router.replace("/(main)/checkout");
            return;
        }

        const returnKey = `success:${returnedSessionId}`;

        if (handledReturnRef.current === returnKey) {
            return;
        }

        if (!isAuthenticated) {
            Alert.alert(
                "Sign-in required",
                "Please sign in again to verify your payment. Your cart has not been cleared.",
            );

            return;
        }

        handledReturnRef.current = returnKey;

        const verifyReturnedPayment = async () => {
            try {
                const token = await getToken();

                if (!token) {
                    throw new Error(
                        "Your session has expired. Please sign in again to verify your payment.",
                    );
                }

                const order = await verifyPayment(
                    token,
                    returnedSessionId,
                );

                if (!order) {
                    Alert.alert(
                        "Payment verification in progress",
                        "Stripe has returned you to Spaazr, but your order confirmation is still being processed. Your cart has been preserved. You can refresh this page to check again.",
                    );

                    return;
                }

                completeOrder(order);
            } catch (error) {
                console.error(
                    "Returned web checkout verification failed:",
                    error,
                );

                // Allow another verification attempt after a later rerender.
                handledReturnRef.current = null;

                Alert.alert(
                    "Unable to verify payment",
                    error instanceof Error
                        ? error.message
                        : "We could not verify your payment. Your cart has been preserved.",
                );
            }
        };

        void verifyReturnedPayment();
    }, [
        paymentReturn,
        returnedSessionId,
        isSessionLoading,
        isAuthenticated,
        getToken,
        verifyPayment,
        completeOrder,
        router,
    ]);

    const handlePlaceOrder = async () => {
        if (isSessionLoading || isSubmitting) {
            return;
        }

        // Authentication must be handled before address validation.
        if (!isAuthenticated) {
            setAuthIntent("checkout");
            router.push("/(auth)/sign-in");
            return;
        }

        if (!hasItems) {
            Alert.alert(
                "Your cart is empty",
                "Add products to your cart before continuing.",
            );
            return;
        }

        if (!hasAddress) {
            Alert.alert(
                "Delivery address required",
                "Please select or add a delivery address before continuing.",
            );
            return;
        }

        setIsSubmitting(true);

        try {
            const token = await getToken();

            if (!token) {
                throw new Error(
                    "Your session has expired. Please sign in again.",
                );
            }

            const checkout = await createMobileCheckoutSession(
                token,
                {
                    items: items.map((item) => ({
                        productId: item.product._id,
                        quantity: item.quantity,
                    })),
                    addressId: selectedAddress!.id,
                },
            );

            /*
             * Web browsers may block popups opened after an awaited
             * network request. Use same-tab navigation instead.
             */
            if (Platform.OS === "web") {
                if (typeof window === "undefined") {
                    throw new Error(
                        "Unable to open the secure payment page.",
                    );
                }

                window.location.assign(checkout.checkoutUrl);
                return;
            }

            // Native iOS / Android flow.
            let browserResult: WebBrowser.WebBrowserAuthSessionResult;
            try {
                browserResult =
                    await WebBrowser.openAuthSessionAsync(
                        checkout.checkoutUrl,
                        STRIPE_RETURN_URL,
                        {
                            showInRecents: true,
                            createTask: false,
                        },
                    );
            } catch (browserError) {
                console.warn(
                    "[Checkout] openAuthSessionAsync encountered an error, falling back to openBrowserAsync:",
                    browserError,
                );
                await WebBrowser.openBrowserAsync(checkout.checkoutUrl);
                return;
            }

            if (
                browserResult.type === "cancel" ||
                browserResult.type === "dismiss"
            ) {
                Alert.alert(
                    "Checkout cancelled",
                    "Your payment was not completed. Your cart is still saved.",
                );
                return;
            }

            if (
                browserResult.type !== "success" ||
                !browserResult.url
            ) {
                Alert.alert(
                    "Payment not confirmed",
                    "We could not confirm your return from the payment page. Your cart has been preserved.",
                );
                return;
            }

            let returnedNativeSessionId: string | null = null;
            let returnedStatus: string | null = null;

            try {
                const returnUrl = new URL(browserResult.url);

                returnedNativeSessionId =
                    returnUrl.searchParams.get("session_id");

                returnedStatus =
                    returnUrl.searchParams.get("status");
            } catch {
                returnedNativeSessionId = null;
            }

            if (returnedStatus === "cancelled") {
                Alert.alert(
                    "Checkout cancelled",
                    "Your payment was not completed. Your cart is still saved.",
                );
                return;
            }

            if (returnedStatus === "missing_session") {
                throw new Error(
                    "The payment return did not include a valid session.",
                );
            }

            if (
                !returnedNativeSessionId ||
                returnedNativeSessionId !== checkout.sessionId
            ) {
                throw new Error(
                    "The returned payment session could not be verified.",
                );
            }

            const order = await verifyPayment(
                token,
                returnedNativeSessionId,
            );

            if (!order) {
                Alert.alert(
                    "Payment verification in progress",
                    "Stripe has returned you to Spaazr, but the order confirmation is still being processed. Your cart has been preserved. Please check My Orders before attempting another payment.",
                );
                return;
            }

            completeOrder(order);
        } catch (error) {
            console.error("Checkout failed:", error);

            Alert.alert(
                "Checkout unsuccessful",
                error instanceof Error
                    ? error.message
                    : "We could not complete checkout. Please try again.",
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    if (!hasItems) {
        return (
            <SafeAreaView
                className="flex-1 bg-white"
                edges={["top"]}
            >
                <View className="flex-1 items-center justify-center px-8">
                    <View className="mb-5 h-24 w-24 items-center justify-center rounded-full bg-emerald-50">
                        <Ionicons
                            name="cart-outline"
                            size={48}
                            color="#063C28"
                        />
                    </View>

                    <Text className="mb-2 text-center text-2xl font-extrabold text-gray-900">
                        Your cart is empty
                    </Text>

                    <Text className="mb-6 text-center text-sm leading-6 text-gray-500">
                        Add some products to your cart before continuing to checkout.
                    </Text>

                    <TouchableOpacity
                        activeOpacity={0.8}
                        className="min-h-12 items-center justify-center rounded-xl bg-[#063C28] px-7"
                        onPress={() => router.replace("/(main)")}
                    >
                        <Text className="font-bold text-white">
                            Continue Shopping
                        </Text>
                    </TouchableOpacity>
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView
            className="flex-1 bg-[#F8FAF9]"
            edges={["top"]}
        >
            <View className="flex-1">
                {/* Header */}
                <View className="h-16 flex-row items-center border-b border-gray-200 bg-white px-4">
                    <TouchableOpacity
                        activeOpacity={0.7}
                        className="h-11 w-11 items-center justify-center"
                        onPress={() => router.back()}
                    >
                        <Ionicons
                            name="arrow-back"
                            size={24}
                            color="#111827"
                        />
                    </TouchableOpacity>

                    <Text className="flex-1 text-center text-lg font-bold text-gray-900">
                        Checkout
                    </Text>

                    <View className="h-11 w-11" />
                </View>

                <ScrollView
                    showsVerticalScrollIndicator={false}
                    contentContainerClassName="px-4 pb-8 pt-4"
                >
                    {isSessionLoading ? (
                        <View className="items-center justify-center rounded-2xl border border-gray-200 bg-white px-6 py-12">
                            <ActivityIndicator
                                size="large"
                                color="#063C28"
                            />

                            <Text className="mt-4 text-sm font-bold text-gray-900">
                                Preparing your checkout
                            </Text>

                            <Text className="mt-2 text-center text-xs leading-5 text-gray-500">
                                Please wait while we securely check your account.
                            </Text>
                        </View>
                    ) : !isAuthenticated ? (
                        <>
                            <View className="mb-5 overflow-hidden rounded-2xl border border-emerald-100 bg-white p-5">
                                <View className="mb-4 h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50">
                                    <Ionicons
                                        name="lock-closed-outline"
                                        size={27}
                                        color="#063C28"
                                    />
                                </View>

                                <Text className="text-xl font-extrabold text-gray-900">
                                    Sign in to complete your order
                                </Text>

                                <Text className="mt-2 text-sm leading-6 text-gray-600">
                                    Sign in or create your Spaazr account to
                                    access your saved delivery addresses and
                                    continue to secure payment.
                                </Text>

                                <View className="mt-5 gap-3">
                                    <View className="flex-row items-center gap-3">
                                        <Ionicons
                                            name="location-outline"
                                            size={19}
                                            color="#063C28"
                                        />
                                        <Text className="flex-1 text-xs text-gray-600">
                                            Access your saved delivery addresses
                                        </Text>
                                    </View>

                                    <View className="flex-row items-center gap-3">
                                        <Ionicons
                                            name="shield-checkmark-outline"
                                            size={19}
                                            color="#063C28"
                                        />
                                        <Text className="flex-1 text-xs text-gray-600">
                                            Complete your payment securely through Stripe
                                        </Text>
                                    </View>

                                    <View className="flex-row items-center gap-3">
                                        <Ionicons
                                            name="cart-outline"
                                            size={19}
                                            color="#063C28"
                                        />
                                        <Text className="flex-1 text-xs text-gray-600">
                                            Your cart will remain saved while you sign in
                                        </Text>
                                    </View>
                                </View>
                            </View>

                            {/* Guest order summary */}
                            <View className="mb-5 rounded-2xl border border-gray-200 bg-white p-4">
                                <Text className="mb-3 text-base font-bold text-gray-900">
                                    Your Order
                                </Text>

                                <View className="flex-row items-center justify-between">
                                    <Text className="text-sm text-gray-500">
                                        Items ({items.length})
                                    </Text>

                                    <Text className="font-semibold text-gray-900">
                                        ₦{total.toLocaleString()}
                                    </Text>
                                </View>

                                <View className="my-3 border-t border-gray-100" />

                                <View className="flex-row items-center justify-between">
                                    <Text className="text-base font-bold text-gray-900">
                                        Subtotal
                                    </Text>

                                    <Text className="text-lg font-extrabold text-[#063C28]">
                                        ₦{total.toLocaleString()}
                                    </Text>
                                </View>

                                <Text className="mt-2 text-xs leading-5 text-gray-500">
                                    Your final order total will be calculated
                                    securely by Spaazr's checkout server.
                                </Text>
                            </View>
                        </>
                    ) : (
                        <>
                            {/* Delivery address */}
                            <View className="mb-6">
                                <View className="mb-3 flex-row items-center">
                                    <View className="mr-3 h-8 w-8 items-center justify-center rounded-full bg-[#063C28]">
                                        <Text className="font-bold text-white">
                                            1
                                        </Text>
                                    </View>

                                    <View className="flex-1">
                                        <Text className="text-base font-bold text-gray-900">
                                            Delivery Address
                                        </Text>

                                        <Text className="mt-0.5 text-xs text-gray-500">
                                            Where should we deliver your order?
                                        </Text>
                                    </View>
                                </View>

                                <AddressSelector />
                            </View>

                            {/* Payment method */}
                            <View className="mb-6">
                                <View className="mb-3 flex-row items-center">
                                    <View className="mr-3 h-8 w-8 items-center justify-center rounded-full bg-[#063C28]">
                                        <Text className="font-bold text-white">
                                            2
                                        </Text>
                                    </View>

                                    <View className="flex-1">
                                        <Text className="text-base font-bold text-gray-900">
                                            Payment Method
                                        </Text>

                                        <Text className="mt-0.5 text-xs text-gray-500">
                                            Secure payment powered by Stripe.
                                        </Text>
                                    </View>
                                </View>

                                <View className="flex-row items-center rounded-2xl border border-[#063C28] bg-emerald-50 p-4">
                                    <View className="mr-3 h-12 w-12 items-center justify-center rounded-full bg-[#063C28]">
                                        <Ionicons
                                            name="card-outline"
                                            size={24}
                                            color="#FFFFFF"
                                        />
                                    </View>

                                    <View className="flex-1">
                                        <Text className="font-bold text-gray-900">
                                            Debit or Credit Card
                                        </Text>

                                        <Text className="mt-1 text-xs leading-5 text-gray-600">
                                            Pay securely through Stripe Hosted Checkout.
                                        </Text>
                                    </View>

                                    <Ionicons
                                        name="checkmark-circle"
                                        size={23}
                                        color="#063C28"
                                    />
                                </View>
                            </View>

                            {/* Order summary */}
                            <View className="mb-6">
                                <View className="mb-3 flex-row items-center">
                                    <View className="mr-3 h-8 w-8 items-center justify-center rounded-full bg-[#063C28]">
                                        <Text className="font-bold text-white">
                                            3
                                        </Text>
                                    </View>

                                    <View className="flex-1">
                                        <Text className="text-base font-bold text-gray-900">
                                            Order Summary
                                        </Text>

                                        <Text className="mt-0.5 text-xs text-gray-500">
                                            Review your cart total.
                                        </Text>
                                    </View>
                                </View>

                                <View className="rounded-2xl border border-gray-200 bg-white p-4">
                                    <View className="mb-3 flex-row items-center justify-between">
                                        <Text className="text-sm text-gray-500">
                                            Items ({items.length})
                                        </Text>

                                        <Text className="font-semibold text-gray-900">
                                            ₦{total.toLocaleString()}
                                        </Text>
                                    </View>

                                    <View className="mb-3 border-t border-gray-100" />

                                    <View className="flex-row items-center justify-between">
                                        <Text className="text-base font-bold text-gray-900">
                                            Subtotal
                                        </Text>

                                        <Text className="text-lg font-extrabold text-[#063C28]">
                                            ₦{total.toLocaleString()}
                                        </Text>
                                    </View>

                                    <Text className="mt-2 text-xs leading-5 text-gray-500">
                                        Final prices, applicable discounts and
                                        payment total are calculated securely
                                        by Spaazr's checkout server.
                                    </Text>
                                </View>
                            </View>

                            {/* Payment information */}
                            <View className="flex-row items-start rounded-xl bg-gray-100 p-3">
                                <Ionicons
                                    name="shield-checkmark-outline"
                                    size={20}
                                    color="#063C28"
                                />

                                <Text className="ml-2 flex-1 text-xs leading-5 text-gray-600">
                                    Your card details are handled by Stripe.
                                    Spaazr does not store your card information.
                                    Your order is confirmed only after payment
                                    verification.
                                </Text>
                            </View>
                        </>
                    )}
                </ScrollView>

                {/* Bottom action */}
                <View
                    className="flex-row items-center gap-3 border-t border-gray-200 bg-white px-4 pt-3"
                    style={{
                        paddingBottom: Math.max(insets.bottom, 16),
                    }}
                >
                    <View className="min-w-20">
                        <Text className="text-xs text-gray-500">
                            Cart subtotal
                        </Text>

                        <Text className="text-base font-extrabold text-gray-900">
                            ₦{total.toLocaleString()}
                        </Text>
                    </View>

                    <TouchableOpacity
                        activeOpacity={0.85}
                        disabled={
                            isSessionLoading ||
                            isSubmitting ||
                            (isAuthenticated && !isCheckoutValid)
                        }
                        className={`min-h-12 flex-1 flex-row items-center justify-center gap-2 rounded-xl px-4 ${isSessionLoading ||
                                isSubmitting ||
                                (isAuthenticated && !isCheckoutValid)
                                ? "bg-gray-300"
                                : "bg-[#063C28]"
                            }`}
                        onPress={handlePlaceOrder}
                        accessibilityRole="button"
                        accessibilityLabel={
                            isAuthenticated
                                ? "Continue to payment"
                                : "Sign in to continue checkout"
                        }
                    >
                        {isSessionLoading ? (
                            <>
                                <ActivityIndicator
                                    size="small"
                                    color="#FFFFFF"
                                />

                                <Text className="font-bold text-white">
                                    Loading...
                                </Text>
                            </>
                        ) : isSubmitting ? (
                            <>
                                <ActivityIndicator
                                    size="small"
                                    color="#FFFFFF"
                                />

                                <Text className="font-bold text-white">
                                    Processing...
                                </Text>
                            </>
                        ) : (
                            <>
                                <Text className="text-center text-sm font-bold text-white">
                                    {isAuthenticated
                                        ? "Continue to Payment"
                                        : "Sign In to Continue"}
                                </Text>

                                <Ionicons
                                    name={
                                        isAuthenticated
                                            ? "arrow-forward"
                                            : "log-in-outline"
                                    }
                                    size={19}
                                    color="#FFFFFF"
                                />
                            </>
                        )}
                    </TouchableOpacity>
                </View>
            </View>
        </SafeAreaView>
    );
}
