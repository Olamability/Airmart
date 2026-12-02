import { useAuth } from '@clerk/expo';
import { Ionicons } from '@expo/vector-icons';
import { Image as ExpoImage } from 'expo-image';
import { useCallback, useEffect, useState } from 'react';
import {
    ActivityIndicator,
    KeyboardAvoidingView,
    Modal,
    Platform,
    Pressable,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';

import {
    getMyOrderReviews,
    submitReview,
    type ApiMyReview,
} from '@/lib/api';

export interface ReviewableItem {
    productId: string;
    title: string;
    imageUrl?: string;
}

interface Props {
    orderId: string;
    items: ReviewableItem[];
}

const STATUS_LABEL: Record<ApiMyReview['status'], { text: string; color: string }> = {
    pending: { text: 'Awaiting approval', color: '#B45309' },
    approved: { text: 'Published', color: '#3B9C3C' },
    rejected: { text: 'Not approved', color: '#B42318' },
};

export default function ReviewOrderItems({ orderId, items }: Props) {
    const { getToken } = useAuth();

    const [mine, setMine] = useState<Record<string, ApiMyReview>>({});
    const [loading, setLoading] = useState(true);

    const [active, setActive] = useState<ReviewableItem | null>(null);
    const [rating, setRating] = useState(0);
    const [comment, setComment] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');

    const load = useCallback(async () => {
        try {
            const token = await getToken();
            if (!token) return;
            const reviews = await getMyOrderReviews(token, orderId);
            setMine(Object.fromEntries(reviews.map((r) => [r.productId, r])));
        } catch {
            // Non-critical: rows simply show "Rate".
        } finally {
            setLoading(false);
        }
    }, [getToken, orderId]);

    useEffect(() => {
        load();
    }, [load]);

    const open = (item: ReviewableItem) => {
        setActive(item);
        setRating(0);
        setComment('');
        setError('');
    };

    const close = () => {
        if (!submitting) setActive(null);
    };

    const handleSubmit = async () => {
        if (!active) return;
        if (rating < 1) {
            setError('Please select a star rating.');
            return;
        }

        setSubmitting(true);
        setError('');

        try {
            const token = await getToken();
            if (!token) throw new Error('Your session has expired. Please sign in again.');

            await submitReview(token, {
                orderId,
                productId: active.productId,
                rating,
                comment: comment.trim(),
            });

            setMine((prev) => ({
                ...prev,
                [active.productId]: {
                    productId: active.productId,
                    status: 'pending',
                    rating,
                },
            }));
            setActive(null);
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Unable to submit your review.');
        } finally {
            setSubmitting(false);
        }
    };

    if (items.length === 0) return null;

    return (
        <View className="mb-4 rounded-2xl border border-[#E6EBE6] bg-white p-4 shadow-sm">
            <View className="mb-1 flex-row items-center gap-1.5">
                <Ionicons name="star" size={16} color="#F5A623" />
                <Text className="text-[14.5px] font-extrabold text-[#063C28]">
                    Rate your items
                </Text>
            </View>
            <Text className="mb-3 text-[11px] text-[#71717A]">
                Reviews are checked by our team before they appear publicly.
            </Text>

            {loading ? (
                <ActivityIndicator color="#063C28" />
            ) : (
                items.map((item) => {
                    const existing = mine[item.productId];
                    const status = existing ? STATUS_LABEL[existing.status] : null;

                    return (
                        <View
                            key={item.productId}
                            className="flex-row items-center border-t border-[#F0F4F0] py-2.5"
                        >
                            <View className="h-11 w-11 items-center justify-center overflow-hidden rounded-lg bg-[#F4F6F4]">
                                {item.imageUrl ? (
                                    <ExpoImage
                                        source={{ uri: item.imageUrl }}
                                        style={{ width: '100%', height: '100%' }}
                                        contentFit="cover"
                                    />
                                ) : (
                                    <Ionicons name="image-outline" size={20} color="#A1A1AA" />
                                )}
                            </View>

                            <Text
                                className="mx-2.5 flex-1 text-[12.5px] font-semibold text-[#151515]"
                                numberOfLines={2}
                            >
                                {item.title}
                            </Text>

                            {status ? (
                                <Text
                                    className="text-[11px] font-bold"
                                    style={{ color: status.color }}
                                >
                                    {status.text}
                                </Text>
                            ) : (
                                <TouchableOpacity
                                    onPress={() => open(item)}
                                    activeOpacity={0.8}
                                    accessibilityRole="button"
                                    accessibilityLabel={`Rate ${item.title}`}
                                    className="rounded-full bg-[#063C28] px-3.5 py-1.5"
                                >
                                    <Text className="text-[11.5px] font-bold text-white">Rate</Text>
                                </TouchableOpacity>
                            )}
                        </View>
                    );
                })
            )}

            <Modal visible={Boolean(active)} transparent animationType="slide" onRequestClose={close}>
                <KeyboardAvoidingView
                    behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                    className="flex-1 justify-end bg-black/40"
                >
                    <Pressable className="flex-1" onPress={close} />

                    <View className="rounded-t-3xl bg-white px-5 pb-8 pt-5">
                        <Text className="text-base font-extrabold text-[#063C28]">
                            Rate this item
                        </Text>
                        <Text className="mt-0.5 text-xs text-[#71717A]" numberOfLines={2}>
                            {active?.title}
                        </Text>

                        <View className="my-4 flex-row justify-center gap-2">
                            {[1, 2, 3, 4, 5].map((star) => (
                                <TouchableOpacity
                                    key={star}
                                    onPress={() => setRating(star)}
                                    accessibilityRole="button"
                                    accessibilityLabel={`${star} out of 5 stars`}
                                    hitSlop={6}
                                >
                                    <Ionicons
                                        name={star <= rating ? 'star' : 'star-outline'}
                                        size={36}
                                        color={star <= rating ? '#F5A623' : '#C9D2CA'}
                                    />
                                </TouchableOpacity>
                            ))}
                        </View>

                        <TextInput
                            value={comment}
                            onChangeText={setComment}
                            maxLength={1000}
                            multiline
                            editable={!submitting}
                            placeholder="Tell others about your experience (optional)"
                            placeholderTextColor="#9AA79D"
                            textAlignVertical="top"
                            className="h-28 rounded-2xl border border-[#DCE5DC] bg-[#F8FAF7] p-3 text-sm text-[#14251B]"
                        />
                        <Text className="mt-1 text-right text-[10px] text-[#A1A1AA]">
                            {comment.length}/1000
                        </Text>

                        {error ? (
                            <Text className="mt-2 text-xs font-semibold text-[#B42318]">{error}</Text>
                        ) : null}

                        <TouchableOpacity
                            onPress={handleSubmit}
                            disabled={submitting || rating === 0}
                            activeOpacity={0.85}
                            className={`mt-4 h-12 items-center justify-center rounded-2xl bg-[#063C28] ${submitting || rating === 0 ? 'opacity-50' : ''}`}
                        >
                            {submitting ? (
                                <ActivityIndicator color="#FFFFFF" />
                            ) : (
                                <Text className="text-[15px] font-bold text-white">Submit review</Text>
                            )}
                        </TouchableOpacity>
                    </View>
                </KeyboardAvoidingView>
            </Modal>
        </View>
    );
}