import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import Logo from '@/components/ui/Logo';
import { selectTotalItems, useCartStore } from '@/store/cartStore';

export default function HomeHeader() {
    const router = useRouter();
    const totalItems = useCartStore(selectTotalItems);

    return (
        <View className="h-[52px] w-full flex-row items-center justify-between px-1">
            {/* User Avatar */}
            <TouchableOpacity
                activeOpacity={0.75}
                accessibilityRole="button"
                accessibilityLabel="Open user profile"
                onPress={() => router.push('/(main)/account')}
                className="relative h-[42px] w-[42px] items-center justify-center rounded-[21px] border border-[#E1E6E1] bg-white"
                style={styles.avatarButtonShadow}
            >
                <View className="h-9 w-9 items-center justify-center rounded-[18px] bg-[#EAF5EE]">
                    <Ionicons
                        name="person"
                        size={18}
                        color="#063C28"
                    />
                </View>

                {/* Active online dot */}
                <View className="absolute bottom-0 right-0 h-[11px] w-[11px] rounded-[6px] border-2 border-white bg-[#3B9C3C]" />
            </TouchableOpacity>

            {/* spaazr Brand Logo */}
            <Logo />

            {/* Shopping Cart Button */}
            <TouchableOpacity
                activeOpacity={0.75}
                accessibilityRole="button"
                accessibilityLabel="Open shopping cart"
                onPress={() => router.push('/(main)/cart')}
                className="relative h-[42px] w-[42px] items-center justify-center rounded-[21px] border border-[#E1E6E1] bg-white"
                style={styles.cartButtonShadow}
            >
                <Ionicons
                    name="cart-outline"
                    size={20}
                    color="#063C28"
                />

                {/* Cart Item Count Badge */}
                {totalItems > 0 ? (
                    <View className="absolute -top-[3px] -right-[3px] h-[18px] min-w-[18px] items-center justify-center rounded-[9px] border-2 border-white bg-[#F28C28] px-[3px]">
                        <Text className="text-center text-[9px] font-extrabold text-white">
                            {totalItems > 99 ? '99+' : totalItems}
                        </Text>
                    </View>
                ) : null}
            </TouchableOpacity>
        </View>
    );
}

const styles = StyleSheet.create({
    avatarButtonShadow: {
        shadowColor: '#063C28',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 6,
        elevation: 2,
    },
    cartButtonShadow: {
        shadowColor: '#063C28',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 6,
        elevation: 2,
    },
});