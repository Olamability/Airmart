import { Ionicons } from "@expo/vector-icons";
import { Image as ExpoImage } from "expo-image";
import React, { memo } from "react";
import {
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

import Badge from "@/components/ui/Badge";
import PriceDisplay from "@/components/ui/PriceDisplay";
import { getThumbnailUrl } from "@/services/sanity/image";
import { VendorGroup } from "@/store/cartStore";

export interface OrderPackageCardProps {
    group: VendorGroup;
    packageIndex: number;
    totalPackages: number;
    onReturnToCart?: () => void;
    showEditButton?: boolean;
    className?: string;
}

function OrderPackageCard({
    group,
    packageIndex,
    totalPackages,
    onReturnToCart,
    showEditButton = true,
    className = "",
}: OrderPackageCardProps) {
    const totalItemsInPackage = group.items.reduce(
        (sum, item) => sum + item.quantity,
        0,
    );

    return (
        <View
            style={styles.cardShadow}
            className={`mb-3.5 overflow-hidden rounded-[16px] border border-[#E8ECE8] bg-white ${className}`}
        >
            {/* Header */}
            <View className="flex-row items-center justify-between border-b border-[#EEF2EE] bg-[#F9FAF9] px-3.5 py-2.5">
                <View className="flex-1 pr-2">
                    <View className="mb-1 flex-row items-center gap-1 self-start rounded-[6px] bg-[#EAF5EE] px-2 py-0.5">
                        <Ionicons
                            name="cube-outline"
                            size={12}
                            color="#063C28"
                        />

                        <Text className="text-[10px] font-extrabold uppercase tracking-wider text-[#063C28]">
                            Package {packageIndex} of {totalPackages}
                        </Text>
                    </View>

                    <View className="flex-row items-center gap-1.5">
                        <Text
                            className="text-[13.5px] font-extrabold text-[#063C28]"
                            numberOfLines={1}
                        >
                            {group.vendorName}
                        </Text>

                        <Badge
                            variant="verified"
                            size="sm"
                            label="APPROVED"
                        />
                    </View>
                </View>

                {showEditButton && onReturnToCart ? (
                    <TouchableOpacity
                        activeOpacity={0.7}
                        onPress={onReturnToCart}
                        className="flex-row items-center gap-1 rounded-[8px] border border-[#E1E6E1] bg-white px-2.5 py-1.5"
                        accessibilityRole="button"
                        accessibilityLabel="Edit package items in cart"
                    >
                        <Ionicons
                            name="create-outline"
                            size={13}
                            color="#063C28"
                        />

                        <Text className="text-[11px] font-bold text-[#063C28]">
                            Edit in Cart
                        </Text>
                    </TouchableOpacity>
                ) : null}
            </View>

            {/* Items */}
            <View className="px-3.5">
                {group.items.map((item, index) => {
                    const { product, quantity } = item;

                    const discountedPrice =
                        product.discount &&
                            product.discount > 0
                            ? Math.round(
                                product.price *
                                (1 - product.discount / 100),
                            )
                            : product.price;

                    const itemTotal =
                        discountedPrice * quantity;

                    const imageUri =
                        product.imageUrl ||
                        product.images?.[0];

                    const isLast =
                        index === group.items.length - 1;

                    return (
                        <View
                            key={`${product._id}-${item.selectedVariant || "default"}-${index}`}
                            className={`flex-row items-center py-3 ${!isLast
                                    ? "border-b border-[#F4F6F4]"
                                    : ""
                                }`}
                        >
                            <View className="h-13 w-13 items-center justify-center overflow-hidden rounded-[10px] border border-[#EBEFEB] bg-[#F3F6F3]">
                                {imageUri ? (
                                    <ExpoImage
                                        source={{ uri: getThumbnailUrl(imageUri, 110) }}
                                        style={{ width: '100%', height: '100%' }}
                                        className="h-full w-full"
                                        contentFit="cover"
                                        transition={150}
                                        cachePolicy="memory-disk"
                                    />
                                ) : (
                                    <Ionicons
                                        name="image-outline"
                                        size={18}
                                        color="#A1A1AA"
                                    />
                                )}
                            </View>

                            <View className="flex-1 pl-3 pr-2">
                                <Text
                                    className="text-[12.5px] font-bold leading-4 text-[#151515]"
                                    numberOfLines={2}
                                >
                                    {product.title}
                                </Text>

                                <View className="mt-1 flex-row items-center gap-1.5">
                                    {item.selectedVariant ? (
                                        <View className="rounded-[4px] bg-[#F0F2F0] px-1.5 py-0.5">
                                            <Text className="text-[9.5px] font-bold text-[#556D5C]">
                                                {item.selectedVariant.toUpperCase()}
                                            </Text>
                                        </View>
                                    ) : null}

                                    {product.variant &&
                                        !item.selectedVariant ? (
                                        <View className="rounded-[4px] bg-[#F0F2F0] px-1.5 py-0.5">
                                            <Text className="text-[9.5px] font-bold text-[#556D5C]">
                                                {product.variant.toUpperCase()}
                                            </Text>
                                        </View>
                                    ) : null}

                                    <Text className="text-[11px] text-[#71717A]">
                                        Qty:{" "}
                                        <Text className="font-bold text-[#151515]">
                                            {quantity}
                                        </Text>{" "}
                                        × ₦
                                        {discountedPrice.toLocaleString()}
                                    </Text>
                                </View>
                            </View>

                            <View className="items-end pl-1">
                                <PriceDisplay
                                    price={itemTotal}
                                    size="sm"
                                />
                            </View>
                        </View>
                    );
                })}
            </View>

            {/* Footer */}
            <View className="border-t border-[#EEF2EE] bg-[#FAFBF9] px-3.5 py-2.5">
                <View className="mb-1 flex-row items-center gap-1">
                    <Ionicons
                        name="time-outline"
                        size={11}
                        color="#71717A"
                    />

                    <Text className="text-[10px] text-[#71717A]">
                        Estimated merchant dispatch: 24–48 hrs
                    </Text>
                </View>

                <View className="flex-row items-center justify-between">
                    <Text className="text-[11.5px] font-medium text-[#71717A]">
                        Package Subtotal ({totalItemsInPackage}{" "}
                        {totalItemsInPackage === 1
                            ? "item"
                            : "items"}
                        ):
                    </Text>

                    <PriceDisplay
                        price={group.vendorTotal}
                        size="md"
                    />
                </View>
            </View>
        </View>
    );
}

export default memo(OrderPackageCard);

const styles = StyleSheet.create({
    cardShadow: {
        shadowColor: "#063C28",
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.03,
        shadowRadius: 6,
        elevation: 1,
    },
});