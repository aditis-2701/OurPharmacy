import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { onAuthStateChanged, signInWithPopup, signInWithEmailAndPassword, signOut, type User } from 'firebase/auth';
import { auth, authPersistenceReady, googleProvider, testConnection, getReadableErrorMessage } from '@/src/lib/firebase';
import { checkIsStoreAdmin, isBootstrappedAdminEmail } from '@/src/lib/firestoreApi';

interface AuthContextValue {
  firebaseUser: User | null;
  isStoreAdmin: boolean;
  authReady: boolean;
  signingIn: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<boolean>;
  signInWithEmail: (email: string, pass: string) => Promise<boolean>;
  logout: () => Promise<void>;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [isStoreAdmin, setIsStoreAdmin] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const evaluateAdmin = useCallback(async (user: User | null): Promise<boolean> => {
    if (!user || !user.emailVerified) {
      setIsStoreAdmin(false);
      return false;
    }
    const allowed = isBootstrappedAdminEmail(user.email) || (await checkIsStoreAdmin(user.uid));
    setIsStoreAdmin(allowed);
    return allowed;
  }, []);

  useEffect(() => {
    let active = true;
    let unsubscribe: (() => void) | null = null;
    void testConnection();
    authPersistenceReady.finally(() => {
      if (!active) return;
      unsubscribe = onAuthStateChanged(auth, async (user) => {
        setFirebaseUser(user);
        await evaluateAdmin(user);
        if (active) setAuthReady(true);
      });
    });
    return () => {
      active = false;
      if (unsubscribe) unsubscribe();
    };
  }, [evaluateAdmin]);

  const signInWithGoogle = useCallback(async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      await authPersistenceReady;
      const result = await signInWithPopup(auth, googleProvider);
      setFirebaseUser(result.user);
      const ok = await evaluateAdmin(result.user);
      if (!ok) {
        setAuthError(
          `Signed in as ${result.user.email}, which is not authorized as an administrator for this pharmacy.`
        );
      }
      return ok;
    } catch (err) {
      setAuthError(getReadableErrorMessage(err));
      return false;
    } finally {
      setSigningIn(false);
    }
  }, [evaluateAdmin]);

  const signInWithEmail = useCallback(async (email: string, pass: string) => {
    setSigningIn(true);
    setAuthError(null);
    try {
      await authPersistenceReady;
      const result = await signInWithEmailAndPassword(auth, email.trim(), pass);
      setFirebaseUser(result.user);
      const ok = await evaluateAdmin(result.user);
      if (!ok) {
        setAuthError(
          `Signed in as ${result.user.email}, which is not authorized as an administrator for this pharmacy.`
        );
      }
      return ok;
    } catch (err) {
      setAuthError(getReadableErrorMessage(err));
      return false;
    } finally {
      setSigningIn(false);
    }
  }, [evaluateAdmin]);

  const logout = useCallback(async () => {
    setAuthError(null);
    await signOut(auth);
    setFirebaseUser(null);
    setIsStoreAdmin(false);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        isStoreAdmin,
        authReady,
        signingIn,
        authError,
        signInWithGoogle,
        signInWithEmail,
        logout,
        clearAuthError: () => setAuthError(null),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
