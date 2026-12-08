// Names and kinds for the Someday list. The name is still being decided,
// so it lives in one place.

import { Beer, Landmark, MapPin, Sparkles, Ticket, Utensils, type LucideIcon } from 'lucide-react-native';

import { brand } from '@/theme/colors';

import type { SomedayCategory, SomedayItem } from '@/types/someday';

export const SOMEDAY_NAME = 'One day';
export const SOMEDAY_SUBTITLE = 'Your bucket list: things you want to do one day';

type Meta = { label: string; icon: LucideIcon; tint: string };

export const somedayCategories: Record<SomedayCategory, Meta> = {
  place: { label: 'Place', icon: MapPin, tint: brand.violet },
  food: { label: 'Food', icon: Utensils, tint: brand.orange },
  drink: { label: 'Drinks', icon: Beer, tint: brand.gold },
  sight: { label: 'Sight', icon: Landmark, tint: brand.magenta },
  activity: { label: 'Something to do', icon: Ticket, tint: brand.coral },
  other: { label: 'Goal', icon: Sparkles, tint: brand.blue },
};

export function somedayPoint(item: Pick<SomedayItem, 'latitude' | 'longitude'>) {
  if (item.latitude == null || item.longitude == null) return null;
  const latitude = Number(item.latitude);
  const longitude = Number(item.longitude);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  return { latitude, longitude };
}

// Server order already puts dragged items first, then most hearts.
export function splitSomeday(items: SomedayItem[]) {
  return {
    open: items.filter((item) => !item.done_at),
    done: items
      .filter((item) => item.done_at)
      .sort((a, b) => (b.done_at ?? '').localeCompare(a.done_at ?? '')),
  };
}
