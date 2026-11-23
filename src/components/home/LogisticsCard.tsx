import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import {
    Image,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';

export default function LogisticsCard() {
    const router = useRouter();

    const handlePress = () => {
        router.push('/(main)/explore');
    };

    return (
        <TouchableOpacity
            activeOpacity={0.86}
            accessibilityRole="button"
            accessibilityLabel="Open Spaazr Logistics"
            onPress={handlePress}
            style={styles.card}
        >
            {/* Subtle background glow */}
            <View style={styles.backgroundGlow} />

            {/* Left Content Area */}
            <View className="flex-1 z-[2] pr-1.5">
                <View className="flex-row items-center mb-1.5">
                    <View className="flex-row items-center bg-[rgba(255,255,255,0.14)] px-[7px] py-[3px] rounded-[10px] gap-1">
                        <Ionicons
                            name="speedometer-outline"
                            size={11}
                            color="#F28C28"
                        />
                        <Text className="text-[9px] font-extrabold text-[#F28C28] tracking-[0.4px]">
                            EXPRESS COURIER
                        </Text>
                    </View>
                </View>

                <Text className="text-[17px] font-extrabold text-white tracking-[-0.3px]">
                    spaazr Logistics
                </Text>

                <Text className="mt-[3px] text-[11.5px] font-medium text-[#D4E7DC] leading-[16px] max-w-[210px]">
                    Send packages, book riders & track deliveries across town
                </Text>

                <View className="flex-row items-center mt-2.5 gap-1.5">
                    <Text className="text-[12px] font-bold text-[#F28C28]">Book Delivery</Text>
                    <View className="w-5 h-5 rounded-full bg-[#F28C28] items-center justify-center">
                        <Ionicons
                            name="arrow-forward"
                            size={12}
                            color="#FFFFFF"
                        />
                    </View>
                </View>
            </View>

            {/* Right Asset Area */}
            <View className="w-[90px] h-[90px] items-center justify-center z-[1]">
                <Image
                    source={require('@/assets/images/home/services/logistics.png')}
                    style={styles.logisticsImage}
                    resizeMode="contain"
                />
            </View>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    card: {
        width: '100%',
        minHeight: 116,
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 16,
        paddingHorizontal: 16,
        borderRadius: 22,
        backgroundColor: '#063C28',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.18)',
        overflow: 'hidden',
        position: 'relative',
        shadowColor: '#063C28',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.12,
        shadowRadius: 10,
        elevation: 5,
    },
    backgroundGlow: {
        position: 'absolute',
        top: -30,
        right: 40,
        width: 120,
        height: 120,
        borderRadius: 60,
        backgroundColor: 'rgba(220, 232, 223, 0.10)',
    },
    logisticsImage: {
        width: 85,
        height: 80,
    },
});