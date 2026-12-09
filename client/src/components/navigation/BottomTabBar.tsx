// src/components/navigation/BottomTabBar.tsx

import { useMemo, useState } from 'react';

import { LayoutChangeEvent, Modal, Pressable, View } from 'react-native';

import { Camera, Plane, Plus, UsersRound, House } from 'lucide-react-native';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { router, usePathname } from 'expo-router';

import {
  CirclesIcon,
  MapIcon,
  MeIcon,
  TimelineIcon,
} from '@/components/navigation/TabIcons';
import { AppText } from '@/components/ui/AppText';
import { colors } from '@/theme/colors';
import { bottomTabBarStyles as styles } from '@/styles/bottomTabBarStyles';

// "The path" bar: the tabs are stops on a glowing line, like the path in
// the Timelines logo. The active stop glows orange like the logo's pin.
const tabs = [
  { routeName: 'timeline/index', label: 'Timeline', icon: TimelineIcon },
  { routeName: 'circles/index', label: 'Circles', icon: CirclesIcon },
  { routeName: 'map/index', label: 'Map', icon: MapIcon },
  { routeName: 'profile/index', label: 'Me', icon: MeIcon },
];

const STOP_SIZE = 46;
const PATH_Y = STOP_SIZE / 2;

// A gentle wave through the centre of every stop.
function buildPath(width: number) {
  const step = width / tabs.length;
  const xs = tabs.map((_, i) => step * (i + 0.5));
  const ys = xs.map((_, i) => PATH_Y + (i % 2 === 0 ? 3 : -3));
  let d = `M0 ${PATH_Y + 8}`;
  let prevX = 0;
  let prevY = PATH_Y + 8;
  const points = [...xs.map((x, i) => [x, ys[i]]), [width, PATH_Y - 6]];
  for (const [x, y] of points) {
    const mid = (prevX + x) / 2;
    d += ` C${mid} ${prevY} ${mid} ${y} ${x} ${y}`;
    prevX = x;
    prevY = y;
  }
  return d;
}

type Props = {
  state: any;
  navigation: any;
};

export function BottomTabBar({ state, navigation }: Props) {
  const [isCreateMenuOpen, setIsCreateMenuOpen] = useState(false);
  const [barWidth, setBarWidth] = useState(0);

  function onBarLayout(event: LayoutChangeEvent) {
    setBarWidth(event.nativeEvent.layout.width);
  }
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

  function goToAddHousesit() {
    closeCreateMenu();
    if (activeCircleId) {
      router.push({ pathname: '/circles/[id]/add-housesit', params: { id: activeCircleId } });
      return;
    }
    router.push('/add-housesit');
  }

  // Full-screen pages (forms and a memory's photos) hide the bar and the +.
  if (/\/(add-memory|add-trip|add-gathering|add-housesit|edit|invite)(\/|$)/.test(pathname) || /\/memories\/\d+$/.test(pathname)) {
    return null;
  }

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Create something new"
        style={styles.createButton}
        onPress={() => setIsCreateMenuOpen(true)}
      >
        <Plus size={26} strokeWidth={2.4} color={colors.background} />
      </Pressable>

      <View pointerEvents="box-none" style={styles.wrapper}>
        <View style={styles.bar} onLayout={onBarLayout}>
          {barWidth > 0 && (
            <Svg
              pointerEvents="none"
              width={barWidth}
              height={STOP_SIZE}
              style={styles.path}
            >
              <Defs>
                <LinearGradient id="tabPath" x1="0" y1="0" x2="1" y2="0">
                  <Stop offset="0" stopColor={colors.text} stopOpacity={0.9} />
                  <Stop offset="1" stopColor={colors.warning} stopOpacity={0.5} />
                </LinearGradient>
              </Defs>
              <Path
                d={buildPath(barWidth)}
                stroke="url(#tabPath)"
                strokeWidth={2.5}
                fill="none"
              />
            </Svg>
          )}

          {tabs.map((tab) => {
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
                style={styles.tabItem}
                onPress={() => {
                  if (!isFocused) {
                    navigation.navigate(tab.routeName);
                  }
                }}
              >
                <View style={[styles.stop, isFocused && styles.activeStop]}>
                  <Icon
                    size={20}
                    color={isFocused ? colors.background : colors.textMuted}
                  />
                </View>

                <AppText
                  style={[styles.label, isFocused && styles.activeLabel]}
                >
                  {tab.label}
                </AppText>
              </Pressable>
            );
          })}
        </View>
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
              onPress={goToAddHousesit}
            >
              <View style={styles.createMenuIcon}>
                <House size={22} color={colors.primary} />
              </View>

              <View style={styles.createMenuText}>
                <AppText style={styles.createMenuItemTitle}>
                  House-sit
                </AppText>
                <AppText style={styles.createMenuItemSubtitle}>
                  From TrustedHousesitters screenshots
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