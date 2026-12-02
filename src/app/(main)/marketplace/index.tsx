import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
    FlatList,
    Platform,
    RefreshControl,
    ScrollView,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import MarketplaceHeader from '@/components/marketplace/MarketplaceHeader';
import MarketplaceSearchModal from '@/components/marketplace/MarketplaceSearchModal';
import ProductCard from '@/components/marketplace/ProductCard';
import ProductCardSkeleton from '@/components/marketplace/ProductCardSkeleton';
import VendorCardSkeleton from '@/components/marketplace/VendorCardSkeleton';
import {
    FilterTab,
    MarketplaceCatalogHeader,
    MarketplaceCategories,
    MarketplaceFilterTabs,
    VendorDiscovery,
} from '@/components/marketplace/discovery';
import EmptyState from '@/components/ui/EmptyState';
import Skeleton from '@/components/ui/Skeleton';
import { useReviewSummaries } from '@/hooks/use-review-summaries';

import {
    DEFAULT_CATEGORIES,
    getApprovedVendors,
    getMarketplaceCategories,
    getMarketplaceProducts,
    mapCategoryToVariant,
} from '@/services/sanity/marketplaceService';

import { Category, Product, Vendor } from '@/types/marketplace';

export default function MarketplaceHomeScreen() {
    const router = useRouter();

    const params = useLocalSearchParams<{
        category?: string;
        query?: string;
    }>();

    const [searchQuery, setSearchQuery] = useState(params.query || '');
    const [selectedCategory, setSelectedCategory] = useState(
        params.category || 'all',
    );
    const [activeTab, setActiveTab] = useState<FilterTab>('all');

    const [categories, setCategories] = useState<Category[]>(DEFAULT_CATEGORIES);
    const [vendors, setVendors] = useState<Vendor[]>([]);
    const [products, setProducts] = useState<Product[]>([]);

    const [isLoading, setIsLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [isSearchVisible, setIsSearchVisible] = useState(false);

    const [prevParamCategory, setPrevParamCategory] = useState(params.category);

    if (params.category && params.category !== prevParamCategory) {
        setPrevParamCategory(params.category);
        setSelectedCategory(params.category);
    }

    // Load marketplace data on mount.
    useEffect(() => {
        let isMounted = true;

        const load = async () => {
            try {
                const [
                    fetchedCategories,
                    fetchedVendors,
                    fetchedProducts,
                ] = await Promise.all([
                    getMarketplaceCategories(),
                    getApprovedVendors(),
                    getMarketplaceProducts(),
                ]);

                if (isMounted) {
                    setCategories(fetchedCategories);
                    setVendors(fetchedVendors);
                    setProducts(fetchedProducts);
                }
            } catch (error) {
                console.warn('Failed to load marketplace content:', error);
            } finally {
                if (isMounted) {
                    setIsLoading(false);
                    setRefreshing(false);
                }
            }
        };

        void load();

        return () => {
            isMounted = false;
        };
    }, []);

    const onRefresh = useCallback(async () => {
        setRefreshing(true);

        try {
            const [
                fetchedCategories,
                fetchedVendors,
                fetchedProducts,
            ] = await Promise.all([
                getMarketplaceCategories({ forceRefresh: true }),
                getApprovedVendors({ forceRefresh: true }),
                getMarketplaceProducts({ forceRefresh: true }),
            ]);

            setCategories(fetchedCategories);
            setVendors(fetchedVendors);
            setProducts(fetchedProducts);
        } catch (error) {
            console.warn('Failed to refresh marketplace content:', error);
        } finally {
            setIsLoading(false);
            setRefreshing(false);
        }
    }, []);

    const filteredProducts = useMemo(() => {
        let result = products;

        if (selectedCategory && selectedCategory !== 'all') {
            const selectedCatDoc = categories.find(
                (category) =>
                    category.slug?.current === selectedCategory ||
                    category._id === selectedCategory ||
                    category.variantKey === selectedCategory,
            );

            const targetVariant =
                selectedCatDoc?.variantKey ||
                mapCategoryToVariant(selectedCategory) ||
                selectedCategory;

            result = result.filter((product) => {
                // Match category by Sanity document ID.
                if (
                    selectedCatDoc &&
                    product.categories?.some(
                        (category) => category._id === selectedCatDoc._id,
                    )
                ) {
                    return true;
                }

                // Match category by slug.
                if (
                    product.categories?.some(
                        (category) =>
                            category.slug?.current === selectedCategory ||
                            (selectedCatDoc?.slug?.current &&
                                category.slug?.current ===
                                selectedCatDoc.slug.current),
                    )
                ) {
                    return true;
                }

                // Match by mapped product variant.
                if (
                    targetVariant &&
                    product.variant === targetVariant
                ) {
                    return true;
                }

                // Direct variant fallback.
                return product.variant === selectedCategory;
            });
        }

        if (activeTab === 'featured') {
            result = result.filter(
                (product) =>
                    product.isfeatured || product.status === 'hot',
            );
        } else if (activeTab === 'deals') {
            result = result.filter(
                (product) =>
                    (product.discount ?? 0) > 0 ||
                    product.status === 'sale',
            );
        } else if (activeTab === 'new') {
            result = result.filter(
                (product) =>
                    product.isNew || product.status === 'new',
            );
        }

        if (searchQuery.trim().length > 0) {
            const query = searchQuery.trim().toLowerCase();

            result = result.filter(
                (product) =>
                    product.title.toLowerCase().includes(query) ||
                    product.description?.toLowerCase().includes(query) ||
                    product.brand?.title?.toLowerCase().includes(query) ||
                    product.vendor?.businessName
                        ?.toLowerCase()
                        .includes(query),
            );
        }

        return result;
    }, [
        products,
        categories,
        selectedCategory,
        activeTab,
        searchQuery,
    ]);

    // Approved-review stars for the products currently in the list.
    const reviewSummaries = useReviewSummaries(
        filteredProducts.map((product) => product._id),
    );

    const renderProductItem = useCallback(
        ({ item }: { item: Product }) => (
            <View className="flex-1">
                <ProductCard
                    product={item}
                    rating={reviewSummaries[item._id]?.averageRating}
                    reviewCount={reviewSummaries[item._id]?.reviewCount}
                />
            </View>
        ),
        [reviewSummaries],
    );

    const catalogTitle =
        searchQuery.trim().length > 0
            ? `Search Results (${filteredProducts.length})`
            : selectedCategory !== 'all'
                ? `${selectedCategory.toUpperCase()} Products (${filteredProducts.length})`
                : 'Marketplace Catalog';

    // Marketplace discovery header.
    const renderListHeader = () => (
        <View className="bg-canvas">
            <MarketplaceCategories
                categories={categories}
                selectedCategory={selectedCategory}
                onSelectCategory={setSelectedCategory}
                onReset={() => setSelectedCategory('all')}
            />

            <VendorDiscovery
                vendors={vendors}
                visible={searchQuery.trim().length === 0}
                onSeeAll={() =>
                    router.push('/(main)/marketplace/vendors' as any)
                }
                onSelectVendor={(vendor) =>
                    router.push(
                        `/(main)/marketplace/vendor/${vendor._id}` as any,
                    )
                }
            />

            <MarketplaceCatalogHeader title={catalogTitle} />

            <MarketplaceFilterTabs
                activeTab={activeTab}
                onSelectTab={setActiveTab}
            />
        </View>
    );

    return (
        <View className="flex-1 bg-canvas">
            <SafeAreaView className="flex-1 bg-white" edges={['top']}>
                <MarketplaceHeader
                    title="Marketplace"
                    showBack
                    onBackPress={() => router.replace('/(main)/home')}
                    onSearchPress={() => setIsSearchVisible(true)}
                />

                {isLoading ? (
                    <ScrollView
                        showsVerticalScrollIndicator={false}
                        contentContainerStyle={{
                            backgroundColor: '#E8EEE9',
                            paddingBottom: 40,
                        }}
                    >
                        {/* Vendor Discovery Skeleton */}
                        <View className="mb-4 border-b border-border-light bg-white py-4 pl-4">
                            <Skeleton
                                width={160}
                                height={18}
                                borderRadius={4}
                                className="mb-3"
                            />

                            <ScrollView
                                horizontal
                                showsHorizontalScrollIndicator={false}
                                className="pr-4"
                            >
                                <VendorCardSkeleton compact />
                                <VendorCardSkeleton compact />
                                <VendorCardSkeleton compact />
                            </ScrollView>
                        </View>

                        {/* Product Grid Skeletons */}
                        <View className="px-4">
                            <View className="flex-row gap-3">
                                <ProductCardSkeleton />
                                <ProductCardSkeleton />
                            </View>

                            <View className="flex-row gap-3">
                                <ProductCardSkeleton />
                                <ProductCardSkeleton />
                            </View>

                            <View className="flex-row gap-3">
                                <ProductCardSkeleton />
                                <ProductCardSkeleton />
                            </View>
                        </View>
                    </ScrollView>
                ) : (
                    <FlatList
                        data={filteredProducts}
                        keyExtractor={(item) => item._id}
                        numColumns={2}
                        columnWrapperStyle={{
                            paddingHorizontal: 16,
                            gap: 12,
                        }}
                        contentContainerStyle={{
                            backgroundColor: '#E8EEE9',
                            paddingBottom: 40,
                        }}
                        showsVerticalScrollIndicator={false}
                        initialNumToRender={6}
                        maxToRenderPerBatch={8}
                        windowSize={7}
                        removeClippedSubviews={Platform.OS === 'android'}
                        refreshControl={
                            <RefreshControl
                                refreshing={refreshing}
                                onRefresh={onRefresh}
                                colors={['#063C28', '#F28C28']}
                                tintColor="#063C28"
                            />
                        }
                        ListHeaderComponent={renderListHeader}
                        renderItem={renderProductItem}
                        ListEmptyComponent={
                            <EmptyState
                                icon="search-outline"
                                title="No products found"
                                description="We couldn't find any verified items matching your active filters or search term."
                                actionLabel="Clear All Filters"
                                onAction={() => {
                                    setSearchQuery('');
                                    setSelectedCategory('all');
                                    setActiveTab('all');
                                }}
                            />
                        }
                    />
                )}

                {/* Global marketplace search */}
                <MarketplaceSearchModal
                    visible={isSearchVisible}
                    products={products}
                    isLoading={isLoading}
                    onClose={() => setIsSearchVisible(false)}
                    onSelectProduct={(product) => {
                        setIsSearchVisible(false);
                        router.push(
                            `/(main)/marketplace/product/${product._id}` as any,
                        );
                    }}
                />
            </SafeAreaView>
        </View>
    );
}