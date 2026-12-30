import { Category } from '@prisma/client';

export const CATEGORY_THEMES: Record<
  Category,
  { label: string; gradient: string; accent: string; badge: string }
> = {
  CAFE: {
    label: 'Cafe',
    gradient: 'from-amber-900 via-stone-900 to-neutral-950',
    accent: 'text-amber-400',
    badge: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
  },
  SALON: {
    label: 'Salon',
    gradient: 'from-indigo-950 via-purple-950 to-slate-950',
    accent: 'text-purple-400',
    badge: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
  },
  GYM: {
    label: 'Gym',
    gradient: 'from-emerald-950 via-teal-950 to-slate-950',
    accent: 'text-emerald-400',
    badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
  },
  RESTAURANT: {
    label: 'Restaurant',
    gradient: 'from-rose-950 via-slate-900 to-neutral-950',
    accent: 'text-rose-400',
    badge: 'bg-rose-500/20 text-rose-300 border-rose-500/30',
  },
};

export const STARTER_OFFERS_BY_CATEGORY: Record<
  Category,
  Array<{ title: string; pointsRequired: number }>
> = {
  CAFE: [
    { title: 'Free Cold Coffee', pointsRequired: 30 },
    { title: 'Free Cafe Combo', pointsRequired: 60 },
  ],
  SALON: [
    { title: 'Free Beard Trim / Hair Wash', pointsRequired: 30 },
    { title: 'Free Express Facial', pointsRequired: 70 },
  ],
  GYM: [
    { title: 'Free Protein Shake', pointsRequired: 40 },
    { title: '1 Free PT Session', pointsRequired: 100 },
  ],
  RESTAURANT: [
    { title: 'Free Mocktail / Dessert', pointsRequired: 30 },
    { title: '₹250 Off Next Bill', pointsRequired: 80 },
  ],
};
