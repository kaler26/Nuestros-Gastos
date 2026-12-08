import {
  Baby,
  BookOpen,
  Briefcase,
  Car,
  CircleEllipsis,
  Coffee,
  Dumbbell,
  Film,
  Gift,
  GraduationCap,
  HeartPulse,
  Home,
  KeyRound,
  PawPrint,
  PiggyBank,
  Plane,
  Repeat,
  Shield,
  Shirt,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  TrendingUp,
  Utensils,
  Wallet,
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
  briefcase: Briefcase,
  wallet: Wallet,
  'trending-up': TrendingUp,
  sparkles: Sparkles,
  shirt: Shirt,
  shield: Shield,
  'graduation-cap': GraduationCap,
  'piggy-bank': PiggyBank,
  'circle-ellipsis': CircleEllipsis,
};

interface CategoryIconProps extends LucideProps {
  name: string;
}

export function CategoryIcon({ name, ...props }: CategoryIconProps) {
  const Icon = ICON_MAP[name] ?? CircleEllipsis;
  return <Icon {...props} />;
}
