import { Text, View } from 'react-native';

export default function AuthDivider() {
    return (
        <View className="my-4 flex-row items-center">
            <View className="h-px flex-1 bg-white/20" />

            <Text className="mx-4 text-sm text-white/60">
                or
            </Text>

            <View className="h-px flex-1 bg-white/20" />
        </View>
    );
}