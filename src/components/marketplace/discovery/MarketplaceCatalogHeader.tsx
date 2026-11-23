import { Text, View } from 'react-native';

interface MarketplaceCatalogHeaderProps {
    title: string;
}

export default function MarketplaceCatalogHeader({
    title,
}: MarketplaceCatalogHeaderProps) {
    return (
        <View className="px-4 pb-1 pt-3.5">
            <Text className="text-base font-extrabold tracking-tight text-forest">
                {title}
            </Text>
        </View>
    );
}