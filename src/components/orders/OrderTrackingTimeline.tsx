
import { Ionicons } from "@expo/vector-icons";
import { useMemo } from "react";
import { Text, View } from "react-native";

import { Badge } from "@/components/ui";
import { OrderStatus } from "@/types/marketplace";

export interface OrderTrackingTimelineProps {
    status: OrderStatus;
    createdAt: string;
    deliveredAt?: string;
    statusHistory?: {
        status: OrderStatus;
        note?: string;
        changedAt?: string;
    }[];
    className?: string;
}

interface TimelineStep {
    id: string;
    title: string;
    description: string;
    timestamp?: string;
    state: "completed" | "active" | "upcoming" | "cancelled";
    icon: keyof typeof Ionicons.glyphMap;
}

function formatDate(value?: string): string | undefined {
    if (!value) return undefined;

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return undefined;
    }

    return date.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
    });
}

const STAGES: {
    id: OrderStatus;
    title: string;
    description: string;
    icon: keyof typeof Ionicons.glyphMap;
}[] = [
        {
            id: "pending",
            title: "Order Placed",
            description: "Your order has been received.",
            icon: "receipt-outline",
        },
        {
            id: "processing",
            title: "Processing",
            description: "Your order is being prepared.",
            icon: "cube-outline",
        },
        {
            id: "shipped",
            title: "Shipped",
            description: "Your order has been dispatched.",
            icon: "bicycle-outline",
        },
        {
            id: "out_for_delivery",
            title: "Out for Delivery",
            description: "Your order is on its way to you.",
            icon: "car-outline",
        },
        {
            id: "delivered",
            title: "Delivered",
            description: "Your order has been delivered.",
            icon: "home-outline",
        },
    ];

const STATUS_ORDER: Record<Exclude<OrderStatus, "cancelled">, number> = {
    pending: 0,
    processing: 1,
    shipped: 2,
    out_for_delivery: 3,
    delivered: 4,
};

const STATUS_LABELS: Record<OrderStatus, string> = {
    pending: "ORDER PLACED",
    processing: "PROCESSING",
    shipped: "SHIPPED",
    out_for_delivery: "OUT FOR DELIVERY",
    delivered: "DELIVERED",
    cancelled: "CANCELLED",
};

const STATUS_VARIANTS: Record<
    OrderStatus,
    "warning" | "info" | "success" | "danger"
> = {
    pending: "warning",
    processing: "info",
    shipped: "info",
    out_for_delivery: "info",
    delivered: "success",
    cancelled: "danger",
};

