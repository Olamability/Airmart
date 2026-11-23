
import { AddressLabel, DeliveryAddress } from '@/types/marketplace';

import {
    ApiAddress,
    ApiAddressLabel,
    ApiAddressPayload,
    createAddress as createAddressRequest,
    deleteAddress as deleteAddressRequest,
    getAddresses as getAddressesRequest,
    setDefaultAddress as setDefaultAddressRequest,
    updateAddress as updateAddressRequest,
} from '@/lib/api';

/* ====================================================================
   Canonical Address Contract — mirrors the Sanity addressType.ts
   ==================================================================== */

export interface SanityAddress extends ApiAddress {
    _id: string;
    clerkUserId: string;
    fullName: string;
    phone: string;
    street: string;
    city: string;
    state: string;
    country: string;
    zip: string;
    Default: boolean;
    label: AddressLabel;
}

/**
 * Address UI Form State.
 * Separates explicit form input state from the persisted model.
 */
export interface AddressFormData {
    fullName: string;
    phone: string;
    email: string;
    street: string;
    city: string;
    state: string;
    country: string;
    zip: string;
    label: AddressLabel;
    deliveryNotes: string;
    isDefault: boolean;
}

export interface AddressFormValidationResult {
    isValid: boolean;
    errors: Partial<Record<keyof AddressFormData, string>>;
}

/* ====================================================================
   Validation & Normalization Contract
   ==================================================================== */

/**
 * Current mobile/API postal-code validation.
 *
 * Accepts:
 * - Six-digit Nigerian postal codes.
 * - Five-digit postal codes.
 * - Five-plus-four-digit postal codes.
 *
 * IMPORTANT:
 * Confirm that the Sanity schema accepts these formats before
 * relying on six-digit values in production.
 */
export const POSTAL_CODE_REGEX = /^(\d{5,6})(-\d{4})?$/;

export function isValidPostalCode(zip: string): boolean {
    if (!zip) return false;

    return POSTAL_CODE_REGEX.test(zip.trim());
}

/** Legacy alias for backwards compatibility. */
export const isValidZipCode = isValidPostalCode;

/**
 * Validates address form inputs.
 */
export function validateAddressForm(
    form: AddressFormData,
): AddressFormValidationResult {
    const errors: Partial<
        Record<keyof AddressFormData, string>
    > = {};

    const cleanFullName = form.fullName?.trim() || '';

    if (!cleanFullName) {
        errors.fullName = 'Full name is required.';
    } else if (cleanFullName.length < 2) {
        errors.fullName = 'Full name must be at least 2 characters.';
    } else if (cleanFullName.length > 50) {
        errors.fullName =
            'Full name cannot exceed 50 characters.';
    }

    const cleanPhone = form.phone?.trim() || '';

    if (!cleanPhone) {
        errors.phone = 'Phone number is required.';
    } else if (cleanPhone.length < 7) {
        errors.phone = 'Please enter a valid contact phone number.';
    }

    const cleanStreet = form.street?.trim() || '';

    if (!cleanStreet) {
        errors.street = 'Street address is required.';
    } else if (cleanStreet.length < 5) {
        errors.street =
            'Street address must be at least 5 characters.';
    } else if (cleanStreet.length > 100) {
        errors.street =
            'Street address cannot exceed 100 characters.';
    }

    const cleanCity = form.city?.trim() || '';

    if (!cleanCity) {
        errors.city = 'City / town is required.';
    }

    const cleanState = form.state?.trim() || '';

    if (!cleanState) {
        errors.state = 'State is required.';
    }

    const cleanZip = form.zip?.trim() || '';

    if (!cleanZip) {
        errors.zip = 'Postal / ZIP code is required.';
    } else if (!isValidPostalCode(cleanZip)) {
        errors.zip =
            'Please enter a valid 5 or 6-digit postal code (e.g. 100001 or 10001).';
    }

    if (form.email && form.email.trim()) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailRegex.test(form.email.trim())) {
            errors.email = 'Please enter a valid email address.';
        }
    }

    return {
        isValid: Object.keys(errors).length === 0,
        errors,
    };
}

/* ====================================================================
   Explicit Typed Mapping Helpers
   ==================================================================== */

/**
 * Maps UI form state into the canonical SanityAddress model.
 *
 * This helper is retained for existing consumers that need a local
 * representation. It does not persist anything to Sanity.
 */
export function formStateToCanonicalAddress(
    form: AddressFormData,
    options: {
        id?: string;
        clerkUserId?: string;
    } = {},
): SanityAddress {
    return {
        _id: options.id || `session-addr-${Date.now()}`,
        clerkUserId: options.clerkUserId || '',
        fullName: form.fullName.trim(),
        phone: form.phone.trim(),
        email: form.email?.trim() || undefined,
        street: form.street.trim(),
        city: form.city.trim(),
        state: form.state.trim(),
        country: form.country.trim() || 'Nigeria',
        postalCode: form.zip.trim(),
        zip: form.zip.trim(),
        Default: Boolean(form.isDefault),
        label: form.label,
        CreatedAT: new Date().toISOString(),
    };
}

/**
 * Maps a canonical address back to the address form.
 */
export function canonicalAddressToFormState(
    canonical: SanityAddress,
    deliveryNotes = '',
): AddressFormData {
    return {
        fullName: canonical.fullName,
        phone: canonical.phone,
        email: canonical.email || '',
        street: canonical.street,
        city: canonical.city,
        state: canonical.state,
        country: canonical.country || 'Nigeria',
        zip: canonical.zip || canonical.postalCode || '',
        label: canonical.label,
        deliveryNotes,
        isDefault: Boolean(canonical.Default),
    };
}

