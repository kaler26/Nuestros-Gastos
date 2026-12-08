export interface PersonalCategoryMeta {
  id: string;
  name: string;
  icon: string;
  color: string;
}

export const PERSONAL_INCOME_CATEGORIES: readonly PersonalCategoryMeta[] = [
  {
    id: 'inc_nomina',
    name: 'Nómina',
    icon: 'briefcase',
    color: '#10B981',
  },
  {
    id: 'inc_extra',
    name: 'Extra / Bonus',
    icon: 'sparkles',
    color: '#8B5CF6',
  },
  {
    id: 'inc_reembolso',
    name: 'Reembolso',
    icon: 'wallet',
    color: '#0EA5E9',
  },
  {
    id: 'inc_inversion',
    name: 'Inversiones',
    icon: 'trending-up',
    color: '#14B8A6',
  },
  {
    id: 'inc_otros',
    name: 'Otros ingresos',
    icon: 'circle-ellipsis',
    color: '#64748B',
  },
] as const;

export const PERSONAL_EXPENSE_CATEGORIES: readonly PersonalCategoryMeta[] = [
  {
    id: 'per_suscripciones',
    name: 'Móvil y suscripciones',
    icon: 'repeat',
    color: '#6366F1',
  },
  {
    id: 'per_ocio',
    name: 'Ocio y caprichos',
    icon: 'coffee',
    color: '#F59E0B',
  },
  {
    id: 'per_ropa',
    name: 'Ropa y calzado',
    icon: 'shirt',
    color: '#EC4899',
  },
  {
    id: 'per_salud',
    name: 'Salud y deporte',
    icon: 'dumbbell',
    color: '#EF4444',
  },
  {
    id: 'per_transporte',
    name: 'Transporte propio',
    icon: 'car',
    color: '#3B82F6',
  },
  {
    id: 'per_seguros',
    name: 'Seguros y bancos',
    icon: 'shield',
    color: '#0EA5E9',
  },
  {
    id: 'per_formacion',
    name: 'Formación',
    icon: 'graduation-cap',
    color: '#8B5CF6',
  },
  {
    id: 'per_ahorro',
    name: 'Ahorro e inversión',
    icon: 'piggy-bank',
    color: '#A78BFA',
  },
  {
    id: 'per_regalos',
    name: 'Regalos',
    icon: 'gift',
    color: '#F97316',
  },
  {
    id: 'per_otros',
    name: 'Otros propios',
    icon: 'circle-ellipsis',
    color: '#64748B',
  },
] as const;

const FIXED_SHARED_SLUGS = [
  'vivienda',
  'suministros',
  'telecom',
  'suscripciones',
] as const;

/**
 * Clasifica los gastos compartidos del hogar en Fijos (alquiler/hipoteca,
 * luz/agua/gas, internet/teléfono, suscripciones) o Variables (resto).
 */
export function classifySharedCategoryCostType(
  categoryId: string | null
): 'fixed' | 'variable' {
  if (!categoryId) return 'variable';
  for (const slug of FIXED_SHARED_SLUGS) {
    if (categoryId === slug || categoryId.endsWith(`_${slug}`)) {
      return 'fixed';
    }
  }
  return 'variable';
}

export function getPersonalCategoryMeta(
  categoryId: string
): PersonalCategoryMeta | undefined {
  return (
    PERSONAL_INCOME_CATEGORIES.find((c) => c.id === categoryId) ??
    PERSONAL_EXPENSE_CATEGORIES.find((c) => c.id === categoryId)
  );
}
