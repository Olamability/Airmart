import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import {
    Image,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';

export default function ServiceGrid() {
    const router = useRouter();

    const handleNavigate = (destination: string) => {
        if (destination === 'marketplace') {
            router.push('/(main)/marketplace' as any);
        } else if (destination === 'groceries') {
            router.push({
                pathname: '/(main)/marketplace' as any,
                params: { category: 'groceries' },
            });
        } else if (destination === 'gadgets') {
            router.push({
                pathname: '/(main)/marketplace' as any,
                params: { category: 'gadget' },
            });
        } else {
            router.push('/(main)/explore');
        }
    };

    return (
        <View className="w-full mt-1">
            {/* Section Header */}
            <View className="flex-row items-end justify-between mb-0 px-0.5">

            </View>

            {/* Asymmetric 2x2 Grid Composition */}
            <View className="flex-row justify-between gap-3">
                {/* Left Column */}
                <View className="flex-1 gap-3">
                    {/* 1. Browse Groceries (Featured Tall Hero Card - 184px) */}
                    <TouchableOpacity
                        activeOpacity={0.84}
                        accessibilityRole="button"
                        accessibilityLabel="Browse Groceries"
                        onPress={() => handleNavigate('groceries')}
                        style={[styles.cardBase, styles.cardGroceries]}
                    >
                        {/* Decorative background aura */}
                        <View style={styles.groceriesAura} />

                        {/* Top Badge */}
                        <View className="flex-row items-center self-start bg-[rgba(255,255,255,0.14)] px-[7px] py-[3px] rounded-[10px] gap-1">
                            <Ionicons
                                name="leaf"
                                size={10}
                                color="#D7E8DC"
                            />
                            <Text className="text-[9px] font-extrabold text-[#D7E8DC] tracking-[0.4px]">
                                FRESH
                            </Text>
                        </View>

                        {/* Text Information */}
                        <View className="z-[2]">
                            <Text className="text-[16.5px] font-extrabold text-white tracking-[-0.3px] mt-1.5">
                                Browse Groceries
                            </Text>
                            <Text className="text-[11px] font-medium text-[#E0EBE3] leading-[15px] mt-0.5 max-w-[120px]">
                                Farm produce, daily staples & pantry
                            </Text>
                        </View>

                        {/* Bottom Asset & Action Pill */}
                        <View className="flex-row items-end justify-between mt-auto">
                            <View className="w-7 h-7 rounded-full bg-[rgba(255,255,255,0.16)] items-center justify-center">
                                <Ionicons
                                    name="arrow-forward"
                                    size={13}
                                    color="#FFFFFF"
                                />
                            </View>

                            <Image
                                source={require('@/assets/images/home/services/groceries.png')}
                                style={styles.imageGroceries}
                                resizeMode="contain"
                            />
                        </View>
                    </TouchableOpacity>

                    {/* 2. Pay Bills (Compact Card - 136px) */}
                    <TouchableOpacity
                        activeOpacity={0.84}
                        accessibilityRole="button"
                        accessibilityLabel="Pay Bills"
                        onPress={() => handleNavigate('bills')}
                        style={[styles.cardBase, styles.cardBills]}
                    >
                        <View className="z-[2]">
                            <View className="flex-row items-center self-start bg-[#DCE8F7] px-[7px] py-[3px] rounded-[10px] gap-1">
                                <Ionicons
                                    name="receipt-outline"
                                    size={14}
                                    color="#254E7B"
                                />
                                <Text className="text-[9px] font-extrabold text-[#254E7B] tracking-[0.4px]">
                                    INSTANT
                                </Text>
                            </View>

                            <Text className="text-[15px] font-extrabold text-white tracking-[-0.2px] mt-1.5">
                                Pay Bills
                            </Text>
                            <Text className="text-[11px] font-medium text-[#E0E9F5] leading-[14px] mt-px max-w-[95px]">
                                Electricity, TV & data
                            </Text>
                        </View>

                        <Image
                            source={require('@/assets/images/home/services/bills.png')}
                            style={styles.imageBills}
                            resizeMode="contain"
                        />
                    </TouchableOpacity>
                </View>

                {/* Right Column */}
                <View className="flex-1 gap-3">
                    {/* 3. Shop Gadgets (Compact Card - 136px) */}
                    <TouchableOpacity
                        activeOpacity={0.84}
                        accessibilityRole="button"
                        accessibilityLabel="Shop Gadgets"
                        onPress={() => handleNavigate('gadgets')}
                        style={[styles.cardBase, styles.cardGadgets]}
                    >
                        <View className="z-[2]">
                            <View className="flex-row items-center self-start bg-[#FFF0DF] px-[7px] py-[3px] rounded-[10px] gap-1">
                                <Ionicons
                                    name="headset-outline"
                                    size={14}
                                    color="#8A3E08"
                                />
                                <Text className="text-[9px] font-extrabold text-[#8A3E08] tracking-[0.4px]">
                                    TECH
                                </Text>
                            </View>

                            <Text className="text-[15px] font-extrabold text-[#492508] tracking-[-0.2px] mt-1.5">
                                Shop Gadgets
                            </Text>
                            <Text className="text-[11px] font-medium text-[#542F13] leading-[14px] mt-px max-w-[95px]">
                                Electronics & accessories
                            </Text>
                        </View>

                        <Image
                            source={require('@/assets/images/home/services/gadgets.png')}
                            style={styles.imageGadgets}
                            resizeMode="contain"
                        />
                    </TouchableOpacity>

                    {/* 4. spaazr Marketplace (Featured Deep-Green Card - 184px) */}
                    <TouchableOpacity
                        activeOpacity={0.84}
                        accessibilityRole="button"
                        accessibilityLabel="Spaazr Marketplace"
                        onPress={() => handleNavigate('marketplace')}
                        style={[styles.cardBase, styles.cardMarketplace]}
                    >
                        {/* Decorative subtle aura */}
                        <View style={styles.marketplaceAura} />

                        {/* Top Badge */}
                        <View className="flex-row items-center self-start bg-[#E9E4F2] px-[7px] py-[3px] rounded-[10px] gap-1">
                            <Ionicons
                                name="storefront"
                                size={10}
                                color="#51466B"
                            />
                            <Text className="text-[9px] font-extrabold text-[#51466B] tracking-[0.4px]">
                                DISCOVER
                            </Text>
                        </View>

                        {/* Text Information */}
                        <View className="z-[2]">
                            <Text className="text-[16.5px] font-extrabold text-white tracking-[-0.3px] mt-1.5">
                                Spaazr Marketplace
                            </Text>
                            <Text className="text-[11px] font-medium text-[#E8E4F0] leading-[15px] mt-0.5">
                                Thousands of verified sellers & brands
                            </Text>
                        </View>

                        {/* Bottom Action Strip */}
                        <View className="mt-auto">
                            <View className="flex-row items-center self-start bg-[#E9E4F2] px-2.5 py-1.5 rounded-[12px] gap-[5px] border border-[rgba(255,255,255,0.15)]">
                                <Text className="text-[11px] font-bold text-[#51466B]">
                                    Explore Stores
                                </Text>
                                <Ionicons
                                    name="arrow-forward"
                                    size={12}
                                    color="#51466B"
                                />
                            </View>
                        </View>
                    </TouchableOpacity>
                </View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    cardBase: {
        position: 'relative',
        borderRadius: 20,
        overflow: 'hidden',
        padding: 14,
        justifyContent: 'space-between',
        shadowColor: '#26382D',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.10,
        shadowRadius: 10,
        elevation: 5,
    },

    /* 1. Groceries */
    cardGroceries: {
        height: 184,
        backgroundColor: '#3E614B',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.20)',
    },
    groceriesAura: {
        position: 'absolute',
        top: -30,
        right: -30,
        width: 100,
        height: 100,
        borderRadius: 50,
        backgroundColor: 'rgba(255,255,255,0.07',
    },
    imageGroceries: {
        width: 76,
        height: 70,
        marginBottom: -4,
        marginRight: -6,
    },

    /* 2. Bills */
    cardBills: {
        height: 136,
        backgroundColor: '#34537C',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.20)',
    },
    imageBills: {
        position: 'absolute',
        right: 4,
        bottom: 4,
        width: 80,
        height: 80,
    },

    /* 3. Gadgets */
    cardGadgets: {
        height: 136,
        backgroundColor: '#FA7A12',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.32)',
    },
    imageGadgets: {
        position: 'absolute',
        right: 4,
        bottom: 4,
        width: 80,
        height: 80,
    },

    /* 4. Marketplace */
    cardMarketplace: {
        height: 184,
        backgroundColor: '#56536C',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.20)',
    },
    marketplaceAura: {
        position: 'absolute',
        bottom: -20,
        right: -20,
        width: 100,
        height: 100,
        borderRadius: 50,
        backgroundColor: 'rgba(255,255,255,0.07)',
    },
});