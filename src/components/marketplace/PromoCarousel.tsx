import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useRef, useState } from 'react';
import {
    Dimensions,
    FlatList,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';

import { PromotionalCollection } from '@/types/marketplace';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_WIDTH = SCREEN_WIDTH - 32;

interface PromoCarouselProps {
    collections: PromotionalCollection[];
    onSelectCollection?: (col: PromotionalCollection) => void;
}

export default function PromoCarousel({
    collections,
    onSelectCollection,
}: PromoCarouselProps) {
    const [activeIndex, setActiveIndex] = useState(0);
    const flatListRef = useRef<FlatList>(null);

    const handleScroll = (event: any) => {
        const slideIndex = Math.round(
            event.nativeEvent.contentOffset.x / CARD_WIDTH,
        );
        setActiveIndex(slideIndex);
    };

    return (
        <View className="w-full my-1">
            <FlatList
                ref={flatListRef}
                data={collections}
                keyExtractor={(item) => item.id}
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                onScroll={handleScroll}
                scrollEventThrottle={16}
                snapToInterval={CARD_WIDTH + 12}
                decelerationRate="fast"
                contentContainerStyle={styles.listContent}
                renderItem={({ item }) => (
                    <TouchableOpacity
                        activeOpacity={0.92}
                        onPress={() => onSelectCollection?.(item)}
                        style={[{ width: CARD_WIDTH }, styles.cardShadow]}
                        className="h-[154px] rounded-[22px] overflow-hidden relative border border-white/20"
                    >
                        {/* Gradient Backdrop */}
                        <LinearGradient
                            colors={item.gradientColors}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 1 }}
                            style={StyleSheet.absoluteFill}
                        />

                        {/* Ambient decorative glow ring */}
                        <View className="absolute -top-10 -right-8 w-36 h-36 rounded-full bg-accent/15" />
                        <View className="absolute -bottom-8 left-5 w-24 h-24 rounded-full bg-green/20" />

                        {/* Content Area */}
                        <View className="flex-1 p-4 justify-between z-10">
                            {/* Top Badge & Discount */}
                            <View className="flex-row items-center justify-between">
                                <View className="flex-row items-center gap-1 bg-white/15 py-1 px-2.5 rounded-full">
                                    <Ionicons
                                        name="sparkles"
                                        size={10}
                                        color="#F28C28"
                                    />
                                    <Text className="text-[9.5px] font-extrabold text-white tracking-wider uppercase">
                                        {item.badge}
                                    </Text>
                                </View>

                                {item.discountText ? (
                                    <View className="bg-discount py-1 px-2.5 rounded-[8px]">
                                        <Text className="text-[10.5px] font-black text-white">
                                            {item.discountText}
                                        </Text>
                                    </View>
                                ) : null}
                            </View>

                            {/* Headline */}
                            <Text
                                className="text-[19px] font-black text-white tracking-tight mt-0.5"
                                numberOfLines={1}
                            >
                                {item.title}
                            </Text>

                            {/* Subtitle */}
                            <Text
                                className="text-xs text-[#D4E7DC] leading-4 font-medium max-w-[260px]"
                                numberOfLines={2}
                            >
                                {item.subtitle}
                            </Text>

                            {/* Bottom CTA Pill */}
                            <View className="self-start flex-row items-center gap-1 bg-accent py-1.5 px-3 rounded-[12px] mt-0.5">
                                <Text className="text-xs font-extrabold text-white">
                                    Explore Deals
                                </Text>
                                <Ionicons
                                    name="arrow-forward"
                                    size={12}
                                    color="#FFFFFF"
                                />
                            </View>
                        </View>
                    </TouchableOpacity>
                )}
            />

            {/* Pagination Dots */}
            {collections.length > 1 ? (
                <View className="flex-row items-center justify-center gap-1.5 mt-2.5">
                    {collections.map((_, idx) => (
                        <View
                            key={idx}
                            className={`h-1.5 rounded-full transition-all ${
                                activeIndex === idx
                                    ? 'w-[18px] bg-forest'
                                    : 'w-1.5 bg-[#CBD5E1]'
                            }`}
                        />
                    ))}
                </View>
            ) : null}
        </View>
    );
}

const styles = StyleSheet.create({
    listContent: {
        paddingHorizontal: 16,
        gap: 12,
    },
    cardShadow: {
        shadowColor: '#063C28',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.12,
        shadowRadius: 10,
        elevation: 4,
    },
});
