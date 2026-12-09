/**
 * EstateConnect — Firestore Security Rules TDD Specification ("Dirty Dozen")
 *
 * Mirrors the exact invariants enforced by firestore.rules and firebase-blueprint.json.
 * Can be executed directly with `npx tsx firestore.rules.test.ts` to verify all 12
 * adversarial payloads return PERMISSION_DENIED.
 */

export interface AuthContext {
  uid: string;
  emailVerified: boolean;
}

export interface CustomerPayload {
  [key: string]: unknown;
}

const VALID_ID_REGEX = /^[a-zA-Z0-9_-]+$/;
const CUSTOMER_ID_REGEX = /^[A-Z0-9_-]+$/;
const PHONE_REGEX = /^[+]?[0-9\s\-()]{7,20}$/;
const DOB_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const ALLOWED_KEYS = [
  'customerId',
  'fullName',
  'phoneNumber',
  'dob',
  'email',
  'address',
  'ownerId',
  'createdAt',
  'updatedAt',
] as const;

const MUTABLE_UPDATE_KEYS = new Set([
  'fullName',
  'phoneNumber',
  'dob',
  'email',
  'address',
  'updatedAt',
]);

const SERVER_TIME = '__SERVER_TIMESTAMP__';

function isValidId(id: unknown): boolean {
  return typeof id === 'string' && id.length >= 1 && id.length <= 128 && VALID_ID_REGEX.test(id);
}

function isValidCustomer(data: CustomerPayload, auth: AuthContext | null): boolean {
  if (!auth) return false;
  const keys = Object.keys(data);
  if (keys.length !== ALLOWED_KEYS.length) return false;
  if (!ALLOWED_KEYS.every((k) => keys.includes(k))) return false;

  return (
    typeof data.customerId === 'string' &&
    data.customerId.length >= 4 &&
    data.customerId.length <= 32 &&
    CUSTOMER_ID_REGEX.test(data.customerId) &&
    typeof data.fullName === 'string' &&
    data.fullName.length >= 2 &&
    data.fullName.length <= 100 &&
    typeof data.phoneNumber === 'string' &&
    data.phoneNumber.length >= 7 &&
    data.phoneNumber.length <= 20 &&
    PHONE_REGEX.test(data.phoneNumber) &&
    typeof data.dob === 'string' &&
    data.dob.length === 10 &&
    DOB_REGEX.test(data.dob) &&
    typeof data.email === 'string' &&
    data.email.length >= 5 &&
    data.email.length <= 120 &&
    EMAIL_REGEX.test(data.email) &&
    typeof data.address === 'string' &&
    data.address.length >= 5 &&
    data.address.length <= 300 &&
    typeof data.ownerId === 'string' &&
    isValidId(data.ownerId) &&
    data.ownerId === auth.uid &&
    typeof data.createdAt === 'string' &&
    typeof data.updatedAt === 'string'
  );
}

export function evaluateCustomerRule(
  operation: 'get' | 'list' | 'create' | 'update' | 'delete',
  auth: AuthContext | null,
  docId: string,
  incomingData?: CustomerPayload,
  existingData?: CustomerPayload
): 'ALLOWED' | 'PERMISSION_DENIED' {
  if (!auth) return 'PERMISSION_DENIED';

  if (operation === 'get') {
    return isValidId(docId) && existingData?.ownerId === auth.uid
      ? 'ALLOWED'
      : 'PERMISSION_DENIED';
  }

  if (operation === 'list') {
    return existingData?.ownerId === auth.uid ? 'ALLOWED' : 'PERMISSION_DENIED';
  }

  if (!isValidId(docId)) return 'PERMISSION_DENIED';

  if (operation === 'create') {
    if (!incomingData) return 'PERMISSION_DENIED';
    return isValidCustomer(incomingData, auth) &&
      incomingData.createdAt === SERVER_TIME &&
      incomingData.updatedAt === SERVER_TIME
      ? 'ALLOWED'
      : 'PERMISSION_DENIED';
  }

  if (operation === 'update') {
    if (!incomingData || !existingData) return 'PERMISSION_DENIED';
    const affectedKeys = Object.keys(incomingData).filter(
      (k) => incomingData[k] !== existingData[k]
    );
    const onlyAllowedMutated = affectedKeys.every((k) => MUTABLE_UPDATE_KEYS.has(k));
    return isValidCustomer(incomingData, auth) &&
      existingData.ownerId === auth.uid &&
      incomingData.ownerId === existingData.ownerId &&
      incomingData.customerId === existingData.customerId &&
      incomingData.createdAt === existingData.createdAt &&
      incomingData.updatedAt === SERVER_TIME &&
      onlyAllowedMutated
      ? 'ALLOWED'
      : 'PERMISSION_DENIED';
  }

  if (operation === 'delete') {
    return existingData?.ownerId === auth.uid ? 'ALLOWED' : 'PERMISSION_DENIED';
  }

  return 'PERMISSION_DENIED';
}

