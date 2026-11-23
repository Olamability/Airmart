import { Text, TouchableOpacity, View } from 'react-native';

import CategoryBar from '@/components/marketplace/CategoryBar';
import { Category } from '@/types/marketplace';

interface MarketplaceCategoriesProps {
    categories: Category[];
    selectedCategory: string;
    onSelectCategory: (key: string) => void;
    onReset: () => void;
}

export default function MarketplaceCategories({
    categories,
    selectedCategory,
    onSelectCategory,
    onReset,
}: MarketplaceCategoriesProps) {
    return (
        <View className="bg-canvas">
            <View className="flex-row items-center justify-between px-4 pb-1.5 pt-3.5">
                <Text className="text-base font-extrabold tracking-tight text-forest">
                    Shop by Category
                </Text>

                {selectedCategory !== 'all' && (
                    <TouchableOpacity
                        onPress={onReset}
                        hitSlop={{
                            top: 8,
                            bottom: 8,
                            left: 8,
                            right: 8,
                        }}
                    >
                        <Text className="text-xs font-bold text-accent">
                            Reset filter
                        </Text>
                    </TouchableOpacity>
                )}
            </View>

            <CategoryBar
                categories={categories}
                selectedKey={selectedCategory}
                onSelectCategory={onSelectCategory}
            />
        </View>
    );
}