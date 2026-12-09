import React, { useState } from 'react';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
} from 'firebase/auth';
import { AlertCircle, Eye, EyeOff, Loader2, LogIn, UserPlus } from 'lucide-react';
import { auth, firebaseProjectId, googleProvider } from '../firebase';
import { BrandMark } from './BrandMark';

type AuthMode = 'login' | 'signup';

function mapFirebaseAuthError(error: unknown): { message: string; showConsoleHint: boolean } {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: string }).code)
      : '';

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return {
        message: 'Invalid email or password. Please check your credentials and try again.',
        showConsoleHint: false,
      };
    case 'auth/email-already-in-use':
      return {
        message: 'An account with this email already exists. Switch to Login to sign in.',
        showConsoleHint: false,
      };
    case 'auth/weak-password':
      return {
        message: 'Password is too weak. Please enter at least 6 characters.',
        showConsoleHint: false,
      };
    case 'auth/invalid-email':
      return {
        message: 'Please enter a valid email address.',
        showConsoleHint: false,
      };
    case 'auth/operation-not-allowed':
      return {
        message:
          'Email/Password sign-in is not yet enabled in your Firebase project. Enable it in Firebase Console or use "Continue with Google" below.',
        showConsoleHint: true,
      };
    case 'auth/popup-closed-by-user':
      return {
        message: 'Google sign-in popup was closed before completion. Please try again.',
        showConsoleHint: false,
      };
    case 'auth/too-many-requests':
      return {
        message: 'Too many failed attempts. Please wait a moment before trying again.',
        showConsoleHint: false,
      };
    default:
      return {
        message:
          error instanceof Error
            ? error.message
            : 'Authentication failed. Please try again.',
        showConsoleHint: false,
      };
  }
}

