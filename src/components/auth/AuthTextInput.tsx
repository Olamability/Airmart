
import { Feather } from '@expo/vector-icons';
import {
    Pressable,
    Text,
    TextInput,
    TextInputProps,
    View,
} from 'react-native';

type AuthTextInputProps = TextInputProps & {
    label: string;
    variant?: 'dark' | 'light';
    leftIcon?: keyof typeof Feather.glyphMap;
    rightIcon?: keyof typeof Feather.glyphMap;
    onRightIconPress?: () => void;
    rightIconAccessibilityLabel?: string;
};

export default function AuthTextInput({
    label,
    variant = 'light',
    leftIcon,
    rightIcon,
    onRightIconPress,
    rightIconAccessibilityLabel,
    ...textInputProps
}: AuthTextInputProps) {
    const isLight = variant === 'light';
    const iconColor = isLight ? '#737B73' : '#FFFFFF99';

    return (
        <View>
            <Text
                className="mb-2 text-xs font-semibold"
                style={{
                    color: isLight ? '#202820' : '#FFFFFFE6',
                }}
            >
                {label.toUpperCase()}
            </Text>

            <View
                className="h-12 flex-row items-center rounded-xl border px-3"
                style={{
                    backgroundColor: isLight ? '#F5F7F5' : '#FFFFFF1A',
                    borderColor: isLight ? '#E1E6E1' : '#FFFFFF33',
                }}
            >
                {leftIcon && (
                    <Feather name={leftIcon} size={18} color={iconColor} />
                )}

                <TextInput
                    {...textInputProps}
                    placeholderTextColor={
                        textInputProps.placeholderTextColor ??
                        (isLight ? '#737B73' : '#FFFFFF60')
                    }
                    className={`h-12 flex-1 px-3 text-sm ${textInputProps.className ?? ''
                        }`}
                    style={[
                        {
                            color: isLight ? '#202820' : '#FFFFFF',
                            paddingVertical: 0,
                        },
                        textInputProps.style,
                    ]}
                />

                {rightIcon && (
                    <Pressable
                        onPress={onRightIconPress}
                        disabled={!onRightIconPress}
                        hitSlop={10}
                        accessibilityRole="button"
                        accessibilityLabel={rightIconAccessibilityLabel}
                    >
                        <Feather
                            name={rightIcon}
                            size={19}
                            color={iconColor}
                        />
                    </Pressable>
                )}
            </View>
        </View>
    );
}
