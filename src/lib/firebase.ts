import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  setPersistence,
  inMemoryPersistence,
  GoogleAuthProvider,
} from 'firebase/auth';
import {
  initializeFirestore,
  getFirestore,
  memoryLocalCache,
  doc,
  getDocFromServer,
  enableNetwork,
} from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import fallbackAppletConfig from '../../firebase-applet-config.json';

function cleanEnvValue(value: unknown): string {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (!trimmed) return '';
  // Ignore unconfigured template placeholders copied from .env.example
  if (
    trimmed.startsWith('YOUR_') ||
    trimmed.startsWith('MY_') ||
    trimmed.includes('<') ||
    trimmed.includes('>')
  ) {
    return '';
  }
  return trimmed;
}

// Resolve Firebase config cleanly:
// 1. Prefer valid VITE_FIREBASE_* env vars for a SEPARATE client Firebase project (e.g. Vercel).
// 2. When env vars point to the SAME project as firebase-applet-config.json and specify
//    "(default)" (which does not exist on this provisioned project), keep the provisioned
//    named firestoreDatabaseId and matching appId from firebase-applet-config.json.
// 3. Fall back completely to firebase-applet-config.json when env vars are absent/placeholders.
const envApiKey = cleanEnvValue(import.meta.env.VITE_FIREBASE_API_KEY);
const envProjectId = cleanEnvValue(import.meta.env.VITE_FIREBASE_PROJECT_ID);
const envDatabaseId = cleanEnvValue(import.meta.env.VITE_FIREBASE_DATABASE_ID);
const envAppId = cleanEnvValue(import.meta.env.VITE_FIREBASE_APP_ID);
const useEnvConfig = Boolean(envApiKey && envProjectId);
const isSameAsProvisionedProject = Boolean(
  useEnvConfig && envProjectId === fallbackAppletConfig.projectId
);

const resolvedDatabaseId = (() => {
  if (!useEnvConfig) return fallbackAppletConfig.firestoreDatabaseId || '(default)';
  if (isSameAsProvisionedProject) {
    if (envDatabaseId && envDatabaseId !== '(default)') return envDatabaseId;
    return fallbackAppletConfig.firestoreDatabaseId || '(default)';
  }
  return envDatabaseId || '(default)';
})();

const resolvedAppId = (() => {
  if (!useEnvConfig) return fallbackAppletConfig.appId;
  if (isSameAsProvisionedProject && fallbackAppletConfig.appId) {
    return fallbackAppletConfig.appId;
  }
  return envAppId || fallbackAppletConfig.appId;
})();

const firebaseConfig = useEnvConfig
  ? {
      apiKey: envApiKey,
      authDomain:
        cleanEnvValue(import.meta.env.VITE_FIREBASE_AUTH_DOMAIN) ||
        `${envProjectId}.firebaseapp.com`,
      projectId: envProjectId,
      storageBucket:
        cleanEnvValue(import.meta.env.VITE_FIREBASE_STORAGE_BUCKET) ||
        `${envProjectId}.firebasestorage.app`,
      messagingSenderId: cleanEnvValue(import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID),
      appId: resolvedAppId,
      firestoreDatabaseId: resolvedDatabaseId,
    }
  : fallbackAppletConfig;

const databaseId =
  firebaseConfig.firestoreDatabaseId && firebaseConfig.firestoreDatabaseId !== '(default)'
    ? firebaseConfig.firestoreDatabaseId
    : undefined;

// Strict cloud-only initialization:
// - NO IndexedDB / persistent offline cache (memoryLocalCache only)
// - NO localStorage / sessionStorage business records
// - Auth uses inMemoryPersistence only
// - experimentalAutoDetectLongPolling prevents offline errors behind iframe/corporate proxies
const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

function createFirestoreInstance() {
  const settings = {
    localCache: memoryLocalCache(),
    experimentalAutoDetectLongPolling: true,
  };
  try {
    return databaseId
      ? initializeFirestore(app, settings, databaseId)
      : initializeFirestore(app, settings);
  } catch {
    // Reuse existing instance if already initialized
    return databaseId ? getFirestore(app, databaseId) : getFirestore(app);
  }
}

export const db = createFirestoreInstance();

