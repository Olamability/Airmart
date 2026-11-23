import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import {
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';

import { Category } from '@/types/marketplace';

interface CategoryBarProps {
    categories: Category[];
    selectedKey: string;
    onSelectCategory: (key: string) => void;
}

export default function CategoryBar({
    categories,
    selectedKey,
    onSelectCategory,
}: CategoryBarProps) {
    return (
        <View className="w-full my-1">
            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}
            >
                {categories.map((cat) => {
                    const key = cat.slug?.current || cat._id;
                    const isSelected = selectedKey === key;

                    return (
                        <TouchableOpacity
                            key={cat._id}
                            activeOpacity={0.8}
                            onPress={() => onSelectCategory(key)}
                            style={styles.pillShadow}
                            className={`flex-row items-center gap-1.5 py-2 px-3.5 rounded-full border ${
                                isSelected
                                    ? 'bg-forest border-forest'
                                    : 'bg-white border-border-subtle'
                            }`}
                            accessibilityRole="button"
                            accessibilityState={{ selected: isSelected }}
                            accessibilityLabel={`Filter by ${cat.title}`}
                        >
                            <Ionicons
                                name={(cat.icon as any) || 'pricetag-outline'}
                                size={14}
                                color={isSelected ? '#FFFFFF' : '#063C28'}
                            />
                            <Text
                                className={`text-[12.5px] font-bold ${
                                    isSelected ? 'text-white' : 'text-dark-secondary'
                                }`}
                            >
                                {cat.title}
                            </Text>
                        </TouchableOpacity>
                    );
                })}
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    scrollContent: {
        paddingHorizontal: 16,
        gap: 8,
    },
    pillShadow: {
        shadowColor: '#063C28',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.04,
        shadowRadius: 3,
        elevation: 1,
    },
});
