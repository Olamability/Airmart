import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import {
    ActivityIndicator,
    StyleProp,
    StyleSheet,
    Text,
    TouchableOpacity,
    TouchableOpacityProps,
    View,
    ViewStyle,
} from 'react-native';

export type ButtonVariant =
    | 'primary'
    | 'accent'
    | 'secondary'
    | 'outline'
    | 'ghost'
    | 'danger';

export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends Omit<TouchableOpacityProps, 'children'> {
    title?: string;
    children?: React.ReactNode;
    variant?: ButtonVariant;
    size?: ButtonSize;
    loading?: boolean;
    disabled?: boolean;
    icon?: keyof typeof Ionicons.glyphMap;
    iconPosition?: 'left' | 'right';
    iconColor?: string;
    iconSize?: number;
    className?: string;
    textClassName?: string;
    style?: StyleProp<ViewStyle>;
}

export default function Button({
    title,
    children,
    variant = 'primary',
    size = 'md',
    loading = false,
    disabled = false,
    icon,
    iconPosition = 'left',
    iconColor,
    iconSize,
    className = '',
    textClassName = '',
    style,
    onPress,
    ...rest
}: ButtonProps) {
    const isDisabled = disabled || loading;

    // Size mappings
    const sizeClasses = {
        sm: 'h-8 px-3 rounded-[10px]',
        md: 'h-11 px-5 rounded-[14px]',
        lg: 'h-14 px-6 rounded-[16px]',
    }[size];

    const textSizeClasses = {
        sm: 'text-xs font-bold',
        md: 'text-[14px] font-bold tracking-tight',
        lg: 'text-[15.5px] font-extrabold tracking-tight',
    }[size];

    const defaultIconSize = {
        sm: 14,
        md: 17,
        lg: 19,
    }[size];

    // Variant mappings
    const variantContainerClasses = {
        primary: 'bg-forest',
        accent: 'bg-accent',
        secondary: 'bg-forest-soft border border-forest-border',
        outline: 'bg-white border border-border-subtle',
        ghost: 'bg-transparent',
        danger: 'bg-discount',
    }[variant];

    const variantTextClasses = {
        primary: 'text-white',
        accent: 'text-white',
        secondary: 'text-forest',
        outline: 'text-forest',
        ghost: 'text-forest',
        danger: 'text-white',
    }[variant];

    const defaultColor = {
        primary: '#FFFFFF',
        accent: '#FFFFFF',
        secondary: '#063C28',
        outline: '#063C28',
        ghost: '#063C28',
        danger: '#FFFFFF',
    }[variant];

    const resolvedIconColor = iconColor || defaultColor;
    const resolvedIconSize = iconSize || defaultIconSize;

    // Subtle elevation shadow for primary/accent buttons when enabled
    const shadowStyle =
        !isDisabled && (variant === 'primary' || variant === 'accent' || variant === 'danger')
            ? styles[variant]
            : undefined;

    return (
        <TouchableOpacity
            activeOpacity={0.84}
            disabled={isDisabled}
            onPress={onPress}
            style={[shadowStyle, style]}
            className={`flex-row items-center justify-center gap-2 ${sizeClasses} ${variantContainerClasses} ${
                isDisabled ? 'opacity-55' : ''
            } ${className}`}
            accessibilityRole="button"
            accessibilityState={{ disabled: isDisabled, busy: loading }}
            {...rest}
        >
            {loading ? (
                <ActivityIndicator
                    size="small"
                    color={resolvedIconColor}
                />
            ) : (
                <>
                    {icon && iconPosition === 'left' && (
                        <Ionicons
                            name={icon}
                            size={resolvedIconSize}
                            color={resolvedIconColor}
                        />
                    )}

                    {title ? (
                        <Text
                            className={`${textSizeClasses} ${variantTextClasses} ${textClassName}`}
                        >
                            {title}
                        </Text>
                    ) : (
                        children
                    )}

                    {icon && iconPosition === 'right' && (
                        <Ionicons
                            name={icon}
                            size={resolvedIconSize}
                            color={resolvedIconColor}
                        />
                    )}
                </>
            )}
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    primary: {
        shadowColor: '#063C28',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 5,
        elevation: 2,
    },
    accent: {
        shadowColor: '#F28C28',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 5,
        elevation: 2,
    },
    danger: {
        shadowColor: '#E26D5C',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
        elevation: 2,
    },
});
