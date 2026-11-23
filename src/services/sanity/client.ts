import { createClient } from '@sanity/client';

export const SANITY_PROJECT_ID =
    process.env.EXPO_PUBLIC_SANITY_PROJECT_ID || '';
export const SANITY_DATASET =
    process.env.EXPO_PUBLIC_SANITY_DATASET || 'production';
export const SANITY_API_VERSION =
    process.env.EXPO_PUBLIC_SANITY_API_VERSION || '2024-01-01';

export const isSanityConfigured = Boolean(
    SANITY_PROJECT_ID && SANITY_PROJECT_ID.trim().length > 0,
);

export const client = isSanityConfigured
    ? createClient({
          projectId: SANITY_PROJECT_ID,
          dataset: SANITY_DATASET,
          apiVersion: SANITY_API_VERSION,
          useCdn: true,
      })
    : null;
