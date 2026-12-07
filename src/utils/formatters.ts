const SPANISH_MONTHS = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
] as const;

const SPANISH_MONTHS_SHORT = [
  'Ene',
  'Feb',
  'Mar',
  'Abr',
  'May',
  'Jun',
  'Jul',
  'Ago',
  'Sep',
  'Oct',
  'Nov',
  'Dic',
] as const;

/**
 * Formatea céntimos enteros en formato español estricto: `1.234,56 €`.
 * Garantiza separador de miles incluso con 4 dígitos (`1.000,00 €`).
 */
export function formatEuroCents(
  cents: number,
  options?: { showSign?: boolean }
): string {
  const safeCents = Number.isFinite(cents) ? Math.round(cents) : 0;
  const isNegative = safeCents < 0;
  const absCents = Math.abs(safeCents);

  const whole = Math.floor(absCents / 100);
  const decimals = absCents % 100;

  const wholeStr = whole.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const decStr = decimals.toString().padStart(2, '0');

  let prefix = '';
  if (isNegative) {
    prefix = '-';
  } else if (options?.showSign && safeCents > 0) {
    prefix = '+';
  }

  return `${prefix}${wholeStr},${decStr} €`;
}

/**
 * Convierte un texto introducido por el usuario (ej. "12,50", "1.234,56", "12.5")
 * a céntimos enteros sin errores de coma flotante.
 * Devuelve null si no es válido o <= 0.
 */
export function parseEuroInputToCents(raw: string): number | null {
  const cleaned = raw.trim().replace(/\s+/g, '').replace(/€/g, '');
  if (!cleaned) return null;

  // Rechazar signos negativos o caracteres no permitidos
  if (/[^0-9.,]/.test(cleaned)) return null;

  let normalized = cleaned;
  const hasComma = cleaned.includes(',');
  const hasDot = cleaned.includes('.');

  if (hasComma && hasDot) {
    // Formato español "1.234,56" -> quitar puntos de miles y cambiar coma por punto
    const lastComma = cleaned.lastIndexOf(',');
    const lastDot = cleaned.lastIndexOf('.');
    if (lastComma > lastDot) {
      normalized = cleaned.replace(/\./g, '').replace(',', '.');
    } else {
      // Formato inglés "1,234.56"
      normalized = cleaned.replace(/,/g, '');
    }
  } else if (hasComma) {
    const parts = cleaned.split(',');
    if (parts.length > 2) return null;
    normalized = cleaned.replace(',', '.');
  } else if (hasDot) {
    const parts = cleaned.split('.');
    if (parts.length > 2) {
      // Varios puntos como separador de miles "1.000.000"
      normalized = cleaned.replace(/\./g, '');
    } else if (parts[1] && parts[1].length === 3 && parts[0].length >= 1) {
      // Ambigüedad "1.000": si tiene exactamente 3 decimales podría ser miles,
      // pero en inputs numéricos de móvil "12.5" o "12.50" tiene 1 o 2 decimales.
      // Aceptamos 1-2 decimales como decimal, >2 solo si es separador de miles exacto.
      normalized = cleaned.replace(/\./g, '');
    }
  }

  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) {
    return null;
  }

  const [intPart, decPart = ''] = normalized.split('.');
  const cents = Number(intPart) * 100 + Number(decPart.padEnd(2, '0'));

  if (!Number.isSafeInteger(cents) || cents <= 0 || cents > 100_000_000) {
    return null;
  }

  return cents;
}

export function centsToInputString(cents: number): string {
  const abs = Math.abs(Math.round(cents));
  const whole = Math.floor(abs / 100);
  const dec = (abs % 100).toString().padStart(2, '0');
  return `${whole},${dec}`;
}

/**
 * Devuelve la fecha local actual como YYYY-MM-DD sin desplazamiento UTC.
 */
export function getTodayDateString(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getCurrentMonthKey(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function getMonthKeyFromDate(dateStr: string): string {
  return dateStr.slice(0, 7);
}

/**
 * Convierte YYYY-MM-DD a DD/MM/AAAA sin pasar por Date UTC.
 */
export function formatDateES(dateStr: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!match) return dateStr;
  return `${match[3]}/${match[2]}/${match[1]}`;
}

export function formatMonthLabelES(monthKey: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(monthKey);
  if (!match) return monthKey;
  const year = Number(match[1]);
  const monthIdx = Number(match[2]) - 1;
  const monthName = SPANISH_MONTHS[monthIdx] ?? match[2];
  return `${monthName} ${year}`;
}

export function formatMonthShortES(monthKey: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(monthKey);
  if (!match) return monthKey;
  const yearShort = match[1].slice(2);
  const monthIdx = Number(match[2]) - 1;
  const monthName = SPANISH_MONTHS_SHORT[monthIdx] ?? match[2];
  return `${monthName} ${yearShort}`;
}

export function shiftMonthKey(monthKey: string, deltaMonths: number): string {
  const match = /^(\d{4})-(\d{2})$/.exec(monthKey);
  if (!match) return monthKey;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const target = new Date(year, month + deltaMonths, 1);
  return getCurrentMonthKey(target);
}

export function getEndOfMonthDate(monthKey: string): string {
  return `${monthKey}-31`;
}

export function getUserInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}
