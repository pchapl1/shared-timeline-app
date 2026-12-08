// "Before you go": passport and visa warnings for your upcoming trips.

import { Linking, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { format, parseISO } from 'date-fns';
import { IdCard, TriangleAlert } from 'lucide-react-native';

import { AppText } from '@/components/ui/AppText';
import { useVisaAlerts } from '@/hooks/travel/useVisaAlerts';
import { visaStyles as styles } from '@/styles/travel/visaStyles';
import { colors } from '@/theme/colors';
import { countryName } from '@/utils/travel/countries';

import type { VisaAlert } from '@/types/travel';

const nice = (iso: string) => format(parseISO(iso), 'MMM d, yyyy');

const VISA_WORDS: Record<string, string> = {
  visa_required: 'needs a visa',
  e_visa: 'needs an e-visa',
  eta: 'needs an online travel permit (ETA)',
  visa_on_arrival: 'gives you a visa on arrival',
  no_admission: 'may not let you in on your passport',
};

function alertText(a: VisaAlert) {
  const where = a.country ? countryName(a.country) : '';
  const trip = a.trip_title ? `${a.trip_title}: ` : '';
  switch (a.kind) {
    case 'no_passport':
      return `${trip}add your passport to see what ${where} needs.`;
    case 'visa':
      return `${trip}${where} ${VISA_WORDS[a.status ?? ''] ?? 'has entry rules'} for your ${countryName(a.passport ?? '')} passport.`;
    case 'passport_expiry':
      return `${trip}${where} wants your passport valid for ${a.months_needed} months after you arrive. Yours runs out ${nice(a.expires!)}.`;
    case 'renew_passport':
      return a.expired
        ? `Your ${countryName(a.passport ?? '')} passport ran out on ${nice(a.expires!)}.`
        : `Your ${countryName(a.passport ?? '')} passport runs out ${nice(a.expires!)}. Renewing can take weeks, so start early.`;
  }
}

function openTrip(a: VisaAlert) {
  if (!a.trip || !a.circle) return;
  router.push({
    pathname: '/circles/[id]/trips/[tripId]',
    params: { id: String(a.circle), tripId: String(a.trip) },
  });
}

/** All warnings, or only one trip's (tripId), or only some kinds. */
export function VisaAlerts({
  tripId, kinds, title = 'BEFORE YOU GO', style,
}: {
  tripId?: number;
  kinds?: VisaAlert['kind'][];
  title?: string | null;
  style?: object;
}) {
  const { data = [] } = useVisaAlerts();
  const list = data.filter(
    (a) => (tripId === undefined || a.trip === tripId) && (!kinds || kinds.includes(a.kind)),
  );
  if (!list.length) return null;

  return (
    <View style={[styles.card, style]}>
      {title ? <AppText style={styles.label}>{title}</AppText> : null}
      {list.map((a, i) => {
        const danger = a.kind === 'passport_expiry' || a.expired || a.status === 'no_admission' || a.status === 'visa_required';
        const link = a.kind === 'visa' ? a.apply_url || a.advice_url : null;
        return (
          <Pressable
            key={`${a.kind}-${a.trip ?? a.passport}-${i}`}
            onPress={() => (a.kind === 'no_passport' || a.kind === 'renew_passport' ? router.push('/visas/passports') : tripId ? undefined : openTrip(a))}
            style={[styles.warn, !danger && styles.caution, i === 0 && !title && { marginTop: 0 }]}
          >
            {a.kind === 'renew_passport' || a.kind === 'no_passport'
              ? <IdCard size={18} color={danger ? colors.danger : colors.warning} />
              : <TriangleAlert size={18} color={danger ? colors.danger : colors.warning} />}
            <View style={{ flex: 1 }}>
              <AppText style={styles.warnText}>{alertText(a)}</AppText>
              {link ? (
                <AppText style={[styles.link, { paddingBottom: 0 }]} onPress={() => Linking.openURL(link)}>
                  {a.apply_name ? `Apply: ${a.apply_name} ›` : 'Official info ›'}
                </AppText>
              ) : null}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}
