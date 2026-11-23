import { Ionicons } from "@expo/vector-icons";
import { Image as ExpoImage } from "expo-image";
import React, { memo } from "react";
import { Text, View } from "react-native";

import { getThumbnailUrl } from "@/services/sanity/image";
import { OrderItem } from "@/types/marketplace";

export interface OrderPackageCardProps {
    vendorName?: string;
    items: OrderItem[];
    className?: string;
}

function formatNaira(amount: number): string {
    return new Intl.NumberFormat("en-NG", {
        style: "currency",
        currency: "NGN",
        maximumFractionDigits: 2,
    }).format(amount);
}

function isUuid(value: string): boolean {
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        value.trim(),
    );
}

function getDisplayTitle(title?: string): string {
    const trimmedTitle = title?.trim();

    if (!trimmedTitle || isUuid(trimmedTitle)) {
        return "Product no longer available";
    }

    return trimmedTitle;
}

function ProductImage({ imageUrl }: { imageUrl?: string }) {
    const thumbUri = getThumbnailUrl(imageUrl, 128);

    if (!thumbUri) {
        return (
            <View className="h-16 w-16 items-center justify-center rounded-xl bg-[#F2F5F2]">
                <Ionicons
                    name="image-outline"
                    size={23}
                    color="#9CA89E"
                />
            </View>
        );
    }

    return (
        <ExpoImage
            source={{ uri: thumbUri }}
            style={{ width: 64, height: 64 }}
            className="h-16 w-16 rounded-xl bg-[#F2F5F2]"
            contentFit="cover"
            transition={150}
            cachePolicy="memory-disk"
        />
    );
}

function OrderPackageCard({
    vendorName,
    items,
    className = "",
}: OrderPackageCardProps) {
    const totalQuantity = items.reduce(
        (total, item) => total + item.quantity,
        0,
    );

    return (
        <View
            className={`overflow-hidden rounded-2xl border border-[#E6EBE6] bg-white ${className}`}
        >
            {/* Package Header */}
            <View className="flex-row items-center justify-between border-b border-[#F0F4F0] px-4 py-3.5">
                <View className="flex-1 flex-row items-center gap-2.5">
                    <View className="h-9 w-9 items-center justify-center rounded-xl bg-[#EAF5EE]">
                        <Ionicons
                            name="storefront-outline"
                            size={19}
                            color="#063C28"
                        />
                    </View>

                    <View className="flex-1">
                        <Text className="text-[10px] font-semibold uppercase tracking-wider text-[#89958C]">
                            {vendorName ? "Fulfilled by" : "Seller"}
                        </Text>

                        <Text
                            className="mt-0.5 text-sm font-extrabold text-[#063C28]"
                            numberOfLines={1}
                        >
                            {vendorName || "Seller information unavailable"}
                        </Text>
                    </View>
                </View>

                <View className="rounded-full bg-[#F2F5F2] px-2.5 py-1">
                    <Text className="text-[10px] font-bold text-[#556D5C]">
                        {totalQuantity}{" "}
                        {totalQuantity === 1 ? "ITEM" : "ITEMS"}
                    </Text>
                </View>
            </View>

            {/* Package Items */}
            <View className="px-4">
                {items.map((item, index) => {
                    const lineTotal = item.price * item.quantity;
                    const displayTitle = getDisplayTitle(item.title);

                    return (
                        <View
                            key={`${item.productId}-${index}`}
                            className={`flex-row items-start gap-3 py-3.5 ${index !== items.length - 1
                                    ? "border-b border-[#F0F4F0]"
                                    : ""
                                }`}
                        >
                            <ProductImage imageUrl={item.imageUrl} />

                            <View className="min-w-0 flex-1">
                                <Text
                                    className="text-[13px] font-bold leading-5 text-[#1F2933]"
                                    numberOfLines={2}
                                >
                                    {displayTitle}
                                </Text>

                                <Text className="mt-1.5 text-[11px] text-[#647268]">
                                    {formatNaira(item.price)} × {item.quantity}
                                </Text>
                            </View>

                            <Text className="text-right text-xs font-extrabold text-[#063C28]">
                                {formatNaira(lineTotal)}
                            </Text>
                        </View>
                    );
                })}

                {items.length === 0 ? (
                    <View className="items-center py-6">
                        <Text className="text-xs text-[#89958C]">
                            No items in this package.
                        </Text>
                    </View>
                ) : null}
            </View>
        </View>
    );
}

export default memo(OrderPackageCard);
