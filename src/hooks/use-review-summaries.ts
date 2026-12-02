import { useEffect, useRef, useState } from 'react';

import { getReviewSummaries, type ApiReviewSummary } from '@/lib/api';

const CHUNK_SIZE = 50;

export function useReviewSummaries(productIds: string[]) {
    const [summaries, setSummaries] = useState<Record<string, ApiReviewSummary>>({});
    const requested = useRef(new Set<string>());
    const key = productIds.join(',');

    useEffect(() => {
        const fresh = key
            .split(',')
            .filter((id) => id && !requested.current.has(id));

        if (fresh.length === 0) return;

        fresh.forEach((id) => requested.current.add(id));

        for (let i = 0; i < fresh.length; i += CHUNK_SIZE) {
            const chunk = fresh.slice(i, i + CHUNK_SIZE);

            getReviewSummaries(chunk)
                .then((result) =>
                    setSummaries((prev) => ({ ...prev, ...result })),
                )
                .catch(() => {
                    // Allow a retry the next time these products are shown.
                    chunk.forEach((id) => requested.current.delete(id));
                });
        }
    }, [key]);

    return summaries;
}