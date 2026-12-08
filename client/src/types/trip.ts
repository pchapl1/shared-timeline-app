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
export type TripIdeaCategory = 'food' | 'sight' | 'activity' | 'stay' | 'other';

export type TripIdea = {
  id: number;
  trip: number;
  title: string;
  category: TripIdeaCategory;
  place_name: string;
  note: string;
  link: string;
  created_by: number;
  created_by_username: string;
  created_at: string;
  heart_count: number;
  hearted_by_me: boolean;
};

export type NewTripIdea = Pick<TripIdea, 'trip' | 'title' | 'category'> &
  Partial<Pick<TripIdea, 'place_name' | 'note' | 'link'>>;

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
  created_by: number;
  created_by_username: string;
  created_at: string;
};

export type NewTripBooking = Pick<TripBooking, 'trip' | 'kind' | 'title'> &
  Partial<Pick<TripBooking, 'date' | 'end_date' | 'time' | 'confirmation' | 'note'>>;
