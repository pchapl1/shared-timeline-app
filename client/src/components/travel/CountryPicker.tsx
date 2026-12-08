import { useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, TextInput, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { visaStyles as styles } from '@/styles/travel/visaStyles';
import { colors } from '@/theme/colors';
import { searchCountries } from '@/utils/travel/countries';

import { CountryBadge } from './TravelBits';

export function CountryPicker({
  visible, title = 'Choose a country', onPick, onClose,
}: {
  visible: boolean;
  title?: string;
  onPick: (code: string) => void;
  onClose: () => void;
}) {
  const [q, setQ] = useState('');
  const list = useMemo(() => searchCountries(q), [q]);
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.sheetBackdrop} onPress={onClose}>
        <Pressable style={[styles.sheet, { height: '80%' }]} onPress={() => {}}>
          <View style={styles.grabber} />
          <AppText style={styles.sheetTitle}>{title}</AppText>
          <TextInput
            value={q}
            onChangeText={setQ}
            placeholder="Search countries"
            placeholderTextColor={colors.textSubtle}
            style={styles.input}
            autoFocus
          />
          <FlatList
            data={list}
            keyExtractor={(c) => c.code}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }) => (
              <Pressable
                accessibilityRole="button"
                style={styles.row}
                onPress={() => {
                  setQ('');
                  onPick(item.code);
                }}
              >
                <CountryBadge code={item.code} size={32} />
                <AppText style={styles.title}>{item.name}</AppText>
              </Pressable>
            )}
          />
        </Pressable>
      </Pressable>
    </Modal>
  );
}
