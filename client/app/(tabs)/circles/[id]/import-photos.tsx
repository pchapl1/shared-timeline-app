// Add a past trip from photos, or a lot of photos to a trip or sit that's
// already in the app (Phillip, Dec 10). Pick everything at once; the photos
// sort themselves into one memory per day (merge days if you like), photos
// from outside the dates wait to the side, and Save makes them all. With no
// trip given, the trip itself is made from the photos' dates and places.

import { useEffect, useMemo, useRef, useState } from "react";
import { Alert, Pressable, ScrollView, TextInput, View } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { router, useLocalSearchParams } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { differenceInCalendarDays, format } from "date-fns";
import {
  ArrowDownToLine,
  ImagePlus,
  MapPin,
  PawPrint,
  Sparkles,
  X,
} from "lucide-react-native";

import { AppScreen } from "@/components/ui/layout/AppScreen";
import { AppText } from "@/components/ui/AppText";
import { SunsetFill } from "@/components/ui/SunsetFill";
import { Photo as Image } from "@/components/ui/Photo";
import { LoadingDots } from "@/components/ui/loading";

import {
  addMemoryPhotos,
  createMemory,
  uploadPhotosDirect,
} from "@/services/memories";
import { createTrip } from "@/services/trips";
import { useCircles } from "@/hooks/circles/useCircles";
import { useTrip } from "@/hooks/trips/useTrip";
import { factsFrom, placeName } from "@/utils/photos/photoFacts";
import { localDay } from "@/utils/dates";

import { colors } from "@/theme/colors";
import { newMemoryStyles as s } from "@/styles/memories/newMemoryStyles";
import { importPhotosStyles as st } from "@/styles/memories/importPhotosStyles";

type Asset = ImagePicker.ImagePickerAsset;

type Day = {
  key: string;
  date: string; // yyyy-MM-dd, the first day when days are merged
  lastDate: string;
  assets: Asset[];
  title: string;
  place: string;
  latitude: number | null;
  longitude: number | null;
  pets: number[];
  // Set once the day's memory exists, so a retry adds the rest of its photos
  // instead of making it twice.
  memoryId?: number;
  sent?: number;
  // Photos already uploaded straight to storage for this day.
  keys?: string[];
};

const LAST_CIRCLE = "lastMemoryCircle";
// Photos go up two at a time: full-size iPhone photos in bigger batches ran
// the small free server out of memory (Dec 10, a day with many photos).
const BATCH = 2;

// One retry after a short pause, for a dropped connection or a server that's
// restarting.
async function twice<T>(run: () => Promise<T>): Promise<T> {
  try {
    return await run();
  } catch {
    await new Promise((r) => setTimeout(r, 4000));
    return run();
  }
}

const dayKey = (d: Date) => format(d, "yyyy-MM-dd");

function dayLabel(day: Day) {
  const a = localDay(day.date);
  if (day.lastDate === day.date) return format(a, "EEE, MMM d");
  return `${format(a, "MMM d")} – ${format(localDay(day.lastDate), "MMM d")}`;
}

function rangeLabel(start: string, end: string) {
  const a = localDay(start);
  const b = localDay(end);
  if (start === end) return format(a, "MMM d, yyyy");
  if (a.getFullYear() !== b.getFullYear())
    return `${format(a, "MMM d, yyyy")} – ${format(b, "MMM d, yyyy")}`;
  if (a.getMonth() === b.getMonth())
    return `${format(a, "MMM d")} – ${format(b, "d, yyyy")}`;
  return `${format(a, "MMM d")} – ${format(b, "MMM d, yyyy")}`;
}

const city = (place: string) => place.split(",")[0]?.trim() ?? "";

