import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
    Dimensions,
    FlatList,
    Image as RNImage,
    StatusBar,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
    type ImageSourcePropType,
    type NativeScrollEvent,
    type NativeSyntheticEvent,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { setOnboardingCompleted } from "@/utils/storage";

const { width, height } = Dimensions.get("window");

interface OnboardingSlide {
    id: string;
    title: string;
    subtitle: string;
    image: ImageSourcePropType;
}

const slides: OnboardingSlide[] = [
    {
        id: "1",
        title: "Everyday Essentials, Made Easy",
        subtitle:
            "Shop fresh groceries, delicious meals and everyday essentials, all in one place.",
        image: require("../../assets/images/onboarding/groceries.png"),
    },
    {
        id: "2",
        title: "Find What You Love",
        subtitle:
            "Discover gadgets, useful products and great finds from the spaazr marketplace.",
        image: require("../../assets/images/onboarding/gadgets.png"),
    },
    {
        id: "3",
        title: "Life's Essentials, Simplified",
        subtitle:
            "Handle supported bill payments and access useful everyday services with convenience.",
        image: require("../../assets/images/onboarding/bills.png"),
    },
    {
        id: "4",
        title: "Convenience at Your Doorstep",
        subtitle:
            "Explore convenient delivery and logistics options alongside your everyday shopping.",
        image: require("../../assets/images/onboarding/logistics.png"),
    },
];

