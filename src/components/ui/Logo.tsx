
import { useRouter } from 'expo-router';
import { Text, TouchableOpacity, View } from 'react-native';

type LogoProps = {
    className?: string;
};

export default function Logo({ className = '' }: LogoProps) {
    const router = useRouter();

    return (
        <TouchableOpacity
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel="Go to spaazr home"
            onPress={() => router.push('/')}
            className={className}
        >
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text
                    style={{
                        fontSize: 24,
                        fontWeight: '900',
                        letterSpacing: 1.5,
                        // color: '#F28C28',
                        color: '#063C28',
                    }}
                >
                    SPAAZ
                </Text>

                <Text
                    style={{
                        fontSize: 24,
                        fontWeight: '900',
                        // color: '#063C28',
                        color: '#F28C28',
                    }}
                >
                    R
                </Text>
            </View>
        </TouchableOpacity >
    );
}