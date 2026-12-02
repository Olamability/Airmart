import { useAuth } from "@clerk/expo";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import {
    ActivityIndicator,
    ScrollView,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import {
    SafeAreaView,
    useSafeAreaInsets,
} from "react-native-safe-area-context";

import OrderPackageCard from "@/components/orders/OrderPackageCard";
import OrderTrackingTimeline from "@/components/orders/OrderTrackingTimeline";
import ReviewOrderItems from "@/components/orders/ReviewOrderItems";
import { Badge, Button, EmptyState, PriceDisplay } from "@/components/ui";
import { ApiError, ApiOrder, getOrderById } from "@/lib/api";
import { OrderItem } from "@/types/marketplace";

function formatCurrency(amount: number, currency = "NGN"): string {
    try {
        return new Intl.NumberFormat("en-NG", {
            style: "currency",
            currency,
            maximumFractionDigits: 2,
        }).format(amount);
    } catch {
        return `${currency} ${amount.toLocaleString()}`;
    }
}

function formatDate(dateValue?: string): string {
    if (!dateValue) return "Date unavailable";

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) {
        return "Date unavailable";
    }

    return date.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
}

function getOrderStatusBadge(status: ApiOrder["status"]) {
    switch (status) {
        case "pending":
            return { variant: "warning" as const, label: "PENDING" };
        case "processing":
            return { variant: "info" as const, label: "PROCESSING" };
        case "shipped":
            return { variant: "info" as const, label: "SHIPPED" };
        case "out_for_delivery":
            return { variant: "info" as const, label: "OUT FOR DELIVERY" };
        case "delivered":
            return { variant: "success" as const, label: "DELIVERED" };
        case "cancelled":
            return { variant: "danger" as const, label: "CANCELLED" };
        default:
            return {
                variant: "neutral" as const,
                label: String(status).toUpperCase(),
            };
    }
}

function getPaymentStatusBadge(status: ApiOrder["paymentStatus"]) {
    switch (status) {
        case "paid":
            return { variant: "success" as const, label: "PAID" };
        case "refunded":
            return { variant: "danger" as const, label: "REFUNDED" };
        case "failed":
            return { variant: "danger" as const, label: "FAILED" };
        case "pending":
        default:
            return { variant: "warning" as const, label: "PENDING" };
    }
}

function getShippingAddress(order: ApiOrder): string | null {
    const address = order.address;

    if (!address) return null;

    return [
        address.address,
        address.city,
        address.state,
        address.zip,
    ]
        .filter((part): part is string => Boolean(part?.trim()))
        .join(", ") || null;
}

function mapOrderItems(order: ApiOrder): OrderItem[] {
    return order.products.map((entry, index) => ({
        productId: entry.product?._id || entry._key || `order-item-${index}`,
        title: entry.product?.title || "Product no longer available",
        quantity: entry.quantity,
        price: entry.price,
        ...(entry.product?.imageUrl
            ? { imageUrl: entry.product.imageUrl }
            : {}),
        vendorName: entry.product?.vendorName || undefined,
    }));
}

