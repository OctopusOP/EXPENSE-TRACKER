import type { CurrencyCode, PaymentMethod } from '../types';

export interface CategoryMeta {
  name: string;
  color: string;
  bgLight: string;
  bgDark: string;
  icon: string;
}

export const EXPENSE_CATEGORIES: CategoryMeta[] = [
  { name: 'Housing', color: '#0F766E', bgLight: '#CCFBF1', bgDark: 'rgba(15, 118, 110, 0.2)', icon: 'Home' },
  { name: 'Food & Dining', color: '#D97706', bgLight: '#FEF3C7', bgDark: 'rgba(217, 119, 6, 0.2)', icon: 'Utensils' },
  { name: 'Transportation', color: '#2563EB', bgLight: '#DBEAFE', bgDark: 'rgba(37, 99, 235, 0.2)', icon: 'Car' },
  { name: 'Utilities', color: '#475569', bgLight: '#E2E8F0', bgDark: 'rgba(100, 116, 139, 0.22)', icon: 'Zap' },
  { name: 'Healthcare', color: '#DC2626', bgLight: '#FEE2E2', bgDark: 'rgba(220, 38, 38, 0.2)', icon: 'HeartPulse' },
  { name: 'Shopping', color: '#DB2777', bgLight: '#FCE7F3', bgDark: 'rgba(219, 39, 119, 0.2)', icon: 'ShoppingBag' },
  { name: 'Entertainment', color: '#0284C7', bgLight: '#E0F2FE', bgDark: 'rgba(2, 132, 199, 0.2)', icon: 'Film' },
  { name: 'Subscriptions', color: '#65A30D', bgLight: '#ECFCCB', bgDark: 'rgba(101, 163, 13, 0.2)', icon: 'Repeat' },
  { name: 'Travel', color: '#EA580C', bgLight: '#FFEDD5', bgDark: 'rgba(234, 88, 12, 0.2)', icon: 'Plane' },
  { name: 'Education', color: '#0D9488', bgLight: '#CCFBF1', bgDark: 'rgba(13, 148, 136, 0.2)', icon: 'GraduationCap' },
  { name: 'Other', color: '#64748B', bgLight: '#F1F5F9', bgDark: 'rgba(100, 116, 139, 0.22)', icon: 'Tag' },
];

export const INCOME_CATEGORIES: CategoryMeta[] = [
  { name: 'Salary', color: '#059669', bgLight: '#D1FAE5', bgDark: 'rgba(5, 150, 105, 0.2)', icon: 'Briefcase' },
  { name: 'Freelance', color: '#0D9488', bgLight: '#CCFBF1', bgDark: 'rgba(13, 148, 136, 0.2)', icon: 'Laptop' },
  { name: 'Investments', color: '#2563EB', bgLight: '#DBEAFE', bgDark: 'rgba(37, 99, 235, 0.2)', icon: 'TrendingUp' },
  { name: 'Rental', color: '#D97706', bgLight: '#FEF3C7', bgDark: 'rgba(217, 119, 6, 0.2)', icon: 'Building2' },
  { name: 'Refunds', color: '#0284C7', bgLight: '#E0F2FE', bgDark: 'rgba(2, 132, 199, 0.2)', icon: 'RotateCcw' },
  { name: 'Bonus', color: '#16A34A', bgLight: '#DCFCE7', bgDark: 'rgba(22, 163, 74, 0.2)', icon: 'Award' },
  { name: 'Other Income', color: '#64748B', bgLight: '#F1F5F9', bgDark: 'rgba(100, 116, 139, 0.22)', icon: 'PlusCircle' },
];

export const ALL_CATEGORIES: CategoryMeta[] = [...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES];

export function getCategoryMeta(name: string): CategoryMeta {
  return (
    ALL_CATEGORIES.find((c) => c.name === name) ?? {
      name,
      color: '#64748B',
      bgLight: '#F1F5F9',
      bgDark: 'rgba(100, 116, 139, 0.22)',
      icon: 'Tag',
    }
  );
}

export const PAYMENT_METHODS: PaymentMethod[] = [
  'Card',
  'Bank Transfer',
  'UPI',
  'Cash',
  'Wallet',
];

export const CURRENCIES: { code: CurrencyCode; symbol: string; label: string; locale: string }[] = [
  { code: 'USD', symbol: '$', label: 'US Dollar (USD)', locale: 'en-US' },
  { code: 'INR', symbol: '₹', label: 'Indian Rupee (INR)', locale: 'en-IN' },
  { code: 'EUR', symbol: '€', label: 'Euro (EUR)', locale: 'de-DE' },
  { code: 'GBP', symbol: '£', label: 'British Pound (GBP)', locale: 'en-GB' },
  { code: 'JPY', symbol: '¥', label: 'Japanese Yen (JPY)', locale: 'ja-JP' },
];
