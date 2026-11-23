
import { Ionicons } from '@expo/vector-icons';
import { Tabs, usePathname } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function MarketplaceLayout() {
    const pathname = usePathname();
    const insets = useSafeAreaInsets();

    const isDetailScreen =
        pathname.includes('/vendor/') ||
        pathname.includes('/product/');

    return (
        <Tabs
            screenOptions={{
                headerShown: false,

                tabBarActiveTintColor: '#063C28',
                tabBarInactiveTintColor: '#8A968D',
                tabBarHideOnKeyboard: true,

                // Explicitly distribute the three visible tabs
                // equally across the entire navigation bar.
                tabBarItemStyle: {
                    width: '33.333%',
                    flexGrow: 0,
                    flexShrink: 0,
                    flexBasis: '33.333%',
                    alignItems: 'center',
                    justifyContent: 'center',
                },

                // Keep icons centered.
                tabBarIconStyle: {
                    alignSelf: 'center',
                    marginTop: 2,
                },

                tabBarLabelStyle: {
                    fontSize: 10,
                    fontWeight: '700',
                    textAlign: 'center',
                    marginTop: 3,
                    marginBottom: 2,
                },

                tabBarStyle: isDetailScreen
                    ? {
                        display: 'none',
                    }
                    : {
                        width: '100%',
                        flexDirection: 'row',
                        alignItems: 'stretch',
                        justifyContent: 'space-between',

                        height: 60 + Math.max(insets.bottom, 8),
                        paddingTop: 6,
                        paddingBottom: Math.max(insets.bottom, 8),

                        backgroundColor: '#FFFFFF',
                        borderTopColor: '#E6EBE6',
                        borderTopWidth: 1,

                        elevation: 12,
                        shadowColor: '#063C28',
                        shadowOffset: {
                            width: 0,
                            height: -3,
                        },
                        shadowOpacity: 0.06,
                        shadowRadius: 8,
                    },
            }}
        >
            {/* Marketplace Home */}
            <Tabs.Screen
                name="index"
                options={{
                    title: 'Home',
                    tabBarIcon: ({ focused, size }) => (
                        <Ionicons
                            name={focused ? 'home' : 'home-outline'}
                            size={size}
                            color={
                                focused
                                    ? '#063C28'
                                    : '#8A968D'
                            }
                        />
                    ),
                }}
            />

            {/* My Orders */}
            <Tabs.Screen
                name="orders"
                options={{
                    title: 'My Orders',
                    tabBarIcon: ({ focused, size }) => (
                        <Ionicons
                            name={
                                focused
                                    ? 'receipt'
                                    : 'receipt-outline'
                            }
                            size={size}
                            color={
                                focused
                                    ? '#063C28'
                                    : '#8A968D'
                            }
                        />
                    ),
                }}
            />

            {/* Account */}
            <Tabs.Screen
                name="account"
                options={{
                    title: 'Account',
                    tabBarIcon: ({ focused, size }) => (
                        <Ionicons
                            name={
                                focused
                                    ? 'person-circle'
                                    : 'person-circle-outline'
                            }
                            size={size}
                            color={
                                focused
                                    ? '#063C28'
                                    : '#8A968D'
                            }
                        />
                    ),
                }}
            />

            {/* Hidden routes: remain navigable, but render no tab button. */}
            <Tabs.Screen
                name="vendors/index"
                options={{
                    tabBarButton: () => null,
                }}
            />

            <Tabs.Screen
                name="wishlist"
                options={{
                    tabBarButton: () => null,
                }}
            />

            <Tabs.Screen
                name="cart"
                options={{
                    tabBarButton: () => null,
                }}
            />

            {/* Product and vendor details remain routable. */}
            <Tabs.Screen
                name="vendor/[id]"
                options={{
                    tabBarButton: () => null,
                }}
            />

            <Tabs.Screen
                name="product/[id]"
                options={{
                    tabBarButton: () => null,
                }}
            />
        </Tabs>
    );
}
