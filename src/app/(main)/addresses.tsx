
import { useAuth, useUser } from "@clerk/expo";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import {
    useCallback,
    useEffect,
    useRef,
    useState,
} from "react";
import {
    ActivityIndicator,
    Alert,
    FlatList,
    Modal,
    Platform,
    RefreshControl,
    ScrollView,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import {
    SafeAreaView,
    useSafeAreaInsets,
} from "react-native-safe-area-context";

import { Badge, Button, EmptyState } from "@/components/ui";
import { useAppSession } from "@/context/AppSessionContext";
import {
    AddressFormData,
    createAddressForAuthenticatedUser,
    getAddressesForAuthenticatedUser,
    getAddressLabel,
    SanityAddress,
    setDefaultAddressForAuthenticatedUser,
    validateAddressForm,
} from "@/services/sanity/addressService";
import { AddressLabel } from "@/types/marketplace";

const INITIAL_FORM: AddressFormData = {
    fullName: "",
    phone: "",
    email: "",
    street: "",
    city: "",
    state: "",
    country: "Nigeria",
    zip: "",
    label: "home",
    deliveryNotes: "",
    isDefault: false,
};

export default function AddressesScreen() {
    const router = useRouter();
    const insets = useSafeAreaInsets();

    const { getToken } = useAuth();
    const { user } = useUser();

    const {
        isLoading: isSessionLoading,
        isAuthenticated,
        isGuest,
        userId,
    } = useAppSession();

    const [addresses, setAddresses] = useState<SanityAddress[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [fetchError, setFetchError] = useState<string | null>(null);

    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [form, setForm] = useState<AddressFormData>(INITIAL_FORM);

    const [formErrors, setFormErrors] = useState<
        Partial<Record<keyof AddressFormData, string>>
    >({});

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [updatingAddressId, setUpdatingAddressId] = useState<string | null>(
        null,
    );

    /**
     * Keep the latest Clerk getToken function without making
     * loadAddresses depend on its changing reference.
     */
    const getTokenRef = useRef(getToken);
    useEffect(() => {
        getTokenRef.current = getToken;
    }, [getToken]);

    /**
     * Prevent overlapping address requests.
     */
    const isFetchingRef = useRef(false);

    /**
     * Prevent multiple default-address updates at the same time.
     */
    const isUpdatingDefaultRef = useRef(false);

    /**
     * Prevent state updates after this screen unmounts.
     */
    const isMountedRef = useRef(true);

    useEffect(() => {
        isMountedRef.current = true;

        return () => {
            isMountedRef.current = false;
        };
    }, []);

    /**
     * Fetch addresses through the authenticated Next.js API.
     *
     * Clerk's token proves the user's authenticated session.
     * The backend derives the customer ID from that verified token.
     * The client-side userId is never used as authorization.
     */
    const loadAddresses = useCallback(
        async (showRefreshIndicator = false) => {
            if (!isAuthenticated || !userId) {
                return;
            }

            // Do not start another request while one is already running.
            if (isFetchingRef.current) {
                return;
            }

            isFetchingRef.current = true;
            await Promise.resolve();

            if (isMountedRef.current) {
                if (showRefreshIndicator) {
                    setIsRefreshing(true);
                } else {
                    setIsLoading(true);
                }

                setFetchError(null);
            }

            try {
                // Always use the latest Clerk token function.
                const token = await getTokenRef.current();

                if (!token) {
                    throw new Error(
                        "Your secure session could not be verified. Please sign in again.",
                    );
                }

                const remoteAddresses =
                    await getAddressesForAuthenticatedUser(token, {
                        forceRefresh: showRefreshIndicator,
                    });

                if (isMountedRef.current) {
                    setAddresses(remoteAddresses);
                    setFetchError(null);
                }
            } catch (error) {
                console.warn(
                    "[AddressesScreen] Error fetching addresses:",
                    error,
                );

                if (isMountedRef.current) {
                    setFetchError(
                        error instanceof Error
                            ? error.message
                            : "Unable to load saved addresses. Please check your connection.",
                    );
                }
            } finally {
                isFetchingRef.current = false;

                if (isMountedRef.current) {
                    setIsLoading(false);
                    setIsRefreshing(false);
                }
            }
        },
        [isAuthenticated, userId],
    );

    /**
     * Load addresses when the authenticated session is ready.
     */
    /**
     * Load addresses on mount or when auth session becomes ready.
     */
    useEffect(() => {
        let isMounted = true;

        async function fetchAddressesOnMount() {
            if (isSessionLoading || !isAuthenticated || !userId) {
                if (isMounted) setIsLoading(false);
                return;
            }

            try {
                const token = await getTokenRef.current();
                if (!token) {
                    if (isMounted) setIsLoading(false);
                    return;
                }

                const remoteAddresses = await getAddressesForAuthenticatedUser(token);
                if (isMounted) {
                    setAddresses(remoteAddresses);
                    setFetchError(null);
                }
            } catch (error) {
                if (isMounted) {
                    setFetchError(
                        error instanceof Error
                            ? error.message
                            : "Unable to load saved addresses. Please check your connection.",
                    );
                }
            } finally {
                if (isMounted) {
                    setIsLoading(false);
                }
            }
        }

        void fetchAddressesOnMount();

        return () => {
            isMounted = false;
        };
    }, [isSessionLoading, isAuthenticated, userId]);

    /**
     * Return to the previous screen.
     */
    const handleBack = () => {
        if (router.canGoBack()) {
            router.back();
        } else {
            router.replace("/(main)/account");
        }
    };

    /**
     * Open the add-address form.
     */
    const handleOpenAddModal = () => {
        if (!isAuthenticated) {
            router.push("/(auth)/sign-in" as any);
            return;
        }

        setForm({
            ...INITIAL_FORM,
            fullName: user?.fullName || user?.firstName || "",
            phone: user?.primaryPhoneNumber?.phoneNumber || "",
            email: user?.primaryEmailAddress?.emailAddress || "",
        });

        setFormErrors({});
        setIsAddModalOpen(true);
    };

    /**
     * Save a new address through the authenticated backend.
     *
     * The backend verifies the Clerk token and assigns ownership.
     * The mobile app does not write directly to Sanity.
     */
    const handleSaveAddress = async () => {
        const validation = validateAddressForm(form);

        if (!validation.isValid) {
            setFormErrors(validation.errors);
            return;
        }

        if (!isAuthenticated) {
            Alert.alert(
                "Sign In Required",
                "Please sign in before saving a delivery address.",
            );
            return;
        }

        setIsSubmitting(true);

        try {
            const token = await getTokenRef.current();

            if (!token) {
                throw new Error(
                    "Your secure session could not be verified. Please sign in again.",
                );
            }

            const savedAddress =
                await createAddressForAuthenticatedUser(token, form);

            setAddresses((previous) => {
                if (savedAddress.Default) {
                    return [
                        savedAddress,
                        ...previous.map((address) => ({
                            ...address,
                            Default: false,
                        })),
                    ];
                }

                return [savedAddress, ...previous];
            });

            setIsAddModalOpen(false);
            setForm(INITIAL_FORM);
            setFormErrors({});

            Alert.alert(
                "Address Saved",
                "Your delivery address has been saved to your Spaazr account.",
            );
        } catch (error) {
            console.error(
                "[AddressesScreen] Error saving address:",
                error,
            );

            Alert.alert(
                "Unable to Save Address",
                error instanceof Error
                    ? error.message
                    : "Something went wrong while saving your address. Please try again.",
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    /**
     * Set an address as the customer's default delivery address.
     *
     * The authenticated backend:
     * 1. Verifies the Clerk token.
     * 2. Confirms the address belongs to the authenticated user.
     * 3. Sets the selected address as Default.
     * 4. Unsets Default on the user's other addresses.
     *
     * The mobile screen updates after the backend confirms success.
     */
    const handleSetDefaultAddress = async (addressId: string) => {
        if (!isAuthenticated) {
            Alert.alert(
                "Sign In Required",
                "Please sign in to manage your delivery addresses.",
            );
            return;
        }

        if (isUpdatingDefaultRef.current) {
            return;
        }

        isUpdatingDefaultRef.current = true;
        setUpdatingAddressId(addressId);

        try {
            const token = await getTokenRef.current();

            if (!token) {
                throw new Error(
                    "Your secure session could not be verified. Please sign in again.",
                );
            }

            await setDefaultAddressForAuthenticatedUser(
                token,
                addressId,
            );

            if (isMountedRef.current) {
                setAddresses((previous) =>
                    previous.map((address) => ({
                        ...address,
                        Default: address._id === addressId,
                    })),
                );

                Alert.alert(
                    "Default Address Updated",
                    "Your selected address is now your default delivery address.",
                );
            }
        } catch (error) {
            console.error(
                "[AddressesScreen] Error setting default address:",
                error,
            );

            if (isMountedRef.current) {
                Alert.alert(
                    "Unable to Update Default Address",
                    error instanceof Error
                        ? error.message
                        : "Something went wrong. Please try again.",
                );
            }
        } finally {
            isUpdatingDefaultRef.current = false;

            if (isMountedRef.current) {
                setUpdatingAddressId(null);
            }
        }
    };

    /**
     * Edit and delete will be connected separately.
     */
    const handleMutationAttempt = (actionName: string) => {
        Alert.alert(
            `${actionName} Not Available Yet`,
            "This address-management operation has not been connected to the mobile screen yet.",
            [{ text: "OK" }],
        );
    };

    /**
     * Update a form field and clear its existing validation error.
     */
    const updateFormField = (
        field: keyof AddressFormData,
        value: string | boolean,
    ) => {
        setForm((previous) => ({
            ...previous,
            [field]: value,
        }));

        setFormErrors((previous) => ({
            ...previous,
            [field]: undefined,
        }));
    };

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
                        accessibilityLabel="Go back to account"
                    >
                        <Ionicons
                            name="chevron-back"
                            size={20}
                            color="#063C28"
                        />
                    </TouchableOpacity>

                    <Text className="text-[17px] font-extrabold tracking-tight text-[#063C28]">
                        My Addresses
                    </Text>

                    {isAuthenticated ? (
                        <TouchableOpacity
                            onPress={handleOpenAddModal}
                            activeOpacity={0.75}
                            className="h-9 w-9 items-center justify-center rounded-full bg-[#EAF5EE]"
                            accessibilityRole="button"
                            accessibilityLabel="Add new address"
                        >
                            <Ionicons
                                name="add"
                                size={22}
                                color="#063C28"
                            />
                        </TouchableOpacity>
                    ) : (
                        <View className="w-9" />
                    )}
                </View>

                {/* Security Notice */}
                <View className="border-b border-[#D7E9DC] bg-[#F0F8F2] px-4 py-2.5">
                    <View className="flex-row items-start gap-2">
                        <Ionicons
                            name="shield-checkmark-outline"
                            size={16}
                            color="#166534"
                            className="mt-0.5"
                        />

                        <View className="flex-1">
                            <Text className="text-[11px] font-bold text-[#166534]">
                                Secure Address Storage
                            </Text>

                            <Text className="text-[11px] leading-4 text-[#34734A]">
                                Your saved addresses are retrieved and stored through Spaazr&apos;s authenticated server API.
                            </Text>
                        </View>
                    </View>
                </View>

                {/* Main Content */}
                {isSessionLoading ? (
                    <View className="flex-1 items-center justify-center py-20">
                        <ActivityIndicator
                            size="large"
                            color="#063C28"
                        />

                        <Text className="mt-3 text-sm font-semibold text-[#71717A]">
                            Checking your account...
                        </Text>
                    </View>
                ) : isGuest ? (
                    <View className="flex-1 justify-center px-6">
                        <EmptyState
                            icon="lock-closed-outline"
                            iconColor="#063C28"
                            iconBg="#EAF5EE"
                            title="Sign in to View Addresses"
                            description="Please sign in to access your saved delivery addresses and streamline your checkout experience."
                            actionLabel="Sign In"
                            onAction={() =>
                                router.push("/(auth)/sign-in" as any)
                            }
                        />
                    </View>
                ) : isLoading ? (
                    <View className="flex-1 items-center justify-center py-20">
                        <ActivityIndicator
                            size="large"
                            color="#063C28"
                        />

                        <Text className="mt-3 text-sm font-semibold text-[#71717A]">
                            Loading your saved addresses...
                        </Text>
                    </View>
                ) : fetchError ? (
                    <View className="flex-1 items-center justify-center px-6 py-16">
                        <View className="mb-3 h-14 w-14 items-center justify-center rounded-full bg-[#FEE2E2]">
                            <Ionicons
                                name="alert-circle-outline"
                                size={28}
                                color="#DC2626"
                            />
                        </View>

                        <Text className="text-base font-bold text-[#151515]">
                            Could Not Load Addresses
                        </Text>

                        <Text className="mt-1 text-center text-xs text-[#71717A]">
                            {fetchError}
                        </Text>

                        <View className="mt-4">
                            <Button
                                title="Retry"
                                size="sm"
                                variant="outline"
                                onPress={() => loadAddresses()}
                            />
                        </View>
                    </View>
                ) : addresses.length === 0 ? (
                    <ScrollView
                        contentContainerStyle={{
                            flexGrow: 1,
                            justifyContent: "center",
                        }}
                        refreshControl={
                            <RefreshControl
                                refreshing={isRefreshing}
                                onRefresh={() => loadAddresses(true)}
                                tintColor="#063C28"
                            />
                        }
                    >
                        <EmptyState
                            icon="location-outline"
                            iconColor="#063C28"
                            iconBg="#EAF5EE"
                            title="No Saved Addresses"
                            description="You don't have any saved delivery locations yet. Add an address to your Spaazr account for your next order."
                            actionLabel="Add New Address"
                            onAction={handleOpenAddModal}
                        />
                    </ScrollView>
                ) : (
                    <FlatList
                        data={addresses}
                        keyExtractor={(item) => item._id}
                        initialNumToRender={8}
                        maxToRenderPerBatch={10}
                        windowSize={7}
                        removeClippedSubviews={Platform.OS === "android"}
                        contentContainerStyle={{
                            padding: 16,
                            paddingBottom: 24 + Math.max(insets.bottom, 16),
                        }}
                        refreshControl={
                            <RefreshControl
                                refreshing={isRefreshing}
                                onRefresh={() => loadAddresses(true)}
                                tintColor="#063C28"
                            />
                        }
                        renderItem={({ item }) => (
                            <View className="mb-3.5 rounded-2xl border border-[#E6EBE6] bg-white p-4 shadow-sm">
                                {/* Address Header */}
                                <View className="mb-2 flex-row items-center justify-between">
                                    <View className="flex-row items-center gap-2">
                                        <Badge
                                            label={getAddressLabel(item).toUpperCase()}
                                            variant={
                                                item.label === "home"
                                                    ? "verified"
                                                    : item.label === "office"
                                                        ? "warning"
                                                        : "neutral"
                                            }
                                            size="sm"
                                        />

                                        {item.Default && (
                                            <Badge
                                                label="DEFAULT"
                                                variant="success"
                                                size="sm"
                                            />
                                        )}
                                    </View>

                                    <Text className="text-[11px] font-medium text-[#A1A1AA]">
                                        Cloud Saved
                                    </Text>
                                </View>

                                {/* Name and Phone */}
                                <Text className="text-base font-extrabold text-[#151515]">
                                    {item.fullName}
                                </Text>

                                <Text className="mt-0.5 text-xs font-medium text-[#71717A]">
                                    {item.phone}
                                    {item.email ? ` • ${item.email}` : ""}
                                </Text>

                                {/* Street */}
                                <Text className="mt-2 text-xs font-medium text-[#2E312E]">
                                    {item.street}
                                </Text>

                                {/* City / State / Postal */}
                                <Text className="mt-0.5 text-xs text-[#71717A]">
                                    {item.city}, {item.state}
                                    {item.zip ? ` • ${item.zip}` : ""}
                                </Text>

                                <Text className="mt-0.5 text-[11px] font-medium text-[#A1A1AA]">
                                    {item.country || "Nigeria"}
                                </Text>

                                {/* Actions */}
                                <View className="mt-3.5 flex-row items-center justify-end gap-2 border-t border-[#F0F4F0] pt-2.5">
                                    {!item.Default && (
                                        <TouchableOpacity
                                            onPress={() =>
                                                handleSetDefaultAddress(item._id)
                                            }
                                            disabled={
                                                updatingAddressId !== null
                                            }
                                            className={`rounded-lg px-2.5 py-1 ${updatingAddressId !== null
                                                    ? "bg-[#E8ECE8]"
                                                    : "bg-[#F4F6F4]"
                                                }`}
                                            activeOpacity={0.7}
                                            accessibilityRole="button"
                                            accessibilityLabel="Set as default address"
                                        >
                                            <Text className="text-xs font-semibold text-[#063C28]">
                                                {updatingAddressId === item._id
                                                    ? "Updating..."
                                                    : "Set Default"}
                                            </Text>
                                        </TouchableOpacity>
                                    )}

                                    <TouchableOpacity
                                        onPress={() =>
                                            handleMutationAttempt("Edit Address")
                                        }
                                        disabled={updatingAddressId !== null}
                                        className="rounded-lg bg-[#F4F6F4] px-2.5 py-1"
                                        activeOpacity={0.7}
                                    >
                                        <Text className="text-xs font-semibold text-[#063C28]">
                                            Edit
                                        </Text>
                                    </TouchableOpacity>

                                    <TouchableOpacity
                                        onPress={() =>
                                            handleMutationAttempt("Delete Address")
                                        }
                                        disabled={updatingAddressId !== null}
                                        className="rounded-lg bg-[#FEE2E2] px-2.5 py-1"
                                        activeOpacity={0.7}
                                    >
                                        <Text className="text-xs font-semibold text-[#DC2626]">
                                            Delete
                                        </Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        )}
                    />
                )}

                {/* Add Address Modal */}
                <Modal
                    visible={isAddModalOpen}
                    animationType="slide"
                    transparent
                    onRequestClose={() => setIsAddModalOpen(false)}
                >
                    <View className="flex-1 justify-end bg-black/50">
                        <View className="max-h-[90%] rounded-t-3xl bg-white p-5 shadow-2xl">
                            {/* Modal Header */}
                            <View className="mb-3 flex-row items-center justify-between border-b border-[#EAEFEA] pb-3">
                                <Text className="text-base font-extrabold text-[#063C28]">
                                    Add New Address
                                </Text>

                                <TouchableOpacity
                                    onPress={() => setIsAddModalOpen(false)}
                                    className="h-8 w-8 items-center justify-center rounded-full bg-[#F3F6F3]"
                                >
                                    <Ionicons
                                        name="close"
                                        size={18}
                                        color="#063C28"
                                    />
                                </TouchableOpacity>
                            </View>

                            <ScrollView showsVerticalScrollIndicator={false}>
                                {/* Full Name */}
                                <View className="mb-3">
                                    <Text className="mb-1 text-xs font-bold text-[#151515]">
                                        Full Name *
                                    </Text>

                                    <TextInput
                                        className="rounded-xl border border-[#D5DDD5] bg-[#F9FAF9] px-3.5 py-2.5 text-sm text-[#151515]"
                                        placeholder="e.g. John Doe"
                                        placeholderTextColor="#A1A1AA"
                                        value={form.fullName}
                                        maxLength={50}
                                        onChangeText={(value) =>
                                            updateFormField("fullName", value)
                                        }
                                    />

                                    {formErrors.fullName && (
                                        <Text className="mt-1 text-xs font-medium text-[#DC2626]">
                                            {formErrors.fullName}
                                        </Text>
                                    )}
                                </View>

                                {/* Phone and Email */}
                                <View className="mb-3 flex-row gap-2">
                                    <View className="flex-1">
                                        <Text className="mb-1 text-xs font-bold text-[#151515]">
                                            Phone Number *
                                        </Text>

                                        <TextInput
                                            className="rounded-xl border border-[#D5DDD5] bg-[#F9FAF9] px-3.5 py-2.5 text-sm text-[#151515]"
                                            placeholder="e.g. 08012345678"
                                            placeholderTextColor="#A1A1AA"
                                            keyboardType="phone-pad"
                                            value={form.phone}
                                            onChangeText={(value) =>
                                                updateFormField("phone", value)
                                            }
                                        />

                                        {formErrors.phone && (
                                            <Text className="mt-1 text-xs font-medium text-[#DC2626]">
                                                {formErrors.phone}
                                            </Text>
                                        )}
                                    </View>

                                    <View className="flex-1">
                                        <Text className="mb-1 text-xs font-bold text-[#151515]">
                                            Email (Optional)
                                        </Text>

                                        <TextInput
                                            className="rounded-xl border border-[#D5DDD5] bg-[#F9FAF9] px-3.5 py-2.5 text-sm text-[#151515]"
                                            placeholder="e.g. name@mail.com"
                                            placeholderTextColor="#A1A1AA"
                                            keyboardType="email-address"
                                            autoCapitalize="none"
                                            value={form.email}
                                            onChangeText={(value) =>
                                                updateFormField("email", value)
                                            }
                                        />

                                        {formErrors.email && (
                                            <Text className="mt-1 text-xs font-medium text-[#DC2626]">
                                                {formErrors.email}
                                            </Text>
                                        )}
                                    </View>
                                </View>

                                {/* Street */}
                                <View className="mb-3">
                                    <Text className="mb-1 text-xs font-bold text-[#151515]">
                                        Street Address *
                                    </Text>

                                    <TextInput
                                        className="rounded-xl border border-[#D5DDD5] bg-[#F9FAF9] px-3.5 py-2.5 text-sm text-[#151515]"
                                        placeholder="e.g. 15 Marina Road, Victoria Island"
                                        placeholderTextColor="#A1A1AA"
                                        value={form.street}
                                        maxLength={100}
                                        onChangeText={(value) =>
                                            updateFormField("street", value)
                                        }
                                    />

                                    {formErrors.street && (
                                        <Text className="mt-1 text-xs font-medium text-[#DC2626]">
                                            {formErrors.street}
                                        </Text>
                                    )}
                                </View>

                                {/* City, State and Postal Code */}
                                <View className="mb-3 flex-row gap-2">
                                    <View className="flex-1">
                                        <Text className="mb-1 text-xs font-bold text-[#151515]">
                                            City *
                                        </Text>

                                        <TextInput
                                            className="rounded-xl border border-[#D5DDD5] bg-[#F9FAF9] px-3 py-2.5 text-sm text-[#151515]"
                                            placeholder="e.g. Lagos"
                                            placeholderTextColor="#A1A1AA"
                                            value={form.city}
                                            onChangeText={(value) =>
                                                updateFormField("city", value)
                                            }
                                        />

                                        {formErrors.city && (
                                            <Text className="mt-1 text-xs font-medium text-[#DC2626]">
                                                {formErrors.city}
                                            </Text>
                                        )}
                                    </View>

                                    <View className="flex-1">
                                        <Text className="mb-1 text-xs font-bold text-[#151515]">
                                            State *
                                        </Text>

                                        <TextInput
                                            className="rounded-xl border border-[#D5DDD5] bg-[#F9FAF9] px-3 py-2.5 text-sm text-[#151515]"
                                            placeholder="e.g. Lagos"
                                            placeholderTextColor="#A1A1AA"
                                            value={form.state}
                                            onChangeText={(value) =>
                                                updateFormField("state", value)
                                            }
                                        />

                                        {formErrors.state && (
                                            <Text className="mt-1 text-xs font-medium text-[#DC2626]">
                                                {formErrors.state}
                                            </Text>
                                        )}
                                    </View>

                                    <View className="flex-1">
                                        <Text className="mb-1 text-xs font-bold text-[#151515]">
                                            Postal Code *
                                        </Text>

                                        <TextInput
                                            className="rounded-xl border border-[#D5DDD5] bg-[#F9FAF9] px-3 py-2.5 text-sm text-[#151515]"
                                            placeholder="100001"
                                            placeholderTextColor="#A1A1AA"
                                            keyboardType="numeric"
                                            value={form.zip}
                                            onChangeText={(value) =>
                                                updateFormField("zip", value)
                                            }
                                        />

                                        {formErrors.zip && (
                                            <Text className="mt-1 text-xs font-medium text-[#DC2626]">
                                                {formErrors.zip}
                                            </Text>
                                        )}
                                    </View>
                                </View>

                                {/* Address Label */}
                                <View className="mb-4">
                                    <Text className="mb-1 text-xs font-bold text-[#151515]">
                                        Address Label
                                    </Text>

                                    <View className="flex-row gap-2">
                                        {(
                                            ["home", "office", "other"] as AddressLabel[]
                                        ).map((label) => {
                                            const isSelected = form.label === label;

                                            return (
                                                <TouchableOpacity
                                                    key={label}
                                                    onPress={() =>
                                                        updateFormField("label", label)
                                                    }
                                                    activeOpacity={0.7}
                                                    className={`flex-1 items-center justify-center rounded-xl border py-2 ${isSelected
                                                            ? "border-[#063C28] bg-[#EAF5EE]"
                                                            : "border-[#E6EBE6] bg-[#F9FAF9]"
                                                        }`}
                                                >
                                                    <Text
                                                        className={`text-xs font-bold uppercase ${isSelected
                                                                ? "text-[#063C28]"
                                                                : "text-[#71717A]"
                                                            }`}
                                                    >
                                                        {label}
                                                    </Text>
                                                </TouchableOpacity>
                                            );
                                        })}
                                    </View>
                                </View>

                                {/* Default Address */}
                                <TouchableOpacity
                                    onPress={() =>
                                        updateFormField(
                                            "isDefault",
                                            !form.isDefault,
                                        )
                                    }
                                    activeOpacity={0.7}
                                    className="mb-5 flex-row items-center gap-2.5 rounded-xl border border-[#E6EBE6] bg-[#F9FAF9] p-3"
                                >
                                    <Ionicons
                                        name={
                                            form.isDefault
                                                ? "checkbox"
                                                : "square-outline"
                                        }
                                        size={20}
                                        color={
                                            form.isDefault
                                                ? "#063C28"
                                                : "#A1A1AA"
                                        }
                                    />

                                    <Text className="text-xs font-bold text-[#151515]">
                                        Set as default delivery address
                                    </Text>
                                </TouchableOpacity>

                                {/* Notice */}
                                <Text className="mb-4 text-[11px] leading-4 text-[#71717A]">
                                    Your address will be saved securely to your Spaazr account. You can manage saved addresses from this screen.
                                </Text>

                                {/* Submit */}
                                <Button
                                    title={
                                        isSubmitting
                                            ? "Saving..."
                                            : "Save Address"
                                    }
                                    variant="primary"
                                    size="md"
                                    onPress={handleSaveAddress}
                                    disabled={isSubmitting}
                                />
                            </ScrollView>
                        </View>
                    </View>
                </Modal>
            </SafeAreaView>
        </View>
    );
}