export const AuthPage: React.FC = () => {
  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showConsoleHint, setShowConsoleHint] = useState(false);

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setErrorMessage(null);
    setShowConsoleHint(false);
    setConfirmPassword('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setShowConsoleHint(false);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }

    if (password.length < 6) {
      setErrorMessage('Password must be at least 6 characters long.');
      return;
    }

    if (mode === 'signup' && password !== confirmPassword) {
      setErrorMessage('Passwords do not match. Please re-enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        await signInWithEmailAndPassword(auth, trimmedEmail, password);
      } else {
        const credential = await createUserWithEmailAndPassword(auth, trimmedEmail, password);
        try {
          await sendEmailVerification(credential.user);
        } catch {
          // Non-blocking: user can resend verification email from inside the app
        }
      }
    } catch (err) {
      const mapped = mapFirebaseAuthError(err);
      setErrorMessage(mapped.message);
      setShowConsoleHint(mapped.showConsoleHint);
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMessage(null);
    setShowConsoleHint(false);
    setGoogleLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const mapped = mapFirebaseAuthError(err);
      setErrorMessage(mapped.message);
      setShowConsoleHint(mapped.showConsoleHint);
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F7FA] flex flex-col lg:flex-row">
      {/* Left Brand Panel */}
      <div className="lg:w-[46%] bg-[#142B4A] text-white px-8 py-12 lg:px-14 lg:py-16 flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-3">
            <BrandMark className="w-10 h-10 shrink-0" inverted />
            <span className="font-display text-2xl font-bold tracking-tight whitespace-nowrap">
              EstateConnect
            </span>
          </div>

          <div className="mt-12 lg:mt-20 max-w-md">
            <p className="text-sm font-medium text-[#93C5FD] mb-3">
              Real Estate Customer Registration System
            </p>
            <h1 className="font-display text-3xl lg:text-4xl font-bold leading-tight tracking-tight text-white">
              Centralized customer records backed by Cloud Firestore.
            </h1>
            <p className="mt-5 text-base text-slate-300 leading-relaxed">
              Register prospective property buyers, maintain verified contact details, and manage
              customer records with real-time CREATE, READ, UPDATE, and DELETE operations.
            </p>

            <div className="mt-10 pt-8 border-t border-white/15 grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <h2 className="text-sm font-semibold text-white">Cloud Firestore CRUD</h2>
                <p className="mt-1 text-sm text-slate-300 leading-relaxed">
                  Every registration, update, and deletion persists directly in the{' '}
                  <code className="font-mono text-xs text-[#93C5FD]">customers</code> collection.
                </p>
              </div>
              <div>
                <h2 className="text-sm font-semibold text-white">Firebase Authentication</h2>
                <p className="mt-1 text-sm text-slate-300 leading-relaxed">
                  Protected staff access with isolated customer records and validated database rules.
                </p>
              </div>
            </div>
          </div>
        </div>

        <p className="mt-12 text-xs text-slate-400">
          EstateConnect · Database Management System Project
        </p>
      </div>

      {/* Right Authentication Form Panel */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10 lg:p-16">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl p-8 sm:p-10">
          <div className="mb-6">
            <h2 className="font-display text-2xl font-bold text-[#142B4A]">
              {mode === 'login' ? 'Sign in to EstateConnect' : 'Create your account'}
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              {mode === 'login'
                ? 'Enter your credentials to access the customer registry.'
                : 'Register a new staff account to manage customer records.'}
            </p>
          </div>

          {/* Mode Switcher */}
          <div
            className="grid grid-cols-2 gap-1 p-1 bg-[#F5F7FA] border border-slate-200 rounded-lg mb-6"
            role="tablist"
            aria-label="Authentication mode"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              onClick={() => switchMode('login')}
              className={`py-2 px-3 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                mode === 'login'
                  ? 'bg-white text-[#142B4A] shadow-xs border border-slate-200/80'
                  : 'text-slate-600 hover:text-[#142B4A]'
              }`}
            >
              Login
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signup'}
              onClick={() => switchMode('signup')}
              className={`py-2 px-3 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                mode === 'signup'
                  ? 'bg-white text-[#142B4A] shadow-xs border border-slate-200/80'
                  : 'text-slate-600 hover:text-[#142B4A]'
              }`}
            >
              Create Account
            </button>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="mb-6 p-4 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium leading-snug">{errorMessage}</p>
                  {showConsoleHint && (
                    <ol className="mt-2.5 space-y-1 text-xs text-red-700 list-decimal list-inside">
                      <li>
                        Open Firebase Console for project{' '}
                        <code className="font-mono font-semibold">{firebaseProjectId}</code>
                      </li>
                      <li>Go to Build &rarr; Authentication &rarr; Sign-in method</li>
                      <li>Enable Email/Password and save, or sign in with Google below</li>
                    </ol>
                  )}
                </div>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label
                htmlFor="auth-email"
                className="block text-sm font-medium text-[#142B4A] mb-1.5"
              >
                Email Address
              </label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="staff@estateconnect.in"
                className="w-full px-3.5 py-2.5 text-sm text-[#142B4A] bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#3478F6]/30 focus:border-[#3478F6] transition-colors"
              />
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="block text-sm font-medium text-[#142B4A] mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full pl-3.5 pr-10 py-2.5 text-sm text-[#142B4A] bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#3478F6]/30 focus:border-[#3478F6] transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-[#142B4A] rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3478F6]"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {mode === 'signup' && (
              <div>
                <label
                  htmlFor="auth-confirm-password"
                  className="block text-sm font-medium text-[#142B4A] mb-1.5"
                >
                  Confirm Password
                </label>
                <input
                  id="auth-confirm-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your password"
                  className="w-full px-3.5 py-2.5 text-sm text-[#142B4A] bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#3478F6]/30 focus:border-[#3478F6] transition-colors"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || googleLoading}
              className="w-full mt-2 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#142B4A] hover:bg-[#0F213A] disabled:opacity-60 rounded-lg transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3478F6] focus-visible:ring-offset-2 whitespace-nowrap"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : mode === 'login' ? (
                <LogIn className="w-4 h-4" />
              ) : (
                <UserPlus className="w-4 h-4" />
              )}
              {submitting
                ? mode === 'login'
                  ? 'Signing in...'
                  : 'Creating account...'
                : mode === 'login'
                  ? 'Login'
                  : 'Create Account'}
            </button>
          </form>

          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center" aria-hidden="true">
              <div className="w-full border-t border-slate-200" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="px-3 bg-white text-slate-500">or continue with</span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={submitting || googleLoading}
            className="w-full inline-flex items-center justify-center gap-2.5 px-4 py-2.5 text-sm font-medium text-[#142B4A] bg-white hover:bg-[#F5F7FA] border border-slate-300 disabled:opacity-60 rounded-lg transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3478F6] whitespace-nowrap"
          >
            {googleLoading ? (
              <Loader2 className="w-4 h-4 animate-spin text-[#3478F6]" />
            ) : (
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                />
                <path
                  fill="#34A853"
                  d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z"
                />
                <path
                  fill="#EA4335"
                  d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                />
              </svg>
            )}
            {googleLoading ? 'Connecting...' : 'Continue with Google'}
          </button>

          <p className="mt-6 text-center text-xs text-slate-500">
            {mode === 'login' ? (
              <>
                Need a new account?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('signup')}
                  className="font-semibold text-[#3478F6] hover:text-[#2563EB] underline-offset-2 hover:underline"
                >
                  Create Account
                </button>
              </>
            ) : (
              <>
                Already registered?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="font-semibold text-[#3478F6] hover:text-[#2563EB] underline-offset-2 hover:underline"
                >
                  Sign in here
                </button>
              </>
            )}
          </p>
        </div>
      </div>
    </div>
  );
};
