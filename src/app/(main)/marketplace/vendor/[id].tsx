
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
    ActivityIndicator,
    FlatList,
    Image,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import MarketplaceHeader from '@/components/marketplace/MarketplaceHeader';
import ProductCard from '@/components/marketplace/ProductCard';
import EmptyState from '@/components/ui/EmptyState';
import { useReviewSummaries } from '@/hooks/use-review-summaries';
import {
    getMarketplaceProducts,
    getVendorByIdentifier,
} from '@/services/sanity/marketplaceService';
import { Product, Vendor } from '@/types/marketplace';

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

        products.forEach((product) => {
            if (product.variant) {
                variants.add(product.variant);
            }
        });

        return ['all', ...Array.from(variants)];
    }, [products]);

    // Filter store products
    const filteredProducts = useMemo(() => {
        let result = products;

        if (selectedVariant !== 'all') {
            result = result.filter(
                (product) => product.variant === selectedVariant
            );
        }

        if (searchQuery.trim().length > 0) {
            const query = searchQuery.trim().toLowerCase();

            result = result.filter(
                (product) =>
                    product.title.toLowerCase().includes(query) ||
                    (product.description &&
                        product.description.toLowerCase().includes(query))
            );
        }

        return result;
    }, [products, selectedVariant, searchQuery]);

    // Approved-review stars for the products currently shown.
    // Keep this hook above the early return to maintain hook order.
    const reviewSummaries = useReviewSummaries(
        filteredProducts.map((product) => product._id)
    );

    // Guard: If vendor is not approved or not found, display restricted state
    if (!isLoading && (!vendor || vendor.status !== 'approved')) {
        return (
            <View className="flex-1 bg-canvas">
                <SafeAreaView className="flex-1 bg-white" edges={['top']}>
                    <MarketplaceHeader
                        title="Store Unavailable"
                        showBack
                        onBackPress={() =>
                            router.replace('/(main)/marketplace' as any)
                        }
                    />

                    <EmptyState
                        icon="alert-circle-outline"
                        iconColor="#E26D5C"
                        iconBg="#FDECE9"
                        title="Store Currently Unavailable"
                        description="This merchant storefront is not active or is currently under administrative review. Only verified, approved stores are open to customers."
                        actionLabel="Return to Marketplace"
                        onAction={() =>
                            router.replace('/(main)/marketplace' as any)
                        }
                    />
                </SafeAreaView>
            </View>
        );
    }

    // Header Content for the Storefront
    const renderStorefrontHeader = () => {
        if (!vendor) return null;

        return (
            <View className="mb-3 border-b border-border-light bg-white">
                {/* Brand Banner Cover */}
                <View className="relative h-[90px] overflow-hidden bg-forest">
                    <View className="absolute -right-5 -top-10 h-32 w-32 rounded-full bg-accent/20" />
                    <View className="absolute -bottom-8 left-10 h-24 w-24 rounded-full bg-green/25" />
                </View>

                {/* Profile Identity Strip */}
                <View className="-mt-7 mb-3 flex-row items-center px-4">
                    <View className="mr-3 h-16 w-16 items-center justify-center overflow-hidden rounded-[16px] border-2 border-white bg-white shadow-sm">
                        {vendor.logoUrl ? (
                            <Image
                                source={{ uri: vendor.logoUrl }}
                                className="h-full w-full"
                                resizeMode="cover"
                            />
                        ) : (
                            <Ionicons
                                name="storefront"
                                size={28}
                                color="#063C28"
                            />
                        )}
                    </View>

                    {/* Name & Badges */}
                    <View className="flex-1 justify-center">
                        <View className="flex-row items-center gap-1.5">
                            <Text
                                className="text-[18px] font-black text-forest"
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

                        <View className="mt-0.5 flex-row items-center gap-1.5">
                            <View className="flex-row items-center gap-1 rounded-[6px] border border-accent-border bg-accent-soft px-1.5 py-0.5">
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

                            <Text className="text-xs font-medium text-dark-muted">
                                {vendor.location || 'Lagos, NG'}
                            </Text>
                        </View>
                    </View>
                </View>

                {/* Description */}
                {vendor.description ? (
                    <Text className="mb-3 px-4 text-[12.5px] leading-[18px] text-dark-body">
                        {vendor.description}
                    </Text>
                ) : null}

                {/* Store Stats Strip */}
                <View className="mx-4 mb-3 flex-row items-center justify-around rounded-[14px] border border-border-light bg-surface-subtle py-2.5">
                    <View className="items-center">
                        <Text className="text-[15px] font-extrabold text-forest">
                            {products.length}
                        </Text>

                        <Text className="text-[10px] font-bold uppercase tracking-wider text-dark-muted">
                            Products
                        </Text>
                    </View>

                    <View className="h-5 w-[1px] bg-border-subtle" />

                    <View className="items-center">
                        <Text className="text-[15px] font-extrabold text-forest">
                            99.4%
                        </Text>

                        <Text className="text-[10px] font-bold uppercase tracking-wider text-dark-muted">
                            Positive
                        </Text>
                    </View>

                    <View className="h-5 w-[1px] bg-border-subtle" />

                    <View className="items-center">
                        <Text className="text-[15px] font-extrabold text-forest">
                            24h
                        </Text>

                        <Text className="text-[10px] font-bold uppercase tracking-wider text-dark-muted">
                            Fast Dispatch
                        </Text>
                    </View>
                </View>

                {/* In-Store Search */}
                <View className="mx-4 mb-3 h-11 flex-row items-center gap-2 rounded-[14px] border border-border-subtle bg-surface-subtle px-3">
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
                        className="flex-1 text-[13px] font-medium text-dark"
                    />

                    {searchQuery.length > 0 ? (
                        <TouchableOpacity
                            onPress={() => setSearchQuery('')}
                            activeOpacity={0.7}
                        >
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
                    <View className="mb-3 flex-row flex-wrap gap-2 px-4">
                        {availableCategories.map((category) => {
                            const isSelected =
                                selectedVariant === category;

                            const label =
                                category === 'all'
                                    ? 'All Catalog'
                                    : category.charAt(0).toUpperCase() +
                                    category.slice(1);

                            return (
                                <TouchableOpacity
                                    key={category}
                                    activeOpacity={0.8}
                                    onPress={() =>
                                        setSelectedVariant(category)
                                    }
                                    className={`rounded-full border px-3 py-1.5 ${isSelected
                                        ? 'border-forest bg-forest'
                                        : 'border-border-subtle bg-white'
                                        }`}
                                >
                                    <Text
                                        className={`text-xs font-bold ${isSelected
                                            ? 'text-white'
                                            : 'text-dark-secondary'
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
                    showBack
                    onBackPress={() => router.back()}
                />

                {isLoading ? (
                    <View className="flex-1 items-center justify-center bg-canvas">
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
                        columnWrapperClassName="gap-3 px-4"
                        contentContainerClassName="bg-[#E8EEE9] pb-10"
                        showsVerticalScrollIndicator={false}
                        ListHeaderComponent={renderStorefrontHeader}
                        renderItem={({ item }) => (
                            <View className="flex-1">
                                <ProductCard
                                    product={item}
                                    rating={
                                        reviewSummaries[item._id]
                                            ?.averageRating
                                    }
                                    reviewCount={
                                        reviewSummaries[item._id]
                                            ?.reviewCount
                                    }
                                />
                            </View>
                        )}
                        ListEmptyComponent={
                            <EmptyState
                                icon="cube-outline"
                                title="No products found"
                                description="This merchant does not have any items matching your search or filter."
                                actionLabel={
                                    searchQuery ? 'Clear Search' : undefined
                                }
                                onAction={() => setSearchQuery('')}
                            />
                        }
                    />
                )}
            </SafeAreaView>
        </View>
    );
}
