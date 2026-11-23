
import {
    ActivityIndicator,
    Text,
    TouchableOpacity,
} from 'react-native';

type AuthButtonProps = {
    title: string;
    onPress: () => void;
    loading?: boolean;
    disabled?: boolean;
    variant?: 'dark' | 'light';
};

export default function AuthButton({
    title,
    onPress,
    loading = false,
    disabled = false,
    variant = 'dark',
}: AuthButtonProps) {
    const isDisabled = loading || disabled;
    const isLight = variant === 'light';

    return (
        <TouchableOpacity
            onPress={onPress}
            disabled={isDisabled}
            activeOpacity={0.85}
            className={`h-12 items-center justify-center rounded-xl ${isDisabled ? 'opacity-60' : ''
                }`}
            style={{
                backgroundColor: isLight ? '#063C28' : '#93D991',
            }}
            accessibilityRole="button"
            accessibilityState={{ disabled: isDisabled, busy: loading }}
        >
            {loading ? (
                <ActivityIndicator
                    color={isLight ? '#FFFFFF' : '#063C28'}
                />
            ) : (
                <Text
                    className="text-base font-bold"
                    style={{
                        color: isLight ? '#FFFFFF' : '#063C28',
                    }}
                >
                    {title}
                </Text>
            )}
        </TouchableOpacity>
    );
}
