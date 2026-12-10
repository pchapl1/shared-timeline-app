// Weather from our server (Apple Weather underneath). Always °C; the app
// converts with utils/weather/units.

export type WeatherCode = 'sun' | 'part' | 'cloud' | 'fog' | 'wind' | 'storm' | 'snow' | 'rain';

export type WeatherDay = {
  date: string;
  kind: 'forecast' | 'typical' | 'past';
  code: WeatherCode;
  label: string;
  hi: number;
  lo: number;
  rain: number; // 0..1 chance (typical: share of rainy years)
  precip_mm: number;
  rain_from?: number | null; // first hour rain is likely
  hours?: WeatherHour[]; // forecast days only, local hours from now on
};

export type WeatherHour = { hour: number; temp: number; rain: number; code: WeatherCode };

export type StopWeather = {
  outdoor: boolean;
  temp?: number;
  code?: WeatherCode;
  label?: string;
  rain?: number;
  hourly?: boolean;
};

export type WeatherSuggestion = {
  kind: 'swap' | 'move';
  idea: number;
  other?: number;
  date: string;
  to?: string;
  text: string;
};

export type PlanWeather = {
  available: boolean;
  reason?: 'no_place' | 'not_set_up' | 'no_data' | null;
  attribution_url: string;
  outdoors: boolean;
  rain_plan: string;
  tz?: string;
  today?: string;
  days?: WeatherDay[];
  typical?: {
    hi: number; lo: number; rainy_days: number; code: WeatherCode; label: string; period: string; years: number;
  } | null;
  forecast_from?: string | null;
  now?: { temp: number; code: WeatherCode; label: string } | null;
  stops?: Record<string, StopWeather>;
  suggestions?: WeatherSuggestion[];
  good_for?: Record<string, { mood: 'rainy' | 'dry'; ideas: number[] }>;
  rainy_spots?: string[];
  gathering?: {
    temp: number; code: WeatherCode; label: string; rain: number; hour: number | null;
    kind: WeatherDay['kind']; warn: boolean;
  } | null;
};

export type MemoryWeather = { code: WeatherCode; label: string; hi: number; lo: number; precip_mm: number };

type YearSpot = { temp: number; place: string; date: string; memory: number; circle: number; code: WeatherCode };

export type YearWeather = {
  available: boolean;
  year?: number;
  hottest?: YearSpot | null;
  coldest?: YearSpot | null;
  trip_days?: number;
  rainy_days?: number;
  sunniest_trip?: { trip: number; circle: number; name: string; sunny: number; days: number } | null;
  attribution_url?: string;
};
