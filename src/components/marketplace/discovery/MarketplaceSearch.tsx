import { Ionicons } from '@expo/vector-icons';
import { TextInput, TouchableOpacity, View } from 'react-native';

interface MarketplaceSearchProps {
    value: string;
    onChange: (value: string) => void;
}

export default function MarketplaceSearch({
    value,
    onChange,
}: MarketplaceSearchProps) {
    return (
        <View className="bg-white border-b border-border-divider px-4 pb-2 pt-2.5">
            <View className="h-11 flex-row items-center gap-2 rounded-[14px] border border-border-subtle bg-surface-subtle px-3">
                <Ionicons name="search" size={18} color="#737B73" />

                <TextInput
                    value={value}
                    onChangeText={onChange}
                    placeholder="Search products, brands, or verified stores..."
                    placeholderTextColor="#7A8D93"
                    className="flex-1 text-[13.5px] font-medium text-dark"
                    returnKeyType="search"
                />

                {value.length > 0 && (
                    <TouchableOpacity
                        onPress={() => onChange('')}
                        hitSlop={{
                            top: 10,
                            bottom: 10,
                            left: 10,
                            right: 10,
                        }}
                        accessibilityRole="button"
                        accessibilityLabel="Clear search"
                    >
                        <Ionicons
                            name="close-circle"
                            size={18}
                            color="#8A968D"
                        />
                    </TouchableOpacity>
                )}
            </View>
        </View>
    );
}