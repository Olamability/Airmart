
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

export default function WishlistEmptyState() {
    const router = useRouter();

    const handleContinueShopping = () => {
        router.push('/(main)/marketplace' as any);
    };

    return (
        <View className="flex-1 items-center justify-center px-8 py-12">
            {/* Empty State Icon */}
            <View className="w-24 h-24 rounded-full bg-[#FFF1F0] items-center justify-center mb-6">
                <Ionicons
                    name="heart-outline"
                    size={46}
                    color="#E26D5C"
                />
            </View>

            {/* Heading */}
            <Text className="text-[20px] font-extrabold text-dark text-center mb-2">
                Your Wishlist is Empty
            </Text>

            {/* Description */}
            <Text className="text-[13px] text-dark-muted text-center leading-[21px] mb-7">
                You haven't saved any products yet. Explore our marketplace
                and tap the heart icon on products you love.
            </Text>

            {/* Continue Shopping */}
            <Pressable
                onPress={handleContinueShopping}
                accessibilityRole="button"
                accessibilityLabel="Continue shopping"
                className="flex-row items-center justify-center gap-2 bg-forest px-7 py-3.5 rounded-xl"
                style={({ pressed }) => ({
                    opacity: pressed ? 0.85 : 1,
                })}
            >
                <Ionicons
                    name="bag-handle-outline"
                    size={17}
                    color="#FFFFFF"
                />

                <Text className="text-white text-[13px] font-bold">
                    Continue Shopping
                </Text>
            </Pressable>
        </View>
    );
}
