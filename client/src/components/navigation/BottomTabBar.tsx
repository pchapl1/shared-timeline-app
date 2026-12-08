// src/components/navigation/BottomTabBar.tsx

import { useMemo, useState } from 'react';

import { Modal, Pressable, View } from 'react-native';

import {
  Camera,
  CircleUserRound,
  List,
  MapPin,
  Plane,
  Plus,
  UsersRound,
} from 'lucide-react-native';
import { router, usePathname } from 'expo-router';

import { AppText } from '@/components/ui/AppText';
import { colors } from '@/theme/colors';
import { bottomTabBarStyles as styles } from '@/styles/bottomTabBarStyles';

const tabs = [
  { routeName: 'timeline/index', label: 'Timeline', icon: List },
  { routeName: 'circles/index', label: 'Circles', icon: UsersRound },
  { routeName: 'create', label: '', icon: Plus, isCreate: true },
  { routeName: 'map/index', label: 'Map', icon: MapPin },
  { routeName: 'profile/index', label: 'Profile', icon: CircleUserRound },
];

type Props = {
  state: any;
  navigation: any;
};

export function BottomTabBar({ state, navigation }: Props) {
  const [isCreateMenuOpen, setIsCreateMenuOpen] = useState(false);
  const pathname = usePathname();

  const activeCircleId = useMemo(() => {
    const match = pathname.match(/^\/circles\/(\d+)/);
    return match?.[1] ?? null;
  }, [pathname]);

  function closeCreateMenu() {
    setIsCreateMenuOpen(false);
  }

  function goToCreateCircle() {
    closeCreateMenu();
    router.push('/create-circle');
  }

  function goToChooseCircleForMemory() {
    closeCreateMenu();

    if (activeCircleId) {
      router.push({
        pathname: '/circles/[id]/add-memory',
        params: { id: activeCircleId },
      });

      return;
    }

    router.push('/create-memory');
  }

  function goToChooseCircleForTrip() {
    closeCreateMenu();

    if (activeCircleId) {
      router.push({
        pathname: '/circles/[id]/add-trip',
        params: { id: activeCircleId },
      });

      return;
    }

    router.push('/create-trip');
  }

  const navTabs = tabs.filter((tab) => !tab.isCreate);

  return (
    <>
      <View pointerEvents="box-none" style={styles.wrapper}>
        <View style={styles.capsule}>
          {navTabs.map((tab) => {
            const routeIndex = state.routes.findIndex(
              (route: any) => route.name === tab.routeName
            );

            const isFocused = state.index === routeIndex;
            const Icon = tab.icon;

            return (
              <Pressable
                key={tab.routeName}
                accessibilityRole="button"
                accessibilityLabel={tab.label}
                accessibilityState={{ selected: isFocused }}
                style={[styles.tabItem, isFocused && styles.activeTab]}
                onPress={() => {
                  if (!isFocused) {
                    navigation.navigate(tab.routeName);
                  }
                }}
              >
                <Icon
                  size={20}
                  strokeWidth={2.2}
                  color={isFocused ? colors.textInverse : colors.textMuted}
                />

                {isFocused && (
                  <AppText style={styles.activeLabel}>{tab.label}</AppText>
                )}
              </Pressable>
            );
          })}
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Create something new"
          style={styles.createButton}
          onPress={() => setIsCreateMenuOpen(true)}
        >
          <Plus size={26} strokeWidth={2.6} color={colors.background} />
        </Pressable>
      </View>

      <Modal
        visible={isCreateMenuOpen}
        transparent
        animationType="fade"
        onRequestClose={closeCreateMenu}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={closeCreateMenu}
        >
          <Pressable style={styles.createMenu}>
            <View style={styles.createMenuHandle} />

            <AppText style={styles.createMenuTitle}>
              Create something new
            </AppText>

            <Pressable
              style={styles.createMenuItem}
              onPress={goToChooseCircleForMemory}
            >
              <View style={styles.createMenuIcon}>
                <Camera size={22} color={colors.primary} />
              </View>

              <View style={styles.createMenuText}>
                <AppText style={styles.createMenuItemTitle}>
                  Memory
                </AppText>
                <AppText style={styles.createMenuItemSubtitle}>
                  {activeCircleId
                    ? 'Add to this circle'
                    : 'Capture a moment'}
                </AppText>
              </View>
            </Pressable>

            <Pressable
              style={styles.createMenuItem}
              onPress={goToChooseCircleForTrip}
            >
              <View style={styles.createMenuIcon}>
                <Plane size={22} color={colors.primary} />
              </View>

              <View style={styles.createMenuText}>
                <AppText style={styles.createMenuItemTitle}>
                  Trip
                </AppText>
                <AppText style={styles.createMenuItemSubtitle}>
                  {activeCircleId
                    ? 'Add to this circle'
                    : 'Plan or save a shared trip'}
                </AppText>
              </View>
            </Pressable>

            <Pressable
              style={styles.createMenuItem}
              onPress={goToCreateCircle}
            >
              <View style={styles.createMenuIcon}>
                <UsersRound size={22} color={colors.primary} />
              </View>

              <View style={styles.createMenuText}>
                <AppText style={styles.createMenuItemTitle}>
                  Circle
                </AppText>
                <AppText style={styles.createMenuItemSubtitle}>
                  Start a shared timeline
                </AppText>
              </View>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}