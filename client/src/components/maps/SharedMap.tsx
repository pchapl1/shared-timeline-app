import { useEffect, useRef, useState } from 'react';

import MapView, { Marker, Polyline } from 'react-native-maps';
import { View } from 'react-native';
import { router } from 'expo-router';

import { useSharedMapData, type MapLayers } from '@/hooks/maps/useSharedMapData';
import { useMapPrefs } from '@/hooks/maps/useMapPrefs';
import { useCircles } from '@/hooks/circles/useCircles';
import { colors } from '@/theme/colors';
import { useMapRegion } from '@/hooks/maps/useMapRegion';

import {
  getPrimaryItem,
  isMarkerCluster,
} from '@/hooks/maps/useMapSelection';

import { calculateMapRegion } from '@/utils/maps/calculateMapRegion';

import { MapClusterPreviewCard } from './MapClusterPreviewCard';
import { MapFloatingControls } from './MapFloatingControls';
import { MapPhotoMarker } from './MapPhotoMarker';
import { MapPreviewCard } from './MapPreviewCard';
import { MapSearchOverlay } from './MapSearchOverlay';
import { MapSettingsSheet } from './MapSettingsSheet';
import { MapTimeBar } from './MapTimeBar';
import { MapTopBar } from './MapTopBar';
import { circleColor, DotPin, GlowPin, PlanPin, WantPin } from './MapPins';
import { useSomeday } from '@/hooks/someday/useSomeday';
import { somedayPoint } from '@/utils/someday/somedayMeta';

import { sharedMapStyles as styles } from '@/styles/maps/sharedMapStyles';

import type {
  MapDisplayItem,
  MapMarkerGroup,
} from '@/types/map';

