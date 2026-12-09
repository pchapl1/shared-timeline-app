export type TripKind = 'trip' | 'gathering' | 'housesit';

export type SitStatus = 'applied' | 'confirmed' | 'declined';

export type PetSpecies = 'dog' | 'cat' | 'other';

export type TripPet = {
  id: number;
  trip: number;
  name: string;
  species: PetSpecies;
  // "Pointer · 8 years old"
  details: string;
  photo: string | null;
  order: number;
};

export type TripPhoto = {
  id: number;
  trip: number;
  image: string;
  uploaded_by: number;
  created_at: string;
};

export type TripNote = {
  id: number;
  trip: number;
  user: number;
  username: string;
  text: string;
  edited_by: number | null;
  edited_by_username: string | null;
  created_at: string;
  updated_at: string;
};

export type PlannedSit = {
  id: number;
  circle: number;
  title: string;
  place: string;
  start_date: string;
  end_date: string;
  nights: number;
  status: SitStatus | '';
  pets: string[];
  reason?: string;
};

export type DateGap = { start_date: string; end_date: string; nights: number };

export type SitPlan = {
  today: string;
  best: PlannedSit[];
  best_nights: number;
  left_out: PlannedSit[];
  open_dates: DateGap[];
  open_after_best: DateGap[];
};

export type Rsvp = 'going' | 'maybe' | 'cant';

export type TripAttendee = {
  user: number;
  username: string;
  // Guests aren't in the circle; they see only this gathering.
  role: 'member' | 'guest';
  rsvp: Rsvp | null;
};

export type Trip = {
  id: number;

  kind?: TripKind;

  // House-sits: times ("HH:MM:SS", null = to be agreed), pet parent, listing.
  arrival_time?: string | null;
  departure_time?: string | null;
  pet_parent_name?: string;
  sit_link?: string;
  sit_status?: SitStatus | '';
  pets?: TripPet[];
  sit_photos?: TripPhoto[];

  // Gatherings: start time and street address.
  start_time?: string | null;

  address?: string;

  attendees?: TripAttendee[];

  my_rsvp?: Rsvp | null;

  is_host?: boolean;

  is_guest?: boolean;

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
    | 'arrival_time'
    | 'departure_time'
    | 'pet_parent_name'
    | 'sit_link'
    | 'sit_status'
  >
>;
export type TripIdeaCategory = 'food' | 'drink' | 'sight' | 'activity' | 'hike' | 'stay' | 'other';

export type HikeDifficulty = 'easy' | 'moderate' | 'hard' | '';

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
  // Hikes: stored metric ("4.51" km, metres, minutes).
  distance_km?: string | null;
  elevation_m?: number | null;
  duration_min?: number | null;
  difficulty?: HikeDifficulty;
  dogs_ok?: boolean | null;
  pets_along?: number[];
  memory?: number | null;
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
  | 'distance_km'
  | 'elevation_m'
  | 'duration_min'
  | 'difficulty'
  | 'dogs_ok'
>;

export type HikeStats = {
  hikes: number;
  distance_km: number;
  elevation_m: number;
  longest: { id: number; title: string; distance_km: number } | null;
  pets: { name: string; species: PetSpecies; hikes: number; distance_km?: number }[];
  // Trail log extras.
  duration_min?: number;
  biggest_climb?: { id: number; title: string; elevation_m: number } | null;
  best_streak?: number;
  by_month?: { hikes: number; distance_km: number }[];
  // A sit's hikes by week from its first day.
  by_week?: { hikes: number; distance_km: number }[];
  // Repeat sits at the same home: how many, and (scope=home) each visit.
  home_visits?: number;
  visits?: (Omit<HikeStats, 'visits' | 'list'> & { id: number; title: string; start_date: string; end_date: string | null })[];
  list?: {
    id: number;
    trip: number;
    circle: number;
    title: string;
    date: string;
    distance_km: number | null;
    elevation_m: number | null;
    memory: number | null;
    pets: string[];
  }[];
};

export type TodaysHike = {
  hike: {
    id: number;
    title: string;
    place_name: string;
    distance_km: number | null;
    elevation_m: number | null;
    duration_min: number | null;
    difficulty: HikeDifficulty;
    dogs_ok: boolean | null;
    link: string;
    latitude: string | null;
    longitude: string | null;
    km_away: number | null;
  } | null;
  reasons: string[];
  left: number;
  // Two or more hikes put on today, in time order.
  planned?: (NonNullable<TodaysHike['hike']> & { time: string | null; done: boolean })[];
};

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

export type BringItem = {
  id: number;
  slot: number;
  user: number;
  username: string;
  text: string;
  is_mine: boolean;
};

export type BringSlot = {
  id: number;
  trip: number;
  name: string;
  needed: number;
  order: number;
  items: BringItem[];
};

export type PollOption = {
  id: number;
  text: string;
  votes: number;
  voters: IdeaPerson[];
};

export type TripPoll = {
  id: number;
  trip: number;
  question: string;
  created_by: number;
  created_by_username: string;
  closed_at: string | null;
  options: PollOption[];
  my_vote: number | null;
  total_votes: number;
  can_close: boolean;
};
