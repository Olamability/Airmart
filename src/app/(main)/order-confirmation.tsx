
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
    ScrollView,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import {
    SafeAreaView,
    useSafeAreaInsets,
} from "react-native-safe-area-context";

import { Button } from "@/components/ui";

export default function OrderConfirmationScreen() {
    const router = useRouter();
    const insets = useSafeAreaInsets();

    const params = useLocalSearchParams<{
        orderId?: string;
        orderNumber?: string;
        total?: string;
        paymentMethod?: string;
    }>();

    const orderId = params.orderId;
    const orderNumber = params.orderNumber;
    const totalAmount = Number(params.total ?? 0);

    const hasValidOrder =
        Boolean(orderId) &&
        Boolean(orderNumber) &&
        params.paymentMethod === "card";

    const formattedTotal = Number.isFinite(totalAmount)
        ? totalAmount.toLocaleString("en-NG", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        })
        : "0.00";

    const handleContinueShopping = () => {
        router.replace("/(main)/marketplace" as any);
    };

    const handleViewOrders = () => {
        router.replace("/(main)/orders" as any);
    };

    const handleTrackOrder = () => {
        if (!orderId) return;

        router.push(`/(main)/order/${orderId}` as any);
    };

    if (!hasValidOrder) {
        return (
            <SafeAreaView
                className="flex-1 items-center justify-center bg-[#F6F8F6] px-6"
                edges={["top", "bottom"]}
            >
                <View className="h-16 w-16 items-center justify-center rounded-full bg-[#FEF2F2]">
                    <Ionicons
                        name="alert-circle-outline"
                        size={36}
                        color="#DC2626"
                    />
                </View>

                <Text className="mt-5 text-center text-xl font-extrabold text-[#063C28]">
                    Order details unavailable
                </Text>

                <Text className="mt-2 text-center text-sm leading-6 text-[#71717A]">
                    We could not verify the order information for this
                    screen. Please check My Orders before attempting
                    another payment.
                </Text>

                <Button
                    variant="primary"
                    size="lg"
                    title="View My Orders"
                    onPress={handleViewOrders}
                    className="mt-6 w-full"
                />

                <TouchableOpacity
                    onPress={handleContinueShopping}
                    className="mt-4 py-3"
                    accessibilityRole="button"
                >
                    <Text className="text-sm font-bold text-[#063C28]">
                        Continue Shopping
                    </Text>
                </TouchableOpacity>
            </SafeAreaView>
        );
    }

    return (
        <View className="flex-1 bg-[#F6F8F6]">
            <SafeAreaView
                className="flex-1 bg-white"
                edges={["top"]}
            >
                {/* Header */}
                <View className="h-14 flex-row items-center justify-between border-b border-[#EAEFEA] bg-white px-4">
                    <TouchableOpacity
                        onPress={handleContinueShopping}
                        className="h-9 w-9 items-center justify-center rounded-full bg-[#F3F6F3]"
                        accessibilityRole="button"
                        accessibilityLabel="Continue shopping"
                    >
                        <Ionicons
                            name="close"
                            size={20}
                            color="#063C28"
                        />
                    </TouchableOpacity>

                    <Text className="text-[17px] font-extrabold tracking-tight text-[#063C28]">
                        Order Confirmation
                    </Text>

                    <View className="h-9 w-9" />
                </View>

                <ScrollView
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={{
                        paddingHorizontal: 16,
                        paddingTop: 24,
                        paddingBottom:
                            32 + Math.max(insets.bottom, 14),
                    }}
                >
                    {/* Confirmation */}
                    <View className="items-center rounded-3xl border border-[#E6EBE6] bg-white px-5 py-8 shadow-sm">
                        <View className="h-20 w-20 items-center justify-center rounded-full bg-[#063C28]">
                            <Ionicons
                                name="checkmark-done"
                                size={42}
                                color="#FFFFFF"
                            />
                        </View>

                        <Text className="mt-5 text-center text-2xl font-black tracking-tight text-[#063C28]">
                            Order Confirmed!
                        </Text>

                        <Text className="mt-2 text-center text-sm leading-6 text-[#647067]">
                            Your payment has been verified and your
                            order has been successfully recorded.
                        </Text>

                        <View className="mt-5 flex-row items-center gap-2 rounded-full bg-[#EAF5EE] px-4 py-2">
                            <Ionicons
                                name="checkmark-circle"
                                size={16}
                                color="#16803C"
                            />

                            <Text className="text-xs font-extrabold text-[#166534]">
                                PAYMENT CONFIRMED
                            </Text>
                        </View>
                    </View>

                    {/* Order Reference */}
                    <View className="mt-4 rounded-2xl border border-[#E6EBE6] bg-white p-4">
                        <View className="flex-row items-center gap-2">
                            <Ionicons
                                name="receipt-outline"
                                size={18}
                                color="#063C28"
                            />

                            <Text className="text-sm font-extrabold text-[#063C28]">
                                Order Reference
                            </Text>
                        </View>

                        <Text className="mt-3 text-[11px] font-semibold uppercase tracking-wider text-[#929A93]">
                            Order Number
                        </Text>

                        <Text className="mt-1 text-lg font-black text-[#063C28]">
                            {orderNumber}
                        </Text>

                        <View className="my-3 border-t border-[#F0F4F0]" />

                        <View className="flex-row items-center justify-between">
                            <Text className="text-xs text-[#71717A]">
                                Payment Method
                            </Text>

                            <View className="flex-row items-center gap-1.5">
                                <Ionicons
                                    name="card-outline"
                                    size={16}
                                    color="#063C28"
                                />

                                <Text className="text-xs font-bold text-[#151515]">
                                    Stripe · Card
                                </Text>
                            </View>
                        </View>

                        <View className="mt-3 flex-row items-center justify-between">
                            <Text className="text-xs text-[#71717A]">
                                Payment Status
                            </Text>

                            <Text className="text-xs font-extrabold text-[#16A34A]">
                                Paid
                            </Text>
                        </View>
                    </View>

                    {/* Payment Summary */}
                    <View className="mt-4 rounded-2xl border border-[#E6EBE6] bg-white p-4">
                        <Text className="text-[15px] font-extrabold text-[#063C28]">
                            Payment Summary
                        </Text>

                        <View className="mt-4 flex-row items-center justify-between">
                            <Text className="text-sm text-[#71717A]">
                                Amount Paid
                            </Text>

                            <Text className="text-xl font-black text-[#063C28]">
                                ₦{formattedTotal}
                            </Text>
                        </View>

                        <View className="mt-3 flex-row items-center gap-2 rounded-xl bg-[#EAF5EE] p-3">
                            <Ionicons
                                name="shield-checkmark"
                                size={17}
                                color="#16803C"
                            />

                            <Text className="flex-1 text-[11px] leading-4 text-[#166534]">
                                Your payment was confirmed through
                                Stripe. Your order is now available in
                                your Spaazr purchase history.
                            </Text>
                        </View>
                    </View>

                    {/* What's Next */}
                    <View className="mt-4 rounded-2xl border border-[#E6EBE6] bg-white p-4">
                        <Text className="text-sm font-extrabold text-[#063C28]">
                            What happens next?
                        </Text>

                        <View className="mt-4 gap-4">
                            <View className="flex-row items-start gap-3">
                                <View className="h-9 w-9 items-center justify-center rounded-full bg-[#EAF5EE]">
                                    <Ionicons
                                        name="receipt-outline"
                                        size={18}
                                        color="#063C28"
                                    />
                                </View>

                                <View className="flex-1">
                                    <Text className="text-xs font-extrabold text-[#151515]">
                                        Order received
                                    </Text>

                                    <Text className="mt-1 text-[11px] leading-4 text-[#71717A]">
                                        Your order has been recorded and
                                        is being prepared for processing.
                                    </Text>
                                </View>
                            </View>

                            <View className="flex-row items-start gap-3">
                                <View className="h-9 w-9 items-center justify-center rounded-full bg-[#EAF5EE]">
                                    <Ionicons
                                        name="cube-outline"
                                        size={18}
                                        color="#063C28"
                                    />
                                </View>

                                <View className="flex-1">
                                    <Text className="text-xs font-extrabold text-[#151515]">
                                        Merchant processing
                                    </Text>

                                    <Text className="mt-1 text-[11px] leading-4 text-[#71717A]">
                                        Your order will move through
                                        processing and dispatch as it
                                        progresses.
                                    </Text>
                                </View>
                            </View>

                            <View className="flex-row items-start gap-3">
                                <View className="h-9 w-9 items-center justify-center rounded-full bg-[#EAF5EE]">
                                    <Ionicons
                                        name="location-outline"
                                        size={18}
                                        color="#063C28"
                                    />
                                </View>

                                <View className="flex-1">
                                    <Text className="text-xs font-extrabold text-[#151515]">
                                        Track your order
                                    </Text>

                                    <Text className="mt-1 text-[11px] leading-4 text-[#71717A]">
                                        Follow your order status from
                                        the order details screen.
                                    </Text>
                                </View>
                            </View>
                        </View>
                    </View>

                    {/* Trust */}
                    <View className="mt-4 flex-row items-center justify-around rounded-2xl border border-[#E6EBE6] bg-white py-4">
                        <View className="items-center gap-1">
                            <Ionicons
                                name="shield-checkmark"
                                size={18}
                                color="#3B9C3C"
                            />

                            <Text className="text-[10px] font-bold text-[#063C28]">
                                Secure Payment
                            </Text>
                        </View>

                        <View className="items-center gap-1">
                            <Ionicons
                                name="cube-outline"
                                size={18}
                                color="#063C28"
                            />

                            <Text className="text-[10px] font-bold text-[#063C28]">
                                Order Tracking
                            </Text>
                        </View>

                        <View className="items-center gap-1">
                            <Ionicons
                                name="headset-outline"
                                size={18}
                                color="#063C28"
                            />

                            <Text className="text-[10px] font-bold text-[#063C28]">
                                Customer Support
                            </Text>
                        </View>
                    </View>

                    {/* Actions */}
                    <View className="mt-5 gap-3">
                        <TouchableOpacity
                            activeOpacity={0.85}
                            onPress={handleTrackOrder}
                            className="flex-row items-center justify-center gap-2 rounded-xl bg-[#063C28] py-4"
                            accessibilityRole="button"
                            accessibilityLabel="Track this order"
                        >
                            <Ionicons
                                name="git-commit-outline"
                                size={18}
                                color="#FFFFFF"
                            />

                            <Text className="text-xs font-black uppercase tracking-wide text-white">
                                View Order Details
                            </Text>

                            <Ionicons
                                name="arrow-forward"
                                size={15}
                                color="#FFFFFF"
                            />
                        </TouchableOpacity>

                        <TouchableOpacity
                            activeOpacity={0.8}
                            onPress={handleViewOrders}
                            className="flex-row items-center justify-center gap-2 rounded-xl border border-[#C7E4CE] bg-[#EAF5EE] py-3.5"
                            accessibilityRole="button"
                            accessibilityLabel="View all orders"
                        >
                            <Ionicons
                                name="receipt-outline"
                                size={17}
                                color="#063C28"
                            />

                            <Text className="text-xs font-extrabold text-[#063C28]">
                                View All My Orders
                            </Text>
                        </TouchableOpacity>
                    </View>
                </ScrollView>

                {/* Bottom Actions */}
                <View
                    className="flex-row gap-3 border-t border-[#E6EBE6] bg-white px-4 pt-3"
                    style={{
                        paddingBottom: Math.max(insets.bottom, 14),
                    }}
                >
                    <Button
                        variant="outline"
                        size="md"
                        title="My Orders"
                        icon="receipt-outline"
                        onPress={handleViewOrders}
                        className="flex-1"
                    />

                    <Button
                        variant="primary"
                        size="md"
                        title="Continue Shopping"
                        icon="arrow-forward"
                        iconPosition="right"
                        onPress={handleContinueShopping}
                        className="flex-1"
                    />
                </View>
            </SafeAreaView>
        </View>
    );
}
