
import { Ionicons } from '@expo/vector-icons';
import { Image as ExpoImage } from 'expo-image';
import { useRouter } from 'expo-router';
import React, { memo } from 'react';
import {
    Pressable,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';

import Badge from '@/components/ui/Badge';
import { getThumbnailUrl } from '@/services/sanity/image';
import { useCartActions } from '@/store/cartStore';
import { useWishlistStore } from '@/store/wishlistStore';
import type { Product } from '@/types/marketplace';

interface WishlistItemProps {
    product: Product;
}

function WishlistItem({ product }: WishlistItemProps) {
    const router = useRouter();

    const { addToCart } = useCartActions();
    const removeFromWishlist = useWishlistStore(
        (state) => state.removeFromWishlist
    );

    const discountedPrice =
        product.discount && product.discount > 0
            ? Math.round(product.price * (1 - product.discount / 100))
            : product.price;

    const isOutOfStock = product.stock <= 0;
    const isLowStock = product.stock > 0 && product.stock <= 5;

    const productImage = product.imageUrl || product.images?.[0];

    const handleProductPress = () => {
        router.push(`/(main)/marketplace/product/${product._id}` as any);
    };

    const handleRemove = () => {
        removeFromWishlist(product._id);
    };

    const handleAddToCart = () => {
        if (isOutOfStock) return;

        addToCart(product, 1);
    };

    return (
        <View style={styles.card}>
            <View className="flex-row gap-3">
                {/* Product Image */}
                <Pressable
                    onPress={handleProductPress}
                    accessibilityRole="button"
                    accessibilityLabel={`View ${product.title}`}
                    className="w-[104px] h-[112px] rounded-xl overflow-hidden bg-surface-subtle"
                >
                    {productImage ? (
                        <ExpoImage
                            source={{ uri: getThumbnailUrl(productImage, 220) }}
                            style={{ width: '100%', height: '100%' }}
                            className="w-full h-full"
                            contentFit="cover"
                            transition={150}
                            cachePolicy="memory-disk"
                        />
                    ) : (
                        <View className="flex-1 items-center justify-center bg-[#F4F6F4]">
                            <Ionicons
                                name="image-outline"
                                size={30}
                                color="#A1A1AA"
                            />
                        </View>
                    )}
                </Pressable>

                {/* Product Information */}
                <View className="flex-1 justify-between py-0.5">
                    <View>
                        {/* Vendor */}
                        <View className="flex-row items-center gap-1 mb-1">
                            <Ionicons
                                name="storefront"
                                size={11}
                                color="#063C28"
                            />

                            <Text
                                className="text-[10.5px] font-semibold text-forest-muted flex-1"
                                numberOfLines={1}
                            >
                                {product.vendor?.businessName || 'Verified Store'}
                            </Text>
                        </View>

                        {/* Title */}
                        <Pressable onPress={handleProductPress}>
                            <Text
                                className="text-[13px] font-bold text-dark leading-[18px]"
                                numberOfLines={2}
                            >
                                {product.title}
                            </Text>
                        </Pressable>

                        {/* Price */}
                        <View className="flex-row items-center flex-wrap gap-1.5 mt-1.5">
                            <Text className="text-[14px] font-extrabold text-forest">
                                ₦{discountedPrice.toLocaleString()}
                            </Text>

                            {product.discount && product.discount > 0 ? (
                                <>
                                    <Text className="text-[10px] text-dark-muted line-through">
                                        ₦{product.price.toLocaleString()}
                                    </Text>

                                    <Badge
                                        variant="discount"
                                        size="sm"
                                        label={`-${product.discount}%`}
                                    />
                                </>
                            ) : null}
                        </View>

                        {/* Stock Status */}
                        <View className="mt-1.5">
                            {isOutOfStock ? (
                                <Badge
                                    variant="danger"
                                    size="sm"
                                    label="Out of stock"
                                />
                            ) : isLowStock ? (
                                <Badge
                                    variant="warning"
                                    size="sm"
                                    label={`Only ${product.stock} left`}
                                />
                            ) : (
                                <Badge
                                    variant="success"
                                    size="sm"
                                    label="In stock"
                                />
                            )}
                        </View>
                    </View>

                    {/* Actions */}
                    <View className="flex-row items-center justify-between mt-2">
                        <TouchableOpacity
                            onPress={handleAddToCart}
                            disabled={isOutOfStock}
                            activeOpacity={0.8}
                            className={`flex-row items-center justify-center gap-1.5 px-3 py-2 rounded-lg ${isOutOfStock
                                    ? 'bg-[#CBD5E1]'
                                    : 'bg-accent'
                                }`}
                            accessibilityRole="button"
                            accessibilityLabel={`Add ${product.title} to cart`}
                        >
                            <Ionicons
                                name="cart-outline"
                                size={14}
                                color="#FFFFFF"
                            />

                            <Text className="text-white text-[11px] font-bold">
                                Add to Cart
                            </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            onPress={handleRemove}
                            activeOpacity={0.7}
                            className="w-8 h-8 rounded-full bg-[#FFF1F0] items-center justify-center"
                            accessibilityRole="button"
                            accessibilityLabel={`Remove ${product.title} from wishlist`}
                        >
                            <Ionicons
                                name="heart"
                                size={17}
                                color="#E26D5C"
                            />
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </View>
    );
}

export default memo(WishlistItem);

const styles = StyleSheet.create({
    card: {
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        padding: 12,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: '#E8EDE9',
        shadowColor: '#063C28',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04,
        shadowRadius: 6,
        elevation: 1,
    },
});
