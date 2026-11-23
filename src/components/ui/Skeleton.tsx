import React, { useEffect, useRef, useState } from 'react';
import {
    AccessibilityInfo,
    Animated,
    DimensionValue,
    StyleProp,
    View,
    ViewStyle,
} from 'react-native';

export interface SkeletonProps {
    width?: DimensionValue;
    height?: DimensionValue;
    borderRadius?: number;
    className?: string;
    style?: StyleProp<ViewStyle>;
}

/**
 * Reusable shimmer skeleton component.
 * Pulses gently to indicate background loading.
 * Automatically respects device accessibility settings for reduced motion.
 */
export default function Skeleton({
    width,
    height,
    borderRadius = 8,
    className = '',
    style,
}: SkeletonProps) {
    const opacityAnim = useRef(new Animated.Value(0.35)).current;
    const [reduceMotion, setReduceMotion] = useState(false);

    useEffect(() => {
        let isMounted = true;

        AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
            if (isMounted) {
                setReduceMotion(enabled);
            }
        });

        const subscription = AccessibilityInfo.addEventListener(
            'reduceMotionChanged',
            (enabled) => {
                setReduceMotion(enabled);
            },
        );

        return () => {
            isMounted = false;
            subscription?.remove();
        };
    }, []);

    useEffect(() => {
        if (reduceMotion) {
            opacityAnim.setValue(0.5);
            return;
        }

        const pulseAnimation = Animated.loop(
            Animated.sequence([
                Animated.timing(opacityAnim, {
                    toValue: 0.85,
                    duration: 850,
                    useNativeDriver: true,
                }),
                Animated.timing(opacityAnim, {
                    toValue: 0.35,
                    duration: 850,
                    useNativeDriver: true,
                }),
            ]),
        );

        pulseAnimation.start();

        return () => {
            pulseAnimation.stop();
        };
    }, [reduceMotion, opacityAnim]);

    const customStyle: ViewStyle = {
        ...(width !== undefined ? { width } : {}),
        ...(height !== undefined ? { height } : {}),
        ...(borderRadius !== undefined ? { borderRadius } : {}),
    };

    return (
        <Animated.View
            className={`bg-[#DCE3DC] ${className}`}
            style={[customStyle, { opacity: opacityAnim }, style]}
        />
    );
}