export default function OnboardingScreen() {
    const [currentIndex, setCurrentIndex] = useState(0);
    const [isCompleting, setIsCompleting] = useState(false);

    const flatListRef = useRef<FlatList<OnboardingSlide>>(null);
    const router = useRouter();

    /**
     * Automatically advance the onboarding slides.
     *
     * The timer stops automatically when the component unmounts.
     * It also stops while onboarding completion is in progress so that
     * navigation cannot compete with the auto-slide behavior.
     */
    useEffect(() => {
        if (isCompleting) {
            return;
        }

        const timer = setInterval(() => {
            setCurrentIndex((previousIndex) => {
                const nextIndex = (previousIndex + 1) % slides.length;

                flatListRef.current?.scrollToIndex({
                    index: nextIndex,
                    animated: true,
                });

                return nextIndex;
            });
        }, 3500);

        return () => {
            clearInterval(timer);
        };
    }, [isCompleting]);

    /**
     * Marks onboarding as completed and moves the user to the
     * authentication/guest entry screen.
     *
     * The authentication screen is responsible for allowing the user
     * to either sign in/sign up or continue as a guest.
     */
    const handleCompleteOnboarding = async () => {
        if (isCompleting) {
            return;
        }

        setIsCompleting(true);

        try {
            await setOnboardingCompleted(true);
        } catch (error) {
            console.error(
                "[Onboarding] Failed to save onboarding status:",
                error
            );
        }

        router.replace("/(auth)/sign-in");
    };

    /**
     * Moves to the next slide.
     *
     * On the final slide, onboarding is completed.
     */
    const handleNext = () => {
        if (isCompleting) {
            return;
        }

        if (currentIndex < slides.length - 1) {
            const nextIndex = currentIndex + 1;

            flatListRef.current?.scrollToIndex({
                index: nextIndex,
                animated: true,
            });

            setCurrentIndex(nextIndex);
            return;
        }

        void handleCompleteOnboarding();
    };

    /**
     * Keeps the active pagination indicator synchronized with the
     * horizontally scrolling FlatList.
     */
    const handleScrollEnd = (
        event: NativeSyntheticEvent<NativeScrollEvent>
    ) => {
        const index = Math.round(
            event.nativeEvent.contentOffset.x / width
        );

        const safeIndex = Math.max(
            0,
            Math.min(index, slides.length - 1)
        );

        setCurrentIndex(safeIndex);
    };

    const renderSlide = ({
        item,
    }: {
        item: OnboardingSlide;
    }) => (
        <View style={styles.slide}>
            <View style={styles.illustrationContainer}>
                <View style={styles.accentRingOuter} />

                <View style={styles.illustrationCard}>
                    <RNImage
                        source={item.image}
                        style={styles.heroImage}
                        resizeMode="cover"
                        accessibilityLabel={item.title}
                    />
                </View>

                <View style={styles.floatingBadge}>
                    <View style={styles.badgeDot} />

                    <Text style={styles.badgeText}>
                        {item.id === "1"
                            ? "Food & Groceries"
                            : item.id === "2"
                                ? "Gadgets"
                                : item.id === "3"
                                    ? "Pay Bills"
                                    : "Logistics"}
                    </Text>
                </View>
            </View>

            <View className="items-center px-3">
                <Text className="mb-3 text-center text-[26px] font-bold tracking-[-0.3px] text-[#063C28]">
                    {item.title}
                </Text>

                <Text className="text-center text-[15px] leading-[22px] text-[#737B73]">
                    {item.subtitle}
                </Text>
            </View>
        </View>
    );

    return (
        <SafeAreaView className="flex-1 bg-white">
            <StatusBar barStyle="dark-content" />

            {/* Skip */}
            <View className="flex-row items-center justify-end px-6 py-3">
                <TouchableOpacity
                    onPress={() => void handleCompleteOnboarding()}
                    disabled={isCompleting}
                    hitSlop={{
                        top: 10,
                        bottom: 10,
                        left: 10,
                        right: 10,
                    }}
                    accessibilityRole="button"
                    accessibilityLabel="Skip onboarding"
                    accessibilityState={{
                        disabled: isCompleting,
                    }}
                >
                    <Text
                        className={`text-base font-semibold ${isCompleting
                                ? "text-[#B7C0B8]"
                                : "text-[#737B73]"
                            }`}
                    >
                        Skip
                    </Text>
                </TouchableOpacity>
            </View>

            {/* Slides */}
            <FlatList
                ref={flatListRef}
                data={slides}
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                bounces={false}
                keyExtractor={(item) => item.id}
                renderItem={renderSlide}
                onMomentumScrollEnd={handleScrollEnd}
                onScrollToIndexFailed={(info) => {
                    setTimeout(() => {
                        flatListRef.current?.scrollToIndex({
                            index: info.index,
                            animated: true,
                        });
                    }, 100);
                }}
                getItemLayout={(_, index) => ({
                    length: width,
                    offset: width * index,
                    index,
                })}
            />

            {/* Pagination + action */}
            <View className="px-6 pt-4 pb-6">
                <View className="mb-6 flex-row items-center justify-center">
                    {slides.map((slide, index) => (
                        <View
                            key={slide.id}
                            style={[
                                styles.dot,
                                currentIndex === index && styles.activeDot,
                            ]}
                        />
                    ))}
                </View>

                <TouchableOpacity
                    style={[
                        styles.button,
                        isCompleting && styles.buttonDisabled,
                    ]}
                    activeOpacity={0.85}
                    onPress={handleNext}
                    disabled={isCompleting}
                    accessibilityRole="button"
                    accessibilityLabel={
                        currentIndex === slides.length - 1
                            ? "Get started"
                            : "Next onboarding slide"
                    }
                    accessibilityState={{
                        disabled: isCompleting,
                    }}
                >
                    <Text className="text-base font-bold tracking-[0.3px] text-white">
                        {currentIndex === slides.length - 1
                            ? "Get Started"
                            : "Next"}
                    </Text>

                    <View style={styles.buttonAccent} />
                </TouchableOpacity>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    slide: {
        width,
        paddingHorizontal: 24,
        justifyContent: "center",
        alignItems: "center",
    },

    illustrationContainer: {
        width: "100%",
        height: height * 0.38,
        justifyContent: "center",
        alignItems: "center",
        marginBottom: 32,
        position: "relative",
    },

    accentRingOuter: {
        position: "absolute",
        width: 260,
        height: 260,
        borderRadius: 130,
        borderWidth: 2,
        borderColor: "rgba(242, 140, 40, 0.25)",
        borderStyle: "dashed",
    },

    illustrationCard: {
        width: 200,
        height: 200,
        maxWidth: "100%",
        borderRadius: 32,
        backgroundColor: "#F5F7F5",
        justifyContent: "center",
        alignItems: "center",
        padding: 2,
        shadowColor: "#063C28",
        shadowOffset: {
            width: 0,
            height: 8,
        },
        shadowOpacity: 0.08,
        shadowRadius: 16,
        elevation: 4,
        borderWidth: 1,
        borderColor: "#E1E6E1",
    },

    heroImage: {
        width: "100%",
        height: "100%",
        borderRadius: 32,
    },

    floatingBadge: {
        position: "absolute",
        bottom: -10,
        backgroundColor: "#FFFFFF",
        paddingVertical: 9,
        paddingHorizontal: 16,
        borderRadius: 20,
        flexDirection: "row",
        alignItems: "center",
        shadowColor: "#000000",
        shadowOffset: {
            width: 0,
            height: 4,
        },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 3,
        borderWidth: 1,
        borderColor: "#E1E6E1",
    },

    badgeDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: "#F28C28",
        marginRight: 7,
    },

    badgeText: {
        fontSize: 12,
        fontWeight: "700",
        color: "#202820",
    },

    dot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: "#E1E6E1",
        marginHorizontal: 4,
    },

    activeDot: {
        width: 24,
        backgroundColor: "#063C28",
    },

    button: {
        backgroundColor: "#F28C28",
        height: 56,
        borderRadius: 16,
        flexDirection: "row",
        justifyContent: "center",
        alignItems: "center",
        position: "relative",
        overflow: "hidden",
        shadowColor: "#F28C28",
        shadowOffset: {
            width: 0,
            height: 4,
        },
        shadowOpacity: 0.2,
        shadowRadius: 8,
        elevation: 4,
    },

    buttonDisabled: {
        opacity: 0.7,
    },

    buttonAccent: {
        position: "absolute",
        top: 0,
        right: 0,
        bottom: 0,
        width: 6,
        backgroundColor: "#063C28",
    },
});