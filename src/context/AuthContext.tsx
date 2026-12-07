import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signOut,
  type User,
} from 'firebase/auth';
import {
  COUPLE_ID,
  isEmailAuthorized,
  isWhitelistConfigured,
} from '../config/coupleConfig';
import {
  auth,
  createGoogleProvider,
  isFirebaseConfigured,
} from '../lib/firebase';
import { ensureUserAndCoupleWorkspace } from '../services/firestoreService';

export type AuthStatus =
  | 'loading'
  | 'unconfigured'
  | 'unauthenticated'
  | 'denied'
  | 'authenticated';

interface AuthContextValue {
  status: AuthStatus;
  user: User | null;
  deniedEmail: string | null;
  authError: string | null;
  backendRuleError: { message: string; uid: string } | null;
  signingIn: boolean;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  retryWorkspaceSetup: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>(() => {
    if (!isFirebaseConfigured() || !isWhitelistConfigured()) {
      return 'unconfigured';
    }
    return 'loading';
  });
  const [user, setUser] = useState<User | null>(null);
  const [deniedEmail, setDeniedEmail] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [backendRuleError, setBackendRuleError] = useState<{
    message: string;
    uid: string;
  } | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  const initializeAuthorizedUser = useCallback(async (fbUser: User) => {
    setBackendRuleError(null);
    try {
      await ensureUserAndCoupleWorkspace(fbUser, COUPLE_ID);
      setUser(fbUser);
      setStatus('authenticated');
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'permission-denied') {
        // El correo está en la lista blanca local, pero Firestore Rules aún no incluye su UID
        setUser(fbUser);
        setStatus('authenticated');
        setBackendRuleError({
          message:
            'Tu cuenta Gmail está autorizada en la app, pero las reglas de seguridad de Firestore todavía no tienen configurado este UID.',
          uid: fbUser.uid,
        });
      } else {
        setUser(fbUser);
        setStatus('authenticated');
        setAuthError(
          err instanceof Error
            ? err.message
            : 'No se pudo inicializar el espacio compartido.'
        );
      }
    }
  }, []);

  useEffect(() => {
    if (!auth || !isFirebaseConfigured() || !isWhitelistConfigured()) {
      setStatus('unconfigured');
      return;
    }

    // Procesar resultado si volvió de signInWithRedirect en navegadores móviles
    void getRedirectResult(auth).catch((err) => {
      const code = (err as { code?: string })?.code;
      if (code && code !== 'auth/popup-closed-by-user') {
        setAuthError('No se pudo completar el inicio de sesión con Google.');
      }
    });

    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setUser(null);
        setBackendRuleError(null);
        setStatus((prev) => (prev === 'denied' ? 'denied' : 'unauthenticated'));
        return;
      }

      if (!isEmailAuthorized(fbUser.email, fbUser.emailVerified)) {
        const rejectedEmail = fbUser.email ?? 'desconocida';
        setDeniedEmail(rejectedEmail);
        setUser(null);
        setBackendRuleError(null);
        setStatus('denied');
        await signOut(auth!);
        return;
      }

      setDeniedEmail(null);
      setAuthError(null);
      await initializeAuthorizedUser(fbUser);
    });

    return () => unsubscribe();
  }, [initializeAuthorizedUser]);

  const signInWithGoogle = useCallback(async () => {
    if (!auth) return;
    setSigningIn(true);
    setAuthError(null);
    setDeniedEmail(null);

    try {
      const provider = createGoogleProvider();
      await signInWithPopup(auth, provider);
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      if (
        code === 'auth/popup-blocked' ||
        code === 'auth/operation-not-supported-in-this-environment'
      ) {
        try {
          await signInWithRedirect(auth, createGoogleProvider());
          return;
        } catch {
          setAuthError(
            'El navegador bloqueó la ventana de Google. Permite ventanas emergentes e inténtalo de nuevo.'
          );
        }
      } else if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setAuthError('Inicio de sesión cancelado.');
      } else if (code === 'auth/network-request-failed') {
        setAuthError('Sin conexión a internet. Comprueba tu red.');
      } else if (code === 'auth/unauthorized-domain') {
        setAuthError(
          'Este dominio no está autorizado en Firebase Authentication (Authorized domains).'
        );
      } else {
        setAuthError('Error al iniciar sesión con Google. Inténtalo de nuevo.');
      }
    } finally {
      setSigningIn(false);
    }
  }, []);

  const logout = useCallback(async () => {
    setUser(null);
    setBackendRuleError(null);
    setDeniedEmail(null);
    setAuthError(null);
    setStatus('unauthenticated');
    if (auth) {
      await signOut(auth);
    }
  }, []);

  const retryWorkspaceSetup = useCallback(async () => {
    if (!user) return;
    await initializeAuthorizedUser(user);
  }, [user, initializeAuthorizedUser]);

  return (
    <AuthContext.Provider
      value={{
        status,
        user,
        deniedEmail,
        authError,
        backendRuleError,
        signingIn,
        signInWithGoogle,
        logout,
        retryWorkspaceSetup,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return ctx;
}
