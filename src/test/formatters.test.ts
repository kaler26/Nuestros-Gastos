import { describe, expect, it } from 'vitest';
import {
  formatDateES,
  formatEuroCents,
  formatMonthLabelES,
  parseEuroInputToCents,
  shiftMonthKey,
} from '../utils/formatters';

describe('formatters - Formato español y precisión monetaria', () => {
  it('formatea importes en euros con separador de miles y coma decimal', () => {
    expect(formatEuroCents(0)).toBe('0,00 €');
    expect(formatEuroCents(500)).toBe('5,00 €');
    expect(formatEuroCents(1250)).toBe('12,50 €');
    expect(formatEuroCents(100000)).toBe('1.000,00 €');
    expect(formatEuroCents(123456)).toBe('1.234,56 €');
    expect(formatEuroCents(-4590)).toBe('-45,90 €');
    expect(formatEuroCents(4590, { showSign: true })).toBe('+45,90 €');
  });

  it('convierte entradas de texto a céntimos enteros sin errores de coma flotante', () => {
    expect(parseEuroInputToCents('19,99')).toBe(1999);
    expect(parseEuroInputToCents('19.99')).toBe(1999);
    expect(parseEuroInputToCents('1.234,56')).toBe(123456);
    expect(parseEuroInputToCents('80')).toBe(8000);
    expect(parseEuroInputToCents('0')).toBeNull();
    expect(parseEuroInputToCents('-10')).toBeNull();
    expect(parseEuroInputToCents('abc')).toBeNull();
  });

  it('formatea fechas YYYY-MM-DD a DD/MM/AAAA sin desplazamiento horario', () => {
    expect(formatDateES('2026-12-07')).toBe('07/12/2026');
    expect(formatDateES('2026-01-01')).toBe('01/01/2026');
  });

  it('navega entre meses correctamente incluso cambiando de año', () => {
    expect(shiftMonthKey('2026-01', -1)).toBe('2025-12');
    expect(shiftMonthKey('2026-12', 1)).toBe('2027-01');
    expect(formatMonthLabelES('2026-12')).toBe('Diciembre 2026');
  });
});
