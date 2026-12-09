import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  sanitizeCustomerForm,
  type CustomerFormValues,
  type CustomerRecord,
} from '../types/customer';

const CUSTOMERS_COLLECTION = 'customers';
const SEED_METADATA_COLLECTION = 'seedMetadata';

export interface SampleCustomerSeed {
  key: string;
  customerId: string;
  fullName: string;
  phoneNumber: string;
  dob: string;
  email: string;
  address: string;
}

// 5 Fictional Indian Customer Records for DBMS Project Demonstration
export const SAMPLE_INDIAN_CUSTOMERS: SampleCustomerSeed[] = [
  {
    key: '1001',
    customerId: 'CUST-1001',
    fullName: 'Aarav Sharma',
    phoneNumber: '+91 98204 51230',
    dob: '1991-04-18',
    email: 'aarav.sharma@example.in',
    address: '402, Sea Breeze Apartments, Bandra West, Mumbai, Maharashtra 400050',
  },
  {
    key: '1002',
    customerId: 'CUST-1002',
    fullName: 'Priya Nair',
    phoneNumber: '+91 98451 67342',
    dob: '1988-11-05',
    email: 'priya.nair@example.in',
    address: '18, Palm Grove Villa, Indiranagar, Bengaluru, Karnataka 560038',
  },
  {
    key: '1003',
    customerId: 'CUST-1003',
    fullName: 'Rohan Deshmukh',
    phoneNumber: '+91 97650 82914',
    dob: '1994-07-22',
    email: 'rohan.deshmukh@example.in',
    address: 'B-12, Sahyadri Residency, Kothrud, Pune, Maharashtra 411038',
  },
  {
    key: '1004',
    customerId: 'CUST-1004',
    fullName: 'Ananya Iyer',
    phoneNumber: '+91 98409 34188',
    dob: '1990-02-14',
    email: 'ananya.iyer@example.in',
    address: '27, Lattice Bridge Road, Adyar, Chennai, Tamil Nadu 600020',
  },
  {
    key: '1005',
    customerId: 'CUST-1005',
    fullName: 'Vikram Malhotra',
    phoneNumber: '+91 98112 75609',
    dob: '1985-09-30',
    email: 'vikram.malhotra@example.in',
    address: 'C-45, Greater Kailash Part 1, New Delhi, Delhi 110048',
  },
];

function buildSampleDocId(ownerId: string, key: string): string {
  const safeOwner = ownerId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  return `sample_${safeOwner}_${key}`;
}

function buildCustomDocId(customerId: string): string {
  const suffix = Math.random().toString(36).slice(2, 8);
  const safeCode = customerId.replace(/[^a-zA-Z0-9_-]/g, '');
  return `rec_${safeCode}_${Date.now()}_${suffix}`.slice(0, 128);
}

/**
 * READ — Subscribe to all customer records belonging to the signed-in user in Cloud Firestore.
 */
export function subscribeToCustomers(
  ownerId: string,
  onData: (records: CustomerRecord[]) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const q = query(
    collection(db, CUSTOMERS_COLLECTION),
    where('ownerId', '==', ownerId),
    limit(200)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const records: CustomerRecord[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        return {
          docId: docSnap.id,
          customerId: String(data.customerId ?? ''),
          fullName: String(data.fullName ?? ''),
          phoneNumber: String(data.phoneNumber ?? ''),
          dob: String(data.dob ?? ''),
          email: String(data.email ?? ''),
          address: String(data.address ?? ''),
          ownerId: String(data.ownerId ?? ''),
          createdAt: data.createdAt ?? null,
          updatedAt: data.updatedAt ?? null,
        };
      });

      // Sort client-side by createdAt descending (newest first), then customerId ascending
      records.sort((a, b) => {
        const timeA = a.createdAt?.toMillis() ?? 0;
        const timeB = b.createdAt?.toMillis() ?? 0;
        if (timeB !== timeA) return timeB - timeA;
        return a.customerId.localeCompare(b.customerId);
      });

      onData(records);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, CUSTOMERS_COLLECTION);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

/**
 * CREATE — Register and save a new customer directly into Firebase Cloud Firestore.
 */
