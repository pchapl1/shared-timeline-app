import { Pressable, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { circleTabsStyles as styles } from '@/styles/circles/circleTabsStyles';

export type CircleTab = 'timeline' | 'trips' | 'members' | 'albums';

type Props = {
  activeTab: CircleTab;
  onChangeTab: (tab: CircleTab) => void;
};

const tabs = [
  { key: 'timeline' as const, label: 'Timeline' },
  { key: 'trips' as const, label: 'Plans' },
  { key: 'albums' as const, label: 'Photos' },
  { key: 'members' as const, label: 'People' },
];

// Quiet underline tabs, the same as the trip page.
export function CircleTabs({ activeTab, onChangeTab }: Props) {
  return (
    <View style={styles.container}>
      {tabs.map(({ key, label }) => {
        const isActive = key === activeTab;
        return (
          <Pressable
            key={key}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
            style={[styles.tab, isActive && styles.activeTab]}
            onPress={() => onChangeTab(key)}
          >
            <AppText style={[styles.tabText, isActive && styles.activeTabText]} numberOfLines={1}>
              {label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}
