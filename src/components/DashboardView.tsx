import React from 'react';
import {
  ArrowRight,
  Database,
  Loader2,
  LogOut,
  Table2,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  countPresentSampleRecords,
  SAMPLE_INDIAN_CUSTOMERS,
} from '../services/customerService';
import { formatDisplayDate, type CustomerRecord } from '../types/customer';
import type { ActivePage } from './Navbar';

interface DashboardViewProps {
  userDisplayName: string;
  userEmail: string;
  customers: CustomerRecord[];
  loading: boolean;
  seeding: boolean;
  seedNotice: { type: 'success' | 'info' | 'error'; text: string } | null;
  canWrite: boolean;
  onNavigate: (page: ActivePage) => void;
  onLoadSampleData: () => Promise<void>;
  onLogout: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  userDisplayName,
  userEmail,
  customers,
  loading,
  seeding,
  seedNotice,
  canWrite,
  onNavigate,
  onLoadSampleData,
  onLogout,
}) => {
  const recentCustomers = customers.slice(0, 5);
  const latestCustomer = customers[0] ?? null;
  const presentSampleCount = countPresentSampleRecords(customers);
  const totalSampleCount = SAMPLE_INDIAN_CUSTOMERS.length;

  return (
    <div className="space-y-8">
      {/* Welcome Header & Primary Actions */}
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
        <div>
          <p className="text-sm font-medium text-[#3478F6]">
            Real Estate Customer Registration System
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-[#142B4A]">
            Welcome, {userDisplayName}
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Signed in as <span className="font-medium text-[#142B4A]">{userEmail}</span> · Connected
            to Cloud Firestore <code className="font-mono text-xs text-slate-700">customers</code>{' '}
            collection
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('register')}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#3478F6] hover:bg-[#2563EB] rounded-lg transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3478F6] focus-visible:ring-offset-2"
          >
            <UserPlus className="w-4 h-4" />
            Add New Customer
          </button>

          <button
            type="button"
            onClick={() => onNavigate('records')}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#142B4A] hover:bg-[#0F213A] rounded-lg transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3478F6] focus-visible:ring-offset-2"
          >
            <Table2 className="w-4 h-4" />
            View All Customers
          </button>

          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#142B4A] bg-white hover:bg-slate-50 border border-slate-300 rounded-lg transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3478F6]"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>
      </div>

      {/* Summary Metrics Strip (Single Flat Container with Hairline Dividers) */}
      <section
        aria-label="Registry summary"
        className="bg-white border border-slate-200 rounded-xl grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-200"
      >
        <div className="p-6">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-600">Total Registered Customers</span>
            <Users className="w-4 h-4 text-[#3478F6]" aria-hidden="true" />
          </div>
          <p className="mt-3 font-mono text-4xl font-semibold text-[#142B4A] tabular-nums">
            {loading ? '—' : customers.length}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            Live count retrieved from Firebase Cloud Firestore
          </p>
        </div>

        <div className="p-6">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-600">Latest Customer ID</span>
            <Database className="w-4 h-4 text-[#3478F6]" aria-hidden="true" />
          </div>
          <p className="mt-3 font-mono text-2xl font-semibold text-[#142B4A] tabular-nums">
            {loading ? '—' : latestCustomer ? latestCustomer.customerId : 'No records'}
          </p>
          <p className="mt-2 text-xs text-slate-500 truncate">
            {latestCustomer
              ? `${latestCustomer.fullName} · ${latestCustomer.email}`
              : 'Register a customer or insert sample data'}
          </p>
        </div>

        <div className="p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-slate-600">Demo Dataset (Indian)</span>
              <span className="font-mono text-xs font-semibold text-[#142B4A] tabular-nums">
                {loading ? '—' : `${presentSampleCount}/${totalSampleCount} in Firestore`}
              </span>
            </div>
            <p className="mt-2 text-xs text-slate-500 leading-relaxed">
              Insert 5 fictional Indian customer records into Firestore without creating duplicates.
            </p>
          </div>
          <div className="mt-4">
            <button
              type="button"
              disabled={seeding || !canWrite}
              onClick={() => void onLoadSampleData()}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-[#142B4A] bg-[#F5F7FA] hover:bg-slate-200/70 disabled:opacity-50 border border-slate-300 rounded-lg transition-colors whitespace-nowrap"
            >
              {seeding ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#3478F6]" />
              ) : (
                <Database className="w-3.5 h-3.5 text-[#3478F6]" />
              )}
              {seeding ? 'Syncing Sample Data...' : 'Insert Sample Data (No Duplicates)'}
            </button>
          </div>
        </div>
      </section>

      {seedNotice && (
        <div
          role="status"
          className={`px-4 py-3 rounded-lg border text-sm font-medium ${
            seedNotice.type === 'error'
              ? 'bg-red-50 border-red-200 text-red-800'
              : seedNotice.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-blue-50 border-blue-200 text-[#142B4A]'
          }`}
        >
          {seedNotice.text}
        </div>
      )}

      {/* Recent Customer Registrations */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#142B4A]">
              Recent Customer Registrations
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Showing the latest 5 entries stored in Cloud Firestore
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('records')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#3478F6] hover:text-[#2563EB] transition-colors whitespace-nowrap self-start sm:self-auto"
          >
            View All Customers
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {loading ? (
          <div className="p-6 space-y-3" aria-busy="true">
            {[1, 2, 3, 4].map((row) => (
              <div key={row} className="h-10 bg-slate-100 rounded-md animate-pulse" />
            ))}
          </div>
        ) : recentCustomers.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-base font-semibold text-[#142B4A]">No customer records yet</p>
            <p className="mt-1.5 text-sm text-slate-600 max-w-md mx-auto">
              Register your first customer or load the 5 sample Indian customer records directly
              into Cloud Firestore.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('register')}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#3478F6] hover:bg-[#2563EB] rounded-lg transition-colors whitespace-nowrap"
              >
                <UserPlus className="w-4 h-4" />
                Add New Customer
              </button>
              <button
                type="button"
                disabled={seeding || !canWrite}
                onClick={() => void onLoadSampleData()}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#142B4A] bg-white hover:bg-slate-50 border border-slate-300 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
              >
                {seeding ? (
                  <Loader2 className="w-4 h-4 animate-spin text-[#3478F6]" />
                ) : (
                  <Database className="w-4 h-4 text-[#3478F6]" />
                )}
                Load Sample Data
              </button>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F5F7FA] border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-6 whitespace-nowrap">Customer ID</th>
                  <th className="py-3 px-4 whitespace-nowrap">Full Name</th>
                  <th className="py-3 px-4 whitespace-nowrap">Phone Number</th>
                  <th className="py-3 px-4 whitespace-nowrap">Date of Birth</th>
                  <th className="py-3 px-4 whitespace-nowrap">Email Address</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {recentCustomers.map((customer) => (
                  <tr key={customer.docId} className="hover:bg-[#F5F7FA]/70 transition-colors">
                    <td className="py-3.5 px-6 font-mono text-xs font-semibold text-[#142B4A] tabular-nums whitespace-nowrap">
                      {customer.customerId}
                    </td>
                    <td className="py-3.5 px-4 font-medium text-[#142B4A] whitespace-nowrap">
                      {customer.fullName}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                      {customer.phoneNumber}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                      {formatDisplayDate(customer.dob)}
                    </td>
                    <td className="py-3.5 px-4 text-slate-700 whitespace-nowrap">
                      {customer.email}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
