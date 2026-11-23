import React from 'react';
import { View } from 'react-native';

import Skeleton from '@/components/ui/Skeleton';

export default function ProductCardSkeleton() {
    return (
        <View className="mb-3.5 flex-1 overflow-hidden rounded-[18px] border border-border-light bg-white shadow-sm shadow-forest/5">
            {/* Image Placeholder */}
            <View className="relative h-[142px] w-full overflow-hidden bg-surface-subtle">
                <Skeleton
                    width="100%"
                    height="100%"
                    borderRadius={0}
                />
            </View>

            {/* Content Details Placeholder */}
            <View className="p-3">
                {/* Vendor Identity */}
                <View className="mb-2 flex-row items-center">
                    <Skeleton
                        width={72}
                        height={10}
                        borderRadius={4}
                    />
                </View>

                {/* Product Title (2 lines) */}
                <Skeleton
                    width="92%"
                    height={13}
                    borderRadius={4}
                    className="mb-1.5"
                />
                <Skeleton
                    width="65%"
                    height={13}
                    borderRadius={4}
                    className="mb-3"
                />

                {/* Price and Cart Action */}
                <View className="flex-row items-center justify-between pt-1">
                    <View>
                        <Skeleton
                            width={54}
                            height={15}
                            borderRadius={4}
                            className="mb-1"
                        />
                        <Skeleton
                            width={38}
                            height={10}
                            borderRadius={3}
                        />
                    </View>

                    <Skeleton
                        width={34}
                        height={34}
                        borderRadius={10}
                    />
                </View>
            </View>
        </View>
    );
}
