import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  auth,
  authPopupRedirectResolver,
  db,
  ensureAuthPersistence,
  FIREBASE_CONFIG_METADATA,
  googleProvider,
  handleFirestoreError,
  mapFirebaseAuthError,
  OperationType,
} from '../services/firebase';
import { CurrencyCode, UserProfile, UserRole } from '../types';
import { clampString } from '../utils/formatters';

export type AuthFlowStatus = 'idle' | 'popup' | 'redirect';

export interface AuthSuccessEvent {
  uid: string;
  email: string;
  displayName: string;
  timestamp: number;
}

interface AuthContextValue {
  authReady: boolean;
  firebaseUser: User | null;
  userProfile: UserProfile | null;
  role: UserRole;
  isAdmin: boolean;
  isAgent: boolean;
  authModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
  signingIn: boolean;
  authFlowStatus: AuthFlowStatus;
  authError: string | null;
  clearAuthError: () => void;
  lastAuthSuccess: AuthSuccessEvent | null;
  signInWithGoogle: () => Promise<boolean>;
  signOutUser: () => Promise<void>;
  updateProfileInfo: (updates: {
    displayName: string;
    phone?: string;
    preferredCurrency?: CurrencyCode;
  }) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const BOOTSTRAPPED_ADMIN_EMAIL = 'eaglemind2026@gmail.com';
const REDIRECT_PENDING_KEY = 'estately_google_redirect_pending';
const REDIRECT_ORIGIN_KEY = 'estately_google_redirect_origin';

function logAuthDiagnostic(context: string, details: Record<string, unknown>) {
  if (import.meta.env.DEV) {
    console.warn(`[ESTATELY Auth Diagnostic] ${context}`, {
      ...details,
      origin: typeof window !== 'undefined' ? window.location.origin : 'unknown',
      hostname: typeof window !== 'undefined' ? window.location.hostname : 'unknown',
      projectId: FIREBASE_CONFIG_METADATA.projectId,
      authDomain: FIREBASE_CONFIG_METADATA.authDomain,
    });
  }
}

function cleanOAuthCallbackUrl() {
  if (typeof window === 'undefined') return;
  try {
    const url = new URL(window.location.href);
    const hasStaleAuthParams =
      url.searchParams.has('state') ||
      url.searchParams.has('code') ||
      url.pathname === '/login' ||
      url.pathname === '/register';
    if (hasStaleAuthParams) {
      window.history.replaceState({}, document.title, '/');
    }
  } catch {
    // Ignore history API errors
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isAdminDoc, setIsAdminDoc] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authFlowStatus, setAuthFlowStatus] = useState<AuthFlowStatus>('idle');
  const [authError, setAuthError] = useState<string | null>(null);
  const [lastAuthSuccess, setLastAuthSuccess] = useState<AuthSuccessEvent | null>(null);

  const signInLockRef = useRef(false);
  const activeSyncPromisesRef = useRef<Map<string, Promise<void>>>(new Map());

  const clearAuthError = useCallback(() => {
    setAuthError(null);
  }, []);

