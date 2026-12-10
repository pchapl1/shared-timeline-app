import {
  BedDouble,
  Beer,
  Car,
  Landmark,
  Mountain,
  Plane,
  Sparkles,
  Ticket,
  Utensils,
  type LucideIcon,
} from 'lucide-react-native';

import { brand } from '@/theme/colors';

import type { TripBookingKind, TripIdeaCategory } from '@/types/trip';

type Meta = { label: string; icon: LucideIcon; tint: string };

// Each kind gets a colour from the sunset palette so lists are easy to scan.
export const ideaCategories: Record<TripIdeaCategory, Meta> = {
  food: { label: 'Food', icon: Utensils, tint: brand.orange },
  drink: { label: 'Drinks', icon: Beer, tint: brand.gold },
  sight: { label: 'Sight', icon: Landmark, tint: brand.magenta },
  activity: { label: 'Activity', icon: Ticket, tint: brand.coral },
  hike: { label: 'Hike', icon: Mountain, tint: brand.teal },
  stay: { label: 'Stay', icon: BedDouble, tint: brand.violet },
  other: { label: 'Other', icon: Sparkles, tint: brand.lilac },
};

// Turns Apple's place category into one of ours.
export function categoryFromApple(category: string): TripIdeaCategory {
  const name = category.replace('MKPOICategory', '').toLowerCase();

  if (['restaurant', 'bakery', 'foodmarket', 'cafe'].includes(name)) {
    return name === 'cafe' ? 'drink' : 'food';
  }
  if (['brewery', 'winery', 'distillery', 'nightlife'].includes(name)) return 'drink';
  if (['hotel', 'campground', 'rvpark'].includes(name)) return 'stay';
  if (name === 'hiking') return 'hike';
  if (
    [
      'museum', 'landmark', 'nationalpark', 'park', 'castle', 'fortress',
      'beach', 'planetarium', 'aquarium', 'zoo', 'library', 'university',
    ].includes(name)
  ) {
    return 'sight';
  }
  if (
    [
      'amusementpark', 'theater', 'movietheater', 'stadium', 'musicvenue',
      'bowling', 'golf', 'skiing', 'spa', 'fitnesscenter', 'kayaking',
      'surfing', 'swimming', 'fairground', 'minigolf', 'gokart',
    ].includes(name)
  ) {
    return 'activity';
  }
  return 'other';
}

export const priceLabels = ['$', '$$', '$$$', '$$$$'];

export const bookingKinds: Record<TripBookingKind, Meta> = {
  flight: { label: 'Flight', icon: Plane, tint: brand.violet },
  lodging: { label: 'Lodging', icon: BedDouble, tint: brand.magenta },
  car: { label: 'Car', icon: Car, tint: brand.coral },
  event: { label: 'Event', icon: Ticket, tint: brand.orange },
  other: { label: 'Other', icon: Sparkles, tint: brand.lilac },
};

// Plural labels for the filter chips.
export const bookingKindPlurals: Record<TripBookingKind, string> = {
  flight: 'Flights',
  lodging: 'Lodging',
  car: 'Cars',
  event: 'Events',
  other: 'Other',
};
