import { NavigationBar } from 'expo-navigation-bar';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect, useState } from 'react';
import { Animated, Image, Platform, StyleSheet, View } from 'react-native';

export default function AppSplash() {
    const [isVisible, setIsVisible] = useState(true);
    const [fadeAnim] = useState(() => new Animated.Value(1));

    useEffect(() => {
        SystemUI.setBackgroundColorAsync('#FFFFFF').catch(() => { });

        if (Platform.OS === 'android') {
            NavigationBar.setHidden(true);
        }

        SplashScreen.hideAsync().catch(() => { });

        let isMounted = true;

        const timer = setTimeout(() => {
            if (!isMounted) return;

            if (Platform.OS === 'android') {
                NavigationBar.setHidden(false);
                NavigationBar.setStyle('light');
            }

            Animated.timing(fadeAnim, {
                toValue: 0,
                duration: 350,
                useNativeDriver: true,
            }).start(() => {
                if (isMounted) {
                    setIsVisible(false);
                }
            });
        }, 2000);

        return () => {
            isMounted = false;
            clearTimeout(timer);

            if (Platform.OS === 'android') {
                NavigationBar.setHidden(false);
            }
        };
    }, [fadeAnim]);

    if (!isVisible) {
        return null;
    }

    return (
        <Animated.View
            style={[
                styles.container,
                { opacity: fadeAnim },
            ]}
            pointerEvents="box-none"
        >
            <StatusBar hidden={true} />
            <NavigationBar hidden={true} />

            <View className="flex-1 items-center justify-center bg-[#063C28]">
                <Image
                    source={require('@/assets/images/splash.png')}
                    className="h-full w-full"
                    resizeMode="contain"
                />
            </View>
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    container: {
        ...StyleSheet.absoluteFill,
        zIndex: 99999,
        backgroundColor: '#063C28',
    },
});