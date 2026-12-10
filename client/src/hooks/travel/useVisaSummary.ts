import { useMemo } from 'react';

import { countryName } from '@/utils/travel/countries';
import { currentVisit, hasFreeMovement, SCHENGEN, summary, todayIso, toDay } from '@/utils/travel/days';

import { usePassports, useResidences, useStays } from './useTravel';

/** Everything the Visas & days views need, worked out from your stays. */
export function useVisaSummary() {
  const passports = usePassports();
  const stays = useStays();
  const residences = useResidences();

  return useMemo(() => {
    const today = todayIso();
    const t = toDay(today);
    const list = stays.data ?? [];
    const codes = (passports.data ?? []).map((p) => p.country);
    const s = summary(list, today, residences.data ?? []);
    const here = list.filter((x) => toDay(x.entered) <= t && toDay(x.left) >= t).map((x) => x.country);
    const schengenHere = here.find((c) => SCHENGEN.has(c)) ?? null;
    const otherHere = here
      .filter((c) => !SCHENGEN.has(c) && !codes.includes(c))
      .map((c) => ({ country: c, visit: currentVisit(list, c, today) }));
    return {
      loading: stays.isLoading || passports.isLoading,
      today,
      passports: passports.data ?? [],
      residences: residences.data ?? [],
      stays: list,
      summary: s,
      freeMovement: hasFreeMovement(codes),
      freeMovementPassport: codes.find((c) => hasFreeMovement([c])) ?? null,
      schengenHere,
      schengenHereName: schengenHere ? countryName(schengenHere) : null,
      otherHere,
    };
  }, [passports.data, stays.data, residences.data, passports.isLoading, stays.isLoading]);
}
