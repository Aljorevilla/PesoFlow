import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db, googleProvider, isFirebaseConfigured } from '@/lib/firebase';
import {
  createDefaultUserSettings,
  type AuthUser,
  type UserSettings,
} from '@/types/user';

const SESSION_KEY = 'pesoflow_auth_session';
const SETTINGS_PREFIX = 'pesoflow_user_settings_';

interface AuthResult {
  ok: boolean;
  error?: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  settings: UserSettings | null;
  loading: boolean;
  isFirebaseEnabled: boolean;
  login: (usernameOrEmail: string, password: string) => Promise<AuthResult>;
  signup: (email: string, password: string) => Promise<AuthResult>;
  loginWithGoogle: () => Promise<AuthResult>;
  resendVerificationEmail: () => Promise<AuthResult>;
  refreshVerificationStatus: () => Promise<boolean>;
  logout: () => Promise<void>;
  updateSettings: (partial: Partial<UserSettings>) => Promise<void>;
  resetOnboarding: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function loadLocalSession(): AuthUser | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
}

function loadLocalUserSettings(userId: string): UserSettings {
  try {
    const raw = localStorage.getItem(`${SETTINGS_PREFIX}${userId}`);
    if (raw) {
      return JSON.parse(raw) as UserSettings;
    }
  } catch {
    // fallback
  }
  return createDefaultUserSettings(userId);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() =>
    isFirebaseConfigured ? null : loadLocalSession(),
  );
  const [settings, setSettings] = useState<UserSettings | null>(() => {
    if (isFirebaseConfigured) return null;
    const existing = loadLocalSession();
    return existing ? loadLocalUserSettings(existing.id) : null;
  });
  const [loading, setLoading] = useState<boolean>(isFirebaseConfigured);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth || !db) {
      setLoading(false);
      return;
    }

    const firestore = db;
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setUser(null);
        setSettings(null);
        setLoading(false);
        return;
      }

      const authUser: AuthUser = {
        id: fbUser.uid,
        username: fbUser.email ?? fbUser.uid,
        displayName: fbUser.displayName ?? fbUser.email?.split('@')[0] ?? 'User',
        photoUrl: fbUser.photoURL,
        emailVerified: fbUser.emailVerified,
      };
      setUser(authUser);

      if (!fbUser.emailVerified) {
        setLoading(false);
        return;
      }

      try {
        const userRef = doc(firestore, 'users', fbUser.uid);
        const snap = await getDoc(userRef);
        if (snap.exists()) {
          setSettings(snap.data() as UserSettings);
        } else {
          const defaults = createDefaultUserSettings(fbUser.uid);
          await setDoc(userRef, defaults);
          setSettings(defaults);
        }
      } catch {
        setSettings(createDefaultUserSettings(fbUser.uid));
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const login = async (usernameOrEmail: string, password: string): Promise<AuthResult> => {
    const trimmed = usernameOrEmail.trim();
    if (isFirebaseConfigured && auth) {
      try {
        await signInWithEmailAndPassword(auth, trimmed, password);
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Failed to sign in.',
        };
      }
    }

    if (trimmed.toLowerCase() === 'admin' && password === 'admin') {
      const authUser: AuthUser = {
        id: 'admin',
        username: 'admin',
        displayName: 'Admin',
        emailVerified: true,
      };
      localStorage.setItem(SESSION_KEY, JSON.stringify(authUser));
      setUser(authUser);
      setSettings(loadLocalUserSettings(authUser.id));
      return { ok: true };
    }
    return {
      ok: false,
      error: 'Invalid credentials. Use username "admin" and password "admin".',
    };
  };

  const signup = async (email: string, password: string): Promise<AuthResult> => {
    if (!isFirebaseConfigured || !auth) {
      return { ok: false, error: 'Firebase is not configured yet.' };
    }
    const normalizedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@gmail\.com$/i.test(normalizedEmail)) {
      return {
        ok: false,
        error: 'Only Gmail addresses (@gmail.com) are allowed for registration.',
      };
    }
    try {
      const credential = await createUserWithEmailAndPassword(auth, normalizedEmail, password);
      await sendEmailVerification(credential.user);
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Failed to create account.',
      };
    }
  };

  const resendVerificationEmail = async (): Promise<AuthResult> => {
    if (!auth?.currentUser) {
      return { ok: false, error: 'No signed-in user found.' };
    }
    try {
      await sendEmailVerification(auth.currentUser);
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Failed to send verification email.',
      };
    }
  };

  const refreshVerificationStatus = async (): Promise<boolean> => {
    if (!auth?.currentUser) return false;
    await reload(auth.currentUser);
    const verified = auth.currentUser.emailVerified;
    if (verified) {
      setUser((prev) => (prev ? { ...prev, emailVerified: true } : prev));
    }
    return verified;
  };

  const loginWithGoogle = async (): Promise<AuthResult> => {
    if (!isFirebaseConfigured || !auth) {
      return { ok: false, error: 'Firebase is not configured yet.' };
    }
    try {
      await signInWithPopup(auth, googleProvider);
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Google sign-in failed.',
      };
    }
  };

  const logout = async () => {
    if (isFirebaseConfigured && auth) {
      await signOut(auth);
      return;
    }
    localStorage.removeItem(SESSION_KEY);
    setUser(null);
    setSettings(null);
  };

  const updateSettings = async (partial: Partial<UserSettings>) => {
    if (!user) return;
    const base = settings ?? createDefaultUserSettings(user.id);
    const next: UserSettings = { ...base, ...partial, userId: user.id };
    setSettings(next);

    if (isFirebaseConfigured && db) {
      await setDoc(doc(db, 'users', user.id), next, { merge: true });
    } else {
      localStorage.setItem(`${SETTINGS_PREFIX}${user.id}`, JSON.stringify(next));
    }
  };

  const resetOnboarding = async () => {
    if (!user) return;
    const fresh = createDefaultUserSettings(user.id);
    setSettings(fresh);

    if (isFirebaseConfigured && db) {
      await setDoc(doc(db, 'users', user.id), fresh);
    } else {
      localStorage.setItem(`${SETTINGS_PREFIX}${user.id}`, JSON.stringify(fresh));
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        settings,
        loading,
        isFirebaseEnabled: isFirebaseConfigured,
        login,
        signup,
        loginWithGoogle,
        resendVerificationEmail,
        refreshVerificationStatus,
        logout,
        updateSettings,
        resetOnboarding,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
