
import { useUser } from '@clerk/expo';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import {
    Pressable,
    ScrollView,
    Text,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import HomeGreeting from '@/components/home/HomeGreeting';
import HomeHeader from '@/components/home/HomeHeader';
import LogisticsCard from '@/components/home/LogisticsCard';
import ServiceGrid from '@/components/home/ServiceGrid';

export default function HomeScreen() {
    const { user } = useUser();

    const displayName =
        user?.firstName ||
        user?.fullName?.split(' ')[0] ||
        'there';

    return (
        <View className="flex-1 overflow-hidden bg-[#E8EEE9]">
            <StatusBar style="dark" />

            <SafeAreaView
                className="flex-1 bg-[#E8EEE9]"
                edges={['top']}
            >
                {/* Decorative Background Aura */}
                <View
                    pointerEvents="none"
                    className="absolute -left-10 top-0 z-0 h-[220px] w-[220px] rounded-full bg-[#063C28]/[0.035]"
                />

                <View
                    pointerEvents="none"
                    className="absolute -right-[60px] top-[120px] z-0 h-[240px] w-[240px] rounded-full bg-[#F28C28]/[0.03]"
                />

                {/* Brand Header */}
                <View className="z-10 bg-white px-4 pb-2 pt-1">
                    <HomeHeader />
                </View>

                <View className="z-10 h-px w-full bg-[#EAE6DE]" />

                {/* Main Dashboard */}
                <ScrollView
                    className="flex-1"
                    showsVerticalScrollIndicator={false}
                    contentContainerClassName="px-4 pt-[10px] pb-[100px]"
                    bounces
                >
                    {/* Greeting */}
                    <HomeGreeting name={displayName} />

                    {/* Marketplace Spotlight */}
                    <View className="mt-[4px]">
                        {/* <MarketplaceSpotlight /> */}
                    </View>

                    {/* Service Grid */}
                    <View className="mt-[6px]">
                        <ServiceGrid />
                    </View>

                    {/* Track Orders Shortcut */}
                    <Pressable
                        onPress={() => router.push('/orders')}
                        accessibilityRole="button"
                        accessibilityLabel="Track your orders"
                        className="mt-4 flex-row items-center rounded-2xl border border-[#DCE8DF] bg-white p-4 active:opacity-80"
                    >
                        <View className="h-12 w-12 items-center justify-center rounded-xl bg-[#063C28]/[0.08]">
                            <Ionicons
                                name="receipt-outline"
                                size={25}
                                color="#063C28"
                            />
                        </View>

                        <View className="ml-3 flex-1">
                            <Text className="text-sm font-bold text-[#063C28]">
                                Track Your Orders
                            </Text>

                            <Text className="mt-1 text-xs text-[#737B75]">
                                View your purchases and delivery updates
                            </Text>
                        </View>

                        <Ionicons
                            name="chevron-forward"
                            size={20}
                            color="#063C28"
                        />
                    </Pressable>

                    {/* Logistics */}
                    <View className="mt-[10px]">
                        <LogisticsCard />
                    </View>
                </ScrollView>
            </SafeAreaView>
        </View>
    );
}
