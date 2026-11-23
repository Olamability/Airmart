import { Ionicons } from '@expo/vector-icons';
import { FlatList, Text, TouchableOpacity, View } from 'react-native';

import VendorCard from '@/components/marketplace/VendorCard';
import { Vendor } from '@/types/marketplace';

interface VendorDiscoveryProps {
    vendors: Vendor[];
    visible: boolean;
    onSeeAll: () => void;
    onSelectVendor: (vendor: Vendor) => void;
}

export default function VendorDiscovery({
    vendors,
    visible,
    onSeeAll,
    onSelectVendor,
}: VendorDiscoveryProps) {
    if (!visible || vendors.length === 0) {
        return null;
    }

    return (
        <View className="mt-3 px-4">
            <View className="flex-row items-center justify-between">
                <View>
                    <Text className="text-base font-extrabold tracking-tight text-forest">
                        Vendors
                    </Text>

                    <Text className="mt-0.5 text-[11px] font-medium text-forest-muted">
                        Shop directly from certified local vendors
                    </Text>
                </View>

                <TouchableOpacity
                    activeOpacity={0.7}
                    onPress={onSeeAll}
                    className="flex-row items-center gap-1 rounded-[10px] border border-border-subtle bg-white px-2 py-1"
                >
                    <Text className="text-[11px] font-bold text-forest">
                        See All
                    </Text>

                    <Ionicons
                        name="arrow-forward"
                        size={12}
                        color="#063C28"
                    />
                </TouchableOpacity>
            </View>

            <FlatList
                data={vendors}
                keyExtractor={(item) => item._id}
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{
                    paddingVertical: 10,
                    paddingRight: 10,
                }}
                renderItem={({ item }) => (
                    <VendorCard
                        vendor={item}
                        compact
                        onPress={() => onSelectVendor(item)}
                    />
                )}
            />
        </View>
    );
}