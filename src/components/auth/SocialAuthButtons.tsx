
import { FontAwesome } from '@expo/vector-icons';
import { Text, TouchableOpacity, View } from 'react-native';

type SocialAuthButtonsProps = {
    onGooglePress: () => void;
    onFacebookPress: () => void;
    loading?: boolean;
    variant?: 'dark' | 'light';
};

export default function SocialAuthButtons({
    onGooglePress,
    onFacebookPress,
    loading = false,
    variant = 'dark',
}: SocialAuthButtonsProps) {
    const isLight = variant === 'light';

    return (
        <View className="gap-6">
            <TouchableOpacity
                onPress={onGooglePress}
                disabled={loading}
                activeOpacity={0.85}
                accessibilityRole="button"
                accessibilityLabel="Continue with Google"
                className={`h-12 flex-row items-center justify-center gap-3 rounded-xl border ${isLight
                    ? 'border-[#E1E6E1] bg-white'
                    : 'border-white/20 bg-white'
                    } ${loading ? 'opacity-60' : ''}`}
            >
                <FontAwesome name="google" size={18} color="#4285F4" />
                <Text className="text-sm font-semibold text-[#202820]">
                    Continue with Google
                </Text>
            </TouchableOpacity>

            <TouchableOpacity
                onPress={onFacebookPress}
                disabled={loading}
                activeOpacity={0.85}
                accessibilityRole="button"
                accessibilityLabel="Continue with Facebook"
                className={`h-12 flex-row items-center justify-center gap-3 rounded-xl border ${isLight
                    ? 'border-[#1877F2] bg-[#1877F2]'
                    : 'border-white/20 bg-white/10'
                    } ${loading ? 'opacity-60' : ''}`}
            >
                <FontAwesome name="facebook" size={18} color="#FFFFFF" />
                <Text className="text-sm font-semibold text-white">
                    Continue with Facebook
                </Text>
            </TouchableOpacity>
        </View>
    );
}
