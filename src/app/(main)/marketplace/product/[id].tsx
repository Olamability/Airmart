import ReviewsSection from '@/components/marketplace/ReviewsSection';
import { Ionicons } from '@expo/vector-icons';
import { Image as ExpoImage } from 'expo-image';
import {
    useFocusEffect,
    useLocalSearchParams,
    useRouter,
} from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Animated,
    NativeScrollEvent,
    NativeSyntheticEvent,
    ScrollView,
    Text,
    TouchableOpacity,
    useWindowDimensions,
    View,
} from 'react-native';
import {
    SafeAreaView,
    useSafeAreaInsets,
} from 'react-native-safe-area-context';

import { getAvatarUrl, getDetailImageUrl } from '@/services/sanity/image';

import MarketplaceHeader from '@/components/marketplace/MarketplaceHeader';
import {
    Badge,
    Button,
    EmptyState,
    PriceDisplay,
    QuantitySelector,
} from '@/components/ui';
import { getProductById } from '@/services/sanity/marketplaceService';
import { useCartActions } from '@/store/cartStore';
import { Product } from '@/types/marketplace';

const PRODUCT_REQUEST_TIMEOUT = 20000;

export default function ProductDetailsScreen() {
    const router = useRouter();

    // Expo Router parameters can be strings or arrays.
    const params = useLocalSearchParams<{
        id?: string | string[];
    }>();

    const productId = Array.isArray(params.id)
        ? params.id[0]
        : params.id;

    const { addToCart } = useCartActions();
    const insets = useSafeAreaInsets();
    const { width: SCREEN_WIDTH } = useWindowDimensions();

    const [product, setProduct] = useState<Product | null>(null);
    const [loadedProductId, setLoadedProductId] = useState<string | null>(
        null,
    );
    const [isLoading, setIsLoading] = useState(true);
    const [loadError, setLoadError] = useState(false);
    const [quantity, setQuantity] = useState(1);
    const [activeImageIndex, setActiveImageIndex] = useState(0);
    const [addedToast, setAddedToast] = useState(false);

    // Scroll-aware bottom bar animation state & refs.
    const [translateY] = useState(() => new Animated.Value(0));
    const [opacity] = useState(() => new Animated.Value(1));
    const isBarVisible = useRef(true);
    const [barVisibleState, setBarVisibleState] = useState(true);
    const lastOffsetY = useRef(0);

    // Show the bottom action bar.
    const showBar = useCallback(
        (force = false) => {
            if (isBarVisible.current && !force) return;

            isBarVisible.current = true;
            setBarVisibleState(true);

            Animated.parallel([
                Animated.timing(translateY, {
                    toValue: 0,
                    duration: 220,
                    useNativeDriver: true,
                }),
                Animated.timing(opacity, {
                    toValue: 1,
                    duration: 200,
                    useNativeDriver: true,
                }),
            ]).start();
        },
        [translateY, opacity],
    );

    // Hide the bottom action bar.
    const hideBar = useCallback(() => {
        if (!isBarVisible.current) return;

        isBarVisible.current = false;

        const targetDistance = 120 + Math.max(insets.bottom, 14);

        Animated.parallel([
            Animated.timing(translateY, {
                toValue: targetDistance,
                duration: 220,
                useNativeDriver: true,
            }),
            Animated.timing(opacity, {
                toValue: 0,
                duration: 200,
                useNativeDriver: true,
            }),
        ]).start(({ finished }) => {
            if (finished && !isBarVisible.current) {
                setBarVisibleState(false);
            }
        });
    }, [translateY, opacity, insets.bottom]);

    // Restore bar visibility whenever the screen regains focus.
    useFocusEffect(
        useCallback(() => {
            showBar(true);
        }, [showBar]),
    );

    // Load the product associated with the current route ID.
    useEffect(() => {
        let isActive = true;
        let timeoutId: ReturnType<typeof setTimeout> | undefined;

        async function loadProduct() {
            // Reset the screen whenever the route ID changes.
            setProduct(null);
            setLoadedProductId(null);
            setLoadError(false);
            setActiveImageIndex(0);
            setQuantity(1);
            setAddedToast(false);
            setIsLoading(true);

            lastOffsetY.current = 0;

            if (!productId || typeof productId !== 'string') {
                console.warn(
                    '[ProductDetails] Missing or invalid product route ID:',
                    params.id,
                );

                setIsLoading(false);
                return;
            }

            console.log(
                '[ProductDetails] Fetching product:',
                productId,
            );

            try {
                // Prevent an unresolved request from keeping the screen
                // in its loading state indefinitely.
                const timeoutPromise = new Promise<never>(
                    (_, reject) => {
                        timeoutId = setTimeout(() => {
                            reject(
                                new Error(
                                    `Product request timed out after ${PRODUCT_REQUEST_TIMEOUT / 1000} seconds.`,
                                ),
                            );
                        }, PRODUCT_REQUEST_TIMEOUT);
                    },
                );

                const fetchedProduct = await Promise.race([
                    getProductById(productId),
                    timeoutPromise,
                ]);

                if (!isActive) return;

                if (fetchedProduct) {
                    console.log(
                        '[ProductDetails] Product loaded:',
                        fetchedProduct._id,
                    );
                } else {
                    console.warn(
                        '[ProductDetails] Sanity returned no product for ID:',
                        productId,
                    );
                }

                setProduct(fetchedProduct);
                setLoadedProductId(productId);
            } catch (error) {
                if (!isActive) return;

                console.error(
                    '[ProductDetails] Product fetch failed:',
                    {
                        productId,
                        error,
                    },
                );

                setProduct(null);
                setLoadedProductId(productId);
                setLoadError(true);
            } finally {
                if (timeoutId) {
                    clearTimeout(timeoutId);
                }

                if (isActive) {
                    setIsLoading(false);
                }
            }
        }

        loadProduct();

        return () => {
            isActive = false;

            if (timeoutId) {
                clearTimeout(timeoutId);
            }
        };
    }, [productId, params.id]);

    // Handle vertical scrolling and bottom action bar visibility.
    const handleScroll = (
        event: NativeSyntheticEvent<NativeScrollEvent>,
    ) => {
        const {
            contentOffset,
            layoutMeasurement,
            contentSize,
        } = event.nativeEvent;

        const currentY = contentOffset.y;

        // Near the top: always show the action bar.
        if (currentY <= 40) {
            showBar();
            lastOffsetY.current = currentY;
            return;
        }

        // Near the bottom: always show the action bar.
        const isAtBottom =
            currentY + layoutMeasurement.height >=
            contentSize.height - 50;

        if (isAtBottom) {
            showBar();
            lastOffsetY.current = currentY;
            return;
        }

        // Detect scroll direction and ignore tiny movements.
        const deltaY = currentY - lastOffsetY.current;

        if (Math.abs(deltaY) < 12) {
            return;
        }

        if (deltaY > 12) {
            hideBar();
        } else if (deltaY < -12) {
            showBar();
        }

        if (currentY >= 0) {
            lastOffsetY.current = currentY;
        }
    };

    const handleMomentumScrollEnd = (
        event: NativeSyntheticEvent<NativeScrollEvent>,
    ) => {
        const {
            contentOffset,
            layoutMeasurement,
            contentSize,
        } = event.nativeEvent;

        const currentY = contentOffset.y;

        if (
            currentY <= 40 ||
            currentY + layoutMeasurement.height >=
            contentSize.height - 50
        ) {
            showBar();
        }

        if (currentY >= 0) {
            lastOffsetY.current = currentY;
        }
    };

    // Do not render a previous product while a new route ID is loading.
    if (
        isLoading ||
        (Boolean(productId) && loadedProductId !== productId)
    ) {
        return (
            <View className="flex-1 bg-canvas">
                <SafeAreaView
                    className="flex-1 bg-white"
                    edges={['top']}
                >
                    <MarketplaceHeader
                        title="Product Details"
                        showBack={true}
                        onBackPress={() => router.back()}
                    />

                    <View className="flex-1 items-center justify-center bg-canvas">
                        <ActivityIndicator
                            size="large"
                            color="#063C28"
                        />

                        <Text className="mt-2.5 text-[13px] font-semibold text-forest-muted">
                            Loading item details...
                        </Text>
                    </View>
                </SafeAreaView>
            </View>
        );
    }

    if (!product) {
        return (
            <View className="flex-1 bg-canvas">
                <SafeAreaView
                    className="flex-1 bg-white"
                    edges={['top']}
                >
                    <MarketplaceHeader
                        title="Product Details"
                        showBack={true}
                        onBackPress={() => router.back()}
                    />

                    <EmptyState
                        icon="alert-circle-outline"
                        title={
                            loadError
                                ? 'Unable to Load Product'
                                : 'Product Not Found'
                        }
                        description={
                            loadError
                                ? 'We could not retrieve this product. Please check your internet connection and try again.'
                                : 'This product is no longer available or does not belong to an approved merchant.'
                        }
                        actionLabel="Back to Marketplace"
                        onAction={() =>
                            router.replace(
                                '/(main)/marketplace' as any,
                            )
                        }
                        className="flex-1 bg-canvas"
                    />
                </SafeAreaView>
            </View>
        );
    }

    // ProductCard uses images[0] as its primary image.
    // Preserve the same ordering in the details gallery.
    const images = Array.from(
        new Set(
            (Array.isArray(product.images) ? product.images : [])
                .filter(
                    (uri): uri is string =>
                        typeof uri === 'string' &&
                        uri.trim().length > 0,
                ),
        ),
    );

    // Backward compatibility for older products.
    if (images.length === 0 && product.imageUrl) {
        images.push(product.imageUrl);
    }

    const discountedPrice =
        product.discount && product.discount > 0
            ? Math.round(
                product.price *
                (1 - product.discount / 100),
            )
            : product.price;

    const maxStock = product.stock || 1;
    const isOutOfStock = product.stock === 0;

    const handleIncrement = () => {
        if (quantity < maxStock) {
            setQuantity((previous) => previous + 1);
        }
    };

    const handleDecrement = () => {
        if (quantity > 1) {
            setQuantity((previous) => previous - 1);
        }
    };

    const handleAddToCart = () => {
        addToCart(product, quantity);
        setAddedToast(true);
        setTimeout(() => setAddedToast(false), 2000);
    };

    const handleBuyNow = () => {
        addToCart(product, quantity);
        router.push('/(main)/cart');
    };

    return (
        <View className="flex-1 bg-canvas">
            <SafeAreaView
                className="flex-1 bg-white"
                edges={['top']}
            >
                {/* Header */}
                <MarketplaceHeader
                    title="Product Details"
                    showBack={true}
                    onBackPress={() => router.back()}
                />

                <ScrollView
                    className="flex-1"
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={{
                        backgroundColor: '#E8EEE9',
                        paddingBottom:
                            80 + Math.max(insets.bottom, 14) + 24,
                    }}
                    onScroll={handleScroll}
                    onMomentumScrollEnd={handleMomentumScrollEnd}
                    scrollEventThrottle={16}
                >
                    {/* Product Image Gallery */}
                    <View
                        style={{
                            width: SCREEN_WIDTH,
                            height: SCREEN_WIDTH * 0.84,
                        }}
                        className="relative items-center justify-center bg-white"
                    >
                        {images.length > 0 ? (
                            <ScrollView
                                key={product._id}
                                horizontal
                                pagingEnabled
                                nestedScrollEnabled
                                directionalLockEnabled
                                showsHorizontalScrollIndicator={false}
                                bounces={false}
                                overScrollMode="never"
                                style={{
                                    width: SCREEN_WIDTH,
                                    flexGrow: 0,
                                    flexShrink: 0,
                                }}
                                contentContainerStyle={{
                                    flexDirection: 'row',
                                }}
                                onScroll={(event) => {
                                    const pageWidth =
                                        event.nativeEvent
                                            .layoutMeasurement.width ||
                                        SCREEN_WIDTH;

                                    const nextIndex = Math.round(
                                        event.nativeEvent
                                            .contentOffset.x /
                                        pageWidth,
                                    );

                                    const safeIndex = Math.max(
                                        0,
                                        Math.min(
                                            nextIndex,
                                            images.length - 1,
                                        ),
                                    );

                                    setActiveImageIndex(
                                        (currentIndex) =>
                                            currentIndex === safeIndex
                                                ? currentIndex
                                                : safeIndex,
                                    );
                                }}
                                scrollEventThrottle={16}
                            >
                                {images.map((imgUri, index) => {
                                    const detailUri = getDetailImageUrl(imgUri, 720);
                                    return (
                                        <ExpoImage
                                            key={`${imgUri}-${index}`}
                                            source={{ uri: detailUri }}
                                            style={{
                                                width: SCREEN_WIDTH,
                                                height:
                                                    SCREEN_WIDTH * 0.84,
                                                flexShrink: 0,
                                            }}
                                            contentFit="contain"
                                            transition={150}
                                            cachePolicy="memory-disk"
                                        />
                                    );
                                })}
                            </ScrollView>
                        ) : (
                            <View className="h-full w-full items-center justify-center bg-[#F4F6F4]">
                                <Ionicons
                                    name="image-outline"
                                    size={48}
                                    color="#A1A1AA"
                                />
                            </View>
                        )}

                        {/* Discount Badge */}
                        {product.discount &&
                            product.discount > 0 ? (
                            <View className="absolute left-4 top-3.5">
                                <Badge
                                    variant="discount"
                                    label={`-${product.discount}% OFF`}
                                />
                            </View>
                        ) : null}

                        {/* Gallery Pagination */}
                        {images.length > 1 ? (
                            <View className="absolute bottom-3 self-center flex-row gap-1.5 rounded-xl bg-black/30 px-2 py-1">
                                {images.map((_, index) => (
                                    <View
                                        key={index}
                                        className={`h-1.5 rounded-full ${activeImageIndex === index
                                            ? 'w-3.5 bg-white'
                                            : 'w-1.5 bg-white/50'
                                            }`}
                                    />
                                ))}
                            </View>
                        ) : null}
                    </View>

                    {/* Main Product Details */}
                    <View className="border-b border-border-light bg-white p-4">
                        {/* Status and Variant */}
                        <View className="mb-2 flex-row items-center gap-2">
                            <Badge
                                variant="neutral"
                                label={(
                                    product.variant || 'Standard'
                                ).toUpperCase()}
                                icon="pricetag-outline"
                            />

                            {product.status === 'hot' ? (
                                <Badge
                                    variant="hot"
                                    label="HOT DEAL"
                                    icon="flame"
                                />
                            ) : product.status === 'new' ? (
                                <Badge
                                    variant="new"
                                    label="NEW"
                                />
                            ) : null}
                        </View>

                        {/* Product Title */}
                        <Text className="mb-2.5 text-[19px] font-extrabold leading-6 text-dark">
                            {product.title}
                        </Text>

                        {/* Pricing */}
                        <View className="mb-2.5">
                            <PriceDisplay
                                price={discountedPrice}
                                originalPrice={
                                    product.discount &&
                                        product.discount > 0
                                        ? product.price
                                        : undefined
                                }
                                discount={product.discount}
                                showDiscountBadge={Boolean(
                                    product.discount &&
                                    product.discount > 0,
                                )}
                                size="lg"
                            />
                        </View>

                        {/* Stock Status */}
                        <View className="flex-row items-center gap-1.5 rounded-[10px] border border-border-light bg-surface-subtle px-2.5 py-1.5">
                            <Ionicons
                                name={
                                    isOutOfStock
                                        ? 'close-circle'
                                        : 'checkmark-circle'
                                }
                                size={15}
                                color={
                                    isOutOfStock
                                        ? '#E26D5C'
                                        : '#3B9C3C'
                                }
                            />

                            <Text
                                className={`text-xs font-bold ${isOutOfStock
                                    ? 'text-discount'
                                    : 'text-forest'
                                    }`}
                            >
                                {isOutOfStock
                                    ? 'Currently Out of Stock'
                                    : `In Stock: ${product.stock} units available (Ships in 24h)`}
                            </Text>
                        </View>
                    </View>

                    {/* Associated Vendor Storefront */}
                    {product.vendor ? (
                        <View className="mx-4 mt-3 rounded-2xl border border-border-light bg-white p-3 shadow-sm">
                            <View className="flex-row items-center justify-between">
                                <View className="h-11 w-11 items-center justify-center overflow-hidden rounded-full border border-border-subtle bg-surface-subtle">
                                    {product.vendor.logoUrl ? (
                                        <ExpoImage
                                            source={{
                                                uri: getAvatarUrl(product.vendor.logoUrl, 88),
                                            }}
                                            style={{ width: '100%', height: '100%' }}
                                            className="h-full w-full"
                                            contentFit="cover"
                                            transition={150}
                                            cachePolicy="memory-disk"
                                        />
                                    ) : (
                                        <Ionicons
                                            name="storefront"
                                            size={20}
                                            color="#063C28"
                                        />
                                    )}
                                </View>

                                <View className="flex-1 pl-2.5">
                                    <Text className="text-[10px] font-semibold uppercase text-dark-muted">
                                        Sold & Fulfilled by
                                    </Text>

                                    <View className="mt-0.5 flex-row items-center gap-1">
                                        <Text
                                            className="text-sm font-extrabold text-dark"
                                            numberOfLines={1}
                                        >
                                            {product.vendor.businessName}
                                        </Text>

                                        <Ionicons
                                            name="checkmark-circle"
                                            size={14}
                                            color="#3B9C3C"
                                        />
                                    </View>
                                </View>

                                <TouchableOpacity
                                    activeOpacity={0.8}
                                    onPress={() =>
                                        router.push(
                                            `/(main)/marketplace/vendor/${product.vendor?._id}` as any,
                                        )
                                    }
                                    className="flex-row items-center gap-0.5 rounded-xl bg-forest-soft px-2.5 py-1.5"
                                >
                                    <Text className="text-[11.5px] font-bold text-forest">
                                        Visit Store
                                    </Text>

                                    <Ionicons
                                        name="chevron-forward"
                                        size={12}
                                        color="#063C28"
                                    />
                                </TouchableOpacity>
                            </View>
                        </View>
                    ) : null}

                    {/* Product Description */}
                    <View className="mx-4 mt-3 rounded-2xl border border-border-light bg-white p-4">
                        <Text className="mb-2 text-[15px] font-extrabold text-forest">
                            Product Overview
                        </Text>

                        <Text className="text-[13px] leading-5 text-forest-muted">
                            {product.description ||
                                'No detailed description provided for this item. Authentic product sourced directly from approved vendor inventory.'}
                        </Text>
                    </View>
                    <ReviewsSection productId={product._id} />

                    {/* Trust Guarantees */}
                    <View className="mx-4 mt-3 flex-row items-center justify-around rounded-2xl border border-border-light bg-white py-3.5">
                        <View className="items-center gap-1">
                            <Ionicons
                                name="shield-checkmark"
                                size={18}
                                color="#063C28"
                            />
                            <Text className="text-[11px] font-bold text-forest">
                                100% Genuine
                            </Text>
                        </View>

                        <View className="items-center gap-1">
                            <Ionicons
                                name="refresh-outline"
                                size={18}
                                color="#063C28"
                            />
                            <Text className="text-[11px] font-bold text-forest">
                                Easy Returns
                            </Text>
                        </View>

                        <View className="items-center gap-1">
                            <Ionicons
                                name="flash-outline"
                                size={18}
                                color="#063C28"
                            />
                            <Text className="text-[11px] font-bold text-forest">
                                Swift Delivery
                            </Text>
                        </View>
                    </View>
                </ScrollView>

                {/* Added to Cart Toast */}
                {addedToast ? (
                    <View className="absolute top-[60px] z-[99] self-center flex-row items-center gap-2 rounded-full bg-[#063C28]/95 px-[18px] py-2.5 shadow-lg">
                        <Ionicons
                            name="checkmark-circle"
                            size={18}
                            color="#FFFFFF"
                        />

                        <Text className="text-[13px] font-bold text-white">
                            Added {quantity}{' '}
                            {quantity === 1 ? 'item' : 'items'} to cart!
                        </Text>
                    </View>
                ) : null}

                {/* Scroll-Aware Bottom Action Bar */}
                <Animated.View
                    pointerEvents={
                        barVisibleState ? 'auto' : 'none'
                    }
                    className="absolute bottom-0 left-0 right-0 z-50 flex-row items-center gap-2 border-t border-[#E6EBE6] bg-white px-4 pt-3 shadow-lg"
                    style={{
                        paddingBottom: Math.max(insets.bottom, 14),
                        transform: [{ translateY }],
                        opacity,
                    }}
                >
                    {/* Quantity Controls */}
                    <QuantitySelector
                        quantity={quantity}
                        onIncrement={handleIncrement}
                        onDecrement={handleDecrement}
                        min={1}
                        max={maxStock}
                        disabled={isOutOfStock}
                        size="md"
                    />

                    {/* Product Action Buttons */}
                    <View className="flex-1 flex-row items-center gap-2">
                        {/* Add to Cart */}
                        <Button
                            variant="accent"
                            size="md"
                            title="Add to Cart"
                            icon="cart-outline"
                            disabled={isOutOfStock}
                            onPress={handleAddToCart}
                            className="flex-1"
                        />

                        {/* Buy Now */}
                        <Button
                            variant="primary"
                            size="md"
                            title="Buy Now"
                            disabled={isOutOfStock}
                            onPress={handleBuyNow}
                            className="flex-1"
                        />
                    </View>
                </Animated.View>
            </SafeAreaView>
        </View>
    );
}
