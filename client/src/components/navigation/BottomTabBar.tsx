// src/components/navigation/BottomTabBar.tsx

import { useMemo, useState } from 'react';

import { LayoutChangeEvent, Modal, Pressable, View } from 'react-native';

import { Camera, CalendarHeart, ChevronLeft, ChevronRight, House, Plane, Plus, UsersRound, UtensilsCrossed } from 'lucide-react-native';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { router, usePathname } from 'expo-router';

import {
  CirclesIcon,
  MapIcon,
  MeIcon,
  TimelineIcon,
} from '@/components/navigation/TabIcons';
import { AppText } from '@/components/ui/AppText';
import { SunsetFill } from '@/components/ui/SunsetFill';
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
const SLOTS = tabs.length + 1; // the + sits in the middle, as a stop on the line

function buildPath(width: number) {
  const step = width / SLOTS;
  const xs = Array.from({ length: SLOTS }, (_, i) => step * (i + 0.5));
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
  const [menu, setMenu] = useState<null | 'main' | 'plan'>(null);
  const [barWidth, setBarWidth] = useState(0);
  const pathname = usePathname();

  function onBarLayout(event: LayoutChangeEvent) {
    setBarWidth(event.nativeEvent.layout.width);
  }

  // Inside a circle, new things go there by default (you can still change it).
  const activeCircleId = useMemo(() => pathname.match(/^\/circles\/(\d+)/)?.[1] ?? null, [pathname]);

  function go(inCircle: string, global: string) {
    setMenu(null);
    if (activeCircleId) router.push({ pathname: inCircle as never, params: { id: activeCircleId } } as never);
    else router.push(global as never);
  }

  // Full-screen pages (forms and a memory's photos) hide the bar and the +.
  if (/\/(add-memory|import-photos|add-trip|add-gathering|add-housesit|edit|invite)(\/|$)/.test(pathname) || /\/memories\/\d+$/.test(pathname)) {
    return null;
  }

  const renderTab = (tab: (typeof tabs)[number]) => {
    const routeIndex = state.routes.findIndex((route: any) => route.name === tab.routeName);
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
          if (!isFocused) navigation.navigate(tab.routeName);
        }}
      >
        <View style={[styles.stop, isFocused && styles.activeStop]}>
          <Icon size={20} color={isFocused ? colors.background : colors.textMuted} />
        </View>
        <AppText style={[styles.label, isFocused && styles.activeLabel]}>{tab.label}</AppText>
      </Pressable>
    );
  };

  const half = Math.ceil(tabs.length / 2);

  return (
    <>
      <View pointerEvents="box-none" style={styles.wrapper}>
        <View style={styles.bar} onLayout={onBarLayout}>
          {barWidth > 0 && (
            <Svg pointerEvents="none" width={barWidth} height={STOP_SIZE} style={styles.path}>
              <Defs>
                {/* Absolute coordinates: the bounding-box gradient drew nothing on iPhone (Phillip, Dec 10). */}
                <LinearGradient id="tabPathLine" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={barWidth} y2="0">
                  <Stop offset="0" stopColor={colors.text} stopOpacity={0.9} />
                  <Stop offset="1" stopColor={colors.warning} stopOpacity={0.7} />
                </LinearGradient>
              </Defs>
              {/* Solid line underneath, so the path shows even if the gradient doesn't. */}
              <Path d={buildPath(barWidth)} stroke={colors.textMuted} strokeOpacity={0.6} strokeWidth={2.5} fill="none" />
              <Path d={buildPath(barWidth)} stroke="url(#tabPathLine)" strokeWidth={2.5} fill="none" />
            </Svg>
          )}

          {tabs.slice(0, half).map(renderTab)}

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Create something new"
            style={styles.tabItem}
            onPress={() => setMenu('main')}
          >
            <View style={styles.plus}>
              <SunsetFill />
              <View style={{ zIndex: 1 }}>
                <Plus size={26} strokeWidth={2.4} color={colors.textInverse} />
              </View>
            </View>
          </Pressable>

          {tabs.slice(half).map(renderTab)}
        </View>
      </View>

      <Modal visible={menu !== null} transparent animationType="fade" onRequestClose={() => setMenu(null)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setMenu(null)}>
          <Pressable style={styles.createMenu}>
            <View style={styles.createMenuHandle} />

            {menu === 'plan' ? (
              <>
                <Pressable style={styles.menuBack} onPress={() => setMenu('main')} accessibilityRole="button" hitSlop={8}>
                  <ChevronLeft size={20} color={colors.textMuted} />
                  <AppText style={[styles.createMenuTitle, { marginBottom: 0 }]}>Plan something</AppText>
                </Pressable>
                <MenuRow icon={Plane} title="Trip" subtitle="Where, when and who’s going" onPress={() => go('/circles/[id]/add-trip', '/create-trip')} />
                <MenuRow icon={UtensilsCrossed} title="Gathering" subtitle="Friendsgiving, a birthday, dinner" onPress={() => go('/circles/[id]/add-gathering', '/create-gathering')} last />
              </>
            ) : (
              <>
                <AppText style={styles.createMenuTitle}>Create</AppText>
                <Pressable style={styles.memoryRow} onPress={() => go('/circles/[id]/add-memory', '/create-memory')} accessibilityRole="button">
                  <SunsetFill />
                  <View style={[styles.createMenuIcon, styles.memoryIcon, { zIndex: 1 }]}>
                    <Camera size={22} color={colors.textInverse} />
                  </View>
                  <View style={[styles.createMenuText, { zIndex: 1 }]}>
                    <AppText style={[styles.createMenuItemTitle, styles.onSunset]}>Memory</AppText>
                    <AppText style={[styles.createMenuItemSubtitle, styles.onSunset]}>A moment, photos, a note</AppText>
                  </View>
                </Pressable>
                <MenuRow icon={CalendarHeart} title="Plan" subtitle="A trip or a gathering" onPress={() => setMenu('plan')} more />
                {/* Phillip, Dec 9: house-sits get their own row, not inside Plan. */}
                <MenuRow icon={House} title="House-sit" subtitle="From TrustedHousesitters screenshots" onPress={() => go('/circles/[id]/add-housesit', '/add-housesit')} />
                <MenuRow
                  icon={UsersRound}
                  title="Circle"
                  subtitle="Start a new shared timeline"
                  onPress={() => {
                    setMenu(null);
                    router.push('/create-circle');
                  }}
                  last
                />
              </>
            )}
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

function MenuRow({ icon: Icon, title, subtitle, onPress, more, last }: { icon: typeof Plane; title: string; subtitle: string; onPress: () => void; more?: boolean; last?: boolean }) {
  return (
    <Pressable style={[styles.createMenuItem, last && { borderBottomWidth: 0 }]} onPress={onPress} accessibilityRole="button">
      <View style={styles.createMenuIcon}>
        <Icon size={22} color={colors.primary} />
      </View>
      <View style={styles.createMenuText}>
        <AppText style={styles.createMenuItemTitle}>{title}</AppText>
        <AppText style={styles.createMenuItemSubtitle}>{subtitle}</AppText>
      </View>
      {more && <ChevronRight size={20} color={colors.textSubtle} />}
    </Pressable>
  );
}
