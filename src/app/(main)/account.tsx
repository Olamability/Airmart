import { useAuth } from "@clerk/expo";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { ScrollView, Text, TouchableOpacity, View } from "react-native";
import {
    SafeAreaView,
    useSafeAreaInsets,
} from "react-native-safe-area-context";

import { Badge, Button } from "@/components/ui";
import { useAppSession } from "@/context/AppSessionContext";

export default function AccountScreen() {
    /**
     * AppSessionContext is now the source of truth for whether the
     * application is operating as a guest or authenticated user.
     *
     * Clerk is still used directly for authentication operations such
     * as signing out.
     */
    const { isAuthenticated, isGuest, user } = useAppSession();
    const { signOut } = useAuth();

    const router = useRouter();
    const insets = useSafeAreaInsets();

    /**
     * Sign out through Clerk.
     *
     * AppSessionContext will automatically transition from:
     *
     * authenticated → guest
     *
     * once Clerk finishes clearing the session.
     */
    const handleSignOut = async () => {
        try {
            await signOut();

            router.replace("/(main)");
        } catch (error) {
            console.error("Sign-out failed:", error);
        }
    };

    /**
     * Send the guest to the authentication screen.
     */
    const handleSignIn = () => {
        router.push("/(auth)/sign-in");
    };

    /**
     * Authenticated-only destinations.
     *
     * Guests are deliberately redirected to sign-in rather than being
     * allowed to enter private account areas.
     */
    const handleOrdersPress = () => {
        if (isGuest) {
            handleSignIn();
            return;
        }

        router.push("/(main)/orders" as any);
    };

    const handleAddressesPress = () => {
        if (isGuest) {
            handleSignIn();
            return;
        }

        router.push("/(main)/addresses" as any);
    };

    const handleBack = () => {
        if (router.canGoBack()) {
            router.back();
        } else {
            router.replace("/(main)");
        }
    };

    const displayName = isAuthenticated
        ? user?.fullName ||
        user?.firstName ||
        "Spaazr Customer"
        : "Guest User";

    const displayEmail = isAuthenticated
        ? user?.primaryEmailAddress?.emailAddress ||
        "Signed in via Clerk"
        : "Sign in to sync your orders across devices";

    return (
        <View className="flex-1 bg-[#F6F8F6]">
            <SafeAreaView
                className="flex-1 bg-white"
                edges={["top"]}
            >
                {/* Header */}
                <View className="flex-row items-center justify-between border-b border-[#EAEFEA] bg-white px-4 py-3">
                    <TouchableOpacity
                        onPress={handleBack}
                        activeOpacity={0.75}
                        className="h-9 w-9 items-center justify-center rounded-full bg-[#F3F6F3]"
                        accessibilityRole="button"
                        accessibilityLabel="Go back"
                    >
                        <Ionicons
                            name="chevron-back"
                            size={20}
                            color="#063C28"
                        />
                    </TouchableOpacity>

                    <Text className="text-[17px] font-extrabold tracking-tight text-[#063C28]">
                        My Account
                    </Text>

                    <View className="w-9" />
                </View>

                <ScrollView
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={{
                        padding: 16,
                        paddingBottom:
                            24 + Math.max(insets.bottom, 14),
                    }}
                >
                    {/* User Profile Card */}
                    <View className="mb-5 flex-row items-center gap-3.5 rounded-2xl border border-[#E6EBE6] bg-white p-4 shadow-sm">
                        <View className="h-14 w-14 items-center justify-center rounded-full border border-[#C7E4CE] bg-[#EAF5EE]">
                            <Ionicons
                                name="person"
                                size={26}
                                color="#063C28"
                            />
                        </View>

                        <View className="flex-1">
                            <Text className="text-base font-extrabold text-[#151515]">
                                {displayName}
                            </Text>

                            <Text
                                className="mt-0.5 text-xs text-[#71717A]"
                                numberOfLines={1}
                            >
                                {displayEmail}
                            </Text>

                            <View className="mt-1.5 self-start">
                                <Badge
                                    variant={
                                        isAuthenticated
                                            ? "verified"
                                            : "neutral"
                                    }
                                    size="sm"
                                    label={
                                        isAuthenticated
                                            ? "VERIFIED CUSTOMER"
                                            : "GUEST MODE"
                                    }
                                />
                            </View>
                        </View>
                    </View>

                    {/* Quick Access Menu Items */}
                    <Text className="mb-2 px-1 text-xs font-bold uppercase tracking-wider text-[#71717A]">
                        Shopping & Purchases
                    </Text>

                    <View className="mb-6 overflow-hidden rounded-2xl border border-[#E6EBE6] bg-white shadow-sm">
                        {/* My Orders */}
                        <TouchableOpacity
                            activeOpacity={0.7}
                            onPress={handleOrdersPress}
                            className="flex-row items-center justify-between border-b border-[#F0F4F0] p-4"
                            accessibilityRole="button"
                            accessibilityLabel={
                                isGuest
                                    ? "Sign in to view My Orders"
                                    : "View My Orders"
                            }
                        >
                            <View className="flex-row items-center gap-3">
                                <View className="h-10 w-10 items-center justify-center rounded-xl bg-[#EAF5EE]">
                                    <Ionicons
                                        name="receipt-outline"
                                        size={20}
                                        color="#063C28"
                                    />
                                </View>

                                <View>
                                    <Text className="text-sm font-extrabold text-[#151515]">
                                        My Orders
                                    </Text>

                                    <Text className="mt-0.5 text-xs text-[#71717A]">
                                        {isGuest
                                            ? "Sign in to view your orders"
                                            : "Track status & review past purchases"}
                                    </Text>
                                </View>
                            </View>

                            <Ionicons
                                name="chevron-forward"
                                size={16}
                                color="#A1A1AA"
                            />
                        </TouchableOpacity>

                        {/* My Addresses */}
                        <TouchableOpacity
                            activeOpacity={0.7}
                            onPress={handleAddressesPress}
                            className="flex-row items-center justify-between border-b border-[#F0F4F0] p-4"
                            accessibilityRole="button"
                            accessibilityLabel={
                                isGuest
                                    ? "Sign in to manage My Addresses"
                                    : "View My Addresses"
                            }
                        >
                            <View className="flex-row items-center gap-3">
                                <View className="h-10 w-10 items-center justify-center rounded-xl bg-[#EAF5EE]">
                                    <Ionicons
                                        name="location-outline"
                                        size={20}
                                        color="#063C28"
                                    />
                                </View>

                                <View>
                                    <Text className="text-sm font-extrabold text-[#151515]">
                                        My Addresses
                                    </Text>

                                    <Text className="mt-0.5 text-xs text-[#71717A]">
                                        {isGuest
                                            ? "Sign in to manage delivery addresses"
                                            : "Manage delivery locations & defaults"}
                                    </Text>
                                </View>
                            </View>

                            <Ionicons
                                name="chevron-forward"
                                size={16}
                                color="#A1A1AA"
                            />
                        </TouchableOpacity>

                        {/* Shopping Cart */}
                        <TouchableOpacity
                            activeOpacity={0.7}
                            onPress={() =>
                                router.push(
                                    "/(main)/cart" as any,
                                )
                            }
                            className="flex-row items-center justify-between border-b border-[#F0F4F0] p-4"
                            accessibilityRole="button"
                            accessibilityLabel="Open Shopping Cart"
                        >
                            <View className="flex-row items-center gap-3">
                                <View className="h-10 w-10 items-center justify-center rounded-xl bg-[#FFF7ED]">
                                    <Ionicons
                                        name="cart-outline"
                                        size={20}
                                        color="#F28C28"
                                    />
                                </View>

                                <View>
                                    <Text className="text-sm font-extrabold text-[#151515]">
                                        Shopping Cart
                                    </Text>

                                    <Text className="mt-0.5 text-xs text-[#71717A]">
                                        View items ready for checkout
                                    </Text>
                                </View>
                            </View>

                            <Ionicons
                                name="chevron-forward"
                                size={16}
                                color="#A1A1AA"
                            />
                        </TouchableOpacity>

                        {/* Marketplace Discovery */}
                        <TouchableOpacity
                            activeOpacity={0.7}
                            onPress={() =>
                                router.push(
                                    "/(main)/marketplace" as any,
                                )
                            }
                            className="flex-row items-center justify-between p-4"
                            accessibilityRole="button"
                            accessibilityLabel="Explore Marketplace"
                        >
                            <View className="flex-row items-center gap-3">
                                <View className="h-10 w-10 items-center justify-center rounded-xl bg-[#F4F6F4]">
                                    <Ionicons
                                        name="storefront-outline"
                                        size={20}
                                        color="#063C28"
                                    />
                                </View>

                                <View>
                                    <Text className="text-sm font-extrabold text-[#151515]">
                                        Marketplace
                                    </Text>

                                    <Text className="mt-0.5 text-xs text-[#71717A]">
                                        Browse marketplace products
                                    </Text>
                                </View>
                            </View>

                            <Ionicons
                                name="chevron-forward"
                                size={16}
                                color="#A1A1AA"
                            />
                        </TouchableOpacity>
                    </View>

                    {/* Authentication Section */}
                    {isAuthenticated ? (
                        <Button
                            variant="outline"
                            size="md"
                            title="Sign Out"
                            textClassName="text-[#E26D5C]"
                            iconColor="#E26D5C"
                            onPress={handleSignOut}
                        />
                    ) : (
                        <Button
                            variant="primary"
                            size="md"
                            title="Sign In to Your Account"
                            onPress={handleSignIn}
                        />
                    )}
                </ScrollView>
            </SafeAreaView>
        </View>
    );
}