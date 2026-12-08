export type Trip = {
  id: number;

  circle: number;

  title: string;

  description: string;

  memory_count?: number;

  preview_photos?: TripPreviewPhoto[];

  start_date: string;

  end_date?: string | null;

  destination_name?: string;

  latitude?: string | null;

  longitude?: string | null;

  created_by: number;

  created_by_username: string;

  created_at: string;

  updated_at: string;
};

export type TripPreviewPhoto = {
  id: number;
  image: string | null;
};

export type UpdateTripPayload = Partial<
  Pick<
    Trip,
    | 'title'
    | 'description'
    | 'start_date'
    | 'end_date'
    | 'destination_name'
    | 'latitude'
    | 'longitude'
  >
>;
export type TripIdeaCategory = 'food' | 'drink' | 'sight' | 'activity' | 'stay' | 'other';

export type IdeaPerson = { id: number; username: string };

export type TripIdea = {
  id: number;
  trip: number;
  title: string;
  category: TripIdeaCategory;
  place_name: string;
  note: string;
  link: string;
  address: string;
  latitude: string | null;
  longitude: string | null;
  phone: string;
  website: string;
  // A chain: "near you" looks for its closest location.
  any_location: boolean;
  price_level: number | null;
  needs_booking: boolean;
  open_late: boolean;
  scheduled_date: string | null;
  scheduled_time: string | null;
  day_order: number | null;
  done_at: string | null;
  done_by: number | null;
  done_by_username: string | null;
  created_by: number;
  created_by_username: string;
  created_at: string;
  heart_count: number;
  hearted_by_me: boolean;
  hearted_by: IdeaPerson[];
  comment_count: number;
  // True when you added it, so you can edit or remove it.
  can_edit: boolean;
};

export type EditableIdeaFields = Pick<
  TripIdea,
  | 'title'
  | 'category'
  | 'place_name'
  | 'note'
  | 'link'
  | 'address'
  | 'latitude'
  | 'longitude'
  | 'phone'
  | 'website'
  | 'any_location'
  | 'price_level'
  | 'needs_booking'
  | 'open_late'
>;

export type NewTripIdea = Pick<TripIdea, 'trip' | 'title' | 'category'> &
  Partial<EditableIdeaFields>;

export type TripIdeaComment = {
  id: number;
  idea: number;
  user: number;
  username: string;
  text: string;
  created_at: string;
  is_mine: boolean;
};

export type TripBookingKind = 'flight' | 'lodging' | 'car' | 'event' | 'other';

export type TripBooking = {
  id: number;
  trip: number;
  kind: TripBookingKind;
  title: string;
  date: string | null;
  end_date: string | null;
  time: string | null;
  confirmation: string;
  note: string;
  day_order: number | null;
  created_by: number;
  created_by_username: string;
  created_at: string;
};

export type NewTripBooking = Pick<TripBooking, 'trip' | 'kind' | 'title'> &
  Partial<Pick<TripBooking, 'date' | 'end_date' | 'time' | 'confirmation' | 'note'>>;
