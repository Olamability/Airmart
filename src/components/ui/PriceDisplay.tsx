import React from 'react';
import { StyleProp, Text, View, ViewStyle } from 'react-native';

export type PriceSize = 'sm' | 'md' | 'lg' | 'xl';

export interface PriceDisplayProps {
    price: number;
    originalPrice?: number;
    discount?: number;
    size?: PriceSize;
    currency?: string;
    showDiscountBadge?: boolean;
    className?: string;
    priceClassName?: string;
    style?: StyleProp<ViewStyle>;
}

export default function PriceDisplay({
    price,
    originalPrice,
    discount,
    size = 'md',
    currency = '₦',
    showDiscountBadge = false,
    className = '',
    priceClassName = '',
    style,
}: PriceDisplayProps) {
    const sizeConfig = {
        sm: {
            price: 'text-[13px] font-extrabold',
            original: 'text-[10px]',
            badge: 'text-[9px] px-1 py-0.5',
        },
        md: {
            price: 'text-[15.5px] font-black',
            original: 'text-[11.5px]',
            badge: 'text-[10px] px-1.5 py-0.5',
        },
        lg: {
            price: 'text-[20px] font-black',
            original: 'text-[13px]',
            badge: 'text-[11px] px-2 py-0.5',
        },
        xl: {
            price: 'text-[26px] font-black',
            original: 'text-[15px]',
            badge: 'text-[12px] px-2.5 py-1',
        },
    }[size];

    const hasDiscount = (discount && discount > 0) || (originalPrice && originalPrice > price);

    return (
        <View
            style={style}
            className={`flex-row items-baseline gap-1.5 ${className}`}
        >
            <Text
                className={`text-forest tracking-tight ${sizeConfig.price} ${priceClassName}`}
            >
                {currency}
                {Math.round(price).toLocaleString()}
            </Text>

            {hasDiscount && originalPrice ? (
                <Text
                    className={`font-medium text-dark-muted line-through ${sizeConfig.original}`}
                >
                    {currency}
                    {Math.round(originalPrice).toLocaleString()}
                </Text>
            ) : null}

            {showDiscountBadge && discount && discount > 0 ? (
                <View className={`rounded-[6px] bg-discount ${sizeConfig.badge}`}>
                    <Text className="text-[10px] font-extrabold text-white">
                        -{discount}%
                    </Text>
                </View>
            ) : null}
        </View>
    );
}
