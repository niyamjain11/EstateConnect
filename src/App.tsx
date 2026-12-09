import { useEffect, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { AlertCircle, Loader2 } from 'lucide-react';
import { AuthPage } from './components/AuthPage';
import { CustomerRecordsView } from './components/CustomerRecordsView';
import { DashboardView } from './components/DashboardView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar, type ActivePage } from './components/Navbar';
import { RegisterCustomerView } from './components/RegisterCustomerView';
import { auth } from './firebase';
import {
  ensureInitialSampleDataOnce,
  loadSampleIndianCustomers,
  subscribeToCustomers,
} from './services/customerService';
import type { CustomerRecord } from './types/customer';

function EstateConnectApp() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [activePage, setActivePage] = useState<ActivePage>('dashboard');

  const [customers, setCustomers] = useState<CustomerRecord[]>([]);
  const [loadingCustomers, setLoadingCustomers] = useState(false);
  const [dbError, setDbError] = useState<string | null>(null);

  const [seeding, setSeeding] = useState(false);
  const [seedNotice, setSeedNotice] = useState<{
    type: 'success' | 'info' | 'error';
    text: string;
  } | null>(null);

  // Subscribe to Firebase Authentication state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) {
        setCustomers([]);
        setDbError(null);
        setSeedNotice(null);
        setActivePage('dashboard');
      }
    });
    return unsubscribe;
  }, []);

  // Subscribe to live Cloud Firestore customers collection for authenticated user
  const uid = user?.uid ?? null;

  useEffect(() => {
    if (!authReady || !uid) return;

    setLoadingCustomers(true);
    setDbError(null);

    const unsubscribe = subscribeToCustomers(
      uid,
      (records) => {
        setCustomers(records);
        setLoadingCustomers(false);
      },
      (error) => {
        let readable = error.message;
        try {
          const parsed = JSON.parse(error.message) as { error?: string };
          if (parsed.error) readable = parsed.error;
        } catch {
          // Keep message
        }
        setDbError(readable);
        setLoadingCustomers(false);
      }
    );

    return unsubscribe;
  }, [authReady, uid]);

  // Seed the 5 fictional Indian demo records into Cloud Firestore exactly once per user
  useEffect(() => {
    if (!authReady || !uid) return;

    let cancelled = false;
    void (async () => {
      try {
        const result = await ensureInitialSampleDataOnce(uid);
        if (!cancelled && !result.alreadySeeded && result.inserted > 0) {
          setSeedNotice({
            type: 'success',
            text: `Added ${result.inserted} sample Indian customer records to Firebase Cloud Firestore for demonstration.`,
          });
        }
      } catch (err) {
        if (!cancelled) {
          console.error('Initial sample seed check failed:', err);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [authReady, uid]);

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (err) {
      console.error('Logout error:', err);
    }
  };

  const handleLoadSampleData = async () => {
    if (!uid) return;
    setSeeding(true);
    setSeedNotice(null);
    try {
      const result = await loadSampleIndianCustomers(uid);
      if (result.inserted === 0) {
        setSeedNotice({
          type: 'info',
          text: 'All 5 fictional Indian sample customer records are already stored in Cloud Firestore (no duplicates created).',
        });
      } else {
        setSeedNotice({
          type: 'success',
          text: `Inserted ${result.inserted} sample Indian customer record${result.inserted > 1 ? 's' : ''} into Cloud Firestore${result.skipped > 0 ? ` (${result.skipped} already existed)` : ''}.`,
        });
      }
    } catch (err) {
      let msg = 'Could not load sample data into Firestore.';
      if (err instanceof Error) {
        try {
          const parsed = JSON.parse(err.message) as { error?: string };
          msg = parsed.error || err.message;
        } catch {
          msg = err.message;
        }
      }
      setSeedNotice({ type: 'error', text: msg });
    } finally {
      setSeeding(false);
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F5F7FA] flex items-center justify-center">
        <div className="flex items-center gap-3 text-sm font-medium text-[#142B4A]">
          <Loader2 className="w-5 h-5 animate-spin text-[#3478F6]" />
          Loading EstateConnect...
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthPage />;
  }

  const displayName =
    user.displayName?.trim() || (user.email ? user.email.split('@')[0] : 'Staff Member');
  const email = user.email ?? 'Authenticated User';

  return (
    <div className="min-h-screen bg-[#F5F7FA] flex flex-col">
      <Navbar activePage={activePage} onNavigate={setActivePage} onLogout={() => void handleLogout()} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        {dbError && (
          <div
            role="alert"
            className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 flex items-start gap-3 text-sm text-red-800"
          >
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Cloud Firestore Connection Error</p>
              <p className="text-xs mt-0.5">{dbError}</p>
            </div>
          </div>
        )}

        {activePage === 'dashboard' && (
          <DashboardView
            userDisplayName={displayName}
            userEmail={email}
            customers={customers}
            loading={loadingCustomers}
            seeding={seeding}
            seedNotice={seedNotice}
            canWrite={true}
            onNavigate={setActivePage}
            onLoadSampleData={handleLoadSampleData}
            onLogout={() => void handleLogout()}
          />
        )}

        {activePage === 'register' && (
          <RegisterCustomerView
            ownerId={user.uid}
            existingCustomers={customers}
            canWrite={true}
            onNavigate={setActivePage}
          />
        )}

        {activePage === 'records' && (
          <CustomerRecordsView
            customers={customers}
            loading={loadingCustomers}
            seeding={seeding}
            seedNotice={seedNotice}
            canWrite={true}
            onNavigate={setActivePage}
            onLoadSampleData={handleLoadSampleData}
            onDismissSeedNotice={() => setSeedNotice(null)}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>EstateConnect · Real Estate Customer Registration System</span>
          <span>Firebase Authentication &amp; Cloud Firestore</span>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <EstateConnectApp />
    </ErrorBoundary>
  );
}
