import { useQuery } from '@tanstack/react-query';

import { getStayCandidates } from '@/services/travel';
import type { Stay, StaySource } from '@/types/travel';
import { fromDay, toDay } from '@/utils/travel/days';

import { countryOf } from './useCountriesAt';

export type Suggestion = {
  key: string;
  country: string;
  entered: string;
  left: string;
  source: StaySource;
  label: string;
};

/** Stays found in your trips and memories that aren't saved yet. */
export function useStaySuggestions(stays: Stay[] | undefined, home: string[]) {
  return useQuery({
    queryKey: ['travel', 'suggestions', stays?.length ?? 0, home.join(',')],
    enabled: stays !== undefined,
    queryFn: async () => {
      const c = await getStayCandidates();
      const out: Suggestion[] = [];

      for (const t of c.trips) {
        const country = await countryOf(t);
        if (!country) continue;
        out.push({
          key: `trip-${t.id}`, country, entered: t.start, left: t.end, source: 'trip',
          label: `${t.title} trip`,
        });
      }

      // Memories outside those trips, joined into runs of days per country.
      const tripIds = new Set(c.trips.map((t) => t.id));
      const loose = c.memories.filter((m) => !m.trip || !tripIds.has(m.trip));
      const byCountry = new Map<string, Set<number>>();
      const names = new Map<string, string>();
      for (const m of loose) {
        const country = await countryOf(m);
        if (!country) continue;
        if (!byCountry.has(country)) byCountry.set(country, new Set());
        byCountry.get(country)!.add(toDay(m.date));
        if (!names.has(country)) names.set(country, m.place || m.title);
      }
      byCountry.forEach((days, country) => {
        const sorted = [...days].sort((a, b) => a - b);
        let start = sorted[0];
        let prev = sorted[0];
        const flush = (a: number, b: number) =>
          out.push({
            key: `mem-${country}-${a}`, country, entered: fromDay(a), left: fromDay(b), source: 'memory',
            label: `Memories in ${names.get(country)}`,
          });
        for (const d of sorted.slice(1)) {
          if (d - prev > 1) {
            flush(start, prev);
            start = d;
          }
          prev = d;
        }
        if (sorted.length) flush(start, prev);
      });

      const saved = stays ?? [];
      return out
        .filter((s) => !home.includes(s.country))
        .filter(
          (s) =>
            !saved.some(
              (x) =>
                x.country === s.country &&
                toDay(x.entered) <= toDay(s.left) &&
                toDay(x.left) >= toDay(s.entered),
            ),
        )
        .sort((a, b) => toDay(b.entered) - toDay(a.entered));
    },
  });
}
