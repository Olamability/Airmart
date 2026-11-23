import { Ionicons } from '@expo/vector-icons';
import { Image as ExpoImage } from 'expo-image';
import { useRouter } from 'expo-router';
import React, { memo } from 'react';
import {
    Text,
    TouchableOpacity,
    View,
} from 'react-native';

import Badge from '@/components/ui/Badge';
import { getAvatarUrl } from '@/services/sanity/image';
import { Vendor } from '@/types/marketplace';

interface VendorCardProps {
    vendor: Vendor;
    compact?: boolean;
    onPress?: () => void;
}

function VendorCard({
    vendor,
    compact = false,
    onPress,
}: VendorCardProps) {
    const router = useRouter();

    const isVerified = vendor.status === 'approved';

    const handlePress = () => {
        if (onPress) {
            onPress();
            return;
        }

        router.push(`/(main)/marketplace/vendor/${vendor._id}` as any);
    };

    const logoUri = getAvatarUrl(vendor.logoUrl, compact ? 116 : 128);

    if (compact) {
        return (
            <TouchableOpacity
                activeOpacity={0.82}
                onPress={handlePress}
                className="mr-3 w-[230px] flex-row items-center rounded-[18px] border border-[#E3EAE3] bg-white p-3"
                accessibilityRole="button"
                accessibilityLabel={`${vendor.businessName}${isVerified ? ', verified merchant' : ''}`}
            >
                {/* Merchant Logo */}
                <View className="h-[58px] w-[58px] shrink-0 items-center justify-center overflow-hidden rounded-[14px] border border-[#E8EEE9] bg-[#F2F6F2]">
                    {logoUri ? (
                        <ExpoImage
                            source={{ uri: logoUri }}
                            style={{ width: '100%', height: '100%' }}
                            className="h-full w-full"
                            contentFit="cover"
                            transition={150}
                            cachePolicy="memory-disk"
                        />
                    ) : (
                        <Ionicons
                            name="storefront-outline"
                            size={25}
                            color="#063C28"
                        />
                    )}
                </View>

                {/* Merchant Information */}
                <View className="ml-3 min-w-0 flex-1 justify-center">
                    <Text
                        className="text-[13px] font-extrabold text-[#063C28]"
                        numberOfLines={1}
                    >
                        {vendor.businessName}
                    </Text>

                    {isVerified ? (
                        <View className="mt-1.5 flex-row items-center">
                            <Ionicons
                                name="checkmark-circle"
                                size={13}
                                color="#3B9C3C"
                            />
                            <Text className="ml-1 text-[10px] font-semibold text-[#3B9C3C]">
                                Verified Merchant
                            </Text>
                        </View>
                    ) : (
                        <Text className="mt-1.5 text-[10px] font-medium text-[#849087]">
                            Merchant Store
                        </Text>
                    )}

                    <Text className="mt-1 text-[10px] font-medium text-[#849087]">
                        Visit store
                    </Text>
                </View>

                {/* Navigation Indicator */}
                <View className="ml-2 h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#EEF5EF]">
                    <Ionicons
                        name="chevron-forward"
                        size={15}
                        color="#063C28"
                    />
                </View>
            </TouchableOpacity>
        );
    }

    return (
        <TouchableOpacity
            activeOpacity={0.86}
            onPress={handlePress}
            className="mb-4 overflow-hidden rounded-[20px] border border-[#E3EAE3] bg-white"
            accessibilityRole="button"
            accessibilityLabel={`${vendor.businessName} store`}
        >
            {/* Merchant Header */}
            <View className="flex-row items-center border-b border-[#E8EEE9] bg-[#F1F6F1] px-4 py-3">
                {isVerified ? (
                    <Badge
                        variant="verified"
                        size="sm"
                        label="VERIFIED MERCHANT"
                    />
                ) : (
                    <Text className="text-[11px] font-semibold text-[#737B73]">
                        MERCHANT STORE
                    </Text>
                )}
            </View>

            {/* Merchant Information */}
            <View className="flex-row items-center p-4">
                <View className="h-[64px] w-[64px] shrink-0 items-center justify-center overflow-hidden rounded-[16px] border border-[#E8EEE9] bg-[#F2F6F2]">
                    {logoUri ? (
                        <ExpoImage
                            source={{ uri: logoUri }}
                            style={{ width: '100%', height: '100%' }}
                            className="h-full w-full"
                            contentFit="cover"
                            transition={150}
                            cachePolicy="memory-disk"
                        />
                    ) : (
                        <Ionicons
                            name="storefront-outline"
                            size={27}
                            color="#063C28"
                        />
                    )}
                </View>

                <View className="ml-3 min-w-0 flex-1">
                    <Text
                        className="text-[15px] font-extrabold text-[#063C28]"
                        numberOfLines={1}
                    >
                        {vendor.businessName}
                    </Text>

                    {isVerified ? (
                        <View className="mt-1 flex-row items-center">
                            <Ionicons
                                name="checkmark-circle"
                                size={13}
                                color="#3B9C3C"
                            />
                            <Text className="ml-1 text-[10px] font-semibold text-[#3B9C3C]">
                                Verified Merchant
                            </Text>
                        </View>
                    ) : null}

                    {vendor.description ? (
                        <Text
                            className="mt-1.5 text-[11px] leading-[16px] text-[#737B73]"
                            numberOfLines={2}
                        >
                            {vendor.description}
                        </Text>
                    ) : null}
                </View>

                {/* Navigation Indicator */}
                <View className="ml-2 h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#EEF5EF]">
                    <Ionicons
                        name="chevron-forward"
                        size={17}
                        color="#063C28"
                    />
                </View>
            </View>
        </TouchableOpacity>
    );
}

export default memo(VendorCard);
