import { useAuth } from "@clerk/expo";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";
import {
    ActivityIndicator,
    FlatList,
    Platform,
    RefreshControl,
    ScrollView,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import {
    SafeAreaView,
    useSafeAreaInsets,
} from "react-native-safe-area-context";

import OrderSummaryCard from "@/components/orders/OrderSummaryCard";
import { Button, EmptyState } from "@/components/ui";
import { useAppSession } from "@/context/AppSessionContext";
import { ApiError, ApiOrder, getOrders } from "@/lib/api";
import {
    OrderStatus,
    OrderSummary,
} from "@/types/marketplace";

type FilterStatus = "all" | OrderStatus;

const FILTER_OPTIONS: {
    id: FilterStatus;
    label: string;
}[] = [
        { id: "all", label: "All" },
        { id: "pending", label: "Pending" },
        { id: "processing", label: "Processing" },
        { id: "shipped", label: "Shipped" },
        { id: "out_for_delivery", label: "Out for delivery" },
        { id: "delivered", label: "Delivered" },
        { id: "cancelled", label: "Cancelled" },
    ];

/**
 * Convert the authenticated API order response into the
 * OrderSummary structure used by the mobile UI.
 *
 * Only information returned by the backend is mapped here.
 * Delivery fees, payment methods and other unavailable
 * information are deliberately not fabricated.
 */
function mapApiOrderToSummary(order: ApiOrder): OrderSummary {
    const items = order.products.map((item, index) => ({
        productId:
            item.product?._id ??
            item._key ??
            `${order._id}-${index}`,
        title:
            item.product?.title ??
            "Product no longer available",
        quantity: item.quantity,
        price: item.price,
        ...(item.product?.imageUrl
            ? { imageUrl: item.product.imageUrl }
            : {}),
        ...(item.product?.vendorName
            ? { vendorName: item.product.vendorName }
            : {}),
    }));

    const addressParts = [
        order.address?.address,
        order.address?.city,
        order.address?.state,
        order.address?.zip,
    ].filter(
        (part): part is string =>
            typeof part === "string" && part.trim().length > 0,
    );

    return {
        id: order._id,
        orderNumber: order.orderNumber,
        createdAt: order.orderDate ?? order.createdAt ?? "",
        status: order.status,
        paymentStatus: order.paymentStatus,
        items,
        totalItems: items.reduce(
            (total, item) => total + item.quantity,
            0,
        ),
        totalAmount: order.totalPrice,
        discount: order.amountDiscount ?? 0,
        currency: order.currency ?? "NGN",
        ...(order.address?.name
            ? { recipientName: order.address.name }
            : {}),
        ...(addressParts.length > 0
            ? { shippingAddress: addressParts.join(", ") }
            : {}),
    };
}

export default function OrdersScreen() {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const { getToken } = useAuth();

    /**
     * Keep the latest Clerk getToken function without
     * making loadOrders depend on its changing identity.
     */
    const getTokenRef = useRef(getToken);
    useEffect(() => {
        getTokenRef.current = getToken;
    }, [getToken]);

    const {
        isLoading: isSessionLoading,
        isAuthenticated,
        isGuest,
    } = useAppSession();

    const [activeFilter, setActiveFilter] =
        useState<FilterStatus>("all");

    const [ordersList, setOrdersList] =
        useState<OrderSummary[]>([]);

    const [isLoading, setIsLoading] =
        useState(false);

    const [isRefreshing, setIsRefreshing] =
        useState(false);

    const [fetchError, setFetchError] =
        useState<string | null>(null);

    /**
     * Fetch the signed-in customer's orders.
     *
     * The backend verifies the Clerk bearer token and
     * identifies the customer from the verified token.
     *
     * The mobile app never supplies a customer ID to
     * determine which private orders should be returned.
     */
    const handleRefresh = useCallback(async (force = false) => {
        if (!isAuthenticated) return;

        if (force) {
            setIsRefreshing(true);
        } else {
            setIsLoading(true);
        }
        setFetchError(null);

        try {
            const token = await getTokenRef.current();
            if (!token) {
                throw new ApiError(
                    "Your session has expired. Please sign in again.",
                    401,
                );
            }

            const apiOrders = await getOrders(token, { forceRefresh: force });
            setOrdersList(apiOrders.map(mapApiOrderToSummary));
        } catch (error) {
            setFetchError(
                error instanceof ApiError
                    ? error.message
                    : "Could not load your orders. Please try again.",
            );
        } finally {
            setIsLoading(false);
            setIsRefreshing(false);
        }
    }, [isAuthenticated]);

    /**
     * Fetch orders on initial mount or when auth session completes.
     */
    useEffect(() => {
        let isMounted = true;

        async function fetchOrdersOnMount() {
            if (isSessionLoading || !isAuthenticated) {
                if (isMounted) setIsLoading(false);
                return;
            }

            try {
                const token = await getTokenRef.current();
                if (!token) {
                    if (isMounted) setIsLoading(false);
                    return;
                }

                const apiOrders = await getOrders(token);
                if (isMounted) {
                    setOrdersList(apiOrders.map(mapApiOrderToSummary));
                }
            } catch (error) {
                if (isMounted) {
                    setFetchError(
                        error instanceof ApiError
                            ? error.message
                            : "Could not load your orders. Please try again.",
                    );
                }
            } finally {
                if (isMounted) {
                    setIsLoading(false);
                }
            }
        }

        void fetchOrdersOnMount();

        return () => {
            isMounted = false;
        };
    }, [isSessionLoading, isAuthenticated]);

    /**
     * Calculate the number of orders in each status.
     */
    const statusCounts = useMemo(() => {
        const counts: Record<FilterStatus, number> = {
            all: ordersList.length,
            pending: 0,
            processing: 0,
            shipped: 0,
            out_for_delivery: 0,
            delivered: 0,
            cancelled: 0,
        };

        ordersList.forEach((order) => {
            counts[order.status] += 1;
        });

        return counts;
    }, [ordersList]);

    /**
     * Filter orders by their current status.
     */
    const filteredOrders = useMemo(() => {
        if (activeFilter === "all") {
            return ordersList;
        }

        return ordersList.filter(
            (order) => order.status === activeFilter,
        );
    }, [ordersList, activeFilter]);

    /**
     * Open the selected order's details.
     */
    const handleOrderDetails = useCallback(
        (order: OrderSummary) => {
            router.push(
                `/(main)/order/${order.id}` as any,
            );
        },
        [router],
    );

    const renderOrderItem = useCallback(
        ({ item }: { item: OrderSummary }) => (
            <OrderSummaryCard
                order={item}
                onPressDetails={handleOrderDetails}
            />
        ),
        [handleOrderDetails],
    );

    /**
     * Return to the previous screen.
     */
    const handleBack = () => {
        if (router.canGoBack()) {
            router.back();
        } else {
            router.replace("/(main)/home" as any);
        }
    };

    /**
     * Navigate to sign-in.
     */
    const handleSignIn = () => {
        router.push("/(auth)/sign-in" as any);
    };

    return (
        <View className="flex-1 bg-[#F6F8F6]">
            <SafeAreaView
                className="flex-1 bg-white"
                edges={["top"]}
            >
                {/* Screen Header */}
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
                            My Orders
                        </Text>

                        <Text className="text-[11px] text-[#71717A]">
                            Track and manage your purchases
                        </Text>
                    </View>

                    <TouchableOpacity
                        onPress={() =>
                            router.push("/(main)/cart" as any)
                        }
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

                {/* Session Loading State */}
                {isSessionLoading ? (
                    <View className="flex-1 items-center justify-center">
                        <ActivityIndicator
                            size="large"
                            color="#063C28"
                        />

                        <Text className="mt-3 text-[13px] font-semibold text-[#71717A]">
                            Checking your account...
                        </Text>
                    </View>
                ) : isGuest ? (
                    /* Guest State */
                    <View className="flex-1 items-center justify-center p-8">
                        <Ionicons
                            name="lock-closed-outline"
                            size={48}
                            color="#063C28"
                        />

                        <Text className="mt-4 text-center text-base font-extrabold text-[#151515]">
                            Sign in to view your orders
                        </Text>

                        <Text className="mt-2 text-center text-sm text-[#71717A]">
                            Your purchase history is tied to your account.
                        </Text>

                        <Button
                            variant="primary"
                            size="md"
                            title="Sign In"
                            onPress={handleSignIn}
                            className="mt-6 w-full"
                        />
                    </View>
                ) : isLoading ? (
                    /* Loading State */
                    <View className="flex-1 items-center justify-center">
                        <ActivityIndicator
                            size="large"
                            color="#063C28"
                        />

                        <Text className="mt-3 text-[13px] font-semibold text-[#71717A]">
                            Loading your orders...
                        </Text>
                    </View>
                ) : fetchError ? (
                    /* Error State */
                    <View className="flex-1 items-center justify-center p-8">
                        <Ionicons
                            name="cloud-offline-outline"
                            size={48}
                            color="#E26D5C"
                        />

                        <Text className="mt-4 text-center text-base font-extrabold text-[#151515]">
                            Failed to load orders
                        </Text>

                        <Text className="mt-2 text-center text-sm text-[#71717A]">
                            {fetchError}
                        </Text>

                        <Button
                            variant="outline"
                            size="md"
                            title="Try Again"
                            icon="refresh-outline"
                            onPress={() => handleRefresh(false)}
                            className="mt-6 w-full"
                        />
                    </View>
                ) : (
                    <>
                        {/* Status Filter Bar */}
                        <View className="border-b border-[#EAEFEA] bg-white py-2.5">
                            <ScrollView
                                horizontal
                                showsHorizontalScrollIndicator={false}
                                contentContainerStyle={{
                                    paddingHorizontal: 16,
                                    gap: 8,
                                }}
                            >
                                {FILTER_OPTIONS.map((filter) => {
                                    const isSelected =
                                        activeFilter === filter.id;

                                    const count =
                                        statusCounts[filter.id];

                                    return (
                                        <TouchableOpacity
                                            key={filter.id}
                                            activeOpacity={0.8}
                                            onPress={() =>
                                                setActiveFilter(filter.id)
                                            }
                                            className={`flex-row items-center gap-1.5 rounded-full px-3.5 py-2 ${isSelected
                                                    ? "bg-[#063C28]"
                                                    : "border border-[#E5EBE5] bg-[#F4F6F4]"
                                                }`}
                                            accessibilityRole="button"
                                            accessibilityState={{
                                                selected: isSelected,
                                            }}
                                        >
                                            <Text
                                                className={`text-xs font-extrabold ${isSelected
                                                        ? "text-white"
                                                        : "text-[#52525B]"
                                                    }`}
                                            >
                                                {filter.label}
                                            </Text>

                                            <View
                                                className={`rounded-full px-1.5 py-0.2 ${isSelected
                                                        ? "bg-white/20"
                                                        : "bg-[#E5EBE5]"
                                                    }`}
                                            >
                                                <Text
                                                    className={`text-[10px] font-bold ${isSelected
                                                            ? "text-white"
                                                            : "text-[#71717A]"
                                                        }`}
                                                >
                                                    {count}
                                                </Text>
                                            </View>
                                        </TouchableOpacity>
                                    );
                                })}
                            </ScrollView>
                        </View>

                        {/* Empty State */}
                        {filteredOrders.length === 0 ? (
                            <ScrollView
                                contentContainerStyle={{
                                    flexGrow: 1,
                                }}
                                showsVerticalScrollIndicator={false}
                                refreshControl={
                                    <RefreshControl
                                        refreshing={isRefreshing}
                                        onRefresh={() =>
                                            handleRefresh(true)
                                        }
                                        colors={[
                                            "#063C28",
                                            "#F28C28",
                                        ]}
                                        tintColor="#063C28"
                                    />
                                }
                            >
                                <EmptyState
                                    icon="receipt-outline"
                                    title={
                                        activeFilter === "all"
                                            ? "No orders yet"
                                            : `No ${FILTER_OPTIONS.find(
                                                (filter) =>
                                                    filter.id === activeFilter,
                                            )?.label.toLowerCase()
                                            } orders`
                                    }
                                    description={
                                        activeFilter === "all"
                                            ? "Your purchases will appear here when you place an order."
                                            : "You currently have no orders with this status."
                                    }
                                    actionLabel="Start Shopping"
                                    onAction={() =>
                                        router.push(
                                            "/(main)/marketplace" as any,
                                        )
                                    }
                                    className="flex-1 pt-12"
                                />
                            </ScrollView>
                        ) : (
                            /* Orders List */
                            <FlatList
                                data={filteredOrders}
                                keyExtractor={(item) => item.id}
                                renderItem={renderOrderItem}
                                showsVerticalScrollIndicator={false}
                                initialNumToRender={6}
                                maxToRenderPerBatch={8}
                                windowSize={7}
                                removeClippedSubviews={Platform.OS === "android"}
                                contentContainerStyle={{
                                    padding: 16,
                                    paddingBottom:
                                        24 +
                                        Math.max(insets.bottom, 14),
                                }}
                                refreshControl={
                                    <RefreshControl
                                        refreshing={isRefreshing}
                                        onRefresh={() =>
                                            handleRefresh(true)
                                        }
                                        colors={[
                                            "#063C28",
                                            "#F28C28",
                                        ]}
                                        tintColor="#063C28"
                                    />
                                }
                            />
                        )}
                    </>
                )}
            </SafeAreaView>
        </View>
    );
}