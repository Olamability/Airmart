import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
    ActivityIndicator,
    Dimensions,
    FlatList,
    Image,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import MarketplaceHeader from '@/components/marketplace/MarketplaceHeader';
import ProductCard from '@/components/marketplace/ProductCard';
import EmptyState from '@/components/ui/EmptyState';
import {
    getMarketplaceProducts,
    getVendorByIdentifier,
} from '@/services/sanity/marketplaceService';
import { Product, Vendor } from '@/types/marketplace';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function VendorStorefrontScreen() {
    const router = useRouter();
    const { id } = useLocalSearchParams<{ id: string }>();

    const [vendor, setVendor] = useState<Vendor | null>(null);
    const [products, setProducts] = useState<Product[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedVariant, setSelectedVariant] = useState('all');

    useEffect(() => {
        async function loadStorefront() {
            if (!id) return;
            try {
                const fetchedVendor = await getVendorByIdentifier(id);
                setVendor(fetchedVendor);

                if (fetchedVendor && fetchedVendor.status === 'approved') {
                    const fetchedProducts = await getMarketplaceProducts({
                        vendorId: fetchedVendor._id,
                    });
                    setProducts(fetchedProducts);
                }
            } catch (err) {
                console.warn('Failed to load vendor storefront:', err);
            } finally {
                setIsLoading(false);
            }
        }
        loadStorefront();
    }, [id]);

    // Categories present in this vendor's catalog
    const availableCategories = useMemo(() => {
        const variants = new Set<string>();
        products.forEach((p) => {
            if (p.variant) variants.add(p.variant);
        });
        return ['all', ...Array.from(variants)];
    }, [products]);

    // Filter store products
    const filteredProducts = useMemo(() => {
        let result = products;

        if (selectedVariant !== 'all') {
            result = result.filter((p) => p.variant === selectedVariant);
        }

        if (searchQuery.trim().length > 0) {
            const q = searchQuery.trim().toLowerCase();
            result = result.filter(
                (p) =>
                    p.title.toLowerCase().includes(q) ||
                    (p.description && p.description.toLowerCase().includes(q)),
            );
        }

        return result;
    }, [products, selectedVariant, searchQuery]);

    // Guard: If vendor is not approved or not found, display restricted state
    if (!isLoading && (!vendor || vendor.status !== 'approved')) {
        return (
            <View className="flex-1 bg-canvas">
                <SafeAreaView className="flex-1 bg-white" edges={['top']}>
                    <MarketplaceHeader
                        title="Store Unavailable"
                        showBack={true}
                        onBackPress={() => router.replace('/(main)/marketplace' as any)}
                    />
                    <EmptyState
                        icon="alert-circle-outline"
                        iconColor="#E26D5C"
                        iconBg="#FDECE9"
                        title="Store Currently Unavailable"
                        description="This merchant storefront is not active or is currently under administrative review. Only verified, approved stores are open to customers."
                        actionLabel="Return to Marketplace"
                        onAction={() => router.replace('/(main)/marketplace' as any)}
                    />
                </SafeAreaView>
            </View>
        );
    }

    // Header Content for the Storefront
    const renderStorefrontHeader = () => {
        if (!vendor) return null;

        return (
            <View className="bg-white mb-3 border-b border-border-light">
                {/* Brand Banner Cover */}
                <View className="h-[90px] bg-forest relative overflow-hidden">
                    <View className="absolute -top-10 -right-5 w-32 h-32 rounded-full bg-accent/20" />
                    <View className="absolute -bottom-8 left-10 w-24 h-24 rounded-full bg-green/25" />
                </View>

                {/* Profile Identity Strip */}
                <View className="flex-row items-center px-4 -mt-7 mb-3">
                    <View
                        style={styles.logoShadow}
                        className="w-16 h-16 rounded-[16px] bg-white border-2 border-white overflow-hidden mr-3 items-center justify-center"
                    >
                        {vendor.logoUrl ? (
                            <Image
                                source={{ uri: vendor.logoUrl }}
                                className="w-full h-full"
                                resizeMode="cover"
                            />
                        ) : (
                            <Ionicons name="storefront" size={28} color="#063C28" />
                        )}
                    </View>

                    {/* Name & Badges */}
                    <View className="flex-1 justify-center">
                        <View className="flex-row items-center gap-1.5">
                            <Text
                                className="text-[18px] font-black text-white"
                                numberOfLines={1}
                            >
                                {vendor.businessName}
                            </Text>
                            <Ionicons
                                name="checkmark-circle"
                                size={17}
                                color="#3B9C3C"
                            />
                        </View>

                        <View className="flex-row items-center gap-1.5 mt-0.5">
                            <View className="flex-row items-center gap-1 bg-accent-soft border border-accent-border py-0.5 px-1.5 rounded-[6px]">
                                <Ionicons
                                    name="star"
                                    size={11}
                                    color="#F28C28"
                                />
                                <Text className="text-[11px] font-extrabold text-[#92400E]">
                                    {vendor.rating ?? 4.9}
                                </Text>
                            </View>
                            <Text className="text-dark-placeholder">•</Text>
                            <Text className="text-xs text-dark-muted font-medium">
                                {vendor.location || 'Lagos, NG'}
                            </Text>
                        </View>
                    </View>
                </View>

                {/* Description */}
                {vendor.description ? (
                    <Text className="text-[12.5px] text-dark-body leading-[18px] px-4 mb-3">
                        {vendor.description}
                    </Text>
                ) : null}

                {/* Store Stats Strip */}
                <View className="flex-row items-center justify-around bg-surface-subtle py-2.5 mx-4 rounded-[14px] border border-border-light mb-3">
                    <View className="items-center">
                        <Text className="text-[15px] font-extrabold text-forest">
                            {products.length}
                        </Text>
                        <Text className="text-[10px] text-dark-muted uppercase font-bold tracking-wider">
                            Products
                        </Text>
                    </View>
                    <View className="w-[1px] h-5 bg-border-subtle" />
                    <View className="items-center">
                        <Text className="text-[15px] font-extrabold text-forest">99.4%</Text>
                        <Text className="text-[10px] text-dark-muted uppercase font-bold tracking-wider">
                            Positive
                        </Text>
                    </View>
                    <View className="w-[1px] h-5 bg-border-subtle" />
                    <View className="items-center">
                        <Text className="text-[15px] font-extrabold text-forest">24h</Text>
                        <Text className="text-[10px] text-dark-muted uppercase font-bold tracking-wider">
                            Fast Dispatch
                        </Text>
                    </View>
                </View>

                {/* In-Store Search */}
                <View className="flex-row items-center bg-surface-subtle rounded-[14px] px-3 h-11 mx-4 mb-3 border border-border-subtle gap-2">
                    <Ionicons
                        name="search"
                        size={17}
                        color="#737B73"
                    />
                    <TextInput
                        value={searchQuery}
                        onChangeText={setSearchQuery}
                        placeholder={`Search in ${vendor.businessName}...`}
                        placeholderTextColor="#7A8D93"
                        className="flex-1 text-[13px] text-dark font-medium"
                    />
                    {searchQuery.length > 0 ? (
                        <TouchableOpacity onPress={() => setSearchQuery('')}>
                            <Ionicons
                                name="close-circle"
                                size={17}
                                color="#8A968D"
                            />
                        </TouchableOpacity>
                    ) : null}
                </View>

                {/* Category Pills within Store */}
                {availableCategories.length > 1 ? (
                    <View className="flex-row flex-wrap gap-2 px-4 mb-3">
                        {availableCategories.map((catKey) => {
                            const isSelected = selectedVariant === catKey;
                            const label =
                                catKey === 'all'
                                    ? 'All Catalog'
                                    : catKey.charAt(0).toUpperCase() + catKey.slice(1);

                            return (
                                <TouchableOpacity
                                    key={catKey}
                                    activeOpacity={0.8}
                                    onPress={() => setSelectedVariant(catKey)}
                                    className={`py-1.5 px-3 rounded-full border ${isSelected
                                        ? 'bg-forest border-forest'
                                        : 'bg-white border-border-subtle'
                                        }`}
                                >
                                    <Text
                                        className={`text-xs font-bold ${isSelected ? 'text-white' : 'text-dark-secondary'
                                            }`}
                                    >
                                        {label}
                                    </Text>
                                </TouchableOpacity>
                            );
                        })}
                    </View>
                ) : null}

                {/* Products Count Header */}
                <View className="px-4 pb-2.5">
                    <Text className="text-[14px] font-extrabold text-forest">
                        Store Catalog ({filteredProducts.length})
                    </Text>
                </View>
            </View>
        );
    };

    return (
        <View className="flex-1 bg-canvas">
            <SafeAreaView className="flex-1 bg-white" edges={['top']}>
                {/* Header with Title and Cart */}
                <MarketplaceHeader
                    title={vendor?.businessName || 'Storefront'}
                    showBack={true}
                    onBackPress={() => router.back()}
                />

                {isLoading ? (
                    <View className="flex-1 bg-canvas items-center justify-center">
                        <ActivityIndicator
                            size="large"
                            color="#063C28"
                        />
                        <Text className="mt-2.5 text-[13px] font-semibold text-forest-muted">
                            Loading merchant storefront...
                        </Text>
                    </View>
                ) : (
                    <FlatList
                        data={filteredProducts}
                        keyExtractor={(item) => item._id}
                        numColumns={2}
                        columnWrapperStyle={styles.columnWrapper}
                        contentContainerStyle={{ backgroundColor: '#E8EEE9', paddingBottom: 40 }}
                        showsVerticalScrollIndicator={false}
                        ListHeaderComponent={renderStorefrontHeader}
                        renderItem={({ item }) => (
                            <View style={styles.cardWrapper}>
                                <ProductCard product={item} />
                            </View>
                        )}
                        ListEmptyComponent={
                            <EmptyState
                                icon="cube-outline"
                                title="No products found"
                                description="This merchant does not have any items matching your search or filter."
                                actionLabel={searchQuery ? 'Clear Search' : undefined}
                                onAction={() => setSearchQuery('')}
                            />
                        }
                    />
                )}
            </SafeAreaView>
        </View>
    );
}

const styles = StyleSheet.create({
    listContainer: {
        backgroundColor: '#E8EEE9',
        paddingBottom: 40,
    },
    columnWrapper: {
        paddingHorizontal: 16,
        gap: 12,
    },
    cardWrapper: {
        flex: 1,
        maxWidth: (SCREEN_WIDTH - 44) / 2,
    },
    logoShadow: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.12,
        shadowRadius: 5,
        elevation: 2,
    },
});
