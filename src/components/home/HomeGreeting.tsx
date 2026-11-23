
import { useAuth } from "@clerk/expo";
import { Ionicons } from "@expo/vector-icons";
import * as Location from "expo-location";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import {
    Alert,
    Platform,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

import { useAppSession } from "@/context/AppSessionContext";
import {
    getAddressesForAuthenticatedUser,
    type SanityAddress,
} from "@/services/sanity/addressService";

type HomeGreetingProps = {
    name?: string;
};

function getAddressLocation(address: SanityAddress): string {
    const city = address.city?.trim();
    const state = address.state?.trim();

    if (city && state) {
        return `${city}, ${state}`;
    }

    return city || state || "Saved address";
}

function getCurrentLocationLabel(
    place: Location.LocationGeocodedAddress | null,
): string | null {
    if (!place) {
        return null;
    }

    const city =
        place.city ||
        place.district ||
        place.subregion ||
        place.region;

    if (!city) {
        return null;
    }

    return place.isoCountryCode === "NG"
        ? `${city}, NG`
        : city;
}

async function getNativeLocationLabel(): Promise<string | null> {
    // Expo removed web reverse geocoding in SDK 49.
    // This function intentionally supports native platforms only.
    if (Platform.OS === "web") {
        return null;
    }

    const permission =
        await Location.getForegroundPermissionsAsync();

    if (!permission.granted) {
        return null;
    }

    const position =
        await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Balanced,
        });

    const places = await Location.reverseGeocodeAsync({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
    });

    return getCurrentLocationLabel(places[0] ?? null);
}

