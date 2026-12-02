import { Ionicons } from '@expo/vector-icons';
import { View } from 'react-native';

interface StarRatingProps {
    rating: number;
    size?: number;
    color?: string;
}

export default function StarRating({
    rating,
    size = 12,
    color = '#F5A623',
}: StarRatingProps) {
    return (
        <View
            className="flex-row items-center"
            accessibilityLabel={`Rated ${rating.toFixed(1)} out of 5`}
        >
            {[1, 2, 3, 4, 5].map((i) => {
                const name =
                    rating >= i
                        ? 'star'
                        : rating >= i - 0.5
                            ? 'star-half'
                            : 'star-outline';

                return (
                    <Ionicons key={i} name={name} size={size} color={color} />
                );
            })}
        </View>
    );
}