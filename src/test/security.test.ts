import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';

describe('Restricción de acceso y reglas de seguridad Firestore', () => {
  it('autoriza únicamente los dos correos verificados de la lista blanca', async () => {
    vi.stubEnv('VITE_ALLOWED_EMAIL_1', 'persona.uno@gmail.com');
    vi.stubEnv('VITE_ALLOWED_EMAIL_2', 'Persona.Dos@gmail.com');
    vi.resetModules();

    const { isEmailAuthorized, isWhitelistConfigured, ALLOWED_EMAILS } =
      await import('../config/coupleConfig');

    expect(isWhitelistConfigured()).toBe(true);
    expect(ALLOWED_EMAILS).toEqual([
      'persona.uno@gmail.com',
      'persona.dos@gmail.com',
    ]);
    expect(isEmailAuthorized('PERSONA.UNO@gmail.com', true)).toBe(true);
    expect(isEmailAuthorized('persona.dos@gmail.com', true)).toBe(true);
    // Rechaza correo no verificado aunque coincida
    expect(isEmailAuthorized('persona.uno@gmail.com', false)).toBe(false);
    // Rechaza tercera cuenta
    expect(isEmailAuthorized('intruso@gmail.com', true)).toBe(false);

    vi.unstubAllEnvs();
  });

  it('no considera configurada la lista blanca si faltan correos o están duplicados', async () => {
    vi.stubEnv('VITE_ALLOWED_EMAIL_1', 'uno@gmail.com');
    vi.stubEnv('VITE_ALLOWED_EMAIL_2', 'uno@gmail.com');
    vi.resetModules();

    const { isWhitelistConfigured, isEmailAuthorized } = await import(
      '../config/coupleConfig'
    );
    expect(isWhitelistConfigured()).toBe(false);
    expect(isEmailAuthorized('uno@gmail.com', true)).toBe(false);

    vi.unstubAllEnvs();
  });

  it('firestore.rules protege todas las colecciones por UID, email verificado, pertenencia y validación estricta', () => {
    const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
    const rules = fs.readFileSync(rulesPath, 'utf8');

    expect(rules).toContain("rules_version = '2';");
    expect(rules).toContain('function authorizedUids()');
    expect(rules).toContain('function authorizedEmails()');
    expect(rules).toContain('dumber.wow@gmail.com');
    expect(rules).toContain('laura.lmp94@gmail.com');
    expect(rules).toContain('48wL1XbiNhhLwlqX2tng7zdZMGI3');
    expect(rules).toContain('8tuGeqYsnyPXy5v0EHdwHrVuFN22');
    expect(rules).not.toContain('REEMPLAZAR_CON_UID');
    expect(rules).toContain('request.auth.uid in authorizedUids()');
    expect(rules).toContain('request.auth.token.email_verified == true');
    expect(rules).toContain('request.auth.token.email.lower() in authorizedEmails()');
    expect(rules).toContain('allow read: if isAuthorizedUser();');
    expect(rules).toContain('match /personal_movements/{movementId}');
    expect(rules).toContain('resource.data.ownerUid == request.auth.uid');
    expect(rules).toContain('request.resource.data.ownerUid == request.auth.uid');
    expect(rules).toContain('function isCoupleMember(coupleId)');
    expect(rules).toContain('function isValidExpense(data, expenseId)');
    expect(rules).toContain('function isValidSettlement(data, settlementId)');
    expect(rules).toContain('value is int && value > 0');
    expect(rules).toContain('allow delete: if false;');
    expect(rules).toContain('allow read, write: if false;');
  });
});