export const auth = getAuth(app);
export const storage = getStorage(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

// Enforce in-memory auth persistence immediately on module load
export const authPersistenceReady = setPersistence(auth, inMemoryPersistence).catch((err) => {
  console.error('Failed to enforce in-memory auth persistence:', err);
});

export const FIREBASE_PROJECT_ID = firebaseConfig.projectId;
export const FIREBASE_DATABASE_ID = databaseId ?? '(default)';
export const FIREBASE_STORAGE_BUCKET = firebaseConfig.storageBucket;
export const FIREBASE_USING_ENV_CONFIG = useEnvConfig;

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
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function withTimeout<T>(promise: Promise<T>, timeoutMs: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = window.setTimeout(() => {
      reject(new Error(`FIRESTORE_TIMEOUT:${label} timed out after ${Math.round(timeoutMs / 1000)}s`));
    }, timeoutMs);
    promise.then(
      (value) => {
        window.clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        window.clearTimeout(timer);
        reject(err);
      }
    );
  });
}

export function isOfflineOrUnavailableError(error: unknown): boolean {
  const raw = error instanceof Error ? error.message : String(error);
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code ?? '')
      : '';
  return (
    code === 'unavailable' ||
    code === 'failed-precondition' ||
    code === 'not-found' ||
    raw.includes('FIRESTORE_TIMEOUT:') ||
    raw.includes('client is offline') ||
    raw.includes('network-request-failed') ||
    raw.includes('Could not reach Cloud Firestore backend') ||
    raw.includes('database (default) does not exist')
  );
}

export function getReadableErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    try {
      const parsed = JSON.parse(error.message) as FirestoreErrorInfo;
      if (parsed && parsed.error) {
        if (parsed.error.includes('Quota exceeded')) {
          return 'Cloud database daily quota reached. Quota resets at midnight Pacific time.';
        }
        if (
          parsed.error.includes('Missing or insufficient permissions') ||
          parsed.error.includes('permission-denied')
        ) {
          return `Access denied while performing "${parsed.operationType}" on ${parsed.path ?? 'cloud database'}. Verify your account permissions and email verification.`;
        }
        if (
          parsed.error.includes('client is offline') ||
          parsed.error.includes('unavailable') ||
          parsed.error.includes('FIRESTORE_TIMEOUT:')
        ) {
          return 'Unable to reach Cloud Firestore right now. Check your internet connection or Firebase configuration.';
        }
        return parsed.error;
      }
    } catch {
      // plain error message
    }
    if (error.message.includes('FIRESTORE_TIMEOUT:')) {
      return 'Connection to Cloud Firestore timed out. Check your network or Firebase database configuration.';
    }
    if (isOfflineOrUnavailableError(error)) {
      return 'Unable to reach Cloud Firestore right now. Check your internet connection or Firebase configuration.';
    }
    if (error.message.includes('storage/unauthorized')) {
      return 'File upload denied by Firebase Storage permissions. Ensure Storage rules allow your pharmacy admin account.';
    }
    if (
      error.message.includes('storage/bucket-not-found') ||
      error.message.includes('storage/unknown')
    ) {
      return 'Firebase Storage bucket is not yet initialized in this project. Enable Storage in the Firebase Console to upload files.';
    }
    if (error.message.includes('popup-closed-by-user')) {
      return 'Sign-in window was closed before completing authentication.';
    }
    if (error.message.includes('popup-blocked')) {
      return 'Browser blocked the sign-in popup. Please allow popups for this site and try again.';
    }
    return error.message;
  }
  return 'An unexpected cloud error occurred. Please try again.';
}

let connectionChecked = false;
export async function testConnection(): Promise<boolean> {
  if (connectionChecked) return true;
  connectionChecked = true;
  try {
    await enableNetwork(db).catch(() => {});
    await withTimeout(getDocFromServer(doc(db, 'test', 'connection')), 6000, 'Firestore connection check');
    return true;
  } catch (error) {
    if (isOfflineOrUnavailableError(error)) {
      console.warn(
        `Cloud Firestore unreachable (project: ${FIREBASE_PROJECT_ID}, database: ${FIREBASE_DATABASE_ID}).`,
        error instanceof Error ? error.message : String(error)
      );
      return false;
    }
    // Permission denied is expected because /test/connection is locked by default-deny rules
    return true;
  }
}
