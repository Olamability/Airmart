import type { ImageSourcePropType } from 'react-native';
import {
    Image,
    StyleProp,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
    ViewStyle,
} from 'react-native';

type ServiceCardVariant =
    | 'groceries'
    | 'bills'
    | 'gadgets'
    | 'logistics';

type ServiceCardProps = {
    title: string;
    image: ImageSourcePropType;
    variant: ServiceCardVariant;
    subtitle?: string;
    onPress?: () => void;
    style?: StyleProp<ViewStyle>;
};

const variantStyles: Record<
    ServiceCardVariant,
    {
        bg: string;
        border: string;
        titleColor: string;
        subtitleColor: string;
    }
> = {
    groceries: {
        bg: '#EEF7F2',
        border: '#D4E8DC',
        titleColor: '#063C28',
        subtitleColor: '#556D5C',
    },
    bills: {
        bg: '#EEF4FA',
        border: '#D3E1EE',
        titleColor: '#163B61',
        subtitleColor: '#5D738A',
    },
    gadgets: {
        bg: '#FEF5EE',
        border: '#F5DFCE',
        titleColor: '#7A3F10',
        subtitleColor: '#856A54',
    },
    logistics: {
        bg: '#F4EFF9',
        border: '#E1D6ED',
        titleColor: '#4A2A70',
        subtitleColor: '#745E8E',
    },
};

export default function ServiceCard({
    title,
    image,
    variant,
    subtitle,
    onPress,
    style,
}: ServiceCardProps) {
    const currentVariant = variantStyles[variant] || variantStyles.groceries;

    return (
        <TouchableOpacity
            activeOpacity={0.84}
            accessibilityRole="button"
            accessibilityLabel={title}
            onPress={onPress}
            style={[
                styles.card,
                {
                    backgroundColor: currentVariant.bg,
                    borderColor: currentVariant.border,
                },
                style,
            ]}
        >
            <View className="max-w-[75%] z-[2]">
                <Text
                    className="text-[15px] leading-[19px] font-bold tracking-[-0.2px]"
                    style={{ color: currentVariant.titleColor }}
                    numberOfLines={2}
                >
                    {title}
                </Text>

                {subtitle ? (
                    <Text
                        className="text-[11px] font-medium mt-[3px]"
                        style={{ color: currentVariant.subtitleColor }}
                        numberOfLines={1}
                    >
                        {subtitle}
                    </Text>
                ) : null}
            </View>

            <Image
                source={image}
                style={styles.image}
                resizeMode="contain"
            />
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    card: {
        minHeight: 110,
        justifyContent: 'space-between',
        overflow: 'hidden',
        borderRadius: 18,
        borderWidth: 1,
        padding: 13,
        position: 'relative',
        shadowColor: '#063C28',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
    },
    image: {
        position: 'absolute',
        bottom: 2,
        right: 4,
        width: 70,
        height: 65,
        zIndex: 1,
    },
});