// Loading states, picked by Phillip on Dec 10 (picker "A A A A A A A", shipped as an OTA update):
// - Skeleton: card outlines in the page's shape with a sunset shimmer.
// - LoadingScreen: a skeleton for a whole page; after 3 seconds it adds
//   the "Waking things up…" note with the logo's path drawing itself,
//   because the free server naps and the first load can be slow.
// - TopLoadingLine: a thin sunset line at the top while anything refreshes.
// - LoadingDots: three bouncing dots inside a button while it saves.
// Everything uses React Native's own Animated (no Reanimated needed).

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Platform,
  StyleSheet,
  View,
  type DimensionValue,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { useIsFetching, useQueryClient } from '@tanstack/react-query';

import { AppText } from './AppText';
import { brand, colors, withAlpha } from '@/theme/colors';

// One shimmer clock for every skeleton on screen, so they sweep together.
const ShimmerContext = createContext<Animated.Value | null>(null);

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduced).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => sub.remove();
  }, []);
  return reduced;
}

function useLoop(duration: number, easing = Easing.inOut(Easing.ease)) {
  const value = useRef(new Animated.Value(0)).current;
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced) return;
    const loop = Animated.loop(
      Animated.timing(value, { toValue: 1, duration, easing, useNativeDriver: true })
    );
    loop.start();
    return () => loop.stop();
  }, [value, duration, easing, reduced]);
  return value;
}

function ShimmerProvider({ children }: { children: ReactNode }) {
  const parent = useContext(ShimmerContext);
  const clock = useLoop(1600);
  if (parent) return <>{children}</>;
  return <ShimmerContext.Provider value={clock}>{children}</ShimmerContext.Provider>;
}

let gradientId = 0;

// A sunset glint that slides across its parent.
function Glint({ width }: { width: number }) {
  const clock = useContext(ShimmerContext);
  const id = useRef(`glint${(gradientId += 1)}`).current;
  if (!clock || !width) return null;
  const band = Math.max(120, width * 0.6);
  const translateX = clock.interpolate({ inputRange: [0, 1], outputRange: [-band, width] });
  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { width: band, transform: [{ translateX }] }]}>
      <Svg width={band} height="100%" preserveAspectRatio="none" viewBox="0 0 100 10">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor={brand.path} stopOpacity="0" />
            <Stop offset="0.45" stopColor={brand.path} stopOpacity="0.22" />
            <Stop offset="0.6" stopColor={brand.magenta} stopOpacity="0.16" />
            <Stop offset="1" stopColor={brand.magenta} stopOpacity="0" />
          </LinearGradient>
        </Defs>
        <Rect width="100" height="10" fill={`url(#${id})`} />
      </Svg>
    </Animated.View>
  );
}

type SkeletonProps = {
  width?: DimensionValue;
  height?: number;
  radius?: number;
  style?: StyleProp<ViewStyle>;
};

// One placeholder block. Use several in the shape of the real content.
export function Skeleton({ width = '100%', height = 14, radius = 10, style }: SkeletonProps) {
  const [w, setW] = useState(0);
  const onLayout = (e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width);
  return (
    <ShimmerProvider>
      <View
        onLayout={onLayout}
        style={[{ width, height, borderRadius: radius, backgroundColor: colors.surfaceMuted, overflow: 'hidden' }, style]}
      >
        <Glint width={w} />
      </View>
    </ShimmerProvider>
  );
}

export type SkeletonVariant = 'timeline' | 'cards' | 'page' | 'rows';

function Card({ children }: { children: ReactNode }) {
  return (
    <View style={{ backgroundColor: colors.surface, borderRadius: 18, padding: 12, gap: 8, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border }}>
      {children}
    </View>
  );
}

function Row() {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 6 }}>
      <Skeleton width={42} height={42} radius={21} />
      <View style={{ flex: 1, gap: 7 }}>
        <Skeleton width="62%" height={12} />
        <Skeleton width="38%" height={10} />
      </View>
    </View>
  );
}

