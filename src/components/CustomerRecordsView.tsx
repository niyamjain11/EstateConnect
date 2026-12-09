import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Database,
  Loader2,
  Pencil,
  Search,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import {
  countPresentSampleRecords,
  deleteCustomer,
  SAMPLE_INDIAN_CUSTOMERS,
  updateCustomer,
} from '../services/customerService';
import {
  formatDisplayDate,
  validateCustomerForm,
  type CustomerFormValues,
  type CustomerRecord,
  type CustomerValidationErrors,
} from '../types/customer';
import type { ActivePage } from './Navbar';

interface CustomerRecordsViewProps {
  customers: CustomerRecord[];
  loading: boolean;
  seeding: boolean;
  seedNotice: { type: 'success' | 'info' | 'error'; text: string } | null;
  canWrite: boolean;
  onNavigate: (page: ActivePage) => void;
  onLoadSampleData: () => Promise<void>;
  onDismissSeedNotice: () => void;
}

export const CustomerRecordsView: React.FC<CustomerRecordsViewProps> = ({
  customers,
  loading,
  seeding,
  seedNotice,
  canWrite,
  onNavigate,
  onLoadSampleData,
  onDismissSeedNotice,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [editingCustomer, setEditingCustomer] = useState<CustomerRecord | null>(null);
  const [editValues, setEditValues] = useState<CustomerFormValues>({
    fullName: '',
    phoneNumber: '',
    dob: '',
    email: '',
    address: '',
  });
  const [editErrors, setEditErrors] = useState<CustomerValidationErrors>({});
  const [savingEdit, setSavingEdit] = useState(false);

  const [deletingCustomer, setDeletingCustomer] = useState<CustomerRecord | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const presentSampleCount = countPresentSampleRecords(customers);
  const totalSampleCount = SAMPLE_INDIAN_CUSTOMERS.length;

  const filteredCustomers = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.customerId.toLowerCase().includes(q) ||
        c.fullName.toLowerCase().includes(q) ||
        c.phoneNumber.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.address.toLowerCase().includes(q)
    );
  }, [customers, searchTerm]);

  const openEditModal = (customer: CustomerRecord) => {
    setFeedback(null);
    setEditErrors({});
    setEditingCustomer(customer);
    setEditValues({
      fullName: customer.fullName,
      phoneNumber: customer.phoneNumber,
      dob: customer.dob,
      email: customer.email,
      address: customer.address,
    });
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCustomer) return;

    const validationErrors = validateCustomerForm(editValues);
    if (Object.keys(validationErrors).length > 0) {
      setEditErrors(validationErrors);
      return;
    }

    setSavingEdit(true);
    try {
      await updateCustomer(editingCustomer.docId, editValues);
      setFeedback({
        type: 'success',
        text: `Updated customer ${editingCustomer.customerId} (${editValues.fullName.trim()}) in Cloud Firestore.`,
      });
      setEditingCustomer(null);
    } catch (err) {
      let msg = 'Failed to update customer record.';
      if (err instanceof Error) {
        try {
          const parsed = JSON.parse(err.message) as { error?: string };
          msg = parsed.error || err.message;
        } catch {
          msg = err.message;
        }
      }
      setFeedback({ type: 'error', text: msg });
    } finally {
      setSavingEdit(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingCustomer) return;
    setConfirmingDelete(true);
    try {
      const targetId = deletingCustomer.customerId;
      const targetName = deletingCustomer.fullName;
      await deleteCustomer(deletingCustomer.docId);
      setFeedback({
        type: 'success',
        text: `Deleted customer ${targetId} (${targetName}) from Cloud Firestore.`,
      });
      setDeletingCustomer(null);
    } catch (err) {
      let msg = 'Failed to delete customer record.';
      if (err instanceof Error) {
        try {
          const parsed = JSON.parse(err.message) as { error?: string };
          msg = parsed.error || err.message;
        } catch {
          msg = err.message;
        }
      }
      setFeedback({ type: 'error', text: msg });
      setDeletingCustomer(null);
    } finally {
      setConfirmingDelete(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-[#3478F6]">
            Read · Update · Delete Operations
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-[#142B4A]">
            Customer Records
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Showing{' '}
            <span className="font-mono font-semibold text-[#142B4A] tabular-nums">
              {filteredCustomers.length}
            </span>{' '}
            of{' '}
            <span className="font-mono font-semibold text-[#142B4A] tabular-nums">
              {customers.length}
            </span>{' '}
            registered customers from Firebase Firestore ·{' '}
            <span className="font-mono font-semibold text-[#142B4A] tabular-nums">
              {presentSampleCount}/{totalSampleCount}
            </span>{' '}
            sample Indian records stored
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={seeding || !canWrite}
            onClick={() => void onLoadSampleData()}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#142B4A] bg-white hover:bg-slate-50 border border-slate-300 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            {seeding ? (
              <Loader2 className="w-4 h-4 animate-spin text-[#3478F6]" />
            ) : (
              <Database className="w-4 h-4 text-[#3478F6]" />
            )}
            {seeding ? 'Inserting Sample Data...' : 'Insert Sample Data (No Duplicates)'}
          </button>

          <button
            type="button"
            onClick={() => onNavigate('register')}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#3478F6] hover:bg-[#2563EB] rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <UserPlus className="w-4 h-4" />
            Add New Customer
          </button>
        </div>
      </div>

      {seedNotice && (
        <div
          role={seedNotice.type === 'error' ? 'alert' : 'status'}
          className={`px-4 py-3 rounded-lg border flex items-center justify-between gap-4 text-sm font-medium ${
            seedNotice.type === 'error'
              ? 'bg-red-50 border-red-200 text-red-800'
              : seedNotice.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-blue-50 border-blue-200 text-[#142B4A]'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {seedNotice.type === 'error' ? (
              <AlertCircle className="w-4 h-4 shrink-0" />
            ) : (
              <Database className="w-4 h-4 shrink-0 text-[#3478F6]" />
            )}
            <span>{seedNotice.text}</span>
          </div>
          <button
            type="button"
            onClick={onDismissSeedNotice}
            aria-label="Dismiss sample data message"
            className="p-1 rounded hover:bg-black/5"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`px-4 py-3 rounded-lg border flex items-center justify-between gap-4 text-sm font-medium ${
            feedback.type === 'error'
              ? 'bg-red-50 border-red-200 text-red-800'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {feedback.type === 'error' ? (
              <AlertCircle className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Dismiss message"
            className="p-1 rounded hover:bg-black/5"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Search Toolbar + Table Card */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-4 sm:px-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by ID, name, phone, email, or address..."
              aria-label="Search customer records"
              className="w-full pl-10 pr-4 py-2 text-sm text-[#142B4A] bg-[#F5F7FA] border border-slate-300 rounded-lg focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#3478F6]/30 focus:border-[#3478F6] transition-colors"
            />
          </div>
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm('')}
              className="text-xs font-medium text-[#3478F6] hover:text-[#2563EB] self-start sm:self-auto"
            >
              Clear search
            </button>
          )}
        </div>

        {loading ? (
          <div className="p-6 space-y-3" aria-busy="true">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-11 bg-slate-100 rounded-md animate-pulse" />
            ))}
          </div>
        ) : filteredCustomers.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="text-base font-semibold text-[#142B4A]">
              {customers.length === 0
                ? 'No customers registered in Firestore yet'
                : 'No matching customer records found'}
            </p>
            <p className="mt-1.5 text-sm text-slate-600 max-w-md mx-auto">
              {customers.length === 0
                ? 'Add a new customer using the registration form or load the 5 fictional Indian sample records.'
                : 'Try adjusting your search query to view matching entries.'}
            </p>
            {customers.length === 0 && (
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('register')}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#3478F6] hover:bg-[#2563EB] rounded-lg transition-colors whitespace-nowrap"
                >
                  <UserPlus className="w-4 h-4" />
                  Register First Customer
                </button>
                <button
                  type="button"
                  disabled={seeding || !canWrite}
                  onClick={() => void onLoadSampleData()}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#142B4A] bg-white hover:bg-slate-50 border border-slate-300 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
                >
                  <Database className="w-4 h-4 text-[#3478F6]" />
                  Load Sample Data (5 Records)
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F5F7FA] border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-3.5 px-5 whitespace-nowrap">Customer ID</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Full Name</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Phone Number</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Date of Birth</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Email Address</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Residential Address</th>
                  <th className="py-3.5 px-5 text-right whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filteredCustomers.map((customer) => (
                  <tr key={customer.docId} className="hover:bg-[#F5F7FA]/80 transition-colors">
                    <td className="py-3.5 px-5 font-mono text-xs font-semibold text-[#142B4A] tabular-nums whitespace-nowrap align-top">
                      {customer.customerId}
                    </td>
                    <td className="py-3.5 px-4 font-medium text-[#142B4A] whitespace-nowrap align-top">
                      {customer.fullName}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap align-top">
                      {customer.phoneNumber}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap align-top">
                      {formatDisplayDate(customer.dob)}
                    </td>
                    <td className="py-3.5 px-4 text-slate-700 whitespace-nowrap align-top">
                      {customer.email}
                    </td>
                    <td className="py-3.5 px-4 text-slate-700 min-w-[220px] max-w-xs leading-snug align-top">
                      {customer.address}
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap align-top">
                      <div className="inline-flex items-center justify-end gap-2">
                        <button
                          type="button"
                          disabled={!canWrite}
                          onClick={() => openEditModal(customer)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#142B4A] bg-white hover:bg-slate-100 border border-slate-300 disabled:opacity-50 rounded-md transition-colors whitespace-nowrap"
                        >
                          <Pencil className="w-3.5 h-3.5 text-[#3478F6]" />
                          Edit
                        </button>
                        <button
                          type="button"
                          disabled={!canWrite}
                          onClick={() => {
                            setFeedback(null);
                            setDeletingCustomer(customer);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-700 bg-white hover:bg-red-50 border border-red-200 disabled:opacity-50 rounded-md transition-colors whitespace-nowrap"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Edit Customer Modal */}
      {editingCustomer && (
        <div
          className="fixed inset-0 z-50 bg-[#142B4A]/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-modal-title"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-xl w-full p-6 sm:p-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4 pb-4 mb-5 border-b border-slate-200">
              <div>
                <h2 id="edit-modal-title" className="font-display text-xl font-bold text-[#142B4A]">
                  Edit Customer Details
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Customer ID:{' '}
                  <span className="font-mono font-semibold text-[#142B4A]">
                    {editingCustomer.customerId}
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingCustomer(null)}
                aria-label="Close edit dialog"
                className="p-1.5 text-slate-500 hover:text-[#142B4A] rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4" noValidate>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="edit-fullName"
                    className="block text-sm font-medium text-[#142B4A] mb-1"
                  >
                    Full Name
                  </label>
                  <input
                    id="edit-fullName"
                    type="text"
                    maxLength={100}
                    value={editValues.fullName}
                    onChange={(e) => {
                      setEditValues((prev) => ({ ...prev, fullName: e.target.value }));
                      setEditErrors((prev) => ({ ...prev, fullName: undefined }));
                    }}
                    className="w-full px-3 py-2 text-sm text-[#142B4A] border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#3478F6]/30 focus:border-[#3478F6]"
                  />
                  {editErrors.fullName && (
                    <p className="mt-1 text-xs text-red-600">{editErrors.fullName}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="edit-phoneNumber"
                    className="block text-sm font-medium text-[#142B4A] mb-1"
                  >
                    Phone Number
                  </label>
                  <input
                    id="edit-phoneNumber"
                    type="tel"
                    maxLength={20}
                    value={editValues.phoneNumber}
                    onChange={(e) => {
                      setEditValues((prev) => ({ ...prev, phoneNumber: e.target.value }));
                      setEditErrors((prev) => ({ ...prev, phoneNumber: undefined }));
                    }}
                    className="w-full px-3 py-2 text-sm font-mono text-[#142B4A] border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#3478F6]/30 focus:border-[#3478F6]"
                  />
                  {editErrors.phoneNumber && (
                    <p className="mt-1 text-xs text-red-600">{editErrors.phoneNumber}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="edit-dob"
                    className="block text-sm font-medium text-[#142B4A] mb-1"
                  >
                    Date of Birth
                  </label>
                  <input
                    id="edit-dob"
                    type="date"
                    max={new Date().toISOString().split('T')[0]}
                    value={editValues.dob}
                    onChange={(e) => {
                      setEditValues((prev) => ({ ...prev, dob: e.target.value }));
                      setEditErrors((prev) => ({ ...prev, dob: undefined }));
                    }}
                    className="w-full px-3 py-2 text-sm font-mono text-[#142B4A] border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#3478F6]/30 focus:border-[#3478F6]"
                  />
                  {editErrors.dob && <p className="mt-1 text-xs text-red-600">{editErrors.dob}</p>}
                </div>

                <div>
                  <label
                    htmlFor="edit-email"
                    className="block text-sm font-medium text-[#142B4A] mb-1"
                  >
                    Email Address
                  </label>
                  <input
                    id="edit-email"
                    type="email"
                    maxLength={120}
                    value={editValues.email}
                    onChange={(e) => {
                      setEditValues((prev) => ({ ...prev, email: e.target.value }));
                      setEditErrors((prev) => ({ ...prev, email: undefined }));
                    }}
                    className="w-full px-3 py-2 text-sm text-[#142B4A] border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#3478F6]/30 focus:border-[#3478F6]"
                  />
                  {editErrors.email && (
                    <p className="mt-1 text-xs text-red-600">{editErrors.email}</p>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="edit-address"
                  className="block text-sm font-medium text-[#142B4A] mb-1"
                >
                  Residential Address
                </label>
                <textarea
                  id="edit-address"
                  rows={3}
                  maxLength={300}
                  value={editValues.address}
                  onChange={(e) => {
                    setEditValues((prev) => ({ ...prev, address: e.target.value }));
                    setEditErrors((prev) => ({ ...prev, address: undefined }));
                  }}
                  className="w-full px-3 py-2 text-sm text-[#142B4A] border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#3478F6]/30 focus:border-[#3478F6]"
                />
                {editErrors.address && (
                  <p className="mt-1 text-xs text-red-600">{editErrors.address}</p>
                )}
              </div>

              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
                <button
                  type="button"
                  disabled={savingEdit}
                  onClick={() => setEditingCustomer(null)}
                  className="px-4 py-2 text-sm font-medium text-[#142B4A] bg-white hover:bg-slate-50 border border-slate-300 rounded-lg transition-colors whitespace-nowrap"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#3478F6] hover:bg-[#2563EB] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
                >
                  {savingEdit && <Loader2 className="w-4 h-4 animate-spin" />}
                  {savingEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingCustomer && (
        <div
          className="fixed inset-0 z-50 bg-[#142B4A]/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-modal-title"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6">
            <h2 id="delete-modal-title" className="font-display text-lg font-bold text-[#142B4A]">
              Delete Customer Record
            </h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Are you sure you want to permanently remove{' '}
              <span className="font-semibold text-[#142B4A]">{deletingCustomer.fullName}</span> (
              <span className="font-mono text-xs font-semibold text-[#142B4A]">
                {deletingCustomer.customerId}
              </span>
              ) from Firebase Cloud Firestore? This action cannot be undone.
            </p>
            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={confirmingDelete}
                onClick={() => setDeletingCustomer(null)}
                className="px-4 py-2 text-sm font-medium text-[#142B4A] bg-white hover:bg-slate-50 border border-slate-300 rounded-lg transition-colors whitespace-nowrap"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={confirmingDelete}
                onClick={() => void handleConfirmDelete()}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
              >
                {confirmingDelete && <Loader2 className="w-4 h-4 animate-spin" />}
                {confirmingDelete ? 'Deleting...' : 'Delete Record'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
