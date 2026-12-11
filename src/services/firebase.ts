import { FirebaseError, getApp, getApps, initializeApp } from 'firebase/app';
import {
  browserLocalPersistence,
  browserPopupRedirectResolver,
  getAuth,
  GoogleAuthProvider,
  setPersistence,
} from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

export const PRODUCTION_HOSTNAME = 'estatelyrealestate.vercel.app';
export const PRODUCTION_ORIGIN = `https://${PRODUCTION_HOSTNAME}`;

export const FIREBASE_CONFIG_METADATA = {
  projectId: firebaseConfig.projectId,
  authDomain: firebaseConfig.authDomain,
  firestoreDatabaseId: firebaseConfig.firestoreDatabaseId,
  hasApiKey: Boolean(firebaseConfig.apiKey),
  hasAppId: Boolean(firebaseConfig.appId),
} as const;

if (
  !firebaseConfig.apiKey ||
  !firebaseConfig.authDomain ||
  !firebaseConfig.projectId ||
  !firebaseConfig.appId
) {
  console.error(
    '[ESTATELY Firebase] Incomplete Firebase configuration detected.',
    FIREBASE_CONFIG_METADATA
  );
}

// Guarantee Firebase is initialized only once across module reloads
export const firebaseApp =
  getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

export const db = getFirestore(firebaseApp, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(firebaseApp);
export const authPopupRedirectResolver = browserPopupRedirectResolver;

export const googleProvider = new GoogleAuthProvider();
googleProvider.addScope('profile');
googleProvider.addScope('email');
googleProvider.setCustomParameters({ prompt: 'select_account' });

let persistenceReadyPromise: Promise<void> | null = null;

export function ensureAuthPersistence(): Promise<void> {
  if (!persistenceReadyPromise) {
    persistenceReadyPromise = setPersistence(auth, browserLocalPersistence).catch((err) => {
      if (import.meta.env.DEV) {
        console.warn('[ESTATELY Auth] Persistence setup notice:', err instanceof Error ? err.message : err);
      }
    });
  }
  return persistenceReadyPromise;
}

export interface AuthErrorDetails {
  code: string;
  message: string;
  shouldFallbackToRedirect: boolean;
}

export function mapFirebaseAuthError(error: unknown): AuthErrorDetails {
  const code =
    error instanceof FirebaseError
      ? error.code
      : typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code || 'auth/unknown')
      : 'auth/unknown';

  const currentHost =
    typeof window !== 'undefined' ? window.location.hostname : PRODUCTION_HOSTNAME;

  switch (code) {
    case 'auth/unauthorized-domain':
      return {
        code,
        shouldFallbackToRedirect: false,
        message: `Google Sign-In is blocked because "${currentHost}" is not listed in Firebase Authorized Domains. Add "${PRODUCTION_HOSTNAME}" under Firebase Console → Authentication → Settings → Authorized domains.`,
      };
    case 'auth/popup-blocked':
      return {
        code,
        shouldFallbackToRedirect: true,
        message:
          'Your browser blocked the Google sign-in popup. Switching to redirect sign-in, or allow popups for this site and try again.',
      };
    case 'auth/operation-not-supported-in-this-environment':
      return {
        code,
        shouldFallbackToRedirect: true,
        message:
          'Popup sign-in is not supported in this browser environment. Switching to redirect sign-in.',
      };
    case 'auth/popup-closed-by-user':
      return {
        code,
        shouldFallbackToRedirect: false,
        message:
          'The Google sign-in window was closed before completing authentication. Click "Continue with Google" to try again.',
      };
    case 'auth/cancelled-popup-request':
      return {
        code,
        shouldFallbackToRedirect: false,
        message:
          'Another sign-in window was already open. Please complete or retry the Google sign-in request.',
      };
    case 'auth/redirect-cancelled-by-user':
      return {
        code,
        shouldFallbackToRedirect: false,
        message:
          'Google sign-in was cancelled before returning to ESTATELY. Click "Continue with Google" to try again.',
      };
    case 'auth/redirect-operation-pending':
      return {
        code,
        shouldFallbackToRedirect: false,
        message:
          'A Google sign-in redirect is already in progress. Please wait a moment and retry.',
      };
    case 'auth/account-exists-with-different-credential':
      return {
        code,
        shouldFallbackToRedirect: false,
        message:
          'An account already exists with this email address using a different sign-in provider. Sign in with the original method linked to this email.',
      };
    case 'auth/network-request-failed':
      return {
        code,
        shouldFallbackToRedirect: false,
        message:
          'A network error interrupted Google Sign-In. Check your internet connection and try again.',
      };
    case 'auth/operation-not-allowed':
      return {
        code,
        shouldFallbackToRedirect: false,
        message:
          'Google Sign-In is currently disabled for this Firebase project. Enable the Google provider in Firebase Console → Authentication → Sign-in method.',
      };
    case 'auth/invalid-api-key':
      return {
        code,
        shouldFallbackToRedirect: false,
        message:
          'The Firebase API key configuration is invalid. Verify the web app credentials in Firebase Console.',
      };
    case 'auth/user-disabled':
      return {
        code,
        shouldFallbackToRedirect: false,
        message:
          'This account has been disabled by an administrator. Contact support for assistance.',
      };
    case 'auth/too-many-requests':
      return {
        code,
        shouldFallbackToRedirect: false,
        message:
          'Too many authentication attempts were detected. Please wait a moment before trying again.',
      };
    case 'auth/web-storage-unsupported':
      return {
        code,
        shouldFallbackToRedirect: false,
        message:
          'Browser storage or cookies required for authentication are disabled. Enable cookies/storage and refresh the page.',
      };
    default:
      return {
        code,
        shouldFallbackToRedirect: false,
        message:
          'Google Sign-In could not be completed. Please try again or refresh the page.',
      };
  }
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid ?? null,
      email: auth.currentUser?.email ?? null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
      tenantId: auth.currentUser?.tenantId ?? null,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) ?? [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();
