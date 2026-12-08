export type Passport = { id: number; country: string; expires: string | null };

export type Residence = {
  id: number;
  country: string;
  label: string;
  starts: string | null;
  ends: string | null;
};

export type StaySource = 'manual' | 'trip' | 'memory' | 'location';

export type Stay = {
  id: number;
  country: string;
  entered: string;
  left: string;
  source: StaySource;
  note: string;
  transit: boolean | null;
  days: number;
};

export type VisaStatus =
  | 'home'
  | 'visa_free'
  | 'visa_on_arrival'
  | 'eta'
  | 'e_visa'
  | 'visa_required'
  | 'no_admission'
  | 'unknown';

export type VisaRule = {
  country: string;
  passport: string | null;
  status: VisaStatus;
  days: number | null;
  schengen: boolean;
  unlimited: boolean;
  apply_name: string | null;
  apply_url: string | null;
  advice_url: string | null;
  note: string;
  checked: string;
};

export type StayCandidates = {
  trips: {
    id: number;
    title: string;
    place: string;
    start: string;
    end: string;
    latitude: number;
    longitude: number;
  }[];
  memories: {
    id: number;
    title: string;
    place: string;
    date: string;
    latitude: number;
    longitude: number;
    trip: number | null;
  }[];
};

export type VisaAlert = {
  kind: 'no_passport' | 'visa' | 'passport_expiry' | 'renew_passport';
  trip?: number;
  circle?: number;
  trip_title?: string;
  start?: string;
  country?: string;
  days_until?: number;
  status?: string;
  passport?: string;
  apply_name?: string | null;
  apply_url?: string | null;
  advice_url?: string | null;
  expires?: string;
  months_needed?: number;
  expired?: boolean;
};
