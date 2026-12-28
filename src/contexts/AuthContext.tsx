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
  isDemoMode: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (name: string, email: string, password: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signInDemo: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  logOut: () => Promise<void>;
  updateDisplayName: (name: string) => Promise<void>;
}

const DEMO_SESSION_KEY = 'ledgerly_demo_session';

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
      return error instanceof Error ? error.message : 'Authentication failed. Please try again.';
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isFirebaseConfigured && auth) {
      const unsub = onAuthStateChanged(auth, (fbUser) => {
        if (fbUser) {
          setUser({
            uid: fbUser.uid,
            email: fbUser.email ?? '',
            displayName: fbUser.displayName ?? fbUser.email?.split('@')[0] ?? 'User',
            photoURL: fbUser.photoURL ?? undefined,
            isDemo: false,
          });
        } else {
          // Allow explicit demo user even when firebase is configured if user clicked demo
          const demoRaw = localStorage.getItem(DEMO_SESSION_KEY);
          if (demoRaw) {
            try {
              setUser(JSON.parse(demoRaw) as UserProfile);
            } catch {
              setUser(null);
            }
          } else {
            setUser(null);
          }
        }
        setLoading(false);
      });
      return unsub;
    }

    // Local Demo Mode
    const raw = localStorage.getItem(DEMO_SESSION_KEY);
    if (raw) {
      try {
        setUser(JSON.parse(raw) as UserProfile);
      } catch {
        setUser(null);
      }
    }
    setLoading(false);
  }, []);

  const signIn = async (email: string, password: string) => {
    if (isFirebaseConfigured && auth) {
      try {
        localStorage.removeItem(DEMO_SESSION_KEY);
        await signInWithEmailAndPassword(auth, email.trim(), password);
      } catch (err) {
        throw new Error(formatFirebaseAuthError(err));
      }
      return;
    }

    if (password.length < 6) {
      throw new Error('Password must be at least 6 characters.');
    }
    const cleanEmail = email.trim().toLowerCase();
    const uid = `demo-${btoa(cleanEmail).replace(/[^a-zA-Z0-9]/g, '').slice(0, 14)}`;
    const profile: UserProfile = {
      uid,
      email: cleanEmail,
      displayName: cleanEmail.split('@')[0].replace(/[._-]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
      isDemo: true,
    };
    localStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(profile));
    setUser(profile);
  };

  const signUp = async (name: string, email: string, password: string) => {
    if (isFirebaseConfigured && auth) {
      try {
        localStorage.removeItem(DEMO_SESSION_KEY);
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
            { merge: true }
          );
        }
        setUser({
          uid: cred.user.uid,
          email: cred.user.email ?? email.trim(),
          displayName: name.trim(),
          isDemo: false,
        });
      } catch (err) {
        throw new Error(formatFirebaseAuthError(err));
      }
      return;
    }

    if (!name.trim()) throw new Error('Please enter your full name.');
    if (password.length < 6) throw new Error('Password must be at least 6 characters.');
    const cleanEmail = email.trim().toLowerCase();
    const uid = `demo-${btoa(cleanEmail).replace(/[^a-zA-Z0-9]/g, '').slice(0, 14)}`;
    const profile: UserProfile = {
      uid,
      email: cleanEmail,
      displayName: name.trim(),
      isDemo: true,
    };
    localStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(profile));
    setUser(profile);
  };

  const signInWithGoogle = async () => {
    if (isFirebaseConfigured && auth && googleProvider) {
      try {
        localStorage.removeItem(DEMO_SESSION_KEY);
        const res = await signInWithPopup(auth, googleProvider);
        if (db) {
          await setDoc(
            doc(db, 'users', res.user.uid),
            {
              email: res.user.email,
              displayName: res.user.displayName,
              lastLoginAt: new Date().toISOString(),
            },
            { merge: true }
          );
        }
      } catch (err) {
        throw new Error(formatFirebaseAuthError(err));
      }
      return;
    }

    await signInDemo();
  };

  const signInDemo = async () => {
    const profile: UserProfile = {
      uid: 'demo-user-default',
      email: 'alex.morgan@ledgerly.demo',
      displayName: 'Alex Morgan',
      isDemo: true,
    };
    localStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(profile));
    setUser(profile);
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
    if (!email.includes('@')) {
      throw new Error('Please enter a valid email address.');
    }
    // Simulated success in demo mode
    await new Promise((r) => setTimeout(r, 400));
  };

  const logOut = async () => {
    localStorage.removeItem(DEMO_SESSION_KEY);
    if (isFirebaseConfigured && auth) {
      await signOut(auth);
    }
    setUser(null);
  };

  const updateDisplayName = async (name: string) => {
    const clean = name.trim();
    if (!clean || !user) return;
    if (isFirebaseConfigured && auth?.currentUser && !user.isDemo) {
      await updateProfile(auth.currentUser, { displayName: clean });
      if (db) {
        await setDoc(doc(db, 'users', user.uid), { displayName: clean }, { merge: true });
      }
      setUser({ ...user, displayName: clean });
      return;
    }
    const updated = { ...user, displayName: clean };
    localStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(updated));
    setUser(updated);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isDemoMode: !isFirebaseConfigured || Boolean(user?.isDemo),
        signIn,
        signUp,
        signInWithGoogle,
        signInDemo,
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