export async function createCustomer(
  ownerId: string,
  customerId: string,
  values: CustomerFormValues
): Promise<string> {
  const cleaned = sanitizeCustomerForm(values);
  const docId = buildCustomDocId(customerId);
  const docPath = `${CUSTOMERS_COLLECTION}/${docId}`;

  try {
    await setDoc(doc(db, CUSTOMERS_COLLECTION, docId), {
      customerId,
      fullName: cleaned.fullName,
      phoneNumber: cleaned.phoneNumber,
      dob: cleaned.dob,
      email: cleaned.email,
      address: cleaned.address,
      ownerId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

/**
 * UPDATE — Edit existing customer details directly in Firebase Cloud Firestore.
 */
export async function updateCustomer(
  docId: string,
  values: CustomerFormValues
): Promise<void> {
  const cleaned = sanitizeCustomerForm(values);
  const docPath = `${CUSTOMERS_COLLECTION}/${docId}`;

  try {
    await updateDoc(doc(db, CUSTOMERS_COLLECTION, docId), {
      fullName: cleaned.fullName,
      phoneNumber: cleaned.phoneNumber,
      dob: cleaned.dob,
      email: cleaned.email,
      address: cleaned.address,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

/**
 * DELETE — Permanently remove a customer record from Firebase Cloud Firestore.
 */
export async function deleteCustomer(docId: string): Promise<void> {
  const docPath = `${CUSTOMERS_COLLECTION}/${docId}`;

  try {
    await deleteDoc(doc(db, CUSTOMERS_COLLECTION, docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

/**
 * SEED — Insert the 5 fictional Indian customer records into Firestore without creating duplicates.
 * Uses deterministic document IDs and checks existing records first.
 */
export async function loadSampleIndianCustomers(
  ownerId: string
): Promise<{ inserted: number; skipped: number }> {
  try {
    const existingQuery = query(
      collection(db, CUSTOMERS_COLLECTION),
      where('ownerId', '==', ownerId),
      limit(200)
    );
    const snapshot = await getDocs(existingQuery);
    const existingDocIds = new Set(snapshot.docs.map((d) => d.id));
    const existingCustomerIds = new Set(
      snapshot.docs.map((d) => String(d.data().customerId ?? ''))
    );

    const missingRecords = SAMPLE_INDIAN_CUSTOMERS.filter((item) => {
      const targetDocId = buildSampleDocId(ownerId, item.key);
      return !existingDocIds.has(targetDocId) && !existingCustomerIds.has(item.customerId);
    });

    if (missingRecords.length === 0) {
      return { inserted: 0, skipped: SAMPLE_INDIAN_CUSTOMERS.length };
    }

    const batch = writeBatch(db);
    for (const item of missingRecords) {
      const targetDocId = buildSampleDocId(ownerId, item.key);
      batch.set(doc(db, CUSTOMERS_COLLECTION, targetDocId), {
        customerId: item.customerId,
        fullName: item.fullName,
        phoneNumber: item.phoneNumber,
        dob: item.dob,
        email: item.email,
        address: item.address,
        ownerId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
    return {
      inserted: missingRecords.length,
      skipped: SAMPLE_INDIAN_CUSTOMERS.length - missingRecords.length,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, CUSTOMERS_COLLECTION);
  }
}

/**
 * Count how many of the 5 sample Indian customer records currently exist in the fetched Firestore list.
 */
export function countPresentSampleRecords(records: CustomerRecord[]): number {
  const presentIds = new Set(records.map((r) => r.customerId));
  return SAMPLE_INDIAN_CUSTOMERS.filter((sample) => presentIds.has(sample.customerId)).length;
}

/**
 * ONE-TIME AUTO-SEED — Guarded by an immutable per-user Firestore sentinel document (/seedMetadata/{ownerId}).
 * Seeds the 5 fictional Indian customer records directly into Cloud Firestore on first verified login
 * so the Customer Records table displays real Firebase records immediately without ever creating duplicates
 * or re-inserting deleted records on refresh.
 */
export async function ensureInitialSampleDataOnce(
  ownerId: string
): Promise<{ alreadySeeded: boolean; inserted: number }> {
  const sentinelRef = doc(db, SEED_METADATA_COLLECTION, ownerId);
  const sentinelPath = `${SEED_METADATA_COLLECTION}/${ownerId}`;

  try {
    const sentinelSnap = await getDoc(sentinelRef);
    if (sentinelSnap.exists()) {
      return { alreadySeeded: true, inserted: 0 };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, sentinelPath);
  }

  try {
    const existingQuery = query(
      collection(db, CUSTOMERS_COLLECTION),
      where('ownerId', '==', ownerId),
      limit(200)
    );
    const snapshot = await getDocs(existingQuery);
    const existingDocIds = new Set(snapshot.docs.map((d) => d.id));
    const existingCustomerIds = new Set(
      snapshot.docs.map((d) => String(d.data().customerId ?? ''))
    );

    const missingRecords = SAMPLE_INDIAN_CUSTOMERS.filter((item) => {
      const targetDocId = buildSampleDocId(ownerId, item.key);
      return !existingDocIds.has(targetDocId) && !existingCustomerIds.has(item.customerId);
    });

    const batch = writeBatch(db);
    for (const item of missingRecords) {
      const targetDocId = buildSampleDocId(ownerId, item.key);
      batch.set(doc(db, CUSTOMERS_COLLECTION, targetDocId), {
        customerId: item.customerId,
        fullName: item.fullName,
        phoneNumber: item.phoneNumber,
        dob: item.dob,
        email: item.email,
        address: item.address,
        ownerId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    batch.set(sentinelRef, {
      ownerId,
      sampleCount: SAMPLE_INDIAN_CUSTOMERS.length,
      seededAt: serverTimestamp(),
    });

    await batch.commit();
    return { alreadySeeded: false, inserted: missingRecords.length };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, sentinelPath);
  }
}

