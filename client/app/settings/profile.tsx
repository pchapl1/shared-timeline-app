// Your profile: photo, name, a short bio, home city, and the cover photo
// on the Me tab (pick from your memories, or leave it on your newest).

import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, TextInput, View } from 'react-native';

import { Photo as Image } from '@/components/ui/Photo';
import * as ImagePicker from 'expo-image-picker';

import { AppButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';
import { Avatar } from '@/components/me/MeBits';
import { BackLink } from '@/components/me/PageBits';
import { useMe, useMyYear, useUpdateMe, useUploadMyPhoto } from '@/hooks/me/useMe';
import { colors } from '@/theme/colors';
import { meStyles as styles } from '@/styles/me/meStyles';
import { LoadingDots } from '@/components/ui/loading';

export default function ProfileScreen() {
  const { data: me } = useMe();
  const thisYear = new Date().getFullYear();
  const { data: year } = useMyYear(thisYear);
  const { data: lastYear } = useMyYear(thisYear - 1);
  const update = useUpdateMe();
  const upload = useUploadMyPhoto();

  const [name, setName] = useState('');
  const [bio, setBio] = useState('');
  const [city, setCity] = useState('');

  useEffect(() => {
    if (!me) return;
    setName(me.display_name);
    setBio(me.bio);
    setCity(me.home_city);
  }, [me]);

  const covers = [...(year?.photos ?? []), ...(lastYear?.photos ?? [])]
    .filter((photo, index, all) => all.findIndex((other) => other.memory === photo.memory) === index)
    .slice(0, 8);

  async function pickPhoto() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (result.canceled) return;
    upload.mutate(result.assets[0].uri, {
      onError: () => Alert.alert('Error', 'Could not upload the photo.'),
    });
  }

  function photoOptions() {
    if (!me?.photo_url) return void pickPhoto();
    Alert.alert('Your photo', undefined, [
      { text: 'Choose a new photo', onPress: () => void pickPhoto() },
      { text: 'Remove photo', style: 'destructive', onPress: () => update.mutate({ remove_photo: true }) },
      { text: 'Cancel', style: 'cancel' },
    ]);
  }

  function save() {
    update.mutate(
      { display_name: name.trim(), bio: bio.trim(), home_city: city.trim() },
      {
        onSuccess: () => Alert.alert('Saved'),
        onError: () => Alert.alert('Error', 'Could not save. The bio can be up to 160 characters.'),
      }
    );
  }

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.pageContent} keyboardShouldPersistTaps="handled">
      <BackLink label="Settings" />
      <AppText style={styles.pageTitle}>Profile</AppText>

      <Pressable accessibilityRole="button" style={styles.photoPick} onPress={photoOptions}>
        <Avatar me={me} size={110} />
        {upload.isPending ? (
          <View style={{ marginTop: 10 }}><LoadingDots color={colors.primary} /></View>
        ) : (
          <AppText style={styles.photoLink}>{me?.photo_url ? 'Change photo' : 'Add a photo'}</AppText>
        )}
      </Pressable>

      <AppText style={styles.label}>Name</AppText>
      <TextInput
        style={styles.input}
        value={name}
        onChangeText={setName}
        placeholder={me?.username}
        placeholderTextColor={colors.textSubtle}
        maxLength={60}
      />

      <AppText style={styles.label}>Bio</AppText>
      <TextInput
        style={[styles.input, { minHeight: 70, textAlignVertical: 'top' }]}
        value={bio}
        onChangeText={setBio}
        placeholder="A line about you (optional)"
        placeholderTextColor={colors.textSubtle}
        maxLength={160}
        multiline
      />

      <AppText style={styles.label}>Home city</AppText>
      <TextInput
        style={styles.input}
        value={city}
        onChangeText={setCity}
        placeholder="Where you live (optional)"
        placeholderTextColor={colors.textSubtle}
        maxLength={80}
      />
      <AppText style={styles.note}>Your circles see your name, photo and bio. Only you see the rest of the Me tab.</AppText>

      <AppButton loading={update.isPending} title={'Save'} onPress={save} style={{ marginTop: 16 }} />

      <AppText style={styles.group}>COVER PHOTO</AppText>
      <AppText style={[styles.note, { marginTop: 0, marginBottom: 10 }]}>
        The banner on your Me tab. Leave it on “Newest” and it follows your latest memory.
      </AppText>
      <View style={styles.coverGrid}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected: !me?.cover_memory }}
          style={[styles.coverThumb, { backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' }, !me?.cover_memory && styles.coverThumbOn]}
          onPress={() => update.mutate({ cover_memory: null })}
        >
          <AppText style={styles.rowTitle}>Newest</AppText>
        </Pressable>
        {covers.map((photo) => {
          const on = me?.cover_memory === photo.memory;
          return (
            <Pressable
              key={photo.memory}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              style={[styles.coverThumb, on && styles.coverThumbOn]}
              onPress={() => update.mutate({ cover_memory: photo.memory })}
            >
              <Image source={{ uri: photo.url }} style={{ flex: 1 }} contentFit="cover" />
            </Pressable>
          );
        })}
      </View>
    </ScrollView>
  );
}
