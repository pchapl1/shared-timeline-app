import { StyleSheet } from 'react-native';

import { colors } from '@/theme/colors';
import { themed } from '@/theme/scheme';

export const circleTabsStyles = themed(() => StyleSheet.create({
  container: {
    flexDirection: 'row',
    gap: 24,
    marginHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },

  tab: {
    paddingVertical: 10,
    borderBottomWidth: 2.5,
    borderBottomColor: 'transparent',
    marginBottom: -1,
  },

  activeTab: {
    borderBottomColor: colors.primary,
  },

  tabText: {
    fontSize: 15,
    fontWeight: '500',
    color: colors.textSubtle,
  },

  activeTabText: {
    fontWeight: '700',
    color: colors.text,
  },
}));
