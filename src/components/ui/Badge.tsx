import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleProp, Text, View, ViewStyle } from 'react-native';

export type BadgeVariant =
    | 'verified'
    | 'success'
    | 'discount'
    | 'warning'
    | 'danger'
    | 'primary'
    | 'neutral'
    | 'outline'
    | 'pending'
    | 'processing'
    | 'shipped'
    | 'delivered'
    | 'cancelled'
    | 'hot'
    | 'new'
    | 'info';

export type BadgeSize = 'sm' | 'md';

export interface BadgeProps {
    label?: string;
    children?: React.ReactNode;
    variant?: BadgeVariant;
    size?: BadgeSize;
    icon?: keyof typeof Ionicons.glyphMap;
    iconSize?: number;
    className?: string;
    textClassName?: string;
    style?: StyleProp<ViewStyle>;
}

export default function Badge({
    label,
    children,
    variant = 'neutral',
    size = 'md',
    icon,
    iconSize,
    className = '',
    textClassName = '',
    style,
}: BadgeProps) {
    const sizeClasses = {
        sm: 'py-0.5 px-1.5 rounded-[6px]',
        md: 'py-1 px-2.5 rounded-[8px]',
    }[size];

    const textSizeClasses = {
        sm: 'text-[9.5px] font-bold tracking-wider uppercase',
        md: 'text-[11px] font-bold tracking-wide',
    }[size];

    const defaultIconSize = {
        sm: 10,
        md: 12,
    }[size];

    const variantContainerClasses = {
        verified: 'bg-forest-soft border border-forest-border',
        success: 'bg-forest-soft border border-[#A7F3D0]',
        discount: 'bg-discount',
        warning: 'bg-[#FFFBEB] border border-[#FDE68A]',
        danger: 'bg-[#FEF2F2] border border-[#FECACA]',
        primary: 'bg-forest',
        neutral: 'bg-[#F4F5F4] border border-[#E5E7EB]',
        outline: 'bg-white border border-[#E5E7EB]',
        pending: 'bg-[#FFFBEB] border border-[#FDE68A]',
        processing: 'bg-[#EFF6FF] border border-[#BFDBFE]',
        shipped: 'bg-[#FAF5FF] border border-[#E9D5FF]',
        delivered: 'bg-[#ECFDF5] border border-[#A7F3D0]',
        cancelled: 'bg-[#FEF2F2] border border-[#FECACA]',
        hot: 'bg-[#FDECE9]',
        new: 'bg-forest',
        info: 'bg-[#EFF6FF] border border-[#BFDBFE]',
    }[variant];

    const variantTextClasses = {
        verified: 'text-forest',
        success: 'text-[#065F46]',
        discount: 'text-white',
        warning: 'text-[#92400E]',
        danger: 'text-[#B91C1C]',
        primary: 'text-white',
        neutral: 'text-dark-body',
        outline: 'text-[#374151]',
        pending: 'text-[#92400E]',
        processing: 'text-[#1E40AF]',
        shipped: 'text-[#6B21A8]',
        delivered: 'text-[#065F46]',
        cancelled: 'text-[#991B1B]',
        hot: 'text-discount',
        new: 'text-white',
        info: 'text-[#1E40AF]',
    }[variant];

    const defaultIconColors = {
        verified: '#063C28',
        success: '#065F46',
        discount: '#FFFFFF',
        warning: '#D97706',
        danger: '#DC2626',
        primary: '#FFFFFF',
        neutral: '#71717A',
        outline: '#4B5563',
        pending: '#D97706',
        processing: '#2563EB',
        shipped: '#7C3AED',
        delivered: '#059669',
        cancelled: '#DC2626',
        hot: '#E26D5C',
        new: '#FFFFFF',
        info: '#2563EB',
    }[variant];

    const defaultIcons: Partial<Record<BadgeVariant, keyof typeof Ionicons.glyphMap>> = {
        verified: 'shield-checkmark',
        pending: 'time-outline',
        processing: 'sync-outline',
        shipped: 'bicycle-outline',
        delivered: 'checkmark-circle-outline',
        cancelled: 'close-circle-outline',
        hot: 'flame',
    };

    const resolvedIcon = icon || defaultIcons[variant];
    const resolvedIconSize = iconSize || defaultIconSize;

    return (
        <View
            style={style}
            className={`flex-row items-center self-start gap-1 ${sizeClasses} ${variantContainerClasses} ${className}`}
        >
            {resolvedIcon && (
                <Ionicons
                    name={resolvedIcon}
                    size={resolvedIconSize}
                    color={defaultIconColors}
                />
            )}
            {label ? (
                <Text
                    className={`${textSizeClasses} ${variantTextClasses} ${textClassName}`}
                    numberOfLines={1}
                >
                    {label}
                </Text>
            ) : (
                children
            )}
        </View>
    );
}
