import {
  Baby,
  BookOpen,
  Car,
  CircleEllipsis,
  Coffee,
  Dumbbell,
  Film,
  Gift,
  HeartPulse,
  Home,
  KeyRound,
  PawPrint,
  Plane,
  Repeat,
  ShoppingBag,
  ShoppingCart,
  Utensils,
  Wifi,
  Wrench,
  Zap,
  type LucideProps,
} from 'lucide-react';

const ICON_MAP: Record<string, React.ComponentType<LucideProps>> = {
  'shopping-cart': ShoppingCart,
  utensils: Utensils,
  car: Car,
  home: Home,
  'key-round': KeyRound,
  zap: Zap,
  wifi: Wifi,
  repeat: Repeat,
  plane: Plane,
  'paw-print': PawPrint,
  'heart-pulse': HeartPulse,
  'shopping-bag': ShoppingBag,
  coffee: Coffee,
  gift: Gift,
  baby: Baby,
  dumbbell: Dumbbell,
  film: Film,
  'book-open': BookOpen,
  wrench: Wrench,
  'circle-ellipsis': CircleEllipsis,
};

interface CategoryIconProps extends LucideProps {
  name: string;
}

export function CategoryIcon({ name, ...props }: CategoryIconProps) {
  const Icon = ICON_MAP[name] ?? CircleEllipsis;
  return <Icon {...props} />;
}
