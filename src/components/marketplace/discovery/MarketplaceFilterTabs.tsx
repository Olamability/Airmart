import { Text, TouchableOpacity, View } from 'react-native';

export type FilterTab = 'all' | 'featured' | 'deals' | 'new';

interface MarketplaceFilterTabsProps {
    activeTab: FilterTab;
    onSelectTab: (tab: FilterTab) => void;
}

const FILTER_TABS: { key: FilterTab; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'featured', label: 'Featured' },
    { key: 'deals', label: 'Top Deals' },
    { key: 'new', label: 'Newest' },
];

export default function MarketplaceFilterTabs({
    activeTab,
    onSelectTab,
}: MarketplaceFilterTabsProps) {
    return (
        <View className="flex-row items-center gap-2 px-4 pb-2.5 pt-2.5">
            {FILTER_TABS.map((tab) => {
                const isActive = activeTab === tab.key;

                return (
                    <TouchableOpacity
                        key={tab.key}
                        activeOpacity={0.75}
                        onPress={() => onSelectTab(tab.key)}
                        accessibilityRole="button"
                        accessibilityState={{ selected: isActive }}
                        className={`rounded-[14px] border px-3 py-1.5 ${isActive
                                ? 'border-accent bg-accent'
                                : 'border-border-subtle bg-white'
                            }`}
                    >
                        <Text
                            className={`text-[11.5px] font-bold ${isActive
                                    ? 'text-white'
                                    : 'text-forest-muted'
                                }`}
                        >
                            {tab.label}
                        </Text>
                    </TouchableOpacity>
                );
            })}
        </View>
    );
}