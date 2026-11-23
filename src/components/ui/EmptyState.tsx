import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleProp, Text, View, ViewStyle } from 'react-native';

import Button, { ButtonProps } from './Button';

export interface EmptyStateProps {
    icon?: keyof typeof Ionicons.glyphMap;
    iconColor?: string;
    iconBg?: string;
    title: string;
    description?: string;
    actionLabel?: string;
    onAction?: () => void;
    actionProps?: Partial<ButtonProps>;
    children?: React.ReactNode;
    className?: string;
    style?: StyleProp<ViewStyle>;
}

export default function EmptyState({
    icon = 'basket-outline',
    iconColor = '#063C28',
    iconBg = '#EAF5EE',
    title,
    description,
    actionLabel,
    onAction,
    actionProps,
    children,
    className = '',
    style,
}: EmptyStateProps) {
    return (
        <View
            style={style}
            className={`items-center justify-center px-6 py-12 ${className}`}
        >
            <View
                style={{ backgroundColor: iconBg }}
                className="mb-4 h-20 w-20 items-center justify-center rounded-full shadow-sm"
            >
                <Ionicons
                    name={icon}
                    size={38}
                    color={iconColor}
                />
            </View>

            <Text className="text-center text-[19px] font-extrabold text-forest">
                {title}
            </Text>

            {description ? (
                <Text className="mt-2 max-w-[280px] text-center text-[13px] leading-5 text-dark-body">
                    {description}
                </Text>
            ) : null}

            {actionLabel && onAction ? (
                <View className="mt-6">
                    <Button
                        title={actionLabel}
                        onPress={onAction}
                        variant="primary"
                        size="md"
                        {...actionProps}
                    />
                </View>
            ) : null}

            {children}
        </View>
    );
}
