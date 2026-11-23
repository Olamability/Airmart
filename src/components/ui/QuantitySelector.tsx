import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleProp, Text, TouchableOpacity, View, ViewStyle } from 'react-native';

export type QuantitySize = 'sm' | 'md';

export interface QuantitySelectorProps {
    quantity: number;
    onIncrement: () => void;
    onDecrement: () => void;
    min?: number;
    max?: number;
    disabled?: boolean;
    size?: QuantitySize;
    showTrashOnMin?: boolean;
    className?: string;
    style?: StyleProp<ViewStyle>;
}

export default function QuantitySelector({
    quantity,
    onIncrement,
    onDecrement,
    min = 1,
    max = 999,
    disabled = false,
    size = 'md',
    showTrashOnMin = false,
    className = '',
    style,
}: QuantitySelectorProps) {
    const isDecrementDisabled = disabled || (!showTrashOnMin && quantity <= min);
    const isIncrementDisabled = disabled || quantity >= max;

    const sizeConfig = {
        sm: {
            container: 'h-8 px-1 rounded-[10px]',
            btn: 'w-6 h-6 rounded-[8px]',
            icon: 13,
            text: 'w-6 text-[12.5px] font-bold',
        },
        md: {
            container: 'h-11 px-1.5 rounded-[14px]',
            btn: 'w-8 h-8 rounded-[10px]',
            icon: 16,
            text: 'w-8 text-[14px] font-extrabold',
        },
    }[size];

    return (
        <View
            style={style}
            className={`flex-row items-center border border-border-subtle bg-surface-subtle ${sizeConfig.container} ${className}`}
        >
            <TouchableOpacity
                activeOpacity={0.7}
                onPress={onDecrement}
                disabled={isDecrementDisabled}
                className={`items-center justify-center bg-white shadow-sm ${sizeConfig.btn} ${
                    isDecrementDisabled ? 'opacity-35' : ''
                }`}
                accessibilityRole="button"
                accessibilityLabel="Decrease quantity"
            >
                <Ionicons
                    name={showTrashOnMin && quantity <= min ? 'trash-outline' : 'remove'}
                    size={sizeConfig.icon}
                    color={showTrashOnMin && quantity <= min ? '#E26D5C' : '#063C28'}
                />
            </TouchableOpacity>

            <Text
                className={`text-center text-dark ${sizeConfig.text}`}
                numberOfLines={1}
            >
                {quantity}
            </Text>

            <TouchableOpacity
                activeOpacity={0.7}
                onPress={onIncrement}
                disabled={isIncrementDisabled}
                className={`items-center justify-center bg-white shadow-sm ${sizeConfig.btn} ${
                    isIncrementDisabled ? 'opacity-35' : ''
                }`}
                accessibilityRole="button"
                accessibilityLabel="Increase quantity"
            >
                <Ionicons
                    name="add"
                    size={sizeConfig.icon}
                    color="#063C28"
                />
            </TouchableOpacity>
        </View>
    );
}
