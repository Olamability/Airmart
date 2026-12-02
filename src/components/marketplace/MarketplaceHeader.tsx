
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { selectTotalItems, useCartStore } from '@/store/cartStore';
import { useWishlistStore } from '@/store/wishlistStore';

interface MarketplaceHeaderProps {
    title?: string;
    showBack?: boolean;
    onBackPress?: () => void;
    onSearchPress?: () => void;
}

export default function MarketplaceHeader({
    title = 'Marketplace',
    showBack = true,
    onBackPress,
    onSearchPress,
}: MarketplaceHeaderProps) {
    const router = useRouter();

    const totalItems = useCartStore(selectTotalItems);

    const wishlistCount = useWishlistStore(
        (state) => state.favoriteProduct.length
    );

    const handleBack = () => {
        if (onBackPress) {
            onBackPress();
        } else if (router.canGoBack()) {
            router.back();
        } else {
            router.replace('/(main)/home');
        }
    };

    return (
        <View className="h-[54px] flex-row items-center justify-between px-4 bg-white">
            {/* Left Action / Back Button */}
            <View className="w-11 items-start">
                {showBack ? (
                    <TouchableOpacity
                        activeOpacity={0.75}
                        onPress={handleBack}
                        style={styles.circleShadow}
                        className="w-10 h-10 rounded-full bg-white border border-border-subtle items-center justify-center"
                        accessibilityRole="button"
                        accessibilityLabel="Go back"
                    >
                        <Ionicons
                            name="chevron-back"
                            size={20}
                            color="#063C28"
                        />
                    </TouchableOpacity>
                ) : (
                    <View className="w-9 h-9 rounded-full bg-forest-soft items-center justify-center">
                        <Ionicons
                            name="storefront"
                            size={14}
                            color="#063C28"
                        />
                    </View>
                )}
            </View>

            {/* Title Center */}
            <View className="flex-1 items-center justify-center">
                <Text
                    className="text-[17px] font-black text-forest tracking-tight"
                    numberOfLines={1}
                >
                    {title}
                </Text>

                <View className="flex-row items-center gap-1 mt-0.5">
                    <Ionicons
                        name="shield-checkmark"
                        size={10}
                        color="#3B9C3C"
                    />

                    <Text className="text-[8.5px] font-extrabold text-green tracking-wider uppercase">
                        VERIFIED STORES
                    </Text>
                </View>
            </View>

            {/* Right Actions: Search, Wishlist & Cart */}
            <View className="flex-row items-center gap-2">
                {/* Search Button */}
                {onSearchPress ? (
                    <TouchableOpacity
                        activeOpacity={0.75}
                        onPress={onSearchPress}
                        style={styles.circleShadow}
                        className="w-10 h-10 rounded-full bg-white border border-border-subtle items-center justify-center"
                        accessibilityRole="button"
                        accessibilityLabel="Search products"
                    >
                        <Ionicons
                            name="search-outline"
                            size={19}
                            color="#063C28"
                        />
                    </TouchableOpacity>
                ) : null}

                {/* Wishlist Button */}
                <TouchableOpacity
                    activeOpacity={0.75}
                    onPress={() => router.push('/(main)/wishlist' as any)}
                    style={styles.circleShadow}
                    className="w-10 h-10 rounded-full bg-white border border-border-subtle items-center justify-center relative"
                    accessibilityRole="button"
                    accessibilityLabel={`Open wishlist, ${wishlistCount} saved products`}
                >
                    <Ionicons
                        name="heart-outline"
                        size={20}
                        color="#E26D5C"
                    />

                    {wishlistCount > 0 ? (
                        <View className="absolute -top-1 -right-1 min-w-[18px] h-[18px] rounded-full bg-[#E26D5C] border-2 border-white items-center justify-center px-1">
                            <Text className="text-[9px] font-black text-white">
                                {wishlistCount > 99 ? '99+' : wishlistCount}
                            </Text>
                        </View>
                    ) : null}
                </TouchableOpacity>

                {/* Cart Button */}
                <TouchableOpacity
                    activeOpacity={0.75}
                    onPress={() => router.push('/(main)/cart')}
                    style={styles.circleShadow}
                    className="w-10 h-10 rounded-full bg-white border border-border-subtle items-center justify-center relative"
                    accessibilityRole="button"
                    accessibilityLabel="Open shopping cart"
                >
                    <Ionicons
                        name="cart-outline"
                        size={20}
                        color="#063C28"
                    />

                    {totalItems > 0 ? (
                        <View className="absolute -top-1 -right-1 min-w-[18px] h-[18px] rounded-full bg-accent border-2 border-white items-center justify-center px-1">
                            <Text className="text-[9px] font-black text-white">
                                {totalItems > 99 ? '99+' : totalItems}
                            </Text>
                        </View>
                    ) : null}
                </TouchableOpacity>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    circleShadow: {
        shadowColor: '#063C28',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04,
        shadowRadius: 4,
        elevation: 1,
    },
});
