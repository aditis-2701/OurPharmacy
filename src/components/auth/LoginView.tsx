import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, AlertCircle, Lock, LogIn } from 'lucide-react';
import { BrandMark } from '@/src/components/common/BrandMark';
import { SITE_CONFIG } from '@/src/config/siteConfig';
import { useAuth } from '@/src/contexts/AuthContext';
import { LazyBlenderStage } from '@/src/components/three/LazyBlenderStage';

interface Props {
  onBack: () => void;
  onSuccess: () => void;
}

export function LoginView({ onBack, onSuccess }: Props) {
  const {
    signInWithGoogle,
    signInWithEmail,
    signingIn,
    authError,
    clearAuthError,
    firebaseUser,
    isStoreAdmin,
    logout,
  } = useAuth();

  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [useEmailForm, setUseEmailForm] = useState(false);

  const handleGoogleSignIn = async () => {
    clearAuthError();
    const ok = await signInWithGoogle();
    if (ok) onSuccess();
  };

  const handleEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailInput.trim() || !passwordInput) return;
    clearAuthError();
    const ok = await signInWithEmail(emailInput, passwordInput);
    if (ok) onSuccess();
  };

  return (
    <div className="min-h-screen bg-[#F6F5F0] flex flex-col justify-between p-6">
      <div>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#172D40] hover:underline cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to {SITE_CONFIG.defaultStoreName} Website
        </button>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className="max-w-3xl w-full mx-auto bg-white border border-[#172D40]/12 rounded-2xl overflow-hidden grid grid-cols-1 md:grid-cols-12"
      >
        {/* Left sculpted 3D emblem stage */}
        <div className="md:col-span-5 bg-[#F4E9DA] min-h-[220px] md:min-h-[380px] border-b md:border-b-0 md:border-r border-[#172D40]/10">
          <LazyBlenderStage
            scene="login"
            primary={SITE_CONFIG.colors.primary}
            accent={SITE_CONFIG.colors.fresh}
            bgHex="#F4E9DA"
            eager
            ariaLabel="Interactive 3D pharmacy emblem"
          />
        </div>

        {/* Right sign-in panel */}
        <div className="md:col-span-7 p-8 sm:p-10 flex flex-col justify-center">
          <div className="flex items-center gap-3 mb-5">
            <BrandMark className="w-8 h-8" />
            <div>
              <h1 className="font-display text-2xl font-bold text-[#172D40] leading-tight">
                Owner Login
              </h1>
              <p className="text-xs text-[#455D54]">{SITE_CONFIG.defaultStoreName} Dashboard</p>
            </div>
          </div>

          <p className="text-sm text-[#455D54] leading-relaxed mb-6">
            Sign in with your authorized credentials to manage store details, drug licences,
            registered pharmacists, medicine stock, demo data seeding, and your billing counter QR standee.
          </p>

          {authError && (
            <div className="mb-5 rounded-xl border border-[#EF7D5E]/60 bg-[#EF7D5E]/12 p-3.5 flex items-start gap-2.5 text-sm text-[#8F2D1D]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{authError}</span>
            </div>
          )}

          {firebaseUser && !isStoreAdmin ? (
            <div className="rounded-xl border border-[#F5B841] bg-[#F5B841]/18 p-4 mb-5 text-sm text-[#5E3C00]">
              <p className="font-bold">Signed in as {firebaseUser.email}</p>
              <p className="mt-1">
                This account is not authorized to edit this pharmacy&apos;s records. Please sign in
                with the store owner&apos;s account.
              </p>
              <button
                type="button"
                onClick={() => void logout()}
                className="mt-3 text-xs font-bold underline cursor-pointer"
              >
                Sign out and switch account
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <button
                type="button"
                disabled={signingIn}
                onClick={handleGoogleSignIn}
                className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-3 rounded-lg bg-[#172D40] text-white text-sm font-semibold hover:bg-[#0F1E2A] disabled:opacity-60 transition-colors cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                {signingIn && !useEmailForm ? 'Opening Google Sign-In…' : 'Continue with Google'}
              </button>

              <div className="relative flex py-2 items-center">
                <div className="flex-grow border-t border-[#172D40]/15" />
                <span className="flex-shrink mx-4 text-xs font-semibold text-[#455D54]">or email login</span>
                <div className="flex-grow border-t border-[#172D40]/15" />
              </div>

              <form onSubmit={handleEmailSignIn} className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-[#172D40] mb-1">Admin Email</label>
                  <input
                    type="email"
                    required
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    placeholder="owner@ourpharma.in"
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#172D40]/20 bg-[#F6F5F0]/30 focus:outline-none focus:border-[#172D40]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#172D40] mb-1">Password</label>
                  <input
                    type="password"
                    required
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#172D40]/20 bg-[#F6F5F0]/30 focus:outline-none focus:border-[#172D40]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={signingIn}
                  onClick={() => setUseEmailForm(true)}
                  className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-3 rounded-lg bg-white border border-[#172D40]/30 text-[#172D40] text-sm font-semibold hover:bg-[#F6F5F0] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  <Lock className="w-4 h-4" />
                  {signingIn && useEmailForm ? 'Signing in…' : 'Sign in with Email'}
                </button>
              </form>
            </div>
          )}

          <div className="mt-6 pt-5 border-t border-[#172D40]/10 flex items-start gap-2.5 text-xs text-[#455D54]">
            <Lock className="w-4 h-4 shrink-0 mt-0.5 text-[#172D40]" />
            <p>
              Sessions stay strictly in memory — zero business data or credentials are stored in
              localStorage, sessionStorage, or IndexedDB.
            </p>
          </div>
        </div>
      </motion.div>

      <p className="text-center text-xs text-[#455D54]">
        {SITE_CONFIG.defaultStoreName} · Cloud administration
      </p>
    </div>
  );
}
