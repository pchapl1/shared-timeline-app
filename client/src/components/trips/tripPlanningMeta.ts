import {
  BedDouble,
  Beer,
  Car,
  Landmark,
  Plane,
  Sparkles,
  Ticket,
  Utensils,
  type LucideIcon,
} from 'lucide-react-native';

import type { TripBookingKind, TripIdeaCategory } from '@/types/trip';

type Meta = { label: string; icon: LucideIcon; tint: string };

// Each kind gets a colour from the sunset palette so lists are easy to scan.
export const ideaCategories: Record<TripIdeaCategory, Meta> = {
  food: { label: 'Food', icon: Utensils, tint: '#FD6D2D' },
  drink: { label: 'Drinks', icon: Beer, tint: '#FDA81E' },
  sight: { label: 'Sight', icon: Landmark, tint: '#C24C89' },
  activity: { label: 'Activity', icon: Ticket, tint: '#E7535D' },
  stay: { label: 'Stay', icon: BedDouble, tint: '#5F3AA0' },
  other: { label: 'Other', icon: Sparkles, tint: '#9E8BB6' },
};

// Turns Apple's place category into one of ours.
export function categoryFromApple(category: string): TripIdeaCategory {
  const name = category.replace('MKPOICategory', '').toLowerCase();

  if (['restaurant', 'bakery', 'foodmarket', 'cafe'].includes(name)) {
    return name === 'cafe' ? 'drink' : 'food';
  }
  if (['brewery', 'winery', 'distillery', 'nightlife'].includes(name)) return 'drink';
  if (['hotel', 'campground', 'rvpark'].includes(name)) return 'stay';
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
      'hiking', 'surfing', 'swimming', 'fairground', 'minigolf', 'gokart',
    ].includes(name)
  ) {
    return 'activity';
  }
  return 'other';
}

export const priceLabels = ['$', '$$', '$$$', '$$$$'];

export const bookingKinds: Record<TripBookingKind, Meta> = {
  flight: { label: 'Flight', icon: Plane, tint: '#5F3AA0' },
  lodging: { label: 'Lodging', icon: BedDouble, tint: '#C24C89' },
  car: { label: 'Car', icon: Car, tint: '#E7535D' },
  event: { label: 'Event', icon: Ticket, tint: '#FD6D2D' },
  other: { label: 'Other', icon: Sparkles, tint: '#9E8BB6' },
};

// Plural labels for the filter chips.
export const bookingKindPlurals: Record<TripBookingKind, string> = {
  flight: 'Flights',
  lodging: 'Lodging',
  car: 'Cars',
  event: 'Events',
  other: 'Other',
};