// Page-shaped skeletons for the main kinds of screens.
export function SkeletonList({ variant = 'cards', style }: { variant?: SkeletonVariant; style?: StyleProp<ViewStyle> }) {
  let body: ReactNode;
  if (variant === 'timeline') {
    body = (
      <>
        <Skeleton height={190} radius={22} />
        <Skeleton width={110} height={12} style={{ marginTop: 8 }} />
        {[0, 1].map((i) => (
          <Card key={i}>
            <Skeleton height={120} radius={14} />
            <Skeleton width="55%" height={13} />
            <Skeleton width="32%" height={10} />
          </Card>
        ))}
      </>
    );
  } else if (variant === 'page') {
    body = (
      <>
        <Skeleton height={170} radius={22} />
        <Skeleton width="60%" height={22} style={{ marginTop: 6 }} />
        <Skeleton width="40%" height={12} />
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 6 }}>
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} width={72} height={30} radius={15} />
          ))}
        </View>
        <Card>
          <Skeleton width="70%" height={13} />
          <Skeleton width="45%" height={10} />
        </Card>
        <Card>
          <Skeleton width="58%" height={13} />
          <Skeleton width="35%" height={10} />
        </Card>
      </>
    );
  } else if (variant === 'rows') {
    body = [0, 1, 2, 3, 4].map((i) => <Row key={i} />);
  } else {
    body = [0, 1, 2].map((i) => (
      <Card key={i}>
        <Skeleton height={96} radius={14} />
        <Skeleton width="50%" height={13} />
        <Skeleton width="30%" height={10} />
      </Card>
    ));
  }
  return (
    <ShimmerProvider>
      <View accessibilityLabel="Loading" accessibilityRole="progressbar" style={[{ gap: 12 }, style]}>
        {body}
      </View>
    </ShimmerProvider>
  );
}

const AnimatedPath = Animated.createAnimatedComponent(Path);
const PATH = 'M4 32 C24 6, 46 38, 64 20 S90 6, 96 10';
const PATH_LEN = 104; // measured length of PATH

// The logo's path drawing itself, over and over.
export function PathLoader({ width = 120 }: { width?: number }) {
  const value = useRef(new Animated.Value(0)).current;
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced) return;
    const loop = Animated.loop(
      Animated.timing(value, { toValue: 1, duration: 2200, easing: Easing.inOut(Easing.ease), useNativeDriver: false })
    );
    loop.start();
    return () => loop.stop();
  }, [value, reduced]);
  const offset = reduced ? 0 : value.interpolate({ inputRange: [0, 0.5, 1], outputRange: [PATH_LEN, 0, -PATH_LEN] });
  const id = useRef(`pathLoader${(gradientId += 1)}`).current;
  return (
    <Svg width={width} height={width * 0.4} viewBox="0 0 100 40">
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor={brand.magenta} />
          <Stop offset="1" stopColor={brand.gold} />
        </LinearGradient>
      </Defs>
      {/* On web (previews only) an animated SVG path leaks a prop into the DOM, so draw it still. */}
      {Platform.OS === 'web' ? (
        <Path d={PATH} fill="none" stroke={`url(#${id})`} strokeWidth={4} strokeLinecap="round" />
      ) : (
      <AnimatedPath
        d={PATH}
        fill="none"
        stroke={`url(#${id})`}
        strokeWidth={4}
        strokeLinecap="round"
        strokeDasharray={`${PATH_LEN} ${PATH_LEN}`}
        strokeDashoffset={offset as unknown as number}
      />
      )}
    </Svg>
  );
}

// Shown once a load has taken longer than `after` ms.
export function WakeNotice({ after = 3000, style }: { after?: number; style?: StyleProp<ViewStyle> }) {
  const [show, setShow] = useState(false);
  const fade = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const t = setTimeout(() => {
      setShow(true);
      Animated.timing(fade, { toValue: 1, duration: 400, useNativeDriver: true }).start();
    }, after);
    return () => clearTimeout(t);
  }, [after, fade]);
  if (!show) return null;
  return (
    <Animated.View
      accessibilityLiveRegion="polite"
      style={[
        {
          opacity: fade,
          alignSelf: 'center',
          alignItems: 'center',
          gap: 6,
          paddingVertical: 14,
          paddingHorizontal: 22,
          borderRadius: 22,
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.primaryTint,
          shadowColor: '#000',
          shadowOpacity: 0.25,
          shadowRadius: 18,
          shadowOffset: { width: 0, height: 8 },
        },
        style,
      ]}
    >
      <PathLoader />
      <AppText variant="bodyStrong" color={colors.text}>Waking things up…</AppText>
      <AppText variant="caption" color={colors.textMuted} style={{ textAlign: 'center' }}>
        This takes a few seconds after a quiet spell
      </AppText>
    </Animated.View>
  );
}

