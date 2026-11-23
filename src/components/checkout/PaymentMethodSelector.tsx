import { Ionicons } from "@expo/vector-icons";
import {
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

import { PaymentMethodId } from "@/types/marketplace";

export interface PaymentOptionDef {
    id: PaymentMethodId;
    title: string;
    description: string;
    subtext?: string;
    iconName: keyof typeof Ionicons.glyphMap;
    iconBg: string;
    iconColor: string;
    badge?: string;
}

export const PAYMENT_OPTIONS: PaymentOptionDef[] = [
    {
        id: "wallet",
        title: "Spaazr Wallet",
        description:
            "In-app digital wallet (Simulation Preview)",
        subtext:
            "Demo Mode • Production wallet requires backend gateway integration",
        iconName: "wallet-outline",
        iconBg: "#EAF5EE",
        iconColor: "#063C28",
        badge: "DEMO",
    },
    {
        id: "card",
        title: "Debit Card / Paystack",
        description:
            "Card payment gateway (Simulation Preview)",
        subtext:
            "Demo Mode • Paystack webhook requires backend checkout route",
        iconName: "card-outline",
        iconBg: "#EAF0F8",
        iconColor: "#254E7B",
        badge: "DEMO",
    },
    {
        id: "transfer",
        title: "Direct Bank Transfer",
        description:
            "Bank transfer (Simulation Preview)",
        subtext:
            "Demo Mode • Dynamic account allocation pending backend service",
        iconName: "swap-horizontal-outline",
        iconBg: "#FFF2E5",
        iconColor: "#8A3E08",
        badge: "DEMO",
    },
];

interface PaymentMethodSelectorProps {
    selectedPayment: PaymentMethodId | null;
    onSelectPayment: (
        id: PaymentMethodId,
    ) => void;
}

export default function PaymentMethodSelector({
    selectedPayment,
    onSelectPayment,
}: PaymentMethodSelectorProps) {
    return (
        <View className="gap-2.5">
            {PAYMENT_OPTIONS.map((option) => {
                const isSelected =
                    selectedPayment === option.id;

                return (
                    <TouchableOpacity
                        key={option.id}
                        activeOpacity={0.85}
                        onPress={() =>
                            onSelectPayment(option.id)
                        }
                        style={styles.cardShadow}
                        className={`flex-row items-center justify-between rounded-[16px] border p-3.5 ${isSelected
                            ? "border-[#063C28] bg-[#F2F7F3]"
                            : "border-[#E8ECE8] bg-white"
                            }`}
                        accessibilityRole="radio"
                        accessibilityState={{
                            selected: isSelected,
                        }}
                        accessibilityLabel={`${option.title}: ${option.description}`}
                    >
                        {/* ICON + DETAILS */}
                        <View className="flex-1 flex-row items-center">
                            <View
                                style={{
                                    backgroundColor: option.iconBg,
                                }}
                                className="mr-3 h-10 w-10 items-center justify-center rounded-[12px]"
                            >
                                <Ionicons
                                    name={option.iconName}
                                    size={18}
                                    color={option.iconColor}
                                />
                            </View>

                            <View className="flex-1 pr-2">
                                <View className="mb-0.5 flex-row items-center gap-1.5">
                                    <Text
                                        className={`text-[13.5px] font-extrabold ${isSelected
                                            ? "text-[#063C28]"
                                            : "text-[#151515]"
                                            }`}
                                    >
                                        {option.title}
                                    </Text>

                                    {option.badge ? (
                                        <View className="rounded-[4px] border border-[#C7E4CE] bg-[#EAF5EE] px-1.5 py-0.5">
                                            <Text className="text-[9px] font-extrabold uppercase tracking-wider text-[#063C28]">
                                                {option.badge}
                                            </Text>
                                        </View>
                                    ) : null}
                                </View>

                                <Text className="text-xs leading-[17px] text-[#52525B]">
                                    {option.description}
                                </Text>

                                {option.subtext ? (
                                    <Text
                                        className={`mt-1 text-[11px] ${option.id === "wallet"
                                            ? "font-bold text-[#063C28]"
                                            : "text-[#71717A]"
                                            }`}
                                    >
                                        {option.subtext}
                                    </Text>
                                ) : null}
                            </View>
                        </View>

                        {/* RADIO */}
                        <View className="pl-1">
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
                    </TouchableOpacity>
                );
            })}

            {/* DEMO NOTICE */}
            <View className="rounded-xl border border-[#F0D5BE] bg-[#FFF8F0] p-2.5">
                <Text className="text-[11px] leading-4 text-[#92400E]">
                    Payment Simulation: The methods above operate
                    in mobile demo mode. No charges or real money
                    transfers will be processed until the backend
                    payment gateway is connected.
                </Text>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    cardShadow: {
        shadowColor: "#063C28",
        shadowOffset: {
            width: 0,
            height: 1,
        },
        shadowOpacity: 0.03,
        shadowRadius: 4,
        elevation: 1,
    },
});