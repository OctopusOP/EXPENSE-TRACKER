import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { auth, db, googleProvider, isFirebaseConfigured } from '../lib/firebase';
import type { UserProfile } from '../types';

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (name: string, email: string, password: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  logOut: () => Promise<void>;
  updateDisplayName: (name: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function formatFirebaseAuthError(error: unknown): string {
  const code = (error as { code?: string })?.code ?? '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password. Please check your credentials and try again.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists.';
    case 'auth/weak-password':
      return 'Password should be at least 6 characters long.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/popup-closed-by-user':
      return 'Sign-in window was closed before completing.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    default:
      return 'We could not complete your request. Please try again.';
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(isFirebaseConfigured);

  useEffect(() => {
    if (isFirebaseConfigured && auth) {
      const unsub = onAuthStateChanged(auth, (fbUser) => {
        if (fbUser) {
          setUser({
            uid: fbUser.uid,
            email: fbUser.email ?? '',
            displayName: fbUser.displayName ?? fbUser.email?.split('@')[0] ?? 'User',
            photoURL: fbUser.photoURL ?? undefined,
          });
        } else {
          setUser(null);
        }
        setLoading(false);
      });
      return unsub;
    }
  }, []);

  const signIn = async (email: string, password: string) => {
    if (isFirebaseConfigured && auth) {
      try {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      } catch (err) {
        throw new Error(formatFirebaseAuthError(err));
      }
      return;
    }

    throw new Error('Sign-in is temporarily unavailable. Please try again later.');
  };

  const signUp = async (name: string, email: string, password: string) => {
    if (!name.trim()) throw new Error('Enter your name.');
    if (isFirebaseConfigured && auth) {
      try {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        await updateProfile(cred.user, { displayName: name.trim() });
        if (db) {
          await setDoc(
            doc(db, 'users', cred.user.uid),
            {
              email: email.trim(),
              displayName: name.trim(),
              createdAt: new Date().toISOString(),
            },
            { merge: true },
          );
        }
        if (auth.currentUser?.uid !== cred.user.uid) return;
        setUser({
          uid: cred.user.uid,
          email: cred.user.email ?? email.trim(),
          displayName: name.trim(),
        });
      } catch (err) {
        throw new Error(formatFirebaseAuthError(err));
      }
      return;
    }

    throw new Error('Sign-in is temporarily unavailable. Please try again later.');
  };

  const signInWithGoogle = async () => {
    if (isFirebaseConfigured && auth && googleProvider) {
      try {
        const res = await signInWithPopup(auth, googleProvider);
        if (db) {
          await setDoc(
            doc(db, 'users', res.user.uid),
            {
              email: res.user.email,
              displayName: res.user.displayName,
              lastLoginAt: new Date().toISOString(),
            },
            { merge: true },
          );
        }
      } catch (err) {
        throw new Error(formatFirebaseAuthError(err));
      }
      return;
    }

    throw new Error('Sign-in is temporarily unavailable. Please try again later.');
  };

  const resetPassword = async (email: string) => {
    if (isFirebaseConfigured && auth) {
      try {
        await sendPasswordResetEmail(auth, email.trim());
      } catch (err) {
        throw new Error(formatFirebaseAuthError(err));
      }
      return;
    }
    throw new Error('Sign-in is temporarily unavailable. Please try again later.');
  };

  const logOut = async () => {
    if (isFirebaseConfigured && auth) {
      await signOut(auth);
    }
    setUser(null);
  };

  const updateDisplayName = async (name: string) => {
    const clean = name.trim();
    if (!clean || !user) return;
    if (auth?.currentUser?.uid === user.uid) {
      await updateProfile(auth.currentUser, { displayName: clean });
      if (db) {
        await setDoc(doc(db, 'users', user.uid), { displayName: clean }, { merge: true });
      }
      setUser((current) => (current?.uid === user.uid ? { ...current, displayName: clean } : current));
      return;
    }
    throw new Error('Sign-in is temporarily unavailable. Please try again later.');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        signIn,
        signUp,
        signInWithGoogle,
        resetPassword,
        logOut,
        updateDisplayName,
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
