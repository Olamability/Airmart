
import { Ionicons } from '@expo/vector-icons';
import { Image as ExpoImage } from 'expo-image';
import { useCallback, useMemo, useState } from 'react';
import {
    ActivityIndicator,
    FlatList,
    Modal,
    Pressable,
    Text,
    TextInput,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getThumbnailUrl } from '@/services/sanity/image';
import type { Product } from '@/types/marketplace';

interface MarketplaceSearchModalProps {
    visible: boolean;
    products: Product[];
    isLoading?: boolean;
    onClose: () => void;
    onSelectProduct: (product: Product) => void;
}

export default function MarketplaceSearchModal({
    visible,
    products,
    isLoading = false,
    onClose,
    onSelectProduct,
}: MarketplaceSearchModalProps) {
    const [searchQuery, setSearchQuery] = useState('');

    const handleClose = useCallback(() => {
        setSearchQuery('');
        onClose();
    }, [onClose]);

    // Filter products locally using the existing marketplace data.
    const filteredProducts = useMemo(() => {
        const query = searchQuery.trim().toLowerCase();

        if (!query) return [];

        return products.filter((product) => {
            const searchableFields = [
                product.title,
                product.description,
                product.brand?.title,
                product.vendor?.businessName,
                ...(product.categories?.map((category) => category.title) ?? []),
            ];

            return searchableFields.some((field) =>
                field?.toLowerCase().includes(query)
            );
        });
    }, [products, searchQuery]);

    const renderProduct = useCallback(({ item }: { item: Product }) => {
        const rawImage = item.imageUrl || item.images?.[0];
        const thumbUri = getThumbnailUrl(rawImage, 120);

        const discountedPrice =
            item.discount && item.discount > 0
                ? Math.round(
                    item.price * (1 - item.discount / 100)
                )
                : item.price;

        return (
            <Pressable
                onPress={() => onSelectProduct(item)}
                className="flex-row items-center gap-3 px-4 py-3 border-b border-border-light active:bg-surface-subtle"
                accessibilityRole="button"
                accessibilityLabel={`View ${item.title}`}
            >
                {/* Product Image */}
                <View className="w-[58px] h-[58px] rounded-xl bg-surface-subtle overflow-hidden items-center justify-center">
                    {thumbUri ? (
                        <ExpoImage
                            source={{ uri: thumbUri }}
                            style={{ width: '100%', height: '100%' }}
                            className="w-full h-full"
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
                </View>

                {/* Product Information */}
                <View className="flex-1">
                    <Text
                        className="text-[13px] font-bold text-dark"
                        numberOfLines={2}
                    >
                        {item.title}
                    </Text>

                    <Text
                        className="text-[10px] text-dark-muted mt-1"
                        numberOfLines={1}
                    >
                        {item.categories?.[0]?.title ||
                            item.brand?.title ||
                            'General'}
                        {' · '}
                        {item.vendor?.businessName || 'Verified Store'}
                    </Text>

                    <View className="flex-row items-center gap-2 mt-1">
                        <Text className="text-[12px] font-extrabold text-forest">
                            ₦{discountedPrice.toLocaleString()}
                        </Text>

                        {item.discount && item.discount > 0 ? (
                            <Text className="text-[10px] text-dark-muted line-through">
                                ₦{item.price.toLocaleString()}
                            </Text>
                        ) : null}
                    </View>
                </View>

                <Ionicons
                    name="chevron-forward"
                    size={17}
                    color="#A1A1AA"
                />
            </Pressable>
        );
    }, [onSelectProduct]);

    return (
        <Modal
            visible={visible}
            animationType="slide"
            presentationStyle="fullScreen"
            onRequestClose={handleClose}
        >
            <SafeAreaView
                className="flex-1 bg-white"
                edges={['top', 'left', 'right']}
            >
                {/* Search Header */}
                <View className="flex-row items-center gap-3 px-4 py-3 border-b border-border-light">
                    <Pressable
                        onPress={handleClose}
                        hitSlop={10}
                        accessibilityRole="button"
                        accessibilityLabel="Close search"
                    >
                        <Ionicons
                            name="arrow-back"
                            size={23}
                            color="#063C28"
                        />
                    </Pressable>

                    <View className="flex-1 h-11 flex-row items-center gap-2 rounded-xl bg-surface-subtle px-3">
                        <Ionicons
                            name="search-outline"
                            size={18}
                            color="#737B73"
                        />

                        <TextInput
                            value={searchQuery}
                            onChangeText={setSearchQuery}
                            placeholder="Search products, brands, stores..."
                            placeholderTextColor="#7A8D93"
                            className="flex-1 text-[13px] font-medium text-dark"
                            autoFocus
                            autoCapitalize="none"
                            autoCorrect={false}
                            returnKeyType="search"
                            accessibilityLabel="Search marketplace products"
                        />

                        {searchQuery.length > 0 ? (
                            <Pressable
                                onPress={() => setSearchQuery('')}
                                hitSlop={10}
                                accessibilityRole="button"
                                accessibilityLabel="Clear search"
                            >
                                <Ionicons
                                    name="close-circle"
                                    size={18}
                                    color="#8A968D"
                                />
                            </Pressable>
                        ) : null}
                    </View>
                </View>

                {/* Search Results */}
                {isLoading ? (
                    <View className="flex-1 items-center justify-center">
                        <ActivityIndicator
                            size="large"
                            color="#063C28"
                        />
                        <Text className="text-[12px] text-dark-muted mt-3">
                            Loading marketplace products...
                        </Text>
                    </View>
                ) : searchQuery.trim().length === 0 ? (
                    <View className="flex-1 items-center justify-center px-8">
                        <View className="w-16 h-16 rounded-full bg-[#EEF7F2] items-center justify-center">
                            <Ionicons
                                name="search-outline"
                                size={29}
                                color="#063C28"
                            />
                        </View>

                        <Text className="text-[16px] font-extrabold text-dark mt-4">
                            Find what you need
                        </Text>

                        <Text className="text-[12px] text-dark-muted text-center mt-2 leading-5">
                            Search for products, brands, categories or verified stores on Spaazr.
                        </Text>
                    </View>
                ) : filteredProducts.length === 0 ? (
                    <View className="flex-1 items-center justify-center px-8">
                        <Ionicons
                            name="search-outline"
                            size={42}
                            color="#A1A1AA"
                        />

                        <Text className="text-[15px] font-bold text-dark mt-3">
                            No products found
                        </Text>

                        <Text className="text-[12px] text-dark-muted text-center mt-2">
                            Try another product name, brand or category.
                        </Text>
                    </View>
                ) : (
                    <FlatList
                        data={filteredProducts}
                        keyExtractor={(item) => item._id}
                        renderItem={renderProduct}
                        keyboardShouldPersistTaps="handled"
                        showsVerticalScrollIndicator={false}
                        initialNumToRender={10}
                        maxToRenderPerBatch={10}
                        windowSize={7}
                        contentContainerStyle={{
                            paddingBottom: 30,
                        }}
                        ListHeaderComponent={
                            <Text className="text-[11px] font-bold text-dark-muted uppercase tracking-wider px-4 py-4">
                                {filteredProducts.length}{' '}
                                {filteredProducts.length === 1
                                    ? 'product found'
                                    : 'products found'}
                            </Text>
                        }
                    />
                )}
            </SafeAreaView>
        </Modal>
    );
}
