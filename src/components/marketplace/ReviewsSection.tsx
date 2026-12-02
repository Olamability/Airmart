import { useEffect, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import StarRating from '@/components/ui/StarRating';
import { getProductReviews, type ApiReviewsResponse } from '@/lib/api';

function formatDate(iso: string) {
    return new Date(iso).toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    });
}

export default function ReviewsSection({ productId }: { productId: string }) {
    const [data, setData] = useState<ApiReviewsResponse | null>(null);
    const [loading, setLoading] = useState(true);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        let active = true;
        setLoading(true);
        setFailed(false);

        getProductReviews(productId)
            .then((res) => active && setData(res))
            .catch(() => active && setFailed(true))
            .finally(() => active && setLoading(false));

        return () => {
            active = false;
        };
    }, [productId]);

    const summary = data?.summary;
    const reviews = (data?.reviews ?? []).slice(0, 10);

    return (
        <View className="mx-4 mt-3 rounded-2xl border border-border-light bg-white p-4">
            <Text className="mb-3 text-[15px] font-extrabold text-forest">
                Customer Reviews
            </Text>

            {loading ? (
                <ActivityIndicator color="#063C28" />
            ) : failed || !summary ? (
                <Text className="text-[13px] text-forest-muted">
                    Reviews are unavailable right now.
                </Text>
            ) : summary.reviewCount === 0 ? (
                <Text className="text-[13px] leading-5 text-forest-muted">
                    No reviews yet. Buy this item and rate it after delivery.
                </Text>
            ) : (
                <>
                    <View className="mb-3 flex-row items-center gap-3">
                        <Text className="text-[34px] font-extrabold text-dark">
                            {summary.averageRating.toFixed(1)}
                        </Text>
                        <View>
                            <StarRating rating={summary.averageRating} size={15} />
                            <Text className="mt-1 text-[11px] text-dark-muted">
                                {summary.reviewCount}{' '}
                                {summary.reviewCount === 1 ? 'review' : 'reviews'}
                            </Text>
                        </View>
                    </View>

                    {reviews.map((review) => (
                        <View key={review._id} className="border-t border-border-light py-3">
                            <View className="mb-1 flex-row items-center justify-between">
                                <Text className="text-[13px] font-bold text-dark">
                                    {review.customerName}
                                </Text>
                                <Text className="text-[11px] text-dark-muted">
                                    {formatDate(review.createdAt)}
                                </Text>
                            </View>
                            <StarRating rating={review.rating} size={11} />
                            {review.comment ? (
                                <Text className="mt-1.5 text-[13px] leading-5 text-forest-muted">
                                    {review.comment}
                                </Text>
                            ) : null}
                            <Text className="mt-1.5 text-[10px] font-semibold text-[#3B9C3C]">
                                Verified purchase
                            </Text>
                        </View>
                    ))}
                </>
            )}
        </View>
    );
}