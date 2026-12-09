import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  RotateCcw,
  UserPlus,
} from 'lucide-react';
import { createCustomer } from '../services/customerService';
import {
  generateNextCustomerId,
  validateCustomerForm,
  type CustomerFormValues,
  type CustomerRecord,
  type CustomerValidationErrors,
} from '../types/customer';
import type { ActivePage } from './Navbar';

interface RegisterCustomerViewProps {
  ownerId: string;
  existingCustomers: CustomerRecord[];
  canWrite: boolean;
  onNavigate: (page: ActivePage) => void;
}

const INITIAL_FORM: CustomerFormValues = {
  fullName: '',
  phoneNumber: '',
  dob: '',
  email: '',
  address: '',
};

export const RegisterCustomerView: React.FC<RegisterCustomerViewProps> = ({
  ownerId,
  existingCustomers,
  canWrite,
  onNavigate,
}) => {
  const [values, setValues] = useState<CustomerFormValues>(INITIAL_FORM);
  const [errors, setErrors] = useState<CustomerValidationErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [savedRecord, setSavedRecord] = useState<{ customerId: string; fullName: string } | null>(
    null
  );

  const nextCustomerId = generateNextCustomerId(existingCustomers);

  const handleFieldChange = (field: keyof CustomerFormValues, value: string) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    if (savedRecord) {
      setSavedRecord(null);
    }
  };

  const handleClear = () => {
    setValues(INITIAL_FORM);
    setErrors({});
    setSubmitError(null);
    setSavedRecord(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setSavedRecord(null);

    if (!canWrite) {
      setSubmitError('Please verify your email address before saving records to Firestore.');
      return;
    }

    const validationErrors = validateCustomerForm(values);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setSubmitting(true);
    try {
      const assignedId = nextCustomerId;
      await createCustomer(ownerId, assignedId, values);
      setSavedRecord({ customerId: assignedId, fullName: values.fullName.trim() });
      setValues(INITIAL_FORM);
      setErrors({});
    } catch (err) {
      let msg = 'Failed to save customer record to Firestore.';
      if (err instanceof Error) {
        try {
          const parsed = JSON.parse(err.message) as { error?: string };
          msg = parsed.error || err.message;
        } catch {
          msg = err.message;
        }
      }
      setSubmitError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <p className="text-sm font-medium text-[#3478F6]">Create Operation · Cloud Firestore</p>
        <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-[#142B4A]">
          Customer Registration Form
        </h1>
        <p className="mt-1.5 text-sm text-slate-600">
          Complete all five required fields to register a new customer in the{' '}
          <code className="font-mono text-xs text-slate-800">customers</code> database collection.
        </p>
      </div>

      {savedRecord && (
        <div
          role="status"
          className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
        >
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-emerald-900">
                Customer registered successfully in Firebase Firestore
              </p>
              <p className="text-xs text-emerald-800 mt-0.5">
                Record <span className="font-mono font-semibold">{savedRecord.customerId}</span> for{' '}
                {savedRecord.fullName} has been saved.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('records')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-emerald-900 bg-white hover:bg-emerald-100/60 border border-emerald-300 rounded-lg transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            View Customer Records
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {submitError && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-red-50 border border-red-200 flex items-start gap-3 text-sm text-red-800"
        >
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <p>{submitError}</p>
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
        <div className="pb-5 mb-6 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-semibold text-[#142B4A]">
              Customer Information
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">All fields are validated before saving.</p>
          </div>
          <div className="text-xs text-slate-600">
            Assigned ID:{' '}
            <span className="font-mono font-semibold text-[#142B4A] tabular-nums">
              {nextCustomerId}
            </span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {/* 1. Full Name */}
            <div>
              <label
                htmlFor="reg-fullName"
                className="block text-sm font-medium text-[#142B4A] mb-1.5"
              >
                Full Name <span className="text-red-600">*</span>
              </label>
              <input
                id="reg-fullName"
                type="text"
                maxLength={100}
                value={values.fullName}
                onChange={(e) => handleFieldChange('fullName', e.target.value)}
                placeholder="e.g., Siddharth Kulkarni"
                aria-invalid={Boolean(errors.fullName)}
                className={`w-full px-3.5 py-2.5 text-sm text-[#142B4A] bg-white border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#3478F6]/30 transition-colors ${
                  errors.fullName
                    ? 'border-red-400 focus:border-red-500'
                    : 'border-slate-300 focus:border-[#3478F6]'
                }`}
              />
              {errors.fullName && (
                <p className="mt-1.5 text-xs text-red-600">{errors.fullName}</p>
              )}
            </div>

            {/* 2. Phone Number */}
            <div>
              <label
                htmlFor="reg-phoneNumber"
                className="block text-sm font-medium text-[#142B4A] mb-1.5"
              >
                Phone Number <span className="text-red-600">*</span>
              </label>
              <input
                id="reg-phoneNumber"
                type="tel"
                maxLength={20}
                value={values.phoneNumber}
                onChange={(e) => handleFieldChange('phoneNumber', e.target.value)}
                placeholder="e.g., +91 98765 43210"
                aria-invalid={Boolean(errors.phoneNumber)}
                className={`w-full px-3.5 py-2.5 text-sm font-mono text-[#142B4A] bg-white border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#3478F6]/30 transition-colors ${
                  errors.phoneNumber
                    ? 'border-red-400 focus:border-red-500'
                    : 'border-slate-300 focus:border-[#3478F6]'
                }`}
              />
              {errors.phoneNumber && (
                <p className="mt-1.5 text-xs text-red-600">{errors.phoneNumber}</p>
              )}
            </div>

            {/* 3. Date of Birth */}
            <div>
              <label htmlFor="reg-dob" className="block text-sm font-medium text-[#142B4A] mb-1.5">
                Date of Birth <span className="text-red-600">*</span>
              </label>
              <input
                id="reg-dob"
                type="date"
                max={new Date().toISOString().split('T')[0]}
                value={values.dob}
                onChange={(e) => handleFieldChange('dob', e.target.value)}
                aria-invalid={Boolean(errors.dob)}
                className={`w-full px-3.5 py-2.5 text-sm font-mono text-[#142B4A] bg-white border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#3478F6]/30 transition-colors ${
                  errors.dob
                    ? 'border-red-400 focus:border-red-500'
                    : 'border-slate-300 focus:border-[#3478F6]'
                }`}
              />
              {errors.dob && <p className="mt-1.5 text-xs text-red-600">{errors.dob}</p>}
            </div>

            {/* 4. Email Address */}
            <div>
              <label
                htmlFor="reg-email"
                className="block text-sm font-medium text-[#142B4A] mb-1.5"
              >
                Email Address <span className="text-red-600">*</span>
              </label>
              <input
                id="reg-email"
                type="email"
                maxLength={120}
                value={values.email}
                onChange={(e) => handleFieldChange('email', e.target.value)}
                placeholder="e.g., siddharth.k@example.in"
                aria-invalid={Boolean(errors.email)}
                className={`w-full px-3.5 py-2.5 text-sm text-[#142B4A] bg-white border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#3478F6]/30 transition-colors ${
                  errors.email
                    ? 'border-red-400 focus:border-red-500'
                    : 'border-slate-300 focus:border-[#3478F6]'
                }`}
              />
              {errors.email && <p className="mt-1.5 text-xs text-red-600">{errors.email}</p>}
            </div>
          </div>

          {/* 5. Residential Address */}
          <div>
            <label
              htmlFor="reg-address"
              className="block text-sm font-medium text-[#142B4A] mb-1.5"
            >
              Residential Address <span className="text-red-600">*</span>
            </label>
            <textarea
              id="reg-address"
              rows={3}
              maxLength={300}
              value={values.address}
              onChange={(e) => handleFieldChange('address', e.target.value)}
              placeholder="Flat/House No., Street, Locality, City, State, PIN Code"
              aria-invalid={Boolean(errors.address)}
              className={`w-full px-3.5 py-2.5 text-sm text-[#142B4A] bg-white border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#3478F6]/30 transition-colors resize-y ${
                errors.address
                  ? 'border-red-400 focus:border-red-500'
                  : 'border-slate-300 focus:border-[#3478F6]'
              }`}
            />
            <div className="mt-1 flex items-center justify-between gap-2">
              {errors.address ? (
                <p className="text-xs text-red-600">{errors.address}</p>
              ) : (
                <span className="text-xs text-slate-500">Include city and postal code</span>
              )}
              <span className="text-xs font-mono text-slate-400 tabular-nums">
                {values.address.length}/300
              </span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-end gap-3">
            <button
              type="button"
              onClick={handleClear}
              disabled={submitting}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#142B4A] bg-white hover:bg-slate-50 border border-slate-300 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              Clear Form
            </button>

            <button
              type="submit"
              disabled={submitting || !canWrite}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#3478F6] hover:bg-[#2563EB] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3478F6] focus-visible:ring-offset-2"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <UserPlus className="w-4 h-4" />
              )}
              {submitting ? 'Saving to Firestore...' : 'Submit Customer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
