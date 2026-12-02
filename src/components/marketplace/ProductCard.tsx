import { Ionicons } from '@expo/vector-icons';
import { Image as ExpoImage } from 'expo-image';
import { useRouter } from 'expo-router';
import React, { memo, useState } from 'react';
import {
    Pressable,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';

import Badge from '@/components/ui/Badge';
import StarRating from '@/components/ui/StarRating';
import { getCardImageUrl } from '@/services/sanity/image';
import { useCartActions } from '@/store/cartStore';
import { useWishlistStore } from '@/store/wishlistStore';
import type { Product } from '@/types/marketplace';

interface ProductCardProps {
    product: Product;
    onPress?: () => void;
    /** Average rating (1-5). Stars show only when rating and reviewCount are provided. */
    rating?: number;
    reviewCount?: number;
}

function ProductCard({
    product,
    onPress,
    rating,
    reviewCount,
}: ProductCardProps) {
    const router = useRouter();
    const { addToCart } = useCartActions();
    const [added, setAdded] = useState(false);

    const isFavorite = useWishlistStore((state) =>
        state.favoriteProduct.some((item) => item._id === product._id)
    );

    const toggleWishlist = useWishlistStore(
        (state) => state.toggleWishlist
    );

    const discountedPrice =
        product.discount && product.discount > 0
            ? Math.round(
                product.price * (1 - product.discount / 100)
            )
            : product.price;

    const isLowStock = product.stock > 0 && product.stock <= 5;
    const isOutOfStock = product.stock === 0;

    const hasReviews = Boolean(
        rating && reviewCount && reviewCount > 0
    );

    // Keep the card image consistent with the detail gallery.
    const productImage =
        product.images?.[0] || product.imageUrl || undefined;

    const handlePress = () => {
        if (onPress) {
            onPress();
            return;
        }

        router.push(
            `/(main)/marketplace/product/${product._id}` as any
        );
    };

    const handleAddToCart = () => {
        if (isOutOfStock) return;

        addToCart(product, 1);
        setAdded(true);

        setTimeout(() => {
            setAdded(false);
        }, 1200);
    };

    const handleWishlistToggle = () => {
        toggleWishlist(product);
    };

    return (
        <View className="mb-3.5 flex-1 overflow-hidden rounded-[18px] border border-border-light bg-white shadow-sm shadow-forest/5">

            {/* Product Image */}
            <View className="relative">
                <Pressable
                    onPress={handlePress}
                    accessibilityRole="button"
                    accessibilityLabel={`${product.title}, ₦${discountedPrice.toLocaleString()}`}
                    className="active:opacity-90"
                >
                    <View className="relative h-[142px] w-full items-center justify-center overflow-hidden bg-surface-subtle">
                        {productImage ? (
                            <ExpoImage
                                source={{ uri: getCardImageUrl(productImage, 360) }}
                                style={{ width: '100%', height: '100%' }}
                                className="h-full w-full"
                                contentFit="cover"
                                transition={150}
                                cachePolicy="memory-disk"
                            />
                        ) : (
                            <View className="h-full w-full items-center justify-center bg-[#F4F6F4]">
                                <Ionicons
                                    name="image-outline"
                                    size={32}
                                    color="#A1A1AA"
                                />
                            </View>
                        )}

                        {/* Discount Tag */}
                        {product.discount && product.discount > 0 ? (
                            <View className="absolute left-2 top-2">
                                <Badge
                                    variant="discount"
                                    size="sm"
                                    label={`-${product.discount}%`}
                                />
                            </View>
                        ) : null}

                        {/* Stock Status Tag */}
                        {isOutOfStock ? (
                            <View className="absolute bottom-2 left-2">
                                <Badge
                                    variant="danger"
                                    size="sm"
                                    label="Out of stock"
                                />
                            </View>
                        ) : isLowStock ? (
                            <View className="absolute bottom-2 left-2">
                                <Badge
                                    variant="warning"
                                    size="sm"
                                    label={`Only ${product.stock} left`}
                                />
                            </View>
                        ) : product.status === 'new' ? (
                            <View className="absolute bottom-2 left-2">
                                <Badge
                                    variant="primary"
                                    size="sm"
                                    label="NEW"
                                />
                            </View>
                        ) : null}
                    </View>
                </Pressable>

                {/* Wishlist Button */}
                <TouchableOpacity
                    activeOpacity={0.75}
                    onPress={handleWishlistToggle}
                    className="absolute right-[9px] top-[9px] h-[34px] w-[34px] items-center justify-center rounded-full bg-white shadow-md shadow-black/10"
                    accessibilityRole="button"
                    accessibilityLabel={
                        isFavorite
                            ? `Remove ${product.title} from wishlist`
                            : `Add ${product.title} to wishlist`
                    }
                >
                    <Ionicons
                        name={isFavorite ? 'heart' : 'heart-outline'}
                        size={19}
                        color={isFavorite ? '#E26D5C' : '#063C28'}
                    />
                </TouchableOpacity>
            </View>

            {/* Product Details */}
            <Pressable
                onPress={handlePress}
                accessibilityRole="button"
                accessibilityLabel={`View ${product.title}`}
            >
                <View className="px-2.5 pt-2.5">

                    {/* Vendor Identity */}
                    <View className="mb-1 flex-row items-center gap-1">
                        <Ionicons
                            name="storefront"
                            size={11}
                            color="#063C28"
                        />

                        <Text
                            className="flex-1 text-[10.5px] font-semibold text-forest-muted"
                            numberOfLines={1}
                        >
                            {product.vendor?.businessName || 'Verified Store'}
                        </Text>

                        <Ionicons
                            name="checkmark-circle"
                            size={11}
                            color="#3B9C3C"
                        />
                    </View>

                    {/* Product Title */}
                    <Text
                        className={`min-h-[34px] text-[13px] font-bold leading-[17px] text-dark ${hasReviews ? 'mb-1' : 'mb-2'}`}
                        numberOfLines={2}
                    >
                        {product.title}
                    </Text>

                    {/* Rating (only when review data exists) */}
                    {hasReviews ? (
                        <View className="mb-1.5 flex-row items-center gap-1">
                            <StarRating rating={rating!} size={10} />
                            <Text className="text-[10px] font-semibold text-dark-muted">
                                {rating!.toFixed(1)} ({reviewCount})
                            </Text>
                        </View>
                    ) : null}
                </View>
            </Pressable>

            {/* Price and Add to Cart */}
            <View className="mt-auto flex-row items-end justify-between px-2.5 pb-2.5 pt-1">

                {/* Product Pricing */}
                <Pressable
                    onPress={handlePress}
                    accessibilityRole="button"
                    accessibilityLabel={`View ${product.title}`}
                    className="mr-1 flex-1 justify-end"
                >
                    {product.discount && product.discount > 0 ? (
                        <Text
                            className="text-[10px] font-medium leading-[13px] text-dark-muted line-through"
                            numberOfLines={1}
                        >
                            ₦{product.price.toLocaleString()}
                        </Text>
                    ) : null}

                    <Text
                        className="text-[13.5px] font-extrabold leading-[17px] tracking-tight text-forest"
                        numberOfLines={1}
                    >
                        ₦{discountedPrice.toLocaleString()}
                    </Text>
                </Pressable>

                {/* Add to Cart */}
                <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={handleAddToCart}
                    disabled={isOutOfStock}
                    className={`h-[32px] w-[32px] shrink-0 items-center justify-center rounded-full shadow-sm shadow-accent/25 ${added
                        ? 'bg-green'
                        : isOutOfStock
                            ? 'bg-[#CBD5E1]'
                            : 'bg-accent'
                        }`}
                    accessibilityRole="button"
                    accessibilityLabel={`Add ${product.title} to cart`}
                    accessibilityState={{
                        disabled: isOutOfStock,
                    }}
                >
                    <Ionicons
                        name={added ? 'checkmark' : 'add'}
                        size={16}
                        color="#FFFFFF"
                    />
                </TouchableOpacity>
            </View>
        </View>
    );
}

export default memo(ProductCard);