/**
 * Maps a Sanity address document to the mobile DeliveryAddress model.
 */
export function sanityAddressToDeliveryAddress(
    raw: SanityAddress,
    deliveryNotes?: string,
): DeliveryAddress {
    return {
        id: raw._id,
        clerkUserId: raw.clerkUserId,
        fullName: raw.fullName,
        phone: raw.phone,
        email: raw.email,
        street: raw.street,
        city: raw.city,
        state: raw.state,
        country: raw.country || 'Nigeria',
        postalCode: raw.postalCode || raw.zip,
        zip: raw.zip,
        Default: Boolean(raw.Default),
        label: raw.label || 'home',
        CreatedAT: raw.CreatedAT,
        deliveryNotes,

        // Compatibility aliases for existing consumers.
        recipientName: raw.fullName,
        phoneNumber: raw.phone,
        streetAddress: raw.street,
        isDefault: Boolean(raw.Default),
    };
}

/**
 * Maps a mobile DeliveryAddress into the canonical address model.
 */
export function deliveryAddressToCanonicalAddress(
    addr: DeliveryAddress,
    clerkUserId = '',
): SanityAddress {
    return {
        _id: addr.id,
        clerkUserId: addr.clerkUserId || clerkUserId,
        fullName: addr.fullName || addr.recipientName || '',
        phone: addr.phone || addr.phoneNumber || '',
        email: addr.email,
        street: addr.street || addr.streetAddress || '',
        city: addr.city,
        state: addr.state,
        country: addr.country || 'Nigeria',
        postalCode: addr.postalCode || addr.zip,
        zip: addr.zip || '',
        Default: Boolean(addr.Default ?? addr.isDefault),
        label: (addr.label as AddressLabel) || 'home',
        CreatedAT: addr.CreatedAT,
    };
}

/* ====================================================================
   Authenticated Address API Operations
   ==================================================================== */

/**
 * Retrieves addresses belonging to the authenticated customer.
 *
 * The token must come from Clerk's getToken().
 * The backend derives the customer ID from the verified token.
 */
export async function getAddressesForAuthenticatedUser(
    token: string,
    options?: { forceRefresh?: boolean },
): Promise<SanityAddress[]> {
    const addresses = await getAddressesRequest(token, options);

    return addresses as SanityAddress[];
}

/**
 * Converts form data into the payload accepted by POST /api/addresses.
 *
 * The client deliberately does not send clerkUserId, _id or CreatedAT.
 * Those values are controlled by the authenticated backend.
 */
export function formStateToAddressPayload(
    form: AddressFormData,
): ApiAddressPayload {
    return {
        fullName: form.fullName.trim(),
        phone: form.phone.trim(),
        email: form.email.trim() || undefined,
        street: form.street.trim(),
        city: form.city.trim(),
        state: form.state.trim(),
        country: form.country.trim() || 'Nigeria',
        postalCode: form.zip.trim(),
        zip: form.zip.trim(),
        label: form.label as ApiAddressLabel,
        Default: Boolean(form.isDefault),
    };
}

/**
 * Saves a new address through the authenticated backend.
 */
export async function createAddressForAuthenticatedUser(
    token: string,
    form: AddressFormData,
): Promise<SanityAddress> {
    const payload = formStateToAddressPayload(form);

    const address = await createAddressRequest(
        token,
        payload,
    );

    return address as SanityAddress;
}

/**
 * Updates an existing address through the authenticated backend.
 */
export async function updateAddressForAuthenticatedUser(
    token: string,
    addressId: string,
    form: AddressFormData,
): Promise<SanityAddress> {
    const payload = formStateToAddressPayload(form);

    const address = await updateAddressRequest(
        token,
        addressId,
        payload,
    );

    return address as SanityAddress;
}

/**
 * Sets an existing address as the customer's default address.
 */
export async function setDefaultAddressForAuthenticatedUser(
    token: string,
    addressId: string,
): Promise<void> {
    await setDefaultAddressRequest(token, addressId);
}

/**
 * Deletes an existing address through the authenticated backend.
 */
export async function deleteAddressForAuthenticatedUser(
    token: string,
    addressId: string,
): Promise<void> {
    await deleteAddressRequest(token, addressId);
}

/**
 * Legacy compatibility function.
 *
 * A Clerk user ID alone is not sufficient authorization to retrieve
 * private addresses. Call getAddressesForAuthenticatedUser(token)
 * instead.
 */
export async function getAddressesByUserId(
    _userId: string,
): Promise<SanityAddress[]> {
    throw new Error(
        'A verified Clerk session token is required. Use getAddressesForAuthenticatedUser(token).',
    );
}

/* ====================================================================
   Display Helpers
   ==================================================================== */

/**
 * Returns a user-facing address label.
 */
export function getAddressLabel(
    address:
        | SanityAddress
        | DeliveryAddress
        | AddressFormData,
): string {
    const label = address.label?.toLowerCase();

    switch (label) {
        case 'home':
            return 'Home';

        case 'office':
            return 'Office';

        case 'other':
            return 'Other';

        default:
            return 'Address';
    }
}

/**
 * Formats an address into a clean single-line summary.
 */
export function formatAddressOneLiner(
    address:
        | SanityAddress
        | DeliveryAddress
        | AddressFormData,
): string {
    const street =
        'street' in address && address.street
            ? address.street
            : (address as DeliveryAddress).streetAddress || '';

    const parts = [
        street,
        address.city,
        address.state,
        address.zip,
    ].filter(Boolean);

    return parts.join(', ');
}