export default function OrderTrackingTimeline({
    status,
    createdAt,
    deliveredAt,
    statusHistory = [],
    className = "",
}: OrderTrackingTimelineProps) {
    const steps = useMemo<TimelineStep[]>(() => {
        const getTimestamp = (stageStatus: OrderStatus) => {
            const historyEntry = statusHistory.find(
                (entry) => entry.status === stageStatus,
            );

            if (stageStatus === "pending") {
                return formatDate(historyEntry?.changedAt ?? createdAt);
            }

            if (stageStatus === "delivered") {
                return formatDate(
                    historyEntry?.changedAt ?? deliveredAt,
                );
            }

            return formatDate(historyEntry?.changedAt);
        };

        if (status === "cancelled") {
            return [
                {
                    id: "pending",
                    title: "Order Placed",
                    description: "Your order was received.",
                    timestamp: formatDate(createdAt),
                    state: "completed",
                    icon: "checkmark",
                },
                {
                    id: "cancelled",
                    title: "Order Cancelled",
                    description: "This order has been cancelled.",
                    state: "cancelled",
                    icon: "close",
                },
            ];
        }

        const currentStage = STATUS_ORDER[status];

        return STAGES.map((stage, index) => {
            const isDelivered = status === "delivered";
            const isCompleted = isDelivered || index < currentStage;
            const isActive = !isDelivered && index === currentStage;

            return {
                id: stage.id,
                title: stage.title,
                description: stage.description,
                timestamp: getTimestamp(stage.id),
                state: isCompleted
                    ? "completed"
                    : isActive
                        ? "active"
                        : "upcoming",
                icon: isCompleted ? "checkmark" : stage.icon,
            };
        });
    }, [status, createdAt, deliveredAt, statusHistory]);

    const statusLabel = STATUS_LABELS[status];
    const statusVariant = STATUS_VARIANTS[status];

    return (
        <View
            className={`rounded-2xl border border-[#E6EBE6] bg-white p-4 shadow-sm ${className}`}
        >
            {/* Timeline Header */}
            <View className="mb-4 flex-row items-center justify-between border-b border-[#F0F4F0] pb-2.5">
                <View className="flex-row items-center gap-1.5">
                    <Ionicons
                        name="git-commit-outline"
                        size={17}
                        color="#063C28"
                    />

                    <Text className="text-[14.5px] font-extrabold text-[#063C28]">
                        Delivery Tracking
                    </Text>
                </View>

                <Badge
                    variant={statusVariant}
                    size="sm"
                    label={statusLabel}
                />
            </View>

            {/* Timeline Steps */}
            <View className="pl-1">
                {steps.map((step, index) => {
                    const isLast = index === steps.length - 1;

                    const indicatorClasses = {
                        completed: "bg-[#3B9C3C] border-[#3B9C3C]",
                        active: "bg-[#063C28] border-[#063C28]",
                        upcoming: "bg-[#F4F6F4] border-[#D1D5DB]",
                        cancelled: "bg-[#E26D5C] border-[#E26D5C]",
                    }[step.state];

                    const iconColor = {
                        completed: "#FFFFFF",
                        active: "#FFFFFF",
                        upcoming: "#9CA3AF",
                        cancelled: "#FFFFFF",
                    }[step.state];

                    const titleColor = {
                        completed: "text-[#151515]",
                        active: "text-[#063C28]",
                        upcoming: "text-[#71717A]",
                        cancelled: "text-[#E26D5C]",
                    }[step.state];

                    const lineColor =
                        step.state === "completed"
                            ? "bg-[#3B9C3C]"
                            : "bg-[#E5E7EB]";

                    return (
                        <View
                            key={step.id}
                            className="relative flex-row items-start gap-3.5"
                        >
                            {/* Timeline Indicator */}
                            <View className="items-center">
                                <View
                                    className={`h-7 w-7 items-center justify-center rounded-full border-2 ${indicatorClasses}`}
                                >
                                    <Ionicons
                                        name={step.icon}
                                        size={13}
                                        color={iconColor}
                                    />
                                </View>

                                {!isLast && (
                                    <View
                                        className={`my-1 min-h-[38px] w-0.5 flex-1 ${lineColor}`}
                                    />
                                )}
                            </View>

                            {/* Timeline Content */}
                            <View
                                className={`flex-1 ${!isLast ? "pb-4" : "pb-1"
                                    }`}
                            >
                                <View className="flex-row items-baseline justify-between gap-2">
                                    <Text
                                        className={`text-[13.5px] font-extrabold ${titleColor}`}
                                    >
                                        {step.title}
                                    </Text>

                                    {step.timestamp ? (
                                        <Text className="text-[10px] font-semibold text-[#8A968D]">
                                            {step.timestamp}
                                        </Text>
                                    ) : null}
                                </View>

                                <Text className="mt-0.5 text-xs leading-4 text-[#556D5C]">
                                    {step.description}
                                </Text>

                                {step.state === "active" && (
                                    <View className="mt-1.5 self-start">
                                        <Badge
                                            variant="primary"
                                            size="sm"
                                            label="CURRENT STAGE"
                                        />
                                    </View>
                                )}
                            </View>
                        </View>
                    );
                })}
            </View>
        </View>
    );
}