// A whole page loading: skeleton, then the wake note after 3 seconds,
// floating over the skeleton so the layout doesn't jump.
export function LoadingScreen({ variant = 'cards', style }: { variant?: SkeletonVariant; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ position: 'relative' }, style]}>
      <SkeletonList variant={variant} />
      <View pointerEvents="none" style={{ position: 'absolute', top: 70, left: 0, right: 0 }}>
        <WakeNotice />
      </View>
    </View>
  );
}

// Three dots bouncing in turn: a button that's busy saving.
export function LoadingDots({ color = colors.textInverse, size = 7 }: { color?: string; size?: number }) {
  const clock = useLoop(900, Easing.linear);
  return (
    <View accessibilityLabel="Working" style={{ flexDirection: 'row', alignItems: 'center', height: size * 3, gap: size * 0.7 }}>
      {[0, 1, 2].map((i) => {
        const start = i * 0.15;
        const translateY = clock.interpolate({
          inputRange: [0, start, start + 0.2, start + 0.4, 1],
          outputRange: [0, 0, -size * 0.8, 0, 0],
        });
        const opacity = clock.interpolate({
          inputRange: [0, start, start + 0.2, start + 0.4, 1],
          outputRange: [0.5, 0.5, 1, 0.5, 0.5],
        });
        return (
          <Animated.View
            key={i}
            style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color, opacity, transform: [{ translateY }] }}
          />
        );
      })}
    </View>
  );
}

// A thin sunset line that glides across the top of the screen while any
// data is loading or refreshing. Waits a moment so quick loads don't flash.
export function TopLoadingLine() {
  const fetching = useIsFetching() > 0;
  const insets = useSafeAreaInsets();
  const [visible, setVisible] = useState(false);
  const [width, setWidth] = useState(0);
  const fade = useRef(new Animated.Value(0)).current;
  const clock = useLoop(1400);

  useEffect(() => {
    if (fetching) {
      const t = setTimeout(() => setVisible(true), 350);
      return () => clearTimeout(t);
    }
    // Stay a beat after the data lands so the line doesn't blink.
    const t = setTimeout(() => setVisible(false), 250);
    return () => clearTimeout(t);
  }, [fetching]);

  useEffect(() => {
    Animated.timing(fade, { toValue: visible ? 1 : 0, duration: 250, useNativeDriver: true }).start();
  }, [visible, fade]);

  const band = Math.max(100, width * 0.4);
  const translateX = clock.interpolate({ inputRange: [0, 1], outputRange: [-band, width] });
  const id = useRef(`topLine${(gradientId += 1)}`).current;

  return (
    <Animated.View
      pointerEvents="none"
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={{ position: 'absolute', top: insets.top, left: 0, right: 0, height: 3, overflow: 'hidden', opacity: fade, zIndex: 1000 }}
    >
      {width > 0 && (
        <Animated.View style={{ width: band, height: 3, transform: [{ translateX }] }}>
          <Svg width={band} height={3} preserveAspectRatio="none" viewBox="0 0 100 3">
            <Defs>
              <LinearGradient id={id} x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0" stopColor={brand.path} stopOpacity="0" />
                <Stop offset="0.5" stopColor={brand.path} stopOpacity="1" />
                <Stop offset="0.75" stopColor={brand.gold} stopOpacity="1" />
                <Stop offset="1" stopColor={brand.gold} stopOpacity="0" />
              </LinearGradient>
            </Defs>
            <Rect width="100" height="3" rx="1.5" fill={`url(#${id})`} />
          </Svg>
        </Animated.View>
      )}
    </Animated.View>
  );
}

// The soft colour shown in a photo's spot until the picture fades in.
export const photoWash = () => withAlpha(brand.violet, 0.28);
export const PHOTO_FADE = { duration: 380, effect: 'cross-dissolve' as const };

// Pull to refresh for a whole screen: refetches everything on screen.
// Use with <RefreshControl {...pull} tintColor={colors.primary} />.
export function usePullToRefresh() {
  const qc = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await qc.refetchQueries({ type: 'active' });
    } finally {
      setRefreshing(false);
    }
  }, [qc]);
  return { refreshing, onRefresh };
}
