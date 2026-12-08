import { useQuery } from '@tanstack/react-query';

import { getVisaAlerts } from '@/services/travel';
import { canUse } from '@/utils/plus/plus';

/** Passport and visa warnings for your upcoming trips. */
export function useVisaAlerts() {
  return useQuery({
    queryKey: ['travel', 'alerts'],
    queryFn: getVisaAlerts,
    enabled: canUse('visa_alerts'),
    staleTime: 10 * 60 * 1000,
  });
}