export default function ImportPhotosScreen() {
  const params = useLocalSearchParams<{ id?: string; tripId?: string }>();
  const queryClient = useQueryClient();
  const tripId = params.tripId ? Number(params.tripId) : 0;
  const { data: trip } = useTrip(tripId);

  const { data: allCircles = [] } = useCircles();
  const circles = useMemo(
    () => allCircles.filter((c) => !c.is_archived),
    [allCircles],
  );
  const startCircle =
    params.id && params.id !== "new" ? Number(params.id) : null;
  const [circleId, setCircleId] = useState<number | null>(startCircle);

  const [days, setDays] = useState<Day[]>([]);
  const [aside, setAside] = useState<{ asset: Asset; date: string | null }[]>(
    [],
  );
  const [name, setName] = useState("");
  const [isSit, setIsSit] = useState(false);
  const [saving, setSaving] = useState(false);
  const [progress, setProgress] = useState("");
  const places = useRef(new Map<string, string | null>());

  useEffect(() => {
    if (circleId !== null || !circles.length) return;
    AsyncStorage.getItem(LAST_CIRCLE).then((v) => {
      const last = v ? circles.find((c) => c.id === Number(v)) : null;
      setCircleId(
        (last ?? circles.find((c) => c.circle_type !== "solo") ?? circles[0])
          .id,
      );
    });
  }, [circles, circleId]);

  const pets = trip?.kind === "housesit" ? (trip.pets ?? []) : [];
  const tripStart = trip?.start_date;
  const tripEnd = trip ? (trip.end_date ?? trip.start_date) : undefined;

  function inTrip(date: string) {
    if (!tripStart || !tripEnd) return true;
    return date >= tripStart && date <= tripEnd;
  }

  // Name each day's place from its first photo with GPS (on the phone, free).
  useEffect(() => {
    let live = true;
    days.forEach((day) => {
      if (day.place || day.latitude === null || day.longitude === null) return;
      const k = `${day.latitude.toFixed(2)},${day.longitude.toFixed(2)}`;
      const known = places.current.get(k);
      const apply = (p: string | null) => {
        if (!live || !p) return;
        setDays((all) =>
          all.map((d) =>
            d.key === day.key && !d.place ? { ...d, place: p } : d,
          ),
        );
      };
      if (known !== undefined) apply(known);
      else
        placeName(day.latitude, day.longitude).then((p) => {
          places.current.set(k, p);
          apply(p);
        });
    });
    return () => {
      live = false;
    };
  }, [days]);

  function addToDays(current: Day[], items: { asset: Asset; date: string }[]) {
    const next = current.map((d) => ({ ...d, assets: [...d.assets] }));
    for (const { asset, date } of items) {
      let day = next.find((d) => date >= d.date && date <= d.lastDate);
      if (!day) {
        day = {
          key: date,
          date,
          lastDate: date,
          assets: [],
          title: "",
          place: "",
          latitude: null,
          longitude: null,
          pets: [],
        };
        next.push(day);
      }
      day.assets.push(asset);
      const f = factsFrom(asset);
      if (
        day.latitude === null &&
        f.latitude !== null &&
        f.longitude !== null
      ) {
        day.latitude = f.latitude;
        day.longitude = f.longitude;
      }
    }
    return next.sort((a, b) => a.date.localeCompare(b.date));
  }

  async function pick() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsMultipleSelection: true,
      selectionLimit: 0,
      orderedSelection: true,
      quality: 0.7,
      exif: true,
    });
    if (result.canceled) return;
    const have = new Set(
      [...days.flatMap((d) => d.assets), ...aside.map((a) => a.asset)].map(
        (a) => a.assetId ?? a.uri,
      ),
    );
    const fresh = result.assets.filter((a) => !have.has(a.assetId ?? a.uri));
    const keep: { asset: Asset; date: string }[] = [];
    const away: { asset: Asset; date: string | null }[] = [];
    for (const asset of fresh) {
      const d = factsFrom(asset).date;
      const date = d ? dayKey(d) : null;
      if (date && inTrip(date)) keep.push({ asset, date });
      else away.push({ asset, date });
    }
    setDays((cur) => addToDays(cur, keep));
    setAside((cur) => [...cur, ...away]);
  }

  // Set-aside photos join the closest day (or the first one when undated).
  function addAsideAnyway() {
    if (!days.length && aside.every((a) => !a.date)) {
      Alert.alert(
        "No dates in these photos",
        "Pick at least one photo that has a date first.",
      );
      return;
    }
    const items = aside.map(({ asset, date }) => {
      if (date && !tripStart) return { asset, date };
      const target = date ?? days[0]?.date ?? aside.find((a) => a.date)!.date!;
      if (!date || !days.length) return { asset, date: target };
      const closest = days.reduce((best, d) =>
        Math.abs(differenceInCalendarDays(localDay(d.date), localDay(date))) <
        Math.abs(differenceInCalendarDays(localDay(best.date), localDay(date)))
          ? d
          : best,
      );
      return { asset, date: closest.date };
    });
    setDays((cur) => addToDays(cur, items));
    setAside([]);
  }

  function update(key: string, patch: Partial<Day>) {
    setDays((all) => all.map((d) => (d.key === key ? { ...d, ...patch } : d)));
  }

  function mergeWithNext(index: number) {
    setDays((all) => {
      const a = all[index];
      const b = all[index + 1];
      if (!a || !b) return all;
      const merged: Day = {
        ...a,
        lastDate: b.lastDate,
        assets: [...a.assets, ...b.assets],
        title: a.title || b.title,
        pets: Array.from(new Set([...a.pets, ...b.pets])),
      };
      return [...all.slice(0, index), merged, ...all.slice(index + 2)];
    });
  }

  function removePhoto(key: string, asset: Asset) {
    setDays((all) =>
      all
        .map((d) =>
          d.key === key
            ? { ...d, assets: d.assets.filter((a) => a !== asset) }
            : d,
        )
        .filter((d) => d.assets.length > 0),
    );
  }

  function togglePet(day: Day, petId: number) {
    update(day.key, {
      pets: day.pets.includes(petId)
        ? day.pets.filter((p) => p !== petId)
        : [...day.pets, petId],
    });
  }

  // A new trip's where and when come from the photos.
  const first = days[0]?.date;
  const last = days[days.length - 1]?.lastDate;
  const topPlace = useMemo(() => {
    const counts = new Map<string, { n: number; day: Day }>();
    days.forEach((d) => {
      if (!d.place) return;
      const c = counts.get(d.place) ?? { n: 0, day: d };
      c.n += d.assets.length;
      counts.set(d.place, c);
    });
    return [...counts.values()].sort((a, b) => b.n - a.n)[0]?.day ?? null;
  }, [days]);
  const autoName = topPlace
    ? `${city(topPlace.place)} ${isSit ? "sit" : "trip"}`
    : "";
  const photoCount = days.reduce((n, d) => n + d.assets.length, 0);

  async function save() {
    if (!days.length) return;
    const circle = trip?.circle ?? circleId;
    if (!circle) {
      Alert.alert("Where does it go?", "Pick a circle for this trip.");
      return;
    }
    setSaving(true);
    let targetTrip = trip?.id ?? null;
    let remaining = days;
    try {
      if (!targetTrip) {
        setProgress("Making the trip…");
        const made = await createTrip({
          circle,
          title:
            name.trim() ||
            autoName ||
            `Trip, ${format(localDay(first!), "MMMM yyyy")}`,
          description: "",
          start_date: first!,
          end_date: last!,
          destination_name: topPlace?.place ?? "",
          latitude:
            topPlace?.latitude != null
              ? topPlace.latitude.toFixed(6)
              : undefined,
          longitude:
            topPlace?.longitude != null
              ? topPlace.longitude.toFixed(6)
              : undefined,
          kind: isSit ? "housesit" : "trip",
        });
        targetTrip = made.id;
      }
      AsyncStorage.setItem(LAST_CIRCLE, String(circle)).catch(() => {});

      const tripTitle = trip?.title ?? (name.trim() || autoName);
      for (let i = 0; i < days.length; i++) {
        const day = days[i];
        const uris = day.assets.map((a) => a.uri);
        setProgress(`Saving day ${i + 1} of ${days.length}…`);
        const petNames = pets
          .filter((p) => day.pets.includes(p.id))
          .map((p) => p.name);
        const title =
          day.title.trim() ||
          city(day.place) ||
          tripTitle ||
          format(localDay(day.date), "MMMM d");
        const description = petNames.length
          ? `With ${petNames.join(" and ").replace(/ and (?=.* and )/g, ", ")}.`
          : "";
        const base = {
          circleId: String(circle),
          trip: targetTrip,
          title,
          description,
          memoryDate: day.date,
          locationName: day.place,
          latitude: day.latitude != null ? day.latitude.toFixed(6) : undefined,
          longitude: day.longitude != null ? day.longitude.toFixed(6) : undefined,
          // Your circle hears about the first one only.
          quiet: i > 0,
        };

        // Straight to photo storage, then one small request for the memory.
        let keys = day.keys;
        if (!keys && !day.memoryId) {
          const up = await uploadPhotosDirect(uris, (n) =>
            setProgress(
              `Saving day ${i + 1} of ${days.length} · ${n} of ${uris.length} photos…`,
            ),
          );
          if (up) {
            keys = up;
            remaining = [{ ...day, keys }, ...days.slice(i + 1)];
          }
        }
        if (keys) {
          const k = keys;
          await twice(() => createMemory({ ...base, photoKeys: k }));
          remaining = days.slice(i + 1);
          continue;
        }

        // No photo storage (local runs): through the server, two at a time.
        let memoryId = day.memoryId;
        if (!memoryId) {
          const created = await twice(() =>
            createMemory({ ...base, imageUris: uris.slice(0, BATCH) }),
          );
          memoryId = created.data.id;
        }
        let sent = day.memoryId
          ? (day.sent ?? 0)
          : Math.min(BATCH, uris.length);
        remaining = [{ ...day, memoryId, sent }, ...days.slice(i + 1)];
        for (let at = sent; at < uris.length; at += BATCH) {
          setProgress(
            `Saving day ${i + 1} of ${days.length} · ${Math.min(at + BATCH, uris.length)} of ${uris.length} photos…`,
          );
          const id = memoryId;
          await twice(() => addMemoryPhotos(id, uris.slice(at, at + BATCH)));
          sent = Math.min(at + BATCH, uris.length);
          remaining = [{ ...day, memoryId, sent }, ...days.slice(i + 1)];
        }
        remaining = days.slice(i + 1);
      }
      queryClient.invalidateQueries({ queryKey: ["memories"] });
      queryClient.invalidateQueries({ queryKey: ["trips"] });
      queryClient.invalidateQueries({ queryKey: ["trip", targetTrip] });
      queryClient.invalidateQueries({ queryKey: ["circles"] });
      router.replace({
        pathname: "/circles/[id]/trips/[tripId]",
        params: { id: String(circle), tripId: String(targetTrip) },
      });
    } catch (error: any) {
      console.error("Import photos error:", error.response?.data || error);
      const done =
        days.length -
        remaining.filter((d) => !d.memoryId || (d.sent ?? 0) < d.assets.length)
          .length;
      // Keep what's left so Save carries on where it stopped.
      setDays(remaining);
      if (targetTrip && !trip) router.setParams({ tripId: String(targetTrip) });
      Alert.alert(
        "Couldn’t save everything",
        done
          ? `Saved ${done} of ${days.length} days. Tap Save to try the rest.`
          : "Please try again.",
      );
    } finally {
      setSaving(false);
      setProgress("");
    }
  }

  const heading = trip ? "Add photos" : "Add a past trip";

  return (
    <AppScreen padded={false}>
      <ScrollView
        contentContainerStyle={s.page}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Pressable
          accessibilityRole="button"
          onPress={() => router.back()}
          hitSlop={10}
          style={s.cancel}
        >
          <X size={18} color={colors.textMuted} />
          <AppText style={s.cancelText}>Cancel</AppText>
        </Pressable>
        {trip ? (
          <AppText style={st.kicker}>{trip.title.toUpperCase()}</AppText>
        ) : null}
        <AppText style={[s.title, trip && { marginTop: 2 }]}>{heading}</AppText>

        {!days.length && !aside.length ? (
          <>
            <AppText style={st.lead}>
              {trip
                ? "Pick every photo from the whole time, as many as you like. They sort themselves into one memory per day."
                : "Pick every photo from the trip. The dates and places fill in from the photos, and each day becomes a memory."}
            </AppText>
            <Pressable
              accessibilityRole="button"
              onPress={pick}
              style={st.pickTile}
            >
              <ImagePlus size={30} color={colors.primary} />
              <AppText style={st.pickTitle}>Choose photos</AppText>
              <AppText style={st.pickHint}>
                Tip: in Photos, tap the first one and drag to select a whole day
                at once.
              </AppText>
            </Pressable>
          </>
        ) : (
          <>
            {!trip && first && last ? (
              <>
                <View style={st.summary}>
                  <Sparkles size={18} color={colors.primary} />
                  <AppText style={st.summaryText}>
                    {topPlace ? `${topPlace.place.split(",")[0]} · ` : ""}
                    {rangeLabel(first, last)} · {photoCount} photos
                  </AppText>
                  <Pressable
                    accessibilityRole="button"
                    onPress={pick}
                    hitSlop={8}
                  >
                    <AppText style={st.summaryLink}>Add more</AppText>
                  </Pressable>
                </View>
                <AppText style={s.label}>Name</AppText>
                <TextInput
                  value={name}
                  onChangeText={setName}
                  placeholder={autoName || "Lisbon trip"}
                  placeholderTextColor={colors.textSubtle}
                  style={s.input}
                />
                <AppText style={s.label}>What was it?</AppText>
                <View style={s.chips}>
                  {[
                    { on: !isSit, label: "Trip", press: () => setIsSit(false) },
                    {
                      on: isSit,
                      label: "House-sit",
                      press: () => setIsSit(true),
                    },
                  ].map((c) => (
                    <Pressable
                      key={c.label}
                      accessibilityRole="button"
                      accessibilityState={{ selected: c.on }}
                      onPress={c.press}
                      style={[s.chip, c.on && s.chipOn]}
                    >
                      <AppText style={[s.chipText, c.on && s.chipTextOn]}>
                        {c.label}
                      </AppText>
                    </Pressable>
                  ))}
                </View>
                <AppText style={s.label}>Goes in</AppText>
                <View style={s.chips}>
                  {circles.map((c) => {
                    const on = c.id === circleId;
                    return (
                      <Pressable
                        key={c.id}
                        accessibilityRole="button"
                        accessibilityState={{ selected: on }}
                        onPress={() => setCircleId(c.id)}
                        style={[s.chip, on && s.chipOn]}
                      >
                        <AppText
                          style={[s.chipText, on && s.chipTextOn]}
                          numberOfLines={1}
                        >
                          {c.circle_type === "solo" ? "Just me" : c.name}
                        </AppText>
                      </Pressable>
                    );
                  })}
                </View>
              </>
            ) : (
              <View style={st.summary}>
                <Sparkles size={18} color={colors.primary} />
                <AppText style={st.summaryText}>
                  {photoCount} photos · {days.length}{" "}
                  {days.length === 1 ? "day" : "days"}
                </AppText>
                <Pressable
                  accessibilityRole="button"
                  onPress={pick}
                  hitSlop={8}
                >
                  <AppText style={st.summaryLink}>Add more</AppText>
                </Pressable>
              </View>
            )}

            {days.length ? (
              <AppText style={st.sectionTitle}>
                {days.length === 1
                  ? "ONE MEMORY"
                  : `${days.length} MEMORIES, ONE PER DAY`}
              </AppText>
            ) : null}

            {days.map((day, index) => (
              <View key={day.key}>
                <View style={st.day}>
                  <View style={st.dayTop}>
                    <AppText style={st.dayDate}>{dayLabel(day)}</AppText>
                    <AppText style={st.dayCount}>
                      {day.assets.length}{" "}
                      {day.assets.length === 1 ? "photo" : "photos"}
                    </AppText>
                  </View>
                  <View style={st.dayPlace}>
                    <MapPin size={13} color={colors.textSubtle} />
                    <AppText style={st.dayPlaceText} numberOfLines={1}>
                      {day.place || "No place in the photos"}
                    </AppText>
                  </View>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={st.thumbs}
                  >
                    {day.assets.map((a) => (
                      <View key={a.assetId ?? a.uri}>
                        <Image
                          source={{ uri: a.uri }}
                          style={st.thumb}
                          contentFit="cover"
                        />
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel="Leave this photo out"
                          hitSlop={6}
                          onPress={() => removePhoto(day.key, a)}
                          style={st.thumbX}
                        >
                          <X size={10} strokeWidth={3} color={colors.onImage} />
                        </Pressable>
                      </View>
                    ))}
                  </ScrollView>
                  <TextInput
                    value={day.title}
                    onChangeText={(t) => update(day.key, { title: t })}
                    placeholder={
                      city(day.place)
                        ? `${city(day.place)} (or name this day)`
                        : "Name this day (optional)"
                    }
                    placeholderTextColor={colors.textSubtle}
                    style={st.dayInput}
                  />
                  {pets.length ? (
                    <View style={st.pets}>
                      {pets.map((p) => {
                        const on = day.pets.includes(p.id);
                        return (
                          <Pressable
                            key={p.id}
                            accessibilityRole="button"
                            accessibilityState={{ selected: on }}
                            onPress={() => togglePet(day, p.id)}
                            style={[st.pet, on && st.petOn]}
                          >
                            <PawPrint
                              size={12}
                              color={on ? colors.background : colors.textMuted}
                            />
                            <AppText style={[st.petText, on && st.petTextOn]}>
                              {p.name}
                            </AppText>
                          </Pressable>
                        );
                      })}
                    </View>
                  ) : null}
                </View>
                {index < days.length - 1 ? (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => mergeWithNext(index)}
                    style={st.merge}
                    hitSlop={6}
                  >
                    <ArrowDownToLine size={14} color={colors.textMuted} />
                    <AppText style={st.mergeText}>
                      Merge with {format(localDay(days[index + 1].date), "EEE")}
                    </AppText>
                  </Pressable>
                ) : null}
              </View>
            ))}

            {aside.length ? (
              <View style={st.aside}>
                <AppText style={st.asideTitle}>
                  {aside.length} {aside.length === 1 ? "photo" : "photos"} set
                  aside
                </AppText>
                <AppText style={st.asideText}>
                  {tripStart && tripEnd
                    ? `Taken outside ${rangeLabel(tripStart, tripEnd)}, or the photo has no date.`
                    : "These photos have no date."}
                </AppText>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={st.thumbs}
                >
                  {aside.map(({ asset }) => (
                    <Image
                      key={asset.assetId ?? asset.uri}
                      source={{ uri: asset.uri }}
                      style={[st.thumb, { opacity: 0.6 }]}
                      contentFit="cover"
                    />
                  ))}
                </ScrollView>
                <Pressable
                  accessibilityRole="button"
                  onPress={addAsideAnyway}
                  hitSlop={6}
                >
                  <AppText style={st.asideLink}>Add them anyway</AppText>
                </Pressable>
              </View>
            ) : null}

            {days.length ? (
              <>
                <Pressable
                  accessibilityRole="button"
                  disabled={saving}
                  onPress={save}
                  style={s.save}
                >
                  <SunsetFill />
                  {saving ? (
                    <LoadingDots />
                  ) : (
                    <AppText style={st.saveText}>
                      {trip
                        ? `Save ${days.length} ${days.length === 1 ? "memory" : "memories"}`
                        : `Add trip and ${days.length} ${days.length === 1 ? "memory" : "memories"}`}
                    </AppText>
                  )}
                </Pressable>
                {progress ? (
                  <AppText style={st.progress}>{progress}</AppText>
                ) : null}
              </>
            ) : null}
          </>
        )}
      </ScrollView>
    </AppScreen>
  );
}
