// The itinerary: bookings and scheduled ideas, day by day. Each day can be
// reordered by hand, or put in the shortest order with "Plan my route".
// Travel times between stops come from Apple Maps.

import { useState } from 'react';
import { Alert, Pressable, View } from 'react-native';

import { useQuery } from '@tanstack/react-query';
import { format, parseISO } from 'date-fns';
import { ArrowDown, ArrowUp, Car, Footprints, Plus, Route } from 'lucide-react-native';

import { AppText } from '@/components/ui/AppText';
import { SunsetFill } from '@/components/ui/SunsetFill';
import { shortTime } from '@/components/trips/ScheduleSheet';
import {
  bookingKindPlurals,
  bookingKinds,
  ideaCategories,
} from '@/components/trips/tripPlanningMeta';
import { colors } from '@/theme/colors';
import { tripPageStyles as styles } from '@/styles/trips/tripPageStyles';
import { itineraryStyles as local } from '@/styles/trips/itineraryStyles';
import {
  buildItinerary,
  formatTravel,
  itemPoint,
  moveItem,
  planDayRoute,
  type ItineraryItem,
} from '@/utils/trips/itinerary';
import { travelTimes, type TravelMode } from '../../../modules/apple-places';

import type { ItineraryRef } from '@/services/tripPlanning';
import type { TripBooking, TripBookingKind, TripIdea } from '@/types/trip';
import type { PlanWeather } from '@/types/weather';
import {
  DayWeatherChip,
  DayWeatherTips,
  FreeWeatherDays,
  StopWeatherLine,
  dayWeather,
} from '@/components/weather/ItineraryWeather';

type Filter = TripBookingKind | 'plans' | 'all';

type Props = {
  bookings: TripBooking[];
  ideas: TripIdea[];
  onAdd: () => void;
  onOpenIdea: (idea: TripIdea) => void;
  onDeleteBooking: (booking: TripBooking) => void;
  onReorder: (items: ItineraryRef[]) => void;
  // Weather: forecast per day and stop, rain swaps, "Good for today".
  weather?: PlanWeather;
  onScheduleIdea?: (idea: TripIdea, date: string | null, time?: string | null) => void;
  onFindIndoor?: () => void;
};

type WeatherProps = Pick<Props, 'weather' | 'onScheduleIdea' | 'onFindIndoor'> & { ideas: TripIdea[] };

function bookingDetails(booking: TripBooking) {
  const range =
    booking.date && booking.end_date ? `until ${format(parseISO(booking.end_date), 'MMM d')}` : null;

  return [shortTime(booking.time), range, booking.confirmation ? `Conf. ${booking.confirmation}` : null]
    .filter(Boolean)
    .join(' · ');
}

// Travel time before each stop, for stops that follow another stop with a place.
function useDayTravel(items: ItineraryItem[], mode: TravelMode) {
  const legs = items
    .map((item, index) => ({ index, from: index > 0 ? itemPoint(items[index - 1]) : null, to: itemPoint(item) }))
    .filter((leg) => leg.from && leg.to);

  const key = legs
    .map((leg) => `${leg.from!.latitude},${leg.from!.longitude}>${leg.to!.latitude},${leg.to!.longitude}`)
    .join('|');

  const { data } = useQuery({
    queryKey: ['travel', mode, key],
    enabled: legs.length > 0,
    staleTime: Infinity,
    queryFn: async () => {
      const seconds = await Promise.all(
        legs.map((leg) => travelTimes([leg.from!, leg.to!], mode).then((value) => value[0] ?? null))
      );
      return Object.fromEntries(legs.map((leg, i) => [leg.index, seconds[i]]));
    },
  });

  return (data ?? {}) as Record<number, number | null>;
}

