import { useAuth } from "@clerk/expo";
import { Ionicons } from "@expo/vector-icons";
import { useCallback, useEffect, useRef, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    Modal,
    ScrollView,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";

import {
    AddressFormData,
    SanityAddress,
    canonicalAddressToFormState,
    createAddressForAuthenticatedUser,
    deleteAddressForAuthenticatedUser,
    getAddressesForAuthenticatedUser,
    sanityAddressToDeliveryAddress,
    updateAddressForAuthenticatedUser,
    validateAddressForm,
} from "@/services/sanity/addressService";

import { useCheckoutStore } from "@/store/checkoutStore";
import { AddressLabel } from "@/types/marketplace";

const INITIAL_FORM_DATA: AddressFormData = {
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

const ADDRESS_TYPES: {
    id: AddressLabel;
    label: string;
}[] = [
        { id: "home", label: "Home" },
        { id: "office", label: "Office" },
        { id: "other", label: "Other" },
    ];

type FormField =
    | "fullName"
    | "phone"
    | "email"
    | "street"
    | "city"
    | "state"
    | "country"
    | "zip";

const FORM_FIELDS: {
    key: FormField;
    label: string;
    placeholder: string;
    keyboardType?: "default" | "phone-pad" | "email-address" | "numbers-and-punctuation";
    autoCapitalize?: "none" | "sentences";
}[] = [
        {
            key: "fullName",
            label: "Recipient Full Name *",
            placeholder: "e.g. Adaobi Okonkwo",
        },
        {
            key: "phone",
            label: "Phone Number *",
            placeholder: "e.g. +234 803 123 4567",
            keyboardType: "phone-pad",
        },
        {
            key: "email",
            label: "Email Address (Optional)",
            placeholder: "e.g. adaobi@example.com",
            keyboardType: "email-address",
            autoCapitalize: "none",
        },
        {
            key: "street",
            label: "Street Address *",
            placeholder: "e.g. 14 Adeola Odeku St, Apt 3B",
        },
        {
            key: "city",
            label: "City / Area *",
            placeholder: "e.g. Victoria Island",
        },
        {
            key: "state",
            label: "State *",
            placeholder: "e.g. Lagos",
        },
        {
            key: "country",
            label: "Country",
            placeholder: "Nigeria",
        },
        {
            key: "zip",
            label: "Postal / ZIP Code *",
            placeholder: "e.g. 100001",
            keyboardType: "numbers-and-punctuation",
        },
    ];

export default function AddressSelector() {
    const { getToken, isLoaded, isSignedIn } = useAuth();

    const setSelectedAddress = useCheckoutStore(
        (state) => state.setSelectedAddress,
    );

    const getTokenRef = useRef(getToken);
    useEffect(() => {
        getTokenRef.current = getToken;
    }, [getToken]);

    const isMountedRef = useRef(true);
    const isSavingRef = useRef(false);
    const isDeletingRef = useRef(false);

    const [addresses, setAddresses] = useState<SanityAddress[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [deletingAddressId, setDeletingAddressId] = useState<string | null>(null);

    const [isPickerVisible, setIsPickerVisible] = useState(false);
    const [isFormVisible, setIsFormVisible] = useState(false);
    const [editingAddressId, setEditingAddressId] = useState<string | null>(null);

    const [addressPendingDeletion, setAddressPendingDeletion] =
        useState<SanityAddress | null>(null);

    const [formData, setFormData] = useState<AddressFormData>(
        INITIAL_FORM_DATA,
    );

    const [formError, setFormError] = useState<string | null>(null);

    const isEditing = editingAddressId !== null;

    const loadAddresses = useCallback(async () => {
        if (!isLoaded) return;

        if (!isSignedIn) {
            setAddresses([]);
            setSelectedAddress(null);
            setIsLoading(false);
            return;
        }

        setIsLoading(true);

        try {
            const token = await getTokenRef.current();

            if (!token) {
                throw new Error(
                    "Your session has expired. Please sign in again.",
                );
            }

            const savedAddresses =
                await getAddressesForAuthenticatedUser(token);

            if (!isMountedRef.current) return;

            setAddresses(savedAddresses);

            const currentSelection =
                useCheckoutStore.getState().selectedAddress;

            const matchingAddress = currentSelection
                ? savedAddresses.find(
                    (address) => address._id === currentSelection.id,
                )
                : undefined;

            const preferredAddress =
                matchingAddress ||
                savedAddresses.find((address) => address.Default) ||
                savedAddresses[0] ||
                null;

            if (preferredAddress) {
                setSelectedAddress(
                    sanityAddressToDeliveryAddress(
                        preferredAddress,
                        currentSelection?.deliveryNotes,
                    ),
                );
            } else {
                setSelectedAddress(null);
            }
        } catch (error) {
            if (!isMountedRef.current) return;

            console.error("Checkout address loading failed:", error);

            Alert.alert(
                "Unable to Load Addresses",
                error instanceof Error
                    ? error.message
                    : "We could not retrieve your saved addresses. Please try again.",
                [
                    {
                        text: "Retry",
                        onPress: () => {
                            void loadAddresses();
                        },
                    },
                    { text: "OK", style: "cancel" },
                ],
            );
        } finally {
            if (isMountedRef.current) {
                setIsLoading(false);
            }
        }
    }, [isLoaded, isSignedIn, setSelectedAddress]);

    useEffect(() => {
        isMountedRef.current = true;

        if (isLoaded) {
            void loadAddresses();
        }

        return () => {
            isMountedRef.current = false;
        };
    }, [isLoaded, loadAddresses]);

    const updateFormField = <K extends keyof AddressFormData>(
        field: K,
        value: AddressFormData[K],
    ) => {
        setFormData((previous) => ({
            ...previous,
            [field]: value,
        }));

        if (formError) {
            setFormError(null);
        }
    };

    const resetForm = () => {
        setFormData({ ...INITIAL_FORM_DATA });
        setFormError(null);
        setEditingAddressId(null);
    };

    const handleSelectAddress = (address: SanityAddress) => {
        setSelectedAddress(
            sanityAddressToDeliveryAddress(address),
        );

        setIsPickerVisible(false);
    };

    const handleOpenAddForm = () => {
        resetForm();
        setIsPickerVisible(false);
        setIsFormVisible(true);
    };

    const handleOpenEditForm = (address: SanityAddress) => {
        const currentSelection =
            useCheckoutStore.getState().selectedAddress;

        setFormData(
            canonicalAddressToFormState(
                address,
                currentSelection?.id === address._id
                    ? currentSelection.deliveryNotes || ""
                    : "",
            ),
        );

        setEditingAddressId(address._id);
        setFormError(null);
        setIsPickerVisible(false);
        setIsFormVisible(true);
    };

    const handleCloseForm = () => {
        if (isSaving) return;

        resetForm();
        setIsFormVisible(false);
    };

    /**
     * Creates or updates an address using the same validated form.
     * The backend remains responsible for ownership and persistence.
     */
    const handleSaveAddress = async () => {
        if (isSavingRef.current) return;

        const validation = validateAddressForm(formData);

        if (!validation.isValid) {
            const firstErrorMessage =
                Object.values(validation.errors)[0] ||
                "Please complete all required address fields.";

            setFormError(firstErrorMessage);
            return;
        }

        if (!isSignedIn) {
            Alert.alert(
                "Sign In Required",
                "Please sign in to save a delivery address.",
            );
            return;
        }

        isSavingRef.current = true;
        setIsSaving(true);
        setFormError(null);

        try {
            const token = await getTokenRef.current();

            if (!token) {
                throw new Error(
                    "Your session has expired. Please sign in again.",
                );
            }

            let savedAddress: SanityAddress;

            if (editingAddressId) {
                savedAddress =
                    await updateAddressForAuthenticatedUser(
                        token,
                        editingAddressId,
                        formData,
                    );
            } else {
                savedAddress =
                    await createAddressForAuthenticatedUser(
                        token,
                        formData,
                    );
            }

            if (!isMountedRef.current) return;

            // Fetch the authoritative list after either operation.
            const refreshedAddresses =
                await getAddressesForAuthenticatedUser(token);

            if (!isMountedRef.current) return;

            setAddresses(refreshedAddresses);

            const updatedAddress =
                refreshedAddresses.find(
                    (address) => address._id === savedAddress._id,
                ) || savedAddress;

            // Save and Use: make the created/edited address the
            // current checkout selection.
            setSelectedAddress(
                sanityAddressToDeliveryAddress(
                    updatedAddress,
                    formData.deliveryNotes,
                ),
            );

            resetForm();
            setIsFormVisible(false);
            setIsPickerVisible(false);

            Alert.alert(
                isEditing ? "Address Updated" : "Address Saved",
                isEditing
                    ? "Your delivery address has been updated successfully."
                    : "Your delivery address has been saved to your Spaazr account.",
            );
        } catch (error) {
            console.error(
                isEditing
                    ? "Checkout address update failed:"
                    : "Checkout address creation failed:",
                error,
            );

            Alert.alert(
                isEditing
                    ? "Unable to Update Address"
                    : "Unable to Save Address",
                error instanceof Error
                    ? error.message
                    : "We could not save your address. Please try again.",
            );
        } finally {
            isSavingRef.current = false;

            if (isMountedRef.current) {
                setIsSaving(false);
            }
        }
    };

    const performDeleteAddress = async (addressId: string) => {
        if (isDeletingRef.current) return;

        isDeletingRef.current = true;
        setDeletingAddressId(addressId);
        setAddressPendingDeletion(null);

        try {
            const token = await getTokenRef.current();

            if (!token) {
                throw new Error(
                    "Your session has expired. Please sign in again.",
                );
            }

            await deleteAddressForAuthenticatedUser(token, addressId);

            if (!isMountedRef.current) return;

            const remainingAddresses =
                await getAddressesForAuthenticatedUser(token);

            if (!isMountedRef.current) return;

            setAddresses(remainingAddresses);

            const currentSelection =
                useCheckoutStore.getState().selectedAddress;

            if (currentSelection?.id === addressId) {
                const nextAddress =
                    remainingAddresses.find(
                        (address) => address.Default,
                    ) ||
                    remainingAddresses[0] ||
                    null;

                setSelectedAddress(
                    nextAddress
                        ? sanityAddressToDeliveryAddress(nextAddress)
                        : null,
                );
            } else if (currentSelection) {
                const refreshedSelection =
                    remainingAddresses.find(
                        (address) => address._id === currentSelection.id,
                    );

                if (refreshedSelection) {
                    setSelectedAddress(
                        sanityAddressToDeliveryAddress(
                            refreshedSelection,
                            currentSelection.deliveryNotes,
                        ),
                    );
                } else {
                    setSelectedAddress(null);
                }
            }

            Alert.alert(
                "Address Removed",
                "The delivery address has been removed from your account.",
            );
        } catch (error) {
            console.error("Checkout address deletion failed:", error);

            Alert.alert(
                "Unable to Remove Address",
                error instanceof Error
                    ? error.message
                    : "We could not remove this address. Please try again.",
            );
        } finally {
            isDeletingRef.current = false;

            if (isMountedRef.current) {
                setDeletingAddressId(null);
            }
        }
    };

    const getAddressIcon = (label: string) => {
        if (label === "office") return "briefcase-outline";
        if (label === "home") return "home-outline";
        return "location-outline";
    };

    const selectedAddress =
        useCheckoutStore((state) => state.selectedAddress);

    return (
        <View className="mb-4">
            {/* SELECTED ADDRESS */}
            {isLoading ? (
                <View className="flex-row items-center justify-center rounded-2xl border border-[#E8ECE8] bg-white p-6">
                    <ActivityIndicator size="small" color="#063C28" />
                    <Text className="ml-3 text-sm font-medium text-zinc-600">
                        Loading your saved addresses...
                    </Text>
                </View>
            ) : selectedAddress ? (
                <View className="rounded-2xl border border-[#E8ECE8] bg-white p-4">
                    <View className="flex-row items-center justify-between border-b border-[#F0F3F0] pb-3">
                        <View className="flex-row items-center gap-2">
                            <View className="h-7 w-7 items-center justify-center rounded-full bg-[#EAF5EE]">
                                <Ionicons
                                    name={getAddressIcon(selectedAddress.label)}
                                    size={16}
                                    color="#063C28"
                                />
                            </View>

                            <Text className="text-xs font-extrabold uppercase tracking-wide text-[#063C28]">
                                {selectedAddress.label}
                            </Text>

                            {selectedAddress.Default && (
                                <View className="rounded-md bg-[#F3F4F6] px-2 py-1">
                                    <Text className="text-[9px] font-bold text-gray-500">
                                        DEFAULT
                                    </Text>
                                </View>
                            )}
                        </View>

                        <TouchableOpacity
                            activeOpacity={0.7}
                            onPress={() => setIsPickerVisible(true)}
                            className="flex-row items-center gap-1 rounded-lg bg-[#F3F6F3] px-3 py-2"
                            accessibilityRole="button"
                            accessibilityLabel="Change delivery address"
                        >
                            <Text className="text-xs font-bold text-[#063C28]">
                                Change
                            </Text>
                            <Ionicons
                                name="chevron-forward"
                                size={14}
                                color="#063C28"
                            />
                        </TouchableOpacity>
                    </View>

                    <View className="pt-3">
                        <View className="mb-1 flex-row flex-wrap items-center gap-2">
                            <Text className="text-sm font-extrabold text-zinc-900">
                                {selectedAddress.fullName}
                            </Text>
                            <Text className="text-xs font-medium text-zinc-500">
                                {selectedAddress.phone}
                            </Text>
                        </View>

                        <Text className="text-[13px] leading-5 text-zinc-700">
                            {selectedAddress.street}, {selectedAddress.city},{" "}
                            {selectedAddress.state}, {selectedAddress.country}
                        </Text>

                        {selectedAddress.zip ? (
                            <Text className="mt-1 text-xs text-zinc-500">
                                Postal code: {selectedAddress.zip}
                            </Text>
                        ) : null}

                        {selectedAddress.deliveryNotes ? (
                            <View className="mt-2 flex-row items-center gap-2 rounded-lg bg-gray-50 p-2">
                                <Ionicons
                                    name="document-text-outline"
                                    size={13}
                                    color="#71717A"
                                />
                                <Text
                                    className="flex-1 text-xs text-zinc-500"
                                    numberOfLines={2}
                                >
                                    {selectedAddress.deliveryNotes}
                                </Text>
                            </View>
                        ) : null}
                    </View>
                </View>
            ) : (
                <View className="flex-row items-center gap-3 rounded-2xl border border-red-100 bg-[#FFF8F7] p-4">
                    <View className="h-11 w-11 items-center justify-center rounded-full bg-red-100">
                        <Ionicons
                            name="location-outline"
                            size={25}
                            color="#E26D5C"
                        />
                    </View>

                    <View className="flex-1">
                        <Text className="text-sm font-extrabold text-red-800">
                            No delivery address selected
                        </Text>
                        <Text className="mt-1 text-xs leading-4 text-red-900">
                            Select or add a saved delivery address to continue.
                        </Text>
                    </View>

                    <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={() => setIsPickerVisible(true)}
                        className="flex-row items-center gap-1 rounded-xl bg-[#063C28] px-3 py-2"
                        accessibilityRole="button"
                        accessibilityLabel="Choose delivery address"
                    >
                        <Ionicons name="add" size={16} color="#FFFFFF" />
                        <Text className="text-xs font-extrabold text-white">
                            Add
                        </Text>
                    </TouchableOpacity>
                </View>
            )}

            {/* ADDRESS PICKER */}
            <Modal
                visible={isPickerVisible}
                animationType="slide"
                transparent
                onRequestClose={() => setIsPickerVisible(false)}
            >
                <View className="flex-1 justify-end bg-black/50">
                    <View className="max-h-[82%] rounded-t-[24px] bg-white px-5 pb-8 pt-4">
                        <View className="mb-4 flex-row items-center justify-between border-b border-gray-100 pb-3">
                            <View className="flex-1">
                                <Text className="text-lg font-extrabold text-[#063C28]">
                                    Delivery Address
                                </Text>
                                <Text className="mt-1 text-xs text-zinc-500">
                                    Choose or manage your saved delivery locations.
                                </Text>
                            </View>

                            <TouchableOpacity
                                onPress={() => setIsPickerVisible(false)}
                                className="h-9 w-9 items-center justify-center rounded-full bg-gray-100"
                                accessibilityRole="button"
                                accessibilityLabel="Close address selector"
                            >
                                <Ionicons name="close" size={20} color="#52525B" />
                            </TouchableOpacity>
                        </View>

                        <View className="mb-3 flex-row items-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50 p-3">
                            <Ionicons
                                name="shield-checkmark-outline"
                                size={18}
                                color="#063C28"
                            />
                            <Text className="flex-1 text-[11px] leading-4 text-[#063C28]">
                                These addresses are retrieved securely from your Spaazr account.
                            </Text>
                        </View>

                        <ScrollView
                            showsVerticalScrollIndicator={false}
                            className="max-h-[360px]"
                        >
                            {addresses.length === 0 ? (
                                <View className="items-center px-6 py-10">
                                    <Ionicons
                                        name="location-outline"
                                        size={40}
                                        color="#9CA3AF"
                                    />
                                    <Text className="mt-3 text-center text-sm font-bold text-gray-700">
                                        No saved addresses
                                    </Text>
                                    <Text className="mt-1 text-center text-xs leading-5 text-gray-500">
                                        Add a delivery address to your Spaazr account to continue.
                                    </Text>
                                </View>
                            ) : (
                                addresses.map((address) => {
                                    const isSelected =
                                        selectedAddress?.id === address._id;

                                    return (
                                        <View
                                            key={address._id}
                                            className={`mb-3 rounded-2xl border p-3 ${isSelected
                                                    ? "border-[#063C28] bg-[#F4FAF6]"
                                                    : "border-gray-200 bg-white"
                                                }`}
                                        >
                                            <TouchableOpacity
                                                activeOpacity={0.85}
                                                onPress={() =>
                                                    handleSelectAddress(address)
                                                }
                                                accessibilityRole="button"
                                                accessibilityLabel={`Select ${address.label} delivery address`}
                                            >
                                                <View className="mb-2 flex-row items-center justify-between">
                                                    <View className="flex-row items-center gap-2">
                                                        <Text className="text-xs font-extrabold uppercase text-[#063C28]">
                                                            {address.label}
                                                        </Text>

                                                        {address.Default && (
                                                            <View className="rounded-md bg-gray-100 px-2 py-1">
                                                                <Text className="text-[9px] font-bold text-gray-500">
                                                                    DEFAULT
                                                                </Text>
                                                            </View>
                                                        )}
                                                    </View>

                                                    <Ionicons
                                                        name={
                                                            isSelected
                                                                ? "radio-button-on"
                                                                : "radio-button-off"
                                                        }
                                                        size={20}
                                                        color={
                                                            isSelected
                                                                ? "#063C28"
                                                                : "#D1D5DB"
                                                        }
                                                    />
                                                </View>

                                                <Text className="text-[13px] font-bold text-zinc-900">
                                                    {address.fullName}
                                                </Text>
                                                <Text className="mt-1 text-xs text-zinc-500">
                                                    {address.phone}
                                                </Text>
                                                <Text className="mt-1 text-xs leading-5 text-zinc-600">
                                                    {address.street}, {address.city},{" "}
                                                    {address.state}, {address.country}
                                                </Text>

                                                {address.zip ? (
                                                    <Text className="mt-1 text-[11px] text-zinc-500">
                                                        Postal code: {address.zip}
                                                    </Text>
                                                ) : null}
                                            </TouchableOpacity>

                                            {/* ADDRESS MANAGEMENT ACTIONS */}
                                            <View className="mt-3 flex-row items-center justify-end gap-4 border-t border-gray-100 pt-2">
                                                <TouchableOpacity
                                                    disabled={
                                                        isSaving ||
                                                        deletingAddressId === address._id
                                                    }
                                                    onPress={() =>
                                                        handleOpenEditForm(address)
                                                    }
                                                    className="flex-row items-center gap-1 rounded-lg px-2 py-1"
                                                    accessibilityRole="button"
                                                    accessibilityLabel={`Edit ${address.label} address`}
                                                >
                                                    <Ionicons
                                                        name="create-outline"
                                                        size={15}
                                                        color="#063C28"
                                                    />
                                                    <Text className="text-[11px] font-bold text-[#063C28]">
                                                        Edit
                                                    </Text>
                                                </TouchableOpacity>

                                                <TouchableOpacity
                                                    disabled={
                                                        deletingAddressId === address._id
                                                    }
                                                    onPress={() =>
                                                        setAddressPendingDeletion(address)
                                                    }
                                                    className="flex-row items-center gap-1 rounded-lg px-2 py-1"
                                                    accessibilityRole="button"
                                                    accessibilityLabel={`Remove ${address.label} address`}
                                                >
                                                    {deletingAddressId === address._id ? (
                                                        <ActivityIndicator
                                                            size="small"
                                                            color="#E26D5C"
                                                        />
                                                    ) : (
                                                        <Ionicons
                                                            name="trash-outline"
                                                            size={14}
                                                            color="#E26D5C"
                                                        />
                                                    )}

                                                    <Text className="text-[11px] font-bold text-[#E26D5C]">
                                                        Remove
                                                    </Text>
                                                </TouchableOpacity>
                                            </View>
                                        </View>
                                    );
                                })
                            )}
                        </ScrollView>

                        <TouchableOpacity
                            activeOpacity={0.85}
                            onPress={handleOpenAddForm}
                            className="mt-3 flex-row items-center justify-center gap-2 rounded-xl border border-[#E2EBE2] bg-[#F3F6F3] py-3"
                            accessibilityRole="button"
                            accessibilityLabel="Add new delivery address"
                        >
                            <Ionicons
                                name="add-circle-outline"
                                size={19}
                                color="#063C28"
                            />
                            <Text className="text-sm font-extrabold text-[#063C28]">
                                Add New Delivery Address
                            </Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>

            {/* ADD / EDIT ADDRESS FORM */}
            <Modal
                visible={isFormVisible}
                animationType="slide"
                transparent
                onRequestClose={handleCloseForm}
            >
                <View className="flex-1 justify-end bg-black/50">
                    <View className="max-h-[90%] rounded-t-[24px] bg-white px-5 pb-8 pt-4">
                        <View className="mb-4 flex-row items-center justify-between border-b border-gray-100 pb-3">
                            <View className="flex-1">
                                <Text className="text-lg font-extrabold text-[#063C28]">
                                    {isEditing
                                        ? "Edit Delivery Address"
                                        : "Add Delivery Address"}
                                </Text>
                                <Text className="mt-1 text-xs text-zinc-500">
                                    {isEditing
                                        ? "Update the details of your saved delivery location."
                                        : "Save a new delivery location to your account."}
                                </Text>
                            </View>

                            <TouchableOpacity
                                disabled={isSaving}
                                onPress={handleCloseForm}
                                className="h-9 w-9 items-center justify-center rounded-full bg-gray-100"
                                accessibilityRole="button"
                                accessibilityLabel="Close address form"
                            >
                                <Ionicons name="close" size={20} color="#52525B" />
                            </TouchableOpacity>
                        </View>

                        <View className="mb-3 flex-row items-center gap-2 rounded-xl bg-gray-50 p-3">
                            <Ionicons
                                name="shield-checkmark-outline"
                                size={18}
                                color="#063C28"
                            />
                            <Text className="flex-1 text-[11px] leading-4 text-gray-600">
                                Your address will be saved securely to your Spaazr account.
                            </Text>
                        </View>

                        <ScrollView
                            showsVerticalScrollIndicator={false}
                            keyboardShouldPersistTaps="handled"
                            className="max-h-[520px]"
                        >
                            {formError ? (
                                <Text className="mb-3 rounded-lg bg-red-50 p-3 text-xs leading-5 text-red-600">
                                    {formError}
                                </Text>
                            ) : null}

                            <Text className="mb-2 mt-2 text-xs font-bold text-zinc-700">
                                Address Type
                            </Text>

                            <View className="mb-2 flex-row flex-wrap gap-2">
                                {ADDRESS_TYPES.map((item) => {
                                    const isActive =
                                        formData.label === item.id;

                                    return (
                                        <TouchableOpacity
                                            key={item.id}
                                            disabled={isSaving}
                                            onPress={() =>
                                                updateFormField("label", item.id)
                                            }
                                            className={`rounded-xl border px-4 py-2 ${isActive
                                                    ? "border-[#063C28] bg-[#EAF5EE]"
                                                    : "border-gray-200 bg-gray-100"
                                                }`}
                                        >
                                            <Text
                                                className={`text-xs font-bold ${isActive
                                                        ? "text-[#063C28]"
                                                        : "text-gray-600"
                                                    }`}
                                            >
                                                {item.label}
                                            </Text>
                                        </TouchableOpacity>
                                    );
                                })}
                            </View>

                            {FORM_FIELDS.map((field) => (
                                <View key={field.key}>
                                    <Text className="mb-2 mt-3 text-xs font-bold text-zinc-700">
                                        {field.label}
                                    </Text>

                                    <TextInput
                                        className="h-12 rounded-xl border border-gray-200 bg-gray-50 px-3 text-[13px] text-zinc-900"
                                        placeholder={field.placeholder}
                                        placeholderTextColor="#A1A1AA"
                                        keyboardType={field.keyboardType || "default"}
                                        autoCapitalize={field.autoCapitalize || "sentences"}
                                        autoCorrect={field.key !== "email"}
                                        editable={!isSaving}
                                        value={formData[field.key]}
                                        onChangeText={(value) =>
                                            updateFormField(field.key, value)
                                        }
                                    />
                                </View>
                            ))}

                            <Text className="mb-2 mt-3 text-xs font-bold text-zinc-700">
                                Checkout Delivery Instructions (Optional)
                            </Text>

                            <TextInput
                                className="min-h-[76px] rounded-xl border border-gray-200 bg-gray-50 px-3 py-3 text-[13px] text-zinc-900"
                                placeholder="Gate code or special drop-off instructions"
                                placeholderTextColor="#A1A1AA"
                                multiline
                                textAlignVertical="top"
                                editable={!isSaving}
                                value={formData.deliveryNotes}
                                onChangeText={(value) =>
                                    updateFormField("deliveryNotes", value)
                                }
                            />

                            <Text className="mt-2 text-[10px] leading-4 text-gray-400">
                                Delivery instructions entered here are for this checkout and are not saved in your permanent address record.
                            </Text>

                            <TouchableOpacity
                                activeOpacity={0.8}
                                disabled={isSaving}
                                onPress={() =>
                                    updateFormField(
                                        "isDefault",
                                        !formData.isDefault,
                                    )
                                }
                                className="mt-4 flex-row items-center gap-3"
                            >
                                <Ionicons
                                    name={
                                        formData.isDefault
                                            ? "checkbox"
                                            : "square-outline"
                                    }
                                    size={21}
                                    color="#063C28"
                                />
                                <Text className="text-xs font-medium text-zinc-700">
                                    Set as my default address
                                </Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                activeOpacity={0.88}
                                disabled={isSaving}
                                onPress={() => {
                                    void handleSaveAddress();
                                }}
                                className={`mb-5 mt-5 min-h-12 flex-row items-center justify-center rounded-xl bg-[#063C28] px-4 py-3 ${isSaving ? "opacity-60" : ""
                                    }`}
                                accessibilityRole="button"
                                accessibilityLabel={
                                    isEditing
                                        ? "Update delivery address"
                                        : "Save delivery address"
                                }
                            >
                                {isSaving ? (
                                    <>
                                        <ActivityIndicator
                                            size="small"
                                            color="#FFFFFF"
                                        />
                                        <Text className="ml-2 text-sm font-extrabold text-white">
                                            {isEditing
                                                ? "Updating Address..."
                                                : "Saving Address..."}
                                        </Text>
                                    </>
                                ) : (
                                    <Text className="text-sm font-extrabold text-white">
                                        {isEditing
                                            ? "Save Address Changes"
                                            : "Save and Use This Address"}
                                    </Text>
                                )}
                            </TouchableOpacity>
                        </ScrollView>
                    </View>
                </View>
            </Modal>

            {/* DELETE CONFIRMATION */}
            <Modal
                visible={addressPendingDeletion !== null}
                transparent
                animationType="fade"
                onRequestClose={() => setAddressPendingDeletion(null)}
            >
                <View className="flex-1 items-center justify-center bg-black/50 px-6">
                    <View className="w-full rounded-2xl bg-white p-5">
                        <View className="mb-3 h-11 w-11 items-center justify-center rounded-full bg-red-50">
                            <Ionicons
                                name="trash-outline"
                                size={21}
                                color="#E26D5C"
                            />
                        </View>

                        <Text className="text-lg font-extrabold text-zinc-900">
                            Remove Address?
                        </Text>

                        <Text className="mt-2 text-sm leading-5 text-zinc-600">
                            Are you sure you want to permanently remove this saved delivery address?
                        </Text>

                        {addressPendingDeletion ? (
                            <Text className="mt-3 text-xs font-semibold text-zinc-700">
                                {addressPendingDeletion.fullName} ·{" "}
                                {addressPendingDeletion.street}
                            </Text>
                        ) : null}

                        <View className="mt-5 flex-row gap-3">
                            <TouchableOpacity
                                onPress={() => setAddressPendingDeletion(null)}
                                disabled={deletingAddressId !== null}
                                className="flex-1 items-center rounded-xl border border-gray-200 py-3"
                            >
                                <Text className="text-sm font-bold text-zinc-700">
                                    Cancel
                                </Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                onPress={() => {
                                    if (addressPendingDeletion) {
                                        void performDeleteAddress(
                                            addressPendingDeletion._id,
                                        );
                                    }
                                }}
                                disabled={deletingAddressId !== null}
                                className="flex-1 items-center rounded-xl bg-[#E26D5C] py-3"
                            >
                                <Text className="text-sm font-bold text-white">
                                    Remove Address
                                </Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
        </View>
    );
}