export default function OrderDetailsScreen() {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const { getToken } = useAuth();

    /**
     * Keep the latest Clerk token function without making
     * the fetching effect depend on its changing identity.
     */
    const getTokenRef = useRef(getToken);
    useEffect(() => {
        getTokenRef.current = getToken;
    }, [getToken]);

    const { id } = useLocalSearchParams<{ id: string | string[] }>();
    const orderId = Array.isArray(id) ? id[0] : id;

    const [order, setOrder] = useState<ApiOrder | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [fetchError, setFetchError] = useState<string | null>(null);

    useEffect(() => {
        let isActive = true;

        async function fetchOrder() {
            if (!orderId) {
                setOrder(null);
                setFetchError(null);
                setIsLoading(false);
                return;
            }

            setIsLoading(true);
            setFetchError(null);

            try {
                const token = await getTokenRef.current();

                if (!token) {
                    throw new ApiError(
                        "Your session has expired. Please sign in again.",
                        401,
                    );
                }

                const result = await getOrderById(token, orderId);

                if (isActive) {
                    setOrder(result);
                }
            } catch (error) {
                console.error(
                    "[OrderDetailsScreen] Failed to load order:",
                    error,
                );

                if (isActive) {
                    if (error instanceof ApiError && error.status === 404) {
                        setOrder(null);
                        setFetchError(null);
                    } else {
                        setFetchError(
                            error instanceof Error
                                ? error.message
                                : "Could not load this order. Please try again.",
                        );
                    }
                }
            } finally {
                if (isActive) {
                    setIsLoading(false);
                }
            }
        }

        fetchOrder();

        return () => {
            isActive = false;
        };
    }, [orderId]);

    const handleBack = () => {
        if (router.canGoBack()) {
            router.back();
        } else {
            router.replace("/(main)/orders" as any);
        }
    };

    const orderItems = useMemo(
        () => (order ? mapOrderItems(order) : []),
        [order],
    );

    const vendorPackageGroups = useMemo(() => {
        const groups = new Map<string, OrderItem[]>();

        orderItems.forEach((item) => {
            const vendorName =
                item.vendorName || "Seller information unavailable";

            const existingItems = groups.get(vendorName) || [];

            existingItems.push(item);
            groups.set(vendorName, existingItems);
        });

        return Array.from(groups.entries()).map(([vendorName, items]) => ({
            vendorName,
            items,
        }));
    }, [orderItems]);

    const totalItems = useMemo(
        () =>
            orderItems.reduce(
                (total, item) => total + item.quantity,
                0,
            ),
        [orderItems],
    );

    /**
     * Unique products on this order that can be reviewed.
     * Must stay above the early returns below to keep hook order stable.
     */
    const reviewableItems = useMemo(() => {
        if (!order) return [];

        const seen = new Set<string>();

        return order.products.flatMap((entry) => {
            const product = entry.product;

            if (!product?._id || seen.has(product._id)) return [];

            seen.add(product._id);

            return [
                {
                    productId: product._id,
                    title: product.title || "Product",
                    imageUrl: product.imageUrl || undefined,
                },
            ];
        });
    }, [order]);

    const formattedDate = useMemo(
        () => formatDate(order?.orderDate || order?.createdAt),
        [order],
    );

    const shippingAddress = useMemo(
        () => (order ? getShippingAddress(order) : null),
        [order],
    );

    const orderStatusBadge = useMemo(
        () => (order ? getOrderStatusBadge(order.status) : null),
        [order],
    );

    const paymentStatusBadge = useMemo(
        () => (order ? getPaymentStatusBadge(order.paymentStatus) : null),
        [order],
    );

    const currency = order?.currency || "NGN";

    // Loading State
    if (isLoading) {
        return (
            <View className="flex-1 bg-[#F6F8F6]">
                <SafeAreaView className="flex-1 bg-white" edges={["top"]}>
                    <View className="flex-row items-center justify-between border-b border-[#EAEFEA] bg-white px-4 py-3">
                        <TouchableOpacity
                            onPress={handleBack}
                            activeOpacity={0.75}
                            className="h-9 w-9 items-center justify-center rounded-full bg-[#F3F6F3]"
                            accessibilityRole="button"
                            accessibilityLabel="Go back"
                        >
                            <Ionicons
                                name="chevron-back"
                                size={20}
                                color="#063C28"
                            />
                        </TouchableOpacity>

                        <Text className="text-[17px] font-extrabold tracking-tight text-[#063C28]">
                            Order Details
                        </Text>

                        <View className="w-9" />
                    </View>

                    <View className="flex-1 items-center justify-center">
                        <ActivityIndicator size="large" color="#063C28" />

                        <Text className="mt-3 text-[13px] font-semibold text-[#71717A]">
                            Loading order...
                        </Text>
                    </View>
                </SafeAreaView>
            </View>
        );
    }

    // Error State
    if (fetchError) {
        return (
            <View className="flex-1 bg-[#F6F8F6]">
                <SafeAreaView className="flex-1 bg-white" edges={["top"]}>
                    <View className="flex-row items-center justify-between border-b border-[#EAEFEA] bg-white px-4 py-3">
                        <TouchableOpacity
                            onPress={handleBack}
                            activeOpacity={0.75}
                            className="h-9 w-9 items-center justify-center rounded-full bg-[#F3F6F3]"
                            accessibilityRole="button"
                            accessibilityLabel="Go back"
                        >
                            <Ionicons
                                name="chevron-back"
                                size={20}
                                color="#063C28"
                            />
                        </TouchableOpacity>

                        <Text className="text-[17px] font-extrabold tracking-tight text-[#063C28]">
                            Order Details
                        </Text>

                        <View className="w-9" />
                    </View>

                    <EmptyState
                        icon="cloud-offline-outline"
                        title="Failed to load order"
                        description={fetchError}
                        actionLabel="Back to Orders"
                        onAction={() =>
                            router.replace("/(main)/orders" as any)
                        }
                        className="flex-1 pt-16"
                    />
                </SafeAreaView>
            </View>
        );
    }

    // Order Not Found
    if (!order) {
        return (
            <View className="flex-1 bg-[#F6F8F6]">
                <SafeAreaView className="flex-1 bg-white" edges={["top"]}>
                    <View className="flex-row items-center justify-between border-b border-[#EAEFEA] bg-white px-4 py-3">
                        <TouchableOpacity
                            onPress={handleBack}
                            activeOpacity={0.75}
                            className="h-9 w-9 items-center justify-center rounded-full bg-[#F3F6F3]"
                            accessibilityRole="button"
                            accessibilityLabel="Go back"
                        >
                            <Ionicons
                                name="chevron-back"
                                size={20}
                                color="#063C28"
                            />
                        </TouchableOpacity>

                        <Text className="text-[17px] font-extrabold tracking-tight text-[#063C28]">
                            Order Details
                        </Text>

                        <View className="w-9" />
                    </View>

                    <EmptyState
                        icon="alert-circle-outline"
                        title="Order Not Found"
                        description="We could not locate this order. It may not exist or may belong to another account."
                        actionLabel="Back to My Orders"
                        onAction={() =>
                            router.replace("/(main)/orders" as any)
                        }
                        className="flex-1 pt-16"
                    />
                </SafeAreaView>
            </View>
        );
    }

    // Populated Order Details
    return (
        <View className="flex-1 bg-[#F6F8F6]">
            <SafeAreaView className="flex-1 bg-white" edges={["top"]}>
                {/* Header */}
                <View className="flex-row items-center justify-between border-b border-[#EAEFEA] bg-white px-4 py-3">
                    <TouchableOpacity
                        onPress={handleBack}
                        activeOpacity={0.75}
                        className="h-9 w-9 items-center justify-center rounded-full bg-[#F3F6F3]"
                        accessibilityRole="button"
                        accessibilityLabel="Go back"
                    >
                        <Ionicons
                            name="chevron-back"
                            size={20}
                            color="#063C28"
                        />
                    </TouchableOpacity>

                    <View className="items-center">
                        <Text className="text-[17px] font-extrabold tracking-tight text-[#063C28]">
                            Order Details
                        </Text>

                        <Text className="text-[11px] text-[#71717A]">
                            #{order.orderNumber}
                        </Text>
                    </View>

                    <TouchableOpacity
                        onPress={() => router.push("/(main)/cart" as any)}
                        activeOpacity={0.75}
                        className="h-9 w-9 items-center justify-center rounded-full bg-[#F3F6F3]"
                        accessibilityRole="button"
                        accessibilityLabel="Open Cart"
                    >
                        <Ionicons
                            name="cart-outline"
                            size={19}
                            color="#063C28"
                        />
                    </TouchableOpacity>
                </View>

                {/* Main Content */}
                <ScrollView
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={{
                        paddingHorizontal: 16,
                        paddingTop: 16,
                        paddingBottom: 80 + Math.max(insets.bottom, 14) + 24,
                    }}
                >
                    {/* A. Order Summary */}
                    <View className="mb-4 rounded-2xl border border-[#E6EBE6] bg-white p-4 shadow-sm">
                        <View className="flex-row items-center justify-between border-b border-[#F0F4F0] pb-3">
                            <View className="flex-1 pr-2">
                                <Text className="text-lg font-black tracking-tight text-[#063C28]">
                                    #{order.orderNumber}
                                </Text>

                                <Text className="mt-0.5 text-xs text-[#71717A]">
                                    Placed on {formattedDate}
                                </Text>
                            </View>

                            {orderStatusBadge ? (
                                <Badge
                                    variant={orderStatusBadge.variant}
                                    label={orderStatusBadge.label}
                                />
                            ) : null}
                        </View>

                        <View className="mt-3 flex-row flex-wrap items-center justify-between gap-2">
                            <View className="flex-row items-center gap-1.5">
                                <Text className="text-xs font-semibold text-[#71717A]">
                                    Order status:
                                </Text>

                                {orderStatusBadge ? (
                                    <Badge
                                        variant={orderStatusBadge.variant}
                                        size="sm"
                                        label={orderStatusBadge.label}
                                    />
                                ) : null}
                            </View>

                            <View className="flex-row items-center gap-1.5">
                                <Text className="text-xs font-semibold text-[#71717A]">
                                    Payment:
                                </Text>

                                {paymentStatusBadge ? (
                                    <Badge
                                        variant={paymentStatusBadge.variant}
                                        size="sm"
                                        label={paymentStatusBadge.label}
                                    />
                                ) : null}
                            </View>
                        </View>
                    </View>

                    {/* B. Order Tracking */}
                    <View className="mb-4">
                        <OrderTrackingTimeline
                            status={order.status}
                            createdAt={order.orderDate || order.createdAt || ""}
                            statusHistory={
                                Array.isArray(order.statusHistory)
                                    ? order.statusHistory
                                    : []
                            }
                        />
                    </View>

                    {/* C. Order Items */}
                    <View className="mb-4">
                        <View className="mb-2.5 flex-row items-center justify-between">
                            <View className="flex-row items-center gap-1.5">
                                <Ionicons
                                    name="bag-check"
                                    size={16}
                                    color="#063C28"
                                />

                                <Text className="text-[14.5px] font-extrabold text-[#063C28]">
                                    Order Items
                                </Text>
                            </View>

                            <Text className="text-xs text-[#71717A]">
                                {totalItems}{" "}
                                {totalItems === 1 ? "item" : "items"}
                            </Text>
                        </View>

                        <View className="gap-3">
                            {vendorPackageGroups.map((group) => (
                                <OrderPackageCard
                                    key={group.vendorName}
                                    vendorName={group.vendorName}
                                    items={group.items}
                                />
                            ))}

                            {vendorPackageGroups.length === 0 ? (
                                <View className="items-center rounded-2xl border border-[#E6EBE6] bg-white py-8">
                                    <Ionicons
                                        name="bag-outline"
                                        size={28}
                                        color="#9CA89E"
                                    />

                                    <Text className="mt-2 text-xs text-[#89958C]">
                                        No product items are available for this order.
                                    </Text>
                                </View>
                            ) : null}
                        </View>
                    </View>

                    {/* C2. Rate Your Items (paid and delivered orders only) */}
                    {order.status === "delivered" &&
                        order.paymentStatus === "paid" ? (
                        <ReviewOrderItems
                            orderId={order._id}
                            items={reviewableItems}
                        />
                    ) : null}

                    {/* D. Delivery Address */}
                    <View className="mb-4 rounded-2xl border border-[#E6EBE6] bg-white p-4 shadow-sm">
                        <View className="mb-3 flex-row items-center gap-1.5 border-b border-[#F0F4F0] pb-2.5">
                            <Ionicons
                                name="location-sharp"
                                size={16}
                                color="#063C28"
                            />

                            <Text className="text-sm font-extrabold text-[#063C28]">
                                Delivery Address
                            </Text>
                        </View>

                        {order.address?.name ? (
                            <View className="mb-2">
                                <Text className="text-xs text-[#71717A]">
                                    Recipient
                                </Text>

                                <Text className="mt-0.5 text-sm font-bold text-[#151515]">
                                    {order.address.name}
                                </Text>
                            </View>
                        ) : null}

                        {shippingAddress ? (
                            <Text className="text-xs leading-5 text-[#424D45]">
                                {shippingAddress}
                            </Text>
                        ) : (
                            <Text className="text-xs italic text-[#A1A1AA]">
                                No delivery address is available for this order.
                            </Text>
                        )}
                    </View>

                    {/* E. Payment Information */}
                    <View className="mb-4 rounded-2xl border border-[#E6EBE6] bg-white p-4 shadow-sm">
                        <View className="mb-3 flex-row items-center gap-1.5 border-b border-[#F0F4F0] pb-2.5">
                            <Ionicons
                                name="card"
                                size={16}
                                color="#063C28"
                            />

                            <Text className="text-sm font-extrabold text-[#063C28]">
                                Payment Information
                            </Text>
                        </View>

                        <View className="flex-row items-center justify-between rounded-xl border border-[#E6EBE6] bg-[#F9FAF9] p-3">
                            <View className="flex-1 flex-row items-center gap-2.5 pr-2">
                                <View className="h-9 w-9 items-center justify-center rounded-lg bg-[#EAF5EE]">
                                    <Ionicons
                                        name="wallet-outline"
                                        size={18}
                                        color="#063C28"
                                    />
                                </View>

                                <View className="flex-1">
                                    <Text className="text-xs font-extrabold text-[#151515]">
                                        Order Payment
                                    </Text>

                                    <Text className="mt-0.5 text-[10px] text-[#71717A]">
                                        {order.paymentStatus === "paid"
                                            ? "Payment confirmed"
                                            : order.paymentStatus === "refunded"
                                                ? "Payment refunded"
                                                : order.paymentStatus === "failed"
                                                    ? "Payment failed"
                                                    : "Payment confirmation pending"}
                                    </Text>
                                </View>
                            </View>

                            {paymentStatusBadge ? (
                                <Badge
                                    variant={paymentStatusBadge.variant}
                                    size="sm"
                                    label={paymentStatusBadge.label}
                                />
                            ) : null}
                        </View>

                        {order.customerEmail ? (
                            <View className="mt-3 flex-row items-start justify-between">
                                <Text className="text-xs text-[#71717A]">
                                    Customer email
                                </Text>

                                <Text className="max-w-[210px] text-right text-xs font-semibold text-[#151515]">
                                    {order.customerEmail}
                                </Text>
                            </View>
                        ) : null}
                    </View>

                    {/* F. Financial Summary */}
                    <View className="mb-4 rounded-2xl border border-[#E6EBE6] bg-white p-4 shadow-sm">
                        <Text className="mb-3 text-[14.5px] font-extrabold text-[#063C28]">
                            Order Summary
                        </Text>

                        {(order.amountDiscount ?? 0) > 0 ? (
                            <View className="mb-3 flex-row items-center justify-between">
                                <Text className="text-xs text-[#71717A]">
                                    Discount applied
                                </Text>

                                <Text className="text-xs font-bold text-[#16A34A]">
                                    -{formatCurrency(
                                        order.amountDiscount ?? 0,
                                        currency,
                                    )}
                                </Text>
                            </View>
                        ) : null}

                        <View className="border-t border-[#F0F4F0] pt-3">
                            <View className="flex-row items-center justify-between">
                                <View>
                                    <Text className="text-sm font-extrabold text-[#151515]">
                                        Order Total
                                    </Text>

                                    <Text className="mt-0.5 text-[10px] text-[#A1A1AA]">
                                        Recorded order amount
                                    </Text>
                                </View>

                                <PriceDisplay
                                    price={order.totalPrice}
                                    size="lg"
                                />
                            </View>
                        </View>
                    </View>

                    {/* Trust Row */}
                    <View className="flex-row items-center justify-around rounded-2xl border border-[#E6EBE6] bg-white py-3">
                        <View className="flex-row items-center gap-1.5">
                            <Ionicons
                                name="shield-checkmark"
                                size={15}
                                color="#3B9C3C"
                            />

                            <Text className="text-[11px] font-bold text-[#063C28]">
                                Buyer Protection
                            </Text>
                        </View>

                        <View className="flex-row items-center gap-1.5">
                            <Ionicons
                                name="cube-outline"
                                size={15}
                                color="#063C28"
                            />

                            <Text className="text-[11px] font-bold text-[#063C28]">
                                Order Tracking
                            </Text>
                        </View>

                        <View className="flex-row items-center gap-1.5">
                            <Ionicons
                                name="lock-closed"
                                size={15}
                                color="#063C28"
                            />

                            <Text className="text-[11px] font-bold text-[#063C28]">
                                Secure Checkout
                            </Text>
                        </View>
                    </View>
                </ScrollView>

                {/* Bottom Action Bar */}
                <View
                    className="absolute bottom-0 left-0 right-0 z-50 flex-row items-center gap-3 border-t border-[#E6EBE6] bg-white px-4 pt-3 shadow-lg"
                    style={{
                        paddingBottom: Math.max(insets.bottom, 14),
                    }}
                >
                    <Button
                        variant="outline"
                        size="md"
                        title="Back to Orders"
                        icon="arrow-back"
                        onPress={handleBack}
                        className="flex-1"
                    />

                    <Button
                        variant="primary"
                        size="md"
                        title="Continue Shopping"
                        icon="arrow-forward"
                        iconPosition="right"
                        onPress={() =>
                            router.push("/(main)/marketplace" as any)
                        }
                        className="flex-1"
                    />
                </View>
            </SafeAreaView>
        </View>
    );
}