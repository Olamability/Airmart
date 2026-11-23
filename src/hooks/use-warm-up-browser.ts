import * as WebBrowser from 'expo-web-browser';
import { useEffect } from 'react';
import { Platform } from 'react-native';

/**
 * Warms up the Android browser in advance to improve OAuth redirect performance
 * and cleans up the browser instance when the component unmounts.
 */
export function useWarmUpBrowser() {
    useEffect(() => {
        if (Platform.OS !== 'android') return;
        void WebBrowser.warmUpAsync();
        return () => {
            void WebBrowser.coolDownAsync();
        };
    }, []);
}
