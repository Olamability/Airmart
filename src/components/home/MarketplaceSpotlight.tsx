import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export default function MarketplaceSpotlight() {
    const router = useRouter();
    return (
        <View className="w-full">
            <View style={styles.cardContainer}>
                {/* Background image overlay */}
                <Image
                    source={require('@/assets/images/home/spotlight-bg.png')}
                    style={StyleSheet.absoluteFill}
                    resizeMode="cover"
                />

                {/* Deep-green gradient overlay for rich contrast */}
                <LinearGradient
                    colors={['rgba(6, 60, 40, 0.94)', 'rgba(10, 74, 51, 0.90)']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={StyleSheet.absoluteFill}
                />

                {/* Subtle decorative glow ring */}
                <View style={styles.decorativeGlow} />

                {/* Main Content Area */}
                <View className="flex-1 justify-center pl-[18px] pr-1.5 py-3.5 z-[2]">
                    {/* Badge */}
                    <View className="flex-row items-center self-start bg-[rgba(255,255,255,0.12)] py-[3px] px-2 rounded-[12px] gap-1 mb-1.5">
                        <Ionicons
                            name="sparkles"
                            size={11}
                            color="#F28C28"
                        />
                        <Text className="text-[10px] font-bold text-white tracking-[0.5px]">
                            EXCLUSIVE DEAL
                        </Text>
                    </View>

                    {/* Headline */}
                    <Text className="text-[20px] font-extrabold text-white tracking-[-0.3px] leading-6">
                        {"Today's Top Deals"}
                    </Text>

                    {/* Subtitle */}
                    <Text className="mt-1 text-[12px] font-medium text-[#D4E7DC] leading-4 max-w-[185px]">
                        Save up to 25% on curated everyday essentials & tech
                    </Text>

                    {/* CTA Button */}
                    <TouchableOpacity
                        activeOpacity={0.82}
                        accessibilityRole="button"
                        accessibilityLabel="Shop today's top deals"
                        onPress={() => router.push('/(main)/marketplace' as any)}
                        className="mt-3 self-start flex-row items-center bg-[#F28C28] py-[7px] px-3.5 rounded-[12px] gap-1.5"
                        style={styles.ctaShadow}
                    >
                        <Text className="text-[13px] font-bold text-white tracking-[0.2px]">Shop Now</Text>
                        <Ionicons
                            name="arrow-forward"
                            size={13}
                            color="#FFFFFF"
                        />
                    </TouchableOpacity>
                </View>

                {/* Visual Area with Deal Artwork & Discount Badge */}
                <View className="relative w-[120px] justify-center items-center z-[1]">
                    {/* Floating Discount Tag */}
                    <View style={styles.discountBadge}>
                        <Text className="text-[11px] font-extrabold text-white">
                            -25%
                        </Text>
                    </View>

                    {/* Product Deal Image */}
                    <Image
                        source={require('@/assets/images/home/deal.png')}
                        style={styles.dealImage}
                        resizeMode="contain"
                    />
                </View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    cardContainer: {
        height: 172,
        width: '100%',
        flexDirection: 'row',
        position: 'relative',
        overflow: 'hidden',
        borderRadius: 22,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.16)',
        shadowColor: '#063C28',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.14,
        shadowRadius: 14,
        elevation: 4,
    },
    decorativeGlow: {
        position: 'absolute',
        top: -40,
        right: -30,
        width: 140,
        height: 140,
        borderRadius: 70,
        backgroundColor: 'rgba(59, 156, 60, 0.18)',
    },
    ctaShadow: {
        shadowColor: '#F28C28',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 6,
        elevation: 2,
    },
    discountBadge: {
        position: 'absolute',
        top: 14,
        right: 14,
        zIndex: 10,
        backgroundColor: '#E26D5C',
        paddingVertical: 3,
        paddingHorizontal: 7,
        borderRadius: 8,
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 4,
        elevation: 3,
    },
    dealImage: {
        position: 'absolute',
        right: -10,
        bottom: -15,
        width: 155,
        height: 155,
    },
});