export default function HomeGreeting({
    name = "there",
}: HomeGreetingProps) {
    const router = useRouter();
    const { getToken } = useAuth();

    const {
        isLoading: isSessionLoading,
        isAuthenticated,
    } = useAppSession();

    const [locationLabel, setLocationLabel] =
        useState("Set your location");

    const [hasSavedAddress, setHasSavedAddress] =
        useState(false);

    const [isResolvingLocation, setIsResolvingLocation] =
        useState(false);

    const currentHour = new Date().getHours();

    const timeGreeting =
        currentHour < 12
            ? "Good morning"
            : currentHour < 17
                ? "Good afternoon"
                : "Good evening";

    /**
     * Load the customer's preferred delivery address.
     *
     * Priority:
     * 1. Default saved address.
     * 2. First available saved address.
     * 3. Previously granted native GPS location.
     * 4. Manual location selection.
     */
    useFocusEffect(
        useCallback(() => {
            let isActive = true;

            async function loadDeliveryLocation() {
                if (isSessionLoading) {
                    return;
                }

                if (!isAuthenticated) {
                    setHasSavedAddress(false);
                    setLocationLabel("Set your location");
                    return;
                }

                try {
                    const token = await getToken();

                    if (!token) {
                        if (isActive) {
                            setHasSavedAddress(false);
                            setLocationLabel("Set your location");
                        }
                        return;
                    }

                    const addresses =
                        await getAddressesForAuthenticatedUser(token);

                    if (!isActive) {
                        return;
                    }

                    const preferredAddress =
                        addresses.find((address) => address.Default) ??
                        addresses[0];

                    if (preferredAddress) {
                        setHasSavedAddress(true);
                        setLocationLabel(
                            getAddressLocation(preferredAddress),
                        );
                        return;
                    }

                    setHasSavedAddress(false);
                    setLocationLabel("Set your location");

                    // Do not invoke Expo web geocoding.
                    if (Platform.OS === "web") {
                        return;
                    }

                    const detectedLocation =
                        await getNativeLocationLabel();

                    if (isActive && detectedLocation) {
                        setLocationLabel(detectedLocation);
                    }
                } catch (error) {
                    console.warn(
                        "[HomeGreeting] Unable to load delivery location:",
                        error,
                    );

                    if (isActive) {
                        setHasSavedAddress(false);
                        setLocationLabel("Set your location");
                    }
                }
            }

            void loadDeliveryLocation();

            return () => {
                isActive = false;
            };
        }, [getToken, isAuthenticated, isSessionLoading]),
    );

    /**
     * Open address management or request native GPS permission.
     */
    const handleLocationPress = async () => {
        // A saved delivery address can be changed from
        // the existing address-management screen.
        if (
            hasSavedAddress ||
            locationLabel !== "Set your location" ||
            Platform.OS === "web"
        ) {
            router.push("/(main)/addresses" as any);
            return;
        }

        if (isResolvingLocation) {
            return;
        }

        setIsResolvingLocation(true);

        try {
            let permission =
                await Location.getForegroundPermissionsAsync();

            if (!permission.granted && permission.canAskAgain) {
                permission =
                    await Location.requestForegroundPermissionsAsync();
            }

            if (!permission.granted) {
                Alert.alert(
                    "Location Permission",
                    "Spaazr needs location permission to identify your current area. You can also add your delivery address manually.",
                    [
                        {
                            text: "Maybe Later",
                            style: "cancel",
                        },
                        {
                            text: "Add Address",
                            onPress: () =>
                                router.push("/(main)/addresses" as any),
                        },
                    ],
                );
                return;
            }

            const detectedLocation =
                await getNativeLocationLabel();

            if (detectedLocation) {
                setLocationLabel(detectedLocation);

                Alert.alert(
                    "Location Detected",
                    `Your current area is ${detectedLocation}. Add a saved delivery address to use it for orders.`,
                    [
                        {
                            text: "Continue",
                            onPress: () =>
                                router.push("/(main)/addresses" as any),
                        },
                        {
                            text: "Later",
                            style: "cancel",
                        },
                    ],
                );
            } else {
                Alert.alert(
                    "Location Unavailable",
                    "We couldn't identify your city. You can add your delivery address manually.",
                    [
                        {
                            text: "Cancel",
                            style: "cancel",
                        },
                        {
                            text: "Add Address",
                            onPress: () =>
                                router.push("/(main)/addresses" as any),
                        },
                    ],
                );
            }
        } catch (error) {
            console.warn(
                "[HomeGreeting] GPS location error:",
                error,
            );

            Alert.alert(
                "Unable to Get Location",
                "We couldn't determine your current location. Please try again or add your delivery address manually.",
                [
                    {
                        text: "Cancel",
                        style: "cancel",
                    },
                    {
                        text: "Add Address",
                        onPress: () =>
                            router.push("/(main)/addresses" as any),
                    },
                ],
            );
        } finally {
            setIsResolvingLocation(false);
        }
    };

    return (
        <View className="mb-1.5 mt-1.5 flex-row items-center justify-between px-0.5">
            <View className="flex-1 pr-2">
                <View className="flex-row items-center">
                    <Text className="text-[14px] font-bold tracking-tight text-[#202820]">
                        {timeGreeting},
                    </Text>

                    <Text className="text-[14px] font-extrabold tracking-tight text-[#063C28]">
                        {" "}{name}
                    </Text>

                    <Text className="text-[12px]"> 👋</Text>
                </View>

                <Text className="mt-0.5 text-[13px] font-medium tracking-tight text-[#737B73]">
                    What would you like to get today?
                </Text>
            </View>

            <TouchableOpacity
                onPress={handleLocationPress}
                disabled={isResolvingLocation || isSessionLoading}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel={`Delivery location: ${locationLabel}. Tap to change location.`}
                className="max-w-[48%] flex-row items-center gap-1 rounded-[20px] border border-[#E1E6E1] bg-white px-2.5 py-[5px] shadow-sm"
            >
                <Ionicons
                    name={
                        isResolvingLocation
                            ? "sync"
                            : "location-sharp"
                    }
                    size={12}
                    color="#F28C28"
                />

                <Text
                    className="text-[11px] font-bold text-[#063C28]"
                    numberOfLines={1}
                >
                    {isResolvingLocation
                        ? "Locating..."
                        : locationLabel}
                </Text>

                <Ionicons
                    name="chevron-down"
                    size={11}
                    color="#737B73"
                />
            </TouchableOpacity>
        </View>
    );
}
