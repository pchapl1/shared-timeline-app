// The round + on a page (Phillip's pick, Dec 9: "Round +", one Add in the same
// spot on every page). Opens the iPhone's own action sheet with what you can
// add right here.

import { ActionSheetIOS, Alert, Platform } from 'react-native';

export type AddOption = { label: string; onPress: () => void };

export function showAddMenu(title: string, options: AddOption[]) {
  if (options.length === 1) {
    options[0].onPress();
    return;
  }
  if (Platform.OS === 'ios') {
    ActionSheetIOS.showActionSheetWithOptions(
      { title, options: [...options.map((o) => o.label), 'Cancel'], cancelButtonIndex: options.length },
      (index) => {
        if (index < options.length) options[index].onPress();
      },
    );
    return;
  }
  Alert.alert(title, undefined, [
    ...options.map((o) => ({ text: o.label, onPress: o.onPress })),
    { text: 'Cancel', style: 'cancel' as const },
  ]);
}
