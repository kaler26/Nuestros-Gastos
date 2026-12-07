/**
 * CONFIGURACIÓN DE LAS DOS CUENTAS GMAIL AUTORIZADAS
 * --------------------------------------------------
 * Introduce las dos direcciones Gmail de la pareja en tu archivo `.env`
 * (variables VITE_ALLOWED_EMAIL_1 y VITE_ALLOWED_EMAIL_2) o en los
 * secretos/variables de GitHub Actions.
 *
 * IMPORTANTE:
 * 1. Esta lista blanca en el frontend sirve para dar una respuesta inmediata
 *    y rechazar cuentas no autorizadas en la interfaz.
 * 2. La seguridad REAL está en `firestore.rules`, vinculada a los UID de
 *    Firebase Authentication y a los correos verificados. Debes configurar
 *    también las dos cuentas y sus UID en `firestore.rules`.
 */

function normalizeEmail(email: string | undefined): string {
  return (email ?? '').trim().toLowerCase();
}

const DEFAULT_ALLOWED_EMAIL_1 = 'dumber.wow@gmail.com';
const DEFAULT_ALLOWED_EMAIL_2 = 'laura.lmp94@gmail.com';

const rawEmail1 = normalizeEmail(
  import.meta.env.VITE_ALLOWED_EMAIL_1 || DEFAULT_ALLOWED_EMAIL_1
);
const rawEmail2 = normalizeEmail(
  import.meta.env.VITE_ALLOWED_EMAIL_2 || DEFAULT_ALLOWED_EMAIL_2
);

export const ALLOWED_EMAILS: readonly string[] = [rawEmail1, rawEmail2].filter(
  (email) => email.length > 0 && email.includes('@')
);

export const COUPLE_ID: string =
  (import.meta.env.VITE_COUPLE_ID ?? '').trim() || 'main';

export function isWhitelistConfigured(): boolean {
  return ALLOWED_EMAILS.length === 2 && ALLOWED_EMAILS[0] !== ALLOWED_EMAILS[1];
}

export function isEmailAuthorized(email: string | null | undefined, emailVerified = true): boolean {
  if (!email || !emailVerified) return false;
  if (!isWhitelistConfigured()) return false;
  const normalized = normalizeEmail(email);
  return ALLOWED_EMAILS.includes(normalized);
}
