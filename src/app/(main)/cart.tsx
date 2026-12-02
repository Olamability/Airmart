
import { Ionicons } from "@expo/vector-icons";
import { Image as ExpoImage } from "expo-image";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useRef, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    AppState,
    Platform,
    ScrollView,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import {
    SafeAreaView,
    useSafeAreaInsets,
} from "react-native-safe-area-context";

import {
    Badge,
    Button,
    EmptyState,
    PriceDisplay,
    QuantitySelector,
} from "@/components/ui";
import { getCartProductAvailability } from "@/services/sanity/cartAvailabilityService";
import { getThumbnailUrl } from "@/services/sanity/image";
import { useCart, useCartStore } from "@/store/cartStore";
import { CartItem } from "@/types/marketplace";

export default function CartScreen() {
    const router = useRouter();
    const insets = useSafeAreaInsets();

    const {
        items,
        isHydrated,
        totalItems,
        subtotal,
        totalDiscount,
        total,
        vendorGroups,
        updateQuantity,
        removeFromCart,
        clearCart,
    } = useCart();

    const [isRefreshingAvailability, setIsRefreshingAvailability] =
        useState(false);

    const [availabilityError, setAvailabilityError] =
        useState<string | null>(null);

    const refreshInProgress = useRef(false);
    const isScreenActive = useRef(false);

    // ----------------------------------------------------
    // STOCK / AVAILABILITY REFRESH
    // ----------------------------------------------------

    const refreshAvailability = useCallback(async () => {
        if (refreshInProgress.current) {
            return;
        }

        const currentItems = useCartStore.getState().items;

        const productIds = Array.from(
            new Set(
                currentItems
                    .map((item) => item.product._id)
                    .filter(Boolean),
            ),
        );

        if (productIds.length === 0) {
            setAvailabilityError(null);
            return;
        }

        refreshInProgress.current = true;

        if (isScreenActive.current) {
            setIsRefreshingAvailability(true);
        }

        try {
            const latestAvailability =
                await getCartProductAvailability(productIds);

            useCartStore
                .getState()
                .refreshProductAvailability(
                    productIds,
                    latestAvailability,
                );

            if (isScreenActive.current) {
                setAvailabilityError(null);
            }
        } catch (error) {
            console.warn(
                "[Cart] Unable to refresh product availability:",
                error,
            );

            if (isScreenActive.current) {
                setAvailabilityError(
                    "We couldn't refresh product availability. Please try again before checkout.",
                );
            }
        } finally {
            refreshInProgress.current = false;

            if (isScreenActive.current) {
                setIsRefreshingAvailability(false);
            }
        }
    }, []);

    /**
     * Refresh when entering the cart and whenever the app returns
     * to the foreground while this screen is active.
     */
    useFocusEffect(
        useCallback(() => {
            isScreenActive.current = true;

            void refreshAvailability();

            const subscription = AppState.addEventListener(
                "change",
                (nextState) => {
                    if (nextState === "active") {
                        void refreshAvailability();
                    }
                },
            );

            return () => {
                isScreenActive.current = false;
                subscription.remove();
            };
        }, [refreshAvailability]),
    );

    // ----------------------------------------------------
    // CART VALIDATION
    // ----------------------------------------------------

    const unavailableItems = items.filter(
        (item) =>
            !Number.isFinite(item.product.stock) ||
            item.product.stock <= 0,
    );

    const quantityExceededItems = items.filter(
        (item) =>
            item.product.stock > 0 &&
            item.quantity > item.product.stock,
    );

    const hasInvalidItems =
        unavailableItems.length > 0 ||
        quantityExceededItems.length > 0;

    const canCheckout =
        items.length > 0 &&
        !hasInvalidItems &&
        !isRefreshingAvailability;

    // The cart does not apply delivery charges.
    // The server determines any applicable delivery fee.
    const estimatedTotal = Math.max(0, total);

    // ----------------------------------------------------
    // NAVIGATION
    // ----------------------------------------------------

    const handleGoBack = () => {
        if (router.canGoBack()) {
            router.back();
            return;
        }

        router.replace("/(main)/home");
    };

    // ----------------------------------------------------
    // CART ACTIONS
    // ----------------------------------------------------

    const handleClearCart = () => {
        if (items.length === 0) return;

        if (Platform.OS === "web") {
            if (
                typeof window !== "undefined" &&
                window.confirm(
                    "Are you sure you want to remove all items from your cart?",
                )
            ) {
                clearCart();
            }

            return;
        }

        Alert.alert(
            "Clear Cart",
            "Are you sure you want to remove all items from your cart?",
            [
                {
                    text: "Cancel",
                    style: "cancel",
                },
                {
                    text: "Clear All",
                    style: "destructive",
                    onPress: clearCart,
                },
            ],
            {
                cancelable: true,
            },
        );
    };

    const handleProceedToCheckout = () => {
        if (isRefreshingAvailability) {
            return;
        }

        if (items.length === 0) {
            return;
        }

        if (hasInvalidItems) {
            const message =
                "Some products are unavailable or have quantities above the current stock. Please review your cart before continuing.";

            if (Platform.OS === "web") {
                if (typeof window !== "undefined") {
                    window.alert(message);
                }
            } else {
                Alert.alert("Review Your Cart", message);
            }

            return;
        }

        router.push("/(main)/checkout");
    };

    const handleExploreCategory = (category: string) => {
        router.push({
            pathname: "/(main)/marketplace",
            params: { category },
        } as any);
    };

    // ----------------------------------------------------
    // HYDRATION STATE
    // ----------------------------------------------------

    if (!isHydrated) {
        return (
            <View className="flex-1 bg-[#F6F8F6]">
                <SafeAreaView
                    className="flex-1 bg-white"
                    edges={["top"]}
                >
                    <View className="h-14 flex-row items-center justify-between border-b border-[#EAEFEA] bg-white px-4">
                        <TouchableOpacity
                            onPress={handleGoBack}
                            className="h-9 w-9 items-center justify-center rounded-full bg-[#F3F6F3]"
                            accessibilityLabel="Go back"
                            accessibilityRole="button"
                        >
                            <Ionicons
                                name="chevron-back"
                                size={20}
                                color="#063C28"
                            />
                        </TouchableOpacity>

                        <Text className="text-[17px] font-extrabold tracking-tight text-[#063C28]">
                            Shopping Cart
                        </Text>

                        <View className="w-9" />
                    </View>

                    <View className="flex-1 items-center justify-center">
                        <ActivityIndicator
                            size="large"
                            color="#063C28"
                        />

                        <Text className="mt-3 text-xs font-medium text-[#737B73]">
                            Loading your cart...
                        </Text>
                    </View>
                </SafeAreaView>
            </View>
        );
    }

    // ----------------------------------------------------
    // EMPTY CART
    // ----------------------------------------------------

    if (items.length === 0) {
        return (
            <View className="flex-1 bg-[#F6F8F6]">
                <SafeAreaView
                    className="flex-1 bg-white"
                    edges={["top"]}
                >
                    <View className="h-14 flex-row items-center justify-between border-b border-[#EAEFEA] bg-white px-4">
                        <TouchableOpacity
                            onPress={handleGoBack}
                            className="h-9 w-9 items-center justify-center rounded-full bg-[#F3F6F3]"
                            accessibilityLabel="Go back"
                            accessibilityRole="button"
                        >
                            <Ionicons
                                name="chevron-back"
                                size={20}
                                color="#063C28"
                            />
                        </TouchableOpacity>

                        <Text className="text-[17px] font-extrabold tracking-tight text-[#063C28]">
                            Shopping Cart
                        </Text>

                        <View className="w-9" />
                    </View>

                    <ScrollView
                        className="flex-1 bg-[#F6F8F6]"
                        contentContainerStyle={{
                            flexGrow: 1,
                            paddingBottom: 40,
                        }}
                        showsVerticalScrollIndicator={false}
                    >
                        <EmptyState
                            icon="cart-outline"
                            title="Your cart is empty"
                            description="Discover thousands of products from certified merchants and verified stores across Nigeria."
                            actionLabel="Explore Marketplace"
                            onAction={() =>
                                router.push(
                                    "/(main)/marketplace" as any,
                                )
                            }
                            className="pt-10"
                        >
                            <View className="mt-8 w-full border-t border-[#EAEFEA] px-4 pt-6">
                                <Text className="mb-3 text-center text-[11px] font-extrabold uppercase tracking-wider text-[#737B73]">
                                    Popular Departments
                                </Text>

                                <View className="flex-row flex-wrap justify-center gap-2">
                                    <TouchableOpacity
                                        activeOpacity={0.8}
                                        className="flex-row items-center gap-1.5 rounded-full border border-[#D5E2D7] bg-[#F1F6F2] px-3.5 py-2"
                                        onPress={() =>
                                            handleExploreCategory("groceries")
                                        }
                                    >
                                        <Ionicons
                                            name="leaf-outline"
                                            size={15}
                                            color="#063C28"
                                        />
                                        <Text className="text-xs font-bold text-[#063C28]">
                                            Fresh Groceries
                                        </Text>
                                    </TouchableOpacity>

                                    <TouchableOpacity
                                        activeOpacity={0.8}
                                        className="flex-row items-center gap-1.5 rounded-full border border-[#D5E2D7] bg-[#F1F6F2] px-3.5 py-2"
                                        onPress={() =>
                                            handleExploreCategory("gadget")
                                        }
                                    >
                                        <Ionicons
                                            name="phone-portrait-outline"
                                            size={15}
                                            color="#063C28"
                                        />
                                        <Text className="text-xs font-bold text-[#063C28]">
                                            Gadgets & Tech
                                        </Text>
                                    </TouchableOpacity>

                                    <TouchableOpacity
                                        activeOpacity={0.8}
                                        className="flex-row items-center gap-1.5 rounded-full border border-[#D5E2D7] bg-[#F1F6F2] px-3.5 py-2"
                                        onPress={() =>
                                            handleExploreCategory("appliances")
                                        }
                                    >
                                        <Ionicons
                                            name="home-outline"
                                            size={15}
                                            color="#063C28"
                                        />
                                        <Text className="text-xs font-bold text-[#063C28]">
                                            Appliances
                                        </Text>
                                    </TouchableOpacity>

                                    <TouchableOpacity
                                        activeOpacity={0.8}
                                        className="flex-row items-center gap-1.5 rounded-full border border-[#FED7AA] bg-[#FFF7ED] px-3.5 py-2"
                                        onPress={() =>
                                            router.push(
                                                "/(main)/marketplace/vendors" as any,
                                            )
                                        }
                                    >
                                        <Ionicons
                                            name="storefront-outline"
                                            size={15}
                                            color="#F28C28"
                                        />
                                        <Text className="text-xs font-bold text-[#8A3E08]">
                                            Certified Stores
                                        </Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        </EmptyState>
                    </ScrollView>
                </SafeAreaView>
            </View>
        );
    }

    // ----------------------------------------------------
    // CART WITH ITEMS
    // ----------------------------------------------------

    return (
        <View className="flex-1 bg-[#F6F8F6]">
            <SafeAreaView
                className="flex-1 bg-white"
                edges={["top"]}
            >
                {/* HEADER */}

                <View className="h-14 flex-row items-center justify-between border-b border-[#EAEFEA] bg-white px-4">
                    <TouchableOpacity
                        onPress={handleGoBack}
                        className="h-9 w-9 items-center justify-center rounded-full bg-[#F3F6F3]"
                        accessibilityLabel="Go back"
                        accessibilityRole="button"
                    >
                        <Ionicons
                            name="chevron-back"
                            size={20}
                            color="#063C28"
                        />
                    </TouchableOpacity>

                    <View className="items-center">
                        <Text className="text-[17px] font-extrabold tracking-tight text-[#063C28]">
                            Shopping Cart
                        </Text>

                        <Text className="mt-0.5 text-[11px] text-[#71717A]">
                            {totalItems}{" "}
                            {totalItems === 1 ? "item" : "items"}{" "}
                            from {vendorGroups.length}{" "}
                            {vendorGroups.length === 1
                                ? "store"
                                : "stores"}
                        </Text>
                    </View>

                    <TouchableOpacity
                        onPress={handleClearCart}
                        activeOpacity={0.7}
                        className="flex-row items-center gap-1 rounded-lg px-2 py-2"
                        accessibilityLabel="Clear cart"
                        accessibilityRole="button"
                    >
                        <Ionicons
                            name="trash-outline"
                            size={16}
                            color="#E26D5C"
                        />

                        <Text className="text-xs font-bold text-[#E26D5C]">
                            Clear
                        </Text>
                    </TouchableOpacity>
                </View>

                {/* SCROLLABLE CONTENT */}

                <ScrollView
                    className="flex-1 bg-[#F6F8F6]"
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={{
                        paddingBottom:
                            80 +
                            Math.max(insets.bottom, 14) +
                            24,
                    }}
                >
                    {/* AVAILABILITY STATUS */}

                    {isRefreshingAvailability && (
                        <View className="mx-4 mt-3 flex-row items-center gap-2 rounded-xl border border-[#D5E2D7] bg-white p-3">
                            <ActivityIndicator
                                size="small"
                                color="#063C28"
                            />

                            <Text className="flex-1 text-xs font-semibold text-[#063C28]">
                                Checking the latest product availability...
                            </Text>
                        </View>
                    )}

                    {availabilityError && (
                        <View className="mx-4 mt-3 flex-row items-center gap-2 rounded-xl border border-[#FED7AA] bg-[#FFF7ED] p-3">
                            <Ionicons
                                name="warning-outline"
                                size={18}
                                color="#C2410C"
                            />

                            <Text className="flex-1 text-xs leading-5 text-[#9A3412]">
                                {availabilityError}
                            </Text>

                            <TouchableOpacity
                                onPress={() => void refreshAvailability()}
                                disabled={isRefreshingAvailability}
                                className="rounded-lg bg-white px-3 py-2"
                            >
                                <Text className="text-xs font-bold text-[#9A3412]">
                                    Retry
                                </Text>
                            </TouchableOpacity>
                        </View>
                    )}

                    {/* INVALID CART NOTICE */}

                    {hasInvalidItems && (
                        <View className="mx-4 mt-3 flex-row gap-2.5 rounded-2xl border border-[#FECACA] bg-[#FEF2F2] p-3.5">
                            <Ionicons
                                name="alert-circle"
                                size={19}
                                color="#DC2626"
                            />

                            <View className="flex-1">
                                <Text className="text-[13px] font-extrabold text-[#991B1B]">
                                    Review your cart
                                </Text>

                                <Text className="mt-1 text-xs leading-5 text-[#991B1B]">
                                    {unavailableItems.length > 0
                                        ? `${unavailableItems.length} product(s) are currently unavailable. `
                                        : ""}
                                    {quantityExceededItems.length > 0
                                        ? `${quantityExceededItems.length} product(s) have quantities above available stock. `
                                        : ""}
                                    Remove unavailable products or reduce quantities before checkout.
                                </Text>
                            </View>
                        </View>
                    )}

                    {/* MULTI-VENDOR BANNER */}

                    <View className="mx-4 mt-3 flex-row gap-2.5 rounded-2xl border border-[#C7E4CE] bg-[#EAF5EE] p-3.5">
                        <View className="mt-0.5 h-6 w-6 items-center justify-center rounded-full bg-[#063C28]/10">
                            <Ionicons
                                name="information-circle"
                                size={16}
                                color="#063C28"
                            />
                        </View>

                        <View className="flex-1">
                            <Text className="text-[13px] font-bold text-[#063C28]">
                                Multi-Vendor Direct Dispatch
                            </Text>

                            <Text className="mt-0.5 text-xs leading-4 text-[#556D5C]">
                                Items from different merchants will be
                                fulfilled and verified independently for
                                maximum freshness and reliability.
                            </Text>
                        </View>
                    </View>

                    {/* VENDOR GROUPS */}

                    {vendorGroups.map((group) => (
                        <View
                            key={group.vendorId}
                            className="mx-4 mt-3 rounded-2xl border border-[#E6EBE6] bg-white p-3.5 shadow-sm"
                        >
                            {/* VENDOR HEADER */}

                            <View className="flex-row items-center justify-between border-b border-[#F0F4F0] pb-2.5">
                                <View className="flex-1 flex-row items-center gap-2">
                                    <View className="h-7 w-7 items-center justify-center rounded-lg bg-[#EAF5EE]">
                                        <Ionicons
                                            name="storefront"
                                            size={14}
                                            color="#063C28"
                                        />
                                    </View>

                                    <View className="flex-shrink">
                                        <Text
                                            className="text-sm font-extrabold text-[#151515]"
                                            numberOfLines={1}
                                        >
                                            {group.vendorName}
                                        </Text>

                                        <View className="mt-0.5">
                                            <Badge
                                                variant="verified"
                                                label="APPROVED SELLER"
                                                icon="shield-checkmark"
                                            />
                                        </View>
                                    </View>
                                </View>

                                {group.vendorId !== "direct" && (
                                    <TouchableOpacity
                                        activeOpacity={0.7}
                                        onPress={() =>
                                            router.push(
                                                `/(main)/marketplace/vendor/${group.vendorId}` as any,
                                            )
                                        }
                                        className="flex-row items-center gap-0.5 rounded-xl bg-[#EAF5EE] px-2.5 py-1.5"
                                    >
                                        <Text className="text-[11px] font-bold text-[#063C28]">
                                            Visit Store
                                        </Text>

                                        <Ionicons
                                            name="chevron-forward"
                                            size={12}
                                            color="#063C28"
                                        />
                                    </TouchableOpacity>
                                )}
                            </View>

                            {/* VENDOR PRODUCTS */}

                            <View className="divide-y divide-[#F0F4F0]">
                                {group.items.map((cartItem: CartItem) => {
                                    const {
                                        product,
                                        quantity,
                                    } = cartItem;

                                    const hasDiscount =
                                        Boolean(
                                            product.discount &&
                                            product.discount > 0,
                                        );

                                    const discountedPrice =
                                        hasDiscount
                                            ? Math.round(
                                                product.price *
                                                (1 - product.discount! / 100),
                                            )
                                            : product.price;

                                    const stock =
                                        Number.isFinite(product.stock)
                                            ? Math.max(0, product.stock)
                                            : 0;

                                    const isUnavailable = stock <= 0;
                                    const exceedsStock =
                                        stock > 0 && quantity > stock;

                                    const isLowStock =
                                        stock > 0 && stock <= 5;

                                    const imageUri =
                                        product.imageUrl ||
                                        product.images?.[0];

                                    return (
                                        <View
                                            key={`${product._id}-${cartItem.selectedVariant || ""}`}
                                            className="flex-row gap-3 py-3"
                                        >
                                            {/* PRODUCT IMAGE */}

                                            <TouchableOpacity
                                                activeOpacity={0.8}
                                                onPress={() =>
                                                    router.push(
                                                        `/(main)/marketplace/product/${product._id}` as any,
                                                    )
                                                }
                                                className="relative h-20 w-20 items-center justify-center overflow-hidden rounded-xl border border-[#E6EBE6] bg-[#F4F6F4]"
                                            >
                                                {imageUri ? (
                                                    <ExpoImage
                                                        source={{
                                                            uri: getThumbnailUrl(imageUri, 160),
                                                        }}
                                                        style={{ width: '100%', height: '100%' }}
                                                        className="h-full w-full"
                                                        contentFit="cover"
                                                        transition={150}
                                                        cachePolicy="memory-disk"
                                                    />
                                                ) : (
                                                    <Ionicons
                                                        name="image-outline"
                                                        size={24}
                                                        color="#A1A1AA"
                                                    />
                                                )}

                                                {hasDiscount && (
                                                    <View className="absolute left-1 top-1">
                                                        <Badge
                                                            variant="discount"
                                                            label={`-${product.discount}%`}
                                                        />
                                                    </View>
                                                )}
                                            </TouchableOpacity>

                                            {/* PRODUCT DETAILS */}

                                            <View className="flex-1 justify-between">
                                                <View>
                                                    <View className="flex-row items-start justify-between gap-1">
                                                        <TouchableOpacity
                                                            activeOpacity={0.8}
                                                            onPress={() =>
                                                                router.push(
                                                                    `/(main)/marketplace/product/${product._id}` as any,
                                                                )
                                                            }
                                                            className="flex-1"
                                                        >
                                                            <Text
                                                                className="text-[13.5px] font-bold leading-4 text-[#151515]"
                                                                numberOfLines={2}
                                                            >
                                                                {product.title}
                                                            </Text>
                                                        </TouchableOpacity>

                                                        <TouchableOpacity
                                                            onPress={() =>
                                                                removeFromCart(
                                                                    product._id,
                                                                    cartItem.selectedVariant,
                                                                )
                                                            }
                                                            activeOpacity={0.7}
                                                            className="h-8 w-8 items-center justify-center rounded-lg"
                                                            accessibilityLabel={`Remove ${product.title}`}
                                                            accessibilityRole="button"
                                                        >
                                                            <Ionicons
                                                                name="trash-outline"
                                                                size={15}
                                                                color="#A1A1AA"
                                                            />
                                                        </TouchableOpacity>
                                                    </View>

                                                    {product.variant && (
                                                        <View className="mt-1 self-start">
                                                            <Badge
                                                                variant="neutral"
                                                                label={product.variant.toUpperCase()}
                                                            />
                                                        </View>
                                                    )}

                                                    {isUnavailable && (
                                                        <Text className="mt-1 text-[11px] font-extrabold text-[#DC2626]">
                                                            Currently unavailable
                                                        </Text>
                                                    )}

                                                    {exceedsStock && (
                                                        <Text className="mt-1 text-[11px] font-extrabold text-[#DC2626]">
                                                            Only {stock} available. Reduce quantity to continue.
                                                        </Text>
                                                    )}

                                                    {!isUnavailable &&
                                                        !exceedsStock &&
                                                        isLowStock && (
                                                            <Text className="mt-1 text-[11px] font-bold text-[#E26D5C]">
                                                                Only {stock} left in stock!
                                                            </Text>
                                                        )}
                                                </View>

                                                {/* PRICE AND QUANTITY */}

                                                <View className="mt-2 flex-row items-center justify-between">
                                                    <PriceDisplay
                                                        price={discountedPrice}
                                                        originalPrice={
                                                            hasDiscount
                                                                ? product.price
                                                                : undefined
                                                        }
                                                        size="sm"
                                                    />

                                                    {isUnavailable ? (
                                                        <Text className="text-xs font-semibold text-[#71717A]">
                                                            Qty: {quantity}
                                                        </Text>
                                                    ) : (
                                                        <QuantitySelector
                                                            quantity={quantity}
                                                            onIncrement={() =>
                                                                updateQuantity(
                                                                    product._id,
                                                                    quantity + 1,
                                                                    cartItem.selectedVariant,
                                                                )
                                                            }
                                                            onDecrement={() =>
                                                                updateQuantity(
                                                                    product._id,
                                                                    quantity - 1,
                                                                    cartItem.selectedVariant,
                                                                )
                                                            }
                                                            min={1}
                                                            max={stock}
                                                            size="sm"
                                                            showTrashOnMin
                                                        />
                                                    )}
                                                </View>
                                            </View>
                                        </View>
                                    );
                                })}
                            </View>

                            {/* VENDOR SUBTOTAL */}

                            <View className="mt-2 flex-row items-center justify-between border-t border-[#F0F4F0] pt-2.5">
                                <Text className="text-xs font-semibold text-[#71717A]">
                                    Store Subtotal:
                                </Text>

                                <Text className="text-sm font-extrabold text-[#063C28]">
                                    ₦
                                    {Math.round(
                                        group.vendorTotal,
                                    ).toLocaleString()}
                                </Text>
                            </View>
                        </View>
                    ))}

                    {/* ORDER SUMMARY */}

                    <View className="mx-4 mt-3 rounded-2xl border border-[#E6EBE6] bg-white p-4 shadow-sm">
                        <Text className="mb-3 text-[15px] font-extrabold text-[#063C28]">
                            Order Summary
                        </Text>

                        <View className="mb-2 flex-row items-center justify-between">
                            <Text className="text-[13px] text-[#71717A]">
                                Cart Subtotal
                            </Text>

                            <Text className="text-[13px] font-bold text-[#151515]">
                                ₦{subtotal.toLocaleString()}
                            </Text>
                        </View>

                        {totalDiscount > 0 && (
                            <View className="mb-2 flex-row items-center justify-between">
                                <Text className="text-[13px] text-[#71717A]">
                                    Merchant Discounts
                                </Text>

                                <Text className="text-[13px] font-bold text-[#16A34A]">
                                    -₦
                                    {Math.round(
                                        totalDiscount,
                                    ).toLocaleString()}
                                </Text>
                            </View>
                        )}

                        <View className="my-2.5 border-t border-[#F0F4F0]" />

                        <View className="flex-row items-center justify-between">
                            <View>
                                <Text className="text-sm font-extrabold text-[#151515]">
                                    Estimated Total
                                </Text>

                                <Text className="text-[11px] text-[#A1A1AA]">
                                    Before any applicable delivery charges
                                </Text>
                            </View>

                            <Text className="text-lg font-black text-[#063C28]">
                                ₦{estimatedTotal.toLocaleString()}
                            </Text>
                        </View>

                        <Text className="mt-2.5 text-[10.5px] leading-4 text-[#A1A1AA]">
                            Unavailable products and quantities above current
                            stock are excluded from this estimate. Final
                            prices, stock and delivery charges are verified
                            by the server at checkout.
                        </Text>
                    </View>

                    {/* TRUST INDICATORS */}

                    <View className="mx-4 mt-3 flex-row items-center justify-around rounded-2xl border border-[#E6EBE6] bg-white py-3">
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
                                Verified Dispatch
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

                {/* STICKY CHECKOUT BAR */}

                <View
                    className="absolute bottom-0 left-0 right-0 z-50 flex-row items-center gap-3 border-t border-[#E6EBE6] bg-white px-4 pt-3 shadow-lg"
                    style={{
                        paddingBottom: Math.max(
                            insets.bottom,
                            14,
                        ),
                    }}
                >
                    <View className="flex-1">
                        <Text className="text-[10px] font-semibold uppercase text-[#737B73]">
                            Estimated Total
                        </Text>

                        <Text className="text-xl font-black text-[#063C28]">
                            ₦{estimatedTotal.toLocaleString()}
                        </Text>
                    </View>

                    <Button
                        variant="accent"
                        size="md"
                        title={
                            isRefreshingAvailability
                                ? "Checking Stock..."
                                : hasInvalidItems
                                    ? "Review Your Cart"
                                    : "Proceed to Checkout"
                        }
                        icon="arrow-forward"
                        iconPosition="right"
                        onPress={handleProceedToCheckout}
                        disabled={!canCheckout}
                        className="flex-1"
                    />
                </View>
            </SafeAreaView>
        </View>
    );
}
