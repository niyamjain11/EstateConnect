import type { Timestamp } from 'firebase/firestore';

export interface CustomerRecord {
  docId: string;
  customerId: string;
  fullName: string;
  phoneNumber: string;
  dob: string;
  email: string;
  address: string;
  ownerId: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface CustomerFormValues {
  fullName: string;
  phoneNumber: string;
  dob: string;
  email: string;
  address: string;
}

export interface CustomerValidationErrors {
  fullName?: string;
  phoneNumber?: string;
  dob?: string;
  email?: string;
  address?: string;
}

// Validation constants synchronized verbatim with firebase-blueprint.json and firestore.rules
export const CUSTOMER_VALIDATION = {
  customerId: { minLength: 4, maxLength: 32, pattern: /^[A-Z0-9_-]+$/ },
  fullName: { minLength: 2, maxLength: 100 },
  phoneNumber: { minLength: 7, maxLength: 20, pattern: /^[+]?[0-9\s\-()]{7,20}$/ },
  dob: { length: 10, pattern: /^\d{4}-\d{2}-\d{2}$/ },
  email: { minLength: 5, maxLength: 120, pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ },
  address: { minLength: 5, maxLength: 300 },
} as const;

export function sanitizeCustomerForm(values: CustomerFormValues): CustomerFormValues {
  return {
    fullName: values.fullName.trim().slice(0, CUSTOMER_VALIDATION.fullName.maxLength),
    phoneNumber: values.phoneNumber.trim().slice(0, CUSTOMER_VALIDATION.phoneNumber.maxLength),
    dob: values.dob.trim().slice(0, CUSTOMER_VALIDATION.dob.length),
    email: values.email.trim().toLowerCase().slice(0, CUSTOMER_VALIDATION.email.maxLength),
    address: values.address.trim().slice(0, CUSTOMER_VALIDATION.address.maxLength),
  };
}

export function validateCustomerForm(values: CustomerFormValues): CustomerValidationErrors {
  const errors: CustomerValidationErrors = {};
  const cleaned = sanitizeCustomerForm(values);

  if (!cleaned.fullName) {
    errors.fullName = 'Full name is required.';
  } else if (cleaned.fullName.length < CUSTOMER_VALIDATION.fullName.minLength) {
    errors.fullName = `Full name must be at least ${CUSTOMER_VALIDATION.fullName.minLength} characters.`;
  } else if (cleaned.fullName.length > CUSTOMER_VALIDATION.fullName.maxLength) {
    errors.fullName = `Full name must be under ${CUSTOMER_VALIDATION.fullName.maxLength} characters.`;
  }

  if (!cleaned.phoneNumber) {
    errors.phoneNumber = 'Phone number is required.';
  } else if (!CUSTOMER_VALIDATION.phoneNumber.pattern.test(cleaned.phoneNumber)) {
    errors.phoneNumber = 'Enter a valid phone number (7–20 digits, spaces, +, -, or parentheses).';
  }

  if (!cleaned.dob) {
    errors.dob = 'Date of birth is required.';
  } else if (!CUSTOMER_VALIDATION.dob.pattern.test(cleaned.dob)) {
    errors.dob = 'Enter a valid date in YYYY-MM-DD format.';
  } else {
    const parsedDate = new Date(`${cleaned.dob}T00:00:00`);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (Number.isNaN(parsedDate.getTime())) {
      errors.dob = 'Enter a valid calendar date.';
    } else if (parsedDate > today) {
      errors.dob = 'Date of birth cannot be in the future.';
    } else if (parsedDate.getFullYear() < 1900) {
      errors.dob = 'Enter a birth year after 1900.';
    }
  }

  if (!cleaned.email) {
    errors.email = 'Email address is required.';
  } else if (
    cleaned.email.length < CUSTOMER_VALIDATION.email.minLength ||
    !CUSTOMER_VALIDATION.email.pattern.test(cleaned.email)
  ) {
    errors.email = 'Enter a valid email address (e.g., name@domain.com).';
  }

  if (!cleaned.address) {
    errors.address = 'Residential address is required.';
  } else if (cleaned.address.length < CUSTOMER_VALIDATION.address.minLength) {
    errors.address = `Address must be at least ${CUSTOMER_VALIDATION.address.minLength} characters.`;
  } else if (cleaned.address.length > CUSTOMER_VALIDATION.address.maxLength) {
    errors.address = `Address must be under ${CUSTOMER_VALIDATION.address.maxLength} characters.`;
  }

  return errors;
}

export function generateNextCustomerId(existingCustomers: CustomerRecord[]): string {
  let maxNumber = 1000;
  for (const customer of existingCustomers) {
    const match = /^CUST-(\d+)$/.exec(customer.customerId);
    if (match) {
      const num = parseInt(match[1], 10);
      if (!Number.isNaN(num) && num > maxNumber) {
        maxNumber = num;
      }
    }
  }
  return `CUST-${maxNumber + 1}`;
}

export function formatDisplayDate(dob: string): string {
  if (!CUSTOMER_VALIDATION.dob.pattern.test(dob)) return dob;
  const [year, month, day] = dob.split('-');
  return `${day}/${month}/${year}`;
}
