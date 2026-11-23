import { Ionicons } from "@expo/vector-icons";
import { Image as ExpoImage } from "expo-image";
import React, { memo } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

import { Badge, PriceDisplay } from "@/components/ui";
import { getThumbnailUrl } from "@/services/sanity/image";
import { OrderStatus, OrderSummary } from "@/types/marketplace";

export interface OrderSummaryCardProps {
    order: OrderSummary;
    onPressDetails: (order: OrderSummary) => void;
    className?: string;
}

const ORDER_STATUS_CONFIG: Record<
    OrderStatus,
    {
        label: string;
        variant: "warning" | "info" | "success" | "danger" | "outline";
    }
> = {
    pending: {
        label: "PENDING",
        variant: "warning",
    },
    processing: {
        label: "PROCESSING",
        variant: "info",
    },
    shipped: {
        label: "SHIPPED",
        variant: "info",
    },
    out_for_delivery: {
        label: "OUT FOR DELIVERY",
        variant: "info",
    },
    delivered: {
        label: "DELIVERED",
        variant: "success",
    },
    cancelled: {
        label: "CANCELLED",
        variant: "danger",
    },
};

function OrderSummaryCard({
    order,
    onPressDetails,
    className = "",
}: OrderSummaryCardProps) {
    const formattedDate = (() => {
        if (!order.createdAt) {
            return "Date unavailable";
        }

        const date = new Date(order.createdAt);

        if (Number.isNaN(date.getTime())) {
            return "Date unavailable";
        }

        return date.toLocaleDateString("en-GB", {
            day: "numeric",
            month: "short",
            year: "numeric",
        });
    })();

    const paymentStatusBadgeConfig = (() => {
        switch (order.paymentStatus) {
            case "paid":
                return {
                    variant: "success" as const,
                    label: "PAID",
                };

            case "refunded":
                return {
                    variant: "danger" as const,
                    label: "REFUNDED",
                };

            case "failed":
                return {
                    variant: "danger" as const,
                    label: "PAYMENT FAILED",
                };

            case "pending":
            default:
                return {
                    variant: "warning" as const,
                    label: "PAYMENT PENDING",
                };
        }
    })();

    const orderStatusConfig = ORDER_STATUS_CONFIG[order.status];

    const previewItems = order.items.slice(0, 4);
    const remainingCount = order.items.length - previewItems.length;

    return (
        <TouchableOpacity
            activeOpacity={0.92}
            onPress={() => onPressDetails(order)}
            style={styles.cardShadow}
            className={`mb-3.5 rounded-2xl border border-[#E6EBE6] bg-white p-4 ${className}`}
            accessibilityRole="button"
            accessibilityLabel={`Order ${order.orderNumber}`}
        >
            {/* Order Reference and Fulfillment Status */}
            <View className="flex-row items-center justify-between border-b border-[#F0F4F0] pb-2.5">
                <View className="flex-1 pr-2">
                    <Text className="text-[15px] font-extrabold text-[#063C28]">
                        #{order.orderNumber}
                    </Text>

                    <Text className="mt-0.5 text-[11px] text-[#71717A]">
                        Placed on {formattedDate} • {order.totalItems}{" "}
                        {order.totalItems === 1 ? "item" : "items"}
                    </Text>
                </View>

                <Badge
                    variant={orderStatusConfig.variant}
                    label={orderStatusConfig.label}
                />
            </View>

            {/* Product Thumbnail Previews */}
            <View className="my-3 flex-row items-center">
                <View className="flex-1 flex-row items-center gap-2">
                    {previewItems.map((item, index) => {
                        const thumbUri = getThumbnailUrl(item.imageUrl, 96);
                        return (
                            <View
                                key={`${item.productId}-${index}`}
                                className="h-12 w-12 items-center justify-center overflow-hidden rounded-xl border border-[#E6EBE6] bg-[#F4F6F4]"
                            >
                                {thumbUri ? (
                                    <ExpoImage
                                        source={{ uri: thumbUri }}
                                        style={{ width: '100%', height: '100%' }}
                                        className="h-full w-full"
                                        contentFit="cover"
                                        transition={150}
                                        cachePolicy="memory-disk"
                                    />
                                ) : (
                                    <Ionicons
                                        name="image-outline"
                                        size={16}
                                        color="#A1A1AA"
                                    />
                                )}
                            </View>
                        );
                    })}

                    {remainingCount > 0 ? (
                        <View className="h-12 w-12 items-center justify-center rounded-xl border border-[#E6EBE6] bg-[#F3F6F3]">
                            <Text className="text-xs font-extrabold text-[#063C28]">
                                +{remainingCount}
                            </Text>
                        </View>
                    ) : null}
                </View>

                <View className="ml-2 items-end">
                    <View className="flex-row items-center gap-1">
                        <Ionicons
                            name="cart-outline"
                            size={14}
                            color="#063C28"
                        />

                        <Text className="text-[11px] font-bold text-[#063C28]">
                            {order.totalItems}{" "}
                            {order.totalItems === 1 ? "Item" : "Items"}
                        </Text>
                    </View>
                </View>
            </View>

            {/* Payment Status and Order Total */}
            <View className="flex-row items-center justify-between border-t border-[#F0F4F0] pt-2.5">
                <View className="flex-row items-center gap-1.5">
                    <Text className="text-[10.5px] font-semibold text-[#71717A]">
                        Payment:
                    </Text>

                    <Badge
                        variant={paymentStatusBadgeConfig.variant}
                        size="sm"
                        label={paymentStatusBadgeConfig.label}
                    />
                </View>

                <PriceDisplay
                    price={order.totalAmount}
                    size="sm"
                />
            </View>
        </TouchableOpacity>
    );
}

export default memo(OrderSummaryCard);

const styles = StyleSheet.create({
    cardShadow: {
        shadowColor: "#063C28",
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.05,
        shadowRadius: 6,
        elevation: 2,
    },
});
