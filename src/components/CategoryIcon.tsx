import {
  Award,
  Briefcase,
  Building2,
  Car,
  Film,
  GraduationCap,
  HeartPulse,
  Home,
  Laptop,
  Plane,
  PlusCircle,
  Repeat,
  RotateCcw,
  ShoppingBag,
  Tag,
  TrendingUp,
  Utensils,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { getCategoryMeta } from '../constants/categories';
import type { ThemeMode } from '../types';

const ICON_MAP: Record<string, LucideIcon> = {
  Home,
  Utensils,
  Car,
  Zap,
  HeartPulse,
  ShoppingBag,
  Film,
  Repeat,
  Plane,
  GraduationCap,
  Tag,
  Briefcase,
  Laptop,
  TrendingUp,
  Building2,
  RotateCcw,
  Award,
  PlusCircle,
};

interface Props {
  category: string;
  theme: ThemeMode;
  size?: number;
}

export function CategoryIcon({ category, theme, size = 18 }: Props) {
  const meta = getCategoryMeta(category);
  const Icon = ICON_MAP[meta.icon] ?? Tag;
  return (
    <div
      className="cat-icon-box"
      style={{
        background: theme === 'dark' ? meta.bgDark : meta.bgLight,
        color: theme === 'dark' ? `color-mix(in srgb, ${meta.color} 55%, white)` : meta.color,
      }}
      aria-hidden="true"
    >
      <Icon size={size} strokeWidth={2} />
    </div>
  );
}
