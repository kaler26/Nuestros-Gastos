export interface DefaultCategorySeed {
  id: string;
  name: string;
  icon: string;
  color: string;
  order: number;
}

export const DEFAULT_CATEGORIES: readonly DefaultCategorySeed[] = [
  {
    id: 'alimentacion',
    name: 'Alimentación y supermercado',
    icon: 'shopping-cart',
    color: '#059669',
    order: 1,
  },
  {
    id: 'restaurantes',
    name: 'Restaurantes y ocio',
    icon: 'utensils',
    color: '#F59E0B',
    order: 2,
  },
  {
    id: 'transporte',
    name: 'Gasolina y transporte',
    icon: 'car',
    color: '#3B82F6',
    order: 3,
  },
  {
    id: 'hogar',
    name: 'Hogar',
    icon: 'home',
    color: '#8B5CF6',
    order: 4,
  },
  {
    id: 'vivienda',
    name: 'Alquiler e hipoteca',
    icon: 'key-round',
    color: '#0EA5E9',
    order: 5,
  },
  {
    id: 'suministros',
    name: 'Luz, agua y gas',
    icon: 'zap',
    color: '#EAB308',
    order: 6,
  },
  {
    id: 'telecom',
    name: 'Internet y teléfono',
    icon: 'wifi',
    color: '#06B6D4',
    order: 7,
  },
  {
    id: 'suscripciones',
    name: 'Suscripciones',
    icon: 'repeat',
    color: '#6366F1',
    order: 8,
  },
  {
    id: 'viajes',
    name: 'Viajes',
    icon: 'plane',
    color: '#EC4899',
    order: 9,
  },
  {
    id: 'mascotas',
    name: 'Mascotas',
    icon: 'paw-print',
    color: '#F97316',
    order: 10,
  },
  {
    id: 'salud',
    name: 'Salud y farmacia',
    icon: 'heart-pulse',
    color: '#EF4444',
    order: 11,
  },
  {
    id: 'compras',
    name: 'Compras',
    icon: 'shopping-bag',
    color: '#14B8A6',
    order: 12,
  },
  {
    id: 'otros',
    name: 'Otros',
    icon: 'circle-ellipsis',
    color: '#64748B',
    order: 13,
  },
] as const;

export const CATEGORY_ICON_OPTIONS = [
  'shopping-cart',
  'utensils',
  'car',
  'home',
  'key-round',
  'zap',
  'wifi',
  'repeat',
  'plane',
  'paw-print',
  'heart-pulse',
  'shopping-bag',
  'coffee',
  'gift',
  'baby',
  'dumbbell',
  'film',
  'book-open',
  'wrench',
  'circle-ellipsis',
] as const;

export const CATEGORY_COLOR_OPTIONS = [
  '#059669',
  '#10B981',
  '#0EA5E9',
  '#3B82F6',
  '#6366F1',
  '#8B5CF6',
  '#EC4899',
  '#EF4444',
  '#F97316',
  '#F59E0B',
  '#EAB308',
  '#14B8A6',
  '#06B6D4',
  '#64748B',
] as const;