function Stop({
  item,
  reordering,
  first,
  last,
  onMove,
  onOpenIdea,
  onDeleteBooking,
  weather,
}: {
  weather?: PlanWeather;
  item: ItineraryItem;
  reordering: boolean;
  first: boolean;
  last: boolean;
  onMove: (step: -1 | 1) => void;
  onOpenIdea: (idea: TripIdea) => void;
  onDeleteBooking: (booking: TripBooking) => void;
}) {
  const isIdea = item.type === 'idea';
  const meta = isIdea
    ? ideaCategories[item.idea.category] ?? ideaCategories.other
    : bookingKinds[item.booking.kind] ?? bookingKinds.other;
  const Icon = meta.icon;
  const title = isIdea ? item.idea.title : item.booking.title;
  const details = isIdea
    ? [shortTime(item.idea.scheduled_time), meta.label, item.idea.place_name].filter(Boolean).join(' · ')
    : bookingDetails(item.booking) || meta.label;

  function confirmDelete() {
    if (item.type !== 'booking') return;
    Alert.alert('Remove booking', `Remove "${item.booking.title}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => onDeleteBooking(item.booking) },
    ]);
  }

  return (
    <Pressable
      style={styles.row}
      onPress={() => (item.type === 'idea' ? onOpenIdea(item.idea) : undefined)}
      onLongPress={confirmDelete}
    >
      <View style={[styles.rowIcon, local.stopIcon, { backgroundColor: meta.tint }]}>
        <Icon size={20} strokeWidth={1.6} color={colors.onImage} />
      </View>

      <View style={styles.rowText}>
        <AppText style={styles.rowTitle} numberOfLines={2}>
          {title}
        </AppText>
        <AppText style={styles.rowMeta} numberOfLines={2}>
          {details}
          {!isIdea && item.booking.note ? `\n${item.booking.note}` : ''}
        </AppText>
        {isIdea ? <StopWeatherLine info={weather?.stops?.[String(item.idea.id)]} /> : null}
      </View>

      {reordering && (
        <View style={local.moveButtons}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Move up"
            disabled={first}
            style={[local.moveButton, first && local.moveDisabled]}
            onPress={() => onMove(-1)}
          >
            <ArrowUp size={16} color={colors.text} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Move down"
            disabled={last}
            style={[local.moveButton, last && local.moveDisabled]}
            onPress={() => onMove(1)}
          >
            <ArrowDown size={16} color={colors.text} />
          </Pressable>
        </View>
      )}
    </Pressable>
  );
}

function Day({
  date,
  items,
  mode,
  canEditOrder,
  onReorder,
  onOpenIdea,
  onDeleteBooking,
  weather,
  ideas,
  onScheduleIdea,
  onFindIndoor,
}: WeatherProps & {
  date: string | null;
  items: ItineraryItem[];
  mode: TravelMode;
  canEditOrder: boolean;
  onReorder: (items: ItineraryRef[]) => void;
  onOpenIdea: (idea: TripIdea) => void;
  onDeleteBooking: (booking: TripBooking) => void;
}) {
  const [reordering, setReordering] = useState(false);
  const travel = useDayTravel(items, mode);

  const routable = items.filter((item) => !item.time && itemPoint(item)).length >= 2;

  function save(next: ItineraryItem[]) {
    onReorder(next.map((item) => ({ type: item.type, id: item.id })));
  }

  function planRoute() {
    const planned = planDayRoute(items);
    const changed = planned.some((item, index) => item !== items[index]);
    if (changed) save(planned);
    Alert.alert(
      changed ? 'Route planned' : 'Already the shortest route',
      changed
        ? 'Stops without a set time are now in the shortest order. Times you set stay put.'
        : 'This day is already in the best order.'
    );
  }

  return (
    <View>
      <View style={local.dayHeader}>
        <View style={{ gap: 6, flexShrink: 1 }}>
          <AppText style={[styles.dayLabel, { marginTop: 0 }]}>
            {date ? format(parseISO(date), 'EEE, MMM d') : 'No date yet'}
          </AppText>
          <DayWeatherChip day={dayWeather(weather, date)} />
        </View>

        {date && canEditOrder && items.length > 1 && (
          <View style={local.dayActions}>
            {routable && (
              <Pressable accessibilityRole="button" style={local.dayAction} onPress={planRoute}>
                <Route size={14} color={colors.primary} />
                <AppText style={local.dayActionText}>Plan my route</AppText>
              </Pressable>
            )}
            <Pressable
              accessibilityRole="button"
              style={[local.dayAction, reordering && local.dayActionOn]}
              onPress={() => setReordering((value) => !value)}
            >
              <AppText style={[local.dayActionText, reordering && local.dayActionTextOn]}>
                {reordering ? 'Done' : 'Reorder'}
              </AppText>
            </Pressable>
          </View>
        )}
      </View>

      {items.map((item, index) => {
        const leg = travel[index];
        return (
          <View key={`${item.type}-${item.id}`}>
            {leg != null && (
              <View style={local.travel}>
                {mode === 'walk' ? (
                  <Footprints size={12} color={colors.textSubtle} />
                ) : (
                  <Car size={12} color={colors.textSubtle} />
                )}
                <AppText style={local.travelText}>{formatTravel(leg, mode)}</AppText>
              </View>
            )}
            <Stop
              item={item}
              reordering={reordering}
              first={index === 0}
              last={index === items.length - 1}
              onMove={(step) => save(moveItem(items, index, index + step))}
              onOpenIdea={onOpenIdea}
              onDeleteBooking={onDeleteBooking}
              weather={weather}
            />
          </View>
        );
      })}
      {date ? (
        <DayWeatherTips date={date} weather={weather} ideas={ideas} onSchedule={onScheduleIdea}
          onFindIndoor={onFindIndoor} />
      ) : null}
    </View>
  );
}

export function TripItineraryTab({
  bookings,
  ideas,
  onAdd,
  onOpenIdea,
  onDeleteBooking,
  onReorder,
  weather,
  onScheduleIdea,
  onFindIndoor,
}: Props) {
  const [filter, setFilter] = useState<Filter>('all');
  const [mode, setMode] = useState<TravelMode>('walk');

  const scheduledIdeas = ideas.filter((idea) => idea.scheduled_date);
  const kindsPresent = (Object.keys(bookingKinds) as TripBookingKind[]).filter((kind) =>
    bookings.some((booking) => booking.kind === kind)
  );

  const chips: { key: Filter; label: string }[] = [
    { key: 'all', label: 'All' },
    ...(scheduledIdeas.length ? [{ key: 'plans' as const, label: 'Plans' }] : []),
    ...kindsPresent.map((kind) => ({ key: kind, label: bookingKindPlurals[kind] })),
  ];

  const days = buildItinerary(
    filter === 'all' || filter !== 'plans'
      ? bookings.filter((booking) => filter === 'all' || booking.kind === filter)
      : [],
    filter === 'all' || filter === 'plans' ? scheduledIdeas : []
  );

  const empty = bookings.length === 0 && scheduledIdeas.length === 0;

  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <AppText style={styles.sectionHint}>
          Bookings and scheduled ideas, day by day.
        </AppText>
        <Pressable accessibilityRole="button" style={styles.addButton} onPress={onAdd}>
          <SunsetFill />
          <Plus size={16} strokeWidth={2.4} color={colors.textInverse} />
          <AppText style={styles.addButtonText}>Add booking</AppText>
        </Pressable>
      </View>

      {empty ? (
        <View style={styles.empty}>
          <AppText style={styles.emptyTitle}>Nothing planned yet</AppText>
          <AppText style={styles.emptyText}>
            Add a booking (a screenshot of the confirmation works), or open an idea and tap
            Schedule it.
          </AppText>
        </View>
      ) : (
        <>
          <View style={local.filterRow}>
            {chips.length > 2 && (
              <View style={[styles.chips, { flex: 1, marginBottom: 0 }]}>
                {chips.map((chip) => {
                  const selected = chip.key === filter;
                  return (
                    <Pressable
                      key={chip.key}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      style={[styles.chip, selected && styles.chipSelected]}
                      onPress={() => setFilter(chip.key)}
                    >
                      <AppText style={[styles.chipText, selected && styles.chipTextSelected]}>
                        {chip.label}
                      </AppText>
                    </Pressable>
                  );
                })}
              </View>
            )}
            <Pressable
              accessibilityRole="button"
              accessibilityHint="Switch between walking and driving times"
              style={local.modeButton}
              onPress={() => setMode((value) => (value === 'walk' ? 'drive' : 'walk'))}
            >
              <AppText style={local.modeText}>{mode === 'walk' ? 'Walking' : 'Driving'}</AppText>
            </Pressable>
          </View>

          {days.map((day) => (
            <Day
              key={day.date ?? 'none'}
              date={day.date}
              items={day.items}
              mode={mode}
              canEditOrder={filter === 'all'}
              onReorder={onReorder}
              onOpenIdea={onOpenIdea}
              onDeleteBooking={onDeleteBooking}
              weather={weather}
              ideas={ideas}
              onScheduleIdea={onScheduleIdea}
              onFindIndoor={onFindIndoor}
            />
          ))}
        </>
      )}

      <FreeWeatherDays
        weather={weather}
        plannedDates={days.map((day) => day.date).filter(Boolean) as string[]}
        ideas={ideas}
        onSchedule={onScheduleIdea}
        onFindIndoor={onFindIndoor}
        dayLabelStyle={styles.dayLabel}
      />
    </View>
  );
}
