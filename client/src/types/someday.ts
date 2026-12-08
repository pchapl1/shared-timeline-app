import type { IdeaPerson } from '@/types/trip';

export type SomedayCategory = 'place' | 'food' | 'drink' | 'sight' | 'activity' | 'other';

export type SomedayItem = {
  id: number;
  circle: number;
  title: string;
  category: SomedayCategory;
  note: string;
  link: string;
  place_name: string;
  address: string;
  latitude: string | null;
  longitude: string | null;
  photo_url: string;
  position: number | null;
  done_at: string | null;
  done_by: number | null;
  done_by_username: string | null;
  memory: number | null;
  memory_title: string | null;
  from_trip: number | null;
  created_by: number;
  created_by_username: string;
  created_at: string;
  heart_count: number;
  hearted_by_me: boolean;
  hearted_by: IdeaPerson[];
  comment_count: number;
  can_edit: boolean;
};

export type SomedayFields = Pick<
  SomedayItem,
  'title' | 'category' | 'note' | 'link' | 'place_name' | 'address' | 'latitude' | 'longitude'
>;

export type SomedayComment = {
  id: number;
  item: number;
  user: number;
  username: string;
  text: string;
  created_at: string;
  is_mine: boolean;
};