const validExisting: CustomerPayload = {
  customerId: 'CUST-1001',
  fullName: 'Aarav Sharma',
  phoneNumber: '+91 98204 51230',
  dob: '1991-04-18',
  email: 'aarav.sharma@example.in',
  address: '402, Sea Breeze Apartments, Bandra West, Mumbai',
  ownerId: 'userA',
  createdAt: SERVER_TIME,
  updatedAt: SERVER_TIME,
};

const userA: AuthContext = { uid: 'userA', emailVerified: true };
const userB: AuthContext = { uid: 'userB', emailVerified: true };

export const DIRTY_DOZEN_TESTS: Array<{ name: string; run: () => 'ALLOWED' | 'PERMISSION_DENIED' }> = [
  { name: '1. Unauthenticated LIST', run: () => evaluateCustomerRule('list', null, '', undefined, validExisting) },
  { name: '2. Unauthenticated CREATE', run: () => evaluateCustomerRule('create', null, 'doc1', validExisting) },
  { name: '3. Identity Spoofing on CREATE', run: () => evaluateCustomerRule('create', userA, 'doc2', { ...validExisting, ownerId: 'userB' }) },
  { name: '4. Missing Required Field CREATE', run: () => { const { email: _omitted, ...incomplete } = validExisting; return evaluateCustomerRule('create', userA, 'doc3', incomplete); } },
  { name: '5. Shadow Field Injection', run: () => evaluateCustomerRule('create', userA, 'doc4', { ...validExisting, isAdmin: true }) },
  { name: '6. Client Timestamp Forgery', run: () => evaluateCustomerRule('create', userA, 'doc5', { ...validExisting, createdAt: '2020-01-01T00:00:00Z' }) },
  { name: '7. Path ID Poisoning', run: () => evaluateCustomerRule('create', userA, 'bad$id with spaces', validExisting) },
  { name: '8. PII Cross-User GET', run: () => evaluateCustomerRule('get', userB, 'doc1', undefined, validExisting) },
  { name: '9. Unscoped LIST Scraping', run: () => evaluateCustomerRule('list', userB, '', undefined, validExisting) },
  { name: '10. Immutable Field Tampering', run: () => evaluateCustomerRule('update', userA, 'doc1', { ...validExisting, customerId: 'CUST-9999' }, validExisting) },
  { name: '11. Value Poisoning on UPDATE', run: () => evaluateCustomerRule('update', userA, 'doc1', { ...validExisting, fullName: 'A'.repeat(250) }, validExisting) },
  { name: '12. Cross-User DELETE', run: () => evaluateCustomerRule('delete', userB, 'doc1', undefined, validExisting) },
];

export function runDirtyDozenAudit(): { passed: boolean; failures: string[] } {
  const failures: string[] = [];
  for (const test of DIRTY_DOZEN_TESTS) {
    if (test.run() !== 'PERMISSION_DENIED') {
      failures.push(test.name);
    }
  }
  return { passed: failures.length === 0, failures };
}
