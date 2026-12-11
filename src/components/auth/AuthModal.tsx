import { useState } from 'react';
import { AlertCircle, Building2, Loader2, ShieldCheck, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export function AuthModal() {
  const {
    authModalOpen,
    setAuthModalOpen,
    signInWithGoogle,
    signingIn,
    authFlowStatus,
    authError,
    clearAuthError,
  } = useAuth();
  const [mode, setMode] = useState<'signin' | 'register'>('signin');

  if (!authModalOpen) return null;

  const handleClose = () => {
    if (signingIn) return;
    clearAuthError();
    setAuthModalOpen(false);
  };

  const handleModeChange = (nextMode: 'signin' | 'register') => {
    if (signingIn) return;
    clearAuthError();
    setMode(nextMode);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#081C15]/75 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="bg-white rounded-3xl border border-[#DDD4C4] max-w-md w-full p-8 relative shadow-2xl">
        <button
          type="button"
          disabled={signingIn}
          onClick={handleClose}
          className="absolute top-5 right-5 p-2 text-[#646873] hover:text-[#0D2B22] disabled:opacity-40 cursor-pointer"
          aria-label="Close sign in modal"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2.5 text-[#C89D46] mb-4">
          <Building2 className="w-5 h-5" />
          <span className="text-xs font-semibold tracking-[0.14em] uppercase text-[#0D2B22]">
            ESTATELY Access
          </span>
        </div>

        <div className="grid grid-cols-2 border-b border-[#E7E0D3] mb-5">
          <button
            type="button"
            disabled={signingIn}
            onClick={() => handleModeChange('signin')}
            className={`pb-2.5 text-xs font-semibold uppercase tracking-wider border-b-2 transition-colors cursor-pointer ${
              mode === 'signin'
                ? 'border-[#C89D46] text-[#0D2B22]'
                : 'border-transparent text-[#646873] hover:text-[#0D2B22]'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            disabled={signingIn}
            onClick={() => handleModeChange('register')}
            className={`pb-2.5 text-xs font-semibold uppercase tracking-wider border-b-2 transition-colors cursor-pointer ${
              mode === 'register'
                ? 'border-[#C89D46] text-[#0D2B22]'
                : 'border-transparent text-[#646873] hover:text-[#0D2B22]'
            }`}
          >
            Create Account
          </button>
        </div>

        <h2 id="auth-modal-title" className="font-display text-3xl font-semibold text-[#0D2B22] mb-2">
          {mode === 'signin' ? 'Welcome to Your Private Portal' : 'Register with ESTATELY'}
        </h2>
        <p className="text-sm text-[#4A4F5A] leading-relaxed mb-6">
          {mode === 'signin'
            ? 'Sign in securely with Google to save favorite Ethiopian properties, schedule private viewings, track inquiries, or access Agent and CMS management tools.'
            : 'Create your ESTATELY account using Google. New accounts begin with client access to save listings, schedule viewings, and manage currency preferences.'}
        </p>

        {authError && (
          <div
            role="alert"
            className="mb-5 rounded-xl p-3.5 bg-red-50 border border-red-200 text-xs text-red-800 flex items-start gap-2.5 leading-relaxed"
          >
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            <span>{authError}</span>
          </div>
        )}

        <button
          type="button"
          disabled={signingIn}
          onClick={() => void signInWithGoogle()}
          className="w-full py-3 px-5 rounded-full bg-[#0D2B22] text-white text-sm font-semibold hover:bg-[#164234] transition-colors flex items-center justify-center gap-3 disabled:opacity-65 disabled:cursor-not-allowed cursor-pointer"
        >
          {signingIn ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin text-[#C89D46]" />
              <span>
                {authFlowStatus === 'redirect' ? 'Redirecting to Google...' : 'Connecting to Google...'}
              </span>
            </>
          ) : (
            <>
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#EA4335"
                  d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.9-5.5 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.9 1.5l2.7-2.6C16.9 3.3 14.7 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12s4.3 9.6 9.6 9.6c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-1.6H12z"
                />
              </svg>
              <span>{mode === 'signin' ? 'Continue with Google' : 'Register with Google'}</span>
            </>
          )}
        </button>

        <div className="mt-6 pt-5 border-t border-[#E7E0D3] flex items-start gap-2.5 text-xs text-[#646873]">
          <ShieldCheck className="w-4 h-4 text-[#C89D46] shrink-0 mt-0.5" />
          <p>
            Protected by Firebase Authentication. Account verification and security are managed directly through your verified Google account.
          </p>
        </div>
      </div>
    </div>
  );
}
