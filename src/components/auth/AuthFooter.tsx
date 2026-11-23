
import { Text, TouchableOpacity, View } from 'react-native';

type AuthFooterProps = {
    prompt: string;
    actionText: string;
    onPress: () => void;
    variant?: 'dark' | 'light';
};

export default function AuthFooter({
    prompt,
    actionText,
    onPress,
    variant = 'dark',
}: AuthFooterProps) {
    const isLight = variant === 'light';

    return (
        <View className="flex-row flex-wrap items-center justify-center gap-1">
            <Text
                className="text-sm"
                style={{
                    color: isLight ? '#737B73' : '#FFFFFFB3',
                }}
            >
                {prompt}
            </Text>

            <TouchableOpacity
                onPress={onPress}
                activeOpacity={0.7}
                accessibilityRole="link"
            >
                <Text
                    className="text-sm font-bold"
                    style={{
                        color: isLight ? '#3B9C3C' : '#93D991',
                    }}
                >
                    {actionText}
                </Text>
            </TouchableOpacity>
        </View>
    );
}
