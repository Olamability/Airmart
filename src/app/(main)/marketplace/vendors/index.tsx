
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
    FlatList,
    ScrollView,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import MarketplaceHeader from '@/components/marketplace/MarketplaceHeader';
import VendorCard from '@/components/marketplace/VendorCard';
import VendorCardSkeleton from '@/components/marketplace/VendorCardSkeleton';
import EmptyState from '@/components/ui/EmptyState';
import { getApprovedVendors } from '@/services/sanity/marketplaceService';
import { Vendor } from '@/types/marketplace';

export default function VendorDiscoveryScreen() {
    const router = useRouter();
    const [vendors, setVendors] = useState<Vendor[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        async function loadVendors() {
            try {
                const fetched = await getApprovedVendors();
                setVendors(fetched);
            } catch (err) {
                console.warn('Failed to load approved vendors:', err);
            } finally {
                setIsLoading(false);
            }
        }

        loadVendors();
    }, []);

    const filteredVendors = useMemo(() => {
        if (!searchQuery.trim()) return vendors;

        const q = searchQuery.trim().toLowerCase();

        return vendors.filter(
            (v) =>
                v.businessName.toLowerCase().includes(q) ||
                (v.description && v.description.toLowerCase().includes(q)) ||
                (v.location && v.location.toLowerCase().includes(q)),
        );
    }, [vendors, searchQuery]);

    return (
        <View className="flex-1 bg-canvas">
            <SafeAreaView className="flex-1 bg-white" edges={['top']}>
                <MarketplaceHeader
                    title="Certified Stores"
                    showBack={true}
                    onBackPress={() => router.back()}
                />

                <View className="border-b border-border-divider bg-white px-4 py-2.5">
                    <View className="h-11 flex-row items-center gap-2 rounded-[14px] border border-border-subtle bg-surface-subtle px-3">
                        <Ionicons
                            name="search"
                            size={18}
                            color="#737B73"
                        />

                        <TextInput
                            value={searchQuery}
                            onChangeText={setSearchQuery}
                            placeholder="Search store name, specialty or location..."
                            placeholderTextColor="#7A8D93"
                            className="flex-1 text-[13.5px] font-medium text-dark"
                        />

                        {searchQuery.length > 0 ? (
                            <TouchableOpacity onPress={() => setSearchQuery('')}>
                                <Ionicons
                                    name="close-circle"
                                    size={18}
                                    color="#8A968D"
                                />
                            </TouchableOpacity>
                        ) : null}
                    </View>
                </View>

                <View className="flex-row items-center gap-2 border-b border-forest-border bg-forest-soft px-4 py-2">
                    <Ionicons
                        name="shield-checkmark"
                        size={15}
                        color="#063C28"
                    />

                    <Text className="flex-1 text-[11px] font-semibold leading-4 text-forest">
                        100% Admin-Approved Merchants. Only authentic and vetted
                        stores are discoverable on spaazr.
                    </Text>
                </View>

                {isLoading ? (
                    <ScrollView
                        showsVerticalScrollIndicator={false}
                        contentContainerStyle={{
                            padding: 16,
                            backgroundColor: '#E8EEE9',
                            paddingBottom: 40,
                        }}
                    >
                        <VendorCardSkeleton />
                        <VendorCardSkeleton />
                        <VendorCardSkeleton />
                        <VendorCardSkeleton />
                    </ScrollView>
                ) : (
                    <FlatList
                        data={filteredVendors}
                        keyExtractor={(item) => item._id}
                        contentContainerStyle={{
                            padding: 16,
                            backgroundColor: '#E8EEE9',
                            paddingBottom: 40,
                        }}
                        showsVerticalScrollIndicator={false}
                        renderItem={({ item }) => (
                            <VendorCard
                                vendor={item}
                                onPress={() =>
                                    router.push(
                                        `/(main)/marketplace/vendor/${item._id}` as any,
                                    )
                                }
                            />
                        )}
                        ListEmptyComponent={
                            <EmptyState
                                icon="storefront-outline"
                                title="No merchant stores found"
                                description={`No approved stores matched "${searchQuery}". Try adjusting your search keywords.`}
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
