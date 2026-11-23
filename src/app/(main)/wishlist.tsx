
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';

import WishlistEmptyState from '@/components/wishlist/WishlistEmptyState';
import WishlistItem from '@/components/wishlist/WishlistItem';
import { useWishlistStore } from '@/store/wishlistStore';

import {
    ActivityIndicator,
    FlatList,
    Modal,
    Pressable,
    Text,
    View,
} from 'react-native';

export default function WishlistScreen() {
    const [showClearConfirmation, setShowClearConfirmation] = useState(false);

    const favoriteProduct = useWishlistStore(
        (state) => state.favoriteProduct
    );

    const isHydrated = useWishlistStore(
        (state) => state.isHydrated
    );

    const clearWishlist = useWishlistStore(
        (state) => state.clearWishlist
    );

    const handleClearWishlist = () => {
        clearWishlist();
        setShowClearConfirmation(false);
    };

    if (!isHydrated) {
        return (
            <View className="flex-1 bg-white items-center justify-center">
                <ActivityIndicator size="large" color="#063C28" />
                <Text className="text-[12px] text-dark-muted mt-3">
                    Loading your wishlist...
                </Text>
            </View>
        );
    }

    const isEmpty = favoriteProduct.length === 0;

    return (
        <View className="flex-1 bg-[#F8FAF8]">
            {/* Screen Header */}
            <View className="flex-row items-center justify-between px-5 pt-4 pb-4 bg-white border-b border-border-light">
                <View>
                    <Text className="text-[21px] font-extrabold text-dark">
                        My Wishlist
                    </Text>

                    <Text className="text-[11px] text-dark-muted mt-1">
                        {favoriteProduct.length}{' '}
                        {favoriteProduct.length === 1
                            ? 'saved product'
                            : 'saved products'}
                    </Text>
                </View>

                {!isEmpty && (
                    <Pressable
                        onPress={() => setShowClearConfirmation(true)}
                        accessibilityRole="button"
                        accessibilityLabel="Clear wishlist"
                        className="flex-row items-center gap-1.5 px-3 py-2 rounded-lg bg-[#FFF1F0]"
                    >
                        <Ionicons
                            name="trash-outline"
                            size={14}
                            color="#E26D5C"
                        />

                        <Text className="text-[11px] font-bold text-[#E26D5C]">
                            Clear All
                        </Text>
                    </Pressable>
                )}
            </View>

            {/* Wishlist Content */}
            {isEmpty ? (
                <WishlistEmptyState />
            ) : (
                <FlatList
                    data={favoriteProduct}
                    keyExtractor={(item) => item._id}
                    renderItem={({ item }) => (
                        <WishlistItem product={item} />
                    )}
                    contentContainerStyle={{
                        padding: 16,
                        paddingBottom: 30,
                    }}
                    showsVerticalScrollIndicator={false}
                />
            )}

            {/* Clear Wishlist Confirmation */}
            <Modal
                visible={showClearConfirmation}
                transparent
                animationType="fade"
                onRequestClose={() => setShowClearConfirmation(false)}
            >
                <View className="flex-1 bg-black/40 items-center justify-center px-6">
                    <View className="w-full max-w-[340px] bg-white rounded-2xl p-5">
                        <View className="w-12 h-12 rounded-full bg-[#FFF1F0] items-center justify-center self-center mb-4">
                            <Ionicons
                                name="trash-outline"
                                size={23}
                                color="#E26D5C"
                            />
                        </View>

                        <Text className="text-[17px] font-extrabold text-dark text-center">
                            Clear Wishlist?
                        </Text>

                        <Text className="text-[12px] text-dark-muted text-center leading-5 mt-2">
                            Are you sure you want to remove all{' '}
                            {favoriteProduct.length}{' '}
                            {favoriteProduct.length === 1
                                ? 'product'
                                : 'products'}{' '}
                            from your wishlist? This action cannot be undone.
                        </Text>

                        <View className="flex-row gap-3 mt-6">
                            <Pressable
                                onPress={() => setShowClearConfirmation(false)}
                                className="flex-1 py-3 rounded-xl bg-[#F1F5F2] items-center justify-center"
                            >
                                <Text className="text-[12px] font-bold text-forest">
                                    Cancel
                                </Text>
                            </Pressable>

                            <Pressable
                                onPress={handleClearWishlist}
                                className="flex-1 py-3 rounded-xl bg-[#E26D5C] items-center justify-center"
                            >
                                <Text className="text-[12px] font-bold text-white">
                                    Yes, Clear All
                                </Text>
                            </Pressable>
                        </View>
                    </View>
                </View>
            </Modal>
        </View>
    );
}