  const syncUserProfile = useCallback(async (user: User, isInteractiveSignIn: boolean) => {
    const existingPromise = activeSyncPromisesRef.current.get(user.uid);
    if (existingPromise) {
      return existingPromise;
    }

    const syncTask = (async () => {
      const userRef = doc(db, 'users', user.uid);
      const adminRef = doc(db, 'admins', user.uid);

      const [userSnap, adminSnap] = await Promise.all([
        getDoc(userRef),
        getDoc(adminRef).catch(() => null),
      ]);

      const isBootstrapped =
        Boolean(user.emailVerified) &&
        user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL;
      const hasAdminDoc = Boolean(adminSnap && adminSnap.exists());
      setIsAdminDoc(isBootstrapped || hasAdminDoc);

      const fallbackDisplayName =
        clampString(
          user.displayName || (user.email ? user.email.split('@')[0] : ''),
          120
        ) || 'ESTATELY Member';
      const googlePhotoUrl = clampString(user.photoURL || '', 500);
      const verifiedEmail = clampString(user.email || '', 200);

      if (userSnap.exists()) {
        const data = userSnap.data() as UserProfile;
        const resolvedDisplayName = data.displayName || fallbackDisplayName;
        const resolvedPhotoUrl = googlePhotoUrl || data.photoUrl || '';

        const shouldUpdateMetadata =
          isInteractiveSignIn &&
          Boolean(user.emailVerified) &&
          ((!data.displayName && Boolean(fallbackDisplayName)) ||
            (Boolean(googlePhotoUrl) && data.photoUrl !== googlePhotoUrl));

        if (shouldUpdateMetadata) {
          await updateDoc(userRef, {
            displayName: resolvedDisplayName,
            photoUrl: resolvedPhotoUrl,
            updatedAt: serverTimestamp(),
          });
        }

        setUserProfile({
          ...data,
          uid: user.uid,
          displayName: resolvedDisplayName,
          photoUrl: resolvedPhotoUrl,
        });
      } else if (user.emailVerified && verifiedEmail) {
        const initialRole: UserRole = isBootstrapped || hasAdminDoc ? 'admin' : 'customer';
        const newProfile: UserProfile = {
          uid: user.uid,
          email: verifiedEmail,
          displayName: fallbackDisplayName,
          photoUrl: googlePhotoUrl,
          phone: '',
          role: initialRole,
          preferredCurrency: 'ETB',
        };
        await setDoc(userRef, {
          ...newProfile,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setUserProfile(newProfile);
      }
    })();

    activeSyncPromisesRef.current.set(user.uid, syncTask);
    try {
      await syncTask;
    } finally {
      activeSyncPromisesRef.current.delete(user.uid);
    }
  }, []);

  useEffect(() => {
    let active = true;
    let redirectSettled = false;
    let authStateObserved = false;

    const tryMarkReady = () => {
      if (active && redirectSettled && authStateObserved) {
        setAuthReady(true);
      }
    };

    const initAuth = async () => {
      await ensureAuthPersistence();

      const redirectWasPending =
        typeof window !== 'undefined' &&
        window.sessionStorage.getItem(REDIRECT_PENDING_KEY) === '1';

      if (redirectWasPending) {
        setSigningIn(true);
        setAuthFlowStatus('redirect');
      }

      try {
        const redirectResult = await getRedirectResult(auth, authPopupRedirectResolver);
        if (!active) return;

        if (typeof window !== 'undefined') {
          window.sessionStorage.removeItem(REDIRECT_PENDING_KEY);
          window.sessionStorage.removeItem(REDIRECT_ORIGIN_KEY);
        }

        if (redirectResult?.user) {
          setFirebaseUser(redirectResult.user);
          await syncUserProfile(redirectResult.user, true);
          cleanOAuthCallbackUrl();
          if (active) {
            setAuthError(null);
            setAuthModalOpen(false);
            setLastAuthSuccess({
              uid: redirectResult.user.uid,
              email: redirectResult.user.email || '',
              displayName: redirectResult.user.displayName || 'Member',
              timestamp: Date.now(),
            });
          }
        } else if (redirectWasPending && !auth.currentUser) {
          logAuthDiagnostic('Redirect returned without active credential', {
            reason: 'Cross-site storage partitioning or cancelled OAuth redirect',
          });
          setAuthError(
            'Redirect authentication could not restore your Google session because browser privacy settings blocked cross-site storage. Allow popups for estatelyrealestate.vercel.app and click "Continue with Google" again.'
          );
          setAuthModalOpen(true);
        }
      } catch (error) {
        if (!active) return;
        if (typeof window !== 'undefined') {
          window.sessionStorage.removeItem(REDIRECT_PENDING_KEY);
          window.sessionStorage.removeItem(REDIRECT_ORIGIN_KEY);
        }
        const mapped = mapFirebaseAuthError(error);
        logAuthDiagnostic('getRedirectResult failure', { code: mapped.code });
        setAuthError(mapped.message);
        setAuthModalOpen(true);
      } finally {
        redirectSettled = true;
        if (active && redirectWasPending) {
          setSigningIn(false);
          setAuthFlowStatus('idle');
        }
        tryMarkReady();
      }
    };

    void initAuth();

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!active) return;
      setFirebaseUser(user);

      if (!user) {
        setUserProfile(null);
        setIsAdminDoc(false);
        authStateObserved = true;
        tryMarkReady();
        return;
      }

      try {
        await syncUserProfile(user, false);
      } catch (error) {
        logAuthDiagnostic('Profile sync error', {
          error: error instanceof Error ? error.message : String(error),
        });
      } finally {
        authStateObserved = true;
        tryMarkReady();
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [syncUserProfile]);

  const signInWithGoogle = useCallback(async (): Promise<boolean> => {
    if (signInLockRef.current) {
      return false;
    }

    signInLockRef.current = true;
    setSigningIn(true);
    setAuthFlowStatus('popup');
    setAuthError(null);

    try {
      await ensureAuthPersistence();
      const credential = await signInWithPopup(auth, googleProvider, authPopupRedirectResolver);
      await syncUserProfile(credential.user, true);
      cleanOAuthCallbackUrl();
      setAuthModalOpen(false);
      setLastAuthSuccess({
        uid: credential.user.uid,
        email: credential.user.email || '',
        displayName: credential.user.displayName || 'Member',
        timestamp: Date.now(),
      });
      return true;
    } catch (error) {
      const mapped = mapFirebaseAuthError(error);
      logAuthDiagnostic('signInWithPopup error', { code: mapped.code });

      if (mapped.shouldFallbackToRedirect) {
        try {
          setAuthFlowStatus('redirect');
          if (typeof window !== 'undefined') {
            window.sessionStorage.setItem(REDIRECT_PENDING_KEY, '1');
            window.sessionStorage.setItem(REDIRECT_ORIGIN_KEY, window.location.origin);
          }
          await signInWithRedirect(auth, googleProvider, authPopupRedirectResolver);
          return false;
        } catch (redirectError) {
          if (typeof window !== 'undefined') {
            window.sessionStorage.removeItem(REDIRECT_PENDING_KEY);
            window.sessionStorage.removeItem(REDIRECT_ORIGIN_KEY);
          }
          const redirectMapped = mapFirebaseAuthError(redirectError);
          logAuthDiagnostic('signInWithRedirect fallback error', { code: redirectMapped.code });
          setAuthError(redirectMapped.message);
          return false;
        }
      }

      setAuthError(mapped.message);
      return false;
    } finally {
      signInLockRef.current = false;
      setSigningIn(false);
      setAuthFlowStatus('idle');
    }
  }, [syncUserProfile]);

  const signOutUser = useCallback(async () => {
    setAuthError(null);
    setLastAuthSuccess(null);
    if (typeof window !== 'undefined') {
      window.sessionStorage.removeItem(REDIRECT_PENDING_KEY);
      window.sessionStorage.removeItem(REDIRECT_ORIGIN_KEY);
    }
    await signOut(auth);
  }, []);

  const updateProfileInfo = useCallback(
    async (updates: {
      displayName: string;
      phone?: string;
      preferredCurrency?: CurrencyCode;
    }) => {
      if (!firebaseUser) return;
      const path = `users/${firebaseUser.uid}`;
      try {
        await updateDoc(doc(db, 'users', firebaseUser.uid), {
          displayName: clampString(updates.displayName, 120) || 'Member',
          phone: clampString(updates.phone || '', 40),
          preferredCurrency: updates.preferredCurrency || 'ETB',
          updatedAt: serverTimestamp(),
        });
        setUserProfile((prev) =>
          prev
            ? {
                ...prev,
                displayName: clampString(updates.displayName, 120) || prev.displayName,
                phone: clampString(updates.phone || '', 40),
                preferredCurrency: updates.preferredCurrency || prev.preferredCurrency,
              }
            : prev
        );
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [firebaseUser]
  );

  const role: UserRole = isAdminDoc
    ? 'admin'
    : userProfile?.role || 'customer';
  const isAdmin = role === 'admin';
  const isAgent = role === 'agent';

  const authContextValue = useMemo<AuthContextValue>(
    () => ({
      authReady,
      firebaseUser,
      userProfile,
      role,
      isAdmin,
      isAgent,
      authModalOpen,
      setAuthModalOpen,
      signingIn,
      authFlowStatus,
      authError,
      clearAuthError,
      lastAuthSuccess,
      signInWithGoogle,
      signOutUser,
      updateProfileInfo,
    }),
    [
      authReady,
      firebaseUser,
      userProfile,
      role,
      isAdmin,
      isAgent,
      authModalOpen,
      signingIn,
      authFlowStatus,
      authError,
      clearAuthError,
      lastAuthSuccess,
      signInWithGoogle,
      signOutUser,
      updateProfileInfo,
    ]
  );

  return (
    <AuthContext.Provider value={authContextValue}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
