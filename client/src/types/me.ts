import type { HikeStats } from '@/types/trip';
export type NotificationPrefs = {
  new_memories: boolean;
  replies: boolean;
  trip_countdown: boolean;
  on_this_day: boolean;
  invites: boolean;
  nearby: boolean;
  weather: boolean;
  muted_circles: number[];
};

export type Me = {
  id?: number;
  username: string;
  display_name: string;
  bio: string;
  home_city: string;
  photo_url: string | null;
  cover_memory: number | null;
  cover_photo: string | null;
  notifications: NotificationPrefs;
  joined: string;
  circle_count: number;
};

export type MyYear = {
  year: number;
  memories: number;
  trips: number;
  countries: string[];
  country_count: number;
  new_countries: string[];
  places: number;
  most_visited: { name: string; memories: number } | null;
  longest_trip: { id: number; title: string; days: number } | null;
  busiest_month: number | null;
  photos: { memory: number; circle: number; url: string }[];
  hikes?: HikeStats;
};
