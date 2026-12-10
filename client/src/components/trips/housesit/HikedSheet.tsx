// After a hike: tap the pets who came, then save, or save and make a memory
// with the trail's stats already written in.

import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';

import { Photo as Image } from '@/components/ui/Photo';
import { Cat, Dog, PawPrint } from 'lucide-react-native';

import { AppText } from '@/components/ui/AppText';
import { SunsetFill } from '@/components/ui/SunsetFill';
import { Sheet } from '@/components/trips/TripAddSheets';
import { colors } from '@/theme/colors';
import { tripPageStyles as page } from '@/styles/trips/tripPageStyles';
import { sitStyles as styles } from '@/styles/trips/sitStyles';
import { getAbsoluteImageUrl } from '@/utils/images/images';
import { climbLabel, distanceLabel, durationLabel } from '@/utils/trips/hikeUnits';

import type { PetSpecies, TripIdea, TripPet } from '@/types/trip';
import { LoadingDots } from '@/components/ui/loading';

const SPECIES_ICON: Record<PetSpecies, typeof Dog> = { dog: Dog, cat: Cat, other: PawPrint };

const names = (list: string[]) =>
  list.length <= 1 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`;

// "2.8 mi · ↑ 400 ft · 1h 30, with Toppy and Turtle."
export function hikeStory(idea: TripIdea, pets: TripPet[], petIds: number[]) {
  const stats = [distanceLabel(idea.distance_km), climbLabel(idea.elevation_m), durationLabel(idea.duration_min)]
    .filter(Boolean)
    .join(' · ');
  const along = names(pets.filter((p) => petIds.includes(p.id)).map((p) => p.name));
  return [stats, along && `with ${along}`].filter(Boolean).join(', ') + (stats || along ? '.' : '');
}

type Props = {
  visible: boolean;
  pets: TripPet[];
  saving: boolean;
  onClose: () => void;
  onSave: (petIds: number[], memory: boolean) => void;
};

export function HikedSheet({ visible, pets, saving, onClose, onSave }: Props) {
  // Dogs usually come; cats usually don't.
  const [picked, setPicked] = useState<number[]>([]);
  useEffect(() => {
    if (visible) setPicked(pets.filter((p) => p.species === 'dog').map((p) => p.id));
  }, [visible, pets]);

  const toggle = (id: number) =>
    setPicked((list) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]));

  return (
    <Sheet visible={visible} title="Nice hike! Who came along?" onClose={onClose}>
      {pets.length === 0 ? (
        <AppText style={[styles.hint, { marginBottom: 14 }]}>No pets on this plan.</AppText>
      ) : (
        <View style={[styles.pets, { marginBottom: 18 }]}>
          {pets.map((pet) => {
            const Icon = SPECIES_ICON[pet.species] ?? PawPrint;
            const photo = getAbsoluteImageUrl(pet.photo);
            const on = picked.includes(pet.id);
            return (
              <Pressable
                key={pet.id}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                accessibilityLabel={pet.name}
                style={styles.pet}
                onPress={() => toggle(pet.id)}
              >
                <View style={[styles.petFace, on ? styles.petFaceOn : styles.petFaceOff]}>
                  {photo ? (
                    <Image source={{ uri: photo }} style={styles.petImage} contentFit="cover" />
                  ) : (
                    <Icon size={28} color={colors.primary} />
                  )}
                </View>
                <AppText style={[styles.petName, !on && { color: colors.textMuted }]} numberOfLines={1}>
                  {pet.name}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      )}

      <Pressable
        accessibilityRole="button"
        disabled={saving}
        onPress={() => onSave(picked, true)}
        style={styles.bigButton}
      >
        <SunsetFill />
        {saving ? (
          <LoadingDots />
        ) : (
          <AppText style={[page.addButtonText, { fontSize: 16 }]}>Save it as a memory</AppText>
        )}
      </Pressable>
      <Pressable accessibilityRole="button" disabled={saving} onPress={() => onSave(picked, false)} style={styles.quietButton}>
        <AppText style={styles.link}>Just mark it hiked</AppText>
      </Pressable>
    </Sheet>
  );
}