export function SharedMap() {
  const mapRef = useRef<MapView>(null);

  const [prefs, setPrefs] = useMapPrefs();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [circleId, setCircleId] = useState<number | null>(null);
  const [layers, setLayers] = useState<MapLayers>({ memories: true, plans: true, someday: true });
  const [year, setYear] = useState<number | null>(null);
  const { data: circles = [] } = useCircles();
  const { data: someday = [] } = useSomeday();
  // Want-to-go pins: open Someday places, in the circle being shown.
  const wantPins = layers.someday && year === null
    ? someday.flatMap((item) => {
        const point = somedayPoint(item);
        return point && !item.done_at && (circleId === null || item.circle === circleId)
          ? [{ item, point }]
          : [];
      })
    : [];
  const circleOrder = circles.map((c) => c.id);

  const [isSearchOpen, setIsSearchOpen] =
    useState(false);

  const [searchQuery, setSearchQuery] =
    useState('');

  const [selectedItem, setSelectedItem] =
    useState<MapDisplayItem | null>(null);

  const [selectedCluster, setSelectedCluster] =
    useState<MapMarkerGroup | null>(null);

  const [currentDelta, setCurrentDelta] = useState(4);

  const {
    allMapItems,
    searchedMapItems,
    markerGroups,
    years,
    path,
  } = useSharedMapData({
    currentDelta,
    searchQuery,
    circleId,
    layers,
    year,
  });

  const {
    currentRegion,
    initialRegion,
    hasItems,
    hasHere,
    here,
    handleRegionChangeComplete,
  } = useMapRegion(allMapItems);

  // The map mounts before your memories (or your location) arrive, and
  // MapView only reads initialRegion once. Move to the right place when
  // they arrive, once each, so we never get stuck on a default spot.
  // Your location wins; memories only when location is not available.
  const movedFor = useRef({ items: false, here: false });
  useEffect(() => {
    if (movedFor.current.here) return;
    if (hasHere) movedFor.current.here = true;
    else if (hasItems && !movedFor.current.items) movedFor.current.items = true;
    else return;
    mapRef.current?.animateToRegion(initialRegion, 300);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasItems, hasHere]);

  function handleLocatePress() {
    if (!here) return;
    setCurrentDelta(0.3);
    mapRef.current?.animateToRegion({ ...here, latitudeDelta: 0.3, longitudeDelta: 0.3 }, 350);
  }

  // const actualRegion = useMapRegion(allMapItems);

  function animateToItem(
    item: MapDisplayItem,
    delta = 2.5
  ) {
    setCurrentDelta(delta);
    setSelectedItem(item);

    mapRef.current?.animateToRegion(
      {
        latitude: item.latitude,
        longitude: item.longitude,
        latitudeDelta: delta,
        longitudeDelta: delta,
      },
      350
    );
  }

  function handleMarkerPress(group: MapMarkerGroup) {
    if (isMarkerCluster(group)) {
      setSelectedItem(null);
      setSelectedCluster(group);

      mapRef.current?.animateToRegion(
        {
          latitude: group.latitude,
          longitude: group.longitude,
          latitudeDelta: Math.min(currentDelta, 1.5),
          longitudeDelta: Math.min(currentDelta, 1.5),
        },
        300
      );

      return;
    }

    setSelectedCluster(null);
    animateToItem(getPrimaryItem(group));
  }

  function handleSearchResultPress(item: MapDisplayItem) {
    setIsSearchOpen(false);
    setSearchQuery('');
    setSelectedCluster(null);

    animateToItem(item, 4);
  }

  function handleMapPress() {
    setSelectedItem(null);
    setIsSearchOpen(false);
    setSelectedCluster(null);
  }

  function handlePreviewPress() {
    if (!selectedItem) return;

    if (selectedItem.type === 'memory') {
      router.push({
        pathname: '/circles/[id]/memories/[memoryId]',
        params: {
          id: String(selectedItem.circleId),
          memoryId: String(selectedItem.id),
        },
      });

      return;
    }

    router.push({
      pathname: '/circles/[id]/trips/[tripId]',
      params: {
        id: String(selectedItem.circleId),
        tripId: String(selectedItem.id),
      },
    });
  }

  function handleMapTypePress() {
    setIsSearchOpen(false);
    setSettingsOpen(true);
  }

  function handleZoomIn() {
    const baseRegion =
      currentRegion ?? initialRegion;

    const nextDelta = Math.max(
      baseRegion.latitudeDelta * 0.45,
      0.01
    );

    setCurrentDelta(nextDelta);

    mapRef.current?.animateToRegion(
      {
        latitude: baseRegion.latitude,
        longitude: baseRegion.longitude,
        latitudeDelta: nextDelta,
        longitudeDelta: nextDelta,
      },
      180
    );
  }

  function handleZoomOut() {
    const baseRegion =
      currentRegion ?? initialRegion;

    const nextDelta = Math.min(
      baseRegion.latitudeDelta * 2.1,
      80
    );

    setCurrentDelta(nextDelta);

    mapRef.current?.animateToRegion(
      {
        latitude: baseRegion.latitude,
        longitude: baseRegion.longitude,
        latitudeDelta: nextDelta,
        longitudeDelta: nextDelta,
      },
      180
    );
  }

  function handleFitAll() {
    if (!allMapItems.length) return;

    const region = calculateMapRegion(
      allMapItems.map((item) => ({
        latitude: item.latitude,
        longitude: item.longitude,
      }))
    );

    setCurrentDelta(region.latitudeDelta);

    mapRef.current?.animateToRegion(region, 350);
  }

  // Replaying years: keep everything shown so far in view.
  useEffect(() => {
    if (year !== null) handleFitAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [year]);

  function handleClusterItemPress(item: MapDisplayItem) {
    setSelectedCluster(null);
    animateToItem(item, 1.5);
  }

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={styles.map}
        mapType={prefs.style === 'satellite' ? 'hybrid' : prefs.style === 'dark' ? 'mutedStandard' : 'standard'}
        userInterfaceStyle={prefs.style === 'light' ? 'light' : 'dark'}
        showsPointsOfInterests={false}
        showsUserLocation
        initialRegion={initialRegion}
        onPress={handleMapPress}
        onRegionChangeComplete={handleRegionChangeComplete}
      >
        {layers.memories && path.length > 1 ? (
          <Polyline
            coordinates={path}
            strokeColor={colors.primary}
            strokeWidth={3}
            lineDashPattern={[2, 8]}
            lineCap="round"
            geodesic
          />
        ) : null}

        {markerGroups.map((group) => {
          const primaryItem = getPrimaryItem(group);

          const isSelected =
            selectedItem?.id === primaryItem.id &&
            selectedItem?.type === primaryItem.type;

          return (
            <Marker
              key={group.key}
              coordinate={{
                latitude: group.latitude,
                longitude: group.longitude,
              }}
              tracksViewChanges={false}
              anchor={{ x: 0.5, y: 0.5 }}
              onPress={(event) => {
                event.stopPropagation();
                handleMarkerPress(group);
              }}
            >
              {primaryItem.type === 'trip' ? (
                <PlanPin selected={isSelected} />
              ) : prefs.pins === 'dots' ? (
                <DotPin color={circleColor(Number(primaryItem.circleId), circleOrder)} count={group.items.length} />
              ) : prefs.pins === 'glow' ? (
                <GlowPin id={group.key} count={group.items.length} />
              ) : (
                <MapPhotoMarker
                  imageUrl={primaryItem.imageUrl}
                  count={group.items.length}
                  isSelected={isSelected}
                  ringColor={
                    circleId === null && circles.length > 1
                      ? circleColor(Number(primaryItem.circleId), circleOrder)
                      : undefined
                  }
                />
              )}
            </Marker>
          );
        })}

        {wantPins.map(({ item, point }) => (
          <Marker
            key={`someday-${item.id}`}
            coordinate={point}
            tracksViewChanges={false}
            anchor={{ x: 0.5, y: 0.5 }}
            title={item.title}
            description={item.place_name || undefined}
            onCalloutPress={() =>
              router.push({
                pathname: '/circles/[id]/someday/[itemId]',
                params: { id: String(item.circle), itemId: String(item.id) },
              })
            }
          >
            <WantPin />
          </Marker>
        ))}
      </MapView>

      <MapTopBar
        circleId={circleId}
        onCircle={(id) => {
          setCircleId(id);
          setSelectedItem(null);
          setSelectedCluster(null);
        }}
        layers={layers}
        onLayers={setLayers}
        onSearch={() => setIsSearchOpen(true)}
      />

      {!selectedItem && !selectedCluster && layers.memories ? (
        <MapTimeBar years={years} year={year} onYear={setYear} />
      ) : null}

      <MapSettingsSheet
        visible={settingsOpen}
        prefs={prefs}
        onChange={setPrefs}
        onClose={() => setSettingsOpen(false)}
      />

      {isSearchOpen && (
        <MapSearchOverlay
          searchQuery={searchQuery}
          items={searchedMapItems}
          onChangeSearchQuery={setSearchQuery}
          onClose={() => {
            setIsSearchOpen(false);
            setSearchQuery('');
          }}
          onSelectItem={handleSearchResultPress}
        />
      )}

      <MapFloatingControls
        onMapTypePress={handleMapTypePress}
        onFitPress={handleFitAll}
        onLocatePress={hasHere ? handleLocatePress : undefined}
      />

      {selectedCluster && (
        <MapClusterPreviewCard
          items={selectedCluster.items}
          onSelectItem={handleClusterItemPress}
        />
      )}

      {selectedItem && !selectedCluster && (
        <MapPreviewCard
          item={selectedItem}
          onPress={handlePreviewPress}
        />
      )}
    </View>
  );
}