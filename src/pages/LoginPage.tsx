import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Lock,
  LogOut,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { AppLogo } from '../components/AppLogo';
import { isWhitelistConfigured } from '../config/coupleConfig';
import { isFirebaseConfigured } from '../lib/firebase';

export function LoginPage() {
  const {
    status,
    deniedEmail,
    authError,
    backendRuleError,
    signingIn,
    signInWithGoogle,
    logout,
    retryWorkspaceSetup,
  } = useAuth();

  const [copied, setCopied] = useState(false);

  const isInAppBrowser =
    typeof navigator !== 'undefined' &&
    /WhatsApp|Instagram|FBAN|FBAV|Line\/|Telegram/i.test(navigator.userAgent);

  const handleCopyUid = async (uid: string) => {
    try {
      await navigator.clipboard.writeText(uid);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignorar si clipboard no está disponible
    }
  };

  if (status === 'unconfigured') {
    const firebaseOk = isFirebaseConfigured();
    const whitelistOk = isWhitelistConfigured();

    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-[#f6f8f7] p-4 dark:bg-[#090d16]">
        <div className="w-full max-w-md rounded-3xl border border-amber-200 bg-white p-6 shadow-xl dark:border-amber-900/50 dark:bg-slate-900">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-400">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            Configuración pendiente
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            Completa las variables de entorno en tu archivo{' '}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs dark:bg-slate-800">
              .env
            </code>{' '}
            (o en GitHub Actions) antes de iniciar sesión:
          </p>

          <ul className="mt-4 space-y-2.5 text-xs">
            <li
              className={`rounded-2xl border p-3 ${
                firebaseOk
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200'
                  : 'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-200'
              }`}
            >
              <strong>1. Credenciales públicas de Firebase:</strong>{' '}
              {firebaseOk
                ? 'Configurado correctamente'
                : 'Faltan VITE_FIREBASE_API_KEY, AUTH_DOMAIN, PROJECT_ID o APP_ID'}
            </li>
            <li
              className={`rounded-2xl border p-3 ${
                whitelistOk
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200'
                  : 'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-200'
              }`}
            >
              <strong>2. Dos cuentas Gmail autorizadas:</strong>{' '}
              {whitelistOk
                ? 'Configuradas dos cuentas distintas'
                : 'Debes definir VITE_ALLOWED_EMAIL_1 y VITE_ALLOWED_EMAIL_2 (dos Gmail distintos)'}
            </li>
          </ul>
          <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
            Consulta el archivo <code>README.md</code> para seguir los pasos de
            Firebase y GitHub Pages.
          </p>
        </div>
      </div>
    );
  }

  if (backendRuleError) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-[#f6f8f7] p-4 dark:bg-[#090d16]">
        <div className="w-full max-w-md rounded-3xl border border-amber-200 bg-white p-6 shadow-xl dark:border-amber-900/50 dark:bg-slate-900">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-400">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            Falta autorizar tu UID en Firestore
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            {backendRuleError.message}
          </p>

          <div className="mt-4 rounded-2xl bg-slate-100 p-3.5 dark:bg-slate-800">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Tu UID de Firebase Authentication
            </div>
            <div className="mt-1 flex items-center justify-between gap-2">
              <code className="break-all text-xs font-bold text-slate-900 dark:text-slate-100">
                {backendRuleError.uid}
              </code>
              <button
                type="button"
                onClick={() => void handleCopyUid(backendRuleError.uid)}
                className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 shadow-xs dark:bg-slate-700 dark:text-slate-100"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    Copiado
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copiar
                  </>
                )}
              </button>
            </div>
          </div>

          <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
            Añade los dos UID y correos en <code>firestore.rules</code> y
            publica las reglas en Firebase Console o con{' '}
            <code>firebase deploy --only firestore:rules</code>.
          </p>

          <div className="mt-5 flex gap-2">
            <button
              type="button"
              onClick={() => void retryWorkspaceSetup()}
              className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-emerald-600 py-3 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              <RefreshCw className="h-4 w-4" />
              Reintentar
            </button>
            <button
              type="button"
              onClick={() => void logout()}
              className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
            >
              <LogOut className="h-4 w-4" />
              Salir
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-gradient-to-b from-emerald-50/80 via-[#f6f8f7] to-slate-100 p-5 dark:from-emerald-950/25 dark:via-[#090d16] dark:to-[#090d16]">
      <div className="w-full max-w-sm rounded-3xl border border-slate-200/80 bg-white p-7 shadow-xl shadow-slate-900/5 dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-emerald-600 to-emerald-700 text-white shadow-lg shadow-emerald-600/30">
          <AppLogo className="h-10 w-10" />
        </div>

        <h1 className="text-center text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Nuestros Gastos
        </h1>
        <p className="mt-2 text-center text-sm text-slate-500 dark:text-slate-400">
          Gestión privada de gastos compartidos en pareja
        </p>

        <div className="mt-6 flex items-center gap-2.5 rounded-2xl bg-emerald-50/80 px-3.5 py-3 text-xs text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
          <Lock className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <span>
            Acceso exclusivo para las dos cuentas Gmail autorizadas del hogar.
          </span>
        </div>

        {isInAppBrowser && (
          <div className="mt-3 rounded-2xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
            Parece que abriste este enlace desde una app (WhatsApp/Instagram).
            Para iniciar sesión con Google sin bloqueos, ábrelo en{' '}
            <strong>Chrome</strong> o <strong>Safari</strong>.
          </div>
        )}

        {status === 'denied' && (
          <div
            role="alert"
            className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
          >
            <div className="flex items-start gap-2">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
              <div>
                <p className="font-bold">Acceso denegado</p>
                <p className="mt-1">
                  La cuenta <strong>{deniedEmail}</strong> no está autorizada
                  para acceder a este espacio privado.
                </p>
              </div>
            </div>
          </div>
        )}

        {authError && (
          <div
            role="alert"
            className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
          >
            {authError}
          </div>
        )}

        <button
          type="button"
          disabled={signingIn}
          onClick={() => void signInWithGoogle()}
          className="mt-6 flex w-full items-center justify-center gap-3 rounded-2xl bg-slate-900 px-5 py-4 text-sm font-semibold text-white shadow-md transition hover:bg-slate-800 active:scale-[0.99] disabled:opacity-60 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100"
        >
          <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
            />
          </svg>
          {signingIn ? 'Conectando con Google...' : 'Continuar con Google'}
        </button>

        <div className="mt-5 flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
          <span>Protegido con Firebase Auth y Firestore Rules</span>
        </div>
      </div>
    </div>
  );
}
