
import { Text, TouchableOpacity, View } from 'react-native';

type AuthHeaderProps = {
    title: string;
    subtitle: string;
    onBack: () => void;
    variant?: 'dark' | 'light';
    showBackButton?: boolean;
};

export default function AuthHeader({
    title,
    subtitle,
    onBack,
    variant = 'dark',
    showBackButton = true,
}: AuthHeaderProps) {
    const isLight = variant === 'light';

    return (
        <View className="w-full items-center">
            {showBackButton && (
                <TouchableOpacity
                    onPress={onBack}
                    className="mb-2 self-start py-1"
                    activeOpacity={0.7}
                    accessibilityRole="button"
                    accessibilityLabel="Go back"
                >
                    <Text
                        className="text-3xl"
                        style={{
                            color: isLight ? '#063C28' : '#FFFFFF',
                        }}
                    >
                        ‹
                    </Text>
                </TouchableOpacity>
            )}

            <Text
                className="mt-0 w-full text-center text-3xl font-extrabold"
                style={{
                    color: isLight ? '#202820' : '#FFFFFF',
                }}
            >
                {title}
            </Text>

            <Text
                className="mt-1 w-full text-center text-base leading-6"
                style={{
                    color: isLight ? '#737B73' : '#FFFFFFB3',
                }}
            >
                {subtitle}
            </Text>
        </View>
    );
}
