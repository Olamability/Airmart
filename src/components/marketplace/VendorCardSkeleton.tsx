import React from 'react';
import { View } from 'react-native';

import Skeleton from '@/components/ui/Skeleton';

interface VendorCardSkeletonProps {
    compact?: boolean;
}

export default function VendorCardSkeleton({
    compact = false,
}: VendorCardSkeletonProps) {
    if (compact) {
        return (
            <View className="mr-3 w-[230px] flex-row items-center rounded-[18px] border border-[#E3EAE3] bg-white p-3">
                {/* Logo Placeholder */}
                <Skeleton
                    width={58}
                    height={58}
                    borderRadius={14}
                    className="shrink-0"
                />

                {/* Details Placeholder */}
                <View className="ml-3 min-w-0 flex-1 justify-center">
                    <Skeleton
                        width="80%"
                        height={13}
                        borderRadius={4}
                        className="mb-2"
                    />
                    <Skeleton
                        width="55%"
                        height={10}
                        borderRadius={3}
                        className="mb-1.5"
                    />
                    <Skeleton
                        width="40%"
                        height={9}
                        borderRadius={3}
                    />
                </View>
            </View>
        );
    }

    return (
        <View className="mb-4 overflow-hidden rounded-[20px] border border-[#E3EAE3] bg-white">
            {/* Header Strip Placeholder */}
            <View className="flex-row items-center border-b border-[#E8EEE9] bg-[#F1F6F1] px-4 py-3">
                <Skeleton
                    width={110}
                    height={12}
                    borderRadius={4}
                />
            </View>

            {/* Merchant Details Placeholder */}
            <View className="flex-row items-center p-4">
                <Skeleton
                    width={64}
                    height={64}
                    borderRadius={16}
                    className="shrink-0"
                />

                <View className="ml-3 min-w-0 flex-1">
                    <Skeleton
                        width="70%"
                        height={15}
                        borderRadius={4}
                        className="mb-2"
                    />
                    <Skeleton
                        width="45%"
                        height={11}
                        borderRadius={3}
                        className="mb-2"
                    />
                    <Skeleton
                        width="90%"
                        height={10}
                        borderRadius={3}
                    />
                </View>
            </View>

            {/* Footer Placeholder */}
            <View className="flex-row items-center justify-between border-t border-[#F2F6F2] bg-[#FAFCFA] px-4 py-3">
                <Skeleton
                    width={80}
                    height={11}
                    borderRadius={3}
                />
                <Skeleton
                    width={60}
                    height={11}
                    borderRadius={3}
                />
            </View>
        </View>
    );
}
